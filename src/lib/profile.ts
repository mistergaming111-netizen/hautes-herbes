import { useEffect, useState } from 'react';
import { L } from './i18n';
import { loadStats, onStatsChange } from './storage';

/* ---------- Cosmétiques ---------- */

export type CosmeticKind = 'border' | 'title' | 'theme' | 'ball' | 'burst' | 'trail';

export interface Cosmetic {
  id: string;
  kind: CosmeticKind;
  name: string;
  price: number;
  /** classe CSS (bordures) */
  css?: string;
}

export const BORDERS: Cosmetic[] = [
  { id: 'border:leaf', kind: 'border', name: L('Brin d’herbe', 'Blade of grass'), price: 0, css: 'hh-frame-leaf' },
  { id: 'border:water', kind: 'border', name: L('Ruisseau', 'Stream'), price: 600, css: 'hh-frame-water' },
  { id: 'border:fire', kind: 'border', name: L('Feu de camp', 'Campfire'), price: 900, css: 'hh-frame-fire' },
  { id: 'border:electric', kind: 'border', name: L('Rayures d’orage', 'Storm stripes'), price: 1400, css: 'hh-frame-electric' },
  { id: 'border:ghost', kind: 'border', name: L('Brume hantée', 'Haunted mist'), price: 2200, css: 'hh-frame-ghost' },
  { id: 'border:shiny', kind: 'border', name: L('Chromatique', 'Shiny'), price: 3500, css: 'hh-frame-shiny' },
  { id: 'border:berry', kind: 'border', name: L('Panier de baies', 'Berry basket'), price: 750, css: 'hh-frame-berry' },
  { id: 'border:ice', kind: 'border', name: L('Givre', 'Frost'), price: 1100, css: 'hh-frame-ice' },
  { id: 'border:honey', kind: 'border', name: L('Rayon de miel', 'Honeycomb'), price: 1700, css: 'hh-frame-honey' },
  { id: 'border:petal', kind: 'border', name: L('Pluie de pétales', 'Petal shower'), price: 2000, css: 'hh-frame-petal' },
  { id: 'border:cosmic', kind: 'border', name: L('Ciel étoilé', 'Starry sky'), price: 2900, css: 'hh-frame-cosmic' },
  { id: 'border:gold', kind: 'border', name: L('Or du champion', 'Champion’s gold'), price: 6000, css: 'hh-frame-gold' },
  // Cadres et titres d'événement : jamais en vente.
  { id: 'border:winter', kind: 'border', name: L('Écharpe de laine', 'Woollen scarf'), price: -1, css: 'hh-frame-winter' },
  { id: 'border:spring', kind: 'border', name: L('Couronne de fleurs', 'Flower crown'), price: -1, css: 'hh-frame-spring' },
  { id: 'border:summer', kind: 'border', name: L('Bouée rayée', 'Striped float'), price: -1, css: 'hh-frame-summer' },
  { id: 'border:fright', kind: 'border', name: L('Lanterne creuse', 'Hollow lantern'), price: -1, css: 'hh-frame-fright' },
];

export const BALLS: Cosmetic[] = [
  { id: 'ball:grass', kind: 'ball', name: L('Cosse d’herbe', 'Grass pod'), price: 0 },
  { id: 'ball:berry', kind: 'ball', name: L('Cosse de fruit', 'Fruit pod'), price: 500 },
  { id: 'ball:tide', kind: 'ball', name: L('Cosse des marées', 'Tide pod'), price: 900 },
  { id: 'ball:sunset', kind: 'ball', name: L('Cosse du soir', 'Sunset pod'), price: 1300 },
  { id: 'ball:night', kind: 'ball', name: L('Cosse de minuit', 'Midnight pod'), price: 1900 },
  { id: 'ball:crystal', kind: 'ball', name: L('Cosse de givre', 'Frost pod'), price: 3000 },
];

/** Envolée affichée à la victoire. */
export const BURSTS: Cosmetic[] = [
  { id: 'burst:leaf', kind: 'burst', name: L('Feuilles', 'Leaves'), price: 0 },
  { id: 'burst:petal', kind: 'burst', name: L('Pétales', 'Petals'), price: 600 },
  { id: 'burst:bubble', kind: 'burst', name: L('Bulles', 'Bubbles'), price: 900 },
  { id: 'burst:star', kind: 'burst', name: L('Étoiles', 'Stars'), price: 1500 },
  { id: 'burst:flake', kind: 'burst', name: L('Flocons', 'Snowflakes'), price: 1500 },
  { id: 'burst:rainbow', kind: 'burst', name: L('Confettis arc-en-ciel', 'Rainbow confetti'), price: 2600 },
];

/** Traces laissées par le compagnon quand il se promène. */
export const TRAILS: Cosmetic[] = [
  { id: 'trail:none', kind: 'trail', name: L('Aucune trace', 'No trail'), price: 0 },
  { id: 'trail:leaf', kind: 'trail', name: L('Brins d’herbe', 'Blades of grass'), price: 400 },
  { id: 'trail:spark', kind: 'trail', name: L('Étincelles', 'Sparks'), price: 1000 },
  { id: 'trail:heart', kind: 'trail', name: L('Petits cœurs', 'Little hearts'), price: 1600 },
  { id: 'trail:note', kind: 'trail', name: L('Notes de musique', 'Music notes'), price: 2200 },
];

export const TITLES: Cosmetic[] = [
  { id: 'title:walker', kind: 'title', name: L('Promeneur', 'Rambler'), price: 0 },
  { id: 'title:bug', kind: 'title', name: L('Chasseur d’insectes', 'Bug hunter'), price: 300 },
  { id: 'title:camper', kind: 'title', name: L('Campeur du dimanche', 'Weekend camper'), price: 500 },
  { id: 'title:ear', kind: 'title', name: L('Fine oreille', 'Keen ear'), price: 800 },
  { id: 'title:prof', kind: 'title', name: L('Assistant de labo', 'Lab assistant'), price: 1200 },
  { id: 'title:shiny', kind: 'title', name: L('Œil chromatique', 'Shiny eye'), price: 1800 },
  { id: 'title:dragon', kind: 'title', name: L('Maître dragon', 'Dragon tamer'), price: 2600 },
  { id: 'title:legend', kind: 'title', name: L('Légende des prairies', 'Legend of the meadows'), price: 5000 },
  { id: 'title:garden', kind: 'title', name: L('Main verte', 'Green thumb'), price: 400 },
  { id: 'title:snack', kind: 'title', name: L('Goûteur de baies', 'Berry taster'), price: 600 },
  { id: 'title:nap', kind: 'title', name: L('Champion de sieste', 'Nap champion'), price: 700 },
  { id: 'title:lost', kind: 'title', name: L('Toujours perdu dans la grotte', 'Always lost in the cave'), price: 1000 },
  { id: 'title:storm', kind: 'title', name: L('Chasseur d’orages', 'Storm chaser'), price: 1500 },
  { id: 'title:fisher', kind: 'title', name: L('Pêcheur patient', 'Patient angler'), price: 1600 },
  { id: 'title:ghost', kind: 'title', name: L('Ami des spectres', 'Friend of ghosts'), price: 2200 },
  { id: 'title:fossil', kind: 'title', name: L('Réveilleur de fossiles', 'Fossil waker'), price: 3200 },
  { id: 'title:winter', kind: 'title', name: L('Bonhomme de neige', 'Snow builder'), price: -1 },
  { id: 'title:spring', kind: 'title', name: L('Roi ou reine des pétales', 'Petal royalty'), price: -1 },
  { id: 'title:summer', kind: 'title', name: L('En maillot toute l’année', 'Beachwear all year'), price: -1 },
  { id: 'title:fright', kind: 'title', name: L('Même pas peur', 'Not even scared'), price: -1 },
  // Gagné à l'épreuve finale : jamais en vente.
  { id: 'title:champion', kind: 'title', name: L('Champion des neuf régions', 'Champion of the nine regions'), price: -1 },
];

/* ---------- Profil ---------- */

export interface Profile {
  name: string;
  avatar: string | null;
  border: string;
  title: string;
}

const PROFILE_KEY = 'hh:profile:v1';
const OWNED_KEY = 'hh:owned:v1';
const SPENT_KEY = 'hh:spent';
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function onProfileChange(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function loadProfile(): Profile {
  const def: Profile = { name: L('Promeneur', 'Rambler'), avatar: null, border: 'border:leaf', title: 'title:walker' };
  try {
    return { ...def, ...(JSON.parse(localStorage.getItem(PROFILE_KEY) ?? '{}') as Partial<Profile>) };
  } catch {
    return def;
  }
}

export function saveProfile(p: Partial<Profile>) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...loadProfile(), ...p }));
  emit();
}

/* ---------- Niveau (XP = points cumulés) ---------- */

export function xpForLevel(level: number): number {
  return 150 + (level - 1) * 60;
}

export function levelInfo(xp: number) {
  let level = 1;
  let rest = xp;
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level);
    level += 1;
  }
  return { level, current: rest, needed: xpForLevel(level), ratio: rest / xpForLevel(level) };
}

/* ---------- Baies (monnaie de la boutique) ---------- */

export function spentBerries(): number {
  return Number(localStorage.getItem(SPENT_KEY) ?? '0') || 0;
}

/** Baies disponibles : points gagnés moins dépenses. */
export function berries(): number {
  return Math.max(0, loadStats().score - spentBerries());
}

/** Paie une somme : renvoie false si les baies manquent. */
export function spendBerries(n: number): boolean {
  if (berries() < n) return false;
  localStorage.setItem(SPENT_KEY, String(spentBerries() + n));
  emit();
  return true;
}

/** Baies gagnées hors des parties (jardin, quêtes…) : elles n'augmentent pas le niveau. */
export function gainBerries(n: number) {
  localStorage.setItem(SPENT_KEY, String(spentBerries() - Math.round(n)));
  emit();
}

export function ownedSet(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(OWNED_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

export function isOwned(id: string, price = 1): boolean {
  return price === 0 || ownedSet().has(id);
}

export function grant(id: string) {
  const s = ownedSet();
  s.add(id);
  localStorage.setItem(OWNED_KEY, JSON.stringify([...s]));
  emit();
}

/** Achète un cosmétique : renvoie false si les baies manquent. */
export function buy(id: string, price: number): boolean {
  if (isOwned(id, price)) return true;
  if (!spendBerries(price)) return false;
  grant(id);
  return true;
}

export function cosmeticById(id: string): Cosmetic | undefined {
  return [...BORDERS, ...TITLES, ...BALLS, ...BURSTS, ...TRAILS].find((c) => c.id === id);
}

/** Cosse, envolée ou trace choisie, sans le préfixe. */
export const equipped = (kind: 'ball' | 'burst' | 'trail', def: string) => localStorage.getItem(`hh:${kind}`) ?? def;
export function equip(kind: 'ball' | 'burst' | 'trail', id: string) {
  localStorage.setItem(`hh:${kind}`, id.split(':')[1]);
  emit();
}

/** Hook : profil + niveau + baies, mis à jour en direct. */
export function useProfile() {
  const read = () => {
    const stats = loadStats();
    return { profile: loadProfile(), level: levelInfo(stats.score), berries: berries(), owned: ownedSet(), score: stats.score };
  };
  const [state, setState] = useState(read);
  useEffect(() => {
    const on = () => setState(read());
    const a = onProfileChange(on);
    const b = onStatsChange(on);
    return () => {
      a();
      b();
    };
  }, []);
  return state;
}
