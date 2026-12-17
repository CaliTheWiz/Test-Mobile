// The ground of the whole country, as one piece. It is made once and is always there: the village, the forest, the valley,
// the mountain and the castle all stand on it, and what loads and unloads as you travel is only what stands on it.
// Being one piece it has no joins, and it runs on into far ranges on every side, so there is no end of it to be seen.
import * as THREE from 'three';
import { grassTint } from './town.js';
import { NORTH, FOREST_END, VALLEY_END, GATE, CITY, ss, landY, hillY, ridgeY, sideK } from './land.js';

export function buildGround(scene) {
  // closely woven where you walk and near it, coarse far off
  const xs = [], zs = [];
  for (let x = -470; x < -270; x += 14.6) xs.push(x); for (let x = -266; x < -165; x += 4.2) xs.push(x); for (let i = 0; i <= 120; i++) xs.push(-165 + i * 2.75); for (let x = 169.2; x < 270; x += 4.2) xs.push(x); for (let x = 280; x <= 474; x += 14.6) xs.push(x); // (finer out to 266 each side since build 74: there is country to walk outside the city's west and east gates)
  for (let z = CITY.z0 - 300; z < CITY.z0 - 146; z += 12) zs.push(z); for (let z = CITY.z0 - 144; z < CITY.z0 - 14; z += 4.4) zs.push(z); for (let i = 0; i < 115; i++) zs.push(CITY.z0 - 12 + i * (GATE - 20 - CITY.z0 + 12) / 115); for (let i = 0; i <= 228; i++) zs.push(GATE - 20 + i * (220 - GATE) / 228); for (let z = 232; z <= 356; z += 12) zs.push(z); // 115 rows over the city and the way down to it, then the close weave of the road; and, since build 74, finer rows north of the city too, for the country outside its north gate
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  const cc = new THREE.Color(), rock = new THREE.Color('#8a857c'), snow = new THREE.Color('#eef0f2'), litter = new THREE.Color('#5a6a3a'), dry = new THREE.Color('#9aa85e'), wooded = new THREE.Color('#44603a'), cobble = new THREE.Color(), e = 0.7;
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k += 3) {
    const x = xs[i], z = zs[j], y = landY(x, z), h = hillY(x, z), far = ridgeY(x, z), side = sideK(x, z), bump = h - y - far;
    pos[k] = x; pos[k + 1] = x > CITY.x0 && x < CITY.x1 && z > CITY.z0 && z < CITY.z1 ? -14 : h; pos[k + 2] = z; // inside the city's walls the city lays its own ground (city.js); the country's is sunk out of the way
    // the slope, taken from the shape itself, so light falls the same on every part
    const dx = hillY(x - e, z) - hillY(x + e, z), dz = hillY(x, z - e) - hillY(x, z + e), l = Math.hypot(dx, 2 * e, dz); nor[k] = dx / l; nor[k + 1] = 2 * e / l; nor[k + 2] = dz / l;
    grassTint(x, z, cc);
    const wood = ss(NORTH, NORTH - 26, z) * ss(FOREST_END - 16, FOREST_END + 10, z), wild = ss(FOREST_END + 10, FOREST_END - 30, z), farK = Math.min(1, far / 30);
    cc.multiplyScalar(1 - 0.3 * wood); cc.lerp(litter, 0.5 * wood * (0.6 + 0.4 * Math.sin(x * 0.4 + z * 0.3))); // under the trees the ground is darker, with leaf litter
    cc.lerp(dry, 0.35 * ss(FOREST_END, FOREST_END - 30, z) * ss(VALLEY_END, VALLEY_END + 30, z));
    cc.lerp(wooded, 0.7 * farK * (1 - 0.6 * wild)); // far hills by the village are dark with woods
    const stone = Math.max(ss(2, 12, y) * (0.55 + 0.45 * Math.sin(x * 0.23 + z * 0.31) ** 2), side * (0.25 + 0.55 * wild), farK * (0.15 + 0.6 * wild)); cc.lerp(rock, stone * (0.75 + 0.25 * Math.sin(x * 0.7 + z * 0.9)));
    { const inCity = ss(CITY.x0 - 7, CITY.x0 - 1, x) * ss(CITY.x1 + 7, CITY.x1 + 1, x) * ss(CITY.z0 - 7, CITY.z0 - 1, z) * ss(CITY.z1 + 9, CITY.z1 + 3, z); // inside the walls the ground is cobbled: grey setts, worn paler where the streets run
      if (inCity > 0) { const n = Math.sin(x * 2.9 + Math.sin(z * 1.7)) * Math.sin(z * 3.1 + Math.sin(x * 1.3)); cobble.setRGB(0.215 + 0.04 * n, 0.21 + 0.04 * n, 0.2 + 0.035 * n); cc.lerp(cobble, inCity); } }
    cc.lerp(snow, ss(14, 21, y + bump * 0.4 + far * 0.25) * (0.45 + 0.55 * Math.sin(x * 0.17 - z * 0.21) ** 2)); // snow lies in drifts, with rock showing between
    col[k] = cc.r; col[k + 1] = cc.g; col[k + 2] = cc.b;
  }
  for (let j = 0, t = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[t++] = a; idx[t++] = c; idx[t++] = b; idx[t++] = b; idx[t++] = c; idx[t++] = d; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const ground = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.material.defines = { NO_SEE: 1, SURF: 7 }; ground.position.y = -0.012; ground.receiveShadow = true; ground.userData.land = 1; scene.add(ground);
  return ground;
}
