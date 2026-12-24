import { Check } from 'lucide-react';
import { PageHead } from '../components/PageHead';
import { DAILY_MODES } from '../data/modes';
import { sfx } from '../lib/audio';
import { L, locale } from '../lib/i18n';
import { archiveDays } from '../lib/random';
import { isDailyDone } from '../lib/storage';

function dayLabel(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
}

export function Archive() {
  const days = archiveDays(30).map((d) => ({ d, done: DAILY_MODES.filter((m) => isDailyDone(m.key, d)).length }));
  const total = days.reduce((n, x) => n + x.done, 0);
  return (
    <section className="mx-auto max-w-5xl px-4 pb-48 pt-10">
      <PageHead title="Archives">
        <p>
          {L('Rattrape les défis des 30 derniers jours. Ils rapportent des points, mais ne comptent pas dans tes séries.', 'Catch up on the last 30 days of challenges. They earn points but don’t count towards your streaks.')}{' '}
          {L(`${total} terminé${total > 1 ? 's' : ''} pour l’instant.`, `${total} done so far.`)}
        </p>
      </PageHead>
      <div className="hh-panel divide-y-2 divide-ink-5 px-4 pb-4 pt-1 sm:px-6" data-testid="archive-list">
        {days.map(({ d, done }) => (
          <div key={d} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center" data-testid="archive-day">
            <div className="sm:w-52">
              <p className="font-display text-lg font-bold first-letter:uppercase">{dayLabel(d)}</p>
              <p className="text-sm text-ink-2">
                {done}/{DAILY_MODES.length}
              </p>
            </div>
            <div className="flex flex-1 flex-wrap gap-1.5">
              {DAILY_MODES.map((m) => {
                const ok = isDailyDone(m.key, d);
                const Icon = ok ? Check : m.icon;
                const label = ok ? `${m.name} (${L('terminé', 'done')})` : m.name;
                return (
                  <a key={m.key} href={`#/${m.route}?d=${d}`} onClick={() => sfx.click()} title={label} aria-label={label} className={`flex h-10 w-10 items-center justify-center rounded-xl ${ok ? 'bg-ok text-paper' : 'bg-paper-2 text-ink-2 hover:bg-sun hover:text-[#10302a]'}`}>
                    <Icon className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
