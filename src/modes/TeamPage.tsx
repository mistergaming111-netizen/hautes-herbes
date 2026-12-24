import { motion } from 'framer-motion';
import { ArrowUpCircle, Heart, Plus, Sparkles, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Modal } from '../components/Modal';
import { Bar, PageHead } from '../components/PageHead';
import { PokeImage } from '../components/PokeImage';
import { TypeBadge } from '../components/TypeBadge';
import type { Route } from '../data/modes';
import { POKE_BY_ID } from '../data/pokemon';
import { GENS, REGION, TYPES } from '../data/types';
import { sfx } from '../lib/audio';
import { movesOf } from '../lib/battle';
import { addMon, bestTeam, box, canEvolve, evolve, evolveAt, levelOf, levelRatio, monBy, release, setTeam, STARTERS, TEAM, team, teamIds, type Mon } from '../lib/box';
import { getCompanion, setCompanion } from '../lib/companion';
import { playCry } from '../lib/cry';
import { L } from '../lib/i18n';
import { useStore } from '../lib/store';

type Go = (r: Route, extra?: string) => void;
export function TeamPage({ go }: { go: Go }) {
  useStore();
  const all = box();
  const [open, setOpen] = useState<number | null>(null);
  const [sort, setSort] = useState<'new' | 'level' | 'num'>('level');
  if (!all.length) return <Starter go={go} />;
  const six = team();
  const ids = teamIds();
  const list = [...all].sort((a, b) => (sort === 'new' ? b.uid - a.uid : sort === 'level' ? b.xp - a.xp : Number(a.id) - Number(b.id)));
  const toggle = (uid: number) => { sfx.click(); setTeam(ids.includes(uid) ? ids.filter((x) => x !== uid) : [...ids, uid]); };
  return (
    <section className="mx-auto max-w-6xl px-4 pb-48 pt-10">
      <PageHead title={L('Mon équipe', 'My team')}><p>{L('Chaque partie jouée, dans n’importe quel jeu, donne de l’expérience à ces six-là.', 'Every game you play, in any mode, gives experience to these six.')}</p></PageHead>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" data-testid="team">
        {Array.from({ length: TEAM }, (_, i) => { const m = six[i]; return m ? <button key={m.uid} onClick={() => (sfx.click(), setOpen(m.uid))} className="hh-panel p-3 pb-5 text-left transition-transform hover:-translate-y-1" data-testid="team-mon"><PokeImage id={m.id} alt={POKE_BY_ID[m.id].name} variant="art" shiny={m.shiny} className="aspect-square w-full" /><b className="mt-1 flex items-center gap-1 font-display text-lg leading-tight"><span className="truncate">{POKE_BY_ID[m.id].name}</span>{m.shiny && <Sparkles className="h-4 w-4 shrink-0 text-mid" />}</b><span className="text-sm text-ink-2">{L('Niveau', 'Level')} {levelOf(m.xp)}</span><Bar ratio={levelRatio(m.xp)} className="mt-1.5" />{canEvolve(m) && <span className="absolute right-2 top-2 rounded-full bg-sun p-1 text-[#10302a]" title={L('Prêt à évoluer', 'Ready to evolve')}><ArrowUpCircle className="h-5 w-5" /></span>}</button> : <div key={i} className="flex aspect-[3/4] items-center justify-center rounded-3xl border-[3px] border-dashed border-ink-4 bg-paper-3/50"><Plus className="h-8 w-8 text-ink-3" /></div>; })}
      </div>
      <div className="mt-4 flex flex-wrap gap-3"><button className="hh-btn hh-btn-magic" onClick={() => (sfx.click(), go('carte'))}>{L('Partir explorer', 'Go exploring')}</button><button className="hh-btn" onClick={() => (sfx.correct(), setTeam(bestTeam()))} data-testid="best-team"><Wand2 className="h-5 w-5" /> {L('Prendre les plus forts', 'Pick the strongest')}</button></div>
      <div className="mb-4 mt-10 flex flex-wrap items-center justify-between gap-3"><h2 className="hh-title text-3xl">{L('La réserve', 'The box')} <span className="text-xl text-ink-2">{all.length}</span></h2><div className="flex gap-2">{([['level', L('Niveau', 'Level')], ['new', L('Récents', 'Recent')], ['num', L('Numéro', 'Number')]] as const).map(([k, t]) => <button key={k} aria-pressed={sort === k} onClick={() => (sfx.click(), setSort(k))} className={`rounded-xl px-4 py-2 font-bold ${sort === k ? 'bg-leaf text-paper' : 'bg-paper-3 text-ink-2'}`}>{t}</button>)}</div></div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8" data-testid="box">
        {list.map((m) => <div key={m.uid} className={`relative rounded-2xl p-2 text-center ${ids.includes(m.uid) ? 'bg-paper-tint shadow-leaf' : 'bg-paper-3'}`}><button className="w-full" onClick={() => (sfx.click(), setOpen(m.uid))} data-testid="box-mon"><PokeImage id={m.id} alt="" shiny={m.shiny} className="aspect-square w-full" /><b className="block truncate text-sm">{POKE_BY_ID[m.id].name}</b><span className="text-sm text-ink-2">{L('niv.', 'lv.')} {levelOf(m.xp)}</span></button><button onClick={() => toggle(m.uid)} disabled={!ids.includes(m.uid) && ids.length >= TEAM} className={`mt-1 w-full rounded-xl py-1 text-sm font-bold disabled:opacity-40 ${ids.includes(m.uid) ? 'bg-leaf text-paper' : 'bg-paper-2 text-ink-2 hover:bg-paper-tint'}`}>{ids.includes(m.uid) ? L('Retirer', 'Remove') : L('Ajouter', 'Add')}</button>{m.shiny && <Sparkles className="absolute right-2 top-2 h-4 w-4 text-mid" />}</div>)}
      </div>
      <Modal open={open !== null && !!monBy(open)} onClose={() => setOpen(null)} title={open !== null && monBy(open) ? POKE_BY_ID[monBy(open)!.id].name : ''}>{open !== null && monBy(open) && <Sheet uid={open} onClose={() => setOpen(null)} />}</Modal>
    </section>
  );
}
function Sheet({ uid, onClose }: { uid: number; onClose: () => void }) {
  useStore();
  const m = monBy(uid)!;
  const p = POKE_BY_ID[m.id];
  const lvl = levelOf(m.xp);
  const [glow, setGlow] = useState(false);
  const [sure, setSure] = useState(false);
  const [mate, setMate] = useState(getCompanion() === m.id);
  const grow = (to: string) => { setGlow(true); sfx.absorb(); window.setTimeout(() => { evolve(uid, to); setGlow(false); sfx.victory(); playCry(to).catch(() => {}); }, 1500); };
  return (
    <div className="p-6 pb-8">
      <div className="relative mx-auto h-56 w-56"><motion.div animate={glow ? { scale: [1, 1.12, 0.94, 1.2, 1], filter: ['brightness(1)', 'brightness(0) invert(1)', 'brightness(0) invert(1)', 'brightness(0) invert(1)', 'brightness(0) invert(1)'] } : { scale: 1, filter: 'none' }} transition={{ duration: glow ? 1.5 : 0.3 }} className={`h-full w-full rounded-full ${glow ? 'bg-leaf' : ''}`}><PokeImage id={m.id} alt={p.name} variant="art" shiny={m.shiny} eager className="h-full w-full" /></motion.div></div>
      <div className="mt-3 flex items-center justify-between"><b className="font-display text-2xl">{L('Niveau', 'Level')} {lvl}</b><span className="flex gap-1.5">{p.types.map((t) => <TypeBadge key={t} t={t} />)}</span></div>
      <Bar ratio={levelRatio(m.xp)} className="mt-2" />
      {p.evolvesTo.length > 0 && (lvl >= evolveAt(m.id) ? <div className="mt-4 flex flex-wrap gap-2">{p.evolvesTo.map((to) => <button key={to} className="hh-btn hh-btn-magic flex-1" disabled={glow} onClick={() => grow(to)} data-testid="evolve"><ArrowUpCircle className="h-5 w-5" /> {L('Évoluer en', 'Evolve into')} {POKE_BY_ID[to].name}</button>)}</div> : <p className="mt-3 text-ink-2">{L(`Évolue au niveau ${evolveAt(m.id)}.`, `Evolves at level ${evolveAt(m.id)}.`)}</p>)}
      <h3 className="hh-title mt-5 text-xl">{L('Attaques', 'Moves')}</h3>
      <ul className="mt-2 grid grid-cols-2 gap-2">{movesOf(m.id).map((x) => <li key={x.name} className="rounded-2xl px-3 py-2" style={{ background: TYPES[x.type].color, color: TYPES[x.type].dark ? '#1c2620' : '#fff' }}><b className="block font-display">{x.name}</b><span className="text-sm">{L('Puissance', 'Power')} {x.pow}</span></li>)}</ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className="hh-btn flex-1" onClick={() => (sfx.click(), setCompanion(mate ? null : m.id), setMate(!mate))}><Heart className={`h-5 w-5 ${mate ? 'fill-ko text-ko' : ''}`} /> {mate ? L('Il se promène avec toi', 'It walks with you') : L('Se promener avec lui', 'Walk with it')}</button>
        {box().length > 1 && <button className="hh-btn-ghost" onClick={() => (sure ? (release(uid), onClose()) : setSure(true))} data-testid="release">{sure ? L('Confirmer : le relâcher', 'Confirm: release it') : L('Relâcher', 'Release')}</button>}
      </div>
    </div>
  );
}
/** Premier choix : un trio de départ, dans la région qu'on préfère. */
function Starter({ go }: { go: Go }) {
  const [gen, setGen] = useState(1);
  const [got, setGot] = useState<Mon | null>(null);
  useEffect(() => { STARTERS[gen].forEach((id) => (new Image().src = `https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/official-artwork/${id}.png`)); }, [gen]);
  if (got) return null;
  return (
    <section className="mx-auto max-w-5xl px-4 pb-48 pt-10" data-testid="starter">
      <PageHead title={L('Qui part avec toi ?', 'Who’s coming with you?')}><p>{L('Ce Pokémon gagnera de l’expérience à chaque partie, combattra sur les îles et évoluera. Tu en captureras bien d’autres.', 'This Pokémon will gain experience with every game, battle on the isles and evolve. You’ll catch plenty more.')}</p></PageHead>
      <div className="mb-5 flex flex-wrap gap-2">{GENS.map((g) => <button key={g} aria-pressed={gen === g} onClick={() => (sfx.click(), setGen(g))} className={`rounded-xl px-4 py-2 font-bold ${gen === g ? 'bg-leaf text-paper' : 'bg-paper-3 text-ink-2 hover:bg-paper-tint'}`}>{REGION[g].name}</button>)}</div>
      <div className="grid gap-4 sm:grid-cols-3">{STARTERS[gen].map((id) => { const p = POKE_BY_ID[id]; return <button key={id} className="hh-panel group p-5 pb-8 text-center transition-transform hover:-translate-y-1.5" onClick={() => { const m = addMon(id, 5, false, 'start'); setGot(m); setCompanion(id); sfx.victory(); playCry(id).catch(() => {}); go('ile', '/1'); }} data-testid="starter-pick"><PokeImage id={id} alt="" variant="art" eager className="mx-auto aspect-square w-full max-w-[230px] transition-transform group-hover:scale-105" /><b className="hh-title mt-2 block text-3xl">{p.name}</b><span className="mb-3 block text-ink-2">{p.title}</span><TypeBadge t={p.types[0]} /></button>; })}</div>
    </section>
  );
}
