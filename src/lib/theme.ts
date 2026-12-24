import { useEffect, useState } from 'react';

export type ThemeId = 'auto' | 'midi' | 'nuit' | 'aube' | 'neige' | 'crepuscule' | 'plage' | 'cerisier' | 'automne' | 'aurore';
/** Ambiance de base : décide de la musique et des bruits de la nature. */
export type Mood = 'midi' | 'nuit' | 'aube' | 'neige' | 'crepuscule';
type Palette = Record<string, string>;

const MIDI: Palette = {
  paper: '238 248 236', 'paper-2': '226 242 226', 'paper-3': '253 255 251', 'paper-tint': '206 234 212',
  'ink-1': '16 48 42', 'ink-2': '52 84 73', 'ink-3': '84 116 103', 'ink-4': '172 200 184', 'ink-5': '208 226 214',
  leaf: '22 125 76', 'leaf-2': '16 98 60', 'leaf-deep': '134 205 160', 'leaf-light': '92 184 126',
  sun: '255 200 61', ok: '21 128 61', mid: '166 88 8', ko: '190 38 62',
  'sky-1': '156 214 236', 'sky-2': '232 246 240', 'hill-1': '200 231 206', 'hill-2': '176 220 186', 'grass-1': '70 168 100', 'grass-2': '34 122 72', orb: '255 236 160',
};
const DARK = { ok: '96 222 140', mid: '250 190 80', ko: '255 130 146' };

export const THEMES: { id: ThemeId; name: [string, string]; desc: [string, string]; price: number; dark?: boolean; mood?: Mood; palette: Palette }[] = [
  { id: 'auto', name: ['Au fil du jour', 'Through the day'], desc: ['Aube, plein jour, crépuscule ou nuit, selon ton horloge.', 'Dawn, daylight, dusk or night, following your clock.'], price: 0, palette: MIDI },
  { id: 'midi', name: ['Midi', 'Noon'], desc: ['Grand soleil sur la prairie.', 'Full sun over the meadow.'], price: 0, palette: MIDI },
  {
    id: 'nuit', name: ['Nuit claire', 'Clear night'], desc: ['Pleine lune et herbe bleutée. Repose les yeux.', 'Full moon and blue grass. Easy on the eyes.'], price: 0, dark: true,
    palette: { ...MIDI, ...DARK, paper: '18 38 52', 'paper-2': '26 50 64', 'paper-3': '24 46 60', 'paper-tint': '40 76 84', 'ink-1': '232 246 240', 'ink-2': '184 210 206', 'ink-3': '146 178 176', 'ink-4': '66 100 108', 'ink-5': '14 32 44', leaf: '116 226 160', 'leaf-2': '150 238 184', 'leaf-deep': '40 110 88', 'leaf-light': '170 244 196', 'sky-1': '10 22 42', 'sky-2': '26 56 76', 'hill-1': '22 52 66', 'hill-2': '20 60 64', 'grass-1': '34 104 86', 'grass-2': '16 62 60', orb: '240 244 220' },
  },
  {
    id: 'aube', name: ['Aube rose', 'Pink dawn'], desc: ['Brume tiède et premières lueurs.', 'Warm mist and first light.'], price: 1500,
    palette: { ...MIDI, paper: '253 241 240', 'paper-2': '249 230 231', 'paper-3': '255 252 251', 'paper-tint': '248 216 222', 'ink-1': '62 26 48', 'ink-2': '104 62 84', 'ink-3': '136 94 114', 'ink-4': '224 186 198', 'ink-5': '240 214 220', leaf: '176 42 96', 'leaf-2': '140 28 74', 'leaf-deep': '240 164 190', 'leaf-light': '222 100 146', 'sky-1': '248 184 196', 'sky-2': '255 236 218', 'hill-1': '248 214 208', 'hill-2': '236 206 196', 'grass-1': '142 168 110', 'grass-2': '96 122 78', orb: '255 246 214' },
  },
  {
    id: 'neige', name: ['Première neige', 'First snow'], desc: ['Prairie blanche et ciel glacé.', 'White meadow and icy sky.'], price: 2500,
    palette: { ...MIDI, paper: '238 245 251', 'paper-2': '226 237 247', 'paper-3': '252 254 255', 'paper-tint': '208 228 244', 'ink-1': '18 40 70', 'ink-2': '56 82 114', 'ink-3': '88 114 144', 'ink-4': '176 200 222', 'ink-5': '210 226 240', leaf: '24 96 164', 'leaf-2': '16 74 132', 'leaf-deep': '142 196 236', 'leaf-light': '84 154 214', 'sky-1': '176 208 236', 'sky-2': '240 247 252', 'hill-1': '226 238 248', 'hill-2': '212 229 243', 'grass-1': '190 216 236', 'grass-2': '140 180 212', orb: '255 255 255' },
  },
  {
    id: 'crepuscule', name: ['Crépuscule', 'Dusk'], desc: ['Ciel violet et derniers rayons.', 'Violet sky and the last rays.'], price: 4000, dark: true,
    palette: { ...MIDI, ...DARK, paper: '50 34 74', 'paper-2': '60 42 88', 'paper-3': '58 40 84', 'paper-tint': '88 62 120', 'ink-1': '253 242 250', 'ink-2': '220 202 230', 'ink-3': '186 164 204', 'ink-4': '112 86 142', 'ink-5': '38 24 58', leaf: '255 178 112', 'leaf-2': '255 200 150', 'leaf-deep': '150 78 104', 'leaf-light': '255 214 170', 'sky-1': '56 34 96', 'sky-2': '142 66 114', 'hill-1': '92 50 104', 'hill-2': '78 44 98', 'grass-1': '70 60 110', 'grass-2': '40 32 74', orb: '255 170 110' },
  },
  {
    id: 'plage', name: ['Lagon', 'Lagoon'], desc: ['Eau turquoise, dunes et oyats.', 'Turquoise water, dunes and beach grass.'], price: 1800, mood: 'midi',
    palette: { ...MIDI, paper: '240 249 247', 'paper-2': '222 241 239', 'paper-3': '253 255 254', 'paper-tint': '196 233 229', 'ink-1': '10 48 58', 'ink-2': '44 84 92', 'ink-3': '76 114 120', 'ink-4': '160 202 202', 'ink-5': '202 228 226', leaf: '0 116 122', 'leaf-2': '0 88 96', 'leaf-deep': '120 206 204', 'leaf-light': '64 178 178', 'sky-1': '120 208 232', 'sky-2': '224 248 246', 'hill-1': '88 196 206', 'hill-2': '246 226 170', 'grass-1': '214 186 108', 'grass-2': '162 136 66', orb: '255 246 190' },
  },
  {
    id: 'cerisier', name: ['Cerisiers', 'Cherry trees'], desc: ['Collines en fleurs, tout le printemps.', 'Blossoming hills, all spring long.'], price: 2200, mood: 'aube',
    palette: { ...MIDI, paper: '251 243 248', 'paper-2': '246 231 241', 'paper-3': '255 253 254', 'paper-tint': '244 216 234', 'ink-1': '48 28 56', 'ink-2': '88 62 98', 'ink-3': '120 92 130', 'ink-4': '210 184 214', 'ink-5': '232 214 234', leaf: '138 48 132', 'leaf-2': '108 34 104', 'leaf-deep': '232 160 218', 'leaf-light': '200 108 188', 'sky-1': '186 214 244', 'sky-2': '252 236 246', 'hill-1': '248 206 226', 'hill-2': '240 180 210', 'grass-1': '128 188 120', 'grass-2': '78 142 86', orb: '255 250 230' },
  },
  {
    id: 'automne', name: ['Sous-bois d’octobre', 'October woods'], desc: ['Collines rousses et herbe dorée.', 'Russet hills and golden grass.'], price: 3000, mood: 'midi',
    palette: { ...MIDI, paper: '246 244 230', 'paper-2': '238 233 212', 'paper-3': '255 254 247', 'paper-tint': '236 224 186', 'ink-1': '50 38 18', 'ink-2': '90 74 44', 'ink-3': '120 102 70', 'ink-4': '206 192 154', 'ink-5': '228 218 188', leaf: '156 66 12', 'leaf-2': '122 48 6', 'leaf-deep': '240 178 120', 'leaf-light': '216 122 56', 'sky-1': '170 208 214', 'sky-2': '248 240 212', 'hill-1': '236 176 96', 'hill-2': '212 126 62', 'grass-1': '206 158 62', 'grass-2': '138 96 34', orb: '255 226 150' },
  },
  {
    id: 'aurore', name: ['Aurore boréale', 'Northern lights'], desc: ['Ciel d’encre et lueurs vertes.', 'Ink-black sky and green lights.'], price: 5500, dark: true, mood: 'nuit',
    palette: { ...MIDI, ...DARK, paper: '20 30 58', 'paper-2': '28 40 72', 'paper-3': '26 37 68', 'paper-tint': '46 66 108', 'ink-1': '236 246 255', 'ink-2': '190 208 232', 'ink-3': '152 172 204', 'ink-4': '74 96 140', 'ink-5': '16 24 48', leaf: '120 240 210', 'leaf-2': '168 250 226', 'leaf-deep': '44 116 120', 'leaf-light': '190 252 234', 'sky-1': '12 16 44', 'sky-2': '36 128 122', 'hill-1': '40 52 96', 'hill-2': '30 40 80', 'grass-1': '44 74 120', 'grass-2': '22 36 74', orb: '214 255 238' },
  },
];

const KEY = 'hh:theme';
const listeners = new Set<(t: ThemeId) => void>();

export function getTheme(): ThemeId {
  const t = localStorage.getItem(KEY) as ThemeId | null;
  return THEMES.some((x) => x.id === t) ? (t as ThemeId) : 'auto';
}

/** Ambiance selon l'heure de l'appareil. */
export function moodAt(hour: number): Mood {
  if (hour >= 6 && hour < 9) return 'aube';
  if (hour >= 9 && hour < 18) return 'midi';
  return hour >= 18 && hour < 21 ? 'crepuscule' : 'nuit';
}
/** Décor affiché : celui choisi, ou celui de l'heure en mode « Au fil du jour ». */
function shownTheme(): ThemeId {
  const t = getTheme();
  return t === 'auto' ? moodAt(new Date().getHours()) : t;
}
export function effectiveMood(): Mood {
  const t = shownTheme();
  return THEMES.find((x) => x.id === t)?.mood ?? (t as Mood);
}

export function applyTheme() {
  const id = shownTheme();
  const theme = THEMES.find((t) => t.id === id) ?? THEMES[0];
  const root = document.documentElement;
  Object.entries(theme.palette).forEach(([k, v]) => root.style.setProperty(`--${k}`, v));
  root.dataset.theme = id;
  root.style.colorScheme = theme.dark ? 'dark' : 'light';
}

export function setTheme(id: ThemeId) {
  localStorage.setItem(KEY, id);
  applyTheme();
  listeners.forEach((l) => l(id));
}

/** À appeler de temps en temps : suit l'heure en mode « Au fil du jour ». */
export function refreshTheme() {
  if (document.documentElement.dataset.theme === shownTheme()) return;
  applyTheme();
  listeners.forEach((l) => l(getTheme()));
}

export function onThemeChange(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useTheme(): ThemeId {
  const [t, setT] = useState(getTheme);
  useEffect(() => {
    listeners.add(setT);
    return () => {
      listeners.delete(setT);
    };
  }, []);
  return t;
}

/** Couleur CSS résolue d'une variable de thème (pour les canvas). */
export function cssColor(name: string, alpha = 1): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || MIDI[name];
  return `rgba(${v.split(/\s+/).join(',')},${alpha})`;
}
