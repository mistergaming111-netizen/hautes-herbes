import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { sfx } from '../lib/audio';
import type { ChestReward } from '../lib/eggs';
import { L, locale } from '../lib/i18n';
import { useProfile } from '../lib/profile';
import { Avatar } from './Avatar';
import { Berry } from './Berry';
import { SeedBall } from './Capture';
import { TrailBit } from './Companion';
import { burstColors, Confetti, drawBit } from './Confetti';

export interface Shell { base: string; spots: string }
export const MYSTERY: Shell = { base: '#fff6dc', spots: '#6cc36a' };
export const GOLDEN: Shell = { base: '#ffd34d', spots: '#fff3b8' };
const CRACK = 'M12 62l14-9 10 11 13-12 12 12 11-10 16 9';
/** Fissures ajoutées à chaque coup. */
const LINES = ['M36 64l13-12 12 12M49 52l-4-12 7-8', 'M26 53l10 11 13-12 12 12 11-10M61 64l3 12-7 8M49 52l-4-12 7-8', 'M12 62l14-9 10 11 13-12 12 12 11-10 16 9M61 64l3 12-7 8 4 9M49 52l-4-12 7-8-4-9M26 53l-3-12M72 54l5-13-6-7'];

function Half({ shell, part }: { shell: Shell; part?: 'top' | 'bot' }) {
  return (
    <g clipPath={part && `url(#hatch-${part})`}>
      <path d="M50 6c22 0 38 34 38 60a38 38 0 0 1-76 0C12 40 28 6 50 6z" fill={shell.base} />
      <g fill={shell.spots}><circle cx="34" cy="38" r="9" /><circle cx="66" cy="30" r="6" /><circle cx="70" cy="72" r="11" /><circle cx="30" cy="80" r="7" /><circle cx="50" cy="56" r="5" /></g>
      <path d="M50 104a38 38 0 0 0 38-38c0-6-1-13-3-20 0 28-14 44-52 53 5 3 11 5 17 5z" fill="#10302a" opacity=".12" />
      <path d="M32 28c4-8 9-12 15-13" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".9" />
    </g>
  );
}

/** Éclosion en plein écran : l'œuf tombe, se fissure en trois coups, éclate et révèle ce qu'il cache. */
export function EggHatch({ shell, rare, children, onReveal, onClose, again }: { shell: Shell; rare?: boolean; children: ReactNode; onReveal?: () => void; onClose: () => void; again?: () => void }) {
  const [hits, setHits] = useState(0);
  const [open, setOpen] = useState(false);
  const reveal = useRef(onReveal);
  reveal.current = onReveal;
  const box = useRef<HTMLDivElement>(null);
  const hit = () => { if (!open) setHits((h) => Math.min(3, h + 1)); };
  // L'œuf avance tout seul ; le toucher va plus vite.
  useEffect(() => { if (open) return; const t = window.setTimeout(() => (hits < 3 ? setHits(hits + 1) : setOpen(true)), hits === 0 ? 1100 : hits < 3 ? 850 : 480); return () => window.clearTimeout(t); }, [hits, open]);
  useEffect(() => { if (!hits) return; sfx.wobble(); if (hits === 3) sfx.absorb(); }, [hits]);
  useEffect(() => { if (open) { sfx.caught(); sfx.victory(); reveal.current?.(); } else box.current?.focus(); }, [open]);
  useEffect(() => { const on = (e: KeyboardEvent) => { if (open ? e.key === 'Escape' : e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (open) onClose(); else hit(); } }; window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); });
  return createPortal(
    <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={L('Éclosion', 'Hatching')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[110] flex flex-col items-center justify-center overflow-hidden bg-[#0b2f26]/90 p-4 outline-none" onClick={hit} data-testid="hatch" data-hits={hits} data-open={open}>
      {open && <Confetti fire />}
      <motion.svg viewBox="-200 -200 400 400" className="pointer-events-none absolute left-1/2 top-1/2 h-[2600px] w-[2600px]" style={{ x: '-50%', y: '-55%' }} initial={{ opacity: 0, rotate: 0, scale: 0.4 }} animate={{ opacity: open ? 0.55 : hits * 0.09, rotate: 360, scale: open ? 1 : 0.4 + hits * 0.12 }} transition={{ rotate: { duration: 40, repeat: Infinity, ease: 'linear' }, default: { duration: 0.5 } }} aria-hidden>
        {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0L-26-200H26z" fill={rare ? '#ffd451' : '#bfeec4'} opacity={i % 2 ? 0.35 : 0.7} transform={`rotate(${i * 30})`} />)}
      </motion.svg>
      <div className="relative h-72 w-72">
        <motion.div className="absolute inset-x-4 bottom-1 h-8 rounded-[50%] bg-black/30" animate={{ opacity: open ? 0 : 1 }} />
        <motion.div className="absolute inset-0" initial={{ y: -420, scaleY: 1 }} animate={{ y: 0, scaleY: [1.08, 0.86, 1.04, 1] }} transition={{ y: { type: 'spring', stiffness: 190, damping: 17 }, scaleY: { duration: 0.75, delay: 0.22 } }} style={{ originY: 1 }}>
          <motion.svg key={hits} viewBox="0 0 100 112" className={`h-full w-full overflow-visible ${open ? '' : 'cursor-pointer'}`} initial={{ rotate: 0 }} animate={hits && !open ? { rotate: [0, -9 - hits * 3, 9 + hits * 3, -7, 6, 0], scale: [1, 1 + hits * 0.03, 1] } : { rotate: 0 }} transition={{ duration: 0.5 }} style={{ originY: 1 }} aria-hidden>
            <defs><clipPath id="hatch-top"><path d={`${CRACK}V-4H8z`} /></clipPath><clipPath id="hatch-bot"><path d={`${CRACK}V112H8z`} /></clipPath></defs>
            <motion.g animate={open ? { y: 90, opacity: 0, x: 14, rotate: 14 } : { y: 0, opacity: 1 }} transition={{ duration: 0.7, ease: 'easeIn' }}><Half shell={shell} part="bot" /></motion.g>
            <motion.g animate={open ? { y: -120, x: -46, rotate: -70, opacity: 0 } : { y: 0, opacity: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }}><Half shell={shell} part="top" /></motion.g>
            {!open && <Half shell={shell} />}
            {!open && hits > 0 && <g fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={LINES[hits - 1]} stroke="#10302a" strokeWidth={1.6 + hits * 0.6} />{hits > 1 && <path d={LINES[hits - 1]} stroke="#fff6c9" strokeWidth={hits * 0.45} />}</g>}
          </motion.svg>
        </motion.div>
        {open && <motion.span className="pointer-events-none absolute left-1/2 top-1/2 -ml-24 -mt-24 h-48 w-48 rounded-full bg-white" initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 5, opacity: 0 }} transition={{ duration: 0.55 }} />}
        {open && Array.from({ length: 10 }, (_, i) => <motion.svg key={i} viewBox="0 0 20 20" className="pointer-events-none absolute left-1/2 top-1/2 -ml-3 h-7 w-7" initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }} animate={{ x: Math.cos(i * 0.63) * (170 + (i % 3) * 40), y: [0, Math.sin(i * 0.63) * 150 - 60, 380], rotate: 300, opacity: [1, 1, 0] }} transition={{ duration: 1.3, ease: 'easeOut' }}><path d={i % 2 ? 'M3 4l13 3-5 11z' : 'M2 10l10-7 5 12z'} fill={i % 3 ? shell.base : shell.spots} stroke="#10302a22" /></motion.svg>)}
        <AnimatePresence>{open && <motion.div className="absolute inset-0 flex items-center justify-center" initial={{ scale: 0, y: 60, rotate: -14 }} animate={{ scale: 1, y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 210, damping: 12, delay: 0.12 }}>{Array.isArray(children) ? children[0] : children}</motion.div>}</AnimatePresence>
      </div>
      <div className="relative mt-6 min-h-[150px] text-center text-white" aria-live="polite">
        {open ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
            {Array.isArray(children) && children[1]}
            <div className="mt-5 flex flex-wrap justify-center gap-3">{again && <button className="hh-btn" onClick={(e) => (e.stopPropagation(), again())} data-testid="hatch-again">{L('Encore un', 'One more')}</button>}<button className="hh-btn hh-btn-magic" onClick={(e) => (e.stopPropagation(), onClose())} data-testid="hatch-close">{L('Super !', 'Great!')}</button></div>
          </motion.div>
        ) : <p className="font-display text-xl font-bold">{L('Tapote l’œuf !', 'Tap the egg!')}</p>}
      </div>
    </motion.div>,
    document.body,
  );
}

/** Aperçu immobile d'une envolée. */
export function BurstPreview({ kind }: { kind: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, 260, 128);
    const colors = burstColors(kind);
    for (let i = 0; i < 22; i++) {
      const a = (i * 2.4) % 6.283;
      const r = 14 + i * 4.6;
      g.save();
      g.translate(130 + Math.cos(a) * r * 1.15, 64 + Math.sin(a) * r * 0.55);
      g.rotate(i);
      drawBit(g, kind, 6 + (i % 4) * 2, colors[i % colors.length]);
      g.restore();
    }
  }, [kind]);
  return <canvas ref={ref} width={260} height={128} className="h-32 w-full rounded-[18px] bg-paper-tint object-contain" aria-hidden />;
}

/** Ce que l'œuf cachait, dessiné en grand. */
function RewardArt({ r }: { r: ChestReward }) {
  const { profile } = useProfile();
  if (r.kind === 'berries') return <div className="relative h-52 w-60">{[[70, 78, 0], [12, 92, -14], [132, 92, 12], [42, 24, -8], [102, 24, 9]].map(([x, y, a], i) => <span key={i} className="absolute" style={{ left: x, top: y, transform: `rotate(${a}deg)` }}><Berry className="h-24 w-24" /></span>)}</div>;
  const id = r.item.id.split(':')[1];
  if (r.item.kind === 'border') return <Avatar profile={{ ...profile, border: r.item.id }} size={190} />;
  if (r.item.kind === 'ball') return <SeedBall kind={id} className="h-52 w-52" />;
  if (r.item.kind === 'burst') return <div className="w-72"><BurstPreview kind={id} /></div>;
  if (r.item.kind === 'trail') return <div className="flex items-center gap-2 rounded-3xl bg-paper-3 p-6"><TrailBit kind={id} className="h-12 w-12" /><TrailBit kind={id} className="h-16 w-16" /><TrailBit kind={id} className="h-20 w-20" /></div>;
  return <p className="hh-panel -rotate-2 px-7 py-6 text-center font-display text-3xl font-extrabold">{r.item.name}</p>;
}
export function RewardHatch({ reward, shell, onClose, again }: { reward: ChestReward; shell: Shell; onClose: () => void; again?: () => void }) {
  return (
    <EggHatch shell={shell} rare={reward.kind === 'cosmetic' || reward.amount >= 750} onClose={onClose} again={again}>
      <RewardArt r={reward} />
      <div data-testid="egg-reward"><p className="text-lg">{reward.label}</p><p className="font-display text-4xl font-extrabold text-[#ffd451]">{reward.kind === 'berries' ? `+${reward.amount.toLocaleString(locale())}` : reward.item.name}</p></div>
    </EggHatch>
  );
}
