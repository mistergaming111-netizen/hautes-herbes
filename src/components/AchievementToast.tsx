import { L } from '../lib/i18n';
import { AnimatePresence, motion } from 'framer-motion';
import { Award } from 'lucide-react';
import { useEffect, useState } from 'react';
import { onUnlock, type Achievement } from '../lib/achievements';
import { sfx } from '../lib/audio';

/** Notification animée à chaque succès débloqué (file d'attente). */
export function AchievementToast() {
  const [queue, setQueue] = useState<Achievement[]>([]);
  const current = queue[0];

  useEffect(() => onUnlock((a) => setQueue((q) => [...q, a])), []);

  useEffect(() => {
    if (!current) return;
    sfx.correct();
    const t = window.setTimeout(() => setQueue((q) => q.slice(1)), 3800);
    return () => window.clearTimeout(t);
  }, [current]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-[120] flex justify-center px-3" aria-live="polite">
      <AnimatePresence mode="wait">
        {current && (
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: -30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="hh-panel pointer-events-auto relative flex items-center gap-4 py-3 pl-3 pr-6 shadow-gold"
            data-testid="achievement-toast"
          >
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sun text-3xl">{current.icon}</span>
            <span className="relative">
              <span className="flex items-center gap-1.5 text-sm font-bold text-leaf">
                <Award className="h-3.5 w-3.5" /> {L('Succès débloqué', 'Achievement unlocked')}
              </span>
              <span className="block font-display text-lg font-bold text-ink-1">{current.name}</span>
              <span className="block text-sm text-ink-2">{current.description}</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
