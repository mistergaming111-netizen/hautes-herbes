import { unlock } from './achievements';
import { giveBonusChest } from './bonus';
import { startBoost } from './farm';
import { L } from './i18n';
import { gainBerries, grant } from './profile';
import { get, set } from './store';
import { addPods } from './wild';

export type SeasonId = 'winter' | 'spring' | 'summer' | 'fright';
export interface Season { id: SeasonId; name: string; token: string; tokens: string; from: [number, number]; to: [number, number]; text: string }
/** Bornes [mois, jour] comprises. L'hiver enjambe le nouvel an. */
export const SEASONS: Season[] = [
  { id: 'winter', name: L('Première neige', 'First snow'), token: L('flocon', 'snowflake'), tokens: L('flocons', 'snowflakes'), from: [12, 5], to: [1, 8], text: L('La prairie est blanche. Chaque partie ramène des flocons.', 'The meadow is white. Every game brings back snowflakes.') },
  { id: 'spring', name: L('Bal des pétales', 'Petal ball'), token: L('pétale', 'petal'), tokens: L('pétales', 'petals'), from: [3, 20], to: [4, 25], text: L('Tout fleurit d’un coup. Chaque partie ramène des pétales.', 'Everything blooms at once. Every game brings back petals.') },
  { id: 'summer', name: L('Grandes vacances', 'Summer holidays'), token: L('coquillage', 'shell'), tokens: L('coquillages', 'shells'), from: [7, 1], to: [8, 31], text: L('Direction la plage. Chaque partie ramène des coquillages.', 'Off to the beach. Every game brings back shells.') },
  { id: 'fright', name: L('Nuit des citrouilles', 'Pumpkin night'), token: L('citrouille', 'pumpkin'), tokens: L('citrouilles', 'pumpkins'), from: [10, 15], to: [11, 3], text: L('Ça ricane dans l’herbe. Chaque partie ramène des citrouilles.', 'Something giggles in the grass. Every game brings back pumpkins.') },
];
export function season(d = new Date()): Season | null {
  const n = (d.getMonth() + 1) * 100 + d.getDate();
  return SEASONS.find((s) => { const a = s.from[0] * 100 + s.from[1], b = s.to[0] * 100 + s.to[1]; return a <= b ? n >= a && n <= b : n >= a || n <= b; }) ?? null;
}
/** Année de début, pour que l'événement reprenne à zéro l'an prochain. */
const edition = (s: Season, d = new Date()) => `${s.id}:${s.from[0] > s.to[0] && d.getMonth() + 1 <= s.to[0] ? d.getFullYear() - 1 : d.getFullYear()}`;
export const seasonDays = (s: Season, d = new Date()) => { const end = new Date(d.getFullYear() + Number(s.from[0] > s.to[0] && d.getMonth() + 1 >= s.from[0]), s.to[0] - 1, s.to[1] + 1); return Math.max(1, Math.ceil((end.getTime() - d.getTime()) / 86_400_000)); };
export const PRIZES: { at: number; name: string; give: (s: Season) => void }[] = [
  { at: 3, name: L('100 baies', '100 berries'), give: () => gainBerries(100) },
  { at: 8, name: L('5 cosses solides', '5 sturdy pods'), give: () => addPods('firm', 5) },
  { at: 16, name: L('Un œuf mystère', 'A mystery egg'), give: () => giveBonusChest() },
  { at: 28, name: L('Le titre de la fête', 'The event title'), give: (s) => grant(`title:${s.id}`) },
  { at: 45, name: L('3 cosses dorées et un charme', '3 golden pods and a charm'), give: () => (addPods('gold', 3), startBoost('charm', 24)) },
  { at: 70, name: L('Le cadre de la fête', 'The event frame'), give: (s) => (grant(`border:${s.id}`), unlock('season_full')) },
];
export const seasonState = (s: Season) => get(`season:${edition(s)}`, { n: 0, taken: 0 });
export const seasonReady = () => { const s = season(); if (!s) return 0; const x = seasonState(s); return PRIZES.filter((g) => g.at <= x.n).length - x.taken; };
export function earnTokens(n: number) {
  const s = season();
  if (s) set(`season:${edition(s)}`, { ...seasonState(s), n: seasonState(s).n + n });
}
export function takeSeason(): string | null {
  const s = season();
  if (!s || seasonReady() < 1) return null;
  const x = seasonState(s);
  PRIZES[x.taken].give(s);
  set(`season:${edition(s)}`, { ...x, taken: x.taken + 1 });
  return PRIZES[x.taken].name;
}
export const decorOn = () => get('decor', true);
