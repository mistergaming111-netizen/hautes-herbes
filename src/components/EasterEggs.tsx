import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { artUrl } from '../data/pokemon';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
const RAIN = ['🫐', '🍓', '🍒', '🍃'];

/** Secrets : code Konami (pluie de baies) et « mew » tapé au clavier (visiteur qui traverse l'écran). */
export function EasterEggs() {
  const [rain, setRain] = useState(0);
  const [mew, setMew] = useState(0);
  useEffect(() => {
    let keys: string[] = [];
    let typed = '';
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /INPUT|TEXTAREA/.test(el.tagName)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      keys = [...keys, k].slice(-KONAMI.length);
      if (KONAMI.every((x, i) => keys[i] === x)) {
        keys = [];
        unlock('egg_konami');
        sfx.victory();
        setRain((r) => r + 1);
        window.setTimeout(() => setRain(0), 4500);
      }
      if (k.length !== 1) return;
      typed = (typed + k).slice(-3);
      if (typed === 'mew') {
        typed = '';
        unlock('egg_mew');
        sfx.correct();
        setMew((m) => m + 1);
        window.setTimeout(() => setMew(0), 6200);
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  return createPortal(
    <AnimatePresence>
      {rain > 0 && (
        <motion.div key={`rain-${rain}`} className="pointer-events-none fixed inset-0 z-[130] overflow-hidden" exit={{ opacity: 0 }} data-testid="egg-rain">
          {Array.from({ length: 40 }, (_, i) => (
            <motion.span
              key={i}
              className="absolute text-3xl"
              style={{ left: `${(i * 37) % 100}%` }}
              initial={{ y: -60, rotate: 0 }}
              animate={{ y: '110vh', rotate: 300 }}
              transition={{ duration: 2.2 + (i % 5) * 0.35, delay: (i % 9) * 0.12, ease: 'easeIn' }}
            >
              {RAIN[i % RAIN.length]}
            </motion.span>
          ))}
        </motion.div>
      )}
      {mew > 0 && (
        <motion.div key={`mew-${mew}`} className="pointer-events-none fixed top-1/3 z-[130] h-44 w-44" initial={{ x: '-20vw' }} animate={{ x: '110vw' }} transition={{ duration: 6, ease: 'linear' }} data-testid="egg-mew">
          <motion.img src={artUrl('151')} alt="" className="h-full w-full" animate={{ y: [0, -50, 0], rotate: [-8, 8, -8] }} transition={{ duration: 2, repeat: Infinity }} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
