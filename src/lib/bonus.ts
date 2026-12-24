/** Coffres bonus (module sans dépendance, pour éviter les imports circulaires). */
const BONUS_KEY = 'hh:chest:bonus';

export function bonusChests(): number {
  return Number(localStorage.getItem(BONUS_KEY) ?? '0') || 0;
}

export function setBonusChests(n: number) {
  localStorage.setItem(BONUS_KEY, String(Math.max(0, n)));
  window.dispatchEvent(new Event('hh:chests'));
}

export function giveBonusChest(n = 1) {
  setBonusChests(bonusChests() + n);
}
