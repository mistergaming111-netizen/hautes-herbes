import { useState } from 'react';
import { MODES, type ModeMeta } from '../data/modes';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { shuffle } from '../lib/random';
import { isDailyDone, loadStats } from '../lib/storage';
import { nextLeg } from '../lib/quad';

const todo = (m: ModeMeta) => !!m.key && !isDailyDone(m.key);

/** Après une partie : un défi du jour encore à faire, et un jeu peu joué. */
export function Suite() {
  const leg = nextLeg();
  const [two] = useState(() => {
    const here = window.location.hash.replace(/^#\/?/, '').split(/[?/]/)[0];
    const { modes } = loadStats();
    const n = (m: ModeMeta) => (m.key ? modes[m.key].played : 0);
    const open = (m: ModeMeta) => !!m.key;
    const rest = shuffle(MODES.filter((m) => m.route !== here && open(m)));
    const a = rest.find(todo);
    const b = rest.filter((m) => m !== a).sort((x, y) => n(x) - n(y))[0];
    return [a, b].filter((m): m is NonNullable<typeof m> => !!m);
  });
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1" data-testid="suite">
      <span className="text-ink-2">{L('Et maintenant ?', 'What next?')}</span>
      {two.map((m) => (
        <button key={m.route} className="rounded-full bg-paper-tint px-4 py-2 font-bold text-ink-1 transition-colors hover:bg-sun hover:text-[#10302a]" onClick={() => { sfx.click(); window.location.hash = `/${m.route}`; }}>
          {m.name}{todo(m) && <span className="font-normal opacity-80"> ({L('défi', 'daily')})</span>}
        </button>
      ))}
      {leg && <a href={leg.url} className="basis-full text-center font-bold underline underline-offset-4" data-testid="quad">{L(`Quadruplé du jour, ${leg.done} sur 4 : ${leg.name}, dans ${leg.game}`, `Today’s grand slam, ${leg.done} of 4: ${leg.name}, in ${leg.game}`)}</a>}
    </div>
  );
}
