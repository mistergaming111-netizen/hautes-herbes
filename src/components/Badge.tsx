import { ISLANDS } from '../data/islands';

/** Une forme de médaille par région, avec le relief de son île au centre. */
const SHAPES: Record<number, string> = {
  0: 'M0-66 16-30 54-46 40-8 66 18 28 28 20 64 0 38-20 64-28 28-66 18-40-8-54-46-16-30z',
  1: 'M0-62 54-31V31L0 62-54 31V-31z',
  2: 'M0-60C26-60 60-40 60-6 60 34 26 52 0 62-26 52-60 34-60-6-60-40-26-60 0-60z',
  3: 'M-60 0C-60-40-30-60 0-60S60-40 60 0 34 60 0 60-60 40-60 0z',
  4: 'M0-64 45-45 64 0 45 45 0 64-45 45-64 0-45-45z',
  5: 'M-50-56H50L62-6 34 58H-34L-62-6z',
  6: 'M0-34C10-66 60-62 58-26 80 6 40 40 24 34 16 68-16 68-24 34-40 40-80 6-58-26-60-62-10-66 0-34z',
  7: 'M0-64 19-26 61-20 31 10 38 52 0 34-38 52-31 10-61-20-19-26z',
  8: 'M-56-50C-30-46-14-52 0-64 14-52 30-46 56-50 62 14 40 46 0 64-40 46-62 14-56-50z',
  9: 'M0-62C22-62 26-44 44-44S62-22 62 0 44 26 44 44 22 62 0 62-26 44-44 44-62 22-62 0-44-26-44-44-22-62 0-62z',
};
const METAL = ['#c98a14', '#c9992a', '#b8572f', '#2f9d74', '#5c86ad', '#5c6b86', '#c05a8c', '#e0922e', '#5a62b8', '#a5642a'];

export function Badge({ gen, off, className = '' }: { gen: number; off?: boolean; className?: string }) {
  const isle = ISLANDS[gen];
  const metal = METAL[gen];
  return (
    <svg viewBox="-80 -80 160 160" className={className} style={off ? { filter: 'grayscale(1)', opacity: 0.4 } : undefined} aria-hidden>
      <path d={SHAPES[gen]} transform="translate(0 6)" fill="#10302a" opacity=".25" stroke="#10302a" strokeWidth="14" strokeLinejoin="round" />
      <path d={SHAPES[gen]} fill={metal} stroke={metal} strokeWidth="14" strokeLinejoin="round" />
      <path d={SHAPES[gen]} fill={isle?.color ?? '#fff3b8'} stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinejoin="round" transform="scale(.9)" />
      {isle ? <g transform="translate(0 6) scale(.78)">{isle.deco}</g> : <path d="M-24 20V-14l14 14L0-24l10 24 14-14v34z" fill="#c98a14" stroke="#8a5a08" strokeWidth="4" strokeLinejoin="round" />}
      <path d="M-34-34C-22-46-8-50 6-50" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".65" />
    </svg>
  );
}
