import { POKE_BY_ID } from '../data/pokemon';
import { TYPES } from '../data/types';
import { useStats } from '../hooks/useStats';
import { L } from '../lib/i18n';
import { daysLeftInWeek, WEEKLY_GOAL, weeklyFound, weeklyType } from '../lib/weekly';
import { PokeImage } from './PokeImage';
import { TypeBadge } from './TypeBadge';

/** Défi de la semaine : trouver 8 Pokémon d'un type donné, dans n'importe quel mode. */
export function WeeklyCard() {
  useStats(); // re-rendu après chaque partie
  const type = weeklyType();
  const found = weeklyFound();
  const days = daysLeftInWeek();
  return (
    <div className="hh-panel h-full p-5" data-testid="weekly-card">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="hh-title text-2xl">{L('Semaine', 'Week of')}</h3>
        <TypeBadge t={type} />
      </div>
      <p className="mt-1 text-sm text-ink-2">
        {L(`Trouve ${WEEKLY_GOAL} Pokémon de type ${TYPES[type].name} et gagne un œuf. Encore ${days} jour${days > 1 ? 's' : ''}.`, `Find ${WEEKLY_GOAL} ${TYPES[type].name}-type Pokémon to win an egg. ${days} day${days > 1 ? 's' : ''} left.`)}
      </p>
      <div className="mt-4 grid grid-cols-8 gap-1.5" aria-label={`${found.length}/${WEEKLY_GOAL}`}>
        {Array.from({ length: WEEKLY_GOAL }, (_, i) => (
          <div key={i} className="aspect-square rounded-xl" style={{ background: found[i] ? `color-mix(in srgb, ${TYPES[type].color} 30%, rgb(var(--paper-3)))` : 'rgb(var(--paper-2))' }}>
            {found[i] && <PokeImage id={found[i]} alt={POKE_BY_ID[found[i]]?.name} className="h-full w-full" />}
          </div>
        ))}
      </div>
    </div>
  );
}
