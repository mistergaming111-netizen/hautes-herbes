/* Génère src/data/dex.ts et src/data/items.ts depuis les données ouvertes de PokeAPI.
   Les descriptions officielles ne sont pas copiées ici : le site les lit à la demande via l'API. */
import { writeFileSync } from 'node:fs';
const BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/';
function parse(txt) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift();
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const get = async (f) => { const r = await fetch(`${BASE}${f}.csv`); if (!r.ok) throw new Error(`${f} ${r.status}`); return parse(await r.text()); };
const FR = '5', EN = '9';
const [pk, sp, names, types, stats, abil, abNames, colors, flav] = await Promise.all(['pokemon', 'pokemon_species', 'pokemon_species_names', 'pokemon_types', 'pokemon_stats', 'pokemon_abilities', 'ability_names', 'pokemon_colors', 'pokemon_species_flavor_text'].map(get));
const [efficacy, items, itemNames, itemCats, itemFlav] = await Promise.all(['type_efficacy', 'items', 'item_names', 'item_categories', 'item_flavor_text'].map(get));

const nm = {}; for (const n of names) (nm[n.pokemon_species_id] ??= {})[n.local_language_id] = n;
const abn = {}; for (const n of abNames) (abn[n.ability_id] ??= {})[n.local_language_id] = n.name;
const spById = Object.fromEntries(sp.map((s) => [s.id, s]));
const stage = (s) => (s.evolves_from_species_id ? 1 + stage(spById[s.evolves_from_species_id]) : 1);
const colName = Object.fromEntries(colors.map((c) => [c.id, c.identifier]));
const group = (rows, k) => { const m = {}; for (const r of rows) (m[r[k]] ??= []).push(r); return m; };
const tBy = group(types, 'pokemon_id'), sBy = group(stats, 'pokemon_id'), aBy = group(abil, 'pokemon_id');
const hasText = { [FR]: new Set(), [EN]: new Set() };
for (const f of flav) hasText[f.language_id]?.add(f.species_id);
const out = [], usedAb = new Set(), miss = [];
for (const s of sp.sort((a, b) => a.id - b.id)) {
  const p = pk.find((x) => x.species_id === s.id && x.is_default === '1');
  const f = nm[s.id]?.[FR], e = nm[s.id]?.[EN];
  if (!f || !e) miss.push(s.identifier);
  const ab = [...new Set((aBy[p.id] ?? []).map((a) => +a.ability_id))]; ab.forEach((a) => usedAb.add(a));
  const cat = s.is_mythical === '1' ? 3 : s.is_legendary === '1' ? 2 : s.is_baby === '1' ? 1 : 0;
  out.push([+s.id, f?.name ?? e.name, e.name, (tBy[p.id] ?? []).sort((a, b) => a.slot - b.slot).map((t) => +t.type_id), +s.generation_id, colName[s.color_id], stage(s), +s.evolves_from_species_id || 0, +p.height, +p.weight, cat, f?.genus ?? '', e?.genus ?? '', (sBy[p.id] ?? []).sort((a, b) => a.stat_id - b.stat_id).map((x) => +x.base_stat), ab, (hasText[FR].has(s.id) ? 1 : 0) + (hasText[EN].has(s.id) ? 2 : 0)]);
}
const abilities = Object.fromEntries([...usedAb].sort((a, b) => a - b).map((a) => [a, [abn[a]?.[FR] ?? abn[a]?.[EN], abn[a]?.[EN]]]));
const chart = {}; for (const e of efficacy) if (e.damage_factor !== '100' && +e.damage_type_id <= 18) (chart[e.damage_type_id] ??= {})[e.target_type_id] = +e.damage_factor / 100;
const head = "/* Fichier généré par scripts/fetch-data.mjs depuis PokeAPI. Ne pas éditer à la main. */\n";
writeFileSync('src/data/dex.ts', `${head}/** [numéro, nom fr, nom en, types, génération, couleur, stade, évolue de, taille (dm), poids (hg), catégorie, genre fr, genre en, stats, talents, textes dispo (1 fr, 2 en)] */
export type DexRow = [number, string, string, number[], number, string, number, number, number, number, number, string, string, number[], number[], number];
export const DEX: DexRow[] = [\n${out.map((r) => JSON.stringify(r)).join(',\n')},\n];
export const ABILITIES: Record<number, [string, string]> = ${JSON.stringify(abilities)};
/** Efficacité : CHART[attaque][défense], 1 si absent. */
export const CHART: Record<number, Record<number, number>> = ${JSON.stringify(chart)};\n`);

const inm = {}; for (const n of itemNames) (inm[n.item_id] ??= {})[n.local_language_id] = n.name;
const cat = Object.fromEntries(itemCats.map((c) => [c.id, c.identifier]));
const itText = new Set(itemFlav.filter((f) => f.language_id === FR).map((f) => f.item_id));
const KEEP = { 'standard-balls': 'ball', 'special-balls': 'ball', 'apricorn-balls': 'ball', healing: 'heal', 'status-cures': 'heal', revival: 'heal', 'pp-recovery': 'heal', vitamins: 'train', 'stat-boosts': 'battle', evolution: 'evolution', 'held-items': 'held', choice: 'held', 'type-enhancement': 'held', 'bad-held-items': 'held', plates: 'held', 'effort-training': 'train', training: 'train', spelunking: 'field', medicine: 'berry', 'picky-healing': 'berry', 'type-protection': 'berry', 'in-a-pinch': 'berry', loot: 'loot', 'species-specific': 'held', scarves: 'held' };
const list = items.filter((i) => KEEP[cat[i.category_id]] && +i.cost > 0 && inm[i.id]?.[FR] && inm[i.id]?.[EN] && itText.has(i.id) && !/^(data-card|tm|hm)/.test(i.identifier))
  .map((i) => ({ i, row: [i.identifier, inm[i.id][FR], inm[i.id][EN], KEEP[cat[i.category_id]], +i.cost, +i.fling_power || 0] }));
const ok = []; // garde seulement les objets dont l'icône existe
for (let k = 0; k < list.length; k += 40) await Promise.all(list.slice(k, k + 40).map(async (x) => { const r = await fetch(`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${x.row[0]}.png`, { method: 'HEAD' }); if (r.ok) ok.push(x); }));
ok.sort((a, b) => a.i.id - b.i.id);
writeFileSync('src/data/items.ts', `${head}export type ItemCat = 'ball' | 'heal' | 'train' | 'battle' | 'evolution' | 'held' | 'field' | 'berry' | 'loot';
/** [identifiant, nom fr, nom en, famille, prix, puissance de Dégommage] */
export type ItemRow = [string, string, string, ItemCat, number, number];
export const ITEMS: ItemRow[] = [\n${ok.map((x) => JSON.stringify(x.row)).join(',\n')},\n];\n`);
console.log({ n: out.length, miss, noFr: out.filter((r) => !(r[15] & 1)).length, noEn: out.filter((r) => !(r[15] & 2)).length, noGenusFr: out.filter((r) => !r[11]).length, badStats: out.filter((r) => r[13].length !== 6 || !r[3].length || !r[9]).map((r) => r[1]), items: ok.length, sameName: out.filter((r) => r[1] === r[2]).length, maxStage: Math.max(...out.map((r) => r[6])), colors: [...new Set(out.map((r) => r[5]))].join() });
console.log(out[24], out[1024], ok.slice(0, 3).map((x) => x.row), ok.reduce((m, x) => ((m[x.row[3]] = (m[x.row[3]] || 0) + 1), m), {}));
