// The city beyond the gate at the top of the pass. See docs/CITY.md for the design this follows: one hub by the gate, a hill
// of terraces above it, a sunk quarter below it, and ways that loop back to the hub through gates that open from one side only.
//
// The lie of the ground (which square is at what height, and where the ramps and stairs run) is in land.js (TERRACES, RAMPS),
// so that walking, the camera and everything else agree with what is drawn here. This file lays the paving and the
// retaining walls that follow from it, and stands the city on it: walls, towers, gates, streets, buildings and their dressing.
// Every building is put up by the village's own builder (town.js), so every door is open and every room is real.
// Nothing here has a story yet: no quests, no trade, nobody to talk to. Names are plain placeholders.
import * as THREE from 'three';
import { GATE, CITY, EDGE, landY, cellY, CITY_GRID, RAMPS } from './land.js';

export function buildCity(A) {
  const { scene, rect, circle, lowTop, build, put, mat, box, cyl, lathe, lump, grp, bake, C, lamp, bench, stall, barrel, crate, hay, cart, fence, RD, trees } = A;
  const root = new THREE.Group(), TAU = Math.PI * 2, { x0: W, x1: E, z0: N, z1: S } = CITY, { size: G, nx: NX, nz: NZ, ramp: rampAt } = CITY_GRID;
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const S1 = mat('#8f8a80'), S2 = mat('#7d786f'), S3 = mat('#a39d92'), PALE = mat('#c9c4b6'), SLATE = mat('#525863'), IRON = mat('#2a2c30'), WOOD = mat('#5a4230'), FLAME = mat('#ffb648', '#d0701c'), WATER = mat('#3f7f9f', '#0a1c26'), GOLD = mat('#b08d3c');
  // things made for level ground (lamps, stalls, benches...) are stood on a terrace by giving them a parent at its height
  const levels = new Map(), on = y => { if (!levels.has(y)) levels.set(y, grp(root, 0, y, 0)); return levels.get(y); }, at = (x, z) => on(landY(x, z));
  const out = {};

  // ---- the ground of the city: paving in squares, each at its own height, and a wall of stone wherever two squares differ
  const gates = [];
  { const P = [], Cc = [], WP = [], WC = [], c = new THREE.Color(), tint = { '-6.2': '#3a4a4a', '-5': '#5d5a52', 0: '#6f6a60', 7: '#7d776b', 14: '#8a8477', 22: '#96907f' };
    const corner = (i, j, a, b) => cellY(i, j, W + (i + a) * G, N + (j + b) * G), quad = (arr, col, p, k) => { for (const q of [0, 1, 2, 0, 2, 3]) { arr.push(...p[q]); col.push(c.r * k[q], c.g * k[q], c.b * k[q]); } };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = W + i * G, z = N + j * G, r = rampAt(i, j), h = [corner(i, j, 0, 0), corner(i, j, 0, 1), corner(i, j, 1, 1), corner(i, j, 1, 0)];
      if (r >= 0) c.set(RAMPS[r][9] ? ((Math.floor((RAMPS[r][4] === 'x' ? x : z) / G) % 2) ? '#8d877a' : '#7a7468') : '#6a655c'); else c.set(tint[h[0]] || '#6f6a60').multiplyScalar(0.9 + 0.2 * rnd(i * 7 + j * 131, 5)); // paving stones, no two quite alike; stairs in alternate bands
      quad(P, Cc, [[x, h[0], z], [x, h[1], z + G], [x + G, h[2], z + G], [x + G, h[3], z]], [1, 1, 1, 1]);
      // the faces between this square and the next one east, and the next one south
      for (const [di, dj, pa, pb] of [[1, 0, [1, 0], [1, 1]], [0, 1, [0, 1], [1, 1]]]) { const i2 = i + di, j2 = j + dj; if (i2 >= NX || j2 >= NZ) continue;
        const a0 = corner(i, j, pa[0], pa[1]), a1 = corner(i, j, pb[0], pb[1]), b0 = corner(i2, j2, pa[0] - di, pa[1] - dj), b1 = corner(i2, j2, pb[0] - di, pb[1] - dj); if (Math.abs(a0 - b0) < 0.02 && Math.abs(a1 - b1) < 0.02) continue;
        const x0 = W + (i + pa[0]) * G, z0 = N + (j + pa[1]) * G, x1 = W + (i + pb[0]) * G, z1 = N + (j + pb[1]) * G, lo = Math.min(a0, a1, b0, b1); c.set('#8a857b').multiplyScalar(0.86 + 0.14 * rnd(i * 3 + j * 17, 9));
        quad(WP, WC, [[x0, a0, z0], [x1, a1, z1], [x1, b1, z1], [x0, b0, z0]], [a0 > b0 ? 1 : 0.62, a1 > b1 ? 1 : 0.62, b1 > a1 ? 1 : 0.62, b0 > a0 ? 1 : 0.62]); // darker towards its foot
        if (Math.max(Math.abs(a0 - b0), Math.abs(a1 - b1)) > 0.55) { if (di) rect(x0 - 0.12, x0 + 0.12, z0, z1); else rect(x0, x1, z0 - 0.12, z0 + 0.12); // too high to step: it stops you
          if (Math.max(a0, b0) - lo > 3 && (di ? j : i) % 4 === 0) { const top = Math.max(a0, b0), s = a0 > b0 ? 1 : -1, bx = di ? x0 + s * 0.3 : x0 + 1, bz = di ? z0 + 1 : z0 + s * 0.3; put(root, lathe([[0.62, 0], [0.5, (top - lo) * 0.6], [0.3, (top - lo) * 0.7], [0.3, top - lo - 0.1], [0.01, top - lo]], 4), S2, bx, lo, bz, 0, Math.PI / 4); } } } } // a buttress every few paces up a tall face
    const mesh = (pos, col, side, def) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side })); m.material.defines = def ? { NO_SEE: 1, SURF: 8 } : { SURF: 1 }; m.receiveShadow = true; scene.add(m); return m; };
    out.ground = mesh(P, Cc, THREE.FrontSide, true); mesh(WP, WC, THREE.DoubleSide, false); }

  // ---- stonework (each piece takes the height it stands at)
  const torch = (x, y, z, ry = 0) => { const g = grp(root, x, y, z, ry); put(g, box(0.07, 0.07, 0.5), IRON, 0, 0, 0.25); put(g, lathe([[0.02, 0], [0.1, 0.05], [0.13, 0.3], [0.1, 0.34]], 8), IRON, 0, 0, 0.5); put(g, lathe([[0.09, 0], [0.12, 0.12], [0.07, 0.3], [0.01, 0.5]], 7), FLAME, 0, 0.3, 0.5); };
  const brazier = (x, z) => { const g = grp(at(x, z), x, 0, z); for (let i = 0; i < 3; i++) put(g, cyl(0.03, 0.04, 1.15, 5), IRON, Math.cos(i * TAU / 3) * 0.2, 0.55, Math.sin(i * TAU / 3) * 0.2, 0.18 * Math.sin(i * TAU / 3), 0, -0.18 * Math.cos(i * TAU / 3)); put(g, lathe([[0.05, 0], [0.3, 0.12], [0.36, 0.34], [0.32, 0.38]], 10), IRON, 0, 1.05, 0); put(g, lathe([[0.26, 0], [0.3, 0.16], [0.16, 0.42], [0.02, 0.7]], 8), FLAME, 0, 1.36, 0); circle(x, z, 0.35); };
  const lampAt = (x, z) => { lamp(at(x, z), x, z); circle(x, z, 0.15); };
  // a run of wall standing at height y: a walk on top, teeth on the side that looks out, a rail on the other
  const wall = (ax, az, bx, bz, y, h, t, side, M = S1) => { const L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax), g = grp(root, (ax + bx) / 2, y, (az + bz) / 2, ry);
    put(g, lump(new THREE.BoxGeometry(L, h + 1, t, Math.max(2, Math.round(L / 4)), 4, 1), 0.004, 2), M, 0, (h - 1) / 2, 0); put(g, box(L, 0.45, t + 0.5), S2, 0, h - 0.2, 0); for (let i = 1; i < Math.round(h / 1.5); i++) put(g, box(L, 0.05, t + 0.05), S2, 0, i * 1.5, 0);
    const n = Math.floor(L / 2.3); for (let i = 0; i < n; i++) put(g, box(1.25, 1.25, 0.7), S3, (i + 0.5) / n * L - L / 2, h + 0.62, side * (t / 2 - 0.1)); if (t > 1.5) put(g, box(L, 0.5, 0.4), S3, 0, h + 0.25, -side * (t / 2 - 0.05));
    rect(Math.min(ax, bx) - (ax === bx ? t / 2 : 0), Math.max(ax, bx) + (ax === bx ? t / 2 : 0), Math.min(az, bz) - (az === bz ? t / 2 : 0), Math.max(az, bz) + (az === bz ? t / 2 : 0)); };
  // a round tower: a spreading foot (dn below where it stands), a walk carried out on a course of stone, and (some) a cap
  const tower = (x, z, y, r, h, cap, i = 0, dn = 1, M = S1) => { const g = grp(root, x, y, z); put(g, lathe([[r * 1.18, -dn], [r * 1.1, 0.6], [r, 4], [r, h - 1.6], [r * 1.14, h - 0.8], [r * 1.16, h], [r * 0.9, h], [r * 0.9, h - 0.5], [0.01, h - 0.5]], 18), M);
    const n = Math.round(TAU * r / 2.2); for (let k = 0; k < n; k++) put(g, box(1.15, 1.25, 0.7), S3, Math.sin(k / n * TAU) * r * 1.02, h + 0.62, Math.cos(k / n * TAU) * r * 1.02, 0, k / n * TAU);
    if (cap) put(g, lathe([[r * 1.32, 0], [r * 1.02, r * 0.32], [r * 0.48, r * 1.05], [0.03, r * (cap > 1 ? 2.6 : 1.7)]], 18), SLATE, 0, h + 1.2, 0); for (let k = 0; k < 3; k++) { const a = i * 1.7 + k * 2.1; put(g, box(0.3, 1.4, 0.2), mat('#1b1814'), Math.sin(a) * r, h * (0.35 + 0.18 * k), Math.cos(a) * r, 0, a); }
    circle(x, z, r + 0.4); };
  // a gatehouse across a way that runs north-south: two towers, the arch between them, a chamber over it
  const gatehouse = (x, z, y, h, dn = 1, M = S1) => { for (const s of [1, -1]) tower(x + s * 7.4, z, y, 4.3, h + 5, true, s + 2, dn, M); const g = grp(root, x, y, z);
    put(g, box(10.6, h - 6.4, 4.2), M, 0, 7 + (h - 6.4) / 2 - 0.3, 0); put(g, box(11, 0.5, 4.8), S2, 0, h + 0.2, 0); for (let i = 0; i < 4; i++) for (const s of [1, -1]) put(g, box(1.25, 1.25, 0.7), S3, -3.6 + i * 2.4, h + 1.05, s * 2.0);
    put(g, new THREE.CylinderGeometry(3.3, 3.3, 4.3, 20, 1, false, 0, Math.PI), S2, 0, 6.2, 0, Math.PI / 2, Math.PI / 2); for (const s of [1, -1]) put(g, box(0.7, 6.4, 4.2), S2, s * 3.45, 3.2, 0);
    for (const s of [1, -1]) { torch(x + s * 3.3, y + 3.4, z + 2.1, 0); torch(x + s * 3.3, y + 3.4, z - 2.1, Math.PI); } rect(x - 11.5, x - 3.3, z - 2.1, z + 2.1); rect(x + 3.3, x + 11.5, z - 2.1, z + 2.1); };
  // a portcullis that is down across a way, and goes up for good when it is worked from the right side.
  // from: -1 if it can only be worked from the north of it, +1 from the south, 0 from either.
  const portcullis = (id, x, z, w, from, posts = true) => { const y = Math.max(landY(x, z - 0.6), landY(x, z + 0.6)), g = new THREE.Group(); g.position.set(x, y, z); const n = Math.round(w / 0.8); for (let i = 0; i <= n; i++) put(g, box(0.13, 4.6, 0.13), IRON, -w / 2 + i * w / n, 2.3, 0); for (let i = 0; i < 4; i++) put(g, box(w, 0.13, 0.15), IRON, 0, 0.5 + i * 1.25, 0); for (let i = 0; i <= n; i++) put(g, new THREE.ConeGeometry(0.1, 0.3, 4), IRON, -w / 2 + i * w / n, -0.1, 0, Math.PI);
    scene.add(g); if (posts) { for (const s of [1, -1]) { put(root, lathe([[0.75, 0], [0.62, 0.4], [0.55, 4.9], [0.75, 5.1], [0.75, 5.6], [0.01, 5.6]], 4), S1, x + s * (w / 2 + 0.5), y, z, 0, Math.PI / 4); circle(x + s * (w / 2 + 0.5), z, 0.7); } put(root, box(w + 2.4, 0.7, 1.3), S2, x, y + 5.5, z); }
    const col = { t: 'b', x0: x - w / 2, x1: x + w / 2, z0: z - 0.3, z1: z + 0.3 }; A.cols.push(col); gates.push({ id, x, z, y, from, g, col, w }); };
  const bridge = (x, z0, z1) => { const n = Math.ceil((z1 - z0) / 0.45); for (let i = 0; i < n; i++) put(root, box(6.2, 0.14, 0.4), mat(i % 2 ? '#8a6a42' : '#7a5c38'), x, 0.2, z0 + 0.22 + i * (z1 - z0) / n, 0, 0.02 * Math.sin(i * 7)); for (const s of [1, -1]) { put(root, box(0.22, 0.3, z1 - z0), WOOD, x + s * 3.0, 0.32, (z0 + z1) / 2); const c = put(root, box(0.07, 0.07, 9), IRON, x + s * 2.9, 3.6, z0 + 3.6); c.rotation.x = -0.86; } };
  // a street: paler setts with a gutter line each side (and it puddles after rain)
  const PV = [], pave = (ax, az, bx, bz, w) => { PV.push(az === bz ? [Math.min(ax, bx), Math.max(ax, bx), az - w / 2, az + w / 2] : [ax - w / 2, ax + w / 2, Math.min(az, bz), Math.max(az, bz)]); const y = landY((ax + bx) / 2, (az + bz) / 2); if (!y) RD.push([ax, az, bx, bz, w]); const L = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax), g = grp(root, (ax + bx) / 2, y + 0.012, (az + bz) / 2, ry); put(g, box(L, 0.02, w), mat('#8f897c')); for (const s of [1, -1]) put(g, box(L, 0.03, 0.16), S2, 0, 0.004, s * w / 2); };
  // a statue on a plinth: a robed figure with a raised arm and a staff (h tall)
  const statue = (x, z, h, ry = 0) => { const g = grp(at(x, z), x, 0, z, ry), k = h / 6; put(g, lathe([[1.5, 0], [1.5, 0.5], [1.2, 0.6], [1.1, 1.8], [1.3, 1.9], [1.3, 2.2], [0.01, 2.2]], 8), S2); put(g, lathe([[0.75, 0], [0.5, 1.2], [0.42, 2.4], [0.5, 3.0], [0.34, 3.5], [0.16, 3.7], [0.01, 3.72]], 10), PALE, 0, 2.2, 0).scale.set(k, k, k * 0.8);
    put(g, lump(new THREE.IcosahedronGeometry(0.3, 1), 0.03, 4), PALE, 0, 2.2 + 4.0 * k, 0).scale.setScalar(k); const arm = put(g, lathe([[0.12, 0], [0.1, 1.5], [0.01, 1.6]], 6), PALE, 0.36 * k, 2.2 + 3.3 * k, 0.1); arm.rotation.z = -0.7; arm.scale.setScalar(k); put(g, lathe([[0.03, 0], [0.03, 2.6], [0.01, 2.9]], 5), GOLD, 1.5 * k, 2.2 + 3.6 * k, 0.1).scale.setScalar(k); circle(x, z, 1.6); };

  // ---- the way down from the pass, the moat and the drawbridge
  { const z0 = GATE - 8, z1 = S + 9.5, n = 46, g = new THREE.PlaneGeometry(6.4, z0 - z1, 1, n).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, landY(0, (z0 + z1) / 2 + p.getZ(i)) + 0.16); g.computeVertexNormals(); put(root, g, mat('#8f897c'), 0, 0, (z0 + z1) / 2);
    for (let z = z1 + 1.6, i = 0; z < z0; z += 3.2, i++) for (const s of [1, -1]) { const y = landY(0, z); put(root, box(0.7, 2.6, 3.3), S1, s * 3.5, y + 0.1, z); if (i % 2) put(root, box(0.8, 0.5, 1.4), S3, s * 3.5, y + 1.6, z); if (i % 5 === 2) torch(s * 3.15, y + 1.5, z, s > 0 ? -Math.PI / 2 : Math.PI / 2); }
    rect(-EDGE - 3, -3.15, z1, z0); rect(3.15, EDGE + 3, z1, z0); }
  put(root, box(E - W + 60, 0.05, 7.4), WATER, 0, 0.03, S + 5.8); put(root, box(E - W + 60, 0.052, 3.6), mat('#2c6688', '#06141c'), 0, 0.045, S + 5.8); for (const s of [1, -1]) put(root, lump(box(E - W + 60, 0.5, 0.9), 0.03, 1.3), mat('#6a5a3e'), 0, 0.05, S + 5.8 + s * 4.0);
  bridge(0, S + 1.6, S + 10); rect(W - 30, -3.05, S + 1.5, S + 10); rect(3.05, E + 30, S + 1.5, S + 10);

  // ---- the outer wall. It climbs the hill with the city: each stretch stands on its own terrace and rises nine above it.
  const H = 9, TH = 3, BANDS = [[S, -574, 0], [-574, -644, 7], [-644, N, 14]];
  wall(W, S, -11.5, S, 0, H, TH, 1); wall(11.5, S, E, S, 0, H, TH, 1); wall(W, N, E, N, 14, H, TH, -1); gatehouse(0, S, 0, H + 2);
  for (const [za, zb, y] of BANDS) { wall(W, zb, W, za, y, H, TH, 1); wall(E, zb, E, za, y, H, TH, -1); }
  [[W, S, 0], [E, S, -5], [W, N, 14], [E, N, 14]].forEach(([x, z, y], i) => tower(x, z, y, 5.2, H + 6 + (y < 0 ? 5 : 0), true, i, 2)); for (const x of [-84, -46, 46, 84]) { tower(x, S, x > 50 ? -5 : 0, 3.6, H + 3.5 + (x > 50 ? 5 : 0), x % 3 === 0, x, 2); tower(x, N, 14, 3.6, H + 3.5, true, x, 2); }
  for (const [z, y] of [[-574, 0], [-644, 7], [-696, 14]]) for (const x of [W, E]) tower(x, z, y, 4.2, H + 11, 2, z, 2); // where the wall steps up, a taller tower with a steeper cap
  for (let x = W + 14; x < 50; x += 19) if (Math.abs(x) > 14) torch(x, 3.2, S - 1.55, Math.PI);

  // ---- the buildings. Shapes that are known to work in the village, in the city's stone and slate; plain placeholder names.
  const STONE = ['#b3ab9b', '#a9a294', '#bdb5a4'], SHUT = ['#4d6b52', '#5a5f7a', '#7a4a3a', '#44474c'], RF = [C.slate, C.tile, C.slate, C.tile]; let bn = 0;
  const K = { cot: [{ w: 5.6, d: 4.6, h: 2.4, rise: 1.6, door: 1.0, wins: [[-1.1]], chimney: -1 }, 'home'], two: [{ w: 6.4, d: 5.2, h: 2.6, upper: 2.3, rise: 1.9, door: 1.2, wins: [[-1.4], [-1.6, 'u'], [1.6, 'u']], chimney: -1 }, 'homeup', 'bedroom'],
    hall: [{ w: 7, d: 5.6, h: 2.8, upper: 2.3, rise: 1.9, door: 0, wins: [[-2.2], [2.2], [-1.8, 'u'], [1.8, 'u']], chimney: -1 }, 'hall', 'study'], inn: [{ w: 9, d: 6.4, h: 2.7, upper: 2.4, rise: 2.3, door: 1.6, wins: [[-2.6], [-0.6], [-2.8, 'u'], [0, 'u'], [2.8, 'u']], chimney: -1 }, 'inn', 'innup', true],
    block: [{ w: 9, d: 6.4, h: 2.7, upper: 2.4, rise: 2.0, door: 0, wins: [[-2.8], [2.8], [-2.8, 'u'], [0, 'u'], [2.8, 'u']], chimney: -1 }, 'hall', 'innup'], store: [{ w: 7, d: 5.6, rise: 1.6, door: -1.6, wins: [[1.3], [0, 'w']], chimney: 1 }, 'store'],
    smith: [{ w: 6.4, d: 5.4, rise: 1.7, door: -1.2, wins: [[1.4]], chimney: 1 }, 'smithy'], bake: [{ w: 6.4, d: 5.0, rise: 1.7, door: -1.2, wins: [[1.4]], chimney: 1 }, 'bakery'], barn: [{ w: 8.4, d: 6.2, h: 3.4, rise: 2.4, door: 0, wins: [], chimney: 0 }, 'barn'], mill: [{ w: 6.6, d: 6.0, h: 3.6, rise: 2.2, door: 0, wins: [[-2.0], [2.0]], chimney: 0 }, 'mill'] };
  // put one up: what, its name, where its middle is, which way its door faces (0 south, 1 east, 2 north, 3 west), and anything to change
  const B = (kind, name, x, z, rot, o = {}, extra) => { const [shape, k0, k1, cellar] = K[kind], n = bn++; build(name + n, { ...shape, x, z, y: landY(x, z), rot, roof: RF[n % 4], wall: STONE[n % 3], shutter: SHUT[n % 4], path: 0.3, ...o }, 0, k0, k1, cellar || o.cellar, extra); };
  const northOf = (z, d, w = 5) => z - w / 2 - d / 2 - 0.7, southOf = (z, d, w = 5) => z + w / 2 + d / 2 + 0.7, westOf = (x, d, w = 4.5) => x - w / 2 - d / 2 - 0.7, eastOf = (x, d, w = 4.5) => x + w / 2 + d / 2 + 0.7;
  const goods = (x, z, s = 0) => { crate(at(x, z), x, z, 0.7, x + s); circle(x, z, 0.55); barrel(at(x, z), x + 1.1, z - 0.5); circle(x + 1.1, z - 0.5, 0.4); };

  // ======== THE LOWER TOWN (the hub): the gate, the hearth-fountain, and the foot of the great stair with its gate shut
  pave(0, S - 2, 0, -560, 7); pave(-108, -530, 44, -530, 5); pave(-104, -552, 44, -552, 3);
  { const fx = 0, fz = -530, g = on(0); put(g, lathe([[3.4, 0], [3.4, 0.6], [3.1, 0.62], [3.0, 0.3], [0.01, 0.3]], 24), S1, fx, 0, fz); put(g, cyl(3.0, 3.0, 0.04, 24), WATER, fx, 0.46, fz); put(g, lathe([[0.7, 0], [0.5, 0.5], [0.34, 1.7], [0.5, 1.85], [1.3, 2.0], [1.35, 2.12], [0.3, 2.14], [0.22, 2.9], [0.4, 3.0], [0.7, 3.08], [0.01, 3.1]], 16), S3, fx, 0.3, fz); put(g, lathe([[0.2, 0], [0.26, 0.12], [0.14, 0.4], [0.02, 0.7]], 8), FLAME, fx, 3.4, fz); circle(fx, fz, 3.5); lowTop(0.62, 1);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.52, x = fx + Math.sin(a) * 6.4, z = fz + Math.cos(a) * 6.4; if (Math.abs(x) < 4) continue; bench(g, x, z, a + Math.PI); rect(x - 0.6, x + 0.6, z - 0.6, z + 0.6); lowTop(0.5, 1); } for (const [x, z] of [[-7, -523], [7, -523], [-7, -537], [7, -537]]) brazier(x, z); }
  B('inn', 'gateInn', -14, southOf(-530, 6.4), 2); B('barn', 'stable', -32, southOf(-530, 6.2), 2, { wall: '#9a6a4a', roof: C.tile }); B('barn', 'stable', -46, southOf(-530, 6.2), 2, { wall: '#9a6a4a', roof: C.tile });
  fence(root, A.cols, -112, -524, -70, -524); fence(root, A.cols, -112, -498, -70, -498); fence(root, A.cols, -112, -524, -112, -498); fence(root, A.cols, -70, -524, -70, -514); fence(root, A.cols, -70, -508, -70, -498);
  for (const [x, z, r] of [[-104, -503, 0.3], [-99, -502, 1.2], [-78, -519, 0.6], [-52, -508, 0.2], [-38, -507, 1.5]]) { hay(root, x, z, r); circle(x, z, 0.6); } cart(root, -24, -506, 0.4); circle(-24, -506, 1.0); cart(root, -60, -503, 1.9); circle(-60, -503, 1.0);
  ['store', 'bake', 'store'].forEach((k, i) => B(k, 'shop', 14 + i * 9, southOf(-530, K[k][0].d), 2));
  for (const x of [-20, -29, -38, -47, -56, -65, -74, -83]) B('two', 'townhouse', x, northOf(-530, 5.2), 0); for (const x of [13, 22, 31, 40]) B('cot', 'house', x, northOf(-530, 4.6), 0);
  for (const x of [-24, -36, -48, -60, -72, -84, 16, 28, 40]) B('cot', 'house', x, northOf(-552, 4.6, 3), 0); for (const x of [-18, -30, -42, -54, -66, -78, -90, 14, 26, 38]) B('cot', 'house', x, -568.6, 0);
  for (const [x, z] of [[-96, -530], [-40, -527], [-10, -545], [10, -545], [-100, -561], [48, -563], [75, -565], [92, -566]]) lampAt(x, z + 3); for (const [x, z] of [[-106, -540], [50, -548], [70, -560], [86, -562]]) goods(x, z);
  portcullis('stair', 0, -574, 12, -1); for (const s of [1, -1]) { statue(s * 10.5, -562, 5, s > 0 ? -0.5 : 0.5); brazier(s * 7.6, -558.5); }
  portcullis('side', 63, -574, 6, -1);

  // ======== THE CANAL QUARTER (sunk below the lower town): poor houses on the quays, the footbridge, the mouth of the old vault
  put(root, box(8, 0.05, 60), WATER, 88, -5.5, -526); for (const z of [-500, -512, -540, -550]) { const g = grp(root, 88 + (z % 3 ? 1.6 : -1.4), -5.45, z, z); put(g, lathe([[0.01, 0], [0.7, 0.1], [0.75, 0.45], [0.6, 0.5], [0.55, 0.2], [0.01, 0.16]], 8), WOOD).scale.set(1, 1, 2.6); } // the canal, and boats on it
  for (const z of [-502, -510, -518, -541, -549]) { B('cot', 'hovel', westOf(82, 4.6, 3), z, 1, { roof: C.thatch, wall: '#b9ab8c' }); B('cot', 'hovel', eastOf(94, 4.6, 3), z, 3, { roof: C.thatch, wall: '#a89a7c' }); }
  for (const z of [-503, -512, -546]) B('cot', 'hovel', 62.5, z, 1, { roof: C.thatch, wall: '#c2b596' }); for (const z of [-504, -514, -524, -534]) B('cot', 'hovel', 106, z, 1, { roof: C.thatch, wall: '#b9ab8c' });
  for (const [x, z] of [[70, -528], [96.5, -528], [70, -500], [112, -546]]) brazier(x, z); for (const [x, z] of [[58, -521], [72, -538], [116, -500], [118.6, -552], [118.2, -554.4], [108.4, -553.6]]) goods(x, z, 1); // (the last three stand in front of the mouth of the old vault)
  for (const s of [1, -1]) put(root, box(0.2, 0.9, 4), WOOD, 88 + s * 3.9, -4.6, -528); // the rails of the footbridge
  // the old vault: where the cut runs deep it is roofed over with slabs, so from above it is only paving, and from inside it is a tunnel
  for (const [z0, z1, y] of [[-566, -556, 0], [-600, -574, 7]]) { for (let z = z0 + 1; z < z1; z += 2) put(root, box(6.6, 0.3, 2.02), z % 4 ? S2 : S1, 113, y - 0.14, z); for (let z = z0 + 2; z < z1; z += 6) { put(root, new THREE.TorusGeometry(2.9, 0.3, 6, 12, Math.PI), S2, 113, y - 3.1, z); torch(110.3, y - 3.4, z + 2, Math.PI / 2); } }

  // ======== THE MARKET TERRACE: the square with its stalls and its statue, shops, guild halls, the great inn; houses west, trades east
  pave(-58, -608, 58, -608, 6); pave(0, -576, 0, -630, 7); pave(-62, -642, -62, -576, 4.5); pave(62, -642, 62, -576, 4.5); pave(-92, -636, -92, -582, 3); pave(86, -624, 86, -580, 3);
  statue(0, -608, 9); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.39, x = Math.sin(a) * 6, z = -608 + Math.cos(a) * 6; if (Math.abs(x) < 3.6) continue; bench(on(7), x, z, a + Math.PI); rect(x - 0.6, x + 0.6, z - 0.6, z + 0.6); lowTop(0.5, 1); }
  { const cloth = [C.cloth, '#3f6f8a', '#4d6b52', '#b98a3a', '#7a4a6a'], stock = [['#d8483c', '#e8a040', '#7fae3a'], ['#e8d9a8', '#b98a5a', '#ece4d2'], ['#8a5cc0', '#e8c040', '#d8483c'], ['#b98a5a', '#7fae3a', '#e8d9a8']]; let i = 0;
    for (const z of [-590, -598, -618, -626]) for (const x of [-34, -24, -14, 14, 24, 34]) { stall(on(7), x, z, cloth[i % 5], stock[i % 4]); rect(x - 1.3, x + 1.3, z - 0.6, z + 0.6); i++; } for (const [x, z] of [[-44, -600], [44, -616], [-20, -604], [21, -612]]) goods(x, z); for (const [x, z] of [[-9, -594], [9, -594], [-9, -622], [9, -622], [-46, -608], [46, -608]]) brazier(x, z); }
  ['store', 'bake', 'store', 'smith', 'store', 'bake'].forEach((k, i) => B(k, 'shop', [-52, -43, -34, 34, 43, 52][i], -574 - K[k][0].d / 2 - 1.2, 2));
  ['hall', 'hall', 'inn', 'hall', 'hall', 'hall'].forEach((k, i) => B(k, k === 'inn' ? 'greatInn' : 'guild', [-52, -43, -29, 24, 34, 44][i], -644 + K[k][0].d / 2 + 1.2, 0, k === 'hall' ? { wall: '#a39d92', roof: C.slate } : {}));
  for (const z of [-584, -592, -600, -616, -624, -632]) B('cot', 'house', westOf(-62, 4.6), z, 1); for (const z of [-588, -596, -604, -612, -620, -628]) { B('cot', 'house', westOf(-92, 4.6, 3), z, 1); B(z % 16 ? 'cot' : 'two', 'house', eastOf(-92, z % 16 ? 4.6 : 5.2, 3), z, 3); }
  for (const x of [-104, -113]) B('two', 'townhouse', x, -644 + 3.8, 0); for (const [x, z] of [[-76, -640], [-110, -584], [-76, -579]]) trees.push([x, z, 'oak', 1]);
  ['smith', 'barn', 'smith', 'bake', 'barn'].forEach((k, i) => B(k, k === 'barn' ? 'warehouse' : 'works', eastOf(62, K[k][0].d), -584 - i * 9.6, 3, k === 'barn' ? { wall: '#8c6a4a' } : {})); ['smith', 'store', 'bake', 'smith'].forEach((k, i) => { B(k, 'works', westOf(86, K[k][0].d, 3), -586 - i * 9.6, 1); if (i < 3) B(['bake', 'smith', 'store'][i], 'works', eastOf(86, 5.6, 3), -590 - i * 9.6, 3); });
  for (const [x, z] of [[-60, -590], [-60, -626], [64.5, -634], [-30, -588], [30, -628], [-96, -640], [90, -628], [104, -600]]) lampAt(x + 1.6, z); for (const [x, z] of [[72, -636], [100, -616], [78, -578.5], [-100, -578]]) goods(x, z);
  portcullis('middle', 0, -644, 12, -1); for (const s of [1, -1]) brazier(s * 7.6, -628.5);

  // ======== THE TEMPLE WARD AND THE UPPER WARDS: the temple and its crypt, the graveyard, halls, the barracks, gardens
  pave(-116, -670, 108, -670, 5); pave(0, -646, 0, -686, 7); pave(-65, -672, -65, -718, 3.4);
  build('temple', { x: -34, y: 14, z: northOf(-670, 10), rot: 0, w: 8.4, d: 10, h: 4.4, roof: C.slate, rise: 3.4, wall: '#d6d0c0', door: 0, wins: [[-2.8], [2.8], [0, 'e'], [0, 'w']], chimney: 0, shutter: '#5a5f7a', path: 0.3, local: true, cellarKind: 'crypt' }, 0, 'chapel', null, true, P => {
    const y = 0.45 + 4.4; put(P.top, lathe([[1.9, 0], [1.9, 5.6], [2.15, 5.9], [2.15, 6.4], [0.01, 6.4]], 4), mat('#d6d0c0'), 0, y + 1.2, 3.2, 0, Math.PI / 4); put(P.top, lathe([[2.5, 0], [1.7, 1.2], [0.7, 5.2], [0.03, 9.6]], 4), mat(C.slate), 0, y + 7.6, 3.2, 0, Math.PI / 4); put(P.top, lathe([[0.01, 0], [0.3, 0.3], [0.01, 0.9]], 8), GOLD, 0, y + 17.2, 3.2); for (let i = 0; i < 4; i++) put(P.top, box(0.6, 1.7, 0.12), mat('#1b1814'), Math.sin(i * TAU / 4) * 1.36, y + 5.4, 3.2 + Math.cos(i * TAU / 4) * 1.36, 0, i * TAU / 4); });
  for (const s of [1, -1]) { brazier(-34 + s * 5.4, -671.8); statue(-34 + s * 9.5, -674.5, 4.6); }
  ['hall', 'hall', 'hall', 'hall'].forEach((k, i) => B(k, 'hall', -106 + i * 10, southOf(-670, 5.6), 2, { wall: '#c9c2b2', roof: C.slate })); for (const x of [-110, -100, -90, -80]) B('two', 'townhouse', x, northOf(-670, 5.2), 0, { wall: '#c9c2b2' });
  for (const [x, z] of [[-112, -700], [-98, -706], [-84, -698], [-106, -722], [-88, -730], [-76, -742], [-112, -742]]) trees.push([x, z, x % 4 ? 'oak' : 'maple', 1.1]); statue(-96, -716, 5.4); for (const [x, z, r] of [[-92, -708, 0], [-100, -708, 0], [-96, -724, Math.PI]]) { bench(on(14), x, z, r); rect(x - 0.75, x + 0.75, z - 0.3, z + 0.3); lowTop(0.5, 1); }
  fence(root, A.cols, 66, -666, 66, -648); fence(root, A.cols, 66, -666, 84, -666); fence(root, A.cols, 90, -666, 108, -666); // the graveyard, where the old vault comes up
  for (let i = 0; i < 18; i++) { const x = 70 + (i % 6) * 6.4 + rnd(i, 3), z = -651 - Math.floor(i / 6) * 5 + 0.8 * rnd(i, 4), g = grp(on(14), x, 0, z, 0.2 * (rnd(i, 5) - 0.5)); if (x > 90 && x < 106 && z > -657) continue; if (i % 5 === 4) { put(g, box(0.9, 0.5, 1.9), S2, 0, 0.25, 0); put(g, box(1.0, 0.12, 2.0), S3, 0, 0.56, 0); rect(x - 0.5, x + 0.5, z - 1, z + 1); lowTop(0.62, 1); } else { put(g, lathe([[0.36, 0], [0.36, 0.7], [0.3, 0.9], [0.16, 1.0], [0.01, 1.02]], 10), i % 2 ? S2 : S3, 0, 0, 0).scale.z = 0.3; put(g, box(0.8, 0.1, 0.3), S2, 0, 0.05, 0); circle(x, z, 0.3); } }
  trees.push([69, -662, 'yew', 1.1]); trees.push([106, -662, 'yew', 1.1]);
  B('block', 'barracks', 24, northOf(-670, 6.4), 0, { wall: '#a39d92', roof: C.slate }); B('block', 'barracks', 46, northOf(-670, 6.4), 0, { wall: '#a39d92', roof: C.slate });
  fence(root, A.cols, 70, -684, 70, -740); fence(root, A.cols, 116, -684, 116, -740); fence(root, A.cols, 70, -740, 116, -740); fence(root, A.cols, 70, -684, 88, -684); fence(root, A.cols, 95, -684, 116, -684);
  for (let i = 0; i < 6; i++) { const x = 78 + (i % 3) * 12, z = -698 - Math.floor(i / 3) * 16, g = grp(on(14), x, 0, z, 0.5 * i); put(g, cyl(0.08, 0.1, 1.7, 6), WOOD, 0, 0.85, 0); put(g, box(1.3, 0.1, 0.1), WOOD, 0, 1.3, 0); put(g, lump(new THREE.CapsuleGeometry(0.26, 0.5, 3, 8), 0.03, 4), mat('#b79a55'), 0, 1.05, 0); put(g, lump(new THREE.IcosahedronGeometry(0.2, 1), 0.04, 5), mat('#b79a55'), 0, 1.75, 0); circle(x, z, 0.35); } // straw men to strike at
  for (let i = 0; i < 3; i++) { const x = 100 + i * 4, g = grp(on(14), x, 0, -736); put(g, cyl(0.06, 0.07, 1.5, 5), WOOD, -0.4, 0.7, 0.2, 0.25); put(g, cyl(0.06, 0.07, 1.5, 5), WOOD, 0.4, 0.7, 0.2, 0.25); const t = put(g, cyl(0.62, 0.62, 0.2, 18), mat('#d8c9a0'), 0, 1.1, 0, Math.PI / 2 - 0.25); put(t, cyl(0.4, 0.4, 0.21, 18), mat('#b9483a')); put(t, cyl(0.16, 0.16, 0.22, 12), mat('#e8c040')); rect(x - 0.7, x + 0.7, -736.5, -735.5); } // archery butts
  for (const [x, z] of [[74, -688], [112, -712], [74, -736], [14, -672.6], [56, -672.6], [-70, -716], [-60.5, -716]]) brazier(x, z); for (const [x, z] of [[-70, -667], [-20, -667], [20, -667], [60, -667], [100, -673], [-112, -673]]) lampAt(x, z);

  // ======== THE CITADEL: a block of rock faced with pale stone, walled along its edge, its great gate shut from inside
  { const y = 22, CW = -62, CE = 62, CS = -700;
    wall(CW, CS, -11.5, CS, y, 3.2, 1.6, 1, PALE); wall(11.5, CS, CE, CS, y, 3.2, 1.6, 1, PALE); wall(CE, N + 2, CE, CS, y, 3.2, 1.6, -1, PALE); wall(CW, -740, CW, CS, y, 3.2, 1.6, 1, PALE);
    gatehouse(0, CS, y, 9, 9, PALE); portcullis('citadel', 0, CS, 6.2, -1, false); tower(CW, CS, 14, 4.6, 19, 2, 1, 2, PALE); tower(CE, CS, 14, 4.6, 19, 2, 2, 2, PALE); for (const x of [-36, 36]) tower(x, CS, 14, 3.2, 15, false, x, 2, PALE); tower(CE, -726, 14, 3.4, 16, true, 3, 2, PALE);
    pave(0, CS - 2, 0, -719, 6); pave(-44, -708, 44, -708, 4);
    build('keep', { x: 0, y, z: -728, rot: 0, w: 11, d: 9, h: 3.4, upper: 3.0, roof: C.slate, rise: 1.4, wall: '#c9c4b6', door: 0, wins: [[-3.6], [3.6], [-3.2, 'u'], [0, 'u'], [3.2, 'u']], chimney: 0, shutter: '#44474c', path: 0.3 }, 0, 'hall', 'bedroom', true);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = sx * 7.6, z = -728 + sz * 6.6, tall = sx < 0 && sz < 0, h = tall ? 30 : 14; put(root, lathe([[2.1, -1], [1.9, 1], [1.8, h - 1.3], [2.1, h - 0.7], [2.1, h], [0.01, h]], 14), PALE, x, y, z); for (let k = 0; k < 7; k++) put(root, box(0.9, 1.0, 0.5), S3, x + Math.sin(k / 7 * TAU) * 1.9, y + h + 0.5, z + Math.cos(k / 7 * TAU) * 1.9, 0, k / 7 * TAU); if (sx * sz > 0) put(root, lathe([[2.5, 0], [1.9, 0.7], [0.8, tall ? 4.4 : 2.6], [0.03, tall ? 8 : 4.4]], 14), SLATE, x, y + h + 1, z); circle(x, z, 2.2); } // a turret at each corner of the keep; one of them is the tall tower that is seen from everywhere
    { const g = grp(root, -7.6, y, -734.6); put(g, cyl(0.07, 0.1, 7, 6), IRON, 0, 42, 0); put(g, new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(5.6, -0.25), new THREE.Vector2(4.6, -1.2), new THREE.Vector2(5.6, -2.15), new THREE.Vector2(0, -2.4)])), new THREE.MeshLambertMaterial({ color: '#8c3b2c', side: THREE.DoubleSide }), 0.09, 45.2, 0, 0, -0.5); }
    B('smith', 'armoury', -36, -716, 0, { wall: '#c9c4b6', roof: C.slate }); B('hall', 'guardhouse', 36, -716, 0, { wall: '#c9c4b6', roof: C.slate }); B('barn', 'castleStable', -34, -736, 0, { wall: '#8c6a4a', roof: C.slate }); B('store', 'castleStore', 36, -736, 0, { wall: '#c9c4b6', roof: C.slate });
    for (const [x, z] of [[-9, -706], [9, -706], [-20, -712], [20, -712], [-9, -720], [9, -720], [-58, -744]]) brazier(x, z);
    { const x = 20, z = -722, g = on(y); put(g, lathe([[1.1, 0], [1.1, 0.8], [0.85, 0.82], [0.85, 0.2], [0.01, 0.2]], 14), S2, x, 0, z); for (const s of [1, -1]) put(g, box(0.12, 1.6, 0.12), WOOD, x + s * 0.95, 1.6, z); put(g, box(2.2, 0.12, 0.12), WOOD, x, 2.4, z); put(g, new THREE.ConeGeometry(1.5, 0.8, 4), SLATE, x, 2.9, z, 0, Math.PI / 4); circle(x, z, 1.2); lowTop(0.82, 1); } }

  // ======== RAILS ALONG EVERY DROP: wherever one level ends above another (beside each gate at the head of a stair, along the
  // front of every terrace, round the sunk quarter), a stone parapet stands on the upper edge. Stairs and ramps are left open.
  { const RAIL = mat('#a49e92'), hAt = (i, j) => cellY(i, j, W + (i + 0.5) * G, N + (j + 0.5) * G);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { if (rampAt(i, j) >= 0) continue;
      for (const [di, dj] of [[1, 0], [0, 1]]) { const i2 = i + di, j2 = j + dj; if (i2 >= NX || j2 >= NZ || rampAt(i2, j2) >= 0) continue; const a = hAt(i, j), b = hAt(i2, j2); if (Math.abs(a - b) < 1.5) continue;
        const top = Math.max(a, b), s = a > b ? -1 : 1, ex = W + (i + 1) * G, ez = N + (j + 1) * G, mx = W + (i + 0.5) * G, mz = N + (j + 0.5) * G;
        if (top === 22 && (dj ? ez === -700 && Math.abs(mx) < 62 : Math.abs(ex) === 62 && (ex > 0 || mz > -740))) continue; // the citadel has its own wall there
        if (di) { const x = ex + s * 0.24; put(root, box(0.3, 0.2, G), RAIL, x, top + 1.02, mz); put(root, box(0.16, 0.86, G), S2, x, top + 0.48, mz); if (j % 2 === 0) put(root, box(0.4, 1.22, 0.4), S3, x, top + 0.61, N + j * G); }
        else { const z = ez + s * 0.24; put(root, box(G, 0.2, 0.3), RAIL, mx, top + 1.02, z); put(root, box(G, 0.86, 0.16), S2, mx, top + 0.48, z); if (i % 2 === 0) put(root, box(0.4, 1.22, 0.4), S3, W + i * G, top + 0.61, z); } } } }

  // ======== THE WALLS ARE LINED WITH BUILDINGS: along the inside of the outer wall and of the citadel's wall, wherever there
  // is room, a house stands with its back to the wall and its door to the town. Nothing is put across a street, a stair
  // or its foot and head, a tree, or anything that already stands there; each stands on one level.
  { const paved = (x0, x1, z0, z1) => PV.some(p => p[1] > x0 && p[0] < x1 && p[3] > z0 && p[2] < z1), hit = (x0, x1, z0, z1) => {
      for (const c of A.cols) { if (c.lv) continue; if (c.t === 'c') { if (c.x + c.r > x0 && c.x - c.r < x1 && c.z + c.r > z0 && c.z - c.r < z1) return true; } else if (c.x1 > x0 && c.x0 < x1 && c.z1 > z0 && c.z0 < z1) return true; }
      for (const t of trees) if (t[0] > x0 - 2 && t[0] < x1 + 2 && t[1] > z0 - 2 && t[1] < z1 + 2) return true;
      for (const R of RAMPS) { const ex = R[4] === 'x' ? 9 : 1.5, ez = R[4] === 'z' ? 9 : 1.5; if (R[1] + ex > x0 && R[0] - ex < x1 && R[3] + ez > z0 && R[2] - ez < z1) return true; }
      const y = landY(x0, z0); for (let a = 0; a <= 5; a++) for (let b = 0; b <= 5; b++) if (Math.abs(landY(x0 + (x1 - x0) * a / 5, z0 + (z1 - z0) * b / 5) - y) > 0.01) return true;
      return false; };
    // a run of wall from a to b, the way in from it (nx, nz), how far its inner face is from its middle, what to build, and in what
    const line = (ax, az, bx, bz, nx, nz, off, kinds, o) => { const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, rot = nz < 0 ? 2 : nz > 0 ? 0 : nx > 0 ? 1 : 3; let n = 0;
      for (let t = 0; t < L - 5;) { const kind = kinds[n % kinds.length], { w, d } = K[kind][0], cx = ax + ux * (t + w / 2) + nx * (off + d / 2), cz = az + uz * (t + w / 2) + nz * (off + d / 2), ha = w / 2 + 0.5, fx = Math.abs(ux) * ha + Math.abs(nx) * d / 2, fz = Math.abs(uz) * ha + Math.abs(nz) * d / 2;
        // its own ground, and three paces clear before its door
        if (t + w > L || paved(cx - fx, cx + fx, cz - fz, cz + fz) || hit(cx - fx - (nx < 0 ? 3 : 0), cx + fx + (nx > 0 ? 3 : 0), cz - fz - (nz < 0 ? 3 : 0), cz + fz + (nz > 0 ? 3 : 0))) { t += 1.5; continue; }
        B(kind, 'wallhouse', cx, cz, rot, o); n++; t += w + 1.1; } };
    const OUT = ['cot', 'two', 'cot', 'store', 'cot', 'two', 'bake', 'cot'], off = TH / 2 + 0.55;
    line(W + 7, S, E - 7, S, 0, -1, off, OUT); line(W + 7, N, E - 7, N, 0, 1, off, OUT); line(W, N + 7, W, S - 7, 1, 0, off, OUT); line(E, N + 7, E, S - 7, -1, 0, off, OUT);
    const CIT = { wall: '#c9c4b6', roof: C.slate }, KEEP = ['cot', 'store', 'cot', 'smith'];
    line(-58, -700, 58, -700, 0, -1, 1.35, KEEP, CIT); line(-62, -737, -62, -704, 1, 0, 1.35, KEEP, CIT); line(62, -744, 62, -704, -1, 0, 1.35, KEEP, CIT);
    out.lined = bn; console.info('city buildings', bn); }

  bake(root, scene);
  return Object.assign(out, { gates, hub: [0, -536],
    ways: [[[0, S - 6], [0, -520], [0, -556]], [[-104, -530], [-6, -530], [42, -530]], [[-100, -552], [40, -552]], [[78, -500], [78, -552]], [[-56, -608], [-7, -608], [56, -608]], [[-62, -640], [-62, -578]], [[62, -640], [62, -578]], [[0, -580], [0, -626]], [[-112, -670], [0, -670], [104, -670]], [[-40, -708], [40, -708]]] });
}
