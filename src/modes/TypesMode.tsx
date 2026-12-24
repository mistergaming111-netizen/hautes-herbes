import { motion } from 'framer-motion';
import { ChevronRight, Play, Shield } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Confetti } from '../components/Confetti';
import { ModeShell } from '../components/ModeShell';
import { PokeImage } from '../components/PokeImage';
import { endlessLabel, ShareRow } from '../components/ShareRow';
import { TypeBadge } from '../components/TypeBadge';
import type { ModeMeta } from '../data/modes';
import { effectiveness, POKEMON } from '../data/pokemon';
import { TYPES, type Pokemon } from '../data/types';
import { useStats } from '../hooks/useStats';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { shareHead } from '../lib/brand';
import { L } from '../lib/i18n';
import { setMusicTension } from '../lib/music';
import { dailyRng, pick, shuffle } from '../lib/random';
import { loadDaily, recordResult, saveDaily } from '../lib/storage';

/** Meilleur multiplicateur de l'attaquant avec un de ses propres types. */
const best = (a: Pokemon, d: Pokemon) => a.types.map((t) => ({ t, x: effectiveness(t, d.types) })).sort((p, q) => q.x - p.x)[0];

interface Fight {
  foe: Pokemon;
  team: Pokemon[];
  answer: number;
}
function makeFight(rng: () => number): Fight {
  for (;;) {
    const foe = pick(POKEMON, rng);
    const deck = shuffle(POKEMON, rng).slice(0, 120);
    const strong = deck.find((p) => best(p, foe).x >= 2);
    const weak = deck.filter((p) => best(p, foe).x <= 1).slice(0, 3);
    if (!strong || weak.length < 3) continue;
    const team = shuffle([strong, ...weak], rng);
    return { foe, team, answer: team.indexOf(strong) };
  }
}
const roundMs = (n: number) => Math.max(5000, 12000 - n * 450);

interface Saved {
  streak: number;
  done: boolean;
}

/** Choisir vite le Pokémon qui a l'avantage. La première erreur arrête la série. */
export function TypesMode({ meta }: { meta: ModeMeta }) {
  useStats();
  const [daily, setDaily] = useState(true);
  const [saved] = useState(() => loadDaily<Saved>('types'));
  const [run, setRun] = useState(0);
  const rng = useMemo(() => (daily ? dailyRng('types') : Math.random), [daily, run]);
  const [phase, setPhase] = useState<'intro' | 'play' | 'shown' | 'over'>(saved?.done ? 'over' : 'intro');
  const [streak, setStreak] = useState(saved?.streak ?? 0);
  const [fight, setFight] = useState<Fight | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [left, setLeft] = useState(1);
  const end = useRef(0);
  const points = Math.round(streak * 14 * (daily ? 1.5 : 1));

  const begin = (n: number) => {
    const f = makeFight(rng);
    setFight(f);
    setPicked(null);
    setLeft(1);
    end.current = performance.now() + roundMs(n);
    setPhase('play');
  };
  const start = () => {
    sfx.click();
    setStreak(0);
    begin(0);
    // Le défi du jour est entamé : recharger la page ne redonne pas une chance.
    if (daily) saveDaily<Saved>('types', { streak: 0, done: true });
  };
  const answer = (i: number | null) => {
    if (phase !== 'play' || !fight) return;
    setPicked(i ?? -1);
    setPhase('shown');
    if (i === fight.answer) {
      sfx.correct();
      setStreak((s) => s + 1);
      if (daily) saveDaily<Saved>('types', { streak: streak + 1, done: true });
    } else sfx.wrong();
  };
  const answerRef = useRef(answer);
  answerRef.current = answer;

  useEffect(() => {
    if (phase !== 'play') return;
    const total = roundMs(streak);
    const t = window.setInterval(() => {
      const k = (end.current - performance.now()) / total;
      setLeft(Math.max(0, k));
      setMusicTension(k < 0.35 ? 1 : 0);
      if (k <= 0) answerRef.current(null);
    }, 80);
    return () => {
      window.clearInterval(t);
      setMusicTension(0);
    };
  }, [phase, streak]);
  // Raccourcis clavier : 1 à 4.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 4) answerRef.current(n - 1);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const right = fight && picked === fight.answer;
  const next = () => {
    sfx.click();
    if (right) return begin(streak);
    setPhase('over');
    recordResult({ mode: 'types', won: streak >= 5, daily, points, value: streak });
    if (streak >= 10) unlock('types_10');
    if (streak >= 20) unlock('types_20');
    if (streak >= 5) sfx.victory();
    else sfx.defeat();
  };
  const load = (d: boolean) => {
    sfx.click();
    const s = d ? loadDaily<Saved>('types') : null;
    setDaily(d);
    setRun((r) => r + 1);
    setFight(null);
    setStreak(s?.streak ?? 0);
    setPhase(s?.done ? 'over' : 'intro');
  };
  const round = streak + (phase === 'shown' && right ? 0 : 1);
  const hideFoe = round > 5 && phase === 'play';
  const hideTeam = round > 10 && phase === 'play';
  const matchup = (p: Pokemon) => {
    const b = best(p, fight!.foe);
    return `${TYPES[b.t].name} ×${b.x}`;
  };

  return (
    <ModeShell meta={meta} daily={daily} onDailyChange={(d) => d !== daily && (phase === 'intro' || phase === 'over') && load(d)} gen={false}>
      {phase === 'intro' && (
        <div className="hh-panel mx-auto max-w-xl p-8 pb-10 text-center">
          <p className="hh-title text-3xl sm:text-4xl">{L('Qui a l’avantage ?', 'Who has the edge?')}</p>
          <p className="mx-auto mt-3 max-w-md text-ink-2">{L('Un adversaire, quatre Pokémon. Un seul peut lui faire au moins le double de dégâts avec son propre type. Une erreur et la série s’arrête.', 'One opponent, four Pokémon. Only one can deal at least double damage with its own type. One mistake ends the run.')}</p>
          <button className="hh-btn hh-btn-magic mt-6 !px-10 !py-4 !text-lg" onClick={start} data-testid="types-start">
            <Play className="h-5 w-5 fill-current" /> {L('C’est parti', 'Let’s go')}
          </button>
        </div>
      )}
      {fight && (phase === 'play' || phase === 'shown') && (
        <motion.div key={fight.foe.id + streak} className="mx-auto max-w-3xl" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="hh-panel p-4 pb-7 text-center sm:p-6 sm:pb-8" data-testid="types-foe">
            <div className="flex items-center justify-between font-display text-lg font-bold">
              <span>{L('Adversaire', 'Opponent')} {round}</span>
              <span className="text-leaf">{L('Série', 'Streak')} {streak}</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-paper-tint">
              <div className={`h-full rounded-full ${left < 0.35 ? 'bg-ko' : 'bg-leaf'}`} style={{ width: `${left * 100}%` }} />
            </div>
            <motion.div initial={{ x: 60 }} animate={{ x: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
              <PokeImage id={fight.foe.id} variant="art" eager className="mx-auto mt-3 h-40 w-40 sm:h-48 sm:w-48" />
            </motion.div>
            <p className="hh-title text-3xl">{fight.foe.name}</p>
            <div className="mt-2 flex min-h-[28px] justify-center gap-2">{hideFoe ? <span className="hh-chip !text-sm"><Shield className="h-4 w-4" /> {L('Types cachés', 'Types hidden')}</span> : fight.foe.types.map((t) => <TypeBadge key={t} t={t} />)}</div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {fight.team.map((p, i) => {
              const shown = phase === 'shown';
              const state = !shown ? 'hover:-translate-y-1' : i === fight.answer ? 'ring-4 ring-ok' : i === picked ? 'hh-shake ring-4 ring-ko' : 'opacity-60';
              return (
                <button key={p.id} disabled={shown} onClick={() => answer(i)} className={`hh-panel flex flex-col items-center p-3 pb-5 transition ${state}`} data-testid="types-choice">
                  <PokeImage id={p.id} variant="art" eager className="h-24 w-24 sm:h-28 sm:w-28" />
                  <span className="mt-1 font-display font-bold leading-tight">{p.name}</span>
                  <span className="mt-1.5 flex min-h-[22px] flex-wrap justify-center gap-1">{shown ? <span className="hh-chip">{matchup(p)}</span> : !hideTeam && p.types.map((t) => <TypeBadge key={t} t={t} small />)}</span>
                </button>
              );
            })}
          </div>
          {phase === 'shown' && (
            <div className="mt-5 flex flex-col items-center gap-3 text-center">
              <p className={`rounded-2xl bg-paper-3 px-5 py-2 font-bold ${right ? 'text-ok' : 'text-ko'}`}>
                {right ? L('Bien vu !', 'Nice!') : picked === -1 ? L('Trop tard !', 'Too late!') : L('Raté !', 'Missed!')} {L(`${fight.team[fight.answer].name} avait l’avantage.`, `${fight.team[fight.answer].name} had the edge.`)}
              </p>
              <button className="hh-btn hh-btn-magic" onClick={next} data-testid="types-next" autoFocus>
                {right ? L('Adversaire suivant', 'Next opponent') : L('Voir le résultat', 'See the result')} <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </motion.div>
      )}
      {phase === 'over' && (
        <div className="hh-panel mx-auto max-w-2xl p-6 pb-9 text-center sm:p-10" data-testid="types-over">
          <Confetti fire={streak >= 10} />
          <p className="hh-title text-6xl sm:text-7xl">{streak}</p>
          <p className="mb-6 mt-2 text-lg text-ink-2">
            {L(streak > 1 ? 'adversaires battus d’affilée.' : 'adversaire battu.', streak === 1 ? 'opponent beaten.' : 'opponents beaten in a row.')} <strong className="text-leaf">+{points} points</strong>
          </p>
          <ShareRow text={[shareHead(meta.name, daily), L(`Série de ${streak}`, `Streak of ${streak}`), '🟩'.repeat(Math.min(streak, 15)) + '🟥'].join('\n')} onNext={() => load(false)} nextLabel={daily ? endlessLabel() : L('Rejouer', 'Play again')} />
        </div>
      )}
    </ModeShell>
  );
}
