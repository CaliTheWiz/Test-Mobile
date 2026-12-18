// Area 1: a small farm town outside the city. Everything here is still, and is baked down to a few meshes when built.
// It stands well south of the old test yard, in the same world. Names are placeholders.
import * as THREE from 'three';
import { grassMat, puddles } from './wind.js';
import { buildCity } from './city.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { treeModel, tableModel, shelfModel } from './stations.js';

export const TOWN = { x: 0, z: 120, x0: -62, x1: 62, z0: 84, z1: 172 };
export const TOWN_SPAWN = { x: -1.6, z: 149.5 };
export const inTown = z => true; // the old test yard is retired: the whole world is day country now

const mats = {};
const STUFF = {}; // what each colour is made of (surf.js); filled in below, once the colours are named
const mat = (c, e) => mats[c + (e || '')] ||= (() => { const m = new THREE.MeshLambertMaterial({ color: c, emissive: e || '#000000', side: THREE.DoubleSide }); if (!e && STUFF[c]) m.defines = { SURF: STUFF[c] }; return m; })();
const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const grp = (parent, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s);
const lathe = (pts, seg = 12) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const lump = (geo, amp, f = 9) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + amp * Math.sin(x * f + y * f * 0.7) * Math.cos(z * f * 1.3 + y); p.setXYZ(i, x * w, y * w, z * w); } geo.computeVertexNormals(); return geo; };

const C = { plaster: '#d9cdb4', plaster2: '#cfc0a2', timber: '#4f3826', stone: '#8a857d', stone2: '#77726b', thatch: '#b79a55', tile: '#8a4a36', slate: '#5f6672', door: '#5c3d24', glass: '#33434f', wood: '#7a5a3a', wood2: '#65482e', dirt: '#8f7754', soil: '#5c4630', leaf: '#5f8f3e', wheat: '#d4b85a', hay: '#cdb267', red: '#8c3b2c', iron: '#44474c', cloth: '#b9483a', cream: '#ece4d2' };
for (const [k, v] of Object.entries({ plaster: 2, plaster2: 2, cream: 2, stone: 1, stone2: 1, timber: 3, door: 3, wood: 3, wood2: 3, thatch: 5, hay: 5, tile: 4, slate: 4, red: 4, dirt: 6, soil: 6 })) STUFF[C[k]] = v;
for (const c of ['#8f8a80', '#7d786f', '#a39d92', '#c9c4b6', '#8f897c', '#9a958b', '#b9ad98', '#c9c2b2']) STUFF[c] = 1; // the stone of the walls, the pass and the city
for (const c of ['#5a4230', '#4e3a2a', '#5a3c24', '#4a3422', '#9a7650', '#9a7a48']) STUFF[c] = 3; STUFF['#525863'] = 4; STUFF['#4c7a3a'] = STUFF['#3f6a32'] = 9; for (const c of ['#4f8a3e', '#5c9a48', '#44783a']) STUFF[c] = 9; STUFF['#8d887e'] = 8; for (const c of ['#a39d93', '#8a857d', '#9a958c', '#b9ad99']) STUFF[c] = 10; STUFF['#e8e0cc'] = STUFF['#ece6d8'] = STUFF['#f4eee0'] = 2;

// ---- a house: stone footing, plastered walls in a timber frame, a pitched roof with a gable, door, shuttered windows, chimney.
// The door is in the south wall (towards the camera). Returns the group; o.x/o.z is its centre.
// The house is made in parts, so that each can be seen through on its own: the four walls, the frame (footing and
// corner posts, always solid), and the top (roof, gables, any upper storey, chimney). The walls are real walls round a real room.
function house(o) {
  const { x, z, w, d, h = 2.6, roof = C.thatch, rise = 1.7, wall = C.plaster, door = 0, wins = [], chimney = 1, upper = 0 } = o;
  const P = {}; for (const k of ['n', 's', 'e', 'w', 'frame', 'top', ...(upper ? ['un', 'us', 'ue', 'uw'] : [])]) { P[k] = new THREE.Group(); P[k].position.set(x, 0, z); }
  const T = mat(C.timber), W = mat(wall), top = 0.45 + h + upper, S = mat(C.stone), wy = 0.5 + (h - 0.05) / 2, wh = h - 0.05;
  const rnd = k => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); }; // chance, but the same every time for a house that stands where this one does
  // footing: a ring of stone, open at the doorway
  put(P.frame, lump(box(w + 0.16, 0.5, 0.4), 0.012, 3), S, 0, 0.25, -d / 2 + 0.12); for (const s of [1, -1]) put(P.frame, lump(box(0.4, 0.5, d + 0.16), 0.012, 3), S, s * (w / 2 - 0.12), 0.25, 0);
  for (const [x0, x1] of [[-w / 2 - 0.08, door - 0.5], [door + 0.5, w / 2 + 0.08]]) put(P.frame, lump(box(x1 - x0, 0.5, 0.4), 0.012, 3), S, (x0 + x1) / 2, 0.25, d / 2 - 0.12);
  for (const sx of [1, -1]) for (const sz of [1, -1]) put(P.frame, box(0.2, h, 0.2), T, sx * (w / 2 - 0.02), 0.45 + h / 2, sz * (d / 2 - 0.02)); // corner posts
  // walls
  put(P.n, box(w, wh, 0.3), W, 0, wy, -d / 2 + 0.15); put(P.e, box(0.3, wh, d - 0.6), W, w / 2 - 0.15, wy, 0); put(P.w, box(0.3, wh, d - 0.6), W, -w / 2 + 0.15, wy, 0);
  for (const [x0, x1] of [[-w / 2, door - 0.56], [door + 0.56, w / 2]]) put(P.s, box(x1 - x0, wh, 0.3), W, (x0 + x1) / 2, wy, d / 2 - 0.15); put(P.s, box(1.12, 0.45 + h - 2.16, 0.3), W, door, (0.45 + h + 2.16) / 2, d / 2 - 0.15); // the doorway is open
  for (const [k, sz] of [['s', 1], ['n', -1]]) { put(P[k], box(w + 0.1, 0.18, 0.12), T, 0, 0.45 + h - 0.09, sz * (d / 2 + 0.02)); if (sz < 0) put(P[k], box(w + 0.1, 0.14, 0.1), T, 0, 0.45 + h * 0.5, sz * (d / 2 + 0.02)); else for (const [x0, x1] of [[-w / 2 - 0.05, door - 0.53], [door + 0.53, w / 2 + 0.05]]) put(P[k], box(x1 - x0, 0.14, 0.1), T, (x0 + x1) / 2, 0.45 + h * 0.5, d / 2 + 0.02); }
  for (const [k, sx] of [['e', 1], ['w', -1]]) { put(P[k], box(0.12, 0.18, d + 0.1), T, sx * (w / 2 + 0.02), 0.45 + h - 0.09, 0); put(P[k], box(0.1, 0.14, d + 0.1), T, sx * (w / 2 + 0.02), 0.45 + h * 0.5, 0); }
  for (const sx of [1, -1]) if (Math.abs(sx * (w / 2 - 0.55) - door) > 1.1) put(P.s, box(0.12, h * 0.72, 0.1), T, sx * (w / 2 - 0.55), 0.45 + h * 0.26, d / 2 + 0.02, 0, 0, sx * 0.62); // braces on the front
  // door frame, the door standing open, and a step
  const dz = d / 2 + 0.03; for (const s of [1, -1]) put(P.frame, box(0.14, 2.06, 0.44), T, door + s * 0.5, 1.03, d / 2 - 0.15); put(P.frame, box(1.24, 0.14, 0.44), T, door, 2.08, d / 2 - 0.15); put(P.s, box(0.06, 1.9, 0.9), mat(C.door), door - 0.5, 0.97, dz + 0.5, 0, 0.25, 0);
  put(P.frame, lump(box(1.3, 0.1, 0.6), 0.02, 4), mat(C.stone2), door, 0.05, dz + 0.3);
  // the top
  const g = P.top;
  if (upper) { // a jettied upper storey: four more walls, standing on a ring of beams
    const U = mat(C.plaster2), uy = 0.45 + h + upper / 2, W2 = w + 0.5, D2 = d + 0.5;
    put(P.un, box(W2, upper, 0.3), U, 0, uy, -D2 / 2 + 0.15); put(P.us, box(W2, upper, 0.3), U, 0, uy, D2 / 2 - 0.15); put(P.ue, box(0.3, upper, D2 - 0.6), U, W2 / 2 - 0.15, uy, 0); put(P.uw, box(0.3, upper, D2 - 0.6), U, -W2 / 2 + 0.15, uy, 0);
    for (const [k, sz] of [['us', 1], ['un', -1]]) { put(P[k], box(W2 + 0.06, 0.16, 0.34), T, 0, 0.45 + h, sz * (D2 / 2 - 0.14)); for (let i = 0; i <= 5; i++) put(P[k], box(0.14, upper, 0.1), T, -w / 2 - 0.2 + i * (w + 0.4) / 5, uy, sz * (D2 / 2 + 0.01)); }
    for (const [k, sx] of [['ue', 1], ['uw', -1]]) { put(P[k], box(0.34, 0.16, D2 + 0.06), T, sx * (W2 / 2 - 0.14), 0.45 + h, 0); for (let i = 0; i <= 3; i++) put(P[k], box(0.1, upper, 0.14), T, sx * (W2 / 2 + 0.01), uy, -d / 2 - 0.2 + i * (d + 0.4) / 3); }
  }
  const hw = w / 2 + 0.45, len = Math.hypot(hw, rise) + 0.25, ang = Math.atan2(rise, hw), R = mat(roof), R2 = mat(roof === C.thatch ? '#a58947' : roof === C.tile ? '#7a3f2e' : roof === C.slate ? '#525863' : '#' + new THREE.Color(roof).multiplyScalar(0.8).getHexString()); /* its ridge and battens: a shade darker than the roof, whatever colour that is */
  for (const s of [1, -1]) { const sl = put(g, box(len, 0.16, d + 0.9), R, s * (hw / 2 - 0.06), top + rise / 2 + 0.02, 0, 0, 0, -s * ang); for (let i = 1; i < 4; i++) put(sl, box(len * 0.98, 0.03, 0.05), R2, 0, 0.09, -(d + 0.9) / 2 + i * (d + 0.9) / 4); for (let i = 0; i < 5; i++) put(sl, box(0.05, 0.035, d + 0.86), R2, -len / 2 + 0.2 + i * (len - 0.3) / 4, 0.09, 0); } // courses and battens
  put(g, box(0.22, 0.2, d + 1.0), R2, 0, top + rise + 0.06, 0);
  const gable = new THREE.Shape(); gable.moveTo(-w / 2 - (upper ? 0.25 : 0), 0); gable.lineTo(w / 2 + (upper ? 0.25 : 0), 0); gable.lineTo(0, rise * (w / 2 + (upper ? 0.25 : 0)) / hw); gable.closePath();
  for (const sz of [1, -1]) { put(g, new THREE.ShapeGeometry(gable), mat(C.plaster2), 0, top, sz * (d / 2 + (upper ? 0.25 : 0))); put(g, box(0.14, rise * 0.8, 0.08), T, 0, top + rise * 0.4, sz * (d / 2 + (upper ? 0.27 : 0.02))); put(g, box(w * 0.5, 0.12, 0.08), T, 0, top + rise * 0.38, sz * (d / 2 + (upper ? 0.27 : 0.02))); }
  // windows: [x offset, side] where side is 's' south, 'e' east, 'w' west, 'u' upper south
  for (const [wx, side = 's'] of wins) {
    const wg = side === 's' || side === 'u' ? grp(side === 'u' ? P.us : P.s, wx, side === 'u' ? 0.45 + h + upper * 0.52 : 0.45 + h * 0.56, dz + (side === 'u' ? 0.25 : 0)) : grp(P[side], side === 'e' ? w / 2 + 0.03 : -w / 2 - 0.03, 0.45 + h * 0.56, wx, side === 'e' ? Math.PI / 2 : -Math.PI / 2);
    put(wg, box(0.8, 0.9, 0.08), T); put(wg, box(0.64, 0.74, 0.06), mat(C.glass, '#3a2f1a'), 0, 0, 0.03); put(wg, box(0.04, 0.74, 0.04), T, 0, 0, 0.06); put(wg, box(0.64, 0.04, 0.04), T, 0, 0, 0.06);
    if ((side === 's' || side === 'u') && rnd(60 + wx) > 0.4) { put(wg, box(0.86, 0.16, 0.2), mat(C.wood2), 0, -0.6, 0.16); put(wg, lump(box(0.8, 0.12, 0.16, 4, 1, 1), 0.03, 2), mat('#4c7a3a'), 0, -0.5, 0.16); const f0 = Math.floor(rnd(70 + wx) * 4); for (let i = 0; i < 5; i++) put(wg, new THREE.IcosahedronGeometry(0.07, 0), mat(['#d94f4f', '#e8c84a', '#e9e4f2', '#c56ad0'][(i + f0) % 4]), -0.32 + i * 0.16, -0.43 + 0.03 * (i % 2), 0.18); } // a box of flowers under some windows
    put(wg, box(0.92, 0.07, 0.16), T, 0, -0.48, 0.05); for (const s of [1, -1]) put(wg, box(0.34, 0.86, 0.04), mat(o.shutter || '#4d6b52'), s * 0.6, 0, 0.04, 0, s * 0.25, 0);
  }
  if (chimney) { const cx = chimney * (w / 2 - 0.9), ch = rise * 0.75 + 0.6; put(g, lump(box(0.7, ch, 0.7), 0.015, 3), mat(C.stone2), cx, top - 0.6 + ch / 2, -d / 4); put(g, box(0.86, 0.14, 0.86), mat(C.stone), cx, top + rise * 0.75, -d / 4); for (const s of [1, -1]) put(g, cyl(0.1, 0.12, 0.3, 6), mat(C.tile), cx + s * 0.16, top + rise * 0.75 + 0.2, -d / 4); }
  // ---- what makes one house not another: all of it for the eye, none of it in the way
  for (const sz of [1, -1]) { for (const s of [1, -1]) put(g, box(len, 0.22, 0.09), T, s * (hw / 2 - 0.06), top + rise / 2 - 0.1, sz * ((d + 0.9) / 2 + 0.02), 0, 0, -s * ang); put(g, box(0.1, 0.55, 0.1), T, 0, top + rise + 0.3, sz * (d + 0.9) / 2); } // boards along the gable's edges, and a finial at its peak
  if (upper) for (const sz of [1, -1]) for (let i = 0; i <= 4; i++) put(sz > 0 ? P.us : P.un, box(0.12, 0.36, 0.12), T, -w / 2 + 0.1 + i * (w - 0.2) / 4, 0.45 + h - 0.2, sz * (d / 2 + 0.1), sz * 0.75, 0, 0); // brackets under the jetty
  else if (rnd(1) > 0.4) for (const s of [1, -1]) { put(P.s, box(0.78, 0.07, 0.8), R, door + s * 0.33, 2.62, dz + 0.36, 0, 0, -s * 0.5); put(P.s, box(0.07, 0.07, 0.75), T, door + s * 0.6, 2.3, dz + 0.3, 0.75, 0, 0); } // a little roof over the door
  { const lx = door - (door >= 0 ? 1 : -1) * 0.85; put(P.s, box(0.05, 0.05, 0.3), mat(C.iron), lx, 2.02, dz + 0.15); put(P.s, box(0.15, 0.22, 0.15), mat('#ffd98a', '#a8782a'), lx, 1.86, dz + 0.27); put(P.s, box(0.2, 0.04, 0.2), mat(C.iron), lx, 1.99, dz + 0.27); } // a lantern by the door
  const side = rnd(2) > 0.5 ? 1 : -1, has = sd => wins.some(q => q[1] === (sd > 0 ? 'e' : 'w'));
  if (rnd(3) > 0.4 && !has(side)) { const IV = [mat('#4c7a3a'), mat('#3f6a32')], k = side > 0 ? P.e : P.w, zc = (rnd(4) - 0.5) * d * 0.3; // ivy up one side wall
    for (let i = 0; i < 12; i++) { const t = i / 11; put(k, lump(new THREE.IcosahedronGeometry(0.3 + 0.32 * rnd(50 + i) * (1 - 0.5 * t), 1), 0.14, i), IV[i % 2], side * (w / 2 + 0.06), 0.3 + t * (h - 0.3) + 0.2 * rnd(30 + i), zc + (rnd(10 + i) - 0.5) * (d - 1.4) * (1 - 0.55 * t)).scale.set(0.16, 1, 1); } }
  if (rnd(5) > 0.45) { const ws = -side, k = ws > 0 ? P.e : P.w, z0 = (rnd(6) - 0.5) * (d - 2.6); for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) put(k, cyl(0.1, 0.1, 0.55, 6), mat(i % 2 ? C.wood : C.wood2), ws * (w / 2 + 0.3), 0.1 + r * 0.185, z0 - 0.5 + i * 0.2 + r * 0.1, 0, 0, Math.PI / 2); } // split logs stacked against the other
  if (rise >= 1.7 && w >= 6.4 && rnd(7) > 0.3) { const s = rnd(8) > 0.5 ? 1 : -1, zc = (rnd(9) - 0.5) * d * 0.4, xd = s * (hw * 0.48 + 0.1), yb = top + 0.52 * rise + 0.15; // a dormer in the roof
    put(g, box(1.1, 0.8, 1.0), mat(C.plaster2), xd, yb, zc); for (const q of [1, -1]) put(g, box(1.45, 0.07, 0.76), R, xd - s * 0.05, yb + 0.6, zc + q * 0.27, q * 0.62, 0, 0); put(g, box(0.06, 0.62, 0.72), T, xd + s * 0.55, yb, zc); put(g, box(0.05, 0.48, 0.56), mat(C.glass, '#3a2f1a'), xd + s * 0.58, yb, zc); put(g, box(1.5, 0.1, 0.1), R2, xd - s * 0.05, yb + 0.84, zc); }
  return P;
}
// a sign hanging from a bracket: `icon` builds the picture on the board
function sign(g, x, y, z, icon) { const s = grp(g, x, y, z); put(s, box(0.08, 0.08, 1.0), mat(C.iron), 0, 0.35, 0.5); put(s, box(0.05, 0.4, 0.05), mat(C.iron), 0, 0.15, 0.9); put(s, box(0.72, 0.6, 0.06), mat(C.wood2), 0, -0.3, 0.9, 0, Math.PI / 2, 0); const b = grp(s, 0.045, -0.3, 0.9, Math.PI / 2); icon(b); const c = grp(s, -0.045, -0.3, 0.9, -Math.PI / 2); icon(c); }
const mugIcon = b => { put(b, cyl(0.13, 0.11, 0.28, 10), mat(C.cream), 0, -0.02, 0.02); put(b, new THREE.TorusGeometry(0.08, 0.022, 5, 10, Math.PI), mat(C.cream), 0.13, -0.02, 0.02, 0, 0, -Math.PI / 2); put(b, cyl(0.14, 0.14, 0.05, 10), mat('#fff8e8'), 0, 0.14, 0.02); };
const sackIcon = b => { put(b, lathe([[0, -0.17], [0.13, -0.15], [0.15, -0.02], [0.1, 0.1], [0.05, 0.13], [0.09, 0.19]], 10), mat(C.cream), 0, 0, 0.02).scale.z = 0.3; put(b, new THREE.TorusGeometry(0.055, 0.014, 4, 10), mat(C.cloth), 0, 0.125, 0.03); };

function fence(root, cols, x0, z0, x1, z1, solid = true, low = true) { // low: it can be jumped (the village's outer fence cannot)
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.6)), ry = Math.atan2(x1 - x0, z1 - z0), W = mat(C.wood), W2 = mat(C.wood2);
  for (let i = 0; i <= n; i++) { const t = i / n; put(root, cyl(0.06, 0.075, 1.05 + 0.08 * Math.sin(i * 2.3), 6), W2, x0 + (x1 - x0) * t, 0.52, z0 + (z1 - z0) * t, 0, 0, 0.04 * Math.sin(i * 1.7)); }
  for (const y of [0.42, 0.82]) put(root, box(0.07, 0.09, len), W, (x0 + x1) / 2, y, (z0 + z1) / 2, 0.012 * (y > 0.5 ? 1 : -1), ry, 0);
  if (solid) cols.push(Object.assign({ t: 'b', x0: Math.min(x0, x1) - 0.12, x1: Math.max(x0, x1) + 0.12, z0: Math.min(z0, z1) - 0.12, z1: Math.max(z0, z1) + 0.12 }, low ? { h: 0.95 } : {}));
}
function barrel(root, x, z, s = 1) { solid(x, z, 0.6 * s, 0.6 * s, 0, 0.95 * s); const g = grp(root, x, 0, z); g.scale.setScalar(s); put(g, lathe([[0, 0], [0.26, 0], [0.33, 0.25], [0.35, 0.45], [0.33, 0.65], [0.26, 0.9], [0, 0.9]], 12), mat(C.wood)); for (const y of [0.14, 0.45, 0.76]) put(g, new THREE.TorusGeometry(y === 0.45 ? 0.352 : 0.305, 0.018, 4, 14), mat(C.iron), 0, y, 0, Math.PI / 2); }
function crate(root, x, z, s = 0.6, ry = 0) { solid(x, z, s, s, 0, s); const g = grp(root, x, 0, z, ry); put(g, box(s, s, s), mat(C.wood), 0, s / 2, 0); for (const k of [-1, 1]) { put(g, box(s + 0.04, 0.07, s + 0.04), mat(C.wood2), 0, s / 2 + k * (s / 2 - 0.05), 0); put(g, box(0.07, s, 0.07), mat(C.wood2), k * (s / 2), s / 2, s / 2); put(g, box(0.07, s, 0.07), mat(C.wood2), k * (s / 2), s / 2, -s / 2); } }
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
// The colour of the grass at any spot in the world. Every piece of ground is painted with this, so that pieces meet without a seam.
const G1 = new THREE.Color('#6f9a4a'), G2 = new THREE.Color('#5d8a40'), G3 = new THREE.Color('#84a655');
export function grassTint(x, z, cc) { const n = 0.5 + 0.5 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 + x * 0.11); return cc.copy(G1).lerp(n > 0.5 ? G3 : G2, Math.abs(n - 0.5) * 1.6); }
const BARE = []; // patches where long grass does not grow: fields, pens, streets
function field(root, x0, z0, x1, z1, kind) { BARE.push([x0, z0, x1, z1]);
  const rows = Math.round((x1 - x0) / 1.1), g = grp(root), soil = mat(C.soil);
  put(g, box(x1 - x0 + 0.6, 0.04, z1 - z0 + 0.6), mat('#6b5238'), (x0 + x1) / 2, 0.02, (z0 + z1) / 2);
  const per = Math.floor((z1 - z0) / (kind === 'wheat' ? 0.34 : 0.8)), n = rows * per, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const geo = kind === 'wheat' ? new THREE.ConeGeometry(0.07, 0.9, 4).translate(0, 0.45, 0) : lump(new THREE.IcosahedronGeometry(0.22, 0), 0.25, 9).translate(0, 0.16, 0);
  const inst = new THREE.InstancedMesh(geo, mat(kind === 'wheat' ? C.wheat : C.leaf), n * (kind === 'wheat' ? 2 : 1)); let k = 0;
  for (let r = 0; r < rows; r++) { const x = x0 + 0.55 + r * (x1 - x0 - 1.1) / Math.max(1, rows - 1); put(g, box(0.6, 0.16, z1 - z0), soil, x, 0.08, (z0 + z1) / 2).scale.x = 1; for (let i = 0; i < per; i++) for (let j = 0; j < (kind === 'wheat' ? 2 : 1); j++) { const z = z0 + 0.3 + i * (z1 - z0 - 0.6) / Math.max(1, per - 1), s = 0.8 + 0.4 * Math.abs(Math.sin(r * 7.3 + i * 3.1 + j)); e.set(0.12 * Math.sin(i + r), i * 1.3 + r, 0.12 * Math.cos(i * 2 + j)); q.setFromEuler(e); m.compose(new THREE.Vector3(x + (j ? 0.16 : -0.02) + 0.06 * Math.sin(i * 5.1 + r), 0.14, z), q, new THREE.Vector3(s, s, s)); inst.setMatrixAt(k++, m); } }
  inst.count = k; inst.castShadow = true; root.parent.add(inst); return g;
}

// ---- animals: each is a group whose legs (and head) can move; the game walks them about their pens
function leg(g, m, x, z, len, r, up = 0) { const p = grp(g, x, len + up, z); put(p, cyl(r * 1.3, r * 0.8, len + up, 7), m, 0, -(len + up) / 2, 0); if (up) put(p, new THREE.SphereGeometry(r * 2, 8, 6), m, 0, -0.03, 0).scale.set(1, 1.2, 1.25); return p; } // up: how far the limb runs up into the body, with a haunch round the top
export function cowModel(spot = 0) {
  const g = new THREE.Group(), hide = mat(spot % 2 ? '#e9e2d6' : '#7a5236'), patch = mat(spot % 2 ? '#3a2c24' : '#e9e2d6'), dark = mat('#2c221c');
  put(g, lump(new THREE.SphereGeometry(0.5, 14, 10), 0.04, 4), hide, 0, 0.95, 0).scale.set(0.92, 0.84, 1.7);
  for (const [x, y, z, s] of [[0.3, 1.15, 0.2, 0.3], [-0.34, 1.0, -0.35, 0.34], [0.1, 1.28, -0.5, 0.26]]) put(g, new THREE.SphereGeometry(s, 8, 6), patch, x, y, z).scale.set(0.5, 0.6, 1);
  const head = grp(g, 0, 1.12, -0.95); put(head, new THREE.SphereGeometry(0.25, 10, 8), hide, 0, 0, -0.12).scale.set(0.9, 0.95, 1.25); put(head, new THREE.SphereGeometry(0.15, 8, 6), mat('#d9a9a0'), 0, -0.08, -0.4).scale.set(1.1, 0.75, 0.8);
  for (const s of [1, -1]) { put(head, new THREE.ConeGeometry(0.04, 0.2, 5), mat(C.cream), s * 0.17, 0.24, -0.02, 0, 0, -s * 0.5); put(head, new THREE.SphereGeometry(0.08, 6, 5), hide, s * 0.26, 0.1, 0).scale.set(1.3, 0.5, 0.8); put(head, new THREE.SphereGeometry(0.028, 5, 4), dark, s * 0.17, 0.06, -0.3); }
  const legs = [[0.26, -0.6], [-0.26, -0.6], [0.26, 0.6], [-0.26, 0.6]].map(([x, z]) => { const l = leg(g, hide, x, z, 0.62, 0.085, 0.3); put(l, cyl(0.075, 0.08, 0.1, 6), dark, 0, -0.87, 0); return l; }); put(g, cyl(0.19, 0.28, 0.6, 9), hide, 0, 1.06, -0.72, Math.PI / 2 - 0.2); // and a neck
  put(g, cyl(0.03, 0.02, 0.7, 5), hide, 0, 0.9, 0.9, 0.25); put(g, new THREE.SphereGeometry(0.06, 6, 5), dark, 0, 0.56, 0.99); put(g, new THREE.SphereGeometry(0.16, 8, 6), mat('#d9a9a0'), 0, 0.56, 0.35).scale.y = 0.7;
  return { g, legs, head, step: 0.5, r: 0.75 };
}
export function sheepModel() {
  const g = new THREE.Group(), wool = mat('#ece6d8'), dark = mat('#3a322c');
  put(g, lump(new THREE.IcosahedronGeometry(0.42, 2), 0.09, 9), wool, 0, 0.62, 0).scale.set(0.95, 0.9, 1.35);
  const head = grp(g, 0, 0.74, -0.58); put(head, new THREE.SphereGeometry(0.16, 8, 6), dark, 0, 0, -0.06).scale.set(0.85, 0.95, 1.25); put(head, lump(new THREE.IcosahedronGeometry(0.15, 1), 0.1, 11), wool, 0, 0.12, 0.06); for (const s of [1, -1]) put(head, new THREE.SphereGeometry(0.06, 6, 4), dark, s * 0.17, 0.02, 0.02).scale.set(1.4, 0.45, 0.8);
  const legs = [[0.17, -0.34], [-0.17, -0.34], [0.17, 0.36], [-0.17, 0.36]].map(([x, z]) => leg(g, dark, x, z, 0.36, 0.05, 0.16)); put(g, lump(new THREE.IcosahedronGeometry(0.2, 1), 0.08, 11), wool, 0, 0.7, -0.42);
  put(g, lump(new THREE.IcosahedronGeometry(0.1, 1), 0.1, 11), wool, 0, 0.66, 0.6);
  return { g, legs, head, step: 0.4, r: 0.5 };
}
export function chickenModel(i = 0) {
  const g = new THREE.Group(), f = mat(['#e8e0d0', '#a8683a', '#5c4636'][i % 3]), red = mat('#c23a2c'), yel = mat('#d9a43a');
  put(g, new THREE.SphereGeometry(0.15, 10, 8), f, 0, 0.27, 0).scale.set(0.85, 0.9, 1.25);
  const tail = new THREE.Shape(); tail.moveTo(0, 0); tail.quadraticCurveTo(0.02, 0.2, 0.16, 0.26); tail.quadraticCurveTo(0.14, 0.1, 0.1, 0); tail.closePath(); for (const r of [-0.35, 0, 0.35]) put(g, new THREE.ShapeGeometry(tail), f, 0, 0.3, 0.14, 0, -Math.PI / 2 + r, 0);
  const head = grp(g, 0, 0.42, -0.14); put(head, new THREE.SphereGeometry(0.075, 8, 6), f, 0, 0.05, -0.02); put(head, new THREE.ConeGeometry(0.025, 0.07, 4), yel, 0, 0.04, -0.11, -Math.PI / 2); for (let k = 0; k < 3; k++) put(head, new THREE.SphereGeometry(0.028, 5, 4), red, 0, 0.13 - k * 0.012, -0.05 + k * 0.035); put(head, new THREE.SphereGeometry(0.022, 5, 4), red, 0, -0.02, -0.08).scale.y = 1.5;
  const legs = [0.05, -0.05].map(x => { const l = leg(g, yel, x, 0, 0.16, 0.012, 0.06); put(l, new THREE.ConeGeometry(0.035, 0.012, 3), yel, 0, -0.215, -0.02); return l; }); put(g, cyl(0.045, 0.07, 0.16, 7), f, 0, 0.39, -0.1, -0.5); put(g, new THREE.SphereGeometry(0.07, 7, 5), f, 0, 0.2, 0.02).scale.set(1.5, 0.8, 1.2);
  return { g, legs, head, step: 0.9, r: 0.2, peck: true };
}

// Bake every still mesh under `root` into one mesh per material, so the whole town costs a few dozen draws.
function bake(root, scene) {
  root.updateMatrixWorld(true); const by = new Map();
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); if (o.matrixWorld.determinant() < 0) { const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i += 9) for (const a of [p, n]) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } } (by.get(o.material) || by.set(o.material, []).get(o.material)).push(g); });
  const out = new THREE.Group(); for (const [m, list] of by) { const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = mesh.receiveShadow = true; out.add(mesh); } scene.add(out); return out;
}

// ---- things that fill the streets
function lamp(root, x, z) { const g = grp(root, x, 0, z); put(g, cyl(0.05, 0.07, 2.5, 6), mat(C.iron), 0, 1.25, 0); put(g, box(0.5, 0.05, 0.05), mat(C.iron), 0.22, 2.45, 0); put(g, box(0.2, 0.26, 0.2), mat('#ffd98a', '#a8782a'), 0.42, 2.25, 0); put(g, new THREE.ConeGeometry(0.19, 0.14, 4), mat(C.iron), 0.42, 2.45, 0, 0, Math.PI / 4, 0); put(g, cyl(0.1, 0.13, 0.2, 6), mat(C.stone2), 0, 0.1, 0); }
function bench(root, x, z, ry = 0) { const g = grp(root, x, 0, z, ry); for (const s of [-0.12, 0.12]) put(g, box(1.5, 0.05, 0.2), mat(C.wood), 0, 0.45, s); put(g, box(1.5, 0.3, 0.05), mat(C.wood), 0, 0.78, -0.26, 0.15); for (const s of [-0.6, 0.6]) { put(g, box(0.07, 0.45, 0.46), mat(C.wood2), s, 0.22, 0); put(g, box(0.07, 0.55, 0.06), mat(C.wood2), s, 0.7, -0.25, 0.15); } }
function stall(root, x, z, col, goods) { const g = grp(root, x, 0, z); for (const sx of [-1.1, 1.1]) for (const sz of [-0.6, 0.6]) put(g, cyl(0.045, 0.05, 2.2, 5), mat(C.timber), sx, 1.1, sz); const aw = put(g, box(2.6, 0.05, 1.6), mat(col), 0, 2.2, 0.05, 0.22); for (let i = 0; i < 4; i++) put(aw, box(0.33, 0.012, 1.6), mat(C.cream), -0.98 + i * 0.65, 0.03, 0); put(g, box(2.3, 0.08, 1.0), mat(C.wood), 0, 0.82, 0); put(g, box(2.3, 0.6, 0.05), mat(C.wood2), 0, 0.5, 0.48); for (const sx of [-1.05, 1.05]) put(g, box(0.07, 0.8, 0.9), mat(C.wood2), sx, 0.4, 0); for (let i = 0; i < 9; i++) put(g, lump(new THREE.IcosahedronGeometry(0.09, 0), 0.15, 9), mat(goods[i % goods.length]), -0.9 + (i % 5) * 0.42 + (i > 4 ? 0.2 : 0), 0.93, i > 4 ? 0.2 : -0.15); for (let i = 0; i < 2; i++) put(g, lathe([[0, 0], [0.2, 0], [0.24, 0.16], [0.22, 0.18]], 10), mat('#9a7a48'), -0.5 + i, 0.86, 0.02); }
function flowers(root, x, z, w, ry = 0) { const g = grp(root, x, 0, z, ry); put(g, box(w, 0.14, 0.5), mat(C.soil), 0, 0.07, 0); put(g, box(w + 0.1, 0.1, 0.06), mat(C.stone2), 0, 0.05, 0.27); const cols = ['#d8483c', '#e8c040', '#e9e2f0', '#8a5cc0']; for (let i = 0; i < w * 5; i++) { const fx = -w / 2 + 0.12 + i * 0.2, fz = 0.12 * Math.sin(i * 2.3); put(g, new THREE.ConeGeometry(0.05, 0.2, 4), mat(C.leaf), fx, 0.24, fz); put(g, new THREE.IcosahedronGeometry(0.055, 0), mat(cols[(i * 7) % 4]), fx, 0.36, fz); } }
function woodpile(root, x, z, ry = 0) { const g = grp(root, x, 0, z, ry); for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) put(g, cyl(0.11, 0.11, 0.7, 7), mat(i % 2 ? '#5a4230' : '#6a4e36'), -0.5 + i * 0.24 + r * 0.12, 0.11 + r * 0.2, 0, Math.PI / 2); }
function washing(root, x, z, ry = 0) { const g = grp(root, x, 0, z, ry); for (const s of [-1.4, 1.4]) put(g, cyl(0.04, 0.05, 1.9, 5), mat(C.timber), s, 0.95, 0); put(g, cyl(0.008, 0.008, 2.8, 3), mat(C.cream), 0, 1.8, 0, 0, 0, Math.PI / 2); ['#ece4d2', '#7a8fb4', '#c98a6a', '#ece4d2'].forEach((c, i) => put(g, box(0.45, 0.6 - (i % 2) * 0.15, 0.02), mat(c), -1 + i * 0.66, 1.48 + (i % 2) * 0.07, 0, 0.08 * Math.sin(i * 2))); }
function scarecrow(root, x, z) { const g = grp(root, x, 0, z, 0.4); put(g, cyl(0.04, 0.05, 2.0, 5), mat(C.timber), 0, 1.0, 0); put(g, cyl(0.035, 0.035, 1.5, 5), mat(C.timber), 0, 1.45, 0, 0, 0, Math.PI / 2); put(g, lump(box(0.6, 0.7, 0.2), 0.04, 7), mat('#8a5c3a'), 0, 1.2, 0); for (const s of [1, -1]) put(g, new THREE.ConeGeometry(0.1, 0.3, 5), mat(C.hay), s * 0.75, 1.45, 0, 0, 0, s * Math.PI / 2); put(g, lump(new THREE.SphereGeometry(0.2, 8, 6), 0.06, 9), mat('#cdb88a'), 0, 1.85, 0); put(g, new THREE.ConeGeometry(0.34, 0.3, 8), mat(C.hay), 0, 2.08, 0); put(g, cyl(0.42, 0.42, 0.02, 10), mat(C.hay), 0, 1.95, 0); }
function cart(root, x, z, ry = 0) { const g = grp(root, x, 0, z, ry); put(g, box(1.1, 0.08, 1.7), mat(C.wood), 0, 0.6, 0); for (const s of [1, -1]) { put(g, box(0.06, 0.34, 1.7), mat(C.wood2), s * 0.55, 0.78, 0); const wh = grp(g, s * 0.68, 0.42, 0.1); put(wh, new THREE.TorusGeometry(0.42, 0.04, 5, 14), mat(C.wood2), 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) put(wh, box(0.03, 0.8, 0.035), mat(C.wood), 0, 0, 0, i * Math.PI / 4, 0, 0); put(g, cyl(0.03, 0.03, 1.3, 5), mat(C.wood2), s * 0.4, 0.5, -1.4, Math.PI / 2 - 0.15); } put(g, box(1.1, 0.34, 0.06), mat(C.wood2), 0, 0.78, 0.84); for (let i = 0; i < 3; i++) put(g, lathe([[0, 0], [0.2, 0.02], [0.24, 0.22], [0.14, 0.4], [0.08, 0.44]], 8), mat(C.cream), -0.25 + i * 0.26, 0.64, 0.3 - i * 0.4); }

// ---- furniture, for inside. All take world coordinates. Indoors each piece also stops you (solid).
let SOLID = null;
const solid = (x, z, w, d, ry = 0, h) => { if (!SOLID) return; const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hx = (c * w + s * d) / 2, hz = (s * w + c * d) / 2; SOLID(h ? { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz, h } : { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz }); }; // h: how high its top is, for things low enough to jump on to
function bed(g, x, z, ry = 0, c = C.cloth) { solid(x, z, 1.0, 2.0, ry, 0.55); const b = grp(g, x, 0, z, ry); put(b, box(1.0, 0.3, 2.0), mat(C.wood2), 0, 0.2, 0); put(b, box(0.92, 0.16, 1.9), mat(C.cream), 0, 0.42, 0); put(b, lump(box(0.96, 0.1, 1.25), 0.02, 5), mat(c), 0, 0.5, 0.32); put(b, lump(box(0.6, 0.12, 0.34), 0.03, 6), mat('#f4eee0'), 0, 0.54, -0.72); put(b, box(1.06, 0.85, 0.08), mat(C.timber), 0, 0.48, -1.02); put(b, box(1.06, 0.45, 0.08), mat(C.timber), 0, 0.3, 1.02); }
function stool(g, x, z) { solid(x, z, 0.34, 0.34, 0, 0.46); put(g, cyl(0.2, 0.2, 0.05, 10), mat(C.wood), x, 0.45, z); for (let i = 0; i < 3; i++) put(g, cyl(0.025, 0.03, 0.45, 5), mat(C.wood2), x + Math.cos(i * 2.1) * 0.13, 0.22, z + Math.sin(i * 2.1) * 0.13); }
function counter(g, x, z, w, ry = 0) { solid(x, z, w, 0.7, ry, 1.0); const c = grp(g, x, 0, z, ry); put(c, box(w, 0.95, 0.6), mat(C.wood2), 0, 0.475, 0); put(c, box(w + 0.12, 0.07, 0.74), mat(C.wood), 0, 0.98, 0); for (let i = 0; i < Math.round(w / 0.7); i++) put(c, box(0.5, 0.6, 0.02), mat(C.wood), -w / 2 + 0.4 + i * 0.7, 0.5, 0.31); }
function hearth(g, x, z, ry = 0, lit = false) { solid(x, z, 1.9, 0.7, ry); const h = grp(g, x, 0, z, ry); put(h, lump(box(1.9, 1.5, 0.6), 0.015, 4), mat(C.stone), 0, 0.75, 0); put(h, box(1.0, 0.8, 0.1), mat('#15110e'), 0, 0.45, 0.28); put(h, box(2.1, 0.1, 0.75), mat(C.timber), 0, 1.52, 0.04); put(h, lump(box(1.5, 0.08, 0.5), 0.02, 6), mat(C.stone2), 0, 0.04, 0.5); for (let i = 0; i < 3; i++) put(h, cyl(0.06, 0.06, 0.6, 6), mat(lit ? '#3a2a1e' : '#4a4038'), -0.15 + i * 0.15, 0.1 + (i % 2) * 0.1, 0.3, 0, 0.3 * i, Math.PI / 2); put(h, cyl(0.16, 0.2, 0.26, 10), mat(C.iron), 0.6, 0.18, 0.55); }
function rug(g, x, z, w, d, c = '#8c3b2c') { put(g, box(w, 0.015, d), mat(c), x, 0.012, z); put(g, box(w - 0.3, 0.016, d - 0.3), mat('#c9a35a'), x, 0.013, z); put(g, box(w - 0.5, 0.017, d - 0.5), mat(c), x, 0.014, z); }
function sack(g, x, z, s = 1) { solid(x, z, 0.46 * s, 0.46 * s, 0, 0.42 * s); put(g, lump(lathe([[0, 0], [0.24, 0.02], [0.3, 0.25], [0.2, 0.5], [0.1, 0.56], [0.14, 0.64]], 10), 0.05, 7), mat(C.cream), x, 0, z).scale.setScalar(s); }
function kegs(g, x, z, ry = 0) { solid(x, z, 2.6, 0.9, ry, 1.0); const k = grp(g, x, 0, z, ry); for (let i = 0; i < 3; i++) { const b = grp(k, -0.8 + i * 0.8, 0.5, 0); b.rotation.x = Math.PI / 2; put(b, lathe([[0, -0.45], [0.26, -0.45], [0.33, -0.2], [0.35, 0], [0.33, 0.2], [0.26, 0.45], [0, 0.45]], 12), mat(C.wood)); for (const y of [-0.3, 0.3]) put(b, new THREE.TorusGeometry(0.31, 0.018, 4, 14), mat(C.iron), 0, y, 0, Math.PI / 2); put(k, cyl(0.02, 0.02, 0.1, 5), mat(C.iron), -0.8 + i * 0.8, 0.35, 0.5, Math.PI / 2); } put(k, box(2.6, 0.12, 0.5), mat(C.wood2), 0, 0.1, 0); }
function tableSet(g, x, z, ry = 0, n = 3) { solid(x, z, 1.3, 0.8, ry, 0.8); const t = tableModel().g; t.position.set(x, 0, z); t.rotation.y = ry; g.add(t); const c = Math.cos(ry), s = Math.sin(ry); [[-0.4, 0.75], [0.4, 0.75], [0, -0.75], [-0.5, -0.75]].slice(0, n).forEach(([a, b]) => stool(g, x + a * c + b * s, z - a * s + b * c)); put(g, cyl(0.07, 0.06, 0.12, 8), mat(C.cream), x + 0.2 * c, 0.84, z - 0.2 * s); put(g, cyl(0.16, 0.12, 0.04, 10), mat('#9a7a48'), x - 0.3 * c, 0.8, z + 0.3 * s); }
function shelves(g, x, z, ry = 0) { solid(x, z, 1.3, 0.4, ry); const s = shelfModel().g; s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); for (let i = 0; i < 7; i++) put(s, i % 3 ? cyl(0.07, 0.08, 0.2, 7) : box(0.2, 0.16, 0.16), mat(['#9a6a3a', '#5f7f8f', '#c9b27a', '#7a4a3a'][i % 4]), -0.45 + (i % 4) * 0.3, [0.45, 0.95, 1.45][i % 3] + 0.1, 0); }
function chestBox(g, x, z, ry = 0) { solid(x, z, 0.7, 0.45, ry, 0.5); const c = chestModel().g; c.position.set(x, 0, z); c.rotation.y = ry; c.scale.setScalar(0.8); g.add(c); }
// A table set against a wall, with its stools on the room side.
function wallTable(g, x, z, ry, n = 2) { solid(x, z, 1.3, 0.8, ry, 0.8); const t = tableModel().g; t.position.set(x, 0, z); t.rotation.y = ry; g.add(t); const c = Math.cos(ry), s = Math.sin(ry); (n > 1 ? [-0.35, 0.35] : [0]).forEach(a => stool(g, x + a * c + 0.72 * s, z - a * s + 0.72 * c)); put(g, cyl(0.07, 0.06, 0.12, 8), mat(C.cream), x + 0.2 * c, 0.84, z - 0.2 * s); }
// Every room keeps its furniture against the walls and leaves the middle, the doorway and the way to the stairs clear.
const FURNISH = {
  crypt(g, R, X, Z) { for (const x of [-0.4, 2.0]) for (const s of [1, -1]) { const tx = X(x), tz = Z(s * (R.hd - 0.8)); put(g, box(1.8, 0.5, 0.8), mat(C.stone2), tx, 0.25, tz); put(g, box(1.95, 0.12, 0.95), mat(C.stone), tx, 0.56, tz); put(g, lathe([[0.3, 0], [0.34, 0.1], [0.2, 0.2], [0.01, 0.22]], 8), mat(C.stone), tx, 0.62, tz); solid(tx, tz, 1.95, 0.95, 0, 0.62); } put(g, cyl(0.04, 0.06, 1.2, 6), mat(C.iron), X(R.hw - 0.5), 0.6, Z(0)); put(g, box(0.16, 0.22, 0.16), mat('#ffd98a', '#a8782a'), X(R.hw - 0.5), 1.3, Z(0)); }, // stone tombs along the walls, and one light
  bakery(g, R, X, Z) { hearth(g, X(-R.hw + 1.2), Z(-R.hd + 0.35)); counter(g, X(0.9), Z(-0.2), 2.0); shelves(g, X(R.hw - 0.22), Z(-0.8), -Math.PI / 2); for (let i = 0; i < 4; i++) put(g, new THREE.SphereGeometry(0.12, 8, 6), mat('#c9944e'), X(0.3 + i * 0.4), 1.08, Z(-0.2)).scale.set(1.3, 0.6, 0.9); sack(g, X(-R.hw + 0.4), Z(0.6)); sack(g, X(-R.hw + 0.4), Z(1.2), 0.85); barrel(g, X(R.hw - 0.4), Z(R.hd - 0.4), 0.9); },
  chapel(g, R, X, Z) { const t = tableModel().g; t.position.set(X(0), 0, Z(-R.hd + 0.5)); g.add(t); solid(X(0), Z(-R.hd + 0.5), 1.3, 0.8, 0, 0.8); for (const s of [-0.4, 0.4]) put(g, cyl(0.03, 0.04, 0.3, 6), mat(C.cream), X(s), 0.95, Z(-R.hd + 0.5)); for (let r = 0; r < 3; r++) for (const s of [-1, 1]) { put(g, box(1.5, 0.06, 0.3), mat(C.wood), X(s * 1.7), 0.42, Z(-0.6 + r * 0.9)); put(g, box(1.5, 0.4, 0.06), mat(C.wood2), X(s * 1.7), 0.62, Z(-0.44 + r * 0.9)); for (const q of [-0.65, 0.65]) put(g, box(0.06, 0.42, 0.3), mat(C.wood2), X(s * 1.7 + q), 0.21, Z(-0.6 + r * 0.9)); solid(X(s * 1.7), Z(-0.55 + r * 0.9), 1.5, 0.4, 0, 0.45); } rug(g, X(0), Z(0.5), 1.0, 3.4, '#5a5f7a'); },
  mill(g, R, X, Z) { put(g, lump(cyl(0.9, 0.95, 0.35, 16), 0.01, 5), mat(C.stone), X(0), 0.5, Z(-0.8)); put(g, lump(cyl(1.0, 1.05, 0.34, 16), 0.01, 5), mat(C.stone2), X(0), 0.17, Z(-0.8)); put(g, cyl(0.09, 0.09, 2.4, 8), mat(C.timber), X(0), 1.8, Z(-0.8)); solid(X(0), Z(-0.8), 1.9, 1.9, 0, 0.7); for (let i = 0; i < 4; i++) sack(g, X(-R.hw + 0.4), Z(-1.6 + i * 0.6), 0.9 + 0.1 * (i % 2)); crate(g, X(R.hw - 0.5), Z(-R.hd + 0.5), 0.7, 0.2); crate(g, X(R.hw - 0.5), Z(-R.hd + 1.25), 0.6, 0.5); barrel(g, X(R.hw - 0.4), Z(R.hd - 0.4)); },
  inn(g, R, X, Z) { counter(g, X(-R.hw + 2.3), Z(-0.5), 2.4, Math.PI / 2); kegs(g, X(-0.7), Z(R.hd - 0.45), Math.PI); shelves(g, X(-1.9), Z(-R.hd + 0.25)); hearth(g, X(R.hw - 0.35), Z(0.9), -Math.PI / 2); tableSet(g, X(0.2), Z(0.5), Math.PI / 2, 4); wallTable(g, X(R.hw - 0.45), Z(-0.9), -Math.PI / 2); rug(g, X(2.4), Z(1.2), 1.2, 1.6); for (let i = 0; i < 3; i++) put(g, cyl(0.06, 0.05, 0.14, 8), mat(C.cream), X(-R.hw + 2.3), 1.08, Z(-1.3 + i * 0.7)); },
  innup(g, R, X, Z) { for (let i = 0; i < 4; i++) { bed(g, X(-R.hw + 0.8 + i * 1.5), Z(R.hd - 1.05), Math.PI, ['#8c3b2c', '#3f5f8a', '#4d6b52', '#8a6a3c'][i]); chestBox(g, X(-R.hw + 0.8 + i * 1.5), Z(R.hd - 2.4), 0); } rug(g, X(-2.2), Z(-1.5), 3.0, 1.2, '#3f5f8a'); wallTable(g, X(R.hw - 0.45), Z(1.5), -Math.PI / 2); },
  cellar(g, R, X, Z) { for (let i = 0; i < Math.floor(R.w / 0.9) - 1; i++) barrel(g, X(-R.hw + 0.6 + i * 0.9), Z(R.hd - 0.45), 0.95 + 0.1 * Math.sin(i * 3)); kegs(g, X(R.hw - 0.5), Z(0.3), -Math.PI / 2); crate(g, X(0.3), Z(-R.hd + 0.45), 0.7, 0.2); crate(g, X(1.1), Z(-R.hd + 0.4), 0.55, -0.3); crate(g, X(1.8), Z(-R.hd + 0.42), 0.6, 0.7); sack(g, X(R.hw - 0.4), Z(-R.hd + 0.4)); sack(g, X(R.hw - 0.4), Z(-R.hd + 0.95), 0.85); },
  store(g, R, X, Z) { counter(g, X(0.2), Z(-0.5), R.w - 4.0); shelves(g, X(0.3), Z(-R.hd + 0.25)); shelves(g, X(1.8), Z(-R.hd + 0.25)); sack(g, X(R.hw - 0.4), Z(R.hd - 0.4)); sack(g, X(R.hw - 0.95), Z(R.hd - 0.38), 0.85); crate(g, X(0.7), Z(R.hd - 0.45), 0.7, 0.2); crate(g, X(1.45), Z(R.hd - 0.4), 0.55, 0.5); barrel(g, X(R.hw - 0.4), Z(0.8)); for (let i = 0; i < 4; i++) put(g, i % 2 ? cyl(0.08, 0.09, 0.2, 7) : box(0.22, 0.14, 0.18), mat(['#9a6a3a', '#5f7f8f', '#c9b27a', '#7a4a3a'][i]), X(-0.6 + i * 0.5), 1.1, Z(-0.5)); },
  home(g, R, X, Z) { const e = R.door > 0 ? -1 : 1; // the table goes on the side away from the door
    bed(g, X(-R.hw + 0.55), Z(-R.hd + 1.05), 0, ['#8c3b2c', '#3f5f8a', '#4d6b52'][R.n % 3]); hearth(g, X(R.hw - 1.2), Z(-R.hd + 0.35)); chestBox(g, X(-0.6), Z(-R.hd + 0.3), Math.PI);
    wallTable(g, X(e * (R.hw - 0.45)), Z(1.2), e > 0 ? -Math.PI / 2 : Math.PI / 2); shelves(g, X(-e * (R.hw - 0.22)), Z(0.9), e > 0 ? Math.PI / 2 : -Math.PI / 2); sack(g, X(R.hw - 0.4), Z(-0.6), 0.8); rug(g, X(0), Z(0), 1.8, 1.1, ['#8c3b2c', '#4d6b52'][R.n % 2]); },
  homeup(g, R, X, Z) { hearth(g, X(R.hw - 0.35), Z(0.3), -Math.PI / 2); wallTable(g, X(-1.5), Z(R.hd - 0.45), Math.PI); rug(g, X(0.2), Z(0.3), 2.2, 1.4); shelves(g, X(-R.hw + 0.22), Z(0.9), Math.PI / 2); barrel(g, X(R.hw - 0.4), Z(R.hd - 0.4), 0.85); sack(g, X(-R.hw + 0.4), Z(-R.hd + 0.4), 0.9); },
  bedroom(g, R, X, Z) { bed(g, X(-R.hw + 0.6), Z(-R.hd + 1.05), 0, '#3f5f8a'); bed(g, X(-R.hw + 2.3), Z(R.hd - 1.05), Math.PI, '#8c3b2c'); chestBox(g, X(-R.hw + 0.5), Z(R.hd - 0.3), Math.PI); rug(g, X(0.6), Z(0.2), 2.0, 1.2, '#4d6b52'); shelves(g, X(-R.hw + 0.22), Z(0.7), Math.PI / 2); stool(g, X(R.hw - 0.4), Z(R.hd - 0.4)); },
  hall(g, R, X, Z) { wallTable(g, X(R.hw - 0.45), Z(-0.3), -Math.PI / 2); wallTable(g, X(R.hw - 0.45), Z(1.2), -Math.PI / 2); hearth(g, X(-R.hw + 0.35), Z(-0.8), Math.PI / 2); shelves(g, X(-R.hw + 0.22), Z(1.2), Math.PI / 2); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) stool(g, X(s * (1.7 + i * 0.55)), Z(R.hd - 0.35)); rug(g, X(-0.2), Z(0.4), 3.2, 2.0, '#4d6b52'); },
  study(g, R, X, Z) { wallTable(g, X(-0.8), Z(R.hd - 0.45), Math.PI, 1); for (let i = 0; i < 3; i++) put(g, box(0.3, 0.02, 0.4), mat(C.cream), X(-1.2 + i * 0.4), 0.8, Z(R.hd - 0.45), 0, 0.3 * i, 0); shelves(g, X(-R.hw + 0.22), Z(-0.6), Math.PI / 2); shelves(g, X(-R.hw + 0.22), Z(1.0), Math.PI / 2); chestBox(g, X(1.5), Z(R.hd - 0.3), Math.PI); rug(g, X(0.2), Z(0.3), 2.4, 1.2); },
  barn(g, R, X, Z) { for (let i = 0; i < 3; i++) { hay(g, X(-R.hw + 0.7), Z(-R.hd + 0.7 + i * 1.0), Math.PI / 2); if (i < 2) { const h = grp(g, X(-R.hw + 0.7), 0.9, Z(-R.hd + 1.2 + i)); hay(h, 0, 0, Math.PI / 2); } } solid(X(-R.hw + 0.65), Z(-R.hd + 1.7), 1.2, 3.2);
    put(g, box(0.08, 1.0, 1.8), mat(C.wood2), X(R.hw - 1.9), 0.5, Z(-R.hd + 2.2)); solid(X(R.hw - 1.9), Z(-R.hd + 2.2), 0.2, 1.8, 0, 1.0); for (let i = 0; i < 2; i++) { put(g, box(1.8, 0.9, 0.08), mat(C.wood), X(R.hw - 1.0), 0.45, Z(-0.2 + i * 1.9)); solid(X(R.hw - 1.0), Z(-0.2 + i * 1.9), 1.8, 0.2, 0, 0.9); } put(g, box(0.08, 0.9, 1.9), mat(C.wood), X(R.hw - 1.9), 0.45, Z(0.75)); solid(X(R.hw - 1.9), Z(1.3), 0.2, 0.8, 0, 0.9);
    cart(g, X(-1.5), Z(-1.5), 1.4); solid(X(-1.5), Z(-1.5), 1.4, 2.4, 1.4, 0.95); sack(g, X(-R.hw + 0.5), Z(R.hd - 0.4)); sack(g, X(-R.hw + 1.05), Z(R.hd - 0.38), 0.85); put(g, cyl(0.02, 0.02, 1.5, 4), mat(C.wood), X(-2.0), 0.75, Z(R.hd - 0.2), 0.12); put(g, box(0.4, 0.03, 0.03), mat(C.iron), X(-2.0), 0.03, Z(R.hd - 0.28)); },
  smithy(g, R, X, Z) { const t = tableModel().g; t.position.set(X(-0.6), 0, Z(-R.hd + 0.45)); g.add(t); solid(X(-0.6), Z(-R.hd + 0.45), 1.3, 0.8, 0, 0.8); for (let i = 0; i < 4; i++) put(g, box(0.05, 0.03, 0.5 + 0.1 * i), mat(i % 2 ? C.iron : '#b87a4a'), X(-1.2 + i * 0.35), 0.8, Z(-R.hd + 0.45), 0, 0.2 * i, 0); put(g, box(1.6, 0.06, 0.04), mat(C.wood2), X(R.hw - 0.05), 1.0, Z(0), 0, Math.PI / 2, 0); for (let i = 0; i < 5; i++) put(g, box(0.04, 0.5, 0.04), mat(C.iron), X(R.hw - 0.08), 0.75, Z(-0.6 + i * 0.3)); bed(g, X(R.hw - 0.55), Z(R.hd - 1.05), Math.PI, '#5f6672'); barrel(g, X(-R.hw + 0.4), Z(-R.hd + 0.4)); crate(g, X(R.hw - 0.5), Z(-R.hd + 0.5), 0.7, 0.1); for (let i = 0; i < 3; i++) put(g, box(0.5, 0.1, 0.16), mat('#b87a4a'), X(R.hw - 0.5), 0.76 + i * 0.1, Z(-R.hd + 0.5), 0, i * 0.5, 0); rug(g, X(0), Z(0.4), 1.8, 1.1, '#5f6672'); },
};
// A floor of boards (or flags), in pieces, so that it can have a stairwell cut in it. holes: [x0, x1, z0, z1] from the middle.
function slab(root, m, line, cx, cz, hw, hd, holes, th, flags) {
  const cut = (a, lim) => [...new Set(a.map(v => Math.max(-lim, Math.min(lim, v))))].sort((p, q) => p - q), xs = cut([-hw, hw, ...holes.flatMap(h => [h[0], h[1]])], hw), zs = cut([-hd, hd, ...holes.flatMap(h => [h[2], h[3]])], hd);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; if (holes.some(h => mx > h[0] && mx < h[1] && mz > h[2] && mz < h[3])) continue;
    put(root, box(x1 - x0, th, z1 - z0), m, cx + mx, -th / 2, cz + mz);
    for (let x = Math.ceil((x0 + 0.01) * 2) / 2; x < x1; x += 0.5) put(root, box(0.03, 0.012, z1 - z0), line, cx + x, 0.004, cz + mz);
    if (flags) for (let z = Math.ceil((z0 + 0.01) / 0.6) * 0.6; z < z1; z += 0.6) put(root, box(x1 - x0, 0.012, 0.03), line, cx + mx, 0.004, cz + z);
  }
}
// A flight of stairs. It starts at (x, y, z) and climbs along the way it is turned; side: which side the handrail is on.
function flight(root, x, y, z, ry, run, rise, side, stone) {
  const g = grp(root, x, y, z, ry), n = Math.round(rise / 0.19), len = Math.hypot(run, rise), ang = Math.atan2(rise, run), T = mat(C.timber);
  for (let i = 0; i < n; i++) { const sx = (i + 0.5) * run / n, sy = (i + 1) * rise / n; if (stone) put(g, lump(box(run / n + 0.01, sy, 1.16), 0.006, 5), mat(i % 2 ? C.stone : C.stone2), sx, sy / 2, 0); else put(g, box(run / n + 0.03, 0.06, 1.12), mat(i % 2 ? C.wood : C.wood2), sx, sy - 0.03, 0); if (i % 3 === 1) put(g, box(0.06, 0.95, 0.06), T, sx, sy + 0.47, side * 0.55); }
  if (!stone) for (const s of [1, -1]) put(g, box(len, 0.24, 0.07), T, run / 2, rise / 2 - 0.1, s * 0.55, 0, 0, ang);
  put(g, box(len, 0.07, 0.08), T, run / 2, rise / 2 + 0.98, side * 0.55, 0, 0, ang);
}
// A handrail on posts, from one point to another.
function rail(root, x0, z0, x1, z1) { const len = Math.hypot(x1 - x0, z1 - z0), g = grp(root, (x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)), T = mat(C.timber); put(g, box(len, 0.07, 0.08), T, 0, 0.95, 0); for (let i = 0; i <= Math.round(len / 0.9); i++) put(g, box(0.06, 0.95, 0.06), T, -len / 2 + i * len / Math.round(len / 0.9), 0.47, 0); }
// One floor of a building: its boards, its furniture and what stops you. R: { cx, cz, w, d, lv, kind, door, holes, pad, stone, wallH }
function interior(root, cols, R) {
  const { cx, cz, w, d } = R, hw = R.hw = w / 2, hd = R.hd = d / 2, lv = R.lv || 0, pad = R.pad || 0;
  slab(root, mat(R.stone ? '#6e6a66' : '#8a6a48'), mat(R.stone ? '#5a5653' : '#6f5338'), cx, cz, hw + pad, hd + pad, R.holes || [], lv > 0 ? 0.14 : 0.1, R.stone);
  if (R.stone) for (const [x, z, ww, dd] of [[0, -hd - 0.15, w + 0.6, 0.3], [0, hd + 0.15, w + 0.6, 0.3], [-hw - 0.15, 0, 0.3, d], [hw + 0.15, 0, 0.3, d]]) put(root, lump(box(ww, R.wallH, dd), 0.008, 3), mat(C.stone2), cx + x, R.wallH / 2, cz + z); // a cellar's walls
  const col = c => cols.push({ t: 'b', lv, ...c }), th = lv ? 3 : 0.4; // each floor has its own walls to stop you; the ground floor's leave the doorway open
  col({ x0: cx - hw - th, x1: cx + hw + th, z0: cz - hd - th, z1: cz - hd }); col({ x0: cx - hw - th, x1: cx - hw, z0: cz - hd, z1: cz + hd }); col({ x0: cx + hw, x1: cx + hw + th, z0: cz - hd, z1: cz + hd });
  if (R.door != null) { col({ x0: cx - hw - th, x1: cx + R.door - 0.55, z0: cz + hd, z1: cz + hd + th }); col({ x0: cx + R.door + 0.55, x1: cx + hw + th, z0: cz + hd, z1: cz + hd + th }); put(root, box(0.9, 0.02, 0.5), mat('#6a5636'), cx + R.door, 0.011, cz + hd - 0.35); } else col({ x0: cx - hw - th, x1: cx + hw + th, z0: cz + hd, z1: cz + hd + th });
  if (FURNISH[R.kind]) { SOLID = col; FURNISH[R.kind](root, R, x => cx + x, z => cz + z); SOLID = null; }
  return R;
}
// The forge: a stone furnace with its mouth glowing, and an anvil on a stump.
export function furnaceModel() { const g = new THREE.Group(); put(g, lump(box(1.4, 1.1, 1.3), 0.02, 4), mat(C.stone), 0, 0.55, 0); put(g, lump(new THREE.SphereGeometry(0.72, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0.03, 5), mat(C.stone2), 0, 1.1, 0).scale.set(0.98, 0.7, 0.9); put(g, box(0.6, 0.5, 0.1), new THREE.MeshBasicMaterial({ color: '#ff8a2a' }), 0, 0.62, 0.62); put(g, box(0.76, 0.1, 0.14), mat(C.iron), 0, 0.9, 0.64); for (const s of [1, -1]) put(g, box(0.09, 0.56, 0.14), mat(C.iron), s * 0.34, 0.62, 0.64); put(g, cyl(0.2, 0.26, 1.7, 8), mat(C.stone2), 0.25, 2.2, -0.3); const bl = grp(g, -1.0, 0.5, 0.2, 0.5); put(bl, new THREE.ConeGeometry(0.3, 0.8, 4), mat('#7a4a2c'), 0, 0, 0, 0, Math.PI / 4, -Math.PI / 2).scale.z = 0.5; put(bl, box(0.5, 0.04, 0.06), mat(C.wood2), -0.6, 0.1, 0); const light = new THREE.PointLight('#ff8a40', 5, 6, 2); light.position.set(0, 0.8, 1.2); g.add(light); return { g }; }
export function anvilModel() { const g = new THREE.Group(), I = mat('#3c3f45'); put(g, bark0(cyl(0.3, 0.34, 0.5, 10)), mat(C.wood2), 0, 0.25, 0); put(g, box(0.44, 0.1, 0.28), I, 0, 0.55, 0); put(g, box(0.26, 0.16, 0.2), I, 0, 0.68, 0); put(g, box(0.6, 0.13, 0.28), I, 0, 0.82, 0); put(g, new THREE.ConeGeometry(0.11, 0.36, 8), I, 0.47, 0.82, 0, 0, 0, -Math.PI / 2).scale.set(1, 1, 0.9); put(g, box(0.1, 0.1, 0.24), I, -0.33, 0.8, 0); return { g }; }
const bark0 = geo => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const w = 1 + 0.05 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 7); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } geo.computeVertexNormals(); return geo; };

const FLOOR = 2.9; // the height of one storey
const FARMAT = new THREE.MeshLambertMaterial({ vertexColors: true }); // what every far-off copy of a city building is painted with
export function buildTown(scene, cols) {
  const root = new THREE.Group(), stage = new THREE.Group(); stage.add(root); // instanced crops are added beside root
  const rect = (x0, x1, z0, z1) => cols.push({ t: 'b', x0, x1, z0, z1 }), circle = (x, z, r) => cols.push({ t: 'c', x, z, r }), T = TOWN;
  // ---- the ground is the country's own (ground.js); here the streets are worn into it
  BARE.length = 0;
  const lowTop = (h, n) => { for (let i = 1; i <= n; i++) cols[cols.length - i].h = h; }; // the last n things put down are low enough to jump on to: their tops are this high
  const trees = [], RD = []; const road = (x0, z0, x1, z1, w) => { RD.push([x0, z0, x1, z1, w]); const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(w, len, 4, Math.ceil(len / 1.5)).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + 0.08 * Math.sin(p.getZ(i) * 1.3 + x0 + z0))); put(root, g, mat(C.dirt), (x0 + x1) / 2, 0.012, (z0 + z1) / 2, 0, Math.atan2(x1 - x0, z1 - z0), 0); };
  // Streets: the main road north to south, and three lanes across it. Every door has a path straight to its lane.
  const NORTH = 102, HIGH = 120, SOUTH = 138;
  road(0, T.z1, 0, 84, 3.4); road(-58, HIGH, 58, HIGH, 3.0); road(-54, NORTH, 54, NORTH, 2.6); road(-54, SOUTH, 54, SOUTH, 2.6); road(-52, NORTH, -52, SOUTH, 2.4); road(52, NORTH, 52, SOUTH, 2.4); // and a lane down each side, so that houses face every way
  put(root, lump(new THREE.CircleGeometry(4.6, 22), 0.04, 2), mat(C.dirt), T.x, 0.014, T.z, -Math.PI / 2);
  for (let i = 0; i < 70; i++) { const x = -44 + (i * 37.7) % 88, z = 86 + (i * 53.3) % 68; put(root, lump(new THREE.DodecahedronGeometry(0.1 + 0.07 * Math.abs(Math.sin(i * 3)), 0), 0.2, 8), mat(i % 2 ? C.stone : C.stone2), x, 0.03, z).scale.y = 0.5; }
  // ---- buildings. Each is put up with its door path, and its floors are made at the same time.
  // A building is real walls round real rooms, all of it standing where it is seen from outside: the ground floor at
  // the door, an upper storey on top of the ground walls, a cellar dug under the floor. Stairs are real flights that
  // you walk up and down (B.ramps); nothing is put anywhere else and nothing is swapped.
  const rooms = {}, buildings = []; let ri = 0; const SW = 1.2, DN = 2.6;
  // o.rot: quarter turns. 0: the door faces south, 1: east, 2: north, 3: west. Everything is made facing south and turned.
  const build = (id, o, lane, kind, upKind, cellar, extra) => {
    const rot = o.rot || 0, th = rot * Math.PI / 2, c = Math.round(Math.cos(th)), s = Math.round(Math.sin(th)), X0 = o.x, Z0 = o.z, odd = rot % 2;
    const W = (lx, lz) => [X0 + lx * c + lz * s, Z0 - lx * s + lz * c];
    const tf = q => { const [ax, az] = W(q.x0, q.z0), [bx, bz] = W(q.x1, q.z1); return { ...q, x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) }; };
    const LC = { push: q => cols.push(tf(q)) };
    const up = upKind ? 0.45 + (o.h || 2.6) : 0, w = o.w - 0.6, d = o.d - 0.6, hw = w / 2, hd = d / 2;
    const P = house({ ...o, x: 0, z: 0 }); if (extra) extra(o.local ? P : grp(P.s, -X0, 0, -Z0));
    const B = { id, x: X0, z: Z0, rot, hw: (odd ? o.d : o.w) / 2 - 0.22, hd: (odd ? o.w : o.d) / 2 - 0.22, rw: odd ? hd : hw, rd: odd ? hw : hd, up, dn: cellar ? DN : 0, y0: o.y || 0, parts: {}, floors: {}, ramps: [], door: W(o.door || 0, o.d / 2 + 0.5) }; buildings.push(B);
    const stand = g => { g.position.x += X0; g.position.z += Z0; g.position.y += o.y || 0; g.rotation.y = th; return g; };
    const own = g => { const m = bake(stand(g), scene); m.traverse(q => { if (q.isMesh) q.material = q.material.clone(); }); return m; }; // its own materials, so that it can be seen through on its own
    for (const k in P) B.parts[k] = own(P[k]);
    if (o.y !== undefined) { // a city building also has a plain copy of its outside in one piece, shown in its place from far off (game.js), so that a whole city in view is cheap to draw
      const gs = []; for (const k in B.parts) B.parts[k].traverse(q => { if (!q.isMesh) return; const g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(), c = q.material.color, n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; } for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); gs.push(g); });
      B.far = new THREE.Mesh(mergeGeometries(gs), FARMAT); B.far.visible = false; B.far.castShadow = B.far.receiveShadow = true; scene.add(B.far); }
    { const [dx, dz] = W(o.door || 0, o.d / 2 + 0.1), len = o.path != null ? o.path : lane - 1.2 - dz; road(dx, dz, dx + s * len, dz + c * len, 1.5); }
    const floor = (lv, name, y, opts) => { const g = new THREE.Group(); g.position.y = y; rooms[name] = Object.assign(interior(g, LC, { cx: 0, cz: 0, w, d, n: ri++, lv, ...opts }), { cx: X0, cz: Z0 }); return g; };
    const colL = (lvs, q) => { for (const lv of lvs) cols.push(tf({ t: 'b', lv, ...q })); };
    const ramp = r => { const pf = r.ax === 'x' ? W(r.from, (r.z0 + r.z1) / 2) : W((r.x0 + r.x1) / 2, r.from), pt = r.ax === 'x' ? W(r.to, (r.z0 + r.z1) / 2) : W((r.x0 + r.x1) / 2, r.to), ax = odd ? (r.ax === 'x' ? 'z' : 'x') : r.ax; B.ramps.push({ ...tf(r), ax, from: ax === 'x' ? pf[0] : pf[1], to: ax === 'x' ? pt[0] : pt[1] }); };
    const zn = -hd, xw = -hw, run = Math.min(4, up * 1.15), xt = hw - 1.0, xb = xt - run, zb = zn + 1.0, zt = zb + 3.0; // the stairs up run along the back wall; the cellar stairs run down the left wall
    const g0 = floor(0, id, 0, { door: o.door || 0, kind, holes: cellar ? [[-hw, -hw + SW, zb, zt]] : [] });
    if (up) {
      flight(g0, xb, 0, zn + SW / 2, 0, run, up, 1);
      colL([0, 0.5, 1], { x0: xb, x1: xt, z0: zn + SW, z1: zn + SW + 0.3 }); colL([0], { x0: xt, x1: xt + 0.3, z0: zn, z1: zn + SW }); colL([1], { x0: xb - 0.3, x1: xb, z0: zn, z1: zn + SW }); colL([0.5], { x0: xb - 1, x1: xt + 1, z0: zn - 3, z1: zn });
      ramp({ x0: xb, x1: xt, z0: zn, z1: zn + SW, ax: 'x', from: xb, to: xt, y0: 0, y1: up, a: 0, b: 1, mid: 0.5 });
      const g1 = floor(1, id + 'Up', up, { kind: upKind, pad: 0.25, holes: [[xb, xt, -hd - 0.3, -hd + SW]] }); rail(g1, xb, zn + SW + 0.06, xt, zn + SW + 0.06); rail(g1, xb - 0.04, zn, xb - 0.04, zn + SW + 0.06);
      B.floors[1] = own(g1);
    }
    if (cellar) {
      const gc = floor(-1, id + 'Cellar', -DN, { stone: true, kind: o.cellarKind || 'cellar', wallH: DN }); flight(gc, xw + SW / 2, 0, zb, -Math.PI / 2, 3.0, DN, -1, true);
      colL([0, -0.5, -1], { x0: xw + SW, x1: xw + SW + 0.3, z0: zb, z1: zt }); colL([0], { x0: xw, x1: xw + SW, z0: zb - 0.3, z1: zb }); colL([-1], { x0: xw, x1: xw + SW, z0: zt, z1: zt + 0.3 }); colL([-0.5], { x0: xw - 3, x1: xw, z0: zb - 1, z1: zt + 1 });
      ramp({ x0: xw, x1: xw + SW, z0: zb, z1: zt, ax: 'z', from: zt, to: zb, y0: 0, y1: -DN, a: 0, b: -1, mid: -0.5 });
      rail(g0, xw + SW + 0.06, zb, xw + SW + 0.06, zt); rail(g0, xw, zb - 0.04, xw + SW + 0.06, zb - 0.04);
      B.floors[-1] = bake(stand(gc), scene);
    }
    B.floors[0] = own(g0);
  };
  // the high street, north side
  build('hall', { x: -8, z: 126.9, rot: 2, w: 7, d: 5.6, h: 2.8, upper: 2.3, roof: C.slate, rise: 1.9, door: 0, wins: [[-2.2], [2.2], [-1.8, 'u'], [1.8, 'u']], chimney: -1, shutter: '#5a5f7a', path: 2.5 }, 0, 'hall', 'study'); // on the south side of the square, facing the inn across the well
  build('inn', { x: -9.5, z: 112.5, w: 9, d: 6.4, h: 2.7, upper: 2.4, roof: C.tile, rise: 2.3, door: 1.6, wins: [[-2.6], [-0.6], [-2.8, 'u'], [0, 'u'], [2.8, 'u']], chimney: -1 }, HIGH, 'inn', 'innup', true, sh => { sign(sh, -6.0, 3.4, 115.75, mugIcon); put(sh, box(4.6, 0.12, 1.7), mat(C.tile), -11.6, 2.62, 116.7, 0.16); });
  put(root, box(4.4, 0.14, 1.5), mat(C.wood2), -11.6, 0.3, 116.6); for (const s of [-2.05, 2.05]) put(root, box(0.14, 2.3, 0.14), mat(C.timber), -11.6 + s, 1.45, 117.2); rect(-13.8, -9.4, 115.9, 117.3); // its porch
  build('store', { x: 9.5, z: 113, w: 7, d: 5.6, roof: C.slate, rise: 1.6, door: -1.6, wins: [[1.3], [0, 'w']], chimney: 1, shutter: '#7a4a3a' }, HIGH, 'store', null, true, sh => sign(sh, 6.2, 3.0, 115.85, sackIcon));
  const aw = put(root, box(3.2, 0.06, 1.5), mat(C.cloth), 10.9, 2.35, 116.5, 0.32); for (let i = 0; i < 4; i++) put(aw, box(0.4, 0.01, 1.5), mat(C.cream), -1.2 + i * 0.8, 0.035, 0); for (const s of [-1.5, 1.5]) put(root, cyl(0.04, 0.04, 2.1, 5), mat(C.timber), 10.9 + s, 1.05, 117.15);
  barrel(root, 13.6, 116.6); barrel(root, 14.3, 116.1, 0.85); crate(root, 5.2, 116.5, 0.7, 0.2); circle(13.9, 116.4, 0.7); circle(5.2, 116.5, 0.55);
  build('smithy', { x: 22, z: 113, w: 6.4, d: 5.4, roof: C.slate, rise: 1.7, wall: '#bdb3a0', door: -1.2, wins: [[1.4]], chimney: 1, shutter: '#44474c' }, HIGH, 'smithy');
  for (const [px, pz] of [[25.7, 110.8], [29.7, 110.8], [25.7, 115.6], [29.7, 115.6]]) put(root, box(0.16, 2.5, 0.16), mat(C.timber), px, 1.25, pz); for (const pz of [110.8, 115.6]) put(root, box(4.2, 0.14, 0.14), mat(C.timber), 27.7, 2.5, pz); for (const px of [25.7, 29.7]) put(root, box(0.14, 0.14, 5.0), mat(C.timber), px, 2.5, 113.2); // an open frame: the work can be seen put(root, lump(box(4.2, 0.03, 5), 0.02, 3), mat('#6e665c'), 27.7, 0.015, 113.2); barrel(root, 29.2, 111.4, 0.9); circle(29.2, 111.4, 0.4); road(27.6, 115.8, 27.6, HIGH - 1.2, 1.5); // the forge, open at the side of the smithy
  // the south lane, north side
  build('cottage1', { x: -34, z: 132.2, w: 5.6, d: 4.6, h: 2.4, roof: C.thatch, rise: 1.6, door: -1.0, wins: [[1.1]], chimney: 1, shutter: '#5a5f7a' }, SOUTH, 'home');
  build('farmhouse', { x: -20, z: 131.9, w: 6.6, d: 5.2, upper: 2.2, roof: C.thatch, rise: 1.9, door: 1.4, wins: [[-1.4], [0, 'w'], [-1.6, 'u'], [1.6, 'u']], chimney: -1 }, SOUTH, 'homeup', 'bedroom');
  build('cottage2', { x: -6.5, z: 132.2, w: 5.6, d: 4.6, h: 2.4, roof: C.tile, rise: 1.6, door: 1.0, wins: [[-1.1]], chimney: -1, shutter: '#7a4a3a' }, SOUTH, 'home');
  build('barn', { x: 14, z: 131.4, w: 8.4, d: 6.2, h: 3.4, roof: C.tile, rise: 2.4, wall: '#8c4a3a', door: 0, wins: [], chimney: 0 }, SOUTH, 'barn', null, false, sh => { for (const s of [-1.15, 1.15]) { put(sh, box(0.9, 2.7, 0.1), mat(C.wood2), 14 + s, 1.8, 134.54); put(sh, box(0.1, 2.75, 0.04), mat(C.cream), 14 + s, 1.8, 134.6, 0, 0, s > 0 ? 0.3 : -0.3); for (const y of [0.6, 3.0]) put(sh, box(0.9, 0.1, 0.04), mat(C.cream), 14 + s, y, 134.6); } put(sh, box(1.0, 0.8, 0.1), mat('#2a1f18'), 14, 4.6, 134.54); }); // great doors, standing apart, and a loft hatch
  hay(root, 19.4, 134.9, 0.3); hay(root, 19.6, 136.0, 1.2); hay(root, 8.6, 135.0, 1.6); circle(19.5, 135.4, 0.9); circle(8.6, 135.0, 0.6);
  build('cottage3', { x: 30, z: 132.2, w: 5.6, d: 4.6, h: 2.4, roof: C.thatch, rise: 1.6, door: -1.0, wins: [[1.1]], chimney: 1, shutter: '#4d6b52' }, SOUTH, 'home');
  // the north lane, north side
  [[-30, C.thatch, 1.0, '#4d6b52'], [-17, C.tile, -1.0, '#5a5f7a'], [-6.5, C.thatch, 1.0, '#7a4a3a'], [8, C.slate, -1.0, '#4d6b52']].forEach(([x, roof, door, shutter], i) => build('cottage' + (4 + i), { x, z: 95.6, w: 5.6, d: 4.6, h: 2.4, roof, rise: 1.6, door, wins: [[-door * 1.1]], chimney: door > 0 ? -1 : 1, shutter }, NORTH, 'home'));
  build('house', { x: 21, z: 95.3, w: 6.4, d: 5.2, h: 2.6, upper: 2.3, roof: C.tile, rise: 1.9, door: 1.2, wins: [[-1.4], [-1.6, 'u'], [1.6, 'u']], chimney: -1, shutter: '#7a4a3a' }, NORTH, 'homeup', 'bedroom');
  // ---- the rest of the village. Rows that face north on to the north lane and the high street, and rows down the side lanes facing east and west.
  const SH = ['#4d6b52', '#5a5f7a', '#7a4a3a'], RF = [C.thatch, C.tile, C.slate]; let hn = 8;
  const home = (x, z, rot, door = 1, path = 0.7) => build('cottage' + hn, { x, z, rot, w: 5.6, d: 4.6, h: 2.4, roof: RF[hn % 3], rise: 1.6, door, wins: [[-door * 1.1]], chimney: door > 0 ? -1 : 1, shutter: SH[hn++ % 3], path }, 0, 'home');
  for (const x of [-36, -27, -8, 8, 24]) home(x, 106.2, 2, x > 0 ? 1 : -1);
  home(-36, 125.7, 2, 1, 1.9); build('bakery', { x: 5.6, z: 126.9, rot: 2, w: 6.4, d: 5.0, roof: C.tile, rise: 1.7, door: -1.2, wins: [[1.4]], chimney: 1, shutter: '#7a4a3a', path: 2.8 }, 0, 'bakery'); home(-26, 125.7, 2, -1, 1.9); home(-24, 113.4, 0, 1, 2.6); home(24, 125.7, 2, 1, 1.9); home(34, 125.7, 2, -1, 1.9);
  for (const z of [107.5, 114.6, 126, 132.8]) home(-56.1, z, 1, z < 120 ? 1 : -1);
  for (const z of [126, 132.8]) { home(-47.9, z, 3); home(47.9, z, 1); }
  build('chapel', { x: 56.7, z: 109, rot: 3, w: 6.6, d: 6.4, h: 3.2, roof: C.slate, rise: 2.6, wall: '#c9c2b2', door: 0, wins: [[-2.2], [2.2], [0, 'e'], [0, 'w']], chimney: 0, shutter: '#5a5f7a', path: 0.7, local: true }, 0, 'chapel', null, false, P => { put(P.top, box(1.0, 2.2, 1.0), mat('#c9c2b2'), 0, 0.45 + 3.2 + 2.6 + 0.6, 2.0); put(P.top, new THREE.ConeGeometry(0.9, 1.5, 4), mat(C.slate), 0, 0.45 + 3.2 + 2.6 + 2.4, 2.0, 0, Math.PI / 4, 0); put(P.top, lathe([[0, 0], [0.22, 0.02], [0.26, 0.2], [0.14, 0.42], [0.05, 0.46]], 10), mat('#b08d3c'), 0, 0.45 + 3.2 + 2.6 + 0.2, 2.0); });
  for (const z of [116.6, 126, 132.8]) home(56.1, z, 3, z < 120 ? -1 : 1);
  // south of the pens: the mill and the stable, facing each other across the road
  build('mill', { x: -14, z: 163, rot: 1, w: 6.6, d: 6.0, h: 3.6, roof: C.thatch, rise: 2.2, wall: '#d6cdb6', door: 0, wins: [[-2.0], [2.0]], chimney: 0, path: 9.2, local: true }, 0, 'mill', null, false, P => { const hub = grp(P.top, 0, 0.45 + 3.6 + 1.1, 3.6); put(hub, cyl(0.12, 0.12, 1.2, 8), mat(C.timber), 0, 0, -0.5, Math.PI / 2); for (let i = 0; i < 4; i++) { const bl = grp(hub); bl.rotation.z = i * Math.PI / 2 + 0.5; put(bl, box(0.1, 3.4, 0.08), mat(C.timber), 0, 1.7, 0); put(bl, box(0.7, 2.6, 0.03), mat(C.cream), 0.38, 2.0, 0); for (let k = 0; k < 5; k++) put(bl, box(0.7, 0.04, 0.05), mat(C.timber), 0.38, 0.8 + k * 0.6, 0.01); } });
  build('stable', { x: 15, z: 163, rot: 3, w: 8.4, d: 6.2, h: 3.0, roof: C.tile, rise: 2.2, wall: '#9a6a4a', door: 0, wins: [], chimney: 0, path: 9.4 }, 0, 'barn');
  fence(root, cols, -44, 158, -22, 158); fence(root, cols, -44, 169, -22, 169); fence(root, cols, -44, 158, -44, 169); fence(root, cols, -22, 158, -22, 162.4); fence(root, cols, -22, 164.6, -22, 169); field(root, -43.4, 158.6, -22.6, 168.4, 'greens');
  for (let i = 0; i < 8; i++) { const tx = 27 + (i % 4) * 5.5, tz = 160 + Math.floor(i / 4) * 6, tr = 0; trees.push([tx, tz, 'tree', 0.9]); } // an orchard
  for (const [lx, lz] of [[-50.4, 121.9], [50.4, 118.1], [-50.4, 104], [50.4, 104], [-50.4, 136.2], [50.4, 136.2], [2.6, 160], [-2.6, 168]]) { lamp(root, lx, lz); circle(lx, lz, 0.15); }
  // ---- the square and the streets
  well(root); circle(T.x, T.z, 1.15); lowTop(0.95, 1); noticeBoard(root, -3.6, 116.9, 0.5); circle(-3.6, 116.9, 0.7);
  stall(root, -15.6, 123.4, C.cloth, ['#d8483c', '#e8a040', '#7fae3a']); rect(-16.9, -14.3, 122.8, 124.0); stall(root, 15.6, 123.4, '#3f6f8a', ['#e8d9a8', '#b98a5a', '#ece4d2']); rect(14.3, 16.9, 122.8, 124.0); // the market stalls stand at the two ends of the square
  bench(root, -3.6, 121.9, Math.PI); bench(root, 3.6, 121.9, Math.PI); bench(root, -16.5, 117.6); bench(root, 16.4, 117.6); bench(root, -2.6, 135.6, Math.PI / 2); for (const [bx, bz] of [[-3.6, 121.9], [3.6, 121.9], [-16.5, 117.6], [16.4, 117.6]]) rect(bx - 0.75, bx + 0.75, bz - 0.3, bz + 0.3); lowTop(0.5, 4);
  for (const [lx, lz] of [[-2.6, 117.6], [2.6, 122.4], [-18, 121.9], [18, 118.1], [-33, 118.1], [33, 121.9], [-2.6, 104], [2.6, 100.2], [-24, 103.8], [15, 103.8], [34, 103.8], [-2.6, 139.8], [2.6, 136.2], [-27, 136.2], [23, 136.2], [39, 139.8], [2.6, 147]]) { lamp(root, lx, lz); circle(lx, lz, 0.15); }
  for (const [fx, fz, fw] of [[-26, 116.3, 1.6], [-20.4, 116.3, 1.6], [11.6, 116.2, 1.4], [-35.6, 135.0, 1.2], [-8, 135.0, 1.2], [31.6, 135.0, 1.2], [-31.6, 98.4, 1.2], [-15.4, 98.4, 1.2], [9.6, 98.4, 1.2], [19, 98.4, 1.6]]) flowers(root, fx, fz, fw);
  woodpile(root, -28.6, 110.6, 0.2); woodpile(root, 17.6, 110.8, Math.PI / 2); woodpile(root, -37.6, 131.6, Math.PI / 2); woodpile(root, 26.4, 131.4, Math.PI / 2); woodpile(root, -12.4, 95.2, Math.PI / 2); for (const [wx, wz] of [[-28.6, 110.6], [17.6, 110.8], [-37.6, 131.6], [26.4, 131.4], [-12.4, 95.2]]) circle(wx, wz, 0.6); lowTop(0.75, 5);
  washing(root, -31, 127.5, 0.2); washing(root, 16, 107.2, 0.15); cart(root, 12.2, 124.8, 1.1); circle(12.2, 124.8, 0.9); cart(root, -42, 122.8, -0.5); circle(-42, 122.8, 0.9); lowTop(0.95, 2);
  barrel(root, -4.6, 109.6); barrel(root, -20.2, 110.4, 0.9); crate(root, 24.6, 117.0, 0.6, 0.3); crate(root, -27.4, 135.2, 0.6, 0.5); barrel(root, 33.4, 134.9, 0.9); for (const [bx, bz] of [[-4.6, 109.6], [-20.2, 110.4], [24.6, 117.0], [-27.4, 135.2], [33.4, 134.9]]) circle(bx, bz, 0.4); lowTop(0.8, 5);
  carriage(root, 1.9, 152.4); rect(0.9, 2.9, 148.1, 154.0);
  signpost(root, 2.3, 87.6, 0.3); circle(2.3, 87.6, 0.3);
  // ---- fields and pens, south of the south lane: each opens on the lane, with a path to its gate
  const plot = (x0, z0, x1, z1, gx, gate) => { BARE.push([x0, z0, x1, z1]); fence(root, cols, x0, z1, x1, z1); fence(root, cols, x0, z0, x0, z1); fence(root, cols, x1, z0, x1, z1); fence(root, cols, x0, z0, gx - 0.9, z0); fence(root, cols, gx + 0.9, z0, x1, z0); road(gx, SOUTH + 1.2, gx, z0 + 0.6, 1.5); if (gate) { const lf = grp(root, gx - 0.88, 0, z0, -1.25); put(lf, box(1.7, 0.9, 0.08), mat(C.wood), 0.85, 0.6, 0); for (const s of [-0.5, 0, 0.5]) put(lf, box(0.08, 0.9, 0.1), mat(C.wood2), 0.85 + s, 0.6, 0); for (const s of [-0.9, 0.9]) put(root, box(0.14, 1.2, 0.14), mat(C.timber), gx + s, 0.6, z0); } }; // the gate stands open: the stock keeps to its pen
  field(root, -40, 142, -24, 153, 'wheat'); plot(-40.6, 141.4, -23.4, 153.6, -32); scarecrow(root, -30, 147.5);
  field(root, -19, 142, -7, 152, 'greens'); plot(-19.6, 141.4, -6.4, 152.6, -13);
  const pens = [{ x0: 7, x1: 19, z0: 141.4, z1: 151.5 }, { x0: 23, x1: 35, z0: 141.4, z1: 151.5 }];
  pens.forEach((p, i) => { plot(p.x0, p.z0, p.x1, p.z1, (p.x0 + p.x1) / 2, true); put(root, lathe([[0, 0], [0.5, 0], [0.56, 0.3], [0.5, 0.32], [0.46, 0.08], [0, 0.08]], 4), mat(C.wood2), p.x1 - 1.4, 0, p.z1 - 1.2, 0, Math.PI / 4).scale.z = 2; hay(root, p.x0 + 1.2, p.z1 - 1.1, i); });
  // the hen run, against the farmhouse: a hutch at the west end, fenced on three sides; the east side is drawn apart (broken, then mended)
  const HX = -16.5; fence(root, cols, HX, 131.0, HX + 4.2, 131.0); fence(root, cols, HX, 134.3, HX + 2.0, 134.3); fence(root, cols, HX + 3.4, 134.3, HX + 4.2, 134.3); { const lf = grp(root, HX + 2.0, 0, 134.3, -1.3); put(lf, box(1.4, 0.7, 0.07), mat(C.wood), 0.7, 0.5, 0); } // with a gate, standing open fence(root, cols, HX, 131.0, HX, 134.3);
  { const h = grp(root, HX + 0.85, 0, 132.65); put(h, box(1.3, 0.75, 1.1), mat(C.wood), 0, 0.7, 0); for (const y of [0.45, 0.7, 0.95]) put(h, box(1.34, 0.04, 1.14), mat(C.wood2), 0, y, 0); for (const s of [1, -1]) for (const q of [1, -1]) put(h, box(0.08, 1.1, 0.08), mat(C.timber), s * 0.6, 0.55, q * 0.5); put(h, box(1.6, 0.08, 1.4), mat(C.thatch), 0, 1.2, 0, 0.18); put(h, box(0.32, 0.36, 0.04), mat('#2a1f18'), 0.3, 0.55, 0.57); put(h, box(0.3, 0.04, 0.9), mat(C.wood2), 0.3, 0.2, 0.95, 0.42); }
  rect(HX + 0.2, HX + 1.5, 132.1, 133.2);
  // ---- the copper, in the north-east corner behind a ridge of tumbled stone with one way in; the pond; the woodlot
  const stones = (x0, z0, x1, z1, gap) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 0.8); for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; if (gap && x > gap[0] && x < gap[1]) continue; const s = 0.5 + 0.3 * Math.abs(Math.sin(i * 2.7 + x)); put(root, lump(new THREE.DodecahedronGeometry(s, 1), 0.22, 6), mat(i % 3 ? C.stone : C.stone2), x + 0.2 * Math.sin(i * 5.3), s * 0.55, z + 0.2 * Math.cos(i * 3.1), i, i * 1.3, 0).scale.y = 0.85 + 0.3 * Math.sin(i * 1.7); } };
  stones(33, 97, 46, 97, [38.2, 41.4]); stones(33, 97, 33, 84.4); rect(32.4, 38.3, 96.4, 97.6); rect(41.3, 46.4, 96.4, 97.6); rect(32.4, 33.6, 84, 97.6); road(39.8, NORTH - 1.2, 39.8, 97.4, 1.6); stones(46, 97, 46, 84.4); rect(45.4, 46.6, 84, 97.6); // shut on its far side too, now that the fence stands further out
  road(34.6, HIGH - 1.4, 34.6, 112.2, 1.5);
  // ---- the edge of town: a fence and a line of trees, with gaps where the main road runs out
  for (const [x0, z0, x1, z1] of [[T.x0, T.z0, -2.6, T.z0], [2.6, T.z0, T.x1, T.z0], [T.x0, T.z1, -2.6, T.z1], [2.6, T.z1, T.x1, T.z1], [T.x0, T.z0, T.x0, T.z1], [T.x1, T.z0, T.x1, T.z1]]) fence(root, cols, x0, z0, x1, z1, true, false);
  rect(-2.6, 2.6, T.z1 - 0.1, T.z1 + 0.4); // the south road goes on, but not yet; the north road leads out
  { const gz = T.z1, GT = mat(C.timber), GW = mat(C.wood), GI = mat(C.iron); // so the south road is shut by a gate you can see: two leaves of planks, braced, between capped posts
    for (const s of [1, -1]) { put(root, box(0.4, 2.7, 0.4), GT, s * 2.75, 1.35, gz); put(root, new THREE.ConeGeometry(0.36, 0.4, 4), GT, s * 2.75, 2.9, gz, 0, Math.PI / 4);
      const lf = grp(root, s * 1.3, 0, gz); for (let i = 0; i < 7; i++) put(lf, box(0.34, 1.9 + 0.12 * Math.sin(i * 1.3 + s), 0.08), i % 2 ? GW : mat(C.wood2), -1.14 + i * 0.38, 1.05, 0); for (const y of [0.45, 1.6]) put(lf, box(2.56, 0.14, 0.1), GT, 0, y, 0.07); put(lf, box(2.9, 0.12, 0.1), GT, 0, 1.02, 0.07, 0, 0, s * 0.42); for (const y of [0.45, 1.6]) put(lf, box(0.5, 0.06, 0.12), GI, s * 1.1, y, 0.09); }
    put(root, box(1.4, 0.16, 0.16), GT, 0, 1.15, gz + 0.14); for (const s of [1, -1]) put(root, box(0.1, 0.3, 0.22), GI, s * 0.5, 1.15, gz + 0.14); } // and a bar dropped across them

  for (let i = 0; i < 40; i++) { const side = i % 4, t = (i * 0.37 + 0.11) % 1, x = side < 2 ? T.x0 - 2.5 + t * (T.x1 - T.x0 + 5) : side === 2 ? T.x0 - 2.4 - (i % 3) : T.x1 + 2.4 + (i % 3), z = side === 0 ? T.z0 - 2.2 - (i % 3) * 1.4 : side === 1 ? T.z1 + 2.4 + (i % 3) : T.z0 + t * (T.z1 - T.z0); if (Math.abs(x) < 4 && side < 2) continue; trees.push([x, z, i % 5 === 2 ? 'oak' : 'tree', 1.1 + 0.3 * Math.sin(i * 2.1)]); }
  for (const [tx, tz, i] of [[43, 146, 5], [43, 118, 8], [-44, 146, 2], [-18.5, 127, 6], [18.5, 127.5, 4]]) trees.push([tx, tz, i % 2 ? 'oak' : 'tree', 1.1]);
  // ---- dressing: what grows and gathers where nobody clears it. All of it is for the eye: none of it is in the way.
  { const H = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
    const nearRoad = (x, z, m) => RD.some(([x0, z0, x1, z1, w]) => { const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - x0 - dx * t, z - z0 - dz * t) < w / 2 + m; });
    const free = (x, z, m) => !BARE.some(b => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m) && !buildings.some(b => Math.abs(x - b.x) < b.hw + 0.5 + m && Math.abs(z - b.z) < b.hd + 0.5 + m) && !cols.some(c => c.t === 'c' ? Math.hypot(x - c.x, z - c.z) < c.r + m : x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m);
    const spot = (i, k) => [T.x0 + 1 + H(i, k) * (T.x1 - T.x0 - 2), T.z0 + 1 + H(i, k + 1) * (T.z1 - T.z0 - 2)];
    // the roads are trodden, not ruled: worn ground spills past their edges, most where ways meet
    for (const [x0, z0, x1, z1, w] of RD) { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 2.6), nx = (z1 - z0) / len, nz = -(x1 - x0) / len; for (let i = 0; i <= n; i++) for (const sd of [1, -1]) { const k = i * 2 + (sd > 0 ? 0 : 1) + x0 * 3.1 + z0, r = (i === 0 || i === n ? 0.55 : 0.3) * w * (0.6 + 0.8 * H(k, 1)); if (H(k, 2) < 0.3) continue; const t = Math.min(1, (i + 0.6 * H(k, 3)) / n), off = sd * (w * 0.42 + 0.25 * H(k, 4)); put(root, new THREE.CircleGeometry(r, 9).rotateX(-Math.PI / 2), mat(C.dirt), x0 + (x1 - x0) * t + nx * off, 0.013, z0 + (z1 - z0) * t + nz * off, 0, H(k, 6) * 6, 0).scale.set(1, 1, 0.7 + 0.6 * H(k, 5)); } }
    // the well stands on a round of cobbles, and so does the ground before the inn and the store
    for (const [px, pz, r] of [[T.x, T.z, 4.6], [-7.9, 117.2, 2.6], [7.9, 117.2, 2.4]]) { const g = new THREE.CircleGeometry(r, 26).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const m = 1 + 0.09 * Math.sin(i * 2.1 + px) + 0.05 * Math.sin(i * 5.3); p.setX(i, p.getX(i) * m); p.setZ(i, p.getZ(i) * m); } put(root, g, mat('#8d887e'), px, 0.016, pz); }
    const LEAF = ['#4f8a3e', '#5c9a48', '#44783a'], PET = ['#e9e4f2', '#e8c84a', '#d9608a', '#8f7fd8', '#e87a3a'];
    for (let i = 0; i < 340; i++) { const [x, z] = spot(i, 11); if (nearRoad(x, z, 0.7) || !free(x, z, 0.6)) continue; const g = grp(root, x, 0, z, H(i, 13) * 6.28), n = 2 + Math.floor(H(i, 14) * 3); // undergrowth: low clumps of leaf, some in flower
      for (let j = 0; j < n; j++) { const r = 0.2 + 0.22 * H(i, 20 + j); put(g, lump(ico(r, 1), 0.3, i + j), mat(LEAF[(i + j) % 3]), (H(i, 30 + j) - 0.5) * 0.7, r * 0.55, (H(i, 40 + j) - 0.5) * 0.7).scale.y = 0.75; }
      if (H(i, 15) > 0.55) for (let j = 0; j < 5; j++) put(g, ico(0.045), mat(PET[i % 5]), (H(i, 50 + j) - 0.5) * 0.7, 0.3 + 0.16 * H(i, 60 + j), (H(i, 70 + j) - 0.5) * 0.7); }
    for (let i = 0; i < 220; i++) { const [x, z] = spot(i, 81); if (nearRoad(x, z, 0.3) || !free(x, z, 0.4)) continue; const g = grp(root, x, 0, z), c = mat(PET[Math.floor(H(i, 82) * 5)]), n = 4 + Math.floor(H(i, 83) * 6); // a drift of flowers on stalks
      for (let j = 0; j < n; j++) { const fx = (H(i, 90 + j) - 0.5) * 1.3, fz = (H(i, 110 + j) - 0.5) * 1.3, fh = 0.22 + 0.2 * H(i, 130 + j); put(g, cyl(0.008, 0.012, fh, 3), mat('#5c9a48'), fx, fh / 2, fz); put(g, ico(0.05), c, fx, fh + 0.02, fz).scale.y = 0.6; } }
    for (let i = 0; i < 110; i++) { const [x, z] = spot(i, 151); if (!free(x, z, 0.3)) continue; const r = 0.07 + 0.16 * H(i, 152) * H(i, 153); put(root, lump(ico(r, 0), 0.25, i), mat(i % 2 ? '#8a857d' : '#a39d93'), x, r * 0.25, z, H(i, 154), H(i, 155) * 6, 0).scale.y = 0.6; } // stones, most of them small, some in the road
    for (const b of buildings) { if (b.y0 || H(b.x, b.z) < 0.35) continue; const sx = H(b.x, 3) > 0.5 ? 1 : -1, x = b.x + sx * (b.hw + 0.9), z = b.z + (H(b.x, 4) - 0.5) * b.hd; if (!free(x, z, 0.25) || nearRoad(x, z, 0.3)) continue; const g = grp(root, x, 0, z, H(b.x, 5) * 6.28); // by some houses: a chopping block with its axe, and what has been split
      put(g, cyl(0.3, 0.34, 0.42, 9), mat(C.wood2), 0, 0.21, 0); put(g, box(0.04, 0.5, 0.04), mat(C.wood), 0.05, 0.62, 0, 0, 0, 0.5); put(g, box(0.16, 0.12, 0.03), mat(C.iron), -0.06, 0.46, 0, 0, 0, 0.5); for (let j = 0; j < 5; j++) put(g, cyl(0.07, 0.07, 0.34, 5), mat(j % 2 ? C.wood : C.wood2), 0.55 + 0.25 * H(j, b.x), 0.07, (H(j, b.z) - 0.5) * 0.9, 0, H(j, 9) * 3, Math.PI / 2); }
  }
  const baked = bake(stage, scene); for (const o of [...stage.children]) if (o.isInstancedMesh) scene.add(o);
  const inn = rooms.inn, innUp = rooms.innUp, store = rooms.store;
  // long grass over all the open ground, as there is outside the fence: the village is part of the same country
  // ---- the city beyond the pass is put up by the same builder, so its buildings work exactly as these do (city.js)
  const cityFrom = scene.children.length, cityAll = new THREE.Group(); // everything the city puts in the world is gathered under one parent, so that it can all be put out of sight when you are far from it
  const city = buildCity({ scene, cols, rect, circle, lowTop, build, put, mat, box, cyl, lathe, lump, grp, bake, C, lamp, bench, stall, barrel, crate, hay, cart, sign, fence, RD, trees, woodpile, stuff: (c, v) => { if (!mats[c]) STUFF[c] = v; } });
  for (const o of scene.children.slice(cityFrom)) cityAll.add(o); scene.add(cityAll); city.all = cityAll;
  { const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, N = 2600, tuft = new THREE.ConeGeometry(0.09, 0.55, 4).translate(0, 0.27, 0), grass = new THREE.InstancedMesh(tuft, grassMat('#7fa64e'), N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let gk = 0;
    const clear = (x, z) => { if (BARE.some(b => x > b[0] - 0.5 && x < b[2] + 0.5 && z > b[1] - 0.5 && z < b[3] + 0.5)) return false; if (buildings.some(b => Math.abs(x - b.x) < b.hw + 1.1 && Math.abs(z - b.z) < b.hd + 1.1)) return false;
      for (const [x0, z0, x1, z1, w] of RD) { const dx = x1 - x0, dz = z1 - z0, u = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - x0 - dx * u, z - z0 - dz * u) < w / 2 + 0.7) return false; }
      for (const c of cols) { if (c.lv) continue; if (c.t === 'c' ? Math.hypot(x - c.x, z - c.z) < c.r + 0.5 : x > c.x0 - 0.4 && x < c.x1 + 0.4 && z > c.z0 - 0.4 && z < c.z1 + 0.4) return false; } return Math.hypot(x - T.x, z - T.z) > 9; };
    for (let i = 0; i < N; i++) { const x = T.x0 + (T.x1 - T.x0) * rnd(i, 21), z = T.z0 + (T.z1 - T.z0) * rnd(i, 22); if (!clear(x, z)) continue; const s = 0.6 + 0.8 * rnd(i, 23); e.set(0.2 * rnd(i, 24), i, 0.2 * rnd(i, 25)); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); grass.setMatrixAt(gk++, m4); }
    grass.count = gk; grass.instanceMatrix.needsUpdate = true; grass.userData.grass = 1; scene.add(grass);
    // puddles along the streets, for after rain
    const pools = []; RD.forEach(([x0, z0, x1, z1, w], r) => { const len = Math.hypot(x1 - x0, z1 - z0); for (let d = 3, i = 0; d < len - 2; d += 4 + 5 * rnd(r * 31 + i, 41), i++) { if (rnd(r * 31 + i, 42) < 0.4) continue; const u = d / len, side = (rnd(r * 31 + i, 43) - 0.5) * w * 0.55, nx = -(z1 - z0) / len, nz = (x1 - x0) / len; pools.push([x0 + (x1 - x0) * u + nx * side, 0.05, z0 + (z1 - z0) * u + nz * side, 0.45 + 0.6 * rnd(r * 31 + i, 44)]); } }); scene.add(puddles(pools, 3)); }
  return {
    baked, pens, buildings, FLOOR, city,
    // where the working things, the townspeople and the animals go
    trees: trees.concat([[-43, 105, 'tree'], [-41, 109, 'tree'], [-43.5, 112.5, 'oak'], [-41.2, 116, 'oak']]),
    plants: [[-17, 143.2, 'cabbage'], [-15, 143.3, 'cabbage'], [-13, 143.1, 'cabbage'], [-11, 143.3, 'cabbage'], [-9, 143.2, 'cabbage'], [-38, 143, 'wheat'], [-35, 143.1, 'wheat'], [-32, 142.9, 'wheat'], [-29, 143.1, 'wheat'], [-26, 143, 'wheat'], [-30, 87, 'berries'], [20, 87.2, 'berries'], [-58.5, 141, 'berries'], [58.5, 141, 'berries'], [10, 87, 'herb'], [-12, 87.3, 'herb'], [-58.5, 100, 'herb']], rocks: [[36.5, 90], [40, 88.5], [43, 91.5]], pond: [38, 109.5], gap: [39.8, 97], furnace: [27.9, 111.9], anvil: [27.5, 114.3],
    table: [10.9, 116.7], shelf: [-12.8, 116.55], chest: [14, 127.4], pool: [-43, 153.2], key: [-36.6, 149.2], hens: { x0: HX + 1.4, x1: HX + 3.7, z0: 131.5, z1: 133.9 }, hen: [HX + 4.2, 132.65], basket: [35.6, 113.3],
    people: { greeter: [1.9, 122.2, -2.4], farmer: [-11.2, 135.4, 1.0], fisher: [34.2, 112.0, 0.9], innkeeper: [inn.cx - inn.hw + 1.75, inn.cz - 0.6, Math.PI / 2], miner: [42.2, 100.0, -0.7], shopkeeper: [store.cx - 0.2, store.cz - 1.3, 0], smith: [25.0, 117.0, 0.3] },
    bed: [innUp.cx - innUp.hw + 1.55, innUp.cz + innUp.hd - 2.0], // upstairs at the inn
  };
}

// ---------- things that change as the town is helped, and the first animal to fight
// Built apart from the baked town so that they can be shown, hidden, opened or broken.
export function buildQuestProps(scene, cols, L) {
  const g = new THREE.Group(); scene.add(g);
  // the hen run's east side: rails down and a post leaning, feathers strewn; or mended
  const broken = grp(g, L.hen[0], 0, L.hen[1]), mended = grp(g, L.hen[0], 0, L.hen[1]);
  for (const z of [-1.65, 1.65]) put(broken, cyl(0.06, 0.075, 1.05, 6), mat(C.wood2), 0, 0.52, z);
  put(broken, cyl(0.06, 0.075, 1.05, 6), mat(C.wood2), 0.15, 0.45, 0.1, 0.2, 0, -0.55);
  put(broken, box(0.07, 0.09, 1.7), mat(C.wood), 0.5, 0.05, -0.5, 0, 0.5, 0); put(broken, box(0.07, 0.09, 1.6), mat(C.wood), 0.85, 0.05, 0.7, 0, -0.3, 0.1); put(broken, box(0.07, 0.09, 1.65), mat(C.wood), 0.05, 0.32, 0.95, -0.28, 0, 0.2);
  for (let i = 0; i < 16; i++) { const f = put(broken, new THREE.PlaneGeometry(0.12, 0.05), mat(i % 3 ? '#efe9dc' : '#a8683a'), 0.6 + Math.sin(i * 2.1) * 1.4 + i * 0.12, 0.02 + (i % 4) * 0.004, Math.cos(i * 1.7) * 1.3, -Math.PI / 2, 0, i * 0.9); f.scale.x = 0.8 + 0.4 * Math.sin(i); } // feathers, out across the grass
  for (let i = 0; i <= 2; i++) put(mended, cyl(0.06, 0.075, 1.05, 6), mat(C.wood2), 0, 0.52, -1.65 + i * 1.65); for (const y of [0.42, 0.82]) put(mended, box(0.07, 0.09, 3.3), mat('#9a7650'), 0, y, 0); // new wood is paler
  cols.push({ t: 'b', x0: L.hen[0] - 0.15, x1: L.hen[0] + 0.15, z0: L.hen[1] - 1.65, z1: L.hen[1] + 1.65 });
  // the fisher's basket, knocked over, with bones and paw prints going off into the reeds; or set straight and full
  const tipped = grp(g, L.basket[0], 0, L.basket[1]), full = grp(g, L.basket[0], 0, L.basket[1]), wick = mat('#9a7a48'), wick2 = mat('#7a5a32'), basket = () => { const b = new THREE.Group(); put(b, lathe([[0, 0], [0.22, 0], [0.27, 0.12], [0.3, 0.34], [0.32, 0.38]], 14), wick); for (const y of [0.08, 0.2, 0.32]) put(b, new THREE.TorusGeometry(0.27 + y * 0.12, 0.012, 4, 16), wick2, 0, y, 0, Math.PI / 2); put(b, new THREE.TorusGeometry(0.32, 0.024, 5, 16), wick2, 0, 0.38, 0, Math.PI / 2); return b; };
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
    set(eff) { broken.visible = eff < 1; mended.visible = !broken.visible; tipped.visible = eff < 5; full.visible = !tipped.visible; lit.visible = eff >= 6; },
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
// The four-legged beast all the wild ones are built on. With nothing given it is a fox. o: coat, belly, scale, and the
// build: bulk (girth), len (length), lw (leg thickness), snout ('boar' or 'bear'), ears ('round'), tail ('stub'), hump, mane.
export function foxModel(o = {}) {
  const coat = new THREE.MeshLambertMaterial({ color: o.coat || '#c4622d' }), white = new THREE.MeshLambertMaterial({ color: o.belly || '#efe8da' }), dark = new THREE.MeshLambertMaterial({ color: '#2b211c' }), ivory = new THREE.MeshLambertMaterial({ color: '#e8dfc8' }), mats = [coat, white, dark, ivory]; for (const m of mats) m.defines = { NO_SEE: 1 }; // beasts are never cut away from in front of the hero (sight.js)
  const B = o.bulk || 1, LN = o.len || 1, LW = o.lw || 1, sph = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
  const root = new THREE.Group(), body = grp(root, 0, 0.5, 0), J = { body };
  put(body, lump(sph(0.2, 14, 10), 0.03, 6), coat, 0, 0, 0).scale.set(B, 0.95 * B, 2.1 * LN);
  put(body, sph(0.17, 12, 8), white, 0, -0.05 * B, -0.28 * LN).scale.set(0.95 * B, B, 1.05); // chest
  if (o.hump) put(body, lump(sph(0.2, 10, 8), 0.05, 7), coat, 0, 0.09 * B, -0.2 * LN).scale.set(0.92 * B, 0.85 * B, 1.0); // heavy shoulders
  if (o.mane) for (let i = 0; i < 9; i++) put(body, new THREE.ConeGeometry(0.035, 0.14 - 0.008 * i, 4), dark, 0, 0.2 * B + 0.05 - 0.006 * i, (-0.36 + i * 0.085) * LN, -0.5); // a crest of bristles down the back
  const neck = grp(body, 0, 0.06, -0.38 * LN); put(neck, cyl(0.1 * B, 0.14 * B, 0.26, 8), coat, 0, 0.1, -0.06, -0.7);
  const hs = o.snout ? 1.15 * Math.sqrt(B) : 1, head = J.head = grp(neck, 0, 0.2, -0.13); head.scale.setScalar(hs); put(head, sph(0.13), coat, 0, 0, 0).scale.set(1.05, 0.9, 1);
  if (o.snout === 'boar') { put(head, cyl(0.062, 0.095, 0.27, 9), coat, 0, -0.035, -0.2, Math.PI / 2); put(head, cyl(0.066, 0.066, 0.02, 9), dark, 0, -0.035, -0.34, Math.PI / 2); for (const s of [1, -1]) { if (!o.notusk) put(head, new THREE.ConeGeometry(0.02, 0.15, 6), ivory, s * 0.085, -0.03, -0.25, -0.35, 0, s * 0.55); put(head, sph(0.05, 8, 6), coat, s * 0.07, -0.07, -0.16).scale.set(0.8, 0.7, 1.3); } } // a long blunt snout, tusks curling up from the jowls
  else if (o.snout === 'bear') { put(head, sph(0.085), white, 0, -0.035, -0.13).scale.set(1.05, 0.82, 1.35); put(head, sph(0.03, 7, 6), dark, 0, -0.01, -0.245); put(head, sph(0.14), coat, 0, 0.02, 0.05).scale.set(1.15, 1, 0.9); } // a short broad muzzle on a wide skull
  else { for (const s of [1, -1]) put(head, sph(0.07, 8, 6), white, s * 0.07, -0.05, -0.04).scale.set(0.8, 0.8, 1.2); put(head, new THREE.ConeGeometry(0.07, 0.24, 8).rotateX(-Math.PI / 2), coat, 0, -0.02, -0.2).scale.y = 0.75; put(head, sph(0.022, 6, 5), dark, 0, 0, -0.32); }
  const jaw = J.jaw = grp(head, 0, -0.05, -0.05); put(jaw, new THREE.ConeGeometry(0.05, o.snout ? 0.2 : 0.22, 6).rotateX(-Math.PI / 2), white, 0, -0.012, o.snout === 'bear' ? -0.09 : -0.14).scale.set(o.snout ? 1.3 : 1, 0.5, 1);
  for (const s of [1, -1]) { const ear = J['ear' + (s > 0 ? 'R' : 'L')] = grp(head, s * (o.ears === 'round' ? 0.1 : 0.075), 0.08, 0.02); if (o.ears === 'round') { put(ear, sph(0.05, 8, 6), coat, 0, 0.03, 0).scale.z = 0.5; put(ear, sph(0.028, 6, 5), dark, 0, 0.03, -0.012).scale.z = 0.5; } else { put(ear, new THREE.ConeGeometry(0.055, o.snout ? 0.11 : 0.17, 4), coat, 0, o.snout ? 0.05 : 0.08, 0).scale.z = 0.45; put(ear, new THREE.ConeGeometry(0.03, 0.08, 4), dark, 0, o.snout ? 0.08 : 0.14, 0.004).scale.z = 0.45; } put(head, sph(0.018, 6, 5), dark, s * 0.06, 0.035, -0.1); }
  J.legs = [[0.1, -0.3, 1], [-0.1, -0.3, 1], [0.1, 0.3, 0], [-0.1, 0.3, 0]].map(([x, z, front]) => { const hip = grp(body, x * B, front ? -0.08 : 0, z * LN); put(hip, cyl(0.055 * LW, 0.04 * LW, 0.24, 6), coat, 0, -0.12, 0); put(hip, sph(0.07 * LW, 8, 6), coat, 0, -0.02, 0).scale.y = 1.3; const knee = grp(hip, 0, -0.24, 0); put(knee, cyl(0.032 * LW, 0.026 * LW, 0.22, 6), dark, 0, -0.11, 0); put(knee, sph(0.035 * LW, 6, 4), dark, 0, -0.22, -0.02).scale.set(1, 0.6, 1.4); return { hip, knee, front }; });
  J.tail = []; let parent = grp(body, 0, 0.06, 0.4 * LN); const stub = o.tail === 'stub'; for (let i = 0; i < 4; i++) { const seg = grp(parent, 0, 0, i ? (stub ? 0.04 : 0.15) : 0); put(seg, sph((0.1 - (i === 3 ? 0.03 : 0) + (i === 1 || i === 2 ? 0.02 : 0)) * (stub ? 0.3 : 1), 8, 6), i === 3 && !stub ? white : coat, 0, 0, stub ? 0.02 : 0.08).scale.set(0.95, 0.95, 1.5); J.tail.push(seg); parent = seg; }
  /* more builds, for the beasts of the wide world (bestiary.js): horns, antlers, a fleece, long ears, long legs, a low belly */
  if (o.horns === 'antler') for (const s of [1, -1]) { const b = grp(head, s * 0.06, 0.1, 0.02); b.rotation.z = -s * 0.45; put(b, cyl(0.012, 0.018, 0.3, 5), ivory, 0, 0.15, 0); for (let i = 0; i < 3; i++) put(b, cyl(0.008, 0.012, 0.14, 4), ivory, s * 0.03, 0.1 + i * 0.09, -0.04, -0.9, 0, -s * 0.5); }
  else if (o.horns === 'horn') for (const s of [1, -1]) put(head, new THREE.ConeGeometry(0.022, 0.2, 6), ivory, s * 0.09, 0.14, 0.02, 0.25, 0, -s * 0.5);
  else if (o.horns === 'ram') for (const s of [1, -1]) put(head, new THREE.TorusGeometry(0.07, 0.025, 6, 10, 4.4), ivory, s * 0.12, 0.04, 0.03, 0, Math.PI / 2, 0);
  else if (o.horns === 'nose') { put(head, new THREE.ConeGeometry(0.035, 0.2, 6), ivory, 0, 0.06, -0.3, -0.5); put(head, new THREE.ConeGeometry(0.025, 0.1, 6), ivory, 0, 0.06, -0.2, -0.4); }
  if (o.wool) for (let i = 0; i < 7; i++) put(body, lump(sph(0.13, 8, 6), 0.08, 9), coat, 0.1 * B * Math.sin(i * 2.1), 0.08 * B * Math.cos(i * 1.3), (-0.3 + i * 0.1) * LN).scale.set(1.1 * B, B, 1);
  if (o.hairtail) put(body, new THREE.ConeGeometry(0.06, 0.55, 5), dark, 0, -0.16, 0.44 * LN, Math.PI + 0.25);
  if (o.ears === 'long') for (const s of [1, -1]) put(head, new THREE.ConeGeometry(0.035, 0.26, 5), coat, s * 0.05, 0.2, 0.03).scale.z = 0.5;
  if (o.tall) { for (const g of J.legs) g.hip.scale.y = o.tall; body.position.y = J.baseY = 0.5 + 0.46 * (o.tall - 1); }
  if (o.squat) { for (const g of J.legs) g.hip.scale.y = o.squat; body.position.y = J.baseY = 0.5 - 0.46 * (1 - o.squat); }
  root.scale.setScalar(o.scale || 1.3);
  return { root, mats, J };
}
// Pose the fox. s: { move: 0..1, ph: stride, crouch, lunge, jaw, ears, lash, hurt, dead, t }
export function poseFox(f, s) {
  const J = f.J, mv = s.move || 0, ph = s.ph || 0, c = s.crouch || 0, l = s.lunge || 0, d = s.dead || 0;
  J.body.position.y = (J.baseY || 0.5) - 0.17 * c - 0.06 * l + 0.03 * Math.abs(Math.sin(ph)) * mv - 0.3 * d;
  J.body.rotation.x = 0.16 * c - 0.1 * l + 0.04 * Math.sin(ph * 2) * mv; J.body.rotation.z = d * 1.45;
  J.head.rotation.x = -0.35 * c + 0.25 * l + (s.hurt || 0) * -0.5 + 0.2 * d; J.head.rotation.y = 0.5 * Math.sin(s.t * 18) * (s.shake || 0);
  J.jaw.rotation.x = (s.jaw || 0) * 0.65; J.earL.rotation.x = J.earR.rotation.x = (s.ears || 0) * 1.0; J.earL.rotation.z = (s.ears || 0) * 0.4; J.earR.rotation.z = -(s.ears || 0) * 0.4;
  for (const g of J.legs) { const sw = Math.sin(ph + (g.front ? 0 : Math.PI) + (g.hip.position.x > 0 ? 0.6 : 0)) * 0.7 * mv; g.hip.rotation.x = sw + (g.front ? -0.9 * l + 0.25 * c : 0.9 * l - 0.55 * c) + d * 0.4; g.knee.rotation.x = Math.max(0, -sw) * 0.9 * mv + (g.front ? 0.9 * c : 1.1 * c) + 0.3 * l; }
  J.tail.forEach((g, i) => { g.rotation.x = (i ? 0.12 : -0.35 - 0.5 * c + 0.3 * l + 0.3 * d) + 0.04 * Math.sin(s.t * 3 + i); g.rotation.y = (s.lash || 0) * 0.35 * Math.sin(s.t * 13 - i * 0.9) + 0.05 * Math.sin(s.t * 1.4 + i); });
}


// ---------- the north road: open country between the town and the city wall.
// This is a region: it is built when the hero comes near and thrown away when he is far off again (see game.js).
export function buildRoad(scene) {
  const root = new THREE.Group(), stage = new THREE.Group(), cols = []; stage.add(root);
  const rect = (x0, x1, z0, z1) => cols.push({ t: 'b', x0, x1, z0, z1 }), circle = (x, z, r) => cols.push({ t: 'c', x, z, r });
  const rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const gg = new THREE.PlaneGeometry(130, 70, 40, 24).rotateX(-Math.PI / 2), gp = gg.attributes.position, gc = new Float32Array(gp.count * 3), c1 = new THREE.Color('#6a9446'), c2 = new THREE.Color('#57823c'), c3 = new THREE.Color('#8aa85a'), cc = new THREE.Color();
  for (let i = 0; i < gp.count; i++) { grassTint(gp.getX(i), gp.getZ(i) + 55, cc); gc[i * 3] = cc.r; gc[i * 3 + 1] = cc.g; gc[i * 3 + 2] = cc.b; }
  gg.setAttribute('color', new THREE.BufferAttribute(gc, 3)); const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.position.set(0, -0.03, 55); ground.receiveShadow = true; ground.userData.land = 1; scene.add(ground);
  // the road, winding; a stream across it with a plank bridge
  const P = [[0, 85], [2.6, 76], [-3, 67], [-1.5, 57], [2, 47], [0, 36]];
  for (let i = 0; i < P.length - 1; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], len = Math.hypot(x1 - x0, z1 - z0) + 1.2, g = new THREE.PlaneGeometry(3.2, len, 3, Math.ceil(len / 1.5)).rotateX(-Math.PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) * (1 + 0.1 * Math.sin(p.getZ(k) * 1.4 + i))); put(root, g, mat(C.dirt), (x0 + x1) / 2, 0.012, (z0 + z1) / 2, 0, Math.atan2(x1 - x0, z1 - z0), 0); put(root, lump(new THREE.CircleGeometry(1.7, 10), 0.05, 3), mat(C.dirt), x1, 0.013, z1, -Math.PI / 2); }
  const SZ = 57, water = new THREE.PlaneGeometry(96, 3.2, 48, 2).rotateX(-Math.PI / 2), wp = water.attributes.position; for (let i = 0; i < wp.count; i++) wp.setZ(i, wp.getZ(i) + 0.5 * Math.sin(wp.getX(i) * 0.3)); put(root, water, mat('#2f5f7c', '#0c1c26'), 0, 0.02, SZ);
  for (let i = 0; i < 90; i++) { const x = -46 + i * 1.03 + 0.4 * rnd(i), s = 0.16 + 0.14 * rnd(i, 2), side = i % 2 ? 1 : -1; if (Math.abs(x + 1.5) < 2.2) continue; put(root, lump(new THREE.DodecahedronGeometry(s, 1), 0.2, 8), mat(i % 3 ? C.stone : C.stone2), x, s * 0.4, SZ + 0.5 * Math.sin(x * 0.3) + side * 1.75, i, i, 0).scale.y = 0.6; if (i % 4 === 0) for (let k = 0; k < 3; k++) put(root, new THREE.ConeGeometry(0.02, 0.6 + 0.3 * rnd(i, k), 4), mat('#5d7a44'), x + 0.15 * k, 0.35, SZ + 0.5 * Math.sin(x * 0.3) + side * 1.5); }
  rect(-47, -3.4, SZ - 1.7, SZ + 1.7); rect(0.4, 47, SZ - 1.7, SZ + 1.7);
  { const b = grp(root, -1.5, 0, SZ); for (let i = 0; i < 9; i++) put(b, box(3.4, 0.1, 0.46), mat(i % 2 ? C.wood : C.wood2), 0, 0.28, -2 + i * 0.5, 0.02 * Math.sin(i * 2), 0, 0); for (const s of [1, -1]) { put(b, box(0.1, 0.1, 4.6), mat(C.timber), s * 1.75, 1.0, 0); for (let i = 0; i < 4; i++) put(b, box(0.12, 1.0, 0.12), mat(C.timber), s * 1.75, 0.55, -2.1 + i * 1.4); put(b, box(0.3, 0.5, 4.4), mat(C.timber), s * 1.3, 0.02, 0); } }
  // trees, boulders, and long grass
  const blocked = (x, z) => P.some(([px, pz], i) => i < P.length - 1 && Math.abs(z - (pz + P[i + 1][1]) / 2) < Math.abs(pz - P[i + 1][1]) / 2 + 1 && Math.abs(x - (px + P[i + 1][0]) / 2) < 4.5) || Math.abs(z - SZ) < 3;
  const wood = []; for (let i = 0; i < 46; i++) { const x = -44 + 88 * rnd(i, 3), z = 37 + 45 * rnd(i, 4); if (blocked(x, z)) continue; wood.push([x, z, Math.abs(z - 57) < 6 ? 'willow' : z < 46 ? (i % 2 ? 'yew' : 'maple') : i % 3 === 0 ? 'oak' : i % 7 === 3 ? 'maple' : 'tree', 1 + 0.4 * rnd(i, 5)]); } // what kind grows where: willows by the water, yews under the wall
  for (let i = 0; i < 22; i++) { const x = -44 + 88 * rnd(i, 6), z = 37 + 45 * rnd(i, 7), s = 0.4 + 0.7 * rnd(i, 8); if (blocked(x, z)) continue; put(root, lump(new THREE.DodecahedronGeometry(s, 1), 0.22, 5), mat(i % 2 ? C.stone : C.stone2), x, s * 0.45, z, i, i * 2, 0).scale.y = 0.75; circle(x, z, s * 0.8); }
  const tuft = new THREE.ConeGeometry(0.09, 0.55, 4).translate(0, 0.27, 0), grass = new THREE.InstancedMesh(tuft, mat('#7fa64e'), 900), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let gk = 0;
  for (let i = 0; i < 900; i++) { const x = -45 + 90 * rnd(i, 9), z = 36 + 47 * rnd(i, 10); if (blocked(x, z)) continue; const s = 0.7 + rnd(i, 11); e.set(0.2 * rnd(i, 12), i, 0.2 * rnd(i, 13)); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); grass.setMatrixAt(gk++, m4); } grass.count = gk; scene.add(grass);
  // by the roadside: a milestone, a cart that lost a wheel, a cold camp, a hay field behind a fence
  put(root, lump(box(0.4, 0.9, 0.25), 0.03, 5), mat(C.stone), 2.6, 0.45, 62); put(root, new THREE.CylinderGeometry(0.2, 0.2, 0.25, 8, 1, false, 0, Math.PI), mat(C.stone), 2.6, 0.9, 62, 0, 0, Math.PI / 2).rotation.set(Math.PI / 2, 0, 0); circle(2.6, 62, 0.3);
  { const c = grp(root, 6.4, 0, 71, 0.7); c.rotation.z = 0.22; cart(c, 0, 0, 0); } circle(6.4, 71, 1.0); put(root, new THREE.TorusGeometry(0.42, 0.04, 5, 14), mat(C.wood2), 8.3, 0.06, 72.2, Math.PI / 2);
  { const c = grp(root, -13, 0, 44.5); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; put(c, lump(new THREE.DodecahedronGeometry(0.12, 0), 0.15, 9), mat(C.stone2), Math.cos(a) * 0.4, 0.06, Math.sin(a) * 0.4); } for (let i = 0; i < 3; i++) put(c, cyl(0.05, 0.05, 0.5, 6), mat('#2a2522'), 0, 0.08, 0, 0.2, i * 1.05, Math.PI / 2); for (const [x, z, r] of [[1.4, 0.3, 0.2], [-0.4, 1.5, 1.4]]) put(c, cyl(0.18, 0.2, 1.4, 8), mat('#5a4230'), x, 0.18, z, 0, r, Math.PI / 2); const tent = new THREE.Shape(); tent.moveTo(-1.1, 0); tent.lineTo(0, 1.3); tent.lineTo(1.1, 0); tent.closePath(); put(c, new THREE.ExtrudeGeometry(tent, { depth: 2.2, bevelEnabled: false }), mat('#b9a37a'), -2.2, 0, -1.4, 0, 0.6, 0); } circle(-13, 44.5, 0.5); circle(-14.6, 43.6, 1.3);
  fence(root, cols, -40, 70, -24, 70); fence(root, cols, -40, 81, -24, 81); fence(root, cols, -40, 70, -40, 81); fence(root, cols, -24, 70, -24, 74.5); fence(root, cols, -24, 76.5, -24, 81); for (let i = 0; i < 7; i++) { hay(root, -37 + (i % 4) * 3.4, 72.5 + Math.floor(i / 4) * 5 + rnd(i), i); circle(-37 + (i % 4) * 3.4, 72.5 + Math.floor(i / 4) * 5 + rnd(i), 0.6); }
  // the city wall, with its gate shut; towers of the city and the castle stand beyond it
  const WZ = 33.5; put(root, lump(box(96, 6.5, 2.4), 0.004, 0.6), mat(C.stone), 0, 3.25, WZ); for (let i = 0; i < 40; i++) put(root, box(1.3, 0.9, 2.6), mat(C.stone2), -46.8 + i * 2.4, 6.9, WZ);
  for (const s of [1, -1]) { put(root, lump(cyl(2.9, 3.2, 10, 12), 0.01, 1), mat(C.stone2), s * 6.2, 5, WZ + 0.4); put(root, new THREE.ConeGeometry(3.5, 3.6, 12), mat(C.slate), s * 6.2, 11.8, WZ + 0.4); put(root, box(0.5, 1.2, 0.2), mat('#17120e'), s * 6.2, 6.5, WZ + 3.3); circle(s * 6.2, WZ + 0.4, 3.2); for (const x of [22, 40]) { put(root, lump(cyl(2.2, 2.5, 8.5, 10), 0.01, 1), mat(C.stone2), s * x, 4.25, WZ + 0.3); put(root, new THREE.ConeGeometry(2.8, 2.8, 10), mat(C.slate), s * x, 9.9, WZ + 0.3); circle(s * x, WZ + 0.3, 2.5); } }
  put(root, box(6.4, 7.6, 2.8), mat(C.stone2), 0, 3.8, WZ); put(root, box(4.2, 5.2, 0.3), mat('#4a3422'), 0, 2.6, WZ + 1.45); put(root, new THREE.CylinderGeometry(2.1, 2.1, 0.3, 14, 1, false, 0, Math.PI), mat('#4a3422'), 0, 5.2, WZ + 1.45, Math.PI / 2, 0, Math.PI / 2); put(root, box(0.08, 6.6, 0.34), mat(C.iron), 0, 3.3, WZ + 1.47); for (const y of [1.2, 2.8, 4.4]) put(root, box(4.2, 0.16, 0.34), mat(C.iron), 0, y, WZ + 1.47);
  for (const [x, z, h, r] of [[-14, 14, 20, 3], [9, 8, 26, 3.6], [20, 16, 16, 2.6], [2, -2, 34, 4.4], [-30, 12, 14, 2.8]]) { put(root, cyl(r * 0.9, r, h, 8), mat('#8f96a3'), x, h / 2, z); put(root, new THREE.ConeGeometry(r * 1.25, h * 0.22, 8), mat('#4f5a72'), x, h * 1.11, z); }
  rect(-47, 47, WZ - 2, WZ + 1.3);
  // the country is shut in at the sides by thick wood
  for (const s of [1, -1]) { rect(s > 0 ? 46 : -47, s > 0 ? 47 : -46, 33, 85); for (let i = 0; i < 24; i++) { const tr = treeModel(i * 2.3 + s).g; tr.position.set(s * (47.5 + 2.5 * rnd(i, 14)), 0, 36 + i * 2.05); tr.scale.setScalar(1.3 + 0.5 * rnd(i, 15)); root.add(tr); } }
  const baked = bake(stage, scene);
  return { cols, objs: [ground, baked, grass], chop: wood.concat([[-9, 79, 'tree'], [-12.5, 75.5, 'oak'], [12, 64, 'oak'], [15.5, 61.5, 'tree']]), pick: [[-8, 70, 'berries'], [9, 52, 'berries'], [6, 74, 'herb'], [-10, 44, 'herb'], [14, 60, 'herb']], rocks: [[-26, 50], [-29, 47.5], [30, 66]], fish: [16, SZ + 3.4], dens: [[-24, 62], [26, 46], [-30, 40]] };
}
