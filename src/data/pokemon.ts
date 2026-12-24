import { getLang, L, locale } from '../lib/i18n';
import { ABILITIES, CHART, DEX } from './dex';
import { ALL_TYPES, REGION, TYPES, type Category, type Pokemon } from './types';

const en = getLang() === 'en';
const CATS: Category[] = ['normal', 'baby', 'legendary', 'mythical'];

/** Certains genres français sont saisis sans le mot « Pokémon » : on l'ajoute. */
function genus(fr: string, e: string) {
  if (en) return e;
  return /pok[ée]mon/i.test(fr) ? fr : `Pokémon ${fr}`;
}

export const POKEMON: Pokemon[] = DEX.map(([num, fr, e, types, gen, color, stage, from, h, w, cat, gFr, gEn, stats, ab]) => ({
  id: String(num),
  num,
  name: en ? e : fr,
  alt: en ? fr : e,
  title: genus(gFr, gEn),
  types,
  gen,
  color,
  stage,
  evolvesFrom: from ? String(from) : null,
  evolvesTo: [],
  height: h / 10,
  weight: w / 10,
  category: CATS[cat],
  stats,
  abilities: ab.map((a) => ABILITIES[a][en ? 1 : 0]),
}));

export const POKE_BY_ID: Record<string, Pokemon> = Object.fromEntries(POKEMON.map((p) => [p.id, p]));
for (const p of POKEMON) if (p.evolvesFrom) POKE_BY_ID[p.evolvesFrom]?.evolvesTo.push(p.id);

const CDN = 'https://cdn.jsdelivr.net/gh/PokeAPI';
export const spriteUrl = (id: string, shiny = false) => `${CDN}/sprites@master/sprites/pokemon/${shiny ? 'shiny/' : ''}${id}.png`;
export const artUrl = (id: string, shiny = false) => `${CDN}/sprites@master/sprites/pokemon/other/official-artwork/${shiny ? 'shiny/' : ''}${id}.png`;
export const cryUrl = (id: string) => `${CDN}/cries@main/cries/pokemon/latest/${id}.ogg`;
export const itemUrl = (id: string) => `${CDN}/sprites@master/sprites/items/${id}.png`;

/** Multiplicateur de dégâts d'un type d'attaque contre un Pokémon (talents ignorés). */
export function effectiveness(attack: number, defender: number[]): number {
  return defender.reduce((m, d) => m * (CHART[attack]?.[d] ?? 1), 1);
}
export const weaknesses = (p: Pokemon) => ALL_TYPES.map((t) => ({ t, x: effectiveness(t, p.types) }));

const num = (n: number) => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
export const fmtHeight = (m: number) => `${num(m)} m`;
export const fmtWeight = (kg: number) => `${num(kg)} kg`;
export const fmtNum = (p: Pokemon) => `n° ${String(p.num).padStart(4, '0')}`.replace('n° ', en ? '#' : 'n° ');
export const typeNames = (p: Pokemon) => p.types.map((t) => TYPES[t].name);
export const regionName = (p: Pokemon) => REGION[p.gen].name;
export const statTotal = (p: Pokemon) => p.stats.reduce((a, b) => a + b, 0);
export const stageName = (s: number) => L(`Stade ${s}`, `Stage ${s}`);

/** Lignée complète, du premier stade aux derniers. */
export function family(p: Pokemon): Pokemon[] {
  let root = p;
  while (root.evolvesFrom && POKE_BY_ID[root.evolvesFrom]) root = POKE_BY_ID[root.evolvesFrom];
  const out: Pokemon[] = [];
  let layer = [root];
  while (layer.length) {
    out.push(...layer);
    layer = layer.flatMap((x) => x.evolvesTo.map((id) => POKE_BY_ID[id]));
  }
  return out;
}
