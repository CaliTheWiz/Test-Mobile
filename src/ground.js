// The ground of the whole country, as one piece. It is made once and is always there: the village, the forest, the valley,
// the mountain and the castle all stand on it, and what loads and unloads as you travel is only what stands on it.
// Being one piece it has no joins, and it runs on into far ranges on every side, so there is no end of it to be seen.
import * as THREE from 'three';
import { grassTint } from './town.js';
import { NORTH, FOREST_END, VALLEY_END, GATE, ss, landY, hillY, ridgeY, sideK } from './land.js';

export function buildGround(scene) {
  // closely woven where you walk and near it, coarse far off
  const xs = [], zs = [];
  for (let x = -301; x < -121; x += 12) xs.push(x); for (let i = 0; i <= 88; i++) xs.push(-121 + i * 2.75); for (let x = 133; x <= 301; x += 12) xs.push(x);
  for (let z = GATE - 152; z < GATE - 20; z += 12) zs.push(z); for (let i = 0; i <= 228; i++) zs.push(GATE - 20 + i * (220 - GATE) / 228); for (let z = 212; z <= 356; z += 12) zs.push(z);
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), idx = new Uint16Array((nx - 1) * (nz - 1) * 6);
  const cc = new THREE.Color(), rock = new THREE.Color('#8a857c'), snow = new THREE.Color('#eef0f2'), litter = new THREE.Color('#5a6a3a'), dry = new THREE.Color('#9aa85e'), wooded = new THREE.Color('#44603a'), e = 0.7;
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k += 3) {
    const x = xs[i], z = zs[j], y = landY(x, z), h = hillY(x, z), far = ridgeY(x, z), side = sideK(x, z), bump = h - y - far;
    pos[k] = x; pos[k + 1] = h; pos[k + 2] = z;
    // the slope, taken from the shape itself, so light falls the same on every part
    const dx = hillY(x - e, z) - hillY(x + e, z), dz = hillY(x, z - e) - hillY(x, z + e), l = Math.hypot(dx, 2 * e, dz); nor[k] = dx / l; nor[k + 1] = 2 * e / l; nor[k + 2] = dz / l;
    grassTint(x, z, cc);
    const wood = ss(NORTH, NORTH - 26, z) * ss(FOREST_END - 16, FOREST_END + 10, z), wild = ss(FOREST_END + 10, FOREST_END - 30, z), farK = Math.min(1, far / 30);
    cc.multiplyScalar(1 - 0.3 * wood); cc.lerp(litter, 0.5 * wood * (0.6 + 0.4 * Math.sin(x * 0.4 + z * 0.3))); // under the trees the ground is darker, with leaf litter
    cc.lerp(dry, 0.35 * ss(FOREST_END, FOREST_END - 30, z) * ss(VALLEY_END, VALLEY_END + 30, z));
    cc.lerp(wooded, 0.7 * farK * (1 - 0.6 * wild)); // far hills by the village are dark with woods
    const stone = Math.max(ss(2, 12, y) * (0.55 + 0.45 * Math.sin(x * 0.23 + z * 0.31) ** 2), side * (0.25 + 0.55 * wild), farK * (0.15 + 0.6 * wild)); cc.lerp(rock, stone * (0.75 + 0.25 * Math.sin(x * 0.7 + z * 0.9)));
    cc.lerp(snow, ss(14, 21, y + bump * 0.4 + far * 0.25) * (0.45 + 0.55 * Math.sin(x * 0.17 - z * 0.21) ** 2)); // snow lies in drifts, with rock showing between
    col[k] = cc.r; col[k + 1] = cc.g; col[k + 2] = cc.b;
  }
  for (let j = 0, t = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.material.defines = { NO_SEE: 1 }; ground.position.y = -0.012; ground.receiveShadow = true; ground.userData.land = 1; scene.add(ground);
  return ground;
}
