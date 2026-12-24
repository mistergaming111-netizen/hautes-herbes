import { unlock } from './achievements';
import { gainBerries } from './profile';
import { todayKey } from './random';
import { get, set } from './store';

/** Course au fantôme : le meilleur parcours est rejoué en face du joueur. */
export const LAPS = 12;
export const PENALTY = 2000;
export interface Run { at: string; marks: number[] }
/** Fantôme de départ, tant qu'aucun parcours n'est enregistré : une bonne réponse toutes les cinq secondes. */
const HOUSE: Run = { at: '', marks: Array.from({ length: LAPS }, (_, i) => (i + 1) * 5000) };
export const ghost = () => get<Run>('ghost', HOUSE);
/** Avancée (0 à LAPS) à l'instant t, avec une progression continue entre deux réponses. */
export function posAt(marks: number[], t: number): number {
  const i = marks.findIndex((m) => m > t);
  if (i < 0) return marks.length;
  const a = i ? marks[i - 1] : 0;
  return i + Math.min(0.92, (t - a) / (marks[i] - a)) * 0.92;
}
export function finish(marks: number[]): { won: boolean; gap: number; berries: number } {
  const g = ghost();
  const mine = marks[marks.length - 1];
  const theirs = g.marks[g.marks.length - 1];
  const won = mine < theirs;
  if (won) {
    set('ghost', { at: todayKey(), marks } satisfies Run);
    if (g.at) unlock('ghost_1');
  }
  const first = get('ghost:day', '') !== todayKey();
  if (first) set('ghost:day', todayKey());
  const berries = (first ? 60 : 10) + (won ? 50 : 0);
  gainBerries(berries);
  // Une course terminée fait grandir l'équipe comme une partie gagnée.
  window.dispatchEvent(new CustomEvent('hh:result', { detail: { won: true, mode: 'course', daily: false, points: berries, archive: false } }));
  return { won, gap: Math.abs(mine - theirs), berries };
}
