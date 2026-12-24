import { seedById, type Plot } from '../lib/farm';

/** Une parcelle vue de face : terre nue, pousse, buisson, puis baies mûres. */
export function Plant({ plot, className = '' }: { plot: Plot | null; className?: string }) {
  const s = plot && seedById(plot.seed);
  const left = plot ? plot.ready - Date.now() : 0;
  const k = s ? 1 - Math.max(0, left) / (s.minutes * 60_000) : 0;
  const stage = !plot ? 0 : left <= 0 ? 4 : k < 0.3 ? 1 : k < 0.65 ? 2 : 3;
  return (
    <svg viewBox="0 0 100 120" className={className} aria-hidden>
      <ellipse cx="50" cy="104" rx="44" ry="13" fill="#7a4d2c" />
      <ellipse cx="50" cy="100" rx="40" ry="10" fill={plot?.watered ? '#6b4126' : '#97633b'} />
      <path d="M22 101q8-4 16 0M58 103q8-4 16 0" stroke="#5f3a20" strokeWidth="3" strokeLinecap="round" fill="none" />
      {stage === 1 && <path d="M50 100V80M50 88C40 88 36 80 36 74 46 74 50 80 50 88M50 84c10 0 13-8 13-13-9 0-13 5-13 13" stroke="#2f8a4b" strokeWidth="4" strokeLinejoin="round" fill="#5cc074" />}
      {stage >= 2 && (
        <g className={stage === 4 ? 'hh-rustle' : ''} style={{ transformOrigin: '50px 100px' }}>
          <path d="M50 102V62" stroke="#2c6e3e" strokeWidth="6" strokeLinecap="round" />
          <path d={stage === 2 ? 'M50 92C30 94 26 78 28 70c14 0 22 8 22 22zm0-8c18 0 24-12 22-22-14 2-22 8-22 22z' : 'M50 96C22 100 12 80 16 66c10-2 16 2 20 8-8-16-2-30 14-36 16 6 22 20 14 36 4-6 10-10 20-8 4 14-6 34-34 30z'} fill="#4bb06a" stroke="#2c6e3e" strokeWidth="4" strokeLinejoin="round" />
        </g>
      )}
      {stage === 3 && s && [[34, 74], [66, 74], [50, 56]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill={s.color} stroke={s.dark} strokeWidth="2.5" />)}
      {stage === 4 && s && [[30, 74], [70, 74], [50, 52], [50, 84]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r="11" fill={s.color} stroke={s.dark} strokeWidth="3.5" />
          <circle cx={x - 4} cy={y - 4} r="2.6" fill="#fff" opacity=".85" />
        </g>
      ))}
    </svg>
  );
}
