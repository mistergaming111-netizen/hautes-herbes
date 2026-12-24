import { ChevronLeft, ChevronRight, Search, Sparkles, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from '../components/Modal';
import { PageHead } from '../components/PageHead';
import { PokeImage } from '../components/PokeImage';
import { TypeBadge } from '../components/TypeBadge';
import { family, fmtHeight, fmtNum, fmtWeight, POKE_BY_ID, POKEMON, regionName, statTotal, weaknesses } from '../data/pokemon';
import { ALL_TYPES, CATEGORY_NAME, GENS, REGION, STAT_NAME, TYPES, type Pokemon } from '../data/types';
import { trackDexView } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { playCry } from '../lib/cry';
import { loadEntries } from '../lib/entries';
import { L, COLON } from '../lib/i18n';
import { normalize } from '../lib/text';

const PAGE = 48;
const tint = (p: Pokemon, k = 24) => `color-mix(in srgb, ${TYPES[p.types[0]].color} ${k}%, rgb(var(--paper-3)))`;
const byNum = (n: number) => POKEMON[(n + POKEMON.length) % POKEMON.length];

/** Fiche complète d'un Pokémon ; on peut y naviguer vers sa famille ou ses voisins. */
export function PokeSheet({ p: first }: { p: Pokemon }) {
  const [id, setId] = useState(first.id);
  const p = POKE_BY_ID[id];
  const [shiny, setShiny] = useState(false);
  const [entry, setEntry] = useState<string | null>(null);
  const [cryFailed, setCryFailed] = useState(false);
  useEffect(() => setId(first.id), [first.id]);
  useEffect(() => {
    trackDexView(id);
    setEntry(null);
    setCryFailed(false);
    let live = true;
    loadEntries(id).then(
      (e) => live && setEntry(e[e.length - 1] ?? ''),
      () => live && setEntry(''),
    );
    return () => {
      live = false;
    };
  }, [id]);
  const show = (next: string) => {
    sfx.click();
    setId(next);
  };
  const line = family(p);
  const matchups: [string, { t: number; x: number }[]][] = [
    [L('Faible contre', 'Weak to'), weaknesses(p).filter((w) => w.x > 1)],
    [L('Résiste à', 'Resists'), weaknesses(p).filter((w) => w.x < 1 && w.x > 0)],
    [L('Insensible à', 'Immune to'), weaknesses(p).filter((w) => w.x === 0)],
  ];
  return (
    <div className="p-3 pb-8" data-testid="poke-sheet">
      <div className="grid gap-5 md:grid-cols-[1fr_1.1fr]">
        <div className="rounded-[18px] p-5" style={{ background: tint(p) }}>
          <PokeImage id={id} alt={shiny ? `${p.name} ${L('chromatique', 'shiny')}` : p.name} variant="art" shiny={shiny} eager className="mx-auto aspect-square w-full max-w-[340px]" />
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button className="hh-btn-ghost" onClick={() => playCry(id).catch(() => setCryFailed(true))} data-testid="sheet-cry">
              <Volume2 className="h-4 w-4" /> {cryFailed ? L('Cri illisible ici', 'Can’t play it here') : L('Son cri', 'Its cry')}
            </button>
            <button className={`hh-btn-ghost ${shiny ? '!bg-sun !text-[#10302a]' : ''}`} aria-pressed={shiny} onClick={() => setShiny((s) => !s)} data-testid="sheet-shiny">
              <Sparkles className="h-4 w-4" /> {L('Chromatique', 'Shiny')}
            </button>
          </div>
        </div>
        <div className="px-2 md:pr-6 md:pt-4">
          <p className="tabular-nums text-ink-2">{fmtNum(p)}</p>
          <h2 className="hh-title break-words text-4xl sm:text-5xl" data-testid="sheet-name">{p.name}</h2>
          <p className="mt-1 text-ink-2">{p.title}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {p.types.map((t) => (
              <TypeBadge key={t} t={t} />
            ))}
            {p.category !== 'normal' && <span className="inline-flex items-center rounded-full bg-sun px-3 py-1 text-sm font-bold text-[#10302a]">{CATEGORY_NAME[p.category]}</span>}
          </div>
          <p className="mt-4 min-h-[3rem] leading-relaxed" data-testid="sheet-entry">
            {entry === null ? <span className="hh-shimmer block h-12 rounded-lg bg-paper-2" /> : entry || L('Description indisponible hors connexion.', 'Description unavailable offline.')}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
            {[
              [L('Taille', 'Height'), fmtHeight(p.height)],
              [L('Poids', 'Weight'), fmtWeight(p.weight)],
              [L('Région', 'Region'), regionName(p)],
              [L('Talents', 'Abilities'), p.abilities.join(', ')],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-sm text-ink-2">{k}</dt>
                <dd className="font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="mt-6 grid gap-7 px-2 md:grid-cols-2 md:px-4">
        <section>
          <h3 className="hh-title mb-3 text-xl">{L('Statistiques', 'Stats')}</h3>
          <div className="space-y-2">
            {p.stats.map((s, i) => (
              <div key={i} className="grid grid-cols-[7.5rem_2.2rem_1fr] items-center gap-2 text-sm">
                <span className="text-ink-2">{STAT_NAME[i]}</span>
                <strong className="text-right tabular-nums">{s}</strong>
                <span className="h-3 overflow-hidden rounded-full bg-paper-tint">
                  <span className="block h-full rounded-full bg-leaf transition-[width] duration-500" style={{ width: `${Math.min(100, (s / 200) * 100)}%` }} />
                </span>
              </div>
            ))}
            <p className="text-sm text-ink-2">
              Total{COLON}<strong className="text-ink-1">{statTotal(p)}</strong>
            </p>
          </div>
        </section>
        <section className="space-y-4">
          {matchups.map(([name, list]) =>
            list.length ? (
              <div key={name}>
                <h3 className="hh-title mb-2 text-xl">{name}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {list.map(({ t, x }) => (
                    <TypeBadge key={t} t={t} small>
                      {(x >= 4 || x === 0.25) && <span>×{x === 0.25 ? '¼' : x}</span>}
                    </TypeBadge>
                  ))}
                </div>
              </div>
            ) : null,
          )}
        </section>
      </div>
      {line.length > 1 && (
        <section className="mt-7 px-2 md:px-4">
          <h3 className="hh-title mb-2 text-xl">{L('Famille', 'Family')}</h3>
          <div className="flex flex-wrap gap-2">
            {line.map((f) => (
              <button key={f.id} onClick={() => show(f.id)} aria-current={f.id === id} className={`flex w-24 flex-col items-center rounded-2xl p-1.5 ${f.id === id ? 'bg-paper-tint' : 'bg-paper hover:bg-paper-2'}`}>
                <PokeImage id={f.id} className="h-16 w-16" />
                <span className="w-full truncate text-center text-sm font-bold">{f.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <div className="mt-7 flex justify-between gap-2 px-2 md:px-4">
        <button className="hh-btn-ghost min-w-0" onClick={() => show(byNum(p.num - 2).id)} data-testid="sheet-prev">
          <ChevronLeft className="h-4 w-4 shrink-0" /> <span className="truncate">{byNum(p.num - 2).name}</span>
        </button>
        <button className="hh-btn-ghost min-w-0" onClick={() => show(byNum(p.num).id)} data-testid="sheet-next">
          <span className="truncate">{byNum(p.num).name}</span> <ChevronRight className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </div>
  );
}

export function PokeCard({ p, onClick }: { p: Pokemon; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={p.name} className="group relative overflow-hidden rounded-[22px] p-3 text-left transition-transform hover:-translate-y-1" style={{ background: tint(p), contentVisibility: 'auto', containIntrinsicSize: '220px' }} data-testid="dex-card">
      <PokeImage id={p.id} variant="art" className="mx-auto aspect-square w-full" imgClassName="group-hover:scale-105 !transition-[transform,opacity]" />
      <span className="mt-2 block truncate font-display text-lg font-bold leading-tight">{p.name}</span>
      <span className="mt-1.5 flex items-center justify-between gap-1">
        <span className="flex flex-wrap gap-1">
          {p.types.map((t) => (
            <TypeBadge key={t} t={t} small />
          ))}
        </span>
      </span>
      <span className="absolute left-3 top-2.5 text-xs font-bold tabular-nums text-ink-2">{p.num}</span>
    </button>
  );
}

export function Pokedex({ query }: { query: URLSearchParams }) {
  const [q, setQ] = useState('');
  const [type, setType] = useState(0);
  const [gen, setGen] = useState(() => (GENS.includes(Number(query.get('gen'))) ? Number(query.get('gen')) : 0));
  const [count, setCount] = useState(PAGE);
  const [open, setOpen] = useState(() => !!POKE_BY_ID[query.get('p') ?? '']);
  const [sel, setSel] = useState<Pokemon>(() => POKE_BY_ID[query.get('p') ?? ''] ?? POKEMON[0]);
  const end = useRef<HTMLDivElement>(null);
  const list = useMemo(() => {
    const n = normalize(q);
    return POKEMON.filter((p) => (!gen || p.gen === gen) && (!type || p.types.includes(type)) && (!n || normalize(p.name).includes(n) || normalize(p.alt).includes(n) || String(p.num) === q.trim()));
  }, [q, type, gen]);
  useEffect(() => setCount(PAGE), [list]);
  // Chargement progressif : 48 cartes de plus à l'approche du bas de page.
  useEffect(() => {
    const el = end.current;
    if (!el || count >= list.length) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setCount((c) => c + PAGE), { rootMargin: '900px' });
    io.observe(el);
    return () => io.disconnect();
  }, [count, list.length]);

  return (
    <section className="mx-auto max-w-7xl px-4 pb-48 pt-10">
      <PageHead title="Pokédex">
        <p>{L('Les 1 025 Pokémon, avec leur cri, leur version chromatique et leurs faiblesses.', 'All 1,025 Pokémon, with their cry, shiny version and weaknesses.')}</p>
      </PageHead>
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" />
          <input className="hh-input pl-12" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Nom ou numéro', 'Name or number')} aria-label={L('Rechercher dans le Pokédex', 'Search the Pokédex')} data-testid="dex-search" />
        </div>
        <select className="hh-input !w-full font-bold sm:!w-auto" value={gen} onChange={(e) => setGen(Number(e.target.value))} aria-label={L('Région', 'Region')} data-testid="dex-gen">
          <option value={0}>{L('Toutes les régions', 'All regions')}</option>
          {GENS.map((g) => (
            <option key={g} value={g}>
              {REGION[g].name}
            </option>
          ))}
        </select>
        <select className="hh-input !w-full font-bold sm:!w-auto" value={type} onChange={(e) => setType(Number(e.target.value))} aria-label="Type" data-testid="dex-type">
          <option value={0}>{L('Tous les types', 'All types')}</option>
          {ALL_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPES[t].name}
            </option>
          ))}
        </select>
      </div>
      <p className="mb-3 font-bold text-ink-2" data-testid="dex-count">
        {list.length} Pokémon
      </p>
      {list.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6" data-testid="dex-grid">
          {list.slice(0, count).map((p) => (
            <PokeCard
              key={p.id}
              p={p}
              onClick={() => {
                sfx.click();
                setSel(p);
                setOpen(true);
              }}
            />
          ))}
        </div>
      ) : (
        <p className="hh-panel p-8 text-center">{L('Aucun Pokémon ne correspond. Essaie un autre nom ou retire un filtre.', 'No Pokémon matches. Try another name or remove a filter.')}</p>
      )}
      <div ref={end} className="h-px" />
      <Modal open={open} onClose={() => setOpen(false)} wide>
        <PokeSheet p={sel} />
      </Modal>
    </section>
  );
}
