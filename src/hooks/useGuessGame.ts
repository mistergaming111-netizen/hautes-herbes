import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { POKEMON, POKE_BY_ID } from '../data/pokemon';
import type { Pokemon } from '../data/types';
import { sfx } from '../lib/audio';
import { hashString, isArchive, mulberry32, pick, playKey, yesterdayKey } from '../lib/random';
import { loadDaily, pointsForAttempts, recordResult, saveDaily, type ModeKey } from '../lib/storage';
import { usePool } from '../lib/gen';

export interface GuessState {
  seed: number;
  guesses: string[];
  won: boolean;
  gaveUp: boolean;
  extra: Record<string, string>;
}

function freshState(seed: number): GuessState {
  return { seed, guesses: [], won: false, gaveUp: false, extra: {} };
}

function dailySeed(mode: ModeKey) {
  return hashString(`herbes-${mode}-${playKey()}`);
}

/**
 * Logique commune aux modes « devine le Pokémon ».
 * La graine détermine la cible et les variations (zone de zoom, description…) : en Mode Jour elle
 * est dérivée de la date, donc identique pour tous. En Mode Infini, le choix suit le filtre de région.
 */
export function useGuessGame(mode: ModeKey, filter?: (c: Pokemon) => boolean) {
  // « ?libre=1 » (bouton de la carte) ouvre directement le Mode Infini.
  const [free] = useState(() => !isArchive() && window.location.hash.includes('libre=1'));
  const [daily, setDailyState] = useState(!free);
  const basePool = usePool(daily);
  const pool = useMemo(() => {
    if (!filter) return basePool;
    const f = basePool.filter(filter);
    return f.length ? f : basePool;
  }, [basePool, filter]);
  const [state, setState] = useState<GuessState>(() => free ? freshState(Math.floor(Math.random() * 2 ** 31)) : loadDaily<GuessState>(mode) ?? freshState(dailySeed(mode)));
  const infiniteRef = useRef<GuessState | null>(null);
  const lastTargetRef = useRef<string | null>(null);

  const rngFactory = useCallback(() => {
    const rng = mulberry32(state.seed);
    pick(pool, rng); // consomme le tirage de la cible
    return rng;
  }, [state.seed, pool]);

  const target = useMemo(() => pick(pool, mulberry32(state.seed)), [state.seed, pool]);
  const yesterday = useMemo(() => pick(POKEMON, mulberry32(hashString(`herbes-${mode}-${yesterdayKey()}`))), [mode]);
  const guesses = useMemo(() => state.guesses.map((id) => POKE_BY_ID[id]).filter(Boolean), [state.guesses]);
  const done = state.won || state.gaveUp;

  useEffect(() => {
    if (daily) saveDaily(mode, { ...state, done });
    else infiniteRef.current = state;
  }, [state, daily, mode, done]);

  const newInfinite = useCallback((): GuessState => {
    let seed = Math.floor(Math.random() * 2 ** 31);
    for (let i = 0; i < 10 && pick(pool, mulberry32(seed)).id === lastTargetRef.current; i++) {
      seed = Math.floor(Math.random() * 2 ** 31);
    }
    lastTargetRef.current = pick(pool, mulberry32(seed)).id;
    return freshState(seed);
  }, [pool]);

  // Changement de filtre de région en Mode Infini : nouvelle partie dans le nouveau pool.
  const poolRef = useRef(pool);
  useEffect(() => {
    if (poolRef.current !== pool && !daily) setState(newInfinite());
    poolRef.current = pool;
  }, [pool, daily, newInfinite]);

  const setDaily = useCallback(
    (d: boolean) => {
      if (d === daily) return;
      sfx.click();
      setDailyState(d);
      if (d) setState(loadDaily<GuessState>(mode) ?? freshState(dailySeed(mode)));
      else setState(infiniteRef.current && !(infiniteRef.current.won || infiniteRef.current.gaveUp) ? infiniteRef.current : newInfinite());
    },
    [daily, mode, newInfinite],
  );

  const guess = useCallback(
    (c: Pokemon, flags: string[] = [], multiplier = 1): boolean => {
      if (done || state.guesses.includes(c.id)) return false;
      const correct = c.id === target.id;
      const next: GuessState = { ...state, guesses: [c.id, ...state.guesses], won: correct };
      setState(next);
      if (correct) {
        recordResult({
          mode,
          won: true,
          daily,
          attempts: next.guesses.length,
          points: pointsForAttempts(next.guesses.length) * (daily ? 1.5 : 1) * multiplier,
          pokemonId: target.id,
          flags,
        });
      }
      return correct;
    },
    [done, state, target, mode, daily],
  );

  const giveUp = useCallback(() => {
    if (done) return;
    sfx.defeat();
    setState((s) => ({ ...s, gaveUp: true }));
    recordResult({ mode, won: false, daily, points: 0, attempts: state.guesses.length, pokemonId: target.id, flags: ['giveup'] });
  }, [done, mode, daily, state.guesses.length, target.id]);

  const next = useCallback(() => {
    sfx.click();
    if (!done && !daily && state.guesses.length > 0) recordResult({ mode, won: false, daily: false, points: 0, pokemonId: target.id });
    setState(newInfinite());
  }, [done, daily, state.guesses.length, mode, newInfinite, target.id]);

  const setExtra = useCallback((k: string, v: string) => setState((s) => ({ ...s, extra: { ...s.extra, [k]: v } })), []);

  return {
    daily,
    setDaily,
    target,
    yesterday,
    pool,
    guesses,
    won: state.won,
    gaveUp: state.gaveUp,
    done,
    guess,
    giveUp,
    next,
    rngFactory,
    extra: state.extra,
    setExtra,
    seed: state.seed,
  };
}

export type GuessGame = ReturnType<typeof useGuessGame>;
