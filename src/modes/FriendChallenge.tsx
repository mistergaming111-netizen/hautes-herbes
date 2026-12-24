import { Check, Copy, Flag, Link2, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Confetti } from '../components/Confetti';
import { ModeShell } from '../components/ModeShell';
import { PokeImage } from '../components/PokeImage';
import { PokeSearch } from '../components/PokeSearch';
import { ShareRow } from '../components/ShareRow';
import type { ModeMeta } from '../data/modes';
import { POKE_BY_ID } from '../data/pokemon';
import type { Pokemon } from '../data/types';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { BRAND } from '../lib/brand';
import { comparePokemon, VERDICT_EMOJI } from '../lib/compare';
import { L } from '../lib/i18n';
import { loadProfile } from '../lib/profile';
import { copyText } from '../lib/share';
import { addBonusPoints } from '../lib/storage';
import { ClassicGrid, Legend } from './ClassicMode';

interface Payload {
  /** Pokémon, pseudo, message */
  c: string;
  n: string;
  m: string;
}

const KEY = 'hautes-herbes-defi';

/** Brouille le défi (XOR + base64url) : le Pokémon n'apparaît pas en clair dans le lien. */
export function encodeChallenge(p: Payload): string {
  const x = new TextEncoder().encode(JSON.stringify(p)).map((b, i) => b ^ KEY.charCodeAt(i % KEY.length));
  let bin = '';
  x.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeChallenge(code: string): Payload | null {
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(bin, (ch, i) => ch.charCodeAt(0) ^ KEY.charCodeAt(i % KEY.length));
    const p = JSON.parse(new TextDecoder().decode(bytes)) as Payload;
    return POKE_BY_ID[p.c] ? { c: p.c, n: String(p.n ?? '').slice(0, 24), m: String(p.m ?? '').slice(0, 90) } : null;
  } catch {
    return null;
  }
}

function Creator() {
  const [poke, setPoke] = useState<Pokemon | null>(null);
  const [name, setName] = useState(loadProfile().name);
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const link = poke ? `${window.location.origin}${window.location.pathname}#/defi/${encodeChallenge({ c: poke.id, n: name.trim(), m: msg.trim() })}` : '';
  const copy = async () => {
    sfx.click();
    if (!(await copyText(link))) return;
    setCopied(true);
    unlock('friend_challenge');
    window.setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="hh-panel mx-auto max-w-2xl space-y-6 p-6 pb-9 sm:p-9" data-testid="challenge-creator">
      <div>
        <p className="mb-2 font-bold">{L('Le Pokémon à faire deviner', 'The Pokémon to guess')}</p>
        {poke ? (
          <div className="flex items-center gap-4 rounded-2xl bg-paper p-3">
            <PokeImage id={poke.id} variant="art" eager className="h-20 w-20 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="hh-title text-2xl">{poke.name}</p>
              <p className="text-sm text-ink-2">{poke.title}</p>
            </div>
            <button className="hh-btn-ghost" onClick={() => setPoke(null)}>
              <RotateCcw className="h-4 w-4" /> {L('Changer', 'Change')}
            </button>
          </div>
        ) : (
          <PokeSearch onSelect={setPoke} />
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block font-bold">{L('Ton pseudo', 'Your name')}</span>
          <input className="hh-input" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-2 block font-bold">{L('Un petit mot (facultatif)', 'A short note (optional)')}</span>
          <input className="hh-input" value={msg} maxLength={90} placeholder={L('Bonne chance…', 'Good luck…')} onChange={(e) => setMsg(e.target.value)} />
        </label>
      </div>
      {poke ? (
        <div>
          <p className="mb-2 font-bold">{L('Le lien à envoyer', 'The link to send')}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input readOnly value={link} className="hh-input text-sm" onFocus={(e) => e.currentTarget.select()} aria-label={L('Lien du défi', 'Challenge link')} data-testid="challenge-link" />
            <button className="hh-btn hh-btn-magic shrink-0" onClick={copy} data-testid="challenge-copy">
              {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />} {copied ? L('Copié', 'Copied') : L('Copier le lien', 'Copy link')}
            </button>
          </div>
          <p className="mt-3 text-sm text-ink-2">{L('Le nom du Pokémon n’est pas lisible dans le lien.', 'The Pokémon’s name can’t be read in the link.')}</p>
        </div>
      ) : (
        <p className="text-sm text-ink-2">{L('Choisis un Pokémon et le lien apparaîtra ici.', 'Pick a Pokémon and the link will appear here.')}</p>
      )}
    </div>
  );
}

function Player({ payload }: { payload: Payload }) {
  const target = POKE_BY_ID[payload.c];
  const [guesses, setGuesses] = useState<Pokemon[]>([]);
  const [gaveUp, setGaveUp] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [shake, setShake] = useState(0);
  const timer = useRef<number>();
  const won = guesses.some((p) => p.id === target.id);
  const rows = useMemo(() => guesses.map((p) => ({ p, cells: comparePokemon(p, target) })), [guesses, target]);
  const from = payload.n || L('un ami mystérieux', 'a mysterious friend');
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const guess = (p: Pokemon) => {
    setFresh((f) => new Set(f).add(p.id));
    setGuesses((g) => [p, ...g]);
    if (p.id !== target.id) {
      sfx.click();
      setShake((s) => s + 1);
      return;
    }
    addBonusPoints(60);
    timer.current = window.setTimeout(() => {
      sfx.victory();
      setRevealed(true);
    }, 2600);
  };
  const giveUp = () => {
    sfx.defeat();
    setGaveUp(true);
    setRevealed(true);
  };

  const shareText = [
    `🌿 ${BRAND}, ${L('défi de', 'challenge from')} ${from}`,
    won ? L(`Relevé en ${guesses.length} essai${guesses.length > 1 ? 's' : ''}`, `Beaten in ${guesses.length} guess${guesses.length > 1 ? 'es' : ''}`) : L('Il s’est échappé !', 'It got away!'),
    ...[...rows].reverse().slice(0, 8).map((r) => r.cells.map((c) => VERDICT_EMOJI[c.verdict]).join('')),
  ].join('\n');

  return (
    <>
      <div className="mx-auto mb-6 max-w-xl text-center" data-testid="challenge-intro">
        <p className="hh-title text-2xl sm:text-3xl">{L(`${from} te met au défi`, `${from} challenges you`)}</p>
        {payload.m && <p className="mx-auto mt-3 w-fit rounded-2xl bg-paper-3 px-5 py-3 text-lg">{payload.m}</p>}
      </div>
      {!won && !gaveUp && (
        <div className="mx-auto max-w-xl space-y-4">
          <PokeSearch onSelect={guess} exclude={guesses.map((p) => p.id)} shake={shake} />
          {guesses.length > 0 && (
            <div className="flex justify-center">
              <button className="hh-btn-ghost" onClick={giveUp}>
                <Flag className="h-4 w-4" /> {L('Abandonner', 'Give up')}
              </button>
            </div>
          )}
        </div>
      )}
      {revealed && (
        <div className="hh-panel mx-auto max-w-2xl p-6 pb-9 text-center" data-testid="challenge-result">
          <Confetti fire={won} />
          <PokeImage id={target.id} alt="" variant="art" eager className="mx-auto h-48 w-48" />
          <p className={`font-display text-lg font-bold ${won ? 'text-ok' : 'text-ko'}`}>{won ? L('Défi relevé, c’était', 'Challenge beaten, it was') : L('Raté, c’était', 'Missed it, it was')}</p>
          <h2 className="hh-title mb-5 text-4xl sm:text-5xl">{target.name}</h2>
          <ShareRow text={shareText} />
          <a href="#/defi" className="mt-4 inline-flex items-center gap-2 font-bold text-leaf underline underline-offset-4" onClick={() => sfx.click()}>
            <Link2 className="h-4 w-4" /> {L('Créer mon propre défi', 'Create my own challenge')}
          </a>
        </div>
      )}
      <ClassicGrid rows={rows} fresh={fresh} targetId={target.id} />
      <Legend />
    </>
  );
}

export function FriendChallenge({ meta, code }: { meta: ModeMeta; code: string | null }) {
  const payload = useMemo(() => (code ? decodeChallenge(code) : null), [code]);
  return (
    <ModeShell meta={meta} daily={false} gen={false}>
      {payload ? (
        <Player payload={payload} key={code} />
      ) : code ? (
        <div className="hh-panel mx-auto max-w-lg p-7 pb-9 text-center" data-testid="challenge-invalid">
          <p className="hh-title text-2xl">{L('Ce lien ne marche pas', 'This link doesn’t work')}</p>
          <p className="mb-5 mt-2 text-ink-2">{L('Il est incomplet ou abîmé. Demande à ton ami de te le renvoyer.', 'It’s incomplete or damaged. Ask your friend to send it again.')}</p>
          <a href="#/defi" className="hh-btn">
            {L('Créer un défi', 'Create a challenge')}
          </a>
        </div>
      ) : (
        <Creator />
      )}
    </ModeShell>
  );
}
