import { motion } from 'framer-motion';
import { BookOpenText, PawPrint } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { fmtNum, regionName } from '../data/pokemon';
import { TYPES, type Pokemon } from '../data/types';
import { sfx } from '../lib/audio';
import { getCompanion, setCompanion } from '../lib/companion';
import { L } from '../lib/i18n';
import { PokeSheet } from '../modes/Pokedex';
import { Capture } from './Capture';
import { Confetti } from './Confetti';
import { Modal } from './Modal';
import { endlessLabel, ShareRow } from './ShareRow';
import { TypeBadge } from './TypeBadge';

interface Props {
  pokemon: Pokemon;
  won: boolean;
  attempts: number;
  daily: boolean;
  shareText: string;
  onNext: () => void;
  points: number;
  children?: ReactNode;
}

export function VictoryPanel({ pokemon, won, attempts, daily, shareText, onNext, points, children }: Props) {
  const [sheet, setSheet] = useState(false);
  const [mate, setMate] = useState(getCompanion);
  return (
    <motion.div initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 20 }} className="hh-panel mx-auto w-full max-w-3xl" data-testid="victory-panel">
      <Confetti fire={won} />
      <div className="grid items-center sm:grid-cols-2">
        <div className="relative m-3 rounded-[18px] p-4" style={{ background: `color-mix(in srgb, ${TYPES[pokemon.types[0]].color} 24%, rgb(var(--paper-3)))` }}>
          <Capture key={pokemon.id} id={pokemon.id} name={pokemon.name} won={won} />
        </div>
        <div className="p-5 text-center sm:pl-3 sm:text-left">
          <p className={`font-display text-lg font-bold ${won ? 'text-ok' : 'text-ko'}`}>{won ? L('Bien vu, c’était', 'Well spotted, it was') : L('Raté, c’était', 'Missed it, it was')}</p>
          <h2 className="hh-title break-words text-4xl sm:text-5xl">{pokemon.name}</h2>
          <p className="mt-1 text-ink-2">{pokemon.title}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            {pokemon.types.map((t) => (
              <TypeBadge key={t} t={t} />
            ))}
            <span className="text-sm text-ink-2">
              {fmtNum(pokemon)}, {regionName(pokemon)}
            </span>
          </div>
          <p className="mt-4 text-base">
            {won ? (
              <>
                <strong className="font-display text-2xl text-leaf">+{points}</strong> {L('points en', 'points in')} {attempts} {L(attempts > 1 ? 'essais' : 'essai', attempts > 1 ? 'guesses' : 'guess')}
              </>
            ) : (
              L('Il rejoindra ton album quand tu le trouveras.', 'It will join your album once you find it.')
            )}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
            <button className="hh-btn-ghost" onClick={() => setSheet(true)}>
              <BookOpenText className="h-4 w-4" /> {L('Voir sa fiche', 'View its entry')}
            </button>
            {won && mate !== pokemon.id && (
              <button
                className="hh-btn-ghost"
                onClick={() => {
                  sfx.correct();
                  setCompanion(pokemon.id);
                  setMate(pokemon.id);
                }}
                data-testid="make-companion"
              >
                <PawPrint className="h-4 w-4" /> {L('En faire mon compagnon', 'Make it my companion')}
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="space-y-5 p-5 sm:p-7">
        {children}
        <ShareRow text={shareText} onNext={onNext} nextLabel={daily ? endlessLabel() : L('Pokémon suivant', 'Next Pokémon')} />
      </div>
      <Modal open={sheet} onClose={() => setSheet(false)} wide>
        <PokeSheet p={pokemon} />
      </Modal>
    </motion.div>
  );
}
