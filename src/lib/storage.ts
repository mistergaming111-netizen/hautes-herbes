import { unlock } from './achievements';
import { giveBonusChest } from './bonus';
import { foundSet } from './found';
import { rollShinies, setCatch, shinySet } from './capture';
import { getGen } from './gen';
import { applyDouble, trackQuests } from './farm';
import { weatherNow } from './sky';
import { trackWeekly } from './weekly';
import { isArchive, playKey, todayKey, yesterdayKey } from './random';

export type ModeKey = 'classic' | 'entry' | 'zoom' | 'stats' | 'cry' | 'silhouette' | 'pixel' | 'item' | 'quiz' | 'shiny' | 'liar' | 'sort' | 'rush' | 'mix' | 'memory' | 'types' | 'fusion';

export interface ModeStats {
  played: number;
  wins: number;
  streak: number;
  maxStreak: number;
  lastDailyWin: string | null;
  /** répartition du nombre d'essais (1..6, 7 = 7+) */
  distribution: number[];
  best: number;
}

export interface GlobalStats {
  score: number;
  modes: Record<ModeKey, ModeStats>;
}

const KEY = 'hh:stats:v1';
export const MODE_KEYS: ModeKey[] = ['classic', 'entry', 'zoom', 'stats', 'cry', 'silhouette', 'pixel', 'item', 'quiz', 'shiny', 'liar', 'sort', 'rush', 'mix', 'memory', 'types', 'fusion'];
const MODES = MODE_KEYS;

function emptyMode(): ModeStats {
  return { played: 0, wins: 0, streak: 0, maxStreak: 0, lastDailyWin: null, distribution: [0, 0, 0, 0, 0, 0, 0], best: 0 };
}

const listeners = new Set<() => void>();

export function loadStats(): GlobalStats {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GlobalStats>;
      const modes = {} as Record<ModeKey, ModeStats>;
      MODES.forEach((m) => (modes[m] = { ...emptyMode(), ...(parsed.modes?.[m] ?? {}) }));
      return { score: parsed.score ?? 0, modes };
    }
  } catch {
    /* ignore */
  }
  const modes = {} as Record<ModeKey, ModeStats>;
  MODES.forEach((m) => (modes[m] = emptyMode()));
  return { score: 0, modes };
}

function save(s: GlobalStats) {
  localStorage.setItem(KEY, JSON.stringify(s));
  listeners.forEach((l) => l());
}

export function onStatsChange(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export interface ResultInput {
  mode: ModeKey;
  won: boolean;
  daily: boolean;
  attempts?: number;
  points: number;
  /** pour les modes à score (quiz, survie) */
  value?: number;
  pokemonId?: string;
  /** Pokémon trouvés pendant une Survie */
  foundIds?: string[];
  /** drapeaux pour les succès : hardcore, bw, hint, combo4… */
  flags?: string[];
}

export interface HistoryEntry {
  at: string;
  mode: ModeKey;
  won: boolean;
  daily: boolean;
  attempts?: number;
  points: number;
  value?: number;
  pokemonId?: string;
}

const HISTORY_KEY = 'hh:history:v1';

export function loadHistory(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') as HistoryEntry[];
  } catch {
    return [];
  }
}

/** Points : un essai unique vaut beaucoup, puis décroît. */
export function pointsForAttempts(attempts: number, base = 120): number {
  return Math.max(20, base - (attempts - 1) * 15);
}

export function recordResult(input: ResultInput) {
  // Une partie d'archive compte comme une partie libre : pas d'impact sur les séries quotidiennes.
  const r: ResultInput = isArchive() ? { ...input, daily: false, flags: [...(input.flags ?? []), 'archive'] } : input;
  const s = loadStats();
  const m = s.modes[r.mode];
  m.played += 1;
  s.score += Math.max(0, Math.round(r.points));
  if (r.value !== undefined) m.best = Math.max(m.best, r.value);
  if (r.won) {
    m.wins += 1;
    if (r.attempts) m.distribution[Math.min(r.attempts, 7) - 1] += 1;
    if (r.daily) {
      const today = todayKey();
      m.streak = m.lastDailyWin === yesterdayKey() || m.lastDailyWin === today ? m.streak + (m.lastDailyWin === today ? 0 : 1) : 1;
      m.lastDailyWin = today;
    } else {
      m.streak += 1;
    }
    m.maxStreak = Math.max(m.maxStreak, m.streak);
  } else {
    m.streak = 0;
  }
  const entry: HistoryEntry = {
    at: new Date().toISOString(),
    mode: r.mode,
    won: r.won,
    daily: r.daily,
    attempts: r.attempts,
    points: Math.max(0, Math.round(r.points)),
    value: r.value,
    pokemonId: r.pokemonId,
  };
  localStorage.setItem(HISTORY_KEY, JSON.stringify([entry, ...loadHistory()].slice(0, 60)));
  save(s);
  checkAchievements(r, s);
  trackQuests(r);
  applyDouble(r.points);
  window.dispatchEvent(new CustomEvent('hh:result', { detail: { won: r.won, mode: r.mode, daily: r.daily, points: r.points, archive: !!r.flags?.includes('archive') } }));
}

/** Ensemble persistant de valeurs (Pokémon trouvés, jours joués). */
function addToSet(key: string, values: string[]): number {
  let set: Set<string>;
  try {
    set = new Set(JSON.parse(localStorage.getItem(key) ?? '[]') as string[]);
  } catch {
    set = new Set();
  }
  values.forEach((v) => set.add(v));
  localStorage.setItem(key, JSON.stringify([...set]));
  return set.size;
}

function checkAchievements(r: ResultInput, s: GlobalStats) {
  const flags = new Set(r.flags ?? []);
  const found = [...(r.won && r.pokemonId ? [r.pokemonId] : []), ...(r.foundIds ?? [])];
  const known = foundSet();
  const shiny = rollShinies(found);
  setCatch({ ids: found, fresh: found.filter((id) => !known.has(id)), shiny });
  if (shiny.length) unlock('shiny_first');
  if (shinySet().size >= 10) unlock('shiny_10');
  const caught = addToSet('hh:found:v1', found);
  if (trackWeekly(found)) {
    unlock('weekly_done');
    giveBonusChest();
  }
  for (const n of [25, 100, 250, 500]) if (caught >= n) unlock(`found_${n}`);
  if (caught >= 1025) unlock('found_all');
  if (r.daily && addToSet('hh:daily-days:v1', [todayKey()]) >= 3) unlock('daily_3days');
  const tries = r.attempts ?? 99;
  const clean = !flags.has('hint');
  if (r.won) {
    unlock('premiere');
    const sky = weatherNow();
    if (sky === 'rain') unlock('rain_win');
    if (sky === 'rainbow') unlock('rainbow_win');
    const guess: ModeKey[] = ['classic', 'entry', 'zoom', 'stats', 'cry', 'silhouette', 'pixel'];
    if (tries === 1 && guess.includes(r.mode)) unlock('one_shot');
    if (r.mode === 'classic' && tries <= 3) unlock('classic_3');
    if (r.mode === 'classic' && tries === 1) unlock('classic_1');
    if (flags.has('hardcore')) unlock('hardcore');
    if (flags.has('hardcore') && tries <= 4) unlock('hardcore_4');
    if (r.mode === 'entry' && tries <= 2 && clean) unlock('entry_2');
    if (r.mode === 'zoom' && tries === 1) unlock('zoom_1');
    if (r.mode === 'zoom' && flags.has('bw')) unlock('zoom_bw');
    if (r.mode === 'stats' && tries <= 3) unlock('stats_3');
    if (r.mode === 'cry' && tries <= 2) unlock('cry_2');
    if (r.mode === 'silhouette' && tries === 1) unlock('silhouette_1');
    if (r.mode === 'pixel' && tries <= 2) unlock('pixel_2');
    if (r.mode === 'item' && tries <= 2) unlock('item_2');
    if (r.mode === 'sort' && tries === 1) unlock('sort_1');
    if (!r.daily && getGen()) unlock('gen_filter');
  }
  if (r.mode === 'quiz' && (r.value ?? 0) >= 8) unlock('quiz_8');
  if (r.mode === 'quiz' && r.value === 10) unlock('quiz_10');
  if (r.mode === 'shiny' && r.value === 5) unlock('shiny_5');
  if (r.mode === 'liar' && r.value === 5) unlock('liar_5');
  if (r.mode === 'rush') {
    const n = r.foundIds?.length ?? 0;
    if (n >= 10) unlock('rush_10');
    if (n >= 20) unlock('rush_20');
    if (flags.has('combo4')) unlock('rush_combo');
    if ((r.value ?? 0) >= 6000) unlock('rush_6000');
  }
  if (flags.has('giveup')) unlock('giveup');
  if (new Date().getHours() < 5) unlock('night_owl');
  if (MODES.every((k) => s.modes[k].wins > 0)) unlock('all_modes');
  const streak = Math.max(...MODES.map((k) => s.modes[k].streak));
  for (const n of [3, 7, 15]) if (streak >= n) unlock(`streak_${n}`);
  checkScore(s.score);
  const played = MODES.reduce((n, k) => n + s.modes[k].played, 0);
  if (played >= 50) unlock('played_50');
  if (played >= 200) unlock('played_200');
  window.setTimeout(() => {
    const today = todayKey();
    const doneToday = MODES.filter((k) => isDailyDone(k, today)).length;
    if (doneToday === MODES.length) unlock('daily_all');
    // Œuf bonus pour 5 défis du jour terminés (une fois par jour).
    const flag = `hh:chest:daily5:${today}`;
    if (doneToday >= 5 && !localStorage.getItem(flag)) {
      localStorage.setItem(flag, '1');
      giveBonusChest();
    }
  }, 300);
}

export function addBonusPoints(points: number) {
  const s = loadStats();
  s.score += Math.round(points);
  save(s);
  checkScore(s.score);
}

function checkScore(score: number) {
  if (score >= 1000) unlock('score_1k');
  if (score >= 10000) unlock('score_10k');
  if (score >= 50000) unlock('score_50k');
}

export function bestStreak(s: GlobalStats): number {
  return Math.max(...MODES.map((m) => s.modes[m].streak));
}

/* --- Sauvegarde des parties du jour --- */

export function loadDaily<T>(mode: ModeKey, date = playKey()): T | null {
  try {
    const raw = localStorage.getItem(`hh:daily:${mode}:${date}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveDaily<T>(mode: ModeKey, state: T) {
  localStorage.setItem(`hh:daily:${mode}:${playKey()}`, JSON.stringify(state));
  listeners.forEach((l) => l());
}

export function isDailyDone(mode: ModeKey, date = playKey()): boolean {
  const d = loadDaily<{ done?: boolean }>(mode, date);
  return !!d?.done;
}
