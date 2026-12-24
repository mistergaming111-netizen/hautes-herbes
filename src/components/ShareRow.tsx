import { Check, ChevronRight, ImageDown, Share2 } from 'lucide-react';
import { useState } from 'react';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { copyText } from '../lib/share';
import { CardModal } from './CardModal';
import { Suite } from './Suite';

/** Fin de partie : aperçu du texte à partager, bouton de copie et partie suivante. */
export function ShareRow({ text, onNext, nextLabel }: { text: string; onNext?: () => void; nextLabel?: string }) {
  const [copied, setCopied] = useState(false);
  const [card, setCard] = useState(false);
  const share = async () => {
    sfx.click();
    if (!(await copyText(text))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="space-y-5">
      <pre className="mx-auto w-fit max-w-full whitespace-pre-wrap rounded-2xl bg-paper px-5 py-3 text-center font-sans text-sm leading-relaxed text-ink-2" data-testid="share-text">{text}</pre>
      <div className="flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
        <button className="hh-btn" onClick={share} data-testid="share-btn">
          {copied ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />} {copied ? L('Copié', 'Copied') : L('Copier le résultat', 'Copy result')}
        </button>
        <button className="hh-btn" onClick={() => (sfx.click(), setCard(true))} data-testid="card-btn">
          <ImageDown className="h-5 w-5" /> {L('En faire une image', 'Make a picture')}
        </button>
        {onNext && (
          <button className="hh-btn hh-btn-magic" onClick={onNext} data-testid="next-btn">
            {nextLabel} <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
      {onNext && <Suite />}
      <CardModal text={text} open={card} onClose={() => setCard(false)} />
    </div>
  );
}

export const endlessLabel = () => L('Continuer en Infini', 'Continue in Endless');
