import type { Biome } from '../data/zones';

interface Look { sky: [string, string]; far: string; mid: string; near: string; props: JSX.Element }
const Tree = ({ x, y, s = 1, c = '#2f8a4e', t = '#7a5230' }: { x: number; y: number; s?: number; c?: string; t?: string }) => <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-7" y="-20" width="14" height="40" rx="5" fill={t} /><path d="M0-130C44-130 62-92 52-62 78-40 52-10 0-12-52-10-78-40-52-62-62-92-44-130 0-130z" fill={c} /><path d="M-24-104c12-14 30-16 42-8" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".28" fill="none" /></g>;
const Pine = ({ x, y, s = 1, c = '#3f7d6d', snow }: { x: number; y: number; s?: number; c?: string; snow?: boolean }) => <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-6" y="-10" width="12" height="26" fill="#6d4b32" /><path d="M0-140 34-84H18L48-44H22L56-4H-56L-22-44H-48L-18-84H-34z" fill={c} strokeLinejoin="round" />{snow && <path d="M0-140 34-84 14-94 0-82-16-94-34-84zM-48-44l30-12 18 10 18-10 30 12-26-6-22 14-22-14z" fill="#fff" />}</g>;
const Rock = ({ x, y, s = 1, c = '#8b8f97' }: { x: number; y: number; s?: number; c?: string }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-50 0-38-40 0-56 36-38 52 0z" fill={c} /><path d="M-38-40 0-56 8-30-16-20z" fill="#fff" opacity=".22" /></g>;
const LOOKS: Record<Biome, Look> = {
  meadow: { sky: ['#8fd6f2', '#e7f8ef'], far: '#b6e0b0', mid: '#86cd84', near: '#63b869', props: <><Tree x={90} y={262} s={0.9} /><Tree x={710} y={256} s={1.1} c="#3f9b52" />{[[180, 330], [300, 410], [520, 400], [640, 340], [440, 320]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><circle r="8" fill={['#ff8fb3', '#ffd451', '#fff', '#c79bff', '#ff8fb3'][i]} /><circle r="3" fill="#a5641b" /></g>)}</> },
  forest: { sky: ['#a9dcc2', '#e4f4d8'], far: '#7cba86', mid: '#4d9a63', near: '#3d8454', props: <><Tree x={60} y={280} s={1.5} c="#256b41" /><Tree x={210} y={240} s={1} c="#37894f" /><Tree x={600} y={238} s={1.05} c="#37894f" /><Tree x={750} y={285} s={1.55} c="#256b41" /><path d="M330 330h26v20h-26zM318 332c0-34 50-34 50 0z" fill="#e35d4c" /><path d="M334 322h6v6h-6zM350 324h6v6h-6z" fill="#fff" /></> },
  beach: { sky: ['#7fd0f0', '#fdf3d3'], far: '#4db4de', mid: '#79cfe8', near: '#f3dfa4', props: <><path d="M0 232q40-14 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0v20H0z" fill="#fff" opacity=".6" /><g transform="translate(700 270)"><path d="M0 60C-8 0 4-50 30-90" stroke="#9a6b3d" strokeWidth="16" fill="none" strokeLinecap="round" /><path d="M30-92c-40-26-76-14-90 16 34-14 60-12 90-16 6-36 40-50 74-38-20 14-50 22-74 38 38-4 66 16 72 48-28-18-46-34-72-48-6 30-24 50-50 54 10-24 26-40 50-54z" fill="#3a9a56" /></g><path d="M120 380l20-12 14 16-22 10zM330 412q12-16 26 0z" fill="#ff9d82" /></> },
  mountain: { sky: ['#9fc6e8', '#f2f0e6'], far: '#9db0bf', mid: '#a9b58e', near: '#8fa870', props: <><path d="M60 262 210 60 340 262z" fill="#7d8ea0" /><path d="M210 60 246 118 222 108 206 124 188 106 170 114z" fill="#fff" /><path d="M460 262 620 40 790 262z" fill="#8a9bad" /><path d="M620 40 662 100 634 90 616 110 596 90 576 100z" fill="#fff" /><Rock x={110} y={350} s={0.8} /><Rock x={690} y={330} s={0.7} /></> },
  cave: { sky: ['#4a4f78', '#7f7ba6'], far: '#5d5f8c', mid: '#6e6b98', near: '#8782a8', props: <><path d="M0 0h800v60l-40-10-30 80-36-90-60 20-26 60-30-70-90 10-24 90-34-92-80 6-24 56-26-60-70 4-28 100-34-104-70 6-28 50z" fill="#3a3d62" /><g transform="translate(130 320)"><path d="M-30 20-14-60 4 20zM0 20 20-90 40 20zM30 20 50-34 64 20z" fill="#8ff0ea" stroke="#fff" strokeWidth="3" strokeLinejoin="round" /></g><g transform="translate(660 310)"><path d="M-30 20-14-50 4 20zM0 20 22-74 40 20z" fill="#d6a4ff" stroke="#fff" strokeWidth="3" strokeLinejoin="round" /></g></> },
  volcano: { sky: ['#ffb27a', '#ffe7bd'], far: '#b0705a', mid: '#94594b', near: '#7a4a42', props: <><path d="M210 262 350 70h100l140 192z" fill="#7d4138" /><path d="M350 70h100l-14 34-26-12-18 40-20-44-22 14z" fill="#ff7a2e" /><path d="M360 60q-20-34 10-50 40-16 56 10 30 10 14 40z" fill="#fff" opacity=".7" /><path d="M0 330q90-20 170 6t120 12v10H0zM560 380q90-20 240-6v18H560z" fill="#ff8a34" /><Rock x={690} y={330} c="#5b3631" s={0.8} /></> },
  snow: { sky: ['#a9cdea', '#f4fbff'], far: '#cfe2ef', mid: '#e6f1f7', near: '#f7fcff', props: <><path d="M260 262 400 80 540 262z" fill="#a9c1d6" /><path d="M400 80 444 138 420 132 402 154 380 132 354 140z" fill="#fff" /><Pine x={90} y={290} s={1.1} snow /><Pine x={190} y={262} s={0.75} snow /><Pine x={710} y={290} s={1.15} snow /><Pine x={620} y={258} s={0.7} snow /></> },
  ruins: { sky: ['#b9a7da', '#f6e2d6'], far: '#b2a3bf', mid: '#a7a386', near: '#8f9a72', props: <>{[[80, 210, 1], [170, 170, 0.8], [640, 170, 0.8], [730, 205, 1]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><path d="M-24 100V-60h48V100z" fill="#e2d8c4" /><path d="M-12-60v160M0-60v160M12-60v160" stroke="#c0b49b" strokeWidth="4" /><path d={i % 2 ? 'M-34-60h68v-18h-68z' : 'M-34-60h40l10-18h-50z'} fill="#cfc3aa" /><path d="M-32 100h64v14h-64z" fill="#cfc3aa" /></g>)}<path d="M330 262v-90h140v90h-34v-60h-72v60z" fill="#cfc3aa" /></> },
  city: { sky: ['#a4c9ec', '#fbeedd'], far: '#aebccb', mid: '#c3c9cf', near: '#b6bcae', props: <>{[[40, 90, 90, '#7b8da6'], [140, 140, 70, '#94a6bd'], [560, 120, 80, '#8a9bb3'], [650, 60, 110, '#71839c'], [320, 170, 120, '#a5b4c6']].map(([x, y, w, c], i) => <g key={i}><path d={`M${x} 264V${y}h${w}V264z`} fill={String(c)} />{Array.from({ length: Math.floor((250 - Number(y)) / 26) }, (_, k) => <path key={k} d={`M${Number(x) + 12} ${Number(y) + 16 + k * 26}h${Number(w) - 24}`} stroke="#ffe9a6" strokeWidth="9" strokeDasharray="12 10" />)}</g>)}</> },
  sky: { sky: ['#5e8fd8', '#dff1ff'], far: '#b9d8f4', mid: '#dcecfb', near: '#f3faff', props: <>{[[100, 150, 1], [330, 90, 0.7], [640, 130, 1.1]].map(([x, y, s], i) => <path key={i} transform={`translate(${x} ${y}) scale(${s})`} d="M-70 20c-24-34 18-52 34-36 10-34 62-30 64 0 32-14 58 22 30 38z" fill="#fff" opacity=".85" />)}<path d="M600 262l20-130h40l20 130z" fill="#a9b8d8" /><path d="M612 134h56l-28-54z" fill="#7c8fc0" /></> },
  swamp: { sky: ['#b6cfc0', '#eef0d6'], far: '#8fae93', mid: '#6f9a8f', near: '#7d9c62', props: <><path d="M60 330q120-24 260 0t240 6 220-8v36H60z" fill="#5a98a6" opacity=".8" /><Tree x={90} y={270} s={1.05} c="#5f7f4c" t="#5b4a3a" /><Tree x={700} y={268} s={1.2} c="#58784a" t="#5b4a3a" />{[250, 280, 540, 575].map((x) => <g key={x}><path d={`M${x} 340v-70`} stroke="#5f7a3e" strokeWidth="5" /><rect x={x - 6} y={262} width="12" height="30" rx="6" fill="#7c4f2e" /></g>)}</> },
  desert: { sky: ['#f7c98a', '#fff1cf'], far: '#e9bd7c', mid: '#e2ad66', near: '#edc583', props: <><path d="M90 262 200 110 310 262z" fill="#cf9650" /><path d="M200 110 310 262H220z" fill="#b57f3e" /><path d="M640 300v-90q0-22 22-22t22 22v90M640 262h-20q-20 0-20-20v-20M684 244h16q18 0 18-20v-14" stroke="#4e8d55" strokeWidth="22" fill="none" strokeLinecap="round" /><Rock x={420} y={300} s={0.6} c="#c78e50" /></> },
};
export const biomeColor = (b: Biome) => LOOKS[b].near;
/** Décor dessiné d'un milieu, utilisé pour les rencontres et les combats. */
export function Scene({ biome, className = '' }: { biome: Biome; className?: string }) {
  const l = LOOKS[biome];
  return (
    <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <defs><linearGradient id={`sc-${biome}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={l.sky[0]} /><stop offset=".6" stopColor={l.sky[1]} /></linearGradient></defs>
      <rect width="800" height="450" fill={`url(#sc-${biome})`} />
      <path d="M0 236q110-60 230-26t240-14 330 20v50H0z" fill={l.far} />
      <path d="M0 262q200-34 400-8t400-10v206H0z" fill={l.mid} />
      {l.props}
      <path d="M0 372q190-46 420-18t380-20v116H0z" fill={l.near} opacity=".9" />
    </svg>
  );
}
/** Portrait de dresseur, composé à partir d'un numéro. */
export function Face({ look, className = '' }: { look: number; className?: string }) {
  const skin = ['#ffd9b5', '#e9b388', '#b97a50', '#8a5636', '#f6c9a0'][look % 5];
  const hair = ['#4a3226', '#d9a441', '#c8553d', '#2b2f45', '#7fb069', '#e58fb0', '#6d5bd0', '#e8e4da'][(look * 3) % 8];
  const cloth = ['#1f7a4c', '#c0472f', '#2470c9', '#8b5cc9', '#d18b15'][(look * 7) % 5];
  const cut = look % 6;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <rect width="100" height="100" rx="26" fill={['#cfe9f5', '#fbe3b8', '#d9efcf', '#ecd9f3', '#ffd9cf'][(look * 11) % 5]} />
      <path d="M14 100c0-22 16-30 36-30s36 8 36 30z" fill={cloth} /><path d="M40 62h20v14q-10 8-20 0z" fill={skin} />
      {cut === 1 && <path d="M22 50C14 84 30 84 32 74V40h36v34c2 10 18 10 10-24z" fill={hair} />}{cut === 4 && <><circle cx="20" cy="46" r="12" fill={hair} /><circle cx="80" cy="46" r="12" fill={hair} /></>}
      <path d="M26 42c0-18 10-26 24-26s24 8 24 26c0 18-11 28-24 28S26 60 26 42z" fill={skin} />
      <path d={['M24 42c-4-28 14-34 28-32 18 0 28 12 24 32-6-4-8-12-10-16-12 6-26 4-34 2-2 6-4 10-8 14z', 'M24 44C20 16 36 8 50 8s30 8 26 36C68 34 62 28 50 26 38 28 32 34 24 44z', 'M24 40 20 20l12 4 4-14 12 8 10-10 6 12 14-4-4 24c-6-8-10-10-24-10S30 34 24 40z', 'M22 38C22 14 36 10 50 10s28 6 28 28l-10-8H32z', 'M24 42C20 18 36 8 50 10s30 8 26 32C66 38 60 24 50 24S32 38 24 42z', 'M26 34c2-20 12-24 24-24s22 4 24 24c-14-8-34-8-48 0z'][cut]} fill={hair} />
      {cut === 3 && <path d="M20 34q30-14 60 0l4 6H16zM26 32c0-24 48-24 48 0z" fill={cloth} />}
      <circle cx="41" cy="46" r="3.500" fill="#22303a" /><circle cx="59" cy="46" r="3.500" fill="#22303a" /><path d={look % 2 ? 'M42 57q8 8 16 0' : 'M43 59q8 3 14-2'} stroke="#7a3b2a" strokeWidth="3" fill="none" strokeLinecap="round" />
      {look % 7 === 2 && <path d="M33 46a8 8 0 1 0 16 0 8 8 0 1 0-16 0M51 46a8 8 0 1 0 16 0 8 8 0 1 0-16 0M49 45h2" stroke="#22303a" strokeWidth="2.500" fill="none" />}
    </svg>
  );
}
