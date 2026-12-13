// The castle itself: the citadel that stands on its crag behind the castle wall, at the end of the road. It is built once
// and is always there, so it can be seen from the village on the skyline and grows as the road brings you to it.
// Nothing here can be reached yet (the wall in front is shut). Its windows are lit at night.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GATE, ss, hillY } from './land.js';
import { AIR } from './atmos.js';

export const CITADEL = { x: 0, z: GATE - 68, top: 60 }; // the middle of the crag, and the height of its flat top
const TAU = Math.PI * 2, V2 = THREE.Vector2;
const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([r, y]) => new V2(Math.max(0.001, r), y)), seg);

export function buildCitadel(scene) {
  const { x: cx, z: cz, top: Y } = CITADEL, parts = { stone: [], rock: [], roof: [], dark: [], glow: [], flag: [] }, lamps = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  // put a piece in place (local to the crag's top) and give each of its corners a shade: tint, darker low down and in the joins
  const add = (kind, geo, x, y, z, ry = 0, tint = 1, sx = 1, sy = 1, sz = 1) => {
    let g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1');
    m4.compose(new THREE.Vector3(cx + x, y, cz + z), q.setFromEuler(e.set(0, ry, 0)), new THREE.Vector3(sx, sy, sz)); g.applyMatrix4(m4);
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const wy = p.getY(i), k = tint * (0.72 + 0.28 * ss(Y - 3, Y + 16, wy)) * (0.94 + 0.06 * Math.sin(p.getX(i) * 0.9 + wy * 1.7)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts[kind].push(g); if (kind === 'glow') { g.computeBoundingBox(); lamps.push(g.boundingBox.getCenter(new THREE.Vector3())); } return g;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // ---- the crag: a heap of rock in layers, wide and broken at the foot, narrowing, then flaring out under the top in a lip,
  // so it reads from far off as a rock with the castle sitting on it. Ledges between the layers catch the light (and moss).
  { const L = 18, N = 40, y0 = hillY(cx, cz) - 6, rx = 60, rz = 46, pos = [], idx = [];
    for (let l = 0; l <= L; l++) { const t = l / L, y = y0 + (Y - y0) * t, s = (1.08 - 0.5 * Math.pow(t, 0.8) + 0.16 * ss(0.72, 0.97, t) - 0.04 * ss(0.97, 1, t)) * (l % 3 === 1 ? 1.035 : 1);
      for (let a = 0; a < N; a++) { const ang = a / N * TAU, n = 0.11 * Math.sin(3 * ang + 1.3) + 0.07 * Math.sin(7 * ang + l * 1.31) + 0.045 * Math.sin(13 * ang - l * 2.1) + (l < 3 ? 0.08 * Math.sin(5 * ang + 2) : 0), r = s * (1 + n);
        pos.push(cx + Math.cos(ang) * rx * r, y + (l && l < L ? 0.9 * Math.sin(ang * 9 + l * 2.7) : 0), cz + Math.sin(ang) * rz * r); } }
    for (let l = 0; l < L; l++) for (let a = 0; a < N; a++) { const i = l * N + a, j = l * N + (a + 1) % N; idx.push(i, i + N, j, j, i + N, j + N); }
    const c0 = pos.length / 3; pos.push(cx, Y + 0.3, cz); for (let a = 0; a < N; a++) idx.push(L * N + a, c0, L * N + (a + 1) % N); // the flat top
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
    const p = g.attributes.position, nr = g.attributes.normal, c = new Float32Array(p.count * 3), rockA = new THREE.Color('#8f897e'), rockB = new THREE.Color('#6d685f'), moss = new THREE.Color('#71804a'), grass = new THREE.Color('#7f9a52');
    for (let i = 0; i < p.count; i += 3) { const yy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, up = nr.getY(i), band = 0.5 + 0.5 * Math.sin(yy * 0.55 + Math.sin(p.getX(i) * 0.05) * 2);
      col.copy(rockB).lerp(rockA, band * 0.8 + 0.2 * rnd(i, 3)).multiplyScalar(0.75 + 0.25 * ss(y0, Y, yy)); if (up > 0.55) col.lerp(yy > Y - 0.5 ? grass : moss, ss(0.55, 0.85, up) * 0.8);
      for (let k = 0; k < 3; k++) col.toArray(c, (i + k) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.rock.push(g); }

  // ---- towers: a round body with a slight batter, a corbelled walk round the top, and a flared, steep slate roof
  const tower = (x, z, r, h, roofH, tint = 1, flag = true) => {
    add('stone', lathe([[r * 1.14, -2], [r * 1.08, 1], [r, 3.5], [r, h - 1.2], [r * 1.16, h - 0.2], [r * 1.18, h + 1.3], [r * 1.02, h + 1.3], [r * 1.02, h + 1.6], [0, h + 1.6]], 18), x, Y, z, 0, tint);
    add('roof', lathe([[r * 1.34, h + 1.0], [r * 1.12, h + 1.0 + roofH * 0.08], [r * 0.8, h + 1.0 + roofH * 0.3], [r * 0.42, h + 1.0 + roofH * 0.66], [0.02, h + 1.0 + roofH]], 18), x, Y, z, 0, 0.92 + 0.12 * rnd(x, z));
    for (let i = 0; i < 3; i++) { const a = rnd(x + i, z) * TAU, wy = h * (0.3 + 0.22 * i); add(i === 1 ? 'glow' : 'dark', box(0.5, 1.6, 0.4), x + Math.cos(a) * r * 0.98, Y + wy, z + Math.sin(a) * r * 0.98, -a + Math.PI / 2); }
    if (flag) { const fy = Y + h + 1.0 + roofH; add('dark', new THREE.CylinderGeometry(0.07, 0.09, 3.2, 5), x, fy + 1.4, z); add('flag', new THREE.ShapeGeometry(new THREE.Shape([new V2(0, 0), new V2(3.4, -0.55), new V2(0, -1.3)])), x + 0.05, fy + 2.9, z, -0.35); }
  };
  // a crenellated wall from a to b, with a walk and slits
  const wall = (ax, az, bx, bz, h, t = 2.2) => {
    const L = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2, ry = -a;
    add('stone', lathe([[0.71, 0], [0.62, 1], [0.6, h], [0, h]], 4).rotateY(Math.PI / 4), mx, Y - 2, mz, ry, 0.96, L, 1, t); // the body, battered at the foot (a square lathe, stretched along the wall)
    const n = Math.floor(L / 2.3); for (let i = 0; i < n; i++) { const f = (i + 0.5) / n - 0.5; add('stone', box(1.25, 1.3, t * 0.35), mx + Math.cos(a) * f * L + Math.sin(a) * t * 0.33, Y - 2 + h + 0.6, mz + Math.sin(a) * f * L - Math.cos(a) * t * 0.33, ry, 1.02); }
  };
  // a hall: walls, a steep gabled roof with dormers, tall windows
  const hall = (x, z, w, d, h, ry, tint = 1) => {
    add('stone', box(w, h + 2, d), x, Y - 2 + (h + 2) / 2, z, ry, tint);
    const rh = d * 0.9, sh = new THREE.Shape([new V2(-d / 2 - 0.5, 0), new V2(d / 2 + 0.5, 0), new V2(0, rh)]), rg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.8, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.8) / 2); rg.rotateY(Math.PI / 2);
    add('roof', rg, x, Y + h, z, ry, 0.95);
    for (const s of [-1, 1]) for (let i = 0; i < Math.floor(w / 4); i++) { const lx = (i + 0.5) * w / Math.floor(w / 4) - w / 2, c = Math.cos(ry), sn = Math.sin(ry);
      add(i % 2 ? 'glow' : 'dark', box(0.8, 2.6, 0.3), x + lx * c + s * (d / 2 + 0.05) * sn, Y + h * 0.55, z - lx * sn + s * (d / 2 + 0.05) * c, ry);
      if (i % 2 === 0) { add('roof', new THREE.ConeGeometry(1.0, 2.4, 4), x + lx * c + s * (d / 2 - 0.4) * sn, Y + h + 1.6, z - lx * sn + s * (d / 2 - 0.4) * c, ry + Math.PI / 4, 0.9); } }
    for (const s of [-1, 1]) add('stone', lathe([[0.75, 0], [0.6, h + rh + 1.2], [0, h + rh + 1.4]], 6), x + s * (w / 2 - 0.4) * Math.cos(ry), Y - 2, z - s * (w / 2 - 0.4) * Math.sin(ry), 0, 0.9); // chimneys at the gables
  };

  // ---- the curtain wall round the edge of the top, a tower at each corner, the gatehouse facing the road
  const ring = []; for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * TAU + Math.PI / 2, wob = 1 + 0.06 * Math.sin(i * 2.3); ring.push([Math.cos(a) * 31 * wob, Math.sin(a) * 23.5 * wob]); }
  for (let i = 0; i < ring.length; i++) { const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length]; if (i !== 8) wall(ax, az, bx, bz, 10); tower(ax, az, 3.4 + 0.5 * rnd(i, 1), 15 + 6 * rnd(i, 2), 9 + 4 * rnd(i, 4), 0.95 + 0.1 * rnd(i, 5), i % 2 === 0); }
  { const [ax, az] = ring[8], [bx, bz] = ring[0], mx = (ax + bx) / 2, mz = (az + bz) / 2; // the gatehouse, on the side towards the road
    for (const s of [-1, 1]) tower(mx + s * 5.2, mz, 3.2, 19, 10, 1.03);
    add('stone', box(7.6, 15, 6), mx, Y - 2 + 7.5, mz, 0, 1.0); add('dark', box(3.6, 6, 0.4), mx, Y + 3, mz + 3.05); add('glow', box(1.2, 1.8, 0.3), mx, Y + 9.5, mz + 3.05);
    for (let i = 0; i < 4; i++) add('stone', box(1.2, 1.3, 1.6), mx - 2.7 + i * 1.8, Y + 13.6, mz + 2.3, 0, 1.03); }

  // ---- halls and houses inside the walls
  hall(-15, 4, 18, 8, 9, 0.12, 0.98); hall(15, 2, 16, 7.5, 8, -0.2, 1.04); hall(4, -15, 20, 8, 10, 0.05, 1.0); hall(-6, 12, 10, 6, 7, Math.PI / 2 - 0.1, 0.94);

  // ---- the keep: a great square tower with buttresses, a narrower upper stage with turrets hung on its corners, an
  // eight-sided belfry and a tall spire. It is what you see first from the village.
  { const kx = -2, kz = -4, b = 15, h1 = 32, u = 11, h2 = 17, by = Y - 2;
    add('stone', box(b, h1 + 2, b), kx, by + (h1 + 2) / 2, kz, 0, 1.0);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (const ax of [0, 1]) { const ox = ax ? sx * b / 2 : sx * (b / 2 - 1.6), oz = ax ? sz * (b / 2 - 1.6) : sz * b / 2; add('stone', lathe([[1.6, 0], [1.1, h1 * 0.55], [0.75, h1 * 0.85], [0, h1 * 0.9]], 4), kx + ox + (ax ? sx * 0.3 : 0), by, kz + oz + (ax ? 0 : sz * 0.3), Math.PI / 4, 0.93); } // buttresses
    for (const yy of [h1 * 0.4, h1 * 0.72]) add('stone', box(b + 0.6, 0.5, b + 0.6), kx, by + yy, kz, 0, 1.05); // string courses
    add('stone', box(b + 1.4, 1.6, b + 1.4), kx, by + h1 + 1.4, kz, 0, 1.06); // the corbelled top
    for (let s = 0; s < 4; s++) for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6 - 0.5, a = s * Math.PI / 2; add('stone', box(1.2, 1.3, 0.8), kx + Math.cos(a) * (b / 2 + 0.3) - Math.sin(a) * f * b, by + h1 + 2.8, kz + Math.sin(a) * (b / 2 + 0.3) + Math.cos(a) * f * b, -a + Math.PI / 2, 1.06); }
    for (let s = 0; s < 4; s++) for (let i = 0; i < 3; i++) { const a = s * Math.PI / 2, f = (i - 1) * 0.28; add(i === 1 && s % 2 === 0 ? 'glow' : 'dark', box(0.9, 3.2, 0.3), kx + Math.cos(a) * (b / 2 + 0.05) - Math.sin(a) * f * b, by + h1 * (0.55 + 0.12 * (i % 2)), kz + Math.sin(a) * (b / 2 + 0.05) + Math.cos(a) * f * b, -a + Math.PI / 2); }
    const uy = by + h1 + 2; add('stone', box(u, h2, u), kx, uy + h2 / 2, kz, 0, 1.02);
    for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2; add('glow', box(1.0, 3.6, 0.3), kx + Math.cos(a) * (u / 2 + 0.05), uy + h2 * 0.5, kz + Math.sin(a) * (u / 2 + 0.05), -a + Math.PI / 2); }
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const tx = kx + sx * (u / 2 + 0.6), tz = kz + sz * (u / 2 + 0.6); // turrets hung on the corners
      add('stone', lathe([[0.01, -3.5], [0.9, -2.2], [1.6, -0.6], [1.6, 7], [1.75, 7.4], [0, 7.4]], 12), tx, uy + h2 - 5, tz, 0, 1.0);
      add('roof', lathe([[1.95, 0], [1.4, 1.2], [0.6, 4], [0.02, 6.5]], 12), tx, uy + h2 + 2.2, tz, 0, 0.95); }
    const py = uy + h2; add('stone', new THREE.CylinderGeometry(4.6, 5.0, 11, 8), kx, py + 5.5, kz, Math.PI / 8, 1.04); // the belfry
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; add('dark', box(1.3, 4.5, 0.4), kx + Math.cos(a) * 4.7, py + 6.5, kz + Math.sin(a) * 4.7, -a + Math.PI / 2); }
    add('roof', lathe([[6.0, 0], [5.0, 1.4], [3.2, 6], [1.6, 14], [0.6, 22], [0.02, 28]], 8), kx, py + 10.6, kz, Math.PI / 8, 0.9); // the spire, flared at the eaves
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 8; add('roof', new THREE.ConeGeometry(0.9, 3.6, 4), kx + Math.cos(a) * 4.2, py + 13.5, kz + Math.sin(a) * 4.2, a, 0.9); add('roof', box(1.6, 1.8, 1.0), kx + Math.cos(a) * 4.2, py + 11.6, kz + Math.sin(a) * 4.2, -a + Math.PI / 2, 0.85); } // lucarnes on the spire
    add('dark', new THREE.CylinderGeometry(0.1, 0.14, 5, 5), kx, py + 40.5, kz); add('flag', new THREE.ShapeGeometry(new THREE.Shape([new V2(0, 0), new V2(6, -0.9), new V2(0, -2.2)])), kx + 0.08, py + 42.8, kz, -0.3); }
  // a slender watchtower at the back, taller than the walls, for a skyline that is not the same from every side
  tower(-17, -12, 2.8, 36, 13, 0.97); tower(19, -9, 3.0, 26, 11, 1.02);

  // ---- fuse each kind into one mesh
  const M = { stone: new THREE.MeshLambertMaterial({ color: '#a8a296', vertexColors: true }), rock: new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, flatShading: true }), roof: new THREE.MeshLambertMaterial({ color: '#566070', vertexColors: true, flatShading: true }),
    dark: new THREE.MeshLambertMaterial({ color: '#1b1814' }), glow: new THREE.MeshLambertMaterial({ color: '#3a2a1a', emissive: '#c07a2c', emissiveIntensity: 0.45 }), flag: new THREE.MeshLambertMaterial({ color: '#a8322a', side: THREE.DoubleSide }) };
  const root = new THREE.Group(); root.name = 'citadel';
  for (const k in parts) { if (!parts[k].length) continue; const g = mergeGeometries(parts[k]); if (k !== 'rock' && k !== 'stone' && k !== 'roof') g.deleteAttribute('color'); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, M[k]); mesh.matrixAutoUpdate = false; root.add(mesh); }
  // the lit windows, seen from far off at night: points of warm light that the haze does not swallow (mist and rain dim them)
  { const pm = new THREE.PointsMaterial({ color: '#ffc46a', size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }), pts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(lamps), pm);
    pts.onBeforeRender = () => { pm.opacity = AIR.lamps; }; pts.frustumCulled = false; root.add(pts); }
  scene.add(root); return root;
}
