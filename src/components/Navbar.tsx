import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, Check, ChevronDown, Gamepad2, Languages, Menu, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, EXTRA_PAGES, MODES, type Route } from '../data/modes';
import { useMuted } from '../hooks/useMuted';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { BRAND } from '../lib/brand';
import { getLang, L, locale, setLang } from '../lib/i18n';
import { musicWanted, setMusicMood, startMusic } from '../lib/music';
import { natureWanted, setNatureScene, startNature } from '../lib/nature';
import { useProfile } from '../lib/profile';
import { useSky } from '../lib/sky';
import { isDailyDone } from '../lib/storage';
import { Avatar } from './Avatar';
import { Berry } from './Berry';
import { Logo } from './Logo';
import { portalUrl } from '../lib/portal';
import { SoundPanel } from './SoundPanel';

interface Props {
  route: Route;
  go: (r: Route) => void;
  onStats: () => void;
}

const NAV_PAGES: Route[] = ['pokedex', 'carte', 'equipe', 'elevage', 'jardin', 'boutique'];
const ICON_BTN = 'flex h-10 w-10 items-center justify-center rounded-xl text-ink-2 hover:bg-paper-tint hover:text-ink-1';

export function Navbar({ route, go, onStats }: Props) {
  const [muted, setMuted] = useMuted();
  const { profile, level, berries } = useProfile();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState(false);
  const sky = useSky();
  const logoClicks = useRef<number[]>([]);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [route]);
  // Les navigateurs exigent un geste avant de jouer du son : l'ambiance démarre au premier clic.
  useEffect(() => {
    const wake = () => {
      if (natureWanted()) startNature();
      if (musicWanted()) startMusic();
    };
    window.addEventListener('pointerdown', wake, { once: true });
    return () => window.removeEventListener('pointerdown', wake);
  }, []);
  useEffect(() => {
    setMusicMood(sky.mood);
    setNatureScene(sky.mood, sky.weather);
  }, [sky]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent | KeyboardEvent) => {
      if ('key' in e ? e.key === 'Escape' : !menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', close);
    };
  }, [menu]);

  const nav = (r: Route) => {
    sfx.click();
    setOpen(false);
    setMenu(false);
    go(r);
  };
  const onLogo = () => {
    const now = Date.now();
    logoClicks.current = [...logoClicks.current.filter((t) => now - t < 2500), now];
    if (logoClicks.current.length >= 7) {
      logoClicks.current = [];
      unlock('egg_logo');
      window.dispatchEvent(new Event('hh:gust'));
    }
    nav('home');
  };
  const openPanel = () => {
    sfx.click();
    setOpen(false);
    setPanel(true);
  };
  const toggleSound = () => {
    setMuted(!muted);
    if (muted) window.setTimeout(() => sfx.click(), 20);
  };
  const switchLang = () => setLang(getLang() === 'fr' ? 'en' : 'fr');
  const other = getLang() === 'fr' ? 'English' : 'Français';

  const modeList = (cat: string) =>
    MODES.filter((m) => m.category === cat).map((m) => (
      <button key={m.route} onClick={() => nav(m.route)} aria-current={route === m.route ? 'page' : undefined} className={`flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm font-bold leading-tight sm:gap-2.5 sm:px-3 sm:text-base ${route === m.route ? 'bg-paper-tint' : 'hover:bg-paper-2'}`}>
        <m.icon className="h-5 w-5 shrink-0 text-leaf" />
        <span className="min-w-0 flex-1">{m.name}</span>
        {m.key && isDailyDone(m.key) && <Check className="h-4 w-4 shrink-0 text-ok" strokeWidth={3} aria-label={L('Défi du jour terminé', 'Daily challenge done')} />}
      </button>
    ));

  return (
    <header className="sticky top-0 z-50 px-2 pt-2 sm:px-4 sm:pt-3">
      <div className="hh-panel mx-auto max-w-7xl !rounded-[22px]">
        <div className="flex h-16 items-center gap-1 px-2.5 pb-1 sm:gap-2 sm:px-4">
          <button onClick={onLogo} className="flex items-center gap-2 rounded-xl" aria-label={L('Accueil', 'Home')} data-testid="logo">
            <Logo />
            <span className="hh-title hidden whitespace-nowrap text-xl sm:block">{BRAND}</span>
          </button>

          <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label={L('Navigation principale', 'Main navigation')}>
            <div ref={menuRef}>
              <button onClick={() => (sfx.click(), setMenu((m) => !m))} aria-expanded={menu} className={`flex items-center gap-1 rounded-xl px-3.5 py-2 font-display font-bold hover:bg-paper-tint ${menu || MODES.some((m) => m.route === route) ? 'bg-paper-tint' : ''}`} data-testid="play-menu-btn">
                {L('Jouer', 'Play')} <ChevronDown className={`h-4 w-4 transition-transform ${menu ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {menu && (
                  <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }} className="hh-panel !absolute left-0 top-[calc(100%+10px)] grid w-[720px] grid-cols-3 gap-5 p-5 pb-7" data-testid="play-menu">
                    {CATEGORIES.map((cat) => (
                      <div key={cat.id}>
                        <p className="hh-title mb-2 px-3 text-lg">{cat.name}</p>
                        {modeList(cat.id)}
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {EXTRA_PAGES.filter((p) => NAV_PAGES.includes(p.route)).map((p) => (
              <button key={p.route} onClick={() => nav(p.route)} aria-current={route === p.route ? 'page' : undefined} className={`rounded-xl px-3.5 py-2 font-display font-bold hover:bg-paper-tint ${route === p.route ? 'bg-paper-tint' : ''}`}>
                {p.name}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-0.5">
            <button onClick={() => nav('profil')} className={`mr-1 flex items-center gap-2 rounded-2xl py-1 pl-1 pr-3 hover:bg-paper-tint ${route === 'profil' ? 'bg-paper-tint' : ''}`} aria-label={L(`Profil de ${profile.name}, niveau ${level.level}`, `${profile.name}’s profile, level ${level.level}`)} data-testid="nav-profile">
              <Avatar profile={profile} size={38} />
              <span className="text-left leading-tight">
                <span className="hidden max-w-[110px] truncate text-sm font-bold sm:block">{profile.name}</span>
                <span className="flex items-center gap-1 text-sm tabular-nums text-ink-2">
                  <Berry className="h-4 w-4" /> <span data-testid="nav-score">{berries.toLocaleString(locale())}</span>
                </span>
              </span>
            </button>
            <button onClick={() => (sfx.click(), onStats())} className={ICON_BTN} aria-label={L('Statistiques et succès', 'Stats and achievements')} title={L('Statistiques et succès', 'Stats and achievements')} data-testid="stats-btn">
              <BarChart3 className="h-5 w-5" />
            </button>
            <button onClick={openPanel} className={`${ICON_BTN} !hidden sm:!flex`} aria-label={L('Sons et ambiance', 'Sound and mood')} title={L('Sons et ambiance', 'Sound and mood')} data-testid="sound-btn">
              <SlidersHorizontal className="h-5 w-5" />
            </button>
            <button onClick={toggleSound} className={`${ICON_BTN} !hidden sm:!flex`} aria-label={muted ? L('Activer les sons', 'Turn sounds on') : L('Couper les sons', 'Turn sounds off')} aria-pressed={!muted} data-testid="mute-btn">
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <a href={portalUrl()} className={`${ICON_BTN} !hidden sm:!flex`} aria-label={L('Retour au portail des jeux', 'Back to the games portal')} title={L('Portail des jeux', 'Games portal')} data-testid="nav-portal">
              <Gamepad2 className="h-5 w-5" />
            </a>
            <button onClick={switchLang} className="hidden h-10 rounded-xl px-2.5 text-sm font-bold text-ink-2 hover:bg-paper-tint hover:text-ink-1 xl:block" data-testid="lang-btn">
              {other}
            </button>
            <button onClick={() => setOpen((o) => !o)} className={`${ICON_BTN} lg:!hidden`} aria-label="Menu" aria-expanded={open} data-testid="burger">
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden lg:hidden" aria-label="Menu">
              <div className="max-h-[calc(100vh-7rem)] space-y-4 overflow-y-auto border-t-2 border-ink-5 p-3 pb-6">
                {CATEGORIES.map((cat) => (
                  <div key={cat.id}>
                    <p className="hh-title mb-1 px-2 text-lg sm:px-3">{cat.name}</p>
                    <div className="grid grid-cols-2 gap-x-1">{modeList(cat.id)}</div>
                  </div>
                ))}
                <div>
                  <p className="hh-title mb-1 px-2 text-lg sm:px-3">{L('À explorer', 'Explore')}</p>
                  <div className="grid grid-cols-2 gap-x-1">
                    {EXTRA_PAGES.map((p) => (
                      <button key={p.route} onClick={() => nav(p.route)} className={`flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold sm:gap-2.5 sm:px-3 sm:text-base ${route === p.route ? 'bg-paper-tint' : 'hover:bg-paper-2'}`}>
                        <p.icon className="h-5 w-5 text-leaf" /> {p.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 px-2">
                  <button className="hh-btn-ghost sm:!hidden" onClick={openPanel}>
                    <SlidersHorizontal className="h-4 w-4" /> {L('Sons et ambiance', 'Sound and mood')}
                  </button>
                  <button className="hh-btn-ghost sm:!hidden" onClick={toggleSound}>
                    {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />} {muted ? L('Activer les sons', 'Sounds on') : L('Couper les sons', 'Sounds off')}
                  </button>
                  <a className="hh-btn-ghost sm:!hidden" href={portalUrl()}>
                    <Gamepad2 className="h-4 w-4" /> {L('Portail des jeux', 'Games portal')}
                  </a>
                  <button className="hh-btn-ghost" onClick={switchLang}>
                    <Languages className="h-4 w-4" /> {other}
                  </button>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
      <SoundPanel open={panel} onClose={() => setPanel(false)} />
    </header>
  );
}
