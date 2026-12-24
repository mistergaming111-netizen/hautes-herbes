import { POKEMON, POKE_BY_ID } from '../data/pokemon';
import { ALL_TYPES, REGION, TYPES, type Pokemon } from '../data/types';
import { L } from './i18n';
import { pick, shuffle } from './random';

/** Question éclair à quatre choix, pour la course au fantôme. */
export interface Quick { id: string; text: string; art?: string; dark?: boolean; big?: string; options: { id: string; name?: string; art?: string; color?: string }[]; answer: string }
const KNOWN = POKEMON.filter((p) => p.gen <= 5 || p.category === 'legendary' || p.stage > 1);
const KINDS = ['face', 'name', 'shadow', 'type', 'region', 'heavy', 'title', 'from'] as const;
export function quick(avoid?: string): Quick {
  for (;;) {
    const c = pick(KNOWN);
    if (c.id === avoid) continue;
    const near = shuffle(KNOWN.filter((x) => x.id !== c.id && x.types[0] === c.types[0] && x.evolvesFrom !== c.id && x.id !== c.evolvesFrom));
    if (near.length < 3) continue;
    const names = (list: Pokemon[] = near.slice(0, 3)) => shuffle([c, ...list]).map((x) => ({ id: x.id, name: x.name }));
    const kind = pick(KINDS);
    if (kind === 'face') return { id: c.id, text: L('Qui est-ce ?', 'Who’s this?'), art: c.id, options: names(), answer: c.id };
    if (kind === 'shadow') return { id: c.id, text: L('À qui est cette ombre ?', 'Whose shadow is this?'), art: c.id, dark: true, options: names(), answer: c.id };
    if (kind === 'name') return { id: c.id, text: L('Montre-moi', 'Show me'), big: c.name, options: shuffle([c, ...near.slice(0, 3)]).map((x) => ({ id: x.id, art: x.id })), answer: c.id };
    if (kind === 'type') return { id: c.id, text: L('Quel est son type principal ?', 'What’s its main type?'), art: c.id, big: c.name, options: shuffle([c.types[0], ...shuffle(ALL_TYPES.filter((t) => !c.types.includes(t))).slice(0, 3)]).map((t) => ({ id: String(t), name: TYPES[t].name, color: TYPES[t].color })), answer: String(c.types[0]) };
    if (kind === 'region') return { id: c.id, text: L('De quelle région vient-il ?', 'Which region is it from?'), art: c.id, big: c.name, options: shuffle([c.gen, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((g) => g !== c.gen)).slice(0, 3)]).map((g) => ({ id: String(g), name: REGION[g].name })), answer: String(c.gen) };
    if (kind === 'heavy') {
      const light = shuffle(KNOWN.filter((x) => x.weight * 2 < c.weight)).slice(0, 3);
      if (light.length < 3) continue;
      return { id: c.id, text: L('Lequel est le plus lourd ?', 'Which one is the heaviest?'), options: shuffle([c, ...light]).map((x) => ({ id: x.id, name: x.name, art: x.id })), answer: c.id };
    }
    if (kind === 'title') {
      const others = near.filter((x) => x.title !== c.title).slice(0, 3);
      if (others.length < 3) continue;
      return { id: c.id, text: L('Qui est le', 'Which one is the'), big: `${c.title} ?`.replace(' ?', L(' ?', '?')), options: names(others), answer: c.id };
    }
    const mom = c.evolvesFrom && POKE_BY_ID[c.evolvesFrom];
    if (!mom || mom.id === avoid) continue;
    return { id: c.id, text: L('En qui évolue-t-il ?', 'What does it evolve into?'), art: mom.id, big: mom.name, options: names(near.filter((x) => x.evolvesFrom !== mom.id).slice(0, 3)), answer: c.id };
  }
}
