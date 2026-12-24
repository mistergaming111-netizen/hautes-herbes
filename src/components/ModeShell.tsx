import { CalendarDays, HelpCircle, Undo2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ModeMeta } from '../data/modes';
import type { Pokemon } from '../data/types';
import { useCountdown } from '../hooks/useCountdown';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { formatDateFr, isArchive, playKey } from '../lib/random';
import { GenFilter } from './GenFilter';
import { Modal } from './Modal';
import { ModeSwitch } from './ModeSwitch';
import { PokeImage } from './PokeImage';

interface Props {
  meta: ModeMeta;
  daily?: boolean;
  onDailyChange?: (d: boolean) => void;
  children: ReactNode;
  yesterday?: Pokemon;
  /** affiche le filtre de région en Mode Infini */
  gen?: boolean;
}

export function ModeShell({ meta, daily, onDailyChange, children, yesterday, gen = true }: Props) {
  const countdown = useCountdown();
  const [help, setHelp] = useState(false);
  const archive = isArchive();
  return (
    <section className="relative mx-auto w-full max-w-5xl px-4 pb-40 pt-8 sm:pt-12">
      <header className="flex flex-col items-center text-center">
        <h1 className="hh-title text-4xl sm:text-6xl">{meta.name}</h1>
        <p className="mt-2 max-w-xl text-base text-ink-2 sm:text-lg">{meta.tagline}</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {onDailyChange && !archive && meta.key && <ModeSwitch id={meta.key} daily={!!daily} onChange={onDailyChange} />}
          <button
            className="hh-btn-ghost !px-4 !py-3"
            onClick={() => {
              sfx.click();
              setHelp(true);
            }}
            data-testid="help-btn"
          >
            <HelpCircle className="h-4 w-4" /> {L('Règles', 'Rules')}
          </button>
        </div>
        {archive ? (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3" data-testid="archive-banner">
            <span className="flex items-center gap-2 rounded-full bg-paper-3 px-4 py-2 font-bold">
              <CalendarDays className="h-4 w-4 text-leaf" /> {L('Défi du', 'Challenge of')} {formatDateFr(playKey())}
            </span>
            <a href={`#/${meta.route}`} className="hh-btn-ghost" onClick={() => sfx.click()}>
              <Undo2 className="h-4 w-4" /> {L('Revenir à aujourd’hui', 'Back to today')}
            </a>
          </div>
        ) : (
          onDailyChange && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-ink-2">
              {daily ? (
                <span>
                  {L('Prochain défi dans', 'Next challenge in')} <strong className="tabular-nums text-ink-1">{countdown}</strong>
                </span>
              ) : (
                <span>{L('Autant de parties que tu veux.', 'Play as many games as you like.')}</span>
              )}
              {daily && yesterday && (
                <span className="flex items-center gap-1" data-testid="yesterday">
                  {L('Hier, c’était', 'Yesterday it was')} <PokeImage id={yesterday.id} className="h-8 w-8" /> <strong className="text-ink-1">{yesterday.name}</strong>
                </span>
              )}
            </div>
          )
        )}
        {onDailyChange && !daily && !archive && gen && <GenFilter />}
      </header>
      <Modal open={help} onClose={() => setHelp(false)} title={`${L('Règles', 'Rules')} : ${meta.name}`}>
        <ul className="list-disc space-y-3 py-6 pl-10 pr-6 text-base leading-relaxed marker:text-leaf">
          {meta.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
          {onDailyChange && (
            <li className="text-sm text-ink-2">
              {L(
                'Le défi du jour est le même pour tout le monde et change à minuit. En Infini, tu joues autant que tu veux et tu peux choisir une région. Les défis manqués se rattrapent dans les Archives.',
                'The daily challenge is the same for everyone and changes at midnight. In Endless you play as much as you like and can pick a region. Missed challenges are in the Archives.',
              )}
            </li>
          )}
        </ul>
      </Modal>
      <div className="mt-8">{children}</div>
    </section>
  );
}
