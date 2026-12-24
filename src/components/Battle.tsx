import { motion } from 'framer-motion';
import { Cherry, RefreshCw, Swords } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { effectiveness, POKE_BY_ID } from '../data/pokemon';
import { TYPES } from '../data/types';
import { sfx } from '../lib/audio';
import { choose, fromMon, loseBattle, strike, winBattle, type Foe, type Unit } from '../lib/battle';
import { team } from '../lib/box';
import { playCry } from '../lib/cry';
import { L, locale } from '../lib/i18n';
import { Confetti } from './Confetti';
import { PokeImage } from './PokeImage';
import { Face, Scene } from './Scene';
import { TypeBadge } from './TypeBadge';

const nm = (u: Unit) => POKE_BY_ID[u.id].name;
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
type Anim = { who: 0 | 1; kind: 'hit' | 'hurt'; type: number } | null;

/** Combat au tour par tour contre un dresseur. */
export function Battle({ foe, onExit, onAgain }: { foe: Foe; onExit: (won: boolean) => void; onAgain?: () => void }) {
  const mine = useRef<Unit[]>(team().map(fromMon));
  const theirs = useRef<Unit[]>(foe.team.map((u) => ({ ...u, pp: [...u.pp] })));
  const [me, setMe] = useState(0);
  const [him, setHim] = useState(0);
  const [log, setLog] = useState(L(`${foe.name} veut se battre !`, `${foe.name} wants to battle!`));
  const [busy, setBusy] = useState(true);
  const [swap, setSwap] = useState(false);
  const [berries, setBerries] = useState(3);
  const [anim, setAnim] = useState<Anim>(null);
  const [pop, setPop] = useState<{ side: 0 | 1; n: number; k: number; eff: number } | null>(null);
  const [end, setEnd] = useState<{ won: boolean; ups: ReturnType<typeof winBattle>['ups']; berries: number } | null>(null);
  const [, draw] = useState(0);
  const on = useRef(true);
  const a = mine.current[me];
  const b = theirs.current[him];

  useEffect(() => {
    on.current = true;
    const t = window.setTimeout(() => { playCry(theirs.current[0].id).catch(() => {}); setBusy(false); setLog(L(`Que doit faire ${nm(mine.current[0])} ?`, `What should ${nm(mine.current[0])} do?`)); }, 1300);
    return () => { on.current = false; window.clearTimeout(t); };
  }, []);
  /** Une attaque, avec son texte et son animation. */
  const hit = async (side: 0 | 1, from: Unit, to: Unit, i: number) => {
    const m = from.moves[i];
    setLog(L(`${nm(from)} utilise ${m.name}.`, `${nm(from)} uses ${m.name}.`));
    setAnim({ who: side, kind: 'hit', type: m.type });
    sfx.throwBall();
    await wait(420);
    const h = strike(from, to, i);
    if (h.dmg) { setAnim({ who: side ? 0 : 1, kind: 'hurt', type: m.type }); setPop({ side: side ? 0 : 1, n: h.dmg, k: performance.now(), eff: h.eff }); (h.eff > 1 ? sfx.caught : sfx.wrong)(); }
    draw((x) => x + 1);
    await wait(520);
    setAnim(null);
    const note = h.miss ? L('Ça passe à côté.', 'It misses.') : h.eff === 0 ? L(`Aucun effet sur ${nm(to)}.`, `No effect on ${nm(to)}.`) : h.eff > 1 ? L('C’est super efficace !', 'It’s super effective!') : h.eff < 1 ? L('Ce n’est pas très efficace.', 'It’s not very effective.') : h.crit ? L('Coup critique !', 'Critical hit!') : '';
    if (note) { setLog(note); await wait(750); }
  };
  const finish = (won: boolean) => {
    if (won) { const r = winBattle(foe); sfx.victory(); setEnd({ won, ups: r.ups, berries: r.berries }); }
    else { const ups = loseBattle(foe); sfx.defeat(); setEnd({ won, ups, berries: 0 }); }
  };
  /** Un tour complet. act : numéro d'attaque, ou action qui laisse l'adversaire jouer seul. */
  const turn = async (act: number | (() => Promise<Unit>)) => {
    if (busy) return;
    setBusy(true);
    setSwap(false);
    let u = a;
    const foeMove = choose(b, a, foe.smart);
    if (typeof act !== 'number') {
      u = await act();
      await hit(1, b, u, choose(b, u, foe.smart));
    } else if (u.st[5] >= b.st[5]) {
      await hit(0, u, b, act);
      if (b.hp > 0 && on.current) await hit(1, b, u, foeMove);
    } else {
      await hit(1, b, u, foeMove);
      if (u.hp > 0 && on.current) await hit(0, u, b, act);
    }
    if (!on.current) return;
    if (b.hp <= 0) {
      setLog(L(`${nm(b)} n’en peut plus.`, `${nm(b)} can’t go on.`));
      await wait(900);
      if (!on.current) return;
      const next = theirs.current.findIndex((x) => x.hp > 0);
      if (next < 0) return finish(true);
      setHim(next);
      playCry(theirs.current[next].id).catch(() => {});
      setLog(L(`${foe.name} envoie ${nm(theirs.current[next])}.`, `${foe.name} sends out ${nm(theirs.current[next])}.`));
      await wait(1000);
    }
    if (!on.current) return;
    if (u.hp <= 0) {
      setLog(L(`${nm(u)} n’en peut plus.`, `${nm(u)} can’t go on.`));
      await wait(900);
      if (!on.current) return;
      if (mine.current.every((x) => x.hp <= 0)) return finish(false);
      setLog(L('Qui prend la relève ?', 'Who’s next?'));
      setSwap(true);
      setBusy(false);
      return;
    }
    setLog(L(`Que doit faire ${nm(u)} ?`, `What should ${nm(u)} do?`));
    setBusy(false);
  };
  const enter = async (i: number) => { setMe(i); const u = mine.current[i]; setLog(L(`À toi, ${nm(u)} !`, `Go, ${nm(u)}!`)); playCry(u.id).catch(() => {}); await wait(900); return u; };
  const pickMon = (i: number) => {
    if (busy || i === me || mine.current[i].hp <= 0) return;
    sfx.click();
    // Remplacer un Pokémon tombé ne coûte pas de tour.
    if (a.hp <= 0) { setSwap(false); setBusy(true); enter(i).then((u) => { if (!on.current) return; setLog(L(`Que doit faire ${nm(u)} ?`, `What should ${nm(u)} do?`)); setBusy(false); }); }
    else turn(() => enter(i));
  };
  const heal = () => turn(async () => { setBerries((n) => n - 1); a.hp = Math.min(a.max, a.hp + Math.round(a.max * 0.5)); sfx.correct(); setLog(L(`${nm(a)} croque une baie et reprend des forces.`, `${nm(a)} munches a berry and recovers.`)); await wait(1000); return a; });
  const card = (u: Unit, all: Unit[], right?: boolean) => {
    const r = u.hp / u.max;
    return (
      <div className={`absolute z-10 w-[46%] max-w-[270px] rounded-2xl bg-paper-3 px-3.5 py-2.5 ${right ? 'bottom-3 right-3' : 'left-3 top-3'}`}>
        <p className="flex items-baseline justify-between gap-2"><b className="truncate font-display text-base sm:text-lg">{nm(u)}</b><span className="shrink-0 text-sm text-ink-2">{L('niv.', 'lv.')} {u.lvl}</span></p>
        <div className="mt-1 h-3 overflow-hidden rounded-full bg-ink-5"><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${r * 100}%`, background: r > 0.5 ? '#2fa85b' : r > 0.2 ? '#f0a92b' : '#d8433f' }} /></div>
        <div className="mt-1.5 flex items-center justify-between gap-1"><span className="flex gap-1">{all.map((x) => <span key={x.key} className={`h-3 w-3 rounded-full ${x.hp > 0 ? 'bg-leaf' : 'bg-ink-4'}`} />)}</span>{right && <span className="text-sm tabular-nums text-ink-2">{u.hp}/{u.max}</span>}</div>
      </div>
    );
  };
  const mon = (u: Unit, side: 0 | 1) => {
    const act = anim?.who === side ? anim : null;
    return (
      <div className={`absolute h-[46%] w-[40%] max-w-[250px] sm:h-[56%] ${side ? 'right-[6%] top-[14%]' : 'bottom-[5%] left-[5%]'}`}>
        <span className="absolute inset-x-[12%] bottom-0 h-[12%] rounded-[50%] bg-black/20" />
        <motion.div key={u.key} className="h-full w-full" initial={{ scale: 0, opacity: 0 }} animate={u.hp <= 0 ? { y: 60, opacity: 0, scale: 0.9 } : act?.kind === 'hit' ? { x: side ? -70 : 70, y: side ? 30 : -30, scale: 1.05, opacity: 1 } : act?.kind === 'hurt' ? { x: [0, -10, 10, -8, 8, 0], y: 0, scale: 1, opacity: [1, 0.4, 1, 0.4, 1] } : { x: 0, y: 0, scale: 1, opacity: 1 }} transition={{ duration: act?.kind === 'hurt' ? 0.45 : 0.24 }}>
          <PokeImage id={u.id} alt={nm(u)} variant="art" shiny={u.shiny} eager className="h-full w-full" imgClassName={side ? '' : '-scale-x-100'} />
        </motion.div>
        {act?.kind === 'hurt' && <motion.svg viewBox="0 0 100 100" className="absolute inset-[18%]" initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 1.5, opacity: 0 }} transition={{ duration: 0.5 }}><path d="M50 2l12 28 30-12-14 30 20 18-30 2-4 30-18-24-24 18 4-30-26-10 26-16-12-28 28 14z" fill={TYPES[act.type].color} /></motion.svg>}
        {pop?.side === side && <motion.span key={pop.k} initial={{ y: 0, opacity: 1, scale: pop.eff > 1 ? 1.5 : 1 }} animate={{ y: -54, opacity: 0 }} transition={{ duration: 1 }} className="absolute left-1/2 top-[20%] -translate-x-1/2 rounded-full bg-paper-3 px-3 py-0.5 font-display text-xl font-extrabold text-ko">−{pop.n}</motion.span>}
      </div>
    );
  };
  return (
    <div className="hh-panel overflow-hidden" data-testid="battle" data-busy={busy}>
      {end?.won && <Confetti fire />}
      <div className="relative h-[340px] overflow-hidden sm:h-[440px]">
        <Scene biome={foe.biome} className="absolute inset-0 h-full w-full" />
        {mon(b, 1)}{mon(a, 0)}
        {card(b, theirs.current)}{card(a, mine.current, true)}
      </div>
      <div className="p-4 pb-6 sm:p-5 sm:pb-7">
        {end ? (
          <div className="text-center" data-testid="battle-end" data-won={end.won}>
            <h2 className="hh-title text-4xl">{end.won ? L(`${foe.name} s’incline`, `You beat ${foe.name}`) : L('Équipe K.-O.', 'Your team is out')}</h2>
            <p className="mt-2 text-ink-2">{end.won ? L(`+${end.berries.toLocaleString(locale())} baies, et ton équipe a beaucoup appris.`, `+${end.berries.toLocaleString(locale())} berries, and your team learned a lot.`) : L('Ton équipe repart quand même avec un peu d’expérience. Regarde les types, puis réessaie.', 'Your team still earned some experience. Check the types and try again.')}</p>
            {end.ups.length > 0 && <ul className="mt-3 flex flex-wrap justify-center gap-2">{end.ups.map(({ m, to }) => <li key={m.uid} className="hh-chip !text-sm">{POKE_BY_ID[m.id].name}, {L('niveau', 'level')} {to}</li>)}</ul>}
            <div className="mt-5 flex flex-wrap justify-center gap-3">{!end.won && onAgain && <button className="hh-btn hh-btn-magic" onClick={onAgain} data-testid="battle-again">{L('Revanche', 'Rematch')}</button>}<button className={`hh-btn ${end.won ? 'hh-btn-magic' : ''}`} onClick={() => onExit(end.won)} data-testid="battle-exit">{L('Continuer', 'Continue')}</button></div>
          </div>
        ) : (
          <>
            <p className="flex min-h-[48px] items-center gap-3 font-display text-lg font-bold" aria-live="polite" data-testid="battle-log"><Face look={foe.look} className="h-11 w-11 shrink-0" /> {log}</p>
            {swap ? (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{mine.current.map((u, i) => <button key={u.key} disabled={busy || i === me || u.hp <= 0} onClick={() => pickMon(i)} className="flex items-center gap-2 rounded-2xl bg-paper-2 p-2 text-left enabled:hover:bg-paper-tint disabled:opacity-45" data-testid="swap-mon"><PokeImage id={u.id} shiny={u.shiny} className="h-14 w-14 shrink-0" /><span className="min-w-0 flex-1"><b className="block truncate font-display">{nm(u)}</b><span className="mt-1 block h-2 overflow-hidden rounded-full bg-ink-5"><span className="block h-full bg-leaf" style={{ width: `${(u.hp / u.max) * 100}%` }} /></span></span></button>)}</div>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {a.moves.map((m, i) => { const t = TYPES[m.type]; const e = effectiveness(m.type, POKE_BY_ID[b.id].types); return <button key={i} disabled={busy || a.pp[i] < 1} onClick={() => turn(i)} className="rounded-2xl px-4 py-3 text-left shadow-[0_4px_0_rgb(0_0_0/.22)] transition active:translate-y-[3px] active:shadow-none disabled:opacity-50" style={{ background: t.color, color: t.dark ? '#1c2620' : '#fff' }} data-testid="move" data-eff={e}><b className="block font-display text-base leading-tight sm:text-lg">{m.name}</b><span className="mt-0.5 flex flex-wrap justify-between gap-x-2 text-sm"><span>{e === 0 ? L('Sans effet', 'No effect') : e > 1 ? L('Efficace', 'Strong') : e < 1 ? L('Faible', 'Weak') : t.name}</span>{m.max < 99 && <span className="tabular-nums">{a.pp[i]}/{m.max}</span>}</span></button>; })}
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button className="hh-btn !px-4 !py-2.5" disabled={busy || a.hp <= 0 || mine.current.length < 2} onClick={() => (sfx.click(), setSwap(!swap))} data-testid="swap">{swap && a.hp > 0 ? <Swords className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />} {swap && a.hp > 0 ? L('Attaquer', 'Attack') : L('Changer', 'Switch')}</button>
              <button className="hh-btn !px-4 !py-2.5" disabled={busy || !berries || a.hp <= 0 || a.hp === a.max} onClick={heal} data-testid="heal"><Cherry className="h-4 w-4" /> {L(`Baie ×${berries}`, `Berry ×${berries}`)}</button>
              <span className="ml-auto flex gap-1">{POKE_BY_ID[b.id].types.map((t) => <TypeBadge key={t} t={t} small />)}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
