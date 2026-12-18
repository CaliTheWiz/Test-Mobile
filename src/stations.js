// Things in the world that are worked at or that hold things: trees, ore rocks, a pond, a camp fire, a table and a shelf.
import * as THREE from 'three';
import { swayLeaf } from './wind.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const mats = {};
const mat = (c, e, o) => mats[c + (e || '') + (o || '')] ||= new THREE.MeshLambertMaterial({ color: c, emissive: e || '#000000', side: THREE.DoubleSide, transparent: !!o, opacity: o || 1 });
const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const lump = (geo, amp, f = 9) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + amp * Math.sin(x * f + y * f * 0.7) * Math.cos(z * f * 1.3 + y); p.setXYZ(i, x * w, y * w, z * w); } geo.computeVertexNormals(); return geo; };
const bark = (geo, amp, n) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), w = 1 + amp * Math.sin(Math.atan2(z, x) * n + p.getY(i) * 3); p.setX(i, x * w); p.setZ(i, z * w); } geo.computeVertexNormals(); return geo; };

// A tree: a trunk that flares into roots and leans a little, boughs, and a crown of several masses of leaf.
// `full` is the part that goes when it is felled; the stump stays.
// Kinds: tree, oak (broad and heavy), willow (pale, weeping), maple (red), yew (dark, in tiers).
export const LEAVES = []; // every leaf material, with the colour it has in summer, for the seasons to turn
const TREE_LOOK = {
  tree: { wood: '#4e3a2a', leaf: ['#3c5a34', '#48683a', '#34502e'], w: 1, h: 1, crown: 1 },
  oak: { wood: '#43342a', leaf: ['#35542c', '#2f4a28', '#40602f'], w: 1.55, h: 0.95, crown: 1.45 },
  willow: { wood: '#6a5a44', leaf: ['#7a9a4e', '#8aa858', '#6c8c46'], w: 1.15, h: 1.0, crown: 1.2, weep: 1 },
  maple: { wood: '#5a4234', leaf: ['#b8542a', '#c9772e', '#9a3f28'], w: 1.0, h: 1.1, crown: 1.1 },
  yew: { wood: '#4a2f28', leaf: ['#243c2a', '#1e3324', '#2a4530'], w: 1.35, h: 1.2, tiers: 1 },
};
// Many small meshes made into one for each material, so that a wood full of trees is cheap to draw.
export function fuse(group) { const by = new Map(); group.updateMatrixWorld(true); group.traverse(o => { if (!o.isMesh) return; let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); (by.get(o.material) || by.set(o.material, []).get(o.material)).push(q); }); const out = new THREE.Group(); for (const [m, list] of by) { const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = true; out.add(mesh); } return out; }
// One skirt of a fir: a cone whose hem hangs in points, long and short by turns.
function skirt(r, h, seed) { const g = new THREE.ConeGeometry(r, h, 14, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.round(a / (Math.PI / 7)), long = (k & 1) === 0, m = (long ? 1.0 : 0.66) * (0.92 + 0.16 * Math.sin(k * 2.3 + seed)); p.setX(i, p.getX(i) * m); p.setZ(i, p.getZ(i) * m); p.setY(i, p.getY(i) - (long ? 0.22 : 0)); } g.computeVertexNormals(); return g; }
// a tree for scenery, copied from one of a few made once for each kind (T062: a tree modelled afresh costs most of what a stretch of woods does)
const treeProtos = {};
export function treeCopy(seed = 0, kind = 'tree') { const v = Math.abs(Math.floor(seed * 7.3)) % 6, k = kind + v, p = treeProtos[k] || (treeProtos[k] = treeModel(v * 2.9 + 1, kind).g), g = p.clone(true); g.rotation.y = seed * 2.4; return g; }
export function treeModel(seed = 0, kind = 'tree') {
  const K = TREE_LOOK[kind] || TREE_LOOK.tree, base = new THREE.Group(), top = new THREE.Group(), wood = mat(K.wood), leaf = K.leaf.map(c => mat(c)), H = K.h; for (const m of leaf) if (!m.userData.leaf) { m.userData.leaf = 1; swayLeaf(m); LEAVES.push({ m, base: m.color.clone(), ever: kind === 'yew', red: kind === 'maple' }); }
  const lean = 0.06 * Math.sin(seed * 3.1);
  put(base, bark(lathe([[0.42, 0], [0.3, 0.12], [0.24, 0.35], [0.23, 0.55], [0, 0.56]], 12), 0.1, 5), wood).scale.set(K.w, 1, K.w); // the stump, with root flare
  const trunk = bark(lathe([[0.23, 0.5], [0.2, 1.2], [0.17, 2.0], [0.12, 2.7], [0.06, 3.2]], 10), 0.06, 4), tp = trunk.attributes.position; for (let i = 0; i < tp.count; i++) tp.setX(i, tp.getX(i) + lean * tp.getY(i) * tp.getY(i)); trunk.computeVertexNormals();
  put(top, trunk, wood).scale.set(K.w, H, K.w);
  for (let i = 0; i < 4; i++) { const a = seed + i * 1.7, y = (1.7 + i * 0.3) * H; put(top, new THREE.CylinderGeometry(0.03 * K.w, 0.07 * K.w, 0.9 * (K.crown || 1), 6), wood, Math.cos(a) * 0.3, y + 0.25, Math.sin(a) * 0.3, 0, -a, -1.05).rotation.order = 'YXZ'; } // boughs
  if (K.tiers) for (let i = 0; i < 7; i++) put(top, skirt(1.6 - i * 0.2, 1.35, seed + i), leaf[i % 3], lean * 6, (1.35 + i * 0.56) * H, 0, 0, seed + i * 0.9); // a yew: skirts of dark needles, one over another
  else { const C0 = K.crown, sq = K.weep ? 0.62 : 0.74, cl = (r, x, y, z, k) => put(top, lump(new THREE.IcosahedronGeometry(r, 1), 0.2, 5 + k), leaf[k % 3], x + lean * 8, y * H, z).scale.y = sq; // a crown in three storeys of clumps: wide and low, then closer, then a top
    for (let i = 0; i < 6; i++) { const a = seed * 2 + i * 1.047 + 0.3 * Math.sin(i * 5 + seed), r = (0.82 + 0.2 * Math.sin(i * 2.3 + seed)) * C0; cl((0.5 + 0.12 * Math.sin(i * 1.9 + seed)) * C0, Math.cos(a) * r, 2.42 + 0.14 * Math.sin(i * 3.1), Math.sin(a) * r, i); }
    for (let i = 0; i < 4; i++) { const a = seed + 0.5 + i * 1.571, r = 0.45 * C0; cl((0.56 + 0.1 * Math.sin(i * 2.7 + seed)) * C0, Math.cos(a) * r, 2.92 + 0.1 * Math.sin(i * 1.3), Math.sin(a) * r, i + 1); }
    cl(0.6 * C0, 0.1 * Math.sin(seed), 3.42, 0.1 * Math.cos(seed), 2); cl(0.36 * C0, 0.3 * Math.cos(seed * 1.7), 3.78, 0.3 * Math.sin(seed * 1.7), 0); }
  if (K.weep) for (let i = 0; i < 16; i++) { const a = seed + i * 0.393 * 2, r = 0.95 + 0.35 * Math.sin(i * 1.7), len = 1.5 + 0.6 * Math.sin(i * 2.9 + seed); put(top, new THREE.ConeGeometry(0.16, len, 5), leaf[i % 3], Math.cos(a) * r, 2.75 * H - len / 2, Math.sin(a) * r, Math.PI, a, 0); } // hanging fronds
  const g = new THREE.Group(), full = fuse(top); g.add(fuse(base)); g.add(full); return { g, full };
}
// A plant to pick from. `full` is what is taken; the rest stays and bears again.
export function plantModel(kind, seed = 0) {
  const g = new THREE.Group(), top = new THREE.Group(), base = new THREE.Group(), sph = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
  if (kind === 'cabbage') {
    for (let i = 0; i < 6; i++) { const a = seed + i * 1.05; put(base, sph(0.2), mat(i % 2 ? '#4f7a3c' : '#5c8a44'), Math.cos(a) * 0.17, 0.05, Math.sin(a) * 0.17, 0.5, -a, 0).scale.set(1, 0.16, 0.75); }
    put(top, lump(sph(0.17, 10, 8), 0.07, 14), mat('#8fb86a'), 0, 0.16, 0).scale.y = 0.85; for (let i = 0; i < 4; i++) { const a = seed + i * 1.57; put(top, sph(0.16), mat('#74a252'), Math.cos(a) * 0.08, 0.15, Math.sin(a) * 0.08, 0, -a, 1.1).scale.set(0.9, 0.22, 0.8); }
  } else if (kind === 'wheat') {
    for (let i = 0; i < 7; i++) put(base, new THREE.CylinderGeometry(0.012, 0.016, 0.14, 4), mat('#b89a4a'), Math.cos(i * 0.9) * 0.1, 0.07, Math.sin(i * 0.9) * 0.1);
    for (let i = 0; i < 11; i++) { const a = seed + i * 0.57, r = 0.03 + 0.012 * (i % 5), tl = 0.22 * Math.sin(i * 1.3); const st = new THREE.Group(); st.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); st.rotation.set(tl * Math.cos(a), 0, -tl * Math.sin(a) + 0.12 * Math.sin(i)); top.add(st); put(st, new THREE.CylinderGeometry(0.008, 0.012, 0.8, 4), mat('#c9a94e'), 0, 0.4, 0); put(st, lump(sph(0.035, 6, 5), 0.2, 30), mat('#d8b85a'), 0, 0.86, 0).scale.y = 2.6; }
    put(top, new THREE.TorusGeometry(0.06, 0.012, 5, 10), mat('#8a6a3c'), 0, 0.3, 0, Math.PI / 2);
  } else if (kind === 'berries') {
    for (let i = 0; i < 4; i++) { const a = seed + i * 1.6; put(base, lump(new THREE.IcosahedronGeometry(0.34 + 0.06 * Math.sin(i * 2), 1), 0.18, 7), mat(i % 2 ? '#3f6a38' : '#4a7840'), Math.cos(a) * 0.22, 0.36 + (i % 2) * 0.12, Math.sin(a) * 0.22); put(base, new THREE.CylinderGeometry(0.015, 0.03, 0.4, 5), mat('#5a4230'), Math.cos(a) * 0.12, 0.18, Math.sin(a) * 0.12, 0.3 * Math.cos(a), 0, -0.3 * Math.sin(a)); }
    for (let i = 0; i < 14; i++) { const a = seed + i * 2.4, r = 0.3 + 0.16 * Math.sin(i * 1.3); put(top, sph(0.04, 6, 5), mat(i % 3 ? '#a8283a' : '#7a1f3a'), Math.cos(a) * r, 0.34 + 0.3 * Math.abs(Math.sin(i * 0.8)), Math.sin(a) * r); }
  } else { // a herb: a rosette of leaves, and pale flowers on stalks
    for (let i = 0; i < 7; i++) { const a = seed + i * 0.9; put(base, sph(0.13, 7, 5), mat(i % 2 ? '#5e8a52' : '#6c9a5c'), Math.cos(a) * 0.11, 0.04, Math.sin(a) * 0.11, 0.35, -a, 0).scale.set(1.2, 0.12, 0.45); }
    for (let i = 0; i < 4; i++) { const a = seed + i * 1.6, r = 0.05 + 0.02 * i; put(top, new THREE.CylinderGeometry(0.006, 0.009, 0.34 + 0.05 * i, 4), mat('#6c9a5c'), Math.cos(a) * r, 0.19, Math.sin(a) * r); for (let k = 0; k < 5; k++) put(top, sph(0.022, 5, 4), mat('#d9cfe8'), Math.cos(a) * r + Math.cos(k * 1.26) * 0.03, 0.37 + 0.05 * i, Math.sin(a) * r + Math.sin(k * 1.26) * 0.03).scale.y = 0.6; put(top, sph(0.016, 5, 4), mat('#e8c84a'), Math.cos(a) * r, 0.385 + 0.05 * i, Math.sin(a) * r); }
  }
  const full = fuse(top); g.add(fuse(base)); g.add(full); return { g, full };
}
// A cooking range: a brick body with an iron top and two hobs, a fire door glowing below, a flue up the back, a pot on the boil.
export function rangeModel() {
  const g = new THREE.Group(), brick = mat('#8a5a48'), brick2 = mat('#7a4c3c'), iron = mat('#3a3d42'), iron2 = mat('#55595f');
  put(g, lump(new THREE.BoxGeometry(1.2, 0.8, 0.7, 4, 3, 3), 0.012, 7), brick, 0, 0.4, 0); for (let r = 0; r < 4; r++) put(g, new THREE.BoxGeometry(1.22, 0.02, 0.72), brick2, 0, 0.1 + r * 0.2, 0); // courses
  put(g, new THREE.BoxGeometry(1.3, 0.06, 0.78), iron, 0, 0.83, 0); for (const s of [-0.3, 0.3]) { put(g, new THREE.TorusGeometry(0.15, 0.02, 6, 18), iron2, s, 0.865, 0.02, Math.PI / 2); put(g, new THREE.CylinderGeometry(0.13, 0.13, 0.012, 14), mat('#2a2c30'), s, 0.862, 0.02); }
  put(g, new THREE.BoxGeometry(0.44, 0.3, 0.04), iron, -0.25, 0.36, 0.36); put(g, new THREE.BoxGeometry(0.34, 0.2, 0.03), mat('#ff9a3c', '#ff7a1c'), -0.25, 0.36, 0.375); for (let i = 0; i < 4; i++) put(g, new THREE.BoxGeometry(0.02, 0.2, 0.035), iron, -0.37 + i * 0.08, 0.36, 0.385); // the fire door, barred, with the fire behind it
  put(g, new THREE.BoxGeometry(0.4, 0.3, 0.04), iron, 0.3, 0.36, 0.36); put(g, new THREE.TorusGeometry(0.05, 0.012, 5, 10, Math.PI), iron2, 0.3, 0.4, 0.385, 0, 0, Math.PI); // the oven door and its handle
  put(g, new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6), iron2, 0, 0.72, 0.42, 0, 0, Math.PI / 2); for (const s of [-0.55, 0.55]) put(g, new THREE.CylinderGeometry(0.012, 0.012, 0.08, 5), iron2, s, 0.72, 0.39, Math.PI / 2); // a rail along the front
  put(g, new THREE.CylinderGeometry(0.09, 0.1, 1.5, 10), iron, 0.42, 1.6, -0.22); put(g, new THREE.CylinderGeometry(0.13, 0.13, 0.05, 10), iron2, 0.42, 0.9, -0.22); put(g, new THREE.ConeGeometry(0.17, 0.14, 10), iron2, 0.42, 2.42, -0.22); // the flue and its cap
  put(g, lathe([[0, 0], [0.13, 0], [0.16, 0.05], [0.165, 0.16], [0.15, 0.17], [0.15, 0.03], [0, 0.03]], 14), iron2, -0.3, 0.87, 0.02); put(g, new THREE.CylinderGeometry(0.145, 0.145, 0.01, 14), mat('#b98a4a'), -0.3, 1.0, 0.02); for (const s of [-1, 1]) put(g, new THREE.TorusGeometry(0.03, 0.008, 4, 8, Math.PI), iron2, -0.3 + s * 0.17, 1.0, 0.02, 0, 0, -s * Math.PI / 2); // the pot
  put(g, new THREE.SphereGeometry(0.05, 6, 5), mat('#f2efe6', '#000000', 0.35), -0.3, 1.2, 0.02).scale.y = 1.6;
  return { g };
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
