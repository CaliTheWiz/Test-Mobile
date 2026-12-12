// Area 1: a small farm town outside the city. Everything here is still, and is baked down to a few meshes when built.
// It stands well south of the old test yard, in the same world. Names are placeholders.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { treeModel } from './stations.js';

export const TOWN = { x: 0, z: 120, x0: -34, x1: 34, z0: 94, z1: 149 };
export const TOWN_SPAWN = { x: -1.6, z: 141.5 };
export const inTown = z => z > 60;

const mats = {};
const mat = (c, e) => mats[c + (e || '')] ||= new THREE.MeshLambertMaterial({ color: c, emissive: e || '#000000', side: THREE.DoubleSide });
const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const grp = (parent, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s);
const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const lump = (geo, amp, f = 9) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + amp * Math.sin(x * f + y * f * 0.7) * Math.cos(z * f * 1.3 + y); p.setXYZ(i, x * w, y * w, z * w); } geo.computeVertexNormals(); return geo; };

const C = { plaster: '#d9cdb4', plaster2: '#cfc0a2', timber: '#4f3826', stone: '#8a857d', stone2: '#77726b', thatch: '#b79a55', tile: '#8a4a36', slate: '#5f6672', door: '#5c3d24', glass: '#33434f', wood: '#7a5a3a', wood2: '#65482e', dirt: '#8f7754', soil: '#5c4630', leaf: '#5f8f3e', wheat: '#d4b85a', hay: '#cdb267', red: '#8c3b2c', iron: '#44474c', cloth: '#b9483a', cream: '#ece4d2' };

// ---- a house: stone footing, plastered walls in a timber frame, a pitched roof with a gable, door, shuttered windows, chimney.
// The door is in the south wall (towards the camera). Returns the group; o.x/o.z is its centre.
function house(root, o) {
  const { x, z, w, d, h = 2.6, roof = C.thatch, rise = 1.7, wall = C.plaster, door = 0, wins = [], chimney = 1, upper = 0 } = o;
  const g = grp(root, x, 0, z), T = mat(C.timber), W = mat(wall), top = 0.45 + h + upper;
  put(g, lump(box(w + 0.16, 0.5, d + 0.16), 0.012, 3), mat(C.stone), 0, 0.25, 0);
  put(g, box(w, h, d), W, 0, 0.45 + h / 2, 0);
  if (upper) { put(g, box(w + 0.5, upper, d + 0.5), mat(C.plaster2), 0, 0.45 + h + upper / 2, 0); put(g, box(w + 0.56, 0.16, d + 0.56), T, 0, 0.45 + h, 0); for (let i = 0; i <= 5; i++) put(g, box(0.14, upper, 0.1), T, -w / 2 - 0.2 + i * (w + 0.4) / 5, 0.45 + h + upper / 2, d / 2 + 0.26); } // a jettied upper floor
  for (const sx of [1, -1]) for (const sz of [1, -1]) put(g, box(0.2, h, 0.2), T, sx * (w / 2 - 0.02), 0.45 + h / 2, sz * (d / 2 - 0.02)); // corner posts
  for (const sz of [1, -1]) { put(g, box(w + 0.1, 0.18, 0.12), T, 0, 0.45 + h - 0.09, sz * (d / 2 + 0.02)); put(g, box(w + 0.1, 0.14, 0.1), T, 0, 0.45 + h * 0.5, sz * (d / 2 + 0.02)); }
  for (const sx of [1, -1]) { put(g, box(0.12, 0.18, d + 0.1), T, sx * (w / 2 + 0.02), 0.45 + h - 0.09, 0); put(g, box(0.1, 0.14, d + 0.1), T, sx * (w / 2 + 0.02), 0.45 + h * 0.5, 0); }
  for (const sx of [1, -1]) put(g, box(0.12, h * 0.72, 0.1), T, sx * (w / 2 - 0.55), 0.45 + h * 0.26, d / 2 + 0.02, 0, 0, sx * 0.62); // braces on the front
  // roof: two slabs meeting at a ridge, with eaves; gables filled with plaster and a king post
  const hw = w / 2 + 0.45, len = Math.hypot(hw, rise) + 0.25, ang = Math.atan2(rise, hw), R = mat(roof), R2 = mat(roof === C.thatch ? '#a58947' : roof === C.tile ? '#7a3f2e' : '#525863');
  for (const s of [1, -1]) { const sl = put(g, box(len, 0.16, d + 0.9), R, s * (hw / 2 - 0.06), top + rise / 2 + 0.02, 0, 0, 0, -s * ang); for (let i = 1; i < 4; i++) put(sl, box(len * 0.98, 0.03, 0.05), R2, 0, 0.09, -(d + 0.9) / 2 + i * (d + 0.9) / 4); for (let i = 0; i < 5; i++) put(sl, box(0.05, 0.035, d + 0.86), R2, -len / 2 + 0.2 + i * (len - 0.3) / 4, 0.09, 0); } // courses and battens
  put(g, box(0.22, 0.2, d + 1.0), R2, 0, top + rise + 0.06, 0);
  const gable = new THREE.Shape(); gable.moveTo(-w / 2 - (upper ? 0.25 : 0), 0); gable.lineTo(w / 2 + (upper ? 0.25 : 0), 0); gable.lineTo(0, rise * (w / 2 + (upper ? 0.25 : 0)) / hw); gable.closePath();
  for (const sz of [1, -1]) { put(g, new THREE.ShapeGeometry(gable), mat(C.plaster2), 0, top, sz * (d / 2 + (upper ? 0.25 : 0))); put(g, box(0.14, rise * 0.8, 0.08), T, 0, top + rise * 0.4, sz * (d / 2 + (upper ? 0.27 : 0.02))); put(g, box(w * 0.5, 0.12, 0.08), T, 0, top + rise * 0.38, sz * (d / 2 + (upper ? 0.27 : 0.02))); }
  // door, with a frame, strap hinges, a handle and a step
  const dz = d / 2 + 0.03; put(g, box(1.06, 1.96, 0.1), T, door, 0.45 + 0.98, dz); put(g, box(0.86, 1.8, 0.08), mat(C.door), door, 0.45 + 0.9, dz + 0.04);
  for (const y of [0.9, 1.8]) put(g, box(0.5, 0.05, 0.02), mat(C.iron), door - 0.16, y, dz + 0.09); put(g, new THREE.SphereGeometry(0.04, 6, 5), mat(C.iron), door + 0.3, 1.35, dz + 0.1);
  put(g, lump(box(1.3, 0.16, 0.6), 0.02, 4), mat(C.stone2), door, 0.08, dz + 0.3);
  // windows: [x offset, side] where side is 's' south, 'e' east, 'w' west, 'u' upper south
  for (const [wx, side = 's'] of wins) {
    const wg = side === 's' || side === 'u' ? grp(g, wx, side === 'u' ? 0.45 + h + upper * 0.52 : 0.45 + h * 0.56, dz + (side === 'u' ? 0.25 : 0)) : grp(g, side === 'e' ? w / 2 + 0.03 : -w / 2 - 0.03, 0.45 + h * 0.56, wx, side === 'e' ? Math.PI / 2 : -Math.PI / 2);
    put(wg, box(0.8, 0.9, 0.08), T); put(wg, box(0.64, 0.74, 0.06), mat(C.glass, '#3a2f1a'), 0, 0, 0.03); put(wg, box(0.04, 0.74, 0.04), T, 0, 0, 0.06); put(wg, box(0.64, 0.04, 0.04), T, 0, 0, 0.06);
    put(wg, box(0.92, 0.07, 0.16), T, 0, -0.48, 0.05); for (const s of [1, -1]) put(wg, box(0.34, 0.86, 0.04), mat(o.shutter || '#4d6b52'), s * 0.6, 0, 0.04, 0, s * 0.25, 0);
  }
  if (chimney) { const cx = chimney * (w / 2 - 0.9); put(g, lump(box(0.7, top + rise * 0.75, 0.7), 0.015, 3), mat(C.stone2), cx, (top + rise * 0.75) / 2, -d / 4); put(g, box(0.86, 0.14, 0.86), mat(C.stone), cx, top + rise * 0.75, -d / 4); for (const s of [1, -1]) put(g, cyl(0.1, 0.12, 0.3, 6), mat(C.tile), cx + s * 0.16, top + rise * 0.75 + 0.2, -d / 4); }
  return g;
}
// a sign hanging from a bracket: `icon` builds the picture on the board
function sign(g, x, y, z, icon) { const s = grp(g, x, y, z); put(s, box(0.08, 0.08, 1.0), mat(C.iron), 0, 0.35, 0.5); put(s, box(0.05, 0.4, 0.05), mat(C.iron), 0, 0.15, 0.9); put(s, box(0.72, 0.6, 0.06), mat(C.wood2), 0, -0.3, 0.9, 0, Math.PI / 2, 0); const b = grp(s, 0.045, -0.3, 0.9, Math.PI / 2); icon(b); const c = grp(s, -0.045, -0.3, 0.9, -Math.PI / 2); icon(c); }
const mugIcon = b => { put(b, cyl(0.13, 0.11, 0.28, 10), mat(C.cream), 0, -0.02, 0.02); put(b, new THREE.TorusGeometry(0.08, 0.022, 5, 10, Math.PI), mat(C.cream), 0.13, -0.02, 0.02, 0, 0, -Math.PI / 2); put(b, cyl(0.14, 0.14, 0.05, 10), mat('#fff8e8'), 0, 0.14, 0.02); };
const sackIcon = b => { put(b, lathe([[0, -0.17], [0.13, -0.15], [0.15, -0.02], [0.1, 0.1], [0.05, 0.13], [0.09, 0.19]], 10), mat(C.cream), 0, 0, 0.02).scale.z = 0.3; put(b, new THREE.TorusGeometry(0.055, 0.014, 4, 10), mat(C.cloth), 0, 0.125, 0.03); };

function fence(root, cols, x0, z0, x1, z1, solid = true) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.6)), ry = Math.atan2(x1 - x0, z1 - z0), W = mat(C.wood), W2 = mat(C.wood2);
  for (let i = 0; i <= n; i++) { const t = i / n; put(root, cyl(0.06, 0.075, 1.05 + 0.08 * Math.sin(i * 2.3), 6), W2, x0 + (x1 - x0) * t, 0.52, z0 + (z1 - z0) * t, 0, 0, 0.04 * Math.sin(i * 1.7)); }
  for (const y of [0.42, 0.82]) put(root, box(0.07, 0.09, len), W, (x0 + x1) / 2, y, (z0 + z1) / 2, 0.012 * (y > 0.5 ? 1 : -1), ry, 0);
  if (solid) cols.push({ t: 'b', x0: Math.min(x0, x1) - 0.12, x1: Math.max(x0, x1) + 0.12, z0: Math.min(z0, z1) - 0.12, z1: Math.max(z0, z1) + 0.12 });
}
function barrel(root, x, z, s = 1) { const g = grp(root, x, 0, z); g.scale.setScalar(s); put(g, lathe([[0, 0], [0.26, 0], [0.33, 0.25], [0.35, 0.45], [0.33, 0.65], [0.26, 0.9], [0, 0.9]], 12), mat(C.wood)); for (const y of [0.14, 0.45, 0.76]) put(g, new THREE.TorusGeometry(y === 0.45 ? 0.352 : 0.305, 0.018, 4, 14), mat(C.iron), 0, y, 0, Math.PI / 2); }
function crate(root, x, z, s = 0.6, ry = 0) { const g = grp(root, x, 0, z, ry); put(g, box(s, s, s), mat(C.wood), 0, s / 2, 0); for (const k of [-1, 1]) { put(g, box(s + 0.04, 0.07, s + 0.04), mat(C.wood2), 0, s / 2 + k * (s / 2 - 0.05), 0); put(g, box(0.07, s, 0.07), mat(C.wood2), k * (s / 2), s / 2, s / 2); put(g, box(0.07, s, 0.07), mat(C.wood2), k * (s / 2), s / 2, -s / 2); } }
function hay(root, x, z, ry = 0) { const g = grp(root, x, 0.45, z, ry); const b = cyl(0.45, 0.45, 0.9, 12), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), w = 1 + 0.03 * Math.sin(a * 9 + p.getY(i) * 7); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } b.computeVertexNormals(); put(g, b, mat(C.hay), 0, 0, 0, 0, 0, Math.PI / 2); for (const s of [-0.22, 0.22]) put(g, new THREE.TorusGeometry(0.46, 0.012, 4, 14), mat(C.wood2), s, 0, 0, 0, Math.PI / 2, 0); }

// ---- the well at the town centre
function well(root) {
  const g = grp(root, TOWN.x, 0, TOWN.z);
  put(g, lump(lathe([[0.72, 0], [0.98, 0], [1.0, 0.72], [0.9, 0.8], [0.74, 0.8], [0.7, 0.3]], 14), 0.03, 6), mat(C.stone));
  put(g, cyl(0.7, 0.7, 0.02, 14), mat('#22384a', '#0a141c'), 0, 0.42, 0);
  for (const s of [1, -1]) put(g, box(0.14, 2.1, 0.14), mat(C.timber), s * 0.92, 1.05, 0);
  put(g, cyl(0.07, 0.07, 1.9, 8), mat(C.wood), 0, 1.72, 0, 0, 0, Math.PI / 2); put(g, cyl(0.12, 0.12, 0.9, 8), mat(C.wood2), 0, 1.72, 0, 0, 0, Math.PI / 2);
  put(g, new THREE.TorusGeometry(0.16, 0.02, 4, 10, Math.PI * 1.5), mat(C.iron), 1.05, 1.72, 0, 0, Math.PI / 2, 0);
  put(g, cyl(0.012, 0.012, 0.7, 4), mat(C.cream), 0.1, 1.33, 0); put(g, lathe([[0, 0], [0.13, 0], [0.16, 0.26], [0.15, 0.27]], 10), mat(C.wood), 0.1, 0.72, 0); put(g, new THREE.TorusGeometry(0.15, 0.012, 4, 10, Math.PI), mat(C.iron), 0.1, 0.98, 0);
  for (const s of [1, -1]) put(g, box(1.35, 0.1, 1.3), mat(C.tile), s * 0.56, 2.4, 0, 0, 0, -s * 0.6); put(g, box(0.16, 0.14, 1.4), mat('#7a3f2e'), 0, 2.78, 0);
}
function noticeBoard(root, x, z, ry) { const g = grp(root, x, 0, z, ry); for (const s of [1, -1]) put(g, box(0.12, 2.0, 0.12), mat(C.timber), s * 0.8, 1.0, 0); put(g, box(1.7, 1.0, 0.07), mat(C.wood), 0, 1.35, 0); for (const s of [1, -1]) put(g, box(1.1, 0.07, 0.4), mat(C.tile), s * 0.46, 2.1, 0, 0, 0, -s * 0.4); for (const [px, py, r] of [[-0.5, 1.45, 0.06], [0.05, 1.3, -0.08], [0.5, 1.5, 0.04], [-0.2, 1.1, 0.1]]) put(g, box(0.3, 0.36, 0.01), mat(C.cream), px, py, 0.045, 0, 0, r); }
export function signpost(root, x, z, ry = 0) { const g = grp(root, x, 0, z, ry); put(g, cyl(0.07, 0.09, 2.3, 7), mat(C.timber), 0, 1.15, 0); for (const [y, r, s] of [[2.0, 0.1, 1], [1.62, -0.25, -1]]) { const a = new THREE.Shape(); a.moveTo(-0.5, -0.13); a.lineTo(0.42, -0.13); a.lineTo(0.62, 0); a.lineTo(0.42, 0.13); a.lineTo(-0.5, 0.13); a.closePath(); const m = put(g, new THREE.ExtrudeGeometry(a, { depth: 0.05, bevelEnabled: false }), mat(C.wood), 0, y, 0.05, 0, r, 0); m.scale.x = s; } put(g, lump(new THREE.DodecahedronGeometry(0.26, 0), 0.15, 7), mat(C.stone2), 0, 0.1, 0).scale.y = 0.6; return g; }

// ---- the carriage and its horse, standing at the south road
function carriage(root, x, z) {
  const g = grp(root, x, 0, z), W = mat('#5a3b28'), W2 = mat('#3e2a1c'), I = mat(C.iron);
  const body = new THREE.Shape(); body.moveTo(-0.72, 0); body.lineTo(0.72, 0); body.lineTo(0.8, 0.55); body.lineTo(0.78, 1.2); body.quadraticCurveTo(0, 1.52, -0.78, 1.2); body.lineTo(-0.8, 0.55); body.closePath(); // sides lean out, roof is arched
  put(g, new THREE.ExtrudeGeometry(body, { depth: 2.3, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }), W, 0, 0.85, -1.15);
  for (const s of [1, -1]) { put(g, box(0.04, 0.5, 0.62), mat(C.glass), s * 0.81, 1.72, 0.45); put(g, box(0.05, 1.05, 0.66), W2, s * 0.8, 1.4, -0.4); put(g, box(0.06, 0.06, 2.36), W2, s * 0.8, 1.42, 0); put(g, new THREE.SphereGeometry(0.035, 6, 5), I, s * 0.84, 1.4, -0.14); }
  put(g, box(1.5, 0.1, 0.7), W2, 0, 1.35, -1.5); put(g, box(1.5, 0.5, 0.08), W2, 0, 1.6, -1.2); put(g, box(1.3, 0.08, 0.45), W2, 0, 0.95, -1.75); // the driver's bench and footboard
  put(g, box(1.2, 0.5, 0.5), mat(C.wood), 0, 1.05, 1.42); for (const s of [-0.35, 0.35]) put(g, box(0.05, 0.52, 0.52), I, s, 1.05, 1.42); // a trunk strapped on behind
  for (const [wz, r] of [[0.85, 0.62], [-1.05, 0.5]]) { put(g, cyl(0.045, 0.045, 1.9, 6), I, 0, r, wz, 0, 0, Math.PI / 2); for (const s of [1, -1]) { const wh = grp(g, s * 0.93, r, wz); put(wh, new THREE.TorusGeometry(r, 0.045, 5, 18), W2, 0, 0, 0, 0, Math.PI / 2); put(wh, cyl(0.1, 0.1, 0.16, 8), I, 0, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 8; i++) put(wh, box(0.03, r * 2 - 0.06, 0.035), W, 0, 0, 0, i * Math.PI / 8, 0, 0); } }
  for (const s of [1, -1]) put(g, cyl(0.035, 0.035, 2.5, 5), W2, s * 0.5, 0.95, -3.0, Math.PI / 2 - 0.06); // shafts
  // the horse, in the shafts, facing north
  const h = grp(g, 0, 0, -3.3), coat = mat('#6b4a32'), dark = mat('#2f221a');
  put(h, lump(new THREE.SphereGeometry(0.5, 14, 10), 0.03, 4), coat, 0, 1.22, 0).scale.set(0.82, 0.86, 1.75);
  put(h, new THREE.SphereGeometry(0.4, 10, 8), coat, 0, 1.3, 0.62).scale.set(0.84, 0.92, 0.9); put(h, new THREE.SphereGeometry(0.38, 10, 8), coat, 0, 1.3, -0.62).scale.set(0.8, 0.95, 0.9);
  put(h, cyl(0.17, 0.26, 0.9, 8), coat, 0, 1.78, -0.98, -0.75); put(h, box(0.05, 0.8, 0.16), dark, 0, 1.92, -0.84, -0.75); // neck and mane
  const head = grp(h, 0, 2.12, -1.3); put(head, cyl(0.1, 0.17, 0.62, 8), coat, 0, -0.12, -0.2, -1.95).scale.x = 0.8; put(head, new THREE.SphereGeometry(0.1, 8, 6), dark, 0, -0.26, -0.46).scale.set(0.9, 0.8, 1); for (const s of [1, -1]) { put(head, new THREE.ConeGeometry(0.045, 0.16, 5), coat, s * 0.08, 0.2, 0.02, -0.2, 0, s * -0.2); put(head, new THREE.SphereGeometry(0.025, 5, 4), mat('#0c0a09'), s * 0.085, 0, -0.16); }
  for (const [lx, lz, f] of [[0.2, -0.62, 1], [-0.2, -0.62, 1], [0.2, 0.62, 0], [-0.2, 0.62, 0]]) { put(h, cyl(0.085, 0.065, 0.5, 6), coat, lx, 0.82, lz, f ? 0.06 : -0.12); put(h, cyl(0.055, 0.05, 0.5, 6), coat, lx, 0.36, lz + (f ? 0 : 0.04)); put(h, cyl(0.075, 0.085, 0.12, 6), dark, lx, 0.06, lz + (f ? 0 : 0.04)); }
  put(h, cyl(0.05, 0.015, 0.75, 5), dark, 0, 1.05, 1.06, 0.45); // tail
  for (const z2 of [-0.5, 0.2]) put(h, new THREE.TorusGeometry(0.44, 0.022, 4, 14), dark, 0, 1.24, z2).scale.set(0.84, 0.9, 1); // harness
  return g;
}

// ---- crops: tilled ridges with plants along them (drawn as instances)
function field(root, x0, z0, x1, z1, kind) {
  const rows = Math.round((x1 - x0) / 1.1), g = grp(root), soil = mat(C.soil);
  put(g, box(x1 - x0 + 0.6, 0.04, z1 - z0 + 0.6), mat('#6b5238'), (x0 + x1) / 2, 0.02, (z0 + z1) / 2);
  const per = Math.floor((z1 - z0) / (kind === 'wheat' ? 0.34 : 0.8)), n = rows * per, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const geo = kind === 'wheat' ? new THREE.ConeGeometry(0.07, 0.9, 4).translate(0, 0.45, 0) : lump(new THREE.IcosahedronGeometry(0.22, 0), 0.25, 9).translate(0, 0.16, 0);
  const inst = new THREE.InstancedMesh(geo, mat(kind === 'wheat' ? C.wheat : C.leaf), n * (kind === 'wheat' ? 2 : 1)); let k = 0;
  for (let r = 0; r < rows; r++) { const x = x0 + 0.55 + r * (x1 - x0 - 1.1) / Math.max(1, rows - 1); put(g, box(0.6, 0.16, z1 - z0), soil, x, 0.08, (z0 + z1) / 2).scale.x = 1; for (let i = 0; i < per; i++) for (let j = 0; j < (kind === 'wheat' ? 2 : 1); j++) { const z = z0 + 0.3 + i * (z1 - z0 - 0.6) / Math.max(1, per - 1), s = 0.8 + 0.4 * Math.abs(Math.sin(r * 7.3 + i * 3.1 + j)); e.set(0.12 * Math.sin(i + r), i * 1.3 + r, 0.12 * Math.cos(i * 2 + j)); q.setFromEuler(e); m.compose(new THREE.Vector3(x + (j ? 0.16 : -0.02) + 0.06 * Math.sin(i * 5.1 + r), 0.14, z), q, new THREE.Vector3(s, s, s)); inst.setMatrixAt(k++, m); } }
  inst.count = k; inst.castShadow = true; root.parent.add(inst); return g;
}

// ---- animals: each is a group whose legs (and head) can move; the game walks them about their pens
function leg(g, m, x, z, len, r) { const p = grp(g, x, len, z); put(p, cyl(r, r * 0.8, len, 6), m, 0, -len / 2, 0); return p; }
export function cowModel(spot = 0) {
  const g = new THREE.Group(), hide = mat(spot % 2 ? '#e9e2d6' : '#7a5236'), patch = mat(spot % 2 ? '#3a2c24' : '#e9e2d6'), dark = mat('#2c221c');
  put(g, lump(new THREE.SphereGeometry(0.5, 14, 10), 0.04, 4), hide, 0, 0.95, 0).scale.set(0.92, 0.84, 1.7);
  for (const [x, y, z, s] of [[0.3, 1.15, 0.2, 0.3], [-0.34, 1.0, -0.35, 0.34], [0.1, 1.28, -0.5, 0.26]]) put(g, new THREE.SphereGeometry(s, 8, 6), patch, x, y, z).scale.set(0.5, 0.6, 1);
  const head = grp(g, 0, 1.12, -0.95); put(head, new THREE.SphereGeometry(0.25, 10, 8), hide, 0, 0, -0.12).scale.set(0.9, 0.95, 1.25); put(head, new THREE.SphereGeometry(0.15, 8, 6), mat('#d9a9a0'), 0, -0.08, -0.4).scale.set(1.1, 0.75, 0.8);
  for (const s of [1, -1]) { put(head, new THREE.ConeGeometry(0.04, 0.2, 5), mat(C.cream), s * 0.17, 0.24, -0.02, 0, 0, -s * 0.5); put(head, new THREE.SphereGeometry(0.08, 6, 5), hide, s * 0.26, 0.1, 0).scale.set(1.3, 0.5, 0.8); put(head, new THREE.SphereGeometry(0.028, 5, 4), dark, s * 0.17, 0.06, -0.3); }
  const legs = [[0.26, -0.6], [-0.26, -0.6], [0.26, 0.6], [-0.26, 0.6]].map(([x, z]) => { const l = leg(g, hide, x, z, 0.62, 0.085); put(l, cyl(0.075, 0.08, 0.1, 6), dark, 0, -0.6, 0); return l; });
  put(g, cyl(0.03, 0.02, 0.7, 5), hide, 0, 0.9, 0.9, 0.25); put(g, new THREE.SphereGeometry(0.06, 6, 5), dark, 0, 0.56, 0.99); put(g, new THREE.SphereGeometry(0.16, 8, 6), mat('#d9a9a0'), 0, 0.56, 0.35).scale.y = 0.7;
  return { g, legs, head, step: 0.5, r: 0.75 };
}
export function sheepModel() {
  const g = new THREE.Group(), wool = mat('#ece6d8'), dark = mat('#3a322c');
  put(g, lump(new THREE.IcosahedronGeometry(0.42, 2), 0.09, 9), wool, 0, 0.62, 0).scale.set(0.95, 0.9, 1.35);
  const head = grp(g, 0, 0.74, -0.58); put(head, new THREE.SphereGeometry(0.16, 8, 6), dark, 0, 0, -0.06).scale.set(0.85, 0.95, 1.25); put(head, lump(new THREE.IcosahedronGeometry(0.15, 1), 0.1, 11), wool, 0, 0.12, 0.06); for (const s of [1, -1]) put(head, new THREE.SphereGeometry(0.06, 6, 4), dark, s * 0.17, 0.02, 0.02).scale.set(1.4, 0.45, 0.8);
  const legs = [[0.17, -0.34], [-0.17, -0.34], [0.17, 0.36], [-0.17, 0.36]].map(([x, z]) => leg(g, dark, x, z, 0.36, 0.05));
  put(g, lump(new THREE.IcosahedronGeometry(0.1, 1), 0.1, 11), wool, 0, 0.66, 0.6);
  return { g, legs, head, step: 0.4, r: 0.5 };
}
export function chickenModel(i = 0) {
  const g = new THREE.Group(), f = mat(['#e8e0d0', '#a8683a', '#5c4636'][i % 3]), red = mat('#c23a2c'), yel = mat('#d9a43a');
  put(g, new THREE.SphereGeometry(0.15, 10, 8), f, 0, 0.27, 0).scale.set(0.85, 0.9, 1.25);
  const tail = new THREE.Shape(); tail.moveTo(0, 0); tail.quadraticCurveTo(0.02, 0.2, 0.16, 0.26); tail.quadraticCurveTo(0.14, 0.1, 0.1, 0); tail.closePath(); for (const r of [-0.35, 0, 0.35]) put(g, new THREE.ShapeGeometry(tail), f, 0, 0.3, 0.14, 0, -Math.PI / 2 + r, 0);
  const head = grp(g, 0, 0.42, -0.14); put(head, new THREE.SphereGeometry(0.075, 8, 6), f, 0, 0.05, -0.02); put(head, new THREE.ConeGeometry(0.025, 0.07, 4), yel, 0, 0.04, -0.11, -Math.PI / 2); for (let k = 0; k < 3; k++) put(head, new THREE.SphereGeometry(0.028, 5, 4), red, 0, 0.13 - k * 0.012, -0.05 + k * 0.035); put(head, new THREE.SphereGeometry(0.022, 5, 4), red, 0, -0.02, -0.08).scale.y = 1.5;
  const legs = [0.05, -0.05].map(x => { const l = leg(g, yel, x, 0, 0.16, 0.012); put(l, new THREE.ConeGeometry(0.035, 0.012, 3), yel, 0, -0.16, -0.02); return l; });
  return { g, legs, head, step: 0.9, r: 0.2, peck: true };
}

// Bake every still mesh under `root` into one mesh per material, so the whole town costs a few dozen draws.
function bake(root, scene) {
  root.updateMatrixWorld(true); const by = new Map();
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); if (o.matrixWorld.determinant() < 0) { const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 9) for (const a of [p, n]) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } } (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); });
  const out = new THREE.Group(); for (const [m, list] of by) { const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = mesh.receiveShadow = true; out.add(mesh); } scene.add(out); return out;
}

export function buildTown(scene, cols) {
  const root = new THREE.Group(), stage = new THREE.Group(); stage.add(root); // instanced crops are added beside root
  const rect = (x0, x1, z0, z1) => cols.push({ t: 'b', x0, x1, z0, z1 }), circle = (x, z, r) => cols.push({ t: 'c', x, z, r }), T = TOWN;
  // ---- ground: grass, with the roads worn into it
  const gg = new THREE.PlaneGeometry(150, 130, 60, 52).rotateX(-Math.PI / 2), gp = gg.attributes.position, gc = new Float32Array(gp.count * 3), c1 = new THREE.Color('#6f9a4a'), c2 = new THREE.Color('#5d8a40'), c3 = new THREE.Color('#84a655'), cc = new THREE.Color();
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i), n = 0.5 + 0.5 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 + x * 0.11); cc.copy(c1).lerp(n > 0.5 ? c3 : c2, Math.abs(n - 0.5) * 1.6); gc[i * 3] = cc.r; gc[i * 3 + 1] = cc.g; gc[i * 3 + 2] = cc.b; }
  gg.setAttribute('color', new THREE.BufferAttribute(gc, 3)); const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.position.set(T.x, -0.01, T.z); ground.receiveShadow = true; scene.add(ground);
  const road = (x0, z0, x1, z1, w) => { const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, len, 4, Math.ceil(len / 1.5)).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + 0.1 * Math.sin(p.getZ(i) * 1.3 + x0)) + 0.12 * Math.sin(p.getZ(i) * 0.7)); put(root, g, mat(C.dirt), (x0 + x1) / 2, 0.012, (z0 + z1) / 2, 0, Math.atan2(x1 - x0, z1 - z0), 0); };
  road(0, 149, 0, 94, 3.4); road(-27, 120, 27, 120, 3.0); road(-11, 120, -11, 128.5, 1.6); road(13, 120, 13, 126.5, 1.8); road(-22, 120, -22, 104, 1.6); road(19.5, 120, 19.5, 115.5, 1.5);
  put(root, lump(new THREE.CircleGeometry(4.3, 20), 0.04, 2), mat(C.dirt), T.x, 0.014, T.z, -Math.PI / 2);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 2 + (i % 7) * 3.1, x = Math.sin(a) * r * 2.2, z = T.z + Math.cos(a * 1.3) * 22; put(root, lump(new THREE.DodecahedronGeometry(0.1 + 0.07 * Math.abs(Math.sin(i * 3)), 0), 0.2, 8), mat(i % 2 ? C.stone : C.stone2), Math.max(-30, Math.min(30, x)), 0.03, z).scale.y = 0.5; }
  // ---- buildings
  house(root, { x: -9.5, z: 112.5, w: 9, d: 6.4, h: 2.7, upper: 1.9, roof: C.tile, rise: 2.3, door: 1.6, wins: [[-2.6], [-0.6], [-2.8, 'u'], [0, 'u'], [2.8, 'u'], [0, 'e']], chimney: -1 }); rect(-14.2, -4.8, 109.1, 115.9); // the inn
  sign(root, -6.0, 3.4, 115.75, mugIcon); put(root, box(4.4, 0.14, 1.5), mat(C.wood2), -11.6, 0.3, 116.6); for (const s of [-2.05, 2.05]) put(root, box(0.14, 2.3, 0.14), mat(C.timber), -11.6 + s, 1.45, 117.2); put(root, box(4.6, 0.12, 1.7), mat(C.tile), -11.6, 2.62, 116.7, 0.16); rect(-13.8, -9.4, 115.9, 117.3); // its porch
  house(root, { x: 9.5, z: 113, w: 7, d: 5.6, roof: C.slate, rise: 1.6, door: -1.6, wins: [[1.3], [0, 'w']], chimney: 1, shutter: '#7a4a3a' }); rect(5.9, 13.1, 110.1, 115.9); // the general store
  sign(root, 6.2, 3.0, 115.85, sackIcon); const aw = put(root, box(3.2, 0.06, 1.5), mat(C.cloth), 10.9, 2.35, 116.5, 0.32); for (let i = 0; i < 4; i++) put(aw, box(0.4, 0.01, 1.5), mat(C.cream), -1.2 + i * 0.8, 0.035, 0); for (const s of [-1.5, 1.5]) put(root, cyl(0.04, 0.04, 2.1, 5), mat(C.timber), 10.9 + s, 1.05, 117.15);
  barrel(root, 13.6, 116.6); barrel(root, 14.3, 116.1, 0.85); crate(root, 5.2, 116.5, 0.7, 0.2);  circle(13.9, 116.4, 0.7); circle(5.2, 116.5, 0.55);
  house(root, { x: -12.5, z: 129.5, w: 6.6, d: 5.2, roof: C.thatch, rise: 1.9, door: 1.4, wins: [[-1.4], [0, 'e']], chimney: -1 }); rect(-15.9, -9.1, 126.8, 132.2); // the farmhouse
  house(root, { x: 13, z: 130, w: 8.4, d: 6.2, h: 3.4, roof: C.tile, rise: 2.4, wall: '#8c4a3a', door: 0, wins: [], chimney: 0 }); rect(8.7, 17.3, 126.8, 133.2); // the barn
  put(root, box(2.6, 2.7, 0.1), mat(C.wood2), 13, 1.8, 133.14); put(root, box(0.06, 2.7, 0.04), mat('#3a2a1c'), 13, 1.8, 133.2); for (const s of [-0.65, 0.65]) { put(root, box(0.1, 2.75, 0.04), mat(C.cream), 13 + s, 1.8, 133.2, 0, 0, s > 0 ? 0.42 : -0.42); for (const y of [0.6, 3.0]) put(root, box(1.2, 0.1, 0.04), mat(C.cream), 13 + s, y, 133.2); } put(root, box(1.0, 0.8, 0.1), mat('#2a1f18'), 13, 4.6, 133.14); // great doors, braced, and a loft hatch
  hay(root, 18.2, 133.4, 0.3); hay(root, 18.4, 134.5, 1.2); hay(root, 7.8, 133.6, 1.6); circle(18.3, 134, 0.9); circle(7.8, 133.6, 0.6);
  house(root, { x: 9, z: 142, w: 5.6, d: 4.6, h: 2.4, roof: C.thatch, rise: 1.6, door: -1.0, wins: [[1.1]], chimney: 1, shutter: '#5a5f7a' }); rect(6.1, 11.9, 139.6, 144.4); // a cottage
  well(root); circle(T.x, T.z, 1.15); noticeBoard(root, -3.4, 117.4, 0.5); circle(-3.4, 117.4, 0.7);
  carriage(root, 1.9, 144.6); rect(0.9, 2.9, 140.3, 146.2);
  signpost(root, 2.3, 97.6, 0.3); circle(2.3, 97.6, 0.3);
  // ---- fields and pens
  field(root, -30, 123, -19, 139, 'wheat'); fence(root, cols, -30.6, 122.4, -18.4, 122.4); fence(root, cols, -30.6, 139.6, -18.4, 139.6); fence(root, cols, -30.6, 122.4, -30.6, 139.6); fence(root, cols, -18.4, 122.4, -18.4, 128); fence(root, cols, -18.4, 131, -18.4, 139.6);
  field(root, -16, 135.5, -7, 146, 'greens'); fence(root, cols, -16.6, 135, -6.4, 135); fence(root, cols, -16.6, 146.6, -6.4, 146.6); fence(root, cols, -16.6, 135, -16.6, 146.6); fence(root, cols, -6.4, 135, -6.4, 139); fence(root, cols, -6.4, 142, -6.4, 146.6);
  const pens = [{ x0: 20.5, x1: 30.5, z0: 123, z1: 131.5 }, { x0: 20.5, x1: 30.5, z0: 134, z1: 143 }];
  for (const p of pens) { fence(root, cols, p.x0, p.z0, p.x1, p.z0); fence(root, cols, p.x0, p.z1, p.x1, p.z1); fence(root, cols, p.x1, p.z0, p.x1, p.z1); fence(root, cols, p.x0, p.z0, p.x0, (p.z0 + p.z1) / 2 - 0.9); fence(root, cols, p.x0, (p.z0 + p.z1) / 2 + 0.9, p.x0, p.z1); put(root, box(0.08, 0.9, 1.7), mat(C.wood), p.x0, 0.6, (p.z0 + p.z1) / 2); cols.push({ t: 'b', x0: p.x0 - 0.1, x1: p.x0 + 0.1, z0: (p.z0 + p.z1) / 2 - 0.9, z1: (p.z0 + p.z1) / 2 + 0.9 }); put(root, lathe([[0, 0], [0.5, 0], [0.56, 0.3], [0.5, 0.32], [0.46, 0.08], [0, 0.08]], 4), mat(C.wood2), p.x1 - 1.2, 0, p.z0 + 1.2, 0, Math.PI / 4).scale.z = 2; } // gates and troughs
  // ---- the edge of town: a hedge-and-tree line, with gaps where the north and south roads run out
  for (const [x0, z0, x1, z1] of [[T.x0, T.z0, -2.6, T.z0], [2.6, T.z0, T.x1, T.z0], [T.x0, T.z1, -2.6, T.z1], [2.6, T.z1, T.x1, T.z1], [T.x0, T.z0, T.x0, T.z1], [T.x1, T.z0, T.x1, T.z1]]) fence(root, cols, x0, z0, x1, z1);
  rect(-2.6, 2.6, T.z1 - 0.1, T.z1 + 0.4); rect(-2.6, 2.6, T.z0 - 0.4, T.z0 + 0.1); // the roads go on, but not yet
  for (let i = 0; i < 26; i++) { const side = i % 4, t = (i * 0.37 + 0.11) % 1, x = side < 2 ? T.x0 - 2.5 + t * (T.x1 - T.x0 + 5) : side === 2 ? T.x0 - 2.4 - (i % 3) : T.x1 + 2.4 + (i % 3), z = side === 0 ? T.z0 - 2.2 - (i % 3) * 1.4 : side === 1 ? T.z1 + 2.4 + (i % 3) : T.z0 + t * (T.z1 - T.z0); if (Math.abs(x) < 4 && side < 2) continue; const tr = treeModel(i * 1.3).g; tr.position.set(x, 0, z); tr.scale.setScalar(1.1 + 0.3 * Math.sin(i * 2.1)); root.add(tr); }
  for (let i = 0; i < 5; i++) { const tr = treeModel(i * 2.7 + 1).g; tr.position.set([-26, 26, -3.4, 5.5, 28][i], 0, [143.5, 104, 127.4, 124.5, 118][i]); root.add(tr); circle(tr.position.x, tr.position.z, 0.4); }
  const stones = (x0, z0, x1, z1, gap) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 0.8); for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; if (gap && x > gap[0] && x < gap[1]) continue; const s = 0.5 + 0.3 * Math.abs(Math.sin(i * 2.7 + x)); put(root, lump(new THREE.DodecahedronGeometry(s, 1), 0.22, 6), mat(i % 3 ? C.stone : C.stone2), x + 0.2 * Math.sin(i * 5.3), s * 0.55, z + 0.2 * Math.cos(i * 3.1), i, i * 1.3, 0).scale.y = 0.85 + 0.3 * Math.sin(i * 1.7); } };
  stones(-33.6, 103.6, -15.2, 103.6, [-23.2, -20.0]); stones(-15.2, 103.6, -15.2, 94.4);
  rect(-34, -23.1, 103.0, 104.2); rect(-20.1, -14.6, 103.0, 104.2); rect(-15.8, -14.6, 94, 104.2);
  // the hen run, against the farmhouse: a hutch at the west end, fenced on three sides; the east side is drawn later (broken or mended)
  fence(root, cols, -8.6, 131.0, -4.4, 131.0); fence(root, cols, -8.6, 134.3, -4.4, 134.3); fence(root, cols, -8.6, 131.0, -8.6, 134.3);
  { const h = grp(root, -7.75, 0, 132.65); put(h, box(1.3, 0.75, 1.1), mat(C.wood), 0, 0.7, 0); for (const y of [0.45, 0.7, 0.95]) put(h, box(1.34, 0.04, 1.14), mat(C.wood2), 0, y, 0); for (const s of [1, -1]) for (const q of [1, -1]) put(h, box(0.08, 1.1, 0.08), mat(C.timber), s * 0.6, 0.55, q * 0.5); put(h, box(1.6, 0.08, 1.4), mat(C.thatch), 0, 1.2, 0, 0.18); put(h, box(0.32, 0.36, 0.04), mat('#2a1f18'), 0.3, 0.55, 0.57); put(h, box(0.3, 0.04, 0.9), mat(C.wood2), 0.3, 0.2, 0.95, 0.42); for (let i = 0; i < 4; i++) put(h, box(0.3, 0.03, 0.03), mat(C.timber), 0.3, 0.12 + i * 0.1, 0.62 + i * 0.22, 0.42); } // hutch, with its ramp
  rect(-8.4, -7.1, 132.1, 133.2);
  const baked = bake(stage, scene); for (const o of [...stage.children]) if (o.isInstancedMesh) scene.add(o);
  return {
    ground, baked, pens,
    // where the working things, the townspeople and the animals go
    trees: [[-27, 110], [-24.6, 107.4], [-27.6, 104.6], [-24, 113]], rocks: [[-20.4, 99.6], [-23, 98.2], [-18, 97.6]], pond: [24.5, 110.5],
    table: [11.2, 118.3], gap: [-21.6, 103.6], chest: [9.8, 125.4], pool: [-30.2, 145.3], key: [-26.6, 134.2], hens: { x0: -7.2, x1: -4.9, z0: 131.5, z1: 133.9 }, fisherBank: [21.6, 112.4], shelf: [-12.8, 116.55],
    people: { greeter: [1.9, 122.2, -2.4], farmer: [-17.2, 129.6, 1.2], fisher: [20.4, 113.6, 0.9], innkeeper: [-4.6, 118.4, -0.5], miner: [-18.4, 105.6, -0.7], shopkeeper: [8.2, 117.3, 0] },
    inn: [-7.9, 116.3], north: [0.4, 97.2],
  };
}


// ---------- things that change as the town is helped, and the first animal to fight
// Built apart from the baked town so that they can be shown, hidden, opened or broken.
export function buildQuestProps(scene, cols) {
  const g = new THREE.Group(); scene.add(g);
  // the hen run's east side: rails down and a post leaning, feathers strewn; or mended
  const broken = grp(g, -4.4, 0, 132.65), mended = grp(g, -4.4, 0, 132.65);
  for (const z of [-1.65, 1.65]) put(broken, cyl(0.06, 0.075, 1.05, 6), mat(C.wood2), 0, 0.52, z);
  put(broken, cyl(0.06, 0.075, 1.05, 6), mat(C.wood2), 0.15, 0.45, 0.1, 0.2, 0, -0.55);
  put(broken, box(0.07, 0.09, 1.7), mat(C.wood), 0.5, 0.05, -0.5, 0, 0.5, 0); put(broken, box(0.07, 0.09, 1.6), mat(C.wood), 0.85, 0.05, 0.7, 0, -0.3, 0.1); put(broken, box(0.07, 0.09, 1.65), mat(C.wood), 0.05, 0.32, 0.95, -0.28, 0, 0.2);
  for (let i = 0; i < 16; i++) { const f = put(broken, new THREE.PlaneGeometry(0.12, 0.05), mat(i % 3 ? '#efe9dc' : '#a8683a'), 0.6 + Math.sin(i * 2.1) * 1.4 + i * 0.12, 0.02 + (i % 4) * 0.004, Math.cos(i * 1.7) * 1.3, -Math.PI / 2, 0, i * 0.9); f.scale.x = 0.8 + 0.4 * Math.sin(i); } // feathers, out across the grass
  for (let i = 0; i <= 2; i++) put(mended, cyl(0.06, 0.075, 1.05, 6), mat(C.wood2), 0, 0.52, -1.65 + i * 1.65); for (const y of [0.42, 0.82]) put(mended, box(0.07, 0.09, 3.3), mat('#9a7650'), 0, y, 0); // new wood is paler
  cols.push({ t: 'b', x0: -4.55, x1: -4.25, z0: 131.0, z1: 134.3 });
  // the fisher's basket, knocked over, with bones and paw prints going off into the reeds; or set straight and full
  const tipped = grp(g, 21.9, 0, 114.6), full = grp(g, 21.9, 0, 114.6), wick = mat('#9a7a48'), wick2 = mat('#7a5a32'), basket = () => { const b = new THREE.Group(); put(b, lathe([[0, 0], [0.22, 0], [0.27, 0.12], [0.3, 0.34], [0.32, 0.38]], 14), wick); for (const y of [0.08, 0.2, 0.32]) put(b, new THREE.TorusGeometry(0.27 + y * 0.12, 0.012, 4, 16), wick2, 0, y, 0, Math.PI / 2); put(b, new THREE.TorusGeometry(0.32, 0.024, 5, 16), wick2, 0, 0.38, 0, Math.PI / 2); return b; };
  const tb = basket(); tb.rotation.z = Math.PI / 2 - 0.15; tb.position.set(0.1, 0.3, 0); tipped.add(tb);
  const bone = new THREE.Group(); put(bone, cyl(0.008, 0.008, 0.34, 4), mat('#e8e0cc'), 0, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 7; i++) for (const s of [1, -1]) put(bone, cyl(0.004, 0.004, 0.08, 3), mat('#e8e0cc'), -0.12 + i * 0.035, 0, s * 0.035, s * 0.6, 0, 0); put(bone, new THREE.ConeGeometry(0.035, 0.07, 4), mat('#e8e0cc'), 0.2, 0, 0, 0, 0, -Math.PI / 2);
  for (const [x, z, r] of [[0.7, -0.8, 0.4], [1.3, -1.6, 2.1], [0.1, -1.3, 1.2]]) { const b = bone.clone(); b.position.set(x, 0.03, z); b.rotation.y = r; tipped.add(b); } // fish skeletons
  for (let i = 0; i < 14; i++) { const u = i / 13, x = 1.2 + u * 4.6, z = -1.4 - u * 3.4 + 0.15 * (i % 2 ? 1 : -1); for (let k = 0; k < 4; k++) put(tipped, new THREE.CircleGeometry(k ? 0.03 : 0.05, 6), mat('#3e3024'), x + (k ? Math.cos(k * 2.1) * 0.06 : 0), 0.015, z + (k ? -0.06 + Math.sin(k * 2.1) * 0.02 : 0), -Math.PI / 2); } // paw prints toward the reeds
  const fb = basket(); fb.position.x = 0.1; full.add(fb); for (let i = 0; i < 4; i++) { const f = grp(full, 0.1 + Math.cos(i * 1.6) * 0.1, 0.4, Math.sin(i * 1.6) * 0.1); put(f, new THREE.SphereGeometry(0.05, 6, 5), mat('#8fa3a8'), 0, 0, 0).scale.set(0.6, 2.2, 1); f.rotation.set(0.3 * Math.sin(i), 0, 0.5 * Math.cos(i * 2)); }
  // the inn: smoke from the chimney, light in the windows, a fish rack by the porch
  const lit = new THREE.Group(); g.add(lit); const glow = new THREE.MeshBasicMaterial({ color: '#ffb75a', transparent: true, opacity: 0.75 });
  for (const [x, y, z] of [[-12.1, 1.96, 115.8], [-10.1, 1.96, 115.8], [-12.3, 4.14, 116.05], [-9.5, 4.14, 116.05], [-6.7, 4.14, 116.05]]) put(lit, new THREE.PlaneGeometry(0.62, 0.72), glow, x, y, z);
  put(lit, new THREE.PlaneGeometry(0.62, 0.72), glow, -4.95, 1.96, 112.5, 0, Math.PI / 2, 0);
  const rack = grp(lit, -15.3, 0, 116.6); for (const s of [1, -1]) { put(rack, box(0.07, 1.6, 0.07), mat(C.timber), s * 0.7, 0.75, 0.25, -0.3, 0, 0); put(rack, box(0.07, 1.6, 0.07), mat(C.timber), s * 0.7, 0.75, -0.25, 0.3, 0, 0); } put(rack, cyl(0.03, 0.03, 1.6, 5), mat(C.wood2), 0, 1.45, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) { const f = grp(rack, -0.55 + i * 0.27, 1.22, 0); put(f, cyl(0.004, 0.004, 0.2, 3), mat(C.cream), 0, 0.12, 0); put(f, new THREE.SphereGeometry(0.06, 7, 5), mat('#b8793f'), 0, -0.05, 0).scale.set(0.5, 2.3, 1); }
  cols.push({ t: 'c', x: -15.3, z: 116.6, r: 0.55 });
  const smoke = []; const smat = new THREE.MeshLambertMaterial({ color: '#d8d4cc', transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < 7; i++) { const m = put(lit, new THREE.IcosahedronGeometry(0.3, 1), smat.clone(), -13.1, 7, 110.9); smoke.push(m); }
  return {
    // eff: how far the odd jobs have got (-1 not begun; the stage index; 99 done)
    set(eff) { broken.visible = eff < 1; mended.visible = !broken.visible; tipped.visible = eff < 3; full.visible = !tipped.visible; lit.visible = eff >= 4; },
    tick(t) { if (!lit.visible) return; smoke.forEach((m, i) => { const u = (t * 0.16 + i / smoke.length) % 1; m.position.set(-13.1 + u * 1.6 + 0.2 * Math.sin(t + i), 7 + u * 4.2, 110.9 - u * 0.8); m.scale.setScalar(0.5 + u * 1.8); m.material.opacity = 0.5 * (1 - u); }); },
  };
}
// A heap of fallen rock, cracked: broken with a pickaxe.
export function boulderModel(seed = 0) {
  const g = new THREE.Group(), whole = new THREE.Group(), rubble = new THREE.Group(); g.add(whole, rubble);
  put(whole, lump(new THREE.DodecahedronGeometry(0.72, 1), 0.2, 5), mat(C.stone2), 0, 0.55, 0, seed, seed * 2, 0).scale.set(1, 0.85, 0.9);
  put(whole, lump(new THREE.DodecahedronGeometry(0.42, 1), 0.2, 6), mat(C.stone), 0.5, 0.3, 0.35, seed * 3, 0, 1);
  for (let i = 0; i < 3; i++) put(whole, box(0.03, 0.5, 0.03), mat('#3c3936'), Math.cos(i * 2.1 + seed) * 0.4, 0.8, Math.sin(i * 2.1 + seed) * 0.4, 0.4 * Math.sin(i), i, 0.6 * Math.cos(i)); // cracks
  for (let i = 0; i < 7; i++) put(rubble, lump(new THREE.DodecahedronGeometry(0.14 + 0.06 * Math.sin(i * 3), 0), 0.2, 8), mat(i % 2 ? C.stone : C.stone2), Math.cos(i * 2.4) * 0.6, 0.08, Math.sin(i * 2.4) * 0.5, i, i, 0);
  rubble.visible = false; return { g, whole, rubble };
}
// A chest with iron bands; the lid swings up from the back.
export function chestModel() {
  const g = new THREE.Group(), W = mat('#6a4a2c'), I = mat(C.iron), lid = grp(g, 0, 0.5, -0.3);
  put(g, box(0.9, 0.5, 0.6), W, 0, 0.25, 0); for (const x of [-0.3, 0.3]) put(g, box(0.07, 0.52, 0.62), I, x, 0.25, 0);
  const half = new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2); put(lid, half, W, 0, 0, 0.3); for (const x of [-0.3, 0.3]) put(lid, new THREE.CylinderGeometry(0.31, 0.31, 0.07, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), I, x, 0, 0.3);
  put(g, box(0.16, 0.2, 0.04), I, 0, 0.42, 0.31); put(g, new THREE.TorusGeometry(0.035, 0.012, 4, 8), I, 0, 0.33, 0.34);
  return { g, lid };
}
// The fox: a lean body, a long brush of a tail, legs that bend at the knee. Every part is a joint the game can pose.
export function foxModel() {
  const coat = new THREE.MeshLambertMaterial({ color: '#c4622d' }), white = new THREE.MeshLambertMaterial({ color: '#efe8da' }), dark = new THREE.MeshLambertMaterial({ color: '#2b211c' }), mats = [coat, white, dark];
  const root = new THREE.Group(), body = grp(root, 0, 0.5, 0), J = { body };
  put(body, lump(new THREE.SphereGeometry(0.2, 14, 10), 0.03, 6), coat, 0, 0, 0).scale.set(1, 0.95, 2.1);
  put(body, new THREE.SphereGeometry(0.17, 12, 8), white, 0, -0.05, -0.28).scale.set(0.95, 1, 1.05); // chest
  const neck = grp(body, 0, 0.06, -0.38); put(neck, cyl(0.1, 0.14, 0.26, 8), coat, 0, 0.1, -0.06, -0.7);
  const head = J.head = grp(neck, 0, 0.2, -0.13); put(head, new THREE.SphereGeometry(0.13, 12, 9), coat, 0, 0, 0).scale.set(1.05, 0.9, 1);
  for (const s of [1, -1]) put(head, new THREE.SphereGeometry(0.07, 8, 6), white, s * 0.07, -0.05, -0.04).scale.set(0.8, 0.8, 1.2); // cheeks
  put(head, new THREE.ConeGeometry(0.07, 0.24, 8).rotateX(-Math.PI / 2), coat, 0, -0.02, -0.2).scale.y = 0.75;
  put(head, new THREE.SphereGeometry(0.022, 6, 5), dark, 0, 0, -0.32);
  const jaw = J.jaw = grp(head, 0, -0.05, -0.05); put(jaw, new THREE.ConeGeometry(0.05, 0.22, 6).rotateX(-Math.PI / 2), white, 0, -0.01, -0.14).scale.y = 0.5;
  for (const s of [1, -1]) { const ear = J['ear' + (s > 0 ? 'R' : 'L')] = grp(head, s * 0.075, 0.08, 0.02); put(ear, new THREE.ConeGeometry(0.055, 0.17, 4), coat, 0, 0.08, 0).scale.z = 0.45; put(ear, new THREE.ConeGeometry(0.03, 0.08, 4), dark, 0, 0.14, 0.004).scale.z = 0.45; put(head, new THREE.SphereGeometry(0.018, 6, 5), dark, s * 0.06, 0.035, -0.1); }
  J.legs = [[0.1, -0.3, 1], [-0.1, -0.3, 1], [0.1, 0.3, 0], [-0.1, 0.3, 0]].map(([x, z, front]) => { const hip = grp(body, x, front ? -0.08 : 0, z); put(hip, cyl(0.055, 0.04, 0.24, 6), coat, 0, -0.12, 0); const knee = grp(hip, 0, -0.24, 0); put(knee, cyl(0.032, 0.026, 0.22, 6), dark, 0, -0.11, 0); put(knee, new THREE.SphereGeometry(0.035, 6, 4), dark, 0, -0.22, -0.02).scale.set(1, 0.6, 1.4); return { hip, knee, front }; });
  J.tail = []; let parent = grp(body, 0, 0.06, 0.4); for (let i = 0; i < 4; i++) { const seg = grp(parent, 0, 0, i ? 0.15 : 0); put(seg, new THREE.SphereGeometry(0.1 - (i === 3 ? 0.03 : 0) + (i === 1 || i === 2 ? 0.02 : 0), 8, 6), i === 3 ? white : coat, 0, 0, 0.08).scale.set(0.95, 0.95, 1.5); J.tail.push(seg); parent = seg; }
  root.scale.setScalar(1.3);
  return { root, mats, J };
}
// Pose the fox. s: { move: 0..1, ph: stride, crouch, lunge, jaw, ears, lash, hurt, dead, t }
export function poseFox(f, s) {
  const J = f.J, mv = s.move || 0, ph = s.ph || 0, c = s.crouch || 0, l = s.lunge || 0, d = s.dead || 0;
  J.body.position.y = 0.5 - 0.17 * c - 0.06 * l + 0.03 * Math.abs(Math.sin(ph)) * mv - 0.3 * d;
  J.body.rotation.x = 0.16 * c - 0.1 * l + 0.04 * Math.sin(ph * 2) * mv; J.body.rotation.z = d * 1.45;
  J.head.rotation.x = -0.35 * c + 0.25 * l + (s.hurt || 0) * -0.5 + 0.2 * d; J.head.rotation.y = 0.5 * Math.sin(s.t * 18) * (s.shake || 0);
  J.jaw.rotation.x = (s.jaw || 0) * 0.65; J.earL.rotation.x = J.earR.rotation.x = (s.ears || 0) * 1.0; J.earL.rotation.z = (s.ears || 0) * 0.4; J.earR.rotation.z = -(s.ears || 0) * 0.4;
  for (const g of J.legs) { const sw = Math.sin(ph + (g.front ? 0 : Math.PI) + (g.hip.position.x > 0 ? 0.6 : 0)) * 0.7 * mv; g.hip.rotation.x = sw + (g.front ? -0.9 * l + 0.25 * c : 0.9 * l - 0.55 * c) + d * 0.4; g.knee.rotation.x = Math.max(0, -sw) * 0.9 * mv + (g.front ? 0.9 * c : 1.1 * c) + 0.3 * l; }
  J.tail.forEach((g, i) => { g.rotation.x = (i ? 0.12 : -0.35 - 0.5 * c + 0.3 * l + 0.3 * d) + 0.04 * Math.sin(s.t * 3 + i); g.rotation.y = (s.lash || 0) * 0.35 * Math.sin(s.t * 13 - i * 0.9) + 0.05 * Math.sin(s.t * 1.4 + i); });
}
