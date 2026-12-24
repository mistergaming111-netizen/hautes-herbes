import { POKE_BY_ID } from '../data/pokemon';
import type { Pokemon } from '../data/types';
import { unlock } from './achievements';
import { shinySet } from './capture';
import { foundSet } from './found';
import { get, set } from './store';

/* La réserve : les Pokémon qui vivent avec le joueur, leur niveau et l'équipe de six. */

export interface Mon { uid: number; id: string; xp: number; shiny: boolean; from: string }
export const MAX_LEVEL = 100;
export const xpAt = (lvl: number) => 4 * lvl * lvl;
export const levelOf = (xp: number) => Math.max(1, Math.min(MAX_LEVEL, Math.floor(Math.sqrt(xp / 4))));
export const levelRatio = (xp: number) => { const l = levelOf(xp); return l >= MAX_LEVEL ? 1 : (xp - xpAt(l)) / (xpAt(l + 1) - xpAt(l)); };
export const baseOf = (id: string): string => { let p: Pokemon = POKE_BY_ID[id]; while (p.evolvesFrom && POKE_BY_ID[p.evolvesFrom]) p = POKE_BY_ID[p.evolvesFrom]; return p.id; };

export const box = () => get<Mon[]>('box', []);
export const monBy = (uid: number) => box().find((m) => m.uid === uid);
export const TEAM = 6;
export const teamIds = () => get<number[]>('team', []);
export const team = () => { const all = box(); return teamIds().map((u) => all.find((m) => m.uid === u)).filter(Boolean) as Mon[]; };
export const setTeam = (uids: number[]) => set('team', uids.slice(0, TEAM));

/** Un Pokémon capturé compte aussi comme trouvé dans l'album. */
function remember(id: string, shiny: boolean) {
  localStorage.setItem('hh:found:v1', JSON.stringify([...new Set([...foundSet(), id])]));
  if (shiny) {
    localStorage.setItem('hh:shiny:v1', JSON.stringify([...new Set([...shinySet(), id])]));
    unlock('shiny_first');
  }
}
export function addMon(id: string, lvl: number, shiny: boolean, from: string): Mon {
  const all = box();
  const m: Mon = { uid: all.reduce((n, x) => Math.max(n, x.uid), 0) + 1, id, xp: xpAt(lvl), shiny, from };
  set('box', [...all, m]);
  if (teamIds().length < TEAM) setTeam([...teamIds(), m.uid]);
  remember(id, shiny);
  const n = all.length + 1;
  if (n >= 2) unlock('wild_1');
  if (n >= 30) unlock('wild_30');
  if (n >= 100) unlock('wild_100');
  return m;
}
export function release(uid: number) {
  if (box().length < 2) return;
  set('box', box().filter((m) => m.uid !== uid));
  setTeam(teamIds().filter((u) => u !== uid));
}
/** Expérience partagée par l'équipe. Renvoie ceux qui ont gagné un niveau. */
export function gainXp(n: number, uids = teamIds()): { m: Mon; to: number }[] {
  const ups: { m: Mon; to: number }[] = [];
  set('box', box().map((m) => {
    if (!uids.includes(m.uid)) return m;
    const next = { ...m, xp: Math.min(xpAt(MAX_LEVEL), m.xp + Math.round(n)) };
    if (levelOf(next.xp) > levelOf(m.xp)) ups.push({ m: next, to: levelOf(next.xp) });
    return next;
  }));
  if (ups.some((u) => u.to >= 50)) unlock('level_50');
  if (ups.some((u) => u.to >= 100)) unlock('level_100');
  return ups;
}
/** Niveau d'évolution, le même pour toutes les espèces : bébés à 10, puis 18, puis 36. */
export const evolveAt = (id: string) => { const p = POKE_BY_ID[id]; return p.category === 'baby' ? 10 : p.evolvesFrom && POKE_BY_ID[p.evolvesFrom]?.category !== 'baby' ? 36 : 18; };
export const canEvolve = (m: Mon) => POKE_BY_ID[m.id].evolvesTo.length > 0 && levelOf(m.xp) >= evolveAt(m.id);
export const evolvable = () => box().filter(canEvolve).length;
export function evolve(uid: number, to: string): Mon | null {
  const m = monBy(uid);
  if (!m || !canEvolve(m) || !POKE_BY_ID[m.id].evolvesTo.includes(to)) return null;
  const next = { ...m, id: to };
  set('box', box().map((x) => (x.uid === uid ? next : x)));
  remember(to, m.shiny);
  unlock('evolve_1');
  return next;
}
/** Six plus hauts niveaux, à forces voisines les plus solides. */
export const bestTeam = () => [...box()].sort((a, b) => b.xp - a.xp || total(b) - total(a)).slice(0, TEAM).map((m) => m.uid);
const total = (m: Mon) => POKE_BY_ID[m.id].stats.reduce((a, b) => a + b, 0);

/** Un trio de départ par région. */
export const STARTERS: Record<number, string[]> = { 1: ['1', '4', '7'], 2: ['152', '155', '158'], 3: ['252', '255', '258'], 4: ['387', '390', '393'], 5: ['495', '498', '501'], 6: ['650', '653', '656'], 7: ['722', '725', '728'], 8: ['810', '813', '816'], 9: ['906', '909', '912'] };
