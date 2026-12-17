// The country outside the city's west, east and north gates (build 74). Like the wilds on the road from the village, each
// is built when the hero comes near (the chunk grid in game.js) and thrown away when he is far off; the ground under them
// is the one piece of ground the whole country shares (ground.js), level here. Each has a road out from its gate that
// wanders to the far side and stops at a barrier where more country will join; an edge you can see on its three open
// sides (the city wall is the fourth); things that grow, things to gather, and beasts. Nothing here has a story yet.
// The poor houses against the wall outside the east and west gates are buildings, and so are put up by city.js.
import * as THREE from 'three';
import { grassMat } from './wind.js';
import { treeModel, fuse } from './stations.js';
import { OUT, ss, hillY } from './land.js';

// id, where it lies, where its gate is, which way the road leaves it, and what it is like
export const OUTS = [
  { id: 'west', ...OUT.west, gate: [-122, -618], dir: [-1, 0], look: 'fields', seed: 11 },
  { id: 'east', ...OUT.east, gate: [122, -610], dir: [1, 0], look: 'marsh', seed: 12 },
  { id: 'north', ...OUT.north, gate: [0, -748], dir: [0, -1], look: 'heath', seed: 13 },
];
const mats = {}, mat = (c, e) => mats[c + (e || '')] ||= new THREE.MeshLambertMaterial({ color: c, emissive: e || '#000000', side: THREE.DoubleSide });
const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const lump = (geo, amp, f = 5) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + amp * Math.sin(x * f + y * f * 0.7) * Math.cos(z * f * 0.9 + x); p.setXYZ(i, x * w, y * w, z * w); } geo.computeVertexNormals(); return geo; };
const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

export function buildOut(scene, A) {
  const { id, x0, x1, z0, z1, gate: [gx, gz], dir: [dx, dz], look, seed } = A, cols = [], objs = [], root = new THREE.Group(), R = { cols, objs, chop: [], rocks: [], pick: [], fish: [], dens: [] };
  const rect = (xa, xb, za, zb) => cols.push({ t: 'b', x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: Math.min(za, zb), z1: Math.max(za, zb) }), circle = (x, z, r) => cols.push({ t: 'c', x, z, r });
  const len = dx ? (dx < 0 ? gx - x0 : x1 - gx) : gz - z0, px = -dz, pz = dx; // how far the road runs, and the direction across it
  const sway = t => (10 * Math.sin(t * 0.043 + seed) + 4.5 * Math.sin(t * 0.11 + seed * 2)) * ss(dx ? 56 : 14, dx ? 100 : 50, t), roadAt = t => [gx + dx * t + px * sway(t), gz + dz * t + pz * sway(t)];
  const along = (x, z) => (x - gx) * dx + (z - gz) * dz, offRoad = (x, z, m) => { const t = along(x, z); return Math.abs((x - gx) * px + (z - gz) * pz - sway(Math.max(0, t))) > m; };
  const end = roadAt(len);
  // nothing grows where the poor have built against the wall
  const built = (x, z) => (id === 'east' && x < 182 && z > -668 && z < -550) || (id === 'west' && x > -154 && z > -654 && z < -578);
  // ---- the road: a ribbon of worn earth, wider at the gate
  { const n = Math.ceil(len / 1.6) + 1, pos = new Float32Array(n * 6), idx = [];
    for (let i = 0; i < n; i++) { const t = i * 1.6, [x, z] = roadAt(t), [x2, z2] = roadAt(t + 0.5), L = Math.hypot(x2 - x, z2 - z), nx = -(z2 - z) / L, nz = (x2 - x) / L, w = 1.8 + 0.3 * Math.sin(t * 0.37) + 1.2 * ss(26, 0, t); pos.set([x - nx * w, 0.018, z - nz * w, x + nx * w, 0.018, z + nz * w], i * 6); if (i < n - 1) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals(); const rd = new THREE.Mesh(rg, mat('#c9ae7e')); rd.receiveShadow = true; scene.add(rd); objs.push(rd); }
  // ---- the edges. Never an unseen wall: a bank of brush with close trunks behind it (fields, marsh) or a face of rock
  // (heath), all the way round the three open sides; and where the road runs out, a barrier of its own.
  const edge = (ax, az, bx, bz, ox, oz) => { const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; rect(ax + ox * 0.2, bx + ox * 3.2 + (ax === bx ? 0 : 0), az + oz * 0.2, bz + oz * 3.2);
    for (let t = 0, k = 0; t < L; t += 2.1, k++) { const j = Math.round(ax * 3 + az * 5) + k, x = ax + ux * t + ox * (0.9 + 0.7 * rnd(j, 90)), z = az + uz * t + oz * (0.9 + 0.7 * rnd(j, 97)); if (Math.hypot(x - end[0], z - end[1]) < 2.6) continue;
      if (look === 'heath') { const h = 2.6 + 2.0 * rnd(j, 95); put(root, lump(new THREE.BoxGeometry(2.4 + rnd(j, 96), h, 3.0, 3, 4, 3), 0.1, 1.3), mat(j % 3 ? '#8a857d' : j % 2 ? '#7a756c' : '#96918a'), x + ox * 0.7, h / 2 - 0.5, z + oz * 0.7, 0.05 * Math.sin(j), 0.3 * Math.sin(j * 1.7) + (ox ? Math.PI / 2 : 0), 0.1 * Math.sin(j * 2.3)); }
      else { put(root, lump(new THREE.IcosahedronGeometry(1.3 + 0.4 * rnd(j, 91), 1), 0.22, 2.2), mat(j % 3 ? '#2f5230' : j % 2 ? '#3a6038' : '#27462a'), x, 0.7 + 0.3 * rnd(j, 92), z).scale.set(1.2, 1.0 + 0.3 * rnd(j, 93), 1.2);
        if (j % 2) { const th = 5 + 2 * rnd(j, 94), tx = x + ox * 2.8, tz = z + oz * 2.8; put(root, new THREE.CylinderGeometry(0.2, 0.32, th, 7), mat('#4e3a2a'), tx, th / 2, tz); put(root, lump(new THREE.IcosahedronGeometry(2.3 + 0.6 * rnd(j, 95), 1), 0.2, 1.6), mat(j % 4 ? '#35542c' : '#40602f'), tx, th + 0.6, tz).scale.y = 0.75; } } } };
  if (dx) { edge(x0, z0, x1, z0, 0, -1); edge(x0, z1, x1, z1, 0, 1); const fx = dx < 0 ? x0 : x1; edge(fx, z0, fx, z1, dx, 0); } else { edge(x0, z0, x0, z1, -1, 0); edge(x1, z0, x1, z1, 1, 0); edge(x0, z0, x1, z0, 0, -1); }
  for (let i = 0; i < 5; i++) { const bx = end[0] + dx * (0.6 + 0.3 * (i % 2)) + px * (i - 2) * 0.2, bz = end[1] + dz * (0.6 + 0.3 * (i % 2)) + pz * (i - 2) * 0.2; if (look === 'heath') put(root, lump(new THREE.IcosahedronGeometry(1.0 + 0.4 * rnd(i, 70), 1), 0.2), mat(i % 2 ? '#8a857d' : '#7a756c'), bx + px * (i - 2) * 1.1, 0.6 + (i % 2) * 0.7, bz + pz * (i - 2) * 1.1); else put(root, new THREE.CylinderGeometry(0.28, 0.32, 5.6, 8), mat(i % 2 ? '#5a4230' : '#4e3a2a'), bx, 0.3 + i * 0.5 - (i > 2 ? 0.9 : 0), bz, Math.PI / 2, dx ? 0.2 * Math.sin(i * 3) : Math.PI / 2 + 0.2 * Math.sin(i * 3)); } // where the road stops: felled trunks, or a fall of rock
  // ---- what each has of its own
  const waters = [], wet = (x, z, m) => waters.some(w => Math.hypot(x - w[0], z - w[1]) < w[2] + m);
  const pond = (x, z, r) => { waters.push([x, z, r]); const g = new THREE.CircleGeometry(r, 26).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const k = 1 + 0.16 * Math.sin(i * 1.9) + 0.1 * Math.sin(i * 0.7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k * 0.8); } put(root, g, mat('#4f93b8', '#0c2230'), x, 0.04, z); put(root, new THREE.CircleGeometry(r * 0.55, 20).rotateX(-Math.PI / 2), mat('#2c6688', '#06141c'), x, 0.05, z).scale.z = 0.8; circle(x, z, r * 0.78);
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + rnd(i, seed), rr = r * (0.95 + 0.2 * rnd(i, 5)), rx = x + Math.cos(a) * rr, rz = z + Math.sin(a) * rr * 0.8, n = 4 + (i % 4); for (let k = 0; k < n; k++) { const h = 0.9 + 0.8 * rnd(i * 9 + k, 78), b = put(root, new THREE.ConeGeometry(0.035, h, 4), mat(k % 3 ? '#6f8f3e' : '#86964a'), rx + 0.3 * rnd(k, i), h / 2, rz + 0.3 * rnd(i, k)); b.rotation.set(0.2 * (rnd(k, i) - 0.5), 0, 0.2 * (rnd(i, k) - 0.5)); if (k % 3 === 0) put(root, new THREE.CapsuleGeometry(0.045, 0.2, 2, 6), mat('#5a3c24'), b.position.x, h * 0.86, b.position.z); } }
    R.fish.push([x + r * 0.9, z + 1]); R.fish.push([x - r * 0.85, z - 2]); };
  const stook = (x, z, i) => { const g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); for (let k = 0; k < 5; k++) put(g, new THREE.ConeGeometry(0.16, 1.3, 6), mat(k % 2 ? '#d8b860' : '#c9a850'), Math.cos(k * 1.26) * 0.22, 0.62, Math.sin(k * 1.26) * 0.22, 0.22 * Math.sin(k * 1.26), 0, -0.22 * Math.cos(k * 1.26)); circle(x, z, 0.45); };
  const railFence = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.4)), ry = -Math.atan2(bz - az, bx - ax); for (let i = 0; i <= n; i++) put(root, new THREE.CylinderGeometry(0.07, 0.08, 1.2, 5), mat('#5a4230'), ax + (bx - ax) * i / n, 0.6 + 0.05 * Math.sin(i * 5), az + (bz - az) * i / n, 0.06 * Math.sin(i * 3), 0, 0.06 * Math.cos(i * 7)); for (const h of [0.45, 0.9]) put(root, box(L, 0.07, 0.05), mat('#6a4e36'), (ax + bx) / 2, h, (az + bz) / 2, 0, ry, 0.012 * Math.sin(ax + h)); rect(ax - 0.1, bx + 0.1, az - 0.1, bz + 0.1); cols[cols.length - 1].h = 1.0; };
  const den = (type, x, z, elite) => R.dens.push([type, x, z, elite]);
  if (look === 'fields') { // strips of wheat and cabbage behind rail fences near the wall, a pond, then rough pasture and woods
    for (const [fx0, fx1, fz0, fz1, crop] of [[-196, -160, -604, -580, 'wheat'], [-200, -166, -662, -636, 'cabbage'], [-232, -206, -596, -566, 'wheat']]) { railFence(fx0, fz0, fx1, fz0); railFence(fx0, fz1, fx1 - 4, fz1); railFence(fx0, fz0, fx0, fz1); railFence(fx1, fz0, fx1, fz1);
      for (let x = fx0 + 2.4; x < fx1 - 1.6; x += 2.6) for (let z = fz0 + 2.2; z < fz1 - 1.6; z += 2.8) { const jx = x + 0.6 * (rnd(x, z) - 0.5), jz = z + 0.6 * (rnd(z, x) - 0.5); if (rnd(x * 3, z) < 0.12) continue; if (crop === 'wheat' && rnd(x, z * 3) < 0.2) stook(jx, jz, x); else R.pick.push([jx, jz, crop]); } }
    pond(-226, -672, 7.5); pond(-168, -690, 4.5); for (let i = 0; i < 6; i++) R.rocks.push([-236 + (i % 3) * 2.6, -610 - Math.floor(i / 3) * 2.8, i % 2 ? 'tin' : 'copper']);
    for (const [x, z] of [[-178, -560], [-216, -640]]) den('fox', x, z); for (const [x, z] of [[-236, -690], [-240, -686], [-228, -548]]) den('boar', x, z); den('boar', -242, -552, 'Great boar');
  }
  if (look === 'marsh') { // beyond the hovels the ground is wet: pools with reeds, willows, and wolves where it is driest
    pond(206, -642, 9); pond(228, -574, 7); pond(186, -548, 5); pond(238, -668, 4.5);
    for (const [x, z] of [[214, -600], [218, -596], [222, -603]]) den('wolf', x, z); den('wolf', 236, -626, 'Great wolf'); for (const [x, z] of [[196, -676], [240, -548]]) den('boar', x, z); den('fox', 190, -590);
    for (let i = 0; i < 5; i++) R.rocks.push([232 + (i % 2) * 2.6, -640 + i * 2.4, 'tin']);
  }
  if (look === 'heath') { // open, stony, rising to the far hills: firs, heather and bracken, a ring of standing stones, bears
    { const cx = 52, cz = -822; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, h = 2.6 + 1.1 * rnd(i, 83), r = 6 + 0.5 * rnd(i, 84); put(root, lump(new THREE.BoxGeometry(0.9, h, 0.55, 3, 6, 2), 0.05, 3), mat(i % 2 ? '#8a857d' : '#9a958c'), cx + Math.cos(a) * r, h / 2 - 0.1 - (i === 4 ? 0.9 : 0), cz + Math.sin(a) * r, i === 4 ? 1.2 : 0.07 * Math.sin(i * 5), -a, 0.06 * Math.cos(i * 3)); circle(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0.5); } put(root, lump(new THREE.BoxGeometry(2.4, 0.5, 1.2, 4, 2, 3), 0.05, 3), mat('#9a958c'), cx, 0.25, cz, 0, 0.4); circle(cx, cz, 1.0); }
    [[-72, -796], [-20, -842], [74, -838]].forEach(([rx, rz], k) => { for (let i = 0; i < 4; i++) R.rocks.push([rx + i * 2.5 + (i % 2), rz + (i % 2) * 2.3 + k, k === 2 ? 'coal' : 'iron']); }); /* iron in two places and coal in one: the heath is where harder metal comes from */
    for (const [x, z] of [[-48, -826], [60, -866], [-66, -868]]) den('bear', x, z); den('bear', 70, -790, 'Great bear'); for (const [x, z] of [[30, -850], [34, -846], [-30, -792]]) den('wolf', x, z);
    { const x = end[0] + 5, z = end[1] + 6; for (let i = 0; i < 9; i++) put(root, lump(new THREE.IcosahedronGeometry(0.5 - i * 0.04, 1), 0.2, 6), mat(i % 2 ? '#8a857d' : '#a39d93'), x + 0.15 * Math.sin(i * 4), 0.25 + i * 0.36, z + 0.15 * Math.cos(i * 3)).scale.y = 0.6; circle(x, z, 0.6); } // a cairn where the road gives out
  }
  // ---- what grows. Thick in some places and bare in others, not evenly spread: each area has a few clumps, and most trees
  // stand in or near one.
  const kinds = { fields: ['oak', 'tree', 'maple', 'tree', 'oak'], marsh: ['willow', 'willow', 'tree', 'willow'], heath: ['yew', 'yew', 'tree', 'yew'] }[look], N = { fields: 110, marsh: 80, heath: 90 }[look];
  const clumps = []; for (let i = 0; i < 7; i++) clumps.push([x0 + 12 + rnd(i, seed + 50) * (x1 - x0 - 24), z0 + 12 + rnd(i, seed + 51) * (z1 - z0 - 24), 10 + 16 * rnd(i, seed + 52)]);
  const fenced = (x, z) => look === 'fields' && ((x > -202 && x < -158 && z > -606 && z < -578) || (x > -202 && x < -164 && z > -664 && z < -634) || (x > -234 && x < -204 && z > -598 && z < -564));
  const open = (x, z, m) => x > x0 + 3 && x < x1 - 3 && z > z0 + 3 && z < z1 - 3 && offRoad(x, z, m) && !built(x, z) && !wet(x, z, 1.6) && !fenced(x, z) && Math.hypot(x - gx, z - gz) > 16;
  for (let i = 0; i < N; i++) { const c = clumps[i % clumps.length], loose = i % 4 === 0, a = rnd(i, seed + 1) * 6.283, r = Math.sqrt(rnd(i, seed + 2)) * c[2], x = loose ? x0 + rnd(i, seed + 3) * (x1 - x0) : c[0] + Math.cos(a) * r, z = loose ? z0 + rnd(i, seed + 4) * (z1 - z0) : c[1] + Math.sin(a) * r;
    if (!open(x, z, 3.6) || R.chop.some(t => Math.hypot(t[0] - x, t[1] - z) < 2.2) || cols.some(q => q.t === 'c' && Math.hypot(q.x - x, q.z - z) < q.r + 1.4)) continue; R.chop.push([x, z, waters.some(w => Math.hypot(x - w[0], z - w[1]) < w[2] + 6) ? 'willow' : kinds[i % kinds.length], 0.9 + 0.6 * rnd(i, seed + 5)]); }
  const free = (x, z, m) => open(x, z, m) && !R.chop.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.6) && !R.pick.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.2);
  for (let i = 0; i < 26; i++) { const x = x0 + 6 + rnd(i, seed + 60) * (x1 - x0 - 12), z = z0 + 6 + rnd(i, seed + 61) * (z1 - z0 - 12); if (free(x, z, 2.5)) R.pick.push([x, z, i % 3 ? 'herb' : 'berries']); }
  // the woods (or the rocks) beyond the edge, which cannot be reached: one drawn piece
  { const far = new THREE.Group(), M = look === 'heath' ? 50 : 90; for (let i = 0; i < M; i++) { const side = i % 3, d = 5 + rnd(i, seed + 20) * 30; let x, z; if (dx) { if (side === 0) { x = (dx < 0 ? x0 - d : x1 + d); z = z0 - 20 + rnd(i, seed + 21) * (z1 - z0 + 40); } else { x = x0 + rnd(i, seed + 21) * (x1 - x0) + dx * 10; z = side === 1 ? z0 - d : z1 + d; } } else { if (side === 0) { z = z0 - d; x = x0 - 20 + rnd(i, seed + 21) * (x1 - x0 + 40); } else { z = z0 + rnd(i, seed + 21) * (z1 - z0) - 10; x = side === 1 ? x0 - d : x1 + d; } }
      if (Math.abs(x) < 132 && z > -754 && z < -482) continue; const t = treeModel(i * 1.3 + seed, kinds[i % kinds.length]).g; t.position.set(x, hillY(x, z) - 0.3, z); t.scale.setScalar(1.2 + 0.7 * rnd(i, seed + 22)); far.add(t); } const f = fuse(far); scene.add(f); objs.push(f); }
  // long grass (heather and bracken on the heath, rushes in the marsh), and stones
  { const G = { fields: 2600, marsh: 2400, heath: 2200 }[look], tuft = new THREE.ConeGeometry(0.09, 0.55, 4).translate(0, 0.27, 0), grass = new THREE.InstancedMesh(tuft, grassMat({ fields: '#84a655', marsh: '#6f8f4a', heath: '#8a7f5a' }[look]), G), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let k = 0;
    for (let i = 0; i < G; i++) { const x = x0 + rnd(i, seed + 30) * (x1 - x0), z = z0 + rnd(i, seed + 31) * (z1 - z0), patch = Math.sin(x * 0.09 + seed) * Math.sin(z * 0.11) + 0.5 * Math.sin(x * 0.31 + z * 0.23); if (patch < -0.35 || !offRoad(x, z, 2.6) || built(x, z) || wet(x, z, -0.5) || fenced(x, z) || Math.abs(x) < 125 && z > -750 && z < -486) continue; const s = 0.6 + 0.9 * rnd(i, seed + 32) + 0.4 * Math.max(0, patch); e.set(0.2 * rnd(i, 33), i, 0.2 * rnd(i, 34)); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); grass.setMatrixAt(k++, m4); }
    grass.count = k; grass.instanceMatrix.needsUpdate = true; grass.userData.grass = 1; scene.add(grass); objs.push(grass); }
  { const S = { fields: 50, marsh: 60, heath: 170 }[look]; for (let i = 0; i < S; i++) { const x = x0 + rnd(i, seed + 40) * (x1 - x0), z = z0 + rnd(i, seed + 41) * (z1 - z0), big = rnd(i, seed + 42) > (look === 'heath' ? 0.7 : 0.86); if (!free(x, z, big ? 4.5 : 2.4)) continue; const r = big ? 1 + 1.2 * rnd(i, 43) : 0.2 + 0.4 * rnd(i, 43); put(root, lump(new THREE.IcosahedronGeometry(r, 1), 0.22, 2 + 3 / r), mat(i % 3 ? '#8a857d' : i % 2 ? '#7a756c' : '#9a958c'), x, r * 0.25, z, 0, i).scale.y = 0.7; if (big) circle(x, z, r * 0.9); } }
  if (look === 'heath') for (let i = 0; i < 140; i++) { const x = x0 + rnd(i, seed + 44) * (x1 - x0), z = z0 + rnd(i, seed + 45) * (z1 - z0); if (!free(x, z, 2.2)) continue; put(root, lump(new THREE.IcosahedronGeometry(0.5 + 0.4 * rnd(i, 46), 1), 0.25, 4), mat(i % 3 ? '#7a5a7a' : i % 2 ? '#6a6a3a' : '#8a6a86'), x, 0.16, z, 0, i).scale.y = 0.45; } // heather
  root.updateMatrixWorld(true); const baked = fuse(root); baked.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); scene.add(baked); objs.push(baked);
  return R;
}
