import { motion } from 'framer-motion';
import { Check, ChevronRight, Clock, Coffee, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ModeShell } from '../components/ModeShell';
import { PokeImage } from '../components/PokeImage';
import { Steps } from '../components/RoundQuiz';
import { endlessLabel, ShareRow } from '../components/ShareRow';
import type { ModeMeta } from '../data/modes';
import { buildQuiz } from '../data/quiz';
import { sfx } from '../lib/audio';
import { shareHead } from '../lib/brand';
import { L } from '../lib/i18n';
import { dailyRng } from '../lib/random';
import { loadDaily, recordResult, saveDaily } from '../lib/storage';

const COUNT = 10;
const TIME = 20;

interface Saved {
  timed: boolean;
  /** -1 : temps écoulé */
  answers: number[];
  points: number;
  done: boolean;
}

export function QuizMode({ meta }: { meta: ModeMeta }) {
  const [daily, setDaily] = useState(true);
  const [tick, setTick] = useState(0);
  const qs = useMemo(() => buildQuiz(daily ? dailyRng('quiz') : Math.random, COUNT), [daily, tick]);
  const saved = useMemo(() => loadDaily<Saved>('quiz'), []);
  const [phase, setPhase] = useState<'intro' | 'play' | 'done'>(saved?.done ? 'done' : 'intro');
  const [timed, setTimed] = useState(saved?.timed ?? true);
  const [answers, setAnswers] = useState<number[]>(saved?.answers ?? []);
  const [points, setPoints] = useState(saved?.points ?? 0);
  const [picked, setPicked] = useState<number | null>(null);
  const [left, setLeft] = useState(TIME);

  const idx = answers.length;
  const q = qs[Math.min(idx, qs.length - 1)];
  const correct = answers.filter((a, i) => a === qs[i].answer).length;

  const load = (d: boolean) => {
    sfx.click();
    const s = d ? loadDaily<Saved>('quiz') : null;
    setDaily(d);
    if (!d) setTick((t) => t + 1);
    setPhase(s?.done ? 'done' : 'intro');
    setAnswers(s?.answers ?? []);
    setPoints(s?.points ?? 0);
    setPicked(null);
    setLeft(TIME);
  };

  useEffect(() => {
    if (daily && phase !== 'intro') saveDaily<Saved>('quiz', { timed, answers: picked === null ? answers : [...answers, picked], points, done: phase === 'done' });
  }, [daily, timed, answers, picked, points, phase]);

  const answer = useCallback(
    (i: number) => {
      if (picked !== null) return;
      setPicked(i);
      if (i === q.answer) {
        sfx.correct();
        setPoints((p) => p + (timed ? 30 + left * 2 : 30));
      } else sfx.wrong();
    },
    [picked, q, timed, left],
  );

  useEffect(() => {
    if (phase !== 'play' || !timed || picked !== null) return;
    if (left <= 0) {
      answer(-1);
      return;
    }
    if (left <= 5) sfx.tick();
    const t = window.setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => window.clearTimeout(t);
  }, [phase, timed, picked, left, answer]);

  const next = () => {
    if (picked === null) return;
    sfx.click();
    const list = [...answers, picked];
    setAnswers(list);
    setPicked(null);
    setLeft(TIME);
    if (list.length < COUNT) return;
    finish(list);
  };

  const finish = (list: number[]) => {
    setPhase('done');
    const ok = list.filter((a, i) => a === qs[i].answer).length;
    recordResult({ mode: 'quiz', won: ok >= 6, daily, points, value: ok });
    if (ok >= 6) sfx.victory();
  };

  const start = (t: boolean) => {
    sfx.click();
    // Rechargé juste après la dernière question : il ne reste que le résultat.
    if (answers.length >= COUNT) return finish(answers);
    setTimed(t);
    setPhase('play');
  };

  const rank = correct === 10 ? L('Tu devrais écrire le Pokédex.', 'You should be writing the Pokédex.') : correct >= 8 ? L('Digne d’un professeur.', 'Worthy of a professor.') : correct >= 6 ? L('De solides connaissances.', 'Solid knowledge.') : L('Le Pokédex t’attend pour réviser.', 'The Pokédex is there if you want to revise.');

  return (
    <ModeShell meta={meta} daily={daily} onDailyChange={(d) => d !== daily && load(d)} gen={false}>
      {phase === 'intro' && (
        <div className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-2">
          {[
            { t: true, icon: Clock, name: L('Avec chrono', 'Timed'), text: L('20 secondes par question. Plus tu es rapide, plus tu marques.', '20 seconds per question. The faster you are, the more you score.') },
            { t: false, icon: Coffee, name: L('Tranquille', 'Relaxed'), text: L('Aucune limite de temps, 30 points par bonne réponse.', 'No time limit, 30 points per right answer.') },
          ].map((o) => (
            <button key={o.name} className="hh-panel p-7 pb-9 text-left transition-transform hover:-translate-y-1" onClick={() => start(o.t)} data-testid={o.t ? 'quiz-timed' : 'quiz-relax'}>
              <o.icon className="h-8 w-8 text-leaf" />
              <span className="hh-title mt-3 block text-2xl">{o.name}</span>
              <span className="mt-1 block text-ink-2">{o.text}</span>
            </button>
          ))}
        </div>
      )}

      {phase === 'play' && (
        <div className="mx-auto max-w-2xl">
          <Steps results={qs.map((x, i) => (answers[i] === undefined ? null : answers[i] === x.answer))} />
          <motion.div key={idx} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="hh-panel p-5 pb-8 sm:p-8" data-testid="quiz-question">
            <div className="flex items-center justify-between">
              <span className="hh-chip !text-sm">{q.theme}</span>
              {timed && (
                <span className={`font-display text-2xl font-extrabold tabular-nums ${left <= 5 ? 'text-ko' : 'text-leaf'}`} aria-label={L('Secondes restantes', 'Seconds left')}>
                  {left}
                </span>
              )}
            </div>
            <div className="mt-4 flex items-center gap-4">
              {q.pokemon && <PokeImage id={q.pokemon.id} variant="art" eager className="h-24 w-24 shrink-0 sm:h-32 sm:w-32" />}
              <h2 className="hh-title !leading-tight text-2xl sm:text-3xl">{q.question}</h2>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {q.choices.map((c, i) => {
                const show = picked !== null;
                const good = i === q.answer;
                return (
                  <button
                    key={c.label}
                    disabled={show}
                    onClick={() => answer(i)}
                    data-testid="quiz-choice"
                    className={`flex min-h-[64px] items-center gap-3 rounded-2xl bg-paper px-4 py-2 text-left font-bold ${show ? (good ? 'ring-4 ring-ok' : i === picked ? 'hh-shake ring-4 ring-ko' : 'opacity-50') : 'hover:bg-paper-tint'}`}
                  >
                    {c.pokemonId && <PokeImage id={c.pokemonId} eager className="h-14 w-14 shrink-0" />}
                    <span className="flex-1">{c.label}</span>
                    {show && good && <Check className="h-5 w-5 text-ok" />}
                    {show && !good && i === picked && <X className="h-5 w-5 text-ko" />}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <p className="text-ink-2" data-testid="quiz-explanation">
                  <strong className={picked === q.answer ? 'text-ok' : 'text-ko'}>{picked === q.answer ? L('Exact.', 'Correct.') : picked === -1 ? L('Temps écoulé.', 'Time’s up.') : L('Raté.', 'Missed.')}</strong> {q.explanation}
                </p>
                <button className="hh-btn hh-btn-magic shrink-0" onClick={next} data-testid="quiz-next" autoFocus>
                  {idx + 1 >= COUNT ? L('Voir le résultat', 'See the result') : L('Suivante', 'Next')} <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}

      {phase === 'done' && (
        <div className="hh-panel mx-auto max-w-2xl p-6 pb-9 text-center sm:p-10" data-testid="quiz-result">
          <p className="hh-title text-5xl sm:text-6xl">{L(`${correct} sur ${COUNT}`, `${correct} out of ${COUNT}`)}</p>
          <p className="mt-2 text-lg text-ink-2">
            {rank} <strong className="text-leaf">+{points} points</strong>
          </p>
          <ul className="my-6 space-y-2 text-left text-sm">
            {qs.map((x, i) => (
              <li key={i} className="flex items-start gap-2">
                {answers[i] === x.answer ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-ko" />}
                <span>
                  {x.question} <strong>{x.choices[x.answer].label}</strong>
                </span>
              </li>
            ))}
          </ul>
          <ShareRow text={[shareHead(meta.name, daily), `${correct}/${COUNT}, ${points} points`, answers.map((a, i) => (a === qs[i].answer ? '🟩' : '🟥')).join('')].join('\n')} onNext={() => load(false)} nextLabel={daily ? endlessLabel() : L('Nouveau quiz', 'New quiz')} />
        </div>
      )}
    </ModeShell>
  );
}
