import { motion } from 'framer-motion';
import { Check, ChevronRight, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ModeMeta } from '../data/modes';
import { sfx } from '../lib/audio';
import { shareHead } from '../lib/brand';
import { L } from '../lib/i18n';
import { dailyRng } from '../lib/random';
import { loadDaily, recordResult, saveDaily, type ModeKey } from '../lib/storage';
import { Confetti } from './Confetti';
import { ModeShell } from './ModeShell';
import { endlessLabel, ShareRow } from './ShareRow';

export interface QuizOption {
  label: string;
  correct: boolean;
  /** vignette affichée à la place du texte */
  image?: ReactNode;
  /** texte ajouté après la réponse */
  detail?: string;
}
export interface QuizRound {
  prompt: ReactNode;
  options: QuizOption[];
  reveal?: ReactNode;
}
interface Saved {
  answers: number[];
  points: number;
  done: boolean;
}

const SPEED_WINDOW = 15000;

/** Moteur des quiz en 5 manches (Chromatique, Qui ment ?), avec défi du jour sauvegardé. */
export function RoundQuiz({ meta, build, question }: { meta: ModeMeta & { key: ModeKey }; build: (rng: () => number) => QuizRound[]; question: string }) {
  const mode = meta.key;
  const [daily, setDailyState] = useState(true);
  const [tick, setTick] = useState(0);
  const rounds = useMemo(() => build(daily ? dailyRng(mode) : Math.random), [daily, tick, build, mode]);
  const saved = useMemo(() => loadDaily<Saved>(mode), [mode]);
  const [answers, setAnswers] = useState<number[]>(saved?.answers ?? []);
  const [points, setPoints] = useState(saved?.points ?? 0);
  const [picked, setPicked] = useState<number | null>(null);
  const started = useRef(Date.now());
  const recorded = useRef(!!saved?.done);
  const index = answers.length;
  const done = index >= rounds.length;
  const correct = answers.filter((a, i) => rounds[i]?.options[a]?.correct).length;

  useEffect(() => {
    // La réponse en cours est gardée elle aussi : recharger la page ne permet pas de la rejouer.
    if (daily) saveDaily<Saved>(mode, { answers: picked === null ? answers : [...answers, picked], points, done });
  }, [daily, mode, answers, picked, points, done]);
  useEffect(() => {
    started.current = Date.now();
  }, [index, tick, daily]);
  useEffect(() => {
    if (!done || recorded.current) return;
    recorded.current = true;
    recordResult({ mode, won: correct >= 3, daily, points, value: correct });
    if (correct >= 3) sfx.victory();
    else sfx.defeat();
  }, [done, correct, daily, mode, points]);

  const load = (d: boolean) => {
    sfx.click();
    const s = d ? loadDaily<Saved>(mode) : null;
    setDailyState(d);
    setAnswers(s?.answers ?? []);
    setPoints(s?.points ?? 0);
    setPicked(null);
    recorded.current = !!s?.done;
    if (!d) setTick((t) => t + 1);
  };
  const answer = (i: number) => {
    if (picked !== null || done) return;
    setPicked(i);
    if (!rounds[index].options[i].correct) return sfx.wrong();
    sfx.correct();
    const speed = Math.max(0, 1 - (Date.now() - started.current) / SPEED_WINDOW);
    setPoints((p) => p + Math.round((40 + 40 * speed) * (daily ? 1.5 : 1)));
  };
  const nextRound = () => {
    if (picked === null) return;
    sfx.click();
    setAnswers((a) => [...a, picked]);
    setPicked(null);
  };

  const shareText = [shareHead(meta.name, daily), `${correct}/${rounds.length}, ${points} points`, answers.map((a, i) => (rounds[i]?.options[a]?.correct ? '🟩' : '🟥')).join('')].join('\n');
  const round = rounds[Math.min(index, rounds.length - 1)];
  const images = !!round.options[0].image;

  return (
    <ModeShell meta={meta} daily={daily} onDailyChange={(d) => d !== daily && load(d)} gen={false}>
      <div className="mx-auto max-w-2xl">
        {!done ? (
          <>
            <Steps results={rounds.map((r, i) => (answers[i] === undefined ? null : r.options[answers[i]].correct))} />
            <motion.div key={`${tick}-${daily}-${index}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="hh-panel p-5 pb-7 sm:p-7 sm:pb-9" data-testid="quiz-round">
              {round.prompt}
              <p className="mt-4 text-center font-display text-lg font-bold">{question}</p>
              <div className={`mt-4 grid gap-3 ${images ? 'grid-cols-2' : ''}`}>
                {round.options.map((o, i) => {
                  const show = picked !== null;
                  const state = !show ? '' : o.correct ? 'ring-4 ring-ok' : i === picked ? 'hh-shake ring-4 ring-ko' : 'opacity-50';
                  return (
                    <button key={i} onClick={() => answer(i)} disabled={show} data-testid="quiz-option" aria-label={o.label} className={`relative rounded-2xl bg-paper text-left transition ${images ? 'p-2' : 'flex items-center gap-3 px-5 py-4'} ${show ? '' : 'hover:bg-paper-tint'} ${state}`}>
                      {o.image ?? (
                        <span className="flex-1">
                          <span className="font-bold">{o.label}</span>
                          {show && o.detail && <span className="mt-0.5 block text-sm text-ink-2">{o.detail}</span>}
                        </span>
                      )}
                      {show && (o.correct || i === picked) && (
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-paper ${o.correct ? 'bg-ok' : 'bg-ko'} ${images ? 'absolute right-2 top-2' : ''}`}>{o.correct ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}</span>
                      )}
                    </button>
                  );
                })}
              </div>
              {picked !== null && (
                <div className="mt-6 flex flex-col items-center gap-4">
                  {round.reveal && <div className="text-center">{round.reveal}</div>}
                  <button className="hh-btn hh-btn-magic" onClick={nextRound} data-testid="quiz-next" autoFocus>
                    {index + 1 < rounds.length ? L('Manche suivante', 'Next round') : L('Voir le résultat', 'See the result')} <ChevronRight className="h-5 w-5" />
                  </button>
                </div>
              )}
            </motion.div>
          </>
        ) : (
          <div className="hh-panel p-6 pb-9 text-center sm:p-10" data-testid="quiz-result">
            <Confetti fire={correct >= 4} />
            <p className="hh-title text-5xl sm:text-6xl">{L(`${correct} sur ${rounds.length}`, `${correct} out of ${rounds.length}`)}</p>
            <p className="mb-6 mt-2 text-lg text-ink-2">
              {correct === rounds.length ? L('Sans faute !', 'Flawless!') : correct >= 3 ? L('Bien joué.', 'Well played.') : L('La prochaine sera la bonne.', 'Next time’s the one.')} <strong className="text-leaf">+{points} points</strong>
            </p>
            <ShareRow text={shareText} onNext={() => load(false)} nextLabel={daily ? endlessLabel() : L('Rejouer', 'Play again')} />
          </div>
        )}
      </div>
    </ModeShell>
  );
}

/** Progression d'un quiz : réussi, raté, en cours, à venir. */
export function Steps({ results }: { results: (boolean | null)[] }) {
  const now = results.findIndex((r) => r === null);
  return (
    <div className="mb-4 flex gap-2" aria-label={L('Progression', 'Progress')}>
      {results.map((r, i) => (
        <span key={i} className={`h-3 flex-1 rounded-full ${r === true ? 'bg-ok' : r === false ? 'bg-ko' : i === now ? 'bg-sun' : 'bg-paper-3'}`} />
      ))}
    </div>
  );
}
