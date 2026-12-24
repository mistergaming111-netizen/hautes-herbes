import { L } from './i18n';
import { BALLS, BORDERS, BURSTS, TITLES, TRAILS, grant, ownedSet, type Cosmetic } from './profile';
import { todayKey } from './random';
import { addBonusPoints } from './storage';
import { unlock } from './achievements';
import { bonusChests, setBonusChests } from './bonus';

export { bonusChests, giveBonusChest } from './bonus';

const LAST_KEY = 'hh:chest:last';

export type ChestReward = { kind: 'berries'; amount: number; label: string } | { kind: 'cosmetic'; item: Cosmetic; label: string };

export function freeChestAvailable(): boolean {
  return localStorage.getItem(LAST_KEY) !== todayKey();
}

export function chestsAvailable(): number {
  return (freeChestAvailable() ? 1 : 0) + bonusChests();
}

/** Fait éclore un œuf : quotidien d'abord, sinon un bonus. Renvoie null s'il n'y en a aucun. */
export function openChest(): ChestReward | null {
  if (freeChestAvailable()) localStorage.setItem(LAST_KEY, todayKey());
  else if (bonusChests() > 0) setBonusChests(bonusChests() - 1);
  else return null;
  unlock('chest_first');
  window.dispatchEvent(new Event('hh:chests'));
  return draw(0.25);
}

/** Œuf doré de la boutique : un objet à coup sûr tant qu'il en reste. */
export const openGolden = () => draw(1);

const LABELS: Record<string, string> = { border: L('Nouveau cadre', 'New frame'), title: L('Nouveau titre', 'New title'), ball: L('Nouvelle cosse', 'New pod'), burst: L('Nouvelle envolée', 'New burst'), trail: L('Nouvelle trace', 'New trail') };

function draw(chance: number): ChestReward {
  const owned = ownedSet();
  const locked = [...BORDERS, ...TITLES, ...BALLS, ...BURSTS, ...TRAILS].filter((c) => c.price > 0 && c.price <= 3000 && !owned.has(c.id));
  if (Math.random() < chance && locked.length) {
    const item = locked[Math.floor(Math.random() * locked.length)];
    grant(item.id);
    return { kind: 'cosmetic', item, label: LABELS[item.kind] };
  }
  const amount = chance === 1 ? 1200 : Math.random() > 0.94 ? 750 : [80, 120, 150, 200, 260, 320][Math.floor(Math.random() * 6)];
  addBonusPoints(amount);
  return { kind: 'berries', amount, label: amount >= 750 ? L('Jackpot de baies !', 'Berry jackpot!') : L('Baies', 'Berries') };
}
