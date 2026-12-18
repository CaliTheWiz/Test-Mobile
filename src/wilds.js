// The wilds: the country between the village and the castle. Four stretches, each built when the hero comes near
// (see the chunk grid in game.js) and thrown away when he is far off. One road runs through them all.
import * as THREE from 'three';
import { grassMat, puddles } from './wind.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { grassTint } from './town.js';
import { treeModel, treeCopy, fuse } from './stations.js';
import { NORTH, FOREST_END, VALLEY_END, PEAK, GATE, TOP, EDGE, ss, landY, hillY, roadX } from './land.js';

export const WILDS = [
  { id: 'forest', z0: FOREST_END, z1: NORTH + 0.5 },
  { id: 'valley', z0: VALLEY_END, z1: FOREST_END },
  { id: 'mountain', z0: PEAK, z1: VALLEY_END },
  { id: 'castle', z0: GATE - 8, z1: PEAK },
];
const mats = {}, mat = (c, e) => mats[c + (e || '')] ||= new THREE.MeshLambertMaterial({ color: c, emissive: e || '#000000', side: THREE.DoubleSide });
const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const lump = (geo, amp, f = 5) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + amp * Math.sin(x * f + y * f * 0.7) * Math.cos(z * f * 0.9 + x); p.setXYZ(i, x * w, y * w, z * w); } geo.computeVertexNormals(); return geo; };
const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

export function buildWild(scene, A) {
  const { id, z0, z1 } = A, L = z1 - z0, mid = (z0 + z1) / 2, cols = [], objs = [], root = new THREE.Group(), R = { cols, objs, chop: [], rocks: [], pick: [], fish: [], dens: [] };
  const rect = (x0, x1, za, zb) => cols.push({ t: 'b', x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(za, zb), z1: Math.max(za, zb) }), circle = (x, z, r) => cols.push({ t: 'c', x, z, r });
  const seed = { forest: 1, valley: 2, mountain: 3, castle: 4 }[id];
  // The area is made in steps, a few a frame, by the game's queue (T062): made all at once it stopped the game for a tenth
  // of a second and more on a phone. What bars the way and the road itself are made at once; each step after that makes
  // one part of what is seen and joins it into a piece of its own.
  const steps = R.steps = [], part = fn => steps.push(() => { const g = new THREE.Group(); fn(g); g.updateMatrixWorld(true); const b = fuse(g); b.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); scene.add(b); objs.push(b); });
  // the ground itself is not made here: it is one piece for the whole country (ground.js). Only what stands on it is.
  /* the sides are shut (what shuts them is put up further down, where it can be seen), but for where a track leaves for the country beside the road (build 81): there the wall parts, and runs out along both sides of the track through the hills */
  { const cut = (id === 'forest' ? [[52, 1], [-20, -1]] : id === 'valley' ? [[-95, -1], [-160, 1]] : id === 'mountain' ? [[-250, 1]] : []); for (const s of [1, -1]) { let a = z0; for (const [sz] of cut.filter(q => q[1] === s).sort((p, q) => p[0] - q[0])) { rect(s * EDGE, s * (EDGE + 3), a, sz - 4.5); rect(s * EDGE, s * 134, sz - 7.5, sz - 4.5); rect(s * EDGE, s * 134, sz + 4.5, sz + 7.5); a = sz + 4.5; } rect(s * EDGE, s * (EDGE + 3), a, z1); } }
  // ---- the road: a ribbon of worn earth that follows roadX
  { const zs = []; for (let z = Math.min(z1, NORTH); z > Math.max(z0, GATE + 3) - 1.6; z -= 1.6) zs.push(z); const n = zs.length, pos = new Float32Array(n * 6), idx = [];
    zs.forEach((z, i) => { const w = 1.7 + 0.25 * Math.sin(z * 0.37), x = roadX(z), y = landY(x, z) + 0.016; pos.set([x - w, y, z, x + w, y, z], i * 6); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setIndex(idx); rg.computeVertexNormals(); const rd = new THREE.Mesh(rg, mat('#c9ae7e')); rd.receiveShadow = true; scene.add(rd); objs.push(rd); }
  const offRoad = (x, z, m) => Math.abs(x - roadX(z)) > m;
  // ---- water across the way, with a bridge where the road meets it
  const waters = id === 'forest' ? [[28, 3.2]] : id === 'valley' ? [[-128, 7]] : [];
  for (const [wz, ww] of waters) { const bx = roadX(wz); part(root => {
    put(root, box(2 * EDGE + 60, 0.05, ww), mat('#4f93b8', '#0c2230'), 0, 0.03, wz); for (let i = 0; i < 60; i++) { const sx = -EDGE + rnd(i, seed + 60) * 2 * EDGE, s = i % 2 ? 1 : -1; if (Math.abs(sx - bx) < 3) continue; put(root, lump(new THREE.IcosahedronGeometry(0.28 + 0.3 * rnd(i, 61), 1), 0.2), mat(i % 3 ? '#8a857d' : '#a39d93'), sx, 0.1, wz + s * (ww / 2 + 0.1 + 0.3 * rnd(i, 62))); }
    put(root, box(2 * EDGE + 60, 0.05, ww * 0.5), mat('#2c6688', '#06141c'), 0, 0.045, wz); // the channel runs dark down the middle: too deep and too quick to wade
    });
    // the banks and reeds, a side at a time
    for (const s of [1, -1]) for (const h of [0, 1]) part(bankG => { for (let x = h ? 0 : -EDGE - 4, i = h * 100; x < (h ? EDGE + 4 : 0); i++) { const w = 1.5 + 1.3 * rnd(i, seed + 70 + s), z = wz + s * (ww / 2 + 0.25 + 0.2 * rnd(i, 71)); if (Math.abs(x + w / 2 - bx) > 2.6) { // a bank of cut earth along each side
        const b = put(bankG, lump(new THREE.IcosahedronGeometry(0.5, 1), 0.16), mat(i % 3 ? '#6a5a3e' : '#5c4d36'), x + w / 2, 0.02, z, 0, rnd(i, 72) * 6); b.scale.set(w * 1.15, 0.42 + 0.3 * rnd(i, 73), 0.9 + 0.5 * rnd(i, 74));
        if (rnd(i, 75) < 0.55) { const rg = new THREE.Group(); rg.position.set(x + w * rnd(i, 76), 0.1, z - s * 0.35); bankG.add(rg); const n = 5 + Math.floor(4 * rnd(i, 77)); // reeds standing in the shallows, some with heads
          for (let k = 0; k < n; k++) { const h = 0.9 + 0.8 * rnd(i * 9 + k, 78), a = rnd(i * 9 + k, 79) * 6.28, r = 0.28 * rnd(i * 9 + k, 80), blade = put(rg, new THREE.ConeGeometry(0.035, h, 4), mat(k % 3 ? '#6f8f3e' : '#86964a'), Math.cos(a) * r, h / 2, Math.sin(a) * r); blade.rotation.set(0.22 * (rnd(k, i) - 0.5), 0, 0.22 * (rnd(i, k) - 0.5));
            if (k % 3 === 0) put(rg, new THREE.CapsuleGeometry(0.045, 0.2, 2, 6), mat('#5a3c24'), Math.cos(a) * r, h * 0.86, Math.sin(a) * r); } } }
      x += w * 0.8; } });
    part(root => {
    rect(-EDGE, bx - 1.5, wz - ww / 2, wz + ww / 2); rect(bx + 1.5, EDGE, wz - ww / 2, wz + ww / 2);
    for (let i = 0; i < Math.ceil((ww + 1.6) / 0.42); i++) put(root, box(3.0, 0.1, 0.38), mat(i % 2 ? '#8a6a42' : '#7a5c38'), bx, 0.34, wz - ww / 2 - 0.7 + i * 0.42, 0, 0.03 * Math.sin(i * 7)); for (const s of [1, -1]) { put(root, box(0.12, 0.12, ww + 1.8), mat('#5a4230'), bx + s * 1.5, 1.0, wz); put(root, box(0.2, 0.3, ww + 1.8), mat('#5a4230'), bx + s * 1.2, 0.18, wz); for (let k = 0; k < 4; k++) put(root, box(0.14, 0.9, 0.14), mat('#5a4230'), bx + s * 1.5, 0.6, wz - ww / 2 - 0.6 + k * (ww + 1.2) / 3); }
    R.fish.push([bx + 6.5, wz + ww / 2 + 0.6]); R.fish.push([bx - 8, wz - ww / 2 - 0.6]); }); }
  const wet = (z, m) => waters.some(([wz, ww]) => Math.abs(z - wz) < ww / 2 + m);
  const stubs = id === 'forest' ? [[52, 1], [-20, -1]] : id === 'valley' ? [[-95, -1], [-160, 1]] : id === 'mountain' ? [[-250, 1]] : [];
  // ---- openings at the sides, shut for now: a track leaves the road and ends at a barrier where another area will join
  for (const [sz, s] of stubs) part(root => { const rx = roadX(sz), len = 132 - s * rx, y = landY(0, sz); { const nxs = Math.ceil(len / 1.3), g = new THREE.PlaneGeometry(len, 2.2, nxs, 3).rotateX(-Math.PI / 2), p = g.attributes.position, cx = rx + s * len / 2; for (let i = 0; i < p.count; i++) p.setY(i, hillY(cx + p.getX(i), sz + p.getZ(i)) + 0.035); g.computeVertexNormals(); const m = put(root, g, mat('#bfa676'), cx, 0, sz); m.receiveShadow = true; } // laid on the ground point by point, so it lies on a slope as well as on the level
    });
  // ---- the edges are things you can see, never an unseen wall: in the forest a bank of brush with close trunks behind
  // it; elsewhere a face of rock. Where a side track ends, its own barrier stands instead.
  for (const s of [1, -1]) part(root => { for (let z = z0; z < z1; z += 2.1) {
    const j = Math.round(z * 7) + (s > 0 ? 0 : 500), x = s * (EDGE + 0.9 + 0.7 * rnd(j, 90)), y = landY(x, z); if (stubs.some(([sz, sd]) => sd === s && Math.abs(z - sz) < 4.6)) continue;
    if (id === 'forest') {
      put(root, lump(new THREE.IcosahedronGeometry(1.3 + 0.4 * rnd(j, 91), 1), 0.22, 2.2), mat(j % 3 ? '#2f5230' : j % 2 ? '#3a6038' : '#27462a'), x, y + 0.7 + 0.3 * rnd(j, 92), z).scale.set(1, 1.0 + 0.3 * rnd(j, 93), 1.35);
      if (j % 2) { const th = 5 + 2 * rnd(j, 94); put(root, new THREE.CylinderGeometry(0.2, 0.32, th, 7), mat('#4e3a2a'), x + s * 2.8, y + th / 2, z + 0.6); put(root, lump(new THREE.IcosahedronGeometry(2.3 + 0.6 * rnd(j, 95), 1), 0.2, 1.6), mat(j % 4 ? '#35542c' : '#40602f'), x + s * 2.8, y + th + 0.6, z + 0.6).scale.y = 0.75; }
    } else { const h = 2.4 + 1.7 * rnd(j, 95) + (id === 'mountain' ? 0.9 : 0); /* high enough to be plainly a wall, low enough not to hide you much when the camera is behind it */ put(root, lump(new THREE.BoxGeometry(2.3 + rnd(j, 96), h, 3.0, 3, 4, 3), 0.1, 1.3), mat(j % 3 ? '#8a857d' : j % 2 ? '#7a756c' : '#96918a'), x + s * 0.7, y + h / 2 - 0.5, z, 0.05 * Math.sin(j), 0.3 * Math.sin(j * 1.7), -s * 0.12); }
  } });
  // ---- what grows
  const N = { forest: 340, valley: 34, mountain: 46, castle: 6 }[id], kinds = { forest: ['tree', 'tree', 'oak', 'tree', 'oak', 'maple', 'tree', 'willow', 'oak', 'yew'], valley: ['oak', 'maple', 'tree', 'maple', 'willow'], mountain: ['yew', 'yew', 'tree', 'yew'], castle: ['oak'] }[id];
  for (let i = 0; i < N; i++) { const x = (rnd(i, seed) * 2 - 1) * (EDGE - 2.5), z = z0 + 2 + rnd(i, seed + 9) * (L - 4); if (!offRoad(x, z, 3.4) || wet(z, 1.5) || stubs.some(([sz]) => Math.abs(z - sz) < 2.2) || (id === 'forest' && z > NORTH - 6)) continue;
    const near = waters.some(([wz]) => Math.abs(z - wz) < 7); R.chop.push([x, z, near ? 'willow' : landY(x, z) > 17 ? 'yew' : kinds[i % kinds.length], 0.95 + 0.5 * rnd(i, seed + 3)]); }
  const free = (x, z, m) => offRoad(x, z, m) && !wet(z, 1) && !R.chop.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.6);
  // the woods beyond the edge, which cannot be reached: one drawn piece
  steps.push(() => { const far = new THREE.Group(), M = { forest: 110, valley: 30, mountain: 44, castle: 10 }[id]; for (let i = 0; i < M; i++) { const s = i % 2 ? 1 : -1, x = s * (EDGE + 3 + rnd(i, seed + 20) * 24), z = z0 + rnd(i, seed + 21) * L, t = treeCopy(i * 1.3 + seed, id === 'mountain' ? 'yew' : kinds[i % kinds.length]), gy = hillY(x, z); t.position.set(x, gy - 0.3, z); t.scale.setScalar(1.2 + 0.7 * rnd(i, seed + 22)); far.add(t); } const f = fuse(far); scene.add(f); objs.push(f); });
  // long grass, flowers of the field, and stones
  steps.push(() => { const G = { forest: 900, valley: 2200, mountain: 500, castle: 150 }[id], tuft = new THREE.ConeGeometry(0.09, 0.55, 4).translate(0, 0.27, 0), grass = new THREE.InstancedMesh(tuft, grassMat(id === 'forest' ? '#6a9446' : '#84a655'), G), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let k = 0;
    for (let i = 0; i < G; i++) { const x = (rnd(i, seed + 30) * 2 - 1) * (EDGE + 6), z = z0 + rnd(i, seed + 31) * L, y = landY(x, z); if (!offRoad(x, z, 2.3) || wet(z, 0.4) || y > 13 || Math.abs(x) > EDGE) continue; const s = 0.6 + 0.9 * rnd(i, seed + 32); e.set(0.2 * rnd(i, 33), i, 0.2 * rnd(i, 34)); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)); grass.setMatrixAt(k++, m4); }
    grass.count = k; grass.instanceMatrix.needsUpdate = true; grass.userData.grass = 1; scene.add(grass); objs.push(grass);
    // puddles on the level stretches of the road, for after rain
    const pools = []; for (let z = z0 + 3, i = 0; z < z1 - 3; z += 5 + 6 * rnd(i, seed + 90), i++) { const x = roadX(z) + (rnd(i, seed + 91) - 0.5) * 2.2, y = landY(x, z); if (Math.abs(landY(x, z + 1.5) - landY(x, z - 1.5)) > 0.03 || wet(z, 1.5) || rnd(i, seed + 92) < 0.35) continue; pools.push([x, y + 0.05, z, 0.5 + 0.7 * rnd(i, seed + 93)]); } if (pools.length) { const pm = puddles(pools, seed); scene.add(pm); objs.push(pm); } });
  for (const h of [0, 1, 2]) part(root => { const S = { forest: 40, valley: 70, mountain: 130, castle: 30 }[id]; for (let i = h; i < S; i += 3) { const x = (rnd(i, seed + 40) * 2 - 1) * (EDGE + 14), z = z0 + rnd(i, seed + 41) * L, big = rnd(i, seed + 42) > 0.8 && Math.abs(x) < EDGE - 3; if (!free(x, z, big ? 4 : 2.4)) continue; const r = big ? 1 + rnd(i, 43) : 0.2 + 0.4 * rnd(i, 43), gy = hillY(x, z); put(root, lump(new THREE.IcosahedronGeometry(r, 1), 0.22, 2 + 3 / r), mat(i % 3 ? '#8a857d' : i % 2 ? '#7a756c' : '#9a958c'), x, gy + r * 0.25, z, 0, i).scale.y = 0.7; if (big) circle(x, z, r * 0.9); } });
  // ---- what each stretch has of its own
  part(root => {
  const den = (type, z, off, elite) => { const x = Math.max(-EDGE + 6, Math.min(EDGE - 6, roadX(z) + off)); R.dens.push([type, x, z, elite]); };
  const herb = (z, off, kind) => { const x = Math.max(-EDGE + 4, Math.min(EDGE - 4, roadX(z) + off)); if (free(x, z, 2.5)) R.pick.push([x, z, kind]); };
  if (id === 'forest') {
    for (const [z, o] of [[70, 9], [44, -12]]) den('fox', z, o); for (const [z, o] of [[10, 16], [6, 19], [-34, -15], [-38, -18]]) den('wolf', z, o); for (const [z, o] of [[58, -22], [-8, 24], [-50, 14]]) den('boar', z, o); den('boar', -22, -34, 'Great boar');
    for (let i = 0; i < 16; i++) herb(76 - i * 8.6, (i % 2 ? 1 : -1) * (6 + 14 * rnd(i, 81)), i % 3 ? 'berries' : 'herb');
    for (const [z, o] of [[18, -9], [-44, 8]]) { const x = roadX(z) + o; put(root, new THREE.CylinderGeometry(0.34, 0.4, 0.5, 9), mat('#5a4230'), x, 0.25, z); put(root, new THREE.CylinderGeometry(0.3, 0.3, 3.4, 8), mat('#4e3a2a'), x + 2.1, 0.3, z + 0.4, Math.PI / 2, 0, 0.5); circle(x, z, 0.4); } // a felled trunk and its stump
  }
  if (id === 'valley') {
    for (const [z, o] of [[-78, 18], [-82, 21], [-150, -16]]) den('boar', z, o); for (const [z, o] of [[-104, -20], [-108, -23], [-112, -19]]) den('wolf', z, o); den('wolf', -110, -27, 'Great wolf'); for (const [z, o] of [[-142, 26], [-176, -22]]) den('bear', z, o);
    for (let i = 0; i < 12; i++) herb(-66 - i * 10, (i % 2 ? 1 : -1) * (7 + 20 * rnd(i, 82)), i % 2 ? 'herb' : 'berries');
    { const cx = Math.min(EDGE - 12, roadX(-98) + 30), cz = -98; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, h = 2.6 + 0.9 * rnd(i, 83); put(root, lump(new THREE.BoxGeometry(0.9, h, 0.55, 3, 6, 2), 0.05, 3), mat(i % 2 ? '#8a857d' : '#9a958c'), cx + Math.cos(a) * 5, h / 2 - 0.1, cz + Math.sin(a) * 5, 0.06 * Math.sin(i * 5), -a, 0.05 * Math.cos(i * 3)); circle(cx + Math.cos(a) * 5, cz + Math.sin(a) * 5, 0.5); } put(root, lump(new THREE.BoxGeometry(2.4, 0.5, 1.2, 4, 2, 3), 0.05, 3), mat('#9a958c'), cx, 0.25, cz); circle(cx, cz, 1.0); } // standing stones
    for (let i = 0; i < 5; i++) R.rocks.push([Math.max(-EDGE + 5, roadX(-170) - 30 + i * 2.6), -170 + (i % 2) * 2.4]);
  }
  if (id === 'mountain') {
    for (const [z, o] of [[-214, -18], [-262, 20], [-300, -16]]) den('bear', z, o); for (const [z, o] of [[-236, 17], [-240, 20], [-282, -19]]) den('wolf', z, o); den('bear', -306, 22, 'Great bear');
    for (let i = 0; i < 9; i++) R.rocks.push([Math.max(-EDGE + 5, Math.min(EDGE - 5, roadX(-200 - i * 13) + (i % 2 ? 9 : -10))), -200 - i * 13]);
    for (let i = 0; i < 6; i++) herb(-200 - i * 18, (i % 2 ? -1 : 1) * 12, 'herb');
    { const z = -312, x = roadX(z) + 6, y = landY(x, z); for (let i = 0; i < 9; i++) put(root, lump(new THREE.IcosahedronGeometry(0.5 - i * 0.04, 1), 0.2, 6), mat(i % 2 ? '#8a857d' : '#a39d93'), x + 0.15 * Math.sin(i * 4), y + 0.25 + i * 0.36, z + 0.15 * Math.cos(i * 3)).scale.y = 0.6; circle(x, z, 0.6); } // a cairn at the top of the pass
  }
  if (id === 'castle') { // the front of the castle: the wall, two towers and the shut gate
    const y = TOP, wz = GATE, S1 = mat('#8f8a80'), S2 = mat('#7d786f'), S3 = mat('#a39d93');
    for (const s of [1, -1]) { put(root, lump(new THREE.BoxGeometry(90, 11, 3.4, 30, 5, 2), 0.004, 2), S1, s * 48.5, y + 5.5, wz); for (let i = 0; i < 26; i++) put(root, box(1.6, 1.3, 3.6), S2, s * (5 + i * 3.4), y + 11.6, wz); for (let i = 0; i < 9; i++) put(root, box(89, 0.06, 3.46), S2, s * 48.5, y + 1.1 + i * 1.15, wz);
      const tw = new THREE.Group(); tw.position.set(s * 6.2, y, wz + 1); put(tw, lump(new THREE.CylinderGeometry(3.3, 3.7, 16, 16, 6), 0.008, 3), S1, 0, 8, 0); put(tw, new THREE.CylinderGeometry(3.9, 3.3, 1.2, 16), S2, 0, 16.4, 0); for (let i = 0; i < 10; i++) put(tw, box(1.2, 1.3, 0.8), S3, Math.cos(i / 10 * 6.283) * 3.6, 17.6, Math.sin(i / 10 * 6.283) * 3.6, 0, -i / 10 * 6.283 + Math.PI / 2); put(tw, new THREE.ConeGeometry(4.3, 5.5, 16), mat('#525863'), 0, 20.8, 0); for (let i = 0; i < 3; i++) put(tw, box(0.3, 1.3, 0.2), mat('#1b1814'), Math.sin(i - 1) * 3.4, 6 + i * 3.4, Math.cos(i - 1) * 3.5, 0, i - 1); root.add(tw); circle(s * 6.2, wz + 1, 3.8); }
    put(root, box(8.6, 4, 3.4), S1, 0, y + 9, wz); put(root, new THREE.CylinderGeometry(3.1, 3.1, 3.5, 20, 1, false, 0, Math.PI), S2, 0, y + 7, wz, Math.PI / 2, Math.PI / 2); for (let i = 0; i < 7; i++) put(root, box(0.14, 2.6, 0.3), mat('#2a2c30'), -2.7 + i * 0.9, y + 6.6, wz + 1.0); for (let i = 0; i < 2; i++) put(root, box(6.0, 0.14, 0.32), mat('#2a2c30'), 0, y + 5.9 + i * 1.2, wz + 1.0); for (const s of [1, -1]) put(root, box(0.5, 7.2, 3.4), S2, s * 3.25, y + 3.6, wz); // the gate stands open: the portcullis is drawn up into the arch, with only its teeth showing
    rect(-EDGE - 40, -3.0, wz - 2, wz + 2.4); rect(3.0, EDGE + 40, wz - 2, wz + 2.4); rect(-EDGE - 3, -3.0, wz - 8, wz - 2); rect(3.0, EDGE + 3, wz - 8, wz - 2); // through the gate and nowhere else
    put(root, new THREE.CylinderGeometry(15, 15, 0.05, 40), mat('#b9ad99'), 0, y + 0.02, wz + 17); for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const bx = s * 9.5, bz = wz + 8 + i * 8; put(root, new THREE.CylinderGeometry(0.09, 0.12, 4.2, 8), mat('#2a2c30'), bx, y + 2.1, bz); put(root, box(0.5, 0.6, 0.5), mat('#ffd98a', '#c98a2a'), bx, y + 4.3, bz); put(root, new THREE.ConeGeometry(0.5, 0.4, 4), mat('#2a2c30'), bx, y + 4.8, bz, 0, Math.PI / 4); circle(bx, bz, 0.2); } // a paved court and its lamps
  }
  });
  root.updateMatrixWorld(true); const baked = fuse(root); baked.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); scene.add(baked); objs.push(baked);
  return R;
}
