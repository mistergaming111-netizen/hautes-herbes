import { L } from '../lib/i18n';
import { pick, shuffle } from '../lib/random';
import { effectiveness, fmtHeight, fmtWeight, POKE_BY_ID, POKEMON, regionName, statTotal, typeNames, weaknesses } from './pokemon';
import { ALL_TYPES, CATEGORY_NAME, GENS, REGION, STAT_NAME, TYPES, type Pokemon } from './types';

/** Questions fabriquées à partir des données : le quiz ne s'épuise pas. */
export interface Question {
  theme: string;
  question: string;
  /** Pokémon illustrant la question */
  pokemon?: Pokemon;
  choices: { label: string; pokemonId?: string }[];
  answer: number;
  explanation: string;
}
type Rng = () => number;
type Gen = (rng: Rng) => Question | null;

const TH = { types: L('Types', 'Types'), evo: L('Évolutions', 'Evolutions'), records: L('Records', 'Records'), world: L('Régions', 'Regions'), dex: 'Pokédex' };
const T = (t: number) => TYPES[t].name;

function make(rng: Rng, theme: string, question: string, right: { label: string; pokemonId?: string }, wrong: { label: string; pokemonId?: string }[], explanation: string, pokemon?: Pokemon): Question | null {
  if (wrong.length < 3 || new Set([right, ...wrong].map((c) => c.label)).size !== 4) return null;
  const choices = shuffle([right, ...wrong], rng);
  return { theme, question, choices, answer: choices.indexOf(right), explanation, pokemon };
}
const asChoice = (p: Pokemon) => ({ label: p.name, pokemonId: p.id });
const several = (n: number, rng: Rng, ok: (p: Pokemon) => boolean = () => true) => shuffle(POKEMON.filter(ok), rng).slice(0, n);

/** « Lequel est le plus… ? » : quatre Pokémon, une valeur nettement devant. */
function most(theme: string, question: string, value: (p: Pokemon) => number, show: (p: Pokemon) => string): Gen {
  return (rng) => {
    const four = several(4, rng).sort((a, b) => value(b) - value(a));
    if (value(four[0]) < value(four[1]) * 1.15) return null;
    return make(rng, theme, question, asChoice(four[0]), four.slice(1).map(asChoice), four.map((p) => `${p.name} : ${show(p)}`).join(', ') + '.');
  };
}

const GENERATORS: Gen[] = [
  (rng) => {
    const def = pick(ALL_TYPES, rng);
    const good = ALL_TYPES.filter((t) => effectiveness(t, [def]) > 1);
    const bad = ALL_TYPES.filter((t) => effectiveness(t, [def]) <= 1);
    if (!good.length) return null;
    const g = pick(good, rng);
    return make(rng, TH.types, L(`Quel type d’attaque est super efficace contre le type ${T(def)} ?`, `Which attack type is super effective against ${T(def)}?`), { label: T(g) }, shuffle(bad, rng).slice(0, 3).map((t) => ({ label: T(t) })), L(`Le type ${T(def)} craint : ${good.map(T).join(', ')}.`, `${T(def)} is weak to: ${good.map(T).join(', ')}.`));
  },
  (rng) => {
    const pairs = ALL_TYPES.flatMap((a) => ALL_TYPES.filter((d) => effectiveness(a, [d]) === 0).map((d) => [a, d]));
    const [a, d] = pick(pairs, rng);
    const wrong = shuffle(ALL_TYPES.filter((x) => effectiveness(a, [x]) !== 0), rng).slice(0, 3);
    return make(rng, TH.types, L(`Les attaques de type ${T(a)} n’ont aucun effet sur quel type ?`, `${T(a)}-type attacks have no effect on which type?`), { label: T(d) }, wrong.map((t) => ({ label: T(t) })), L(`Le type ${T(d)} est immunisé contre le type ${T(a)}.`, `${T(d)} is immune to ${T(a)}.`));
  },
  (rng) => {
    const p = pick(POKEMON.filter((x) => x.types.length === 2), rng);
    const w = weaknesses(p);
    const max = Math.max(...w.map((x) => x.x));
    const top = w.filter((x) => x.x === max);
    if (max < 4) return null;
    return make(rng, TH.types, L(`Quel type inflige quatre fois plus de dégâts à ${p.name} ?`, `Which type deals four times the damage to ${p.name}?`), { label: T(pick(top, rng).t) }, shuffle(w.filter((x) => x.x < 4), rng).slice(0, 3).map((x) => ({ label: T(x.t) })), L(`${p.name} est ${typeNames(p).join(' et ')} : ses deux types craignent la même chose (sans compter son talent).`, `${p.name} is ${typeNames(p).join(' and ')}: both types share that weakness (abilities aside).`), p);
  },
  (rng) => {
    const p = pick(POKEMON.filter((x) => x.evolvesTo.length === 1), rng);
    const to = POKE_BY_ID[p.evolvesTo[0]];
    return make(rng, TH.evo, L(`En quoi évolue ${p.name} ?`, `What does ${p.name} evolve into?`), asChoice(to), several(3, rng, (x) => x.stage > 1 && x.id !== to.id && x.gen === to.gen).map(asChoice), L(`${p.name} évolue en ${to.name}.`, `${p.name} evolves into ${to.name}.`), p);
  },
  (rng) => {
    const p = pick(POKEMON.filter((x) => x.evolvesTo.length > 1), rng);
    const to = POKE_BY_ID[pick(p.evolvesTo, rng)];
    return make(rng, TH.evo, L(`Laquelle est une évolution possible de ${p.name} ?`, `Which is a possible evolution of ${p.name}?`), asChoice(to), several(3, rng, (x) => x.evolvesFrom !== p.id && x.id !== p.id && x.stage > 1).map(asChoice), L(`${p.name} peut devenir ${p.evolvesTo.map((i) => POKE_BY_ID[i].name).join(', ')}.`, `${p.name} can become ${p.evolvesTo.map((i) => POKE_BY_ID[i].name).join(', ')}.`), p);
  },
  (rng) => {
    const alone = (x: Pokemon) => !x.evolvesFrom && !x.evolvesTo.length && x.category === 'normal';
    const p = pick(POKEMON.filter(alone), rng);
    return make(rng, TH.evo, L('Lequel n’a aucune évolution, ni avant ni après ?', 'Which one has no evolution at all, before or after?'), asChoice(p), several(3, rng, (x) => !!(x.evolvesFrom || x.evolvesTo.length)).map(asChoice), L(`${p.name} n’a pas de famille d’évolution.`, `${p.name} has no evolution line.`));
  },
  most(TH.records, L('Lequel est le plus lourd ?', 'Which one is the heaviest?'), (p) => p.weight, (p) => fmtWeight(p.weight)),
  most(TH.records, L('Lequel est le plus grand ?', 'Which one is the tallest?'), (p) => p.height, (p) => fmtHeight(p.height)),
  most(TH.records, L('Lequel est le plus rapide ?', 'Which one is the fastest?'), (p) => p.stats[5], (p) => String(p.stats[5])),
  most(TH.records, L('Lequel a le plus de points de vie ?', 'Which one has the most HP?'), (p) => p.stats[0], (p) => String(p.stats[0])),
  most(TH.records, L('Lequel a le plus gros total de statistiques ?', 'Which one has the highest stat total?'), statTotal, (p) => String(statTotal(p))),
  (rng) => {
    const p = pick(POKEMON, rng);
    return make(rng, TH.world, L(`Dans quelle région ${p.name} est-il apparu ?`, `In which region did ${p.name} first appear?`), { label: regionName(p) }, shuffle(GENS.filter((g) => g !== p.gen), rng).slice(0, 3).map((g) => ({ label: REGION[g].name })), L(`${p.name} fait partie des Pokémon de ${regionName(p)}, la génération ${p.gen}.`, `${p.name} is from ${regionName(p)}, generation ${p.gen}.`), p);
  },
  (rng) => {
    const p = pick(POKEMON, rng);
    if (POKEMON.filter((x) => x.title === p.title).length > 1) return null;
    return make(rng, TH.dex, L(`Qui est le « ${p.title} » ?`, `Which one is the “${p.title}”?`), asChoice(p), several(3, rng, (x) => x.id !== p.id && x.types.some((t) => p.types.includes(t))).map(asChoice), L(`Le « ${p.title} », c’est ${p.name}.`, `The “${p.title}” is ${p.name}.`));
  },
  (rng) => {
    const cat = pick(['legendary', 'mythical'] as const, rng);
    const p = pick(POKEMON.filter((x) => x.category === cat), rng);
    return make(rng, TH.dex, cat === 'legendary' ? L('Lequel est un Pokémon légendaire ?', 'Which one is a Legendary Pokémon?') : L('Lequel est un Pokémon fabuleux ?', 'Which one is a Mythical Pokémon?'), asChoice(p), several(3, rng, (x) => x.category === 'normal' && statTotal(x) > 450).map(asChoice), `${p.name} : ${CATEGORY_NAME[cat].toLowerCase()}, ${regionName(p)}.`);
  },
  (rng) => {
    const p = pick(POKEMON.filter((x) => x.types.length === 2), rng);
    const label = (t: number[]) => t.map(T).join(' / ');
    const key = (t: number[]) => [...t].sort().join();
    const wrong: number[][] = [];
    for (const x of several(40, rng, (q) => q.types.length === 2)) if (key(x.types) !== key(p.types) && !wrong.some((w) => key(w) === key(x.types)) && wrong.length < 3) wrong.push(x.types);
    return make(rng, TH.types, L(`Quels sont les types de ${p.name} ?`, `What are ${p.name}’s types?`), { label: label(p.types) }, wrong.map((t) => ({ label: label(t) })), L(`${p.name} est de type ${typeNames(p).join(' et ')}.`, `${p.name} is ${typeNames(p).join(' and ')} type.`), p);
  },
  (rng) => {
    const p = pick(POKEMON, rng);
    const o = p.stats.map((s, i) => ({ s, i })).sort((a, b) => b.s - a.s);
    if (o[0].s < o[1].s + 10) return null;
    return make(rng, TH.records, L(`Quelle est la meilleure statistique de ${p.name} ?`, `What is ${p.name}’s best stat?`), { label: STAT_NAME[o[0].i] }, shuffle(o.slice(1), rng).slice(0, 3).map((x) => ({ label: STAT_NAME[x.i] })), `${STAT_NAME[o[0].i]} : ${o[0].s}. ${STAT_NAME[o[1].i]} : ${o[1].s}.`, p);
  },
];

export function buildQuiz(rng: Rng, count = 10): Question[] {
  const out: Question[] = [];
  let bag: Gen[] = [];
  for (let guard = 0; out.length < count && guard < 400; guard++) {
    if (!bag.length) bag = shuffle(GENERATORS, rng);
    const q = bag.pop()!(rng);
    if (q && !out.some((x) => x.question === q.question)) out.push(q);
  }
  return out;
}
