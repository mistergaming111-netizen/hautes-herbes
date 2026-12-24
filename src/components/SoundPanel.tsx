import { Bird, Bell, CloudSun, Megaphone, Music, Volume2, VolumeX, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { playCry } from '../lib/cry';
import { L } from '../lib/i18n';
import { setMuted, setVolume, useMixer, type Bus } from '../lib/mixer';
import { isMusicOn, onMusicChange, startMusic, stopMusic } from '../lib/music';
import { natureWanted, startNature, stopNature } from '../lib/nature';
import { setWeatherChoice, weatherChoice, type WeatherChoice } from '../lib/sky';
import { Modal } from './Modal';

function Switch({ on, onChange, label, testid }: { on: boolean; onChange: (v: boolean) => void; label: string; testid?: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} data-testid={testid} className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? 'bg-leaf' : 'bg-ink-4'}`}>
      <span className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-paper-3 transition-transform ${on ? 'translate-x-6' : ''}`} />
    </button>
  );
}

const SKIES: [WeatherChoice, string][] = [['auto', L('Au hasard', 'Random')], ['clear', L('Soleil', 'Clear')], ['cloudy', L('Nuages', 'Clouds')], ['rain', L('Pluie', 'Rain')], ['snow', L('Neige', 'Snow')], ['wind', L('Vent', 'Wind')], ['rainbow', L('Arc-en-ciel', 'Rainbow')]];

/** Réglages du son et de l'ambiance. */
export function SoundPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { muted, volumes } = useMixer();
  const [music, setMusic] = useState(isMusicOn);
  const [nature, setNature] = useState(natureWanted);
  const [weather, setWeather] = useState(weatherChoice);
  useEffect(() => onMusicChange(setMusic), []);
  const rows: { bus: Bus; icon: LucideIcon; name: string; note: string; on?: boolean; toggle?: (v: boolean) => void; test?: () => void }[] = [
    { bus: 'music', icon: Music, name: L('Musique', 'Music'), note: L('Un morceau par ambiance', 'One track per mood'), on: music, toggle: (v) => (v ? (startMusic(), unlock('music')) : stopMusic()) },
    { bus: 'nature', icon: Bird, name: L('Nature', 'Nature'), note: L('Oiseaux, grillons, vent, pluie', 'Birds, crickets, wind, rain'), on: nature, toggle: (v) => (setNature(v), v ? startNature() : stopNature()) },
    { bus: 'sfx', icon: Bell, name: L('Effets', 'Effects'), note: L('Clics, herbe, fanfares', 'Clicks, grass, fanfares'), test: () => sfx.correct() },
    { bus: 'cry', icon: Megaphone, name: L('Cris', 'Cries'), note: L('La voix des Pokémon', 'The Pokémon’s voices'), test: () => void playCry('25').catch(() => {}) },
  ];
  return (
    <Modal open={open} onClose={onClose} title={L('Sons et ambiance', 'Sound and mood')}>
      <div className="p-5 pb-8 sm:p-6 sm:pb-9" data-testid="sound-panel">
        <button className={`hh-btn w-full ${muted ? 'hh-btn-magic' : ''}`} onClick={() => setMuted(!muted)} data-testid="panel-mute">
          {muted ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />} {muted ? L('Remettre le son', 'Turn sound back on') : L('Tout couper', 'Mute everything')}
        </button>
        <ul className={`mt-3 divide-y-2 divide-ink-5 transition-opacity ${muted ? 'opacity-50' : ''}`}>
          {rows.map((r) => (
            <li key={r.bus} className="py-4">
              <div className="flex items-center gap-3">
                <r.icon className="h-6 w-6 shrink-0 text-leaf" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-tight">{r.name}</span>
                  <span className="block text-sm text-ink-2">{r.note}</span>
                </span>
                {r.toggle && <Switch on={!!r.on} onChange={r.toggle} label={r.name} testid={`switch-${r.bus}`} />}
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(volumes[r.bus] * 100)}
                onChange={(e) => {
                  setVolume(r.bus, Number(e.target.value) / 100);
                  unlock('mixer');
                }}
                onPointerUp={r.test}
                aria-label={`${L('Volume', 'Volume')} : ${r.name}`}
                className="hh-range mt-3 w-full"
                style={{ '--v': `${volumes[r.bus] * 100}%` } as React.CSSProperties}
                data-testid={`volume-${r.bus}`}
              />
            </li>
          ))}
        </ul>
        <div className="border-t-2 border-ink-5 pt-4">
          <div className="flex items-center gap-3">
            <CloudSun className="h-6 w-6 shrink-0 text-leaf" />
            <span>
              <span className="block font-display text-lg font-bold leading-tight">{L('Météo', 'Weather')}</span>
              <span className="block text-sm text-ink-2">{L('Au hasard, elle change toutes les 3 heures. Ta position n’est jamais utilisée.', 'Left to chance, it changes every 3 hours. Your location is never used.')}</span>
            </span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {SKIES.map(([id, label]) => (
              <button key={id} aria-pressed={weather === id} onClick={() => (sfx.click(), setWeather(id), setWeatherChoice(id))} className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${weather === id ? 'bg-leaf text-paper' : 'bg-paper text-ink-2 hover:bg-paper-tint'}`} data-testid={`sky-${id}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
