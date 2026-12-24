import { useEffect, useRef } from 'react';
import { sfx } from '../lib/audio';
import { useSky } from '../lib/sky';
import { cssColor, useTheme } from '../lib/theme';
import { Companion } from './Companion';
import { WeatherFx } from './WeatherFx';

interface Blade {
  x: number;
  h: number;
  w: number;
  lean: number;
  phase: number;
  c: 0 | 1;
}

/** Herbe dessinée au premier plan du décor : elle ondule et s'écarte au passage du pointeur. */
function Grass({ mood }: { mood: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const colors = [cssColor('grass-1'), cssColor('grass-2')];
    const H = 120;
    let w = 0;
    let blades: Blade[] = [];
    let raf = 0;
    let gust = 0;
    let px = -999;
    let py = -999;

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, H);
      gust *= 0.985;
      for (const c of [0, 1] as const) {
        ctx.fillStyle = colors[c];
        ctx.beginPath();
        for (const b of blades) {
          if (b.c !== c) continue;
          const d = b.x - px;
          const near = py > window.innerHeight - 190 && Math.abs(d) < 90 ? (1 - Math.abs(d) / 90) * 26 * Math.sign(d || 1) : 0;
          const tip = b.x + b.lean + Math.sin(t / 900 + b.phase) * 6 + near + gust * 60;
          const top = H - b.h + gust * 18;
          ctx.moveTo(b.x - b.w, H);
          ctx.quadraticCurveTo(b.x - b.w * 0.6, H - b.h * 0.5, tip, top);
          ctx.quadraticCurveTo(b.x + b.w * 0.8, H - b.h * 0.45, b.x + b.w, H);
        }
        ctx.fill();
      }
    };
    const loop = (t: number) => {
      draw(t);
      raf = requestAnimationFrame(loop);
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      canvas.width = w * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      blades = Array.from({ length: Math.round(w / 6) }, (_, i) => {
        const c = i % 2 ? 1 : 0;
        return { x: Math.random() * w, h: (c ? 18 : 30) + Math.random() * (c ? 34 : 48), w: 3 + Math.random() * 4, lean: (Math.random() - 0.5) * 34, phase: Math.random() * 6.28 + i / 40, c } as Blade;
      });
      draw(0);
    };
    const onMove = (e: PointerEvent) => {
      const speed = Math.hypot(e.clientX - px, e.clientY - py);
      if (e.clientY > window.innerHeight - 90 && speed > 5 && speed < 400) sfx.rustle(Math.min(1, speed / 60));
      px = e.clientX;
      py = e.clientY;
    };
    const onGust = () => {
      gust = 1;
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(loop);
    };
    resize();
    if (!reduce) raf = requestAnimationFrame(loop);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('hh:gust', onGust);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('hh:gust', onGust);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [mood]);
  return <canvas ref={ref} className="absolute inset-x-0 bottom-0 h-[120px] w-full" />;
}

/** Décor fixe : ciel, astre, nuages, collines et herbe. */
export function Meadow() {
  const sky = useSky();
  const theme = useTheme();
  const grey = sky.weather === 'rain' || sky.weather === 'cloudy' || sky.weather === 'snow';
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden style={{ background: 'linear-gradient(180deg, rgb(var(--sky-1)), rgb(var(--sky-2)) 62%)' }}>
      <span className="absolute right-[8vw] top-24 h-24 w-24 rounded-full sm:h-32 sm:w-32" style={{ opacity: grey ? 0.45 : 1, background: 'rgb(var(--orb))', boxShadow: '0 0 0 22px rgb(var(--orb) / .25)' }} />
      {[
        ['12vh', 150, -20],
        ['26vh', 210, -120],
        ['38vh', 180, -70],
        ...(grey ? [['6vh', 190, -150], ['18vh', 230, -60], ['30vh', 170, -120], ['9vh', 200, -95]] : []),
      ].map(([top, dur, delay]) => (
        <svg key={String(top)} viewBox="0 0 120 40" className="hh-cloud absolute left-0 w-40 opacity-60" style={{ top, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}>
          <path d="M18 38a13 13 0 0 1 1-26 20 20 0 0 1 37-5 15 15 0 0 1 24 8 12 12 0 0 1 19 3 10 10 0 0 1 3 20z" fill="rgb(var(--paper-3))" />
        </svg>
      ))}
      <svg viewBox="0 0 1200 400" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[52vh] w-full">
        <path d="M0 170C160 60 330 70 520 150S900 210 1200 70V400H0z" fill="rgb(var(--hill-1))" />
        <path d="M0 260C220 190 420 300 640 250S1000 150 1200 230V400H0z" fill="rgb(var(--hill-2))" />
      </svg>
      <WeatherFx sky={sky} />
      <Companion sky={sky} />
      <Grass mood={theme + sky.mood} />
    </div>
  );
}
