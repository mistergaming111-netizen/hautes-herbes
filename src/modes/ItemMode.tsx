import { Check, Flag, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Confetti } from '../components/Confetti';
import { ModeShell } from '../components/ModeShell';
import { endlessLabel, ShareRow } from '../components/ShareRow';
import { ITEMS, type ItemCat } from '../data/items';
import type { ModeMeta } from '../data/modes';
import { itemUrl } from '../data/pokemon';
import { sfx } from '../lib/audio';
import { foundIn, shareHead } from '../lib/brand';
import { getLang, L, locale } from '../lib/i18n';
import { hashString, mulberry32, pick, playKey } from '../lib/random';
import { loadDaily, pointsForAttempts, recordResult, saveDaily } from '../lib/storage';
import { normalize } from '../lib/text';
import { compactTrail } from '../lib/trail';

interface Item {
  id: string;
  name: string;
  cat: ItemCat;
  price: number;
}
const LIST: Item[] = ITEMS.map(([id, fr, en, cat, price]) => ({ id, name: getLang() === 'en' ? en : fr, cat, price }));
const BY_ID = Object.fromEntries(LIST.map((i) => [i.id, i]));
const BLUR = [11, 8, 5.5, 3.5, 1.5, 0];
const LETTER_AT = 4;
const FAMILY: Record<ItemCat, string> = {
  ball: L('Balls', 'Balls'), heal: L('Soins', 'Healing'), train: L('Entraînement', 'Training'), battle: L('Combat', 'Battle'), evolution: L('Évolution', 'Evolution'),
  held: L('Objets à tenir', 'Held items'), field: L('Exploration', 'Exploration'), berry: L('Baies', 'Berries'), loot: L('Objets à vendre', 'Valuables'),
};

interface State {
  seed: number;
  guesses: string[];
  won: boolean;
  gaveUp: boolean;
}
const fresh = (seed = Math.floor(Math.random() * 2 ** 31)): State => ({ seed, guesses: [], won: false, gaveUp: false });
const today = () => loadDaily<State>('item') ?? fresh(hashString(`herbes-item-${playKey()}`));

const Icon = ({ id, className = 'h-10 w-10' }: { id: string; className?: string }) => <img src={itemUrl(id)} alt="" loading="lazy" className={`pixelated object-contain ${className}`} />;

function ItemSearch({ onSelect, exclude }: { onSelect: (i: Item) => void; exclude: string[] }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const results = useMemo(() => {
    const n = normalize(q);
    return n ? LIST.filter((i) => !exclude.includes(i.id) && normalize(i.name).includes(n)).slice(0, 8) : [];
  }, [q, exclude]);
  const choose = (i: Item) => {
    onSelect(i);
    setQ('');
    setActive(0);
    ref.current?.focus();
  };
  return (
    <div className="relative z-30">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" />
      <input
        ref={ref}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, results.length - 1));
          if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0));
          if (e.key === 'Enter' && results[active]) choose(results[active]);
        }}
        placeholder={L('Tape le nom d’un objet…', 'Type an item name…')}
        className="hh-input pl-12"
        aria-label={L('Rechercher un objet', 'Search for an item')}
        data-testid="item-search"
        autoComplete="off"
      />
      {results.length > 0 && (
        <ul className="hh-panel absolute inset-x-0 top-full mt-2 max-h-96 overflow-y-auto !rounded-[20px] p-2" role="listbox">
          {results.map((i, k) => (
            <li key={i.id} role="option" aria-selected={k === active}>
              <button onMouseEnter={() => setActive(k)} onClick={() => choose(i)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left font-bold ${k === active ? 'bg-paper-tint' : ''}`}>
                <Icon id={i.id} className="h-9 w-9" /> {i.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ItemMode({ meta }: { meta: ModeMeta }) {
  const [daily, setDailyState] = useState(true);
  const [state, setState] = useState<State>(today);
  const target = useMemo(() => pick(LIST, mulberry32(state.seed)), [state.seed]);
  const done = state.won || state.gaveUp;
  const wrong = state.guesses.filter((id) => id !== target.id).length;
  const points = state.won ? Math.round(pointsForAttempts(state.guesses.length) * (daily ? 1.5 : 1)) : 0;

  useEffect(() => {
    if (daily) saveDaily('item', { ...state, done });
  }, [state, daily, done]);

  const load = (d: boolean) => {
    sfx.click();
    setDailyState(d);
    setState(d ? today() : fresh());
  };
  const guess = (i: Item) => {
    if (done) return;
    const won = i.id === target.id;
    const guesses = [i.id, ...state.guesses];
    setState({ ...state, guesses, won });
    if (!won) return sfx.wrong();
    sfx.victory();
    recordResult({ mode: 'item', won, daily, attempts: guesses.length, points: pointsForAttempts(guesses.length) * (daily ? 1.5 : 1) });
  };
  const giveUp = () => {
    sfx.defeat();
    setState((s) => ({ ...s, gaveUp: true }));
    recordResult({ mode: 'item', won: false, daily, points: 0, attempts: state.guesses.length, flags: ['giveup'] });
  };

  const facts: [string, string][] = [
    [L('Famille', 'Family'), FAMILY[target.cat]],
    [L('Prix en boutique', 'Shop price'), target.price.toLocaleString(locale())],
    [L('Première lettre', 'First letter'), wrong >= LETTER_AT || done ? target.name[0] : L(`dans ${LETTER_AT - wrong} essai${LETTER_AT - wrong > 1 ? 's' : ''}`, `in ${LETTER_AT - wrong} guess${LETTER_AT - wrong > 1 ? 'es' : ''}`)],
  ];

  return (
    <ModeShell meta={meta} daily={daily} onDailyChange={(d) => d !== daily && load(d)} gen={false}>
      <Confetti fire={state.won} />
      <div className="hh-panel mx-auto flex max-w-2xl flex-col items-center gap-6 p-5 pb-8 sm:flex-row sm:p-7" data-testid="item-board">
        <div className="flex h-52 w-52 shrink-0 items-center justify-center overflow-hidden rounded-[18px] bg-[#e3f1e4]">
          <img
            // Un nouvel objet repart d'une image déjà floue, sans transition depuis l'objet précédent.
            key={target.id}
            src={itemUrl(target.id)}
            alt={done ? target.name : ''}
            className="pixelated h-40 w-40 object-contain transition-[filter] duration-700"
            style={{ filter: `blur(${done ? 0 : BLUR[Math.min(wrong, BLUR.length - 1)]}px)` }}
            data-testid="item-icon"
          />
        </div>
        <div className="w-full">
          {done && (
            <>
              <p className={`font-display text-lg font-bold ${state.won ? 'text-ok' : 'text-ko'}`}>{state.won ? L(`Trouvé ! +${points} points`, `Found it! +${points} points`) : L('Raté, c’était', 'Missed it, it was')}</p>
              <h2 className="hh-title mb-3 text-3xl sm:text-4xl">{target.name}</h2>
            </>
          )}
          <dl className="divide-y-2 divide-ink-5">
            {facts.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 py-3">
                <dt className="text-ink-2">{k}</dt>
                <dd className="text-right font-display text-lg font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {!done && (
        <div className="mx-auto mt-6 max-w-xl space-y-4">
          <ItemSearch onSelect={guess} exclude={state.guesses} />
          {state.guesses.length > 0 && (
            <div className="flex justify-center">
              <button className="hh-btn-ghost" onClick={giveUp} data-testid="giveup-btn">
                <Flag className="h-4 w-4" /> {L('Abandonner', 'Give up')}
              </button>
            </div>
          )}
        </div>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-2" data-testid="item-trail">
        {state.guesses.map((id) => (
          <span key={id} className={`flex items-center gap-1.5 rounded-2xl bg-paper-3 py-1 pl-1 pr-3 text-sm font-bold ${id === target.id ? 'text-ok' : 'text-ink-2'}`}>
            <Icon id={id} className="h-9 w-9" /> {BY_ID[id]?.name} {id === target.id ? <Check className="h-4 w-4" /> : <X className="h-4 w-4 text-ko" />}
          </span>
        ))}
      </div>
      {done && (
        <div className="hh-panel mx-auto mt-8 max-w-2xl p-6 pb-8" data-testid="item-result">
          <ShareRow
            text={[shareHead(meta.name, daily), state.won ? foundIn(state.guesses.length) : L('Resté au fond du sac', 'Lost at the bottom of the bag'), compactTrail([...state.guesses].reverse().map((id) => id === target.id))].join('\n')}
            onNext={() => load(false)}
            nextLabel={daily ? endlessLabel() : L('Objet suivant', 'Next item')}
          />
        </div>
      )}
    </ModeShell>
  );
}
