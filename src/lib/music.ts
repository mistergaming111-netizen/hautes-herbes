import { audioCtx, busNode, note } from './mixer';
import type { Mood } from './theme';

/**
 * Cinq morceaux originaux, un par ambiance, joués par un petit séquenceur.
 * Mélodies en croches : un chiffre = degré de la gamme, « ' » monte d'une octave, « , » descend, « . » laisse sonner, « - » silence.
 */
type Voice = 'pluck' | 'box' | 'marimba' | 'flute' | 'bell';
export type { Mood };
interface Track {
  bpm: number;
  /** croches par mesure */
  beat: number;
  root: number;
  scale: number[];
  chords: number[];
  lead: Voice;
  arp: Voice;
  /** degrés de l'accord joués par l'accompagnement, par croche (null = silence) */
  pattern: (number | null)[];
  pad: number;
  melody: string[];
}
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];

const TRACKS: Record<Mood, Track> = {
  midi: {
    bpm: 104, beat: 8, root: 60, scale: MAJOR, chords: [1, 6, 4, 5, 1, 3, 4, 5], lead: 'flute', arp: 'pluck', pattern: [0, 2, 1, 2, 0, 2, 1, 2], pad: 0.02,
    melody: ["3 . 5 . 6 5 . 3", "1 . 2 3 . . - -", "6 . 4 . 1' 6 . 4", "5 . 4 2 . . - -", "3 . 5 . 1' 7 . 5", "7 . 5 3 . . - 2", "4 . 6 5 . 4 . 3", "2 . 5, 7, 2 . - -"],
  },
  nuit: {
    bpm: 62, beat: 8, root: 57, scale: MINOR, chords: [1, 6, 3, 7, 1, 4, 6, 5], lead: 'bell', arp: 'pluck', pattern: [0, null, 1, null, 2, null, 1, null], pad: 0.05,
    melody: ["5 . . . 3 . . .", "- - 4 . 3 . 1 .", "5 . . . 7 . . .", "- - 6 . 5 . . .", "1' . . . 5 . . .", "- - 6 . 4 . . .", "3 . 4 . 6 . . .", "5 . . . . . - -"],
  },
  aube: {
    bpm: 88, beat: 6, root: 55, scale: MAJOR, chords: [1, 4, 1, 5, 6, 2, 4, 5], lead: 'box', arp: 'pluck', pattern: [0, null, 1, null, 2, null], pad: 0.03,
    melody: ["5 . . 3 . 5", "6 . . . 4 .", "3 . . 1 . 3", "2 . . . . .", "1' . . 6 . 5", "4 . . 6 . .", "6 . 5 . 4 .", "2 . . 7, . ."],
  },
  neige: {
    bpm: 76, beat: 8, root: 62, scale: LYDIAN, chords: [1, 2, 1, 6, 4, 2, 6, 5], lead: 'bell', arp: 'box', pattern: [0, 1, 2, 1, 2, 1, 2, 1], pad: 0.035,
    melody: ["5 . . . 7 . 5 .", "4 . . . 6 . . .", "3 . 5 . 7 . . .", "6 . . . . . - -", "1' . . . 7 . 5 .", "6 . 4 . 2 . . .", "3 . . . 5 . 1 .", "2 . . . . . - -"],
  },
  crepuscule: {
    bpm: 92, beat: 8, root: 50, scale: DORIAN, chords: [1, 1, 4, 4, 7, 4, 6, 5], lead: 'marimba', arp: 'marimba', pattern: [0, null, null, 2, null, 1, 2, null], pad: 0.04,
    melody: ["1' . 5 . . 4 5 .", "- - 3 4 5 . - -", "6 . 4 . . 6 1' .", "- - 7 6 4 . - -", "7 . 5 . . 4 2 .", "4 . 6 . 4 . - -", "3 . . 5 6 . 5 .", "5 . . . - - 7, ."],
  },
};

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const degree = (t: Track, d: number) => t.root + t.scale[(((d - 1) % 7) + 7) % 7] + 12 * Math.floor((d - 1) / 7);
/** Accord de trois sons (plus l'octave) construit sur un degré. */
const chord = (t: Track, d: number) => [d, d + 2, d + 4, d + 7].map((x) => degree(t, x));

let echo: GainNode | null = null;
/** Départ d'écho, partagé par les voix cristallines. */
function echoSend(c: AudioContext): GainNode {
  if (!echo) {
    echo = c.createGain();
    echo.gain.value = 0.35;
    const d = c.createDelay();
    d.delayTime.value = 0.37;
    const fb = c.createGain();
    fb.gain.value = 0.36;
    echo.connect(d).connect(fb).connect(d);
    d.connect(out(c));
  }
  return echo;
}
let trackGain: GainNode | null = null;
function out(c: AudioContext): GainNode {
  if (!trackGain) {
    trackGain = c.createGain();
    trackGain.gain.value = 0;
    trackGain.connect(busNode('music'));
  }
  return trackGain;
}

/** Une note = plusieurs partiels qui s'éteignent chacun à leur vitesse. */
const PARTIALS: Record<Voice, { mix: [number, number, number][]; type: OscillatorType; attack: number; wet: boolean }> = {
  pluck: { mix: [[1, 1, 0.55], [2, 0.25, 0.25]], type: 'triangle', attack: 0.006, wet: false },
  box: { mix: [[1, 1, 1.2], [3, 0.25, 0.5], [5.4, 0.08, 0.2]], type: 'sine', attack: 0.004, wet: true },
  marimba: { mix: [[1, 1, 0.5], [3.9, 0.28, 0.12]], type: 'sine', attack: 0.004, wet: false },
  flute: { mix: [[1, 1, 0.9], [2, 0.18, 0.7]], type: 'triangle', attack: 0.05, wet: true },
  bell: { mix: [[1, 1, 2.4], [2.76, 0.3, 1.1], [5.4, 0.1, 0.5]], type: 'sine', attack: 0.006, wet: true },
};
function play(c: AudioContext, voice: Voice, midi: number, t: number, len: number, gain: number) {
  const v = PARTIALS[voice];
  for (const [ratio, amp, decay] of v.mix) {
    const o = c.createOscillator();
    const g = c.createGain();
    const end = t + (voice === 'flute' ? Math.max(0.25, len * 1.05) : Math.max(decay, len * 0.5));
    o.type = v.type;
    o.frequency.value = hz(midi) * ratio;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain * amp, t + v.attack);
    if (voice === 'flute') g.gain.setValueAtTime(gain * amp, Math.max(t + v.attack, end - 0.16));
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.connect(g).connect(out(c));
    if (v.wet) g.connect(echoSend(c));
    o.start(t);
    o.stop(end + 0.05);
  }
}
function pad(c: AudioContext, notes: number[], t: number, dur: number, gain: number) {
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(420, t);
  f.frequency.linearRampToValueAtTime(1100, t + dur / 2);
  f.frequency.linearRampToValueAtTime(420, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + dur * 0.35);
  g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.15);
  f.connect(g).connect(out(c));
  notes.slice(0, 3).forEach((m) =>
    [-7, 7].forEach((cents) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(m);
      o.detune.value = cents;
      o.connect(f);
      o.start(t);
      o.stop(t + dur * 1.2);
    }),
  );
}

let playing = false;
let mood: Mood = 'midi';
let queued: Mood | null = null;
let tension = 0;
let timer = 0;
let step = 0;
let nextAt = 0;
let parsed: { degree: number | null; len: number }[][] = [];
const listeners = new Set<(on: boolean) => void>();

function parse(t: Track) {
  parsed = t.melody.map((bar) => {
    const cells = bar.split(' ');
    return cells.map((c, i) => {
      const n = parseInt(c, 10);
      if (Number.isNaN(n)) return { degree: null, len: 0 };
      let len = 1;
      while (cells[i + len] === '.') len++;
      return { degree: n + (c.includes("'") ? 7 : 0) - (c.includes(',') ? 7 : 0), len };
    });
  });
}

function schedule() {
  const c = audioCtx();
  if (!c || !playing) return;
  // Après une pause (onglet caché), on repart de maintenant au lieu de rattraper le retard.
  if (nextAt < c.currentTime) nextAt = c.currentTime + 0.05;
  while (nextAt < c.currentTime + 0.35) {
    let t = TRACKS[mood];
    if (step % t.beat === 0 && queued) {
      mood = queued;
      queued = null;
      t = TRACKS[mood];
      parse(t);
      step = 0;
    }
    const eighth = 30 / (t.bpm * (1 + tension * 0.4));
    const bar = Math.floor(step / t.beat);
    const pos = step % t.beat;
    const round = Math.floor(bar / 8);
    const notes = chord(t, t.chords[bar % 8]);
    if (pos === 0) {
      play(c, 'pluck', notes[0] - 12, nextAt, eighth * 2, 0.13);
      pad(c, notes, nextAt, eighth * t.beat, t.pad);
    }
    const p = t.pattern[pos];
    if (p !== null) play(c, t.arp, notes[p], nextAt, eighth, 0.05);
    // La mélodie se tait une reprise sur trois, pour laisser respirer.
    const m = parsed[bar % 8][pos];
    if (round % 3 !== 2 && m?.degree) play(c, t.lead, degree(t, m.degree) + (t.root < 56 ? 12 : 0) + 12 * (round % 3 === 1 && t.root < 60 ? 1 : 0), nextAt, eighth * m.len, t.lead === 'flute' ? 0.07 : 0.1);
    // Tension (fin de chrono) : une pulsation grave et un battement aigu.
    if (tension > 0) {
      if (pos % 2 === 0) note('music', 82, nextAt, 0.12, 0.16 * tension, 'sine', 48);
      note('music', 5200, nextAt, 0.03, 0.012 * tension, 'square');
    }
    step++;
    nextAt += eighth;
  }
}

export function startMusic() {
  const c = audioCtx();
  if (playing || !c) return;
  playing = true;
  localStorage.setItem('hh:music', '1');
  parse(TRACKS[mood]);
  step = 0;
  nextAt = c.currentTime + 0.1;
  out(c).gain.cancelScheduledValues(c.currentTime);
  out(c).gain.setTargetAtTime(1, c.currentTime, 0.5);
  schedule();
  timer = window.setInterval(schedule, 100);
  listeners.forEach((l) => l(true));
}

export function stopMusic() {
  const c = audioCtx();
  playing = false;
  localStorage.setItem('hh:music', '0');
  window.clearInterval(timer);
  if (c) out(c).gain.setTargetAtTime(0, c.currentTime, 0.25);
  listeners.forEach((l) => l(false));
}

/** Change de morceau à la prochaine mesure. */
export function setMusicMood(m: Mood) {
  if (!playing) mood = m;
  else queued = m === mood ? null : m;
}
/** 0 : calme, 1 : dernières secondes du chrono. */
export function setMusicTension(k: number) {
  tension = Math.min(1, Math.max(0, k));
}

export const isMusicOn = () => playing;
export const musicWanted = () => localStorage.getItem('hh:music') === '1';

export function onMusicChange(l: (on: boolean) => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
