import { AnimatePresence, motion } from 'framer-motion';
import { Check, Droplets, Egg, Gift, Plus, Sparkles, Sprout } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Berry } from '../components/Berry';
import { Plant } from '../components/Plant';
import { PageHead } from '../components/PageHead';
import { PokeImage } from '../components/PokeImage';
import { TypeBadge } from '../components/TypeBadge';
import { POKE_BY_ID, POKEMON } from '../data/pokemon';
import { sfx } from '../lib/audio';
import {
  buyPlot, claimQuest, endTrip, fmtLeft, garden, gift, GIFTS, harvest, matches, MAX_PLOTS, PLACES, plant, plotPrice, SEEDS, seedById, sendTrip, takeGift,
  todayQuests, trip, tripGain, TRIP_HOURS, useFarm, water, type TripReward,
} from '../lib/farm';
import { foundSet } from '../lib/found';
import { L, locale } from '../lib/i18n';
import { berries } from '../lib/profile';
import { normalize } from '../lib/text';

const num = (n: number) => n.toLocaleString(locale());

function DailyGift() {
  const g = gift();
  const open = () => takeGift() && sfx.caught();
  return (
    <div className="hh-panel p-5 pb-7" data-testid="gift">
      <h2 className="hh-title text-2xl">{L('Cadeau du jour', 'Daily gift')}</h2>
      <p className="mt-1 text-sm text-ink-2">{g.ready ? L('Un par jour de visite. Sauter un jour ne fait rien perdre.', 'One per day you visit. Missing a day loses nothing.') : L('Reviens demain pour le suivant.', 'Come back tomorrow for the next one.')}</p>
      <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">
        {GIFTS.map((r, i) => {
          const taken = g.ready ? i < g.next : i < (g.next || 7);
          const now = g.ready && i === g.next;
          const Icon = r.kind === 'egg' ? Egg : r.kind === 'seed' ? Sprout : Sparkles;
          return (
            <button key={i} disabled={!now} onClick={open} className={`flex flex-col items-center justify-between gap-1.5 rounded-2xl px-1 py-3 text-center text-sm font-bold ${now ? 'bg-sun text-[#10302a] shadow-gold hover:-translate-y-0.5' : taken ? 'bg-paper-tint text-ink-2' : 'bg-paper text-ink-2'}`} data-testid={now ? 'gift-open' : undefined}>
              {taken ? <Check className="h-7 w-7 text-ok" /> : now ? <Gift className="h-7 w-7" /> : r.kind === 'berries' ? <Berry className="h-7 w-7" /> : <Icon className="h-7 w-7 text-leaf" />}
              <span className="leading-tight">{r.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Quests() {
  const list = todayQuests();
  return (
    <div className="hh-panel p-5 pb-7" data-testid="quests">
      <h2 className="hh-title text-2xl">{L('Quêtes du jour', 'Daily quests')}</h2>
      <p className="mt-1 text-sm text-ink-2">{L('Les trois ensemble offrent un œuf. De nouvelles arrivent chaque matin.', 'All three together earn an egg. New ones arrive every morning.')}</p>
      <ul className="mt-3 divide-y-2 divide-ink-5">
        {list.map((q, i) => {
          const full = q.done >= q.goal;
          return (
            <li key={q.id} className="flex items-center gap-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-snug">{q.text}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper-tint"><span className="block h-full rounded-full bg-leaf" style={{ width: `${(q.done / q.goal) * 100}%` }} /></span>
                  <span className="text-sm tabular-nums text-ink-2">{q.done}/{q.goal}</span>
                </div>
              </div>
              {q.claimed ? (
                <Check className="mx-6 h-6 w-6 text-ok" aria-label={L('Reçue', 'Claimed')} />
              ) : (
                <button className={`hh-btn !px-4 !py-2 ${full ? 'hh-btn-magic' : ''}`} disabled={!full} onClick={() => claimQuest(i) && sfx.caught()} data-testid="quest-claim">
                  <Berry /> {q.reward}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Plots() {
  const g = garden();
  const [sel, setSel] = useState<number | null>(null);
  const [pop, setPop] = useState<{ i: number; n: number; key: number } | null>(null);
  const cash = berries();
  const tap = (i: number) => {
    const p = g.plots[i];
    if (!p) {
      sfx.click();
      return setSel(sel === i ? null : i);
    }
    if (p.ready <= Date.now()) {
      const n = harvest(i);
      sfx.absorb();
      setPop({ i, n, key: Date.now() });
    } else if (!p.watered) {
      water(i);
      sfx.wobble();
    }
  };
  return (
    <div className="hh-panel p-5 pb-7" data-testid="plots">
      <h2 className="hh-title text-2xl">{L('Parcelles', 'Plots')}</h2>
      <p className="mt-1 text-sm text-ink-2">{L('Plante, arrose une fois pour gagner du temps, puis reviens cueillir. Ça pousse même quand le site est fermé.', 'Plant, water once to save time, then come back to pick. It grows even when the site is closed.')}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {g.plots.map((p, i) => {
          const left = p ? p.ready - Date.now() : 0;
          const ripe = !!p && left <= 0;
          return (
            <button key={i} onClick={() => tap(i)} className={`relative flex flex-col items-center rounded-[20px] p-3 text-center ${sel === i ? 'bg-sun/50 ring-4 ring-sun' : ripe ? 'bg-sun/30 hover:bg-sun/50' : 'bg-paper hover:bg-paper-tint'}`} data-testid="plot" data-state={!p ? 'empty' : ripe ? 'ripe' : 'growing'}>
              <Plant plot={p} className="h-32 w-full" />
              <strong className="mt-1 leading-tight">{p ? seedById(p.seed).name : L('Terre nue', 'Bare soil')}</strong>
              <span className="mt-0.5 flex items-center gap-1 text-sm text-ink-2">
                {!p ? L('Planter', 'Plant') : ripe ? L('Cueillir', 'Pick') : <>{!p.watered && <Droplets className="h-4 w-4 text-[#2a7fd0]" />} {fmtLeft(left)}</>}
              </span>
              <AnimatePresence>
                {pop?.i === i && (
                  <motion.span key={pop.key} initial={{ y: 0, opacity: 1 }} animate={{ y: -60, opacity: 0 }} transition={{ duration: 1.3 }} className="pointer-events-none absolute top-1/3 font-display text-2xl font-extrabold text-leaf">+{pop.n}</motion.span>
                )}
              </AnimatePresence>
            </button>
          );
        })}
        {g.plots.length < MAX_PLOTS && (
          <button className="flex min-h-[190px] flex-col items-center justify-center gap-2 rounded-[20px] bg-paper p-3 text-ink-2 hover:bg-paper-tint disabled:opacity-60" disabled={cash < plotPrice()} onClick={() => buyPlot() && sfx.correct()} data-testid="plot-buy">
            <Plus className="h-8 w-8" />
            <span className="font-bold">{L('Nouvelle parcelle', 'New plot')}</span>
            <span className="flex items-center gap-1"><Berry /> {num(plotPrice())}</span>
          </button>
        )}
      </div>
      {sel !== null && !g.plots[sel] && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
          <p className="mb-2 font-bold">{L('Quelle graine ?', 'Which seed?')}</p>
          <div className="grid gap-2 sm:grid-cols-5">
            {SEEDS.map((s) => {
              const n = g.bag[s.id] ?? 0;
              return (
                <button
                  key={s.id}
                  disabled={!n && cash < s.price}
                  onClick={() => {
                    if (!plant(sel, s.id)) return;
                    sfx.flip();
                    setSel(g.plots.findIndex((p, k) => !p && k !== sel) >= 0 ? g.plots.findIndex((p, k) => !p && k !== sel) : null);
                  }}
                  className="flex items-center gap-3 rounded-2xl bg-paper p-3 text-left hover:bg-paper-tint disabled:opacity-50 sm:flex-col sm:text-center"
                  data-testid={`seed-${s.id}`}
                >
                  <span className="h-9 w-9 shrink-0 rounded-full" style={{ background: s.color, boxShadow: `inset 0 0 0 4px ${s.dark}` }} />
                  <span className="flex-1">
                    <strong className="block leading-tight">{s.name}</strong>
                    <span className="block text-sm text-ink-2">{fmtLeft(s.minutes * 60_000).replace(/( h| min) 00$/, '$1')}, {L('rapporte', 'gives')} {s.gives}</span>
                  </span>
                  <span className="hh-chip !text-sm">{n ? L(`${n} en stock`, `${n} in stock`) : <><Berry className="h-4 w-4" /> {s.price}</>}</span>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
}

function Trips() {
  const now = trip();
  const [place, setPlace] = useState(PLACES[0].id);
  const [hours, setHours] = useState(1);
  const [team, setTeam] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [loot, setLoot] = useState<TripReward | null>(null);
  const found = useMemo(foundSet, [now]);
  const list = useMemo(() => {
    const types = PLACES.find((p) => p.id === place)!.types;
    const good = (id: string) => (POKE_BY_ID[id].types.some((t) => types.includes(t)) ? 0 : 1);
    return POKEMON.filter((p) => found.has(p.id) && (!q || normalize(p.name).includes(normalize(q)))).sort((a, b) => good(a.id) - good(b.id)).slice(0, 60);
  }, [found, place, q]);
  const spot = PLACES.find((p) => p.id === (now?.place ?? place))!;
  const left = now ? now.back - Date.now() : 0;
  return (
    <div className="hh-panel p-5 pb-7" data-testid="trips">
      <h2 className="hh-title text-2xl">{L('Excursions', 'Trips')}</h2>
      {now ? (
        <div className="mt-3 text-center">
          <p className="font-bold">{spot.name}</p>
          <div className="my-3 flex justify-center gap-3">
            {now.ids.map((id) => (
              <PokeImage key={id} id={id} alt={POKE_BY_ID[id]?.name} variant="art" className={`h-24 w-24 ${left > 0 ? 'opacity-70' : ''}`} />
            ))}
          </div>
          {left > 0 ? (
            <p className="text-lg text-ink-2">{L('De retour dans', 'Back in')} <strong className="tabular-nums text-ink-1">{fmtLeft(left)}</strong></p>
          ) : (
            <button
              className="hh-btn hh-btn-magic"
              onClick={() => {
                setLoot(endTrip());
                sfx.caught();
                setTeam([]);
              }}
              data-testid="trip-end"
            >
              {L('Ouvrir le butin', 'Open the loot')}
            </button>
          )}
        </div>
      ) : found.size === 0 ? (
        <p className="mt-2 text-ink-2">{L('Trouve d’abord un Pokémon dans un jeu : tu pourras ensuite l’envoyer se promener.', 'Find a Pokémon in a game first, then you can send it out exploring.')}</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-ink-2">{L('Jusqu’à trois Pokémon. Ceux du bon type rapportent plus, et ils peuvent revenir avec une graine ou un œuf.', 'Up to three Pokémon. Matching types bring back more, and they may return with a seed or an egg.')}</p>
          {loot && (
            <p className="mt-3 rounded-2xl bg-sun px-4 py-2.5 font-bold text-[#10302a]" data-testid="trip-loot">
              {L('Butin :', 'Loot:')} {[L(`${loot.berries} baies`, `${loot.berries} berries`), loot.seed?.name, loot.egg && L('un œuf', 'an egg')].filter(Boolean).join(', ')}
            </p>
          )}
          <div className="mt-3 grid gap-1.5">
            {PLACES.map((p) => (
              <button key={p.id} aria-pressed={place === p.id} onClick={() => (sfx.click(), setPlace(p.id))} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2 text-left font-bold ${place === p.id ? 'bg-paper-tint ring-2 ring-leaf' : 'bg-paper hover:bg-paper-tint'}`}>
                {p.name}
                <span className="flex gap-1">{p.types.map((t) => <TypeBadge key={t} t={t} small />)}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-1.5">
            {TRIP_HOURS.map((h) => (
              <button key={h} aria-pressed={hours === h} onClick={() => (sfx.click(), setHours(h))} className={`flex-1 rounded-xl py-2 font-bold ${hours === h ? 'bg-leaf text-paper' : 'bg-paper text-ink-2 hover:bg-paper-tint'}`}>{h} h</button>
            ))}
          </div>
          <input className="hh-input mb-2 mt-3 !py-2.5" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Chercher un Pokémon trouvé', 'Search the Pokémon you’ve found')} aria-label={L('Chercher un Pokémon trouvé', 'Search the Pokémon you’ve found')} />
          <div className="grid max-h-48 grid-cols-5 gap-2 overflow-y-auto p-1 sm:grid-cols-7">
            {list.map((p) => {
              const on = team.includes(p.id);
              return (
                <button key={p.id} title={p.name} aria-pressed={on} onClick={() => (sfx.click(), setTeam(on ? team.filter((x) => x !== p.id) : [...team, p.id].slice(-3)))} className={`aspect-square rounded-2xl ${on ? 'bg-sun' : matches([p.id], place) ? 'bg-paper-tint' : 'bg-paper'}`} data-testid="trip-pick">
                  <PokeImage id={p.id} alt={p.name} className="h-full w-full" />
                </button>
              );
            })}
          </div>
          <button className="hh-btn hh-btn-magic mt-4 w-full" disabled={!team.length} onClick={() => (sfx.throwBall(), setLoot(null), sendTrip(place, team, hours))} data-testid="trip-go">
            {team.length ? <>{L('Partir pour', 'Set off for')} <Berry /> {num(tripGain(team, place, hours))}</> : L('Choisis au moins un Pokémon', 'Pick at least one Pokémon')}
          </button>
        </>
      )}
    </div>
  );
}

/** Le jardin rassemble tout ce qui rapporte des baies entre deux parties. */
export function Garden() {
  useFarm(true);
  return (
    <section className="mx-auto max-w-6xl px-4 pb-48 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHead title={L('Le jardin', 'The garden')}>
          <p>{L('Tout ce qui rapporte des baies entre deux parties.', 'Everything that earns berries between games.')}</p>
        </PageHead>
        <p className="mb-8 flex items-center gap-2 rounded-2xl bg-paper-3 px-5 py-3 font-display text-2xl font-extrabold tabular-nums" data-testid="garden-berries">
          <Berry className="h-7 w-7" /> {num(berries())}
        </p>
      </div>
      <div className="space-y-4">
        <Plots />
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <DailyGift />
            <Quests />
          </div>
          <Trips />
        </div>
      </div>
    </section>
  );
}
