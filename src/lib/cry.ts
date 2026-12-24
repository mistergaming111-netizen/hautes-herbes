import { cryUrl } from '../data/pokemon';
import { trackCry } from './achievements';
import { audioCtx, busNode } from './mixer';

let current: AudioBufferSourceNode[] = [];
const cache = new Map<string, Promise<AudioBuffer>>();
const reversed = new WeakMap<AudioBuffer, AudioBuffer>();

export function loadCry(id: string): Promise<AudioBuffer> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(cryUrl(id))
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.arrayBuffer();
      })
      .then((b) => {
        const c = audioCtx();
        if (!c) throw new Error('audio');
        return c.decodeAudioData(b);
      });
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

function reverse(buf: AudioBuffer): AudioBuffer {
  let out = reversed.get(buf);
  if (!out) {
    out = audioCtx()!.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
    for (let ch = 0; ch < buf.numberOfChannels; ch++) out.copyToChannel(Float32Array.from(buf.getChannelData(ch)).reverse(), ch);
    reversed.set(buf, out);
  }
  return out;
}

export function stopCries() {
  current.forEach((s) => {
    try {
      s.stop();
    } catch {
      /* déjà arrêté */
    }
  });
  current = [];
}

/** Joue plusieurs cris en même temps. Renvoie la durée du plus long, en secondes. */
export async function playCries(ids: string[], { rate = 1, backwards = false } = {}): Promise<number> {
  const bufs = await Promise.all(ids.map(loadCry));
  const c = audioCtx();
  if (!c) throw new Error('audio');
  if (c.state === 'suspended') await c.resume();
  stopCries();
  const start = c.currentTime + 0.02;
  current = bufs.map((b) => {
    const s = c.createBufferSource();
    s.buffer = backwards ? reverse(b) : b;
    s.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.value = ids.length > 1 ? 0.75 : 1;
    s.connect(g).connect(busNode('cry'));
    s.start(start);
    return s;
  });
  if (ids.length === 1 && !backwards) trackCry(ids[0]);
  return Math.max(...bufs.map((b) => b.duration)) / rate;
}

/** Joue un cri (à appeler depuis un clic). Renvoie sa durée en secondes. */
export const playCry = (id: string, rate = 1) => playCries([id], { rate });

/** Amplitude par tranche, entre 0 et 1, pour dessiner l'onde. */
export function peaks(buf: AudioBuffer, n: number): number[] {
  const d = buf.getChannelData(0);
  const step = Math.max(1, Math.floor(d.length / n));
  const out = Array.from({ length: n }, (_, i) => {
    let m = 0;
    for (let k = i * step; k < Math.min(d.length, (i + 1) * step); k += 4) m = Math.max(m, Math.abs(d[k]));
    return m;
  });
  const top = Math.max(...out, 0.001);
  return out.map((v) => v / top);
}
