import { useEffect, useRef } from 'react';
import { cssColor } from '../lib/theme';
import type { Sky } from '../lib/sky';

interface Bit {
  x: number;
  y: number;
  s: number;
  v: number;
  p: number;
  c: string;
}

/** Pluie, neige ou feuilles au vent, dessinées derrière le contenu. */
function Particles({ kind, dark }: { kind: 'rain' | 'snow' | 'wind'; dark: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext('2d');
    if (!cv || !g || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let w = 0;
    let h = 0;
    let bits: Bit[] = [];
    let raf = 0;
    let last = performance.now();
    const leaves = [cssColor('grass-1'), cssColor('grass-2'), cssColor('sun')];
    const resize = () => {
      w = cv.width = window.innerWidth;
      h = cv.height = window.innerHeight;
      const n = Math.round((w * h) / (kind === 'rain' ? 11000 : kind === 'snow' ? 15000 : 70000)) + 6;
      bits = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, s: 0.5 + Math.random(), v: 0.7 + Math.random() * 0.6, p: Math.random() * 6.28, c: leaves[Math.floor(Math.random() * 3)] }));
    };
    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      g.clearRect(0, 0, w, h);
      if (kind === 'rain') {
        g.strokeStyle = dark ? 'rgba(200,225,245,.38)' : 'rgba(40,100,150,.34)';
        g.lineWidth = 1.6;
        g.beginPath();
        for (const b of bits) {
          b.y += 780 * b.v * dt;
          b.x -= 120 * b.v * dt;
          if (b.y > h) (b.y = -20), (b.x = Math.random() * (w + 150));
          g.moveTo(b.x, b.y);
          g.lineTo(b.x + 3.5, b.y - 20 * b.s);
        }
        g.stroke();
      } else if (kind === 'snow') {
        g.fillStyle = dark ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.95)';
        for (const b of bits) {
          b.y += 46 * b.v * dt;
          b.p += dt;
          if (b.y > h) (b.y = -6), (b.x = Math.random() * w);
          g.beginPath();
          g.arc(b.x + Math.sin(b.p) * 14, b.y, 1.6 + b.s * 1.9, 0, 6.29);
          g.fill();
        }
      } else {
        for (const b of bits) {
          b.x += 170 * b.v * dt;
          b.p += dt * 2.4;
          b.y += (18 + Math.sin(b.p) * 40) * dt;
          if (b.x > w + 20 || b.y > h) (b.x = -20), (b.y = Math.random() * h * 0.8);
          g.save();
          g.translate(b.x, b.y);
          g.rotate(b.p);
          g.scale(1, 0.35 + Math.abs(Math.sin(b.p * 1.3)) * 0.6);
          g.fillStyle = b.c;
          g.beginPath();
          g.moveTo(-9 * b.s, 0);
          g.quadraticCurveTo(0, -8 * b.s, 9 * b.s, 0);
          g.quadraticCurveTo(0, 8 * b.s, -9 * b.s, 0);
          g.fill();
          g.restore();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    const vis = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', vis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [kind, dark]);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}

const BOW = ['#e2574c', '#f0a43c', '#f6d84e', '#5fbf6b', '#4ba3dd', '#8a6fd1'];

export function WeatherFx({ sky }: { sky: Sky }) {
  const { weather, mood } = sky;
  const dark = mood === 'nuit' || mood === 'crepuscule';
  return (
    <>
      {(weather === 'rain' || weather === 'cloudy') && <div className="absolute inset-0" style={{ background: dark ? 'rgb(8 14 28 / .22)' : 'linear-gradient(rgb(96 124 146 / .34), rgb(150 172 184 / .12) 60%, transparent)' }} />}
      {weather === 'rainbow' && (
        <svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-[22vh] h-[62vh] w-full overflow-visible opacity-45">
          {BOW.map((c, i) => (
            <path key={c} d={`M${60 + i * 15} 500A${440 - i * 15} ${440 - i * 15} 0 0 1 ${940 - i * 15} 500`} fill="none" stroke={c} strokeWidth="15" />
          ))}
        </svg>
      )}
      {(weather === 'rain' || weather === 'snow' || weather === 'wind') && <Particles key={weather} kind={weather} dark={dark} />}
    </>
  );
}
