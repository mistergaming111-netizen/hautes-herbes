import { POKE_BY_ID } from '../data/pokemon';

export const WEEKLY_GOAL = 8;
/** Types mis à l'honneur, un par semaine. */
const ROTATION = [12, 10, 11, 13, 7, 14, 6, 16, 8, 18, 5, 15, 2, 17, 3, 9, 4, 1];

/** Numéro de semaine ISO, ex. « 2026-W51 ». */
export function weekKey(d = new Date()): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((date.getTime() - yearStart) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function weeklyType(key = weekKey()): number {
  const [y, w] = key.split('-W').map(Number);
  return ROTATION[(y * 53 + w) % ROTATION.length];
}

const storeKey = () => `hh:weekly:${weekKey()}`;

export function weeklyFound(): string[] {
  try {
    return JSON.parse(localStorage.getItem(storeKey()) ?? '[]') as string[];
  } catch {
    return [];
  }
}

/** Ajoute les Pokémon trouvés du type de la semaine. Renvoie true si l'objectif vient d'être atteint. */
export function trackWeekly(ids: string[]): boolean {
  const type = weeklyType();
  const found = new Set(weeklyFound());
  const before = found.size;
  ids.forEach((id) => {
    if (POKE_BY_ID[id]?.types.includes(type)) found.add(id);
  });
  if (found.size === before) return false;
  localStorage.setItem(storeKey(), JSON.stringify([...found]));
  return before < WEEKLY_GOAL && found.size >= WEEKLY_GOAL;
}

/** Jours restants avant la fin de la semaine (dimanche soir). */
export function daysLeftInWeek(): number {
  return 8 - (new Date().getDay() || 7);
}
