/** Dernière prise, transmise de l'enregistrement du résultat à l'animation de capture. Sans dépendance. */
export interface Catch {
  ids: string[];
  /** jamais trouvés avant */
  fresh: string[];
  shiny: string[];
  at: number;
}
const SHINY_KEY = 'hh:shiny:v1';
export const SHINY_ODDS = 24;
let last: Catch | null = null;

export function setCatch(c: Omit<Catch, 'at'>) {
  last = { ...c, at: Date.now() };
}
/** Prise toute récente contenant ce Pokémon ; null en revenant sur une partie déjà finie. */
export function recentCatch(id: string): Catch | null {
  return last && last.ids.includes(id) && Date.now() - last.at < 9000 ? last : null;
}

export function shinySet(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SHINY_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}
/** Tire au sort les chromatiques parmi des Pokémon trouvés. Un charme (boutique) double les chances. */
export function rollShinies(ids: string[]): string[] {
  const odds = Number(localStorage.getItem('hh:boost:charm') ?? 0) > Date.now() ? SHINY_ODDS / 2 : SHINY_ODDS;
  const got = ids.filter(() => Math.random() * odds < 1);
  if (got.length) localStorage.setItem(SHINY_KEY, JSON.stringify([...new Set([...shinySet(), ...got])]));
  return got;
}
