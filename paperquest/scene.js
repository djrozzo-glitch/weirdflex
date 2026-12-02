// Thimblewick: a pop-up fantasy village at dusk, built in printed card (papercraft skill, 3D harness).
//
// PAPER SPEC
// BRIEF    a fantasy village to explore; storybook, warm, a little magic; dusk so the windows and lanterns glow
// SUBJECT  a hill village under a wizard's tower; a winding cobbled lane from the meadow gate up to the tower, a
//          village green with a crystal well, a toadstool cottage down a side lane. First read: the tower, the green
// STOCK    smooth cream cardstock, quiet fibre
// PALETTE  ground moss #c6c29f / #b2b78f / warm #cdbf9f; lane cobble #e8d8bb; lead: plum #7a4a78, teal #3f7d80,
//          slate-blue #56679a roofs; walls cream #ecdcbc, timber #5b3a2a; accents lantern gold #f2b64a, toadstool
//          red #c8473a, crystal aqua #9fd8d2 / lilac #b8a2df; ink #2e1f2a; shadow tint plum; haze lavender #9a88b6
// LIGHT    dusk key from the left (amber), lilac fill; lamp pools at lanterns and doors; windows glow
// LENS     harness defaults: fov 26, pitch 47, sharp band over the green; big blurred trees at the bottom edge
// GROUND   moss washes, torn cobble lanes and a round green, garden plots, a fairy ring, grass and flower drifts
// LAYOUT   lane bottom right -> green -> tower top left; side lane to the toadstool cottage on the right
// LIFE     fireflies, glowing wisps rising, blossom petals, chimney smoke, bats, a cat, rabbits, a hedgehog
// TYPES    crosses (trees), layered cards (bushes), box folds (cottages), prism folds (tower, toadstool house,
//          well), drawn cards (props, critters), nested sails (far hills)
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, clusterLayout, boxFold, prismFold } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const HERO = {};
let nudgeBook = null;

// ---- chapters: #level-N in the address (or the last chapter played) picks the town; each lives in its own module ----
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const LEVEL = (() => { const m = /level-(\d)/.exec(location.hash); const v = m ? +m[1] : +(LS.get('thimble-level') || 1); return Math.min(3, Math.max(1, v || 1)); })();
const UNLOCKED = Math.max(LEVEL, +(LS.get('thimble-unlocked') || 1));
LS.set('thimble-level', LEVEL); LS.set('thimble-unlocked', UNLOCKED);
const goLevel = (n) => { LS.set('thimble-level', n); LS.set('thimble-unlocked', Math.max(n, UNLOCKED)); location.hash = 'level-' + n; location.reload(); };
const LVMOD = LEVEL > 1 ? (await import(`./level${LEVEL}.js`)).default : null;

const C = {
  ground: '#c6c29f', moss: '#b2b78f', mossWarm: '#cdbf9f', lane: '#e8d8bb', laneDark: '#c9b493', earth: '#9a7655',
  plum: '#7a4a78', teal: '#3f7d80', slate: '#56679a', rose: '#a8506a',
  wall: '#ecdcbc', wallB: '#e6d1b0', timber: '#5b3a2a', glass: '#ffc65a', door: '#3f6f6a',
  gold: '#f2b64a', red: '#c8473a', cream: '#f4e7c9', crystal: '#9fd8d2', lilac: '#b8a2df', ink: '#2e1f2a',
  leaf: '#3f7a64', leafB: '#6f8f4c', blossom: '#e39bb0', spire: '#2f6a6a', stone: '#a79c8c', towerStone: '#7c7ea8', night: '#38407a',
};
const D = P2.draw2, S = P2.shade, M = P2.mix;

// the lane: bottom right (the meadow gate) up through the green to the tower; a side lane to the toadstool cottage
const LANE = P2.pathLine([[15, 18], [11, 8], [7.5, 3], [5, -2], [1.5, -6], [0, -9], [-3, -13], [-5, -17], [-9.5, -20], [-13, -24], [-15, -30]]);
const SIDE = P2.pathLine([[1, -8], [5, -10.5], [9, -11], [13, -13.5], [16.5, -16]]);
const GREEN = { x: 0, z: -9, r: 5.2 };
// the quest: the wizard by his tower wants five things for a star potion, hidden round the village
const WIZARD_AT = [-6.8, -21.2];
const ITEMS = [
  { id: 'crystal', name: 'Moon Crystal', at: [-14.8, -2.6], hint: 'in the crystal glade, to the west', col: '#e9e2a8' },
  { id: 'starcap', name: 'Starcap Mushroom', at: [-13.5, 1.5], hint: 'in the fairy ring by the meadow', col: '#4f8fb0' },
  { id: 'pumpkin', name: 'Golden Pumpkin', at: [16.5, -1.2], hint: 'by the garden behind the plum-roofed house, to the east', col: '#f2b64a' },
  { id: 'feather', name: 'Owl Feather', at: [-15.4, -13.8], hint: 'by the old owl, behind the grey house', col: '#c9a27a' },
  { id: 'fruit', name: 'Lantern Fruit', at: [14.6, -20.6], hint: 'by the toadstool house, to the north-east', col: '#ffc65a' },
  // hidden: they stand only while the book is folded flat, where a house or the tower stood
  { id: 'key', name: 'Silver Key', at: [-15.5, -21.5], hint: 'under the tower — fold the book', col: '#cfd8ea', hidden: true },
  { id: 'page', name: 'Spell Page', at: [-7.5, -3.5], hint: 'under the teal cottage — fold the book', col: '#e8d6ff', hidden: true },
  { id: 'bell', name: 'Sleepy Bell', at: [18.5, -18], hint: 'under the toadstool house — fold the book', col: '#9fd8d2', hidden: true },
];
const HERO_AT = (() => { const p = LANE.pts.reduce((a, b) => (Math.abs(b[1] + 0.5) < Math.abs(a[1] + 0.5) ? b : a)); return [p[0] + 0.3, p[1]]; })();
const LVL = LVMOD ? LVMOD.config : {
  town: 'Thimblewick', chapter: 'Chapter I · Sunset', mood: 'golden', ground: C.ground, heroAt: HERO_AT, items: ITEMS,
  view: { pitch: 48, dist: 56, target: [-1, 1.5, -10] }, focus: [0, 1.2, -8], bounds: { x0: -46, x1: 46, z0: -50, z1: 26 },
  walkArea: { x0: -18, x1: 19, z0: -23, z1: 5 }, camBox: { x0: -5, x1: 4, z0: -14, z1: -6 },
  npc: { at: WIZARD_AT, art: 'wizard', name: 'Melvin the Wizard', where: 'Find the wizard by the tower', back: 'All found — back to the wizard!', yaw: 0.3, scale: 1.35, sparks: [-15.5, 9, -21.5],
    intro: "Ah, a visitor! I'm Melvin. I need eight things for a star potion. Five are glowing around the village. Three are hidden under houses, and you'll only see them if you <b>fold the book</b>.",
    finish: "That's everything! Watch — <i>stars, into the pot!</i>", done: 'The star potion is ready, and it opens a portal. On the other side is a canal town where every lantern has gone out.', goal: 'Potion brewed!' },
};
const moods = { ...MOODS, dusk: { ...MOODS.dusk, post: { ...MOODS.dusk.post, haze: '#9a88b6', shadowTint: '#2a1e4a' } },
  golden: { ...MOODS.golden, post: { ...MOODS.golden.post, haze: '#d8b48c' } } };
const H = createHarness({ ground: LVL.ground, mood: LVL.mood, moods: { ...moods, ...(LVL.moods || {}) }, view: LVL.view, focus: LVL.focus, bounds: LVL.bounds, play: true,
  walkArea: LVL.walkArea, camBox: LVL.camBox, subject: LVL.heroAt });
const { walk, flags } = H;
let RES = 1;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });

// ---- the printed ground ------------------------------------------------------------------------------------------
const gardens = [[13.5, -3.5, 6, 4, 0.25], [-14, -9, 5, 3.6, -0.3]];
const groundL1 = ({ g, ppu, X, Z, rnd, washes, torn, bandOf, ribbon, drifts }) => {
  washes([C.moss, C.moss, C.mossWarm, '#b9b49a', C.mossWarm]);
  // garden plots: torn dark earth with ridged rows
  for (const [fx, fz, fw, fd, fa] of gardens) {
    const ca = Math.cos(fa), sa = Math.sin(fa), corner = ([u, v]) => [fx + u * ca - v * sa, fz + u * sa + v * ca];
    torn([[-fw / 2, -fd / 2], [fw / 2, -fd / 2], [fw / 2, fd / 2], [-fw / 2, fd / 2]].map(corner), P2.rgba(C.earth, 0.85));
    g.save(); g.translate(X(fx), Z(fz)); g.rotate(fa);
    for (let k = -fd / 2 + 0.6; k < fd / 2 - 0.3; k += 0.8) { g.fillStyle = P2.rgba(S(C.earth, -0.3), 0.55); g.fillRect((-fw / 2 + 0.5) * ppu, k * ppu, (fw - 1) * ppu, 0.22 * ppu); g.fillStyle = P2.rgba('#d8bf98', 0.35); g.fillRect((-fw / 2 + 0.5) * ppu, (k - 0.14) * ppu, (fw - 1) * ppu, 0.1 * ppu); }
    g.restore();
  }
  // the village green: a round cobbled square with a darker ring of setts
  const disc = (r, n = 48) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, w = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7); return [GREEN.x + Math.cos(a) * r * w, GREEN.z + Math.sin(a) * r * 0.82 * w]; });
  // lanes: a pale fringe, then the cobble strip, then a worn centre
  torn(bandOf(LANE.pts, 1.85), P2.rgba(S(C.moss, -0.12), 0.35));
  torn(bandOf(SIDE.pts, 1.45), P2.rgba(S(C.moss, -0.12), 0.35));
  torn(disc(GREEN.r * 1.08), P2.rgba(S(C.moss, -0.12), 0.35));
  torn(bandOf(LANE.pts, 1.5), C.lane); torn(bandOf(SIDE.pts, 1.15), C.lane);
  torn(disc(GREEN.r), C.lane); torn(disc(GREEN.r * 0.62), M(C.lane, '#f6ead2', 0.4));
  // cobbles: small rounded setts in two tones, denser along the edges of the lanes and the green
  const sett = (x, z) => { const rx = (0.2 + rnd() * 0.12) * ppu, rz = rx * (0.6 + rnd() * 0.25); g.fillStyle = rnd() < 0.55 ? P2.rgba(C.laneDark, 0.6) : P2.rgba('#fff6e2', 0.55); g.beginPath(); g.ellipse(X(x), Z(z), rx, rz, rnd() * 3, 0, 7); g.fill(); };
  for (const [L, w] of [[LANE, 1.4], [SIDE, 1.05]]) for (let i = 0; i < L.pts.length - 1; i++) {
    const [ax, az] = L.pts[i], [bx, bz] = L.pts[i + 1], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let k = 0; k < len * 9; k++) { const t = rnd(), s = (rnd() < 0.5 ? -1 : 1) * Math.pow(rnd(), 0.5) * w; sett(ax + (bx - ax) * t + nx * s, az + (bz - az) * t + nz * s); }
  }
  for (let k = 0; k < 520; k++) { const a = rnd() * 6.283, r = Math.pow(rnd(), 0.4) * GREEN.r * 0.97; sett(GREEN.x + Math.cos(a) * r, GREEN.z + Math.sin(a) * r * 0.82); }
  // a printed compass rose in the middle of the green (gold and plum ink)
  g.save(); g.translate(X(GREEN.x), Z(GREEN.z)); g.scale(1, 0.82);
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, L = (k % 2 ? 1.6 : 2.6) * ppu; g.fillStyle = P2.rgba(k % 2 ? C.plum : C.gold, 0.55); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.22) * L * 0.3, Math.sin(a - 0.22) * L * 0.3); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + 0.22) * L * 0.3, Math.sin(a + 0.22) * L * 0.3); g.fill(); }
  g.restore();
  // a fairy ring of tiny printed toadstools in the meadow
  for (const [fx, fz, fr] of [[-13.5, 1.5, 2.0], [16, -24, 1.6]]) for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283 + rnd() * 0.15, x = fx + Math.cos(a) * fr, z = fz + Math.sin(a) * fr * 0.8; g.fillStyle = P2.rgba(C.cream, 0.85); g.beginPath(); g.arc(X(x), Z(z), (0.13 + rnd() * 0.08) * ppu, 0, 7); g.fill(); g.fillStyle = P2.rgba(C.red, 0.7); g.beginPath(); g.arc(X(x), Z(z) - 0.06 * ppu, 0.08 * ppu, 0, 7); g.fill(); }
  // grass ticks and tiny lilac and cream flowers gathered in drifts
  drifts((x, y) => {
    if (rnd() < 0.72) { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#6a7a52' : '#8a9660', 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 5 - rnd() * 5); g.stroke(); }
    else { g.fillStyle = rnd() < 0.5 ? '#f3e6c8' : '#a98bd0'; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * 2.2, y + Math.sin(t) * 2.2, 1.6, 0, 7); g.fill(); } }
  });
};
H.printGround((a) => {
  (LVMOD ? LVMOD.ground : groundL1)(a);
  // a ring of gold dots printed round each quest item, so the eye finds it
  const { g, ppu, X, Z } = a;
  for (const it of LVL.items) for (let k = 0; k < 14; k++) { const t = k / 14 * 6.283, x = it.at[0] + Math.cos(t) * 1.25, z = it.at[1] + Math.sin(t) * 1.0; g.fillStyle = P2.rgba(C.gold, 0.8); g.beginPath(); g.arc(X(x), Z(z), 0.09 * ppu, 0, 7); g.fill(); }
});

// ---- prints --------------------------------------------------------------------------------------------------------
let rnd = P2.rng(11);
const between = (a, b) => a + rnd() * (b - a);
const sheet = (P, c, k = 0.1) => { P.gradient(S(c, k), S(c, -k), 0.6); P.felt(0.9); };
// lit windows: a dark frame, glowing panes (rounded tops), mullions printed, a sill
function windows(P, list, { frame = C.timber, sill = null } = {}) {
  P.layer((g) => { g.fillStyle = frame; for (const [x, y, w, h] of list) D.rect(g, x - w / 2 - w * 0.14, y - w * 0.14, w * 1.28, h + w * 0.28, w * 0.5); }, frame, { lip: 0.7 });
  P.layer((g) => { g.fillStyle = C.glass; for (const [x, y, w, h] of list) D.rect(g, x - w / 2, y, w, h, w * 0.45); }, C.glass, { lip: 0.3, shadow: 0.7 });
  P.glow((g) => { for (const [x, y, w, h] of list) D.rect(g, x - w / 2, y, w, h, w * 0.45); });
  P.draw((g) => { g.fillStyle = P2.rgba(S(frame, -0.2), 0.85); for (const [x, y, w, h] of list) { g.fillRect(x - w * 0.04, y, w * 0.08, h); g.fillRect(x - w / 2, y + h * 0.45, w, w * 0.08); } });
  if (sill) P.layer((g) => { for (const [x, y, w] of list) { g.fillStyle = S(C.timber, 0.15); D.rect(g, x - w * 0.75, y - w * 0.32, w * 1.5, w * 0.22, 0.02);
    for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? sill : C.cream; D.ell(g, x - w * 0.6 + k * w * 0.3, y - w * 0.12, w * 0.13, w * 0.13); } } }, sill, { lip: 0.7 });
}
function door(P, x, w, h, col = C.door) {
  P.layer((g) => { g.fillStyle = S(C.stone, -0.1); D.rect(g, x - w / 2 - w * 0.12, 0, w * 1.24, h + w * 0.12, w * 0.6); }, C.stone, { lip: 0.8 });
  P.layer((g) => { g.fillStyle = col; D.rect(g, x - w / 2, 0, w, h, w * 0.5); }, col, { lip: 0.8 });
  P.draw((g) => { g.fillStyle = P2.rgba(S(col, -0.4), 0.7); for (const f of [-0.17, 0.17]) g.fillRect(x + f * w - w * 0.025, 0, w * 0.05, h * 0.82); g.fillStyle = C.gold; g.beginPath(); g.arc(x + w * 0.28, h * 0.42, w * 0.06, 0, 7); g.fill(); });
}
// half-timbered plaster: flecks, a timber frame with braces, a stone plinth
function frontPrint({ wallH, w, wins = 2, roof }) {
  return (P) => {
    const { box } = P;
    sheet(P, C.wall, 0.08);
    P.marks('dab', { color: S(C.wall, -0.2), alpha: 0.3, size: 0.04, density: 0.3 });
    P.layer((g) => { g.fillStyle = S(C.stone, 0.05); g.fillRect(box.x0 - 1, -1, box.w + 2, wallH * 0.16 + 1); }, C.stone, { lip: 0.8 });
    P.marks('brick', { color: S(C.stone, -0.45), alpha: 0.45, size: 0.06, region: { ...box, y1: wallH * 0.16 } });
    P.layer((g) => {
      g.fillStyle = C.timber; const t = w * 0.045;
      g.fillRect(box.x0 - 1, wallH * 0.16, box.w + 2, t); g.fillRect(box.x0 - 1, wallH * 0.56, box.w + 2, t); g.fillRect(box.x0 - 1, wallH - t, box.w + 2, t);
      for (const f of [0, 0.5, 1]) g.fillRect(box.x0 + f * (box.w - t), wallH * 0.16, t, wallH * 0.84);
      for (const [x0, x1] of [[box.x0 + t, box.x0 + box.w * 0.28], [box.x1 - t, box.x1 - box.w * 0.28]]) D.poly(g, [[x0, wallH * 0.56 + t], [x0 + (x1 > x0 ? t : -t) * 1.2, wallH * 0.56 + t], [x1, wallH - t], [x1 - (x1 > x0 ? t : -t) * 1.2, wallH - t]]);
    }, C.timber, { lip: 0.6 });
    const wy = wallH * 0.62, ww = w * 0.13, list = [];
    if (wins >= 2) list.push([box.x0 + box.w * 0.25, wy, ww, wallH * 0.24], [box.x0 + box.w * 0.75, wy, ww, wallH * 0.24], [box.x0 + box.w * 0.75, wallH * 0.24, ww, wallH * 0.22]);
    else list.push([box.x0 + box.w * 0.72, wy, ww, wallH * 0.24]);
    windows(P, list, { sill: roof });
    door(P, box.x0 + box.w * 0.3, w * 0.17, wallH * 0.46);
    P.innerShade(S(C.wall, -0.6), { alpha: 0.25, blurPx: 10 });
  };
}
const gablePrint = (P) => { const { box } = P; sheet(P, C.wallB, 0.08); P.marks('dab', { color: S(C.wallB, -0.2), alpha: 0.3, size: 0.05, density: 0.3 });
  P.layer((g) => { g.fillStyle = C.timber; const t = box.w * 0.06; g.fillRect(box.x0 - 1, box.h * 0.5, box.w + 2, t); g.fillRect(box.x0 + box.w / 2 - t / 2, box.h * 0.5, t, box.h); }, C.timber, { lip: 0.6 });
  windows(P, [[box.x0 + box.w * 0.5, box.h * 0.2, box.w * 0.16, box.h * 0.2]]);
  P.innerShade(S(C.wallB, -0.6), { alpha: 0.3, blurPx: 10 }); };
const roofPrint = (c) => (P) => { sheet(P, c, 0.08); P2.scallopTiles(P, P.box, { color: c, rows: 6 }); P.innerShade(S(c, -0.6), { alpha: 0.3, blurPx: 10 }); };

// ---- landmarks ------------------------------------------------------------------------------------------------------
const LIFE = { chimneys: [], flowers: [], creatures: [], lights: [] };
function cottage(x, z, yaw, { w, d, wallH, roofH, roof, wins = 2, seed }) {
  const node = boxFold({ w, d, wallH, roofH, overhang: 0.3, paper: H.paper, seed, print: H.cardOpts(x, z),
    paints: { front: frontPrint({ wallH, w, wins, roof }), gable: gablePrint, roof: roofPrint(roof) } });
  // a crooked stone chimney on the ridge, a gold weathervane star on top
  const cw = w * 0.14, chH = roofH * 0.75, ch = makeCard(P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#9c8a7a'); D.poly(g, [[-cw / 2, 0], [cw / 2, 0], [cw * 0.6, chH], [-cw * 0.4, chH]]);
    g.fillStyle = ink('#6e5c50'); D.rect(g, -cw * 0.55, chH * 0.88, cw * 1.25, chH * 0.14, 0.04);
  }, { w: cw * 1.6, h: chH * 1.1, name: 'chimney' })[0], { paper: H.paper, thickness: 0.08, edgeWidth: 0.06, back: 'kraft', seed: seed + 11, folds: ['bottom'],
    paint: (P) => { sheet(P, '#9c8a7a', 0.1); P.marks('brick', { color: '#4a3428', alpha: 0.5, size: 0.14 }); } });
  ch.position.set(-w * 0.25, -roofH * 0.2, 0); node.userData.ridge.add(ch);
  LIFE.chimneys.push({ object: ch, offset: [0, chH * 1.02, 0] });
  const h = popup(null, null, { node, height: wallH + roofH, x, z, yaw, solid: Math.max(w, d) * 0.55 });
  H.glowing(h.group); H.lamp(x + Math.sin(yaw) * (d / 2 + 1.2), 2.2, z + Math.cos(yaw) * (d / 2 + 1.2), 0.9, 10);
  return h;
}
function tower(x, z) {
  const n = 10, R = 2.5, h = 8, fp = P2.shape.ngon(n, R).map(([a, b]) => [a, b]);
  const wallPaint = (i) => (P) => {
    const { box } = P; sheet(P, C.towerStone, 0.1);
    P.layer((g) => { const rows = 9, rh = h / rows; for (let k = 0; k < rows; k++) { const off = (k % 2) * 0.4; for (let x0 = box.x0 - off; x0 < box.x1; x0 += 0.8) { g.fillStyle = [S(C.towerStone, 0.06), S(C.towerStone, -0.08), C.towerStone][(k * 7 + Math.round(x0 * 5)) % 3]; D.rect(g, x0 + 0.04, k * rh + 0.05, 0.72, rh - 0.1, 0.08); } } }, C.towerStone, { lip: 0.6, depth: 0.7 });
    P.layer((g) => { g.fillStyle = C.night; g.fillRect(box.x0 - 1, h * 0.66, box.w + 2, h * 0.07); }, C.night, { lip: 0.7 });
    P.draw((g) => { g.fillStyle = P2.rgba(C.gold, 0.9); for (let k = 0; k < 3; k++) { const cx = box.x0 + box.w * (0.2 + k * 0.3), cy = h * 0.695; g.beginPath(); for (let q = 0; q < 8; q++) { const a = q / 8 * 6.283, r = q % 2 ? 0.05 : 0.15; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill(); } });
    if (i === 0) door(P, box.x0 + box.w / 2, box.w * 0.5, h * 0.3, C.plum);
    if (i % 3 === 1) windows(P, [[box.x0 + box.w / 2, h * 0.42, box.w * 0.26, h * 0.13]]);
    if (i % 2 === 0) windows(P, [[box.x0 + box.w / 2, h * 0.78, box.w * 0.24, h * 0.11]]);
    P.innerShade(S(C.towerStone, -0.6), { alpha: 0.25, blurPx: 10 });
  };
  const roofPaint = (P) => { sheet(P, C.night, 0.12); P2.scallopTiles(P, P.box, { color: C.night, rows: 7 });
    P.layer((g) => { g.fillStyle = C.gold; for (let k = 0; k < 4; k++) { const cx = P.box.x0 + P.box.w * (0.3 + P.r() * 0.4), cy = P.box.y0 + P.box.h * (0.12 + k * 0.17); g.beginPath(); for (let q = 0; q < 10; q++) { const a = q / 10 * 6.283 + 0.3, r = q % 2 ? 0.07 : 0.17; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill(); } }, C.gold, { lip: 0.8 });
    P.innerShade(S(C.night, -0.6), { alpha: 0.3, blurPx: 8 }); };
  const node = prismFold(fp, { h, roof: 'pyramid', roofH: 6, paper: H.paper, seed: 501, print: H.cardOpts(x, z), paints: { wall: Array.from({ length: n }, (_, i) => wallPaint(i)), roof: roofPaint } });
  const hd = popup(null, null, { node, height: h + 6, x, z, yaw: 0.25, solid: R * 1.05 });
  H.glowing(hd.group); H.lamp(x + 1, 3, z + 3.5, 1.2, 12); H.spots.tower = [x, z];
}
function toadstoolHouse(x, z) {
  const n = 12, R = 2.2, h = 2.8;
  const wall = (i) => (P) => { const { box } = P; sheet(P, '#efe1c2', 0.08);
    P.draw((g) => { g.fillStyle = P2.rgba('#c9b48e', 0.5); for (let k = 0; k < 3; k++) g.fillRect(box.x0 + box.w * (0.2 + k * 0.3), 0, box.w * 0.04, h * (0.5 + P.r() * 0.4)); });
    if (i === 0) door(P, box.x0 + box.w / 2, box.w * 0.6, h * 0.62, C.teal);
    if (i === 2 || i === 10) windows(P, [[box.x0 + box.w / 2, h * 0.45, box.w * 0.42, box.w * 0.42]], { frame: C.teal });
    P.innerShade('#8a7050', { alpha: 0.25, blurPx: 8 }); };
  const cap = (P) => { const { box } = P; sheet(P, C.red, 0.1);
    P.layer((g) => { g.fillStyle = C.cream; for (let k = 0; k < 3; k++) D.ell(g, box.x0 + box.w * (0.25 + P.r() * 0.5), box.y0 + box.h * (0.15 + k * 0.27), box.w * (0.12 + P.r() * 0.05), box.w * (0.1 + P.r() * 0.04)); }, C.cream, { lip: 0.8 });
    P.innerShade(S(C.red, -0.6), { alpha: 0.3, blurPx: 8 }); };
  const node = prismFold(P2.shape.ngon(n, R), { h, roof: 'pyramid', roofH: 2.4, paper: H.paper, seed: 601, print: H.cardOpts(x, z), paints: { wall: Array.from({ length: n }, (_, i) => wall(i)), roof: cap } });
  const hd = popup(null, null, { node, height: h + 2.4, x, z, yaw: -0.45, solid: R * 1.05 });
  H.glowing(hd.group); H.lamp(x - 1.5, 2, z + 2.5, 0.8, 9);
}
function crystalWell(x, z) {
  const fp = P2.shape.ngon(8, 1.3), wall = (P) => { sheet(P, C.stone, 0.1); P.marks('brick', { color: S(C.stone, -0.45), alpha: 0.5, size: 0.16 });
    P.layer((g) => { g.fillStyle = S(C.stone, 0.12); g.fillRect(P.box.x0 - 1, P.box.y1 - 0.18, P.box.w + 2, 0.3); }, C.stone, { lip: 0.9 }); };
  const node = prismFold(fp, { h: 1.1, roof: 'flat', paper: H.paper, seed: 701, print: H.cardOpts(x, z), paints: { wall, roof: (P) => { sheet(P, '#3f6f86', 0.12); P.marks('wave', { color: '#cfeeea', alpha: 0.5, size: 0.12 }); } } });
  popup(null, null, { node, height: 1.1, x, z, yaw: 0.2, solid: 1.4 });
  // the crystal rising out of the well (a slotted cross, softly lit)
  popup(...K.crystal(3.6), { x, z: z - 0.1, cross: true });
}

// ---- pieces: each kind returns [outline, print] ---------------------------------------------------------------------
const crownTree = ({ leaf, acc, fruit = null, w, h, blossom = false }) => {
  const rx = w / 2, ry = h * 0.36, cy = h - ry;
  const pts = P2.roughen(P2.shape.radial(rnd, { cx: 0, cy, rx, ry, lobes: 7 + Math.floor(rnd() * 3), depth: 0.16, wobble: 0.05, stalk: { w: w * 0.2, base: 0 } }), rnd);
  const paint = (P) => {
    const { box, r } = P, cy0 = h - 2 * ry, sx = (r() - 0.5) * 0.3, sy = cy0 + ry * 0.35, T = w * 0.15, tips = [];
    sheet(P, leaf, 0.12);
    P.layer((g) => { P2.fillLimb(g, 0, -0.1, 0, sy / 2, sx, sy, T, T * 0.5);
      for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.2 + (r() - 0.5) * 0.25, ex = sx + Math.sin(a) * rx * 0.78, ey = sy + Math.cos(a) * (cy + ry * 0.66 - sy) * 0.8;
        P2.fillLimb(g, sx, sy, sx + (ex - sx) * 0.3, sy + (ey - sy) * 0.72, ex, ey, T * 0.36, T * 0.1); tips.push([ex, ey, Math.atan2(ey - sy, ex - sx)]); } }, C.timber, { lip: 0.8 });
    const L = w * 0.15, placed = tips.map(([x, y, a]) => ({ x, y, a, L: L * (0.9 + r() * 0.25) }));
    for (let guard = 0; placed.length < 22 && guard < 900; guard++) {
      const ang = r() * 6.283, rr = Math.sqrt(r()) * 0.86, x = Math.cos(ang) * rx * rr, y = cy + Math.sin(ang) * ry * rr;
      if (Math.abs(x) < T * 0.7 && y < sy + ry * 0.15) continue;
      if (placed.some((q) => Math.hypot(q.x - x, q.y - y) < L * 0.85)) continue;
      placed.push({ x, y, a: Math.atan2(y - sy, x - sx) + (r() - 0.5) * 1.3, L: L * (0.85 + r() * 0.3) });
    }
    const tones = [acc[0], acc[1], S(leaf, -0.28)];
    P.layer((g) => placed.forEach((q, i) => { g.fillStyle = tones[i % 10 < 6 ? 0 : i % 10 < 9 ? 1 : 2];
      if (blossom) { for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + q.a; D.ell(g, q.x + Math.cos(a) * q.L * 0.22, q.y + Math.sin(a) * q.L * 0.22, q.L * 0.18, q.L * 0.18); } }
      else P2.fillLeaf(g, q.x, q.y, q.L, q.a); }), acc[0], { lip: 0.7, depth: 0.83 });
    if (blossom) P.draw((g) => { g.fillStyle = C.gold; placed.forEach((q) => { g.beginPath(); g.arc(q.x, q.y, q.L * 0.08, 0, 7); g.fill(); }); });
    if (fruit) { const fr = placed.filter((_, i) => i % 4 === 1);   // little glowing lantern-fruit hanging in the crown
      P.layer((g) => { g.fillStyle = fruit; fr.forEach((q) => D.ell(g, q.x, q.y - q.L * 0.35, q.L * 0.17, q.L * 0.21)); }, fruit, { lip: 0.8, depth: 0.6 });
      P.glow((g) => { g.fillStyle = '#9a9a9a'; fr.forEach((q) => D.ell(g, q.x, q.y - q.L * 0.35, q.L * 0.12, q.L * 0.15)); }); }
    P.innerShade(S(leaf, -0.65), { alpha: 0.3, blurPx: 12 });
  };
  return [pts, paint];
};
const spireTree = () => {
  const h = between(9, 11.5), w = h * 0.36, tiers = 5;
  const pts = P2.fromDrawing((g) => { D.rect(g, -w * 0.07, 0, w * 0.14, h * 0.2); for (let k = 0; k < tiers; k++) { const t = k / tiers, rw = w / 2 * (1 - t * 0.55); D.ell(g, 0, h * (0.2 + t * 0.66) + rw * 0.4, rw, h * 0.13); } D.ell(g, 0, h * 0.93, w * 0.12, h * 0.07); }, { w: w * 1.1, h: h * 1.02, name: 'spire' });
  const paint = (P) => { const { r } = P, c = C.spire; P.fill(S(c, -0.18)); P.felt(1);
    P.layer((g) => g.fillRect(-w * 0.07, -1, w * 0.14, h * 0.22), C.timber, { lip: 0.6 });
    for (let k = 0; k < tiers; k++) { const t = k / tiers, rw = w / 2 * (1 - t * 0.55), cy = h * (0.2 + t * 0.66) + rw * 0.4, col = k % 2 ? M(c, '#9ac0a0', 0.18) : c;
      P.layer((g) => D.ell(g, 0, cy, rw * 0.97, h * 0.125), col, { rim: 1, lip: 0.7 });
      P.draw((g) => { g.fillStyle = P2.rgba(M(c, '#e4f0c8', 0.6), 0.8); for (let i = 0; i < 4; i++) P2.fillLeaf(g, (r() - 0.5) * rw * 1.2, cy + (r() - 0.3) * h * 0.06, h * 0.06, Math.PI / 2 + (r() - 0.5) * 0.6, 0.2); }); }
    P.layer((g) => D.ell(g, 0, h * 0.93, w * 0.1, h * 0.06), M(c, '#9ac0a0', 0.25), { lip: 0.7 });
    P.innerShade(S(c, -0.6), { alpha: 0.3, blurPx: 10 }); };
  return [pts, paint];
};
const mound = (w, h, lobes = 6, depth = 0.18) => P2.roughen(P2.shape.mound(rnd, { w, h, lobes, depth }), rnd);
const K = {
  tree: () => { const h = between(7.5, 9.5); return crownTree({ leaf: rnd() < 0.5 ? C.leaf : '#4f8a6e', acc: [C.lilac, '#a8c46a'], fruit: rnd() < 0.6 ? C.gold : null, w: h * between(0.78, 0.88), h }); },
  blossom: () => { const h = between(6.5, 8); return crownTree({ leaf: '#c97f98', acc: [C.cream, '#f0b8c6'], w: h * 0.85, h, blossom: true }); },
  spire: spireTree,
  crystal: (h = between(2.2, 3.4)) => {
    const shards = [[0, 0.18, 1], [-0.22, 0.12, 0.62], [0.24, 0.13, 0.7], [-0.1, 0.1, 0.45]];
    const pts = P2.fromDrawing((g) => { for (const [x, wv, k] of shards) D.poly(g, [[x * h - wv * h, 0], [x * h + wv * h, 0], [x * h + wv * h * 0.75, k * h * 0.78], [x * h + (x > 0 ? 0.03 : -0.03) * h, k * h], [x * h - wv * h * 0.8, k * h * 0.74]]); }, { w: h * 1.2, h: h * 1.02, name: 'crystal' });
    const c = rnd() < 0.5 ? C.crystal : C.lilac;
    return [pts, (P) => { const { box } = P; P.gradient(M(c, '#ffffff', 0.35), S(c, -0.15), 0.4); P.felt(0.5);
      P.layer((g) => { for (const [x, wv, k] of shards) D.poly(g, [[x * h, 0], [x * h + wv * h, 0], [x * h + wv * h * 0.75, k * h * 0.78], [x * h + 0.02 * h, k * h * 0.95]]); }, S(c, -0.2), { lip: 0.6 });
      P.layer((g) => { for (const [x, wv, k] of shards) D.poly(g, [[x * h - wv * h * 0.6, h * 0.1], [x * h - wv * h * 0.2, h * 0.1], [x * h - wv * h * 0.25, k * h * 0.7], [x * h - wv * h * 0.55, k * h * 0.6]]); }, M(c, '#ffffff', 0.6), { lip: 0.5, shadow: 0.5 });
      P.glow((g) => { g.fillStyle = '#7a7a7a'; for (const [x, wv, k] of shards) D.poly(g, [[x * h - wv * h * 0.5, 0], [x * h + wv * h * 0.5, 0], [x * h, k * h * 0.85]]); });
      P.innerShade(S(c, -0.5), { alpha: 0.25, blurPx: 6 }); }];
  },
  bells: () => [mound(5, 2.2, 9, 0.28), (P) => { const { box, r } = P; sheet(P, '#5f8457', 0.1);
    const stems = Array.from({ length: 7 }, (_, i) => [box.x0 + box.w * (0.12 + i * 0.125) + (r() - 0.5) * 0.2, box.h * (0.5 + r() * 0.4)]);
    P.layer((g) => { g.fillStyle = '#3f6a4a'; for (const [x, y] of stems) P2.fillLimb(g, x, 0, x + 0.1, y / 2, x + 0.25, y, 0.09, 0.05); }, '#3f6a4a', { lip: 0.5 });
    P.layer((g) => { for (const [x, y] of stems) { g.fillStyle = r() < 0.6 ? '#9b7fd0' : C.cream; for (let k = 0; k < 3; k++) D.poly(g, [[x + 0.25 - 0.18, y - k * 0.38 - 0.3], [x + 0.25 + 0.18, y - k * 0.38 - 0.3], [x + 0.25 + 0.08, y - k * 0.38], [x + 0.25 - 0.08, y - k * 0.38]]); } }, '#9b7fd0', { lip: 0.7 });
    P.innerShade('#2a3a2a', { alpha: 0.3, blurPx: 8 }); }],
  fern: () => [mound(3.6, 2.6, 7, 0.4), (P) => { const { box, r } = P; sheet(P, '#6f8f4c', 0.12);
    P.layer((g) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#8fa85e' : '#557a44'; const u = (i + 0.5) / 6 - 0.5; P2.fillLeaf(g, u * box.w * 0.5, 0, box.h * (0.8 + r() * 0.2), Math.PI / 2 - u * 1.5, 0.22); } }, '#8fa85e', { lip: 0.7 });
    P.innerShade('#2a3a20', { alpha: 0.3, blurPx: 8 }); }],
  toadstool: () => { const s = between(1.8, 2.6); return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.cream); D.rect(g, -0.16 * s, 0, 0.32 * s, 0.7 * s, 0.1 * s);
    g.fillStyle = ink('#e3cfa6'); D.ell(g, 0, 0.66 * s, 0.46 * s, 0.08 * s);
    g.fillStyle = ink(C.red); D.ell(g, 0, 0.72 * s, 0.56 * s, 0.4 * s);
    g.fillStyle = ink(S(C.red, -0.15)); D.rect(g, -0.56 * s, 0.6 * s, 1.12 * s, 0.12 * s, 0.05 * s);
    g.fillStyle = ink(C.cream); for (const [x, y, rr] of [[-0.28, 0.9, 0.09], [0.08, 1.0, 0.11], [0.32, 0.82, 0.08], [-0.05, 0.8, 0.06]]) D.ell(g, x * s, y * s, rr * s, rr * s * 0.85);
  }, { w: 1.2 * s, h: 1.15 * s, name: 'toadstool' }); },
  glowcaps: () => { const s = between(1.6, 2.2); const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#6f8f4c'); D.ell(g, 0, 0.14 * s, 0.62 * s, 0.13 * s); D.rect(g, -0.62 * s, 0, 1.24 * s, 0.14 * s);
    for (const [x, hh, rr] of [[-0.35, 0.55, 0.22], [0.05, 0.85, 0.3], [0.38, 0.45, 0.18]]) { g.fillStyle = ink('#e8ddc6'); D.rect(g, (x - 0.05) * s, 0, 0.1 * s, hh * s, 0.04 * s); g.fillStyle = ink('#4f8fb0'); D.ell(g, x * s, hh * s, rr * s, rr * 0.65 * s); g.fillStyle = ink('#bfeaf0', 'print'); D.ell(g, (x - rr * 0.3) * s, (hh + rr * 0.2) * s, rr * 0.22 * s, rr * 0.15 * s); }
  }, { w: 1.5 * s, h: 1.2 * s, name: 'glowcaps' });
    return [pts, (P) => { paint(P); P.glow((g) => { g.fillStyle = '#6a6a6a'; for (const [x, hh, rr] of [[-0.35, 0.55, 0.22], [0.05, 0.85, 0.3], [0.38, 0.45, 0.18]]) D.ell(g, x * s, hh * s, rr * s * 0.8, rr * 0.5 * s); }); }]; },
  rock: () => { const w = between(3.2, 4.6); return [mound(w, w * 0.55, 4, 0.1), (P) => { const { box } = P; sheet(P, C.stone, 0.12);
    P.layer((g) => D.poly(g, [[box.x0 + box.w * 0.55, -1], [box.x1 + 1, -1], [box.x1 + 1, box.y1], [box.x0 + box.w * 0.7, box.y1]]), S(C.stone, -0.18), { lip: 0.6 });
    P.layer(mound(w * 0.8, w * 0.2, 6, 0.3).map(([x, y]) => [x - box.w * 0.08, box.y1 - w * 0.12 + y]), '#7f9a55', { lip: 0.8 });
    P.marks('dot', { color: S(C.stone, -0.4), alpha: 0.35, size: 0.03, density: 0.5 });
    P.innerShade(S(C.stone, -0.6), { alpha: 0.35, blurPx: 8 }); }]; },
  runestone: () => { const h = between(3.2, 4); return [P2.roughen([[-0.55, 0], [0.6, 0], [0.5, h * 0.8], [0.1, h], [-0.45, h * 0.88]], rnd), (P) => { const { box } = P; sheet(P, '#8e8b9c', 0.12);
    P.layer((g) => D.poly(g, [[box.x0 + box.w * 0.6, -1], [box.x1 + 1, -1], [box.x1, box.y1 * 0.8], [box.x0 + box.w * 0.65, box.y1]]), '#76738a', { lip: 0.5 });
    P.draw((g) => { g.strokeStyle = P2.rgba('#bfe8e2', 0.9); g.lineWidth = 0.08; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { const y = h * (0.3 + k * 0.2); g.beginPath(); g.moveTo(-0.15, y); g.lineTo(0, y + 0.22); g.lineTo(0.15, y); g.moveTo(0, y + 0.22); g.lineTo(0, y - 0.05); g.stroke(); } });
    P.glow((g) => { g.strokeStyle = '#8a8a8a'; g.lineWidth = 0.1; for (let k = 0; k < 3; k++) { const y = h * (0.3 + k * 0.2); g.beginPath(); g.moveTo(-0.15, y); g.lineTo(0, y + 0.22); g.lineTo(0.15, y); g.stroke(); } });
    P.layer(mound(1.1, 0.3, 5, 0.3).map(([x, y]) => [x - 0.05, y]), '#7f9a55', { lip: 0.7 });
    P.innerShade('#3a3048', { alpha: 0.35, blurPx: 8 }); }]; },
  pumpkin: () => { const s = between(1.3, 1.8); return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#d9792e'); D.ell(g, -0.28 * s, 0.32 * s, 0.3 * s, 0.32 * s); D.ell(g, 0.28 * s, 0.32 * s, 0.3 * s, 0.32 * s);
    g.fillStyle = ink('#e88f3a'); D.ell(g, 0, 0.34 * s, 0.32 * s, 0.34 * s);
    g.fillStyle = ink('#5a7a3a'); D.rect(g, -0.04 * s, 0.6 * s, 0.09 * s, 0.2 * s, 0.03 * s); D.ell(g, 0.2 * s, 0.7 * s, 0.16 * s, 0.07 * s, 0.4);
  }, { w: 1.3 * s, h: 0.9 * s, name: 'pumpkin' }); },
  barrel: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#9a5f36'); D.rect(g, -0.6, 0, 1.2, 1.7, 0.3); g.fillStyle = ink('#4a3a30'); for (const y of [0.25, 1.35]) D.rect(g, -0.62, y, 1.24, 0.13, 0.04); g.fillStyle = ink('#7a4a2a', 'print'); for (const x of [-0.3, 0, 0.3]) D.rect(g, x - 0.02, 0, 0.04, 1.7); }, { w: 1.4, h: 1.8, name: 'barrel' }),
  crate: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#b98a52'); D.rect(g, -0.75, 0, 1.5, 1.3, 0.05); g.fillStyle = ink('#8a5e34'); D.rect(g, -0.75, 0, 0.16, 1.3); D.rect(g, 0.59, 0, 0.16, 1.3); D.poly(g, [[-0.6, 0.1], [-0.45, 0.1], [0.6, 1.2], [0.45, 1.2]]); g.fillStyle = ink('#e88f3a'); D.ell(g, -0.25, 1.38, 0.24, 0.2); D.ell(g, 0.25, 1.36, 0.22, 0.19); }, { w: 1.7, h: 1.7, name: 'crate' }),
  cauldron: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#3a3440'); D.rect(g, -0.55, 0, 0.12, 0.5); D.rect(g, 0.43, 0, 0.12, 0.5); D.ell(g, 0, 0.75, 0.75, 0.55); g.fillStyle = ink('#55505e'); D.rect(g, -0.85, 1.12, 1.7, 0.18, 0.09); g.fillStyle = ink('#8fd27a'); D.ell(g, 0, 1.32, 0.66, 0.12); D.ell(g, -0.2, 1.48, 0.13, 0.13); D.ell(g, 0.22, 1.55, 0.1, 0.1); }, { w: 1.9, h: 1.8, name: 'cauldron' }),
  lantern: () => { const [pts, paint] = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#3b2f2a'); D.rect(g, -0.08, 0, 0.16, 3.2); D.rect(g, -0.25, 0, 0.5, 0.18, 0.05); D.rect(g, -0.08, 3.0, 0.7, 0.12); D.rect(g, 0.45, 2.3, 0.06, 0.75);
    g.fillStyle = ink('#3b2f2a'); D.poly(g, [[0.18, 2.32], [0.78, 2.32], [0.48, 2.55]]); D.rect(g, 0.25, 1.62, 0.46, 0.1);
    g.fillStyle = ink(C.glass); D.rect(g, 0.27, 1.7, 0.42, 0.62, 0.05); g.fillStyle = ink('#3b2f2a', 'print'); D.rect(g, 0.46, 1.7, 0.04, 0.62); }, { w: 1.8, h: 3.3, name: 'lantern' });
    return [pts, (P) => { paint(P); P.glow((g) => D.rect(g, 0.27, 1.7, 0.42, 0.62, 0.05)); }]; },
  sign: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#7a5236'); D.rect(g, -0.1, 0, 0.2, 2.9); g.fillStyle = ink('#c69a62'); D.poly(g, [[-1.1, 2.2], [0.8, 2.2], [1.15, 2.45], [0.8, 2.7], [-1.1, 2.7]]); g.fillStyle = ink('#b98a52'); D.poly(g, [[1.0, 1.5], [-0.85, 1.5], [-1.2, 1.75], [-0.85, 2.0], [1.0, 2.0]]);
    g.fillStyle = ink(C.plum, 'print'); D.rect(g, -0.85, 2.4, 1.2, 0.07); D.rect(g, -0.6, 1.72, 1.2, 0.07); g.fillStyle = ink(C.gold, 'print'); D.ell(g, 0.55, 2.44, 0.08, 0.08); }, { w: 2.5, h: 3.0, name: 'sign' }),
  fence: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#8a6a48'); for (const x of [-2.2, -0.75, 0.75, 2.2]) D.rect(g, x - 0.13, 0, 0.26, 1.6, 0.08); g.fillStyle = ink('#a8845a'); D.rect(g, -2.4, 0.5, 4.8, 0.2, 0.06); D.rect(g, -2.4, 1.1, 4.8, 0.2, 0.06);
    g.fillStyle = ink('#9b7fd0', 'print'); for (const x of [-1.5, 1.4]) D.ell(g, x, 1.2, 0.12, 0.12); }, { w: 5, h: 1.8, name: 'fence' }),
  bench: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#7a5236'); D.rect(g, -1.1, 0, 0.16, 0.7); D.rect(g, 0.94, 0, 0.16, 0.7); g.fillStyle = ink('#a8784a'); D.rect(g, -1.3, 0.62, 2.6, 0.2, 0.05); D.rect(g, -1.25, 1.0, 2.5, 0.18, 0.05); D.rect(g, -1.15, 0.7, 0.12, 0.45); D.rect(g, 1.03, 0.7, 0.12, 0.45); }, { w: 2.8, h: 1.3, name: 'bench' }),
  stall: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#7a5236'); D.rect(g, -1.6, 0, 0.16, 2.8); D.rect(g, 1.44, 0, 0.16, 2.8); g.fillStyle = ink('#b98a52'); D.rect(g, -1.7, 0, 3.4, 1.15, 0.05);
    g.fillStyle = ink(C.cream); D.poly(g, [[-1.95, 2.6], [1.95, 2.6], [1.7, 3.35], [-1.7, 3.35]]); g.fillStyle = ink(C.teal); for (let k = 0; k < 5; k++) D.poly(g, [[-1.95 + k * 0.78, 2.6], [-1.56 + k * 0.78, 2.6], [-1.36 + k * 0.68, 3.35], [-1.7 + k * 0.68, 3.35]]);
    for (let k = 0; k < 5; k++) { g.fillStyle = ink(k % 2 ? C.teal : C.cream); D.ell(g, -1.56 + k * 0.78, 2.6, 0.39, 0.22); }
    g.fillStyle = ink('#e88f3a'); D.ell(g, -1.0, 1.28, 0.24, 0.2); g.fillStyle = ink(C.lilac); D.ell(g, -0.4, 1.28, 0.2, 0.18); g.fillStyle = ink(C.red); D.ell(g, 0.2, 1.3, 0.22, 0.22); g.fillStyle = ink(C.crystal); D.rect(g, 0.62, 1.1, 0.22, 0.45, 0.08); D.rect(g, 1.0, 1.1, 0.2, 0.38, 0.08);
    g.fillStyle = ink('#8a5e34', 'print'); D.rect(g, -1.7, 0.55, 3.4, 0.06); }, { w: 4.2, h: 3.5, name: 'stall' }),
  cat: () => P2.drawnPiece((g, ink) => { const s = 1.7, coat = '#2e2a36';
    g.fillStyle = ink(coat); P2.fillLimb(g, -0.12 * s, 0.12 * s, -0.5 * s, 0.2 * s, -0.42 * s, 0.7 * s, 0.08 * s, 0.06 * s); D.ell(g, 0, 0.36 * s, 0.27 * s, 0.36 * s);
    D.poly(g, [[-0.12 * s, 0.94 * s], [-0.1 * s, 1.17 * s], [0.02 * s, 1.02 * s]]); D.poly(g, [[0.1 * s, 1.02 * s], [0.21 * s, 1.17 * s], [0.25 * s, 0.94 * s]]); D.ell(g, 0.06 * s, 0.86 * s, 0.22 * s, 0.19 * s);
    g.fillStyle = ink('#4a4458'); D.ell(g, 0.1 * s, 0.4 * s, 0.1 * s, 0.18 * s);
    g.fillStyle = ink('#f2c94a', 'print'); D.ell(g, -0.02 * s, 0.88 * s, 0.045 * s, 0.035 * s); D.ell(g, 0.14 * s, 0.88 * s, 0.045 * s, 0.035 * s);
    g.fillStyle = ink(C.red, 'print'); D.rect(g, -0.1 * s, 0.7 * s, 0.32 * s, 0.05 * s, 0.02 * s); }, { w: 1.3 * 1.7, h: 1.2 * 1.7, name: 'cat' }),
  rabbit: () => P2.drawnPiece((g, ink) => { const s = 1.5, coat = '#d9c7a8';
    g.fillStyle = ink(coat); D.ell(g, -0.1 * s, 0.32 * s, 0.38 * s, 0.3 * s); D.ell(g, 0.3 * s, 0.62 * s, 0.2 * s, 0.18 * s); D.ell(g, 0.22 * s, 0.95 * s, 0.06 * s, 0.24 * s, 0.2); D.ell(g, 0.34 * s, 0.93 * s, 0.06 * s, 0.22 * s, -0.15);
    g.fillStyle = ink(C.cream); D.ell(g, -0.48 * s, 0.38 * s, 0.1 * s, 0.1 * s); D.ell(g, 0.12 * s, 0.05 * s, 0.16 * s, 0.06 * s);
    g.fillStyle = ink('#e3a8a8', 'print'); D.ell(g, 0.23 * s, 0.97 * s, 0.025 * s, 0.14 * s, 0.2); g.fillStyle = ink('#2a1608', 'print'); D.ell(g, 0.38 * s, 0.66 * s, 0.03 * s, 0.035 * s); }, { w: 1.2 * 1.5, h: 1.25 * 1.5, name: 'rabbit' }),
  hedgehog: () => P2.drawnPiece((g, ink) => { const s = 1.4;
    g.fillStyle = ink('#6a4a34'); D.ell(g, -0.05 * s, 0.3 * s, 0.45 * s, 0.3 * s); g.fillStyle = ink('#d9b88c'); D.ell(g, 0.38 * s, 0.2 * s, 0.17 * s, 0.13 * s); D.poly(g, [[0.45 * s, 0.25 * s], [0.66 * s, 0.14 * s], [0.45 * s, 0.1 * s]]);
    g.fillStyle = ink('#4a3022', 'print'); for (let k = 0; k < 7; k++) D.poly(g, [[(-0.4 + k * 0.1) * s, 0.25 * s], [(-0.32 + k * 0.1) * s, 0.25 * s], [(-0.38 + k * 0.1) * s, 0.5 * s]]); D.ell(g, 0.65 * s, 0.14 * s, 0.03 * s, 0.03 * s); D.ell(g, 0.42 * s, 0.24 * s, 0.025 * s, 0.03 * s); }, { w: 1.3 * 1.4, h: 0.7 * 1.4, name: 'hedgehog' }),
  owl: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#6e4a32'); D.rect(g, -0.45, 0, 0.9, 1.1, 0.1); g.fillStyle = ink('#a8784a', 'print'); D.ell(g, 0, 1.08, 0.42, 0.08);
    g.fillStyle = ink('#9a7a5a'); D.ell(g, 0, 1.55, 0.36, 0.45); D.poly(g, [[-0.3, 1.9], [-0.22, 2.12], [-0.08, 1.95]]); D.poly(g, [[0.3, 1.9], [0.22, 2.12], [0.08, 1.95]]);
    g.fillStyle = ink(C.cream); D.ell(g, -0.14, 1.75, 0.13, 0.13); D.ell(g, 0.14, 1.75, 0.13, 0.13); D.ell(g, 0, 1.4, 0.2, 0.22);
    g.fillStyle = ink('#2a1608', 'print'); D.ell(g, -0.14, 1.75, 0.06, 0.06); D.ell(g, 0.14, 1.75, 0.06, 0.06); g.fillStyle = ink(C.gold, 'print'); D.poly(g, [[-0.05, 1.66], [0.05, 1.66], [0, 1.55]]); }, { w: 1.0, h: 2.2, name: 'owl' }),
  hill: (k, col) => [P2.roughen((() => { const w = 14 - k * 2, h = 9 - k * 2, p = [[w / 2, 0]]; for (let i = 1; i < 28; i++) { const t = i / 28, x = w / 2 - t * w, q = Math.min(1, Math.abs(x / (w / 2) - 0.12)); p.push([x, h * (1 - Math.pow(q, 1.6)) * (0.95 + 0.05 * Math.sin(t * 9))]); } p.push([-w / 2, 0]); return p; })(), rnd),
    (P) => { const { box, r } = P, c = S(col, -0.16 + k * 0.12); sheet(P, c, 0.08);
      P.layer(P2.shape.mound(r, { w: box.w * 0.7, h: box.h * 0.35, lobes: 5, depth: 0.2 }).map(([x, y]) => [x - box.w * 0.1, y + box.h * 0.45]), M(c, C.cream, 0.18), { lip: 0.8 });
      P.draw((g) => { for (let i = 0; i < 4; i++) { const x = box.x0 + box.w * (0.25 + r() * 0.5), y = box.h * (0.2 + r() * 0.3), t = box.h * 0.18; g.fillStyle = P2.rgba(S(c, -0.25), 0.8); D.poly(g, [[x - t * 0.3, y], [x + t * 0.3, y], [x, y + t]]); } });
      P.innerShade(S(c, -0.6), { alpha: 0.3, blurPx: 12 }); }],
};
// the layered bush: a darker body card and a lighter inner card with lilac sprigs
function bush(x, z, { scale = 1, yaw = 0 } = {}) {
  const w = between(5, 7), col = rnd() < 0.5 ? '#3f7a64' : '#5d8a52', inner = M(col, '#e6dcae', 0.45);
  const node = layeredCard([
    { pts: mound(w, w * 0.45, 6, 0.2), paint: (P) => { sheet(P, S(col, -0.1), 0.12); P.innerShade(S(col, -0.6), { alpha: 0.3, blurPx: 10 }); } },
    { pts: mound(w * 0.74, w * 0.32, 5, 0.15), z: 0.4, paint: (P) => { const { box, r } = P; sheet(P, inner, 0.1);
      P.layer((g) => { for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4 - 0.5, len = box.h * 0.6, a = -u * 1.1, x = u * box.w * 0.2; P2.fillLimb(g, x, 0, x - Math.sin(a) * len * 0.5, len * 0.5, x - Math.sin(a) * len, len, box.w * 0.02, box.w * 0.01);
        g.fillStyle = i % 2 ? C.lilac : C.cream; for (let k = 0; k < 4; k++) D.ell(g, x - Math.sin(a) * len * (0.6 + k * 0.12) + (r() - 0.5) * 0.2, len * (0.6 + k * 0.12), box.w * 0.035, box.w * 0.035); g.fillStyle = S(col, -0.3); } }, S(col, -0.3), { lip: 0.6, depth: 0.7 });
      P.innerShade(S(col, -0.6), { alpha: 0.25, blurPx: 8 }); } },
  ], H.cardOpts(x, z, scale, null, RES));
  return popup(null, null, { node, height: w * 0.45, x, z, yaw, scale, sway: 0.5 });
}

// ---- the hero: the rigged apprentice model (one optimised GLB: idle, walk and victory clips) --------------------------
// walk is driven by the distance walked (no foot sliding), blended with idle by the gait; victory plays once on a find
const HERO_GLB = await (async () => {     // hero.glb next to the page; where .glb isn't served, the same bytes from hero-glb.js
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  try { return await L.loadAsync('./hero.glb'); } catch {
    const { default: b64 } = await import('./hero-glb.js'), bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return await L.parseAsync(bin.buffer, './');
  }
})();
const HERO_H = 3.6;                                    // height in world units before the popup's scale (x1.25)
const heroModel = () => {
  const g = new H.THREE.Group(), model = HERO_GLB.scene;
  model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
    const m = o.material; m.metalness = 0; m.roughness = 1; m.envMapIntensity = 0; m.emissive = new H.THREE.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.28; m.needsUpdate = true; } });
  model.updateMatrixWorld(true);
  const box = new H.THREE.Box3().setFromObject(model, true), k = HERO_H / (box.max.y - box.min.y);
  model.scale.multiplyScalar(k); model.position.y = -box.min.y * k; g.add(model);
  const mixer = new H.THREE.AnimationMixer(model), clip = (n) => HERO_GLB.animations.find((c) => c.name === n);
  const walk = mixer.clipAction(clip('walk')), idle = mixer.clipAction(clip('idle')), win = mixer.clipAction(clip('victory'));
  walk.timeScale = 0; for (const a of [walk, idle]) { a.play(); }
  win.setLoop(H.THREE.LoopOnce, 1); win.clampWhenFinished = true;
  const CYCLE = 4.2;                                    // world units walked per walk-clip cycle (two steps)
  let gaitNow = 0, winT = 0;
  g.userData.stride = (walked, gait) => { gaitNow = gait; walk.time = ((walked / CYCLE) % 1 + 1) % 1 * walk.getClip().duration; };
  g.userData.update = (dt) => {
    if (winT > 0) winT -= dt;
    const w = winT > 0 ? Math.min(1, winT / 0.3, (2.1 - winT) / 0.2) : 0;
    walk.setEffectiveWeight(gaitNow * (1 - w)); idle.setEffectiveWeight((1 - gaitNow) * (1 - w)); win.setEffectiveWeight(w);
    mixer.update(dt);
  };
  g.userData.cheer = () => { win.reset(); win.play(); winT = 2.1; };
  return g;
};

// ---- placement ----------------------------------------------------------------------------------------------------
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const onLane = LVMOD ? LVMOD.onPath : (x, z, m = 0) => LANE.dist(x, z) < 1.9 + m || SIDE.dist(x, z) < 1.6 + m || Math.hypot(x - GREEN.x, (z - GREEN.z) / 0.82) < GREEN.r + 0.6 + m;
const free = (x, z, m = 0) => !onLane(x, z, m) && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);
const BEHAVIOUR = { cat: 'pet', rabbit: 'shy', hedgehog: 'graze' };
const ORDER = ['bush', 'bells', 'fern', 'rock', 'runestone', 'crystal', 'fence', 'barrel', 'crate', 'pumpkin', 'toadstool', 'glowcaps', 'cauldron', 'cat', 'rabbit', 'hedgehog'];
const GLOWS = new Set(['crystal', 'glowcaps', 'runestone', 'lantern']);
function place(kind, x, z, o = {}) {
  if (kind === 'bush') return bush(x, z, o);
  const [pts, paint] = K[kind]();
  const h = popup(pts, paint, { x, z, sway: ['bells', 'fern'].includes(kind) ? 0.6 : 0, ...o });
  if (GLOWS.has(kind)) H.glowing(h.group);
  if (BEHAVIOUR[kind]) LIFE.creatures.push([h, BEHAVIOUR[kind]]);
  if (kind === 'bells') LIFE.flowers.push([x, z]);
  return h;
}
function group(x, z, kinds, size = 1, ok = free) {
  const rank = (k) => { const i = ORDER.indexOf(k); return i < 0 ? ORDER.length : i; };
  kinds = kinds.slice().sort((a, b) => rank(a) - rank(b));
  clusterLayout(x, z, { n: kinds.length, size: size * 5.5, seed: Math.round(x * 13 + z * 7) & 1023 }).forEach((c, i) => {
    if (!ok(c.x, c.z, 0.2)) return;
    place(kinds[i], c.x, c.z, { yaw: c.yaw, scale: c.scale * size });
  });
}

const CTX = { H, P2, D, S, M, C, K, LIFE, BEHAVIOUR, GLOWS, ORDER, popup, place, group, bush, mark, free, onLane, sheet, windows, door, roofPrint, frontPrint, gablePrint,
  crownTree, spireTree, mound, makeCard, boxFold, prismFold, layeredCard, walk: H.walk, rnd: () => rnd(), between: (a, b) => between(a, b), setRes: (r) => { RES = r; } };
if (flags.TEST) {
  { const doll = heroModel(); H.setHero(popup(null, null, { node: doll, height: 3.1, x: 2, z: -4, sway: 0.2, scale: 1.25 }), { stride: doll.userData.stride }); H.onStep((t, dt) => doll.userData.update(Math.max(0, dt))); }
  popup(...K.tree(), { x: -3, z: -8, cross: true, sway: 0.8 }); bush(6.5, -6); place('crystal', -1, -2.5); place('toadstool', 4.5, -2);
  cottage(9, -11, -0.3, { w: 4.8, d: 3.8, wallH: 3.4, roofH: 2.6, roof: C.plum, seed: 79 });
} else if (LVMOD) { LVMOD.build(CTX); commonWorld(LVMOD.fill(CTX)); } else { buildWorld(); commonWorld(fill1()); }

function buildWorld() {
  // landmarks, by hand
  tower(-15.5, -21.5); mark(-15.5, -21.5, 4.5);
  toadstoolHouse(18.5, -18); mark(18.5, -18, 3.4);
  const homes = [[11.5, -2.5, -0.35, { w: 5.2, d: 4.2, wallH: 3.6, roofH: 2.8, roof: C.plum, seed: 71 }], [-7.5, -3.5, 0.35, { w: 4.6, d: 3.8, wallH: 3.2, roofH: 2.6, roof: C.teal, seed: 73, wins: 1 }],
    [-11, -12.5, 0.25, { w: 5, d: 4, wallH: 3.4, roofH: 2.8, roof: C.slate, seed: 75 }], [6, -17.5, -0.15, { w: 4.6, d: 3.8, wallH: 3.3, roofH: 2.7, roof: C.rose, seed: 77 }]];
  for (const [x, z, yaw, o] of homes) { cottage(x, z, yaw, o); mark(x, z, Math.max(o.w, o.d) * 0.75); }
  // door scenes (2-3 different pieces each)
  const DOOR = [['barrel', 'pumpkin', 'cat'], ['bells', 'crate'], ['cauldron', 'glowcaps'], ['bench', 'bells'], ['toadstool', 'barrel']];
  homes.forEach(([x, z, yaw, o], i) => { const u = (i % 2 ? -1 : 1) * (o.w / 2 + 1.4), v = o.d / 2 + 1.2, gx = x + u * Math.cos(yaw) + v * Math.sin(yaw), gz = z - u * Math.sin(yaw) + v * Math.cos(yaw);
    group(gx, gz, DOOR[i], 0.6, (px, pz) => !onLane(px, pz)); mark(gx, gz, 1.8); });
  // the green: crystal well, the market stall, benches, lanterns
  crystalWell(GREEN.x - 1.2, GREEN.z - 1); H.glowing(H.hinges[H.hinges.length - 1].group); H.lamp(GREEN.x - 1.2, 2.5, GREEN.z + 0.5, 1.2, 11); walk.solid(GREEN.x - 1.2, GREEN.z - 1, 1.5); H.spots.green = [GREEN.x, GREEN.z];
  { const h = popup(...K.stall(), { x: GREEN.x + 4.2, z: GREEN.z - 2.2, yaw: -0.35, solid: 0.9 }); mark(GREEN.x + 4.2, GREEN.z - 2.2, 2); }
  popup(...K.bench(), { x: GREEN.x - 4.5, z: GREEN.z + 1.8, yaw: 0.5, solid: 0.5 });
  for (const [x, z] of [[4.6, -7.2], [-4.6, -11.4], [9.4, 1.0], [-2.2, -17], [11, -8.6], [-10.5, -22.5]]) { place('lantern', x, z, { yaw: 0, solid: 0.3 }); H.lamp(x + 0.5, 2.2, z + 0.4, 0.75, 8); mark(x, z, 0.8); }
  // the garden plots: pumpkins and a fence; the crystal glade on the left; standing stones
  for (const [dx, dz] of [[-1.8, -0.6], [0.2, 0.8], [1.9, -0.3], [-0.6, 1.4]]) place('pumpkin', gardens[0][0] + dx, gardens[0][1] + dz, { yaw: (rnd() - 0.5) * 0.4 });
  place('fence', gardens[0][0] + 0.2, gardens[0][1] + 2.6, { yaw: 0.2 }); mark(gardens[0][0], gardens[0][1], 3.8);
  for (const [dx, dz] of [[-1.2, 0.2], [1.2, -0.5]]) place('pumpkin', gardens[1][0] + dx, gardens[1][1] + dz); place('fence', gardens[1][0] - 0.3, gardens[1][1] + 2.2, { yaw: -0.25 }); mark(gardens[1][0], gardens[1][1], 3.2);
  for (const [x, z, s] of [[-19, -6, 1.3], [-17.2, -4.2, 0.9], [-20.4, -3.6, 0.8], [-16.4, -7.4, 0.75]]) { place('crystal', x, z, { scale: s, solid: 0.4 }); }
  mark(-18.5, -5.5, 3.2);
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + 0.4, x = 1 + Math.cos(a) * 3.4, z = -26 + Math.sin(a) * 2.4; if (free(x, z)) place('runestone', x, z, { yaw: -a * 0.2, solid: 0.5 }); } mark(1, -26, 4.5);
  { place('owl', -17, -16, { solid: 0.4 }); mark(-17, -16, 1); }
  { place('sign', 12.4, 6.4, { yaw: -0.35, solid: 0.3 }); mark(12.4, 6.4, 1.2); }
  place('cat', GREEN.x - 4.3, GREEN.z + 1.9);   // on the bench's foot: she wanders off when he comes near
  // nested hills at the far edge, never walked on
  for (const [hx, hz, col] of [[-30, -36, '#5f7a7a'], [-4, -40, '#6a6488'], [24, -36, '#5f7a6a']]) { for (let k = 0; k < 3; k++) popup(...K.hill(k, col), { x: hx + (k - 1) * 1.2, z: hz + k * 1.4 }); mark(hx, hz + 1.4, 7); }
}

// what fills the gaps between landmarks, per town: groups of dressing, trees, small pieces, the blurred front row
function fill1() { return {
  dress: ['bush', 'bush', 'bells', 'fern', 'rock', 'rock', 'toadstool', 'glowcaps', 'crystal', 'barrel', 'pumpkin', 'rabbit', 'hedgehog', 'runestone', 'crate'],
  cap: { rabbit: 3, hedgehog: 2, runestone: 2, barrel: 3, pumpkin: 3, crate: 2, bells: 6, crystal: 5 },
  small: ['fern', 'toadstool', 'fern', 'rock', 'glowcaps'],
  tree: (t, x, z) => { if (t >= 0.3 && t < 0.5) LIFE.flowers.push([x, z]); return t < 0.3 ? K.spire() : t < 0.5 ? K.blossom() : K.tree(); },
  front: [[-1.05, 5.2, 2.0, 'tree'], [-0.4, 6.7, 1.8, 'bush'], [1.05, 7.2, 2.0, 'blossom'], [0.3, 8.4, 1.5, 'bush']],
}; }
function commonWorld(F) {
  const HERO_AT = LVL.heroAt;
  for (const it of LVL.items) if (!it.hidden) mark(it.at[0], it.at[1], 2.2);
  mark(LVL.npc.at[0], LVL.npc.at[1], 2.2);

  // the hero
  HERO.doll = heroModel(); const doll = HERO.doll, hero = HERO.handle = popup(null, null, { node: doll, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.2, scale: 1.25 });
  H.setHero(hero, { stride: doll.userData.stride });
  H.onStep((t, dt) => doll.userData.update(Math.max(0, dt)));
  mark(HERO_AT[0], HERO_AT[1], 2.4);

  // the fill: a slow noise decides woods (high), groups (middle) and clearings (low)
  rnd = P2.rng(202);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const lush = (x, z) => 0.5 + 0.24 * Math.sin(x * 0.12 + ph[0]) * Math.sin(z * 0.14 + ph[1]) + 0.16 * Math.sin(x * 0.21 + z * 0.15 + ph[2]) + 0.1 * Math.sin(x * 0.05 - z * 0.31 + ph[3]) + (Math.abs(x) > 18 || z < -30 ? 0.12 : 0);
  const trees = [], placed = [];
  const DRESS = F.dress, CAP = F.cap, used = {};
  const kindsFor = (n) => { const out = []; n = Math.min(n, [...new Set(DRESS)].filter((k) => (used[k] || 0) < (CAP[k] ?? Infinity)).length); while (out.length < n) { const k = DRESS[Math.floor(rnd() * DRESS.length)]; if (!out.includes(k) && (used[k] || 0) < (CAP[k] ?? Infinity)) { out.push(k); used[k] = (used[k] || 0) + 1; } } return out; };
  const corridor = (x, z) => z > HERO_AT[1] - 1 && z < HERO_AT[1] + 16 && Math.abs(x - HERO_AT[0]) < 7 + (z - HERO_AT[1]) * 0.35;
  const fillGroups = (see) => { for (let gz = -42; gz <= 18; gz += 3.4) for (let gx = -42; gx <= 42; gx += 3.4) {
    rnd = P2.rng(cellSeed(gx, gz, 19));
    const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
    if (!see(x, z, 0.12, 4) || l < 0.28 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.0)) continue;
    placed.push([x, z]);
    if (l > 0.55 && free(x, z, 1.8) && !corridor(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 4.8)) {
      trees.push([x, z]); const t = rnd();
      popup(...F.tree(t, x, z), { x, z, cross: true, sway: 0.7 });
    } else if (free(x, z, 1.0)) group(x, z, kindsFor(4 + Math.floor(rnd() * 3)), 1.1);
  } };
  fillGroups(H.inFrame);
  const fillSmall = (see, z0 = -32, x0 = 40) => { for (let gz = z0; gz <= 12; gz += 2.1) for (let gx = -x0; gx <= x0; gx += 2.1) {
    rnd = P2.rng(cellSeed(gx, gz, 69));
    const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.6, l = lush(x, z);
    if (!see(x, z, 0.05, 1) || l < 0.3 || !free(x, z, 0.4) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.9)) continue;
    placed.push([x, z]);
    const k = F.small[Math.floor(rnd() * F.small.length)];
    place(k, x, z, { yaw: (rnd() - 0.5) * 0.7, scale: 0.65 + rnd() * 0.25 });
  } };
  fillSmall(H.inFrame);
  // big blurred pieces across the bottom edge
  rnd = P2.rng(303);
  for (const [sx, dz, s, kind] of F.front) {
    const p = H.groundAt(sx, -1); if (!p) continue;
    const x = p.x, z = p.z + dz;
    if (kind === 'bush') bush(x, z, { scale: s }); else popup(...K[kind](), { x, z, cross: true, scale: s, sway: 0.6 });
  }
  const ring = (x, z, m, y) => H.inReach(x, z, 0.02, y) && !H.inFrame(x, z, m, y);
  RES = 0.7; fillGroups(ring); RES = 1;
}

// ---- a living world: fireflies and rising wisps at dusk, blossom petals, chimney smoke, bats, creatures --------------
let life;
if (!flags.TEST) {
  life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 41, wind: [0.9, 0.4] });
  if (LVMOD?.life) LVMOD.life(life, CTX); else {
  life.fallers({ count: 28, cut: 'petal', colors: [C.blossom, '#f6d6de', C.cream], size: [0.16, 0.24], land: 9, fall: [0.5, 0.9] });
  life.flyers({ count: 18, colors: ['#fff2a8', '#ffe07a'], glow: 1, anchors: LIFE.flowers.slice(0, 14), roam: 2.4, height: [0.4, 1.6], day: 0.4, night: 1 });
  life.flyers({ count: 6, colors: [C.lilac, '#f3e6c8'], anchors: LIFE.flowers.slice(0, 6), roam: 1.4, day: 1, night: 0.3 });
  life.puffs({ at: LIFE.chimneys, perEmitter: 2, life: 3.5, rise: 0.45, size: [0.12, 0.24], colors: ['#ece2d6', '#e2d8e6'], day: 1, night: 1 });
  life.flock({ size: 4, height: 3.6, colors: ['#3a2c48', '#4a3a58'], every: 22, day: 0.6, night: 1 });
  life.cloudShadows({ count: 3 });
  }
  for (const [h, behaviour] of LIFE.creatures) life.critter(h.group, { behaviour, hero: H.hero?.group.position, walk: H.walk, roam: 1.2 });
  const NIGHT = { night: 1, dusk: 0.6, golden: 0.1 };
  life.setNight(NIGHT[LVL.mood] ?? 0);
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- the quest: talk to Melvin, find five things, bring them back ---------------------------------------------------
if (!flags.TEST) {
  const glowAll = ([pts, paint], k = '#6a6a6a') => [pts, (P) => { paint(P); P.glow((g) => { g.fillStyle = k; D.poly(g, pts); }); }];
  const star = (g, x, y, r) => { g.beginPath(); for (let q = 0; q < 10; q++) { const a = q / 10 * 6.283 + 0.3, rr = q % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); };
  const ART = {
    crystal: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#e9e2a8'); D.poly(g, [[-0.4, 0], [0.4, 0], [0.32, 1.1], [0, 1.6], [-0.3, 1.05]]); g.fillStyle = ink('#c9c07a'); D.poly(g, [[0, 0], [0.4, 0], [0.32, 1.1], [0, 1.55]]);
      g.fillStyle = ink('#6a5aa0', 'print'); D.ell(g, -0.05, 0.75, 0.16, 0.16); g.fillStyle = ink('#e9e2a8', 'print'); D.ell(g, 0.02, 0.78, 0.13, 0.14); }, { w: 1.0, h: 1.7, name: 'moon crystal' }),
    starcap: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#efe3c6'); D.rect(g, -0.14, 0, 0.28, 0.8, 0.08); g.fillStyle = ink('#4f8fb0'); D.ell(g, 0, 0.85, 0.62, 0.45); D.rect(g, -0.62, 0.72, 1.24, 0.14, 0.06);
      g.fillStyle = ink(C.gold, 'print'); star(g, -0.25, 1.0, 0.12); star(g, 0.2, 1.12, 0.1); star(g, 0.3, 0.86, 0.08); }, { w: 1.4, h: 1.4, name: 'starcap' }),
    pumpkin: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#e0a22a'); D.ell(g, -0.32, 0.42, 0.36, 0.4); D.ell(g, 0.32, 0.42, 0.36, 0.4); g.fillStyle = ink('#f2c24a'); D.ell(g, 0, 0.44, 0.38, 0.43);
      g.fillStyle = ink('#5a7a3a'); D.rect(g, -0.05, 0.78, 0.1, 0.25, 0.03); g.fillStyle = ink('#fff2b8', 'print'); star(g, 0, 0.5, 0.12); }, { w: 1.6, h: 1.1, name: 'golden pumpkin' }),
    feather: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#c9a27a'); D.ell(g, 0.05, 0.9, 0.26, 0.7, -0.15); g.fillStyle = ink('#8a6a4a'); D.rect(g, -0.04, 0, 0.08, 1.5, 0.03);
      g.fillStyle = ink('#f4e7c9', 'print'); for (let k = 0; k < 4; k++) D.ell(g, 0.08, 0.5 + k * 0.25, 0.18, 0.04, -0.3); }, { w: 0.8, h: 1.7, name: 'feather' }),
    fruit: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#5a3a24'); D.rect(g, -0.05, 0, 0.1, 1.4, 0.03); D.rect(g, -0.05, 1.3, 0.5, 0.08, 0.03); D.rect(g, 0.38, 0.95, 0.04, 0.4);
      g.fillStyle = ink('#ffc65a'); D.ell(g, 0.4, 0.78, 0.26, 0.3); g.fillStyle = ink('#5a7a3a'); D.ell(g, 0.4, 1.06, 0.14, 0.06); g.fillStyle = ink('#fff2b8', 'print'); D.ell(g, 0.32, 0.86, 0.07, 0.1); }, { w: 1.6, h: 1.5, name: 'lantern fruit' }),
    key: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#cfd8ea'); D.rect(g, -0.07, 0, 0.14, 1.0, 0.04); D.rect(g, 0.07, 0.12, 0.22, 0.12, 0.03); D.rect(g, 0.07, 0.34, 0.16, 0.1, 0.03);
      D.ell(g, 0, 1.2, 0.3, 0.3); g.fillStyle = ink('#8a96b8', 'print'); D.ell(g, 0, 1.2, 0.13, 0.13); g.fillStyle = ink('#f2c25a', 'print'); D.ell(g, 0, 1.2, 0.07, 0.07); }, { w: 0.9, h: 1.6, name: 'silver key' }),
    page: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#f4ead2'); D.poly(g, [[-0.5, 0], [0.5, 0.05], [0.55, 1.3], [-0.45, 1.35]]); g.fillStyle = ink('#c9b48e'); D.poly(g, [[0.3, 1.32], [0.55, 1.3], [0.52, 1.05]]);
      g.fillStyle = ink('#7a4a78', 'print'); for (let k = 0; k < 5; k++) D.rect(g, -0.32, 0.3 + k * 0.18, k % 2 ? 0.5 : 0.62, 0.05); g.fillStyle = ink('#f2b64a', 'print'); star(g, 0.25, 0.2, 0.1); }, { w: 1.2, h: 1.45, name: 'spell page' }),
    bell: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#3f6a4a'); D.rect(g, -0.04, 0, 0.08, 1.3, 0.03); D.rect(g, -0.04, 1.22, 0.4, 0.07, 0.03);
      g.fillStyle = ink('#9fd8d2'); D.poly(g, [[0.1, 0.55], [0.56, 0.55], [0.46, 1.0], [0.2, 1.0]]); D.ell(g, 0.33, 1.02, 0.14, 0.1); g.fillStyle = ink('#f2c25a', 'print'); D.ell(g, 0.33, 0.5, 0.07, 0.07); }, { w: 1.3, h: 1.4, name: 'sleepy bell' }),
    ...(LVMOD?.art ? LVMOD.art({ ...CTX, star }) : {}),
    wizard: () => P2.drawnPiece((g, ink) => {
      g.fillStyle = ink('#7a5236'); D.rect(g, 0.95, 0, 0.1, 3.6, 0.04); g.fillStyle = ink(C.crystal); D.poly(g, [[0.84, 3.6], [1.16, 3.6], [1.1, 3.9], [1.0, 4.05], [0.9, 3.9]]);
      g.fillStyle = ink('#4a3a7a'); D.poly(g, [[-0.85, 0], [0.85, 0], [0.45, 2.55], [-0.45, 2.55]]);
      g.fillStyle = ink(C.gold); D.rect(g, -0.85, 0, 1.7, 0.14, 0.04);
      g.fillStyle = ink('#3e3068'); D.poly(g, [[0.3, 2.35], [0.6, 2.4], [1.0, 1.55], [0.72, 1.42]]);
      g.fillStyle = ink('#f1d9b8'); D.ell(g, 0.95, 1.5, 0.13, 0.11); D.ell(g, 0, 2.78, 0.34, 0.34);
      g.fillStyle = ink('#f4efe6'); D.poly(g, [[-0.36, 2.72], [0.36, 2.72], [0.14, 1.65], [0, 1.4], [-0.14, 1.65]]);
      g.fillStyle = ink('#2f3a72'); D.ell(g, 0, 3.04, 0.66, 0.11); D.poly(g, [[-0.42, 3.04], [0.42, 3.04], [0.16, 3.85], [0.5, 4.3], [0, 3.98]]);
      g.fillStyle = ink('#2a1608', 'print'); D.ell(g, -0.12, 2.86, 0.04, 0.045); D.ell(g, 0.12, 2.86, 0.04, 0.045);
      g.fillStyle = ink('#e39a80', 'print'); D.ell(g, 0, 2.72, 0.06, 0.05);
      g.fillStyle = ink(C.gold, 'print'); star(g, 0, 3.4, 0.1); star(g, -0.3, 1.0, 0.09); star(g, 0.25, 0.55, 0.08); D.rect(g, -0.4, 3.1, 0.8, 0.07);
    }, { w: 2.6, h: 4.5, name: 'wizard' }),
  };
  const ITEMS = LVL.items, NPC = LVL.npc, WIZARD_AT = NPC.at;
  const wiz = popup(...ART[NPC.art](), { x: WIZARD_AT[0], z: WIZARD_AT[1], yaw: NPC.yaw ?? 0.3, solid: 0.7, sway: 0.25, scale: NPC.scale ?? 1.35 }); H.glowing(wiz.group);
  H.lamp(WIZARD_AT[0] + 0.8, 3.6, WIZARD_AT[1] + 0.6, 0.9, 9);
  for (const it of ITEMS) { it.h = popup(...glowAll(ART[it.id](), '#ffffff'), { x: it.at[0], z: it.at[1], yaw: (rnd() - 0.5) * 0.4, sway: 0.9, scale: 1.7 }); H.glowing(it.h.group); }
  // beacons: a soft light column, a halo, a pool of light on the ground and rising sparks, so every item reads from afar
  const THREE = H.THREE, tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const radial = tex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  const beam = tex(64, 256, (g, w, h) => { for (let y = 0; y < h; y++) { const a = Math.pow(y / h, 1.6); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, y, w, 1); } });
  const mat = (map, col, opacity) => new THREE.SpriteMaterial({ map, color: new THREE.Color(col), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const beacons = ITEMS.map((it, i) => {
    const root = new THREE.Group(); root.position.set(it.at[0], 0, it.at[1]); H.scene.add(root);
    const col = M(it.col, '#fff4c8', 0.35);
    const column = new THREE.Sprite(mat(beam, col, 0.55)); column.center.set(0.5, 0); column.scale.set(2.0, 12, 1); root.add(column);
    const halo = new THREE.Sprite(mat(radial, col, 0.7)); halo.position.y = 1.4; root.add(halo);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: radial, color: new THREE.Color(col), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.04; root.add(pool);
    const sparks = Array.from({ length: 7 }, (_, k) => { const sp = new THREE.Sprite(mat(radial, '#fff6d0', 0.9)); sp.userData.ph = k / 7; root.add(sp); return sp; });
    let fade = 1, going = false;
    it.beacon = { out: () => { going = true; } };
    let vis = it.hidden ? 0 : 1;
    return (t, dt) => {
      if (going) { fade -= dt / 0.7; if (fade <= 0) { H.scene.remove(root); return false; } }
      vis += ((it.hidden && H.isOpen ? 0 : 1) - vis) * Math.min(1, dt * 3); root.visible = vis > 0.02;
      const p = (0.78 + 0.22 * Math.sin(t * 2.6 + i * 1.3)) * vis;
      column.material.opacity = 0.8 * p * fade; halo.material.opacity = 0.75 * p * fade; pool.material.opacity = 0.55 * p * fade;
      halo.scale.setScalar(3.4 * (0.9 + 0.1 * p));
      for (const sp of sparks) { const u = (t * 0.32 + sp.userData.ph) % 1, a = sp.userData.ph * 6.283 + t * 0.8;
        sp.position.set(Math.cos(a) * 0.9, 0.3 + u * 4.2, Math.sin(a) * 0.9); sp.scale.setScalar(0.32 * (1 - u * 0.6)); sp.material.opacity = 0.95 * Math.sin(u * Math.PI) * fade; }
      return true;
    };
  });
  let live = beacons.slice();
  // the folded book: the hero, Melvin and the open quest items stay standing; the hidden items rise only while it is
  // folded; houses lie flat, so nothing blocks him until the book opens again (then he is nudged out of any house)
  H.foldRule = (h, open) => {
    if (h === HERO.handle || h === wiz) return true;
    const it = ITEMS.find((i) => i.h === h); if (!it) return null;
    return !it.taken && (!it.hidden || !open);
  };
  let stash = null;
  H.onBook((open) => {
    if (!open && !stash) { stash = H.walk.solids.splice(0); }
    else if (open && stash) {
      H.walk.solids.push(...stash); stash = null;
      // if a house rose round him, step him to the nearest free spot (spiralling out from where he stands)
      const hp = H.heroPos;
      if (H.walk.why(hp.x, hp.z)) {
        let best = null;
        for (let r = 0.5; r < 8 && !best; r += 0.35) for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, x = hp.x + Math.cos(a) * r, z = hp.z + Math.sin(a) * r;
          if (!H.walk.why(x, z)) { best = [x, z]; break; } }
        if (best) { hp.x = best[0]; hp.z = best[1]; }
      }
    }
    const b = document.getElementById('bookBtn'); if (b) b.querySelector('span').textContent = open ? 'Fold the book' : 'Unfold the book'; nudgeBook?.();
  });
  document.getElementById('bookBtn')?.addEventListener('click', (e) => { e.currentTarget.classList.remove('fresh'); H.toggleBook(); });
  if (matchMedia('(pointer: coarse)').matches) H.tapToFold = false;   // on phones only the button folds the book: stray taps did
  H.onStep((t, dt) => { live = live.filter((f) => f(t, Math.max(0, dt))); });
  const fx = life.bursts({ capacity: 200, cut: 'confetti', colors: [C.gold, C.lilac, C.cream, C.crystal, C.blossom], glow: 1 });

  // the paper UI: quest card, dialogue, toast, touch stick
  const $ = (id) => document.getElementById(id);
  const ui = { list: $('qlist'), goal: $('qgoal'), dlg: $('dlg'), text: $('dlgText'), btn: $('dlgBtn'), toast: $('toast') };
  const state = { met: false, done: false, near: false, dismissed: false, fireworks: 0, t: 0 };
  const got = () => ITEMS.filter((i) => i.taken).length;
  // the fold button pulses while the book is open and everything still to find is hidden under the houses
  nudgeBook = () => { const left = ITEMS.filter((i) => !i.taken); document.getElementById('bookBtn')?.classList.toggle('nudge', state.met && H.isOpen !== false && left.length > 0 && left.every((i) => i.hidden)); };
  const renderList = () => { nudgeBook();
    ui.list.innerHTML = ITEMS.map((i) => `<li class="${i.taken ? 'got' : ''}"><i style="--c:${i.col}"></i>${i.name}</li>`).join('');
    ui.goal.textContent = state.done ? NPC.goal : !state.met ? NPC.where : got() === ITEMS.length ? NPC.back : `${got()} of ${ITEMS.length} found`;
  };
  let toastT = 0;
  const toast = (msg) => { if (!ui.toast) return; ui.toast.textContent = msg; ui.toast.classList.add('on'); toastT = 2.6; };
  const say = (html, btn, act) => { ui.text.innerHTML = html; ui.btn.textContent = btn; ui.btn.onclick = act; ui.dlg.hidden = false; };
  const close = () => { ui.dlg.hidden = true; state.dismissed = true; };
  const talk = () => {
    if (state.done) return LEVEL < 3 ? say(NPC.done, `Chapter ${['I', 'II', 'III'][LEVEL]} →`, () => goLevel(LEVEL + 1)) : say(NPC.done, 'Play again', () => goLevel(1));
    if (!state.met) { state.met = true; renderList(); return say(NPC.intro, 'On my way!', close); }
    if (got() < ITEMS.length) { const left = ITEMS.filter((i) => !i.taken); return say(`${left.length} to go. ` + left.slice(0, 2).map((i) => `<b>${i.name}</b>: ${i.hint}`).join('; ') + (left.length > 2 ? '; more after that.' : '.'), 'Got it', close); }
    state.done = true; renderList();
    say(NPC.finish, 'Hooray!', close);
    state.fireworks = 7; HERO.doll?.userData.cheer();
    if (LVMOD?.finale) LVMOD.finale({ ...CTX, life, fx }); else { H.mixMood('dusk'); life.setNight(0.6); }
  };
  document.title = `${LVL.town} — ${LVL.chapter}`; $('town').textContent = LVL.town; $('dlgName').textContent = NPC.name;
  $('chapters').innerHTML = ['Sunset', 'Dusk', 'Night'].map((n, i) => `<button data-l="${i + 1}" title="Chapter ${['I', 'II', 'III'][i]} · ${n}" ${i + 1 === LEVEL ? 'aria-pressed="true"' : ''} ${i + 1 > UNLOCKED ? 'disabled title="Locked"' : ''}>${['I', 'II', 'III'][i]}<span class="nm"> · ${n}</span></button>`).join('');
  for (const b of $('chapters').querySelectorAll('button')) b.addEventListener('click', () => { if (+b.dataset.l !== LEVEL) goLevel(+b.dataset.l); });
  ui.btn.onclick = close; renderList(); $('quest').hidden = false; if (innerWidth > 900 && !matchMedia('(pointer: coarse)').matches) $('quest').open = true;

  H.onStep((t, dt) => {
    const hp = H.hero?.group.position; if (!hp || dt <= 0) return;
    for (const it of ITEMS) if (!it.taken && (!it.hidden || !H.isOpen) && Math.hypot(hp.x - it.at[0], hp.z - it.at[1]) < 1.8) {
      it.taken = true; H.fold(it.h, false); HERO.doll?.userData.cheer(); it.beacon?.out(); fx.spawn([it.at[0], 1.4, it.at[1]], { count: 26 });
      toast(`${it.name}! (${got()}/${ITEMS.length})`); renderList();
    }
    const dw = Math.hypot(hp.x - WIZARD_AT[0], hp.z - WIZARD_AT[1]);
    if (dw < 3.4 && !state.near) { state.near = true; state.dismissed = false; talk(); }
    if (dw > 4.6 && state.near) { state.near = false; ui.dlg.hidden = true; }
    if (toastT > 0 && (toastT -= dt) <= 0) ui.toast?.classList.remove('on');
    if (state.fireworks > 0) { state.t += dt; if (state.t > 0.45) { state.t = 0; state.fireworks -= 0.45;
      fx.spawn([NPC.sparks[0] + (rnd() - 0.5) * 6, NPC.sparks[1] + rnd() * 4, NPC.sparks[2] + (rnd() - 0.5) * 4], { count: 40, speed: 1.4 });
      if (state.fireworks <= 0) setTimeout(() => { state.near && talk(); }, 400); } }
  });

  // touch: a paper stick in the corner steers him like the keys
  const stick = $('stick'), knob = stick?.firstElementChild;
  if (stick && matchMedia('(pointer: coarse)').matches) {
    stick.hidden = false; let id = null;
    const move = (e) => { const r = stick.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.min(1, Math.hypot(dx, dy) / (r.width / 2));
      const a = Math.atan2(dy, dx); knob.style.transform = `translate(${Math.cos(a) * m * 33}px, ${Math.sin(a) * m * 33}px)`;
      window.__papercraft?.steer(m > 0.2 ? Math.cos(a) : 0, m > 0.2 ? Math.sin(a) : 0); };
    stick.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; stick.setPointerCapture(id); move(e); e.stopPropagation(); });
    // iOS: stop the page from scrolling, bouncing or swiping back while a finger is on the scene or the stick
    for (const ev of ['touchstart', 'touchmove']) stick.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('#dlg, #quest')) e.preventDefault(); }, { passive: false });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
    const end = () => { id = null; knob.style.transform = ''; window.__papercraft?.steer(null); };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end); stick.addEventListener('lostpointercapture', end);
  }
}

H.start();
window.__H = H;
{ // the loading card: once the town is built it offers Play; pressing it unfolds the book in front of the player
  const card = document.getElementById('loading'), play = document.getElementById('playBtn');
  if (!card || !play || new URLSearchParams(location.search).has('capture')) card?.remove();
  else {
    document.getElementById('ldWait')?.remove(); play.hidden = false; play.focus();
    const go = () => { card.classList.add('out'); window.__papercraft?.restart(); setTimeout(() => card.remove(), 600); };
    play.addEventListener('click', go, { once: true });
  }
}
