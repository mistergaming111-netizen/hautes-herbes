import { motion } from 'framer-motion';
import { ChevronRight, Heart, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '../components/Badge';
import { SilhouetteView, ZoomView } from '../components/Clues';
import { Confetti } from '../components/Confetti';
import { PokeImage } from '../components/PokeImage';
import { TypeBadge } from '../components/TypeBadge';
import type { Route } from '../data/modes';
import { fmtWeight, POKE_BY_ID, POKEMON, statTotal } from '../data/pokemon';
import { GENS, REGION, type Pokemon } from '../data/types';
import { sfx } from '../lib/audio';
import { badges, FINAL, TRIAL_NEEDS, winBadge } from '../lib/badges';
import { playCry } from '../lib/cry';
import { foundSet } from '../lib/found';
import { L } from '../lib/i18n';
import { isMuted } from '../lib/mixer';
import { shuffle } from '../lib/random';

type Kind = 'shadow' | 'zoom' | 'cry' | 'type' | 'heavy' | 'strong' | 'evo';
interface Question {
  kind: Kind;
  text: string;
  target: Pokemon;
  choices: Pokemon[];
  /** réponses montrées en images (sinon en noms) */
  pictures: boolean;
  origin: { x: number; y: number };
}

function build(pool: Pokemon[], n: number): Question[] {
  const kinds: Kind[] = ['shadow', 'zoom', 'type', 'heavy', 'evo', 'strong', ...(isMuted() ? [] : (['cry', 'cry'] as Kind[]))];
  const plan = shuffle([...kinds, ...kinds]).slice(0, n);
  const deck = shuffle(pool);
  let at = 0;
  const next = (ok: (p: Pokemon) => boolean = () => true) => {
    for (let i = 0; i < deck.length; i++) {
      const p = deck[(at + i) % deck.length];
      if (ok(p)) {
        at = (at + i + 1) % deck.length;
        return p;
      }
    }
    return null;
  };
  const others = (not: (p: Pokemon) => boolean, k = 3) => shuffle(pool.filter((p) => !not(p))).slice(0, k);
  return plan.map((want): Question => {
    let kind = want;
    let target = next()!;
    let bad: Pokemon[] = [];
    let text = '';
    if (kind === 'evo') {
      const from = next((p) => p.evolvesTo.some((id) => pool.includes(POKE_BY_ID[id])));
      if (from) {
        target = POKE_BY_ID[from.evolvesTo.find((id) => pool.includes(POKE_BY_ID[id]))!];
        bad = others((p) => p === from || from.evolvesTo.includes(p.id));
        text = L(`En quoi évolue ${from.name} ?`, `What does ${from.name} evolve into?`);
      } else kind = 'shadow';
    }
    if (kind === 'type') {
      const t = target.types[target.types.length - 1];
      bad = others((p) => p.types.includes(t));
      text = L('Lequel est de ce type ?', 'Which one is this type?');
    }
    if (kind === 'heavy' || kind === 'strong') {
      const v = kind === 'heavy' ? (p: Pokemon) => p.weight : statTotal;
      const four = [target, ...others((p) => v(p) === v(target))].sort((a, b) => v(b) - v(a));
      target = four[0];
      bad = four.slice(1).filter((p) => v(p) < v(target));
      text = kind === 'heavy' ? L('Lequel est le plus lourd ?', 'Which one is the heaviest?') : L('Lequel a les meilleures statistiques au total ?', 'Which one has the highest total stats?');
    }
    if (!bad.length) bad = others((p) => p === target);
    if (!text) text = kind === 'cry' ? L('À qui est ce cri ?', 'Whose cry is this?') : kind === 'zoom' ? L('Qui est-ce, de très près ?', 'Who is this, up close?') : L('À qui est cette ombre ?', 'Whose shadow is this?');
    return { kind, text, target, choices: shuffle([target, ...bad]), pictures: ['cry', 'type', 'heavy', 'strong'].includes(kind), origin: { x: 35 + Math.random() * 30, y: 30 + Math.random() * 35 } };
  });
}

/** Épreuve de région : huit questions variées, trois cœurs, un badge à la clé. */
export function Trial({ id, go }: { id: string | null; go: (r: Route, extra?: string) => void }) {
  const final = id === FINAL;
  const gen = final ? 0 : GENS.includes(Number(id)) ? Number(id) : 1;
  const total = final ? 12 : 8;
  const lives = final ? 2 : 3;
  const pool = useMemo(() => (final ? POKEMON : POKEMON.filter((p) => p.gen === gen)), [final, gen]);
  const open = useMemo(() => {
    const found = foundSet();
    const won = badges();
    return final ? GENS.every((g) => won.has(String(g))) : pool.filter((p) => found.has(p.id)).length >= TRIAL_NEEDS;
  }, [final, pool]);
  const [quiz, setQuiz] = useState<Question[] | null>(null);
  const [at, setAt] = useState(0);
  const [misses, setMisses] = useState(0);
  const [picked, setPicked] = useState<Pokemon | null>(null);
  const [end, setEnd] = useState<{ won: boolean; prize: number } | null>(null);
  const name = final ? L('L’épreuve finale', 'The final trial') : L(`Épreuve de ${REGION[gen].name}`, `${REGION[gen].name} trial`);

  const start = () => {
    sfx.click();
    setQuiz(build(pool, total));
    setAt(0);
    setMisses(0);
    setPicked(null);
    setEnd(null);
  };
  const q = quiz?.[at];
  const answer = (p: Pokemon) => {
    if (!q || picked) return;
    setPicked(p);
    if (p === q.target) sfx.correct();
    else {
      sfx.wrong();
      setMisses((m) => m + 1);
    }
  };
  const next = () => {
    if (misses >= lives) {
      sfx.defeat();
      return setEnd({ won: false, prize: 0 });
    }
    if (at + 1 >= total) {
      sfx.victory();
      return setEnd({ won: true, prize: winBadge(final ? FINAL : String(gen)) });
    }
    sfx.click();
    setPicked(null);
    setAt(at + 1);
  };

  if (!open || !quiz || end)
    return (
      <section className="mx-auto max-w-xl px-4 pb-48 pt-10 text-center">
        <Confetti fire={!!end?.won} />
        <div className="hh-panel p-7 pb-10 sm:p-10" data-testid={end ? 'trial-end' : 'trial-intro'}>
          <motion.div key={String(end?.won)} initial={{ scale: end?.won ? 0.2 : 1, rotate: end?.won ? -60 : 0 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 11 }} className="mx-auto w-44">
            <Badge gen={gen} off={!end?.won && !badges().has(final ? FINAL : String(gen))} className="w-full" />
          </motion.div>
          <h1 className="hh-title mt-4 text-4xl sm:text-5xl">{end ? (end.won ? L('Badge obtenu !', 'Badge earned!') : L('Plus de cœurs…', 'Out of hearts…')) : name}</h1>
          <p className="mx-auto mt-3 max-w-md text-ink-2">
            {end
              ? end.won
                ? end.prize
                  ? L(`Tu gagnes ${end.prize} baies et ${final ? '3 œufs, plus le titre de champion' : 'un œuf mystère'}.`, `You win ${end.prize} berries and ${final ? '3 eggs, plus the champion title' : 'a mystery egg'}.`)
                  : L('Toujours aussi fort. Ce badge était déjà à toi.', 'Still got it. This badge was already yours.')
                : L(`Tu es arrivé à la question ${at + 1} sur ${total}. Les questions changent à chaque tentative.`, `You reached question ${at + 1} of ${total}. Questions change with every attempt.`)
              : open
                ? L(`${total} questions : ombres, cris, gros plans, types et records. Tu as ${lives} cœurs.`, `${total} questions: shadows, cries, close-ups, types and records. You have ${lives} hearts.`)
                : final
                  ? L('Réunis d’abord les 9 badges de région.', 'Collect all 9 region badges first.')
                  : L(`Trouve d’abord ${TRIAL_NEEDS} Pokémon de cette région dans les jeux.`, `First find ${TRIAL_NEEDS} Pokémon from this region in the games.`)}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {open && !end?.won && (
              <button className="hh-btn hh-btn-magic" onClick={start} data-testid="trial-start">
                <Play className="h-5 w-5 fill-current" /> {end ? L('Réessayer', 'Try again') : L('Commencer', 'Start')}
              </button>
            )}
            <button className="hh-btn" onClick={() => (sfx.click(), go('carte'))}>
              {L('Retour à la carte', 'Back to the map')}
            </button>
          </div>
        </div>
      </section>
    );

  return (
    <section className="mx-auto max-w-2xl px-4 pb-48 pt-8">
      <div className="mb-4 flex items-center justify-between rounded-2xl bg-paper-3 px-5 py-3">
        <strong className="font-display text-lg">{name}</strong>
        <span className="flex items-center gap-4">
          <span className="tabular-nums text-ink-2">{at + 1}/{total}</span>
          <span className="flex gap-1" aria-label={L(`${lives - misses} cœurs`, `${lives - misses} hearts`)}>
            {Array.from({ length: lives }, (_, i) => (
              <Heart key={i} className={`h-6 w-6 ${i < lives - misses ? 'fill-ko text-ko' : 'text-ink-4'}`} />
            ))}
          </span>
        </span>
      </div>
      <motion.div key={at} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} className="hh-panel p-4 pb-7 sm:p-6 sm:pb-8" data-testid="trial-question">
        {q!.kind === 'shadow' && <SilhouetteView id={q!.target.id} level={picked ? 5 : 0} />}
        {q!.kind === 'zoom' && <ZoomView id={q!.target.id} level={picked ? 5 : 1} origin={q!.origin} />}
        <p className="hh-title my-5 text-center text-2xl sm:text-3xl">{q!.text}</p>
        {q!.kind === 'type' && <p className="-mt-2 mb-5 text-center"><TypeBadge t={q!.target.types[q!.target.types.length - 1]} /></p>}
        {q!.kind === 'cry' && (
          <p className="mb-5 text-center">
            <button className="hh-btn hh-btn-magic" onClick={() => playCry(q!.target.id).catch(() => {})} data-testid="trial-cry">
              <Play className="h-5 w-5 fill-current" /> {L('Écouter', 'Listen')}
            </button>
          </p>
        )}
        <div className={`grid gap-3 ${q!.pictures ? 'grid-cols-2 sm:grid-cols-4' : 'sm:grid-cols-2'}`}>
          {q!.choices.map((p) => {
            const state = !picked ? 'bg-paper hover:bg-paper-tint' : p === q!.target ? 'bg-ok text-paper' : p === picked ? 'hh-shake bg-ko text-paper' : 'bg-paper opacity-55';
            return (
              <button key={p.id} disabled={!!picked} onClick={() => answer(p)} className={`rounded-2xl px-3 py-3.5 text-center font-display text-lg font-bold leading-tight ${state}`} data-testid="trial-choice">
                {q!.pictures && <PokeImage id={p.id} variant="art" eager className="mx-auto mb-1 h-24 w-24" />}
                {p.name}
                {picked && q!.kind === 'heavy' && <span className="block text-sm">{fmtWeight(p.weight)}</span>}
                {picked && q!.kind === 'strong' && <span className="block text-sm">{statTotal(p)}</span>}
              </button>
            );
          })}
        </div>
        {picked && (
          <p className="mt-6 text-center">
            <button className="hh-btn hh-btn-magic" onClick={next} data-testid="trial-next" autoFocus>
              {misses >= lives || at + 1 >= total ? L('Voir le résultat', 'See the result') : L('Question suivante', 'Next question')} <ChevronRight className="h-5 w-5" />
            </button>
          </p>
        )}
      </motion.div>
    </section>
  );
}
