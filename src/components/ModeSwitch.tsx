import { CalendarDays, Infinity as InfinityIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { L } from '../lib/i18n';

export function ModeSwitch({ daily, onChange, id }: { daily: boolean; onChange: (daily: boolean) => void; id: string }) {
  const opts = [
    { v: true, label: L('Défi du jour', 'Daily'), icon: CalendarDays },
    { v: false, label: L('Infini', 'Endless'), icon: InfinityIcon },
  ];
  return (
    <div role="radiogroup" aria-label={L('Type de partie', 'Game type')} className="relative inline-flex rounded-2xl bg-paper-3 p-1.5 shadow-gold">
      {opts.map(({ v, label, icon: Icon }) => (
        <button
          key={label}
          role="radio"
          aria-checked={v === daily}
          onClick={() => onChange(v)}
          className={`relative z-10 flex items-center gap-2 rounded-xl px-5 py-2 font-display text-base font-bold transition-colors ${v === daily ? 'text-paper' : 'text-ink-2 hover:text-ink-1'}`}
          data-testid={v ? 'switch-daily' : 'switch-endless'}
        >
          {v === daily && <motion.span layoutId={`switch-${id}`} className="absolute inset-0 -z-10 rounded-xl bg-leaf" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <Icon className="h-4 w-4" /> {label}
        </button>
      ))}
    </div>
  );
}
