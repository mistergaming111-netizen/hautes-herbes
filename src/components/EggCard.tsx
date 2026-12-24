import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useEffect, useState } from 'react';
import { sfx } from '../lib/audio';
import { chestsAvailable, openChest, type ChestReward } from '../lib/eggs';
import { L, COLON } from '../lib/i18n';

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
  const [reward, setReward] = useState<ChestReward | null>(null);
  const [busy, setBusy] = useState(false);
  const controls = useAnimationControls();

  const hatch = async () => {
    if (busy || !count) return;
    setBusy(true);
    setReward(null);
    sfx.tick();
    await controls.start({ rotate: [0, -8, 8, -10, 10, -12, 12, 0], transition: { duration: 1 } });
    setReward(openChest());
    sfx.victory();
    setBusy(false);
  };

  return (
    <div className="hh-panel flex h-full items-center gap-5 p-5" data-testid="egg-card">
      <motion.button animate={controls} onClick={hatch} disabled={!count || busy} style={{ originY: 1 }} className="h-32 w-28 shrink-0 disabled:cursor-default" aria-label={L('Faire éclore l’œuf', 'Hatch the egg')} data-testid="egg-open">
        <EggSvg open={!!reward} dim={!count && !reward} />
      </motion.button>
      <div className="min-w-0">
        <h3 className="hh-title text-2xl">{L('Œuf mystère', 'Mystery egg')}</h3>
        <AnimatePresence mode="wait">
          {reward ? (
            <motion.p key="r" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-1" data-testid="egg-reward">
              {reward.label}{COLON}<strong className="font-display text-xl text-leaf">{reward.kind === 'berries' ? `+${reward.amount}` : reward.item.name}</strong>
            </motion.p>
          ) : (
            <motion.p key="h" className="mt-1 text-sm text-ink-2">
              {count
                ? L(`${count} à faire éclore. Touche l’œuf pour voir ce qu’il cache.`, `${count} ready to hatch. Tap the egg to see what’s inside.`)
                : L('Prochain œuf demain. Termine 5 défis du jour ou le défi de la semaine pour en gagner un autre.', 'Next egg tomorrow. Finish 5 daily challenges or the weekly one to earn another.')}
            </motion.p>
          )}
        </AnimatePresence>
        {reward && count > 0 && (
          <button className="hh-btn-ghost mt-3" onClick={hatch}>
            {L('Encore un', 'One more')}
          </button>
        )}
      </div>
    </div>
  );
}
