import { useEffect, useState, type CSSProperties } from 'react';
import { artUrl, spriteUrl } from '../data/pokemon';
import { L } from '../lib/i18n';

interface Props {
  id: string;
  /** Texte alternatif : laisser vide quand le nom doit rester secret. */
  alt?: string;
  /** art : grande illustration ; sprite : petite image pixelisée */
  variant?: 'sprite' | 'art';
  shiny?: boolean;
  className?: string;
  imgClassName?: string;
  imgStyle?: CSSProperties;
  eager?: boolean;
}

export function PokeImage({ id, alt = '', variant = 'sprite', shiny, className = '', imgClassName = '', imgStyle, eager }: Props) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const src = variant === 'art' ? artUrl(id, shiny) : spriteUrl(id, shiny);
  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);
  return (
    <div className={`${/\b(absolute|fixed|sticky)\b/.test(className) ? '' : 'relative'} overflow-hidden ${className}`}>
      {!loaded && !failed && <div className="hh-shimmer absolute inset-0" aria-hidden />}
      {failed ? (
        <span className="flex h-full w-full items-center justify-center font-display text-2xl font-extrabold text-ink-3" role="img" aria-label={L('Image indisponible', 'Image unavailable')}>
          ?
        </span>
      ) : (
        <img
          // Une nouvelle image repart toujours de zéro : aucune transition depuis l'image précédente, déjà nette.
          key={src}
          src={src}
          alt={alt}
          draggable={false}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`h-full w-full select-none object-contain transition-opacity duration-300 ${variant === 'sprite' ? 'pixelated scale-[1.25]' : ''} ${loaded ? 'opacity-100' : 'opacity-0'} ${imgClassName}`}
          style={imgStyle}
        />
      )}
    </div>
  );
}
