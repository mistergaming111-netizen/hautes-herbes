import { motion } from 'framer-motion';
import { RotateCcw, User, Users, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SeedBall } from '../components/Capture';
import { Confetti } from '../components/Confetti';
import { ModeShell } from '../components/ModeShell';
import { MuteNotice } from '../components/MuteNotice';
import { PokeImage } from '../components/PokeImage';
import { endlessLabel, ShareRow } from '../components/ShareRow';
import type { ModeMeta } from '../data/modes';
import { POKE_BY_ID, POKEMON } from '../data/pokemon';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { shareHead } from '../lib/brand';
import { loadCry, playCry } from '../lib/cry';
import { usePool } from '../lib/gen';
import { L } from '../lib/i18n';
import { dailyRng, shuffle } from '../lib/random';
import { loadDaily, recordResult, saveDaily } from '../lib/storage';

interface Card {
  id: string;
  kind: 'cry' | 'pic';
}
interface Saved {
  matched: string[];
  moves: number;
  done: boolean;
}

/** Associer chaque cri à son Pokémon. Seul, ou à deux chacun son tour. */
export function MemoryMode({ meta }: { meta: ModeMeta }) {
  const [daily, setDaily] = useState(true);
  const [run, setRun] = useState(0);
  const [duo, setDuo] = useState(false);
  const [big, setBig] = useState(false);
  const pairs = !daily && big ? 10 : 6;
  const pool = usePool(daily);
  const cards = useMemo(() => {
    const rng = daily ? dailyRng('memory') : Math.random;
    const picks = shuffle(pool.length >= pairs ? pool : POKEMON, rng).slice(0, pairs);
    return shuffle(picks.flatMap((p): Card[] => [{ id: p.id, kind: 'cry' }, { id: p.id, kind: 'pic' }]), rng);
  }, [daily, run, pairs, pool]);
  const [saved] = useState(() => loadDaily<Saved>('memory'));
  const [matched, setMatched] = useState<string[]>(saved?.matched ?? []);
  const [moves, setMoves] = useState(saved?.moves ?? 0);
  const [up, setUp] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [scores, setScores] = useState([0, 0]);
  const timer = useRef<number>();
  const recorded = useRef(!!saved?.done);
  const done = matched.length === pairs;
  const points = Math.round(Math.max(25, (pairs === 10 ? 220 : 130) - Math.max(0, moves - pairs) * 6) * (daily ? 1.5 : 1));

  useEffect(() => cards.forEach((c) => c.kind === 'cry' && loadCry(c.id).catch(() => {})), [cards]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (daily) saveDaily<Saved>('memory', { matched, moves, done });
  }, [daily, matched, moves, done]);
  useEffect(() => {
    if (!done || recorded.current) return;
    recorded.current = true;
    sfx.victory();
    if (duo && !daily) return unlock('memory_duo');
    recordResult({ mode: 'memory', won: true, daily, points, value: Math.max(0, 40 - moves), attempts: undefined });
    if (moves <= pairs * 2) unlock('memory_sharp');
  }, [done, duo, daily, points, moves, pairs]);

  const reset = () => {
    window.clearTimeout(timer.current);
    setUp([]);
    setMatched([]);
    setMoves(0);
    setTurn(0);
    setScores([0, 0]);
    recorded.current = false;
    setRun((r) => r + 1);
  };
  const load = (d: boolean) => {
    sfx.click();
    reset();
    setDaily(d);
    if (!d) return;
    const s = loadDaily<Saved>('memory');
    setMatched(s?.matched ?? []);
    setMoves(s?.moves ?? 0);
    recorded.current = !!s?.done;
  };
  const flip = (i: number) => {
    const c = cards[i];
    if (matched.includes(c.id)) return void playCry(c.id).catch(() => {});
    if (up.includes(i) || up.length === 2) return;
    sfx.flip();
    if (c.kind === 'cry') playCry(c.id).catch(() => {});
    const now = [...up, i];
    setUp(now);
    if (now.length < 2) return;
    setMoves((m) => m + 1);
    const ok = cards[now[0]].id === cards[now[1]].id;
    timer.current = window.setTimeout(
      () => {
        setUp([]);
        if (ok) {
          sfx.correct();
          setMatched((m) => [...m, c.id]);
          setScores((s) => s.map((x, k) => (k === turn ? x + 1 : x)));
        } else setTurn((t) => 1 - t);
      },
      ok ? 900 : 1700,
    );
  };
  const chip = (on: boolean) => `rounded-xl px-4 py-2 font-bold ${on ? 'bg-leaf text-paper' : 'bg-paper-3 text-ink-2 hover:bg-paper-tint'}`;
  const twoUp = duo && !daily;

  return (
    <ModeShell meta={meta} daily={daily} onDailyChange={(d) => d !== daily && load(d)}>
      <MuteNotice />
      {!daily && (
        <div className="mb-5 flex flex-wrap justify-center gap-4">
          <div className="flex gap-1.5">
            <button className={chip(!duo)} aria-pressed={!duo} onClick={() => (sfx.click(), setDuo(false), reset())}><User className="mr-1 inline h-4 w-4" /> {L('Seul', 'Solo')}</button>
            <button className={chip(duo)} aria-pressed={duo} onClick={() => (sfx.click(), setDuo(true), reset())} data-testid="memory-duo"><Users className="mr-1 inline h-4 w-4" /> {L('À deux', 'Two players')}</button>
          </div>
          <div className="flex gap-1.5">
            <button className={chip(!big)} aria-pressed={!big} onClick={() => (sfx.click(), setBig(false), reset())}>{L('6 paires', '6 pairs')}</button>
            <button className={chip(big)} aria-pressed={big} onClick={() => (sfx.click(), setBig(true), reset())}>{L('10 paires', '10 pairs')}</button>
          </div>
        </div>
      )}
      {twoUp ? (
        <div className="mx-auto mb-5 grid max-w-2xl grid-cols-2 gap-3">
          {[0, 1].map((i) => (
            <div key={i} className={`flex items-center justify-between rounded-2xl px-5 py-3 ${turn === i && !done ? 'bg-sun text-[#10302a]' : 'bg-paper-3'}`}>
              <strong>{L(`Joueur ${i + 1}`, `Player ${i + 1}`)}</strong>
              <span className="font-display text-3xl font-extrabold">{scores[i]}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mb-5 text-center text-lg" data-testid="memory-moves">
          <span className="rounded-2xl bg-paper-3 px-5 py-2">{L('Coups', 'Moves')} <strong className="font-display text-xl">{moves}</strong></span>
        </p>
      )}
      <div className={`mx-auto grid gap-2.5 sm:gap-3 ${pairs === 10 ? 'max-w-3xl grid-cols-4 sm:grid-cols-5' : 'max-w-2xl grid-cols-3 sm:grid-cols-4'}`} data-testid="memory-board">
        {cards.map((c, i) => {
          const ok = matched.includes(c.id);
          const open = ok || up.includes(i);
          return (
            <button key={`${run}-${i}`} onClick={() => flip(i)} className="perspective aspect-square" aria-label={open ? (c.kind === 'pic' || ok ? POKE_BY_ID[c.id].name : L('Un cri', 'A cry')) : L(`Carte ${i + 1}`, `Card ${i + 1}`)} data-testid="memory-card" data-pair={open ? c.id : undefined}>
              <motion.span className="relative block h-full w-full" style={{ transformStyle: 'preserve-3d' }} animate={{ rotateY: open ? 180 : 0 }} transition={{ duration: 0.35 }}>
                <span className="absolute inset-0 flex items-center justify-center rounded-[20px] bg-leaf" style={{ backfaceVisibility: 'hidden', boxShadow: 'inset 0 -5px 0 rgb(var(--leaf-2))' }}>
                  <SeedBall className="h-1/2 w-1/2" />
                </span>
                <span className={`absolute inset-0 flex flex-col items-center justify-center rounded-[20px] bg-paper-3 p-1.5 ${ok ? 'ring-4 ring-ok' : ''}`} style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                  {/* Le contenu n'existe dans la page qu'une fois la carte retournée. */}
                  {open && (c.kind === 'pic' ? <PokeImage id={c.id} variant="art" eager className="min-h-0 w-full flex-1" /> : <Volume2 className={`h-1/3 w-1/3 ${up.includes(i) ? 'animate-pulse text-leaf' : 'text-ink-2'}`} />)}
                  {open && (c.kind === 'pic' || ok) && <span className="w-full truncate text-center text-xs font-bold sm:text-sm">{POKE_BY_ID[c.id].name}</span>}
                </span>
              </motion.span>
            </button>
          );
        })}
      </div>
      {done && (
        <div className="hh-panel mx-auto mt-8 max-w-2xl p-6 pb-9 text-center" data-testid="memory-result">
          <Confetti fire />
          {twoUp ? (
            <>
              <p className="hh-title mb-6 text-4xl">{scores[0] === scores[1] ? L('Égalité !', 'It’s a tie!') : L(`Joueur ${scores[0] > scores[1] ? 1 : 2} gagne`, `Player ${scores[0] > scores[1] ? 1 : 2} wins`)}</p>
              <button className="hh-btn hh-btn-magic" onClick={() => (sfx.click(), reset())}><RotateCcw className="h-5 w-5" /> {L('Revanche', 'Rematch')}</button>
            </>
          ) : (
            <>
              <p className="hh-title text-4xl sm:text-5xl">{L(`Terminé en ${moves} coups`, `Done in ${moves} moves`)}</p>
              <p className="mb-6 mt-2 text-lg"><strong className="text-leaf">+{points} points</strong></p>
              <ShareRow text={[shareHead(meta.name, daily), L(`${pairs} paires en ${moves} coups`, `${pairs} pairs in ${moves} moves`), '🟩'.repeat(pairs) + '🟥'.repeat(Math.min(12, moves - pairs))].join('\n')} onNext={() => (daily ? load(false) : (sfx.click(), reset()))} nextLabel={daily ? endlessLabel() : L('Rejouer', 'Play again')} />
            </>
          )}
        </div>
      )}
    </ModeShell>
  );
}
