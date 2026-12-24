/** Ligne d'emojis compacte pour le partage (évite les murs de 🟥). */
export function compactTrail(results: boolean[]): string {
  const emojis = results.map((ok) => (ok ? '🟩' : '🟥'));
  if (emojis.length <= 10) return emojis.join('');
  return `${emojis.slice(0, 4).join('')} … +${emojis.length - 6} … ${emojis.slice(-2).join('')}`;
}
