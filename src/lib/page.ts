import { lazy, type ComponentType } from 'react';

/* Chaque page est un fichier à part : l'accueil s'ouvre vite, le reste se charge en douce ensuite. */
const queue: (() => Promise<unknown>)[] = [];
/* eslint-disable @typescript-eslint/no-explicit-any */
export function page<M, K extends keyof M>(load: () => Promise<M>, name: K): M[K] {
  queue.push(load);
  return lazy(() => load().then((m) => ({ default: m[name] as ComponentType<any> }))) as unknown as M[K];
}
/** Une fois l'accueil affiché, va chercher les autres pages une par une, quand le navigateur ne fait rien. */
export function warm() {
  const net = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (net?.saveData) return;
  const idle = (f: () => void) => { if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(f, { timeout: 4000 }); else window.setTimeout(f, 400); };
  const next = () => { const load = queue.shift(); if (load) load().catch(() => undefined).then(() => idle(next)); };
  window.setTimeout(next, 1500);
}
/** Un onglet resté ouvert pendant une mise à jour cherche des fichiers qui n'existent plus : on recharge, une seule fois. */
export function healStale(key: string) {
  window.addEventListener('vite:preloadError', (e) => {
    const last = Number(sessionStorage.getItem(key) ?? 0);
    if (Date.now() - last < 20_000) return;
    e.preventDefault();
    sessionStorage.setItem(key, String(Date.now()));
    window.location.reload();
  });
}
