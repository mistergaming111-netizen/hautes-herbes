import { unlock } from './achievements';
import { giveBonusChest } from './bonus';
import { gainBerries, grant, saveProfile } from './profile';

const KEY = 'hh:badges:v1';
export const FINAL = 'finale';
/** Pokémon à trouver dans une région avant de tenter son épreuve. */
export const TRIAL_NEEDS = 10;

export function badges(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}
/** Enregistre une épreuve réussie. Renvoie les baies gagnées (0 si elle l'était déjà). */
export function winBadge(id: string): number {
  const all = badges();
  if (all.has(id)) return 0;
  all.add(id);
  localStorage.setItem(KEY, JSON.stringify([...all]));
  unlock('badge_1');
  const regions = [...all].filter((b) => b !== FINAL).length;
  if (regions >= 9) unlock('badge_9');
  const prize = id === FINAL ? 2000 : 300;
  gainBerries(prize);
  giveBonusChest(id === FINAL ? 3 : 1);
  if (id === FINAL) {
    grant('title:champion');
    saveProfile({ title: 'title:champion' });
    unlock('badge_final');
  }
  return prize;
}
