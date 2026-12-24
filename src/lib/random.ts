/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Date locale au format AAAA-MM-JJ. */
export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}

export function formatDateFr(key: string): string {
  const [y, m, d] = key.split('-');
  return localStorage.getItem('hh:lang') === 'en' ? `${m}/${d}/${y}` : `${d}/${m}/${y}`;
}

/* --- Archives : rejouer le défi d'un jour passé --- */
let playDate: string | null = null;

/** Définit la date jouée (null = aujourd'hui). Refuse le futur et au-delà de 30 jours. */
export function setPlayDate(d: string | null) {
  playDate = d && isArchiveDate(d) ? d : null;
}

export function isArchiveDate(d: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  return archiveDays().includes(d);
}

/** Les 30 jours précédant aujourd'hui, du plus récent au plus ancien. */
export function archiveDays(n = 30): string[] {
  const out: string[] = [];
  for (let i = 1; i <= n; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push(todayKey(d));
  }
  return out;
}

/** Date du défi en cours : aujourd'hui, ou le jour d'archive rejoué. */
export function playKey(): string {
  return playDate ?? todayKey();
}

export function isArchive(): boolean {
  return playDate !== null;
}

/** Graine du jour pour un mode donné : identique pour tous les joueurs. */
export function dailyRng(mode: string, date = playKey()): () => number {
  return mulberry32(hashString(`herbes-${mode}-${date}`));
}

export function pick<T>(arr: readonly T[], rng: () => number = Math.random): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function shuffle<T>(arr: readonly T[], rng: () => number = Math.random): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function msUntilMidnight(): number {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next.getTime() - now.getTime();
}
