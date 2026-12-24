import { L } from './i18n';
import { formatDateFr, playKey } from './random';

export const BRAND = L('Hautes Herbes', 'Tall Grass');

/** Première ligne des textes de partage. */
export const shareHead = (mode: string, daily: boolean) => `🌿 ${BRAND}, ${mode} ${daily ? formatDateFr(playKey()) : '∞'}`;
export const foundIn = (n: number) => `${L('Trouvé en', 'Found in')} ${n} ${L(n > 1 ? 'essais' : 'essai', n > 1 ? 'guesses' : 'guess')}`;
