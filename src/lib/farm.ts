import { useEffect, useState } from 'react';
import { POKE_BY_ID } from '../data/pokemon';
import { unlock } from './achievements';
import { giveBonusChest } from './bonus';
import { L } from './i18n';
import { berries, gainBerries, onProfileChange, spendBerries } from './profile';
import { hashString, mulberry32, shuffle, todayKey } from './random';
import type { ModeKey, ResultInput } from './storage';

/* Tout ce qui rapporte des baies en dehors des parties : jardin, excursions, quêtes, cadeau du jour, bonus. */

const read = <T,>(key: string, def: T): T => {
  try {
    return { ...def, ...(JSON.parse(localStorage.getItem(key) ?? '{}') as Partial<T>) };
  } catch {
    return def;
  }
};
const listeners = new Set<() => void>();
const write = (key: string, v: unknown) => {
  localStorage.setItem(key, JSON.stringify(v));
  listeners.forEach((l) => l());
};
/** Re-rendu quand quelque chose change, et chaque seconde si demandé (comptes à rebours). */
export function useFarm(tick = false) {
  const [, set] = useState(0);
  useEffect(() => {
    const on = () => set((n) => n + 1);
    listeners.add(on);
    const off = onProfileChange(on);
    const t = tick ? window.setInterval(on, 1000) : 0;
    return () => {
      listeners.delete(on);
      off();
      window.clearInterval(t);
    };
  }, [tick]);
}
export function fmtLeft(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h} h ${String(m).padStart(2, '0')}`;
  return m ? `${m} min ${String(s % 60).padStart(2, '0')}` : `${s} s`;
}

/* ---------- Jardin ---------- */

export interface Seed {
  id: string;
  name: string;
  minutes: number;
  price: number;
  gives: number;
  color: string;
  dark: string;
}
export const SEEDS: Seed[] = [
  { id: 'dew', name: L('Baie rosée', 'Dewberry'), minutes: 10, price: 15, gives: 40, color: '#5aa9e6', dark: '#2a6db0' },
  { id: 'sun', name: L('Baie soleil', 'Sunberry'), minutes: 60, price: 40, gives: 115, color: '#ffc83d', dark: '#c98510' },
  { id: 'moss', name: L('Baie mousse', 'Mossberry'), minutes: 240, price: 100, gives: 290, color: '#6cc36a', dark: '#2f7f3f' },
  { id: 'ember', name: L('Baie braise', 'Emberberry'), minutes: 480, price: 170, gives: 500, color: '#f2693c', dark: '#a83317' },
  { id: 'moon', name: L('Baie lune', 'Moonberry'), minutes: 1200, price: 320, gives: 980, color: '#9b86e8', dark: '#5540a8' },
];
export const seedById = (id: string) => SEEDS.find((s) => s.id === id)!;

export interface Plot {
  seed: string;
  /** moment où la baie est mûre */
  ready: number;
  watered: boolean;
}
interface Garden {
  plots: (Plot | null)[];
  bag: Record<string, number>;
  harvests: number;
}
const GARDEN = 'hh:garden';
export const MAX_PLOTS = 8;
export const garden = () => read<Garden>(GARDEN, { plots: [null, null, null], bag: { dew: 3 }, harvests: 0 });
export const plotPrice = () => [400, 800, 1500, 2600, 4000][garden().plots.length - 3] ?? 0;

export function addSeeds(id: string, n = 1) {
  const g = garden();
  write(GARDEN, { ...g, bag: { ...g.bag, [id]: (g.bag[id] ?? 0) + n } });
}
export function buyPlot(): boolean {
  const g = garden();
  if (g.plots.length >= MAX_PLOTS || !spendBerries(plotPrice())) return false;
  write(GARDEN, { ...g, plots: [...g.plots, null] });
  return true;
}
/** Plante une graine du sac, ou l'achète si le sac est vide. */
export function plant(i: number, id: string): boolean {
  const g = garden();
  if (g.plots[i]) return false;
  const inBag = g.bag[id] ?? 0;
  if (!inBag && !spendBerries(seedById(id).price)) return false;
  const plots = [...g.plots];
  plots[i] = { seed: id, ready: Date.now() + seedById(id).minutes * 60_000, watered: false };
  write(GARDEN, { ...g, plots, bag: { ...g.bag, [id]: Math.max(0, inBag - 1) } });
  return true;
}
/** Arroser fait gagner un quart du temps restant, une fois par plant. */
export function water(i: number) {
  const g = garden();
  const p = g.plots[i];
  if (!p || p.watered) return;
  const plots = [...g.plots];
  plots[i] = { ...p, watered: true, ready: Math.round(p.ready - Math.max(0, p.ready - Date.now()) * 0.25) };
  write(GARDEN, { ...g, plots });
}
export function harvest(i: number): number {
  const g = garden();
  const p = g.plots[i];
  if (!p || p.ready > Date.now()) return 0;
  const plots = [...g.plots];
  plots[i] = null;
  const harvests = g.harvests + 1;
  write(GARDEN, { ...g, plots, harvests });
  // Une récolte sur cinq est exceptionnelle.
  const n = Math.round(seedById(p.seed).gives * (Math.random() < 0.2 ? 1.5 : 1));
  gainBerries(n);
  unlock('garden_first');
  if (harvests >= 50) unlock('garden_50');
  return n;
}
export const ripeCount = () => garden().plots.filter((p) => p && p.ready <= Date.now()).length;

/* ---------- Excursions ---------- */

export interface Place {
  id: string;
  name: string;
  types: number[];
}
export const PLACES: Place[] = [
  { id: 'woods', name: L('Le bois touffu', 'The thick woods'), types: [12, 7, 18] },
  { id: 'coast', name: L('La crique salée', 'The salty cove'), types: [11, 15, 3] },
  { id: 'crater', name: L('Le cratère tiède', 'The warm crater'), types: [10, 5, 6] },
  { id: 'ruins', name: L('Les ruines muettes', 'The silent ruins'), types: [8, 14, 17] },
  { id: 'pylons', name: L('La plaine aux pylônes', 'The pylon plain'), types: [13, 9, 2] },
];
export const TRIP_HOURS = [1, 4, 8];
const TRIP_BASE: Record<number, number> = { 1: 60, 4: 190, 8: 340 };
export interface Trip {
  place: string;
  ids: string[];
  hours: number;
  back: number;
}
const TRIP = 'hh:trip';
export const trip = (): Trip | null => (read<{ now: Trip | null }>(TRIP, { now: null })).now;
export const matches = (ids: string[], place: string) => ids.filter((id) => POKE_BY_ID[id]?.types.some((t) => PLACES.find((p) => p.id === place)!.types.includes(t))).length;
export const tripGain = (ids: string[], place: string, hours: number) => Math.round(TRIP_BASE[hours] * (0.4 + ids.length * 0.2) * (1 + matches(ids, place) * 0.25));
export function sendTrip(place: string, ids: string[], hours: number) {
  write(TRIP, { now: { place, ids, hours, back: Date.now() + hours * 3_600_000 } });
}
export interface TripReward {
  berries: number;
  seed: Seed | null;
  egg: boolean;
}
export function endTrip(): TripReward | null {
  const t = trip();
  if (!t || t.back > Date.now()) return null;
  write(TRIP, { now: null });
  const n = tripGain(t.ids, t.place, t.hours);
  const seed = Math.random() < 0.6 ? SEEDS[Math.min(SEEDS.length - 1, Math.floor(Math.random() * (1 + t.hours / 2)))] : null;
  const egg = Math.random() < t.hours * 0.045;
  gainBerries(n);
  if (seed) addSeeds(seed.id, 1);
  if (egg) giveBonusChest();
  unlock('trip_first');
  return { berries: n, seed, egg };
}

/* ---------- Quêtes du jour ---------- */

interface QuestDef {
  id: string;
  text: string;
  goal: number;
  reward: number;
  /** progression apportée par une partie */
  gain: (r: ResultInput) => number;
}
const isIn = (...m: ModeKey[]) => (r: ResultInput) => (m.includes(r.mode) ? 1 : 0);
const wonIn = (...m: ModeKey[]) => (r: ResultInput) => (r.won && m.includes(r.mode) ? 1 : 0);
const caught = (r: ResultInput) => (r.won && r.pokemonId ? 1 : 0) + (r.foundIds?.length ?? 0);
const QUESTS: QuestDef[] = [
  { id: 'win3', text: L('Gagne 3 parties', 'Win 3 games'), goal: 3, reward: 90, gain: (r) => (r.won ? 1 : 0) },
  { id: 'daily3', text: L('Termine 3 défis du jour', 'Finish 3 daily challenges'), goal: 3, reward: 110, gain: (r) => (r.daily ? 1 : 0) },
  { id: 'found5', text: L('Trouve 5 Pokémon, dans n’importe quel jeu', 'Find 5 Pokémon in any game'), goal: 5, reward: 100, gain: caught },
  { id: 'ear', text: L('Joue 2 jeux de cris', 'Play 2 cry games'), goal: 2, reward: 80, gain: isIn('cry', 'mix', 'memory') },
  { id: 'eye', text: L('Gagne 2 fois en Gros plan, Silhouette ou Pixel', 'Win twice in Close-up, Silhouette or Pixel'), goal: 2, reward: 100, gain: wonIn('zoom', 'silhouette', 'pixel') },
  { id: 'quick', text: L('Gagne en 3 essais ou moins', 'Win in 3 guesses or fewer'), goal: 1, reward: 120, gain: (r) => (r.won && (r.attempts ?? 99) <= 3 ? 1 : 0) },
  { id: 'types', text: L('Atteins une série de 5 en Duel de types', 'Reach a streak of 5 in Type duel'), goal: 1, reward: 110, gain: (r) => (r.mode === 'types' && (r.value ?? 0) >= 5 ? 1 : 0) },
  { id: 'quiz', text: L('Obtiens 7 sur 10 au quiz', 'Score 7 out of 10 in the quiz'), goal: 1, reward: 100, gain: (r) => (r.mode === 'quiz' && (r.value ?? 0) >= 7 ? 1 : 0) },
  { id: 'rush', text: L('Nomme 8 Pokémon en Survie', 'Name 8 Pokémon in Survival'), goal: 8, reward: 110, gain: (r) => (r.mode === 'rush' ? (r.foundIds?.length ?? 0) : 0) },
  { id: 'classic', text: L('Gagne une partie de Classique', 'Win a Classic game'), goal: 1, reward: 90, gain: wonIn('classic') },
  { id: 'fusion', text: L('Démêle une fusion', 'Untangle a fusion'), goal: 1, reward: 110, gain: wonIn('fusion') },
  { id: 'variety', text: L('Joue 4 parties', 'Play 4 games'), goal: 4, reward: 80, gain: () => 1 },
];
interface QuestState {
  progress: number[];
  claimed: boolean[];
}
const qKey = () => `hh:quests:${todayKey()}`;
const questDefs = () => shuffle(QUESTS, mulberry32(hashString(`quetes-${todayKey()}`))).slice(0, 3);
const questState = () => read<QuestState>(qKey(), { progress: [0, 0, 0], claimed: [false, false, false] });
export const todayQuests = () => {
  const s = questState();
  return questDefs().map((q, i) => ({ ...q, done: Math.min(q.goal, s.progress[i]), claimed: s.claimed[i] }));
};
export function trackQuests(r: ResultInput) {
  const s = questState();
  const progress = questDefs().map((q, i) => s.progress[i] + q.gain(r));
  if (progress.some((p, i) => p !== s.progress[i])) write(qKey(), { ...s, progress });
}
/** Récompense d'une quête. Les trois réunies offrent un œuf. */
export function claimQuest(i: number): { berries: number; egg: boolean } | null {
  const q = todayQuests()[i];
  if (!q || q.claimed || q.done < q.goal) return null;
  const s = questState();
  const claimed = s.claimed.map((c, k) => c || k === i);
  write(qKey(), { ...s, claimed });
  gainBerries(q.reward);
  const egg = claimed.every(Boolean);
  if (egg) {
    giveBonusChest();
    unlock('quests_all');
  }
  return { berries: q.reward, egg };
}
export const questsToClaim = () => todayQuests().filter((q) => !q.claimed && q.done >= q.goal).length;

/* ---------- Cadeau du jour ---------- */

export const GIFTS: { label: string; give: () => void; kind: 'berries' | 'seed' | 'egg' | 'charm' }[] = [
  { kind: 'berries', label: '60', give: () => gainBerries(60) },
  { kind: 'seed', label: L('2 graines', '2 seeds'), give: () => addSeeds('sun', 2) },
  { kind: 'berries', label: '120', give: () => gainBerries(120) },
  { kind: 'egg', label: L('1 œuf', '1 egg'), give: () => giveBonusChest() },
  { kind: 'berries', label: '200', give: () => gainBerries(200) },
  { kind: 'seed', label: L('2 graines', '2 seeds'), give: () => addSeeds('moss', 2) },
  { kind: 'charm', label: L('Œuf et charme', 'Egg and charm'), give: () => (giveBonusChest(), startBoost('charm', 24)) },
];
const GIFT = 'hh:gift';
/** Sept cadeaux, un par jour de visite. Sauter un jour ne fait rien perdre. */
export const gift = () => {
  const g = read(GIFT, { day: 0, last: '' });
  return { next: g.day % 7, ready: g.last !== todayKey(), total: g.day };
};
export function takeGift(): string | null {
  const g = gift();
  if (!g.ready) return null;
  GIFTS[g.next].give();
  write(GIFT, { day: g.total + 1, last: todayKey() });
  if (g.total + 1 >= 7) unlock('gift_7');
  return GIFTS[g.next].label;
}

/* ---------- Bonus temporaires ---------- */

export type Boost = 'charm' | 'double';
const boostKey = (b: Boost) => `hh:boost:${b}`;
export const boostLeft = (b: Boost) => Math.max(0, Number(localStorage.getItem(boostKey(b)) ?? 0) - Date.now());
export function startBoost(b: Boost, hours: number) {
  localStorage.setItem(boostKey(b), String(Date.now() + boostLeft(b) + hours * 3_600_000));
  listeners.forEach((l) => l());
}
/** Baies doublées : ajoute une deuxième fois les points d'une partie, en baies seulement. */
export function applyDouble(points: number) {
  if (boostLeft('double')) gainBerries(Math.round(points));
}

/* ---------- Cueillette ---------- */

const PICK_RUNS = 3;
const pickKey = () => `hh:pick:${todayKey()}`;
export const paidRunsLeft = () => Math.max(0, PICK_RUNS - (Number(localStorage.getItem(pickKey()) ?? 0) || 0));
/** Les trois premières cueillettes du jour paient plein tarif, les suivantes un quart. */
export function endPicking(count: number): number {
  const full = paidRunsLeft() > 0;
  const n = Math.round(count * (full ? 1 : 0.25));
  localStorage.setItem(pickKey(), String((Number(localStorage.getItem(pickKey()) ?? 0) || 0) + 1));
  gainBerries(n);
  if (count >= 100) unlock('pick_100');
  localStorage.setItem('hh:pick:best', String(Math.max(pickBest(), count)));
  return n;
}
export const pickBest = () => Number(localStorage.getItem('hh:pick:best') ?? 0) || 0;
export const canAfford = (n: number) => berries() >= n;
