import { useMemo, useState } from 'react';
import { Bar, PageHead } from '../components/PageHead';
import { PokeImage } from '../components/PokeImage';
import { Badge } from '../components/Badge';
import { ISLANDS } from '../data/islands';
import type { Route } from '../data/modes';
import { POKEMON } from '../data/pokemon';
import { GENS, REGION } from '../data/types';
import { sfx } from '../lib/audio';
import { foundSet } from '../lib/found';
import { setGen } from '../lib/gen';
import { L, PCT } from '../lib/i18n';
import { isleFree, isleOpen, isles } from '../lib/wild';
import { badges, FINAL, TRIAL_NEEDS } from '../lib/badges';

export function MapPage({ go }: { go: (r: Route, extra?: string) => void }) {
  const found = useMemo(foundSet, []);
  const [sel, setSel] = useState(() => GENS.find((g) => isleOpen(g) && !isleFree(g)) ?? 1);
  const won = useMemo(badges, []);
  const info = useMemo(
    () => Object.fromEntries(GENS.map((g) => {
      const all = POKEMON.filter((p) => p.gen === g);
      return [g, { all, got: all.filter((p) => found.has(p.id)).length }];
    })),
    [found],
  );
  const choose = (g: number) => {
    sfx.click();
    setSel(g);
  };
  const { all, got } = info[sel];
  return (
    <section className="mx-auto max-w-6xl px-4 pb-48 pt-10">
      <PageHead title={L('Carte des régions', 'Region map')}>
        <p>{L(`Neuf îles à libérer, un gardien sur chacune. Tu en as libéré ${isles()}.`, `Nine isles to clear, each with a guardian. You’ve cleared ${isles()}.`)}</p>
      </PageHead>
      <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr]">
        <div className="hh-panel overflow-hidden p-2 pb-3.5">
          <svg viewBox="50 24 960 610" className="w-full rounded-[18px]" style={{ background: '#5bb5dc' }} role="group" aria-label={L('Carte', 'Map')} data-testid="map">
            {[[300, 250], [560, 230], [820, 460], [90, 290], [540, 430], [860, 60], [270, 560], [580, 60]].map(([x, y]) => (
              <path key={x} d={`M${x} ${y}q10-10 20 0t20 0`} stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".55" />
            ))}
            {GENS.map((g) => {
              const i = ISLANDS[g];
              const on = sel === g;
              return (
                <g key={g} transform={`translate(${i.x} ${i.y})`} onClick={() => choose(g)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), choose(g))} tabIndex={0} role="button" aria-pressed={on} aria-label={REGION[g].name} className="cursor-pointer" data-testid={`island-${g}`}>
                  <g style={{ transform: on ? 'translateY(-8px)' : 'none', transition: 'transform .25s' }}>
                    <path d={i.land} transform="translate(0 14)" fill="#2f86b3" opacity=".55" />
                    <path d={i.land} fill="#f7ecc2" stroke="#f7ecc2" strokeWidth="14" strokeLinejoin="round" />
                    <path d={i.land} fill={i.color} />
                    <g style={{ filter: isleOpen(g) ? undefined : 'grayscale(.7)' }}>{i.deco}</g>
                    {isleFree(g) && <path d="M62-34v-40l28 10-28 12" fill="#ffc83d" stroke="#10302a" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />}
                    {!isleOpen(g) && <path d="M52-42h28v20H52zM57-42v-7q0-9 9-9t9 9v7" fill="#fdfffb" stroke="#10302a" strokeWidth="4" strokeLinejoin="round" />}
                    <g transform={`translate(0 ${g === 8 ? 92 : 72})`}>
                      <rect x="-58" y="-19" width="116" height="38" rx="19" fill={on ? '#ffc83d' : '#fdfffb'} />
                      <text textAnchor="middle" y="8" fontSize="23" fontWeight="800" fill="#10302a" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
                        {REGION[g].name}
                      </text>
                    </g>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
        <div className="hh-panel p-6 pb-8" data-testid="map-detail" aria-live="polite">
          <h2 className="hh-title text-4xl">{REGION[sel].name}</h2>
          <p className="mt-2 text-ink-2">{REGION[sel].blurb}</p>
          <p className="mt-5 flex items-baseline justify-between">
            <span>
              <strong className="font-display text-3xl text-leaf">{got}</strong> {L(`sur ${all.length} trouvés`, `of ${all.length} found`)}
            </span>
            <span className="tabular-nums text-ink-2">{Math.round((got / all.length) * 100)}{PCT}</span>
          </p>
          <Bar ratio={got / all.length} className="mt-2" />
          <div className="my-5 flex justify-between">
            {[0, 3, 6].map((k) => (
              <PokeImage key={all[k].id} id={all[k].id} alt={all[k].name} variant="art" className="h-24 w-24" />
            ))}
          </div>
          <div className="flex flex-col gap-3">
            <button className="hh-btn hh-btn-magic" onClick={() => (sfx.click(), go('ile', `/${sel}`))} data-testid="map-explore">
              {isleOpen(sel) ? L('Explorer cette île', 'Explore this isle') : L(`Bats d’abord le gardien de ${REGION[sel - 1].name}`, `Beat the guardian of ${REGION[sel - 1].name} first`)}
            </button>
            <button
              className="hh-btn"
              onClick={() => {
                sfx.click();
                setGen(sel);
                go('classique', '?libre=1');
              }}
              data-testid="map-play"
            >
              {L('Jouer dans cette région', 'Play in this region')}
            </button>
            <button className="hh-btn" disabled={got < TRIAL_NEEDS} onClick={() => (sfx.click(), go('epreuve', `/${sel}`))} data-testid="map-trial">
              <Badge gen={sel} off={!won.has(String(sel))} className="-my-2 h-9 w-9" />
              {got < TRIAL_NEEDS ? L(`Épreuve : encore ${TRIAL_NEEDS - got} Pokémon`, `Trial: ${TRIAL_NEEDS - got} more Pokémon`) : won.has(String(sel)) ? L('Refaire l’épreuve', 'Replay the trial') : L('Tenter l’épreuve du badge', 'Take the badge trial')}
            </button>
            <button className="hh-btn" onClick={() => (sfx.click(), go('pokedex', `?gen=${sel}`))}>
              {L('Voir ses Pokémon', 'See its Pokémon')}
            </button>
          </div>
        </div>
      </div>
      <div className="hh-panel mt-4 flex flex-col items-center gap-4 p-5 pb-7 text-center sm:flex-row sm:text-left" data-testid="league-card">
        <div className="flex-1"><h2 className="hh-title text-2xl">{L('La Ligue des neuf îles', 'The League of the nine isles')}</h2><p className="mt-1 text-ink-2">{isles() === 9 ? L('Les neuf gardiens sont battus. Cinq adversaires t’attendent.', 'All nine guardians are beaten. Five opponents await.') : L(`Elle ouvre quand les neuf gardiens sont battus. Il en reste ${9 - isles()}.`, `It opens once all nine guardians are beaten. ${9 - isles()} to go.`)}</p></div>
        <button className="hh-btn" onClick={() => (sfx.click(), go('ile', '/ligue'))}>{L('Voir la Ligue', 'See the League')}</button>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-9">
        {GENS.map((g) => (
          <button key={g} onClick={() => choose(g)} aria-pressed={sel === g} className={`flex flex-col items-center rounded-2xl px-2 pb-2.5 pt-3 ${sel === g ? 'bg-leaf text-paper' : 'bg-paper-3 hover:bg-paper-tint'}`}>
            <Badge gen={g} off={!won.has(String(g))} className="mb-1.5 h-12 w-12" />
            <span className="block font-display font-bold">{REGION[g].name}</span>
            <span className="text-sm tabular-nums">
              {info[g].got}/{info[g].all.length}
            </span>
          </button>
        ))}
      </div>
      <div className="hh-panel mt-4 flex flex-col items-center gap-4 p-5 pb-7 text-center sm:flex-row sm:text-left" data-testid="final-card">
        <Badge gen={0} off={!won.has(FINAL)} className="h-20 w-20 shrink-0" />
        <div className="flex-1">
          <h2 className="hh-title text-2xl">{L('L’épreuve finale', 'The final trial')}</h2>
          <p className="mt-1 text-ink-2">
            {won.has(FINAL)
              ? L('Tu l’as réussie. Le titre de champion est dans ton profil.', 'You passed it. The champion title is in your profile.')
              : L(`Réunis les 9 badges pour l’ouvrir : tu en as ${GENS.filter((g) => won.has(String(g))).length}. Elle offre un titre qu’on ne peut pas acheter.`, `Collect all 9 badges to open it: you have ${GENS.filter((g) => won.has(String(g))).length}. It awards a title you can’t buy.`)}
          </p>
        </div>
        <button className="hh-btn hh-btn-magic" disabled={!GENS.every((g) => won.has(String(g)))} onClick={() => (sfx.click(), go('epreuve', `/${FINAL}`))}>
          {L('Entrer', 'Enter')}
        </button>
      </div>
    </section>
  );
}
