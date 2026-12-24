import { Flag } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ModeMeta } from '../data/modes';
import type { Pokemon } from '../data/types';
import type { GuessGame } from '../hooks/useGuessGame';
import { sfx } from '../lib/audio';
import { foundIn, shareHead } from '../lib/brand';
import { L } from '../lib/i18n';
import { pointsForAttempts } from '../lib/storage';
import { compactTrail } from '../lib/trail';
import { ModeShell } from './ModeShell';
import { PokeSearch } from './PokeSearch';
import { VictoryPanel } from './VictoryPanel';
import { GuessTrail } from './WrongGuesses';

interface Props {
  meta: ModeMeta;
  g: GuessGame;
  /** plateau du mode (image, indices…) */
  board: ReactNode;
  /** drapeaux de succès envoyés à chaque essai */
  flags?: string[];
  /** mention ajoutée au texte de partage */
  shareExtra?: string;
  /** boutons à côté d'« Abandonner » */
  tools?: ReactNode;
  victoryExtra?: ReactNode;
}

/** Squelette des modes « devine le Pokémon » : plateau, recherche, abandon, historique, victoire. */
export function GuessScaffold({ meta, g, board, flags = [], shareExtra, tools, victoryExtra }: Props) {
  const [shake, setShake] = useState(0);
  // La partie vient de se terminer : on descend jusqu'au résultat après l'avoir laissé voir sur le plateau.
  const result = useRef<HTMLDivElement>(null);
  const wasDone = useRef(g.done);
  useEffect(() => {
    const ended = g.done && !wasDone.current;
    wasDone.current = g.done;
    if (!ended) return;
    const t = window.setTimeout(() => result.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 1100);
    return () => window.clearTimeout(t);
  }, [g.done]);
  const onGuess = (p: Pokemon) => {
    if (g.guess(p, flags)) sfx.correct();
    else {
      sfx.wrong();
      setShake((s) => s + 1);
    }
  };
  const shareText = [
    shareHead(meta.name, g.daily),
    g.won ? `${foundIn(g.guesses.length)}${shareExtra ? `, ${shareExtra}` : ''}` : L('Il s’est échappé !', 'It got away!'),
    compactTrail([...g.guesses].reverse().map((p) => p.id === g.target.id)),
  ].join('\n');

  return (
    <ModeShell meta={meta} daily={g.daily} onDailyChange={g.setDaily} yesterday={g.yesterday}>
      {board}
      {!g.done && (
        <div className="mx-auto mt-6 max-w-xl space-y-4">
          <PokeSearch onSelect={onGuess} exclude={g.guesses.map((p) => p.id)} shake={shake} />
          <div className="flex flex-wrap justify-center gap-2">
            {tools}
            {g.guesses.length > 0 && (
              <button className="hh-btn-ghost" onClick={g.giveUp} data-testid="giveup-btn">
                <Flag className="h-4 w-4" /> {L('Abandonner', 'Give up')}
              </button>
            )}
          </div>
        </div>
      )}
      <GuessTrail guesses={g.guesses} targetId={g.target.id} />
      {g.done && (
        <div className="mt-10" ref={result}>
          <VictoryPanel
            pokemon={g.target}
            won={g.won}
            attempts={g.guesses.length}
            daily={g.daily}
            shareText={shareText}
            onNext={() => (g.daily ? g.setDaily(false) : g.next())}
            points={g.won ? Math.round(pointsForAttempts(g.guesses.length) * (g.daily ? 1.5 : 1)) : 0}
          >
            {victoryExtra}
          </VictoryPanel>
        </div>
      )}
    </ModeShell>
  );
}
