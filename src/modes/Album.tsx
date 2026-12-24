import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import { Bar, PageHead } from '../components/PageHead';
import { PokeImage } from '../components/PokeImage';
import { POKEMON } from '../data/pokemon';
import { GENS, REGION, type Pokemon } from '../data/types';
import { sfx } from '../lib/audio';
import { shinySet } from '../lib/capture';
import { foundSet } from '../lib/found';
import { L, locale, COLON } from '../lib/i18n';
import { PokeSheet } from './Pokedex';

type Show = 'all' | 'found' | 'missing' | 'shiny';

/** Album : une planche par région, les Pokémon manquants restent des ombres. */
export function Album() {
  const found = useMemo(foundSet, []);
  const shinies = useMemo(shinySet, []);
  const [gen, setGen] = useState(1);
  const [show, setShow] = useState<Show>('all');
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<Pokemon>(POKEMON[0]);
  const inGen = POKEMON.filter((p) => p.gen === gen);
  const got = inGen.filter((p) => found.has(p.id)).length;
  const list = show === 'shiny' ? POKEMON.filter((p) => shinies.has(p.id)) : inGen.filter((p) => show === 'all' || found.has(p.id) === (show === 'found'));
  const filters: [Show, string][] = [['all', L('Tous', 'All')], ['found', L('Trouvés', 'Found')], ['missing', L('Manquants', 'Missing')], ['shiny', L('Chromatiques', 'Shinies')]];

  return (
    <section className="mx-auto max-w-6xl px-4 pb-48 pt-10">
      <PageHead title="Album">
        <p>{L('Chaque Pokémon trouvé dans un jeu sort de l’ombre et rejoint ta planche.', 'Every Pokémon you find in a game steps out of the shadows onto your page.')}</p>
        <p className="mb-2 mt-4">
          <strong className="font-display text-3xl text-leaf" data-testid="album-count">{found.size}</strong> {L('sur', 'of')} {POKEMON.length.toLocaleString(locale())}
        </p>
        <Bar ratio={found.size / POKEMON.length} className="!bg-paper-3" />
      </PageHead>
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label={L('Région', 'Region')}>
        {GENS.map((g) => (
          <button key={g} role="tab" aria-selected={gen === g} onClick={() => (sfx.click(), setGen(g))} className={`rounded-full px-4 py-2 font-bold ${gen === g ? 'bg-leaf text-paper' : 'bg-paper-3 text-ink-2 hover:bg-paper-tint'}`}>
            {REGION[g].name}
          </button>
        ))}
      </div>
      <div className="hh-panel p-4 pb-7 sm:p-6 sm:pb-9">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="hh-title text-2xl">
            {show === 'shiny' ? <>{L('Chromatiques', 'Shinies')}{COLON}{shinies.size}</> : <>{REGION[gen].name}{COLON}{got}/{inGen.length}</>}
          </p>
          <div className="flex flex-wrap gap-1 rounded-xl bg-paper p-1">
            {filters.map(([id, label]) => (
              <button key={id} aria-pressed={show === id} onClick={() => setShow(id)} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${show === id ? 'bg-paper-3 text-ink-1 shadow-gold' : 'text-ink-2'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {list.length ? (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10" data-testid="album-grid">
            {list.map((p) => {
              const has = found.has(p.id);
              return (
                <button
                  key={p.id}
                  disabled={!has}
                  onClick={() => {
                    sfx.click();
                    setSel(p);
                    setOpen(true);
                  }}
                  className={`relative rounded-2xl p-1 pb-2 ${has ? 'bg-paper-tint hover:bg-sun/60' : 'bg-paper'}`}
                  data-testid={has ? 'album-found' : 'album-locked'}
                >
                  <PokeImage id={p.id} shiny={shinies.has(p.id)} className="aspect-square w-full" imgStyle={has ? undefined : { filter: 'brightness(0)', opacity: 0.22 }} />
                  <span className={`block truncate text-center text-xs font-bold ${has ? 'text-ink-1' : 'text-ink-3'}`}>{has ? p.name : p.num}</span>
                  {shinies.has(p.id) && <Sparkles className="absolute right-1 top-1 h-4 w-4 fill-[#ffc83d] text-[#a86a00]" aria-label={L('Chromatique', 'Shiny')} />}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="py-10 text-center text-ink-2">
            {show === 'shiny' ? L('Aucun chromatique pour l’instant. Chaque Pokémon trouvé a une chance sur 24 de l’être.', 'No shinies yet. Every Pokémon you find has a 1 in 24 chance of being one.') : show === 'found' ? L('Rien ici pour le moment. Joue une partie pour trouver ton premier Pokémon de cette région.', 'Nothing here yet. Play a game to find your first Pokémon from this region.') : L('Il ne manque plus personne dans cette région !', 'Nobody is missing from this region!')}
          </p>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} wide>
        <PokeSheet p={sel} />
      </Modal>
    </section>
  );
}
