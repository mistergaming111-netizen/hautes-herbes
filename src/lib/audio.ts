import { audioCtx, isMuted, note, puff } from './mixer';

export { isMuted } from './mixer';

/*
 * Palette sonore des prairies : bois, bulles, feuilles et sifflets.
 * Rien de métallique ni d'électrique : des lames de marimba, des gouttes qui montent, des souffles dans l'herbe.
 */
function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.08, slideTo?: number, attack?: number) {
  const c = isMuted() ? null : audioCtx();
  if (c) note('sfx', freq, c.currentTime + start, dur, gain, type, slideTo, attack);
}
function breath(start: number, dur: number, gain: number, from: number, to?: number, q?: number) {
  const c = isMuted() ? null : audioCtx();
  if (c) puff('sfx', c.currentTime + start, dur, gain, from, to, q);
}
/** Lame de bois : fondamentale ronde, un partiel aigu très bref, le toc de la mailloche. */
function wood(freq: number, start: number, gain = 0.1, dur = 0.42) {
  tone(freq, start, dur, 'sine', gain, undefined, 0.003);
  tone(freq * 3.93, start, dur * 0.22, 'sine', gain * 0.3, undefined, 0.002);
  breath(start, 0.02, gain * 0.35, 900, 700, 1);
}
/** Goutte : une note qui remonte très vite. */
const bubble = (freq: number, start: number, gain = 0.09) => tone(freq, start, 0.11, 'sine', gain, freq * 2.1, 0.004);
/** Petit sifflet à deux mains, avec un léger souffle. */
function whistle(freq: number, start: number, dur: number, gain = 0.045) {
  tone(freq * 0.94, start, dur, 'triangle', gain, freq, 0.03);
  breath(start, dur * 0.6, gain * 0.5, freq * 2, freq * 2, 5);
}

let lastRustle = 0;

/** Petite vibration sur téléphone, coupée avec le son. */
const buzz = (p: number | number[]) => {
  if (!isMuted() && 'vibrate' in navigator && window.matchMedia('(pointer: coarse)').matches) navigator.vibrate(p);
};

export const sfx = {
  /** Caillou qui tombe dans une mare. */
  click() {
    bubble(520, 0, 0.055);
  },
  hover() {
    breath(0, 0.03, 0.012, 3800, 3000, 1.5);
  },
  tile(verdict: 'exact' | 'partial' | 'wrong') {
    if (verdict === 'exact') wood(783.99, 0, 0.085);
    else if (verdict === 'partial') wood(523.25, 0, 0.065);
    else wood(196, 0, 0.06, 0.2);
  },
  /** Deux coups sur une souche creuse. */
  wrong() {
    buzz([30, 40, 30]);
    wood(174.61, 0, 0.11, 0.2);
    wood(138.59, 0.12, 0.12, 0.28);
  },
  /** Trois lames de bois qui montent, puis une goutte. */
  correct() {
    buzz(18);
    wood(523.25, 0);
    wood(659.25, 0.08);
    wood(880, 0.16, 0.11, 0.6);
    bubble(880, 0.27, 0.06);
  },
  /** Petite ronde de victoire : marimba, sifflet et feuilles. */
  victory() {
    buzz([20, 50, 20, 50, 60]);
    const lead: [number, number][] = [[523.25, 0], [659.25, 0.13], [783.99, 0.26], [880, 0.39], [783.99, 0.52], [1046.5, 0.65]];
    lead.forEach(([f, t]) => wood(f, t, 0.105, 0.5));
    [261.63, 392, 349.23, 392, 523.25].forEach((f, i) => wood(f, i * 0.16, 0.05, 0.4));
    whistle(1046.5, 0.65, 0.22);
    whistle(1318.51, 0.88, 0.2);
    whistle(1567.98, 1.08, 0.65);
    [523.25, 659.25, 783.99].forEach((f) => wood(f, 1.08, 0.07, 0.9));
    breath(1.05, 0.6, 0.07, 2400, 5200, 0.7);
  },
  tick() {
    wood(1318.51, 0, 0.022, 0.06);
  },
  /** Sifflet qui s'essouffle. */
  defeat() {
    whistle(659.25, 0, 0.24);
    whistle(587.33, 0.24, 0.24);
    tone(523.25, 0.48, 0.75, 'triangle', 0.045, 349.23, 0.03);
    wood(130.81, 0.5, 0.09, 0.6);
  },
  /** Brins d'herbe froissés par la souris. k : vivacité du geste, entre 0 et 1. */
  rustle(k = 0.5) {
    const now = performance.now();
    if (now - lastRustle < 90) return;
    lastRustle = now;
    breath(0, 0.1 + k * 0.1, 0.03 + k * 0.07, 2600 + Math.random() * 2600, 1800 + Math.random() * 900, 0.8);
  },
  throwBall() {
    breath(0, 0.45, 0.12, 500, 2600, 1.4);
  },
  absorb() {
    tone(1500, 0, 0.32, 'sine', 0.07, 260);
    [1200, 900, 640].forEach((f, i) => bubble(f, 0.05 + i * 0.07, 0.04));
  },
  wobble() {
    wood(233.08, 0, 0.1, 0.12);
    wood(174.61, 0.11, 0.08, 0.12);
  },
  caught() {
    wood(1046.5, 0, 0.09, 0.2);
    wood(1396.91, 0.07, 0.1, 0.45);
    bubble(1046.5, 0.16, 0.05);
  },
  shiny() {
    [1568, 2093, 2637, 3136, 4186].forEach((f, i) => tone(f, i * 0.07, 0.5, 'sine', 0.035));
  },
  flip() {
    breath(0, 0.09, 0.06, 1800, 3200, 1.2);
  },
};
