import { Check, Sparkles, Sprout, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar } from '../components/Avatar';
import { Berry } from '../components/Berry';
import { SeedBall } from '../components/Capture';
import { TrailBit } from '../components/Companion';
import { burstColors, drawBit } from '../components/Confetti';
import { PageHead } from '../components/PageHead';
import { unlock } from '../lib/achievements';
import { sfx } from '../lib/audio';
import { getLang, L, locale } from '../lib/i18n';
import { giveBonusChest } from '../lib/bonus';
import { openGolden } from '../lib/eggs';
import { addSeeds, boostLeft, fmtLeft, seedById, SEEDS, startBoost, useFarm } from '../lib/farm';
import { BALLS, BORDERS, BURSTS, TITLES, TRAILS, buy, equip, equipped, isOwned, saveProfile, spendBerries, useProfile, type Cosmetic } from '../lib/profile';
import { setTheme, THEMES, useTheme, type ThemeId } from '../lib/theme';

type Tab = 'items' | 'themes' | 'pods' | 'bursts' | 'borders' | 'titles';

function PriceButton({ id, price, equipped, onEquip }: { id: string; price: number; equipped: boolean; onEquip: () => void }) {
  const { berries } = useProfile();
  const [missing, setMissing] = useState(false);
  if (equipped)
    return (
      <span className="flex items-center justify-center gap-2 py-3 font-display font-bold text-ok">
        <Check className="h-5 w-5" /> {L('Utilisé', 'In use')}
      </span>
    );
  if (isOwned(id, price))
    return (
      <button className="hh-btn w-full" onClick={() => (sfx.click(), onEquip())} data-testid="shop-equip">
        {L('Utiliser', 'Use')}
      </button>
    );
  const purchase = () => {
    if (buy(id, price)) {
      sfx.victory();
      unlock('shop_first');
      onEquip();
      return;
    }
    sfx.wrong();
    setMissing(true);
    window.setTimeout(() => setMissing(false), 2200);
  };
  const short = price - berries;
  return (
    <button className={`hh-btn w-full ${short <= 0 ? 'hh-btn-magic' : ''} ${missing ? 'hh-shake' : ''}`} onClick={purchase} data-testid="shop-buy">
      {missing ? L(`Il te manque ${short} baies`, `You need ${short} more berries`) : (<><Berry /> {price.toLocaleString(locale())}</>)}
    </button>
  );
}

function Item({ preview, name, desc, children }: { preview: ReactNode; name: string; desc?: string; children: ReactNode }) {
  return (
    <div className="hh-panel flex flex-col gap-3 p-4 pb-6" data-testid="shop-item">
      {preview}
      <div className="flex-1 text-center">
        <p className="font-display text-xl font-bold leading-tight">{name}</p>
        {desc && <p className="mt-1 text-sm text-ink-2">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

/** Aperçu immobile d'une envolée. */
function BurstPreview({ kind }: { kind: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, 260, 128);
    const colors = burstColors(kind);
    for (let i = 0; i < 22; i++) {
      const a = (i * 2.4) % 6.283;
      const r = 14 + i * 4.6;
      g.save();
      g.translate(130 + Math.cos(a) * r * 1.15, 64 + Math.sin(a) * r * 0.55);
      g.rotate(i);
      drawBit(g, kind, 6 + (i % 4) * 2, colors[i % colors.length]);
      g.restore();
    }
  }, [kind]);
  return <canvas ref={ref} width={260} height={128} className="h-32 w-full rounded-[18px] bg-paper-tint object-contain" aria-hidden />;
}

/** Objets à utiliser : ils peuvent s'acheter autant de fois qu'on veut. */
function Consumables() {
  useFarm(true);
  const { berries } = useProfile();
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);
  const charm = boostLeft('charm');
  const double = boostLeft('double');
  const items: { id: string; name: string; desc: string; price: number; art: ReactNode; use: () => string }[] = [
    { id: 'egg', name: L('Œuf mystère', 'Mystery egg'), desc: L('Des baies, ou un objet surprise une fois sur quatre.', 'Berries, or a surprise item one time in four.'), price: 220, art: <EggArt a="#fff6dc" b="#6cc36a" />, use: () => (giveBonusChest(), L('Il t’attend à l’accueil.', 'It’s waiting on the home page.')) },
    { id: 'gold', name: L('Œuf doré', 'Golden egg'), desc: L('Un objet de la boutique à coup sûr, jusqu’à 3 000 baies de valeur.', 'A guaranteed shop item, worth up to 3,000 berries.'), price: 1100, art: <EggArt a="#ffd34d" b="#fff3b8" />, use: () => { const r = openGolden(); return r.kind === 'cosmetic' ? `${r.label} : ${r.item.name}` : `+${r.amount}`; } },
    { id: 'charm', name: L('Charme brillant', 'Shiny charm'), desc: L('Deux fois plus de chromatiques pendant 24 heures.', 'Twice as many shinies for 24 hours.'), price: 650, art: <Sparkles className="h-20 w-20 fill-[#ffc83d] text-[#a86a00]" strokeWidth={1.2} />, use: () => (startBoost('charm', 24), L('C’est parti.', 'It’s on.')) },
    { id: 'double', name: L('Double récolte', 'Double harvest'), desc: L('Chaque partie rapporte deux fois plus de baies pendant une heure.', 'Every game earns twice the berries for an hour.'), price: 300, art: <Zap className="h-20 w-20 fill-[#ffc83d] text-[#a86a00]" strokeWidth={1.2} />, use: () => (startBoost('double', 1), L('C’est parti.', 'It’s on.')) },
    { id: 'seeds', name: L('Sachet de graines', 'Seed packet'), desc: L('Trois graines au hasard pour le jardin.', 'Three random seeds for the garden.'), price: 130, art: <Sprout className="h-20 w-20 text-leaf" strokeWidth={1.6} />, use: () => { const got = [0, 1, 2].map(() => SEEDS[Math.floor(Math.random() ** 1.4 * SEEDS.length)].id); got.forEach((s) => addSeeds(s)); return got.map((s) => seedById(s).name).join(', '); } },
  ];
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((it) => {
        const left = it.id === 'charm' ? charm : it.id === 'double' ? double : 0;
        return (
          <Item key={it.id} name={it.name} desc={it.desc} preview={<div className="flex h-32 items-center justify-center rounded-[18px] bg-paper-tint">{it.art}</div>}>
            {(note?.id === it.id || left > 0) && <p className="text-center font-bold text-leaf" aria-live="polite">{note?.id === it.id ? note.text : L(`Actif encore ${fmtLeft(left)}`, `Active for ${fmtLeft(left)}`)}</p>}
            <button
              className={`hh-btn w-full ${berries >= it.price ? 'hh-btn-magic' : ''}`}
              disabled={berries < it.price}
              onClick={() => {
                if (!spendBerries(it.price)) return;
                unlock('shop_first');
                sfx.caught();
                setNote({ id: it.id, text: it.use() });
              }}
              data-testid={`buy-${it.id}`}
            >
              <Berry /> {it.price.toLocaleString(locale())}
            </button>
          </Item>
        );
      })}
      <a href="#/jardin" className="hh-panel flex flex-col items-center justify-center gap-2 p-6 text-center hover:bg-paper-tint" onClick={() => sfx.click()}>
        <span className="hh-title text-2xl">{L('À court de baies ?', 'Out of berries?')}</span>
        <span className="text-ink-2">{L('Le jardin, les excursions et les quêtes en rapportent chaque jour.', 'The garden, trips and quests bring in more every day.')}</span>
      </a>
    </div>
  );
}

function EggArt({ a, b }: { a: string; b: string }) {
  return (
    <svg viewBox="0 0 100 112" className="h-28" aria-hidden>
      <path d="M50 6c22 0 38 34 38 60a38 38 0 0 1-76 0C12 40 28 6 50 6z" fill={a} />
      <g fill={b}>
        <circle cx="34" cy="38" r="9" /><circle cx="66" cy="30" r="6" /><circle cx="70" cy="72" r="11" /><circle cx="30" cy="80" r="7" /><circle cx="50" cy="56" r="5" />
      </g>
    </svg>
  );
}

/** Grille d'objets à porter dans une seule case (cosse, envolée, trace). */
function Wearables({ list, kind, def, art }: { list: Cosmetic[]; kind: 'ball' | 'burst' | 'trail'; def: string; art: (id: string) => ReactNode }) {
  const now = equipped(kind, def);
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
      {list.map((c) => {
        const id = c.id.split(':')[1];
        return (
          <Item key={c.id} name={c.name} preview={art(id)}>
            <PriceButton id={c.id} price={c.price} equipped={now === id} onEquip={() => equip(kind, c.id)} />
          </Item>
        );
      })}
    </div>
  );
}

/** Vignette d'une ambiance ; « Au fil du jour » montre les quatre moments côte à côte. */
function ThemeArt({ t }: { t: (typeof THEMES)[number] }) {
  if (t.id === 'auto')
    return (
      <div className="grid grid-cols-4 overflow-hidden rounded-[18px]">
        {(['aube', 'midi', 'crepuscule', 'nuit'] as const).map((id) => {
          const p = THEMES.find((x) => x.id === id)!.palette;
          return (
            <svg key={id} viewBox="0 0 80 170" className="w-full" style={{ background: `linear-gradient(rgb(${p['sky-1']}), rgb(${p['sky-2']}))` }} aria-hidden>
              <circle cx="40" cy={{ aube: 86, midi: 34, crepuscule: 82, nuit: 40 }[id]} r="15" fill={`rgb(${p.orb})`} />
              <path d="M0 104Q40 88 80 104V170H0z" fill={`rgb(${p['hill-1']})`} />
              <path d="M0 132Q40 146 80 132V170H0z" fill={`rgb(${p['grass-1']})`} />
            </svg>
          );
        })}
      </div>
    );
  const c = (k: string) => `rgb(${t.palette[k]})`;
  return (
    <svg viewBox="0 0 320 170" className="w-full rounded-[18px]" style={{ background: `linear-gradient(${c('sky-1')}, ${c('sky-2')})` }} aria-hidden>
      <circle cx="258" cy="42" r="20" fill={c('orb')} />
      <path d="M0 96C60 60 130 62 200 92S290 80 320 70V170H0z" fill={c('hill-1')} />
      <path d="M0 128C80 98 150 140 220 122S300 104 320 112V170H0z" fill={c('hill-2')} />
      <rect x="24" y="30" width="130" height="70" rx="12" fill={c('paper-3')} />
      <rect x="38" y="44" width="70" height="10" rx="5" fill={c('ink-1')} />
      <rect x="38" y="62" width="96" height="6" rx="3" fill={c('ink-3')} />
      <rect x="38" y="78" width="46" height="13" rx="6" fill={c('sun')} />
      <rect x="90" y="78" width="30" height="13" rx="6" fill={c('leaf')} />
      {Array.from({ length: 22 }, (_, i) => (
        <path key={i} d={`M${i * 15 - 4} 170Q${i * 15} 146 ${i * 15 + (i % 3) * 5 - 4} ${132 + (i % 4) * 5}Q${i * 15 + 8} 148 ${i * 15 + 10} 170z`} fill={c(i % 2 ? 'grass-1' : 'grass-2')} />
      ))}
    </svg>
  );
}

export function Shop() {
  const [tab, setTab] = useState<Tab>('items');
  const { profile, berries } = useProfile();
  const theme = useTheme();
  const lang = getLang() === 'en' ? 1 : 0;
  const equipTheme = (id: ThemeId) => {
    setTheme(id);
    if (id !== 'auto') unlock('theme');
  };
  const tabs: [Tab, string][] = [['items', L('Objets', 'Items')], ['themes', L('Ambiances', 'Moods')], ['pods', L('Cosses', 'Pods')], ['bursts', L('Effets', 'Effects')], ['borders', L('Cadres', 'Frames')], ['titles', L('Titres', 'Titles')]];

  return (
    <section className="mx-auto max-w-6xl px-4 pb-48 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHead title={L('Boutique', 'Shop')}>
          <p>{L('Un point gagné, une baie à dépenser. Tout s’achète en jouant, rien avec de l’argent.', 'One point earned, one berry to spend. Everything is bought by playing, never with money.')}</p>
        </PageHead>
        <p className="mb-8 flex items-center gap-2 rounded-2xl bg-paper-3 px-5 py-3 font-display text-2xl font-extrabold tabular-nums" data-testid="shop-berries">
          <Berry className="h-7 w-7" /> {berries.toLocaleString(locale())}
        </p>
      </div>
      <div className="mb-5 inline-flex max-w-full flex-wrap rounded-2xl bg-paper-3 p-1.5" role="tablist">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => (sfx.click(), setTab(id))} className={`rounded-xl px-4 py-2 font-display font-bold sm:px-6 ${tab === id ? 'bg-leaf text-paper' : 'text-ink-2 hover:text-ink-1'}`} data-testid={`shop-tab-${id}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'items' && <Consumables />}
      {tab === 'pods' && (
        <>
          <p className="mb-4 max-w-2xl text-ink-1">{L('La cosse lancée quand tu trouves un Pokémon.', 'The pod thrown when you find a Pokémon.')}</p>
          <Wearables list={BALLS} kind="ball" def="grass" art={(id) => <div className="flex h-32 items-center justify-center"><SeedBall kind={id} className="h-28 w-28" /></div>} />
        </>
      )}
      {tab === 'bursts' && (
        <>
          <h2 className="hh-title mb-3 text-3xl">{L('Envolée de victoire', 'Victory burst')}</h2>
          <Wearables list={BURSTS} kind="burst" def="leaf" art={(id) => <BurstPreview kind={id} />} />
          <h2 className="hh-title mb-3 mt-10 text-3xl">{L('Traces du compagnon', 'Companion trail')}</h2>
          <Wearables list={TRAILS} kind="trail" def="none" art={(id) => <div className="flex h-32 items-center justify-center gap-2 rounded-[18px] bg-paper-tint">{id === 'none' ? <span className="text-ink-3">—</span> : [0, 1, 2].map((i) => <TrailBit key={i} kind={id} className={['h-8 w-8', 'h-11 w-11', 'h-14 w-14'][i]} />)}</div>} />
        </>
      )}
      {tab === 'themes' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {THEMES.map((t) => {
            return (
              <Item
                key={t.id}
                name={t.name[lang]}
                desc={t.desc[lang]}
                preview={
                  <ThemeArt t={t} />
                }
              >
                <PriceButton id={`theme:${t.id}`} price={t.price} equipped={theme === t.id} onEquip={() => equipTheme(t.id)} />
              </Item>
            );
          })}
        </div>
      )}
      {tab === 'borders' && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {[...BORDERS].sort((a, b) => a.price - b.price).map((b) => (
            <Item key={b.id} name={b.name} preview={<div className="flex h-32 items-center justify-center"><Avatar profile={{ ...profile, border: b.id }} size={104} /></div>}>
              <PriceButton id={b.id} price={b.price} equipped={profile.border === b.id} onEquip={() => saveProfile({ border: b.id })} />
            </Item>
          ))}
        </div>
      )}
      {tab === 'titles' && (
        <ul className="hh-panel divide-y-2 divide-ink-5 px-5 pb-4 pt-1">
          {TITLES.filter((t) => t.price >= 0).map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-4 py-4" data-testid="shop-item">
              <span className="font-display text-xl font-bold">{t.name}</span>
              <span className="w-44 shrink-0">
                <PriceButton id={t.id} price={t.price} equipped={profile.title === t.id} onEquip={() => saveProfile({ title: t.id })} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
