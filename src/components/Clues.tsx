import { useEffect, useRef, useState } from 'react';
import { artUrl } from '../data/pokemon';
import { STAT_NAME, type Pokemon } from '../data/types';
import { L, COLON } from '../lib/i18n';
import { PokeImage } from './PokeImage';

/** Fond clair constant, pour que les ombres restent lisibles avec les thèmes sombres. */
export const STAGE = 'relative mx-auto aspect-square w-full max-w-[max(270px,min(420px,46vh))] overflow-hidden rounded-[18px] bg-[#e3f1e4]';

export const ZOOMS = [5, 3.6, 2.6, 1.8, 1.3, 1];
export const LIGHTS = ['brightness(0)', 'brightness(.12) saturate(0) contrast(1.6)', 'brightness(.3) saturate(0)', 'brightness(.55) saturate(.2)', 'brightness(.8) saturate(.6)', 'none'];
export const BLOCKS = [60, 42, 30, 20, 12, 1];
const at = <T,>(list: T[], level: number) => list[Math.min(level, list.length - 1)];

/** Les trois vues prennent une clé par Pokémon : rien n'est animé depuis l'image nette précédente. */
export function ZoomView({ id, level, origin, bw, alt }: { id: string; level: number; origin: { x: number; y: number }; bw?: boolean; alt?: string }) {
  return (
    <div className={STAGE} data-testid="zoom-frame">
      <PokeImage
        key={id}
        id={id}
        alt={alt}
        variant="art"
        eager
        className="absolute inset-0"
        imgClassName={`!transition-[transform,filter,opacity] !duration-700 ${bw ? 'grayscale' : ''}`}
        imgStyle={{ transform: `scale(${at(ZOOMS, level)})`, transformOrigin: `${origin.x}% ${origin.y}%` }}
      />
    </div>
  );
}

export function SilhouetteView({ id, level, alt }: { id: string; level: number; alt?: string }) {
  return (
    <div className={STAGE} data-testid="silhouette-frame">
      <PokeImage key={id} id={id} alt={alt} variant="art" eager className="absolute inset-4" imgClassName="!transition-[filter,opacity] !duration-700" imgStyle={{ filter: at(LIGHTS, level) }} />
    </div>
  );
}

export function PixelView({ id, level }: { id: string; level: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const block = at(BLOCKS, level);
  useEffect(() => {
    setImg(null);
    setFailed(false);
    const i = new Image();
    i.onload = () => setImg(i);
    i.onerror = () => setFailed(true);
    i.src = artUrl(id);
    return () => {
      i.onload = i.onerror = null;
    };
  }, [id]);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    c.width = c.height = 480;
    if (!img) return;
    const n = Math.round(480 / block);
    const tmp = document.createElement('canvas');
    tmp.width = tmp.height = n;
    const t = tmp.getContext('2d')!;
    t.imageSmoothingQuality = 'high';
    t.drawImage(img, 0, 0, n, n);
    ctx.imageSmoothingEnabled = block === 1;
    ctx.drawImage(tmp, 0, 0, 480, 480);
  }, [img, block]);
  return (
    <div className={STAGE} data-testid="pixel-frame">
      {!img && !failed && <div className="hh-shimmer absolute inset-0" />}
      {failed && <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-[#34543f]">{L('L’image ne charge pas. Vérifie ta connexion.', 'The picture won’t load. Check your connection.')}</p>}
      <canvas ref={ref} className="pixelated absolute inset-0 h-full w-full" role="img" aria-label={L('Pokémon pixelisé', 'Pixelated Pokémon')} />
    </div>
  );
}

/** Radar des six statistiques de base. */
export function StatRadar({ p, hideTotal }: { p: Pokemon; hideTotal?: boolean }) {
  const C = 150;
  const R = 92;
  const MAX = 180;
  // ordre du radar : PV, Attaque, Défense, Vitesse, Déf. Spé., Att. Spé.
  const order = [0, 1, 2, 5, 4, 3];
  const pt = (i: number, r: number) => {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    return [C + r * Math.cos(a), C + r * Math.sin(a)];
  };
  const poly = (f: (i: number) => number) => order.map((_, i) => pt(i, f(i)).map((n) => n.toFixed(1)).join(',')).join(' ');
  return (
    <figure data-testid="stat-radar">
      <svg viewBox="0 0 300 300" className="mx-auto w-full max-w-[400px]" role="img" aria-label={order.map((s) => `${STAT_NAME[s]} ${p.stats[s]}`).join(', ')}>
        {[1, 2 / 3, 1 / 3].map((k) => (
          <polygon key={k} points={poly(() => R * k)} fill={k === 1 ? 'rgb(var(--paper))' : 'none'} stroke="rgb(var(--ink-4))" strokeWidth="1" />
        ))}
        {order.map((_, i) => {
          const [x, y] = pt(i, R);
          return <line key={i} x1={C} y1={C} x2={x} y2={y} stroke="rgb(var(--ink-4))" strokeWidth="1" />;
        })}
        <polygon points={poly((i) => Math.max(6, (Math.min(p.stats[order[i]], MAX) / MAX) * R))} fill="rgb(var(--leaf) / .35)" stroke="rgb(var(--leaf))" strokeWidth="3" strokeLinejoin="round" />
        {order.map((s, i) => {
          const [x, y] = pt(i, R + 30);
          return (
            <text key={s} x={x} y={y} textAnchor="middle" fill="rgb(var(--ink-2))" fontSize="12">
              <tspan x={x} dy="-2">
                {STAT_NAME[s]}
              </tspan>
              <tspan x={x} dy="18" fontSize="18" fontWeight="700" fill="rgb(var(--ink-1))">
                {p.stats[s]}
              </tspan>
            </text>
          );
        })}
      </svg>
      {!hideTotal && (
        <figcaption className="text-center text-sm text-ink-2">
          Total{COLON}<strong className="text-ink-1">{p.stats.reduce((a, b) => a + b, 0)}</strong>
        </figcaption>
      )}
    </figure>
  );
}
