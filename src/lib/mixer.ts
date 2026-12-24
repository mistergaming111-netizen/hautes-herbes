import { useEffect, useState } from 'react';

/** Table de mixage : un seul contexte audio, une tranche par famille de sons, un général. */
export type Bus = 'music' | 'nature' | 'sfx' | 'cry';
export const BUSES: Bus[] = ['music', 'nature', 'sfx', 'cry'];

const VOLUME_KEY = 'hh:volumes';
const MUTE_KEY = 'hh:muted';
const DEFAULTS: Record<Bus, number> = { music: 0.6, nature: 0.45, sfx: 0.7, cry: 0.7 };
/** Gain de chaque tranche quand son curseur est au maximum. */
const TOP: Record<Bus, number> = { music: 1, nature: 0.9, sfx: 1.7, cry: 0.8 };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const nodes = {} as Record<Bus, GainNode>;
let muted = localStorage.getItem(MUTE_KEY) === '1';
let volumes = readVolumes();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readVolumes(): Record<Bus, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(VOLUME_KEY) ?? '{}') as Partial<Record<Bus, number>>;
    return Object.fromEntries(BUSES.map((b) => [b, typeof raw[b] === 'number' ? Math.min(1, Math.max(0, raw[b]!)) : DEFAULTS[b]])) as Record<Bus, number>;
  } catch {
    return { ...DEFAULTS };
  }
}
/** L'oreille perçoit le volume de façon logarithmique : la courbe rend le curseur régulier. */
const level = (b: Bus) => volumes[b] ** 1.7 * TOP[b];

/** Contexte partagé. Renvoie null si le navigateur n'a pas de Web Audio. */
export function audioCtx(): AudioContext | null {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    for (const b of BUSES) {
      nodes[b] = ctx.createGain();
      nodes[b].gain.value = level(b);
      nodes[b].connect(master);
    }
    // Onglet caché : tout se tait, et reprend au retour.
    document.addEventListener('visibilitychange', () => void (document.hidden ? ctx!.suspend() : ctx!.resume()));
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
  return ctx;
}

export function busNode(b: Bus): GainNode {
  audioCtx();
  return nodes[b];
}

export const getVolume = (b: Bus) => volumes[b];
export function setVolume(b: Bus, v: number) {
  volumes = { ...volumes, [b]: Math.min(1, Math.max(0, v)) };
  localStorage.setItem(VOLUME_KEY, JSON.stringify(volumes));
  if (ctx) nodes[b].gain.setTargetAtTime(level(b), ctx.currentTime, 0.03);
  emit();
}

export const isMuted = () => muted;
/** Coupe ou rétablit tout : musique, nature, effets et cris. */
export function setMuted(m: boolean) {
  muted = m;
  localStorage.setItem(MUTE_KEY, m ? '1' : '0');
  if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.03);
  emit();
}

export function useMixer() {
  const read = () => ({ muted, volumes });
  const [s, set] = useState(read);
  useEffect(() => {
    const on = () => set(read());
    listeners.add(on);
    return () => {
      listeners.delete(on);
    };
  }, []);
  return s;
}

let noise: AudioBuffer | null = null;
/** Deux secondes de bruit blanc, base du vent, de la pluie et de l'herbe. */
export function noiseBuffer(c: AudioContext): AudioBuffer {
  if (noise) return noise;
  noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

/** Note simple avec attaque douce et extinction naturelle. */
export function note(b: Bus, freq: number, t: number, dur: number, gain: number, type: OscillatorType = 'sine', slideTo?: number, attack = 0.012) {
  const c = audioCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(nodes[b]);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** Souffle filtré : froissement, vent court, lancer. */
export function puff(b: Bus, t: number, dur: number, gain: number, from: number, to = from, q = 1) {
  const c = audioCtx();
  if (!c) return;
  const s = c.createBufferSource();
  s.buffer = noiseBuffer(c);
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(nodes[b]);
  s.start(t, Math.random() * 1.5);
  s.stop(t + dur + 0.05);
}
