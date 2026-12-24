import { ArrowRight } from 'lucide-react';
import type { Route } from '../data/modes';
import { sfx } from '../lib/audio';
import { garden, gift, questsToClaim, ripeCount, trip, useFarm } from '../lib/farm';
import { L } from '../lib/i18n';
import { Plant } from './Plant';

/** Bandeau de l'accueil : dit en une phrase ce qui attend au jardin. */
export function FarmBand({ go }: { go: (r: Route) => void }) {
  useFarm(true);
  const t = trip();
  const news = [
    gift().ready && L('ton cadeau du jour', 'your daily gift'),
    ripeCount() > 0 && L(`${ripeCount()} baie${ripeCount() > 1 ? 's mûres' : ' mûre'}`, `${ripeCount()} ripe berr${ripeCount() > 1 ? 'ies' : 'y'}`),
    t && t.back <= Date.now() && L('une excursion revenue', 'a trip that’s back'),
    questsToClaim() > 0 && L(`${questsToClaim()} quête${questsToClaim() > 1 ? 's' : ''} à valider`, `${questsToClaim()} quest${questsToClaim() > 1 ? 's' : ''} to claim`),
  ].filter(Boolean);
  const text = news.length ? `${L('Au jardin t’attendent :', 'Waiting in the garden:')} ${news.join(', ')}.` : L('Plante des baies, envoie tes Pokémon en excursion et remplis trois quêtes par jour.', 'Plant berries, send your Pokémon on trips and complete three quests a day.');
  return (
    <button onClick={() => (sfx.click(), go('jardin'))} className="hh-panel group flex w-full items-center gap-5 overflow-hidden p-5 pb-7 text-left" data-testid="farm-band">
      <span className="hidden shrink-0 gap-1 sm:flex">
        {garden().plots.slice(0, 3).map((p, i) => (
          <Plant key={i} plot={p} className="h-20 w-16" />
        ))}
      </span>
      <span className="flex-1">
        <span className="hh-title block text-3xl">{L('Le jardin', 'The garden')}</span>
        <span className="mt-1 block text-ink-2">{text}</span>
      </span>
      <ArrowRight className="h-7 w-7 shrink-0 text-leaf transition-transform group-hover:translate-x-1" />
    </button>
  );
}
