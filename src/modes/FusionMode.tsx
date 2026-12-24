import { motion } from 'framer-motion';
import { Combine, Droplets, Flag, Tag } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { STAGE } from '../components/Clues';
import { Confetti } from '../components/Confetti';
import { Hint } from '../components/Hint';
import { ModeShell } from '../components/ModeShell';
import { PokeImage } from '../components/PokeImage';
import { PokeSearch } from '../components/PokeSearch';
import { endlessLabel, ShareRow } from '../components/ShareRow';
import { TypeBadge } from '../components/TypeBadge';
import { GuessTrail } from '../components/WrongGuesses';
import type { ModeMeta } from '../data/modes';
import { POKE_BY_ID, POKEMON } from '../data/pokemon';
import type { Pokemon } from '../data/types';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { foundIn, shareHead } from '../lib/brand';
import { recentCatch } from '../lib/capture';
import { playCries } from '../lib/cry';
import { usePool } from '../lib/gen';
import { L } from '../lib/i18n';
import { hashString, mulberry32, playKey, shuffle } from '../lib/random';
import { loadDaily, pointsForAttempts, recordResult, saveDaily } from '../lib/storage';

interface State {
  seed: number;
  guesses: string[];
  gaveUp: boolean;
}
const today = (): State => loadDaily<State>('fusion') ?? { seed: hashString(`herbes-fusion-${playKey()}`), guesses: [], gaveUp: false };
const fresh = (): State => ({ seed: Math.floor(Math.random() * 2 ** 31), guesses: [], gaveUp: false });

/** Début du premier nom, fin du second. */
function fuseName(a: string, b: string) {
  const head = a.slice(0, Math.ceil(a.length / 2));
  return head + b.slice(Math.floor(b.length / 2)).toLowerCase();
}

/** Haut d'un Pokémon, bas d'un autre : les deux sont à trouver. */
export function FusionMode({ meta }: { meta: ModeMeta }) {
  const [daily, setDaily] = useState(true);
  const pool = usePool(daily);
  const [state, setState] = useState<State>(today);
  const [shake, setShake] = useState(0);
  const pair = useMemo(() => shuffle(pool.length > 1 ? pool : POKEMON, mulberry32(state.seed)).slice(0, 2), [pool, state.seed]);
  const hit = pair.map((p) => state.guesses.includes(p.id));
  const won = hit[0] && hit[1];
  const done = won || state.gaveUp;
  const misses = state.guesses.filter((id) => !pair.some((p) => p.id === id)).length;
  // Deux Pokémon à trouver : le score parfait se fait en deux propositions.
  const points = won ? Math.round(pointsForAttempts(misses + 1, 170) * (daily ? 1.5 : 1)) : 0;
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (daily) saveDaily('fusion', { ...state, done });
  }, [state, daily, done]);
  const poolRef = useRef(pool);
  useEffect(() => {
    if (poolRef.current !== pool && !daily) setState(fresh());
    poolRef.current = pool;
  }, [pool, daily]);

  const guess = (p: Pokemon) => {
    if (done) return;
    const guesses = [p.id, ...state.guesses];
    setState({ ...state, guesses });
    if (!pair.some((x) => x.id === p.id)) {
      sfx.wrong();
      setShake((s) => s + 1);
      return;
    }
    if (!pair.every((x) => guesses.includes(x.id))) return sfx.correct();
    recordResult({ mode: 'fusion', won: true, daily, attempts: guesses.length, points: pointsForAttempts(misses + 1, 170) * (daily ? 1.5 : 1), foundIds: pair.map((x) => x.id) });
    if (misses === 0) unlock('fusion_perfect');
    sfx.victory();
    window.setTimeout(() => {
      result.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      playCries(pair.map((x) => x.id)).catch(() => {});
    }, 1400);
  };
  const giveUp = () => {
    sfx.defeat();
    setState((s) => ({ ...s, gaveUp: true }));
    recordResult({ mode: 'fusion', won: false, daily, points: 0, attempts: state.guesses.length, flags: ['giveup'] });
  };
  const load = (d: boolean) => {
    sfx.click();
    setDaily(d);
    setState(d ? today() : fresh());
  };
  const guesses = state.guesses.map((id) => POKE_BY_ID[id]).filter(Boolean);
  const half = [L('Le haut', 'Top half'), L('Le bas', 'Bottom half')];

  return (
    <ModeShell meta={meta} daily={daily} onDailyChange={(d) => d !== daily && load(d)}>
      <Confetti fire={won} />
      <div className="hh-panel mx-auto w-full max-w-[calc(max(270px,min(420px,46vh))+24px)] p-3 pb-5" data-testid="fusion-board">
        <div className={STAGE}>
          {pair.map((p, i) => (
            <PokeImage key={`${state.seed}-${p.id}`} id={p.id} variant="art" eager className="!absolute inset-3" imgStyle={{ clipPath: i ? 'inset(50% 0 0 0)' : 'inset(0 0 50% 0)' }} />
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {pair.map((p, i) => (
            <div key={i} className={`rounded-2xl px-3 py-2 text-center ${hit[i] ? 'bg-ok text-paper' : 'bg-paper'}`} data-testid="fusion-half">
              <span className={`block text-sm ${hit[i] ? '' : 'text-ink-2'}`}>{half[i]}</span>
              <strong className="font-display text-lg leading-tight">{hit[i] || done ? p.name : '?'}</strong>
            </div>
          ))}
        </div>
      </div>
      {!done && (
        <div className="mx-auto mt-6 max-w-xl space-y-4">
          <PokeSearch onSelect={guess} exclude={state.guesses} shake={shake} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <Hint key={`t${state.seed}`} icon={Droplets} label="Types" unlockAt={3} current={misses}>
              {pair.map((p, i) => (
                <span key={p.id} className="mb-1 flex flex-wrap items-center gap-1.5 text-sm">
                  {half[i]} {p.types.map((t) => <TypeBadge key={t} t={t} small />)}
                </span>
              ))}
            </Hint>
            <Hint key={`n${state.seed}`} icon={Tag} label={L('Nom de la fusion', 'Fusion name')} unlockAt={5} current={misses}>
              <strong className="font-display text-xl">{fuseName(pair[0].name, pair[1].name)}</strong>
            </Hint>
          </div>
          {state.guesses.length > 0 && (
            <div className="flex justify-center">
              <button className="hh-btn-ghost" onClick={giveUp} data-testid="giveup-btn">
                <Flag className="h-4 w-4" /> {L('Abandonner', 'Give up')}
              </button>
            </div>
          )}
        </div>
      )}
      <GuessTrail guesses={guesses} targetId={pair.map((p) => p.id).join()} hits={pair.map((p) => p.id)} />
      {done && (
        <motion.div ref={result} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="hh-panel mx-auto mt-8 max-w-2xl p-6 pb-9 text-center" data-testid="fusion-result">
          <p className={`font-display text-lg font-bold ${won ? 'text-ok' : 'text-ko'}`}>{won ? L('Démêlés ! Voici', 'Untangled! Meet') : L('Raté, c’était', 'Missed it, it was')}</p>
          <h2 className="hh-title flex items-center justify-center gap-3 break-words text-4xl sm:text-5xl">
            <Combine className="h-8 w-8 shrink-0 text-leaf" /> {fuseName(pair[0].name, pair[1].name)}
          </h2>
          <div className="my-5 grid grid-cols-2 gap-3">
            {pair.map((p) => (
              <a key={p.id} href={`#/pokedex?p=${p.id}`} className="rounded-2xl bg-paper p-3 hover:bg-paper-tint">
                <PokeImage id={p.id} alt={p.name} variant="art" shiny={!!recentCatch(p.id)?.shiny.includes(p.id)} eager className="mx-auto aspect-square w-full max-w-[170px]" />
                <strong className="mt-1 block">{p.name}</strong>
              </a>
            ))}
          </div>
          {won && <p className="mb-5 text-lg"><strong className="font-display text-2xl text-leaf">+{points}</strong> points</p>}
          <ShareRow
            text={[shareHead(meta.name, daily), won ? foundIn(state.guesses.length) : L('Ils se sont échappés !', 'They got away!'), [...state.guesses].reverse().slice(0, 14).map((id) => (pair.some((p) => p.id === id) ? '🟩' : '🟥')).join('')].join('\n')}
            onNext={() => load(false)}
            nextLabel={daily ? endlessLabel() : L('Fusion suivante', 'Next fusion')}
          />
        </motion.div>
      )}
    </ModeShell>
  );
}
