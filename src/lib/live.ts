import { unlock } from './achievements';
import { gainXp, levelOf, team, type Mon } from './box';
import { warm } from './nest';
import { gainBerries } from './profile';
import { todayKey } from './random';
import { earnTokens } from './season';
import { get, set } from './store';
import { addPods, addTracks, front, pending, spawn } from './wild';

/* Ce qui se passe après chaque partie : expérience, œufs couvés, traces, série de victoires, flamme et rencontre. */

export interface Aftermath { won: boolean; xp: number; ups: { m: Mon; to: number }[]; combo: number; bonus: number; wild: boolean; eggs: number }
const listeners = new Set<(a: Aftermath) => void>();
export const onAftermath = (l: (a: Aftermath) => void) => (listeners.add(l), () => void listeners.delete(l));
export const combo = () => get('combo', 0);
/** +10 % de baies par victoire d'affilée, plafonné à +50 %. */
export const comboRate = (n: number) => Math.min(5, Math.max(0, n - 1)) * 0.1;

const dayBefore = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return todayKey(d); };
const days = () => get('days', { last: '', n: 0, best: 0 });
/** Jours d'affilée. Un seul jour d'oubli est pardonné. */
export const flame = () => (days().last >= dayBefore(2) ? days().n : 0);
export const flameToday = () => days().last === todayKey();
function burn() {
  if (flameToday()) return;
  const n = flame() + 1;
  set('days', { last: todayKey(), n, best: Math.max(n, days().best) });
  gainBerries(Math.min(100, 20 + n * 5));
  if (n >= 7) unlock('flame_7');
  if (n >= 30) unlock('flame_30');
}
export function startLive() {
  window.addEventListener('hh:result', (e) => {
    const r = (e as CustomEvent<{ won: boolean; daily: boolean; points: number; archive: boolean }>).detail;
    if (r.archive) return;
    burn();
    const now = r.won ? combo() + 1 : 0;
    set('combo', now);
    if (now >= 5) unlock('combo_5');
    if (now >= 10) unlock('combo_10');
    const bonus = r.won ? Math.round(Math.max(0, r.points) * comboRate(now)) : 0;
    if (bonus) gainBerries(bonus);
    // L'expérience suit le niveau de l'équipe : une partie vaut toujours une bonne part de niveau.
    const crew = team();
    const top = crew.reduce((n, m) => Math.max(n, levelOf(m.xp)), 1);
    const xp = crew.length ? Math.round((r.won ? 70 : 30) + top * (r.won ? 5 : 2)) : 0;
    const ups = xp ? gainXp(xp) : [];
    warm();
    addTracks(1);
    addPods('plain', r.won ? 2 : 1);
    earnTokens((r.won ? 2 : 1) + Number(r.daily));
    const wild = !!crew.length && !pending() && Math.random() < (r.won ? 0.6 : 0.3);
    if (wild) spawn(front());
    listeners.forEach((l) => l({ won: r.won, xp, ups, combo: now, bonus, wild, eggs: 0 }));
  });
}
