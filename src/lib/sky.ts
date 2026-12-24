import { useEffect, useState } from 'react';
import { hashString, mulberry32, todayKey } from './random';
import { effectiveMood, onThemeChange, refreshTheme } from './theme';
import type { Mood } from './music';

export type Weather = 'clear' | 'cloudy' | 'rain' | 'snow' | 'wind' | 'rainbow';

const KEY = 'hh:weather';
/** Le temps change toutes les trois heures. */
const SLOT_HOURS = 3;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export type WeatherChoice = 'auto' | Weather;
const CHOICES: WeatherChoice[] = ['auto', 'clear', 'cloudy', 'rain', 'snow', 'wind', 'rainbow'];
/** Temps choisi dans les réglages ; « auto » le tire au sort. */
export function weatherChoice(): WeatherChoice {
  const v = localStorage.getItem(KEY) as WeatherChoice | null;
  return v && CHOICES.includes(v) ? v : 'auto';
}
export function setWeatherChoice(w: WeatherChoice) {
  localStorage.setItem(KEY, w);
  emit();
}

const isDay = (h: number) => h >= 6 && h < 21;

/** Temps d'un créneau, tiré au sort à partir de la date : aucune position n'est demandée. */
function draw(d: Date): Weather {
  const slot = Math.floor(d.getHours() / SLOT_HOURS);
  const roll = mulberry32(hashString(`ciel-${todayKey(d)}-${slot}`))();
  const winter = [11, 0, 1].includes(d.getMonth());
  if (roll < 0.42) return 'clear';
  if (roll < 0.6) return 'cloudy';
  if (roll < 0.8) return winter && roll > 0.68 ? 'snow' : 'rain';
  return 'wind';
}

export function weatherNow(d = new Date()): Weather {
  const choice = weatherChoice();
  if (choice !== 'auto') return choice;
  const now = draw(d);
  const before = draw(new Date(d.getTime() - SLOT_HOURS * 3_600_000));
  // Un arc-en-ciel suit la pluie quand le soleil revient.
  if (before === 'rain' && now !== 'rain' && now !== 'snow' && isDay(d.getHours())) return 'rainbow';
  // Sur la prairie enneigée, il ne pleut pas : il neige.
  return now === 'rain' && effectiveMood() === 'neige' ? 'snow' : now;
}
/** Heure de fin du créneau en cours. */
export const weatherUntil = (d = new Date()) => (Math.floor(d.getHours() / SLOT_HOURS) + 1) * SLOT_HOURS % 24;

export interface Sky {
  mood: Mood;
  weather: Weather;
}
export function useSky(): Sky {
  const read = (): Sky => ({ mood: effectiveMood(), weather: weatherNow() });
  const [s, set] = useState(read);
  useEffect(() => {
    const on = () => set((p) => {
      const n = read();
      return n.mood === p.mood && n.weather === p.weather ? p : n;
    });
    listeners.add(on);
    const off = onThemeChange(on);
    const t = window.setInterval(() => (refreshTheme(), on()), 30_000);
    on();
    return () => {
      listeners.delete(on);
      off();
      window.clearInterval(t);
    };
  }, []);
  return s;
}
