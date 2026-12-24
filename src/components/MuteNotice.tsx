import { Volume2 } from 'lucide-react';
import { L } from '../lib/i18n';
import { setMuted, useMixer } from '../lib/mixer';

/** Rappel affiché dans les jeux d'écoute quand le son est coupé. */
export function MuteNotice() {
  const { muted, volumes } = useMixer();
  if (!muted && volumes.cry > 0) return null;
  return (
    <div className="mx-auto mb-5 flex max-w-xl flex-wrap items-center justify-center gap-3 rounded-2xl bg-sun px-5 py-3 text-[#10302a]" role="status" data-testid="mute-notice">
      <strong>{muted ? L('Le son est coupé.', 'Sound is off.') : L('Les cris sont au minimum.', 'Cries are turned all the way down.')}</strong>
      {muted && (
        <button className="inline-flex items-center gap-2 rounded-xl bg-[#10302a] px-4 py-2 font-bold text-white" onClick={() => setMuted(false)}>
          <Volume2 className="h-4 w-4" /> {L('Remettre le son', 'Turn it on')}
        </button>
      )}
    </div>
  );
}
