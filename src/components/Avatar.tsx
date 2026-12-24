import { cosmeticById, type Profile } from '../lib/profile';
import { PokeImage } from './PokeImage';

export function Avatar({ profile, size = 40, className = '' }: { profile: Profile; size?: number; className?: string }) {
  const frame = cosmeticById(profile.border)?.css ?? 'hh-frame-leaf';
  const pad = Math.max(3, Math.round(size * 0.07));
  return (
    <span className={`hh-frame ${frame} relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }} data-testid="avatar">
      <span className="absolute overflow-hidden rounded-[28%] bg-paper-2" style={{ inset: pad }}>
        {profile.avatar ? (
          <PokeImage id={profile.avatar} variant={size > 60 ? 'art' : 'sprite'} className="h-full w-full" />
        ) : (
          <span className="flex h-full w-full items-center justify-center font-display font-extrabold text-leaf" style={{ fontSize: size * 0.45 }}>
            {profile.name.trim().charAt(0).toUpperCase() || '?'}
          </span>
        )}
      </span>
    </span>
  );
}
