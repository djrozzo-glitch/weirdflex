// Chapter II — Lanternmere: a canal town at dusk whose lanterns have gone out.
//
// PAPER SPEC
// BRIEF    a second town for the same apprentice; dusk; canals, bridges, tall narrow gabled houses, a windmill
// SUBJECT  three quarters cut apart by a canal and its branch, joined by three lantern bridges; the mill is the landmark
// PALETTE  quay stone #c8b9a2 / #b9aa94; water teal #4f7f8c / deep #3a6573; houses brick #9a4a3a, ochre #c99a4a,
//          teal #3f7d80, navy #3d4f7a, rose #b06a6a with cream trims #f4ead6; roofs slate #4a4a58; mill green #56685c;
//          accents lantern gold #f2b64a, tulip red #d4483a / pink #e98aa0 / yellow #f2c84a; ink #2e1f2a
// LIGHT    dusk mood; windows and bridge lanterns glow; lamp pools at the bridges and the mill
// GROUND   quay paving (printed setts), the canal printed as water with a stone lip, bridge decks printed over it
// LIFE     fireflies over the water, willow leaves, gulls, ducks, a cat; the mill sails turn
// TYPES    box folds (canal houses), prism fold (mill) + a spinning sail card, crosses (willows, poplars),
//          drawn cards (boats, tulips, bikes, posts, props), printed water and bridge decks
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

const D = P2.draw2, S = P2.shade, M = P2.mix;
const L = {
  quay: '#c8b9a2', quayB: '#b9aa94', sett: '#a8987f', water: '#4f7f8c', deep: '#3a6573', lip: '#d9cdb6',
  brick: '#9a4a3a', ochre: '#c99a4a', teal: '#3f7d80', navy: '#3d4f7a', rose: '#b06a6a', trim: '#f4ead6',
  roof: '#4a4a58', mill: '#56685c', thatch: '#7a6650', gold: '#f2b64a', red: '#d4483a', pink: '#e98aa0', yellow: '#f2c84a',
  leaf: '#4f7f5a', willow: '#7f9a52', wood: '#6a4a32', ink: '#2e1f2a',
};
const CANAL = P2.pathLine([[-46, 10], [-28, 6], [-16, 1], [-6, -3], [4, -6.5], [14, -6], [24, -10], [46, -16]]);
const BRANCH = P2.pathLine([[4, -6.5], [3, -12], [5, -18], [3, -26], [4, -42]]);
const CW = 2.4, BW = 2.0;                       // half widths of the canal and its branch
const BRIDGES = [                               // centre, axis (across the water), length, width
  { x: -11, z: -1, nx: 0.371, nz: 0.928, len: 6.6, w: 2.8 },
  { x: 17, z: -7.2, nx: 0.371, nz: 0.928, len: 6.6, w: 2.8 },
  { x: 4, z: -15, nx: 0.949, nz: 0.316, len: 5.8, w: 2.8 },
];
const onBridge = (x, z, m = 0) => BRIDGES.some((b) => { const u = (x - b.x) * b.nx + (z - b.z) * b.nz, v = -(x - b.x) * b.nz + (z - b.z) * b.nx; return Math.abs(u) < b.len / 2 + m && Math.abs(v) < b.w / 2 + m; });
const onWater = (x, z) => CANAL.dist(x, z) < CW || BRANCH.dist(x, z) < BW;
const MILL = [15, -19];
const HOUSES = [  // x, z, yaw, colour, width, wall height, seed
  [-17, -6.2, 0.38, L.brick, 3.4, 5.0, 201], [-13, -7.8, 0.38, L.navy, 3.0, 5.6, 203], [-9, -9.4, 0.36, L.ochre, 3.4, 4.8, 205],
  [-5, -11.2, 0.32, L.rose, 3.0, 5.4, 207], [9, -12.2, -0.05, L.teal, 3.2, 5.2, 209], [13, -12.0, -0.1, L.brick, 3.0, 4.8, 211],
  [-16, -16, 0.1, L.teal, 3.4, 4.8, 217],
];

const config = {
  town: 'Lanternmere', chapter: 'Chapter II · Dusk', mood: 'dusk', ground: L.quay, heroAt: [-7.5, 3.2],
  view: { pitch: 48, dist: 56, target: [-1, 1.5, -9] }, focus: [-2, 1.2, -6], bounds: { x0: -46, x1: 46, z0: -50, z1: 26 },
  walkArea: { x0: -18, x1: 19, z0: -23, z1: 5 }, camBox: { x0: -5, x1: 4, z0: -13, z1: -5 },
  moods: {},
  items: [
    { id: 'lily', name: 'Moon Lily', at: [-15.4, -2.5], hint: 'by the water past the west bridge', col: '#f4ead6' },
    { id: 'compass', name: 'Copper Compass', at: [10.2, -16.2], hint: 'by the windmill, to the north-east', col: '#d99a5a' },
    { id: 'bottle', name: 'Star in a Bottle', at: [5.6, -2.4], hint: 'on the jetty by the boats', col: '#9fd8d2' },
    { id: 'tulip', name: 'Fire Tulip', at: [-12.5, -13.2], hint: 'in the tulip field, to the north-west', col: '#d4483a' },
    { id: 'lamp', name: "Boatman's Lantern", at: [9.5, -20.2], hint: 'behind the windmill, by the far canal', col: '#f2c84a' },
    { id: 'gear', name: 'Mill Gear', at: MILL, hint: 'under the windmill — fold the book', col: '#c9b48e', hidden: true },
    { id: 'note', name: 'Lock Song', at: [-9, -9.4], hint: 'under the yellow house by the canal — fold the book', col: '#e8d6ff', hidden: true },
  ],
  npc: { at: [-3.2, 0.4], art: 'boatwoman', name: 'Marta the Boatwoman', where: 'Find the boatwoman on the jetty', yaw: 0.2, scale: 1.3, sparks: [MILL[0], 10, MILL[1]],
    intro: "Oh, young wizard! Every lantern in Lanternmere has gone out, and I need seven things to light them again. Five are glowing around town, and three bridges cross the canals. Two are hidden, and you'll only see them if you <b>fold the book</b>.",
    finish: 'You found them all! Look — <i>lights, come home!</i>', done: 'The lanterns are lit and the mill is turning! But the stars above are going out one by one. The astronomer in the town on the cliffs is gathering them. Go and help him.', back: 'All found — back to Marta!', goal: 'Lights back on!' },
};

const onPath = (x, z, m = 0) => CANAL.dist(x, z) < CW + 1.7 + m || BRANCH.dist(x, z) < BW + 1.7 + m || onBridge(x, z, 1.2 + m);

// ---- the printed page: quay paving, the canals with a stone lip, bridge decks, a tulip field --------------------------
function ground({ g, ppu, X, Z, rnd, washes, torn, bandOf, drifts, water }) {
  washes([L.quay, L.quayB, '#c4b29a', L.quay, '#bfb7a6']);
  // the quays: a strip of brick setts either side of the water
  for (const [P, w] of [[CANAL, CW], [BRANCH, BW]]) torn(bandOf(P.pts, w + 1.6), P2.rgba('#d6c8b0', 0.9));
  const sett = (x, z) => { const rx = 0.22 * ppu, rz = 0.12 * ppu; g.fillStyle = rnd() < 0.5 ? P2.rgba(L.sett, 0.55) : P2.rgba('#e9dcc4', 0.6); g.fillRect(X(x) - rx, Z(z) - rz, rx * 2, rz * 2); };
  for (const [P, w] of [[CANAL, CW], [BRANCH, BW]]) for (let i = 0; i < P.pts.length - 1; i++) {
    const [ax, az] = P.pts[i], [bx, bz] = P.pts[i + 1], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let k = 0; k < len * 10; k++) { const t = rnd(), s = (rnd() < 0.5 ? -1 : 1) * (w + 0.2 + rnd() * 1.35); sett(ax + (bx - ax) * t + nx * s, az + (bz - az) * t + nz * s); }
  }
  // the water, with a crisp stone lip (a built canal, not a river bank)
  const opts = { colors: [L.water, L.deep], rim: L.lip, edge: 'cut', marks: 'ripples', markColor: 'rgba(236,240,232,0.55)', density: 0.8 };
  water(bandOf(CANAL.pts, CW), { ...opts, rimPts: bandOf(CANAL.pts, CW + 0.35), deepPts: bandOf(CANAL.pts, CW * 0.45) });
  water(bandOf(BRANCH.pts, BW), { ...opts, rimPts: bandOf(BRANCH.pts, BW + 0.35), deepPts: bandOf(BRANCH.pts, BW * 0.45) });
  // lily pads and lantern reflections printed on the water
  for (let k = 0; k < 70; k++) { const P = rnd() < 0.7 ? CANAL : BRANCH, i = Math.floor(rnd() * (P.pts.length - 1)), t = rnd(), [ax, az] = P.pts[i], [bx, bz] = P.pts[i + 1];
    const x = ax + (bx - ax) * t + (rnd() - 0.5) * 2.6, z = az + (bz - az) * t + (rnd() - 0.5) * 2.6; if (!onWater(x, z)) continue;
    g.fillStyle = rnd() < 0.75 ? P2.rgba('#6f9a5a', 0.85) : P2.rgba(L.gold, 0.5); g.beginPath(); g.ellipse(X(x), Z(z), 0.3 * ppu, 0.2 * ppu, rnd() * 3, 0.3, 6.1); g.lineTo(X(x), Z(z)); g.fill(); }
  // bridge decks: planks across the water, a darker kerb each side
  for (const b of BRIDGES) {
    g.save(); g.translate(X(b.x), Z(b.z)); g.rotate(Math.atan2(b.nz, b.nx));
    const Lp = b.len * ppu, Wp = b.w * ppu;
    g.fillStyle = 'rgba(40,24,14,0.35)'; g.fillRect(-Lp / 2 + 3, -Wp / 2 + 4, Lp, Wp);
    g.fillStyle = '#9a7652'; g.fillRect(-Lp / 2, -Wp / 2, Lp, Wp);
    for (let u = -b.len / 2; u < b.len / 2; u += 0.42) { g.fillStyle = rnd() < 0.5 ? '#b08a62' : '#a07c58'; g.fillRect(u * ppu + 1, -Wp / 2 + 3, 0.36 * ppu, Wp - 6); }
    g.fillStyle = '#5a3e2a'; g.fillRect(-Lp / 2, -Wp / 2, Lp, 0.22 * ppu); g.fillRect(-Lp / 2, Wp / 2 - 0.22 * ppu, Lp, 0.22 * ppu);
    g.restore();
  }
  // the tulip field: striped beds in three colours
  g.save(); g.translate(X(-12.5), Z(-14.5)); g.rotate(0.15);
  ['#d4483a', '#e98aa0', '#f2c84a', '#d4483a', '#b06ad0', '#f2c84a'].forEach((c, i) => {
    g.fillStyle = P2.rgba('#6f8a4a', 0.8); g.fillRect(-4.5 * ppu, (i * 0.9 - 2.7) * ppu, 9 * ppu, 0.62 * ppu);
    g.fillStyle = c; for (let u = -4.3; u < 4.3; u += 0.32) { g.beginPath(); g.arc(u * ppu, (i * 0.9 - 2.4) * ppu, 0.13 * ppu, 0, 7); g.fill(); }
  });
  g.restore();
  // moss and grass in the cracks
  drifts((x, y) => { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#7a8a5a' : '#94a06a', 0.6); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 4 - rnd() * 4); g.stroke(); });
}

// ---- pieces and landmarks -------------------------------------------------------------------------------------------
function build(ctx) {
  const { H, K, popup, place, mark, sheet, windows, door, boxFold, prismFold, LIFE, BEHAVIOUR, GLOWS } = ctx;
  const R = ctx.rnd, between = ctx.between;
  kinds(ctx);
  ctx.walk.block((x, z) => onWater(x, z) && !onBridge(x, z));
  BEHAVIOUR.duck = 'graze';
  for (const k of ['boat', 'bridgelamp']) GLOWS.add(k);

  // a canal house: tall narrow brick front with white-framed lit windows, a bell gable with a hoist beam, a slate roof
  const frontPrint = (col, w, wallH) => (P) => {
    const { box } = P; sheet(P, col, 0.08);
    P.marks('brick', { color: S(col, -0.35), alpha: 0.45, size: 0.09 });
    P.layer((g) => { g.fillStyle = L.trim; g.fillRect(box.x0 - 1, wallH * 0.36, box.w + 2, w * 0.035); g.fillRect(box.x0 - 1, wallH * 0.68, box.w + 2, w * 0.035); g.fillRect(box.x0 - 1, wallH - w * 0.05, box.w + 2, w * 0.05); }, L.trim, { lip: 0.7 });
    const ww = w * 0.2, list = [];
    for (const fy of [0.44, 0.75]) for (const fx of [0.28, 0.72]) list.push([box.x0 + box.w * fx, wallH * fy, ww, wallH * 0.17]);
    list.push([box.x0 + box.w * 0.72, wallH * 0.1, ww, wallH * 0.18]);
    windows(P, list, { frame: L.trim, sill: R() < 0.5 ? L.red : L.pink });
    door(P, box.x0 + box.w * 0.3, w * 0.24, wallH * 0.28, S(col, -0.35));
    P.innerShade(S(col, -0.6), { alpha: 0.25, blurPx: 10 });
  };
  const gablePrint = (col) => (P) => {
    const { box } = P; sheet(P, col, 0.08); P.marks('brick', { color: S(col, -0.35), alpha: 0.45, size: 0.09 });
    P.layer((g) => { g.fillStyle = L.trim; D.rect(g, box.x0 + box.w * 0.47, box.h * 0.55, box.w * 0.06, box.h * 0.35); D.rect(g, box.x0 + box.w * 0.47, box.h * 0.82, box.w * 0.2, box.w * 0.05); }, L.trim, { lip: 0.7 });
    windows(P, [[box.x0 + box.w * 0.5, box.h * 0.16, box.w * 0.2, box.w * 0.2]], { frame: L.trim });
    P.innerShade(S(col, -0.6), { alpha: 0.3, blurPx: 10 });
  };
  const roofPrint = (P) => { sheet(P, L.roof, 0.08); P2.scallopTiles(P, P.box, { color: L.roof, rows: 7 }); P.innerShade(S(L.roof, -0.6), { alpha: 0.3, blurPx: 10 }); };
  for (const [x, z, yaw, col, w, wallH, seed] of HOUSES) {
    const d = 3.4, roofH = w * 0.95;
    const node = boxFold({ w, d, wallH, roofH, overhang: 0.2, paper: H.paper, seed, print: H.cardOpts(x, z), paints: { front: frontPrint(col, w, wallH), gable: gablePrint(col), roof: roofPrint } });
    const h = popup(null, null, { node, height: wallH + roofH, x, z, yaw, solid: Math.max(w, d) * 0.55 });
    H.glowing(h.group); mark(x, z, Math.max(w, d) * 0.75);
  }
  for (const [x, z] of [[-13, -4.6], [11, -9.8], [-5, -8.8]]) H.lamp(x, 2.2, z, 0.8, 9);

  // the windmill: an octagonal tower, a thatched cap, four lattice sails that turn
  {
    const [mx, mz] = MILL, n = 8, Rr = 2.4, h = 6.6;
    const wall = (i) => (P) => { const { box } = P; sheet(P, L.mill, 0.1);
      P.draw((g) => { g.fillStyle = P2.rgba(S(L.mill, -0.35), 0.7); for (let y = 0.4; y < h; y += 0.45) g.fillRect(box.x0, y, box.w, 0.05); });
      P.layer((g) => { g.fillStyle = L.trim; g.fillRect(box.x0 - 1, h * 0.32, box.w + 2, 0.18); }, L.trim, { lip: 0.7 });
      if (i === 0) door(P, box.x0 + box.w / 2, box.w * 0.55, h * 0.26, L.red);
      if (i % 2 === 0) windows(P, [[box.x0 + box.w / 2, h * 0.55, box.w * 0.3, h * 0.12]], { frame: L.trim });
      P.innerShade(S(L.mill, -0.6), { alpha: 0.25, blurPx: 10 }); };
    const cap = (P) => { sheet(P, L.thatch, 0.1); P.marks('dash', { color: S(L.thatch, -0.35), alpha: 0.6, size: 0.12, density: 0.8 }); P.innerShade(S(L.thatch, -0.6), { alpha: 0.3, blurPx: 8 }); };
    const node = prismFold(P2.shape.ngon(n, Rr), { h, roof: 'pyramid', roofH: 2.6, paper: H.paper, seed: 251, print: H.cardOpts(mx, mz), paints: { wall: Array.from({ length: n }, (_, i) => wall(i)), roof: cap } });
    // the sails: one card, four lattice blades round a hub, on an axle in front of the cap
    const SL = 5.2, bw = 1.0, sailPts = P2.fromDrawing((g) => { g.translate(0, SL * 1.1); for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); D.rect(g, -0.12, 0, 0.24, SL); D.rect(g, 0.12, SL * 0.22, bw, SL * 0.78); g.restore(); } D.ell(g, 0, 0, 0.45, 0.45); }, { w: SL * 2.2, h: SL * 2.2, name: 'sails' });
    const sails = makeCard(sailPts.map(([x, y]) => [x, y - SL * 1.1]), { paper: H.paper, thickness: 0.08, edgeWidth: 0.06, back: 'kraft', seed: 253, folds: [],
      paint: (P) => { sheet(P, '#efe4cc', 0.06);
        P.draw((g) => { for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); g.fillStyle = L.wood; D.rect(g, -0.12, 0, 0.24, SL);
          g.fillStyle = P2.rgba(L.wood, 0.85); for (let y = SL * 0.22; y < SL; y += 0.5) D.rect(g, 0.12, y, bw, 0.07); for (const u of [0.45, 0.9]) D.rect(g, 0.12 + u * bw - 0.04, SL * 0.22, 0.07, SL * 0.78); g.restore(); }
          g.fillStyle = L.red; D.ell(g, 0, 0, 0.45, 0.45); g.fillStyle = L.gold; D.ell(g, 0, 0, 0.18, 0.18); }); } });
    const axle = new H.THREE.Group(); axle.position.set(0, h + 0.7, Rr + 0.45); axle.add(sails); node.add(axle);
    const hd = popup(null, null, { node, height: h + 2.6, x: mx, z: mz, yaw: 0.1, solid: Rr * 1.05 });
    H.glowing(hd.group); H.lamp(mx - 1, 2.4, mz + 3, 1.0, 11); mark(mx, mz, 4.4);
    MILLSAILS.speed = 0.45; H.onStep((t, dt) => { axle.rotation.z -= Math.max(0, dt) * MILLSAILS.speed * (H.isOpen ? 1 : 0); });
  }

  // bridges: a lantern at one end of each and bollards at the corners (the deck is printed on the water)
  for (const b of BRIDGES) {
    const tx = -b.nz, tz = b.nx;
    for (const [u, v, kind] of [[b.len / 2 + 0.4, b.w / 2 + 0.5, 'bridgelamp'], [-b.len / 2 - 0.4, -b.w / 2 - 0.5, 'bridgelamp'], [b.len / 2 + 0.3, -b.w / 2 - 0.4, 'post'], [-b.len / 2 - 0.3, b.w / 2 + 0.4, 'post']]) {
      const x = b.x + b.nx * u + tx * v, z = b.z + b.nz * u + tz * v;
      place(kind, x, z); mark(x, z, 0.9);   // no footprint: the quays are narrow
      if (kind === 'bridgelamp' && u > 0) H.lamp(x, 2.4, z, 0.75, 8);
    }
  }
  // boats moored in the water along the south quay, a pier of crates and nets, cheese and bikes on the quays
  for (const [x, z, yaw, s] of [[1.5, -5.4, 0.35, 1.1], [7.5, -6.6, -0.05, 1.0], [-20, 3.2, 0.42, 1.0], [20, -9.6, 0.4, 0.95], [3.6, -22, 1.3, 0.9]]) { const h = place('boat', x, z, { yaw, scale: s, sway: 0.5 }); }
  ctx.group(3.2, -1.6, ['crate', 'barrel', 'cheese'], 0.55, (x, z) => !onWater(x, z));
  for (const [x, z, k, yaw] of [[-6.2, 1.8, 'bike', 0.2], [7.0, 1.6, 'bike', -0.2], [-1.2, 2.6, 'flowerpot', 0], [11, 3.0, 'cheese', 0], [10.6, 0.6, 'stall', -0.1], [-18.2, -2.4, 'bench', 0.35], [15.6, -2.2, 'flowerpot', 0], [-7, -6.8, 'flowerpot', 0.3]]) { place(k, x, z, { yaw }); mark(x, z, 1.0); }
  for (const [x, z] of [[-12.5, -14.5]]) mark(x, z, 5.2);            // the tulip field stays open (printed)
  for (const [x, z] of [[-17, -12.4], [-8, -12.6], [-14.6, -17.8]]) place('tulips', x, z, { yaw: (R() - 0.5) * 0.4 });
  place('duck', -6.5, 3.2); place('duck', 12, 3.5); place('cat', 10.6, 1.4);
  // far edge: the dyke and a row of poplars against it
  for (const [hx, hz, col] of [[-30, -36, '#5f7a6a'], [-4, -40, '#6a6a88'], [24, -36, '#5f7a7a']]) { for (let k = 0; k < 3; k++) popup(...K.hill(k, col), { x: hx + (k - 1) * 1.2, z: hz + k * 1.4 }); mark(hx, hz + 1.4, 7); }
}
const MILLSAILS = { speed: 0.45 };

// the dressing this town is made of
function kinds(ctx) {
  const { K, mound, sheet, crownTree } = ctx;
  const R = ctx.rnd, between = ctx.between;
  K.willow = () => {
    const h = between(7.5, 9), w = h * 0.9;
    const pts = P2.roughen(P2.fromDrawing((g) => { D.rect(g, -w * 0.07, 0, w * 0.14, h * 0.5); D.ell(g, 0, h * 0.72, w / 2, h * 0.28); D.rect(g, -w / 2, h * 0.28, w, h * 0.44, w * 0.2); }, { w: w * 1.05, h: h * 1.02, name: 'willow' }), R);
    return [pts, (P) => { const { box, r } = P; sheet(P, L.willow, 0.12);
      P.layer((g) => { P2.fillLimb(g, 0, -0.1, -0.1, h * 0.3, 0.2, h * 0.6, w * 0.08, w * 0.04); P2.fillLimb(g, 0.1, h * 0.45, w * 0.2, h * 0.6, w * 0.3, h * 0.78, w * 0.04, w * 0.02); P2.fillLimb(g, 0, h * 0.42, -w * 0.2, h * 0.58, -w * 0.32, h * 0.75, w * 0.04, w * 0.02); }, L.wood, { lip: 0.8 });
      P.layer((g) => { for (let k = 0; k < 16; k++) { const x = -w * 0.45 + k * w * 0.06, y0 = h * (0.86 + r() * 0.1) - Math.abs(x) * 0.25, len = h * (0.42 + r() * 0.2);
        g.fillStyle = k % 3 === 0 ? '#a8c46a' : k % 3 === 1 ? '#6f9a4a' : '#8fb05a'; P2.fillLeaf(g, x, y0 - len / 2, len, -Math.PI / 2, 0.16); } }, '#8fb05a', { lip: 0.7, depth: 0.8 });
      P.innerShade(S(L.willow, -0.65), { alpha: 0.3, blurPx: 12 }); }];
  };
  K.poplar = () => { const [pts, paint] = ctx.spireTree(); return [pts, paint]; };
  K.boat = () => { const s = between(1.0, 1.2), hull = R() < 0.5 ? L.teal : L.red; const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(hull); D.poly(g, [[-1.3 * s, 0], [1.3 * s, 0], [1.95 * s, 1.15 * s], [-1.9 * s, 1.15 * s]]);
    g.fillStyle = ink(L.trim); D.rect(g, -1.9 * s, 1.0 * s, 3.85 * s, 0.15 * s);
    g.fillStyle = ink(S(hull, -0.25)); D.poly(g, [[-1.0 * s, 1.15 * s], [0.4 * s, 1.15 * s], [0.3 * s, 1.75 * s], [-0.9 * s, 1.75 * s]]);
    g.fillStyle = ink(L.trim); D.rect(g, -1.1 * s, 1.72 * s, 1.6 * s, 0.12 * s, 0.04 * s);
    g.fillStyle = ink(L.wood); D.rect(g, 1.1 * s, 1.0 * s, 0.08 * s, 1.4 * s); D.rect(g, 1.1 * s, 2.32 * s, 0.4 * s, 0.07 * s);
    g.fillStyle = ink(L.gold); D.rect(g, 1.32 * s, 1.75 * s, 0.32 * s, 0.62 * s, 0.06 * s);
    g.fillStyle = ink(C_GLASS, 'print'); D.rect(g, -0.75 * s, 1.3 * s, 0.35 * s, 0.3 * s, 0.05 * s); D.rect(g, -0.2 * s, 1.3 * s, 0.35 * s, 0.3 * s, 0.05 * s);
    g.fillStyle = ink(L.yellow, 'print'); D.rect(g, -1.2 * s, 0.5 * s, 2.5 * s, 0.08 * s);
  }, { w: 4.4 * s, h: 2.6 * s, name: 'boat' });
    return [pts, (P) => { paint(P); P.glow((g) => { D.rect(g, 1.32 * s, 1.75 * s, 0.32 * s, 0.62 * s, 0.06 * s); D.rect(g, -0.75 * s, 1.3 * s, 0.35 * s, 0.3 * s, 0.05 * s); D.rect(g, -0.2 * s, 1.3 * s, 0.35 * s, 0.3 * s, 0.05 * s); }); }]; };
  K.bridgelamp = () => { const [pts, paint] = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#2e2a2a'); D.rect(g, -0.08, 0, 0.16, 2.9); D.rect(g, -0.22, 0, 0.44, 0.22, 0.05); D.poly(g, [[-0.34, 2.75], [0.34, 2.75], [0, 3.05]]);
    g.fillStyle = ink(C_GLASS); D.rect(g, -0.25, 2.15, 0.5, 0.6, 0.06); g.fillStyle = ink('#2e2a2a', 'print'); D.rect(g, -0.02, 2.15, 0.04, 0.6); }, { w: 0.9, h: 3.2, name: 'bridge lamp' });
    return [pts, (P) => { paint(P); P.glow((g) => D.rect(g, -0.25, 2.15, 0.5, 0.6, 0.06)); }]; };
  K.post = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#3a2e2a'); D.rect(g, -0.16, 0, 0.32, 1.1, 0.06); g.fillStyle = ink(L.trim); D.rect(g, -0.18, 1.0, 0.36, 0.16, 0.06); g.fillStyle = ink(L.red, 'print'); D.rect(g, -0.16, 0.6, 0.32, 0.08); }, { w: 0.5, h: 1.3, name: 'post' });
  K.tulips = () => [mound(between(3.4, 4.4), 1.6, 9, 0.3), (P) => { const { box, r } = P; sheet(P, '#5f8a4a', 0.1);
    P.layer((g) => { for (let k = 0; k < 8; k++) { const x = box.x0 + box.w * (0.08 + k * 0.12), y = box.h * (0.55 + r() * 0.35); g.fillStyle = '#3f6a3a'; D.rect(g, x - 0.04, 0, 0.08, y);
      g.fillStyle = [L.red, L.pink, L.yellow, '#b06ad0'][k % 4]; D.poly(g, [[x - 0.17, y - 0.05], [x + 0.17, y - 0.05], [x + 0.2, y + 0.32], [x + 0.07, y + 0.2], [x, y + 0.34], [x - 0.07, y + 0.2], [x - 0.2, y + 0.32]]); } }, L.red, { lip: 0.7 });
    P.innerShade('#2a3a20', { alpha: 0.3, blurPx: 8 }); }];
  K.flowerpot = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#b0603a'); D.poly(g, [[-0.4, 0], [0.4, 0], [0.5, 0.6], [-0.5, 0.6]]); g.fillStyle = ink('#4f7a44'); D.ell(g, 0, 0.85, 0.55, 0.35);
    g.fillStyle = ink(L.red); for (const [x, y] of [[-0.25, 0.95], [0.15, 1.05], [0.3, 0.8], [-0.05, 0.75]]) D.ell(g, x, y, 0.12, 0.12); }, { w: 1.2, h: 1.3, name: 'flowerpot' });
  K.bike = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#2e2a36'); for (const x of [-0.75, 0.75]) { D.ell(g, x, 0.5, 0.5, 0.5); }
    g.fillStyle = ink(L.quay, 'print'); for (const x of [-0.75, 0.75]) D.ell(g, x, 0.5, 0.38, 0.38);
    g.fillStyle = ink(L.teal); D.poly(g, [[-0.75, 0.5], [-0.1, 0.5], [0.45, 1.05], [0.5, 1.15], [-0.35, 1.05]]); D.rect(g, 0.4, 0.5, 0.08, 0.75); D.rect(g, 0.3, 1.2, 0.4, 0.08); D.rect(g, -0.5, 1.05, 0.35, 0.1, 0.04);
    g.fillStyle = ink('#c99a4a'); D.rect(g, 0.55, 0.9, 0.45, 0.32, 0.05); g.fillStyle = ink(L.red, 'print'); D.ell(g, 0.7, 1.12, 0.07, 0.07); D.ell(g, 0.85, 1.14, 0.07, 0.07); }, { w: 2.5, h: 1.4, name: 'bike' });
  K.cheese = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#8a6a3a'); D.rect(g, -0.7, 0, 1.4, 0.22, 0.04);
    for (const [x, y] of [[-0.35, 0.22], [0.35, 0.22], [0, 0.62]]) { g.fillStyle = ink('#e8b84a'); D.rect(g, x - 0.34, y, 0.68, 0.4, 0.18); g.fillStyle = ink('#c9902a', 'print'); D.rect(g, x - 0.34, y + 0.16, 0.68, 0.06); } }, { w: 1.6, h: 1.1, name: 'cheese' });
  K.reeds = () => [mound(2.0, 2.6, 6, 0.45), (P) => { const { box, r } = P; sheet(P, '#7a8a52', 0.12);
    P.layer((g) => { for (let k = 0; k < 6; k++) { const x = box.x0 + box.w * (0.12 + k * 0.15); g.fillStyle = '#5a4030'; D.rect(g, x - 0.07, box.h * (0.55 + r() * 0.3), 0.14, 0.4, 0.07); } }, '#5a4030', { lip: 0.7 });
    P.innerShade('#2a3a20', { alpha: 0.3, blurPx: 8 }); }];
  K.duck = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#efe8d8'); D.ell(g, 0, 0.32, 0.5, 0.28); D.ell(g, 0.38, 0.7, 0.17, 0.16); D.rect(g, 0.3, 0.4, 0.14, 0.32);
    g.fillStyle = ink('#f2a63a'); D.poly(g, [[0.52, 0.72], [0.75, 0.68], [0.52, 0.62]]); D.rect(g, -0.05, 0, 0.06, 0.08); D.rect(g, 0.1, 0, 0.06, 0.08);
    g.fillStyle = ink('#2a1608', 'print'); D.ell(g, 0.42, 0.75, 0.03, 0.03); g.fillStyle = ink('#d8ccb4', 'print'); D.ell(g, -0.1, 0.36, 0.25, 0.1); }, { w: 1.6, h: 1.0, name: 'duck' });
}
const C_GLASS = '#ffc65a';

const fill = (ctx) => { const { K } = ctx; return {
  dress: ['bush', 'bush', 'tulips', 'barrel', 'crate', 'flowerpot', 'bike', 'cheese', 'rock', 'reeds', 'duck', 'bench', 'post'],
  cap: { bike: 3, cheese: 2, duck: 3, bench: 2, barrel: 3, crate: 2, tulips: 5 },
  small: ['reeds', 'flowerpot', 'fern', 'reeds', 'post'],
  tree: (t) => (t < 0.45 ? K.willow() : t < 0.7 ? K.poplar() : K.tree()),
  front: [[-1.05, 5.2, 2.0, 'willow'], [-0.4, 6.7, 1.8, 'bush'], [1.05, 7.2, 2.0, 'tree'], [0.3, 8.4, 1.5, 'bush']],
}; };

// the quest giver and the things she needs
function art({ P2: _p, star }) {
  return {
    boatwoman: () => P2.drawnPiece((g, ink) => {
      g.fillStyle = ink(L.wood); D.rect(g, -1.0, 0.5, 0.1, 3.0, 0.04); D.ell(g, -0.95, 0.6, 0.18, 0.42);
      g.fillStyle = ink(L.navy); D.poly(g, [[-0.8, 0], [0.8, 0], [0.5, 1.7], [-0.5, 1.7]]);
      g.fillStyle = ink(L.yellow); D.poly(g, [[-0.62, 1.2], [0.62, 1.2], [0.42, 2.5], [-0.42, 2.5]]);
      g.fillStyle = ink('#e8b030'); D.poly(g, [[-0.42, 2.4], [-0.95, 1.6], [-0.75, 1.5]]);
      g.fillStyle = ink('#f1d9b8'); D.ell(g, -0.85, 1.55, 0.12, 0.1); D.ell(g, 0, 2.78, 0.32, 0.33);
      g.fillStyle = ink(L.red); D.rect(g, -0.36, 2.38, 0.72, 0.16, 0.06);
      g.fillStyle = ink('#d9b870'); D.ell(g, 0, 3.0, 0.78, 0.13); D.ell(g, 0, 3.15, 0.36, 0.2);
      g.fillStyle = ink(L.red, 'print'); D.rect(g, -0.36, 3.02, 0.72, 0.06);
      g.fillStyle = ink('#2a1608', 'print'); D.ell(g, -0.11, 2.84, 0.04, 0.045); D.ell(g, 0.11, 2.84, 0.04, 0.045);
      g.fillStyle = ink('#e39a80', 'print'); D.ell(g, -0.18, 2.7, 0.06, 0.04); D.ell(g, 0.18, 2.7, 0.06, 0.04);
      g.fillStyle = ink('#8a5a2a', 'print'); D.ell(g, 0.3, 2.55, 0.12, 0.3);
    }, { w: 2.6, h: 3.9, name: 'boatwoman' }),
    lily: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#5f8a4a'); D.ell(g, 0, 0.16, 0.65, 0.14); g.fillStyle = ink('#3f6a3a'); D.rect(g, -0.05, 0.1, 0.1, 0.8);
      g.fillStyle = ink('#f4ead6'); for (let k = 0; k < 7; k++) { const a = Math.PI * (0.1 + k * 0.8 / 6); D.ell(g, Math.cos(a) * 0.32, 0.85 + Math.sin(a) * 0.32, 0.13, 0.28, a - Math.PI / 2); }
      g.fillStyle = ink(L.gold, 'print'); D.ell(g, 0, 0.9, 0.12, 0.1); }, { w: 1.6, h: 1.6, name: 'moon lily' }),
    compass: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#b07a3a'); D.ell(g, 0, 0.75, 0.62, 0.62); D.rect(g, -0.12, 1.3, 0.24, 0.22, 0.06); g.fillStyle = ink('#f4ead6'); D.ell(g, 0, 0.75, 0.48, 0.48);
      g.fillStyle = ink(L.red, 'print'); D.poly(g, [[0, 1.15], [0.09, 0.75], [-0.09, 0.75]]); g.fillStyle = ink(L.navy, 'print'); D.poly(g, [[0, 0.35], [0.09, 0.75], [-0.09, 0.75]]); }, { w: 1.4, h: 1.6, name: 'compass' }),
    bottle: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#7ab8b0'); D.rect(g, -0.38, 0, 0.76, 1.0, 0.3); D.rect(g, -0.14, 0.9, 0.28, 0.42, 0.05); g.fillStyle = ink('#8a5a2a'); D.rect(g, -0.16, 1.3, 0.32, 0.18, 0.05);
      g.fillStyle = ink('#fff2b8', 'print'); star(g, 0, 0.5, 0.24); }, { w: 1.0, h: 1.6, name: 'star bottle' }),
    tulip: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#3f6a3a'); D.rect(g, -0.05, 0, 0.1, 1.1); D.ell(g, 0.25, 0.45, 0.25, 0.1, 0.6);
      g.fillStyle = ink(L.red); D.poly(g, [[-0.38, 1.0], [0.38, 1.0], [0.42, 1.6], [0.16, 1.4], [0, 1.65], [-0.16, 1.4], [-0.42, 1.6]]); g.fillStyle = ink(L.yellow, 'print'); D.poly(g, [[-0.15, 1.05], [0.15, 1.05], [0, 1.4]]); }, { w: 1.1, h: 1.8, name: 'fire tulip' }),
    lamp: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#3a2e2a'); D.rect(g, -0.42, 0, 0.84, 0.12, 0.04); D.poly(g, [[-0.48, 1.05], [0.48, 1.05], [0, 1.4]]); D.rect(g, -0.04, 1.35, 0.08, 0.25);
      g.fillStyle = ink(L.yellow); D.rect(g, -0.36, 0.12, 0.72, 0.93, 0.08); g.fillStyle = ink('#3a2e2a', 'print'); D.rect(g, -0.03, 0.12, 0.06, 0.93); }, { w: 1.2, h: 1.7, name: 'boat lamp' }),
    gear: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#b09060'); g.beginPath(); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, r = k % 2 ? 0.48 : 0.62; g.lineTo(Math.cos(a) * r, 0.7 + Math.sin(a) * r); } g.fill(); D.rect(g, -0.12, 0, 0.24, 0.2);
      g.fillStyle = ink('#7a6040', 'print'); D.ell(g, 0, 0.7, 0.18, 0.18); }, { w: 1.4, h: 1.4, name: 'mill gear' }),
    note: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#f4ead2'); D.poly(g, [[-0.55, 0], [0.5, 0.06], [0.55, 1.2], [-0.5, 1.25]]);
      g.fillStyle = ink(L.navy, 'print'); for (let k = 0; k < 4; k++) D.rect(g, -0.4, 0.3 + k * 0.2, 0.85, 0.03); for (const [x, y] of [[-0.25, 0.36], [0.05, 0.56], [0.3, 0.46]]) { D.ell(g, x, y, 0.08, 0.06); D.rect(g, x + 0.06, y, 0.03, 0.28); } }, { w: 1.3, h: 1.4, name: 'lock notes' }),
  };
}

function life(lf, ctx) {
  const water = []; for (let k = 0; k < 12; k++) { const p = CANAL.pts[Math.floor(k / 12 * (CANAL.pts.length - 1))]; water.push([p[0], p[1]]); }
  lf.flyers({ count: 14, colors: ['#fff2a8', '#ffe07a'], glow: 1, anchors: water, roam: 3, height: [0.4, 1.8], day: 0.4, night: 1 });
  lf.fallers({ count: 20, cut: 'leaf', colors: ['#a8c46a', '#d8c45a', '#8fb05a'], size: [0.16, 0.24], land: 9, fall: [0.5, 0.9] });
  lf.flock({ size: 5, height: 4.2, colors: ['#efeae0', '#d8d4cc'], every: 18, day: 1, night: 0.4 });
  lf.cloudShadows({ count: 3 });
}

function finale(ctx) {
  MILLSAILS.speed = 2.4;                                  // the mill runs again
  ctx.H.mixMood('night'); ctx.life.setNight(1);           // dark falls, and every lamp in town is lit
}

export default { config, onPath, ground, build, fill, art, life, finale };
