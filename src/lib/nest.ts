import { POKE_BY_ID } from '../data/pokemon';
import { unlock } from './achievements';
import { addMon, baseOf, monBy, type Mon } from './box';
import { boostLeft } from './farm';
import { spendBerries } from './profile';
import { get, set } from './store';

/* Élevage : les œufs avancent d'un cran à chaque partie jouée, dans n'importe quel jeu. */

export interface Egg { id: string; left: number; need: number; hue: number }
interface Nest { eggs: Egg[]; slots: number; born: number }
export const nest = () => get<Nest>('nest', { eggs: [], slots: 2, born: 0 });
export const MAX_SLOTS = 5;
export const slotPrice = () => [900, 2200, 4500][nest().slots - 2] ?? 0;
export function buySlot(): boolean {
  if (nest().slots >= MAX_SLOTS || !spendBerries(slotPrice())) return false;
  set('nest', { ...nest(), slots: nest().slots + 1 });
  return true;
}
export const LAY = 120;
const need = (id: string) => { const p = POKE_BY_ID[id]; return p.category === 'legendary' || p.category === 'mythical' ? 14 : p.stats.reduce((a, b) => a + b, 0) > 330 ? 6 : 4; };
/** Deux parents : l'œuf vient de l'un des deux, plus souvent du premier. */
export function lay(a: number, b: number): Egg | null {
  const x = monBy(a), y = monBy(b);
  const n = nest();
  if (!x || !y || a === b || n.eggs.length >= n.slots || !spendBerries(LAY)) return null;
  const id = baseOf(Math.random() < 0.6 ? x.id : y.id);
  const egg: Egg = { id, left: need(id), need: need(id), hue: (Number(x.id) * 47 + Number(y.id) * 31) % 360 };
  set('nest', { ...n, eggs: [...n.eggs, egg] });
  unlock('nest_1');
  return egg;
}
export function warm(n = 1) {
  const s = nest();
  if (s.eggs.length) set('nest', { ...s, eggs: s.eggs.map((e) => ({ ...e, left: Math.max(0, e.left - n) })) });
}
export const readyEggs = () => nest().eggs.filter((e) => e.left <= 0).length;
/** Une chance sur N : la série de victoires en cours fait baisser N, jusqu'à 1 sur 8. */
export const shinyIn = () => Math.max(8, Math.round((boostLeft('charm') ? 32 : 64) / (1 + get('combo', 0) * 0.5)));
export function hatch(i: number): Mon | null {
  const s = nest();
  const e = s.eggs[i];
  if (!e || e.left > 0) return null;
  const shiny = Math.random() * shinyIn() < 1;
  set('nest', { ...s, eggs: s.eggs.filter((_, k) => k !== i), born: s.born + 1 });
  unlock('hatch_1');
  if (s.born + 1 >= 20) unlock('hatch_20');
  if (shiny) unlock('hatch_shiny');
  return addMon(e.id, 5, shiny, 'nest');
}
