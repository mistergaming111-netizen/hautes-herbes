import { getLang } from './i18n';

/** Le quadruplé du jour, préparé par le portail : un défi dans chacun des quatre jeux. */
interface Leg { url: string; key: string; name: { fr: string; en: string }; game: { fr: string; en: string } }
const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
export function nextLeg(): { done: number; url: string; name: string; game: string } | null {
  const q = read('bn:today') as { day: string; list: Leg[] } | null;
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (!q || q.day !== day || !Array.isArray(q.list)) return null;
  const left = q.list.filter((x) => !read(x.key)?.done);
  const done = q.list.length - left.length;
  // On n'en parle qu'à ceux qui l'ont commencé.
  if (!done || !left.length) return null;
  const l = getLang();
  return { done, url: left[0].url, name: left[0].name[l], game: left[0].game[l] };
}
