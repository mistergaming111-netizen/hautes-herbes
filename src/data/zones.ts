import { L } from '../lib/i18n';
import { POKEMON } from './pokemon';
import type { Pokemon } from './types';

export type Biome = 'meadow' | 'forest' | 'beach' | 'mountain' | 'cave' | 'volcano' | 'snow' | 'ruins' | 'city' | 'sky' | 'swamp' | 'desert';
/** Types qui vivent dans chaque milieu. */
export const LIVES: Record<Biome, number[]> = {
  meadow: [1, 12, 3, 13, 18], forest: [7, 12, 4, 18], beach: [11, 3], mountain: [6, 2, 5, 16], cave: [6, 5, 8, 4], volcano: [10, 5, 16],
  snow: [15, 9, 11], ruins: [8, 14, 17], city: [9, 13, 1, 4], sky: [3, 14, 16, 13], swamp: [11, 4, 5], desert: [5, 6, 17, 10],
};
export interface Zone { id: string; gen: number; k: number; name: string; biome: Biome; level: number }
const RAW: Record<number, [string, string, Biome][]> = {
  1: [['Plaine des Premiers Pas', 'First Steps Plain', 'meadow'], ['Bois aux Chenilles', 'Caterpillar Wood', 'forest'], ['Grotte de la Lune pâle', 'Pale Moon Cave', 'cave'], ['Crique aux Méduses', 'Jellyfish Cove', 'beach']],
  2: [['Sentier des Clochettes', 'Bellflower Path', 'meadow'], ['Temple sous les Érables', 'Temple of Maples', 'ruins'], ['Lac aux Remous', 'Whirlpool Lake', 'beach'], ['Col du Vieux Dragon', 'Old Dragon Pass', 'mountain']],
  3: [['Jungle des Pluies', 'Rain Jungle', 'forest'], ['Récif Turquoise', 'Turquoise Reef', 'beach'], ['Flanc du Volcan', 'Volcano Slope', 'volcano'], ['Puits Céleste', 'Sky Well', 'sky']],
  4: [['Forêt Endormie', 'Sleeping Forest', 'forest'], ['Marais du Matin', 'Morning Marsh', 'swamp'], ['Crête des Neiges', 'Snow Crest', 'snow'], ['Colonnes du Temps', 'Pillars of Time', 'ruins']],
  5: [['Grand Pont', 'Great Bridge', 'city'], ['Désert des Statues', 'Desert of Statues', 'desert'], ['Grotte aux Aimants', 'Magnet Cave', 'cave'], ['Tour du Tonnerre', 'Thunder Tower', 'sky']],
  6: [['Jardins du Palais', 'Palace Gardens', 'meadow'], ['Grotte aux Miroirs', 'Mirror Cave', 'cave'], ['Falaises aux Embruns', 'Sea Spray Cliffs', 'beach'], ['Hameau des Fées', 'Fairy Hamlet', 'forest']],
  7: [['Plage du Soleil levant', 'Sunrise Beach', 'beach'], ['Jungle aux Totems', 'Totem Jungle', 'forest'], ['Cône de Cendre', 'Ash Cone', 'volcano'], ['Faille des Visiteurs', 'Visitors’ Rift', 'sky']],
  8: [['Collines aux Moutons', 'Sheep Hills', 'meadow'], ['Vieille Usine', 'Old Factory', 'city'], ['Bois des Murmures', 'Whispering Wood', 'forest'], ['Rives gelées', 'Frozen Shores', 'snow']],
  9: [['Oliveraie', 'Olive Grove', 'meadow'], ['Marché aux Épices', 'Spice Market', 'city'], ['Désert rouge', 'Red Desert', 'desert'], ['Fond du Cratère', 'Crater Floor', 'cave']],
};
export const ZONES: Zone[] = Object.entries(RAW).flatMap(([g, list]) => list.map(([fr, en, biome], k) => ({ id: `${g}-${k}`, gen: Number(g), k, name: L(fr, en), biome, level: Math.round(5 + ((Number(g) - 1) * 4 + k) * 2.2) })));
export const zoneBy = (id: string) => ZONES.find((z) => z.id === id)!;
export const zonesOf = (gen: number) => ZONES.filter((z) => z.gen === gen);
/** Habitants d'une zone. Les formes évoluées n'apparaissent qu'à partir du niveau où elles existent. */
export function natives(z: Zone, all = false): Pokemon[] {
  const ok = (p: Pokemon) => p.gen === z.gen && (p.category === 'normal' || p.category === 'baby') && (p.stage < 3 || z.level >= 36) && (p.stage < 2 || z.level >= 14);
  const list = POKEMON.filter((p) => ok(p) && (all || p.types.some((t) => LIVES[z.biome].includes(t))));
  return list.length >= 5 ? list : POKEMON.filter(ok);
}
export const legends = (gen: number) => POKEMON.filter((p) => p.gen === gen && (p.category === 'legendary' || p.category === 'mythical'));
