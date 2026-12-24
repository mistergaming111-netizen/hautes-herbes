import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { POKE_BY_ID } from '../data/pokemon';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { comparePokemon } from '../lib/compare';
import { L } from '../lib/i18n';
import { ClassicGrid } from '../modes/ClassicMode';
import { Modal } from './Modal';
import { PokeImage } from './PokeImage';

const TARGET = POKE_BY_ID['6'];
const SCRIPT = ['9', '4', '6'].map((id) => POKE_BY_ID[id]);
const [first, second] = SCRIPT.map((p) => p.name);
const T = TARGET.name;

const STEPS = [
  {
    title: L('Un Pokémon se cache', 'A Pokémon is hiding'),
    body: L('Dans le Classique, tu proposes des Pokémon et le jeu compare leurs caractéristiques à celles du Pokémon mystère. Essayons ensemble.', 'In Classic you guess Pokémon, and the game compares their traits with the mystery one. Let’s try it together.'),
    next: L(`Proposer ${first}`, `Guess ${first}`),
  },
  {
    title: L('Lis les couleurs', 'Read the colours'),
    body: L('Vert, c’est identique : il vient aussi de Kanto et en est aussi au stade 3. Rouge, c’est différent : il n’est pas de type Eau, ni bleu. Les flèches vers le haut disent qu’il est plus grand et plus lourd.', 'Green means identical: it’s also from Kanto and also stage 3. Red means different: it isn’t Water type, or blue. The up arrows say it’s taller and heavier.'),
    next: L(`Proposer ${second}`, `Guess ${second}`),
  },
  {
    title: L('Croise les indices', 'Combine the clues'),
    body: L(`La couleur passe au vert, et les types sont orange : le mystère est en partie Feu, avec un second type. Rouge, stade 3, de Kanto, plus lourd que ${first}… Tu l’as ?`, `The colour turns green and the types are orange: the mystery one is part Fire, with a second type. Red, stage 3, from Kanto, heavier than ${first}… Got it?`),
    next: L(`Proposer ${T}`, `Guess ${T}`),
  },
  {
    title: L(`C’était ${T} !`, `It was ${T}!`),
    body: L('Tu sais jouer au Classique. Les autres jeux changent d’indice (une ombre, un cri, un détail) mais le principe reste le même : moins tu fais d’essais, plus tu gagnes de points.', 'You know how to play Classic. The other games use different clues (a shadow, a cry, a detail), but the idea is the same: the fewer guesses, the more points.'),
    next: L('Terminer', 'Finish'),
  },
];

/** Partie guidée : trois essais écrits d'avance pour apprendre à lire les cases du Classique. */
export function Tutorial({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const s = STEPS[step];
  const rows = useMemo(() => SCRIPT.slice(0, step).reverse().map((p) => ({ p, cells: comparePokemon(p, TARGET) })), [step]);
  const fresh = useMemo(() => new Set(step ? [SCRIPT[step - 1].id] : []), [step]);
  const close = () => {
    onClose();
    window.setTimeout(() => setStep(0), 400);
  };
  const advance = () => {
    if (step < STEPS.length - 1) {
      sfx.click();
      setStep(step + 1);
      return;
    }
    sfx.victory();
    unlock('tutorial');
    close();
  };
  return (
    <Modal open={open} onClose={close} title={L('Apprendre à jouer', 'Learn to play')} wide>
      <div className="p-5 pb-9 sm:p-8" data-testid="tutorial">
        <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-5">
          {step === 3 && <PokeImage id={TARGET.id} variant="art" eager className="h-28 w-28 shrink-0 sm:h-36 sm:w-36" />}
          <div className="max-w-2xl">
            <h3 className="hh-title text-3xl">{s.title}</h3>
            <p className="mt-2 text-lg leading-relaxed text-ink-2">{s.body}</p>
          </div>
        </motion.div>
        <ClassicGrid rows={rows} fresh={fresh} targetId={TARGET.id} />
        <div className="mt-6 flex items-center justify-between">
          <span className="text-sm tabular-nums text-ink-2">{L(`Étape ${step + 1} sur ${STEPS.length}`, `Step ${step + 1} of ${STEPS.length}`)}</span>
          <button className="hh-btn hh-btn-magic" onClick={advance} data-testid="tutorial-next">
            {s.next} <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </Modal>
  );
}
