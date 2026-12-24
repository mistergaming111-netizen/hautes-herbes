import { motion } from 'framer-motion';
import { FastForward, Play } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ModeShell } from '../components/ModeShell';
import { PokeImage } from '../components/PokeImage';
import { PokeSearch } from '../components/PokeSearch';
import { endlessLabel, ShareRow } from '../components/ShareRow';
import type { ModeMeta } from '../data/modes';
import { artUrl, POKE_BY_ID } from '../data/pokemon';
import type { Pokemon } from '../data/types';
import { sfx } from '../lib/audio';
import { shareHead } from '../lib/brand';
import { usePool } from '../lib/gen';
import { setMusicTension } from '../lib/music';
import { L, locale } from '../lib/i18n';
import { dailyRng, shuffle } from '../lib/random';
import { loadDaily, recordResult, saveDaily } from '../lib/storage';

const START_MS = 60_000;
const BONUS_MS = 4_000;
const SKIP_MS = 3_000;

interface Saved {
  score: number;
  found: string[];
  maxCombo: number;
  done: boolean;
}

const multiplier = (combo: number) => Math.min(4, 1 + Math.floor(combo / 3) * 0.5);

export function RushMode({ meta }: { meta: ModeMeta }) {
  const [daily, setDaily] = useState(true);
  const [runId, setRunId] = useState(0);
  const pool = usePool(daily);
  const queue = useMemo(() => shuffle(pool, daily ? dailyRng('rush') : Math.random), [daily, runId, pool]);
  const saved = useMemo(() => loadDaily<Saved>('rush'), []);
  const [phase, setPhase] = useState<'intro' | 'play' | 'over'>(saved?.done ? 'over' : 'intro');
  const [idx, setIdx] = useState(0);
  const [ms, setMs] = useState(START_MS);
  const [score, setScore] = useState(saved?.score ?? 0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(saved?.maxCombo ?? 0);
  const [found, setFound] = useState<string[]>(saved?.found ?? []);
  const [shake, setShake] = useState(0);
  const [flash, setFlash] = useState<{ text: string; ok: boolean } | null>(null);
  const endRef = useRef(0);
  const lastTick = useRef(0);
  const recorded = useRef(!!saved?.done);
  const current = queue[idx % queue.length];

  const finish = useCallback(() => {
    setMs(0);
    setPhase('over');
    sfx.defeat();
  }, []);

  useEffect(() => {
    if (phase !== 'play') return;
    const t = window.setInterval(() => {
      const left = endRef.current - performance.now();
      if (left <= 0) return finish();
      setMs(left);
      const sec = Math.ceil(left / 1000);
      setMusicTension(Math.max(0, Math.min(1, (15 - left / 1000) / 12)));
      if (sec <= 10 && sec !== lastTick.current) {
        lastTick.current = sec;
        sfx.tick();
      }
    }, 100);
    return () => {
      window.clearInterval(t);
      setMusicTension(0);
    };
  }, [phase, finish]);

  // Prépare les deux images suivantes pour enchaîner sans attente.
  useEffect(() => {
    if (phase !== 'play') return;
    [1, 2].forEach((k) => {
      new Image().src = artUrl(queue[(idx + k) % queue.length].id);
    });
  }, [phase, idx, queue]);

  useEffect(() => {
    if (phase !== 'over' || recorded.current) return;
    recorded.current = true;
    if (daily) saveDaily<Saved>('rush', { score, found, maxCombo, done: true });
    recordResult({
      mode: 'rush', won: found.length >= 5, daily, points: Math.round(score / 10), value: score, foundIds: found,
      flags: maxCombo >= 18 ? ['combo4'] : [],
    });
  }, [phase, daily, score, found, maxCombo]);

  const start = () => {
    sfx.click();
    recorded.current = false;
    setIdx(0);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setFound([]);
    setFlash(null);
    setMs(START_MS);
    lastTick.current = 0;
    endRef.current = performance.now() + START_MS;
    setPhase('play');
  };

  const onGuess = (p: Pokemon) => {
    if (phase !== 'play') return;
    if (p.id !== current.id) {
      sfx.wrong();
      setCombo(0);
      setShake((s) => s + 1);
      setFlash({ text: L(`Non, ce n’est pas ${p.name}.`, `No, that’s not ${p.name}.`), ok: false });
      return;
    }
    const gained = Math.round(100 * multiplier(combo));
    sfx.correct();
    setScore((s) => s + gained);
    setCombo(combo + 1);
    setMaxCombo((m) => Math.max(m, combo + 1));
    setFound((f) => [...f, p.id]);
    endRef.current += BONUS_MS;
    setFlash({ text: `+${gained}`, ok: true });
    setIdx((i) => i + 1);
  };

  const skip = () => {
    sfx.click();
    endRef.current -= SKIP_MS;
    setCombo(0);
    setFlash({ text: L(`C’était ${current.name}.`, `That was ${current.name}.`), ok: false });
    setIdx((i) => i + 1);
  };

  const load = (d: boolean) => {
    sfx.click();
    const s = d ? loadDaily<Saved>('rush') : null;
    setDaily(d);
    setPhase(s?.done ? 'over' : 'intro');
    recorded.current = !!s?.done;
    setScore(s?.score ?? 0);
    setFound(s?.found ?? []);
    setMaxCombo(s?.maxCombo ?? 0);
    if (!d) setRunId((r) => r + 1);
  };

  const secs = Math.max(0, ms / 1000);
  const low = secs <= 10;
  const mult = multiplier(combo);

  return (
    <ModeShell meta={meta} daily={daily} onDailyChange={(d) => d !== daily && phase !== 'play' && load(d)} gen={phase !== 'play'}>
      {phase === 'intro' && (
        <div className="hh-panel mx-auto max-w-xl p-8 pb-10 text-center">
          <p className="hh-title text-3xl sm:text-4xl">{L('Prêt pour 60 secondes ?', 'Ready for 60 seconds?')}</p>
          <p className="mx-auto mt-3 max-w-md text-ink-2">
            {L('Une image, un nom. Chaque bonne réponse ajoute 4 secondes et fait grimper le multiplicateur.', 'One picture, one name. Each right answer adds 4 seconds and raises the multiplier.')}
            {daily && ` ${L('Le défi du jour ne se joue qu’une fois.', 'The daily challenge can only be played once.')}`}
          </p>
          <button className="hh-btn hh-btn-magic mt-6 !px-10 !py-4 !text-lg" onClick={start} data-testid="rush-start">
            <Play className="h-5 w-5 fill-current" /> {L('C’est parti', 'Let’s go')}
          </button>
        </div>
      )}

      {phase === 'play' && (
        <div className="mx-auto max-w-xl">
          <div className="hh-panel p-4 pb-6">
            <div className="flex items-end justify-between font-display font-extrabold tabular-nums">
              <span className={`text-4xl ${low ? 'text-ko' : 'text-leaf'}`} data-testid="rush-timer">
                {secs.toFixed(1)}
              </span>
              <motion.span key={mult} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className={`text-2xl ${mult > 1 ? 'text-mid' : 'text-ink-3'}`}>
                ×{mult}
              </motion.span>
              <span className="text-4xl" data-testid="rush-score">
                {score}
              </span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-paper-tint">
              <div className={`h-full rounded-full ${low ? 'bg-ko' : 'bg-leaf'}`} style={{ width: `${Math.min(100, (ms / START_MS) * 100)}%` }} />
            </div>
            <div className="mt-4 rounded-[18px] bg-[#e3f1e4]" data-testid="rush-picture">
              <PokeImage key={idx} id={current.id} variant="art" eager className="mx-auto h-52 w-52 sm:h-64 sm:w-64" imgClassName="!duration-100" />
            </div>
            <p className={`mt-3 min-h-[1.5rem] text-center font-bold ${flash?.ok ? 'text-ok' : 'text-ko'}`} aria-live="polite">
              {flash?.text}
            </p>
          </div>
          <div className="mt-4 flex gap-2">
            <div className="flex-1">
              <PokeSearch onSelect={onGuess} shake={shake} textOnly placeholder={L('Vite, son nom !', 'Quick, its name!')} />
            </div>
            <button className="hh-btn-ghost shrink-0" onClick={skip} title={L('Coûte 3 secondes', 'Costs 3 seconds')} data-testid="rush-skip">
              <FastForward className="h-4 w-4" /> {L('Passer', 'Skip')}
            </button>
          </div>
        </div>
      )}

      {phase === 'over' && (
        <div className="hh-panel mx-auto max-w-2xl p-6 pb-9 text-center sm:p-10" data-testid="rush-over">
          <p className="hh-title text-6xl sm:text-7xl">{score.toLocaleString(locale())}</p>
          <p className="mt-2 text-lg text-ink-2">
            {L(`${found.length} Pokémon nommé${found.length > 1 ? 's' : ''}, meilleur enchaînement : ${maxCombo}.`, `${found.length} Pokémon named, best chain: ${maxCombo}.`)}
          </p>
          <div className="my-6 flex flex-wrap justify-center gap-1.5">
            {found.map((id) => (
              <PokeImage key={id} id={id} alt={POKE_BY_ID[id]?.name} className="h-12 w-12" />
            ))}
          </div>
          <ShareRow
            text={[shareHead(meta.name, daily), L(`${score} points, ${found.length} Pokémon`, `${score} points, ${found.length} Pokémon`), '🟩'.repeat(Math.min(found.length, 20))].filter(Boolean).join('\n')}
            onNext={() => load(false)}
            nextLabel={daily ? endlessLabel() : L('Rejouer', 'Play again')}
          />
        </div>
      )}
    </ModeShell>
  );
}
