import { PokeImage } from '../components/PokeImage';
import { RoundQuiz, type QuizRound } from '../components/RoundQuiz';
import { POKEMON } from '../data/pokemon';
import type { ModeMeta } from '../data/modes';
import { L } from '../lib/i18n';
import { shuffle } from '../lib/random';
import type { ModeKey } from '../lib/storage';

function build(rng: () => number): QuizRound[] {
  // Les gris, blancs et noirs changent à peine de teinte : on les évite.
  const pool = POKEMON.filter((p) => !['gray', 'white', 'black'].includes(p.color));
  return shuffle(pool, rng)
    .slice(0, 5)
    .map((p) => {
      const hues = shuffle([60, 105, 150, 195, 240, 285], rng).slice(0, 3);
      const options = shuffle(
        [
          { label: L('Version A', 'Version A'), correct: true, image: <PokeImage id={p.id} shiny variant="art" eager className="aspect-square w-full" /> },
          ...hues.map((h) => ({ label: 'Version', correct: false, image: <PokeImage id={p.id} variant="art" eager className="aspect-square w-full" imgStyle={{ filter: `hue-rotate(${h}deg)` }} /> })),
        ],
        rng,
      ).map((o, i) => ({ ...o, label: `Version ${'ABCD'[i]}` }));
      return {
        prompt: (
          <div className="flex items-center justify-center gap-3">
            <PokeImage id={p.id} variant="art" eager className="h-24 w-24 sm:h-28 sm:w-28" />
            <div>
              <p className="hh-title text-3xl sm:text-4xl">{p.name}</p>
              <p className="text-ink-2">{L('en couleurs normales', 'in regular colours')}</p>
            </div>
          </div>
        ),
        options,
      };
    });
}

export function ShinyMode({ meta }: { meta: ModeMeta }) {
  return <RoundQuiz meta={meta as ModeMeta & { key: ModeKey }} build={build} question={L('Lequel est le vrai chromatique ?', 'Which one is the real shiny?')} />;
}
