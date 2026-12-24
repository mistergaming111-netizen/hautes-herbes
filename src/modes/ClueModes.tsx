import { BookOpen, Compass, Droplets, Eye, RefreshCw, Sparkles, WifiOff } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CryPlayer } from '../components/CryPlayer';
import { SilhouetteView, StatRadar } from '../components/Clues';
import { GuessScaffold } from '../components/GuessScaffold';
import { Hint } from '../components/Hint';
import { TypeBadge } from '../components/TypeBadge';
import { Masked } from '../components/WrongGuesses';
import { regionName } from '../data/pokemon';
import type { ModeMeta } from '../data/modes';
import type { Pokemon } from '../data/types';
import { useGuessGame } from '../hooks/useGuessGame';
import { loadEntries } from '../lib/entries';
import { L } from '../lib/i18n';
import { shuffle } from '../lib/random';

const Types = ({ p }: { p: Pokemon }) => (
  <span className="flex flex-wrap gap-2">
    {p.types.map((t) => (
      <TypeBadge key={t} t={t} />
    ))}
  </span>
);

export function EntryMode({ meta }: { meta: ModeMeta }) {
  const g = useGuessGame('entry');
  const [entries, setEntries] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const { id } = g.target;
  useEffect(() => {
    let live = true;
    setEntries(null);
    setFailed(false);
    loadEntries(id).then(
      (e) => live && (e.length ? setEntries(e) : setFailed(true)),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [id, retry]);
  const picked = useMemo(() => (entries ? shuffle(entries, g.rngFactory()) : []), [entries, g.rngFactory]);
  const n = g.guesses.length;
  const hinted = g.extra.hint === '1';
  const useHint = () => g.setExtra('hint', '1');

  return (
    <GuessScaffold
      meta={meta}
      g={g}
      flags={hinted ? ['hint'] : []}
      board={
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="hh-panel min-h-[180px] p-6 pb-8 sm:p-10" data-testid="entry-board">
            {failed ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <WifiOff className="h-8 w-8 text-ink-3" />
                <p>{L('Impossible de charger la description. Vérifie ta connexion, puis réessaie.', 'The description couldn’t load. Check your connection, then try again.')}</p>
                <button className="hh-btn-ghost" onClick={() => setRetry((r) => r + 1)}>
                  <RefreshCw className="h-4 w-4" /> {L('Réessayer', 'Try again')}
                </button>
              </div>
            ) : picked.length ? (
              <blockquote className="font-display text-xl font-medium leading-snug sm:text-3xl sm:leading-snug" style={{ textWrap: 'pretty' }} data-testid="entry-text">
                {g.done ? picked[0] : <Masked text={picked[0]} name={g.target.name} />}
              </blockquote>
            ) : (
              <div className="space-y-4" aria-busy="true">
                {[100, 92, 60].map((w) => (
                  <div key={w} className="hh-shimmer h-7 rounded-lg bg-paper-2" style={{ width: `${w}%` }} />
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Hint key={`a${g.seed}`} icon={BookOpen} label={L('Autre description', 'Another description')} unlockAt={3} current={n} forceOpen={g.done} onReveal={useHint}>
              {picked[1] ? g.done ? picked[1] : <Masked text={picked[1]} name={g.target.name} /> : L('Il n’en existe qu’une seule.', 'There is only one.')}
            </Hint>
            <Hint key={`b${g.seed}`} icon={Droplets} label="Types" unlockAt={5} current={n} forceOpen={g.done} onReveal={useHint}>
              <Types p={g.target} />
            </Hint>
          </div>
        </div>
      }
    />
  );
}

export function StatsMode({ meta }: { meta: ModeMeta }) {
  const g = useGuessGame('stats');
  const n = g.guesses.length;
  return (
    <GuessScaffold
      meta={meta}
      g={g}
      board={
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="hh-panel p-4 pb-7" data-testid="stats-board">
            <StatRadar p={g.target} />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Hint key={`a${g.seed}`} icon={Droplets} label="Types" unlockAt={2} current={n} forceOpen={g.done}>
              <Types p={g.target} />
            </Hint>
            <Hint key={`b${g.seed}`} icon={Sparkles} label={L('Talents', 'Abilities')} unlockAt={4} current={n} forceOpen={g.done}>
              {g.target.abilities.join(', ')}
            </Hint>
            <Hint key={`c${g.seed}`} icon={Compass} label={L('Région', 'Region')} unlockAt={6} current={n} forceOpen={g.done}>
              {regionName(g.target)}
            </Hint>
          </div>
        </div>
      }
    />
  );
}

export function CryMode({ meta }: { meta: ModeMeta }) {
  const g = useGuessGame('cry');
  const n = g.guesses.length;
  return (
    <GuessScaffold
      meta={meta}
      g={g}
      board={
        <div className="mx-auto max-w-2xl space-y-4">
          <CryPlayer key={g.target.id} id={g.target.id} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <Hint key={`a${g.seed}`} icon={Compass} label={L('Région', 'Region')} unlockAt={2} current={n} forceOpen={g.done}>
              {regionName(g.target)}
            </Hint>
            <Hint key={`b${g.seed}`} icon={Droplets} label="Types" unlockAt={4} current={n} forceOpen={g.done}>
              <Types p={g.target} />
            </Hint>
            <Hint key={`c${g.seed}`} icon={Eye} label={L('Ombre', 'Shadow')} unlockAt={6} current={n} forceOpen={g.done}>
              <SilhouetteView id={g.target.id} level={g.done ? 99 : 0} />
            </Hint>
          </div>
        </div>
      }
    />
  );
}
