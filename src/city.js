// The city beyond the gate at the top of the pass. The road comes down a walled causeway from the gate, crosses a moat by
// a drawbridge and goes in under the south gatehouse. Inside the walls everything stands on level cobbles and every door
// is open, exactly as in the village: the buildings are put up by the village's own builder (town.js), so walls, rooms,
// stairs, cellars and seeing-through all work the same way.
//
// The wards, from the south gate northwards up the avenue:
//   gate ward    stables and an inn on the west of the avenue, the slums crowded against the wall on the east
//   market       a wide square of stalls round a fountain, shops along its south side, guild halls and an inn along its north
//   west side    streets of houses
//   east side    the trades: smithies, bakehouses, warehouses, a mill
//   church ward  the church with its crypt, and the graveyard
//   barracks     two barrack blocks and a drill yard
//   castle       its own wall, moat and drawbridge; the keep, an armoury, a guardhouse, a stable
// Nothing here has a story yet: no quests, no trade, nobody to talk to. Names are plain placeholders.
import * as THREE from 'three';
import { GATE, CITY, EDGE, landY } from './land.js';

export function buildCity(A) {
  const { scene, rect, circle, lowTop, build, put, mat, box, cyl, lathe, lump, grp, bake, C, lamp, bench, stall, barrel, crate, hay, cart, sign, fence, RD, trees } = A;
  const root = new THREE.Group(), TAU = Math.PI * 2, { x0: W, x1: E, z0: N, z1: S } = CITY;
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const S1 = mat('#8f8a80'), S2 = mat('#7d786f'), S3 = mat('#a39d92'), SLATE = mat('#525863'), IRON = mat('#2a2c30'), WOOD = mat('#5a4230'), DOOR = mat('#3a2a1c'), FLAME = mat('#ffb648', '#d0701c'), WATER = mat('#3f7f9f', '#0a1c26'), PAVE = mat('#77726a');

  // ---- stonework
  // a torch in an iron bracket: a cup, and a flame that glows by night (sky.js finds it)
  const torch = (x, y, z, ry = 0) => { const g = grp(root, x, y, z, ry); put(g, box(0.07, 0.07, 0.5), IRON, 0, 0, 0.25); put(g, lathe([[0.02, 0], [0.1, 0.05], [0.13, 0.3], [0.1, 0.34]], 8), IRON, 0, 0, 0.5); put(g, lathe([[0.09, 0], [0.12, 0.12], [0.07, 0.3], [0.01, 0.5]], 7), FLAME, 0, 0.3, 0.5); };
  // a brazier on a stand, for open places
  const brazier = (x, z) => { const g = grp(root, x, 0, z); for (let i = 0; i < 3; i++) put(g, cyl(0.03, 0.04, 1.15, 5), IRON, Math.cos(i * TAU / 3) * 0.2, 0.55, Math.sin(i * TAU / 3) * 0.2, 0.18 * Math.sin(i * TAU / 3), 0, -0.18 * Math.cos(i * TAU / 3)); put(g, lathe([[0.05, 0], [0.3, 0.12], [0.36, 0.34], [0.32, 0.38]], 10), IRON, 0, 1.05, 0); put(g, lathe([[0.26, 0], [0.3, 0.16], [0.16, 0.42], [0.02, 0.7]], 8), FLAME, 0, 1.36, 0); circle(x, z, 0.35); };
  // a run of wall between two points, with a walk on top and teeth on the side that looks out (out: +1 or -1 across the run)
  const wall = (ax, az, bx, bz, h, t, out) => { const L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax), g = grp(root, (ax + bx) / 2, 0, (az + bz) / 2, ry);
    put(g, lump(new THREE.BoxGeometry(L, h + 1, t, Math.max(2, Math.round(L / 4)), 4, 1), 0.004, 2), S1, 0, (h - 1) / 2, 0); put(g, box(L, 0.45, t + 0.5), S2, 0, h - 0.2, 0); for (let i = 1; i < 6; i++) put(g, box(L, 0.05, t + 0.05), S2, 0, i * h / 6, 0);
    const n = Math.floor(L / 2.3); for (let i = 0; i < n; i++) put(g, box(1.25, 1.25, 0.7), S3, (i + 0.5) / n * L - L / 2, h + 0.62, out * (t / 2 - 0.1)); put(g, box(L, 0.5, 0.4), S3, 0, h + 0.25, -out * (t / 2 - 0.05));
    rect(Math.min(ax, bx) - (ax === bx ? t / 2 : 0), Math.max(ax, bx) + (ax === bx ? t / 2 : 0), Math.min(az, bz) - (az === bz ? t / 2 : 0), Math.max(az, bz) + (az === bz ? t / 2 : 0)); };
  // a round tower with a spreading foot, a walk carried out on a course of stone, and (some) a slate cap, as at the pass
  const tower = (x, z, r, h, cap, i = 0) => { const g = grp(root, x, 0, z); put(g, lathe([[r * 1.18, -1], [r * 1.1, 0.6], [r, 4], [r, h - 1.6], [r * 1.14, h - 0.8], [r * 1.16, h], [r * 0.9, h], [r * 0.9, h - 0.5], [0.01, h - 0.5]], 18), S1);
    const n = Math.round(TAU * r / 2.2); for (let k = 0; k < n; k++) put(g, box(1.15, 1.25, 0.7), S3, Math.sin(k / n * TAU) * r * 1.02, h + 0.62, Math.cos(k / n * TAU) * r * 1.02, 0, k / n * TAU);
    if (cap) put(g, lathe([[r * 1.32, 0], [r * 1.02, r * 0.32], [r * 0.48, r * 1.05], [0.03, r * 1.7]], 18), SLATE, 0, h + 1.2, 0); for (let k = 0; k < 3; k++) { const a = i * 1.7 + k * 2.1; put(g, box(0.3, 1.4, 0.2), mat('#1b1814'), Math.sin(a) * r, h * (0.35 + 0.18 * k), Math.cos(a) * r, 0, a); }
    circle(x, z, r + 0.4); };
  // a gatehouse across a wall that runs east-west at z: two towers, the arch between them, a chamber over it, and a
  // portcullis drawn up (open) or let down behind shut doors
  const gatehouse = (x, z, h, open, face) => { for (const s of [1, -1]) tower(x + s * 7.4, z, 4.3, h + 5, true, s + 2); const g = grp(root, x, 0, z);
    put(g, box(10.6, h - 6.4, 4.2), S1, 0, 7 + (h - 6.4) / 2 - 0.3, 0); put(g, box(11, 0.5, 4.8), S2, 0, h + 0.2, 0); for (let i = 0; i < 4; i++) for (const s of [1, -1]) put(g, box(1.25, 1.25, 0.7), S3, -3.6 + i * 2.4, h + 1.05, s * 2.0);
    put(g, new THREE.CylinderGeometry(3.3, 3.3, 4.3, 20, 1, false, 0, Math.PI), S2, 0, 6.2, 0, Math.PI / 2, Math.PI / 2); for (const s of [1, -1]) put(g, box(0.7, 6.4, 4.2), S2, s * 3.45, 3.2, 0);
    if (open) { for (let i = 0; i < 7; i++) put(g, box(0.14, 2.4, 0.3), IRON, -2.7 + i * 0.9, 6.3, face * 1.2); for (let i = 0; i < 2; i++) put(g, box(6, 0.14, 0.32), IRON, 0, 5.7 + i * 1.1, face * 1.2); }
    else { put(g, box(6.2, 6.6, 0.5), DOOR, 0, 3.3, face * 1.2); for (let i = 0; i < 7; i++) put(g, box(0.14, 6.6, 0.6), IRON, -2.7 + i * 0.9, 3.3, face * 1.3); for (let i = 0; i < 4; i++) put(g, box(6.2, 0.14, 0.62), IRON, 0, 0.9 + i * 1.6, face * 1.3); }
    for (const s of [1, -1]) { torch(x + s * 3.3, 3.4, z + face * 2.1, face > 0 ? 0 : Math.PI); torch(x + s * 3.3, 3.4, z - face * 2.1, face > 0 ? Math.PI : 0); } };
  // a drawbridge let down over water: planks, chains up to the gate
  const bridge = (x, z0, z1) => { const n = Math.ceil((z1 - z0) / 0.45); for (let i = 0; i < n; i++) put(root, box(6.2, 0.14, 0.4), mat(i % 2 ? '#8a6a42' : '#7a5c38'), x, 0.2, z0 + 0.22 + i * (z1 - z0) / n, 0, 0.02 * Math.sin(i * 7)); for (const s of [1, -1]) { put(root, box(0.22, 0.3, z1 - z0), WOOD, x + s * 3.0, 0.32, (z0 + z1) / 2); const c = put(root, box(0.07, 0.07, 9), IRON, x + s * 2.9, 3.6, z0 + 3.6); c.rotation.x = -0.86; } };
  // a street: paler setts laid on the cobbles, with a gutter line each side (and it puddles after rain)
  const pave = (ax, az, bx, bz, w) => { RD.push([ax, az, bx, bz, w]); const L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax), g = grp(root, (ax + bx) / 2, 0.012, (az + bz) / 2, ry); put(g, box(L, 0.02, w), PAVE); for (const s of [1, -1]) put(g, box(L, 0.03, 0.16), S2, 0, 0.004, s * w / 2); };

  // ---- the way down from the pass: a paved causeway between parapets, lit by torches
  { const z0 = GATE - 8, z1 = S + 9.5, n = 46, g = new THREE.PlaneGeometry(6.4, z0 - z1, 1, n).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, landY(0, (z0 + z1) / 2 + p.getZ(i)) + 0.03); g.computeVertexNormals(); put(root, g, PAVE, 0, 0, (z0 + z1) / 2);
    for (let z = z1 + 1.6, i = 0; z < z0; z += 3.2, i++) for (const s of [1, -1]) { const y = landY(0, z); put(root, box(0.7, 2.6, 3.3), S1, s * 3.5, y + 0.1, z); if (i % 2) put(root, box(0.8, 0.5, 1.4), S3, s * 3.5, y + 1.6, z); if (i % 5 === 2) torch(s * 3.15, y + 1.5, z, s > 0 ? -Math.PI / 2 : Math.PI / 2); }
    rect(-EDGE - 3, -3.15, z1, z0); rect(3.15, EDGE + 3, z1, z0); }
  // ---- the moat and the drawbridge
  put(root, box(E - W + 60, 0.05, 7.4), WATER, 0, 0.03, S + 5.8); put(root, box(E - W + 60, 0.052, 3.6), mat('#2c6688', '#06141c'), 0, 0.045, S + 5.8); for (const s of [1, -1]) put(root, lump(box(E - W + 60, 0.5, 0.9), 0.03, 1.3), mat('#6a5a3e'), 0, 0.05, S + 5.8 + s * 4.0);
  bridge(0, S + 1.6, S + 10); rect(W - 30, -3.05, S + 1.5, S + 10); rect(3.05, E + 30, S + 1.5, S + 10);

  // ---- the outer wall: nine high, a tower at each corner and along each side, the great gate to the south and two shut gates east and west
  const H = 9, TH = 3;
  wall(W, S, -11.5, S, H, TH, 1); wall(11.5, S, E, S, H, TH, 1); wall(W, N, E, N, H, TH, -1); wall(W, N, W, S, H, TH, 1); wall(E, N, E, S, H, TH, -1);
  gatehouse(0, S, H + 2, true, 1); rect(-11.5, -3.3, S - 2.1, S + 2.1); rect(3.3, 11.5, S - 2.1, S + 2.1);
  [[W, S], [E, S], [W, N], [E, N]].forEach(([x, z], i) => tower(x, z, 5.2, H + 6, true, i));
  for (const x of [-84, -46, 46, 84]) { tower(x, S, 3.6, H + 3.5, x % 3 === 0, x); tower(x, N, 3.6, H + 3.5, true, x); } for (const z of [-540, -660, -704]) for (const x of [W, E]) tower(x, z, 3.6, H + 3.5, z === -660, z);
  for (const s of [1, -1]) { const x = s > 0 ? E : W, g = grp(root, x, 0, -600, s * Math.PI / 2); for (const k of [1, -1]) put(g, lathe([[4.4, -1], [4.0, 3], [4.0, H + 3.4], [4.5, H + 4], [4.5, H + 4.6], [0.01, H + 4.6]], 16), S1, k * 7, 0, 0); put(g, box(10, H + 2, 4), S1, 0, (H + 2) / 2, 0); put(g, box(6.2, 6.6, 0.5), DOOR, 0, 3.3, -2.1); for (let i = 0; i < 7; i++) put(g, box(0.14, 6.6, 0.6), IRON, -2.7 + i * 0.9, 3.3, -2.2); for (let i = 0; i < 4; i++) put(g, box(6.2, 0.14, 0.62), IRON, 0, 0.9 + i * 1.6, -2.2); for (const k of [1, -1]) { put(g, lathe([[5.6, 0], [4.4, 1.5], [2.0, 4.6], [0.03, 7.2]], 16), SLATE, k * 7, H + 4.6, 0); torch(x - s * 2.3, 3.4, -600 + k * 3.6, -s * Math.PI / 2); } rect(x - 4.6, x + 4.6, -611.5, -588.5); }
  for (let x = W + 14; x < E - 8; x += 19) if (Math.abs(x) > 14) torch(x, 3.2, S - 1.55, Math.PI); for (let z = N + 16; z < S - 8; z += 21) { torch(W + 1.55, 3.2, z, Math.PI / 2); torch(E - 1.55, 3.2, z, -Math.PI / 2); }

  // ---- streets
  const AV = 0, Z1 = -530, Z2 = -600, Z3 = -660, XW = -62, XE = 62;
  pave(AV, S - 2, AV, Z3 - 5.5, 7); for (const z of [Z1, Z2, Z3]) pave(W + 4, z, E - 4, z, 5); for (const x of [XW, XE]) pave(x, S - 4, x, Z3, 4.5);
  for (const z of [Z1, Z2, Z3]) for (const x of [-99.5, -30, 30, 99.5]) { lamp(root, x, z + 2.9); circle(x, z + 2.9, 0.15); } for (let z = S - 18; z > Z3; z -= 26) for (const s of [1, -1]) { lamp(root, s * 4.1, z); circle(s * 4.1, z, 0.15); } for (const x of [XW, XE]) for (const z of [-512, -565, -630]) { lamp(root, x + 2.7, z); circle(x + 2.7, z, 0.15); }

  // ---- the buildings. Shapes that are known to work in the village, in the city's stone and slate; each has a plain placeholder name.
  const STONE = ['#b3ab9b', '#a9a294', '#bdb5a4'], SHUT = ['#4d6b52', '#5a5f7a', '#7a4a3a', '#44474c'], RF = [C.slate, C.tile, C.slate, C.tile, C.thatch]; let bn = 0;
  const K = { cot: [{ w: 5.6, d: 4.6, h: 2.4, rise: 1.6, door: 1.0, wins: [[-1.1]], chimney: -1 }, 'home'], two: [{ w: 6.4, d: 5.2, h: 2.6, upper: 2.3, rise: 1.9, door: 1.2, wins: [[-1.4], [-1.6, 'u'], [1.6, 'u']], chimney: -1 }, 'homeup', 'bedroom'],
    hall: [{ w: 7, d: 5.6, h: 2.8, upper: 2.3, rise: 1.9, door: 0, wins: [[-2.2], [2.2], [-1.8, 'u'], [1.8, 'u']], chimney: -1 }, 'hall', 'study'], inn: [{ w: 9, d: 6.4, h: 2.7, upper: 2.4, rise: 2.3, door: 1.6, wins: [[-2.6], [-0.6], [-2.8, 'u'], [0, 'u'], [2.8, 'u']], chimney: -1 }, 'inn', 'innup', true],
    block: [{ w: 9, d: 6.4, h: 2.7, upper: 2.4, rise: 2.0, door: 0, wins: [[-2.8], [2.8], [-2.8, 'u'], [0, 'u'], [2.8, 'u']], chimney: -1 }, 'hall', 'innup'], store: [{ w: 7, d: 5.6, rise: 1.6, door: -1.6, wins: [[1.3], [0, 'w']], chimney: 1 }, 'store'],
    smith: [{ w: 6.4, d: 5.4, rise: 1.7, door: -1.2, wins: [[1.4]], chimney: 1 }, 'smithy'], bake: [{ w: 6.4, d: 5.0, rise: 1.7, door: -1.2, wins: [[1.4]], chimney: 1 }, 'bakery'], barn: [{ w: 8.4, d: 6.2, h: 3.4, rise: 2.4, door: 0, wins: [], chimney: 0 }, 'barn'], mill: [{ w: 6.6, d: 6.0, h: 3.6, rise: 2.2, door: 0, wins: [[-2.0], [2.0]], chimney: 0 }, 'mill'] };
  // put one up: what, its name, where its middle is, which way its door faces (0 south, 1 east, 2 north, 3 west), and anything to change
  const B = (kind, name, x, z, rot, o = {}, extra) => { const [shape, k0, k1, cellar] = K[kind], n = bn++; build(name + n, { ...shape, x, z, rot, roof: RF[n % 4], wall: STONE[n % 3], shutter: SHUT[n % 4], path: 0.3, ...o }, 0, o.kind || k0, k1, cellar || o.cellar, extra); };
  // where a row stands: beside a street that runs east-west at z (north or south of it), or north-south at x (west or east of it)
  const northOf = (z, d, w = 5) => z - w / 2 - d / 2 - 0.7, southOf = (z, d, w = 5) => z + w / 2 + d / 2 + 0.7, westOf = (x, d, w = 4.5) => x - w / 2 - d / 2 - 0.7, eastOf = (x, d, w = 4.5) => x + w / 2 + d / 2 + 0.7;

  // gate ward, west of the avenue: the stables, their yard, and an inn for those who have just come in
  B('inn', 'gateInn', -14, southOf(Z1, 6.4), 2); B('barn', 'stable', -32, southOf(Z1, 6.2), 2, { wall: '#9a6a4a', roof: C.tile }); B('barn', 'stable', -46, southOf(Z1, 6.2), 2, { wall: '#9a6a4a', roof: C.tile });
  fence(root, A.cols, -112, -524, -70, -524); fence(root, A.cols, -112, -498, -70, -498); fence(root, A.cols, -112, -524, -112, -498); fence(root, A.cols, -70, -524, -70, -514); fence(root, A.cols, -70, -508, -70, -498);
  for (const [x, z, r] of [[-104, -503, 0.3], [-99, -502, 1.2], [-78, -519, 0.6], [-52, -508, 0.2], [-38, -507, 1.5]]) { hay(root, x, z, r); circle(x, z, 0.6); } cart(root, -24, -506, 0.4); circle(-24, -506, 1.0); cart(root, -60, -503, 1.9); circle(-60, -503, 1.0);
  for (let i = 0; i < 4; i++) { const g = grp(root, -92 + i * 6, 0, -511, 0.3 * i); put(g, box(0.16, 1.0, 0.16), WOOD, 0, 0.5, 0); put(g, box(1.7, 0.12, 0.12), WOOD, 0, 1.0, 0); circle(-92 + i * 6, -511, 0.3); } // hitching posts
  // gate ward, east of the avenue: the slums. Small thatched houses packed three rows deep between the street and the wall
  for (let i = 0; i < 7; i++) { const x = 13 + i * 6.5; if (Math.abs(x - XE) > 6) B('cot', 'hovel', x, southOf(Z1, 4.6), 2, { roof: C.thatch, wall: ['#b9ab8c', '#a89a7c', '#c2b596'][i % 3] }); }
  for (let i = 0; i < 6; i++) B('cot', 'hovel', 70 + i * 6.5, southOf(Z1, 4.6), 2, { roof: C.thatch, wall: ['#a89a7c', '#b9ab8c', '#c2b596'][i % 3] });
  for (let i = 0; i < 12; i++) { const x = 15 + i * 7.6; if (Math.abs(x - XE) > 6) B('cot', 'hovel', x, -501.5, 0, { roof: C.thatch, wall: ['#c2b596', '#a89a7c', '#b9ab8c'][i % 3] }); }
  for (const [x, z] of [[20, -513], [34, -512.5], [47, -513.5], [72, -513], [88, -512.4], [103, -513.2]]) { barrel(root, x, z, 0.9); circle(x, z, 0.4); crate(root, x + 1.3, z + 0.4, 0.6, x); circle(x + 1.3, z + 0.4, 0.5); } for (const [x, z] of [[27, -512.6], [58, -508], [80, -513], [110, -507]]) brazier(x, z);

  // the market: shops along the south side, guild halls and the great inn along the north, the square between
  ['store', 'bake', 'store', 'smith', 'store', 'bake'].forEach((k, i) => { const x = [-50, -41.5, -33, 33, 41.5, 50][i]; B(k, 'shop', x, northOf(Z1, K[k][0].d), 0); });
  ['hall', 'hall', 'inn', 'hall', 'hall'].forEach((k, i) => { const x = [-50, -41, -27, 41, 50][i]; B(k, k === 'inn' ? 'greatInn' : 'guild', x, southOf(Z2, K[k][0].d), 2, k === 'hall' ? { wall: '#a39d92', roof: C.slate } : {}); });
  { const fx = 0, fz = -565; put(root, lathe([[3.4, 0], [3.4, 0.6], [3.1, 0.62], [3.0, 0.3], [0.01, 0.3]], 24), S1, fx, 0, fz); put(root, cyl(3.0, 3.0, 0.04, 24), WATER, fx, 0.46, fz); put(root, lathe([[0.7, 0], [0.5, 0.5], [0.34, 1.7], [0.5, 1.85], [1.3, 2.0], [1.35, 2.12], [0.3, 2.14], [0.22, 2.9], [0.4, 3.0], [0.7, 3.08], [0.01, 3.1]], 16), S3, fx, 0.3, fz); circle(fx, fz, 3.5); lowTop(0.62, 1);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39; bench(root, fx + Math.sin(a) * 6.2, fz + Math.cos(a) * 6.2, a + Math.PI); rect(fx + Math.sin(a) * 6.2 - 0.6, fx + Math.sin(a) * 6.2 + 0.6, fz + Math.cos(a) * 6.2 - 0.6, fz + Math.cos(a) * 6.2 + 0.6); lowTop(0.5, 1); if (i % 2) brazier(fx + Math.sin(a + 0.39) * 9, fz + Math.cos(a + 0.39) * 9); } }
  { const cloth = [C.cloth, '#3f6f8a', '#4d6b52', '#b98a3a', '#7a4a6a'], goods = [['#d8483c', '#e8a040', '#7fae3a'], ['#e8d9a8', '#b98a5a', '#ece4d2'], ['#8a5cc0', '#e8c040', '#d8483c'], ['#b98a5a', '#7fae3a', '#e8d9a8']]; let i = 0;
    for (const z of [-546, -556, -574, -584]) for (const x of [-24, -16, -8, 8, 16, 24]) { stall(root, x, z, cloth[i % 5], goods[i % 4]); rect(x - 1.3, x + 1.3, z - 0.6, z + 0.6); i++; }
    for (const x of [-36, 36]) for (const z of [-550, -565, -580]) { stall(root, x, z, cloth[i % 5], goods[i % 4]); rect(x - 1.3, x + 1.3, z - 0.6, z + 0.6); i++; }
    for (const [x, z] of [[-30, -545], [29, -571], [-12, -589], [13, -541.5], [-44, -572], [45, -558]]) { crate(root, x, z, 0.7, x); circle(x, z, 0.55); barrel(root, x + 1.1, z - 0.5); circle(x + 1.1, z - 0.5, 0.4); } cart(root, -47, -556, 1.2); circle(-47, -556, 1.0); cart(root, 48, -584, 0.3); circle(48, -584, 1.0); }

  // the west side: streets of houses
  for (const z of [-543, -551, -559, -567, -575, -583]) B('cot', 'house', westOf(XW, 4.6), z, 1); for (const z of [-611, -619, -627, -635, -643, -651]) B('cot', 'house', westOf(XW, 4.6), z, 1);
  for (const x of [-77, -85.5, -94, -102.5, -111]) B('two', 'townhouse', x, northOf(Z1, 5.2), 0); for (const x of [-78, -87, -96, -105]) B('two', 'townhouse', x, northOf(Z2, 5.2), 0); for (const x of [-79, -87, -95, -103, -111]) B('cot', 'house', x, southOf(Z2, 4.6), 2);
  for (const x of [-80, -90, -100, -110]) B('cot', 'house', x, southOf(Z3, 4.6), 2); for (const [x, z] of [[-73, -596], [-116, -596], [-73, -611], [-116, -648]]) trees.push([x, z, 'oak', 1]);
  // a back lane through the middle of each block, with houses down both sides
  pave(-92, Z1 - 9, -92, Z2 + 9, 3); pave(-92, Z2 - 10, -92, Z3 + 9, 3); for (const z of [-547, -555, -563, -571, -579]) { B('cot', 'house', westOf(-92, 4.6, 3), z, 1); B('cot', 'house', eastOf(-92, 4.6, 3), z, 3); } for (const z of [-617, -625, -633, -641]) { B('cot', 'house', westOf(-92, 4.6, 3), z, 1); B('cot', 'house', eastOf(-92, 4.6, 3), z, 3); }

  // the east side: the trades
  ['smith', 'barn', 'smith', 'bake', 'barn'].forEach((k, i) => B(k, k === 'barn' ? 'warehouse' : 'works', eastOf(XE, K[k][0].d), -544 - i * 9.6, 3, k === 'barn' ? { wall: '#8c6a4a' } : {})); ['barn', 'mill', 'barn', 'smith'].forEach((k, i) => B(k, k === 'barn' ? 'warehouse' : 'works', eastOf(XE, K[k][0].d), -612 - i * 10.4, 3, k === 'barn' ? { wall: '#8c6a4a' } : {}));
  ['smith', 'store', 'smith', 'bake'].forEach((k, i) => B(k, 'works', 78 + i * 9.5, northOf(Z1, K[k][0].d), 0)); ['barn', 'barn', 'barn'].forEach((k, i) => B(k, 'warehouse', 80 + i * 11.5, southOf(Z2, 6.2), 2, { wall: '#8c6a4a' })); ['store', 'smith', 'barn'].forEach((k, i) => B(k, 'works', 80 + i * 11, northOf(Z2, K[k][0].d), 0));
  pave(92, Z1 - 9, 92, Z2 + 9, 3); pave(92, Z2 - 10, 92, Z3 + 9, 3); ['smith', 'bake', 'smith', 'store'].forEach((k, i) => { B(k, 'works', westOf(92, K[k][0].d, 3), -548 - i * 9.4, 1); B(['bake', 'smith', 'store', 'smith'][i], 'works', eastOf(92, 5.6, 3), -548 - i * 9.4, 3); }); ['smith', 'store', 'bake'].forEach((k, i) => { B(k, 'works', westOf(92, K[k][0].d, 3), -620 - i * 9.4, 1); B(['store', 'smith', 'smith'][i], 'works', eastOf(92, 5.6, 3), -620 - i * 9.4, 3); });
  for (const [x, z] of [[92, -592.5], [92, -611], [76, -566], [108, -596]]) { crate(root, x, z, 0.8, x); circle(x, z, 0.6); barrel(root, x + 1, z + 0.5); circle(x + 1, z + 0.5, 0.4); }

  // the church ward: the church (its crypt is down the stair inside), and the graveyard behind it
  build('church', { x: -33, z: -613, rot: 0, w: 8.4, d: 10, h: 4.4, roof: C.slate, rise: 3.4, wall: '#c9c2b2', door: 0, wins: [[-2.8], [2.8], [0, 'e'], [0, 'w']], chimney: 0, shutter: '#5a5f7a', path: 0.3, local: true, cellarKind: 'crypt' }, 0, 'chapel', null, true, P => {
    const y = 0.45 + 4.4; put(P.top, lathe([[1.9, 0], [1.9, 4.6], [2.15, 4.9], [2.15, 5.4], [0.01, 5.4]], 4), mat('#c9c2b2'), 0, y + 1.2, 3.2, 0, Math.PI / 4); put(P.top, lathe([[2.5, 0], [1.7, 1.2], [0.7, 4.2], [0.03, 6.6]], 4), mat(C.slate), 0, y + 6.6, 3.2, 0, Math.PI / 4); for (let i = 0; i < 4; i++) put(P.top, box(0.6, 1.5, 0.12), mat('#1b1814'), Math.sin(i * TAU / 4) * 1.36, y + 4.6, 3.2 + Math.cos(i * TAU / 4) * 1.36, 0, i * TAU / 4); });
  fence(root, A.cols, -54, -622, -54, -654); fence(root, A.cols, -12, -622, -12, -654); fence(root, A.cols, -54, -654, -12, -654); fence(root, A.cols, -54, -622, -39, -622); fence(root, A.cols, -27, -622, -12, -622);
  for (let i = 0; i < 22; i++) { const x = -51 + (i % 6) * 7.2 + 1.2 * rnd(i, 3), z = -627 - Math.floor(i / 6) * 7 + rnd(i, 4), g = grp(root, x, 0, z, 0.2 * (rnd(i, 5) - 0.5)); if (i % 5 === 4) { put(g, box(0.9, 0.5, 1.9), S2, 0, 0.25, 0); put(g, box(1.0, 0.12, 2.0), S3, 0, 0.56, 0); rect(x - 0.5, x + 0.5, z - 1, z + 1); lowTop(0.62, 1); } else { put(g, lathe([[0.36, 0], [0.36, 0.7], [0.3, 0.9], [0.16, 1.0], [0.01, 1.02]], 10), i % 2 ? S2 : S3, 0, 0, 0).scale.z = 0.3; put(g, box(0.8, 0.1, 0.3), S2, 0, 0.05, 0); circle(x, z, 0.3); } }
  for (const [x, z] of [[-50, -650], [-16, -650], [-48, -632]]) trees.push([x, z, 'yew', 1.1]); for (const s of [1, -1]) brazier(-33 + s * 5.4, -606.4);

  // the barracks: two blocks on the street, and the drill yard behind them
  B('block', 'barracks', 19, northOf(Z2, 6.4), 0, { wall: '#a39d92', roof: C.slate }); B('block', 'barracks', 44, northOf(Z2, 6.4), 0, { wall: '#a39d92', roof: C.slate });
  fence(root, A.cols, 10, -618, 10, -654); fence(root, A.cols, 56, -618, 56, -654); fence(root, A.cols, 10, -654, 56, -654); fence(root, A.cols, 10, -618, 28, -618); fence(root, A.cols, 35, -618, 56, -618);
  for (let i = 0; i < 6; i++) { const x = 16 + (i % 3) * 9, z = -628 - Math.floor(i / 3) * 12, g = grp(root, x, 0, z, 0.5 * i); put(g, cyl(0.08, 0.1, 1.7, 6), WOOD, 0, 0.85, 0); put(g, box(1.3, 0.1, 0.1), WOOD, 0, 1.3, 0); put(g, lump(new THREE.CapsuleGeometry(0.26, 0.5, 3, 8), 0.03, 4), mat('#b79a55'), 0, 1.05, 0); put(g, lump(new THREE.IcosahedronGeometry(0.2, 1), 0.04, 5), mat('#b79a55'), 0, 1.75, 0); circle(x, z, 0.35); } // straw men to strike at
  for (let i = 0; i < 3; i++) { const x = 46 + i * 3.4, g = grp(root, x, 0, -650); put(g, cyl(0.06, 0.07, 1.5, 5), WOOD, -0.4, 0.7, 0.2, 0.25); put(g, cyl(0.06, 0.07, 1.5, 5), WOOD, 0.4, 0.7, 0.2, 0.25); const t = put(g, cyl(0.62, 0.62, 0.2, 18), mat('#d8c9a0'), 0, 1.1, 0, Math.PI / 2 - 0.25); put(t, cyl(0.4, 0.4, 0.21, 18), mat('#b9483a')); put(t, cyl(0.16, 0.16, 0.22, 12), mat('#e8c040')); rect(x - 0.7, x + 0.7, -650.5, -649.5); } // archery butts
  for (const x of [48, 52]) { const g = grp(root, x, 0, -623); for (const s of [-0.7, 0.7]) put(g, box(0.1, 1.5, 0.1), WOOD, s, 0.75, 0); for (const y of [0.5, 1.3]) put(g, box(1.5, 0.08, 0.08), WOOD, 0, y, 0); for (let i = 0; i < 4; i++) put(g, box(0.05, 1.5, 0.05), IRON, -0.5 + i * 0.33, 0.85, 0.07, 0.08); rect(x - 0.8, x + 0.8, -623.3, -622.7); } // racks of spears
  for (const [x, z] of [[13, -622], [53, -640], [13, -650]]) brazier(x, z);

  // ---- the castle: a second wall inside the first, its own moat and drawbridge, and the keep
  const CZ = -676, CW = -60, CE = 60, CH = 11;
  put(root, box(CE - CW + 8, 0.05, 6.4), WATER, 0, 0.03, CZ + 5.4); put(root, box(CE - CW + 8, 0.052, 3), mat('#2c6688', '#06141c'), 0, 0.045, CZ + 5.4); for (const s of [1, -1]) put(root, box(CE - CW + 8, 0.3, 0.5), S2, 0, 0.15, CZ + 5.4 + s * 3.4); bridge(0, CZ + 1.6, CZ + 9.2); rect(CW - 4, -3.05, CZ + 1.6, CZ + 9); rect(3.05, CE + 4, CZ + 1.6, CZ + 9);
  wall(CW, CZ, -11.5, CZ, CH, TH, 1); wall(11.5, CZ, CE, CZ, CH, TH, 1); wall(CW, N, CW, CZ, CH, TH, 1); wall(CE, N, CE, CZ, CH, TH, -1); gatehouse(0, CZ, CH + 2, true, 1); rect(-11.5, -3.3, CZ - 2.1, CZ + 2.1); rect(3.3, 11.5, CZ - 2.1, CZ + 2.1);
  tower(CW, CZ, 4.6, CH + 6, true, 1); tower(CE, CZ, 4.6, CH + 6, true, 2); for (const x of [-34, 34]) tower(x, CZ, 3.4, CH + 3.5, false, x); for (const x of [CW, CE]) tower(x, -712, 3.4, CH + 3.5, true, x);
  pave(0, CZ - 2, 0, -706, 6); pave(-44, -700, 44, -700, 4);
  build('keep', { x: 0, z: -716, rot: 0, w: 11, d: 9, h: 3.4, upper: 3.0, roof: C.slate, rise: 1.4, wall: '#8f8a80', door: 0, wins: [[-3.6], [3.6], [-3.2, 'u'], [0, 'u'], [3.2, 'u']], chimney: 0, shutter: '#44474c', path: 0.3 }, 0, 'hall', 'bedroom', true);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = sx * 7.6, z = -716 + sz * 6.6; put(root, lathe([[2.1, -1], [1.9, 1], [1.8, 12.6], [2.1, 13.2], [2.1, 13.9], [0.01, 13.9]], 14), S1, x, 0, z); for (let k = 0; k < 7; k++) put(root, box(0.9, 1.0, 0.5), S3, x + Math.sin(k / 7 * TAU) * 1.9, 14.4, z + Math.cos(k / 7 * TAU) * 1.9, 0, k / 7 * TAU); if (sx * sz > 0) put(root, lathe([[2.5, 0], [1.9, 0.7], [0.8, 2.6], [0.03, 4.4]], 14), SLATE, x, 14.9, z); circle(x, z, 2.2); } // a turret at each corner of the keep, standing clear of its walls
  { const g = grp(root, -7.6, 0, -722.6); put(g, cyl(0.07, 0.1, 7, 6), IRON, 0, 22.6, 0); put(g, new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(4.6, -0.2), new THREE.Vector2(3.8, -1.0), new THREE.Vector2(4.6, -1.8), new THREE.Vector2(0, -2.0)])), new THREE.MeshLambertMaterial({ color: '#8c3b2c', side: THREE.DoubleSide }), 0.09, 25.8, 0, 0, -0.5); }
  B('smith', 'armoury', -36, -708, 0, { wall: '#8f8a80', roof: C.slate }); B('hall', 'guardhouse', 36, -708, 0, { wall: '#8f8a80', roof: C.slate }); B('barn', 'castleStable', -36, -732, 0, { wall: '#8c6a4a', roof: C.slate }); B('store', 'castleStore', 36, -732, 0, { wall: '#8f8a80', roof: C.slate });
  for (const [x, z] of [[-9, -686], [9, -686], [-18, -702], [18, -702], [-9, -708], [9, -708]]) brazier(x, z); for (let z = N + 14; z < CZ - 8; z += 16) { torch(CW + 1.55, 3.4, z, Math.PI / 2); torch(CE - 1.55, 3.4, z, -Math.PI / 2); }
  { const x = 20, z = -690; put(root, lathe([[1.1, 0], [1.1, 0.8], [0.85, 0.82], [0.85, 0.2], [0.01, 0.2]], 14), S2, x, 0, z); for (const s of [1, -1]) put(root, box(0.12, 1.6, 0.12), WOOD, x + s * 0.95, 1.6, z); put(root, box(2.2, 0.12, 0.12), WOOD, x, 2.4, z); put(root, new THREE.ConeGeometry(1.5, 0.8, 4), SLATE, x, 2.9, z, 0, Math.PI / 4); circle(x, z, 1.2); lowTop(0.82, 1); } // the castle's well

  bake(root, scene);
  // where the townsfolk of the city walk: along the avenue, the three cross streets and the two side streets
  return { ways: [[[AV, S - 6], [AV, Z1], [AV, Z2], [AV, Z3 - 2]], [[W + 8, Z1], [XW, Z1], [-4, Z1], [XE, Z1], [E - 8, Z1]], [[W + 8, Z2], [XW, Z2], [4, Z2], [XE, Z2], [E - 8, Z2]], [[W + 8, Z3], [XW, Z3], [0, Z3 + 1], [XE, Z3], [E - 8, Z3]], [[XW, S - 8], [XW, Z1], [XW, Z2], [XW, Z3]], [[XE, S - 8], [XE, Z1], [XE, Z2], [XE, Z3]], [[-30, -550], [-30, -580], [30, -580], [30, -550]]] };
}
