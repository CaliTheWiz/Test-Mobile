// Things in the world that are worked at or that hold things: trees, ore rocks, a pond, a camp fire, a table and a shelf.
import * as THREE from 'three';

const mats = {};
const mat = (c, e, o) => mats[c + (e || '') + (o || '')] ||= new THREE.MeshLambertMaterial({ color: c, emissive: e || '#000000', side: THREE.DoubleSide, transparent: !!o, opacity: o || 1 });
const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const lump = (geo, amp, f = 9) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + amp * Math.sin(x * f + y * f * 0.7) * Math.cos(z * f * 1.3 + y); p.setXYZ(i, x * w, y * w, z * w); } geo.computeVertexNormals(); return geo; };
const bark = (geo, amp, n) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), w = 1 + amp * Math.sin(Math.atan2(z, x) * n + p.getY(i) * 3); p.setX(i, x * w); p.setZ(i, z * w); } geo.computeVertexNormals(); return geo; };

// A tree: a trunk that flares into roots and leans a little, boughs, and a crown of several masses of leaf.
// `full` is the part that goes when it is felled; the stump stays.
export function treeModel(seed = 0) {
  const g = new THREE.Group(), full = new THREE.Group(), wood = mat('#4e3a2a'), leaf = [mat('#3c5a34'), mat('#48683a'), mat('#34502e')];
  const lean = 0.06 * Math.sin(seed * 3.1);
  put(g, bark(lathe([[0.42, 0], [0.3, 0.12], [0.24, 0.35], [0.23, 0.55], [0, 0.56]], 12), 0.1, 5), wood); // the stump, with root flare
  const trunk = bark(lathe([[0.23, 0.5], [0.2, 1.2], [0.17, 2.0], [0.12, 2.7], [0.06, 3.2]], 10), 0.06, 4), tp = trunk.attributes.position; for (let i = 0; i < tp.count; i++) tp.setX(i, tp.getX(i) + lean * tp.getY(i) * tp.getY(i)); trunk.computeVertexNormals();
  put(full, trunk, wood);
  for (let i = 0; i < 4; i++) { const a = seed + i * 1.7, y = 1.7 + i * 0.3; put(full, new THREE.CylinderGeometry(0.03, 0.07, 0.9, 6), wood, Math.cos(a) * 0.3, y + 0.25, Math.sin(a) * 0.3, 0, -a, -1.05).rotation.order = 'YXZ'; } // boughs
  for (let i = 0; i < 7; i++) { const a = seed * 2 + i * 0.9, r = i ? 0.55 + 0.25 * Math.sin(i * 2.3) : 0, y = 2.5 + (i % 3) * 0.42 + (i ? 0 : 0.9); put(full, lump(new THREE.IcosahedronGeometry(0.62 + 0.14 * Math.sin(i * 1.9 + seed), 1), 0.16, 5), leaf[i % 3], Math.cos(a) * r + lean * 8, y, Math.sin(a) * r).scale.y = 0.8; }
  g.add(full); return { g, full };
}
// An ore rock: a heap of broken stone. `ore` is the copper showing in it, gone once it is mined out.
export function rockModel(seed = 0) {
  const g = new THREE.Group(), ore = new THREE.Group(), stone = [mat('#6f6a66'), mat('#7d7873'), mat('#5f5b58')];
  for (let i = 0; i < 5; i++) { const a = seed + i * 1.4, r = i ? 0.38 : 0, s = i ? 0.3 + 0.1 * Math.sin(i * 2.7 + seed) : 0.52; put(g, lump(new THREE.DodecahedronGeometry(s, 1), 0.2, 6), stone[i % 3], Math.cos(a) * r, s * 0.62, Math.sin(a) * r, i, a, 0).scale.y = 0.85; }
  for (let i = 0; i < 9; i++) { const a = seed + i * 0.75, e = 0.6 + 0.5 * Math.sin(i * 1.3), r = 0.44 * Math.cos(e) + 0.05; put(ore, new THREE.OctahedronGeometry(0.07 + 0.03 * Math.sin(i * 2.1), 0), mat('#c9793a', '#4a2408'), Math.cos(a) * r, 0.34 + 0.5 * Math.sin(e), Math.sin(a) * r, i, a, i * 0.7); }
  g.add(ore); return { g, ore };
}
// A pond: a ragged edge of stones and reeds round dark water, with a ring that widens where the fish rise.
export function pondModel(r = 2.1) {
  const g = new THREE.Group(), sh = new THREE.Shape(), N = 28, edge = a => r * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7));
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, d = edge(a); i ? sh.lineTo(Math.cos(a) * d, Math.sin(a) * d) : sh.moveTo(d, 0); }
  put(g, new THREE.ShapeGeometry(sh), mat('#1d3140', '#0a141c', 0.92), 0, 0.035, 0, -Math.PI / 2);
  for (let i = 0; i < 17; i++) { const a = i / 17 * Math.PI * 2 + 0.2 * Math.sin(i * 5), d = edge(-a) + 0.12, s = 0.16 + 0.09 * Math.abs(Math.sin(i * 2.3)); put(g, lump(new THREE.DodecahedronGeometry(s, 1), 0.2, 8), mat(i % 2 ? '#6b6763' : '#5a5653'), Math.cos(a) * d, s * 0.4, Math.sin(a) * d, i, i, 0).scale.y = 0.6; }
  for (let i = 0; i < 12; i++) { const a = 2.2 + i * 0.16, d = edge(-a) - 0.15 - 0.12 * (i % 3), h = 0.5 + 0.3 * Math.abs(Math.sin(i * 1.7)); put(g, new THREE.ConeGeometry(0.018, h, 4), mat('#5d7a44'), Math.cos(a) * d, h / 2, Math.sin(a) * d, 0.12 * Math.sin(i), 0, 0.12 * Math.cos(i * 2)); }
  const ring = put(g, new THREE.RingGeometry(0.9, 1, 24), new THREE.MeshBasicMaterial({ color: '#9fc4d6', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }), 0.3, 0.045, -0.2, -Math.PI / 2);
  return { g, ring };
}
// A camp fire: a ring of stones, crossed logs, and flames (three tongues, animated by the game).
export function fireModel() {
  const g = new THREE.Group(), flames = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; put(g, lump(new THREE.DodecahedronGeometry(0.1 + 0.03 * Math.sin(i * 3), 0), 0.15, 9), mat('#5e5a57'), Math.cos(a) * 0.36, 0.05, Math.sin(a) * 0.36); }
  for (let i = 0; i < 4; i++) put(g, new THREE.CylinderGeometry(0.045, 0.05, 0.5, 7), mat('#3a2a1e', '#2a0c00'), 0, 0.13, 0, 1.15, i * Math.PI / 2 + 0.3, 0).rotation.order = 'YXZ';
  for (let i = 0; i < 3; i++) { const f = put(g, lathe([[0, 0], [0.11, 0.08], [0.1, 0.22], [0.045, 0.42], [0, 0.6]], 8), new THREE.MeshBasicMaterial({ color: ['#ffb040', '#ff7a20', '#ffe08a'][i], transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }), [0, 0.08, -0.07][i], 0.1, [0, -0.06, 0.07][i]); f.scale.setScalar([1, 0.75, 0.6][i]); flames.push(f); }
  const light = new THREE.PointLight('#ff9a40', 6, 7, 2); light.position.y = 0.7; g.add(light);
  return { g, flames, light };
}
// A table: a planked top on turned legs with a stretcher. Top is at y = 0.78.
export function tableModel() {
  const g = new THREE.Group(), w = mat('#6a4c30'), d = mat('#4a3422');
  for (let i = 0; i < 4; i++) put(g, new THREE.BoxGeometry(1.5, 0.05, 0.2), i % 2 ? w : mat('#73543a'), 0, 0.755, -0.315 + i * 0.21, 0, 0, 0.004 * (i - 1.5));
  for (const sx of [1, -1]) for (const sz of [1, -1]) put(g, lathe([[0.045, 0], [0.04, 0.1], [0.055, 0.18], [0.035, 0.3], [0.05, 0.5], [0.04, 0.62], [0.055, 0.73]], 8), d, sx * 0.64, 0, sz * 0.32);
  put(g, new THREE.BoxGeometry(1.28, 0.05, 0.05), d, 0, 0.2, 0); for (const sx of [1, -1]) put(g, new THREE.BoxGeometry(0.05, 0.05, 0.64), d, sx * 0.64, 0.2, 0);
  for (const sz of [1, -1]) put(g, new THREE.BoxGeometry(1.3, 0.08, 0.03), d, 0, 0.69, sz * 0.34);
  return { g, tops: [0.78] };
}
// A shelf: two uprights and three boards against a wall. Boards are at y = 0.45, 0.95 and 1.45.
export function shelfModel() {
  const g = new THREE.Group(), w = mat('#6a4c30'), d = mat('#4a3422'), tops = [0.45, 0.95, 1.45];
  for (const sx of [1, -1]) put(g, new THREE.BoxGeometry(0.05, 1.75, 0.34), d, sx * 0.62, 0.875, 0);
  for (const y of tops) { put(g, new THREE.BoxGeometry(1.2, 0.04, 0.34), w, 0, y - 0.02, 0); put(g, new THREE.BoxGeometry(1.2, 0.07, 0.02), d, 0, y - 0.05, 0.16); }
  put(g, new THREE.BoxGeometry(1.29, 0.05, 0.36), d, 0, 1.75, 0);
  for (const s of [1, -1]) put(g, new THREE.BoxGeometry(1.4, 0.03, 0.02), d, 0, 0.95, -0.16, 0, 0, s * 0.72); // cross-bracing behind
  return { g, tops };
}
