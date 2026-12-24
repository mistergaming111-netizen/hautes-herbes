import { audioCtx, busNode, note, noiseBuffer } from './mixer';
import type { Mood } from './music';
import type { Weather } from './sky';

/** Bruits de la prairie : oiseaux, grillons, vent et pluie, selon l'heure et le temps qu'il fait. */
let on = false;
let timer = 0;
let wind: GainNode | null = null;
let rain: GainNode | null = null;
let scene: { mood: Mood; weather: Weather } = { mood: 'midi', weather: 'clear' };
const KEY = 'hh:nature';

export const natureWanted = () => localStorage.getItem(KEY) !== '0';

function build(c: AudioContext) {
  if (wind) return;
  const loop = (type: BiquadFilterType, freq: number, q: number) => {
    const s = c.createBufferSource();
    s.buffer = noiseBuffer(c);
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.value = 0;
    s.connect(f).connect(g).connect(busNode('nature'));
    s.start();
    return { f, g };
  };
  const w = loop('bandpass', 420, 0.7);
  wind = w.g;
  // Le vent monte et descend lentement.
  const lfo = c.createOscillator();
  const depth = c.createGain();
  lfo.frequency.value = 0.09;
  depth.gain.value = 190;
  lfo.connect(depth).connect(w.f.frequency);
  lfo.start();
  rain = loop('highpass', 1700, 0.3).g;
}

/** Phrase d'oiseau : quelques sifflements glissés, jamais deux fois les mêmes. */
function bird(c: AudioContext) {
  const base = 2300 + Math.random() * 1900;
  const n = 2 + Math.floor(Math.random() * 5);
  const gain = 0.02 + Math.random() * 0.03;
  let t = c.currentTime + 0.05;
  for (let i = 0; i < n; i++) {
    const d = 0.05 + Math.random() * 0.12;
    const f = base * (0.9 + Math.random() * 0.35);
    note('nature', f, t, d, gain, 'sine', f * (Math.random() < 0.5 ? 1.35 : 0.72), 0.015);
    t += d + 0.03 + Math.random() * 0.09;
  }
}
function cricket(c: AudioContext) {
  const f = 4100 + Math.random() * 500;
  const gain = 0.008 + Math.random() * 0.014;
  for (let k = 0; k < 3; k++) note('nature', f, c.currentTime + 0.05 + k * 0.055, 0.045, gain, 'sine', undefined, 0.01);
}
function owl(c: AudioContext) {
  const t = c.currentTime + 0.05;
  note('nature', 390, t, 0.28, 0.05, 'sine', 360, 0.06);
  note('nature', 380, t + 0.45, 0.7, 0.06, 'sine', 330, 0.09);
}
function drop(c: AudioContext) {
  const f = 900 + Math.random() * 1500;
  note('nature', f, c.currentTime + Math.random() * 0.2, 0.06, 0.02, 'sine', f * 1.7);
}

function levels() {
  const c = audioCtx();
  if (!c || !wind || !rain) return;
  const w = !on ? 0 : scene.weather === 'wind' ? 0.16 : scene.mood === 'neige' || scene.weather === 'snow' ? 0.12 : 0.035;
  wind.gain.setTargetAtTime(w, c.currentTime, 1.2);
  rain.gain.setTargetAtTime(on && scene.weather === 'rain' ? 0.045 : 0, c.currentTime, 1.2);
}

function tick() {
  const c = audioCtx();
  if (!c || c.state !== 'running') return;
  const wet = scene.weather === 'rain';
  const cold = scene.mood === 'neige' || scene.weather === 'snow';
  const roll = Math.random();
  if (wet) {
    if (roll < 0.8) drop(c);
  } else if (scene.mood === 'nuit') {
    if (!cold && roll < 0.75) cricket(c);
    if (roll > 0.985) owl(c);
  } else if (scene.mood === 'crepuscule') {
    if (!cold && roll < 0.4) cricket(c);
    if (roll > 0.96) bird(c);
  } else if (roll < (cold ? 0.03 : scene.mood === 'aube' ? 0.24 : 0.14)) bird(c);
}

export function startNature() {
  const c = audioCtx();
  if (on || !c) return;
  on = true;
  localStorage.setItem(KEY, '1');
  build(c);
  levels();
  timer = window.setInterval(tick, 420);
}
export function stopNature() {
  on = false;
  localStorage.setItem(KEY, '0');
  window.clearInterval(timer);
  levels();
}
export function setNatureScene(mood: Mood, weather: Weather) {
  scene = { mood, weather };
  levels();
}
