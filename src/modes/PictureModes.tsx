import { Contrast } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { BLOCKS, LIGHTS, PixelView, SilhouetteView, ZOOMS, ZoomView } from '../components/Clues';
import { GuessScaffold } from '../components/GuessScaffold';
import type { ModeMeta } from '../data/modes';
import { useGuessGame, type GuessGame } from '../hooks/useGuessGame';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';

const misses = (g: GuessGame) => g.guesses.filter((p) => p.id !== g.target.id).length;

function Board({ level, steps, done, children }: { level: number; steps: number; done: boolean; children: ReactNode }) {
  return (
    <div className="hh-panel mx-auto max-w-[calc(max(270px,min(420px,46vh))+24px)] p-3 pb-5">
      {children}
      <div className="mt-3 flex items-center gap-1.5 px-1" aria-label={L(`Étape ${level + 1} sur ${steps}`, `Step ${level + 1} of ${steps}`)}>
        {Array.from({ length: steps }, (_, i) => (
          <span key={i} className={`h-2 flex-1 rounded-full transition-colors ${i <= level || done ? 'bg-leaf' : 'bg-paper-tint'}`} />
        ))}
      </div>
    </div>
  );
}

export function ZoomMode({ meta }: { meta: ModeMeta }) {
  const g = useGuessGame('zoom');
  const [bw, setBw] = useState(false);
  const level = Math.min(misses(g), ZOOMS.length - 1);
  // Zone de zoom tirée de la graine, assez près du centre pour ne pas tomber sur du vide.
  const origin = useMemo(() => {
    const rng = g.rngFactory();
    return { x: 34 + rng() * 32, y: 32 + rng() * 34 };
  }, [g.rngFactory]);
  return (
    <GuessScaffold
      meta={meta}
      g={g}
      flags={bw ? ['bw'] : []}
      shareExtra={bw ? L('en noir et blanc', 'in black and white') : undefined}
      tools={
        <button
          className={`hh-btn-ghost ${bw ? '!bg-ink-1 !text-paper' : ''}`}
          aria-pressed={bw}
          onClick={() => {
            sfx.click();
            setBw((b) => !b);
          }}
          data-testid="bw-btn"
        >
          <Contrast className="h-4 w-4" /> {L('Noir et blanc', 'Black and white')}
        </button>
      }
      board={
        <Board level={level} steps={ZOOMS.length} done={g.done}>
          <ZoomView id={g.target.id} level={g.done ? 99 : level} origin={origin} bw={bw && !g.done} />
        </Board>
      }
    />
  );
}

export function SilhouetteMode({ meta }: { meta: ModeMeta }) {
  const g = useGuessGame('silhouette');
  const level = Math.min(misses(g), LIGHTS.length - 1);
  return (
    <GuessScaffold
      meta={meta}
      g={g}
      board={
        <Board level={level} steps={LIGHTS.length} done={g.done}>
          <SilhouetteView id={g.target.id} level={g.done ? 99 : level} />
        </Board>
      }
    />
  );
}

export function PixelMode({ meta }: { meta: ModeMeta }) {
  const g = useGuessGame('pixel');
  const level = Math.min(misses(g), BLOCKS.length - 1);
  return (
    <GuessScaffold
      meta={meta}
      g={g}
      board={
        <Board level={level} steps={BLOCKS.length} done={g.done}>
          <PixelView key={g.target.id} id={g.target.id} level={g.done ? 99 : level} />
        </Board>
      }
    />
  );
}
