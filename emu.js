
// ---------------- Emu War cast (our own designs) built on the same Pen helpers ----------------
const EMU = { body: "#8a6a4c", bodyDk: "#4d3a2b", bodyLt: "#b89a76", neck: "#8fa9bf", neckLt: "#b3c8d8", beak: "#4a4038", leg: "#cfc2a8", eye: "#eaa62c" };

/** a tall flightless bird. opts: step (0..1 gait phase), run (0..1 speed), dir (+1 faces right, -1 left), expr, blink, bob, neckUp (0..1), peck (0..1) */
export const emuFront = (p, opts = {}) => {
  const { step = 0, run = 0, dir = 1, expr = "calm", blink = 0, bob = 0, neckUp = 1, peck = 0, light = rad(-120), seed = 1, lean = 0 } = opts;
  const thick = thickAngle(light), ow = 5, sole = 975, two = Math.PI * 2;
  const by = 585 - bob * 26;            // body centre y
  const hipY = by + 120;
  p.rot = null;
  // ---- legs (behind body) ----
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, ph = Math.sin(two * (step + i * 0.5)), lift = Math.max(0, ph) * (22 + 70 * run), sw = ph * (14 + 64 * run);
    const hx = 300 + s * 34 - dir * 6, hy = hipY;
    const fx = hx + dir * (6 + sw), fy = sole - 8 - lift;
    const kx = (hx + fx) / 2 - dir * (26 + 18 * run), ky = (hy + fy) / 2 - 6;
    const lp = curve([hx, hy], [kx, ky], [fx, fy]);
    p.stroke(lp, 21, INK); p.stroke(lp, 13, EMU.leg);
    for (let t = -1; t <= 1; t++) {         // three toes
      const tx = fx + dir * (44 - Math.abs(t) * 8), ty = fy + 4 + t * 7 + (lift > 4 ? -lift * 0.1 : 0);
      p.stroke([[fx - dir * 6, fy], [tx, ty]], 15, INK); p.stroke([[fx - dir * 6, fy], [tx, ty]], 8, EMU.leg);
      p.dot(tx + dir * 3, ty, 3.2, INK);
    }
  }
  // ---- neck (behind body, in front of legs) ----
  const bx = 300 + dir * 34 + lean * dir * 20, nb = [bx, by - 70];
  const hxp = 300 + dir * (58 + 26 * (1 - neckUp) + lean * dir * 20) + dir * peck * 50, hyp = (by - 70) - (330 * neckUp) * (1 - peck) - 40 + (1 - neckUp) * 120 + peck * 360;
  const nk = [bx + dir * (18 - 60 * (1 - neckUp)) - dir * peck * 10, (nb[1] + hyp) / 2 + 10 * Math.sin(two * (step * 2)) * run];
  const np = curve(nb, nk, [hxp, hyp + 24], 14);
  p.band(np, EMU.neck, 40, 5, "round");
  p.clip(np.map(([x, y]) => [x, y]), () => {});
  for (let i = 1; i < 8; i++) { const k = np[Math.min(np.length - 1, i + 1)]; p.stroke([[k[0] - 14, k[1] + 2], [k[0] + 14, k[1] - 2]], 2.4, mul(EMU.neck, [0.74, 0.78, 0.86])); }
  // ---- body ----
  const rot = -dir * (6 + lean * 14) + (run ? 6 * Math.sin(two * step * 2) * run : 0);
  const bp = ellPts(300 - dir * 8, by, 138, 158, 0, 360, rot, 56);
  p.shadedFill(bp, EMU.body, EMU.bodyDk, light, 150, 0.5);
  p.clip(bp, () => {
    const r = ((n) => { let s = (seed * 9301 + 49297) % 233280; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })();
    for (let i = 0; i < 70; i++) {          // shaggy double-plume feathers
      const x = 300 - dir * 8 + (r() - 0.5) * 250, y = by - 150 + r() * 300, l = 34 + r() * 36, c = r() > 0.5 ? EMU.bodyDk : EMU.bodyLt;
      p.stroke(curve([x, y], [x + dir * -6 + (r() - 0.5) * 10, y + l * 0.55], [x + dir * -10 + (r() - 0.5) * 14, y + l], 6), 3.2, c);
    }
  });
  p.inkRing(bp, ow, thick);
  for (let i = 0; i < 9; i++) {              // droopy feather fringe along the bottom
    const a = (0.16 + i * 0.085) * Math.PI, fx = 300 - dir * 8 + Math.cos(a) * 118 * (i % 2 ? 1 : -1) * 0.9 + (i % 2 ? 6 : -6), fy = by + 112 + Math.sin(a) * 30;
    p.poly([[fx - 9, fy - 14], [fx + 9, fy - 14], [fx + 1 - dir * 3, fy + 24 + (i % 3) * 5]], EMU.bodyDk, 3);
  }
  // ---- head ----
  const hx = hxp, hy = hyp;
  const hp = ellPts(hx, hy, 38, 31, 0, 360, -dir * 6, 36);
  const beak = [[hx + dir * 24, hy - 11], [hx + dir * 86, hy + 4], [hx + dir * 78, hy + 15], [hx + dir * 22, hy + 20]];
  p.poly(beak, EMU.beak, 5);
  p.stroke([[hx + dir * 28, hy + 11], [hx + dir * 74, hy + 10]], 2.2, "#201a16");
  p.dot(hx + dir * 62, hy - 1, 2.4, "#1a1410");
  p.shadedFill(hp, EMU.neckLt, mul(EMU.neckLt, [0.7, 0.74, 0.84]), light, 38, 0.4);
  p.inkRing(hp, 4.6, thick);
  for (let i = 0; i < 4; i++) p.stroke([[hx - dir * (10 + i * 9), hy - 28], [hx - dir * (14 + i * 9), hy - 44 - (i % 2) * 6]], 2.6, EMU.bodyDk);   // wispy head feathers
  const ex = hx + dir * 12, ey = hy - 5;
  if (blink || expr === "blink") p.stroke([[ex - 11, ey + 1], [ex + 11, ey + 1]], 3.4, INK);
  else {
    p.ell(ex, ey, 13, 13, expr === "alert" ? "#fff2c4" : EMU.eye, 3.4);
    p.dot(ex + dir * 2.4, ey + 1, expr === "alert" ? 3.6 : 6.2, INK);
    if (expr === "calm" || expr === "smug") p.poly([[ex - 15, ey - 15], [ex + 15, ey - 15], [ex + 15, ey - 2], [ex - 15, ey - 2 + (expr === "smug" ? 3 : 0)]], EMU.neckLt, 0);   // half-lidded deadpan
    if (expr === "smug") p.stroke([[ex - 14, ey - 3], [ex + 14, ey - 1]], 3.4, INK);
    if (expr === "calm") p.stroke([[ex - 14, ey - 2], [ex + 14, ey - 2]], 3, INK);
    if (expr === "alert") p.stroke([[ex - 12, ey - 20], [ex + 10, ey - 24]], 3.2, INK);
  }
};

/** Australian slouch hat on a Roman-style head blob: brim, dome, turned-up side + badge */
const slouchHat = (p, H, cx, hc, light, ow, thick, u, col, brimCol) => {
  const by = hc - H.b * 0.62, W = H.a;
  const dome = ellPts(cx, by - 0.38 * H.b, 0.86 * W, 0.62 * H.b, 180, 360, 0, 36);
  const brim = ellPts(cx, by + 0.04 * H.b, 1.62 * W, 0.34 * H.b, 0, 360, 0, 48);
  p.shadedFill(brim, brimCol || col, mul(brimCol || col, [0.66, 0.66, 0.74]), light, 1.6 * W, 0.3);
  p.inkRing(brim, ow * 0.85, thick);
  p.shadedFill(dome, col, mul(col, [0.68, 0.68, 0.76]), light, 0.9 * W, 0.4);
  p.clip(dome, () => { p.band([[cx - W, by - 0.02 * H.b], [cx + W, by - 0.02 * H.b]], mul(col, [0.55, 0.55, 0.6]), 8 * u, 0); });
  p.inkRing(dome, ow * 0.85, thick);
  p.poly([[cx - 1.58 * W, by - 0.08 * H.b], [cx - 1.0 * W, by - 0.5 * H.b], [cx - 0.82 * W, by - 0.04 * H.b]], brimCol || col, 3 * u);   // turned-up side
  p.dot(cx - 1.18 * W, by - 0.22 * H.b, 3 * u, "#e2c27a");
};

/** Lewis machine gun on a tripod (card). fire 0..1 draws the muzzle flash */
export const lewisGun = (p, opts = {}) => {
  const { fire = 0, dir = 1, light = rad(-120) } = opts;
  const metal = "#3d4147", mDk = "#24272b", wood = "#7a5434";
  p.g.save(); p.g.translate(-dir * 130, 0);
  for (const a of [-1, 0, 1]) p.stroke([[300 + a * 6, 700], [300 + a * 118, 970]], 22, INK), p.stroke([[300 + a * 6, 700], [300 + a * 118, 970]], 12, "#5a5e66");
  p.poly([[300 - dir * 30, 660], [300 + dir * 120, 650], [300 + dir * 120, 700], [300 - dir * 30, 716]], metal, 5);
  p.ell(300 + dir * 10, 612, 66, 22, "#5d636b", 5);                                   // ammo pan
  p.ell(300 + dir * 10, 612, 28, 9, mDk, 0);
  p.poly([[300 + dir * 112, 668], [300 + dir * 330, 676], [300 + dir * 330, 692], [300 + dir * 112, 696]], mDk, 4);
  p.poly([[300 + dir * 118, 656], [300 + dir * 250, 662], [300 + dir * 250, 704], [300 + dir * 118, 708]], "#555a62", 4);   // cooling jacket
  p.poly([[300 - dir * 30, 664], [300 - dir * 130, 690], [300 - dir * 120, 722], [300 - dir * 30, 712]], wood, 4);          // stock
  if (fire > 0) { const k = fire; const x0 = 300 + dir * 334, y0 = 684;
    p.poly([[x0, y0], [x0 + dir * 90 * k, y0 - 38 * k], [x0 + dir * 50 * k, y0], [x0 + dir * 108 * k, y0 + 6], [x0 + dir * 50 * k, y0 + 14], [x0 + dir * 84 * k, y0 + 46 * k]], "#fff0a0", 5); }
  p.g.restore();
};

/** muzzle flash / burst fx */
export const fxFlash = (p, t) => fxBurst(p, t, "#ffe48a", 8, 30, 200);

/** newspaper card: headline lines (no readable text) with a tiny emu doodle */
export const newspaper = (p, opts = {}) => {
  const { tilt = 0 } = opts;
  p.rot = tilt ? [rad(tilt), 300, 560, 0, 0] : null;
  const pg = [[110, 300], [490, 300], [490, 820], [110, 820]];
  p.poly(pg, "#f1ead8", 7);
  p.poly([[130, 330], [470, 330], [470, 390], [130, 390]], INK, 0);
  for (let i = 0; i < 3; i++) p.stroke([[130, 420 + i * 22], [470 - (i % 2) * 70, 420 + i * 22]], 6, "#2c2623");
  p.ell(300, 590, 120, 80, "#cfc3a4", 5);
  for (let i = 0; i < 6; i++) p.stroke([[130, 700 + i * 20], [470 - (i % 3) * 60, 700 + i * 20]], 5, "#4a423c");
  p.rot = null;
};

/** Ammo crate card */
export const crate = (p) => { p.poly([[150, 760], [450, 760], [450, 975], [150, 975]], "#7a5a36", 6); p.stroke([[150, 820], [450, 820]], 8, "#4f3a22"); p.stroke([[150, 915], [450, 915]], 8, "#4f3a22"); p.stroke([[300, 760], [300, 975]], 8, "#4f3a22"); };

/** wheat stalk bundle prop (card) */
export const wheatCard = (p, sway = 0) => {
  for (let i = -3; i <= 3; i++) {
    const x0 = 300 + i * 34, lean = i * 12 + sway * 20, top = 330 + Math.abs(i) * 26;
    p.stroke(curve([x0, 975], [x0 + lean * 0.5, 650], [x0 + lean, top]), 11, INK); p.stroke(curve([x0, 975], [x0 + lean * 0.5, 650], [x0 + lean, top]), 5, "#d9b64a");
    for (let k = 0; k < 6; k++) p.ell(x0 + lean + (k % 2 ? 9 : -9), top + k * 26 - 10, 9, 17, "#e8c660", 3);
  }
};
