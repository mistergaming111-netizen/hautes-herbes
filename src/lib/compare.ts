import { CATEGORY_NAME, COLOR_NAME, type Pokemon } from '../data/types';
import { fmtHeight, fmtWeight, regionName, typeNames } from '../data/pokemon';
import { L } from './i18n';

export type Verdict = 'exact' | 'partial' | 'wrong';

export interface CellResult {
  key: string;
  label: string;
  verdict: Verdict;
  values: string[];
  /** la valeur du Pokémon mystère est plus grande (up) ou plus petite (down) */
  arrow?: 'up' | 'down';
}

function setCompare(a: readonly string[], b: readonly string[]): Verdict {
  if (a.length === b.length && a.every((x) => b.includes(x))) return 'exact';
  return a.some((x) => b.includes(x)) ? 'partial' : 'wrong';
}

const LABEL = {
  types: L('Types', 'Types'), region: L('Région', 'Region'), color: L('Couleur', 'Colour'), stage: L('Stade', 'Stage'),
  category: L('Statut', 'Status'), height: L('Taille', 'Height'), weight: L('Poids', 'Weight'),
};
export const CLASSIC_COLUMNS = ['Pokémon', ...Object.values(LABEL)];

function numeric(key: 'region' | 'stage' | 'height' | 'weight', a: number, b: number, text: string): CellResult {
  return { key, label: LABEL[key], values: [text], verdict: a === b ? 'exact' : 'wrong', arrow: a === b ? undefined : a < b ? 'up' : 'down' };
}

export function comparePokemon(g: Pokemon, t: Pokemon): CellResult[] {
  return [
    { key: 'types', label: LABEL.types, values: typeNames(g), verdict: setCompare(typeNames(g), typeNames(t)) },
    numeric('region', g.gen, t.gen, regionName(g)),
    { key: 'color', label: LABEL.color, values: [COLOR_NAME[g.color]], verdict: g.color === t.color ? 'exact' : 'wrong' },
    numeric('stage', g.stage, t.stage, String(g.stage)),
    { key: 'category', label: LABEL.category, values: [CATEGORY_NAME[g.category]], verdict: g.category === t.category ? 'exact' : 'wrong' },
    numeric('height', g.height, t.height, fmtHeight(g.height)),
    numeric('weight', g.weight, t.weight, fmtWeight(g.weight)),
  ];
}

export const VERDICT_EMOJI: Record<Verdict, string> = { exact: '🟩', partial: '🟧', wrong: '🟥' };
