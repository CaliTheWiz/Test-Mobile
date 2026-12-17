// The city beyond the gate at the top of the pass. See docs/CITY.md for the design this follows: one hub by the gate, a hill
// of terraces above it, a sunk quarter below it, and ways that loop back to the hub through gates that open from one side only.
//
// The lie of the ground (which square is at what height, and where the ramps and stairs run) is in land.js (TERRACES, RAMPS),
// so that walking, the camera and everything else agree with what is drawn here. This file lays the paving and the
// retaining walls that follow from it, and stands the city on it: walls, towers, gates, streets, buildings and their dressing.
// Every building is put up by the village's own builder (town.js), so every door is open and every room is real.
// Nothing here has a story yet: no quests, no trade, nobody to talk to. Names are plain placeholders.
import * as THREE from 'three';
import { GATE, CITY, EDGE, MOUND, landY, cellY, CITY_GRID, RAMPS, BRIDGES, deckLift } from './land.js';

export function buildCity(A) {
  const { scene, rect, circle, lowTop, build, put, mat, box, cyl, lathe, lump, grp, bake, C, lamp, bench, stall, barrel, crate, hay, cart, fence, RD, trees, woodpile } = A;
  const root = new THREE.Group(), TAU = Math.PI * 2, { x0: W, x1: E, z0: N, z1: S } = CITY, { size: G, nx: NX, nz: NZ, ramp: rampAt } = CITY_GRID;
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const S1 = mat('#8f8a80'), S2 = mat('#7d786f'), S3 = mat('#a39d92'), PALE = mat('#c9c4b6'), SLATE = mat('#525863'), IRON = mat('#2a2c30'), WOOD = mat('#5a4230'), FLAME = mat('#ffb648', '#d0701c'), WATER = mat('#3f7f9f', '#0a1c26'), GOLD = mat('#b08d3c');
  // things made for level ground (lamps, stalls, benches...) are stood on a terrace by giving them a parent at its height
  const levels = new Map(), on = y => { if (!levels.has(y)) levels.set(y, grp(root, 0, y, 0)); return levels.get(y); }, at = (x, z) => on(landY(x, z));
  const out = {};

  // ---- the ground of the city: paving in squares, each at its own height, and a wall of stone wherever two squares differ
  const gates = [];
  { const P = [], Cc = [], WP = [], WC = [], c = new THREE.Color(), tint = { '-6.2': '#3a4a4a', '-5': '#5d5a52', 0: '#6f6a60', 3: '#8a8477', 8: '#96907f' };
    const corner = (i, j, a, b) => cellY(i, j, W + (i + a) * G, N + (j + b) * G), under = (i, j) => { const x = W + (i + 0.5) * G, z = N + (j + 0.5) * G; return x > 84 && x < 92 && z > -530 && z < -526; } /* the canal footbridge's squares: drawn as channel, walked on the bridge (BRIDGES in land.js) */, dc = (i, j, a, b) => under(i, j) ? -6.2 : corner(i, j, a, b), quad = (arr, col, p, k) => { for (const q of [0, 1, 2, 0, 2, 3]) { arr.push(...p[q]); col.push(c.r * k[q], c.g * k[q], c.b * k[q]); } };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = W + i * G, z = N + j * G, r = rampAt(i, j), h = [dc(i, j, 0, 0), dc(i, j, 0, 1), dc(i, j, 1, 1), dc(i, j, 1, 0)];
      if (r >= 0) c.set(RAMPS[r][9] ? ((Math.floor((RAMPS[r][4] === 'x' ? x : z) / G) % 2) ? '#8d877a' : '#7a7468') : '#6a655c'); else c.set(tint[h[0]] || '#6f6a60').multiplyScalar(0.9 + 0.2 * rnd(i * 7 + j * 131, 5)); // paving stones, no two quite alike; stairs in alternate bands
      quad(P, Cc, [[x, h[0], z], [x, h[1], z + G], [x + G, h[2], z + G], [x + G, h[3], z]], [1, 1, 1, 1]);
      // the faces between this square and the next one east, and the next one south
      for (const [di, dj, pa, pb] of [[1, 0, [1, 0], [1, 1]], [0, 1, [0, 1], [1, 1]]]) { const i2 = i + di, j2 = j + dj; if (i2 >= NX || j2 >= NZ) continue;
        const a0 = dc(i, j, pa[0], pa[1]), a1 = dc(i, j, pb[0], pb[1]), b0 = dc(i2, j2, pa[0] - di, pa[1] - dj), b1 = dc(i2, j2, pb[0] - di, pb[1] - dj), stops = Math.max(Math.abs(corner(i, j, pa[0], pa[1]) - corner(i2, j2, pa[0] - di, pa[1] - dj)), Math.abs(corner(i, j, pb[0], pb[1]) - corner(i2, j2, pb[0] - di, pb[1] - dj))) > 0.55; if (Math.abs(a0 - b0) < 0.02 && Math.abs(a1 - b1) < 0.02 && !stops) continue;
        const x0 = W + (i + pa[0]) * G, z0 = N + (j + pa[1]) * G, x1 = W + (i + pb[0]) * G, z1 = N + (j + pb[1]) * G, lo = Math.min(a0, a1, b0, b1); c.set('#8a857b').multiplyScalar(0.86 + 0.14 * rnd(i * 3 + j * 17, 9));
        if (Math.abs(a0 - b0) >= 0.02 || Math.abs(a1 - b1) >= 0.02) quad(WP, WC, [[x0, a0, z0], [x1, a1, z1], [x1, b1, z1], [x0, b0, z0]], [a0 > b0 ? 1 : 0.62, a1 > b1 ? 1 : 0.62, b1 > a1 ? 1 : 0.62, b0 > a0 ? 1 : 0.62]); // darker towards its foot
        if (stops) { if (di) rect(x0 - 0.12, x0 + 0.12, z0, z1); else rect(x0, x1, z0 - 0.12, z0 + 0.12); // too high to step: it stops you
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
  // a gatehouse across a way that runs north-south (or, with ew, east-west): two towers, the arch between them, a chamber over it
  const gatehouse = (x, z, y, h, dn = 1, M = S1, ew = false) => { for (const s of [1, -1]) tower(x + (ew ? 0 : s * 7.4), z + (ew ? s * 7.4 : 0), y, 4.3, h + 5, true, s + 2, dn, M); const g = grp(root, x, y, z, ew ? Math.PI / 2 : 0);
    put(g, box(10.6, h - 6.4, 4.2), M, 0, 7 + (h - 6.4) / 2 - 0.3, 0); put(g, box(11, 0.5, 4.8), S2, 0, h + 0.2, 0); for (let i = 0; i < 4; i++) for (const s of [1, -1]) put(g, box(1.25, 1.25, 0.7), S3, -3.6 + i * 2.4, h + 1.05, s * 2.0);
    put(g, new THREE.CylinderGeometry(3.3, 3.3, 4.3, 20, 1, false, 0, Math.PI), S2, 0, 6.2, 0, Math.PI / 2, Math.PI / 2); for (const s of [1, -1]) put(g, box(0.7, 6.4, 4.2), S2, s * 3.45, 3.2, 0);
    for (const s of [1, -1]) for (const f of [1, -1]) { if (ew) torch(x + f * 2.1, y + 3.4, z + s * 3.3, f * Math.PI / 2); else torch(x + s * 3.3, y + 3.4, z + f * 2.1, f > 0 ? 0 : Math.PI); }
    if (ew) { rect(x - 2.1, x + 2.1, z - 11.5, z - 3.3); rect(x - 2.1, x + 2.1, z + 3.3, z + 11.5); } else { rect(x - 11.5, x - 3.3, z - 2.1, z + 2.1); rect(x + 3.3, x + 11.5, z - 2.1, z + 2.1); } };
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

  // ---- the outer wall, with a gate in each of its four sides. It stands at the level of the gates all the way round,
  // except along the sunk canal quarter, where it goes five lower to meet the ground inside.
  const H = 9, TH = 3, GW = -618, GE = -610; // (where the west and the east gates stand)
  wall(W, S, -11.5, S, 0, H, TH, 1); wall(11.5, S, 54, S, 0, H, TH, 1); wall(54, S, E, S, -5, H + 5, TH, 1); wall(W, N, -11.5, N, 0, H, TH, -1); wall(11.5, N, E, N, 0, H, TH, -1);
  wall(W, N, W, GW - 11.5, 0, H, TH, 1); wall(W, GW + 11.5, W, S, 0, H, TH, 1); wall(E, N, E, GE - 11.5, 0, H, TH, -1); wall(E, GE + 11.5, E, -556, 0, H, TH, -1); wall(E, -556, E, S, -5, H + 5, TH, -1);
  gatehouse(0, S, 0, H + 2); gatehouse(0, N, 0, H + 2); gatehouse(W, GW, 0, H + 2, 1, S1, true); gatehouse(E, GE, 0, H + 2, 1, S1, true);
  [[W, S, 0], [E, S, -5], [W, N, 0], [E, N, 0]].forEach(([x, z, y], i) => tower(x, z, y, 5.2, H + 6 + (y < 0 ? 5 : 0), true, i, 2));
  for (const x of [-84, -46, 46, 84]) { tower(x, S, x > 50 ? -5 : 0, 3.6, H + 3.5 + (x > 50 ? 5 : 0), x % 3 === 0, x, 2); tower(x + (x < 0 ? 5 : -3), N, 0, 3.6, H + 3.5, x > 0, x, 2); }
  for (const z of [-704, -662, -570, -528]) { tower(W, z, 0, z % 4 ? 3.6 : 4.2, H + (z % 4 ? 3.5 : 8), z % 4 ? true : 2, z, 2); tower(E, z + 7, z > -540 ? -5 : 0, 3.6, H + 3.5 + (z > -540 ? 5 : 0), z % 4 === 0, z + 1, 2); }
  for (let x = W + 14; x < 50; x += 19) if (Math.abs(x) > 14) torch(x, 3.2, S - 1.55, Math.PI);
  for (const s of [1, -1]) { torch(s * 11.5, 3.2, N - 1.6, Math.PI); torch(W - 1.6, 3.2, GW + s * 11.5, -Math.PI / 2); torch(E + 1.6, 3.2, GE + s * 11.5, Math.PI / 2); } // a light each side of the three new gates, outside

  // ---- the buildings. Shapes that are known to work in the village, in the city's stone and slate; plain placeholder names.
  const STONE = ['#b3ab9b', '#a9a294', '#bdb5a4'], SHUT = ['#4d6b52', '#5a5f7a', '#7a4a3a', '#44474c'], RF = [C.slate, C.tile, C.slate, C.tile]; let bn = 0;
  const K = { cot: [{ w: 5.6, d: 4.6, h: 2.4, rise: 1.6, door: 1.0, wins: [[-1.1]], chimney: -1 }, 'home'], two: [{ w: 6.4, d: 5.2, h: 2.6, upper: 2.3, rise: 1.9, door: 1.2, wins: [[-1.4], [-1.6, 'u'], [1.6, 'u']], chimney: -1 }, 'homeup', 'bedroom'],
    hall: [{ w: 7, d: 5.6, h: 2.8, upper: 2.3, rise: 1.9, door: 0, wins: [[-2.2], [2.2], [-1.8, 'u'], [1.8, 'u']], chimney: -1 }, 'hall', 'study'], inn: [{ w: 9, d: 6.4, h: 2.7, upper: 2.4, rise: 2.3, door: 1.6, wins: [[-2.6], [-0.6], [-2.8, 'u'], [0, 'u'], [2.8, 'u']], chimney: -1 }, 'inn', 'innup', true],
    block: [{ w: 9, d: 6.4, h: 2.7, upper: 2.4, rise: 2.0, door: 0, wins: [[-2.8], [2.8], [-2.8, 'u'], [0, 'u'], [2.8, 'u']], chimney: -1 }, 'hall', 'innup'], store: [{ w: 7, d: 5.6, rise: 1.6, door: -1.6, wins: [[1.3], [0, 'w']], chimney: 1 }, 'store'],
    smith: [{ w: 6.4, d: 5.4, rise: 1.7, door: -1.2, wins: [[1.4]], chimney: 1 }, 'smithy'], bake: [{ w: 6.4, d: 5.0, rise: 1.7, door: -1.2, wins: [[1.4]], chimney: 1 }, 'bakery'], barn: [{ w: 8.4, d: 6.2, h: 3.4, rise: 2.4, door: 0, wins: [], chimney: 0 }, 'barn'], mill: [{ w: 6.6, d: 6.0, h: 3.6, rise: 2.2, door: 0, wins: [[-2.0], [2.0]], chimney: 0 }, 'mill'] };
  // put one up: what, its name, where its middle is, which way its door faces (0 south, 1 east, 2 north, 3 west), and anything to change
  const ROOFS = [], EAVE = 0.8; // the outline of every building with its roof, so that no two roofs ever meet (a roof reaches about 0.75 past the walls)
  const roofAt = (x, z, w, d, rot) => { const hw = (rot % 2 ? d : w) / 2 + EAVE, hd = (rot % 2 ? w : d) / 2 + EAVE; return [x - hw, x + hw, z - hd, z + hd]; };
  const roofFree = (r, m = 0) => !ROOFS.some(q => q[1] + m > r[0] && q[0] - m < r[1] && q[3] + m > r[2] && q[2] - m < r[3]);
  // what a district's buildings are roofed and walled with, so that each can be told from its neighbours (T017). A building's own colours, if it is given any, win.
  const LOOKS = { gate: [[C.tile, '#b5552f', C.tile], ['#e6dcc0', '#dcd0b0', '#ece4d2']], commons: [[C.thatch, '#c9b06a', C.thatch], ['#b9ab8c', '#a89a7c', '#c2b596']], canal: [['#6f6248', '#84744f', '#5c5340', '#8a7a58'], ['#8c7a62', '#7d6c56', '#9a8870']],
    market: [['#c9a23f', C.tile, '#4f8a6a', '#c9a23f'], ['#ece4d2', '#e6dcc0', '#f0e8d4']], trades: [['#44474c', '#3c3a38', '#525863'], ['#8a5a48', '#7d5242', '#94624e']], temple: [['#5f6f8c', '#56657f'], ['#d6d0c0', '#cfc8b6']],
    upper: [['#34506e', '#3b5878'], ['#dedad0', '#d4cfc2']], barracks: [['#7a3a30', '#6e342c'], ['#a39d92', '#999388']], castle: [[C.slate], ['#c9c4b6']], out: [[C.thatch, '#b89c58', '#a8904e'], ['#b9ab8c', '#a89a7c', '#9c8c6c']] };
  for (const k in LOOKS) { const th = k === 'commons' || k === 'canal' || k === 'out'; for (const c of LOOKS[k][0]) A.stuff(c, th ? 5 : 4); for (const c of LOOKS[k][1]) A.stuff(c, k === 'barracks' || k === 'temple' || k === 'castle' ? 1 : 2); } /* what each new colour is made of: thatch or tile on top, plaster or stone below (surf.js) */
  const district = (x, z) => x < W || x > E || z < N || z > S ? 'out' : x > MOUND.x0 - 2 && x < MOUND.x1 + 2 && z > MOUND.z0 - 2 && z < MOUND.z1 + 2 ? 'castle' : x < -52 ? (z > -574 ? 'commons' : z > -664 ? 'market' : 'temple') : x > 52 ? (z > -562 ? 'canal' : z > -664 ? 'trades' : 'barracks') : z > -572 ? 'gate' : z < -664 ? 'upper' : 'gate';
  const look = (x, z, n) => { const [r, w] = LOOKS[district(x, z)]; return { roof: r[(n * 7 + Math.floor(rnd(n, 31) * 3)) % r.length], wall: w[n % w.length] }; };
  const B = (kind, name, x, z, rot, o = {}, extra) => { const [shape, k0, k1, cellar] = K[kind], n = bn++; o = { ...look(x, z, n), ...o }; ROOFS.push(roofAt(x, z, o.w || shape.w, o.d || shape.d, rot)); build(name + n, { ...shape, x, z, y: landY(x, z), rot, roof: RF[n % 4], wall: STONE[n % 3], shutter: SHUT[n % 4], path: 0.3, ...o }, 0, k0, k1, cellar || o.cellar, extra); };
  const northOf = (z, d, w = 5) => z - w / 2 - d / 2 - 0.7, southOf = (z, d, w = 5) => z + w / 2 + d / 2 + 0.7;
  const goods = (x, z, s = 0) => { crate(at(x, z), x, z, 0.7, x + s); circle(x, z, 0.55); barrel(at(x, z), x + 1.1, z - 0.5); circle(x + 1.1, z - 0.5, 0.4); };

  // ---- filling a street. Is a piece of ground taken (by a street, a wall, a tree, a stair, a step in the ground)?
  const paved = (x0, x1, z0, z1) => PV.some(p => p[1] > x0 && p[0] < x1 && p[3] > z0 && p[2] < z1), hit = (x0, x1, z0, z1) => {
    for (const c of A.cols) { if (c.lv) continue; if (c.t === 'c') { if (c.x + c.r > x0 && c.x - c.r < x1 && c.z + c.r > z0 && c.z - c.r < z1) return true; } else if (c.x1 > x0 && c.x0 < x1 && c.z1 > z0 && c.z0 < z1) return true; }
    for (const t of trees) if (t[0] > x0 - 2 && t[0] < x1 + 2 && t[1] > z0 - 2 && t[1] < z1 + 2) return true;
    for (const R of RAMPS) { const ex = R[4] === 'x' ? 9 : 1.5, ez = R[4] === 'z' ? 9 : 1.5; if (R[1] + ex > x0 && R[0] - ex < x1 && R[3] + ez > z0 && R[2] - ez < z1) return true; }
    const y = landY(x0, z0); for (let a = 0; a <= 5; a++) for (let b = 0; b <= 5; b++) if (Math.abs(landY(x0 + (x1 - x0) * a / 5, z0 + (z1 - z0) * b / 5) - y) > 0.01) return true;
    return false; };
  const free = (x, z, r) => !paved(x - r, x + r, z - r, z + r) && !hit(x - r, x + r, z - r, z + r);
  // A row of buildings along the line from a to b, standing on the side (nx, nz) of it. With q.face their doors look back at
  // the line (a street); without, away from it (a wall behind them). A row is never put across a street, a stair, a tree or
  // anything already standing, and keeps a pace clear all round each building so that roofs never meet.
  // q.jit (0 to 1.6) makes the row ragged, more so the higher it is (T013): houses differ in size and height; each stands
  // further back or forward than the last, and the whole row bends slowly away from its street and back; the gaps between
  // them differ; some are turned end-on to the street; now and then a plot is left empty (q.gap, called with the place,
  // puts something there). With no jit a row is even, as in the castle and the upper ward.
  const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // which way a building's door looks, by its turn
  const line = (ax, az, bx, bz, nx, nz, off, kinds, o, q = {}) => { const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, r0 = nz < 0 ? 2 : nz > 0 ? 0 : nx > 0 ? 1 : 3, rot = q.face ? (r0 + 2) % 4 : r0, jit = q.jit || 0, ph = rnd(ax + 3 * az, 13) * 6.3; let n = 0, sd = Math.round(ax * 3 + az * 7 + bx);
    for (let t = jit * rnd(sd, 1) * 3; t < L - 5;) { sd++;
      const kind = jit ? kinds[Math.floor(rnd(sd, 2) * kinds.length)] : kinds[n % kinds.length], k0 = K[kind][0], big = !!k0.upper || kind === 'inn' || kind === 'block',
        sw = jit ? (big ? 0.95 + 0.17 * rnd(sd, 9) : 0.88 + 0.3 * rnd(sd, 9)) : 1, sdp = jit ? (big ? 0.97 + 0.12 * rnd(sd, 10) : 0.9 + 0.22 * rnd(sd, 10)) : 1,
        w = +(k0.w * sw).toFixed(2), d = +(k0.d * sdp).toFixed(2), side = jit >= 0.5 && kind !== 'inn' && kind !== 'block' && kind !== 'hall' && rnd(sd, 11) < (q.turn || 0.26 * jit), rr = side ? (rot + (rnd(sd, 12) < 0.5 ? 1 : 3)) % 4 : rot,
        along = side ? d : w, across = side ? w : d,
        back = off + jit * (2.2 * rnd(sd, 3) + 1.0 * (1 + Math.sin(t * 0.075 + ph))),
        cx = ax + ux * (t + along / 2) + nx * (back + across / 2), cz = az + uz * (t + along / 2) + nz * (back + across / 2),
        ha = along / 2 + 0.6, hc = across / 2 + 0.35, fx = Math.abs(ux) * ha + Math.abs(nx) * hc, fz = Math.abs(uz) * ha + Math.abs(nz) * hc, [dx, dz] = DIR[rr];
      if (jit && rnd(sd, 4) < 0.13 * jit) { if (q.gap && free(cx, cz, 1.6)) q.gap(cx, cz, sd); t += along * (0.7 + rnd(sd, 5)); continue; } // an empty plot
      // its own ground with a margin, and three paces clear before its door
      if (t + along > L || paved(cx - fx + 0.3, cx + fx - 0.3, cz - fz + 0.3, cz + fz - 0.3) || !roofFree(roofAt(cx, cz, w, d, rr), jit ? 0.3 : 0) || hit(cx - fx - (dx < 0 ? 3 : 0), cx + fx + (dx > 0 ? 3 : 0), cz - fz - (dz < 0 ? 3 : 0), cz + fz + (dz > 0 ? 3 : 0))) { t += 1.5; continue; }
      const own = typeof o === 'function' ? o(sd, kind) : o || {}, vary = jit ? { h: +((k0.h || 2.6) * (0.9 + 0.2 * rnd(sd, 14))).toFixed(2), rise: +(k0.rise * (0.85 + 0.35 * rnd(sd, 15))).toFixed(2) } : {};
      B(kind, q.name || 'house', cx, cz, rr, { w, d, ...vary, ...own }); n++; t += along + (jit ? 1.7 + jit * (0.3 + 3.6 * rnd(sd, 7)) : 1.1); } };
  const row = (ax, az, bx, bz, nx, nz, kinds, q = {}) => line(ax, az, bx, bz, nx, nz, q.off ?? 0.7, kinds, q.o, { face: 1, jit: 1, ...q });
  // things stood about, each only where there is room for it: put down last, after the gaps are filled with houses
  const LATER = [], scatter = (...a) => LATER.push(a), scatterNow = (x0, x1, z0, z1, n, seed, r, fn) => { for (let i = 0; i < n; i++) { const x = x0 + rnd(i, seed) * (x1 - x0), z = z0 + rnd(i, seed + 1) * (z1 - z0); if (free(x, z, r)) fn(x, z, i); } };
  const tree = (x, z, i = 0, k) => trees.push([x, z, k || ['oak', 'maple', 'tree', 'oak'][i % 4], 0.9 + 0.35 * rnd(i, 77)]);
  const clutter = (x, z, i) => { const k = i % 5; if (k === 0) goods(x, z, i); else if (k === 1) { cart(at(x, z), x, z, i * 1.3); circle(x, z, 1.0); } else if (k === 2) { hay(at(x, z), x, z, i); circle(x, z, 0.6); } else if (k === 3) { barrel(at(x, z), x, z); circle(x, z, 0.4); } else { woodpile(at(x, z), x, z, i * 0.9); circle(x, z, 0.6); } };
  const well = (x, z) => { const g = at(x, z); put(g, lathe([[1.1, 0], [1.1, 0.8], [0.85, 0.82], [0.85, 0.2], [0.01, 0.2]], 14), S2, x, 0, z); for (const s of [1, -1]) put(g, box(0.12, 1.6, 0.12), WOOD, x + s * 0.95, 1.6, z); put(g, box(2.2, 0.12, 0.12), WOOD, x, 2.4, z); put(g, new THREE.ConeGeometry(1.5, 0.8, 4), SLATE, x, 2.9, z, 0, Math.PI / 4); circle(x, z, 1.2); lowTop(0.82, 1); };
  const strawman = (x, z, i, y = 0) => { const g = grp(on(y), x, 0, z, 0.5 * i); put(g, cyl(0.08, 0.1, 1.7, 6), WOOD, 0, 0.85, 0); put(g, box(1.3, 0.1, 0.1), WOOD, 0, 1.3, 0); put(g, lump(new THREE.CapsuleGeometry(0.26, 0.5, 3, 8), 0.03, 4), mat('#b79a55'), 0, 1.05, 0); put(g, lump(new THREE.IcosahedronGeometry(0.2, 1), 0.04, 5), mat('#b79a55'), 0, 1.75, 0); circle(x, z, 0.35); };
  const butt = (x, z, y = 0) => { const g = grp(on(y), x, 0, z); put(g, cyl(0.06, 0.07, 1.5, 5), WOOD, -0.4, 0.7, 0.2, 0.25); put(g, cyl(0.06, 0.07, 1.5, 5), WOOD, 0.4, 0.7, 0.2, 0.25); const t = put(g, cyl(0.62, 0.62, 0.2, 18), mat('#d8c9a0'), 0, 1.1, 0, Math.PI / 2 - 0.25); put(t, cyl(0.4, 0.4, 0.21, 18), mat('#b9483a')); put(t, cyl(0.16, 0.16, 0.22, 12), mat('#e8c040')); rect(x - 0.7, x + 0.7, z - 0.5, z + 0.5); };
  const poor = () => ({}), rich = () => ({}), grey = () => ({}), trade = (sd, k) => k === 'barn' ? { wall: '#6e4a38' } : {}; /* (colours now come from the district: LOOKS) */

  // ======== THE STREETS. One avenue from the south gate to the foot of the castle and another from its back to the north
  // gate; a street all the way round the castle; a road to the west gate and one to the east; and lanes behind them.
  pave(0, S - 2, 0, -571.5, 7); pave(0, N + 2, 0, -671, 7); pave(-52, -568, 52, -568, 7); pave(-52, -668, 53, -668, 6); pave(-49, -671, -49, -564.5, 6); pave(50, -671, 50, -564.5, 6);
  pave(W + 2, GW, -52, GW, 6); pave(53, GE, E - 2, GE, 6);
  pave(-112, -530, 44, -530, 5); pave(-104, -552, 44, -552, 3); pave(-118, -570, -52, -570, 4); pave(52, -570, 118, -570, 4);                     // the south row's streets
  pave(-62, -744, -62, -532.5, 4); pave(-116, -592, -64, -592, 3); pave(-118, -672, -52, -672, 4); pave(-118, -686, -64, -686, 4);                 // the west column's
  pave(86, -706, 86, -572, 3.5); pave(53, -660, 118, -660, 4); pave(-60, -706, 116, -706, 5); pave(-28, -744, -28, -708.5, 3); pave(30, -703.5, 30, -671, 3); // the east column's and the north row's
  PV.push([93.5, 107.5, -607.5, -596.5]); // the smith's yard in the trades (its furnace, anvil and bench are put there by game.js): kept clear of buildings
  PV.push([E, E + 130, GE - 3.5, GE + 3.5], [W - 130, W, GW - 3.5, GW + 3.5], [-4, 4, N - 140, N]); // the roads that go on outside the gates (laid by outskirts.js): nothing is built across them

  // ======== 1. THE GATE DISTRICT (south, middle): where you come in. The hearth-fountain, the gate inn, stables and carters.
  { const fx = 0, fz = -530, g = on(0); put(g, lathe([[3.4, 0], [3.4, 0.6], [3.1, 0.62], [3.0, 0.3], [0.01, 0.3]], 24), S1, fx, 0, fz); put(g, cyl(3.0, 3.0, 0.04, 24), WATER, fx, 0.46, fz); put(g, lathe([[0.7, 0], [0.5, 0.5], [0.34, 1.7], [0.5, 1.85], [1.3, 2.0], [1.35, 2.12], [0.3, 2.14], [0.22, 2.9], [0.4, 3.0], [0.7, 3.08], [0.01, 3.1]], 16), S3, fx, 0.3, fz); put(g, lathe([[0.2, 0], [0.26, 0.12], [0.14, 0.4], [0.02, 0.7]], 8), FLAME, fx, 3.4, fz); circle(fx, fz, 3.5); lowTop(0.62, 1);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.52, x = fx + Math.sin(a) * 6.4, z = fz + Math.cos(a) * 6.4; if (Math.abs(x) < 4) continue; bench(g, x, z, a + Math.PI); rect(x - 0.6, x + 0.6, z - 0.6, z + 0.6); lowTop(0.5, 1); } for (const [x, z] of [[-7, -523], [7, -523], [-7, -537], [7, -537]]) brazier(x, z); }
  B('inn', 'gateInn', -14, southOf(-530, 6.4), 2); B('barn', 'stable', -32, southOf(-530, 6.2), 2, { wall: '#9a6a4a' }); B('barn', 'stable', -45, southOf(-530, 6.2) + 0.8, 2, { wall: '#9a6a4a' });
  ['store', 'bake', 'store'].forEach((k, i) => B(k, 'shop', 14 + i * 9.4, southOf(-530, K[k][0].d) + (i === 1 ? 0.9 : 0), 2));
  row(-44, -532.5, -9, -532.5, 0, -1, ['two', 'two', 'cot', 'hall'], { name: 'townhouse', jit: 0.5 }); row(9, -532.5, 44, -532.5, 0, -1, ['two', 'cot', 'two'], { name: 'townhouse', jit: 0.5 });
  row(-44, -553.5, -6, -553.5, 0, -1, ['cot', 'two', 'cot'], { jit: 0.7 }); row(6, -553.5, 44, -553.5, 0, -1, ['cot', 'cot', 'two'], { jit: 0.7 });
  row(-46, -564.5, -9, -564.5, 0, 1, ['two', 'store', 'two', 'bake'], { name: 'townhouse', jit: 0.4 }); row(9, -564.5, 46, -564.5, 0, 1, ['two', 'two', 'store'], { name: 'townhouse', jit: 0.4 });
  cart(root, -24, -506, 0.4); circle(-24, -506, 1.0); for (const [x, z] of [[-10, -545], [10, -545], [-40, -527], [36, -548]]) lampAt(x, z + 3);

  // ======== 2. THE COMMONS (south-west): where ordinary people live. Crooked rows of cottages, a paddock, a well, trees.
  fence(root, A.cols, -112, -524, -70, -524); fence(root, A.cols, -112, -498, -70, -498); fence(root, A.cols, -112, -524, -112, -498); fence(root, A.cols, -70, -524, -70, -514); fence(root, A.cols, -70, -508, -70, -498);
  for (const [x, z, r] of [[-104, -503, 0.3], [-99, -502, 1.2], [-78, -519, 0.6], [-52, -508, 0.2], [-38, -507, 1.5]]) { hay(root, x, z, r); circle(x, z, 0.6); } cart(root, -60, -503, 1.9); circle(-60, -503, 1.0);
  well(-72, -541.5); tree(-90, -543, 1); tree(-108, -560, 2); tree(-56, -545, 3, 'oak');
  const yard = (x, z, sd) => sd % 2 ? tree(x, z, sd) : clutter(x, z, sd);
  row(-110, -532.5, -64, -532.5, 0, -1, ['cot', 'cot', 'two', 'cot'], { gap: yard }); row(-104, -553.5, -64, -553.5, 0, -1, ['cot', 'cot', 'two'], { gap: yard, jit: 1.2 }); row(-104, -550.5, -64, -550.5, 0, 1, ['cot', 'two', 'cot'], { gap: yard, jit: 1.2 });
  row(-116, -568, -64, -568, 0, 1, ['cot', 'two', 'cot', 'cot'], { gap: yard }); row(-60, -562, -60, -536, 1, 0, ['cot', 'two'], { jit: 0.8 });
  scatter(-118, -54, -566, -534, 14, 21, 1.3, clutter); for (const [x, z] of [[-96, -530], [-100, -561], [-66, -571]]) lampAt(x, z + 3);

  // ======== 3. THE CANAL QUARTER (south-east, sunk below the rest): poor houses on the quays, boats, the one footbridge
  put(root, box(8, 0.05, 60), WATER, 88, -5.5, -526); for (const z of [-500, -512, -540, -550]) { const g = grp(root, 88 + (z % 3 ? 1.6 : -1.4), -5.45, z, z); put(g, lathe([[0.01, 0], [0.7, 0.1], [0.75, 0.45], [0.6, 0.5], [0.55, 0.2], [0.01, 0.16]], 8), WOOD).scale.set(1, 1, 2.6); } // the canal, and boats on it
  line(82, -554, 82, -498, -1, 0, 0.7, ['cot', 'cot', 'store'], poor, { name: 'hovel', jit: 0.8, face: 1, turn: 0.45 }); line(94, -554, 94, -498, 1, 0, 0.7, ['cot', 'cot', 'store'], poor, { name: 'hovel', jit: 0.8, face: 1, turn: 0.45 });
  line(56, -554, 56, -498, 1, 0, 0.5, ['cot', 'cot', 'store'], poor, { name: 'hovel', jit: 1, turn: 0.45 }); line(119.5, -552, 119.5, -500, -1, 0, 0.4, ['cot', 'cot', 'store'], poor, { name: 'hovel', jit: 1, turn: 0.45 });
  for (const [x, z] of [[70, -528], [96.5, -528], [70, -500], [112, -546]]) if (free(x, z, 0.5)) brazier(x, z); scatter(58, 118, -554, -498, 16, 33, 1.0, (x, z, i) => i % 3 ? goods(x, z, 1) : (barrel(at(x, z), x, z), circle(x, z, 0.4)));
  { const BR = BRIDGES[1], top = x => -5 + deckLift(BR, x, -528), prof = (y0, lift, a0 = BR[0], a1 = BR[1]) => { const sh = new THREE.Shape(); sh.moveTo(a0, top(a0) + lift); for (let k = 1; k <= 24; k++) { const x = a0 + (a1 - a0) * k / 24; sh.lineTo(x, top(x) + lift); } return sh; };
    // the footbridge (T022): a hump of stone over the channel on one round arch, its deck where the hero walks (BRIDGES[1] in land.js), a low wall each side
    const body = prof(0, 0); body.lineTo(92.2, -5.0); body.lineTo(92, -6.3); for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI; body.lineTo(88 + 3.55 * Math.cos(a), -6.3 + 1.5 * Math.sin(a)); } body.lineTo(84, -6.3); body.lineTo(83.8, -5.0); body.closePath();
    const bg = new THREE.ExtrudeGeometry(body, { depth: 4, bevelEnabled: false }); bg.translate(0, 0, -530); put(root, bg, S1);
    for (const zw of [-530, -526.32]) { const w = prof(0, 0.72, 83.4, 92.6); for (let k = 24; k >= 0; k--) { const x = 83.4 + 9.2 * k / 24; w.lineTo(x, top(x) - 0.05); } const g = new THREE.ExtrudeGeometry(w, { depth: 0.32, bevelEnabled: false }); g.translate(0, 0, zw); put(root, g, S3); rect(83.4, 92.6, zw, zw + 0.32); }
    for (const [x, zw] of [[83.4, -529.84], [92.6, -529.84], [83.4, -526.16], [92.6, -526.16]]) { put(root, box(0.5, 1.0, 0.5), S2, x, top(x) + 0.4, zw); put(root, box(0.6, 0.12, 0.6), S3, x, top(x) + 0.95, zw); } }
  row(58, -564, 96, -564, 0, 1, ['cot', 'cot', 'store'], { o: poor, jit: 1.2, off: 0.2 }); row(53.5, -494, 53.5, -524, -1, 0, ['cot', 'two'], { jit: 0.9, face: 0 });

  // ======== 4. THE MARKET (west): a square of stalls round a statue, opening on the road to the west gate; shops and guild halls
  pave(-106, -638, -68, -638, 30); statue(-87, -640, 9);
  { const cloth = [C.cloth, '#3f6f8a', '#4d6b52', '#b98a3a', '#7a4a6a'], stock = [['#d8483c', '#e8a040', '#7fae3a'], ['#e8d9a8', '#b98a5a', '#ece4d2'], ['#8a5cc0', '#e8c040', '#d8483c'], ['#b98a5a', '#7fae3a', '#e8d9a8']]; let i = 0;
    for (const z of [-649, -642.4, -633, -626.6]) for (const x of [-101, -94.4, -79.6, -73]) { const sx = x + 1.2 * (rnd(i, 51) - 0.5), sz = z + 1.0 * (rnd(i, 52) - 0.5); stall(on(0), sx, sz, cloth[i % 5], stock[i % 4]); rect(sx - 1.3, sx + 1.3, sz - 0.6, sz + 0.6); i++; }
    for (const [x, z] of [[-104, -637], [-70.5, -645], [-90, -628], [-83, -651]]) goods(x, z); for (const [x, z] of [[-93, -636], [-81, -636], [-104, -625], [-70, -625], [-104, -651], [-70, -651]]) brazier(x, z); }
  row(-108, -653, -66, -653, 0, -1, ['store', 'bake', 'store', 'smith', 'store'], { name: 'shop', jit: 0.3 }); row(-106, -652, -106, -624, -1, 0, ['store', 'bake', 'store'], { name: 'shop', jit: 0.3 });
  row(-60, -664, -60, -622, 1, 0, ['hall', 'hall', 'store'], { name: 'guild', jit: 0.3, o: grey });
  B('inn', 'greatInn', -98, southOf(GW, 6.4, 6), 2); row(-90, -615, -64, -615, 0, 1, ['hall', 'hall', 'store'], { name: 'guild', jit: 0.3, o: grey }); row(-118, -615, -104, -615, 0, 1, ['store', 'bake'], { name: 'shop', jit: 0.3 });
  row(-60, -614, -60, -574, 1, 0, ['store', 'bake', 'two', 'store'], { name: 'shop', jit: 0.5 });
  row(-116, -593.5, -66, -593.5, 0, -1, ['two', 'cot', 'store', 'two'], { jit: 0.8, gap: yard }); row(-116, -590.5, -66, -590.5, 0, 1, ['cot', 'two', 'cot'], { jit: 0.9, gap: yard }); row(-116, -572, -66, -572, 0, -1, ['two', 'store', 'cot', 'two'], { jit: 0.7 });
  for (const [x, z] of [[-110, -621.5], [-66, -621.5], [-58, -640], [-114, -612]]) lampAt(x, z); scatter(-118, -54, -612, -574, 8, 41, 1.2, clutter);

  // ======== 5. THE CASTLE (the middle): a mound of rock faced with pale stone, walled along its edge. Its great gate is shut
  // from inside: the way in is round the west side and up the back stair. Houses crowd against the foot of the mound.
  { const { x0: CW, x1: CE, z0: CN, z1: CS, y } = MOUND, kz = -636;
    wall(CW, CS, -11.5, CS, y, 3.2, 1.6, 1, PALE); wall(11.5, CS, CE, CS, y, 3.2, 1.6, 1, PALE); wall(CE, CN, CE, CS, y, 3.2, 1.6, -1, PALE); wall(CW, CN, CW, -640, y, 3.2, 1.6, 1, PALE); wall(CW, -632, CW, CS, y, 3.2, 1.6, 1, PALE); wall(CW, CN, CE, CN, y, 3.2, 1.6, -1, PALE);
    gatehouse(0, CS, y, 9, 9, PALE); portcullis('citadel', 0, CS, 6.2, -1, false); for (const [x, z, i] of [[CW, CS, 1], [CE, CS, 2], [CW, CN, 3], [CE, CN, 4]]) tower(x, z, 0, 4.6, y + 11, 2, i, 2, PALE); for (const x of [-25, 25]) tower(x, CS, 0, 3.2, y + 7, false, x, 2, PALE); tower(CE, -622, 0, 3.4, y + 8, true, 3, 2, PALE); tower(8, CN, 0, 3.4, y + 8, true, 5, 2, PALE);
    pave(0, CS - 2, 0, kz + 9, 6); pave(-30, -606, 30, -606, 4);
    build('keep', { x: 0, y, z: kz, rot: 0, w: 11, d: 9, h: 3.4, upper: 3.0, roof: C.slate, rise: 1.4, wall: '#c9c4b6', door: 0, wins: [[-3.6], [3.6], [-3.2, 'u'], [0, 'u'], [3.2, 'u']], chimney: 0, shutter: '#44474c', path: 0.3 }, 0, 'hall', 'bedroom', true);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = sx * 7.6, z = kz + sz * 6.6, tall = sx < 0 && sz < 0, h = tall ? 30 : 14; put(root, lathe([[2.1, -1], [1.9, 1], [1.8, h - 1.3], [2.1, h - 0.7], [2.1, h], [0.01, h]], 14), PALE, x, y, z); for (let k = 0; k < 7; k++) put(root, box(0.9, 1.0, 0.5), S3, x + Math.sin(k / 7 * TAU) * 1.9, y + h + 0.5, z + Math.cos(k / 7 * TAU) * 1.9, 0, k / 7 * TAU); if (sx * sz > 0) put(root, lathe([[2.5, 0], [1.9, 0.7], [0.8, tall ? 4.4 : 2.6], [0.03, tall ? 8 : 4.4]], 14), SLATE, x, y + h + 1, z); circle(x, z, 2.2); } // a turret at each corner of the keep; one of them is the tall tower that is seen from everywhere
    { const g = grp(root, -7.6, y, kz - 6.6); put(g, cyl(0.07, 0.1, 7, 6), IRON, 0, 42, 0); put(g, new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(5.6, -0.25), new THREE.Vector2(4.6, -1.2), new THREE.Vector2(5.6, -2.15), new THREE.Vector2(0, -2.4)])), new THREE.MeshLambertMaterial({ color: '#8c3b2c', side: THREE.DoubleSide }), 0.09, 45.2, 0, 0, -0.5); }
    const CIT = { wall: '#c9c4b6', roof: C.slate };
    B('smith', 'armoury', -22, northOf(-606, 5.4, 4), 0, CIT); B('hall', 'guardhouse', 23, northOf(-606, 5.6, 4), 0, CIT); B('barn', 'castleStable', -24, -648, 0, { wall: '#8c6a4a', roof: C.slate }); B('store', 'castleStore', 25, -649, 0, CIT);
    for (const [x, z] of [[-9, -594], [9, -594], [-18, -602], [18, -602], [-9, kz + 8], [9, kz + 8], [-34, -636]]) brazier(x, z); well(20, -626);
    // the court is lived in (T018): a garden with a statue on the west side, a drill ground on the east, lamps down the way to the keep, a second yard behind it, and the clutter of a working castle wherever there is room
    { const gx = -19, gz = -622; for (const [dx, dz] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) tree(gx + dx, gz + dz, dx + dz, 'maple'); statue(gx, gz, 5); for (const sgn of [1, -1]) { bench(on(y), gx + sgn * 3.6, gz + 2.4, sgn > 0 ? -Math.PI / 2 : Math.PI / 2); rect(gx + sgn * 3.6 - 0.3, gx + sgn * 3.6 + 0.3, gz + 1.65, gz + 3.15); lowTop(0.5, 1); }
      for (let i = 0; i < 5; i++) strawman(15 + (i % 3) * 5.5 + rnd(i, 8), -612 - Math.floor(i / 3) * 6 - (i % 2), i, y); for (let i = 0; i < 2; i++) butt(28 + i * 4, -621, y);
      fence(root, A.cols, 11, -609, 33, -609); fence(root, A.cols, 33, -609, 33, -622);
      for (const z of [-598, -612, -620]) for (const sgn of [1, -1]) lampAt(sgn * 4.2, z);
      for (const [x, z] of [[-8, -651], [8, -651]]) tree(x, z, x, 'yew'); statue(0, -652, 4.4);
      for (const sgn of [1, -1]) { tree(sgn * 11.5, -599.5, sgn + 2, 'yew'); cart(on(y), sgn * 15, -603.2, sgn * 0.6); circle(sgn * 15, -603.2, 1.0); goods(sgn * 7.5, -600.5, sgn); hay(on(y), sgn * 20, -598, sgn); circle(sgn * 20, -598, 0.6); strawman(sgn * 26.5, -601, sgn + 3, y); }
      scatter(MOUND.x0 + 3, MOUND.x1 - 3, MOUND.z0 + 3, MOUND.z1 - 4, 34, 93, 1.2, clutter); }
    line(CW + 3, CS, -9, CS, 0, -1, 1.35, ['cot', 'store', 'cot'], CIT, { name: 'wallhouse' }); line(9, CS, CE - 3, CS, 0, -1, 1.35, ['store', 'cot', 'smith'], CIT, { name: 'wallhouse' }); line(CE, CN + 4, CE, CS - 16, -1, 0, 1.35, ['cot', 'store', 'cot', 'smith'], CIT, { name: 'wallhouse' });
    // at the foot of the mound, outside it: the statues and fires at the great stair, and houses with their backs to the rock
    for (const s of [1, -1]) { statue(s * 10.5, -577, 5, s > 0 ? -0.5 : 0.5); brazier(s * 7.6, -573.5); }
    line(CE, CN + 3, CE, CS - 3, 1, 0, 0.5, ['cot', 'two', 'cot', 'store'], null, { name: 'rockhouse', jit: 0.5 }); line(CW + 2, CN, CE - 2, CN, 0, -1, 0.5, ['two', 'cot', 'cot'], null, { name: 'rockhouse', jit: 0.5 });
    line(CW, -612, CW, CS - 3, -1, 0, 0.5, ['cot', 'two'], null, { name: 'rockhouse', jit: 0.5 }); line(CW, CN + 2, CW, -644, -1, 0, 0.5, ['cot', 'two'], null, { name: 'rockhouse', jit: 0.5 });
    line(CW + 2, CS, -16, CS, 0, 1, 0.5, ['cot', 'store', 'cot'], null, { name: 'rockhouse', jit: 0.4 }); line(16, CS, CE - 2, CS, 0, 1, 0.5, ['store', 'cot', 'two'], null, { name: 'rockhouse', jit: 0.4 }); }

  // ======== 6. THE TRADES (east): smithies, bakehouses, works and warehouses, with yards of timber, carts and barrels between
  row(56, GE + 3, 82, GE + 3, 0, 1, ['smith', 'barn', 'smith', 'bake'], { name: 'works', o: trade, jit: 0.9, gap: clutter }); row(90, GE + 3, 118, GE + 3, 0, 1, ['barn', 'smith', 'store'], { name: 'works', o: trade, jit: 0.9, gap: clutter });
  row(56, GE - 3, 82, GE - 3, 0, -1, ['smith', 'bake', 'barn'], { name: 'works', o: trade, jit: 0.9, gap: clutter }); row(90, GE - 3, 118, GE - 3, 0, -1, ['barn', 'store', 'smith'], { name: 'works', o: trade, jit: 0.9, gap: clutter });
  row(88, -656, 88, -622, 1, 0, ['smith', 'barn', 'bake'], { name: 'works', o: trade, jit: 1, gap: clutter }); row(84, -656, 84, -622, -1, 0, ['barn', 'smith'], { name: 'works', o: trade, jit: 1, gap: clutter });
  row(88, -598, 88, -574, 1, 0, ['barn', 'smith', 'mill'], { name: 'warehouse', o: trade, jit: 1, gap: clutter }); row(84, -598, 84, -574, -1, 0, ['smith', 'barn'], { name: 'works', o: trade, jit: 1, gap: clutter });
  row(56, -572, 82, -572, 0, -1, ['barn', 'mill', 'barn'], { name: 'warehouse', o: trade, jit: 0.8 }); row(54, -662, 54, -618, 1, 0, ['two', 'cot'], { jit: 0.8, face: 0, off: 0.3 }); row(56, -658, 82, -658, 0, 1, ['bake', 'two', 'store'], { jit: 0.8 });
  row(90, -658, 118, -658, 0, 1, ['barn', 'smith'], { name: 'works', o: trade, jit: 0.8 }); row(108, -572, 118, -572, 0, -1, ['barn'], { name: 'warehouse', o: trade });
  scatter(54, 118, -656, -574, 30, 61, 1.2, clutter); for (const [x, z] of [[58, -606], [100, -614], [88.6, -640], [83.4, -586], [112, -568]]) if (free(x, z, 0.4)) lampAt(x, z);

  // ======== 7. THE TEMPLE WARD (north-west): the temple on its platform, with its crypt, graves and yews; almshouses below
  build('temple', { x: -88, y: 3, z: -722, rot: 0, w: 8.4, d: 10, h: 4.4, roof: C.slate, rise: 3.4, wall: '#d6d0c0', door: 0, wins: [[-2.8], [2.8], [0, 'e'], [0, 'w']], chimney: 0, shutter: '#5a5f7a', path: 0.3, local: true, cellarKind: 'crypt' }, 0, 'chapel', null, true, P => {
    const y = 0.45 + 4.4; put(P.top, lathe([[1.9, 0], [1.9, 5.6], [2.15, 5.9], [2.15, 6.4], [0.01, 6.4]], 4), mat('#d6d0c0'), 0, y + 1.2, 3.2, 0, Math.PI / 4); put(P.top, lathe([[2.5, 0], [1.7, 1.2], [0.7, 5.2], [0.03, 9.6]], 4), mat(C.slate), 0, y + 7.6, 3.2, 0, Math.PI / 4); put(P.top, lathe([[0.01, 0], [0.3, 0.3], [0.01, 0.9]], 8), GOLD, 0, y + 17.2, 3.2); for (let i = 0; i < 4; i++) put(P.top, box(0.6, 1.7, 0.12), mat('#1b1814'), Math.sin(i * TAU / 4) * 1.36, y + 5.4, 3.2 + Math.cos(i * TAU / 4) * 1.36, 0, i * TAU / 4); });
  pave(-88, -716.5, -88, -695, 3); for (const s of [1, -1]) { brazier(-88 + s * 3.4, -698); statue(-88 + s * 8, -702, 4.6); brazier(-88 + s * 5.6, -686 + 3.4); }
  for (let i = 0; i < 26; i++) { const west = i % 2, x = (west ? -107 : -78.5) + rnd(i, 3) * 9.5, z = -735 + rnd(i, 4) * 26, g = grp(on(3), x, 0, z, 0.3 * (rnd(i, 5) - 0.5)); if (!free(x, z, 0.9)) continue; if (i % 5 === 4) { put(g, box(0.9, 0.5, 1.9), S2, 0, 0.25, 0); put(g, box(1.0, 0.12, 2.0), S3, 0, 0.56, 0); rect(x - 0.5, x + 0.5, z - 1, z + 1); lowTop(0.62, 1); } else { put(g, lathe([[0.36, 0], [0.36, 0.7], [0.3, 0.9], [0.16, 1.0], [0.01, 1.02]], 10), i % 2 ? S2 : S3, 0, 0, 0).scale.z = 0.3; put(g, box(0.8, 0.1, 0.3), S2, 0, 0.05, 0); circle(x, z, 0.3); } } // the graves, either side of the temple
  for (const [x, z] of [[-106, -698], [-70, -698], [-104, -734], [-71, -733]]) tree(x, z, 0, 'yew');
  row(-116, -674, -66, -674, 0, -1, ['hall', 'two', 'hall', 'two'], { name: 'almshouse', o: rich, jit: 0.4 }); row(-116, -670, -66, -670, 0, 1, ['two', 'cot', 'two'], { jit: 0.6 });
  row(-60, -742, -60, -690, 1, 0, ['two', 'hall', 'two'], { name: 'townhouse', o: rich, jit: 0.4 }); row(-60, -684, -60, -674, 1, 0, ['two'], { jit: 0.4 });
  for (const [x, z] of [[-116, -689], [-64, -692], [-58, -716]]) if (free(x, z, 0.4)) lampAt(x, z); tree(-114, -690.5, 1); tree(-70, -690.5, 2);

  // ======== 8. THE UPPER WARD (north, middle): the well-off. Here everything is in order: halls in even rows along the
  // avenue to the north gate, and behind them walled gardens with trees in lines.
  for (const s of [1, -1]) { line(s * 3.5, -742, s * 3.5, -711, s, 0, 0.9, ['hall', 'two'], rich(), { face: 1, name: 'hall' }); line(s * 3.5, -701, s * 3.5, -673, s, 0, 0.9, ['hall', 'two'], rich(), { face: 1, name: 'hall' }); }
  line(12, -708.5, 44, -708.5, 0, -1, 0.7, ['hall', 'two'], rich(), { face: 1, name: 'hall' }); line(-24, -708.5, -12, -708.5, 0, -1, 0.7, ['two'], rich(), { face: 1, name: 'hall' }); line(-44, -708.5, -32, -708.5, 0, -1, 0.7, ['hall'], rich(), { face: 1, name: 'hall' });
  line(-44, -671, -12, -671, 0, -1, 0.7, ['two', 'hall'], rich(), { face: 1, name: 'hall' }); line(12, -671, 27, -671, 0, -1, 0.7, ['two'], rich(), { face: 1, name: 'hall' }); line(33, -671, 46, -671, 0, -1, 0.7, ['hall'], rich(), { face: 1, name: 'hall' });
  for (const [gx, gz] of [[-28, -691], [20, -727]]) { fence(root, A.cols, gx - 12, gz - 9, gx + 12, gz - 9); fence(root, A.cols, gx - 12, gz + 9, gx - 2, gz + 9); fence(root, A.cols, gx + 2, gz + 9, gx + 12, gz + 9); fence(root, A.cols, gx - 12, gz - 9, gx - 12, gz + 9); fence(root, A.cols, gx + 12, gz - 9, gx + 12, gz + 9);
    for (const dx of [-8, 8]) for (const dz of [-5, 5]) tree(gx + dx, gz + dz, dx + dz, 'maple'); statue(gx, gz, 5.4); for (const s of [1, -1]) { bench(on(0), gx + s * 4, gz + 2, s > 0 ? -Math.PI / 2 : Math.PI / 2); rect(gx + s * 4 - 0.3, gx + s * 4 + 0.3, gz + 1.25, gz + 2.75); lowTop(0.5, 1); } }
  for (const z of [-742, -724, -690, -676]) for (const s of [1, -1]) lampAt(s * 4.6, z);

  // ======== 9. THE BARRACKS (north-east): two blocks, the drill yard with its straw men and butts, the army's stable and smith
  B('block', 'barracks', 60, northOf(-706, 6.4), 0, grey()); B('block', 'barracks', 60, northOf(-706, 6.4) - 9.5, 0, grey()); B('block', 'barracks', 62, southOf(-706, 6.4), 2, grey()); B('smith', 'armourer', 76, southOf(-706, 5.4), 2, grey()); B('barn', 'armyStable', 102, southOf(-706, 6.2) + 1, 2, { wall: '#8c6a4a', roof: C.slate });
  fence(root, A.cols, 70, -712, 70, -743); fence(root, A.cols, 116, -712, 116, -743); fence(root, A.cols, 70, -743, 116, -743); fence(root, A.cols, 70, -712, 88, -712); fence(root, A.cols, 95, -712, 116, -712);
  for (let i = 0; i < 6; i++) { const x = 78 + (i % 3) * 12 + rnd(i, 8), z = -720 - Math.floor(i / 3) * 9, g = grp(on(0), x, 0, z, 0.5 * i); put(g, cyl(0.08, 0.1, 1.7, 6), WOOD, 0, 0.85, 0); put(g, box(1.3, 0.1, 0.1), WOOD, 0, 1.3, 0); put(g, lump(new THREE.CapsuleGeometry(0.26, 0.5, 3, 8), 0.03, 4), mat('#b79a55'), 0, 1.05, 0); put(g, lump(new THREE.IcosahedronGeometry(0.2, 1), 0.04, 5), mat('#b79a55'), 0, 1.75, 0); circle(x, z, 0.35); } // straw men to strike at
  for (let i = 0; i < 3; i++) { const x = 100 + i * 4, g = grp(on(0), x, 0, -740); put(g, cyl(0.06, 0.07, 1.5, 5), WOOD, -0.4, 0.7, 0.2, 0.25); put(g, cyl(0.06, 0.07, 1.5, 5), WOOD, 0.4, 0.7, 0.2, 0.25); const t = put(g, cyl(0.62, 0.62, 0.2, 18), mat('#d8c9a0'), 0, 1.1, 0, Math.PI / 2 - 0.25); put(t, cyl(0.4, 0.4, 0.21, 18), mat('#b9483a')); put(t, cyl(0.16, 0.16, 0.22, 12), mat('#e8c040')); rect(x - 0.7, x + 0.7, -740.5, -739.5); } // archery butts
  for (const [x, z] of [[74, -715], [112, -728], [74, -740], [52, -709.5], [92, -702]]) if (free(x, z, 0.5)) brazier(x, z);
  row(56, -662, 82, -662, 0, -1, ['two', 'cot', 'hall'], { jit: 0.6 }); row(90, -662, 118, -662, 0, -1, ['two', 'two', 'cot'], { jit: 0.6 }); row(88, -700, 88, -668, 1, 0, ['cot', 'two'], { jit: 0.7 }); row(84, -694, 84, -668, -1, 0, ['two', 'cot'], { jit: 0.7 });
  scatter(54, 118, -700, -664, 8, 71, 1.2, clutter);

  // ======== RAILS ALONG EVERY DROP: wherever one level ends above another (round the sunk quarter, round the temple's
  // platform, at the head of the castle's back stair), a stone parapet stands on the upper edge. Stairs and ramps are left open.
  { const RAIL = mat('#a49e92'), hAt = (i, j) => cellY(i, j, W + (i + 0.5) * G, N + (j + 0.5) * G), landing = (x, z) => x < MOUND.x0 && x > -44 && z > -640 && z < -632;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { if (rampAt(i, j) >= 0) continue;
      for (const [di, dj] of [[1, 0], [0, 1]]) { const i2 = i + di, j2 = j + dj; if (i2 >= NX || j2 >= NZ || rampAt(i2, j2) >= 0) continue; const a = hAt(i, j), b = hAt(i2, j2); if (Math.abs(a - b) < 1.5) continue;
        const top = Math.max(a, b), s = a > b ? -1 : 1, ex = W + (i + 1) * G, ez = N + (j + 1) * G, mx = W + (i + 0.5) * G, mz = N + (j + 0.5) * G;
        if (top === MOUND.y && !landing(mx, mz) && !landing(mx + di * G, mz + dj * G)) continue; // the castle has its own wall along the mound's edge
        if (di) { const x = ex + s * 0.24; put(root, box(0.3, 0.2, G), RAIL, x, top + 1.02, mz); put(root, box(0.16, 0.86, G), S2, x, top + 0.48, mz); if (j % 2 === 0) put(root, box(0.4, 1.22, 0.4), S3, x, top + 0.61, N + j * G); }
        else { const z = ez + s * 0.24; put(root, box(G, 0.2, 0.3), RAIL, mx, top + 1.02, z); put(root, box(G, 0.86, 0.16), S2, mx, top + 0.48, z); if (i % 2 === 0) put(root, box(0.4, 1.22, 0.4), S3, W + i * G, top + 0.61, z); } } } }

  // ======== OUTSIDE THE WALLS. The poor who have no place inside live against the wall by the east gate, on both sides of
  // the road: hovels with their backs to the stone, a ragged second row facing them, lean-tos, fires, washing. A few more
  // stand outside the west gate. (The country itself, its roads, trees and beasts, is in outskirts.js.)
  { const leanTo = (x, z, ry, i) => { const g = grp(root, x, 0, z, ry), w = 2.6 + rnd(i, 91), M = mat(i % 2 ? '#6a4e36' : '#5a4230'); for (const sx of [-1, 1]) { put(g, cyl(0.07, 0.08, 2.1, 5), WOOD, sx * w / 2, 1.05, 1.0, 0.05 * sx); put(g, cyl(0.07, 0.08, 1.4, 5), WOOD, sx * w / 2, 0.7, -1.0); }
      put(g, box(w + 0.5, 0.07, 2.6), M, 0, 1.82, 0, 0.34, 0, 0.03 * (i % 3 - 1)); put(g, box(w, 1.3, 0.06), mat('#7a6a4c'), 0, 0.65, -1.02); put(g, box(1.5, 0.16, 0.7), mat('#b9a877'), -0.2, 0.1, -0.4, 0, 0.2); if (i % 2) put(g, box(0.06, 1.5, 1.9), mat('#7a6a4c'), -w / 2, 0.75, 0); circle(x, z, 1.5); },
      fire = (x, z) => { const g = grp(root, x, 0, z); for (let k = 0; k < 7; k++) put(g, lump(new THREE.IcosahedronGeometry(0.16, 0), 0.1, 6), S2, Math.cos(k * 0.9) * 0.5, 0.08, Math.sin(k * 0.9) * 0.5); put(g, lathe([[0.2, 0], [0.24, 0.1], [0.12, 0.36], [0.01, 0.6]], 7), FLAME, 0, 0.1, 0); circle(x, z, 0.55); },
      washing = (x, z, ry, i) => { const g = grp(root, x, 0, z, ry); for (const s of [1, -1]) put(g, cyl(0.05, 0.06, 2.0, 5), WOOD, s * 1.8, 1.0, 0); put(g, box(3.6, 0.03, 0.03), mat('#3a3128'), 0, 1.86, 0); for (let k = 0; k < 4; k++) put(g, box(0.5 + 0.2 * rnd(i, k), 0.6 + 0.3 * rnd(k, i), 0.03), mat(['#b9ab8c', '#8c6a5a', '#7a8a6a', '#c9c2b2'][(i + k) % 4]), -1.3 + k * 0.85, 1.5, 0); circle(x - 1.8, z, 0.2); circle(x + 1.8, z, 0.2); };
    const o = TH / 2 + 0.3;
    line(E, GE + 14, E, -552, 1, 0, o, ['cot'], poor, { name: 'slum', jit: 0.9 }); line(E, -664, E, GE - 14, 1, 0, o, ['cot'], poor, { name: 'slum', jit: 0.9 });
    line(141, -660, 141, GE - 5, 1, 0, 0.4, ['cot'], poor, { name: 'slum', jit: 1.5, face: 1 }); line(139, GE + 5, 139, -560, 1, 0, 0.4, ['cot'], poor, { name: 'slum', jit: 1.5, face: 1 });
    line(130, GE + 4.5, 172, GE + 4.5, 0, 1, 0.3, ['cot'], poor, { name: 'slum', jit: 1.6, face: 1 }); line(152, GE - 4.5, 176, GE - 4.5, 0, -1, 0.3, ['cot'], poor, { name: 'slum', jit: 1.6, face: 1 });
    scatter(127, 178, -664, -556, 44, 81, 1.7, (x, z, i) => { const k = i % 6; if (k < 3) leanTo(x, z, rnd(i, 82) * TAU, i); else if (k === 3) fire(x, z); else if (k === 4) washing(x, z, rnd(i, 83) * TAU, i); else clutter(x, z, i * 5); });
    line(W, GW + 14, W, -580, -1, 0, o, ['cot'], poor, { name: 'slum', jit: 0.9 }); line(W, -650, W, GW - 14, -1, 0, o, ['cot'], poor, { name: 'slum', jit: 0.9 });
    scatter(-150, -127, -648, -584, 12, 85, 1.7, (x, z, i) => { const k = i % 4; if (k < 2) leanTo(x, z, rnd(i, 86) * TAU, i); else if (k === 2) fire(x, z); else clutter(x, z, i * 5); }); }

  // ======== THE WALLS ARE LINED WITH BUILDINGS, inside: wherever there is still room along the outer wall a house stands
  // with its back to it and its door to the town.
  { const OUT = ['cot', 'two', 'cot', 'store', 'cot', 'two', 'bake', 'cot'], off = TH / 2 + 0.55, q = { name: 'wallhouse', jit: 0.5 };
    line(W + 7, S, 50, S, 0, -1, off, OUT, null, q); line(W + 7, N, E - 7, N, 0, 1, off, OUT, null, q); line(W, N + 7, W, S - 7, 1, 0, off, OUT, null, q); line(E, N + 7, E, -562, -1, 0, off, OUT, null, q);
    out.lined = bn; }

  // ======== FILLING THE GAPS (T013). Wherever there is still room for a house, one of the district's own kind goes up,
  // its door to the nearest street within sixteen paces and three paces clear before it, its roof clear of every other. Not in
  // the orderly parts (the castle, the upper ward), nor in the yards, gardens, paddock and graveyard, which are open on purpose.
  { const KEEP = [[MOUND.x0 - 2, MOUND.x1 + 2, MOUND.z0 - 2, MOUND.z1 + 2], [-50, 50, -750, -666], [68, 118, -745, -710], [-112, -64, -740, -686], [-114, -68, -526, -496], [-108, -66, -656, -620]],
      kept = (x, z) => KEEP.some(k => x > k[0] && x < k[1] && z > k[2] && z < k[3]),
      what = (x, z) => x > 52 && z > -562 ? [['cot', 'cot', 'store'], 'hovel', poor] : x > 52 && z > -666 ? [['smith', 'barn', 'store', 'bake'], 'works', trade] : x > 52 ? [['two', 'cot', 'hall'], 'house', grey]
        : x < -52 && z > -574 ? [['cot', 'cot', 'two'], 'house', poor] : x < -52 && z > -664 ? [['store', 'bake', 'two', 'cot'], 'shop', null] : x < -52 ? [['two', 'cot'], 'house', null] : [['two', 'cot', 'store'], 'townhouse', null];
    let tries = 0, put0 = bn;
    for (let gz = N + 6; gz < S - 4; gz += 5.5) for (let gx = W + 6; gx < E - 4; gx += 5.5) { tries++;
      const x = gx + 2.4 * (rnd(tries, 101) - 0.5), z = gz + 2.4 * (rnd(tries, 102) - 0.5); if (kept(x, z)) continue;
      const [kinds, name, o] = what(x, z), kind = kinds[Math.floor(rnd(tries, 103) * kinds.length)], k0 = K[kind][0], sw = 0.88 + 0.26 * rnd(tries, 104), w = +(k0.w * (k0.upper ? Math.max(0.95, sw) : sw)).toFixed(2), d = +(k0.d * (0.92 + 0.16 * rnd(tries, 105))).toFixed(2);
      // the way to the nearest street
      let best = null; for (let r = 0; r < 4; r++) { const [dx, dz] = DIR[r], half = (r % 2 ? w : d) / 2; for (let k = 1; k <= 16; k++) { const px = x + dx * (half + k), pz = z + dz * (half + k); if (paved(px - 0.3, px + 0.3, pz - 0.3, pz + 0.3)) { if (!best || k < best[1]) best = [r, k]; break; } } }
      if (!best || best[1] < 1) continue; const rr = best[0], [dx, dz] = DIR[rr], hx = (rr % 2 ? d : w) / 2, hz = (rr % 2 ? w : d) / 2;
      if (paved(x - hx - 0.5, x + hx + 0.5, z - hz - 0.5, z + hz + 0.5) || !roofFree(roofAt(x, z, w, d, rr), 0.4) || hit(x - hx - 0.4 - (dx < 0 ? 3 : 0), x + hx + 0.4 + (dx > 0 ? 3 : 0), z - hz - 0.4 - (dz < 0 ? 3 : 0), z + hz + 0.4 + (dz > 0 ? 3 : 0))) continue;
      B(kind, name, x, z, rr, { w, d, h: +((k0.h || 2.6) * (0.9 + 0.2 * rnd(tries, 106))).toFixed(2), ...(typeof o === 'function' ? o(tries, kind) : {}) }); }
    out.filled = bn - put0; console.info('city buildings', bn, 'of which filling gaps', bn - put0); }
  for (const a of LATER) scatterNow(...a);

  bake(root, scene);
  return Object.assign(out, { gates, hub: [0, -536],
    ways: [[[0, S - 6], [0, -530], [0, -566]], [[-108, -530], [-6, -530], [42, -530]], [[-50, -568], [0, -568], [50, -568]], [[-49, -568], [-49, -618], [-49, -668]], [[50, -568], [50, -610], [50, -668]], [[-50, -668], [0, -668], [50, -668]], [[0, -672], [0, -706], [0, -742]],
      [[-116, GW], [-88, GW], [-54, GW]], [[56, GE], [86, GE], [116, GE]], [[-62, -740], [-62, -672], [-62, -592], [-62, -536]], [[86, -704], [86, -660], [86, -576]], [[-58, -706], [0, -706], [112, -706]], [[-114, -570], [-56, -570]], [[56, -570], [114, -570]], [[-100, -624], [-74, -624], [-74, -652]], [[128, GE], [170, GE]]] });
}
