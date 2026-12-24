import { TYPES } from '../data/types';

export function TypeBadge({ t, small, children }: { t: number; small?: boolean; children?: React.ReactNode }) {
  const { name, color, dark } = TYPES[t];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-bold ${small ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'}`} style={{ background: color, color: dark ? '#1c2620' : '#fff' }}>
      {name}
      {children}
    </span>
  );
}
