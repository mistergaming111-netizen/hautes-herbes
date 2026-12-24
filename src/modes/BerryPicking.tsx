import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Berry } from '../components/Berry';
import { ModeShell } from '../components/ModeShell';
import type { ModeMeta } from '../data/modes';
import { sfx } from '../lib/audio';
import { endPicking, paidRunsLeft, pickBest } from '../lib/farm';
import { L } from '../lib/i18n';
import { setMusicTension } from '../lib/music';

const SECONDS = 45;
const W = 720;
const H = 480;
type Kind = 'berry' | 'gold' | 'stone';
interface Drop {
  x: number;
  y: number;
  v: number;
  r: number;
  kind: Kind;
  c: [string, string];
}
const REDS: [string, string][] = [['#e8546f', '#8d1b3b'], ['#5aa9e6', '#2a5f9c'], ['#9b86e8', '#5540a8'], ['#6cc36a', '#2f7f3f']];

/** Attraper les baies qui tombent. Ce qui est ramassé se dépense à la boutique. */
export function BerryPicking({ meta }: { meta: ModeMeta }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'intro' | 'play' | 'over'>('intro');
  const [hud, setHud] = useState({ score: 0, left: SECONDS });
  const [end, setEnd] = useState({ count: 0, paid: 0, record: false });

  useEffect(() => {
    if (phase !== 'play') return;
    const c = cv.current!;
    const g = c.getContext('2d')!;
    let x = W / 2;
    let goal = W / 2;
    let score = 0;
    let time = 0;
    let wait = 0;
    let raf = 0;
    let last = performance.now();
    let shown = -1;
    let hurt = 0;
    const keys = new Set<string>();
    const drops: Drop[] = [];
    const pops: { x: number; y: number; t: number; s: string; c: string }[] = [];
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      goal = ((e.clientX - r.left) / r.width) * W;
    };
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        keys.add(e.key);
      }
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key);
    const frame = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      time += dt;
      wait -= dt;
      hurt = Math.max(0, hurt - dt * 3);
      const k = time / SECONDS;
      if (wait <= 0 && time < SECONDS - 1) {
        wait = 0.62 - k * 0.34;
        const roll = Math.random();
        const kind: Kind = roll < 0.07 ? 'gold' : roll < 0.2 + k * 0.1 ? 'stone' : 'berry';
        drops.push({ x: 40 + Math.random() * (W - 80), y: -20, v: 150 + k * 170 + Math.random() * 70, r: kind === 'gold' ? 17 : 14, kind, c: REDS[Math.floor(Math.random() * 4)] });
      }
      if (keys.has('ArrowLeft')) goal = Math.max(40, x - 620 * dt * 3);
      if (keys.has('ArrowRight')) goal = Math.min(W - 40, x + 620 * dt * 3);
      x += (goal - x) * Math.min(1, dt * 14);
      x = Math.max(44, Math.min(W - 44, x));
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += d.v * dt;
        if (d.y > H - 74 && d.y < H - 34 && Math.abs(d.x - x) < 54) {
          const n = d.kind === 'gold' ? 5 : d.kind === 'stone' ? -4 : 1;
          score = Math.max(0, score + n);
          pops.push({ x: d.x, y: H - 86, t: 0, s: n > 0 ? `+${n}` : `${n}`, c: n > 0 ? '#16633a' : '#be263e' });
          if (d.kind === 'stone') {
            sfx.wrong();
            hurt = 1;
          } else if (d.kind === 'gold') sfx.correct();
          else sfx.tick();
          drops.splice(i, 1);
        } else if (d.y > H + 30) drops.splice(i, 1);
      }
      // Décor
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#bfe6f3');
      sky.addColorStop(1, '#eefaf0');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#3f9a55';
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.arc(i * 92 - 6, -6, 58 + (i % 3) * 9, 0, 6.29);
        g.fill();
      }
      g.fillStyle = '#86cf92';
      g.fillRect(0, H - 34, W, 34);
      g.fillStyle = '#4bab68';
      for (let i = 0; i < 48; i++) {
        g.beginPath();
        g.moveTo(i * 15.5 - 5, H - 26);
        g.lineTo(i * 15.5 + 2 + Math.sin(time * 2 + i) * 3, H - 48 - (i % 4) * 4);
        g.lineTo(i * 15.5 + 7, H - 26);
        g.fill();
      }
      for (const d of drops) {
        if (d.kind === 'stone') {
          g.fillStyle = '#7d868c';
          g.beginPath();
          g.moveTo(d.x - 16, d.y + 8);
          g.lineTo(d.x - 9, d.y - 11);
          g.lineTo(d.x + 8, d.y - 13);
          g.lineTo(d.x + 17, d.y + 3);
          g.lineTo(d.x + 9, d.y + 13);
          g.closePath();
          g.fill();
          continue;
        }
        const [a, b] = d.kind === 'gold' ? ['#ffcf3a', '#b3780a'] : d.c;
        g.strokeStyle = '#2c6e3e';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(d.x, d.y - d.r);
        g.quadraticCurveTo(d.x + 3, d.y - d.r - 8, d.x + 9, d.y - d.r - 9);
        g.stroke();
        g.fillStyle = a;
        g.strokeStyle = b;
        g.beginPath();
        g.arc(d.x, d.y, d.r, 0, 6.29);
        g.fill();
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,.85)';
        g.beginPath();
        g.arc(d.x - d.r * 0.35, d.y - d.r * 0.35, d.r * 0.24, 0, 6.29);
        g.fill();
      }
      // Panier
      g.save();
      g.translate(x + Math.sin(time * 60) * 5 * hurt, H - 40);
      g.strokeStyle = '#8a5a2b';
      g.lineWidth = 7;
      g.beginPath();
      g.arc(0, -16, 40, 3.3, 6.12);
      g.stroke();
      g.fillStyle = hurt > 0 ? '#d98a62' : '#d9a25a';
      g.beginPath();
      g.moveTo(-54, -24);
      g.lineTo(54, -24);
      g.lineTo(42, 24);
      g.lineTo(-42, 24);
      g.closePath();
      g.fill();
      g.strokeStyle = '#a86f33';
      g.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(i * 20, -20);
        g.lineTo(i * 16, 22);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(-50, -4);
      g.lineTo(50, -4);
      g.stroke();
      g.fillStyle = '#8a5a2b';
      g.fillRect(-58, -29, 116, 10);
      g.restore();
      g.font = '800 30px "Bricolage Grotesque", sans-serif';
      g.textAlign = 'center';
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i];
        p.t += dt;
        g.globalAlpha = Math.max(0, 1 - p.t);
        g.fillStyle = p.c;
        g.fillText(p.s, p.x, p.y - p.t * 60);
        g.globalAlpha = 1;
        if (p.t > 1) pops.splice(i, 1);
      }
      const left = Math.max(0, SECONDS - time);
      setMusicTension(left < 10 ? 1 - left / 10 : 0);
      if (Math.ceil(left) * 1000 + score !== shown) {
        shown = Math.ceil(left) * 1000 + score;
        setHud({ score, left: Math.ceil(left) });
      }
      if (left <= 0) {
        const record = score > pickBest();
        setEnd({ count: score, paid: endPicking(score), record });
        sfx.victory();
        return setPhase('over');
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerdown', move);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      cancelAnimationFrame(raf);
      setMusicTension(0);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [phase]);

  const start = () => {
    sfx.click();
    setHud({ score: 0, left: SECONDS });
    setPhase('play');
  };
  const runs = paidRunsLeft();
  return (
    <ModeShell meta={meta}>
      <div className="hh-panel mx-auto max-w-3xl p-3 pb-5 sm:p-4 sm:pb-6">
        <div className="mb-3 flex items-center justify-between px-2 font-display text-2xl font-extrabold tabular-nums">
          <span className="flex items-center gap-2" data-testid="pick-score"><Berry className="h-7 w-7" /> {hud.score}</span>
          <span className={hud.left <= 10 && phase === 'play' ? 'text-ko' : ''}>{hud.left} s</span>
        </div>
        <div className="relative overflow-hidden rounded-[18px] bg-[#dff3ea]" style={{ aspectRatio: `${W}/${H}` }}>
          <canvas ref={cv} width={W} height={H} className="h-full w-full touch-none" data-testid="pick-canvas" />
          {phase !== 'play' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-paper-3/90 p-4 text-center" data-testid={`pick-${phase}`}>
              {phase === 'over' ? (
                <>
                  <p className="hh-title text-4xl sm:text-6xl">{L(`${end.count} baies`, `${end.count} berries`)}</p>
                  <p className="text-ink-2">
                    {end.record && <strong className="text-leaf">{L('Nouveau record ! ', 'New record! ')}</strong>}
                    {L(`${end.paid} baies ajoutées à ta réserve.`, `${end.paid} berries added to your stash.`)}
                  </p>
                </>
              ) : (
                <p className="hh-title text-3xl sm:text-5xl">{L('Prêt à cueillir ?', 'Ready to pick?')}</p>
              )}
              <button className="hh-btn hh-btn-magic !px-8" onClick={start} data-testid="pick-start"><Play className="h-5 w-5 fill-current" /> {phase === 'over' ? L('Encore', 'Again') : L('C’est parti', 'Let’s go')}</button>
              <p className="text-sm text-ink-2">{runs ? L(`Encore ${runs} à plein tarif aujourd’hui. Record : ${pickBest()}.`, `${runs} full-rate runs left today. Best: ${pickBest()}.`) : L(`Plein tarif épuisé : un quart des baies jusqu’à demain. Record : ${pickBest()}.`, `Full rate used up: a quarter of the berries until tomorrow. Best: ${pickBest()}.`)}</p>
            </div>
          )}
        </div>
      </div>
    </ModeShell>
  );
}
