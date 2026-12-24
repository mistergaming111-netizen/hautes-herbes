import { motion } from 'framer-motion';
import { ChevronRight, Eye, EyeOff, Flame, Gift } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Route } from '../data/modes';
import { POKE_BY_ID } from '../data/pokemon';
import { useStats } from '../hooks/useStats';
import { sfx } from '../lib/audio';
import { box, levelOf, team } from '../lib/box';
import { goals } from '../lib/goals';
import { L } from '../lib/i18n';
import { flame, flameToday } from '../lib/live';
import { decorOn, PRIZES, season, seasonDays, seasonReady, seasonState, takeSeason, type SeasonId } from '../lib/season';
import { set, useStore } from '../lib/store';
import { SLICES, spin, spinsLeft } from '../lib/wheel';
import { pending } from '../lib/wild';
import { EncounterModal } from './Encounter';
import { Modal } from './Modal';
import { Bar } from './PageHead';
import { PokeImage } from './PokeImage';

type Go = (r: Route, extra?: string) => void;
/** Accueil : l'équipe, les objectifs tout proches, la fleur du jour et la fête en cours. */
export function Extras({ go }: { go: Go }) {
  useStats();
  useStore();
  const [wheel, setWheel] = useState(false);
  const [meet, setMeet] = useState(false);
  const list = goals().slice(0, 4);
  const f = flame();
  const crew = team();
  const w = pending();
  return (
    <div className="space-y-3">
      <div className="hh-panel flex flex-wrap items-center gap-x-6 gap-y-4 p-5 pb-7" data-testid="crew">
        {box().length ? (
          <>
            <div className="flex min-w-0 flex-1 flex-wrap gap-1">{crew.map((m) => <button key={m.uid} onClick={() => (sfx.click(), go('equipe'))} className="w-[72px] rounded-2xl p-1 text-center hover:bg-paper-tint sm:w-[84px]" title={POKE_BY_ID[m.id].name}><PokeImage id={m.id} shiny={m.shiny} alt={POKE_BY_ID[m.id].name} className="aspect-square w-full" /><span className="block text-sm font-bold">{L('niv.', 'lv.')} {levelOf(m.xp)}</span></button>)}</div>
            <div className="flex flex-wrap gap-3">{w && <button className="hh-btn hh-btn-magic" onClick={() => (sfx.rustle(1), setMeet(true))} data-testid="wild-open">{L(`Un ${POKE_BY_ID[w.id].name} sauvage est là`, `A wild ${POKE_BY_ID[w.id].name} is here`)}</button>}<button className={`hh-btn ${w ? '' : 'hh-btn-magic'}`} onClick={() => (sfx.click(), go('carte'))}>{L('Explorer les îles', 'Explore the isles')}</button></div>
          </>
        ) : (
          <><div className="flex shrink-0 -space-x-5">{['1', '4', '7'].map((id) => <PokeImage key={id} id={id} variant="art" className="h-24 w-24" />)}</div><div className="min-w-[220px] flex-1"><h2 className="hh-title text-3xl">{L('Pars à l’aventure', 'Set off on an adventure')}</h2><p className="mt-1 text-ink-2">{L('Choisis un compagnon, capture, combats et libère neuf îles. Chaque partie jouée le fait grandir.', 'Pick a partner, catch, battle and clear nine isles. Every game you play makes it grow.')}</p></div><button className="hh-btn hh-btn-magic !px-7 !py-4 !text-lg" onClick={() => (sfx.click(), go('equipe'))} data-testid="start-trip">{L('Choisir mon compagnon', 'Choose my partner')}</button></>
        )}
      </div>
      <div className={`grid gap-3 ${season() ? 'lg:grid-cols-[1.3fr_.85fr_1.25fr]' : 'md:grid-cols-[1.6fr_1fr]'}`}>
        <div className="hh-panel p-5 pb-7" data-testid="goals">
          <div className="flex items-center justify-between"><h2 className="hh-title text-2xl">{L('Presque là', 'Almost there')}</h2><span className="flex items-center gap-1 font-display font-bold" title={flameToday() ? L('Aujourd’hui est compté', 'Today counts') : L('Joue une partie pour la nourrir', 'Play a game to feed it')} data-testid="flame"><Flame className={`h-6 w-6 ${f ? 'fill-[#ff8a3d] text-[#d9541e]' : 'text-ink-4'} ${f && !flameToday() ? 'animate-pulse' : ''}`} />{L(`${f} ${f > 1 ? 'jours' : 'jour'}`, `${f} ${f === 1 ? 'day' : 'days'}`)}</span></div>
          <ul className="mt-3 space-y-1">{list.map((g) => <li key={g.text}><button onClick={() => (sfx.click(), go(g.to, g.extra))} className="flex w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left hover:bg-paper-tint"><span className="flex-1"><span className="block font-bold leading-snug">{g.text}</span><Bar ratio={g.ratio} className="mt-1.5 !h-2.5" /></span><ChevronRight className="h-5 w-5 shrink-0 text-ink-3" /></button></li>)}</ul>
        </div>
        <button className="hh-panel group flex flex-col items-center justify-center p-5 pb-7" onClick={() => (sfx.click(), setWheel(true))} data-testid="wheel-open"><Flower className="h-36 w-36 transition-transform duration-700 group-hover:rotate-45" bare /><b className="hh-title mt-2 text-2xl">{L('La fleur du jour', 'Daily flower')}</b><span className={spinsLeft() ? 'mt-1 rounded-full bg-sun px-3 py-0.5 font-bold text-[#10302a]' : 'mt-1 text-ink-2'}>{spinsLeft() ? L('Un tour gratuit', 'One free spin') : L('Reviens demain', 'Come back tomorrow')}</span></button>
        {season() && <SeasonPanel />}
      </div>
      <Modal open={wheel} onClose={() => setWheel(false)} title={L('La fleur du jour', 'Daily flower')}><Wheel /></Modal>
      <EncounterModal open={meet} onClose={() => setMeet(false)} />
    </div>
  );
}
const N = SLICES.length;
const PETAL = ['#ff9f6b', '#ffd451', '#ff86a8', '#8fd6a0', '#ffc02e', '#7cc8ee', '#c79bf0', '#ffe08a'];
/** Fleur à huit pétales qui tourne sur sa tige. */
function Flower({ className = '', bare }: { className?: string; bare?: boolean }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden>
      {SLICES.map((s, i) => <g key={i} transform={`rotate(${(i * 360) / N} 120 120)`}><path d="M120 108C78 78 78 20 120 6c42 14 42 72 0 102z" fill={PETAL[i]} stroke="#fff" strokeWidth="3.500" />{!bare && <text x="120" y="46" textAnchor="middle" fontSize="13.500" fontWeight="800" fill="#10302a" className="font-display">{s.short}</text>}</g>)}
      <circle cx="120" cy="120" r="34" fill="#8a4f22" stroke="#fff" strokeWidth="3.500" />{Array.from({ length: 19 }, (_, i) => { const r = i < 1 ? 0 : i < 7 ? 11 : 23; const a = i < 7 ? (i * Math.PI) / 3 : ((i - 7) * Math.PI) / 6; return <circle key={i} cx={120 + Math.cos(a) * r} cy={120 + Math.sin(a) * r} r="3.600" fill="#ffc83d" />; })}
    </svg>
  );
}
function Wheel() {
  useStore();
  const [turn, setTurn] = useState(0);
  const [won, setWon] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const left = spinsLeft();
  useEffect(() => { if (!busy) return; let gap = 60; let t = 0; const click = () => { sfx.tick(); gap *= 1.11; if (gap < 560) t = window.setTimeout(click, gap); }; click(); return () => window.clearTimeout(t); }, [busy]);
  const go = () => {
    const i = spin();
    if (i === null) return;
    // Le lot est acquis dès le lancer, même si la fenêtre est fermée avant l'arrêt.
    SLICES[i].give();
    setWon(null);
    setBusy(true);
    setTurn((x) => Math.floor(x / 360) * 360 + 360 * 6 - (i * 360) / N + (Math.random() - 0.5) * (260 / N));
    window.setTimeout(() => (setBusy(false), setWon(i), (SLICES[i].w <= 7 ? sfx.victory : sfx.correct)()), 4300);
  };
  const sum = SLICES.reduce((n, s) => n + s.w, 0);
  return (
    <div className="p-6 pb-9 text-center">
      <div className="relative mx-auto h-72 w-72"><motion.div animate={{ rotate: turn }} transition={{ duration: 4.2, ease: [0.12, 0.72, 0.12, 1] }} className="h-full w-full"><Flower className="h-full w-full" /></motion.div><svg viewBox="0 0 44 50" className="absolute -top-5 left-1/2 h-12 w-11 -translate-x-1/2" aria-hidden><ellipse cx="12" cy="12" rx="11" ry="8" fill="#dff4ff" stroke="#10302a" strokeWidth="2" /><ellipse cx="32" cy="12" rx="11" ry="8" fill="#dff4ff" stroke="#10302a" strokeWidth="2" /><path d="M22 8c9 0 12 8 12 14S26 42 22 48C18 42 10 28 10 22S13 8 22 8z" fill="#ffc83d" stroke="#10302a" strokeWidth="2.500" /><path d="M11 20h22M13 28h18" stroke="#10302a" strokeWidth="4" /></svg></div>
      <p className="mt-4 min-h-[64px] text-lg" aria-live="polite" data-testid="wheel-won">{won !== null ? <>{L('Tu gagnes', 'You win')} <b className="hh-title block text-2xl text-leaf">{SLICES[won].name}</b></> : busy ? L('Elle tourne…', 'Spinning…') : left ? L('Un tour gratuit chaque jour.', 'One free spin every day.') : L('Plus de tour pour aujourd’hui. Reviens demain.', 'No spins left today. Come back tomorrow.')}</p>
      <button className="hh-btn hh-btn-magic mt-2 !px-10" disabled={!left || busy} onClick={go} data-testid="spin">{L('Faire tourner', 'Spin')}</button>
      <details className="mt-5 text-left text-ink-2"><summary className="cursor-pointer text-center font-bold">{L('Chances de chaque lot', 'Odds of each prize')}</summary><ul className="mx-auto mt-2 max-w-xs">{SLICES.map((s) => <li key={s.name} className="flex justify-between gap-4"><span>{s.name}</span><span className="tabular-nums">{Math.round((s.w / sum) * 100)} %</span></li>)}</ul></details>
    </div>
  );
}
const HUE: Record<SeasonId, [string, string, string]> = { winter: ['#cfe8f8', '#17405f', '#3d8fc4'], spring: ['#ffdcea', '#6d1f42', '#d94f86'], summer: ['#ffe9a8', '#5c3a07', '#e58a1c'], fright: ['#4a2a63', '#ffe3bf', '#ff9b3d'] };
export function Token({ id, className = '' }: { id: SeasonId; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden strokeLinecap="round" strokeLinejoin="round">
      {id === 'winter' && <><circle cx="24" cy="24" r="22" fill="#3d8fc4" /><path d="M24 8v32M10 16l28 16M38 16 10 32M19 11l5 5 5-5M19 37l5-5 5 5" stroke="#fff" strokeWidth="3.500" fill="none" /></>}
      {id === 'spring' && <>{[0, 72, 144, 216, 288].map((a) => <path key={a} transform={`rotate(${a} 24 24)`} d="M24 23q-11-9-5-19l5 4 5-4q6 10-5 19z" fill="#f2719f" />)}<circle cx="24" cy="24" r="5" fill="#ffd451" /></>}
      {id === 'summer' && <><path d="M24 43 5 22Q8 5 24 5t19 17z" fill="#ff9f7a" /><path d="M24 43V7M24 43 13 9M24 43 35 9M24 43 6 19M24 43 42 19" stroke="#a84a2a" strokeWidth="2.500" /></>}
      {id === 'fright' && <><path d="M24 14q-19-6-20 10 1 19 20 19t20-19q-1-16-20-10z" fill="#ff8a2b" /><path d="M24 14q-2-6 4-9" fill="none" stroke="#5d8f3c" strokeWidth="4" /><path d="M13 25l6-5 1 6zM35 25l-6-5-1 6zM13 32q11 8 22 0l-4 5-4-3-3 4-4-4-3 3z" fill="#3a1500" /></>}
    </svg>
  );
}
function SeasonPanel() {
  const s = season()!;
  const x = seasonState(s);
  const next = PRIZES[x.taken];
  const [bg, ink, hot] = HUE[s.id];
  const [got, setGot] = useState<string | null>(null);
  const on = decorOn();
  return (
    <div className="relative rounded-3xl p-5 pb-6" style={{ background: bg, color: ink, boxShadow: `inset 0 -5px 0 ${hot}55` }} data-testid="season">
      <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-2xl font-extrabold">{s.name}</h2><p className="mt-0.5">{s.text}</p></div><button className="shrink-0 rounded-full p-2 hover:bg-white/30" onClick={() => set('decor', !on)} aria-label={on ? L('Cacher le décor', 'Hide the decorations') : L('Afficher le décor', 'Show the decorations')} title={on ? L('Cacher le décor', 'Hide the decorations') : L('Afficher le décor', 'Show the decorations')} data-testid="decor">{on ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}</button></div>
      <div className="mt-3 flex items-center gap-3"><Token id={s.id} className="h-12 w-12" /><div className="flex-1"><b className="font-display text-2xl" data-testid="tokens">{x.n}</b> {x.n > 1 ? s.tokens : s.token}<div className="mt-1 h-3 overflow-hidden rounded-full bg-white/50"><div className="h-full rounded-full" style={{ width: `${next ? Math.min(100, (x.n / next.at) * 100) : 100}%`, background: hot }} /></div></div></div>
      <ol className="mt-3 flex justify-between">{PRIZES.map((g, i) => <li key={g.at} title={g.name} className="flex flex-col items-center"><span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: i < x.taken ? hot : 'rgb(255 255 255 / .55)', color: i < x.taken ? '#fff' : hot }}><Gift className="h-4 w-4" /></span><span className="text-sm font-bold">{g.at}</span></li>)}</ol>
      {seasonReady() > 0 ? <button className="mt-3 w-full rounded-2xl px-4 py-2.5 font-display text-lg font-bold" style={{ background: ink, color: bg }} onClick={() => { const g = takeSeason(); if (g) (setGot(g), sfx.victory()); }} data-testid="season-take">{L('Ouvrir le cadeau', 'Open the gift')}</button> : <p className="mt-3">{got ? <b>{L('Reçu :', 'Received:')} {got}.</b> : next ? <>{L('Prochain cadeau :', 'Next gift:')} <b>{next.name}</b>.</> : L('Tous les cadeaux sont à toi.', 'Every gift is yours.')} {L(`Encore ${seasonDays(s)} ${seasonDays(s) > 1 ? 'jours' : 'jour'}.`, `${seasonDays(s)} ${seasonDays(s) > 1 ? 'days' : 'day'} left.`)}</p>}
    </div>
  );
}
/** Décor de saison qui tombe ou flotte. */
export function SeasonDecor() {
  useStore();
  const s = season();
  const bits = useMemo(() => Array.from({ length: 24 }, (_, i) => ({ x: (i * 37.7) % 100, d: 9 + ((i * 53) % 90) / 10, w: -((i * 71) % 180) / 10, k: 0.5 + ((i * 29) % 60) / 60 })), []);
  if (!s || !decorOn()) return null;
  return <div className="hh-decor pointer-events-none fixed inset-0 z-[5] overflow-hidden" aria-hidden data-testid="season-decor">{bits.map((b, i) => <span key={i} className={s.id === 'summer' ? 'hh-rise' : 'hh-fall'} style={{ left: `${b.x}%`, animationDuration: `${b.d}s`, animationDelay: `${b.w}s`, width: 16 * b.k, height: 16 * b.k }}>{s.id === 'winter' ? <svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4.500" fill="#fff" /></svg> : s.id === 'summer' ? <svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="#ffffff66" stroke="#fff" strokeWidth="2" /></svg> : s.id === 'fright' ? <svg viewBox="0 0 20 20"><path d="M10 7l2-2 1 3q4-3 7-1-3 1-3 5-2-2-4-1-1 2-3 4-2-2-3-4-2-1-4 1Q3 8 0 7q3-2 7 1l1-3z" fill="#4a2a63" /></svg> : <svg viewBox="0 0 20 20"><path d="M10 19Q-1 9 7 1l3 3 3-3q8 8-3 18z" fill="#f2719f" /></svg>}</span>)}</div>;
}
