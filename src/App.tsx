import { motion } from 'framer-motion';
import { Suspense, useCallback, useEffect, useState, type ComponentType } from 'react';
import { AchievementToast } from './components/AchievementToast';
import { EasterEggs } from './components/EasterEggs';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Meadow } from './components/Meadow';
import { Navbar } from './components/Navbar';
import { SeasonDecor } from './components/Extras';
import { LiveToast } from './components/LiveToast';
import { StatsModal } from './components/StatsModal';
import { Tutorial } from './components/Tutorial';
import { EXTRA_PAGES, modeByRoute, type ModeMeta, type Route } from './data/modes';
import { BRAND } from './lib/brand';
import { useRoute, type RouteState } from './hooks/useRoute';
import { L } from './lib/i18n';
import { portalUrl } from './lib/portal';
import { setPlayDate } from './lib/random';
import { Home } from './modes/Home';
import { page } from './lib/page';

const BerryPicking = page(() => import('./modes/BerryPicking'), 'BerryPicking');
const FusionMode = page(() => import('./modes/FusionMode'), 'FusionMode');
const Garden = page(() => import('./modes/Garden'), 'Garden');
const MemoryMode = page(() => import('./modes/MemoryMode'), 'MemoryMode');
const MixMode = page(() => import('./modes/MixMode'), 'MixMode');
const Trial = page(() => import('./modes/Trial'), 'Trial');
const TypesMode = page(() => import('./modes/TypesMode'), 'TypesMode');
const GhostPage = page(() => import('./modes/GhostPage'), 'GhostPage');
const IslePage = page(() => import('./modes/IslePage'), 'IslePage');
const NestPage = page(() => import('./modes/NestPage'), 'NestPage');
const TeamPage = page(() => import('./modes/TeamPage'), 'TeamPage');
const Album = page(() => import('./modes/Album'), 'Album');
const Archive = page(() => import('./modes/Archive'), 'Archive');
const ClassicMode = page(() => import('./modes/ClassicMode'), 'ClassicMode');
const loadClueModes = () => import('./modes/ClueModes');
const CryMode = page(loadClueModes, 'CryMode');
const EntryMode = page(loadClueModes, 'EntryMode');
const StatsMode = page(loadClueModes, 'StatsMode');
const DuelMode = page(() => import('./modes/DuelMode'), 'DuelMode');
const FriendChallenge = page(() => import('./modes/FriendChallenge'), 'FriendChallenge');
const ItemMode = page(() => import('./modes/ItemMode'), 'ItemMode');
const LiarMode = page(() => import('./modes/LiarMode'), 'LiarMode');
const MapPage = page(() => import('./modes/MapPage'), 'MapPage');
const loadPictureModes = () => import('./modes/PictureModes');
const PixelMode = page(loadPictureModes, 'PixelMode');
const SilhouetteMode = page(loadPictureModes, 'SilhouetteMode');
const ZoomMode = page(loadPictureModes, 'ZoomMode');
const Pokedex = page(() => import('./modes/Pokedex'), 'Pokedex');
const ProfilePage = page(() => import('./modes/ProfilePage'), 'ProfilePage');
const QuizMode = page(() => import('./modes/QuizMode'), 'QuizMode');
const RushMode = page(() => import('./modes/RushMode'), 'RushMode');
const ShinyMode = page(() => import('./modes/ShinyMode'), 'ShinyMode');
const Shop = page(() => import('./modes/Shop'), 'Shop');
const SortMode = page(() => import('./modes/SortMode'), 'SortMode');

const GAMES: Partial<Record<Route, ComponentType<{ meta: ModeMeta }>>> = {
  classique: ClassicMode, description: EntryMode, zoom: ZoomMode, statistiques: StatsMode, cri: CryMode, silhouette: SilhouetteMode, pixel: PixelMode,
  objets: ItemMode, quiz: QuizMode, chromatique: ShinyMode, mensonge: LiarMode, pesee: SortMode, survie: RushMode, duel: DuelMode,
  melange: MixMode, memory: MemoryMode, types: TypesMode, fusion: FusionMode, cueillette: BerryPicking, course: GhostPage,
};

function Page({ rs, go, onTutorial }: { rs: RouteState; go: (r: Route, extra?: string) => void; onTutorial: () => void }) {
  const meta = modeByRoute(rs.route);
  // Archives : la date rejouée est fixée avant le rendu du mode.
  setPlayDate(meta?.key ? rs.query.get('d') : null);
  const Game = GAMES[rs.route];
  if (Game && meta) return <Game meta={meta} />;
  switch (rs.route) {
    case 'defi':
      return <FriendChallenge meta={meta!} code={rs.param} />;
    case 'equipe':
      return <TeamPage go={go} />;
    case 'ile':
      return <IslePage param={rs.param} go={go} />;
    case 'elevage':
      return <NestPage go={go} />;
    case 'pokedex':
      return <Pokedex query={rs.query} />;
    case 'profil':
      return <ProfilePage go={go} />;
    case 'album':
      return <Album />;
    case 'archive':
      return <Archive />;
    case 'boutique':
      return <Shop />;
    case 'jardin':
      return <Garden />;
    case 'epreuve':
      return <Trial id={rs.param} go={go} />;
    case 'carte':
      return <MapPage go={go} />;
    default:
      return <Home go={go} onTutorial={onTutorial} />;
  }
}

export default function App() {
  const [rs, go] = useRoute();
  const [stats, setStats] = useState(false);
  const [tutorial, setTutorial] = useState(false);
  const name = modeByRoute(rs.route)?.name ?? EXTRA_PAGES.find((p) => p.route === rs.route)?.name;
  useEffect(() => void (document.title = name ? `${name}, ${BRAND}` : `${BRAND}${L(' : devine les 1 025 Pokémon', ': guess all 1,025 Pokémon')}`), [name]);
  const closeStats = useCallback(() => setStats(false), []);
  const closeTutorial = useCallback(() => setTutorial(false), []);

  return (
    <div className="relative min-h-screen">
      <Meadow />
      <SeasonDecor />
      <Navbar route={rs.route} go={go} onStats={() => setStats(true)} />
      {/* La clé force une page neuve à chaque adresse (archives, défis reçus…). */}
      <motion.main key={window.location.hash || '#/'} className="relative z-10 overflow-x-clip" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
        <ErrorBoundary>
          <Suspense fallback={<div className="min-h-[80vh]" />}><Page rs={rs} go={go} onTutorial={() => setTutorial(true)} /></Suspense>
        </ErrorBoundary>
      </motion.main>
      <footer className="relative z-10 px-4 pb-8 text-center text-sm">
        <p className="mb-3"><a href={portalUrl()} className="inline-block rounded-2xl bg-paper-3 px-5 py-2.5 font-bold text-ink-1 underline underline-offset-4" data-testid="portal-link">{L('Voir les autres jeux de La Borne', 'See the other games on La Borne')}</a></p>
        <p className="mx-auto max-w-2xl rounded-2xl bg-paper-3 px-5 py-3 text-ink-2">
          {L(
            'Projet de fan non officiel et gratuit, sans lien avec Nintendo, Creatures Inc., GAME FREAK ou The Pokémon Company. Pokémon et ses personnages leur appartiennent. Images, cris et données : PokeAPI.',
            'Free, unofficial fan project, not affiliated with Nintendo, Creatures Inc., GAME FREAK or The Pokémon Company, who own Pokémon and its characters. Images, cries and data: PokeAPI.',
          )}
        </p>
      </footer>
      <StatsModal open={stats} onClose={closeStats} />
      <Tutorial open={tutorial} onClose={closeTutorial} />
      <AchievementToast />
      <LiveToast />
      <EasterEggs />
    </div>
  );
}
