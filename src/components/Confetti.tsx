import { createPortal } from 'react-dom';
import { useEffect, useRef } from 'react';
import { equipped } from '../lib/profile';
import { cssColor } from '../lib/theme';

const COLORS: Record<string, string[]> = {
  petal: ['#ffd3e4', '#ff9dc4', '#f26fa3', '#fff'],
  bubble: ['#8fdcf5', '#c8f2fb', '#5cb6e8', '#e9d9ff'],
  star: ['#ffd84a', '#ffb31f', '#fff2b0'],
  flake: ['#fff', '#cfeaff', '#9ed2f5'],
  rainbow: ['#e2574c', '#f0a43c', '#f6d84e', '#5fbf6b', '#4ba3dd', '#8a6fd1'],
};

/** Dessine un morceau de l'envolée choisie en boutique, centré sur l'origine. */
export function drawBit(g: CanvasRenderingContext2D, kind: string, s: number, color: string) {
  g.fillStyle = g.strokeStyle = color;
  g.beginPath();
  if (kind === 'bubble') {
    g.lineWidth = Math.max(1.5, s / 4);
    g.arc(0, 0, s, 0, 6.29);
    g.stroke();
    g.beginPath();
    g.arc(-s * 0.35, -s * 0.35, s * 0.2, 0, 6.29);
  } else if (kind === 'star') {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? s * 0.5 : s * 1.2;
      g.lineTo(Math.cos((i / 10) * 6.283) * r, Math.sin((i / 10) * 6.283) * r);
    }
  } else if (kind === 'flake') {
    g.lineWidth = Math.max(1.5, s / 4);
    g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 3.1416;
      g.moveTo(Math.cos(a) * s, Math.sin(a) * s);
      g.lineTo(-Math.cos(a) * s, -Math.sin(a) * s);
    }
    g.stroke();
    return;
  } else if (kind === 'rainbow') g.rect(-s * 0.9, -s * 0.5, s * 1.8, s);
  else if (kind === 'petal') g.ellipse(0, 0, s * 0.75, s * 1.2, 0, 0, 6.29);
  else {
    g.moveTo(0, -s * 1.3);
    g.quadraticCurveTo(s, 0, 0, s * 1.3);
    g.quadraticCurveTo(-s, 0, 0, -s * 1.3);
  }
  g.fill();
}
export const burstColors = (kind: string) => COLORS[kind] ?? ['leaf-light', 'leaf', 'grass-1', 'sun', 'orb', 'leaf-deep'].map((c) => cssColor(c));

/** Envolée de feuilles au moment de la victoire. */
export function Confetti({ fire }: { fire: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!fire || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const kind = equipped('burst', 'leaf');
    const colors = burstColors(kind);
    const parts = Array.from({ length: 160 }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const a = -Math.PI / 2 + side * (0.25 + Math.random() * 0.7);
      const v = 9 + Math.random() * 11;
      return {
        x: w / 2 + side * w * 0.18,
        y: h * 0.75,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        s: 4 + Math.random() * 7,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        c: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
      };
    });
    let raf = 0;
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      for (const p of parts) {
        p.vy += 0.32;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        p.life -= 0.0075;
        if (p.life <= 0 || p.y > h + 20) continue;
        alive++;
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life * 1.5);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        drawBit(ctx, kind, p.s, p.c);
        ctx.restore();
      }
      if (alive) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [fire]);

  return createPortal(<canvas ref={ref} className="pointer-events-none fixed inset-0 z-[90] h-full w-full" aria-hidden />, document.body);
}
