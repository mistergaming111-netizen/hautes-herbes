import { AnimatePresence, motion } from 'framer-motion';
import { Check, GraduationCap, Play, Shuffle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EggCard } from '../components/EggCard';
import { Extras } from '../components/Extras';
import { FarmBand } from '../components/FarmBand';
import { WeeklyCard } from '../components/WeeklyCard';
import { useSky, weatherChoice, weatherUntil, type Weather } from '../lib/sky';
import { CATEGORIES, DAILY_MODES, EXTRA_PAGES, MODES, type ModeMeta, type Route } from '../data/modes';
import { artUrl, POKEMON } from '../data/pokemon';
import { TYPES, type Pokemon } from '../data/types';
import { useCountdown } from '../hooks/useCountdown';
import { useStats } from '../hooks/useStats';
import { trackGrass } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { BRAND } from '../lib/brand';
import { playCry } from '../lib/cry';
import { L } from '../lib/i18n';
import { pick } from '../lib/random';
import { isDailyDone } from '../lib/storage';

type Go = (r: Route, extra?: string) => void;

/** Couleur de chaque mode, empruntée aux types. */
const TONE: Record<string, number> = {
  classique: 12, silhouette: 8, cri: 14, zoom: 11, pixel: 7, description: 5, statistiques: 9, objets: 10,
  quiz: 16, chromatique: 18, mensonge: 4, pesee: 6, survie: 2, duel: 3, defi: 17, fusion: 14, melange: 15, types: 17, memory: 13, cueillette: 10, course: 8,
};

/** Une touffe remue ; la toucher fait sortir le Pokémon qui s'y cachait. */
function Tuft({ poke, open, peek, onClick, onSheet, delay, className = '' }: { poke: Pokemon; open: boolean; peek: boolean; onClick: () => void; onSheet: () => void; delay: number; className?: string }) {
  return (
    <div className={`relative flex-1 ${className}`}>
      <AnimatePresence>
        {open && (
          <motion.div
            key={poke.id}
            className="absolute inset-x-[-12%] bottom-[38%] z-0 flex flex-col items-center"
            initial={{ y: 120, scale: 0.5, opacity: 0 }}
            animate={{ y: [120, -34, 0], scale: 1, opacity: 1 }}
            exit={{ y: 130, scale: 0.6, opacity: 0 }}
            transition={{ duration: 0.55, times: [0, 0.65, 1] }}
          >
            <button onClick={onSheet} className="mb-1 whitespace-nowrap rounded-full bg-paper-3 px-3.5 py-1.5 font-display text-base font-bold shadow-gold hover:bg-sun hover:text-[#10302a]" data-testid="wild-name">
              {poke.name}
            </button>
            <img src={artUrl(poke.id)} alt="" className="aspect-square w-full max-w-[200px] object-contain" draggable={false} />
          </motion.div>
        )}
      </AnimatePresence>
      <motion.img src={artUrl(poke.id)} alt="" draggable={false} className="pointer-events-none absolute inset-x-[18%] bottom-[14%] z-0 mx-auto aspect-square w-[64%] object-contain brightness-0" initial={false} animate={peek && !open ? { y: '-26%', opacity: 0.8 } : { y: '45%', opacity: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }} aria-hidden />
      <button onClick={onClick} className="relative z-10 block w-full" aria-label={L('Fouiller les hautes herbes', 'Search the tall grass')} data-testid="tuft">
        <svg viewBox="0 0 160 120" className="hh-rustle w-full overflow-visible" style={{ animationDelay: `${delay}s` }} aria-hidden>
          <ellipse cx="80" cy="118" rx="74" ry="8" fill="rgb(var(--grass-2))" opacity=".35" />
          <path d="M8 118C10 84 2 60-6 44c20 12 32 36 36 74zM52 118C46 70 40 44 26 22c26 18 42 50 48 96zM100 118C98 62 104 36 118 10c4 34 4 68 8 108zM128 118c0-32 14-56 34-68-12 20-14 42-10 68z" fill="rgb(var(--grass-1))" />
          <path d="M28 118C28 86 24 70 12 58c22 8 34 30 38 60zM70 118C66 66 70 34 82 0c12 34 16 72 10 118zM112 118c0-34 10-60 28-78-6 26-4 50-4 78z" fill="rgb(var(--grass-2))" />
        </svg>
      </button>
    </div>
  );
}

const SKY_TEXT: Record<Exclude<Weather, 'clear'>, string> = {
  cloudy: L('Ciel couvert', 'Cloudy'),
  rain: L('Averse', 'Showers'),
  snow: L('Il neige', 'Snowing'),
  wind: L('Grand vent', 'Windy'),
  rainbow: L('Arc-en-ciel', 'Rainbow'),
};

function Hero({ go, onTutorial }: { go: Go; onTutorial: () => void }) {
  const [hidden, setHidden] = useState(() => Array.from({ length: 5 }, () => pick(POKEMON)));
  const [open, setOpen] = useState<number | null>(null);
  const next = DAILY_MODES.find((m) => !isDailyDone(m.key));
  const { weather } = useSky();
  // Images prêtes avant le premier clic.
  useEffect(() => {
    const t = window.setTimeout(() => hidden.forEach((p) => (new Image().src = artUrl(p.id))), 1200);
    return () => window.clearTimeout(t);
  }, [hidden]);
  // De temps en temps, quelqu'un sort le bout du nez.
  const [peek, setPeek] = useState<number | null>(null);
  useEffect(() => {
    if (open !== null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setPeek(null);
    let hide = 0;
    const t = window.setInterval(() => {
      setPeek(Math.floor(Math.random() * (window.innerWidth < 640 ? 3 : 5)));
      hide = window.setTimeout(() => setPeek(null), 1900);
    }, 4200);
    return () => (window.clearInterval(t), window.clearTimeout(hide));
  }, [open]);
  const rummage = (i: number) => {
    if (open === i) {
      setOpen(null);
      window.setTimeout(() => setHidden((h) => h.map((p, k) => (k === i ? pick(POKEMON) : p))), 450);
      return;
    }
    sfx.tick();
    setOpen(i);
    trackGrass(hidden[i].id);
    playCry(hidden[i].id).catch(() => {});
  };
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:pt-16">
      <h1 className="hh-title text-[clamp(3.6rem,13vw,9.5rem)] !leading-[0.86] !tracking-[-0.045em]">{BRAND}</h1>
      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <p className="max-w-lg text-lg text-ink-1 sm:text-xl">
          {L('1 025 Pokémon se cachent ici. Retrouve-les à leur ombre, leur cri, leurs stats ou un simple détail : 21 jeux, un nouveau défi chaque jour.', '1,025 Pokémon are hiding here. Find them by shadow, cry, stats or a single detail: 21 games, with new challenges every day.')}
        </p>
        <div className="flex flex-wrap gap-3">
          <button className="hh-btn hh-btn-magic !px-7 !py-4 !text-lg" onClick={() => (sfx.click(), go(next?.route ?? pick(MODES).route))} data-testid="hero-play">
            {next ? <Play className="h-5 w-5 fill-current" /> : <Shuffle className="h-5 w-5" />} {next ? L(`Jouer : ${next.name}`, `Play ${next.name}`) : L('Un mode au hasard', 'A random mode')}
          </button>
          {weather !== 'clear' && (
            <p className="order-last w-full text-ink-1 lg:text-right" data-testid="weather">
              {SKY_TEXT[weather]} {weatherChoice() === 'auto' && L(`jusqu’à ${weatherUntil()} h`, `until ${weatherUntil()}:00`)}
            </p>
          )}
          <button className="hh-btn !py-4" onClick={onTutorial} data-testid="hero-tutorial">
            <GraduationCap className="h-5 w-5" /> {L('Apprendre en 1 minute', 'Learn in 1 minute')}
          </button>
        </div>
      </div>
      <div className="mt-40 flex items-end gap-2 sm:mt-48 sm:gap-6" data-testid="wild-grass">
        {hidden.map((p, i) => (
          <Tuft key={i} poke={p} open={open === i} peek={peek === i} delay={-i * 0.7} onClick={() => rummage(i)} onSheet={() => go('pokedex', `?p=${p.id}`)} className={i > 2 ? 'hidden sm:block' : ''} />
        ))}
      </div>
    </div>
  );
}

/** Le Pokémon qui dépasse derrière chaque carte. */
const HOST: Record<string, string> = {
  classique: '25', silhouette: '94', cri: '39', zoom: '50', pixel: '137', description: '79', statistiques: '448', objets: '52', fusion: '132', quiz: '65', chromatique: '133',
  mensonge: '571', pesee: '143', melange: '441', types: '6', memory: '151', survie: '78', cueillette: '10', duel: '68', course: '59', defi: '175',
};

/** Les jeux les plus joués, à portée de main. */
function Favourites({ go }: { go: Go }) {
  const { modes } = useStats();
  const n = (m: ModeMeta) => (m.key ? modes[m.key].played : 0);
  const list = MODES.filter(n).sort((a, b) => n(b) - n(a)).slice(0, 4);
  if (list.length < 2) return null;
  return (
    <section data-testid="favs">
      <h2 className="hh-title mb-4 text-3xl sm:text-4xl">{L('Tes favoris', 'Your favourites')}</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {list.map((m) => (
          <button key={m.route} onClick={() => (sfx.click(), go(m.route))} className="hh-panel flex items-center gap-3 p-3 pb-4 text-left transition-transform hover:-translate-y-1">
            <img src={artUrl(HOST[m.route] ?? '25')} alt="" loading="lazy" className="h-11 w-11 shrink-0 object-contain sm:h-14 sm:w-14" />
            <span className="min-w-0"><b className="hh-title block text-lg">{m.name}</b><span className="text-sm text-ink-2">{m.key && !isDailyDone(m.key) ? L('Défi à faire', 'Challenge ready') : L(`${n(m)} ${n(m) > 1 ? 'parties' : 'partie'}`, `${n(m)} ${n(m) > 1 ? 'games' : 'game'}`)}</span></span>
          </button>
        ))}
      </div>
    </section>
  );
}

function ModeTile({ m, go, big }: { m: ModeMeta; go: Go; big?: boolean }) {
  const done = m.key ? isDailyDone(m.key) : false;
  const { color, dark } = TYPES[TONE[m.route]];
  const Icon = m.icon;
  return (
    <div className={`group relative ${big ? 'sm:col-span-2 lg:row-span-2' : ''}`}>
    <img src={artUrl(HOST[m.route] ?? '25')} alt="" loading="lazy" draggable={false} className={`pointer-events-none absolute right-3 object-contain transition-transform duration-300 group-hover:-translate-y-3 ${big ? '-top-14 h-32 w-32' : '-top-9 h-20 w-20'} ${m.route === 'silhouette' ? 'brightness-0' : ''}`} />
    <button onClick={() => (sfx.click(), go(m.route))} className={`hh-panel relative flex h-full w-full text-left ${big ? 'flex-col justify-between gap-6 p-6 pb-8' : 'items-start gap-4 p-4 pb-6'}`} data-testid="mode-tile">
      <span className={`flex shrink-0 items-center justify-center transition-transform group-hover:-rotate-6 ${big ? 'h-20 w-20 rounded-[26px]' : 'h-12 w-12 rounded-2xl'}`} style={{ background: color, color: dark ? '#1c2620' : '#fff' }}>
        <Icon className={big ? 'h-10 w-10' : 'h-6 w-6'} />
      </span>
      {big && (
        <span className="flex gap-2" aria-hidden>
          {['#1d8248', '#bb3a50', '#b06206', '#1d8248', '#1d8248', '#bb3a50', '#1d8248'].map((c, i) => (
            <span key={i} className="aspect-square flex-1 rounded-xl sm:rounded-2xl" style={{ background: c }} />
          ))}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={`hh-title ${big ? 'text-4xl sm:text-5xl' : 'text-xl'}`}>{m.name}</span>
          {done && (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ok text-paper" title={L('Défi du jour terminé', 'Daily challenge done')}>
              <Check className="h-4 w-4" strokeWidth={3} />
            </span>
          )}
        </span>
        <span className={`mt-1 block text-ink-2 ${big ? 'text-lg' : 'text-sm leading-snug'}`}>{m.tagline}</span>
      </span>
    </button>
    </div>
  );
}

export function Home({ go, onTutorial }: { go: Go; onTutorial: () => void }) {
  useStats();
  const countdown = useCountdown();
  const done = DAILY_MODES.filter((m) => isDailyDone(m.key)).length;
    return (
    <div className="pb-48">
      <Hero go={go} onTutorial={onTutorial} />
      <div className="mx-auto max-w-6xl space-y-12 px-4 pt-14">
        <Extras go={go} />
        <Favourites go={go} />
        {CATEGORIES.map((cat, i) => (
          <section key={cat.id}>
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="hh-title text-3xl sm:text-4xl">{cat.name}</h2>
              {i === 0 && (
                <p className="rounded-2xl bg-paper-3 px-4 py-2 text-ink-2" data-testid="daily-progress">
                  {L(`${done} ${done > 1 ? 'défis du jour terminés' : 'défi du jour terminé'} sur ${DAILY_MODES.length}. Les prochains arrivent dans`, `${done} of ${DAILY_MODES.length} daily challenges done. New ones in`)} <strong className="tabular-nums text-ink-1">{countdown}</strong>.
                </p>
              )}
            </div>
            <div className={`grid gap-x-3 gap-y-11 pt-9 sm:grid-cols-2 ${cat.id === 'arcade' ? 'lg:grid-cols-3' : cat.id === 'quiz' ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
              {MODES.filter((m) => m.category === cat.id).map((m) => (
                <ModeTile key={m.route} m={m} go={go} big={m.route === 'classique'} />
              ))}
              {cat.id === 'guess' && (
                <button onClick={() => (sfx.click(), go(pick(MODES.filter((m) => m.key)).route))} className="hh-btn !justify-start !gap-4 !rounded-[24px] p-4 text-left text-xl" data-testid="random-mode">
                  <Shuffle className="ml-3 h-6 w-6 shrink-0" /> {L('Choisis pour moi', 'Pick one for me')}
                </button>
              )}
            </div>
          </section>
        ))}
        <FarmBand go={go} />
        <div className="grid gap-3 lg:grid-cols-2">
          <EggCard />
          <WeeklyCard />
        </div>
        <section>
          <h2 className="hh-title mb-4 text-3xl sm:text-4xl">{L('À explorer aussi', 'More to explore')}</h2>
          <ul className="hh-panel grid gap-x-8 p-3 pb-5 sm:grid-cols-2 sm:p-5 sm:pb-7">
            {EXTRA_PAGES.map((p) => (
              <li key={p.route}>
                <button onClick={() => (sfx.click(), go(p.route))} className="flex w-full items-center gap-4 rounded-2xl p-3 text-left hover:bg-paper-tint">
                  <p.icon className="h-6 w-6 shrink-0 text-leaf" />
                  <span>
                    <span className="block font-display text-lg font-bold leading-tight">{p.name}</span>
                    <span className="text-sm text-ink-2">{p.description}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
