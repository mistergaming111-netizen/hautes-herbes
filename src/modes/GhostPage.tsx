import { Check, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Confetti } from '../components/Confetti';
import { PageHead } from '../components/PageHead';
import { PokeImage } from '../components/PokeImage';
import type { ModeMeta } from '../data/modes';
import { sfx } from '../lib/audio';
import { finish, ghost, LAPS, PENALTY, posAt } from '../lib/ghost';
import { L, locale } from '../lib/i18n';
import { quick, type Quick } from '../lib/quick';
import { useProfile } from '../lib/profile';
import { formatDateFr } from '../lib/random';

const secs = (ms: number) => (ms / 1000).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function Ask({ q, onDone }: { q: Quick; onDone: (ok: boolean) => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const choose = (id: string) => { if (pick) return; const ok = id === q.answer; setPick(id); (ok ? sfx.correct : sfx.wrong)(); timer.current = window.setTimeout(() => onDone(ok), ok ? 260 : 900); };
  useEffect(() => { const on = (e: KeyboardEvent) => { const o = q.options[Number(e.key) - 1]; if (o) choose(o.id); }; window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); });
  const pics = q.options.every((o) => o.art && !o.name);
  return (
    <div data-testid="quick" data-answer={import.meta.env.DEV ? q.answer : undefined}>
      <p className={`text-center ${q.art || q.big ? 'text-lg text-ink-2' : 'hh-title py-10 text-3xl'}`}>{q.text}</p>
      <div className="my-3 flex min-h-[120px] items-center justify-center gap-5">{q.art && <PokeImage id={q.art} variant="art" eager className="h-32 w-32" imgClassName={q.dark ? 'brightness-0' : ''} />}{q.big && <b className="hh-title max-w-md text-4xl">{q.big}</b>}</div>
      <div className={`mx-auto grid max-w-2xl gap-2.5 ${pics ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {q.options.map((o, i) => { const good = pick && o.id === q.answer; const bad = pick === o.id && !good; return <button key={o.id} disabled={!!pick} onClick={() => choose(o.id)} data-testid="quick-option" data-id={o.id} aria-label={o.name ?? `${L('Choix', 'Choice')} ${i + 1}`} className={`relative flex items-center gap-3 rounded-2xl p-2.5 text-left font-display text-lg font-bold ${pics ? 'justify-center' : 'min-h-[64px] px-4'} ${good ? 'bg-ok text-white' : bad ? 'bg-ko text-white' : pick ? 'bg-paper-2 opacity-50' : 'bg-paper-2 hover:bg-paper-tint'}`}>{o.art && <PokeImage id={o.art} variant="art" eager className={pics ? 'h-24 w-24' : 'h-12 w-12'} />}{o.color && <span className="h-6 w-6 rounded-full border-2 border-white" style={{ background: o.color }} />}{o.name}{(good || bad) && <span className="absolute right-3 top-3">{good ? <Check strokeWidth={3} /> : <X strokeWidth={3} />}</span>}</button>; })}
      </div>
    </div>
  );
}
export function GhostPage({ meta }: { meta: ModeMeta }) {
  const { profile } = useProfile();
  const [g, setG] = useState(ghost);
  const [phase, setPhase] = useState<'idle' | 'ready' | 'run' | 'end'>('idle');
  const [count, setCount] = useState(3);
  const [asked, setAsked] = useState(0);
  const [end, setEnd] = useState<ReturnType<typeof finish> | null>(null);
  const [now, setNow] = useState(0);
  const t0 = useRef(0);
  const extra = useRef(0);
  const marks = useRef<number[]>([]);
  const last = useRef('');
  const q = useMemo(() => { const x = quick(last.current); last.current = x.id; return x; }, [asked]);
  useEffect(() => { if (phase !== 'ready') return; sfx.tick(); const t = window.setTimeout(() => (count > 1 ? setCount(count - 1) : ((t0.current = performance.now()), setPhase('run'), sfx.throwBall())), 700); return () => window.clearTimeout(t); }, [phase, count]);
  useEffect(() => { if (phase !== 'run') return; const t = window.setInterval(() => setNow(performance.now() - t0.current + extra.current), 60); return () => window.clearInterval(t); }, [phase]);
  const go = () => (sfx.click(), (marks.current = []), (extra.current = 0), setNow(0), setEnd(null), setG(ghost()), setAsked(asked + 1), setCount(3), setPhase('ready'));
  const answer = (ok: boolean) => {
    const t = performance.now() - t0.current + extra.current;
    if (ok) marks.current = [...marks.current, t]; else extra.current += PENALTY;
    if (marks.current.length >= LAPS) { const r = finish(marks.current); setNow(t); setEnd(r); setPhase('end'); (r.won ? sfx.victory : sfx.defeat)(); } else setAsked(asked + 1);
  };
  const mine = marks.current.length;
  const theirs = phase === 'idle' ? 0 : posAt(g.marks, now);
  const total = g.marks[g.marks.length - 1];
  return (
    <section className="mx-auto max-w-4xl px-4 pb-48 pt-10">
      {end?.won && <Confetti fire />}
      <PageHead title={meta.name}><p>{meta.tagline}</p></PageHead>
      <div className="hh-panel p-5 pb-7">
        <div className="mb-3 flex items-baseline justify-between"><b className="font-display text-lg">{phase === 'idle' || phase === 'ready' ? (g.at ? L(`Ton fantôme : ${secs(total)} s, le ${formatDateFr(g.at)}`, `Your ghost: ${secs(total)} s, on ${formatDateFr(g.at)}`) : L(`Fantôme des prairies : ${secs(total)} s`, `Meadow ghost: ${secs(total)} s`)) : phase === 'end' ? (end?.won ? L('Tu arrives en premier', 'You finish first') : L('Il arrive en premier', 'It finishes first')) : mine >= theirs ? L('Tu es devant', 'You’re ahead') : L('Il est devant', 'It’s ahead')}</b><span className="font-display text-2xl font-extrabold tabular-nums text-leaf">{secs(now)} s</span></div>
        {[{ k: 'me', at: mine, el: <Avatar profile={profile} size={44} /> }, { k: 'ghost', at: theirs, el: <svg viewBox="0 0 44 44" className="h-11 w-11"><path d="M6 40V20a16 16 0 0 1 32 0v20l-6-5-5 5-5-5-5 5-5-5z" fill="#e9e1ff" stroke="#5d4a93" strokeWidth="3" strokeLinejoin="round" /><circle cx="17" cy="21" r="3" fill="#5d4a93" /><circle cx="28" cy="21" r="3" fill="#5d4a93" /></svg> }].map(({ k, at, el }) => <div key={k} className="relative mb-1.5 h-14"><div className="absolute inset-x-0 bottom-1 h-4 rounded-full" style={{ background: 'repeating-linear-gradient(90deg, rgb(var(--grass-1)) 0 24px, rgb(var(--leaf-light)) 24px 48px)' }} /><div className="absolute bottom-2" style={{ left: `calc((100% - 44px) * ${at / LAPS})`, transition: k === 'me' ? 'left .25s' : undefined }}>{el}</div></div>)}
      </div>
      <div className="hh-panel mt-4 min-h-[360px] p-5 pb-8 sm:p-6 sm:pb-9">
        {phase === 'idle' && <div className="py-12 text-center"><p className="mx-auto max-w-md text-lg text-ink-2">{L(`${LAPS} bonnes réponses pour finir. Une erreur coûte deux secondes.`, `${LAPS} right answers to finish. A mistake costs two seconds.`)}</p><button className="hh-btn hh-btn-magic mt-6 !px-8 !py-4 !text-lg" onClick={go} data-testid="race">{L('Prendre le départ', 'Start the race')}</button></div>}
        {phase === 'ready' && <p key={count} className="py-20 text-center font-display text-9xl font-extrabold text-leaf">{count}</p>}
        {phase === 'run' && <Ask key={asked} q={q} onDone={answer} />}
        {phase === 'end' && end && <div className="py-8 text-center" data-testid="race-end" data-won={end.won}><h2 className="hh-title text-4xl">{end.won ? L('Nouveau record', 'New record') : L('Le fantôme gagne', 'The ghost wins')}</h2><p className="mt-3 text-lg">{secs(marks.current[LAPS - 1])} s, {end.won ? L(`soit ${secs(end.gap)} s de mieux.`, `${secs(end.gap)} s faster.`) : end.gap < 3000 ? L(`à seulement ${secs(end.gap)} s de lui !`, `only ${secs(end.gap)} s behind!`) : L(`${secs(end.gap)} s derrière lui.`, `${secs(end.gap)} s behind.`)}</p><p className="mt-1 font-bold text-leaf">+{end.berries} {L('baies', 'berries')}</p><button className="hh-btn hh-btn-magic mt-6" onClick={go} data-testid="race">{end.won ? L('Courir contre ce nouveau fantôme', 'Race this new ghost') : L('Revanche', 'Rematch')}</button></div>}
      </div>
    </section>
  );
}
