/** Pokémon déjà trouvés dans les modes de jeu. */
export function foundSet(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem('hh:found:v1') ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}
