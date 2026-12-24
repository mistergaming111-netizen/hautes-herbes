import { useEffect, useState } from 'react';
import { unlock } from './achievements';
import { shinySet } from './capture';

const KEY = 'hh:companion';
const FRIEND_KEY = 'hh:friendship';
const listeners = new Set<() => void>();

export const getCompanion = () => localStorage.getItem(KEY);
export function setCompanion(id: string | null) {
  if (id) {
    localStorage.setItem(KEY, id);
    unlock('companion');
  } else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}
export function useCompanion(): { id: string; shiny: boolean } | null {
  const read = () => {
    const id = getCompanion();
    return id ? { id, shiny: shinySet().has(id) } : null;
  };
  const [c, set] = useState(read);
  useEffect(() => {
    const on = () => set(read());
    listeners.add(on);
    return () => {
      listeners.delete(on);
    };
  }, []);
  return c;
}

/** Amitié : monte avec les caresses et les parties jouées ensemble. */
export const friendship = () => Number(localStorage.getItem(FRIEND_KEY) ?? 0) || 0;
export function addFriendship(n: number) {
  const f = friendship() + n;
  localStorage.setItem(FRIEND_KEY, String(f));
  if (f >= 50) unlock('companion_50');
}
