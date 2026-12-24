import { useEffect, useMemo, useState } from 'react';
import { POKEMON } from '../data/pokemon';
import { GENS } from '../data/types';

/** Filtre de génération des parties en Mode Infini (0 = toutes). */
const KEY = 'hh:gen';
const listeners = new Set<(g: number) => void>();

export function getGen(): number {
  const g = Number(localStorage.getItem(KEY));
  return GENS.includes(g) ? g : 0;
}

export function setGen(g: number) {
  localStorage.setItem(KEY, String(g));
  listeners.forEach((l) => l(g));
}

export function useGen(): [number, (g: number) => void] {
  const [g, set] = useState(getGen);
  useEffect(() => {
    listeners.add(set);
    return () => {
      listeners.delete(set);
    };
  }, []);
  return [g, setGen];
}

/** Pokémon jouables : tous en Mode Jour, filtrés par génération en Mode Infini. */
export function usePool(daily: boolean) {
  const [gen] = useGen();
  return useMemo(() => (daily || !gen ? POKEMON : POKEMON.filter((p) => p.gen === gen)), [daily, gen]);
}
