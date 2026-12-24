import {
  AudioLines, Backpack, Egg, Flag, PawPrint, Blend, Combine, Copy, Shield, ShoppingBasket, Sprout, BarChart3, BookOpen, BookOpenText, CalendarDays, Ghost, GraduationCap, Grid3x3, LayoutGrid, Link2, Map as MapIcon,
  Scale, Search, Sparkles, Store, Swords, Timer, UserCircle, VenetianMask, ZoomIn, type LucideIcon,
} from 'lucide-react';
import { L } from '../lib/i18n';
import type { ModeKey } from '../lib/storage';

export type Route =
  | 'home' | 'classique' | 'description' | 'zoom' | 'statistiques' | 'cri' | 'silhouette' | 'pixel' | 'objets'
  | 'quiz' | 'chromatique' | 'mensonge' | 'pesee' | 'survie' | 'duel' | 'defi' | 'melange' | 'memory' | 'types' | 'fusion' | 'cueillette'
  | 'pokedex' | 'profil' | 'album' | 'archive' | 'boutique' | 'carte' | 'jardin' | 'epreuve' | 'equipe' | 'ile' | 'elevage' | 'course';

export type ModeCategory = 'guess' | 'quiz' | 'arcade';

export interface ModeMeta {
  /** clé de statistiques ; absente pour les modes sans défi du jour (Duel, Défi entre amis) */
  key: ModeKey | null;
  route: Route;
  name: string;
  tagline: string;
  icon: LucideIcon;
  category: ModeCategory;
  rules: string[];
}

export const MODES: ModeMeta[] = [
  {
    key: 'classic', route: 'classique', category: 'guess', icon: Search,
    name: L('Classique', 'Classic'),
    tagline: L('Trouve le Pokémon mystère grâce à ses types, sa région, sa taille…', 'Find the mystery Pokémon from its types, region, size…'),
    rules: [
      L('Propose un Pokémon : ses 7 caractéristiques sont comparées à celles du Pokémon mystère.', 'Guess a Pokémon: its 7 traits are compared with the mystery one.'),
      L('Vert : identique. Orange : un type en commun. Rouge : différent.', 'Green: identical. Orange: one type in common. Red: different.'),
      L('Une flèche vers le haut veut dire que le Pokémon mystère est plus grand, plus lourd, plus évolué ou d’une région plus récente.', 'An up arrow means the mystery Pokémon is taller, heavier, more evolved or from a later region.'),
      L('Deux indices se débloquent après 5 et 8 essais. En Hardcore : 6 essais, aucun indice, points doublés.', 'Two hints unlock after 5 and 8 guesses. In Hardcore: 6 guesses, no hints, double points.'),
    ],
  },
  {
    key: 'silhouette', route: 'silhouette', category: 'guess', icon: Ghost,
    name: 'Silhouette',
    tagline: L('Une ombre dans l’herbe. Qui se cache là ?', 'A shadow in the grass. Who’s hiding there?'),
    rules: [
      L('Tu ne vois que l’ombre du Pokémon.', 'You only see the Pokémon’s shadow.'),
      L('Chaque erreur laisse passer un peu plus de lumière.', 'Every miss lets in a little more light.'),
    ],
  },
  {
    key: 'cry', route: 'cri', category: 'guess', icon: AudioLines,
    name: L('Cri', 'Cry'),
    tagline: L('Tends l’oreille : à qui appartient ce cri ?', 'Listen closely: whose cry is this?'),
    rules: [
      L('Monte le son et écoute le cri autant de fois que tu veux.', 'Turn up the sound and play the cry as often as you like.'),
      L('Des indices se débloquent après 2, 4 et 6 essais : la région, les types, puis l’ombre.', 'Hints unlock after 2, 4 and 6 guesses: region, types, then the shadow.'),
    ],
  },
  {
    key: 'zoom', route: 'zoom', category: 'guess', icon: ZoomIn,
    name: L('Gros plan', 'Close-up'),
    tagline: L('Un détail minuscule, puis l’image recule à chaque erreur.', 'One tiny detail, then the picture zooms out with every miss.'),
    rules: [
      L('L’illustration démarre zoomée 5 fois, sur un endroit au hasard.', 'The artwork starts zoomed in 5 times, on a random spot.'),
      L('Chaque erreur dézoome d’un cran.', 'Every miss zooms out one step.'),
      L('Le noir et blanc rend l’épreuve plus dure, et ton résultat partagé le montre.', 'Black and white makes it harder, and your shared result shows it.'),
    ],
  },
  {
    key: 'pixel', route: 'pixel', category: 'guess', icon: Grid3x3,
    name: 'Pixel',
    tagline: L('Quelques gros carrés de couleur, qui s’affinent peu à peu.', 'A few big colour squares that slowly get sharper.'),
    rules: [L('Le Pokémon est réduit à quelques carrés de couleur.', 'The Pokémon is reduced to a few colour squares.'), L('Chaque erreur rend l’image plus fine. Astuce : plisse les yeux.', 'Every miss makes the picture finer. Tip: squint.')],
  },
  {
    key: 'entry', route: 'description', category: 'guess', icon: BookOpen,
    name: 'Description',
    tagline: L('Une phrase du Pokédex, le nom effacé.', 'One Pokédex line with the name blanked out.'),
    rules: [
      L('Lis la description et trouve le Pokémon dont elle parle.', 'Read the description and find the Pokémon it’s about.'),
      L('Après 3 essais, tu peux lire une deuxième description. Après 5, tu peux voir les types.', 'After 3 guesses you can read a second description. After 5, you can see the types.'),
    ],
  },
  {
    key: 'stats', route: 'statistiques', category: 'guess', icon: BarChart3,
    name: L('Statistiques', 'Stats'),
    tagline: L('Six chiffres, un seul Pokémon. Pour les stratèges.', 'Six numbers, one Pokémon. For strategists.'),
    rules: [
      L('Tu vois les six statistiques de base du Pokémon mystère.', 'You see the six base stats of the mystery Pokémon.'),
      L('Les types arrivent après 2 essais, les talents après 4, la région après 6.', 'Types unlock after 2 guesses, abilities after 4, region after 6.'),
    ],
  },
  {
    key: 'item', route: 'objets', category: 'guess', icon: Backpack,
    name: L('Objets', 'Items'),
    tagline: L('Quel objet du sac se cache derrière ce flou ?', 'Which item from the bag is behind this blur?'),
    rules: [
      L('L’icône d’un objet est floue et devient plus nette à chaque erreur.', 'An item’s icon is blurred and gets sharper with every miss.'),
      L('Son prix et sa famille sont donnés. Sa première lettre se révèle après 4 essais.', 'Its price and family are given. Its first letter shows after 4 guesses.'),
    ],
  },
  {
    key: 'fusion', route: 'fusion', category: 'guess', icon: Combine,
    name: 'Fusion',
    tagline: L('Le haut de l’un, le bas de l’autre. Trouve les deux.', 'The top of one, the bottom of another. Find both.'),
    rules: [
      L('L’image assemble deux Pokémon coupés en deux. Trouve-les dans l’ordre que tu veux.', 'The picture joins two Pokémon cut in half. Find them in any order.'),
      L('Les types se dévoilent après 3 erreurs, le nom de la fusion après 5.', 'Types unlock after 3 misses, the fusion’s name after 5.'),
    ],
  },
  {
    key: 'quiz', route: 'quiz', category: 'quiz', icon: GraduationCap,
    name: 'Quiz',
    tagline: L('10 questions sur les types, les évolutions, les records.', '10 questions on types, evolutions and records.'),
    rules: [
      L('10 questions, 4 réponses, une seule est bonne.', '10 questions, 4 answers, only one is right.'),
      L('Avec le chrono, tu as 20 secondes par question et la vitesse rapporte des points.', 'With the timer you get 20 seconds per question, and speed earns points.'),
    ],
  },
  {
    key: 'shiny', route: 'chromatique', category: 'quiz', icon: Sparkles,
    name: L('Chromatique', 'Shiny'),
    tagline: L('Un vrai chromatique, trois imposteurs repeints.', 'One real shiny, three repainted impostors.'),
    rules: [
      L('Quatre versions du même Pokémon : une seule porte ses vraies couleurs chromatiques.', 'Four versions of the same Pokémon: only one has its real shiny colours.'),
      L('5 manches, et plus tu réponds vite, plus tu gagnes de points.', '5 rounds, and the faster you answer, the more points you earn.'),
    ],
  },
  {
    key: 'liar', route: 'mensonge', category: 'quiz', icon: VenetianMask,
    name: L('Qui ment ?', 'Spot the lie'),
    tagline: L('Trois affirmations sur un Pokémon, une seule est fausse.', 'Three statements about a Pokémon, only one is false.'),
    rules: [L('Choisis l’affirmation fausse. La vérité s’affiche ensuite.', 'Pick the false statement. The truth is then shown.'), L('5 manches par partie.', '5 rounds per game.')],
  },
  {
    key: 'sort', route: 'pesee', category: 'quiz', icon: Scale,
    name: L('La Pesée', 'The Weigh-in'),
    tagline: L('Range 5 Pokémon du plus petit au plus grand… ou au plus lourd.', 'Sort 5 Pokémon from smallest to largest… or heaviest.'),
    rules: [
      L('Fais glisser les 5 Pokémon pour les ranger. Le critère change : poids, taille, vitesse ou force totale.', 'Drag the 5 Pokémon into order. The criterion changes: weight, height, speed or total stats.'),
      L('Tu as 3 essais. Après chacun, les Pokémon bien placés passent au vert.', 'You have 3 attempts. After each, well-placed Pokémon turn green.'),
    ],
  },
  {
    key: 'mix', route: 'melange', category: 'quiz', icon: Blend,
    name: L('Cris mélangés', 'Mixed cries'),
    tagline: L('Deux cris en même temps. Qui sont-ils ?', 'Two cries at once. Who are they?'),
    rules: [
      L('Écoute le mélange autant que tu veux, puis choisis les deux Pokémon parmi six.', 'Play the mix as often as you like, then pick the two Pokémon out of six.'),
      L('À chaque manche, tu peux écouter deux Pokémon seuls pour comparer.', 'Each round, you can hear two Pokémon on their own to compare.'),
      L('À l’envers, c’est plus dur et les points sont multipliés par 1,5.', 'Backwards is harder and multiplies points by 1.5.'),
    ],
  },
  {
    key: 'types', route: 'types', category: 'arcade', icon: Shield,
    name: L('Duel de types', 'Type duel'),
    tagline: L('Quatre Pokémon, un seul a l’avantage. Combien d’affilée ?', 'Four Pokémon, only one has the edge. How many in a row?'),
    rules: [
      L('Choisis le Pokémon dont un type fait au moins le double de dégâts à l’adversaire. Touches 1 à 4 au clavier.', 'Pick the Pokémon with a type that deals at least double damage to the opponent. Keys 1 to 4 work too.'),
      L('Dès le sixième adversaire, ses types sont cachés. Dès le onzième, ceux de ton équipe aussi.', 'From the sixth opponent its types are hidden. From the eleventh, so are your team’s.'),
      L('Le temps raccourcit à chaque victoire. Le défi du jour ne se joue qu’une fois.', 'Time gets shorter with every win. The daily challenge can only be played once.'),
    ],
  },
  {
    key: 'memory', route: 'memory', category: 'arcade', icon: Copy,
    name: L('Memory des cris', 'Cry memory'),
    tagline: L('Associe chaque cri à son Pokémon, seul ou à deux.', 'Match each cry to its Pokémon, solo or with two players.'),
    rules: [
      L('Une carte contient un cri, une autre l’image du Pokémon. Retourne-en deux par coup.', 'One card holds a cry, another the Pokémon’s picture. Flip two per move.'),
      L('En Infini, joue à deux ou avec 10 paires.', 'In Endless, play with two players or 10 pairs.'),
    ],
  },
  {
    key: 'rush', route: 'survie', category: 'arcade', icon: Timer,
    name: L('Survie', 'Survival'),
    tagline: L('60 secondes pour nommer un maximum de Pokémon.', '60 seconds to name as many Pokémon as you can.'),
    rules: [
      L('Une image, un nom à taper. Chaque bonne réponse ajoute 4 secondes.', 'One picture, one name to type. Each right answer adds 4 seconds.'),
      L('Enchaîne pour faire monter le multiplicateur jusqu’à ×4. Une erreur le remet à zéro, passer coûte 3 secondes.', 'Chain answers to raise the multiplier up to ×4. A miss resets it, skipping costs 3 seconds.'),
      L('Le défi du jour ne se joue qu’une fois.', 'The daily challenge can only be played once.'),
    ],
  },
  {
    key: null, route: 'cueillette', category: 'arcade', icon: ShoppingBasket,
    name: L('Cueillette', 'Berry picking'),
    tagline: L('45 secondes pour remplir ton panier de baies.', '45 seconds to fill your basket with berries.'),
    rules: [
      L('Déplace le panier avec la souris, le doigt ou les flèches.', 'Move the basket with your mouse, finger or arrow keys.'),
      L('Une baie vaut 1, une baie dorée 5, un caillou en fait perdre 4.', 'A berry is worth 1, a golden berry 5, and a stone loses you 4.'),
      L('Tout ce que tu ramasses se dépense à la boutique. Les trois premières cueillettes du jour paient plein tarif.', 'Everything you pick can be spent in the shop. The first three runs of the day pay in full.'),
    ],
  },
  {
    key: null, route: 'duel', category: 'arcade', icon: Swords,
    name: L('Duel canapé', 'Couch duel'),
    tagline: L('Deux joueurs, un écran, chacun son tour.', 'Two players, one screen, taking turns.'),
    rules: [
      L('Chaque manche tire un type d’indice au hasard : gros plan, silhouette, pixels ou statistiques.', 'Each round picks a random kind of clue: close-up, silhouette, pixels or stats.'),
      L('Une erreur passe la main à l’autre joueur et dévoile un peu plus l’indice.', 'A miss passes the turn and reveals a bit more of the clue.'),
    ],
  },
  {
    key: null, route: 'course', category: 'arcade', icon: Flag,
    name: L('Course au fantôme', 'Ghost race'),
    tagline: L('Douze questions éclair contre ton propre record.', 'Twelve quick questions against your own record.'),
    rules: [],
  },
  {
    key: null, route: 'defi', category: 'arcade', icon: Link2,
    name: L('Défi entre amis', 'Friend challenge'),
    tagline: L('Choisis un Pokémon, envoie le lien, regarde-les chercher.', 'Pick a Pokémon, send the link, watch them search.'),
    rules: [L('Ton ami doit trouver ton Pokémon avec les règles du Classique.', 'Your friend must find your Pokémon with the Classic rules.'), L('Le nom n’apparaît pas en clair dans le lien.', 'The name isn’t readable in the link.')],
  },
];

export const CATEGORIES: { id: ModeCategory; name: string }[] = [
  { id: 'guess', name: L('Devinettes', 'Guessing games') },
  { id: 'quiz', name: L('Quiz', 'Quizzes') },
  { id: 'arcade', name: L('Arcade et amis', 'Arcade and friends') },
];

/** Modes avec défi du jour et statistiques. */
export const DAILY_MODES = MODES.filter((m): m is ModeMeta & { key: ModeKey } => m.key !== null);

export const EXTRA_PAGES: { route: Route; name: string; description: string; icon: LucideIcon }[] = [
  { route: 'pokedex', name: 'Pokédex', description: L('Les 1 025 fiches, avec cris et chromatiques.', 'All 1,025 entries, with cries and shinies.'), icon: BookOpenText },
  { route: 'carte', name: L('Carte', 'Map'), description: L('Neuf îles à explorer, des dresseurs à battre et une Ligue au bout.', 'Nine isles to explore, trainers to beat and a League at the end.'), icon: MapIcon },
  { route: 'equipe', name: L('Équipe', 'Team'), description: L('Tes Pokémon capturés, leurs niveaux et leurs évolutions.', 'Your caught Pokémon, their levels and evolutions.'), icon: PawPrint },
  { route: 'elevage', name: L('Élevage', 'Breeding'), description: L('Des œufs qui éclosent en jouant, parfois chromatiques.', 'Eggs that hatch as you play, sometimes shiny.'), icon: Egg },
  { route: 'album', name: 'Album', description: L('Tous les Pokémon que tu as trouvés.', 'Every Pokémon you’ve found.'), icon: LayoutGrid },
  { route: 'boutique', name: L('Boutique', 'Shop'), description: L('Œufs, bonus, ambiances, cosses, cadres et titres.', 'Eggs, boosts, moods, pods, frames and titles.'), icon: Store },
  { route: 'jardin', name: L('Jardin', 'Garden'), description: L('Fais pousser des baies, envoie des excursions, remplis tes quêtes.', 'Grow berries, send out trips, complete your quests.'), icon: Sprout },
  { route: 'archive', name: 'Archives', description: L('Les défis des 30 derniers jours.', 'Challenges from the last 30 days.'), icon: CalendarDays },
  { route: 'profil', name: L('Profil', 'Profile'), description: L('Ton nom, ton niveau et ton avatar.', 'Your name, level and avatar.'), icon: UserCircle },
];

export function modeByRoute(r: Route): ModeMeta | undefined {
  return MODES.find((m) => m.route === r);
}
