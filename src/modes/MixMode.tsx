import { motion } from 'framer-motion';
import { Check, ChevronRight, Ear, FlipHorizontal2, Play, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Confetti } from '../components/Confetti';
import { ModeShell } from '../components/ModeShell';
import { MuteNotice } from '../components/MuteNotice';
import { PokeImage } from '../components/PokeImage';
import { Steps } from '../components/RoundQuiz';
import { endlessLabel, ShareRow } from '../components/ShareRow';
import type { ModeMeta } from '../data/modes';
import { POKEMON } from '../data/pokemon';
import type { Pokemon } from '../data/types';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { shareHead } from '../lib/brand';
import { loadCry, playCries, stopCries } from '../lib/cry';
import { usePool } from '../lib/gen';
import { L } from '../lib/i18n';
import { dailyRng, shuffle } from '../lib/random';
import { loadDaily, recordResult, saveDaily } from '../lib/storage';

const ROUNDS = 5;
const CHOICES = 6;
const PEEKS = 2;

interface Round {
  pair: Pokemon[];
  choices: Pokemon[];
}
interface Saved {
  /** bonnes réponses par manche : 0, 1 ou 2 */
  results: number[];
  backwards: boolean;
  done: boolean;
}
const build = (pool: Pokemon[], rng: () => number): Round[] => {
  const deck = shuffle(pool.length >= ROUNDS * CHOICES ? pool : POKEMON, rng);
  return Array.from({ length: ROUNDS }, (_, i) => {
    const choices = deck.slice(i * CHOICES, (i + 1) * CHOICES);
    return { pair: choices.slice(0, 2), choices: shuffle(choices, rng) };
  });
};

/** Deux cris joués ensemble : retrouver les deux Pokémon parmi six. */
export function MixMode({ meta }: { meta: ModeMeta }) {
  const [daily, setDaily] = useState(true);
  const [run, setRun] = useState(0);
  const pool = usePool(daily);
  const rounds = useMemo(() => build(pool, daily ? dailyRng('mix') : Math.random), [pool, daily, run]);
  const [saved] = useState(() => loadDaily<Saved>('mix'));
  const [results, setResults] = useState<number[]>(saved?.results ?? []);
  const [backwards, setBackwards] = useState(saved?.backwards ?? false);
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [peeks, setPeeks] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const recorded = useRef(!!saved?.done);
  const index = results.length - (checked ? 1 : 0);
  const done = index >= ROUNDS;
  const round = rounds[Math.min(index, ROUNDS - 1)];
  const total = results.reduce((a, b) => a + b, 0);
  const points = Math.round(results.reduce((a, r) => a + (r === 2 ? 45 : r === 1 ? 12 : 0), 0) * (daily ? 1.5 : 1) * (backwards ? 1.5 : 1));

  useEffect(() => {
    if (!done) round.pair.forEach((p) => loadCry(p.id).catch(() => setFailed(true)));
  }, [round, done]);
  useEffect(() => stopCries, []);
  useEffect(() => {
    if (daily) saveDaily<Saved>('mix', { results, backwards, done: results.length >= ROUNDS });
  }, [daily, results, backwards]);
  useEffect(() => {
    if (!done || recorded.current) return;
    recorded.current = true;
    const won = total >= 6;
    const ids = rounds.flatMap((r, i) => (results[i] === 2 ? r.pair.map((p) => p.id) : []));
    recordResult({ mode: 'mix', won, daily, points, value: total, foundIds: ids });
    if (total === ROUNDS * 2) unlock('mix_perfect');
    if (won && backwards) unlock('mix_backwards');
    if (won) sfx.victory();
    else sfx.defeat();
  }, [done, total, daily, points, backwards, rounds, results]);

  const listen = async (ids: string[]) => {
    setBusy(true);
    try {
      const secs = await playCries(ids, { backwards: ids.length > 1 && backwards });
      window.setTimeout(() => setBusy(false), secs * 1000);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };
  const toggle = (id: string) => {
    if (checked) return void listen([id]);
    sfx.click();
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 2 ? [...p, id] : [p[1], id]));
  };
  const validate = () => {
    const good = picked.filter((id) => round.pair.some((p) => p.id === id)).length;
    setResults((r) => [...r, good]);
    setChecked(true);
    if (good === 2) sfx.correct();
    else sfx.wrong();
  };
  const next = () => {
    sfx.click();
    stopCries();
    setChecked(false);
    setPicked([]);
    setPeeks([]);
    setFailed(false);
  };
  const load = (d: boolean) => {
    sfx.click();
    next();
    const s = d ? loadDaily<Saved>('mix') : null;
    setDaily(d);
    setResults(s?.results ?? []);
    setBackwards(s?.backwards ?? false);
    recorded.current = !!s?.done;
    if (!d) setRun((r) => r + 1);
  };

  return (
    <ModeShell meta={meta} daily={daily} onDailyChange={(d) => d !== daily && load(d)}>
      <MuteNotice />
      <div className="mx-auto max-w-2xl">
        {!done ? (
          <>
            <Steps results={Array.from({ length: ROUNDS }, (_, i) => (results[i] === undefined ? null : results[i] === 2))} />
            <motion.div key={`${run}-${daily}-${index}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="hh-panel p-5 pb-8 sm:p-7 sm:pb-9" data-testid="mix-round">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button className={`hh-btn hh-btn-magic !px-8 !py-4 !text-lg ${busy ? 'animate-pulse' : ''}`} onClick={() => listen(round.pair.map((p) => p.id))} data-testid="mix-play">
                  <Play className="h-5 w-5 fill-current" /> {L('Écouter le mélange', 'Play the mix')}
                </button>
                {results.length === 0 && (
                  <button className={`hh-btn-ghost !py-3 ${backwards ? '!bg-ink-1 !text-paper' : ''}`} aria-pressed={backwards} onClick={() => (sfx.click(), setBackwards(!backwards))} data-testid="mix-backwards">
                    <FlipHorizontal2 className="h-4 w-4" /> {backwards ? L('À l’envers : points ×1,5', 'Backwards: points ×1.5') : L('À l’envers', 'Backwards')}
                  </button>
                )}
              </div>
              {failed && <p className="mt-3 text-center font-bold text-ko">{L('Un cri ne charge pas. Vérifie ta connexion, ou réessaie.', 'A cry won’t load. Check your connection, or try again.')}</p>}
              <p className="mt-6 text-center font-display text-lg font-bold">{checked ? L('Touche une carte pour réécouter son cri', 'Tap a card to hear its cry again') : L('Quels sont ces deux Pokémon ?', 'Which two Pokémon are these?')}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {round.choices.map((p) => {
                  const right = round.pair.includes(p);
                  const on = picked.includes(p.id);
                  const ring = checked ? (right ? 'ring-4 ring-ok' : on ? 'ring-4 ring-ko' : 'opacity-55') : on ? 'ring-4 ring-sun' : '';
                  return (
                    <div key={p.id} className="relative">
                      <button onClick={() => toggle(p.id)} aria-pressed={on} className={`flex w-full flex-col items-center rounded-2xl bg-paper p-2 pb-3 transition hover:bg-paper-tint ${ring}`} data-testid="mix-choice">
                        <PokeImage id={p.id} variant="art" eager className="aspect-square w-full max-w-[120px]" />
                        <span className="mt-1 text-center font-bold leading-tight">{p.name}</span>
                      </button>
                      {checked && (right || on) && <span className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-paper ${right ? 'bg-ok' : 'bg-ko'}`}>{right ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}</span>}
                      {!checked && (peeks.includes(p.id) || peeks.length < PEEKS) && (
                        <button
                          onClick={() => {
                            setPeeks((k) => (k.includes(p.id) ? k : [...k, p.id]));
                            void listen([p.id]);
                          }}
                          title={L(`Écouter ${p.name} seul`, `Hear ${p.name} alone`)}
                          aria-label={L(`Écouter ${p.name} seul`, `Hear ${p.name} alone`)}
                          className={`absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full ${peeks.includes(p.id) ? 'bg-leaf text-paper' : 'bg-paper-3 text-ink-2 hover:bg-sun hover:text-[#10302a]'}`}
                          data-testid="mix-peek"
                        >
                          <Ear className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 flex flex-col items-center gap-3">
                {checked ? (
                  <button className="hh-btn hh-btn-magic" onClick={next} data-testid="mix-next" autoFocus>
                    {index + 1 < ROUNDS ? L('Manche suivante', 'Next round') : L('Voir le résultat', 'See the result')} <ChevronRight className="h-5 w-5" />
                  </button>
                ) : (
                  <>
                    <button className="hh-btn" onClick={validate} disabled={picked.length !== 2} data-testid="mix-validate">
                      {L('Valider les deux', 'Confirm both')}
                    </button>
                    <p className="text-sm text-ink-2">{L(`Écoutes d’un seul cri restantes : ${PEEKS - peeks.length}`, `Single cries left to hear: ${PEEKS - peeks.length}`)}</p>
                  </>
                )}
              </div>
            </motion.div>
          </>
        ) : (
          <div className="hh-panel p-6 pb-9 text-center sm:p-10" data-testid="mix-result">
            <Confetti fire={total >= 8} />
            <p className="hh-title text-5xl sm:text-6xl">{L(`${total} sur ${ROUNDS * 2}`, `${total} out of ${ROUNDS * 2}`)}</p>
            <p className="mb-6 mt-2 text-lg text-ink-2">
              {total === 10 ? L('Oreille absolue !', 'Perfect pitch!') : total >= 6 ? L('Bien entendu.', 'Well heard.') : L('Il faudra tendre l’oreille.', 'You’ll need to listen closer.')} <strong className="text-leaf">+{points} points</strong>
            </p>
            <ShareRow text={[`${shareHead(meta.name, daily)}${backwards ? ' ⏪' : ''}`, `${total}/${ROUNDS * 2}`, results.map((r) => (r === 2 ? '🟩' : r === 1 ? '🟧' : '🟥')).join('')].join('\n')} onNext={() => load(false)} nextLabel={daily ? endlessLabel() : L('Rejouer', 'Play again')} />
          </div>
        )}
      </div>
    </ModeShell>
  );
}
