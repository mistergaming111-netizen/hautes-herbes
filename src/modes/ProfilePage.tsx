import { Check, Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { SavePanel } from '../components/SavePanel';
import { Berry } from '../components/Berry';
import { EggCard } from '../components/EggCard';
import { Bar } from '../components/PageHead';
import { PokeImage } from '../components/PokeImage';
import { WeeklyCard } from '../components/WeeklyCard';
import type { Route } from '../data/modes';
import { POKE_BY_ID, POKEMON } from '../data/pokemon';
import { GENS, REGION } from '../data/types';
import { ACHIEVEMENTS, unlockedMap } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { badges, FINAL } from '../lib/badges';
import { friendship, setCompanion, useCompanion } from '../lib/companion';
import { foundSet } from '../lib/found';
import { L, locale } from '../lib/i18n';
import { BORDERS, TITLES, cosmeticById, isOwned, saveProfile, useProfile } from '../lib/profile';
import { normalize } from '../lib/text';

export function ProfilePage({ go }: { go: (r: Route) => void }) {
  const { profile, level, berries, score } = useProfile();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [q, setQ] = useState('');
  const [pickFor, setPickFor] = useState<'avatar' | 'mate'>('avatar');
  const mate = useCompanion();
  const won = useMemo(badges, []);
  const chosen = pickFor === 'avatar' ? profile.avatar : (mate?.id ?? null);
  const choose = (id: string) => {
    sfx.click();
    if (pickFor === 'avatar') saveProfile({ avatar: id });
    else setCompanion(mate?.id === id ? null : id);
  };
  const found = useMemo(foundSet, []);
  const ach = Object.keys(unlockedMap()).length;
  const avatars = POKEMON.filter((p) => found.has(p.id) && (!q || normalize(p.name).includes(normalize(q))));
  const saveName = () => {
    const n = name.trim().slice(0, 20);
    if (n) saveProfile({ name: n });
    setEditing(false);
    sfx.click();
  };

  return (
    <section className="mx-auto max-w-6xl space-y-4 px-4 pb-48 pt-10">
      <div className="flex flex-col items-center gap-6 pb-4 text-center sm:flex-row sm:text-left" data-testid="profile-card">
        <Avatar profile={profile} size={148} />
        <div className="w-full flex-1">
          {editing ? (
            <form className="flex max-w-md gap-2" onSubmit={(e) => (e.preventDefault(), saveName())}>
              <input className="hh-input" value={name} maxLength={20} autoFocus aria-label={L('Ton nom', 'Your name')} onChange={(e) => setName(e.target.value)} data-testid="profile-name-input" />
              <button className="hh-btn hh-btn-magic !px-4" aria-label={L('Enregistrer le nom', 'Save name')}>
                <Check className="h-5 w-5" />
              </button>
            </form>
          ) : (
            <h1 className="hh-title break-words text-4xl sm:text-6xl">
              {profile.name}
              <button className="ml-3 inline-flex rounded-full bg-paper-3 p-2.5 align-middle text-ink-2 hover:text-ink-1" onClick={() => setEditing(true)} aria-label={L('Changer de nom', 'Change name')} data-testid="profile-name">
                <Pencil className="h-5 w-5" />
              </button>
            </h1>
          )}
          <p className="mt-1 text-lg text-ink-2">{cosmeticById(profile.title)?.name}</p>
          <div className="mt-4 max-w-md">
            <div className="mb-1.5 flex items-baseline justify-between">
              <strong className="font-display text-xl">
                {L('Niveau', 'Level')} {level.level}
              </strong>
              <span className="text-sm tabular-nums text-ink-2">{L(`encore ${level.needed - level.current} points`, `${level.needed - level.current} points to go`)}</span>
            </div>
            <Bar ratio={level.ratio} className="!bg-paper-3" />
          </div>
        </div>
      </div>

      <dl className="hh-panel grid grid-cols-2 gap-y-4 p-5 pb-7 sm:grid-cols-4">
        {[
          [L('Points gagnés', 'Points earned'), score.toLocaleString(locale())],
          [L('Baies à dépenser', 'Berries to spend'), <span key="b" className="inline-flex items-center gap-1.5"><Berry /> {berries.toLocaleString(locale())}</span>],
          [L('Pokémon trouvés', 'Pokémon found'), found.size],
          [L('Succès', 'Achievements'), `${ach}/${ACHIEVEMENTS.length}`],
        ].map(([k, v]) => (
          <div key={String(k)} className="px-2">
            <dt className="text-sm text-ink-2">{k}</dt>
            <dd className="font-display text-2xl font-extrabold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="hh-panel p-5 pb-7" data-testid="badge-case">
        <h2 className="hh-title text-2xl">{L('Badges', 'Badges')}</h2>
        <div className="mt-3 grid grid-cols-5 gap-x-2 gap-y-4 sm:grid-cols-10">
          {[...GENS, 0].map((g) => {
            const has = won.has(g ? String(g) : FINAL);
            return (
              <a key={g} href="#/carte" className="text-center text-sm font-bold">
                <Badge gen={g} off={!has} className="mx-auto mb-1 w-full max-w-[72px]" />
                <span className={has ? '' : 'text-ink-3'}>{g ? REGION[g].name : L('Finale', 'Final')}</span>
              </a>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <EggCard />
        <WeeklyCard />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="hh-panel p-5 pb-8" data-testid="avatar-picker">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist">
            {([['avatar', 'Avatar'], ['mate', L('Compagnon', 'Companion')]] as const).map(([k, label]) => (
              <button key={k} role="tab" aria-selected={pickFor === k} onClick={() => (sfx.click(), setPickFor(k))} className={`rounded-xl px-4 py-1.5 font-display text-xl font-extrabold ${pickFor === k ? 'bg-leaf text-paper' : 'text-ink-2 hover:bg-paper-tint'}`} data-testid={`pick-${k}`}>
                {label}
              </button>
            ))}
          </div>
          {pickFor === 'mate' && (
            <p className="mt-2 text-sm text-ink-2">
              {mate ? L(`${POKE_BY_ID[mate.id]?.name} se promène en bas de l’écran. Amitié : ${friendship()}. Touche-le une deuxième fois ici pour le laisser se reposer.`, `${POKE_BY_ID[mate.id]?.name} is strolling at the bottom of the screen. Friendship: ${friendship()}. Tap it again here to let it rest.`) : L('Il se promène en bas de l’écran et réagit à tes parties. Tu peux le caresser d’un clic.', 'It strolls at the bottom of the screen and reacts to your games. Click it to pet it.')}
            </p>
          )}
          {found.size === 0 ? (
            <p className="mt-2 text-ink-2">{L('Trouve un Pokémon dans un jeu et tu pourras en faire ton avatar.', 'Find a Pokémon in a game and you can make it your avatar.')}</p>
          ) : (
            <>
              <input className="hh-input mb-3 mt-3 !py-2.5" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L(`Chercher parmi ${found.size}`, `Search among ${found.size}`)} aria-label={L('Chercher un avatar', 'Search avatars')} />
              <div className="grid max-h-72 grid-cols-5 gap-2 overflow-y-auto p-1 sm:grid-cols-7">
                {avatars.map((p) => (
                  <button key={p.id} title={p.name} aria-pressed={chosen === p.id} onClick={() => choose(p.id)} className={`aspect-square rounded-2xl ${chosen === p.id ? 'bg-sun' : 'bg-paper hover:bg-paper-tint'}`}>
                    <PokeImage id={p.id} alt={p.name} className="h-full w-full" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="hh-panel p-5 pb-8">
          <h2 className="hh-title text-2xl">{L('Cadre et titre', 'Frame and title')}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {BORDERS.filter((b) => isOwned(b.id, b.price)).map((b) => (
              <button key={b.id} title={b.name} aria-label={b.name} aria-pressed={profile.border === b.id} onClick={() => (sfx.click(), saveProfile({ border: b.id }))} className={`rounded-2xl p-2.5 ${profile.border === b.id ? 'bg-sun' : 'bg-paper hover:bg-paper-tint'}`}>
                <Avatar profile={{ ...profile, border: b.id }} size={52} />
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {TITLES.filter((t) => isOwned(t.id, t.price)).map((t) => (
              <button key={t.id} aria-pressed={profile.title === t.id} onClick={() => (sfx.click(), saveProfile({ title: t.id }))} className={`rounded-full px-4 py-2 font-bold ${profile.title === t.id ? 'bg-sun text-[#10302a]' : 'bg-paper text-ink-2 hover:bg-paper-tint'}`}>
                {t.name}
              </button>
            ))}
          </div>
          <button className="hh-btn mt-5" onClick={() => (sfx.click(), go('boutique'))}>
            {L('En trouver d’autres à la boutique', 'Find more in the shop')}
          </button>
        </div>
      </div>
      <SavePanel />
    </section>
  );
}
