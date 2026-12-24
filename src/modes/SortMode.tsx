import { Reorder } from 'framer-motion';
import { ArrowDown, ArrowUp, Check, GripVertical } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Confetti } from '../components/Confetti';
import { ModeShell } from '../components/ModeShell';
import { PokeImage } from '../components/PokeImage';
import { endlessLabel, ShareRow } from '../components/ShareRow';
import type { ModeMeta } from '../data/modes';
import { fmtHeight, fmtWeight, POKE_BY_ID, POKEMON, statTotal } from '../data/pokemon';
import type { Pokemon } from '../data/types';
import { sfx } from '../lib/audio';
import { shareHead } from '../lib/brand';
import { L } from '../lib/i18n';
import { dailyRng, pick, shuffle } from '../lib/random';
import { loadDaily, recordResult, saveDaily } from '../lib/storage';

const COUNT = 5;
const MAX_TRIES = 3;
const POINTS = [160, 110, 70];

const CRITERIA: { title: string; low: string; high: string; value: (p: Pokemon) => number; show: (p: Pokemon) => string }[] = [
  { title: L('Du plus léger au plus lourd', 'Lightest to heaviest'), low: L('Le plus léger', 'Lightest'), high: L('Le plus lourd', 'Heaviest'), value: (p) => p.weight, show: (p) => fmtWeight(p.weight) },
  { title: L('Du plus petit au plus grand', 'Shortest to tallest'), low: L('Le plus petit', 'Shortest'), high: L('Le plus grand', 'Tallest'), value: (p) => p.height, show: (p) => fmtHeight(p.height) },
  { title: L('Du plus lent au plus rapide', 'Slowest to fastest'), low: L('Le plus lent', 'Slowest'), high: L('Le plus rapide', 'Fastest'), value: (p) => p.stats[5], show: (p) => String(p.stats[5]) },
  { title: L('De la plus faible à la plus forte somme de statistiques', 'Lowest to highest stat total'), low: L('Le plus faible', 'Weakest'), high: L('Le plus fort', 'Strongest'), value: statTotal, show: (p) => String(statTotal(p)) },
];

/** 5 Pokémon dont les valeurs sont assez écartées pour être départagées à l'œil. */
function draw(rng: () => number) {
  const c = pick(CRITERIA, rng);
  const out: Pokemon[] = [];
  for (const p of shuffle(POKEMON, rng)) {
    if (out.every((x) => Math.max(c.value(x), c.value(p)) >= Math.min(c.value(x), c.value(p)) * 1.2)) out.push(p);
    if (out.length === COUNT) break;
  }
  return { c, ids: out.map((p) => p.id), solution: [...out].sort((a, b) => c.value(a) - c.value(b)).map((p) => p.id) };
}

interface Saved {
  order: string[];
  tries: string[][];
  done: boolean;
}

export function SortMode({ meta }: { meta: ModeMeta }) {
  const [daily, setDaily] = useState(true);
  const [tick, setTick] = useState(0);
  const { c, ids, solution } = useMemo(() => draw(daily ? dailyRng('sort') : Math.random), [daily, tick]);
  const initial = useMemo<Saved>(() => (daily ? loadDaily<Saved>('sort') : null) ?? { order: ids, tries: [], done: false }, [daily, ids]);
  const [state, setState] = useState<{ base: Saved; order: string[]; tries: string[][] }>({ base: initial, order: initial.order, tries: initial.tries });
  // Nouvelle donne : on repart de l'état initial dès ce rendu.
  const cur = state.base === initial ? state : { base: initial, order: initial.order, tries: initial.tries };
  const { order, tries } = cur;
  const recorded = useRef(initial.done);
  const last = tries[tries.length - 1];
  const won = !!last && last.every((id, i) => id === solution[i]);
  const done = won || tries.length >= MAX_TRIES;
  const points = won ? Math.round(POINTS[tries.length - 1] * (daily ? 1.5 : 1)) : 0;

  useEffect(() => {
    recorded.current = initial.done;
  }, [initial]);
  useEffect(() => {
    if (daily) saveDaily<Saved>('sort', { order, tries, done });
  }, [daily, order, tries, done]);
  useEffect(() => {
    if (!done || recorded.current) return;
    recorded.current = true;
    recordResult({ mode: 'sort', won, daily, attempts: tries.length, points });
    if (won) sfx.victory();
    else sfx.defeat();
  }, [done, won, tries.length, daily, points]);

  const setOrder = (o: string[]) => !done && setState({ ...cur, order: o });
  const move = (i: number, dir: -1 | 1) => {
    const next = [...order];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    sfx.click();
    setOrder(next);
  };
  const load = (d: boolean) => {
    sfx.click();
    setDaily(d);
    if (!d) setTick((t) => t + 1);
  };
  const validate = () => {
    if (order.some((id, i) => id !== solution[i])) sfx.wrong();
    setState({ ...cur, tries: [...tries, order] });
  };

  const shown = done && !won ? solution : order;
  return (
    <ModeShell meta={meta} daily={daily} onDailyChange={(d) => d !== daily && load(d)} gen={false}>
      <div className="mx-auto max-w-xl">
        <h2 className="hh-title text-center text-2xl sm:text-3xl" data-testid="sort-criterion">
          {c.title}
        </h2>
        <p className="mb-2 mt-5 text-sm font-bold text-ink-2">{c.low}</p>
        <Reorder.Group axis="y" values={shown} onReorder={setOrder} className="space-y-2.5" data-testid="sort-list">
          {shown.map((id, i) => {
            const p = POKE_BY_ID[id];
            const ok = last?.[i] === id && solution[i] === id;
            return (
              <Reorder.Item key={id} value={id} dragListener={!done} className={`hh-panel flex select-none items-center gap-3 !rounded-2xl p-2 pb-3 pr-4 ${done ? '' : 'cursor-grab touch-none active:cursor-grabbing'} ${ok ? 'ring-4 ring-ok' : ''}`} whileDrag={{ scale: 1.03, zIndex: 10 }} data-testid="sort-item" data-id={id}>
                {!done && <GripVertical className="h-5 w-5 shrink-0 text-ink-3" />}
                <PokeImage id={id} className="h-14 w-14 shrink-0" />
                <span className="min-w-0 flex-1 truncate font-display text-lg font-bold">{p.name}</span>
                {done ? (
                  <strong className="tabular-nums">{c.show(p)}</strong>
                ) : (
                  <span className="flex">
                    <button className="rounded-lg p-2 text-ink-2 hover:bg-paper-tint disabled:opacity-25" onClick={() => move(i, -1)} disabled={i === 0} aria-label={L(`Monter ${p.name}`, `Move ${p.name} up`)}>
                      <ArrowUp className="h-5 w-5" />
                    </button>
                    <button className="rounded-lg p-2 text-ink-2 hover:bg-paper-tint disabled:opacity-25" onClick={() => move(i, 1)} disabled={i === COUNT - 1} aria-label={L(`Descendre ${p.name}`, `Move ${p.name} down`)}>
                      <ArrowDown className="h-5 w-5" />
                    </button>
                  </span>
                )}
                {ok && <Check className="h-5 w-5 shrink-0 text-ok" />}
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
        <p className="mt-2 text-sm font-bold text-ink-2">{c.high}</p>

        {!done ? (
          <div className="mt-6 flex flex-col items-center gap-3">
            <button className="hh-btn hh-btn-magic" onClick={validate} data-testid="sort-validate">
              <Check className="h-5 w-5" /> {L('Valider l’ordre', 'Check the order')}
            </button>
            <p className="text-sm text-ink-2">
              {last && `${last.filter((id, i) => id === solution[i]).length} ${L('bien placés.', 'in the right place.')} `}
              {L(`Encore ${MAX_TRIES - tries.length} essai${MAX_TRIES - tries.length > 1 ? 's' : ''}.`, `${MAX_TRIES - tries.length} attempt${MAX_TRIES - tries.length > 1 ? 's' : ''} left.`)}
            </p>
          </div>
        ) : (
          <div className="hh-panel mt-8 p-6 pb-8 text-center" data-testid="sort-result">
            <Confetti fire={won} />
            <p className="hh-title mb-5 text-3xl">{won ? L(`Parfait ! +${points} points`, `Perfect! +${points} points`) : L('Raté, voici le bon ordre.', 'Not quite, here’s the right order.')}</p>
            <ShareRow
              text={[shareHead(meta.name, daily), c.title, ...tries.map((t) => t.map((id, i) => (id === solution[i] ? '🟩' : '🟥')).join(''))].join('\n')}
              onNext={() => load(false)}
              nextLabel={daily ? endlessLabel() : L('Rejouer', 'Play again')}
            />
          </div>
        )}
      </div>
    </ModeShell>
  );
}
