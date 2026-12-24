import { motion } from 'framer-motion';
import { Heart, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { artUrl, POKE_BY_ID } from '../data/pokemon';
import { zoneBy } from '../data/zones';
import { sfx } from '../lib/audio';
import { box } from '../lib/box';
import { playCry } from '../lib/cry';
import { foundSet } from '../lib/found';
import { L } from '../lib/i18n';
import { useProfile } from '../lib/profile';
import { useStore } from '../lib/store';
import { bag, buyPods, CALM, dismiss, ease, pending, PODS, soothe, throwPod, type Pod, type Wild } from '../lib/wild';
import { SeedBall } from './Capture';
import { Modal } from './Modal';
import { PokeImage } from './PokeImage';
import { Scene } from './Scene';
import { TypeBadge } from './TypeBadge';

const AIM = [L('À côté', 'Off target'), L('Bien visé', 'Good'), L('Super', 'Great'), L('Parfait', 'Perfect')];
/** Fenêtre de rencontre, ouverte depuis une île ou après une partie. */
export function EncounterModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useStore();
  const now = pending();
  const [w, setW] = useState<Wild | null>(null);
  useEffect(() => { if (open && now) setW(now); }, [open]);
  return <Modal open={open && !!w} onClose={onClose} title={L('Rencontre', 'Encounter')} wide>{w && <Encounter key={`${w.id}${w.lvl}${w.zone}`} first={w} onClose={onClose} />}</Modal>;
}
/** L'anneau se referme sur le Pokémon : plus il est petit au lancer, meilleures sont les chances. */
function Encounter({ first, onClose }: { first: Wild; onClose: () => void }) {
  useStore();
  const { berries } = useProfile();
  const p = POKE_BY_ID[first.id];
  const live = pending();
  const [pod, setPod] = useState<Pod>('plain');
  const [phase, setPhase] = useState<'aim' | 'fly' | 'shake' | 'caught' | 'out' | 'gone'>('aim');
  const [ring, setRing] = useState(1);
  const [say, setSay] = useState('');
  const t0 = useRef(performance.now());
  const timers = useRef<number[]>([]);
  const [fresh] = useState(() => !foundSet().has(first.id));
  const period = 1100 + ease(first.id) * 1300;
  const pods = bag();
  useEffect(() => { playCry(first.id).catch(() => {}); if (first.shiny) sfx.shiny(); return () => timers.current.forEach((t) => window.clearTimeout(t)); }, []);
  useEffect(() => {
    if (phase !== 'aim') return;
    let f = 0;
    const loop = () => { setRing(1 - (((performance.now() - t0.current) % period) / period) * 0.95); f = requestAnimationFrame(loop); };
    f = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(f);
  }, [phase, period]);
  const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
  const launch = () => {
    if (phase !== 'aim' || pods[pod] < 1) return;
    const grade = ring > 0.72 ? 0 : ring > 0.42 ? 1 : ring > 0.2 ? 2 : 3;
    setSay(AIM[grade]);
    setPhase('fly');
    sfx.throwBall();
    const r = throwPod(pod, [0, 0.35, 0.7, 1][grade]);
    at(480, () => (sfx.absorb(), setPhase('shake')));
    const wobbles = r?.caught ? 3 : 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < wobbles; i++) at(900 + i * 480, sfx.wobble);
    at(900 + wobbles * 480, () => {
      if (r?.caught) (setPhase('caught'), sfx.caught(), at(260, sfx.victory));
      else if (r?.gone) (setPhase('gone'), sfx.defeat());
      else (setPhase('out'), sfx.wrong(), setSay([L('Il s’est libéré tout de suite.', 'It broke free right away.'), L('Il a hésité, puis s’est libéré.', 'It hesitated, then broke free.'), L('C’était presque bon !', 'So close!')][wobbles - 1]), at(1100, () => (t0.current = performance.now(), setPhase('aim'))));
    });
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === ' ' && (e.preventDefault(), launch());
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  const inside = phase === 'shake' || phase === 'caught';
  const hue = ring > 0.72 ? '#ff6b5a' : ring > 0.42 ? '#ffc83d' : ring > 0.2 ? '#8be05f' : '#39d98a';
  const done = phase === 'caught' || phase === 'gone';
  return (
    <div data-testid="encounter" data-phase={phase}>
      <div className="relative h-[330px] select-none overflow-hidden sm:h-[400px]">
        <Scene biome={zoneBy(first.zone).biome} className="absolute inset-0 h-full w-full" />
        <div className="absolute left-4 top-4 z-10 rounded-2xl bg-paper-3 px-4 py-2.5"><p className="flex items-center gap-2 font-display text-xl font-bold">{p.name} {first.shiny && <Sparkles className="h-5 w-5 text-mid" aria-label={L('Chromatique', 'Shiny')} />}<span className="text-base font-semibold text-ink-2">{L('niv.', 'lv.')} {first.lvl}</span></p><div className="mt-1.5 flex flex-wrap gap-1.5">{p.types.map((t) => <TypeBadge key={t} t={t} />)}{fresh && <span className="hh-chip">{L('Jamais vu', 'Never seen')}</span>}</div></div>
        <div className="absolute left-1/2 top-[56%] h-52 w-52 -translate-x-1/2 -translate-y-1/2 sm:h-60 sm:w-60">
          <span className="absolute inset-x-6 bottom-2 h-6 rounded-[50%] bg-black/20" />
          <motion.div className="h-full w-full" initial={{ y: 90, opacity: 0 }} animate={phase === 'gone' ? { x: 360, opacity: 0, y: 0 } : inside ? { scale: 0, opacity: 0, y: 30 } : { x: 0, y: phase === 'aim' ? [0, -8, 0] : 0, scale: 1, opacity: 1 }} transition={phase === 'aim' ? { y: { repeat: Infinity, duration: 2.2 }, default: { duration: 0.3 } } : { duration: 0.3 }}><PokeImage id={first.id} alt={p.name} variant="art" shiny={first.shiny} eager className="h-full w-full" /></motion.div>
          {phase === 'aim' && <svg viewBox="-110 -110 220 220" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"><circle r="100" fill="none" stroke="#fff" strokeWidth="4" opacity=".8" /><circle r={100 * ring} fill="none" stroke={hue} strokeWidth="9" data-testid="ring" data-size={ring.toFixed(2)} /></svg>}
          {(phase === 'fly' || inside) && <motion.div className="absolute left-1/2 top-1/2 -ml-11 -mt-11 h-[88px] w-[88px]" initial={{ x: 0, y: 230, scale: 1.4, rotate: 0 }} animate={phase === 'fly' ? { x: 0, y: [230, -80, 0], scale: 1, rotate: 540 } : phase === 'shake' ? { y: 62, rotate: [0, -22, 18, 0, 0, 22, -18, 0] } : { y: 62, rotate: 0, scale: [1, 1.18, 1] }} transition={{ duration: phase === 'fly' ? 0.48 : phase === 'shake' ? 1.4 : 0.4, repeat: phase === 'shake' ? Infinity : 0 }}><SeedBall className="h-full w-full" kind={PODS.find((x) => x.id === pod)!.skin} /></motion.div>}
          {phase === 'caught' && Array.from({ length: 9 }, (_, i) => <motion.svg key={i} viewBox="0 0 24 24" className="absolute left-1/2 top-[70%] -ml-3 h-6 w-6" initial={{ x: 0, y: 0, scale: 0 }} animate={{ x: Math.cos(i * 0.7) * 120, y: Math.sin(i * 0.7) * 90, scale: [0, 1.3, 0] }} transition={{ duration: 0.9 }}><path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffc83d" /></motion.svg>)}
        </div>
        {say && phase !== 'aim' && !done && <motion.p key={say} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="absolute inset-x-0 bottom-4 z-10 mx-auto w-fit rounded-2xl bg-paper-3 px-5 py-2.5 font-display text-lg font-bold">{say}</motion.p>}
      </div>
      <div className="p-5 pb-7 sm:p-6 sm:pb-8">
        {done ? (
          <div className="text-center" data-testid="encounter-end" data-caught={phase === 'caught'}>
            <h3 className="hh-title text-3xl">{phase === 'caught' ? L(`${p.name} te suit !`, `${p.name} joins you!`) : L(`${p.name} a filé`, `${p.name} ran off`)}</h3>
            <p className="mt-2 text-ink-2">{phase === 'caught' ? (box().length <= 6 ? L('Il rejoint directement ton équipe.', 'It joins your team right away.') : L('Il t’attend dans la réserve.', 'It’s waiting in your box.')) : L('Il reviendra. Vise quand l’anneau est tout petit.', 'It will be back. Aim when the ring is tiny.')}</p>
            <button className="hh-btn hh-btn-magic mt-5" onClick={onClose} data-testid="encounter-close">{L('Continuer', 'Continue')}</button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2 sm:gap-3" role="radiogroup" aria-label={L('Cosse', 'Pod')}>
              {PODS.map((x) => <button key={x.id} role="radio" aria-checked={pod === x.id} onClick={() => (sfx.click(), pods[x.id] ? setPod(x.id) : buyPods(x.id, x.price ? 1 : 5) && setPod(x.id))} className={`flex flex-col items-center rounded-2xl p-2.5 text-center sm:flex-row sm:gap-3 sm:text-left ${pod === x.id ? 'bg-paper-tint shadow-leaf' : 'bg-paper-2'}`} data-testid={`pod-${x.id}`}><SeedBall kind={x.skin} className="h-11 w-11 shrink-0" /><span className="leading-tight"><b className="block font-display">{x.name}</b><span className="text-sm text-ink-2">{pods[x.id] ? `×${pods[x.id]}` : L(`${x.price || 60} baies${x.price ? '' : ' les 5'}`, `${x.price || 60} berries${x.price ? '' : ' for 5'}`)}</span></span></button>)}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button className="hh-btn hh-btn-magic flex-1 !py-4 !text-lg" disabled={phase !== 'aim' || pods[pod] < 1} onClick={launch} data-testid="throw">{L('Lancer', 'Throw')}</button>
              <button className="hh-btn" disabled={live?.calm || phase !== 'aim' || berries < CALM} onClick={() => soothe() && sfx.correct()} data-testid="soothe"><Heart className="h-5 w-5" /> {live?.calm ? L('Il est calmé', 'It’s calm') : L(`L’amadouer, ${CALM} baies`, `Calm it, ${CALM} berries`)}</button>
              <button className="hh-btn-ghost !py-3" onClick={() => (sfx.click(), dismiss(), onClose())}>{L('Laisser partir', 'Let it go')}</button>
            </div>
            <p className="mt-3 text-sm text-ink-2">{L('Lance quand l’anneau est le plus petit possible. La barre d’espace marche aussi.', 'Throw when the ring is as small as possible. The space bar works too.')}</p>
          </>
        )}
      </div>
      <link rel="preload" as="image" href={artUrl(first.id, first.shiny)} />
    </div>
  );
}
