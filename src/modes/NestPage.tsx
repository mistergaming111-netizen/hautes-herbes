import { motion } from 'framer-motion';
import { Lock, Plus, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Berry } from '../components/Berry';
import { EggHatch } from '../components/EggHatch';
import { Modal } from '../components/Modal';
import { Bar, PageHead } from '../components/PageHead';
import { PokeImage } from '../components/PokeImage';
import type { Route } from '../data/modes';
import { POKE_BY_ID } from '../data/pokemon';
import { sfx } from '../lib/audio';
import { box, levelOf, monBy, type Mon } from '../lib/box';
import { playCry } from '../lib/cry';
import { L } from '../lib/i18n';
import { combo } from '../lib/live';
import { buySlot, hatch, LAY, lay, MAX_SLOTS, nest, shinyIn, slotPrice, type Egg } from '../lib/nest';
import { useProfile } from '../lib/profile';
import { useStore } from '../lib/store';

function EggArt({ e, className = '' }: { e: Egg; className?: string }) {
  const k = 1 - e.left / e.need;
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden>
      <path d="M8 104q42-22 84 0 4 14-42 14T8 104z" fill="#c99b5b" /><path d="M10 104q20-8 40-4t42 2M16 110q30-8 66 0" stroke="#8f6431" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M50 8c22 0 36 34 36 58a36 36 0 0 1-72 0C14 42 28 8 50 8z" fill={`hsl(${e.hue} 62% 86%)`} /><g fill={`hsl(${e.hue} 55% 56%)`}><circle cx="34" cy="44" r="8" /><circle cx="64" cy="34" r="6" /><circle cx="68" cy="70" r="10" /><circle cx="34" cy="78" r="7" /></g>
      <path d="M50 102a36 36 0 0 0 36-36c0-6-1-12-3-18 0 26-14 40-48 50 5 3 10 4 15 4z" fill="#10302a" opacity=".1" /><path d="M34 26c4-7 9-10 15-10" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" />
      {k > 0.4 && <path d="M50 30l-7 10 9 7-6 9" stroke="#10302a" strokeWidth="3" fill="none" strokeLinejoin="round" />}{k > 0.7 && <path d="M66 50l-8 7 9 6M30 60l8 5-5 8" stroke="#10302a" strokeWidth="3" fill="none" strokeLinejoin="round" />}
    </svg>
  );
}
export function NestPage({ go }: { go: (r: Route) => void }) {
  useStore();
  const { berries } = useProfile();
  const n = nest();
  const all = box();
  const [pair, setPair] = useState<[number | null, number | null]>([null, null]);
  const [side, setSide] = useState<0 | 1 | null>(null);
  const [born, setBorn] = useState<{ m: Mon; hue: number } | null>(null);
  const full = n.eggs.length >= n.slots;
  const c = combo();
  const parents = pair.map((u) => (u === null ? undefined : monBy(u)));
  const make = () => { if (pair[0] === null || pair[1] === null) return; if (lay(pair[0], pair[1])) sfx.correct(); };
  const open = (i: number) => { const hue = n.eggs[i].hue; const m = hatch(i); if (m) setBorn({ m, hue }); };
  return (
    <section className="mx-auto max-w-5xl px-4 pb-48 pt-10">
      <PageHead title={L('Élevage', 'Breeding')}><p>{L('Confie deux Pokémon au nid : leur œuf éclot au fil de tes parties, dans n’importe quel jeu.', 'Leave two Pokémon at the nest: their egg hatches as you play, in any mode.')}</p></PageHead>
      <div className="grid gap-4 md:grid-cols-[1fr_1.35fr]">
        <div className="hh-panel p-6 pb-8">
          <h2 className="hh-title text-2xl">{L('Les parents', 'The parents')}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">{([0, 1] as const).map((k) => { const m = parents[k]; return <button key={k} onClick={() => (sfx.click(), setSide(k))} className="rounded-3xl bg-paper-2 p-3 text-center hover:bg-paper-tint" data-testid={`parent-${k}`}>{m ? <><PokeImage id={m.id} variant="art" shiny={m.shiny} alt="" className="aspect-square w-full" /><b className="block truncate font-display">{POKE_BY_ID[m.id].name}</b></> : <span className="flex aspect-square w-full flex-col items-center justify-center text-ink-2"><Plus className="h-9 w-9" /><span className="font-bold">{L('Choisir', 'Choose')}</span></span>}</button>; })}</div>
          <button className="hh-btn hh-btn-magic mt-4 w-full" disabled={!parents[0] || !parents[1] || full || berries < LAY} onClick={make} data-testid="lay">{L('Demander un œuf', 'Ask for an egg')} <Berry className="h-5 w-5" /> {LAY}</button>
          <p className="mt-3 text-sm text-ink-2">{all.length < 2 ? L('Il te faut deux Pokémon. Pars en capturer un sur les îles.', 'You need two Pokémon. Go catch one on the isles.') : full ? L('Tous les nids sont occupés.', 'All nests are taken.') : L('Le bébé vient de l’un des deux, plus souvent du premier.', 'The baby comes from one of the two, more often the first.')} {all.length < 2 && <button className="font-bold text-leaf underline" onClick={() => go('carte')}>{L('Explorer', 'Explore')}</button>}</p>
        </div>
        <div className="hh-panel p-6 pb-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="hh-title text-2xl">{L('Les nids', 'The nests')}</h2><p className="flex items-center gap-1.5 font-bold" data-testid="shiny-odds"><Sparkles className="h-5 w-5 text-mid" /> {L(`1 chance sur ${shinyIn()}`, `1 in ${shinyIn()} chance`)}</p></div>
          <p className="mt-1 text-ink-2">{c > 0 ? L(`Ta série de ${c} ${c > 1 ? 'victoires' : 'victoire'} attire les chromatiques. Fais éclore avant de la perdre.`, `Your ${c}-win streak attracts shinies. Hatch before you lose it.`) : L('Chaque victoire d’affilée augmente les chances d’avoir un chromatique.', 'Each win in a row raises the odds of a shiny.')}</p>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3" data-testid="nests">
            {n.eggs.map((e, i) => <div key={i} className="text-center"><motion.button onClick={() => open(i)} disabled={e.left > 0} animate={e.left <= 0 ? { rotate: [0, -7, 7, -5, 5, 0] } : { rotate: 0 }} transition={e.left <= 0 ? { repeat: Infinity, repeatDelay: 0.8, duration: 0.6 } : {}} style={{ originY: 1 }} className="block w-full" aria-label={L('Faire éclore', 'Hatch')} data-testid="egg"><EggArt e={e} className="mx-auto h-32" /></motion.button><Bar ratio={1 - e.left / e.need} className="mt-2" /><span className="mt-1 block text-sm font-bold">{e.left > 0 ? L(`encore ${e.left} ${e.left > 1 ? 'parties' : 'partie'}`, `${e.left} more game${e.left > 1 ? 's' : ''}`) : L('Touche l’œuf !', 'Tap the egg!')}</span></div>)}
            {Array.from({ length: Math.max(0, n.slots - n.eggs.length) }, (_, i) => <div key={`f${i}`} className="flex h-40 flex-col items-center justify-end rounded-3xl bg-paper-2 pb-4 text-ink-2"><svg viewBox="0 0 100 40" className="w-24" aria-hidden><path d="M6 18q44 20 88 0 0 20-44 20T6 18z" fill="#c99b5b" /><path d="M8 20q40 14 84 0" stroke="#8f6431" strokeWidth="3" fill="none" /></svg><span className="text-sm">{L('Nid libre', 'Free nest')}</span></div>)}
            {n.slots < MAX_SLOTS && <button className="flex h-40 flex-col items-center justify-center rounded-3xl border-[3px] border-dashed border-ink-4 text-ink-2 enabled:hover:bg-paper-tint disabled:opacity-60" disabled={berries < slotPrice()} onClick={() => buySlot() && sfx.correct()} data-testid="buy-nest"><Lock className="h-6 w-6" /><b className="mt-1 flex items-center gap-1"><Berry className="h-5 w-5" /> {slotPrice()}</b><span className="text-sm">{L('Un nid de plus', 'One more nest')}</span></button>}
          </div>
        </div>
      </div>
      <Modal open={side !== null} onClose={() => setSide(null)} title={L('Choisir un parent', 'Choose a parent')} wide><div className="grid grid-cols-3 gap-2 p-5 pb-8 sm:grid-cols-6">{[...all].sort((a, b) => b.xp - a.xp).map((m) => <button key={m.uid} disabled={pair.includes(m.uid)} onClick={() => { sfx.click(); setPair(side === 0 ? [m.uid, pair[1]] : [pair[0], m.uid]); setSide(null); }} className="rounded-2xl bg-paper-2 p-2 text-center hover:bg-paper-tint disabled:opacity-40" data-testid="parent-pick"><PokeImage id={m.id} shiny={m.shiny} className="aspect-square w-full" /><b className="block truncate text-sm">{POKE_BY_ID[m.id].name}</b><span className="text-sm text-ink-2">{L('niv.', 'lv.')} {levelOf(m.xp)}</span></button>)}</div></Modal>
      {born && (
        <EggHatch key={born.m.uid} shell={{ base: `hsl(${born.hue} 62% 86%)`, spots: `hsl(${born.hue} 55% 56%)` }} rare={born.m.shiny} onReveal={() => { playCry(born.m.id).catch(() => {}); if (born.m.shiny) window.setTimeout(sfx.shiny, 600); }} onClose={() => setBorn(null)}>
          <PokeImage id={born.m.id} variant="art" shiny={born.m.shiny} eager alt="" className="h-72 w-72" />
          <div data-testid="born"><p className="font-display text-4xl font-extrabold text-[#ffd451]">{POKE_BY_ID[born.m.id].name}</p><p className="mt-1 text-lg">{born.m.shiny ? L('Et il est chromatique. Quelle chance !', 'And it’s shiny. How lucky!') : L('Il t’attend dans la réserve, au niveau 5.', 'It’s waiting in your box, at level 5.')}</p></div>
        </EggHatch>
      )}
    </section>
  );
}
