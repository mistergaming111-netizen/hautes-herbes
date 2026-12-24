import { Download, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { drawCard } from '../lib/card';
import { L } from '../lib/i18n';
import { todayKey } from '../lib/random';
import { Modal } from './Modal';

/** Aperçu de la carte, à télécharger ou à envoyer. */
export function CardModal({ text, open, onClose }: { text: string; open: boolean; onClose: () => void }) {
  const [img, setImg] = useState<{ url: string; file: File } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!open) return;
    let live = true;
    let url = '';
    setFailed(false);
    drawCard(text)
      .then((c) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no()), 'image/png')))
      .then((b) => {
        if (!live) return;
        url = URL.createObjectURL(b);
        setImg({ url, file: new File([b], `hautes-herbes-${todayKey()}.png`, { type: 'image/png' }) });
        unlock('card');
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
      setImg(null);
    };
  }, [open, text]);
  const canSend = !!img && !!navigator.canShare?.({ files: [img.file] });
  return (
    <Modal open={open} onClose={onClose} title={L('Ton résultat en image', 'Your result as a picture')}>
      <div className="p-5 pb-8 text-center sm:p-6 sm:pb-9" data-testid="card-modal">
        {failed && <p className="py-10 text-ko">{L('L’image n’a pas pu être créée. Réessaie.', 'The picture couldn’t be created. Try again.')}</p>}
        {!failed && (
          <div className="mx-auto aspect-[4/5] max-h-[58vh] overflow-hidden rounded-2xl bg-paper-tint">
            {img ? <img src={img.url} alt={L('Carte de résultat', 'Result card')} className="h-full w-full" /> : <div className="hh-shimmer h-full w-full" />}
          </div>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {img && (
            <a className="hh-btn hh-btn-magic" href={img.url} download={img.file.name} onClick={() => sfx.click()} data-testid="card-download">
              <Download className="h-5 w-5" /> {L('Télécharger', 'Download')}
            </a>
          )}
          {canSend && (
            <button className="hh-btn" onClick={() => navigator.share({ files: [img!.file] }).catch(() => {})}>
              <Send className="h-5 w-5" /> {L('Envoyer', 'Send')}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
