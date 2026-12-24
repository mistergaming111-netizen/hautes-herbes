import { effectiveness, POKE_BY_ID, statTotal } from '../data/pokemon';
import { natives, legends, zonesOf, type Biome, type Zone } from '../data/zones';
import { REGION } from '../data/types';
import { unlock } from './achievements';
import { giveBonusChest } from './bonus';
import { gainXp, levelOf, type Mon } from './box';
import { L } from './i18n';
import { gainBerries } from './profile';
import { hashString, mulberry32, pick, shuffle } from './random';
import { get, set } from './store';
import { addPods, addTracks, beaten, isles, markBeaten } from './wild';

/* Combats au tour par tour. Chaque Pokémon a quatre attaques tirées de ses types. */

export interface Move { name: string; type: number; pow: number; acc: number; max: number }
const M = (type: number, a: [string, string, number], b: [string, string, number]): [Move, Move] => [
  { name: L(a[0], a[1]), type, pow: a[2], acc: 1, max: 99 }, { name: L(b[0], b[1]), type, pow: b[2], acc: 0.88, max: 5 },
];
const MOVES: Record<number, [Move, Move]> = {
  1: M(1, ['Charge', 'Tackle', 42], ['Plaquage', 'Body Slam', 80]), 2: M(2, ['Balayage', 'Low Sweep', 45], ['Close Combat', 'Close Combat', 95]), 3: M(3, ['Cru-Ailes', 'Wing Attack', 46], ['Rapace', 'Brave Bird', 92]),
  4: M(4, ['Acide', 'Acid', 44], ['Bomb-Beurk', 'Sludge Bomb', 88]), 5: M(5, ['Tir de Boue', 'Mud Shot', 45], ['Séisme', 'Earthquake', 92]), 6: M(6, ['Jet-Pierres', 'Rock Throw', 46], ['Éboulement', 'Rock Slide', 86]),
  7: M(7, ['Piqûre', 'Bug Bite', 46], ['Bourdon', 'Bug Buzz', 88]), 8: M(8, ['Léchouille', 'Lick', 42], ['Ball’Ombre', 'Shadow Ball', 86]), 9: M(9, ['Griffe Acier', 'Metal Claw', 46], ['Luminocanon', 'Flash Cannon', 86]),
  10: M(10, ['Flammèche', 'Ember', 44], ['Lance-Flammes', 'Flamethrower', 90]), 11: M(11, ['Pistolet à O', 'Water Gun', 44], ['Surf', 'Surf', 90]), 12: M(12, ['Fouet Lianes', 'Vine Whip', 45], ['Canon Graine', 'Seed Bomb', 86]),
  13: M(13, ['Éclair', 'Thunder Shock', 44], ['Tonnerre', 'Thunderbolt', 90]), 14: M(14, ['Choc Mental', 'Confusion', 46], ['Psyko', 'Psychic', 90]), 15: M(15, ['Poudreuse', 'Powder Snow', 44], ['Laser Glace', 'Ice Beam', 90]),
  16: M(16, ['Draco-Souffle', 'Dragon Breath', 47], ['Dracogriffe', 'Dragon Claw', 86]), 17: M(17, ['Morsure', 'Bite', 46], ['Vibrobscur', 'Dark Pulse', 86]), 18: M(18, ['Vent Féérique', 'Fairy Wind', 44], ['Pouvoir Lunaire', 'Moonblast', 92]),
};
export function movesOf(id: string): Move[] {
  const [a, b] = POKE_BY_ID[id].types;
  // Un Pokémon à un seul type reçoit un second registre, toujours le même pour l'espèce.
  const second = b ?? (a === 1 ? [17, 5, 13, 10, 15][Number(id) % 5] : 1);
  return [MOVES[a][0], MOVES[a][1], MOVES[second][0], MOVES[second][1]];
}
export interface Unit { key: number; uid?: number; id: string; lvl: number; shiny: boolean; hp: number; max: number; st: number[]; moves: Move[]; pp: number[] }
export function unit(key: number, id: string, lvl: number, shiny = false, uid?: number): Unit {
  const s = POKE_BY_ID[id].stats;
  const max = Math.round((s[0] * 2 * lvl) / 100 + lvl + 18);
  return { key, uid, id, lvl, shiny, hp: max, max, st: s.map((x) => (x * 2 * lvl) / 100 + 6), moves: movesOf(id), pp: movesOf(id).map((m) => m.max) };
}
export const fromMon = (m: Mon, key: number) => unit(key, m.id, levelOf(m.xp), m.shiny, m.uid);
export interface Hit { dmg: number; eff: number; crit: boolean; miss: boolean }
const raw = (a: Unit, d: Unit, m: Move) => {
  const special = a.st[3] > a.st[1];
  const eff = effectiveness(m.type, POKE_BY_ID[d.id].types);
  const stab = POKE_BY_ID[a.id].types.includes(m.type) ? 1.5 : 1;
  return { eff, n: ((((2 * a.lvl) / 5 + 2) * m.pow * (special ? a.st[3] / d.st[4] : a.st[1] / d.st[2])) / 50 + 2) * stab * eff };
};
export function strike(a: Unit, d: Unit, i: number): Hit {
  const m = a.moves[i];
  a.pp[i] -= 1;
  const { eff, n } = raw(a, d, m);
  if (Math.random() > m.acc) return { dmg: 0, eff: 1, crit: false, miss: true };
  const crit = Math.random() < 0.07;
  const dmg = eff ? Math.max(1, Math.round(n * (0.86 + Math.random() * 0.14) * (crit ? 1.5 : 1))) : 0;
  d.hp = Math.max(0, d.hp - dmg);
  return { dmg, eff, crit, miss: false };
}
/** L'adversaire choisit le plus souvent le meilleur coup ; smart (0 à 1) règle sa lucidité. */
export function choose(a: Unit, d: Unit, smart: number): number {
  const ok = a.moves.map((_, i) => i).filter((i) => a.pp[i] > 0);
  if (Math.random() > smart) return pick(ok);
  return ok.sort((x, y) => raw(a, d, a.moves[y]).n * a.moves[y].acc - raw(a, d, a.moves[x]).n * a.moves[x].acc)[0];
}

/* Adversaires */
export interface Foe { id: string; name: string; look: number; team: Unit[]; smart: number; biome: Biome; title: string; prize: { berries: number; xp: number; firm: number; gold: number; egg: boolean } }
const NAMES = ['Alix', 'Camille', 'Sacha B.', 'Noa', 'Charlie', 'Lou', 'Maxence', 'Inès', 'Jules', 'Romy', 'Sami', 'Naïs', 'Élio', 'Mina', 'Tom', 'Zoé', 'Yanis', 'Lina', 'Marius', 'Assia', 'Hugo', 'Maya', 'Théo', 'Anouk', 'Ilan', 'Jade', 'Nino', 'Salomé', 'Oscar', 'Leïla', 'Basile', 'Norah', 'Gaël', 'Iris', 'Malo', 'Cléo'];
const GUARDS = ['Mérida', 'Ansel', 'Corail', 'Névé', 'Volta', 'Célestin', 'Makana', 'Bruyère', 'Safran'];
const ELITE: { name: string; types: number[]; title: string }[] = [
  { name: 'Ondine-Rose', types: [11, 15], title: L('Reine des marées', 'Queen of the tides') }, { name: 'Pyrrhus', types: [10, 16], title: L('Gardien du brasier', 'Keeper of the blaze') }, { name: 'Selma', types: [8, 17], title: L('Voix de la nuit', 'Voice of the night') },
  { name: 'Orion', types: [9, 14], title: L('Esprit de fer', 'Iron mind') }, { name: 'Aurore', types: [], title: L('Championne des neuf îles', 'Champion of the nine isles') },
];
const strong = (gen: number) => zonesOf(gen).flatMap((z) => natives({ ...z, level: 60 }, true));
export function trainer(z: Zone): Foe {
  const rng = mulberry32(hashString(`dresseur-${z.id}`));
  const size = z.gen === 1 ? (z.k < 2 ? 1 + z.k : 2) : z.gen < 4 ? 3 : z.gen < 7 ? 4 : 5;
  const i = (z.gen - 1) * 4 + z.k;
  return {
    id: z.id, name: NAMES[i], look: i, biome: z.biome, smart: 0.45 + i * 0.012, title: L('Garde le bout du chemin', 'Guards the end of the trail'),
    team: shuffle(natives(z), rng).slice(0, size).map((p, k) => unit(100 + k, p.id, Math.max(3, z.level - 1 + k))),
    prize: { berries: 80 + z.level * 5, xp: 90 + z.level * 26, firm: 2, gold: 0, egg: false },
  };
}
export function guardian(gen: number): Foe {
  const rng = mulberry32(hashString(`gardien-${gen}`));
  const last = zonesOf(gen)[3];
  const pool = [...new Map(strong(gen).map((p) => [p.id, p])).values()].sort((a, b) => statTotal(b) - statTotal(a)).slice(0, gen === 1 ? 60 : 30);
  const size = gen === 1 ? 3 : gen < 5 ? 4 : 5;
  const lvl = last.level + 2 - Math.max(0, gen - 5);
  const okStage = (s: number) => (lvl < 16 ? s < 2 : lvl < 34 ? s < 3 : true);
  const list = (lvl < 34 ? natives({ ...last, level: lvl }, true).filter((p) => okStage(p.stage)).sort((a, b) => statTotal(b) - statTotal(a)).slice(0, 26) : pool);
  return {
    id: `g${gen}`, name: GUARDS[gen - 1], look: 40 + gen, biome: last.biome, smart: 0.75 + gen * 0.02, title: L(`Protège l’île de ${REGION[gen].name}`, `Protects the isle of ${REGION[gen].name}`),
    team: shuffle(list, rng).slice(0, size).map((p, k) => unit(100 + k, p.id, lvl + (k === size - 1 ? 2 : 0))),
    prize: { berries: 400 + gen * 60, xp: 250 + lvl * 34, firm: 3, gold: 2, egg: true },
  };
}
export const ELITES = ELITE.length;
export function elite(i: number): Foe {
  const e = ELITE[i];
  const rng = mulberry32(hashString(`ligue-${i}`));
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((g) => strong(g).concat(i === 4 ? legends(g) : []));
  const pool = [...new Map(all.map((p) => [p.id, p])).values()].filter((p) => statTotal(p) >= 480 && (!e.types.length || p.types.some((t) => e.types.includes(t))));
  const lvl = 81 + i * 2;
  return { id: `e${i}`, name: e.name, look: 60 + i, biome: (['beach', 'volcano', 'ruins', 'city', 'sky'] as Biome[])[i], smart: 0.95, title: e.title, team: shuffle(pool, rng).slice(0, i === 4 ? 6 : 5).map((p, k) => unit(100 + k, p.id, lvl + (k > 3 ? 2 : 0))), prize: { berries: i === 4 ? 3000 : 500, xp: 3000, firm: 2, gold: i === 4 ? 5 : 1, egg: i === 4 } };
}
export const leagueOpen = () => isles() === 9;
export const leagueStep = () => get('league', 0);
/** Entraînement : adversaire à la hauteur de l'équipe, autant de fois qu'on veut. */
export function sparring(z: Zone, lvl: number): Foe {
  return { id: 'spar', name: pick(NAMES), look: Math.floor(Math.random() * 36), biome: z.biome, smart: 0.6, title: L('Cherche un sparring-partner', 'Looking for a sparring partner'), team: shuffle(natives({ ...z, level: lvl })).slice(0, 3).map((p, k) => unit(100 + k, p.id, Math.max(3, lvl - 2 + k))), prize: { berries: 25 + lvl, xp: 40 + lvl * 12, firm: 0, gold: 0, egg: false } };
}
export function winBattle(f: Foe) {
  const again = f.id !== 'spar' && beaten(f.id);
  const k = again ? 0.35 : 1;
  const ups = gainXp(f.prize.xp * k);
  const berries = Math.round(f.prize.berries * k);
  gainBerries(berries);
  if (!again) {
    if (f.prize.firm) addPods('firm', f.prize.firm);
    if (f.prize.gold) addPods('gold', f.prize.gold);
    if (f.prize.egg) giveBonusChest(2);
    if (f.id !== 'spar') markBeaten(f.id);
    unlock('fight_1');
    if (f.id[0] === 'g') {
      addTracks(5);
      unlock('isle_1');
      if (isles() >= 5) unlock('isle_5');
      if (isles() >= 9) unlock('isle_9');
    }
    if (f.id === 'e4') unlock('league_win');
  }
  if (f.id[0] === 'e') set('league', (leagueStep() + 1) % ELITES);
  return { ups, berries, again };
}
export const loseBattle = (f: Foe) => { if (f.id[0] === 'e') set('league', 0); return gainXp(f.prize.xp * 0.2); };
