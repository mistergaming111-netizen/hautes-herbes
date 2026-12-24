import { useMemo, useState } from 'react';
import { DAILY_MODES } from '../data/modes';
import type { GlobalStats, HistoryEntry } from '../lib/storage';
import { L, locale, PCT } from '../lib/i18n';
import { todayKey } from '../lib/random';

const DAYS = 14;

/** Points gagnés par jour sur 14 jours : barres fines ancrées à la ligne de base, survol = info-bulle. */
export function ActivityChart({ history }: { history: HistoryEntry[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const days = useMemo(() => {
    const out: { key: string; label: string; points: number; games: number; wins: number }[] = [];
    for (let i = DAYS - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      out.push({ key: todayKey(d), label: d.toLocaleDateString(locale(), { day: 'numeric', month: 'short' }), points: 0, games: 0, wins: 0 });
    }
    const idx = new Map(out.map((d, i) => [d.key, i]));
    for (const h of history) {
      const i = idx.get(todayKey(new Date(h.at)));
      if (i === undefined) continue;
      out[i].games++;
      out[i].points += h.points;
      if (h.won) out[i].wins++;
    }
    return out;
  }, [history]);

  const max = Math.max(...days.map((d) => d.points));
  const W = window.innerWidth < 640 ? 320 : 760;
  const H = 150;
  const pad = { l: 34, r: 6, t: 10, b: 22 };
  const top = max > 0 ? Math.ceil(max / 100) * 100 : 100;
  const step = (W - pad.l - pad.r) / DAYS;
  const bw = Math.min(22, step * 0.55);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / top);
  const total = days.reduce((n, d) => n + d.points, 0);
  const h = hover !== null ? days[hover] : null;

  return (
    <div data-testid="chart-activity">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="hh-title text-xl">{L('Points des 14 derniers jours', 'Points over the last 14 days')}</h3>
        <span className="whitespace-nowrap text-sm tabular-nums text-ink-2">
          {total.toLocaleString(locale())} pts
        </span>
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={L('Points gagnés par jour', 'Points earned per day')} onMouseLeave={() => setHover(null)}>
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(top * t)} y2={y(top * t)} stroke="rgb(var(--ink-5))" strokeWidth={1} />
              <text x={pad.l - 6} y={y(top * t) + 3} textAnchor="end" fontSize={11} fill="rgb(var(--ink-2))" className="tabular-nums">
                {Math.round(top * t)}
              </text>
            </g>
          ))}
          {days.map((d, i) => {
            const cx = pad.l + step * i + step / 2;
            const bh = H - pad.b - y(d.points);
            const r = Math.min(4, bh / 2);
            const x0 = cx - bw / 2;
            const yb = H - pad.b;
            const path = bh > 0 ? `M${x0},${yb} V${yb - bh + r} Q${x0},${yb - bh} ${x0 + r},${yb - bh} H${x0 + bw - r} Q${x0 + bw},${yb - bh} ${x0 + bw},${yb - bh + r} V${yb} Z` : '';
            const active = hover === i;
            return (
              <g key={d.key}>
                {path && <path d={path} fill={active ? 'rgb(var(--leaf-light))' : 'rgb(var(--leaf))'} opacity={hover === null || active ? 1 : 0.55} />}
                {(i % 3 === 1) && (
                  <text x={cx} y={H - 6} textAnchor="middle" fontSize={11} fill="rgb(var(--ink-2))" className="tabular-nums">
                    {d.label}
                  </text>
                )}
                <rect x={pad.l + step * i} y={pad.t} width={step} height={H - pad.t - pad.b} fill="transparent" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${d.label} : ${d.points} pts`} />
              </g>
            );
          })}
          <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="rgb(var(--ink-3))" strokeWidth={1} />
        </svg>
        {h && hover !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-xl bg-ink-1 px-3 py-2 text-sm text-paper"
            style={{ left: `${((pad.l + step * hover + step / 2) / W) * 100}%` }}
            data-testid="chart-tooltip"
          >
            <p className="font-bold">{h.label}</p>
            <p className="tabular-nums">
              {h.points} points, {L(`${h.wins} victoire${h.wins > 1 ? 's' : ''} sur ${h.games}`, `${h.wins} of ${h.games} won`)}
            </p>
          </div>
        )}
      </div>
      <table className="sr-only">
        <tbody>
          {days.map((d) => (
            <tr key={d.key}>
              <td>{d.label}</td>
              <td>{d.points}</td>
              <td>{d.games}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Taux de victoire par mode (barres horizontales, une seule teinte). */
export function WinRateChart({ stats }: { stats: GlobalStats }) {
  const rows = DAILY_MODES.map((m) => ({ m, st: stats.modes[m.key] }))
    .filter((r) => r.st.played > 0)
    .map((r) => ({ ...r, rate: r.st.wins / r.st.played }))
    .sort((a, b) => b.rate - a.rate);
  if (!rows.length) return null;
  return (
    <div data-testid="chart-winrate">
      <h3 className="hh-title mb-3 text-xl">{L('Taux de victoire par mode', 'Win rate by mode')}</h3>
      <div className="space-y-2">
        {rows.map(({ m, st, rate }) => {
          const Icon = m.icon;
          return (
            <div key={m.key} className="group flex items-center gap-2" title={`${m.name} : ${st.wins}/${st.played}`}>
              <Icon className="h-4 w-4 shrink-0 text-ink-2" />
              <span className="w-28 truncate text-sm">{m.name}</span>
              <div className="relative h-3.5 flex-1 rounded-r bg-paper-2">
                <div className="h-full rounded-r bg-leaf transition-all group-hover:bg-[rgb(var(--leaf-light))]" style={{ width: `${Math.max(2, rate * 100)}%` }} />
              </div>
              <span className="w-12 text-right text-sm font-bold tabular-nums">{Math.round(rate * 100)}{PCT}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Répartition des victoires au Classique selon le nombre d'essais. */
export function GuessChart({ distribution }: { distribution: number[] }) {
  const max = Math.max(...distribution);
  if (!max) return null;
  return (
    <div data-testid="chart-guesses">
      <h3 className="hh-title mb-3 text-xl">{L('Essais au Classique', 'Guesses in Classic')}</h3>
      <div className="space-y-2">
        {distribution.map((n, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className="w-6 text-right text-ink-2">{i === 6 ? '7+' : i + 1}</span>
            <div className="h-3.5 flex-1 rounded-r bg-paper-2">
              <div className="h-full rounded-r bg-leaf" style={{ width: `${(n / max) * 100}%` }} />
            </div>
            <span className="w-8 font-bold tabular-nums">{n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
