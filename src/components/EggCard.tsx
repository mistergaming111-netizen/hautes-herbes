import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { chestsAvailable, openChest, type ChestReward } from '../lib/eggs';
import { L } from '../lib/i18n';
import { MYSTERY, RewardHatch } from './EggHatch';

function useEggs() {
  const [n, setN] = useState(chestsAvailable);
  useEffect(() => {
    const on = () => setN(chestsAvailable());
    window.addEventListener('hh:chests', on);
    window.addEventListener('focus', on);
    return () => {
      window.removeEventListener('hh:chests', on);
      window.removeEventListener('focus', on);
    };
  }, []);
  return n;
}

const CRACK = 'M14 62l12-9 10 11 13-12 12 12 11-10 14 9';

function EggSvg({ open, dim }: { open: boolean; dim: boolean }) {
  const shell = 'M50 6c22 0 38 34 38 60a38 38 0 0 1-76 0C12 40 28 6 50 6z';
  const art = (
    <>
      <path d={shell} fill="#fff6dc" />
      <g fill="rgb(var(--leaf-light))">
        <circle cx="34" cy="38" r="9" />
        <circle cx="66" cy="30" r="6" />
        <circle cx="70" cy="72" r="11" />
        <circle cx="30" cy="80" r="7" />
        <circle cx="50" cy="56" r="5" />
      </g>
      <path d="M50 104a38 38 0 0 0 38-38c0-6-1-13-3-20 0 28-14 44-52 53 5 3 11 5 17 5z" fill="#10302a" opacity=".08" />
    </>
  );
  return (
    <svg viewBox="0 0 100 112" className={`h-full w-full overflow-visible ${dim ? 'opacity-50' : ''}`} aria-hidden>
      <defs>
        <clipPath id="egg-top">
          <path d={`${CRACK}V0H12z`} />
        </clipPath>
        <clipPath id="egg-bot">
          <path d={`${CRACK}V112H12z`} />
        </clipPath>
      </defs>
      <ellipse cx="50" cy="105" rx="34" ry="6" fill="#10302a" opacity=".12" />
      <g clipPath="url(#egg-bot)">{art}</g>
      <motion.g animate={open ? { y: -34, rotate: -24, x: -18 } : { y: 0, rotate: 0, x: 0 }} transition={{ type: 'spring', stiffness: 180, damping: 12 }}>
        <g clipPath="url(#egg-top)">{art}</g>
      </motion.g>
    </svg>
  );
}

/** Œuf mystère : un gratuit par jour, d'autres à gagner en jouant. */
export function EggCard() {
  const count = useEggs();
  const [reward, setReward] = useState<{ r: ChestReward; k: number } | null>(null);
  const hatch = () => {
    const r = openChest();
    if (r) setReward({ r, k: Date.now() });
  };
  return (
    <div className="hh-panel flex h-full items-center gap-5 p-5" data-testid="egg-card">
      <motion.button animate={count ? { rotate: [0, -6, 6, -4, 4, 0] } : { rotate: 0 }} transition={count ? { duration: 0.7, repeat: Infinity, repeatDelay: 2.4 } : {}} onClick={hatch} disabled={!count} style={{ originY: 1 }} className="h-32 w-28 shrink-0 disabled:cursor-default" aria-label={L('Faire éclore l’œuf', 'Hatch the egg')} data-testid="egg-open">
        <EggSvg open={false} dim={!count} />
      </motion.button>
      <div className="min-w-0">
        <h3 className="hh-title text-2xl">{L('Œuf mystère', 'Mystery egg')}</h3>
        <p className="mt-1 text-sm text-ink-2">
          {count
            ? L(`${count} à faire éclore. Touche l’œuf pour voir ce qu’il cache.`, `${count} ready to hatch. Tap the egg to see what’s inside.`)
            : L('Prochain œuf demain. Termine 5 défis du jour ou le défi de la semaine pour en gagner un autre.', 'Next egg tomorrow. Finish 5 daily challenges or the weekly one to earn another.')}
        </p>
      </div>
      {reward && <RewardHatch key={reward.k} reward={reward.r} shell={MYSTERY} onClose={() => setReward(null)} again={count ? hatch : undefined} />}
    </div>
  );
}
