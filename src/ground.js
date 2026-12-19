// The ground of the whole world, made a chunk at a time (T036, build 81). Each chunk of the world plan (260 paces square)
// has its own piece, made when the hero comes within sight of it and thrown away when he is far off; every piece is cut
// from the one shape of the land (land.js), so the pieces meet with no joins. Water lies over any piece that dips under
// the sea's level. What stands on the ground is not made here.
import * as THREE from 'three';
import { grassTint } from './town.js';
import { NORTH, FOREST_END, VALLEY_END, CITY, CHK, SEA, ss, landY, hillY, sideK, coreK, mix, blend, chunkOf, chunkRect, chunkId } from './land.js';

// the colour of the bare ground in each kind of country: [colour, how much of it over the grass's own green, a second colour it is patched with]
export const GROUND = { sea: ['#b9a877', 1, '#a89868'], fields: ['#8fac52', 0.4, '#b0b45e'], city: ['#6f9a48', 0, '#6f9a48'], core: ['#6f9a48', 0, '#6f9a48'], marsh: ['#5f7f45', 0.35, '#6a7448'], heath: ['#8a8a58', 0.4, '#7a6a72'],
  hills: ['#7d8a56', 0.55, '#8a857c'], mountain: ['#8a857c', 0.9, '#77736b'], snow: ['#e8ecf0', 1, '#cfd8e0'], tundra: ['#a8a894', 0.9, '#c8ccc8'], taiga: ['#4f6a44', 0.7, '#5a6a4a'], forest: ['#4c7038', 0.6, '#5a6a3a'],
  elfwood: ['#3f6a3c', 0.8, '#4a7a50'], glade: ['#5f9a5a', 0.8, '#7a8ab0'], moor: ['#77724e', 0.8, '#6a5f6a'], plains: ['#b0a85a', 0.8, '#c2b062'], redrock: ['#b06a48', 0.9, '#c8885a'], steppe: ['#a89a5c', 0.85, '#8f8a54'],
  burnt: ['#4e463e', 0.9, '#6a5a48'], badlands: ['#a87a56', 0.9, '#8f6248'], salt: ['#d8d4c8', 1, '#c8c0b0'], dry: ['#b8a878', 0.9, '#a89060'], swamp: ['#4a6240', 0.8, '#3f5248'], jungle: ['#3a7038', 0.85, '#2f5f34'],
  coast: ['#7fa052', 0.3, '#9aa85e'], isles: ['#8aa85a', 0.6, '#c8b888'], ash: ['#5a5654', 1, '#3e3a3a'], warren: ['#7a7450', 0.85, '#8a7a5a'] };
const GC = {}; for (const k in GROUND) GC[k] = [new THREE.Color(GROUND[k][0]), GROUND[k][1], new THREE.Color(GROUND[k][2])];
const STEP = 2.6, N = CHK / STEP, MX = [];

export function buildGround(scene) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true }); material.defines = { NO_SEE: 1, SURF: 7 };
  const waterMat = new THREE.MeshLambertMaterial({ color: '#3f86ad', emissive: '#0a2030', transparent: true, opacity: 0.86 }); waterMat.defines = { NO_SEE: 1 };
  const waterGeo = new THREE.PlaneGeometry(CHK, CHK).rotateX(-Math.PI / 2);
  const cc = new THREE.Color(), c2 = new THREE.Color(), bc = new THREE.Color(), rock = new THREE.Color('#8a857c'), snow = new THREE.Color('#eef0f2'), litter = new THREE.Color('#5a6a3a'), dry = new THREE.Color('#9aa85e'), wooded = new THREE.Color('#44603a'), cobble = new THREE.Color(), sand = new THREE.Color('#c9b98a'), deep = new THREE.Color('#5a6f6a'), e = 0.7;
  const tiles = new Map();
  const cob = (c, x, z) => { const k = ss(CITY.x0 - 7, CITY.x0 - 1, x) * ss(CITY.x1 + 7, CITY.x1 + 1, x) * ss(CITY.z0 - 7, CITY.z0 - 1, z) * ss(CITY.z1 + 9, CITY.z1 + 3, z); if (k > 0) { const n = Math.sin(x * 2.9 + Math.sin(z * 1.7)) * Math.sin(z * 3.1 + Math.sin(x * 1.3)); cobble.setRGB(0.215 + 0.04 * n, 0.21 + 0.04 * n, 0.2 + 0.035 * n); c.lerp(cobble, k); } }; /* by the walls the ground is cobbled */
  // A piece is worked out a few rows a frame (T062): all at once it held the game for a fiftieth of a second on the test
  // machine and several times that on a phone. tile(c, r) starts one; its rows(ms) does rows for that long and gives the
  // finished piece back when the last is done.
  function tile(c, r) {
    const R = chunkRect(c, r), n1 = N + 1, pos = new Float32Array(n1 * n1 * 3), col = new Float32Array(n1 * n1 * 3), nor = new Float32Array(n1 * n1 * 3), idx = new Uint32Array(N * N * 6); let low = 9, j = 0;
    // heights are worked out once for each point, a row at a time with one row kept either side (and one point beyond
    // each end), and the slope is taken from a point's neighbours: a fifth of the work of sounding round every point (T065)
    const rows = new Map(), heights = jj => { let a = rows.get(jj); if (!a) { a = new Float32Array(n1 + 2); const z = R.z0 + jj * STEP; for (let i = -1; i <= n1; i++) a[i + 1] = hillY(R.x0 + i * STEP, z); rows.set(jj, a); rows.delete(jj - 3); } return a; };
    const row = () => { const HA = heights(j - 1), HB = heights(j), HC = heights(j + 1); for (let i = 0, k = j * n1 * 3; i < n1; i++, k += 3) {
      const x = R.x0 + i * STEP, z = R.z0 + j * STEP, core = coreK(x, z), h = HB[i + 1], y = core > 0 ? landY(x, z) : h, side = core > 0 ? sideK(x, z) * core : 0, bump = h - y, far = 0;
      pos[k] = x; pos[k + 1] = x > CITY.x0 && x < CITY.x1 && z > CITY.z0 && z < CITY.z1 ? -14 : h; pos[k + 2] = z; if (h < low) low = h; // inside the city's walls the city lays its own ground (city.js); the country's is sunk out of the way
      const dx = HB[i] - HB[i + 2], dz = HA[i + 1] - HC[i + 1], l = Math.hypot(dx, 2 * STEP, dz); nor[k] = dx / l; nor[k + 1] = 2 * STEP / l; nor[k + 2] = dz / l; // the slope, taken from the shape itself, so light falls the same on every piece
      grassTint(x, z, cc);
      if (core < 1) { // the wide world: the colour of its kind of country, patched, running into its neighbours' towards a border
        blend(x, z, MX); bc.setRGB(0, 0, 0); let over = 0; const patch = 0.5 + 0.5 * Math.sin(x * 0.047 + 2 * Math.sin(z * 0.031)) * Math.sin(z * 0.053 + 2 * Math.sin(x * 0.029));
        for (let q = 0; q < 4; q++) { const g = GC[MX[q].b] || GC.fields, w = MX[4 + q]; if (!w) continue; c2.copy(g[0]).lerp(g[2], patch * 0.7); bc.r += c2.r * w; bc.g += c2.g * w; bc.b += c2.b * w; over += g[1] * w; }
        c2.copy(cc).lerp(bc, over); const steep = 1 - nor[k + 1]; c2.lerp(rock, Math.min(0.8, steep * 5) * (h > 2 ? 1 : 0.4)); c2.lerp(sand, ss(SEA + 0.4, SEA + 0.05, h) * 0.9); c2.lerp(deep, ss(SEA - 0.2, SEA - 3, h)); // rock where it is steep; sand at the water's edge; dark under deep water
        cob(c2, x, z); if (core <= 0) { cc.copy(c2); col[k] = cc.r; col[k + 1] = cc.g; col[k + 2] = cc.b; continue; }
      }
    grassTint(x, z, cc);
    const wood = ss(NORTH, NORTH - 26, z) * ss(FOREST_END - 16, FOREST_END + 10, z), wild = ss(FOREST_END + 10, FOREST_END - 30, z), farK = Math.min(1, far / 30);
    cc.multiplyScalar(1 - 0.3 * wood); cc.lerp(litter, 0.5 * wood * (0.6 + 0.4 * Math.sin(x * 0.4 + z * 0.3))); // under the trees the ground is darker, with leaf litter
    cc.lerp(dry, 0.35 * ss(FOREST_END, FOREST_END - 30, z) * ss(VALLEY_END, VALLEY_END + 30, z));
    cc.lerp(wooded, 0.7 * farK * (1 - 0.6 * wild)); // far hills by the village are dark with woods
    const stone = Math.max(ss(2, 12, y) * (0.55 + 0.45 * Math.sin(x * 0.23 + z * 0.31) ** 2), side * (0.25 + 0.55 * wild), farK * (0.15 + 0.6 * wild)); cc.lerp(rock, stone * (0.75 + 0.25 * Math.sin(x * 0.7 + z * 0.9)));
    { const inCity = ss(CITY.x0 - 7, CITY.x0 - 1, x) * ss(CITY.x1 + 7, CITY.x1 + 1, x) * ss(CITY.z0 - 7, CITY.z0 - 1, z) * ss(CITY.z1 + 9, CITY.z1 + 3, z); // inside the walls the ground is cobbled: grey setts, worn paler where the streets run
      if (inCity > 0) { const n = Math.sin(x * 2.9 + Math.sin(z * 1.7)) * Math.sin(z * 3.1 + Math.sin(x * 1.3)); cobble.setRGB(0.215 + 0.04 * n, 0.21 + 0.04 * n, 0.2 + 0.035 * n); cc.lerp(cobble, inCity); } }
    cc.lerp(snow, ss(14, 21, y + bump * 0.4 + far * 0.25) * (0.45 + 0.55 * Math.sin(x * 0.17 - z * 0.21) ** 2)); // snow lies in drifts, with rock showing between
      if (core < 1) cc.lerp(c2, 1 - core);
    col[k] = cc.r; col[k + 1] = cc.g; col[k + 2] = cc.b;
    } j++; };
    const done = () => {
    for (let j = 0, t = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n1 + i, b = a + 1, c3 = a + n1, d = c3 + 1; idx[t++] = a; idx[t++] = c3; idx[t++] = b; idx[t++] = b; idx[t++] = c3; idx[t++] = d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(g, material); m.position.y = -0.012; m.receiveShadow = true; m.userData.land = 1; scene.add(m); const T = { m, w: null };
    if (low < SEA) { T.w = new THREE.Mesh(waterGeo, waterMat); T.w.position.set((R.x0 + R.x1) / 2, SEA, (R.z0 + R.z1) / 2); T.w.userData.water = 1; scene.add(T.w); }
    return T; };
    return { rows(ms) { const t0 = performance.now(); while (j < n1) { row(); if (ms != null && performance.now() - t0 > ms) break; } return j < n1 ? null : done(); } };
  }
  // which pieces should be there: every chunk within sight of the hero (300 paces of its edge). One is made a frame.
  let making = null, lastC = null, wait = 0;
  function update(px, pz, all, ms = 3) {
    const [pc, pr] = chunkOf(px, pz);
    if (making && !all) { const T = making.t.rows(ms); if (T) { tiles.set(making.k, T); making = null; wait = 0; } return; }
    if (!all && wait-- > 0) return; wait = 6; /* which pieces are wanted is looked at a few times a second, not every frame */
    const need = new Set();
    for (let r = pr - 2; r <= pr + 2; r++) for (let c = pc - 2; c <= pc + 2; c++) { const R = chunkRect(c, r), d = Math.max(R.x0 - px, px - R.x1, R.z0 - pz, pz - R.z1, 0); if (d < 300) need.add(c + ',' + r); else if (d > 380 && tiles.has(c + ',' + r)) drop(c + ',' + r); }
    for (const k of [...tiles.keys()]) { const [c, r] = k.split(',').map(Number); if (Math.abs(c - pc) > 2 || Math.abs(r - pr) > 2) drop(k); }
    const todo = [...need].filter(k => !tiles.has(k)).map(k => { const [c, r] = k.split(',').map(Number), R = chunkRect(c, r); return [Math.max(R.x0 - px, px - R.x1, R.z0 - pz, pz - R.z1, 0), k, c, r]; }).sort((a, b) => a[0] - b[0]);
    if (all) { making = null; for (const [, k, c, r] of todo) tiles.set(k, tile(c, r).rows()); return; }
    if (todo.length) { const [d, k, c, r] = todo[0]; making = { k, t: tile(c, r) }; if (d <= 0) { tiles.set(k, making.t.rows()); making = null; } } /* (the piece the hero stands on cannot wait) */
  }
  function drop(k) { const T = tiles.get(k); if (!T) return; scene.remove(T.m); T.m.geometry.dispose(); if (T.w) scene.remove(T.w); tiles.delete(k); }
  return { material, update, tiles, id: chunkId };
}
