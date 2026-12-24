import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../lib/audio';
import { recentCatch } from '../lib/capture';
import { playCry } from '../lib/cry';
import { L } from '../lib/i18n';
import { equipped } from '../lib/profile';
import { PokeImage } from './PokeImage';

/** Graine de capture : une cosse tressée d'herbe, fermée par une feuille dorée. */
export function SeedBall({ className = '', kind }: { className?: string; kind?: string }) {
  const [skin, a, b] = BALL_COLORS[kind ?? equipped('ball', 'grass')] ?? BALL_COLORS.grass;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <circle cx="50" cy="52" r="42" fill={a} />
      <path d="M50 10a42 42 0 0 1 42 42c-14-9-28 5-42-4S22 43 8 52A42 42 0 0 1 50 10z" fill={skin} />
      <path d="M8 52c14-9 28 5 42-4s28 13 42 4" fill="none" stroke={b} strokeWidth="5" strokeLinecap="round" />
      <path d="M28 24c8-6 18-9 28-8" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".55" />
      <path d="M50 36c10 4 12 15 0 26-12-11-10-22 0-26z" fill="#ffc83d" stroke={b} strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 42v14" stroke={b} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
/** Haut, bas, trait. */
export const BALL_COLORS: Record<string, [string, string, string]> = {
  grass: ['#4bb06a', '#e9dcae', '#1f5a3a'],
  berry: ['#e8546f', '#ffe3d6', '#7a1f3b'],
  tide: ['#3f9fdc', '#dcf3f5', '#174a78'],
  night: ['#5b4bb0', '#cfc4f2', '#241a55'],
  sunset: ['#ff9447', '#ffe7a8', '#8a3313'],
  crystal: ['#8fe3dc', '#f7e9ff', '#3f6f8f'],
};

type Phase = 'show' | 'throw' | 'absorb' | 'shake' | 'caught' | 'out';
const STEPS: [Phase, number][] = [['throw', 450], ['absorb', 950], ['shake', 1350], ['caught', 3000], ['out', 3500]];

/** Illustration de fin de partie : lancer, trois secousses, puis entrée dans l'album. Un clic passe l'animation. */
export function Capture({ id, name, won }: { id: string; name: string; won: boolean }) {
  const [prize] = useState(() => (won ? recentCatch(id) : null));
  const [phase, setPhase] = useState<Phase>(() => (prize && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'show' : 'out'));
  const timers = useRef<number[]>([]);
  const cheered = useRef(false);
  const shiny = !!prize?.shiny.includes(id);
  const fresh = !!prize?.fresh.includes(id);

  const cheer = () => {
    if (cheered.current) return;
    cheered.current = true;
    sfx.victory();
    timers.current.push(window.setTimeout(() => playCry(id).catch(() => {}), 1500));
  };
  useEffect(() => {
    if (!won || !prize) return;
    if (phase === 'out') {
      cheer();
      return;
    }
    const at = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));
    STEPS.forEach(([p, ms]) => at(ms, () => setPhase(p)));
    at(450, sfx.throwBall);
    at(960, sfx.absorb);
    [1500, 2000, 2500].forEach((t) => at(t, sfx.wobble));
    at(3000, () => {
      sfx.caught();
      cheer();
    });
    if (shiny) at(3500, sfx.shiny);
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      cheered.current = false;
    };
    // Une seule fois par prise.
  }, []);
  const skip = () => {
    if (phase === 'out') return;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setPhase('out');
    cheer();
  };

  const inside = phase === 'absorb' || phase === 'shake' || phase === 'caught';
  return (
    <div className="relative" onClick={skip} data-testid="capture" data-phase={phase}>
      <motion.div
        initial={{ scale: 0.6, rotate: -8, opacity: 1 }}
        animate={inside ? { scale: 0.02, rotate: 40, opacity: 0, y: 40 } : { scale: 1, rotate: 0, opacity: 1, y: 0 }}
        transition={inside ? { duration: 0.35, ease: 'easeIn' } : { type: 'spring', stiffness: 200, damping: 13 }}
      >
        <PokeImage id={id} alt={name} variant="art" shiny={shiny && phase === 'out'} eager className="mx-auto aspect-square w-full max-w-[260px]" />
      </motion.div>
      {phase !== 'show' && phase !== 'out' && (
        <motion.div
          className="pointer-events-none absolute left-1/2 top-1/2 -ml-11 -mt-11 h-[88px] w-[88px]"
          initial={{ x: -190, y: 120, rotate: -500, scale: 0.7 }}
          animate={phase === 'throw' ? { x: 0, y: [120, -120, 0], rotate: 0, scale: 1 } : phase === 'shake' ? { x: 0, y: 62, rotate: [0, -24, 20, 0, 0, 24, -20, 0, 0, -24, 20, 0], scale: 1 } : { x: 0, y: phase === 'caught' ? 62 : 0, rotate: 0, scale: phase === 'caught' ? [1, 1.16, 1] : 1 }}
          transition={{ duration: phase === 'throw' ? 0.5 : phase === 'shake' ? 1.6 : 0.35 }}
        >
          <SeedBall className="h-full w-full" />
        </motion.div>
      )}
      {phase === 'caught' &&
        [0, 1, 2, 3, 4, 5, 6].map((i) => (
          <motion.svg key={i} viewBox="0 0 24 24" className="pointer-events-none absolute left-1/2 top-1/2 -ml-3 mt-8 h-6 w-6" initial={{ x: 0, y: 0, scale: 0 }} animate={{ x: Math.cos((i / 7) * 6.28) * 90, y: Math.sin((i / 7) * 6.28) * 80, scale: [0, 1.2, 0] }} transition={{ duration: 0.6 }}>
            <path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffc83d" />
          </motion.svg>
        ))}
      {phase === 'out' && prize && (
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mx-auto mt-2 flex w-fit items-center gap-2 rounded-full bg-paper-3 px-4 py-1.5 text-center text-sm font-bold" data-testid="capture-note">
          {shiny ? (
            <>
              <Sparkles className="h-4 w-4 text-mid" /> {L('Il est chromatique !', 'It’s shiny!')}
            </>
          ) : fresh ? (
            L('Nouveau dans ton album', 'New in your album')
          ) : (
            L('Déjà dans ton album', 'Already in your album')
          )}
        </motion.p>
      )}
    </div>
  );
}
