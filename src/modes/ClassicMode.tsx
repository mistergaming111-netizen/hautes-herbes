import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Flag, Sparkles, Skull, Tag } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Hint } from '../components/Hint';
import { ModeShell } from '../components/ModeShell';
import { PokeImage } from '../components/PokeImage';
import { PokeSearch } from '../components/PokeSearch';
import { VictoryPanel } from '../components/VictoryPanel';
import type { ModeMeta } from '../data/modes';
import type { Pokemon } from '../data/types';
import { useGuessGame } from '../hooks/useGuessGame';
import { sfx } from '../lib/audio';
import { foundIn, shareHead } from '../lib/brand';
import { CLASSIC_COLUMNS, comparePokemon, VERDICT_EMOJI, type CellResult, type Verdict } from '../lib/compare';
import { L } from '../lib/i18n';
import { pointsForAttempts } from '../lib/storage';

const FLIP_DELAY = 0.28;
const FLIP_DURATION = 0.45;
const HARDCORE_MAX = 6;
const REVEAL_MS = (7 * FLIP_DELAY + FLIP_DURATION) * 1000 + 150;

const VERDICT_STYLE: Record<Verdict, string> = {
  exact: 'bg-[#1d8248] shadow-[inset_0_-4px_0_#14602f]',
  partial: 'bg-[#b06206] shadow-[inset_0_-4px_0_#844703]',
  wrong: 'bg-[#bb3a50] shadow-[inset_0_-4px_0_#8f2739]',
};
const CELL = 'h-[72px] w-[78px] shrink-0 rounded-2xl sm:h-[86px] sm:w-[98px]';

export function ClassicMode({ meta }: { meta: ModeMeta }) {
  const g = useGuessGame('classic');
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [revealing, setRevealing] = useState(false);
  const [shake, setShake] = useState(0);
  const timer = useRef<number>();
  const hardcore = g.extra.hardcore === '1';
  const attempts = g.guesses.length;

  useEffect(() => {
    setFresh(new Set());
    setRevealing(false);
  }, [g.seed]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onGuess = (p: Pokemon) => {
    sfx.click();
    setFresh((f) => new Set(f).add(p.id));
    setRevealing(true);
    if (!g.guess(p, hardcore ? ['hardcore'] : [], hardcore ? 2 : 1)) setShake((s) => s + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setRevealing(false), REVEAL_MS);
  };

  // Hardcore : la partie est perdue après 6 essais ratés.
  const { giveUp, done } = g;
  useEffect(() => {
    if (hardcore && !done && !revealing && attempts >= HARDCORE_MAX) giveUp();
  }, [hardcore, done, revealing, attempts, giveUp]);

  const rows = useMemo(() => g.guesses.map((p) => ({ p, cells: comparePokemon(p, g.target) })), [g.guesses, g.target]);
  const lines = [...rows].reverse().map((r) => r.cells.map((x) => VERDICT_EMOJI[x.verdict]).join(''));
  const shareText = [
    `${shareHead(meta.name, g.daily)}${hardcore ? ' 💀' : ''}`,
    g.won ? foundIn(attempts) : L('Il s’est échappé !', 'It got away!'),
    ...(lines.length > 8 ? [...lines.slice(0, 7), `… +${lines.length - 7}`] : lines),
  ].join('\n');

  return (
    <ModeShell meta={meta} daily={g.daily} onDailyChange={g.setDaily} yesterday={g.yesterday}>
      {!g.done && (
        <div className="mx-auto max-w-xl space-y-4">
          <PokeSearch onSelect={onGuess} exclude={g.guesses.map((p) => p.id)} shake={shake} />
          <div className="flex justify-center gap-2">
            {attempts === 0 ? (
              <button
                className={`hh-btn-ghost ${hardcore ? '!bg-ink-1 !text-paper' : ''}`}
                aria-pressed={hardcore}
                onClick={() => {
                  sfx.click();
                  g.setExtra('hardcore', hardcore ? '0' : '1');
                }}
                data-testid="hardcore-btn"
              >
                <Skull className="h-4 w-4" /> {hardcore ? L('Hardcore activé', 'Hardcore on') : 'Hardcore'}
              </button>
            ) : (
              <button className="hh-btn-ghost" onClick={g.giveUp} data-testid="giveup-btn">
                <Flag className="h-4 w-4" /> {L('Abandonner', 'Give up')}
              </button>
            )}
          </div>
          {hardcore && (
            <p className="text-center text-sm font-bold text-ko" data-testid="hardcore-banner">
              {L(`Encore ${HARDCORE_MAX - attempts} essais, aucun indice, points doublés.`, `${HARDCORE_MAX - attempts} guesses left, no hints, double points.`)}
            </p>
          )}
        </div>
      )}
      {!hardcore && attempts > 0 && !(g.done && !revealing) && (
        <div className="mx-auto mt-4 flex max-w-xl gap-3">
          <Hint key={`a${g.seed}`} icon={Sparkles} label={L('Talents', 'Abilities')} unlockAt={5} current={attempts}>
            {g.target.abilities.join(', ')}
          </Hint>
          <Hint key={`b${g.seed}`} icon={Tag} label={L('Catégorie', 'Species')} unlockAt={8} current={attempts}>
            {g.target.title}
          </Hint>
        </div>
      )}
      {g.done && !revealing && (
        <VictoryPanel
          pokemon={g.target}
          won={g.won}
          attempts={attempts}
          daily={g.daily}
          shareText={shareText}
          onNext={() => (g.daily ? g.setDaily(false) : g.next())}
          points={g.won ? Math.round(pointsForAttempts(attempts) * (g.daily ? 1.5 : 1) * (hardcore ? 2 : 1)) : 0}
        />
      )}
      <ClassicGrid rows={rows} fresh={fresh} targetId={g.target.id} />
      <Legend />
    </ModeShell>
  );
}

/** Grille du Classique, réutilisée par le tutoriel et le Défi entre amis. */
export function ClassicGrid({ rows, fresh, targetId }: { rows: { p: Pokemon; cells: CellResult[] }[]; fresh: Set<string>; targetId: string }) {
  if (!rows.length) return null;
  return (
    <div className="mt-8 overflow-x-auto pb-4" data-testid="classic-grid">
      <div className="mx-auto w-max">
        <div className="flex gap-2">
          {CLASSIC_COLUMNS.map((c) => (
            <div key={c} className="w-[78px] pb-2 text-center text-sm font-bold text-ink-2 sm:w-[98px]">
              {c}
            </div>
          ))}
        </div>
        <div className="space-y-2">
          {rows.map(({ p, cells }) => (
            <GuessRow key={p.id} p={p} cells={cells} animate={fresh.has(p.id)} correct={p.id === targetId} />
          ))}
        </div>
      </div>
    </div>
  );
}

function GuessRow({ p, cells, animate, correct }: { p: Pokemon; cells: CellResult[]; animate: boolean; correct: boolean }) {
  return (
    <div className="perspective flex gap-2" data-testid="classic-row">
      <motion.div
        initial={animate ? { rotateX: 90, opacity: 0 } : false}
        animate={{ rotateX: 0, opacity: 1 }}
        transition={{ duration: FLIP_DURATION }}
        className={`${CELL} sticky left-0 z-10 flex flex-col items-center overflow-hidden bg-paper-3 ${correct ? 'shadow-[inset_0_0_0_3px_#1d8248]' : 'shadow-[inset_0_-4px_0_rgb(var(--ink-5))]'}`}
      >
        <PokeImage id={p.id} className="min-h-0 w-full flex-1" />
        <span className="w-full truncate px-1 pb-1.5 text-center text-xs font-bold leading-tight">{p.name}</span>
      </motion.div>
      {cells.map((cell, i) => (
        <motion.div
          key={cell.key}
          initial={animate ? { rotateX: 90, opacity: 0 } : false}
          animate={{ rotateX: 0, opacity: 1 }}
          transition={{ duration: FLIP_DURATION, delay: animate ? (i + 1) * FLIP_DELAY : 0 }}
          onAnimationStart={() => {
            if (animate) window.setTimeout(() => sfx.tile(cell.verdict), ((i + 1) * FLIP_DELAY + FLIP_DURATION * 0.6) * 1000);
          }}
          className={`${CELL} flex flex-col items-center justify-center px-1 text-center text-sm font-bold leading-tight text-white sm:text-base sm:leading-tight ${VERDICT_STYLE[cell.verdict]}`}
          title={cell.label}
          data-verdict={cell.verdict}
        >
          {cell.values.map((v) => (
            <span key={v} className="block">
              {v}
            </span>
          ))}
          {cell.arrow === 'up' && <ArrowUp className="h-5 w-5" strokeWidth={3.5} aria-label={L('plus haut', 'higher')} />}
          {cell.arrow === 'down' && <ArrowDown className="h-5 w-5" strokeWidth={3.5} aria-label={L('plus bas', 'lower')} />}
        </motion.div>
      ))}
    </div>
  );
}

export function Legend() {
  const items: [string, string][] = [
    ['bg-[#1d8248]', L('Identique', 'Identical')],
    ['bg-[#b06206]', L('Un type en commun', 'One type in common')],
    ['bg-[#bb3a50]', L('Différent', 'Different')],
  ];
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-ink-2">
      {items.map(([c, l]) => (
        <span key={l} className="flex items-center gap-2">
          <span className={`h-4 w-4 rounded-md ${c}`} /> {l}
        </span>
      ))}
      <span className="flex items-center gap-1">
        <ArrowUp className="h-4 w-4" /> <ArrowDown className="h-4 w-4" /> {L('Le mystère est au-dessus ou en dessous', 'The mystery one is above or below')}
      </span>
    </div>
  );
}
