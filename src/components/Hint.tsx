import { AnimatePresence, motion } from 'framer-motion';
import { Lock, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';

interface Props {
  icon: LucideIcon;
  label: string;
  unlockAt: number;
  current: number;
  forceOpen?: boolean;
  onReveal?: () => void;
  children: ReactNode;
}

/** Indice verrouillé : disponible après N essais, révélé au clic. */
export function Hint({ icon: Icon, label, unlockAt, current, forceOpen, onReveal, children }: Props) {
  const [revealed, setRevealed] = useState(false);
  const unlocked = current >= unlockAt || !!forceOpen;
  const left = unlockAt - current;
  const open = (revealed && unlocked) || !!forceOpen;
  return (
    <div className="hh-panel min-w-0 flex-1 overflow-hidden !rounded-2xl">
      <button
        disabled={!unlocked || open}
        onClick={() => {
          sfx.click();
          setRevealed(true);
          onReveal?.();
        }}
        className={`flex w-full items-center gap-3 px-4 pb-4 pt-3 text-left ${unlocked && !open ? 'hover:bg-paper-tint' : ''}`}
        aria-expanded={open}
        data-testid="hint"
      >
        <span className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${unlocked ? 'bg-leaf text-paper' : 'bg-paper-2 text-ink-3'}`}>
          {unlocked && !open && <span className="hh-pulse-ring absolute inset-0 rounded-full border-2 border-leaf" />}
          {unlocked ? <Icon className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
        </span>
        <span className="min-w-0">
          <span className="block font-bold leading-tight">{label}</span>
          {!open && <span className="block text-sm text-ink-3">{unlocked ? L('Toucher pour voir', 'Tap to reveal') : L(`Dans ${left} essai${left > 1 ? 's' : ''}`, `In ${left} guess${left > 1 ? 'es' : ''}`)}</span>}
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="overflow-hidden">
            <div className="px-4 pb-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
