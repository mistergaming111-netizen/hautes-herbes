import { PokeImage } from '../components/PokeImage';
import { RoundQuiz, type QuizRound } from '../components/RoundQuiz';
import { fmtHeight, fmtWeight, POKE_BY_ID, POKEMON, regionName, weaknesses } from '../data/pokemon';
import type { ModeMeta } from '../data/modes';
import { ALL_TYPES, COLOR_NAME, GENS, REGION, STAT_NAME, TYPES, type Pokemon } from '../data/types';
import { L } from '../lib/i18n';
import { pick, shuffle } from '../lib/random';
import type { ModeKey } from '../lib/storage';

interface Fact {
  truth: string;
  lie: string;
}
type Gen = (p: Pokemon, rng: () => number) => Fact | null;

/** Chaque générateur produit une affirmation vraie et sa version fausse. */
const say = (f: (v: string) => string, a: string, b: string): Fact => ({ truth: f(a).replace('..', '.'), lie: f(b).replace('..', '.') });
const GENERATORS: Gen[] = [
  (p, rng) => {
    const other = REGION[pick(GENS.filter((g) => g !== p.gen), rng)].name;
    return say((v) => L(`On l’a découvert à ${v}.`, `It was first found in ${v}.`), regionName(p), other);
  },
  (p, rng) => {
    const t = pick(p.types, rng);
    const other = pick(ALL_TYPES.filter((x) => !p.types.includes(x)), rng);
    return say((v) => L(`Il est de type ${v}.`, `It is ${v} type.`), TYPES[t].name, TYPES[other].name);
  },
  (p, rng) => {
    const f = pick([0.4, 0.55, 1.8, 2.5], rng);
    const h = Math.max(0.1, Math.round(p.height * f * 10) / 10);
    return h === p.height ? null : say((v) => L(`Il mesure ${v}.`, `It is ${v} tall.`), fmtHeight(p.height), fmtHeight(h));
  },
  (p, rng) => {
    const w = Math.max(0.1, Math.round(p.weight * pick([0.3, 0.5, 2, 3.2], rng) * 10) / 10);
    return w === p.weight ? null : say((v) => L(`Il pèse ${v}.`, `It weighs ${v}.`), fmtWeight(p.weight), fmtWeight(w));
  },
  (p, rng) => {
    const other = pick(POKEMON.filter((x) => !x.abilities.some((a) => p.abilities.includes(a))), rng);
    return say((v) => L(`Il peut avoir le talent ${v}.`, `It can have the ${v} ability.`), pick(p.abilities, rng), pick(other.abilities, rng));
  },
  (p, rng) => {
    if (!p.evolvesFrom) return null;
    const from = POKE_BY_ID[p.evolvesFrom];
    return say((v) => L(`Il évolue à partir de ${v}.`, `It evolves from ${v}.`), from.name, pick(POKEMON.filter((x) => x.gen === p.gen && x.id !== p.id && x.id !== from.id), rng).name);
  },
  (p, rng) => {
    const order = p.stats.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]);
    if (order[0][0] === order[1][0]) return null;
    return say((v) => L(`Sa meilleure statistique : ${v}.`, `Its best stat is ${v}.`), STAT_NAME[order[0][1]], STAT_NAME[pick(order.slice(2), rng)[1]]);
  },
  (p, rng) => {
    const w = weaknesses(p);
    const weak = w.filter((x) => x.x > 1);
    const not = w.filter((x) => x.x <= 1);
    return weak.length ? say((v) => L(`Il craint le type ${v}.`, `It is weak to ${v}.`), TYPES[pick(weak, rng).t].name, TYPES[pick(not, rng).t].name) : null;
  },
  (p, rng) => say((v) => L(`Sa catégorie : ${v}.`, `It is the ${v}.`), p.title, pick(POKEMON.filter((x) => x.title !== p.title), rng).title),
  (p, rng) => say((v) => L(`Le Pokédex le classe dans les Pokémon de couleur ${v.toLowerCase()}.`, `The Pokédex lists its colour as ${v.toLowerCase()}.`), COLOR_NAME[p.color], pick(Object.keys(COLOR_NAME).filter((c) => c !== p.color).map((c) => COLOR_NAME[c]), rng)),
];

function build(rng: () => number): QuizRound[] {
  return shuffle(POKEMON, rng)
    .slice(0, 5)
    .map((p) => {
      const facts: Fact[] = [];
      for (const gen of shuffle(GENERATORS, rng)) {
        const f = gen(p, rng);
        if (f && f.truth !== f.lie) facts.push(f);
        if (facts.length === 3) break;
      }
      const lie = Math.floor(rng() * 3);
      return {
        prompt: (
          <div className="flex items-center justify-center gap-4">
            <PokeImage id={p.id} alt="" variant="art" eager className="h-28 w-28 sm:h-36 sm:w-36" />
            <p className="hh-title text-3xl sm:text-5xl">{p.name}</p>
          </div>
        ),
        options: facts.map((f, i) => (i === lie ? { label: f.lie, correct: true, detail: `${L('En vrai :', 'Actually:')} ${f.truth}` } : { label: f.truth, correct: false, detail: L('C’est vrai.', 'That’s true.') })),
      };
    });
}

export function LiarMode({ meta }: { meta: ModeMeta }) {
  return <RoundQuiz meta={meta as ModeMeta & { key: ModeKey }} build={build} question={L('Quelle affirmation est fausse ?', 'Which statement is false?')} />;
}
