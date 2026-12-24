import { Play, Rabbit, Snail, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { loadCry, peaks, playCry } from '../lib/cry';
import { L } from '../lib/i18n';

const BARS = 56;

/** Lecteur de cri : l'onde sonore se colore pendant la lecture. */
export function CryPlayer({ id }: { id: string }) {
  const [wave, setWave] = useState<number[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pos, setPos] = useState(-1);
  const timer = useRef<number>();
  useEffect(() => {
    let live = true;
    loadCry(id).then(
      (b) => live && setWave(peaks(b, BARS)),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
      window.clearInterval(timer.current);
    };
  }, [id]);
  const play = async (rate: number) => {
    try {
      const dur = await playCry(id, rate);
      const t0 = performance.now();
      window.clearInterval(timer.current);
      timer.current = window.setInterval(() => {
        const k = (performance.now() - t0) / 1000 / dur;
        setPos(k >= 1 ? -1 : k);
        if (k >= 1) window.clearInterval(timer.current);
      }, 40);
    } catch {
      setFailed(true);
    }
  };
  return (
    <div className="hh-panel p-5 pb-8 sm:p-8" data-testid="cry-board">
      {failed ? (
        <p className="flex flex-col items-center gap-3 text-center text-ink-2">
          <VolumeX className="h-8 w-8" />
          {L('Ce navigateur n’arrive pas à lire le cri. Les indices restent disponibles, ou essaie avec Chrome, Edge ou Firefox.', 'This browser can’t play the cry. Hints still work, or try Chrome, Edge or Firefox.')}
        </p>
      ) : (
        <>
          <button className="flex h-32 w-full items-center gap-[3px] rounded-2xl px-1" onClick={() => play(1)} disabled={!wave} aria-label={L('Écouter le cri', 'Play the cry')} data-testid="cry-wave">
            {(wave ?? Array<number>(BARS).fill(0.08)).map((v, i) => (
              <span key={i} className={`flex-1 rounded-full transition-colors ${pos >= 0 && i / BARS <= pos ? 'bg-leaf' : 'bg-ink-4'}`} style={{ height: `${Math.max(6, v * 100)}%` }} />
            ))}
          </button>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button className="hh-btn hh-btn-magic" onClick={() => play(1)} disabled={!wave} data-testid="cry-play">
              <Play className="h-5 w-5 fill-current" /> {L('Écouter', 'Listen')}
            </button>
            <button className="hh-btn" onClick={() => play(0.55)} disabled={!wave}>
              <Snail className="h-5 w-5" /> {L('Au ralenti', 'Slow')}
            </button>
            <button className="hh-btn" onClick={() => play(1.7)} disabled={!wave}>
              <Rabbit className="h-5 w-5" /> {L('En accéléré', 'Fast')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
