import { GENS, REGION } from '../data/types';
import { sfx } from '../lib/audio';
import { useGen } from '../lib/gen';
import { L } from '../lib/i18n';

/** Choix de la génération en Mode Infini. */
export function GenFilter() {
  const [gen, setGen] = useGen();
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5" role="radiogroup" aria-label={L('Région des Pokémon', 'Pokémon region')} data-testid="gen-filter">
      {[0, ...GENS].map((g) => (
        <button
          key={g}
          role="radio"
          aria-checked={gen === g}
          onClick={() => {
            sfx.click();
            setGen(g);
          }}
          className={`rounded-full px-3 py-1.5 text-sm font-bold transition-colors ${gen === g ? 'bg-leaf text-paper' : 'bg-paper-3 text-ink-2 hover:bg-paper-tint'}`}
        >
          {g ? REGION[g].name : L('Toutes', 'All')}
        </button>
      ))}
    </div>
  );
}
