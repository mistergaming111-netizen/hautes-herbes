import { legends, natives, zoneBy, ZONES, zonesOf, type Zone } from '../data/zones';
import { GENS, type Pokemon } from '../data/types';
import { POKE_BY_ID, statTotal } from '../data/pokemon';
import { addMon, box, type Mon } from './box';
import { giveBonusChest } from './bonus';
import { boostLeft } from './farm';
import { L } from './i18n';
import { gainBerries, spendBerries } from './profile';
import { pick, todayKey } from './random';
import { get, set } from './store';
import { unlock } from './achievements';

/* Îles à explorer : quatre zones par région, un dresseur au bout de chacune, un gardien au bout de l'île. */

export const TO_TRAINER = 3;
interface Trek { seen: Record<string, number>; beat: string[] }
export const trek = () => get<Trek>('trek', { seen: {}, beat: [] });
const at = (id: string) => trek().seen[id] ?? 0;
export const seenIn = at;
export const beaten = (id: string) => trek().beat.includes(id);
export const isleFree = (gen: number) => beaten(`g${gen}`);
export const isleOpen = (gen: number) => gen === 1 || isleFree(gen - 1);
export const zoneOpen = (z: Zone) => (z.k === 0 ? isleOpen(z.gen) : beaten(zonesOf(z.gen)[z.k - 1].id));
export const guardReady = (gen: number) => beaten(zonesOf(gen)[3].id);
export const isles = () => GENS.filter(isleFree).length;
/** Zone la plus avancée : c'est là que surgissent les Pokémon après une partie. */
export const front = (): Zone => [...ZONES].reverse().find(zoneOpen) ?? ZONES[0];
export function markBeaten(id: string) {
  if (!beaten(id)) set('trek', { ...trek(), beat: [...trek().beat, id] });
}

/* Traces : une par partie jouée, cinq offertes chaque jour. */
const MAX_TRACKS = 20;
export const tracks = () => { const t = get('tracks', { day: '', n: 0 }); return t.day === todayKey() ? t.n : Math.min(MAX_TRACKS, t.n + 5); };
export const addTracks = (n: number) => set('tracks', { day: todayKey(), n: Math.max(0, Math.min(MAX_TRACKS, tracks() + n)) });

export interface Wild { id: string; lvl: number; shiny: boolean; zone: string; tries: number; calm: boolean }
export const pending = () => get<Wild | null>('wild', null);
const shinyRate = () => (boostLeft('charm') ? 1 / 40 : 1 / 80);
export function spawn(z: Zone): Wild {
  const rare = isleFree(z.gen) && Math.random() < 0.03 ? legends(z.gen) : [];
  const pool: Pokemon[] = rare.length ? rare : natives(z, isleFree(z.gen) && Math.random() < 0.35);
  // Les formes évoluées sont trois fois plus rares.
  const list = pool.flatMap((p) => (p.stage > 1 ? [p] : [p, p, p]));
  const p = pick(list);
  const w: Wild = { id: p.id, lvl: Math.max(2, z.level + Math.floor(Math.random() * 5) - 2), shiny: Math.random() < shinyRate(), zone: z.id, tries: 0, calm: false };
  set('wild', w);
  return w;
}
export const dismiss = () => set('wild', null);
/** Fouiller une zone coûte une trace : le plus souvent un Pokémon, parfois un œuf ou des baies. */
export function search(z: Zone): { wild?: Wild; egg?: boolean; berries?: number } | null {
  if (!zoneOpen(z) || tracks() < 1) return null;
  addTracks(-1);
  const x = Math.random();
  if (x > 0.97) return giveBonusChest(), { egg: true };
  if (x > 0.88) { const n = 40 + z.level * 2; gainBerries(n); return { berries: n }; }
  set('trek', { ...trek(), seen: { ...trek().seen, [z.id]: at(z.id) + 1 } });
  return { wild: spawn(z) };
}

/* Cosses de capture */
export type Pod = 'plain' | 'firm' | 'gold';
export const PODS: { id: Pod; name: string; skin: string; k: number; price: number }[] = [
  { id: 'plain', name: L('Cosse', 'Pod'), skin: 'grass', k: 1, price: 0 }, { id: 'firm', name: L('Cosse solide', 'Sturdy pod'), skin: 'tide', k: 1.5, price: 60 }, { id: 'gold', name: L('Cosse dorée', 'Golden pod'), skin: 'sunset', k: 2.6, price: 220 },
];
export const bag = () => get<Record<Pod, number>>('pods', { plain: 12, firm: 2, gold: 0 });
export const addPods = (id: Pod, n: number) => set('pods', { ...bag(), [id]: Math.max(0, bag()[id] + n) });
export function buyPods(id: Pod, n: number): boolean {
  const price = (PODS.find((p) => p.id === id)!.price || 12) * n;
  if (!spendBerries(price)) return false;
  addPods(id, n);
  return true;
}
export const CALM = 30;
export function soothe(): boolean {
  const w = pending();
  if (!w || w.calm || !spendBerries(CALM)) return false;
  set('wild', { ...w, calm: true });
  return true;
}
/** Chance de base selon la force du Pokémon. */
export const ease = (id: string) => { const p = POKE_BY_ID[id]; return p.category === 'legendary' || p.category === 'mythical' ? 0.09 : Math.max(0.16, Math.min(0.72, 1.08 - statTotal(p) / 720)); };
/** aim : 0 (raté) à 1 (parfait), selon la taille de l'anneau au lancer. */
export const odds = (w: Wild, pod: Pod, aim: number) => Math.min(0.98, ease(w.id) * PODS.find((p) => p.id === pod)!.k * (1 + aim) * (w.calm ? 1.4 : 1));
export function throwPod(pod: Pod, aim: number): { caught: Mon | null; gone: boolean } | null {
  const w = pending();
  if (!w || bag()[pod] < 1) return null;
  addPods(pod, -1);
  const first = box().length === 0;
  if (first || Math.random() < odds(w, pod, aim)) {
    const m = addMon(w.id, w.lvl, w.shiny, w.zone);
    if (POKE_BY_ID[w.id].category === 'legendary' || POKE_BY_ID[w.id].category === 'mythical') unlock('wild_legend');
    dismiss();
    return { caught: m, gone: false };
  }
  // Il devient nerveux à partir du troisième essai.
  const gone = w.tries >= 2 && Math.random() < 0.3;
  set('wild', gone ? null : { ...w, tries: w.tries + 1 });
  return { caught: null, gone };
}
export const zoneName = (id: string) => (id.includes('-') ? zoneBy(id).name : id);
