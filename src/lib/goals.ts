import { POKE_BY_ID } from '../data/pokemon';
import { REGION } from '../data/types';
import { ZONES } from '../data/zones';
import type { Route } from '../data/modes';
import { leagueOpen } from './battle';
import { box, evolvable, evolveAt, levelOf } from './box';
import { questsToClaim, ripeCount, todayQuests } from './farm';
import { L } from './i18n';
import { combo, flame, flameToday } from './live';
import { nest, readyEggs } from './nest';
import { levelInfo } from './profile';
import { PRIZES, season, seasonState } from './season';
import { loadStats } from './storage';
import { beaten, guardReady, isleFree, isleOpen, seenIn, TO_TRAINER, zoneOpen } from './wild';

export interface Goal { text: string; ratio: number; to: Route; extra?: string }
export function goals(): Goal[] {
  const out: Goal[] = [];
  const add = (ratio: number, text: string, to: Route, extra?: string) => out.push({ ratio: Math.min(0.99, ratio), text, to, extra });
  if (!box().length) add(0.99, L('Choisis ton premier compagnon', 'Choose your first partner'), 'equipe');
  else {
    const gen = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((g) => isleOpen(g) && !isleFree(g));
    const z = ZONES.find((x) => zoneOpen(x) && !beaten(x.id));
    if (gen && guardReady(gen)) add(0.95, L(`Le gardien de ${REGION[gen].name} t’attend`, `The guardian of ${REGION[gen].name} is waiting`), 'ile', `/${gen}`);
    else if (z) { const n = Math.min(TO_TRAINER, seenIn(z.id)); add(n >= TO_TRAINER ? 0.92 : 0.25 + n * 0.2, n >= TO_TRAINER ? L(`${z.name} : un combat ouvre la suite`, `${z.name}: one battle opens the way`) : L(`${z.name} : encore ${TO_TRAINER - n} ${TO_TRAINER - n > 1 ? 'rencontres' : 'rencontre'}`, `${z.name}: ${TO_TRAINER - n} more encounter${TO_TRAINER - n > 1 ? 's' : ''}`), 'ile', `/${z.gen}`); }
    else if (leagueOpen() && !beaten('e4')) add(0.9, L('La Ligue des neuf îles est ouverte', 'The League of the nine isles is open'), 'carte');
  }
  if (evolvable()) add(0.98, L(`${evolvable()} ${evolvable() > 1 ? 'Pokémon prêts' : 'Pokémon prêt'} à évoluer`, `${evolvable()} Pokémon ready to evolve`), 'equipe');
  else {
    const m = box().filter((x) => POKE_BY_ID[x.id].evolvesTo.length).map((x) => ({ x, gap: evolveAt(x.id) - levelOf(x.xp), k: levelOf(x.xp) / evolveAt(x.id) })).sort((a, b) => b.k - a.k)[0];
    if (m) add(m.k * 0.95, L(`${POKE_BY_ID[m.x.id].name} évolue dans ${m.gap} ${m.gap > 1 ? 'niveaux' : 'niveau'}`, `${POKE_BY_ID[m.x.id].name} evolves in ${m.gap} level${m.gap > 1 ? 's' : ''}`), 'equipe');
  }
  if (readyEggs()) add(0.99, L('Un œuf est prêt à éclore', 'An egg is ready to hatch'), 'elevage');
  else { const e = [...nest().eggs].sort((a, b) => a.left - b.left)[0]; if (e) add(1 - e.left / e.need, L(`Un œuf éclot dans ${e.left} ${e.left > 1 ? 'parties' : 'partie'}`, `An egg hatches in ${e.left} game${e.left > 1 ? 's' : ''}`), 'elevage'); }
  if (questsToClaim()) add(0.97, L('Une quête à valider au jardin', 'A quest to claim in the garden'), 'jardin');
  else for (const q of todayQuests()) if (!q.claimed && q.done) add(q.done / q.goal, `${q.text} (${q.done}/${q.goal})`, 'jardin');
  if (ripeCount()) add(0.9, L('Des baies mûres à récolter', 'Ripe berries to pick'), 'jardin');
  const lv = levelInfo(loadStats().score);
  add(lv.ratio, L(`${lv.needed - lv.current} points avant le niveau ${lv.level + 1}`, `${lv.needed - lv.current} points to level ${lv.level + 1}`), 'profil');
  const s = season();
  if (s) { const x = seasonState(s); const g = PRIZES[x.taken]; if (g && x.n < g.at) add(x.n / g.at, L(`${g.at - x.n} ${s.tokens} avant : ${g.name.toLowerCase()}`, `${g.at - x.n} ${s.tokens} to go: ${g.name.toLowerCase()}`), 'home'); }
  if (flame() > 1 && !flameToday()) add(0.94, L(`Joue une partie pour garder ta flamme de ${flame()} jours`, `Play one game to keep your ${flame()}-day flame`), 'classique');
  if (combo() >= 3) add(0.93, L(`${combo()} victoires d’affilée : continue`, `${combo()} wins in a row: keep going`), 'classique');
  return out.sort((a, b) => b.ratio - a.ratio);
}
