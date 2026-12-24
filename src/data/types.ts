import { L } from '../lib/i18n';

export type Category = 'normal' | 'baby' | 'legendary' | 'mythical';
export type StatKey = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';

export interface Pokemon {
  /** numéro du Pokédex national, en texte */
  id: string;
  num: number;
  name: string;
  /** nom dans l'autre langue, utile pour la recherche */
  alt: string;
  /** « Pokémon Souris » */
  title: string;
  types: number[];
  gen: number;
  color: string;
  stage: number;
  evolvesFrom: string | null;
  evolvesTo: string[];
  /** mètres */
  height: number;
  /** kilogrammes */
  weight: number;
  category: Category;
  stats: number[];
  abilities: string[];
}

export const TYPES: Record<number, { name: string; color: string; dark?: boolean }> = {
  1: { name: 'Normal', color: '#72756f' },
  2: { name: L('Combat', 'Fighting'), color: '#c0472f' },
  3: { name: L('Vol', 'Flying'), color: '#5073b6' },
  4: { name: 'Poison', color: '#9146ab' },
  5: { name: L('Sol', 'Ground'), color: '#a5652e' },
  6: { name: L('Roche', 'Rock'), color: '#81723f' },
  7: { name: L('Insecte', 'Bug'), color: '#677c0e' },
  8: { name: L('Spectre', 'Ghost'), color: '#5d4a93' },
  9: { name: L('Acier', 'Steel'), color: '#4b7b8c' },
  10: { name: L('Feu', 'Fire'), color: '#c84a19' },
  11: { name: L('Eau', 'Water'), color: '#2470c9' },
  12: { name: L('Plante', 'Grass'), color: '#2a843a' },
  13: { name: L('Électrik', 'Electric'), color: '#f4c21f', dark: true },
  14: { name: L('Psy', 'Psychic'), color: '#cb3e74' },
  15: { name: L('Glace', 'Ice'), color: '#7fd2dd', dark: true },
  16: { name: 'Dragon', color: '#4b51c9' },
  17: { name: L('Ténèbres', 'Dark'), color: '#4c413d' },
  18: { name: L('Fée', 'Fairy'), color: '#b6499e' },
};
export const ALL_TYPES = Object.keys(TYPES).map(Number);

export const GENS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const REGION: Record<number, { name: string; blurb: string }> = {
  1: { name: 'Kanto', blurb: L('Là où tout a commencé : 151 Pokémon et trois premiers choix difficiles.', 'Where it all began: 151 Pokémon and a hard first choice.') },
  2: { name: 'Johto', blurb: L('Temples, traditions et les premiers Pokémon Ténèbres et Acier.', 'Temples, traditions and the first Dark and Steel types.') },
  3: { name: 'Hoenn', blurb: L('Îles tropicales, volcans et une mer immense à explorer.', 'Tropical islands, volcanoes and a huge sea to explore.') },
  4: { name: 'Sinnoh', blurb: L('Montagnes enneigées et légendes sur le temps et l’espace.', 'Snowy mountains and legends of time and space.') },
  5: { name: L('Unys', 'Unova'), blurb: L('Grandes villes, longs ponts et la plus grosse fournée de nouveaux venus.', 'Big cities, long bridges and the largest batch of newcomers.') },
  6: { name: 'Kalos', blurb: L('Élégance, cafés et l’arrivée du type Fée.', 'Elegance, cafés and the arrival of the Fairy type.') },
  7: { name: 'Alola', blurb: L('Quatre îles ensoleillées et des visiteurs venus d’ailleurs.', 'Four sunny islands and visitors from elsewhere.') },
  8: { name: 'Galar', blurb: L('Stades géants, campagne verte, et la lointaine Hisui.', 'Giant stadiums, green countryside, and distant Hisui.') },
  9: { name: 'Paldea', blurb: L('Un vaste cratère, des écoles et des Pokémon du passé et du futur.', 'A vast crater, schools and Pokémon from the past and future.') },
};

export const COLOR_NAME: Record<string, string> = {
  green: L('Vert', 'Green'), red: L('Rouge', 'Red'), blue: L('Bleu', 'Blue'), white: L('Blanc', 'White'), brown: L('Marron', 'Brown'),
  yellow: L('Jaune', 'Yellow'), purple: L('Violet', 'Purple'), pink: L('Rose', 'Pink'), gray: L('Gris', 'Gray'), black: L('Noir', 'Black'),
};

export const CATEGORY_NAME: Record<Category, string> = {
  normal: L('Ordinaire', 'Regular'), baby: L('Bébé', 'Baby'), legendary: L('Légendaire', 'Legendary'), mythical: L('Fabuleux', 'Mythical'),
};

export const STAT_NAME = [L('PV', 'HP'), L('Attaque', 'Attack'), L('Défense', 'Defense'), L('Attaque Spé.', 'Sp. Atk'), L('Défense Spé.', 'Sp. Def'), L('Vitesse', 'Speed')];
