import { L } from './i18n';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  /** succès secret : caché tant qu'il n'est pas débloqué */
  secret?: boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'premiere', icon: '🌱', name: L('Première rencontre', 'First encounter'), description: L('Gagner ta première partie.', 'Win your first game.') },
  { id: 'one_shot', icon: '🔮', name: L('Clairvoyance', 'Clairvoyance'), description: L('Trouver un Pokémon du premier coup.', 'Find a Pokémon on the first try.') },
  { id: 'classic_3', icon: '🧠', name: L('Esprit de déduction', 'Deductive mind'), description: L('Réussir le Classique en 3 essais ou moins.', 'Beat Classic in 3 guesses or fewer.') },
  { id: 'classic_1', icon: '🌟', name: L('Prophète', 'Prophet'), description: L('Réussir le Classique du premier coup.', 'Beat Classic on the first try.') },
  { id: 'hardcore', icon: '💀', name: L('Sans filet', 'No safety net'), description: L('Gagner une partie Classique en Hardcore.', 'Win a Classic game in Hardcore.') },
  { id: 'hardcore_4', icon: '🗡️', name: L('Chasseur né', 'Born hunter'), description: L('Gagner en Hardcore en 4 essais ou moins.', 'Win in Hardcore in 4 guesses or fewer.') },
  { id: 'entry_2', icon: '📖', name: L('Carnet de terrain', 'Field notes'), description: L('Trouver une description en 2 essais maximum sans indice.', 'Solve a description in 2 guesses max without a hint.') },
  { id: 'zoom_1', icon: '👁️', name: L('Œil de lynx', 'Eagle eye'), description: L('Trouver un gros plan du premier coup.', 'Solve a close-up on the first try.') },
  { id: 'zoom_bw', icon: '🌑', name: L('Vision nocturne', 'Night vision'), description: L('Trouver un gros plan en noir et blanc.', 'Solve a close-up in black and white.') },
  { id: 'stats_3', icon: '📊', name: L('Tête de calcul', 'Number cruncher'), description: L('Trouver un Pokémon par ses statistiques en 3 essais ou moins.', 'Find a Pokémon from its stats in 3 guesses or fewer.') },
  { id: 'cry_2', icon: '👂', name: L('Fine oreille', 'Keen ear'), description: L('Reconnaître un cri en 2 essais ou moins.', 'Recognise a cry in 2 guesses or fewer.') },
  { id: 'silhouette_1', icon: '👤', name: L('Ombre familière', 'Familiar shadow'), description: L('Reconnaître une silhouette du premier coup.', 'Recognise a silhouette on the first try.') },
  { id: 'pixel_2', icon: '👾', name: L('Rétine 8 bits', '8-bit retina'), description: L('Trouver un Pokémon pixelisé en 2 essais ou moins.', 'Find a pixelated Pokémon in 2 guesses or fewer.') },
  { id: 'item_2', icon: '🎒', name: L('Fond de sac', 'Bottom of the bag'), description: L('Trouver un objet en 2 essais ou moins.', 'Find an item in 2 guesses or fewer.') },
  { id: 'quiz_8', icon: '🎓', name: L('Bon élève', 'Good student'), description: L('Obtenir au moins 8/10 au quiz.', 'Score at least 8/10 in the quiz.') },
  { id: 'quiz_10', icon: '🏛️', name: L('Professeur', 'Professor'), description: L('Obtenir 10/10 au quiz.', 'Score 10/10 in the quiz.') },
  { id: 'shiny_5', icon: '✨', name: L('Reflet parfait', 'Perfect gleam'), description: L('Trouver les 5 chromatiques d’une partie.', 'Spot all 5 shinies in one game.') },
  { id: 'liar_5', icon: '🤥', name: L('Détecteur de mensonges', 'Lie detector'), description: L('Démasquer les 5 mensonges d’une partie.', 'Unmask all 5 lies in one game.') },
  { id: 'sort_1', icon: '⚖️', name: L('Balance humaine', 'Human scale'), description: L('Réussir la Pesée au premier essai.', 'Get the Weigh-in right on the first attempt.') },
  { id: 'rush_10', icon: '⚡', name: L('Sprinteur', 'Sprinter'), description: L('Nommer 10 Pokémon en une Survie.', 'Name 10 Pokémon in one Survival.') },
  { id: 'rush_20', icon: '🌪️', name: L('Tornade', 'Tornado'), description: L('Nommer 20 Pokémon en une Survie.', 'Name 20 Pokémon in one Survival.') },
  { id: 'rush_combo', icon: '✖️', name: L('Surchauffe', 'Overheat'), description: L('Atteindre le multiplicateur ×4 en Survie.', 'Reach the ×4 multiplier in Survival.') },
  { id: 'rush_6000', icon: '🌋', name: L('Éruption', 'Eruption'), description: L('Marquer 6 000 points en une Survie.', 'Score 6,000 points in one Survival.') },
  { id: 'streak_3', icon: '🔥', name: L('Sur la lancée', 'On a roll'), description: L('Atteindre une série de 3 victoires.', 'Reach a 3-win streak.') },
  { id: 'streak_7', icon: '☄️', name: L('Inarrêtable', 'Unstoppable'), description: L('Atteindre une série de 7 victoires.', 'Reach a 7-win streak.') },
  { id: 'streak_15', icon: '👑', name: L('Légende vivante', 'Living legend'), description: L('Atteindre une série de 15 victoires.', 'Reach a 15-win streak.') },
  { id: 'daily_all', icon: '📅', name: L('Journée complète', 'Full day'), description: L('Terminer tous les défis du jour.', 'Finish every daily challenge.') },
  { id: 'daily_3days', icon: '🗓️', name: L('Assidu', 'Dedicated'), description: L('Jouer un défi du jour 3 jours différents.', 'Play a daily challenge on 3 different days.') },
  { id: 'all_modes', icon: '🎯', name: L('Polyvalent', 'Versatile'), description: L('Gagner au moins une fois dans chaque mode quotidien.', 'Win at least once in every daily mode.') },
  { id: 'played_50', icon: '🥾', name: L('Bonnes chaussures', 'Good shoes'), description: L('Jouer 50 parties.', 'Play 50 games.') },
  { id: 'played_200', icon: '🗺️', name: L('Grand voyageur', 'Great traveller'), description: L('Jouer 200 parties.', 'Play 200 games.') },
  { id: 'score_1k', icon: '🫐', name: L('Première récolte', 'First harvest'), description: L('Cumuler 1 000 points.', 'Earn 1,000 points.') },
  { id: 'score_10k', icon: '🧺', name: L('Panier plein', 'Full basket'), description: L('Cumuler 10 000 points.', 'Earn 10,000 points.') },
  { id: 'score_50k', icon: '🏆', name: L('Roi du verger', 'Orchard king'), description: L('Cumuler 50 000 points.', 'Earn 50,000 points.') },
  { id: 'found_25', icon: '🃏', name: L('Collectionneur', 'Collector'), description: L('Trouver 25 Pokémon différents.', 'Find 25 different Pokémon.') },
  { id: 'found_100', icon: '🎴', name: L('Passionné', 'Enthusiast'), description: L('Trouver 100 Pokémon différents.', 'Find 100 different Pokémon.') },
  { id: 'found_250', icon: '📚', name: L('Encyclopédie', 'Encyclopedia'), description: L('Trouver 250 Pokémon différents.', 'Find 250 different Pokémon.') },
  { id: 'found_500', icon: '🏅', name: L('À mi-chemin', 'Halfway there'), description: L('Trouver 500 Pokémon différents.', 'Find 500 different Pokémon.') },
  { id: 'found_all', icon: '🌈', name: L('Tous, vraiment tous', 'Every single one'), description: L('Trouver les 1 025 Pokémon.', 'Find all 1,025 Pokémon.') },
  { id: 'dex_10', icon: '🔎', name: L('Curieux', 'Curious'), description: L('Consulter 10 fiches du Pokédex.', 'View 10 Pokédex entries.') },
  { id: 'dex_100', icon: '🧐', name: L('Chercheur', 'Researcher'), description: L('Consulter 100 fiches du Pokédex.', 'View 100 Pokédex entries.') },
  { id: 'gen_filter', icon: '🧭', name: L('Régionaliste', 'Regionalist'), description: L('Gagner en Infini avec une région choisie.', 'Win in Endless with a chosen region.') },
  { id: 'weekly_done', icon: '🎪', name: L('Expert du type', 'Type expert'), description: L('Terminer un défi de la semaine.', 'Finish a weekly challenge.') },
  { id: 'chest_first', icon: '🥚', name: L('Éclosion', 'Hatched'), description: L('Faire éclore un œuf.', 'Hatch an egg.') },
  { id: 'shop_first', icon: '🛍️', name: L('Client fidèle', 'Loyal customer'), description: L('Acheter un article à la boutique.', 'Buy something in the shop.') },
  { id: 'theme', icon: '🎨', name: L('Changement d’air', 'Change of air'), description: L('Changer l’ambiance du site.', 'Change the site’s mood.') },
  { id: 'duel_play', icon: '🤝', name: L('Rivalité amicale', 'Friendly rivalry'), description: L('Terminer un Duel canapé.', 'Finish a Couch duel.') },
  { id: 'friend_challenge', icon: '🪤', name: L('Maître du piège', 'Trap master'), description: L('Créer un défi entre amis.', 'Create a friend challenge.') },
  { id: 'tutorial', icon: '🐣', name: L('Premiers pas', 'First steps'), description: L('Terminer le tutoriel.', 'Finish the tutorial.') },
  { id: 'music', icon: '🎵', name: L('Mélomane', 'Music lover'), description: L('Activer la musique d’ambiance.', 'Turn on the ambient music.') },
  { id: 'night_owl', icon: '🦉', name: L('Oiseau de nuit', 'Night owl'), description: L('Terminer une partie entre minuit et 5 h.', 'Finish a game between midnight and 5 a.m.') },
  { id: 'grass_10', icon: '🌾', name: L('Fouilleur', 'Rummager'), description: L('Débusquer 10 Pokémon dans l’herbe de l’accueil.', 'Flush out 10 Pokémon from the grass on the home page.') },
  { id: 'giveup', icon: '🚩', name: L('Repli stratégique', 'Strategic retreat'), description: L('Abandonner une partie. Ça arrive aux meilleurs.', 'Give up a game. It happens to the best.') },
  { id: 'mix_perfect', icon: '🎚️', name: L('Oreille absolue', 'Perfect pitch'), description: L('Reconnaître les 10 Pokémon d’une partie de Cris mélangés.', 'Recognise all 10 Pokémon in a Mixed cries game.') },
  { id: 'mix_backwards', icon: '⏪', name: L('Marche arrière', 'Reverse gear'), description: L('Réussir les Cris mélangés à l’envers.', 'Win Mixed cries backwards.') },
  { id: 'memory_sharp', icon: '🐘', name: L('Mémoire d’éléphant', 'Elephant memory'), description: L('Finir un Memory en deux fois plus de coups que de paires, ou mieux.', 'Finish Memory in twice as many moves as pairs, or better.') },
  { id: 'memory_duo', icon: '👯', name: L('Quatre oreilles', 'Four ears'), description: L('Terminer un Memory à deux.', 'Finish a two-player Memory.') },
  { id: 'types_10', icon: '🛡️', name: L('Table des types', 'Type chart'), description: L('Battre 10 adversaires d’affilée en Duel de types.', 'Beat 10 opponents in a row in Type duel.') },
  { id: 'types_20', icon: '🐲', name: L('Conseil des maîtres', 'Council of masters'), description: L('Battre 20 adversaires d’affilée en Duel de types.', 'Beat 20 opponents in a row in Type duel.') },
  { id: 'fusion_perfect', icon: '🧬', name: L('Généticien', 'Geneticist'), description: L('Trouver une fusion sans aucune erreur.', 'Solve a fusion without a single miss.') },
  { id: 'cry_50', icon: '📻', name: L('Bande originale', 'Original soundtrack'), description: L('Écouter 50 cris différents.', 'Listen to 50 different cries.') },
  { id: 'companion', icon: '🐾', name: L('Jamais seul', 'Never alone'), description: L('Choisir un compagnon.', 'Choose a companion.') },
  { id: 'companion_50', icon: '💞', name: L('Inséparables', 'Inseparable'), description: L('Atteindre 50 points d’amitié avec tes compagnons.', 'Reach 50 friendship points with your companions.') },
  { id: 'shiny_first', icon: '🌠', name: L('Coup de chance', 'Lucky strike'), description: L('Capturer un chromatique.', 'Catch a shiny.') },
  { id: 'shiny_10', icon: '💎', name: L('Reflets en série', 'Gleaming streak'), description: L('Capturer 10 chromatiques différents.', 'Catch 10 different shinies.') },
  { id: 'badge_1', icon: '🎖️', name: L('Premier badge', 'First badge'), description: L('Réussir l’épreuve d’une région.', 'Pass a region’s trial.') },
  { id: 'badge_9', icon: '🏵️', name: L('Neuf sur neuf', 'Nine out of nine'), description: L('Réunir les badges des neuf régions.', 'Collect the badges of all nine regions.') },
  { id: 'badge_final', icon: '🏰', name: L('Champion', 'Champion'), description: L('Réussir l’épreuve finale.', 'Pass the final trial.') },
  { id: 'garden_first', icon: '🌻', name: L('Première pousse', 'First sprout'), description: L('Récolter une baie du jardin.', 'Harvest a berry from the garden.') },
  { id: 'garden_50', icon: '🚜', name: L('Exploitant agricole', 'Farmer'), description: L('Récolter 50 baies du jardin.', 'Harvest 50 garden berries.') },
  { id: 'trip_first', icon: '🎒', name: L('Bon voyage', 'Safe travels'), description: L('Recevoir le butin d’une excursion.', 'Collect the loot from a trip.') },
  { id: 'quests_all', icon: '📜', name: L('Liste terminée', 'List complete'), description: L('Remplir les trois quêtes d’une journée.', 'Complete all three quests in one day.') },
  { id: 'gift_7', icon: '🎁', name: L('Fidèle au poste', 'Always there'), description: L('Ouvrir 7 cadeaux du jour.', 'Open 7 daily gifts.') },
  { id: 'pick_100', icon: '🍒', name: L('Panier garni', 'Overflowing basket'), description: L('Ramasser 100 baies en une Cueillette.', 'Pick 100 berries in one run.') },
  { id: 'mixer', icon: '🎛️', name: L('Ingénieur du son', 'Sound engineer'), description: L('Régler le volume à ton goût.', 'Set the volume to your taste.') },
  { id: 'card', icon: '🖼️', name: L('Encadré', 'Framed'), description: L('Créer l’image d’un résultat.', 'Create a result picture.') },
  { id: 'backup', icon: '💾', name: L('Prudent', 'Careful'), description: L('Sauvegarder ta partie dans un fichier.', 'Save your progress to a file.') },
  { id: 'rain_win', icon: '☔', name: L('Chanter sous la pluie', 'Singing in the rain'), description: L('Gagner une partie pendant une averse.', 'Win a game during a shower.'), secret: true },
  { id: 'rainbow_win', icon: '🌦️', name: L('Au pied de l’arc-en-ciel', 'End of the rainbow'), description: L('Gagner une partie sous un arc-en-ciel.', 'Win a game under a rainbow.'), secret: true },
  { id: 'egg_konami', icon: '🕹️', name: L('Code ancestral', 'Ancestral code'), description: L('Taper un code célèbre au clavier.', 'Type a famous code on the keyboard.'), secret: true },
  { id: 'egg_mew', icon: '💗', name: L('Mirage rose', 'Pink mirage'), description: L('Appeler un visiteur très rare.', 'Call a very rare visitor.'), secret: true },
  { id: 'egg_logo', icon: '🍃', name: L('Coup de vent', 'Gust of wind'), description: L('Cliquer 7 fois sur le logo.', 'Click the logo 7 times.'), secret: true },
  { id: 'wild_1', icon: '🌾', name: L('Nouvel ami', 'New friend'), description: L('Capturer un Pokémon sauvage.', 'Catch a wild Pokémon.') },
  { id: 'wild_30', icon: '🧺', name: L('Belle bande', 'Quite a crew'), description: L('Avoir 30 Pokémon dans ta réserve.', 'Have 30 Pokémon in your box.') },
  { id: 'wild_100', icon: '🏕️', name: L('Refuge complet', 'Full sanctuary'), description: L('Avoir 100 Pokémon dans ta réserve.', 'Have 100 Pokémon in your box.') },
  { id: 'wild_legend', icon: '🌠', name: L('Une légende te suit', 'A legend follows you'), description: L('Capturer un Pokémon légendaire ou fabuleux.', 'Catch a legendary or mythical Pokémon.') },
  { id: 'evolve_1', icon: '🦋', name: L('Tout change', 'Everything changes'), description: L('Faire évoluer un Pokémon.', 'Evolve a Pokémon.') },
  { id: 'level_50', icon: '💪', name: L('Bien entraîné', 'Well trained'), description: L('Amener un Pokémon au niveau 50.', 'Raise a Pokémon to level 50.') },
  { id: 'level_100', icon: '🏋️', name: L('Au sommet', 'At the top'), description: L('Amener un Pokémon au niveau 100.', 'Raise a Pokémon to level 100.') },
  { id: 'fight_1', icon: '🥊', name: L('Premier duel', 'First bout'), description: L('Battre un dresseur.', 'Beat a trainer.') },
  { id: 'isle_1', icon: '🏝️', name: L('Île libérée', 'Isle cleared'), description: L('Battre le gardien d’une île.', 'Beat the guardian of an isle.') },
  { id: 'isle_5', icon: '⛵', name: L('Cap au large', 'Open sea'), description: L('Battre cinq gardiens.', 'Beat five guardians.') },
  { id: 'isle_9', icon: '🧭', name: L('Neuf îles', 'Nine isles'), description: L('Battre les neuf gardiens.', 'Beat all nine guardians.') },
  { id: 'league_win', icon: '👑', name: L('Maître de la Ligue', 'League master'), description: L('Gagner la Ligue des neuf îles.', 'Win the League of the nine isles.') },
  { id: 'nest_1', icon: '🪺', name: L('Un nid douillet', 'A cosy nest'), description: L('Obtenir un œuf à l’élevage.', 'Get an egg from breeding.') },
  { id: 'hatch_1', icon: '🐣', name: L('Coucou, toi', 'Hello, you'), description: L('Faire éclore un œuf.', 'Hatch an egg.') },
  { id: 'hatch_20', icon: '🐥', name: L('Nurserie', 'Nursery'), description: L('Faire éclore 20 œufs.', 'Hatch 20 eggs.') },
  { id: 'hatch_shiny', icon: '🌈', name: L('Né sous une bonne étoile', 'Born lucky'), description: L('Faire éclore un Pokémon chromatique.', 'Hatch a shiny Pokémon.') },
  { id: 'ghost_1', icon: '👻', name: L('Plus vite que toi', 'Faster than you'), description: L('Battre ton propre fantôme à la course.', 'Beat your own ghost in the race.') },
  { id: 'wheel_jackpot', icon: '🌻', name: L('Le gros lot', 'Jackpot'), description: L('Décrocher le gros lot de la fleur du jour.', 'Hit the jackpot on the daily flower.') },
  { id: 'combo_5', icon: '🔥', name: L('Lancé', 'On a roll'), description: L('Gagner 5 parties d’affilée.', 'Win 5 games in a row.') },
  { id: 'combo_10', icon: '☄️', name: L('Inarrêtable', 'Unstoppable'), description: L('Gagner 10 parties d’affilée.', 'Win 10 games in a row.') },
  { id: 'flame_7', icon: '🕯️', name: L('Une semaine entière', 'A whole week'), description: L('Jouer 7 jours de suite.', 'Play 7 days in a row.') },
  { id: 'flame_30', icon: '🌋', name: L('Un mois sans faiblir', 'A month strong'), description: L('Jouer 30 jours de suite.', 'Play 30 days in a row.') },
  { id: 'season_full', icon: '🎁', name: L('Toute la fête', 'The whole party'), description: L('Prendre tous les cadeaux d’un événement.', 'Claim every gift of an event.') },
];

const KEY = 'hh:achievements:v1';
type Listener = (a: Achievement) => void;
const listeners = new Set<Listener>();
const changeListeners = new Set<() => void>();

export function unlockedMap(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

export function unlock(id: string) {
  const map = unlockedMap();
  if (map[id]) return;
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return;
  map[id] = new Date().toISOString();
  localStorage.setItem(KEY, JSON.stringify(map));
  listeners.forEach((l) => l(a));
  changeListeners.forEach((l) => l());
}

export function onUnlock(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function onAchievementsChange(l: () => void) {
  changeListeners.add(l);
  return () => {
    changeListeners.delete(l);
  };
}

/** Ajoute une valeur à un ensemble persistant et renvoie sa taille. */
function remember(key: string, id: string): number {
  const seen = new Set<string>(JSON.parse(localStorage.getItem(key) ?? '[]') as string[]);
  seen.add(id);
  localStorage.setItem(key, JSON.stringify([...seen]));
  return seen.size;
}

/** Cris écoutés, tous jeux confondus. */
export function trackCry(id: string) {
  if (remember('hh:cries', id) >= 50) unlock('cry_50');
}

/** Fiches consultées dans le Pokédex. */
export function trackDexView(id: string) {
  const n = remember('hh:dex-seen', id);
  if (n >= 10) unlock('dex_10');
  if (n >= 100) unlock('dex_100');
}

/** Pokémon débusqués dans l'herbe de l'accueil. */
export function trackGrass(id: string) {
  if (remember('hh:grass', id) >= 10) unlock('grass_10');
}
