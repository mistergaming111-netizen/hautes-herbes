import { useEffect, useState } from 'react';
import { onProfileChange } from './profile';

/** Petites données persistantes (préfixe hh:) avec re-rendu des composants abonnés. */
const listeners = new Set<() => void>();
export function get<T>(key: string, def: T): T {
  try {
    const raw = localStorage.getItem(`hh:${key}`);
    return raw === null ? def : (JSON.parse(raw) as T);
  } catch {
    return def;
  }
}
export function set(key: string, v: unknown) {
  localStorage.setItem(`hh:${key}`, JSON.stringify(v));
  listeners.forEach((l) => l());
}
export function useStore() {
  const [, bump] = useState(0);
  useEffect(() => {
    const on = () => bump((n) => n + 1);
    listeners.add(on);
    const off = onProfileChange(on);
    return () => {
      listeners.delete(on);
      off();
    };
  }, []);
}
