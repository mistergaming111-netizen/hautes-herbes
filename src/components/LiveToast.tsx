import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, Flame } from 'lucide-react';
import { useEffect, useState } from 'react';
import { POKE_BY_ID } from '../data/pokemon';
import { sfx } from '../lib/audio';
import { box, canEvolve } from '../lib/box';
import { L } from '../lib/i18n';
import { onAftermath, type Aftermath } from '../lib/live';
import { readyEggs } from '../lib/nest';
import { pending, type Wild } from '../lib/wild';
import { EncounterModal } from './Encounter';
import { PokeImage } from './PokeImage';

/** Après chaque partie : ce que l'équipe a gagné, et parfois un Pokémon sauvage. */
export function LiveToast() {
  const [a, setA] = useState<(Aftermath & { w: Wild | null }) | null>(null);
  const [meet, setMeet] = useState(false);
  useEffect(() => {
    let t = 0;
    const off = onAftermath((x) => { window.clearTimeout(t); t = window.setTimeout(() => { setA({ ...x, w: x.wild ? pending() : null }); if (x.wild) sfx.rustle(1); t = window.setTimeout(() => setA(null), x.wild ? 14000 : 6500); }, 1600); });
    return () => (off(), window.clearTimeout(t));
  }, []);
  // Dès que le joueur reprend la main ailleurs, la bulle s'efface : elle ne doit jamais cacher une réponse.
  useEffect(() => {
    if (!a || a.w) return;
    const off = (e: PointerEvent) => { if (!(e.target as Element).closest?.('[data-testid=live-toast]')) setA(null); };
    const t = window.setTimeout(() => window.addEventListener('pointerdown', off), 300);
    return () => (window.clearTimeout(t), window.removeEventListener('pointerdown', off));
  }, [a]);
  const show = a && (a.xp > 0 || a.combo > 1);
  const up = a?.ups[0];
  return (
    <>
      <AnimatePresence>
        {show && (
          <motion.div key="t" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 60 }} className="fixed bottom-4 left-4 z-[70] w-[min(360px,calc(100vw-32px))]" aria-live="polite" data-testid="live-toast">
            <div className="hh-panel p-4 pb-5">
              {a.w ? (
                <div className="flex items-center gap-3"><PokeImage id={a.w.id} variant="art" shiny={a.w.shiny} alt="" className="h-20 w-20 shrink-0" imgClassName="brightness-0" /><div><b className="font-display text-lg leading-tight">{L('Quelque chose bouge dans l’herbe…', 'Something is moving in the grass…')}</b><div className="mt-2 flex gap-2"><button className="hh-btn hh-btn-magic !px-4 !py-2" onClick={() => (setMeet(true), setA(null))} data-testid="toast-wild">{L('Aller voir', 'Go and see')}</button><button className="hh-btn-ghost" onClick={() => setA(null)}>{L('Plus tard', 'Later')}</button></div></div></div>
              ) : (
                <button className="w-full text-left" onClick={() => setA(null)}>
                  {a.xp > 0 && <b className="block font-display text-lg">{L(`Ton équipe gagne ${a.xp} points d’expérience`, `Your team gains ${a.xp} experience`)}</b>}
                  {up && <span className="mt-1 flex items-center gap-1.5 font-bold text-leaf"><ArrowUp className="h-4 w-4" strokeWidth={3} />{POKE_BY_ID[up.m.id].name} {L('passe au niveau', 'reaches level')} {up.to}{a.ups.length > 1 && L(` (+${a.ups.length - 1} autres)`, ` (+${a.ups.length - 1} more)`)}</span>}
                  {a.combo > 1 && <span className="mt-1 flex items-center gap-1.5 text-ink-2"><Flame className="h-4 w-4 fill-[#ff8a3d] text-[#d9541e]" />{L(`${a.combo} victoires d’affilée, +${a.bonus} baies`, `${a.combo} wins in a row, +${a.bonus} berries`)}</span>}
                  {box().some(canEvolve) ? <span className="mt-1 block text-ink-2">{L('Un Pokémon est prêt à évoluer.', 'A Pokémon is ready to evolve.')}</span> : readyEggs() > 0 && <span className="mt-1 block text-ink-2">{L('Un œuf est prêt à éclore.', 'An egg is ready to hatch.')}</span>}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <EncounterModal open={meet} onClose={() => setMeet(false)} />
    </>
  );
}
