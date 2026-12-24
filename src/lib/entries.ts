import { getLang } from './i18n';

/** Descriptions lues à la demande sur PokeAPI : rien n'est recopié dans le projet. */
const cache = new Map<string, Promise<string[]>>();

export function loadEntries(id: string): Promise<string[]> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}/`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<{ flavor_text_entries: { flavor_text: string; language: { name: string } }[] }>;
      })
      .then((d) => {
        const clean = d.flavor_text_entries.filter((e) => e.language.name === getLang()).map((e) => e.flavor_text.replace(/\u00ad\s*/g, '').replace(/[\s\f]+/g, ' ').trim());
        return [...new Map(clean.map((t) => [t.toLowerCase(), t])).values()];
      });
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

const CLASS: Record<string, string> = { a: 'aàâä', e: 'eéèêë', i: 'iîï', o: 'oôö', u: 'uùûü', c: 'cç' };

/** Découpe un texte autour du nom du Pokémon (sans tenir compte des accents ni de la casse). */
export function splitName(text: string, name: string): string[] {
  const base = name.replace(/[♀♂]/g, '').trim();
  const src = [...base.normalize('NFD').replace(/[\u0300-\u036f]/g, '')]
    .map((ch) => {
      const c = CLASS[ch.toLowerCase()];
      return c ? `[${c}]` : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('');
  return text.split(new RegExp(src, 'gi'));
}
