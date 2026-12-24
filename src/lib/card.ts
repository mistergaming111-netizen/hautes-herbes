import { artUrl } from '../data/pokemon';
import { BRAND } from './brand';
import { loadProfile } from './profile';
import { cssColor } from './theme';

const W = 1080;
const H = 1350;
const TILE: Record<string, string> = { '🟩': '#1d8248', '🟧': '#b06206', '🟥': '#bb3a50', '⬛': '#33423c', '⬜': '#d5e2d8', '🟨': '#d9a514' };

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((ok) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });

/** Dessine la carte d'un résultat à partir du texte de partage. Le Pokémon trouvé n'y figure jamais. */
export async function drawCard(text: string): Promise<HTMLCanvasElement> {
  await document.fonts?.ready;
  const profile = loadProfile();
  const avatar = profile.avatar ? await loadImage(artUrl(profile.avatar)) : null;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, cssColor('sky-1'));
  sky.addColorStop(1, cssColor('sky-2'));
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  g.fillStyle = cssColor('orb');
  g.beginPath();
  g.arc(890, 170, 84, 0, 6.29);
  g.fill();
  const hill = (color: string, y: number, a: number, k: number) => {
    g.fillStyle = cssColor(color);
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x / k + a) * 46);
    g.lineTo(W, H);
    g.fill();
  };
  hill('hill-1', 860, 1, 190);
  hill('hill-2', 980, 3.4, 230);

  // Titre
  g.fillStyle = cssColor('ink-1');
  g.textBaseline = 'alphabetic';
  g.font = '800 128px "Bricolage Grotesque", sans-serif';
  g.fillText(BRAND, 72, 200, W - 260);

  const lines = text.split('\n').filter((l) => !/^https?:/.test(l));
  const isTiles = (l: string) => [...l].some((ch) => TILE[ch]);
  const head = (lines[0] ?? '').replace(/^🌿 [^,]*, /, '').replace(' ⏪', '');
  const words = lines.slice(1).filter((l) => l && !isTiles(l));
  const rows = lines.slice(1).filter(isTiles).map((l) => [...l].filter((ch) => TILE[ch]));

  const top = 420 + Math.max(1, Math.min(2, words.length)) * 92 + 10;
  const cols = Math.max(1, ...rows.map((r) => Math.min(r.length, 10)));
  const flat = rows.flatMap((r) => {
    const out: string[][] = [];
    for (let i = 0; i < r.length; i += 10) out.push(r.slice(i, i + 10));
    return out;
  }).slice(0, 8);
  const size = Math.min(172, (W - 232) / cols - 14, (1020 - top) / Math.max(1, flat.length) - 14);
  const height = Math.max(420, top + flat.length * (size + 14) + 26 - 262);
  // Panneau
  g.fillStyle = cssColor('paper-3');
  g.beginPath();
  g.roundRect(60, 262, W - 120, height, 56);
  g.fill();
  g.fillStyle = cssColor('ink-2');
  g.font = '700 42px "Atkinson Hyperlegible", sans-serif';
  g.fillText(head, 116, 352, W - 232);
  g.fillStyle = cssColor('ink-1');
  g.font = '800 82px "Bricolage Grotesque", sans-serif';
  words.slice(0, 2).forEach((w, i) => g.fillText(w, 116, 456 + i * 92, W - 232));
  flat.forEach((r, y) =>
    r.forEach((ch, x) => {
      g.fillStyle = TILE[ch];
      g.beginPath();
      g.roundRect(116 + x * (size + 14), top + y * (size + 14), size, size, size * 0.24);
      g.fill();
    }),
  );

  // Herbe et joueur
  for (let i = 0; i < 90; i++) {
    const x = i * 12.4 - 8;
    const h = 70 + ((i * 37) % 60);
    g.fillStyle = cssColor(i % 2 ? 'grass-1' : 'grass-2');
    g.beginPath();
    g.moveTo(x - 10, H);
    g.quadraticCurveTo(x, H - h * 0.6, x + ((i * 13) % 24) - 12, H - h);
    g.quadraticCurveTo(x + 8, H - h * 0.5, x + 14, H);
    g.fill();
  }
  if (avatar) g.drawImage(avatar, 72, 1078, 190, 190);
  g.fillStyle = cssColor('ink-1');
  g.font = '800 58px "Bricolage Grotesque", sans-serif';
  g.fillText(profile.name, avatar ? 286 : 76, 1190, W - 380);
  return c;
}
