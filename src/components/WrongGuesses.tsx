import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import type { Pokemon } from '../data/types';
import { splitName } from '../lib/entries';
import { PokeImage } from './PokeImage';

export function GuessTrail({ guesses, targetId, hits }: { guesses: Pokemon[]; targetId: string; hits?: string[] }) {
  if (!guesses.length) return null;
  return (
    <div className="mt-6 flex flex-wrap justify-center gap-2" data-testid="guess-trail">
      <AnimatePresence initial={false}>
        {guesses.map((p) => {
          const ok = hits ? hits.includes(p.id) : p.id === targetId;
          return (
            <motion.div
              key={p.id}
              layout
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className={`flex items-center gap-1.5 rounded-2xl bg-paper-3 py-1 pl-1 pr-3 text-sm font-bold ${ok ? 'text-ok' : 'text-ink-2'}`}
            >
              <PokeImage id={p.id} className={`h-9 w-9 ${ok ? '' : 'opacity-60'}`} />
              {p.name}
              {ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4 text-ko" />}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

/** Texte dont le nom du Pokémon est remplacé par un cache. */
export function Masked({ text, name }: { text: string; name: string }) {
  const parts = splitName(text, name);
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 && <span className="mx-0.5 inline-block rounded-md bg-ink-1 px-2 font-bold not-italic text-paper">?????</span>}
        </span>
      ))}
    </>
  );
}
