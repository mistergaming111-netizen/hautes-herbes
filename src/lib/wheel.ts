import { unlock } from './achievements';
import { giveBonusChest } from './bonus';
import { addSeeds } from './farm';
import { L } from './i18n';
import { gainBerries } from './profile';
import { todayKey } from './random';
import { get, set } from './store';
import { addPods, addTracks } from './wild';

/** Huit pétales de même taille, mais pas de même probabilité : les chances sont affichées sous la fleur. */
export const SLICES: { name: string; short: string; w: number; give: () => void }[] = [
  { name: L('50 baies', '50 berries'), short: '50', w: 22, give: () => gainBerries(50) },
  { name: L('5 cosses', '5 pods'), short: L('Cosses', 'Pods'), w: 16, give: () => addPods('plain', 5) },
  { name: L('100 baies', '100 berries'), short: '100', w: 18, give: () => gainBerries(100) },
  { name: L('2 graines de baie mousse', '2 mossberry seeds'), short: L('Graines', 'Seeds'), w: 14, give: () => addSeeds('moss', 2) },
  { name: L('1 200 baies et 3 cosses dorées, le gros lot', '1,200 berries and 3 golden pods, the jackpot'), short: L('Gros lot', 'Jackpot'), w: 2, give: () => (gainBerries(1200), addPods('gold', 3), unlock('wheel_jackpot')) },
  { name: L('3 traces fraîches', '3 fresh tracks'), short: L('Traces', 'Tracks'), w: 14, give: () => addTracks(3) },
  { name: L('Un œuf mystère', 'A mystery egg'), short: L('Œuf', 'Egg'), w: 7, give: () => giveBonusChest() },
  { name: L('220 baies', '220 berries'), short: '220', w: 7, give: () => gainBerries(220) },
];
export const spinsLeft = () => (get('wheel', '') === todayKey() ? 0 : 1);
export function spin(): number | null {
  if (!spinsLeft()) return null;
  set('wheel', todayKey());
  let x = Math.random() * SLICES.reduce((n, s) => n + s.w, 0);
  const i = SLICES.findIndex((s) => (x -= s.w) < 0);
  return i < 0 ? 0 : i;
}
