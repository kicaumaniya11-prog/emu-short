// Canvas2D painted textures for the 1932 wheatbelt (our own, deterministic).
import { rng } from './paint.js';
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

/** ripe wheat field seen from above/low angle: golden base, mottling, stalk strokes, faint furrow rows */
export function wheat(seed = 21) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#d6ac48'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 110; i++) { g.fillStyle = hsl(38 + r() * 8, 62, 46 + r() * 14, .45); g.beginPath(); g.ellipse(r() * 512, r() * 512, 24 + r() * 56, 12 + r() * 30, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 2600; i++) { const x = r() * 512, y = r() * 512; g.strokeStyle = hsl(36 + r() * 14, 66, 36 + r() * 30, .85); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 5 - 2.5, y - 7 - r() * 10); g.stroke(); }
  for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(120,80,20,.10)'; g.fillRect(k * 64 + 28, 0, 8, 512); }
  return c;
}
/** red-ochre outback road dirt with wheel ruts */
export function redDirt(seed = 22) {
  const [c, g] = cv(512, 512), r = rng(seed);
  g.fillStyle = '#c0764a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 340; i++) { g.fillStyle = hsl(18 + r() * 12, 48, 40 + r() * 20, .55); g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 16, 2 + r() * 8, r() * 3, 0, 7); g.fill(); }
  for (const x of [150, 360]) { g.fillStyle = 'rgba(80,38,20,.28)'; g.fillRect(x - 18, 0, 36, 512); }
  return c;
}
/** painted weatherboard cladding (white, soft horizontal boards) */
export function boards(seed = 23, col = [42, 28, 88]) {
  const [c, g] = cv(256, 256), r = rng(seed);
  g.fillStyle = hsl(col[0], col[1], col[2]); g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) { g.fillStyle = 'rgba(70,50,30,.28)'; g.fillRect(0, y, 256, 2.4); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, y + 3, 256, 1.6); }
  for (let i = 0; i < 40; i++) { g.fillStyle = hsl(col[0], 18, 70 + r() * 14, .35); g.beginPath(); g.ellipse(r() * 256, r() * 256, 8 + r() * 26, 3 + r() * 8, 0, 0, 7); g.fill(); }
  return c;
}
/** corrugated iron roof (rust-red or galvanised) */
export function iron(seed = 24, rust = true) {
  const [c, g] = cv(256, 256), r = rng(seed);
  g.fillStyle = rust ? '#9a4a34' : '#9aa3aa'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) { g.fillStyle = 'rgba(0,0,0,.20)'; g.fillRect(x + 11, 0, 5, 256); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, 0, 4, 256); }
  for (let i = 0; i < 30; i++) { g.fillStyle = rust ? hsl(14 + r() * 10, 50, 28 + r() * 12, .4) : hsl(210, 8, 55 + r() * 15, .35); g.beginPath(); g.ellipse(r() * 256, r() * 256, 4 + r() * 16, 3 + r() * 8, 0, 0, 7); g.fill(); }
  return c;
}
/** pale gum-tree bark */
export function bark(seed = 25) {
  const [c, g] = cv(128, 256), r = rng(seed);
  g.fillStyle = '#cdbfae'; g.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 60; i++) { g.strokeStyle = hsl(30 + r() * 10, 14, 50 + r() * 20, .55); g.lineWidth = 2; const x = r() * 128, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y + 14 + r() * 30); g.stroke(); }
  return c;
}
