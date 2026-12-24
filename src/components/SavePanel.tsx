import { Download, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { sfx } from '../lib/audio';
import { exportSave, readSave, restoreSave } from '../lib/backup';
import { L } from '../lib/i18n';
import { Modal } from './Modal';

export function SavePanel() {
  const input = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState('');
  const found = (() => {
    try {
      return (JSON.parse(data?.['hh:found:v1'] ?? '[]') as string[]).length;
    } catch {
      return 0;
    }
  })();
  return (
    <div className="hh-panel p-5 pb-8" data-testid="save-panel">
      <h2 className="hh-title text-2xl">{L('Sauvegarde', 'Backup')}</h2>
      <p className="mt-2 text-ink-2">{L('Ta progression reste dans ce navigateur. Garde-la dans un fichier pour la retrouver sur un autre appareil.', 'Your progress stays in this browser. Keep it in a file to pick it up on another device.')}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="hh-btn" onClick={() => (sfx.click(), exportSave())} data-testid="save-export">
          <Download className="h-5 w-5" /> {L('Enregistrer un fichier', 'Save a file')}
        </button>
        <button className="hh-btn" onClick={() => input.current?.click()}>
          <Upload className="h-5 w-5" /> {L('Charger un fichier', 'Load a file')}
        </button>
        <input
          ref={input}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            setError('');
            try {
              setData(await readSave(f));
            } catch (err) {
              setError((err as Error).message);
            }
          }}
          data-testid="save-input"
        />
      </div>
      {error && <p className="mt-3 font-bold text-ko" role="alert">{error}</p>}
      <Modal open={!!data} onClose={() => setData(null)} title={L('Charger cette sauvegarde ?', 'Load this save?')}>
        <div className="p-6 pb-9">
          <p>{L(`Elle contient ${found} Pokémon trouvés. Elle remplacera ta progression actuelle sur cet appareil.`, `It holds ${found} found Pokémon. It will replace your current progress on this device.`)}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="hh-btn hh-btn-magic" onClick={() => data && restoreSave(data)} data-testid="save-confirm">{L('Remplacer ma progression', 'Replace my progress')}</button>
            <button className="hh-btn" onClick={() => setData(null)}>{L('Annuler', 'Cancel')}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
