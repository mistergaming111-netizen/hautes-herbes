import { AnimatePresence, motion } from 'framer-motion';
import { Frown, Heart, Moon, Music, Umbrella, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { spriteUrl } from '../data/pokemon';
import { addFriendship, useCompanion } from '../lib/companion';
import { playCry } from '../lib/cry';
import { isMusicOn } from '../lib/music';
import { equipped } from '../lib/profile';
import type { Sky } from '../lib/sky';

type Emote = 'heart' | 'sad' | 'music' | 'sleep' | 'rain';
const ICONS: Record<Emote, LucideIcon> = { heart: Heart, sad: Frown, music: Music, sleep: Moon, rain: Umbrella };
const SIZE = 92;

/** Petite trace laissée derrière le compagnon (choisie en boutique). */
export function TrailBit({ kind, className = 'h-5 w-5' }: { kind: string; className?: string }) {
  const art: Record<string, JSX.Element> = {
    leaf: <path d="M3 20C4 8 12 3 21 3 21 13 15 21 3 20z" fill="#5cb95f" stroke="#2f7f3f" strokeWidth="1.5" />,
    spark: <path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffd23f" stroke="#c98510" strokeWidth="1.2" />,
    heart: <path d="M12 21C2 14 1 9 3 6s7-3 9 1c2-4 7-4 9-1s1 8-9 15z" fill="#ef5f86" stroke="#a82b52" strokeWidth="1.2" />,
    note: <path d="M9 3l11-2v14a4 3.4 0 1 1-3-3V7L12 8v11a4 3.4 0 1 1-3-3z" fill="#8a7be8" stroke="#4b3fa0" strokeWidth="1.2" />,
  };
  return <svg viewBox="0 0 24 24" className={className} aria-hidden>{art[kind]}</svg>;
}

/** Pokémon compagnon : il marche dans l'herbe, derrière le contenu, et réagit aux parties. */
export function Companion({ sky }: { sky: Sky }) {
  const mate = useCompanion();
  const [x, setX] = useState(() => 0.15 + Math.random() * 0.7);
  const [dir, setDir] = useState(1);
  const [walk, setWalk] = useState(0);
  const [emote, setEmote] = useState<Emote | null>(null);
  const [jump, setJump] = useState(0);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pos = useRef(x);
  const emoteTimer = useRef<number>();
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const show = (e: Emote, ms = 2600) => {
    window.clearTimeout(emoteTimer.current);
    setEmote(e);
    emoteTimer.current = window.setTimeout(() => setEmote(null), ms);
  };
  useEffect(() => setFailed(false), [mate?.id]);

  // Promenade : il choisit un endroit, y va, puis se repose un peu.
  useEffect(() => {
    if (!mate || still) return;
    let t = 0;
    const act = () => {
      if (Math.random() < 0.6) {
        const to = 0.04 + Math.random() * 0.88;
        const secs = Math.max(1.6, (Math.abs(to - pos.current) * window.innerWidth) / 85);
        setDir(to > pos.current ? 1 : -1);
        pos.current = to;
        setWalk(secs);
        setX(to);
        t = window.setTimeout(act, secs * 1000 + 800);
      } else {
        setWalk(0);
        if (isMusicOn()) show('music');
        else if (sky.weather === 'rain') show('rain');
        else if (sky.mood === 'nuit') show('sleep', 4000);
        t = window.setTimeout(act, 3500 + Math.random() * 4500);
      }
    };
    t = window.setTimeout(act, 1500);
    return () => window.clearTimeout(t);
  }, [mate?.id, still, sky.mood, sky.weather]);

  useEffect(() => {
    if (!mate) return;
    const result = (e: Event) => {
      const won = (e as CustomEvent<{ won: boolean }>).detail.won;
      show(won ? 'heart' : 'sad', 3200);
      if (won) setJump((j) => j + 1);
      addFriendship(won ? 2 : 1);
    };
    // Il est derrière la page : on détecte la caresse à partir de la position du clic.
    const pet = (e: PointerEvent) => {
      const r = box.current?.getBoundingClientRect();
      const el = e.target as HTMLElement;
      if (!r || el.closest('button,a,input,select,[role=dialog],.hh-panel')) return;
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      show('heart');
      setJump((j) => j + 1);
      addFriendship(1);
      playCry(mate.id).catch(() => {});
    };
    window.addEventListener('hh:result', result);
    window.addEventListener('pointerdown', pet);
    return () => {
      window.removeEventListener('hh:result', result);
      window.removeEventListener('pointerdown', pet);
    };
  }, [mate?.id]);
  useEffect(() => () => window.clearTimeout(emoteTimer.current), []);

  if (!mate || failed) return null;
  const Icon = emote && ICONS[emote];
  const trail = equipped('trail', 'none');
  return (
    <div
      ref={box}
      className="absolute bottom-6"
      style={{ width: SIZE, height: SIZE, left: `calc(${x * 100}% - ${SIZE / 2}px)`, transition: `left ${walk}s linear` }}
      data-testid="companion"
    >
      <AnimatePresence>
        {Icon && (
          <motion.span key={emote} initial={{ opacity: 0, y: 8, scale: 0.6 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} className="absolute -top-8 left-1/2 -ml-5 flex h-10 w-10 items-center justify-center rounded-full bg-paper-3 text-ink-1 shadow-gold">
            <Icon className={`h-5 w-5 ${emote === 'heart' ? 'fill-ko text-ko' : ''}`} />
          </motion.span>
        )}
      </AnimatePresence>
      {walk > 0 && !still && trail !== 'none' && Array.from({ length: 5 }, (_, i) => (
        <span key={`${x}-${i}`} className="hh-trail absolute bottom-1" style={{ left: dir > 0 ? 8 + i * 5 : SIZE - 28 - i * 5, animationDelay: `${i * 0.24}s`, animationIterationCount: Math.ceil(walk / 1.2), '--dx': `${-dir * 46}px` } as React.CSSProperties}>
          <TrailBit kind={trail} />
        </span>
      ))}
      <motion.div key={jump} className="h-full w-full" animate={jump ? { y: [0, -34, 0, -16, 0] } : undefined} transition={{ duration: 0.8 }}>
        <div className={`h-full w-full ${walk && !still ? 'hh-trot' : ''}`} style={{ animationIterationCount: walk ? Math.ceil(walk / 0.42) : undefined }} key={x}>
          <img src={spriteUrl(mate.id, mate.shiny)} alt="" onError={() => setFailed(true)} className="pixelated h-full w-full object-contain" style={{ transform: `scaleX(${-dir})` }} draggable={false} />
        </div>
      </motion.div>
    </div>
  );
}
