// Shot plan for "The Emu War" (Western Australia, 1932) — timed to voice.mp3 (67.40 s, 30 fps, 2022 frames).
// Phrase frames (from work/phrases.json): 0-64 "Tahun 1932," | 72-139 "tentara Australia berperang melawan burung," | 154-184 "dan mereka kalah." |
// 204-234 "Setelah Perang Dunia," | 239-331 "...petani gandum di Australia Barat." | 350-517 "Lalu datanglah ~20 ribu emu ..." | 534-575 "Para petani meminta bantuan." |
// 590-645 "tiga tentara," | 653-693 "dua senapan mesin," | 698-724 "sepuluh ribu peluru." | 738-768 "Rencananya gampang," | 784-834 "emu tidak mau berbaris." |
// 849-896 "senapan siap menembak," | 904-1015 "kawanan pecah ... kabur" | 1029-1155 "berlari ~50 km/jam," | 1169-1277 "hanya sedikit emu yang jatuh." |
// 1295-1374 "Dalam seminggu, pasukan ditarik pulang." | 1390-1446 "Koran menertawakan." | 1460-1522 "petani memaksa mencoba lagi," | 1533-1589 "hasilnya mengecewakan." |
// 1604-1674 "Sebulan kemudian, operasi dihentikan." | 1688-1812 "Hampir seribu emu tertembak, populasi nyaris tak berubah." | 1826-1878 "tentara pulang malu." | 1892-1946 "emu kembali makan gandum." | 1959-2016 "tidak tahu sedang berperang."
import { M, clamp, lerp, lerp3, ramp, camFromKeys, idle, blinkAt, q } from './motion.js';
export const FPS = 30, TOTAL = 2022;
export const SHOTS = [
  { id: 'hook', a: 0, b: 71, light: 'day' },
  { id: 'faceoff', a: 72, b: 203, light: 'day' },
  { id: 'farmers', a: 204, b: 349, light: 'day' },
  { id: 'flock', a: 350, b: 533, light: 'dusty' },
  { id: 'plea', a: 534, b: 589, light: 'day' },
  { id: 'send', a: 590, b: 737, light: 'day', truck: 1 },
  { id: 'easy', a: 738, b: 783, light: 'day', truck: 1 },
  { id: 'nomarch', a: 784, b: 848, light: 'day', truck: 1 },
  { id: 'aim', a: 849, b: 903, light: 'day', truck: 1 },
  { id: 'scatter', a: 904, b: 1028, light: 'dusty' },
  { id: 'speed', a: 1029, b: 1168, light: 'dusty', truck: 1 },
  { id: 'miss', a: 1169, b: 1294, light: 'day', truck: 1 },
  { id: 'week', a: 1295, b: 1389, light: 'golden', truck: 1 },
  { id: 'papers', a: 1390, b: 1459, light: 'day' },
  { id: 'insist', a: 1460, b: 1532, light: 'day' },
  { id: 'again', a: 1533, b: 1603, light: 'day', truck: 1 },
  { id: 'ended', a: 1604, b: 1687, light: 'golden', truck: 1 },
  { id: 'count', a: 1688, b: 1825, light: 'golden' },
  { id: 'shame', a: 1826, b: 1891, light: 'golden', truck: 1 },
  { id: 'finale', a: 1892, b: 2021, light: 'golden' },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];
const smooth = M.smooth;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- lights ----------
const WATER = { waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff' };
export const LIGHTS = {
  day: { az: 130, el: 52, sky: '#b4cdea', ground: '#a88c5a', hemi: 1.1, sun: '#fff0d8', sunI: 2.6, fog: '#ecdcba', fogNear: 90, fogFar: 760,
    skyTop: '#4585d3', skyHor: '#ecdfc2', sat: 1.12, vig: 0.2, shadowExt: 22, ...WATER },
  dusty: { az: 125, el: 44, sky: '#c9c2b0', ground: '#a8895a', hemi: 1.05, sun: '#ffe6bf', sunI: 2.4, fog: '#e2c898', fogNear: 35, fogFar: 380,
    skyTop: '#6f95c4', skyHor: '#ead2a4', sat: 1.1, vig: 0.24, shadowExt: 26, ...WATER },
  golden: { az: 18, el: 9, sky: '#a79ac8', ground: '#7a5a40', hemi: 1.0, sun: '#ffb46c', sunI: 3.0, fog: '#f2b98a', fogNear: 60, fogFar: 620,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.12, gain: '#fff2e2', vig: 0.26, shadowExt: 22, ...WATER },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- cameras ----------
// emu / group positions used by several shots
const EMU_HEAD = 1.72;
const CAMS = {
  hook: [{ f: 0, pos: [-0.6, 1.78, 8.6], look: [0.1, 1.74, 4], fov: 25 }, { f: 71, pos: [-0.35, 1.76, 7.5], look: [0.1, 1.74, 4], fov: 23 }],
  faceoff: [{ f: 72, pos: [0.4, 1.3, 15], look: [0, 1.25, 4], fov: 36 }, { f: 150, pos: [0.1, 1.25, 14.2], look: [0, 1.25, 4], fov: 36 }, { f: 203, pos: [-0.3, 1.2, 13.4], look: [-0.1, 1.3, 4], fov: 35, roll: -2 }],
  farmers: [{ f: 204, pos: [-9, 1.5, 5.5], look: [-14, 1.5, -6.5], fov: 40 }, { f: 349, pos: [-11, 1.4, 3.5], look: [-14, 1.5, -6.5], fov: 38 }],
  flock: [{ f: 350, pos: [0, 1.2, 8], look: [0, 2.6, -12], fov: 56 }, { f: 533, pos: [3, 1.5, 8], look: [-1, 2.6, -12], fov: 52 }],
  plea: [{ f: 534, pos: [0, 1.4, 16], look: [0, 1.4, 4], fov: 36 }, { f: 589, pos: [0, 1.4, 14.5], look: [0, 1.45, 4], fov: 35 }],
  send: [{ f: 590, pos: [-12, 2.4, 15], look: [-14, 1.3, 2], fov: 46 }, { f: 640, pos: [-4, 2.0, 17], look: [-3, 1.3, 3], fov: 46 }, { f: 660, pos: [3.4, 1.6, 20], look: [3.4, 1.2, 5.5], fov: 40 }, { f: 700, pos: [0.9, 1.45, 17], look: [0.9, 0.9, 7.4], fov: 38 }, { f: 737, pos: [0.9, 1.4, 16.5], look: [0.9, 0.9, 7.4], fov: 37 }],
  easy: [{ f: 738, pos: [3.2, 1.35, 10.6], look: [3.2, 1.25, 5.5], fov: 28 }, { f: 783, pos: [3.2, 1.35, 9.8], look: [3.2, 1.3, 5.5], fov: 27 }],
  nomarch: [{ f: 784, pos: [0.8, 1.2, 22], look: [0.5, 1.2, 4], fov: 46 }, { f: 848, pos: [0.5, 1.1, 20], look: [0.5, 1.25, 4], fov: 44, roll: 2 }],
  aim: [{ f: 849, pos: [2.3, 1.2, 17], look: [2.3, 0.95, 6.5], fov: 40 }, { f: 903, pos: [2.3, 1.1, 15.5], look: [2.3, 0.95, 6.5], fov: 38 }],
  scatter: [{ f: 904, pos: [0, 13, 10], look: [0, 0, -9], fov: 52 }, { f: 1028, pos: [0, 17, 14], look: [0, 0, -10], fov: 56, roll: 3 }],
  speed: (f) => { const X = emuRunX(f - 2) + 0.15; return { pos: [X, 1.2, 10.2], look: [X, 1.25, 4], fov: 38 - ramp(f, 1029, 1168) * 3, roll: 3 }; },
  miss: [{ f: 1169, pos: [1.35, 1.4, 11.8], look: [1.6, 1.25, -4], fov: 48 }, { f: 1294, pos: [1.35, 1.35, 11.2], look: [1.6, 1.25, -4], fov: 45 }],
  week: (f) => { const X = truckState(f).truckX; return { pos: [X + 1.8 - ramp(f, 1295, 1389) * 1.5, 1.8, 16], look: [X + 1.8, 1.4, 1.6], fov: 48 }; },
  papers: [{ f: 1390, pos: [0, 1.5, 14.5], look: [0, 1.5, 4], fov: 40 }, { f: 1459, pos: [0, 1.5, 13.2], look: [0, 1.5, 4], fov: 38 }],
  insist: [{ f: 1460, pos: [0, 1.4, 14.5], look: [0, 1.45, 4], fov: 40 }, { f: 1532, pos: [0, 1.4, 13], look: [0, 1.45, 4], fov: 38, roll: 2 }],
  again: [{ f: 1533, pos: [1.35, 1.4, 11.8], look: [1.6, 1.25, -4], fov: 48 }, { f: 1603, pos: [1.35, 1.35, 11.2], look: [1.6, 1.25, -4], fov: 45 }],
  ended: [{ f: 1604, pos: [0.4, 1.6, 17.5], look: [0.4, 1.4, 4], fov: 46 }, { f: 1687, pos: [0.6, 1.5, 15.5], look: [0.6, 1.4, 4], fov: 44, roll: -2 }],
  count: [{ f: 1688, pos: [0, 1.9, 12], look: [0, 1.4, -14], fov: 50 }, { f: 1825, pos: [0, 10, 24], look: [0, 0.5, -20], fov: 52 }],
  shame: [{ f: 1826, pos: [5.6, 1.3, 18], look: [5.6, 1.2, 4.4], fov: 40 }, { f: 1891, pos: [3.4, 1.3, 17], look: [3.4, 1.2, 4.4], fov: 38 }],
  finale: [{ f: 1892, pos: [3, 0.8, 8], look: [0, 0.9, 3], fov: 34 }, { f: 1958, pos: [1.2, 1.25, 8], look: [0, 1.5, 3], fov: 30 }, { f: 2021, pos: [0.5, 1.5, 6.6], look: [0, 1.6, 3], fov: 22 }],
};
const KICKS = [{ f: 154, a: 0.05 }, { f: 350, a: 0.04 }, { f: 904, a: 0.04 }];
for (let f = 1175; f <= 1290; f += 6) KICKS.push({ f, a: 0.03 });
for (let f = 1540; f <= 1595; f += 6) KICKS.push({ f, a: 0.03 });
export const camAt = (f) => {
  const S = shotAt(f), K = CAMS[S.id];
  const c = typeof K === 'function' ? K(f) : camFromKeys(K, f, { creep: 0.0012, kicks: KICKS });
  c.flash = (f >= 350 && f < 356) ? (1 - (f - 350) / 6) * 0.8 : (f >= 904 && f < 909) ? (1 - (f - 904) / 5) * 0.7 : (f >= 1390 && f < 1393) ? 0.4 : 0;
  return c;
};

// ---------- lens ----------
export const dofAt = (f) => {
  const S = shotAt(f), C = camAt(f);
  const fp = (pt, cinf, near = 1) => ({ focus: dist(C.pos, pt), cinf, near });
  switch (S.id) {
    case 'hook': return fp([0.1, EMU_HEAD, 4], 14);
    case 'faceoff': return fp([0, 1.3, 4], f > 150 ? 9 : 6);
    case 'farmers': return fp([-14, 1.4, -6], 5);
    case 'flock': return fp([0, 1.3, -22], 4);
    case 'plea': return fp([0, 1.4, 4], 9);
    case 'send': return fp([1, 1.0, 5], f > 690 ? 10 : 4);
    case 'easy': return fp([3.2, 1.45, 5.5], 12);
    case 'nomarch': return fp([0, 1.3, 4], 5);
    case 'aim': return fp([2.2, 0.95, 6.5], 11);
    case 'scatter': return { focus: dist(C.pos, [0, 0, -9]), cinf: 0, near: 1 };
    case 'speed': return fp([emuRunX(f) + 3.4, 1.2, 4], 8);
    case 'miss': return fp([4, 1.0, -6], 6);
    case 'week': return fp([-2, 1.4, 3], 5);
    case 'papers': return fp([0, 1.5, 4], 10);
    case 'insist': return fp([0, 1.45, 4], 10);
    case 'again': return fp([4, 1.0, -6], 6);
    case 'ended': return fp([0, 1.5, 3], 7);
    case 'count': return { focus: dist(C.pos, [0, 1, -16]), cinf: 0, near: 1 };
    case 'shame': return fp([-1, 1.2, 4], 7);
    case 'finale': return fp([0, 1.55, 3], f > 1958 ? 14 : 8);
  }
  return { focus: 10, cinf: 0 };
};

// ---------- world state (truck) ----------
const truckState = (f) => {
  if (f >= 1029 && f <= 1168) return { truckX: emuRunX(f) - 9.5, truckYaw: 0, truckZ: 1.6 };
  if (f < 590) return { truckX: -40, truckYaw: 0 };
  if (f < 640) return { truckX: lerp(-34, -3, M.easeOut(ramp(f, 590, 640))), truckYaw: 0 };
  if (f < 1295) return { truckX: -3, truckYaw: 0, truckZ: 1.6 };
  if (f < 1390) return { truckX: lerp(-3, -60, M.easeIn(ramp(f, 1300, 1389))), truckYaw: Math.PI, truckZ: 1.6 };
  if (f < 1533) return { truckX: -3, truckYaw: 0 };
  return { truckX: -3, truckYaw: 0, truckZ: 1.6 };
};
export const worldAt = (f) => { const S = shotAt(f); return { truck: !!S.truck, ...truckState(f) }; };

// ---------- actors (2D cards) ----------
const H = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], s: 0.85, ...extra });
const E = (T, o, pos, extra = {}) => ({ key: 'emu' + JSON.stringify(o), draw: (p) => T.emuFront(p, o), x: pos[0], y: pos[1], z: pos[2], s: 0.95, ...extra });
const C = (key, drawFn, pos, extra = {}) => ({ key, draw: drawFn, x: pos[0], y: pos[1], z: pos[2], s: 0.85, ...extra });
const emuRunX = (f) => -14 + Math.max(0, f - 1029) * 0.29;

/** a deterministic flock: n emus in a box; graze = share that stand and peck; vx = running speed (m/s) */
const flock = (f, T, o) => {
  const out = [], span = o.x1 - o.x0;
  for (let i = 0; i < o.n; i++) {
    const gr = rnd(i, 1) < (o.graze ?? 0), v = gr ? 0 : (o.vx ?? 4) * (0.8 + rnd(i, 2) * 0.4) * (o.dirSign ?? 1);
    let x = o.x0 + rnd(i, 3) * span + v * (f - (o.f0 ?? 0)) / 30; x = o.x0 + (((x - o.x0) % span) + span) % span;
    const z = o.z0 + rnd(i, 4) * (o.z1 - o.z0), ph = (f * 0.042 + rnd(i, 5)) % 1;
    const step = Math.round(ph * 5) / 5, pk = gr ? [0, 0.5, 1][Math.floor(((f * 0.05 + rnd(i, 6) * 6) % 3 + 3) % 3)] : 0;
    out.push(E(T, { step: gr ? 0 : step, run: gr ? 0 : 1, dir: gr ? (rnd(i, 7) > 0.5 ? 1 : -1) : Math.sign(v) || 1, seed: 1 + (i % 3), expr: 'calm', peck: pk, neckUp: pk ? 0.75 : 1, bob: gr ? 0 : Math.round(Math.abs(Math.sin(ph * 6.283)) * 2) / 2 },
      [x, 0, z], { s: 0.88 + rnd(i, 8) * 0.2, tint: o.tint || '#ffffff' }));
  }
  return out;
};
const pop = (f, a, d = 10) => M.back(ramp(f, a, a + d)); // scale-in with overshoot
const dig = (T, f, who, seed, pos, o = {}) => H(T, who, { expr: 'stern', seed, blink: blinkAt(f, seed), ...idle(f, seed), ...o }, pos);

export const actorsAt = (f, T) => {
  const S = shotAt(f), out = [], tint = S.light === 'golden' ? '#ffe2c8' : '#ffffff';
  const add = (...a) => a.forEach((x) => { if (x) { x.tint = x.tint || tint; out.push(x); } });
  const sc = (a, k) => { if (a) a.s = (a.s || 1) * Math.max(0.001, k); return a; };   // scale-in
  const fire = (a, b) => (f >= a && f <= b && f % 6 < 3) ? 1 : 0;
  switch (S.id) {
    case 'hook': {
      add(E(T, { dir: 1, expr: f < 40 ? 'calm' : 'smug', blink: blinkAt(f, 2), seed: 2 }, [0, 0, 4], { s: 1.0 }));
      break;
    }
    case 'faceoff': {
      const lose = f >= 154;
      add(dig(T, f, 'digger', 3, [-1.25, 0, 4.4], { expr: lose ? 'shock' : 'stern', facing: 1, look: 0.7, headTilt: lose ? -6 : 0, bob: lose ? -0.02 : 0 }));
      add(E(T, { dir: -1, expr: lose ? 'smug' : 'calm', blink: blinkAt(f, 4), seed: 4 }, [1.25, 0, 4.0], { s: 0.98 }));
      add(C('wheatA', (p) => T.wheatCard(p, 0.4), [-1.2, 0, 9.0], { s: 0.55, blob: false }), C('wheatB', (p) => T.wheatCard(p, -0.3), [1.5, 0, 9.4], { s: 0.5, blob: false }));
      break;
    }
    case 'farmers': {
      const sw = (n) => q(0.5 * Math.sin(f * 0.1 + n), 1);
      add(H(T, 'farmerA', { expr: 'grin', seed: 4, L: 'up', R: 'hang', blink: blinkAt(f, 4), ...idle(f, 4) }, [-14, 0, -6]));
      add(H(T, 'farmerB', { expr: 'laugh', seed: 9, L: 'belly', R: 'belly', ...idle(f, 9) }, [-12.4, 0, -7.4]));
      add(H(T, 'farmerC', { expr: 'smile', seed: 12, L: 'wave', R: 'hang', wv: q(f * 0.3, 1), blink: blinkAt(f, 12), ...idle(f, 12) }, [-15.6, 0, -7.0]));
      for (let i = 0; i < 5; i++) add(C('wheat' + i + sw(i), (p) => T.wheatCard(p, sw(i)), [-10.5 - i * 1.1, 0, -1.2 - (i % 2) * 1.5], { s: 0.55 + (i % 3) * 0.1, blob: false }));
      break;
    }
    case 'flock': {
      add(...flock(f, T, { n: 64, x0: -22, x1: 22, z0: -26, z1: -8, vx: 4.4, f0: 350, graze: 0.1 }));
      add(...flock(f, T, { n: 8, x0: -14, x1: 14, z0: -7, z1: -2.5, vx: 5.2, f0: 350, graze: 0.25 }));
      break;
    }
    case 'plea': {
      add(H(T, 'farmerA', { expr: 'shock', seed: 4, L: 'up', R: 'up', ...idle(f, 4), tilt: q(4 * Math.sin(f * 0.4), 1) }, [-1.4, 0, 4.4]));
      add(H(T, 'farmerB', { expr: 'shock', seed: 9, L: 'up', R: 'up', ...idle(f, 9), tilt: q(-4 * Math.sin(f * 0.4 + 1), 1) }, [0, 0, 4.0]));
      add(H(T, 'farmerC', { expr: 'nervous', seed: 12, L: 'cheek', R: 'cheek', ...idle(f, 12) }, [1.4, 0, 4.4]));
      add(...flock(f, T, { n: 6, x0: -14, x1: 14, z0: -14, z1: -7, graze: 1, f0: 534 }));
      break;
    }
    case 'send': {
      if (f >= 596) add(sc(dig(T, f, 'digger', 3, [2.4, 0, 5.8]), pop(f, 596)));
      if (f >= 612) add(sc(dig(T, f, 'digger2', 5, [4.0, 0, 5.5]), pop(f, 612)));
      if (f >= 628) add(sc(dig(T, f, 'digger', 8, [5.6, 0, 5.8]), pop(f, 628)));
      if (f >= 653) add(sc(C('gun0', (p) => T.lewisGun(p, { dir: 1 }), [-0.2, 0, 7.4], { s: 0.8 }), pop(f, 653)));
      if (f >= 672) add(sc(C('gun0', (p) => T.lewisGun(p, { dir: 1 }), [1.9, 0, 7.4], { s: 0.8 }), pop(f, 672)));
      for (const [i, [x, y, z]] of [[0, 0.55, 0, 6.2], [1, 1.17, 0, 6.2], [2, 1.79, 0, 6.2], [3, 0.86, 0.5, 6.2], [4, 1.48, 0.5, 6.2]].map(([i, x, y, z]) => [i, [x, y, z]])) {
        if (f >= 698 + i * 6) add(sc(C('crate', (p) => T.crate(p), [x, y, z], { s: 0.95 }), pop(f, 698 + i * 6, 8)));
      }
      break;
    }
    case 'easy': {
      add(H(T, 'major', { expr: f < 760 ? 'smile' : 'grin', seed: 7, L: 'hip', R: 'hip', blink: blinkAt(f, 7), ...idle(f, 7) }, [3.2, 0, 5.5]));
      add(dig(T, f, 'digger', 3, [1.2, 0, 4.6]), dig(T, f, 'digger2', 5, [5.2, 0, 4.7]));
      break;
    }
    case 'nomarch': {
      add(H(T, 'major', { expr: 'stubborn', seed: 7, L: 'point', R: 'hip', ...idle(f, 7) }, [-2.2, 0, 5.0]));
      add(dig(T, f, 'digger', 3, [-3.6, 0, 4.8], { expr: 'nervous' }), dig(T, f, 'digger2', 5, [-0.9, 0, 5.4], { expr: 'nervous' }));
      const t = (f - 784) / 30, ph = (f * 0.03) % 1;
      const emus = [[1.6, -0.4, -1, 3.0], [3.4, 0, -1, 3.8], [5.2, 0.5, 1, 4.6], [2.4, 0.3, 1, 2.2], [4.2, -0.3, -1, 5.4]];
      emus.forEach(([x0, v, d, z], i) => add(E(T, { dir: d, step: v ? Math.round(((ph + i * 0.2) % 1) * 5) / 5 : 0, run: 0.2, expr: i === 1 && f > 812 ? 'smug' : 'calm', seed: 1 + i % 3, blink: blinkAt(f, i + 2) }, [x0 + v * t, 0, z], { s: 0.95 })));
      break;
    }
    case 'aim': {
      add(C('gun1', (p) => T.lewisGun(p, { dir: 1 }), [2.2, 0, 6.5], { s: 0.95 }));
      add(dig(T, f, 'digger', 3, [1.0, 0, 7.0], { expr: 'squint', facing: 1, tilt: 4 }), dig(T, f, 'digger2', 5, [3.6, 0, 6.8], { expr: 'squint', facing: -1 }));
      add(...flock(f, T, { n: 8, x0: -12, x1: 12, z0: -12, z1: -6, graze: 1, f0: 849 }));
      break;
    }
    case 'scatter': {
      const k = M.easeOut(ramp(f, 904, 1010)), ph = (f * 0.07) % 1;
      for (let i = 0; i < 26; i++) {
        const a = rnd(i, 1) * 6.283, r = (1.5 + 22 * k) * (0.35 + rnd(i, 2) * 0.75), x = Math.cos(a) * r, z = -10 + Math.sin(a) * r * 0.7;
        add(E(T, { dir: Math.cos(a) >= 0 ? 1 : -1, step: Math.round(((ph + rnd(i, 3)) % 1) * 5) / 5, run: 1, seed: 1 + i % 3, expr: 'alert', bob: Math.round(Math.abs(Math.sin(((ph + rnd(i, 3)) % 1) * 6.283)) * 2) / 2, lean: 0.5 }, [x, 0, z], { s: 0.9 + rnd(i, 4) * 0.2 }));
      }
      add(dig(T, f, 'digger', 3, [-1.2, 0, 4.0], { expr: 'shock' }), dig(T, f, 'digger2', 5, [1.4, 0, 4.4], { expr: 'shock' }));
      add(C('gun2', (p) => T.lewisGun(p, { dir: 1 }), [0.3, 0, 5.2], { s: 0.8 }));
      break;
    }
    case 'speed': {
      const X = emuRunX(f), ph = (f * 0.075) % 1;
      add(E(T, { dir: 1, step: Math.round(ph * 8) / 8, run: 1, expr: 'smug', seed: 2, lean: 0.6, bob: Math.round(Math.abs(Math.sin(ph * 6.283)) * 4) / 4 }, [X, 0, 4], { s: 1.05 }));
      add(sc(dig(T, f, 'digger', 3, [X - 9.5 + 1.2, 1.05, 1.6], { expr: 'shock', blob: false }), 1), sc(dig(T, f, 'digger2', 5, [X - 9.5 + 2.6, 1.05, 1.6], { expr: 'nervous' }), 1));
      break;
    }
    case 'miss': {
      add(C('gunF' + fire(1175, 1290), (p) => T.lewisGun(p, { dir: 1, fire: fire(1175, 1290) }), [1.3, 0, 6.5], { s: 0.95 }));
      add(dig(T, f, 'digger', 3, [0.35, 0, 7.1], { expr: 'squint', facing: 1, tilt: q((f % 2 ? 1 : -1) * 1.5, 1) }), dig(T, f, 'digger2', 5, [2.4, 0, 7.0], { expr: 'stern', L: 'cross' }));
      add(...flock(f, T, { n: 10, x0: -30, x1: 30, z0: -16, z1: -8, vx: 6, f0: 1169, graze: 0 }));
      break;
    }
    case 'week': {
      const X = truckState(f).truckX;
      [[0.8, 3, 'digger'], [2.1, 5, 'digger2'], [3.3, 8, 'digger']].forEach(([dx, sd, who], i) => add(dig(T, f, who, sd, [X + dx, 1.05, 1.6], { expr: 'nervous', bob: -0.02, headTilt: 6, blob: false })));
      add(E(T, { dir: -1, expr: 'smug', blink: blinkAt(f, 4), seed: 4 }, [-17, 0, 5.2], { s: 0.98 }));
      add(E(T, { dir: -1, expr: 'calm', blink: blinkAt(f, 6), seed: 6, peck: f % 60 < 30 ? 0 : 0.5, neckUp: 1 }, [-20.5, 0, 3.6], { s: 0.9 }));
      break;
    }
    case 'papers': {
      add(H(T, 'reporter', { expr: 'laugh', seed: 6, L: 'point', R: 'hang', ...idle(f, 6), tilt: q(3 * Math.sin(f * 0.5), 1) }, [-1.55, 0, 4.6]));
      add(H(T, 'farmerB', { expr: 'stubborn', seed: 9, L: 'cheek', R: 'cheek', ...idle(f, 9) }, [1.55, 0, 4.4]));
      add(C('paper0', (p) => T.newspaper(p, { tilt: -4 }), [0, 0.15, 5.4], { s: 1.2, blob: false, roll: q(3 * Math.sin(f * 0.18), 1) }));
      if (f >= 1408) add(sc(C('paper1', (p) => T.newspaper(p, { tilt: 8 }), [-0.7, 1.4, 4.3], { s: 0.6, blob: false, roll: -10 }), pop(f, 1408)));
      if (f >= 1422) add(sc(C('paper2', (p) => T.newspaper(p, { tilt: -10 }), [0.75, 1.5, 4.2], { s: 0.6, blob: false, roll: 9 }), pop(f, 1422)));
      break;
    }
    case 'insist': {
      add(H(T, 'farmerA', { expr: 'stubborn', seed: 4, L: 'point', R: 'hip', ...idle(f, 4), tilt: q(3 * Math.sin(f * 0.3), 1) }, [-1.45, 0, 4.6]));
      add(H(T, 'farmerB', { expr: 'stubborn', seed: 9, L: 'up', R: 'up', ...idle(f, 9), tilt: q(-3 * Math.sin(f * 0.3), 1) }, [1.45, 0, 4.3]));
      add(H(T, 'major', { expr: 'nervous', seed: 7, L: 'hang', R: 'hang', ...idle(f, 7) }, [0.1, 0, 2.6], { s: 0.8 }));
      break;
    }
    case 'again': {
      const quiet = f >= 1566;
      add(C('gunG' + fire(1533, 1565), (p) => T.lewisGun(p, { dir: 1, fire: fire(1533, 1565) }), [1.3, 0, 6.5], { s: 0.95 }));
      add(dig(T, f, 'digger', 3, [0.35, 0, 7.1], { expr: quiet ? 'nervous' : 'squint', facing: 1, bob: quiet ? -0.02 : 0, headTilt: quiet ? 7 : 0 }), dig(T, f, 'digger2', 5, [2.4, 0, 7.0], { expr: quiet ? 'nervous' : 'stern', bob: quiet ? -0.02 : 0 }));
      add(...flock(f, T, { n: 8, x0: -30, x1: 30, z0: -16, z1: -8, vx: quiet ? 0.6 : 6, f0: 1533, graze: 0 }));
      if (quiet) add(E(T, { dir: -1, expr: 'smug', blink: blinkAt(f, 4), seed: 4 }, [5.5, 0, 0.6], { s: 0.98 }));
      break;
    }
    case 'ended': {
      add(dig(T, f, 'digger', 3, [-1.9, 0, 4.8], { expr: 'nervous', L: 'lift', R: 'lift' }), dig(T, f, 'digger2', 5, [-0.5, 0, 5.0], { expr: 'nervous', L: 'lift', R: 'lift' }));
      add(H(T, 'major', { expr: 'nervous', seed: 7, L: 'cross', R: 'cross', ...idle(f, 7), headTilt: 5 }, [1.0, 0, 4.6]));
      add(C('crateE', (p) => T.crate(p), [2.3, 0, 6.0], { s: 0.9 }), C('gun3', (p) => T.lewisGun(p, { dir: 1 }), [3.4, 0, 6.6], { s: 0.8 }));
      add(...flock(f, T, { n: 5, x0: -20, x1: 20, z0: -14, z1: -7, graze: 1, f0: 1604 }));
      break;
    }
    case 'count': {
      add(...flock(f, T, { n: 80, x0: -20, x1: 20, z0: -36, z1: -5, vx: 1.4, graze: 0.8, f0: 1688 }));
      break;
    }
    case 'shame': {
      const t = (f - 1826) / 30, ph = ((f * 0.05) % 1);
      [[4.6, 3, 'digger'], [6.2, 5, 'digger2'], [7.8, 8, 'digger']].forEach(([x0, sd, who], i) => add(dig(T, f, who, sd, [x0 - 1.0 * t, 0, 4.4 + (i % 2) * 0.5], { expr: 'nervous', step: Math.round(((ph + i * 0.3) % 1) * 5) / 5, bob: -0.02, headTilt: 8 })));
      add(E(T, { dir: -1, expr: 'smug', blink: blinkAt(f, 4), seed: 4 }, [0.8, 0, 3.0], { s: 0.98 }));
      break;
    }
    case 'finale': {
      const up = ramp(f, 1950, 1966), pk = f < 1950 ? [0, 0.5, 1][Math.floor(((f * 0.045) % 3 + 3) % 3)] : Math.round((1 - up) * 4) / 4;
      add(E(T, { dir: -1, expr: f < 1960 ? 'calm' : 'smug', blink: blinkAt(f, 2), seed: 2, peck: pk, neckUp: pk ? 0.8 : 1 }, [0, 0, 3.0], { s: 1.0 }));
      add(...flock(f, T, { n: 14, x0: -16, x1: 16, z0: -14, z1: -6, graze: 1, f0: 1892 }));
      break;
    }
  }
  return out;
};

// ---------- 2D effects ----------
const FX = (key, draw, pos, s, extra = {}) => ({ key, draw, x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5, ...extra });
const puff = (T, k, x, gy, z, s, col = '#e3c9a0') => FX('puff' + q(k, 1) + col, (p) => T.fxDust(p, q(k, 1), col), [x, gy - 1.05 * s, z], s);
export const fxAt = (f, T) => {
  const S = shotAt(f), out = [];
  const tint = S.light === 'golden' ? '#ffd9b0' : '#ffffff';
  const P = (...a) => { const x = puff(T, ...a); x.tint = tint; out.push(x); };
  if (S.id === 'send' && f < 660) { const X = truckState(f).truckX; for (let i = 0; i < 4; i++) { const t = ((f * 0.06 + i / 4) % 1); P(t, X - 4.5 - t * 3, 0.25 + t * 0.4, 2.0, 0.55 + t * 0.7); } }
  if (S.id === 'speed') { const X = emuRunX(f); for (let i = 0; i < 5; i++) { const t = ((f * 0.07 + i / 5) % 1); P(t, X - 1.6 - t * 5.5, 0.25 + t * 0.5, 4.3, 0.5 + t * 0.9); } }
  if (S.id === 'scatter') { for (let i = 0; i < 7; i++) { const t = ((f * 0.05 + i / 7) % 1), a = rnd(i, 9) * 6.283, r = 3 + 14 * M.easeOut(ramp(f, 904, 1010)) * (0.4 + rnd(i, 10) * 0.6); P(t, Math.cos(a) * r, 0.5, -10 + Math.sin(a) * r * 0.7, 1.6 + t * 1.2); } }
  if ((S.id === 'miss' && f >= 1175) || (S.id === 'again' && f >= 1533 && f <= 1566)) {   // bullets kicking up dust well away from the emus
    for (let n = 0; n < 4; n++) { const idx = Math.floor((f + n * 3) / 12), t = ((f + n * 3) % 12) / 12; P(t, 2 + rnd(idx, n + 20) * 22 - 4, 0.45, -6 - rnd(idx, n + 30) * 10, 1.1 + t * 0.6); }
  }
  if (S.id === 'week') { const X = truckState(f).truckX; for (let i = 0; i < 4; i++) { const t = ((f * 0.05 + i / 4) % 1); P(t, X + 5.5 + t * 4, 0.3 + t * 0.4, 1.6, 0.6 + t * 0.8); } }
  return out;
};
