import { motion } from 'framer-motion';
import { ChevronRight, RotateCcw, SkipForward, Swords, Users } from 'lucide-react';
import { useState } from 'react';
import { BLOCKS, PixelView, SilhouetteView, StatRadar, ZoomView } from '../components/Clues';
import { Confetti } from '../components/Confetti';
import { ModeShell } from '../components/ModeShell';
import { PokeImage } from '../components/PokeImage';
import { PokeSearch } from '../components/PokeSearch';
import { TypeBadge } from '../components/TypeBadge';
import type { ModeMeta } from '../data/modes';
import { POKEMON, regionName } from '../data/pokemon';
import type { Pokemon } from '../data/types';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { pick } from '../lib/random';

type Clue = 'zoom' | 'silhouette' | 'pixel' | 'stats';
const CLUE_NAME: Record<Clue, string> = { zoom: L('Gros plan', 'Close-up'), silhouette: 'Silhouette', pixel: 'Pixel', stats: L('Statistiques', 'Stats') };
const MAX_LEVEL = BLOCKS.length - 1;
const MAX_GUESSES = 8;

interface Round {
  target: Pokemon;
  clue: Clue;
  origin: { x: number; y: number };
}
const newRound = (): Round => ({
  target: pick(POKEMON),
  clue: pick(Object.keys(CLUE_NAME) as Clue[]),
  origin: { x: 34 + Math.random() * 32, y: 32 + Math.random() * 34 },
});

function ClueView({ round, level }: { round: Round; level: number }) {
  const { target, clue, origin } = round;
  if (clue === 'zoom') return <ZoomView id={target.id} level={level} origin={origin} />;
  if (clue === 'silhouette') return <SilhouetteView id={target.id} level={level} />;
  if (clue === 'pixel') return <PixelView id={target.id} level={level} />;
  return (
    <div>
      <StatRadar p={target} />
      <div className="mt-3 flex min-h-[32px] flex-wrap items-center justify-center gap-2">
        {level >= 1 && target.types.map((t) => <TypeBadge key={t} t={t} />)}
        {level >= 3 && <span className="hh-chip !text-sm">{regionName(target)}</span>}
        {level >= 4 && <span className="hh-chip !text-sm">{target.abilities[0]}</span>}
      </div>
    </div>
  );
}

export function DuelMode({ meta }: { meta: ModeMeta }) {
  const [phase, setPhase] = useState<'setup' | 'play' | 'over'>('setup');
  const [names, setNames] = useState([L('Joueur 1', 'Player 1'), L('Joueur 2', 'Player 2')]);
  const [goal, setGoal] = useState(5);
  const [scores, setScores] = useState([0, 0]);
  const [turn, setTurn] = useState(0);
  const [starter, setStarter] = useState(0);
  const [round, setRound] = useState<Round>(newRound);
  const [guessed, setGuessed] = useState<string[]>([]);
  const [result, setResult] = useState<number | 'none' | null>(null);
  const [shake, setShake] = useState(0);
  const label = (i: number) => names[i].trim() || L(`Joueur ${i + 1}`, `Player ${i + 1}`);
  const winner = scores.findIndex((s) => s >= goal);

  const deal = (first: number) => {
    setStarter(first);
    setTurn(first);
    setRound(newRound());
    setGuessed([]);
    setResult(null);
  };
  const start = () => {
    sfx.click();
    setScores([0, 0]);
    deal(0);
    setPhase('play');
  };
  const miss = (id: string) => {
    const list = [...guessed, id];
    setGuessed(list);
    if (list.length >= MAX_GUESSES) setResult('none');
    else setTurn((t) => 1 - t);
  };
  const guess = (p: Pokemon) => {
    if (result !== null) return;
    if (p.id === round.target.id) {
      sfx.correct();
      setResult(turn);
      setScores((s) => s.map((x, i) => (i === turn ? x + 1 : x)));
      return;
    }
    sfx.wrong();
    setShake((s) => s + 1);
    miss(p.id);
  };
  const next = () => {
    sfx.click();
    if (winner < 0) return deal(1 - starter);
    sfx.victory();
    unlock('duel_play');
    setPhase('over');
  };

  return (
    <ModeShell meta={meta} daily={false} gen={false}>
      {phase === 'setup' && (
        <div className="hh-panel mx-auto max-w-xl space-y-6 p-6 pb-9 sm:p-9" data-testid="duel-setup">
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <label key={i} className="block">
                <span className="mb-2 block font-bold">{L(`Joueur ${i + 1}`, `Player ${i + 1}`)}</span>
                <input className="hh-input" value={names[i]} maxLength={16} onChange={(e) => setNames((n) => n.map((x, k) => (k === i ? e.target.value : x)))} data-testid={`duel-name-${i}`} />
              </label>
            ))}
          </div>
          <div>
            <p className="mb-2 font-bold">{L('Points pour gagner', 'Points to win')}</p>
            <div className="flex gap-2" role="radiogroup">
              {[3, 5, 7].map((n) => (
                <button key={n} role="radio" aria-checked={goal === n} onClick={() => setGoal(n)} className={`flex-1 rounded-2xl py-3 font-display text-xl font-bold ${goal === n ? 'bg-leaf text-paper' : 'bg-paper-2 text-ink-2 hover:bg-paper-tint'}`}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <button className="hh-btn hh-btn-magic w-full" onClick={start} data-testid="duel-start">
            <Swords className="h-5 w-5" /> {L('Lancer le duel', 'Start the duel')}
          </button>
        </div>
      )}

      {phase !== 'setup' && (
        <div className="mx-auto max-w-2xl">
          <div className="mb-5 grid grid-cols-2 gap-3" data-testid="duel-score">
            {[0, 1].map((i) => {
              const active = phase === 'play' && result === null && turn === i;
              return (
                <div key={i} className={`flex items-center gap-3 rounded-2xl p-3 transition-colors ${i ? 'flex-row-reverse text-right' : ''} ${active ? 'bg-sun text-[#10302a]' : 'bg-paper-3'}`}>
                  <span className="font-display text-4xl font-extrabold tabular-nums">{scores[i]}</span>
                  <div className="min-w-0">
                    <p className="truncate font-bold">{label(i)}</p>
                    {active && <p className="text-sm">{L('À toi de jouer', 'Your turn')}</p>}
                  </div>
                </div>
              );
            })}
          </div>

          {phase === 'play' && (
            <>
              <div className="hh-panel p-4 pb-6" data-testid="duel-clue">
                <p className="mb-3 text-center font-display text-lg font-bold">{CLUE_NAME[round.clue]}</p>
                <ClueView key={round.target.id} round={round} level={result !== null ? 99 : Math.min(MAX_LEVEL, guessed.length)} />
              </div>
              {result === null ? (
                <div className="mx-auto mt-5 max-w-xl space-y-3">
                  <PokeSearch onSelect={guess} exclude={guessed} shake={shake} />
                  <div className="flex justify-center">
                    <button className="hh-btn-ghost" onClick={() => (sfx.click(), miss(`skip-${guessed.length}`))} data-testid="duel-skip">
                      <SkipForward className="h-4 w-4" /> {L('Passer mon tour', 'Pass my turn')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="hh-panel mt-5 flex flex-col items-center gap-3 p-5 pb-8 text-center" data-testid="duel-round-result">
                  <p className="hh-title text-2xl">{result === 'none' ? L('Personne n’a trouvé.', 'Nobody found it.') : L(`${label(result)} marque le point !`, `${label(result)} scores!`)}</p>
                  <div className="flex items-center gap-2">
                    <PokeImage id={round.target.id} className="h-12 w-12" /> {L('C’était', 'It was')} <strong>{round.target.name}</strong>
                  </div>
                  <button className="hh-btn hh-btn-magic" onClick={next} data-testid="duel-next">
                    {winner < 0 ? L('Manche suivante', 'Next round') : L('Voir le vainqueur', 'See the winner')} <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              )}
            </>
          )}

          {phase === 'over' && winner >= 0 && (
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="hh-panel p-8 pb-10 text-center" data-testid="duel-over">
              <Confetti fire />
              <p className="hh-title break-words text-4xl sm:text-5xl">{L(`${label(winner)} remporte le duel`, `${label(winner)} wins the duel`)}</p>
              <p className="mt-3 font-display text-2xl font-bold tabular-nums text-ink-2">
                {scores[winner]} – {scores[1 - winner]}
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <button className="hh-btn hh-btn-magic" onClick={start}>
                  <RotateCcw className="h-5 w-5" /> {L('Revanche', 'Rematch')}
                </button>
                <button className="hh-btn" onClick={() => setPhase('setup')}>
                  <Users className="h-5 w-5" /> {L('Changer de joueurs', 'Change players')}
                </button>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </ModeShell>
  );
}
