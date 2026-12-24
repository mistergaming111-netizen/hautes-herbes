import { L } from '../lib/i18n';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { Search, CornerDownLeft } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtNum, POKEMON } from '../data/pokemon';
import type { Pokemon } from '../data/types';
import { sfx } from '../lib/audio';
import { normalize } from '../lib/text';
import { PokeImage } from './PokeImage';

interface Props {
  onSelect: (c: Pokemon) => void;
  exclude?: ReadonlySet<string> | readonly string[];
  disabled?: boolean;
  placeholder?: string;
  pool?: Pokemon[];
  autoFocus?: boolean;
  shake?: number;
  /** liste sans images (Survie) */
  textOnly?: boolean;
}

export function PokeSearch({ onSelect, exclude, disabled, placeholder = L('Tape le nom d’un Pokémon…', 'Type a Pokémon name…'), pool = POKEMON, autoFocus = true, shake = 0, textOnly }: Props) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const [above, setAbove] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const controls = useAnimationControls();

  useEffect(() => {
    if (shake) void controls.start({ x: [0, -10, 10, -7, 7, -3, 0], transition: { duration: 0.45 } });
  }, [shake, controls]);

  const excluded = useMemo(() => new Set(exclude ?? []), [exclude]);

  const results = useMemo(() => {
    const n = normalize(q);
    if (!n) return [];
    const avail = pool.filter((p) => !excluded.has(p.id));
    // Un nom exact passe devant ceux qui commencent pareil (Mew avant Mewtwo).
    const starts = avail.filter((p) => normalize(p.name).startsWith(n)).sort((a, b) => Number(normalize(b.name) === n) - Number(normalize(a.name) === n));
    const contains = avail.filter((p) => !starts.includes(p) && normalize(p.name).includes(n));
    // Le nom dans l'autre langue fonctionne aussi, en dernier recours.
    const other = avail.filter((p) => !starts.includes(p) && !contains.includes(p) && normalize(p.alt).startsWith(n));
    return [...starts, ...contains, ...other].slice(0, 8);
  }, [q, pool, excluded]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    if (autoFocus && !disabled) inputRef.current?.focus({ preventScroll: true });
  }, [autoFocus, disabled]);

  // Pas assez de place sous le champ : la liste s'ouvre au-dessus.
  useEffect(() => {
    const r = inputRef.current?.getBoundingClientRect();
    if (open && r) setAbove(window.innerHeight - r.bottom < 300 && r.top > 380);
  }, [open, q]);

  const choose = (c: Pokemon) => {
    onSelect(c);
    setQ('');
    setOpen(false);
    inputRef.current?.focus({ preventScroll: true });
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (a + 1) % results.length);
      sfx.hover();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (a - 1 + results.length) % results.length);
      sfx.hover();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  useEffect(() => {
    const el = listRef.current?.children[active] as HTMLElement | undefined;
    el?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  return (
    <motion.div animate={controls} className="relative z-30 w-full">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-3" />
        <input
          ref={inputRef}
          value={q}
          disabled={disabled}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKey}
          placeholder={disabled ? L('Partie terminée', 'Game over') : placeholder}
          className="hh-input pl-12 pr-12"
          autoComplete="off"
          spellCheck={false}
          aria-label={L('Rechercher un Pokémon', 'Search for a Pokémon')}
          aria-autocomplete="list"
          aria-expanded={open && results.length > 0}
          role="combobox"
          data-testid="poke-search"
        />
        <CornerDownLeft className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
      </div>
      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.ul
            ref={listRef}
            role="listbox"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className={`hh-panel no-scrollbar !absolute left-0 right-0 ${above ? 'bottom-full mb-2' : 'top-full mt-2'} max-h-72 overflow-y-auto !rounded-[20px] p-2`}
          >
            {results.map((c, i) => (
              <li key={c.id} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(c)}
                  onMouseEnter={() => setActive(i)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left ${i === active ? 'bg-paper-tint' : ''}`}
                >
                  {!textOnly && <PokeImage id={c.id} className="h-11 w-11 shrink-0" />}
                  <span className="flex-1 font-bold">{c.name}</span>
                  <span className="text-xs tabular-nums text-ink-3">{fmtNum(c)}</span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
