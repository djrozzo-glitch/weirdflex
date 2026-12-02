// Chapter III — Starhollow: a star-gazers' town on a stone plateau at night; the stars have fallen into its streets.
//
// PAPER SPEC
// BRIEF    the last town; night; an observatory, round stone houses with conical roofs, telescopes, rocks, crystals
// SUBJECT  a stone road climbing from the meadow edge through a plaza with a printed star map to the observatory
// PALETTE  ground slate #8e90ac / #858aa6; road pale stone #cfcade; stone #b4b0c8; roofs indigo #3d4680, teal #2f6a74,
//          plum #6a4a78 with gold stars #f2c25a; crystals aqua/lilac; star colours red, blue, gold, green, white; ink #241c30
// LIGHT    night mood; every window and lamp glows; the fallen stars are the brightest things in the frame
// GROUND   slate washes, a slab road, a plaza with gold constellation lines, star dust printed everywhere
// LIFE     fireflies, drifting sparks, bats, an owl, foxes
// TYPES    prism folds (observatory, round houses), crosses (pines, crowns), drawn cards (telescopes, armillary, props)
import * as P2 from 'papercraft/lib/paperkit-2d.js';

const D = P2.draw2, S = P2.shade, M = P2.mix;
const L = {
  slate: '#8e90ac', slateB: '#858aa6', road: '#cfcade', roadDark: '#aaa6c0', stone: '#b4b0c8', stoneB: '#9c98b4',
  indigo: '#3d4680', teal: '#2f6a74', plum: '#6a4a78', gold: '#f2c25a', cream: '#f4ead6', glass: '#ffd36a', ink: '#241c30',
  wood: '#5a4232',
};
const ROAD = P2.pathLine([[12, 18], [9, 8], [6, 3], [2.5, -1], [-0.5, -5.5], [0, -9], [1.5, -12.5], [-1.5, -16], [-6, -18.5], [-10.5, -20], [-15, -26]]);
const PLAZA = { x: 0, z: -9, r: 4.6 };
const OBS = [-15.5, -21];
const HOUSES = [[9.5, -4, L.teal, 351], [-8, -6, L.indigo, 353], [8.5, -17, L.plum, 355], [-13.5, -11.5, L.teal, 357], [14.5, -11.5, L.indigo, 359]];
const STARS = { lyra: '#9ec8ff', polar: '#fff4d0', draco: '#9fe0a8', orion: '#ff9a8a', cass: '#e0b8ff' };

const config = {
  town: 'Starhollow', chapter: 'Chapter III · Night', mood: 'night', ground: L.slate, heroAt: [3.6, -0.8],
  view: { pitch: 48, dist: 56, target: [-1, 1.5, -10] }, focus: [0, 1.2, -8], bounds: { x0: -46, x1: 46, z0: -50, z1: 26 },
  walkArea: { x0: -18, x1: 19, z0: -23, z1: 5 }, camBox: { x0: -5, x1: 4, z0: -14, z1: -6 },
  moods: {},
  items: [
    { id: 'lyra', name: 'Lyra Star', at: [-14.2, -2.4], hint: 'by the rocks, to the west', col: STARS.lyra },
    { id: 'polar', name: 'Pole Star', at: [15.6, -6.4], hint: 'behind the blue house, to the east', col: STARS.polar },
    { id: 'draco', name: 'Draco Star', at: [-2.4, -22.4], hint: 'at the far edge of the plateau, to the north', col: STARS.draco },
    { id: 'orion', name: 'Orion Star', at: [-6.4, 2.6], hint: 'in the meadow where the road begins', col: STARS.orion },
    { id: 'cass', name: 'Cassiopeia Star', at: [13.2, -20.2], hint: 'behind the plum house, to the north-east', col: STARS.cass },
    { id: 'lens', name: 'Crystal Lens', at: OBS, hint: 'under the observatory — fold the book', col: '#cfeeea', hidden: true },
    { id: 'map', name: 'Star Chart', at: [8.5, -17], hint: 'under the plum house — fold the book', col: '#f2c25a', hidden: true },
  ],
  npc: { at: [-8.6, -15.4], art: 'astronomer', name: 'Orion the Astronomer', where: 'Find the astronomer by the observatory', yaw: 0.25, scale: 1.3, sparks: [OBS[0], 11, OBS[1]],
    intro: "Hush, young wizard… The stars have fallen and rolled all over Starhollow. Five are shining in the streets. The lens and the chart I need to send them home are hidden, and you'll only see them if you <b>fold the book</b>.",
    finish: "They're all here! I'm letting them go — <i>look up!</i>", done: "The stars are back in the sky. You've lit Thimblewick, Lanternmere and Starhollow. Thank you, young wizard! <b>The End.</b>", back: 'All found — back to Orion!', goal: 'Stars back in the sky!' },
};

const onPath = (x, z, m = 0) => ROAD.dist(x, z) < 1.9 + m || Math.hypot(x - PLAZA.x, (z - PLAZA.z) / 0.82) < PLAZA.r + 0.6 + m;

// ---- the printed page: slate, a slab road, the plaza's star map, star dust ------------------------------------------
function ground({ g, ppu, X, Z, rnd, washes, torn, bandOf, drifts }) {
  washes([L.slate, L.slateB, '#9294ae', L.slate, '#8a8aa8']);
  torn(bandOf(ROAD.pts, 1.9), P2.rgba(S(L.slate, -0.12), 0.4));
  torn(bandOf(ROAD.pts, 1.55), L.road);
  const disc = (r, n = 48) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283, w = 1 + 0.04 * Math.sin(a * 3 + 1); return [PLAZA.x + Math.cos(a) * r * w, PLAZA.z + Math.sin(a) * r * 0.82 * w]; });
  torn(disc(PLAZA.r * 1.08), P2.rgba(S(L.slate, -0.12), 0.4)); torn(disc(PLAZA.r), L.road); torn(disc(PLAZA.r * 0.7), M(L.road, '#3d4680', 0.55));
  // slabs along the road
  for (let i = 0; i < ROAD.pts.length - 1; i++) { const [ax, az] = ROAD.pts[i], [bx, bz] = ROAD.pts[i + 1], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let k = 0; k < len * 5; k++) { const t = rnd(), sv = (rnd() - 0.5) * 2.6, x = ax + (bx - ax) * t + nx * sv, z = az + (bz - az) * t + nz * sv;
      g.fillStyle = rnd() < 0.5 ? P2.rgba(L.roadDark, 0.55) : P2.rgba('#ecE8f4', 0.5); g.save(); g.translate(X(x), Z(z)); g.rotate(Math.atan2(bz - az, bx - ax)); g.fillRect(-0.32 * ppu, -0.2 * ppu, 0.64 * ppu, 0.4 * ppu); g.restore(); } }
  // the star map in the plaza: gold constellation lines and stars on indigo
  const cons = [[[-2.2, -1.2], [-1.2, -1.8], [-0.2, -1.1], [0.8, -1.6], [1.9, -0.9]], [[-1.6, 0.9], [-0.6, 0.3], [0.5, 1.0], [1.6, 0.5]], [[-0.3, -0.2], [0.3, 0.2]]];
  g.strokeStyle = P2.rgba(L.gold, 0.85); g.lineWidth = 0.07 * ppu; g.lineCap = 'round';
  for (const c of cons) { g.beginPath(); c.forEach(([x, z], i) => (i ? g.lineTo : g.moveTo).call(g, X(PLAZA.x + x), Z(PLAZA.z + z))); g.stroke();
    for (const [x, z] of c) { g.fillStyle = L.cream; g.beginPath(); g.arc(X(PLAZA.x + x), Z(PLAZA.z + z), 0.14 * ppu, 0, 7); g.fill(); } }
  // star dust: tiny printed stars all over the slate
  for (let k = 0; k < 900; k++) { const x = -46 + rnd() * 92, z = -50 + rnd() * 76; g.fillStyle = rnd() < 0.6 ? P2.rgba('#f4ead6', 0.55) : P2.rgba(L.gold, 0.6); g.beginPath(); g.arc(X(x), Z(z), (0.04 + rnd() * 0.06) * ppu, 0, 7); g.fill(); }
  // cracks and tufts
  drifts((x, y) => { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#6a7090' : '#7a8a7a', 0.6); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 4, y - 3 - rnd() * 4); g.stroke(); });
}

// ---- landmarks and pieces -------------------------------------------------------------------------------------------
function build(ctx) {
  const { H, K, popup, place, mark, sheet, windows, door, prismFold, BEHAVIOUR, GLOWS } = ctx;
  const R = ctx.rnd;
  kinds(ctx);
  BEHAVIOUR.fox = 'shy';
  for (const k of ['moonflowers', 'starlamp']) GLOWS.add(k);
  const starPrint = (c, n = 4) => (P) => { sheet(P, c, 0.12); P2.scallopTiles(P, P.box, { color: c, rows: 6 });
    P.layer((g) => { g.fillStyle = L.gold; for (let k = 0; k < n; k++) { const cx = P.box.x0 + P.box.w * (0.25 + P.r() * 0.5), cy = P.box.y0 + P.box.h * (0.12 + k * 0.2); g.beginPath(); for (let q = 0; q < 10; q++) { const a = q / 10 * 6.283 + 0.3, r = q % 2 ? 0.06 : 0.15; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill(); } }, L.gold, { lip: 0.8 });
    P.innerShade(S(c, -0.6), { alpha: 0.3, blurPx: 8 }); };
  const stoneWall = (h, i, n, opt = {}) => (P) => { const { box } = P; sheet(P, L.stone, 0.1);
    P.layer((g) => { const rows = Math.round(h / 0.5), rh = h / rows; for (let k = 0; k < rows; k++) { const off = (k % 2) * 0.35; for (let x0 = box.x0 - off; x0 < box.x1; x0 += 0.7) { g.fillStyle = [S(L.stone, 0.06), S(L.stone, -0.08), L.stone][(k * 5 + Math.round(x0 * 7)) % 3]; D.rect(g, x0 + 0.04, k * rh + 0.04, 0.62, rh - 0.08, 0.08); } } }, L.stone, { lip: 0.6, depth: 0.7 });
    if (i === 0) door(P, box.x0 + box.w / 2, box.w * 0.55, h * (opt.door ?? 0.5), opt.doorCol ?? L.plum);
    if (i % 3 === 1 || (opt.allWin && i !== 0)) windows(P, [[box.x0 + box.w / 2, h * 0.5, box.w * 0.3, h * 0.24]], { frame: L.wood });
    P.innerShade(S(L.stone, -0.6), { alpha: 0.25, blurPx: 8 }); };
  // the observatory: a wide stone drum, a dark star-printed dome, a big telescope beside it
  {
    const [ox, oz] = OBS, n = 12, Rr = 3.1, h = 3.6;
    const node = prismFold(P2.shape.ngon(n, Rr), { h, roof: 'pyramid', roofH: 3.2, paper: H.paper, seed: 371, print: H.cardOpts(ox, oz), paints: { wall: Array.from({ length: n }, (_, i) => stoneWall(h, i, n, { door: 0.55, doorCol: L.indigo, allWin: i % 2 === 1 })), roof: starPrint(L.indigo, 3) } });
    const hd = popup(null, null, { node, height: h + 3.2, x: ox, z: oz, yaw: 0.2, solid: Rr * 1.05 });
    H.glowing(hd.group); H.lamp(ox + 2, 3, oz + 3.6, 1.2, 12); mark(ox, oz, 4.8);
    place('bigscope', ox + 4.2, oz + 1.2, { yaw: -0.3, solid: 0.8 }); mark(ox + 4.2, oz + 1.2, 1.6);
  }
  // round stone houses with conical roofs
  for (const [x, z, roof, seed] of HOUSES) {
    const n = 10, Rr = 1.9, h = 3.0;
    const node = prismFold(P2.shape.ngon(n, Rr), { h, roof: 'pyramid', roofH: 3.0, paper: H.paper, seed, print: H.cardOpts(x, z), paints: { wall: Array.from({ length: n }, (_, i) => stoneWall(h, i, n)), roof: starPrint(roof, 3) } });
    const hd = popup(null, null, { node, height: h + 3, x, z, yaw: (R() - 0.5) * 0.5, solid: Rr * 1.05 });
    H.glowing(hd.group); mark(x, z, 3.2);
  }
  for (const [x, z] of [[9.5, -1.4], [-8, -3.4], [8.5, -14.4]]) H.lamp(x, 2.2, z, 0.8, 8);
  // the plaza: an armillary sphere off-centre, benches, star lamps along the road
  place('armillary', PLAZA.x + 1.8, PLAZA.z - 1.2, { solid: 0.9 }); mark(PLAZA.x + 1.8, PLAZA.z - 1.2, 1.8);
  place('bench', PLAZA.x - 3.6, PLAZA.z + 1.6, { yaw: 0.5, solid: 0.5 });
  for (const [x, z] of [[4.8, -6.6], [-3.6, -12.6], [5.6, 1.8], [-3.2, -17.6], [-12.4, -19.4]]) { place('starlamp', x, z, { solid: 0.3 }); mark(x, z, 0.9); }
  H.lamp(PLAZA.x, 2.6, PLAZA.z, 1.0, 10);
  // rock outcrops: layered boulders and crystals
  for (const [cx, cz] of [[-18, -3.5], [17.5, 1.5], [17, -23], [-19, -16]]) { for (let k = 0; k < 3; k++) place(k === 2 ? 'crystal' : 'rock', cx + (k - 1) * 1.8, cz + (k % 2) * 0.8, { scale: 1 + R() * 0.4, solid: 0.6 }); mark(cx, cz, 3.4); }
  place('owl', 5.4, -21.6, { solid: 0.4 }); mark(5.4, -21.6, 1);
  for (const [x, z] of [[-2, 4.2], [11, -8.8]]) place('fox', x, z);
  // far edge: dark hills against the night
  for (const [hx, hz, col] of [[-30, -36, '#4a5070'], [-4, -40, '#4a4a70'], [24, -36, '#3f5068']]) { for (let k = 0; k < 3; k++) popup(...K.hill(k, col), { x: hx + (k - 1) * 1.2, z: hz + k * 1.4 }); mark(hx, hz + 1.4, 7); }
}

function kinds(ctx) {
  const { K, mound, sheet } = ctx;
  const R = ctx.rnd, between = ctx.between;
  K.pine = () => ctx.spireTree();
  K.scope = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink(L.wood); for (const [a, b] of [[-0.6, 0], [0.6, 0], [0, 0.05]]) D.poly(g, [[a - 0.06, b], [a + 0.06, b], [0.06, 1.3], [-0.06, 1.3]]);
    g.fillStyle = ink('#b07a3a'); g.save(); g.translate(0, 1.35); g.rotate(0.55); D.rect(g, -0.9, -0.14, 1.8, 0.28, 0.06); D.rect(g, 0.9, -0.2, 0.3, 0.4, 0.06); g.restore();
    g.fillStyle = ink(L.gold, 'print'); D.ell(g, 0, 1.35, 0.08, 0.08); }, { w: 2.4, h: 2.4, name: 'telescope' });
  K.bigscope = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#4a4a5a'); D.rect(g, -0.7, 0, 1.4, 0.5, 0.06); D.rect(g, -0.18, 0.5, 0.36, 1.4);
    g.fillStyle = ink('#c9905a'); g.save(); g.translate(0, 1.95); g.rotate(0.75); D.rect(g, -1.6, -0.3, 3.4, 0.6, 0.1); D.rect(g, 1.8, -0.4, 0.5, 0.8, 0.08); g.restore();
    g.fillStyle = ink(L.gold, 'print'); g.save(); g.translate(0, 1.95); g.rotate(0.75); D.rect(g, -0.4, -0.3, 0.12, 0.6); D.rect(g, 0.8, -0.3, 0.12, 0.6); g.restore(); }, { w: 4.8, h: 4.2, name: 'big telescope' });
  K.armillary = () => P2.drawnPiece((g, ink) => { g.fillStyle = ink(L.stoneB); D.rect(g, -0.6, 0, 1.2, 0.4, 0.06); D.rect(g, -0.2, 0.4, 0.4, 0.8);
    g.fillStyle = ink('#2e3a6a'); D.ell(g, 0, 2.1, 0.95, 0.95); D.rect(g, -0.05, 1.1, 0.1, 2.0);
    g.strokeStyle = ink(L.gold, 'print'); g.lineWidth = 0.12; for (const [rx, ry, a] of [[0.85, 0.85, 0], [0.85, 0.3, 0.35], [0.3, 0.85, 0.2]]) { g.beginPath(); g.ellipse(0, 2.1, rx, ry, a, 0, 6.3); g.stroke(); }
    g.fillStyle = ink('#9ec8ff', 'print'); D.ell(g, 0, 2.1, 0.18, 0.18); }, { w: 2.2, h: 3.3, name: 'armillary' });
  K.starlamp = () => { const [pts, paint] = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#2e2a3a'); D.rect(g, -0.08, 0, 0.16, 2.7); D.rect(g, -0.24, 0, 0.48, 0.2, 0.05);
    g.fillStyle = ink(L.glass); g.beginPath(); for (let q = 0; q < 10; q++) { const a = q / 10 * 6.283 - Math.PI / 2, r = q % 2 ? 0.2 : 0.46; g.lineTo(Math.cos(a) * r, 2.95 + Math.sin(a) * r); } g.fill(); }, { w: 1.1, h: 3.5, name: 'star lamp' });
    return [pts, (P) => { paint(P); P.glow((g) => { g.beginPath(); for (let q = 0; q < 10; q++) { const a = q / 10 * 6.283 - Math.PI / 2, r = q % 2 ? 0.18 : 0.42; g.lineTo(Math.cos(a) * r, 2.95 + Math.sin(a) * r); } g.fill(); }); }]; };
  K.moonflowers = () => { const w = between(2.8, 3.6); const pts = mound(w, 1.5, 8, 0.3);
    return [pts, (P) => { const { box, r } = P; sheet(P, '#4a6a6a', 0.1); const heads = [];
      P.layer((g) => { for (let k = 0; k < 6; k++) { const x = box.x0 + box.w * (0.1 + k * 0.16), y = box.h * (0.5 + r() * 0.4); heads.push([x, y]); g.fillStyle = '#3a5a52'; D.rect(g, x - 0.04, 0, 0.08, y); g.fillStyle = '#eef0ff'; for (let q = 0; q < 5; q++) { const a = q / 5 * 6.283; D.ell(g, x + Math.cos(a) * 0.14, y + Math.sin(a) * 0.14, 0.11, 0.11); } } }, '#eef0ff', { lip: 0.6 });
      P.glow((g) => { g.fillStyle = '#7a7a7a'; for (const [x, y] of heads) D.ell(g, x, y, 0.22, 0.22); });
      P.innerShade('#1a2a2a', { alpha: 0.3, blurPx: 8 }); }]; };
  K.fox = () => P2.drawnPiece((g, ink) => { const s = 1.5; g.fillStyle = ink('#d9783a'); P2.fillLimb(g, -0.25 * s, 0.2 * s, -0.6 * s, 0.25 * s, -0.7 * s, 0.55 * s, 0.13 * s, 0.1 * s); D.ell(g, 0, 0.32 * s, 0.34 * s, 0.24 * s); D.ell(g, 0.34 * s, 0.56 * s, 0.17 * s, 0.15 * s);
    D.poly(g, [[0.26 * s, 0.66 * s], [0.3 * s, 0.84 * s], [0.38 * s, 0.68 * s]]); D.poly(g, [[0.38 * s, 0.68 * s], [0.46 * s, 0.84 * s], [0.48 * s, 0.64 * s]]); D.poly(g, [[0.45 * s, 0.56 * s], [0.62 * s, 0.5 * s], [0.45 * s, 0.46 * s]]);
    for (const x of [-0.18, 0.18]) D.rect(g, x * s - 0.04 * s, 0, 0.08 * s, 0.2 * s);
    g.fillStyle = ink(L.cream); D.ell(g, -0.72 * s, 0.6 * s, 0.09 * s, 0.09 * s); D.ell(g, 0.42 * s, 0.5 * s, 0.1 * s, 0.06 * s); g.fillStyle = ink('#241c30', 'print'); D.ell(g, 0.38 * s, 0.6 * s, 0.025 * s, 0.03 * s); D.ell(g, 0.62 * s, 0.5 * s, 0.03 * s, 0.03 * s); }, { w: 1.6 * 1.5, h: 0.95 * 1.5, name: 'fox' });
}

const fill = (ctx) => { const { K } = ctx; return {
  dress: ['moonflowers', 'moonflowers', 'rock', 'rock', 'crystal', 'runestone', 'scope', 'fern', 'bush', 'fox', 'glowcaps', 'barrel'],
  cap: { scope: 3, fox: 2, runestone: 3, crystal: 6, barrel: 2 },
  small: ['moonflowers', 'rock', 'fern', 'glowcaps', 'crystal'],
  tree: (t) => (t < 0.6 ? K.pine() : K.tree()),
  front: [[-1.05, 5.2, 2.0, 'pine'], [-0.4, 6.7, 1.8, 'bush'], [1.05, 7.2, 2.0, 'tree'], [0.3, 8.4, 1.5, 'bush']],
}; };

function art({ star }) {
  const starItem = (col, name) => () => P2.drawnPiece((g, ink) => { g.fillStyle = ink(L.stoneB); D.rect(g, -0.35, 0, 0.7, 0.25, 0.06); g.fillStyle = ink(col); g.beginPath(); for (let q = 0; q < 10; q++) { const a = q / 10 * 6.283 - Math.PI / 2, r = q % 2 ? 0.3 : 0.72; g.lineTo(Math.cos(a) * r, 0.95 + Math.sin(a) * r); } g.fill();
    g.fillStyle = ink('#ffffff', 'print'); D.ell(g, -0.12, 1.05, 0.12, 0.12); }, { w: 1.6, h: 1.8, name });
  return {
    lyra: starItem(STARS.lyra, 'star lyra'), polar: starItem(STARS.polar, 'star polar'), draco: starItem(STARS.draco, 'star draco'), orion: starItem(STARS.orion, 'star orion'), cass: starItem(STARS.cass, 'star cass'),
    lens: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#b07a3a'); D.ell(g, 0, 0.8, 0.62, 0.62); D.rect(g, -0.1, 0, 0.2, 0.3); g.fillStyle = ink('#cfeeea'); D.ell(g, 0, 0.8, 0.5, 0.5); g.fillStyle = ink('#ffffff', 'print'); D.ell(g, -0.15, 0.95, 0.12, 0.08, 0.5); }, { w: 1.4, h: 1.5, name: 'crystal lens' }),
    map: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#2e3a6a'); D.poly(g, [[-0.6, 0], [0.6, 0.05], [0.62, 1.2], [-0.58, 1.25]]); g.fillStyle = ink('#c9b48e'); D.rect(g, -0.66, 1.15, 1.32, 0.16, 0.08); D.rect(g, -0.66, 0, 1.32, 0.16, 0.08);
      g.strokeStyle = ink(L.gold, 'print'); g.lineWidth = 0.04; g.beginPath(); g.moveTo(-0.4, 0.4); g.lineTo(-0.1, 0.7); g.lineTo(0.2, 0.5); g.lineTo(0.4, 0.9); g.stroke(); g.fillStyle = ink(L.cream, 'print'); for (const [x, y] of [[-0.4, 0.4], [-0.1, 0.7], [0.2, 0.5], [0.4, 0.9]]) D.ell(g, x, y, 0.05, 0.05); }, { w: 1.5, h: 1.5, name: 'star map' }),
    astronomer: () => P2.drawnPiece((g, ink) => {
      g.fillStyle = ink('#c9905a'); g.save(); g.translate(0.75, 1.9); g.rotate(0.9); D.rect(g, -0.08, -0.6, 0.16, 1.3, 0.04); D.rect(g, -0.11, 0.6, 0.22, 0.25, 0.04); g.restore();
      g.fillStyle = ink('#2e3a6a'); D.poly(g, [[-0.85, 0], [0.85, 0], [0.48, 2.5], [-0.48, 2.5]]);
      g.fillStyle = ink(L.gold); D.rect(g, -0.85, 0, 1.7, 0.12, 0.04); D.rect(g, -0.05, 0.12, 0.1, 2.3);
      g.fillStyle = ink('#243060'); D.poly(g, [[0.3, 2.35], [0.62, 2.4], [0.92, 1.7], [0.66, 1.6]]);
      g.fillStyle = ink('#f1d9b8'); D.ell(g, 0.82, 1.62, 0.12, 0.1); D.ell(g, 0, 2.78, 0.33, 0.34);
      g.fillStyle = ink('#d8d4e0'); D.poly(g, [[-0.34, 2.68], [0.34, 2.68], [0.2, 2.1], [0, 1.95], [-0.2, 2.1]]); D.ell(g, -0.36, 2.86, 0.1, 0.16); D.ell(g, 0.36, 2.86, 0.1, 0.16);
      g.fillStyle = ink('#3d4680'); D.ell(g, 0, 3.08, 0.5, 0.1); D.rect(g, -0.32, 3.08, 0.64, 0.42, 0.1);
      g.fillStyle = ink(L.gold, 'print'); star(g, 0, 3.3, 0.1); star(g, -0.4, 1.3, 0.08); star(g, 0.3, 0.6, 0.07);
      g.fillStyle = ink('#241c30', 'print'); D.ell(g, -0.12, 2.86, 0.04, 0.045); D.ell(g, 0.12, 2.86, 0.04, 0.045); D.ell(g, -0.12, 2.86, 0.1, 0.1); D.ell(g, 0.12, 2.86, 0.1, 0.1);
      g.fillStyle = ink('#f1d9b8', 'print'); D.ell(g, -0.12, 2.86, 0.07, 0.07); D.ell(g, 0.12, 2.86, 0.07, 0.07); g.fillStyle = ink('#241c30', 'print'); D.ell(g, -0.12, 2.86, 0.035, 0.035); D.ell(g, 0.12, 2.86, 0.035, 0.035);
    }, { w: 2.6, h: 3.8, name: 'astronomer' }),
  };
}

function life(lf) {
  lf.flyers({ count: 12, colors: ['#fff2a8', '#cfe8ff'], glow: 1, anchors: HOUSES.map(([x, z]) => [x, z + 2.5]), roam: 3, height: [0.4, 2.2], day: 0.4, night: 1 });
  lf.flock({ size: 4, height: 3.8, colors: ['#2a2238', '#3a2c48'], every: 20, day: 0.6, night: 1 });
}

// the finale: the five stars rise from the plaza back into the sky
function finale(ctx) {
  const { H } = ctx, THREE = H.THREE;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const stars = Object.values(STARS).map((col, i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(col), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.position.set(config.npc.at[0] + (i - 2) * 1.2, 2, config.npc.at[1]); sp.scale.setScalar(2.2); H.scene.add(sp); return { sp, vx: (i - 2) * 0.35, t: -i * 0.35 }; });
  H.onStep((t, dt) => { for (const s of stars) { s.t += Math.max(0, dt); if (s.t < 0) continue; s.sp.position.y += dt * 4.5; s.sp.position.x += dt * s.vx; s.sp.material.opacity = Math.max(0, 1 - s.t / 5); } });
}

export default { config, onPath, ground, build, fill, art, life, finale };
