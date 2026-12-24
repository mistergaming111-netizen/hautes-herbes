import { Check, Lock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DAILY_MODES } from '../data/modes';
import { POKE_BY_ID } from '../data/pokemon';
import { useStats } from '../hooks/useStats';
import { ACHIEVEMENTS, onAchievementsChange, unlockedMap } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { L, locale, PCT } from '../lib/i18n';
import { bestStreak, loadHistory } from '../lib/storage';
import { Modal } from './Modal';
import { Bar } from './PageHead';
import { PokeImage } from './PokeImage';
import { ActivityChart, GuessChart, WinRateChart } from './StatsCharts';

type Tab = 'stats' | 'achievements' | 'history';

export function StatsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('stats');
  const tabs: [Tab, string][] = [['stats', L('Chiffres', 'Numbers')], ['achievements', L('Succès', 'Achievements')], ['history', L('Historique', 'History')]];
  return (
    <Modal open={open} onClose={onClose} title={L('Ton carnet', 'Your notebook')} wide>
      <div className="flex gap-1 px-4 pt-4 sm:px-6" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => (sfx.click(), setTab(id))} className={`rounded-xl px-4 py-2 font-display font-bold ${tab === id ? 'bg-leaf text-paper' : 'text-ink-2 hover:bg-paper-tint'}`} data-testid={`stats-tab-${id}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'stats' && <StatsTab />}
      {tab === 'achievements' && <AchievementsTab />}
      {tab === 'history' && <HistoryTab />}
    </Modal>
  );
}

const Empty = ({ children }: { children: string }) => <p className="px-6 py-14 text-center text-ink-2">{children}</p>;

function StatsTab() {
  const s = useStats();
  const [history] = useState(loadHistory);
  const played = DAILY_MODES.reduce((n, m) => n + s.modes[m.key].played, 0);
  const wins = DAILY_MODES.reduce((n, m) => n + s.modes[m.key].wins, 0);
  if (!played) return <Empty>{L('Joue une première partie et tes chiffres apparaîtront ici.', 'Play your first game and your numbers will show up here.')}</Empty>;
  return (
    <div className="space-y-9 p-5 pb-9 sm:p-7">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ['Points', s.score.toLocaleString(locale())],
          [L('Parties jouées', 'Games played'), played],
          [L('Victoires', 'Wins'), `${Math.round((wins / played) * 100)}${PCT}`],
          [L('Meilleure série', 'Best streak'), bestStreak(s)],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-ink-2">{k}</dt>
            <dd className="font-display text-3xl font-extrabold">{v}</dd>
          </div>
        ))}
      </dl>
      <ActivityChart history={history} />
      <div className="grid gap-9 md:grid-cols-2">
        <WinRateChart stats={s} />
        <GuessChart distribution={s.modes.classic.distribution} />
      </div>
    </div>
  );
}

function AchievementsTab() {
  const [map, setMap] = useState(unlockedMap);
  useEffect(() => onAchievementsChange(() => setMap(unlockedMap())), []);
  const count = ACHIEVEMENTS.filter((a) => map[a.id]).length;
  return (
    <div className="p-5 pb-9 sm:p-7" data-testid="achievements-list">
      <p className="mb-2 font-bold">{L(`${count} débloqué${count > 1 ? 's' : ''} sur ${ACHIEVEMENTS.length}`, `${count} of ${ACHIEVEMENTS.length} unlocked`)}</p>
      <Bar ratio={count / ACHIEVEMENTS.length} className="mb-5" />
      <ul className="grid gap-2 sm:grid-cols-2">
        {ACHIEVEMENTS.map((a) => {
          const on = !!map[a.id];
          const hidden = a.secret && !on;
          return (
            <li key={a.id} className={`flex items-center gap-3 rounded-2xl p-3 ${on ? 'bg-paper-tint' : 'bg-paper'}`}>
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${on ? 'bg-sun' : 'bg-paper-2 text-ink-3'}`}>{on ? a.icon : <Lock className="h-5 w-5" />}</span>
              <span className="min-w-0">
                <span className={`block font-bold leading-tight ${on ? '' : 'text-ink-2'}`}>{hidden ? L('Succès secret', 'Secret achievement') : a.name}</span>
                <span className="block text-sm leading-snug text-ink-2">{hidden ? L('À découvrir par toi-même.', 'Find it for yourself.') : a.description}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function HistoryTab() {
  const [list] = useState(loadHistory);
  if (!list.length) return <Empty>{L('Tes 30 dernières parties s’afficheront ici.', 'Your last 30 games will be listed here.')}</Empty>;
  return (
    <ul className="divide-y-2 divide-ink-5 p-5 pb-9 sm:px-7" data-testid="history-list">
      {list.slice(0, 30).map((h, i) => {
        const meta = DAILY_MODES.find((m) => m.key === h.mode);
        const poke = h.pokemonId ? POKE_BY_ID[h.pokemonId] : undefined;
        const details = [
          h.daily ? L('défi du jour', 'daily') : L('infini', 'endless'),
          h.attempts ? L(`${h.attempts} essai${h.attempts > 1 ? 's' : ''}`, `${h.attempts} guess${h.attempts > 1 ? 'es' : ''}`) : '',
          h.value !== undefined ? (h.mode === 'rush' ? `${h.value} points` : `${h.value}/${h.mode === 'quiz' ? 10 : 5}`) : '',
        ].filter(Boolean);
        return (
          <li key={i} className="flex items-center gap-3 py-2.5">
            {poke ? <PokeImage id={poke.id} className="h-12 w-12 shrink-0" /> : <span className="flex h-12 w-12 shrink-0 items-center justify-center">{meta && <meta.icon className="h-6 w-6 text-leaf" />}</span>}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">
                {meta?.name}
                {poke && ` : ${poke.name}`}
              </span>
              <span className="block text-sm text-ink-2">
                {new Date(h.at).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}, {details.join(', ')}
              </span>
            </span>
            <span className={`flex items-center gap-1 font-bold tabular-nums ${h.won ? 'text-ok' : 'text-ko'}`}>
              {h.won ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />} {h.points > 0 ? `+${h.points}` : ''}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
