import { ArrowLeft, Footprints, Lock, Swords } from 'lucide-react';
import { useState } from 'react';
import { Battle } from '../components/Battle';
import { EncounterModal } from '../components/Encounter';
import { PageHead } from '../components/PageHead';
import { PokeImage } from '../components/PokeImage';
import { biomeColor, Face, Scene } from '../components/Scene';
import { ISLANDS } from '../data/islands';
import type { Route } from '../data/modes';
import { REGION } from '../data/types';
import { natives, zonesOf } from '../data/zones';
import { sfx } from '../lib/audio';
import { elite, ELITES, guardian, leagueOpen, leagueStep, sparring, trainer, type Foe } from '../lib/battle';
import { box, levelOf, team } from '../lib/box';
import { foundSet } from '../lib/found';
import { L } from '../lib/i18n';
import { useStore } from '../lib/store';
import { beaten, guardReady, isleFree, isleOpen, pending, search, seenIn, TO_TRAINER, tracks, zoneOpen } from '../lib/wild';

/** Étapes le long du chemin, dans le repère de l'île (centre 0 0). */
const PATH = [[-66, 26], [-30, 40], [14, 26], [48, 40], [66, 4]];
type Go = (r: Route, extra?: string) => void;
export function IslePage({ param, go }: { param: string | null; go: Go }) {
  useStore();
  const [foe, setFoe] = useState<Foe | null>(null);
  const [k, setK] = useState(0);
  const league = param === 'ligue';
  if (!box().length) return <section className="mx-auto max-w-3xl px-4 pb-48 pt-10"><PageHead title={L('Pas sans un compagnon', 'Not without a partner')}><p>{L('Choisis d’abord le Pokémon qui partira avec toi.', 'First choose the Pokémon that will travel with you.')}</p></PageHead><button className="hh-btn hh-btn-magic" onClick={() => go('equipe')}>{L('Choisir mon compagnon', 'Choose my partner')}</button></section>;
  if (foe) return <section className="mx-auto max-w-4xl px-3 pb-44 pt-6"><Battle key={k} foe={foe} onAgain={() => setK(k + 1)} onExit={(won) => { setFoe(league && won && foe.id !== 'e4' ? elite(leagueStep()) : null); setK(k + 1); }} /></section>;
  if (league) return <League onFight={() => (sfx.click(), setK(k + 1), setFoe(elite(leagueStep())))} go={go} />;
  return <Isle gen={Math.min(9, Math.max(1, Number(param) || 1))} go={go} onFight={(f) => (sfx.click(), setK(k + 1), setFoe(f))} />;
}
function Isle({ gen, go, onFight }: { gen: number; go: Go; onFight: (f: Foe) => void }) {
  const zones = zonesOf(gen);
  const open = isleOpen(gen);
  const firstLeft = zones.findIndex((z) => zoneOpen(z) && !beaten(z.id));
  const [sel, setSel] = useState(firstLeft >= 0 ? firstLeft : guardReady(gen) ? 4 : 0);
  const [meet, setMeet] = useState(false);
  const [note, setNote] = useState('');
  const isle = ISLANDS[gen];
  const found = foundSet();
  const z = zones[Math.min(sel, 3)];
  const boss = sel === 4;
  const ok = boss ? guardReady(gen) : zoneOpen(z);
  const lead = team().reduce((n, m) => Math.max(n, levelOf(m.xp)), 1);
  const seen = Math.min(TO_TRAINER, seenIn(z.id));
  const guard = guardian(gen);
  const look = () => {
    if (pending()) return sfx.click(), setMeet(true);
    const r = search(z);
    if (!r) return;
    sfx.rustle(1);
    if (r.wild) (setNote(''), window.setTimeout(() => setMeet(true), 250));
    else (sfx.correct(), setNote(r.egg ? L('Un œuf mystère était caché là ! Il t’attend à l’accueil.', 'A mystery egg was hidden here! It’s waiting on the home page.') : L(`Un buisson plein : +${r.berries} baies.`, `A full bush: +${r.berries} berries.`)));
  };
  const locals = natives(z);
  return (
    <section className="mx-auto max-w-6xl px-4 pb-48 pt-8">
      <button className="hh-btn-ghost mb-4" onClick={() => (sfx.click(), go('carte'))}><ArrowLeft className="h-4 w-4" /> {L('Toutes les îles', 'All isles')}</button>
      <PageHead title={REGION[gen].name}><p>{!open ? L(`Le chemin s’ouvre quand le gardien de ${REGION[gen - 1].name} est battu.`, `The way opens once the guardian of ${REGION[gen - 1].name} is beaten.`) : isleFree(gen) ? L('Île libérée. Des légendaires y passent parfois.', 'Isle cleared. Legendaries sometimes pass through.') : L('Explore les quatre zones, bats le dresseur de chacune, puis le gardien.', 'Explore the four zones, beat each trainer, then the guardian.')}</p></PageHead>
      <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <div className="hh-panel overflow-hidden p-2 pb-3.5">
          <svg viewBox={gen === 8 ? '-130 -98 260 196' : '-130 -86 260 172'} className="w-full rounded-[18px]" style={{ background: '#5bb5dc' }} data-testid="isle">
            {[[-118, -60], [84, -66], [-112, 66], [90, 66], [-20, -76]].map(([x, y]) => <path key={x} d={`M${x} ${y}q5-5 10 0t10 0`} stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".6" />)}
            <g transform="scale(1.16)"><path d={isle.land} transform="translate(0 7)" fill="#2f86b3" opacity=".55" /><path d={isle.land} fill="#f7ecc2" stroke="#f7ecc2" strokeWidth="9" strokeLinejoin="round" /><path d={isle.land} fill={isle.color} /><g opacity=".9" transform="translate(0 -8)">{isle.deco}</g></g>
            <g transform={gen === 8 ? 'translate(0 14) scale(.72 1)' : undefined}>
              <path d={`M${PATH.map((p) => p.join(' ')).join('L')}`} fill="none" stroke="#fff8e0" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" /><path d={`M${PATH.map((p) => p.join(' ')).join('L')}`} fill="none" stroke="#a9793f" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" />
            </g>
            {PATH.map(([px, y], i) => {
              const x = gen === 8 ? px * 0.72 : px;
              const yy = gen === 8 ? y + 14 : y;
              const free = i === 4 ? isleFree(gen) : beaten(zones[i].id);
              const can = i === 4 ? guardReady(gen) : zoneOpen(zones[i]);
              return (
                <g key={i} transform={`translate(${x} ${yy})`} role="button" tabIndex={0} aria-label={i === 4 ? guard.name : zones[i].name} aria-pressed={sel === i} onClick={() => (sfx.click(), setSel(i), setNote(''))} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSel(i))} className="cursor-pointer" data-testid="isle-node" data-state={free ? 'free' : can ? 'open' : 'locked'}>
                  <circle r="19" fill="transparent" />{sel === i && <circle r="17" fill="none" stroke="#fff" strokeWidth="3" />}
                  <circle r="13" fill={free ? '#2f9e5b' : can ? '#ffc83d' : '#8aa3a0'} stroke="#10302a" strokeWidth="2.500" />
                  {free ? <path d="M-5 0l4 4 7-8" stroke="#fff" strokeWidth="3.500" fill="none" strokeLinecap="round" strokeLinejoin="round" /> : can ? i === 4 ? <path d="M-7 5V-5l4 4 3-6 3 6 4-4V5z" fill="#10302a" /> : <text textAnchor="middle" y="5" fontSize="14" fontWeight="800" fill="#10302a">{i + 1}</text> : <path d="M-4 0h8v6h-8zM-2.500 0v-3q0-2.500 2.500-2.500T2.500-3v3" fill="#fff" stroke="#fff" strokeWidth="1.500" />}
                </g>
              );
            })}
          </svg>
        </div>
        <div className="hh-panel flex flex-col overflow-hidden" data-testid="isle-panel">
          <div className="relative h-36"><Scene biome={z.biome} className="h-full w-full" />{!ok && <span className="absolute inset-0 flex items-center justify-center bg-[#0b1f1a]/55"><Lock className="h-10 w-10 text-white" /></span>}</div>
          <div className="flex flex-1 flex-col p-5 pb-7">
            {boss ? (
              <>
                <div className="flex items-center gap-4"><Face look={guard.look} className="h-20 w-20" /><div><h2 className="hh-title text-3xl">{guard.name}</h2><p className="text-ink-2">{guard.title}</p></div></div>
                <p className="mt-4 text-ink-2">{ok ? L(`${guard.team.length} Pokémon, jusqu’au niveau ${Math.max(...guard.team.map((u) => u.lvl))}. Ton plus fort est au niveau ${lead}.`, `${guard.team.length} Pokémon, up to level ${Math.max(...guard.team.map((u) => u.lvl))}. Your strongest is level ${lead}.`) : L('Bats d’abord les dresseurs des quatre zones.', 'Beat the trainers of all four zones first.')}</p>
                {ok && <div className="mt-3 flex flex-wrap rounded-2xl px-2" style={{ background: biomeColor(z.biome) }}>{guard.team.map((u) => <PokeImage key={u.key} id={u.id} className="h-16 w-16" imgClassName={isleFree(gen) ? '' : 'brightness-0 opacity-60'} />)}</div>}
                <button className="hh-btn hh-btn-magic mt-auto" disabled={!ok} onClick={() => onFight(guard)} data-testid="fight"><Swords className="h-5 w-5" /> {isleFree(gen) ? L('Le défier encore', 'Challenge again') : L('Défier le gardien', 'Challenge the guardian')}</button>
              </>
            ) : (
              <>
                <h2 className="hh-title text-3xl">{z.name}</h2>
                <p className="mt-1 text-ink-2">{ok ? L(`Niveaux ${Math.max(2, z.level - 2)} à ${z.level + 2}. Habitants trouvés : ${locals.filter((p) => found.has(p.id)).length} sur ${locals.length}.`, `Levels ${Math.max(2, z.level - 2)} to ${z.level + 2}. ${locals.filter((p) => found.has(p.id)).length} of ${locals.length} locals already found.`) : L('Bats le dresseur de la zone précédente pour passer.', 'Beat the previous zone’s trainer to get through.')}</p>
                <div className="mt-3 flex overflow-hidden rounded-2xl px-2" style={{ background: biomeColor(z.biome) }}>{locals.slice(0, 6).map((p) => <PokeImage key={p.id} id={p.id} alt={found.has(p.id) ? p.name : ''} className="h-14 w-14 shrink-0" imgClassName={found.has(p.id) ? '' : 'brightness-0 opacity-50'} />)}</div>
                <div className="mt-auto flex flex-col gap-3 pt-4">
                  {note && <p className="rounded-2xl bg-paper-tint px-4 py-2.5 font-bold" data-testid="note">{note}</p>}
                  <button className="hh-btn hh-btn-magic" disabled={!ok || (tracks() < 1 && !pending())} onClick={look} data-testid="search"><Footprints className="h-5 w-5" /> {pending() ? L('Un Pokémon t’attend', 'A Pokémon is waiting') : L('Suivre une trace', 'Follow a track')}<span className="rounded-full bg-black/10 px-2 text-sm">{tracks()}</span></button>
                  {tracks() < 1 && <p className="text-sm text-ink-2">{L('Plus de traces. Chaque partie jouée en fait apparaître une.', 'No tracks left. Every game you play reveals one.')} <button className="font-bold text-leaf underline" onClick={() => go('classique')}>{L('Jouer', 'Play')}</button></p>}
                  <button className="hh-btn !justify-start" disabled={!ok || seen < TO_TRAINER} onClick={() => onFight(beaten(z.id) ? sparring(z, lead) : trainer(z))} data-testid="fight"><Face look={trainer(z).look} className="-my-1.5 h-9 w-9" /> {beaten(z.id) ? L('Combat d’entraînement', 'Practice battle') : seen < TO_TRAINER ? L(`${trainer(z).name} se montrera après ${TO_TRAINER - seen} ${TO_TRAINER - seen > 1 ? 'rencontres' : 'rencontre'}`, `${trainer(z).name} shows up after ${TO_TRAINER - seen} encounter${TO_TRAINER - seen > 1 ? 's' : ''}`) : L(`Combattre ${trainer(z).name}`, `Battle ${trainer(z).name}`)}</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <EncounterModal open={meet} onClose={() => setMeet(false)} />
    </section>
  );
}
function League({ onFight, go }: { onFight: () => void; go: Go }) {
  const at = leagueStep();
  return (
    <section className="mx-auto max-w-5xl px-4 pb-48 pt-8">
      <button className="hh-btn-ghost mb-4" onClick={() => (sfx.click(), go('carte'))}><ArrowLeft className="h-4 w-4" /> {L('Toutes les îles', 'All isles')}</button>
      <PageHead title={L('La Ligue des neuf îles', 'The League of the nine isles')}><p>{leagueOpen() ? L('Cinq adversaires à la suite. Une défaite ramène au début.', 'Five opponents in a row. One loss takes you back to the start.') : L('Bats les neuf gardiens pour entrer.', 'Beat all nine guardians to enter.')}</p></PageHead>
      <ol className="grid gap-3 sm:grid-cols-5">{Array.from({ length: ELITES }, (_, i) => { const e = elite(i); return <li key={i} className={`hh-panel p-4 pb-6 text-center ${i === at && leagueOpen() ? 'shadow-leaf' : ''}`}><Face look={e.look} className={`mx-auto h-24 w-24 ${leagueOpen() ? '' : 'grayscale'}`} /><b className="mt-3 block font-display text-lg">{e.name}</b><span className="block text-sm text-ink-2">{e.title}</span><span className="mt-2 block text-sm font-bold text-leaf">{i < at || beaten('e4') ? L('Battu', 'Beaten') : ''}</span></li>; })}</ol>
      <button className="hh-btn hh-btn-magic mt-6 !px-8 !py-4 !text-lg" disabled={!leagueOpen()} onClick={onFight} data-testid="league-fight"><Swords className="h-5 w-5" /> {at ? L(`Reprendre contre ${elite(at).name}`, `Resume against ${elite(at).name}`) : L('Entrer dans l’arène', 'Enter the arena')}</button>
    </section>
  );
}
