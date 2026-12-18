// Procedural low-poly humanoid: build from primitives, dress from gear, animate by pose targets.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SKIN, HAIRC, CLOTH, SHOEC, GEAR, SCHOOLS } from './data.js';
import { weaponModel } from './loot.js';

const GC = {};
const cyl = (rt, rb, h, s = 8) => GC[`c${rt},${rb},${h},${s}`] ||= new THREE.CylinderGeometry(rt, rb, h, s);
const box = (w, h, d) => GC[`b${w},${h},${d}`] ||= new THREE.BoxGeometry(w, h, d);
const sph = (r, w = 10, h = 8) => GC[`s${r},${w},${h}`] ||= new THREE.SphereGeometry(r, w, h);
const cone = (r, h, s = 8) => GC[`k${r},${h},${s}`] ||= new THREE.ConeGeometry(r, h, s);
const tor = (r, t, a = Math.PI * 2) => GC[`t${r},${t},${a}`] ||= new THREE.TorusGeometry(r, t, 5, 14, a);
const cap = (r, a) => GC[`h${r},${a}`] ||= new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, a);
function bowGeo() {
  if (GC.bow) return GC.bow;
  const R = 0.6, g = new THREE.TorusGeometry(R, 0.022, 5, 12, 1.9);
  g.rotateZ(-0.95); g.rotateZ(-Math.PI / 2); g.rotateY(-Math.PI / 2); g.translate(0, R - 0.07, 0);
  return GC.bow = g;
}
const rbox = (w, h, d, r) => GC[`r${w},${h},${d},${r}`] ||= new RoundedBoxGeometry(w, h, d, 2, r);
// Smooth surface of revolution through [radius, height] points listed bottom to top. phi0/phiLen sweep part of the way round (0 = front).
function lathe(pts, seg = 14, phi0 = 0, phiLen = Math.PI * 2, steps = 12) {
  const key = 'L' + pts.map(p => p[0].toFixed(3) + ':' + p[1].toFixed(3)).join('|') + '/' + seg + '/' + phi0.toFixed(2) + '/' + phiLen.toFixed(2);
  if (GC[key]) return GC[key];
  const c = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1])));
  return GC[key] = new THREE.LatheGeometry(c.getPoints(steps).map(p => new THREE.Vector2(Math.max(0.0008, p.x), p.y)), seg, phi0, phiLen);
}
// A limb hanging from its joint: rounded at both ends, with a muscle swell about a third of the way down.
const limbGeo = (r0, r1, r2, len, seg = 9) => lathe([[0.001, -len - r2 * 0.75], [r2 * 0.8, -len - r2 * 0.3], [r2, -len + 0.02], [r1, -len * 0.36], [r0, -0.03], [r0 * 0.78, r0 * 0.4], [0.001, r0 * 0.72]], seg, 0, Math.PI * 2, 11);
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, sh = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; parent.add(m); return m;
}
function grp(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

// ---------- seamless body ----------
// The body is one continuous surface. Each part (pelvis, ribcage, shoulders, limbs, skull) is a rounded
// volume; the volumes are melted together with a smooth union, the result is turned into a single mesh,
// and every vertex is weighted to the nearby joints so the skin bends instead of separate parts rotating.
const SHAPES = {};
function roundCone(px, py, pz, ax, ay, az, bx, by, bz, r1, r2) {
  const bax = bx - ax, bay = by - ay, baz = bz - az, l2 = bax * bax + bay * bay + baz * baz, pax = px - ax, pay = py - ay, paz = pz - az;
  if (l2 < 1e-9) return Math.sqrt(pax * pax + pay * pay + paz * paz) - r1;
  const rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const cx = pax * l2 - bax * y, cy = pay * l2 - bay * y, cz = paz * l2 - baz * y, x2 = cx * cx + cy * cy + cz * cz, y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
// ---- planar forms. A solid bounded by the flat planes through a set of landmark points (their convex hull), so a form
// is designed the way a head is blocked out in sculpture: place the landmarks, and the planes between them follow.
function hullPlanes(pts) {
  const out = [], seen = new Set(), n = pts.length, eps = 1e-5;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const a = pts[i], b = pts[j], c = pts[k], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-9) continue; nx /= l; ny /= l; nz /= l;
    let pos = 0, neg = 0; for (const p of pts) { const d = nx * (p[0] - a[0]) + ny * (p[1] - a[1]) + nz * (p[2] - a[2]); if (d > eps) pos++; else if (d < -eps) neg++; if (pos && neg) break; }
    if (pos && neg) continue; if (pos) { nx = -nx; ny = -ny; nz = -nz; }
    const d = nx * a[0] + ny * a[1] + nz * a[2], key = [nx, ny, nz, d].map(v => Math.round(v * 2000)).join(','); if (!seen.has(key)) { seen.add(key); out.push([nx, ny, nz, d]); }
  }
  return out;
}
const mirror = pts => pts.flatMap(p => p[0] ? [p, [-p[0], p[1], p[2]]] : [p]);
// A planar solid as a volume the body generator understands. edge rounds its own corners, k is how far it melts into its neighbours.
function hullPrim(bone, part, half, k, edge, both = true) {
  const pts = both ? mirror(half) : half, c = [0, 0, 0]; for (const p of pts) { c[0] += p[0] / pts.length; c[1] += p[1] / pts.length; c[2] += p[2] / pts.length; }
  const R = Math.max(...pts.map(p => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
  return { bone, part, a: c, b: c, ra: R, rb: R, s: [1, 1, 1], k, side: 0, op: 'add', edge, planes: hullPlanes(pts).map(q => [q[0], q[1], q[2], q[3] - q[0] * c[0] - q[1] * c[1] - q[2] * c[2]]) };
}
// ---- the head. Measurements are in the head joint's space: y up from the base of the skull, z forward, x to the figure's left.
const SKULL = { C: [0, 0.252, -0.018], R: [0.136, 0.146, 0.16] }; // the braincase: a smooth dome, longer front to back than side to side
const BASE = { C: [0, 0.17, -0.04], R: [0.118, 0.1, 0.108] };  // the lower back of the skull, filling in behind the jaw and down to the neck
const ellD = (E, x, y, z) => { const C = E.C, R = E.R, qx = x - C[0], qy = y - C[1], qz = z - C[2], k0 = Math.hypot(qx / R[0], qy / R[1], qz / R[2]), k1 = Math.hypot(qx / (R[0] * R[0]), qy / (R[1] * R[1]), qz / (R[2] * R[2])); return k1 > 0 ? k0 * (k0 - 1) / k1 : -R[0]; };
const skullD = (x, y, z) => { const a = ellD(SKULL, x, y, z), b = ellD(BASE, x, y, z), k = 0.02, h = k - Math.abs(a - b); return h > 0 ? Math.min(a, b) - h * h / (4 * k) : Math.min(a, b); };
const FACE = { mouthY: 0.1205, mouth: 0.0365, eyeX: 0.054, eyeY: 0.213 };
const HEAD = {
  // the mask of the face and the jaw, as one planar block
  face: [
    [0, 0.345, 0.124], [0.07, 0.34, 0.11], [0.108, 0.305, 0.068],                             // forehead: centre, corner, temple line
    [0, 0.258, 0.150], [0.045, 0.262, 0.148], [0.092, 0.256, 0.122], [0.112, 0.243, 0.088], // brow: centre, mid, outer end, corner of the eye socket
    [0.124, 0.192, 0.058], [0.108, 0.182, 0.1], [0.07, 0.172, 0.132],                         // cheekbone: side, front corner, under the eye
    [0.127, 0.215, 0.012], [0.12, 0.16, 0.004],                                               // side of the face in front of the ear
    [0.1, 0.097, 0.0], [0.085, 0.072, 0.06], [0.046, 0.054, 0.118], [0.036, 0.084, 0.142],     // jaw: corner below the ear, lower edge, chin corner below and in front
    [0, 0.08, 0.15], [0, 0.05, 0.128],                                                        // chin: front, underside
    [0.05, 0.118, 0.138], [0, 0.125, 0.158], [0.034, 0.162, 0.15],                            // around the mouth, and beside the nose
    [0.08, 0.084, -0.008], [0, 0.058, 0.03], [0.1, 0.2, -0.05], [0.074, 0.1, -0.04],            // underside of the jaw, and the back of the block inside the head
  ],
  nose: [[0, 0.25, 0.148], [0.011, 0.24, 0.145], [0.02, 0.212, 0.14], [0, 0.186, 0.195], [0, 0.172, 0.2], [0.013, 0.17, 0.191], [0.024, 0.178, 0.164], [0.03, 0.165, 0.154], [0.025, 0.156, 0.157], [0, 0.155, 0.168]],
  // the mouth: a rounded swell under the nose, with the two lips standing a little proud of it as their own shapes
  mouth: [[0.043, 0.121, 0.14], [0, 0.152, 0.158], [0.03, 0.15, 0.149], [0, 0.137, 0.16], [0.016, 0.137, 0.158], [0, 0.12, 0.162], [0.024, 0.12, 0.156], [0, 0.104, 0.158], [0.02, 0.104, 0.153], [0, 0.094, 0.146], [0.03, 0.094, 0.139]],
  lipU: [[0.037, 0.1205, 0.143], [0.011, 0.1318, 0.162], [0, 0.1298, 0.1615], [0, 0.1215, 0.1655], [0.02, 0.1215, 0.159], [0.026, 0.1275, 0.153], [0, 0.127, 0.15], [0.03, 0.124, 0.142]], // upper lip, with the two peaks of its bow
  lipL: [[0.035, 0.1195, 0.143], [0, 0.1195, 0.164], [0.02, 0.1195, 0.158], [0, 0.112, 0.166], [0.017, 0.111, 0.159], [0, 0.105, 0.158], [0.02, 0.106, 0.152], [0, 0.11, 0.146]],       // lower lip, fuller in the middle
  // the ear: a wedge lying against the head at the front and standing off it at the back
  ear: [[0.1, 0.235, -0.002], [0.1, 0.16, -0.008], [0.1, 0.242, -0.045], [0.1, 0.166, -0.04], [0.131, 0.238, -0.008], [0.142, 0.246, -0.028], [0.151, 0.236, -0.05], [0.153, 0.202, -0.056], [0.141, 0.172, -0.04], [0.129, 0.156, -0.018], [0.13, 0.2, 0.0]],
  brow: [[0, 0.249, 0.152], [0, 0.27, 0.149], [0.05, 0.274, 0.148], [0.05, 0.253, 0.153], [0.096, 0.264, 0.122], [0.102, 0.247, 0.116], [0, 0.26, 0.12], [0.09, 0.256, 0.09]],
};
function headPrims() {
  const list = [], C = SKULL.C, R = SKULL.R, r0 = Math.min(R[0], R[1], R[2]), one = (pts, s) => pts.map(p => [p[0] * s, p[1], p[2]]);
  list.push({ bone: 'head', part: 'head', a: C, b: C, ra: r0, rb: r0, s: [R[0] / r0, R[1] / r0, R[2] / r0], k: 0.014, side: 0, op: 'add' });
  { const C2 = BASE.C, R2 = BASE.R, r2 = Math.min(...R2); list.push({ bone: 'head', part: 'head', a: C2, b: C2, ra: r2, rb: r2, s: [R2[0] / r2, R2[1] / r2, R2[2] / r2], k: 0.02, side: 0, op: 'add' }); }
  list.push(hullPrim('head', 'head', HEAD.face, 0.02, 0.009));
  list.push(hullPrim('head', 'head', HEAD.brow, 0.01, 0.008)); // the ridge of the brow, standing over the eyes
  list.push(hullPrim('head', 'head', HEAD.nose, 0.011, 0.005));
  list.push(hullPrim('head', 'head', HEAD.mouth, 0.008, 0.006));
  list.push(hullPrim('head', 'head', HEAD.lipU, 0.004, 0.004)); list.push(hullPrim('head', 'head', HEAD.lipL, 0.004, 0.005));
  for (const s of [1, -1]) { list.push(hullPrim('head', 'head', one(HEAD.ear, s), 0.006, 0.006, false)); }
  const sub = (a, r, sc, k) => list.push({ bone: 'head', part: 'head', a, b: a, ra: r, rb: r, s: sc, k, side: 0, op: 'sub' });
  for (const s of [1, -1]) sub([s * 0.056, FACE.eyeY - 0.002, 0.153], 0.034, [1.28, 0.82, 0.8], 0.012); // eye sockets, under the overhang of the brow
  for (const s of [1, -1]) sub([s * 0.153, 0.203, -0.03], 0.019, [0.5, 1.15, 0.75], 0.006);
  sub([0, FACE.mouthY, 0.173], 0.012, [3.3, 0.14, 0.8], 0.003); // the line between the lips
  sub([0, 0.145, 0.167], 0.008, [0.6, 1.3, 0.5], 0.006);         // the groove from nose to lip
  for (const s of [1, -1]) sub([s * 0.041, FACE.mouthY, 0.147], 0.006, [1, 1, 1], 0.005); // the corners of the mouth, tucked in
  sub([0, 0.094, 0.165], 0.015, [1.9, 0.5, 0.6], 0.01);        // the grunt between lower lip and chin          // the grunt of each ear
  return list;
}
// The head on its own, in its own space: the beard and the hair are grown from it.
let headF = null; const headField = () => headF || (headF = compile({ head: { matrixWorld: new THREE.Matrix4() } }, headPrims()));
function bodyPrims(P) {
  // A lean figure, modelled on a sculptor's mannequin: square shoulders that slope up into the neck, a ribcage that narrows to
  // the waist and widens again at the hips, and limbs that taper to the joints with the muscle standing out between them.
  const D = P.depth, L = P.limb, q = L / 0.05, T = P.torso, A = P.armLen, G = P.leg, H = P.head, sy = 0.62 * T - 0.12, sc = sy - 0.3 * T, list = [];
  const add = (bone, part, a, b, ra, rb, s = [1, 1, 1], k = 0.04, side = 0, op = 'add') => list.push({ bone, part, a, b: b || a, ra, rb: rb == null ? ra : rb, s, k, side, op });
  add('hips', 'pelvis', [0, 0, 0], [0, 0.05, 0], P.hw * 0.9, P.ww, [1, 0.6, D * 0.92], 0.035);                                      // hips: a shallow block that ends high, so the legs part right under it
  for (const s of [1, -1]) add('hips', 'pelvis', [s * P.hw * 0.42, -0.052, -P.hw * 0.5], null, P.hw * 0.6 * (P.seat || 0.77), null, [1, 1.05, 0.86], 0.035); // seat
  add('hips', 'pelvis', [0, -0.012, P.hw * 0.3], null, P.hw * 0.62, null, [1.25, 0.85, 0.62], 0.05);   // the lower belly, so the front of the hips curves instead of lying flat
  if (P.groin) add('hips', 'pelvis', [0, -0.05, P.hw * 0.47], null, P.hw * 0.3 * P.groin, null, [1, 1.05, 0.78], 0.03); // a light fullness at the fork of the trousers
  add('spine', 'torso', [0, 0, 0], [0, 0.2 * T, 0], P.ww * 0.97, P.ww * 1.04, [1, 1, D * 1.08], 0.035);                           // waist
  add('chest', 'torso', [0, -0.08 * T, 0], [0, 0.12 * T, 0], P.cw * 0.86, P.cw * 1.05, [1, 1, D], 0.045);                           // ribcage
  add('chest', 'torso', [-P.sw * 0.82, sc, 0], [P.sw * 0.82, sc, 0], P.girdle, null, [1, 1, 1], 0.045);                           // across the shoulders
  for (const s of [1, -1]) add('chest', 'torso', [s * 0.03, sc + 0.08, -0.022], [s * P.sw * 0.76, sc + 0.014, -0.012], P.girdle * 0.72, P.girdle * 0.8, [1, 1, 1], 0.05); // the slope from neck to shoulder
  for (const s of [1, -1]) add('chest', 'torso', [s * P.cw * 0.5, sc - 0.07, -P.cw * D * 0.62], null, P.cw * 0.42, null, [1, 1.25, 0.5], 0.05); // shoulder blades
  if (P.pec) add('chest', 'torso', [0, sc - 0.095, P.cw * D * 0.42], null, 0.456 * P.cw * P.pec, null, [1.62, 0.7, 0.5], 0.035); // chest
  if (P.belly) { add('spine', 'torso', [0, 0.14 * T, P.ww * D * 0.3], null, P.ww * P.belly, null, [1.02, 0.95, 0.92], 0.06); add('hips', 'pelvis', [0, 0.02, P.ww * D * 0.22], null, P.ww * P.belly * 0.9, null, [1.04, 0.8, 0.9], 0.06); } // gut, carried over the belt
  const ua = 0.04 * q * P.arm, el = 0.031 * q * P.arm, wr = 0.0215 * q * P.fore, th = 0.074 * q * P.thigh, kn = 0.045 * q, cf = 0.046 * q * P.calf, an = 0.03 * q;
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R';
    add('arm' + n, 'arm', [0, -0.012, 0], null, 0.045 * q * P.arm * (1 + 0.22 * P.delt), null, [1, 1.12, 1], 0.04, s);     // cap of the shoulder
    add('arm' + n, 'arm', [0, 0, 0], [0, -0.28 * A, 0], ua, el, [1, 1, 1], 0.04, s);                                        // upper arm
    add('arm' + n, 'arm', [0, -0.11 * A, 0.008], null, ua * 0.98, null, [0.95, 2.0, 1.05], 0.03, s);                        // its muscle
    add('fore' + n, 'fore', [0, 0, 0], [0, -0.27 * A, 0], el, wr, [1, 1, 1], 0.03, s);                                      // forearm, elbow to wrist
    add('fore' + n, 'fore', [0, -0.075 * A, 0], null, 0.034 * q * P.fore, null, [1, 2.1, 1.05], 0.03, s);                   // its muscle, below the elbow
    add('hand' + n, 'hand', [0, -0.03, 0], [0, -0.078, 0], 0.034 * P.hand, 0.033 * P.hand, [0.55, 1, 1], 0.02, s);          // palm
    add('hand' + n, 'hand', [0, -0.09, 0.004], [0, -0.142, 0.008], 0.03 * P.hand, 0.02 * P.hand, [0.5, 1, 1], 0.018, s);    // fingers, held together
    add('hand' + n, 'hand', [0, -0.04, 0.03 * P.hand], [0, -0.088, 0.05 * P.hand], 0.014 * P.hand, 0.011 * P.hand, [1, 1, 1], 0.012, s); // thumb
    add('leg' + n, 'thigh', [0, 0, 0], [0, -0.42 * G, 0], th, kn * 1.04, [1, 1, 1.1], 0.03, s);                            // thigh, tapering to the knee
    add('shin' + n, 'shin', [0, 0, 0.006], null, kn, null, [1, 1.1, 1], 0.03, s);                                           // knee
    add('shin' + n, 'shin', [0, 0, 0], [0, -0.4 * G, 0], kn * 0.96, an, [1, 1, 1], 0.03, s);                                // shin, tapering to the ankle
    add('shin' + n, 'shin', [0, -0.13 * G, -0.014], null, cf, null, [0.95, 2.0, 1], 0.03, s);                               // calf
    add('foot' + n, 'foot', [0, -0.022, -0.012], null, 0.036 * P.foot, null, [0.95, 0.8, 1.1], 0.02, s);         // heel
    add('foot' + n, 'foot', [0, -0.022, 0], [0, -0.034, 0.165 * P.foot], 0.04 * P.foot, 0.03 * P.foot, [1, 0.8, 1], 0.025, s); // foot
  }
  // ---- neck: a column set back under the skull. The lower piece melts into the shoulders; the upper piece is added after
  // the head with very little melting, so the flat underside of the jaw keeps its own edge above it.
  const nk = P.neck / H, nA = [0, -0.09 / H, -0.012], nB = [0, 0.13, -0.034], nt = (-0.03 - nA[1]) / (nB[1] - nA[1]), nM = [0, -0.03, nA[2] + (nB[2] - nA[2]) * nt], rA = nk * 1.22, rB = nk * 1.12, rM = rA + (rB - rA) * nt;
  add('head', 'neck', nA, nM, rA, rM, [1.1, 1, 1], 0.035);
  list.push(...headPrims());
  add('head', 'neck', nM, nB, rM, rB, [1.1, 1, 1], 0.012);
  for (const s of [1, -1]) add('head', 'neck', [s * 0.082, 0.1, -0.05], [s * 0.022, -0.085 / H, 0.05], 0.014, 0.017, [1, 1, 1], 0.022); // the cord from behind each ear down to the collarbone
  return list;
}
const BONES = ['hips', 'spine', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'legR', 'shinR', 'chest', 'footL', 'footR'];
// Arms out and legs slightly apart while the surface is generated, so they do not fuse to the body.
function bindPose(J, on) { J.armL.rotation.z = on ? 0.9 : 0; J.armR.rotation.z = on ? -0.9 : 0; J.legL.rotation.z = on ? 0.15 : 0; J.legR.rotation.z = on ? -0.15 : 0; }
// Turn a list of rounded volumes into one distance function: added volumes melt together, carved ones are scooped out.
function compile(J, prims) {
  const n = prims.length, inv = new Float32Array(n * 12), par = new Float32Array(n * 10), bc = new Float32Array(n * 4), sub = prims.map(p => p.op === 'sub');
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), mn = [9, 9, 9], mx = [-9, -9, -9];
  prims.forEach((p, i) => {
    const c = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2], W = J[p.bone].matrixWorld, ws = W.getMaxScaleOnAxis();
    m.compose(v.set(c[0], c[1], c[2]), q, sc.set(p.s[0], p.s[1], p.s[2])).premultiply(W).invert();
    const e = m.elements; inv.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], i * 12);
    par.set([p.a[0] - c[0], p.a[1] - c[1], p.a[2] - c[2], p.b[0] - c[0], p.b[1] - c[1], p.b[2] - c[2], p.ra, p.rb, Math.min(p.s[0], p.s[1], p.s[2]) * ws, p.k], i * 10);
    v.set(c[0], c[1], c[2]).applyMatrix4(W); const R = (Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]) / 2 + Math.max(p.ra, p.rb)) * Math.max(p.s[0], p.s[1], p.s[2]) * ws;
    bc.set([v.x, v.y, v.z, R], i * 4); p.c = [v.x, v.y, v.z]; p.R = R;
    if (!sub[i]) for (let a = 0; a < 3; a++) { const x = v.getComponent(a); mn[a] = Math.min(mn[a], x - R - 0.06); mx[a] = Math.max(mx[a], x + R + 0.06); }
  });
  const hp = prims.map(p => p.planes ? Float32Array.from(p.planes.flat()) : null);
  const dist = (i, x, y, z) => { const o = i * 12, p = i * 10, lx = inv[o] * x + inv[o + 1] * y + inv[o + 2] * z + inv[o + 3], ly = inv[o + 4] * x + inv[o + 5] * y + inv[o + 6] * z + inv[o + 7], lz = inv[o + 8] * x + inv[o + 9] * y + inv[o + 10] * z + inv[o + 11];
    const pl = hp[i]; if (!pl) return roundCone(lx, ly, lz, par[p], par[p + 1], par[p + 2], par[p + 3], par[p + 4], par[p + 5], par[p + 6], par[p + 7]) * par[p + 8];
    const e = prims[i].edge; let m = -1e9; // the farthest plane decides, with the corners between planes eased
    for (let j = 0; j < pl.length; j += 4) { const v = pl[j] * lx + pl[j + 1] * ly + pl[j + 2] * lz - pl[j + 3], h = e - Math.abs(m - v); m = h > 0 ? Math.max(m, v) + h * h / (4 * e) : Math.max(m, v); }
    return m * par[p + 8]; };
  const f = (x, y, z) => {
    let d = 1e9;
    for (let i = 0; i < n; i++) {
      const c = i * 4, dx = x - bc[c], dy = y - bc[c + 1], dz = z - bc[c + 2]; let di = Math.sqrt(dx * dx + dy * dy + dz * dz) - bc[c + 3];
      if (di < 0.09) di = dist(i, x, y, z); else if (sub[i]) continue;
      const k = par[i * 10 + 9];
      if (sub[i]) { const h = k - Math.abs(d + di); d = h > 0 ? Math.max(d, -di) + h * h / (4 * k) : Math.max(d, -di); }
      else { const h = k - Math.abs(d - di); d = h > 0 ? Math.min(d, di) - h * h / (4 * k) : Math.min(d, di); }
    }
    return d;
  };
  return { n, prims, bc, sub, dist, f, mn, mx };
}
// Surface nets: one vertex in every grid cell the surface passes through, joined across every crossed grid edge.
// g is the field that is meshed; f is the true body field, used for normals and for dropping the flat cap left by a cutting plane.
function nets(g, f, mn, mx, cell, capY, out) {
  const nx = Math.ceil((mx[0] - mn[0]) / cell) + 1, ny = Math.ceil((mx[1] - mn[1]) / cell) + 1, nz = Math.ceil((mx[2] - mn[2]) / cell) + 1;
  const V = new Float32Array(nx * ny * nz); let t = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[t++] = g(mn[0] + i * cell, mn[1] + j * cell, mn[2] + k * cell);
  const cx = nx - 1, cy = ny - 1, cz = nz - 1, vid = new Int32Array(cx * cy * cz).fill(-1), pos = out.pos, nor = out.nor, ind = out.ind, base = pos.length / 3, cv = new Float32Array(8), capped = [];
  const CO = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    let mask = 0; for (let c = 0; c < 8; c++) { const val = V[i + CO[c][0] + nx * (j + CO[c][1] + ny * (k + CO[c][2]))]; cv[c] = val; if (val < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, cnt = 0;
    for (const [a, b] of ED) if ((cv[a] < 0) !== (cv[b] < 0)) { const u = cv[a] / (cv[a] - cv[b]); sx += CO[a][0] + u * (CO[b][0] - CO[a][0]); sy += CO[a][1] + u * (CO[b][1] - CO[a][1]); sz += CO[a][2] + u * (CO[b][2] - CO[a][2]); cnt++; }
    const x = mn[0] + (i + sx / cnt) * cell, y = mn[1] + (j + sy / cnt) * cell, z = mn[2] + (k + sz / cnt) * cell, e = cell * 0.5;
    vid[i + cx * (j + cy * k)] = pos.length / 3; pos.push(x, y, z);
    const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; nor.push(gx / l, gy / l, gz / l);
    capped.push(capY != null && Math.abs(y - capY) < cell * 0.8 && f(x, y, z) < -cell * 0.55); // sits on the cutting plane, inside the body
  }
  const C = (i, j, k) => vid[i + cx * (j + cy * k)];
  const tri = (a, b, c) => { // wind each triangle to face the way the surface does
    if (capped[a - base] || capped[b - base] || capped[c - base]) return;
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2], wx = pos[c * 3] - pos[a * 3], wy = pos[c * 3 + 1] - pos[a * 3 + 1], wz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const d = (uy * wz - uz * wy) * nor[a * 3] + (uz * wx - ux * wz) * nor[a * 3 + 1] + (ux * wy - uy * wx) * nor[a * 3 + 2];
    if (d >= 0) ind.push(a, b, c); else ind.push(a, c, b);
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = V[i + nx * (j + ny * k)] < 0;
    if (v0 !== (V[i + 1 + nx * (j + ny * k)] < 0)) quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k));
    if (v0 !== (V[i + nx * (j + 1 + ny * k)] < 0)) quad(C(i - 1, j, k - 1), C(i, j, k - 1), C(i, j, k), C(i - 1, j, k));
    if (v0 !== (V[i + nx * (j + ny * (k + 1))] < 0)) quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k));
  }
}
// The body below the neck is meshed coarsely; the head and upper neck are meshed several times finer so the face holds
// real detail. Both come from the same field and overlap by a thin band on the neck, so they read as one skin.
function buildShape(J, prims, cell, headCell) {
  const S = compile(J, prims), f = S.f, out = { pos: [], nor: [], ind: [] }, v = new THREE.Vector3();
  const cut = J.head.getWorldPosition(v).y - 0.02 * J.head.matrixWorld.getMaxScaleOnAxis(), ov = 0.008; // the two meshes meet low on the neck, under the collar
  // the coarser body mesh is drawn in slightly where it runs up inside the finer head mesh, so its rim never shows through
  const top = cut + ov + cell; // the body mesh runs a full cell past the join, because its rim can sit up to a cell low
  const tuck = y => { const t = Math.min(1, Math.max(0, (y - (cut - 0.03)) / (top - cut + 0.03))); return 0.007 * t * t; };
  nets((x, y, z) => Math.max(f(x, y, z) + tuck(y), y - top), f, S.mn, [S.mx[0], top + cell * 2, S.mx[2]], cell, top, out);
  const hm = [9, 9, 9], hx = [-9, -9, -9];
  prims.forEach(p => { if (p.bone === 'head' && p.op !== 'sub') for (let a = 0; a < 3; a++) { hm[a] = Math.min(hm[a], p.c[a] - p.R - headCell * 3); hx[a] = Math.max(hx[a], p.c[a] + p.R + headCell * 3); } });
  hm[1] = cut - ov - headCell * 2;
  nets((x, y, z) => Math.max(f(x, y, z), (cut - ov) - y), f, hm, hx, headCell, cut - ov, out);
  const pos = out.pos, nv = pos.length / 3;
  // skin weights: each vertex follows the joints of the volumes it lies on or near
  const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), bw = new Float32Array(BONES.length), SIG = 0.028, bone = prims.map(p => BONES.indexOf(p.bone));
  for (let i = 0; i < nv; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; bw.fill(0); let best = 1e9, bp = 0;
    for (let p = 0; p < S.n; p++) {
      if (S.sub[p]) continue;
      const c = p * 4, dx = x - S.bc[c], dy = y - S.bc[c + 1], dz = z - S.bc[c + 2]; if (Math.sqrt(dx * dx + dy * dy + dz * dz) - S.bc[c + 3] > 0.14) continue;
      const d = S.dist(p, x, y, z), P0 = prims[p]; if (d < best) { best = d; bp = p; }
      let w = Math.exp(-Math.max(d, 0) / SIG); if (P0.side) w *= Math.min(1, Math.max(0, (P0.side * x + 0.015) / 0.03));
      if (w > bw[bone[p]]) bw[bone[p]] = w;
    }
    let tot = 0; for (let s = 0; s < 4; s++) { let m2 = 0, mi = 0; for (let b = 0; b < bw.length; b++) if (bw[b] > m2) { m2 = bw[b]; mi = b; } si[i * 4 + s] = mi; sw[i * 4 + s] = m2; tot += m2; bw[mi] = 0; }
    if (tot <= 0) { si[i * 4] = bone[bp]; sw[i * 4] = 1; tot = 1; }
    for (let s = 0; s < 4; s++) sw[i * 4 + s] /= tot;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(out.nor), 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); geo.setIndex(out.ind);
  // where the skin surface is along a ray from inside a joint, in that joint's own space: used to seat eyes, brows and the belt
  const BW = {}; for (const b of BONES) BW[b] = J[b].matrixWorld.clone();
  const surf = (bn, ox, oy, oz, dx, dy, dz) => { let a = 0, b = 0.45; for (let i = 0; i < 20; i++) { const u = (a + b) / 2; v.set(ox + dx * u, oy + dy * u, oz + dz * u).applyMatrix4(BW[bn]); if (f(v.x, v.y, v.z) < 0) a = u; else b = u; } return (a + b) / 2; };
  return { geo, nv, surf, front: (x, y) => surf('head', x, y, 0, 0, 0, 1), side: (y, z) => surf('head', 0, y, z, 1, 0, 0) };
}
// A stand-alone surface in head space, for things that grow on the face: beards and moustaches follow the jaw they sit on.
function fieldMesh(key, g, mn, mx, cell) {
  if (GC[key]) return GC[key];
  const out = { pos: [], nor: [], ind: [] }; nets(g, g, mn, mx, cell, null, out);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out.pos), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(out.nor), 3)); geo.setIndex(out.ind);
  return GC[key] = geo;
}
// Short spiked hair, sculpted. A close layer grows out of the scalp, feathered away to nothing at the hairline so no edge
// stands off the head, and a few big tapered spikes rise out of it across the top.
function hairGeo(cell) {
  const key = 'hair-spikes' + cell; if (GC[key]) return GC[key];
  const C = SKULL.C, R = SKULL.R;
  const sm = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const skull = skullD;
  const thick = (x, y, z) => { // how deep the hair is at each point of the scalp; below zero means bare skin
    const ax = Math.abs(x), side = sm(-0.02, 0, z) * (1 - sm(0.012, 0.028, z)); // the strip in front of each ear
    const front = 0.232 + 0.095 * sm(0.04, 0.105, z) + 0.012 * sm(0.055, 0.1, ax) * sm(0.06, 0.11, z) - 0.04 * side, nape = 0.13 + 0.05 * sm(-0.12, -0.03, z);
    const ear = Math.hypot((ax - 0.148) / 0.05, (y - 0.198) / 0.058, (z + 0.028) / 0.048), top = sm(0.26, 0.38, y);
    return -0.008 + sm(-0.01, 0.035, y - (z > -0.03 ? front : nape)) * sm(0.95, 1.5, ear) * (0.014 + 0.008 * top);
  };
  // spikes: twenty-four tufts, all swept toward the front. Each is three strands that start side by side on the scalp and run
  // together into one point, so it reads as a wide, flat, carved spike with a groove or two along it.
  const spikes = [], unit = v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }, V = f => [0, 1, 2].map(f);
  let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tuft = (dir, len, w, stand = 0.22) => {
    const d = unit(dir), q = V(i => C[i] + d[i] * R[i]), o = -skull(q[0], q[1], q[2]), root = V(i => q[i] + d[i] * o), n = unit(V(i => d[i] / R[i]));
    // forward, laid along the scalp: on the back of the head that means up and over, at the front it means out past the hairline
    const F = [0.14 * (rnd() - 0.5) + 0.1 * d[0], 0.32, 1], fn = F[0] * n[0] + F[1] * n[1] + F[2] * n[2], c = fn > 0 ? 0.45 : 1, l = unit(V(i => F[i] - c * fn * n[i]));
    const aim = unit(V(i => n[i] * stand + l[i])), side = unit([n[1] * aim[2] - n[2] * aim[1], n[2] * aim[0] - n[0] * aim[2], n[0] * aim[1] - n[1] * aim[0]]); len *= 0.92 + 0.16 * rnd();
    for (const e of [-1, 0, 1]) { const r0 = w * (e ? 0.82 : 1), short = e ? 0.86 : 1, N = 8; let a = null, ra = 0;
      const p0 = V(i => root[i] + side[i] * e * w * 1.15 - n[i] * r0 * 0.5), p1 = V(i => root[i] + side[i] * e * w * 0.8 + n[i] * len * stand + aim[i] * len * 0.35), p2 = V(i => root[i] + aim[i] * len * short + side[i] * e * w * 0.2);
      for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, b = V(j => u * u * p0[j] + 2 * u * t * p1[j] + t * t * p2[j]), r = 0.003 + (r0 - 0.003) * (1 - Math.pow(t, 1.4)); if (a) spikes.push([a, b, ra, r, [1, 1, 1], 0.005]); a = b; ra = r; } }
  };
  // where each tuft stands, as a direction from the middle of the skull, in rows from the hairline back
  for (const d of [[-0.2, 0.68, 0.7], [0.2, 0.68, 0.7], [-0.58, 0.6, 0.55], [0.58, 0.6, 0.55]]) tuft(d, 0.11, 0.021, 0.5);                                  // over the forehead
  for (const d of [[0, 0.85, 0.52], [-0.4, 0.8, 0.44], [0.4, 0.8, 0.44], [-0.74, 0.62, 0.28], [0.74, 0.62, 0.28]]) tuft(d, 0.115, 0.022, 0.46);                   // behind them
  for (const d of [[-0.22, 0.97, 0.14], [0.2, 0.97, 0.1], [-0.62, 0.78, 0.06], [0.6, 0.8, 0.02]]) tuft(d, 0.115, 0.022, 0.4);                  // across the top
  for (const d of [[-0.3, 0.9, -0.32], [0.3, 0.9, -0.3], [-0.7, 0.66, -0.28], [0.7, 0.66, -0.28]]) tuft(d, 0.105, 0.021, 0.34);                                   // crown
  for (const d of [[-0.2, 0.7, -0.68], [0.22, 0.7, -0.68], [-0.66, 0.48, -0.58], [0.66, 0.48, -0.58]]) tuft(d, 0.095, 0.021, 0.28);          // upper back
  for (const d of [[0, 0.4, -0.92], [-0.4, 0.3, -0.87], [0.4, 0.3, -0.87]]) tuft(d, 0.085, 0.02, 0.22);                                                         // back
  const L = compile({ head: { matrixWorld: new THREE.Matrix4() } }, spikes.map(p => ({ bone: 'head', a: p[0], b: p[1], ra: p[2], rb: p[3], s: p[4], k: p[5], op: 'add' })));
  const g = (x, y, z) => { const b = skull(x, y, z) - thick(x, y, z); if (b > 0.14 || b < -0.05) return b; const l = L.f(x, y, z), k = 0.014, h = k - Math.abs(b - l); return h > 0 ? Math.min(b, l) - h * h / (4 * k) : Math.min(b, l); };
  const out = { pos: [], nor: [], ind: [] }; nets(g, g, [C[0] - R[0] - 0.1, 0.1, C[2] - R[2] - 0.1], [C[0] + R[0] + 0.1, C[1] + R[1] + 0.12, C[2] + R[2] + 0.1], cell, null, out);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out.pos), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(out.nor), 3)); geo.setIndex(out.ind);
  return GC[key] = geo;
}
// Clothing is drawn on the skin per pixel, not per vertex, so every edge is a clean line whatever the mesh looks like.
// Each garment edge is a simple shape in the body's rest pose: a cut across an arm or leg, a level line at the waist,
// a ring round the neck, a circle round the shoulder. A darker band just inside each edge reads as a hem or cuff.
const BODY_GLSL = `
uniform vec3 uSh[2]; uniform vec3 uArmDir[2]; uniform vec3 uHip[2]; uniform vec3 uLegDir[2]; uniform vec3 uNeck;
uniform vec4 uArm;  // where the arm starts, its radius, first colour change, second colour change
uniform vec4 uLeg;  // where the leg starts, crotch height, first colour change, second colour change
uniform vec4 uMisc; // waist height, collar drop, collar slope, armhole radius
uniform vec4 uTrim; // sleeve edge, leg edge, collar trim on/off, trim width
uniform vec4 uMouth; // centre of the mouth and its half-width (0 = none)
uniform vec3 cLip;
uniform vec4 uHead; // where the head joint is, and its scale (0 = no eyebrows)
uniform vec3 cBrow;
uniform vec3 cSkin; uniform vec3 cChest; uniform vec3 cPelvis; uniform vec3 cUpper; uniform vec3 cFore; uniform vec3 cHand; uniform vec3 cThigh; uniform vec3 cShin; uniform vec3 cFoot;
varying vec3 vBind;
float aa(float x) { float w = fwidth(x) * 0.75 + 1e-5; return smoothstep(-w, w, x); }
float band(float x, float edge, float w) { return aa(x - (edge - w)) * (1.0 - aa(x - edge)); }
vec3 bodyColour(vec3 p) {
  vec3 col = mix(cPelvis, cChest, aa(p.y - uMisc.x));
  int side = p.x > 0.0 ? 0 : 1;
  { vec3 v = p - uHip[side]; float t = dot(v, uLegDir[side]);
    float m = aa(t - uLeg.x) * aa(uLeg.y - p.y);
    vec3 lc = mix(mix(cThigh, cShin, aa(t - uLeg.z)), cFoot, aa(t - uLeg.w));
    lc *= 1.0 - 0.32 * band(t, uTrim.y, uTrim.w) * step(0.0, uTrim.y);
    col = mix(col, lc, m); }
  { vec3 v = p - uSh[side]; float t = dot(v, uArmDir[side]); float r = length(v - uArmDir[side] * t), d = length(v);
    float m = aa(t - uArm.x) * aa(uArm.y - r);
    vec3 ac = mix(mix(cUpper, cFore, aa(t - uArm.z)), cHand, aa(t - uArm.w));
    ac *= 1.0 - 0.32 * band(t, uTrim.x, uTrim.w) * step(0.0, uTrim.x);
    col = mix(col, ac, m);
    float hole = step(0.001, uMisc.w) * (1.0 - m);
    col *= 1.0 - 0.32 * band(-d, -uMisc.w, uTrim.w) * hole;
    col = mix(col, cSkin, aa(uMisc.w - d) * hole); }
  { float f = max(p.y - (uNeck.y + uMisc.y + uMisc.z * length(p.xz - uNeck.xz)), p.y - uNeck.y + 0.012); // cloth never climbs onto the head
    col *= 1.0 - 0.32 * band(f, 0.0, uTrim.w) * uTrim.z;
    col = mix(col, cSkin, aa(f)); }
  if (uHead.w > 0.0) { vec3 q = (p - uHead.xyz) / uHead.w; float t = (abs(q.x) - 0.024) / 0.07, yc = 0.2555 + 0.011 * t * (1.3 - t); // eyebrows: thick by the nose, rising, then thinning to the outer end
    col = mix(col, cBrow, aa(mix(0.0125, 0.0055, t) - abs(q.y - yc)) * aa(t) * aa(1.0 - t) * step(0.06, q.z)); }
  if (uMouth.w > 0.0) { vec3 q = (p - uMouth.xyz) / uMouth.w; float u = clamp(q.x, -1.0, 1.0), in1 = max(1.0 - u * u, 0.0), fr = aa(q.z + 1.0) * aa(1.0 - abs(q.x)); // lips: measured in mouth half-widths
    float top = 0.31 * pow(in1, 0.75) - 0.06 * exp(-u * u / 0.026), bot = -0.42 * pow(in1, 0.85), line = -0.03 * u * u; // the bow of the upper lip, the fuller lower lip, the line between
    col = mix(col, cLip * (q.y > line ? 0.9 : 1.0), aa(top - q.y) * aa(q.y - bot) * fr);
    col = mix(col, cLip * 0.3, aa(0.068 * (1.0 - 0.5 * u * u) - abs(q.y - line)) * aa(1.04 - abs(q.x)) * aa(q.z + 1.0)); }
  return col;
}
`;
function bodyMaterial(U) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' }), uni = {}; for (const k in U) uni[k] = { value: U[k] }; m.defines = { NO_SEE: 1 }; // people are never cut away from in front of the hero (sight.js)
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = 'varying vec3 vBind;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vBind = position;');
    sh.fragmentShader = BODY_GLSL + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= bodyColour(vBind);');
  };
  m.customProgramCacheKey = () => 'seamless-body';
  return m;
}
// Body types. Half-widths of shoulders (sw), chest (cw), waist (ww) and hips (hw); limb thickness; shoulder and chest mass; gut.
export const BUILDS = {
  average: { sw: 0.212, cw: 0.16, ww: 0.126, hw: 0.128, limb: 0.053, arm: 1.12, thigh: 0.98, calf: 1.08, neck: 0.058, legX: 0.086, hand: 1, foot: 1, depth: 0.72, tall: 1, girdle: 0.048, pec: 0.55, delt: 0.6, belly: 0, jaw: 0.08, leg: 1.05, groin: 1, seat: 1, hipDrop: 0.02 },
  slim: { sw: 0.176, cw: 0.124, ww: 0.105, hw: 0.139, limb: 0.044, arm: 0.98, thigh: 0.95, calf: 0.98, neck: 0.049, legX: 0.083, hand: 0.98, foot: 1.0, depth: 0.71, tall: 1.035, girdle: 0.036, pec: 0, delt: 0, belly: 0, jaw: 0.072 },
  athletic: { sw: 0.208, cw: 0.154, ww: 0.118, hw: 0.149, limb: 0.055, arm: 1.09, thigh: 1.01, calf: 1.03, neck: 0.062, legX: 0.092, hand: 1.08, foot: 1.06, depth: 0.76, tall: 1.04, girdle: 0.05, pec: 0.7, delt: 1.12, belly: 0, jaw: 0.083 },
  brawny: { sw: 0.232, cw: 0.174, ww: 0.138, hw: 0.166, limb: 0.065, arm: 1.15, thigh: 0.99, calf: 1.04, neck: 0.074, legX: 0.099, hand: 1.18, foot: 1.12, depth: 0.83, tall: 1.06, girdle: 0.065, pec: 0.95, delt: 1.26, belly: 0, jaw: 0.088 },
  heavy: { sw: 0.216, cw: 0.17, ww: 0.176, hw: 0.2, limb: 0.063, arm: 1.09, thigh: 1.03, calf: 1.04, neck: 0.077, legX: 0.109, hand: 1.12, foot: 1.1, depth: 0.97, tall: 1.0, girdle: 0.054, pec: 0.55, delt: 0, belly: 0.98, jaw: 0.102 },
};
// Character styles: each one reshapes the same build into a different kind of figure (lengths, head size, hands and feet, face).
// Numbers multiply the build's own values.
export const STYLES = {
  grounded: {},
  heroic: { sw: 1.14, cw: 1.08, ww: 0.9, hw: 0.95, limb: 1.1, fore: 1.32, hand: 1.55, foot: 1.4, head: 1.1, leg: 0.95, armLen: 1.04, neck: 1.1, jaw: 1.15, girdle: 1.25, pec: 1.15, delt: 1.15, calf: 1.1, nose: 1.15, brow: 1.5 },
  toon: { sw: 0.82, cw: 0.85, ww: 0.95, limb: 0.95, fore: 1.1, hand: 1.35, foot: 1.35, head: 1.75, leg: 0.6, torso: 0.72, armLen: 0.72, neck: 0.8, jaw: 0.95, girdle: 0.8, pec: 0, delt: 0, eye: 1.9, nose: 0.6, brow: 0.9 },
  gaunt: { sw: 0.86, cw: 0.84, ww: 0.84, hw: 0.9, limb: 0.74, fore: 0.95, hand: 1.15, foot: 1.1, head: 0.94, leg: 1.2, torso: 1.04, armLen: 1.2, neck: 0.78, jaw: 0.72, girdle: 0.75, pec: 0.3, delt: 0.8, depth: 0.88, eye: 0.85, nose: 1.35, brow: 1.1 },
  storybook: { sw: 1.05, cw: 1.1, ww: 1.2, hw: 1.15, limb: 1.15, fore: 1.15, hand: 1.4, foot: 1.35, head: 1.3, leg: 0.68, torso: 0.95, armLen: 0.9, neck: 1.1, jaw: 1.2, pec: 0.8, eye: 1.2, nose: 1.7, brow: 1.4 },
};
export function buildHumanoid(o) {
  const kind = o.kind || 'human', app = o.app || {}, gear = o.gear || {};
  const human = kind === 'human', build = human ? (BUILDS[app.build] ? app.build : 'average') : '';
  const bulk = kind === 'grunt' ? 0.72 : kind === 'brute' ? 1.32 : 1;
  const mats = [];
  const L = (c, e) => { const m = new THREE.MeshLambertMaterial({ color: c }); m.defines = { NO_SEE: 1 }; if (e) { m.emissive = new THREE.Color(e); } mats.push(m); return m; };
  const gpiece = s => GEAR[s][gear[s] || 0] || GEAR[s][0], gid = s => human ? (gpiece(s).as || gpiece(s).id) : (gear[s] || 'none'); /* a tiered piece is drawn as the piece it is a kind of (as), in its own metal */
  const worn = human ? ['body', 'head', 'legs', 'hands', 'feet'].map(gpiece).filter(g => g.tier && (g.wt === 'plate' || g.wt === 'mail')).sort((a, b) => b.tier - a.tier)[0] : null, mcol = worn ? worn.tint : '#8d9299', dcol = worn ? '#' + new THREE.Color(worn.tint).multiplyScalar(0.62).getHexString() : '#555a62';
  const M = {
    skin: L(human ? (app.skinCol || SKIN[app.skin ?? 1]) : kind === 'grunt' ? '#d6ceb4' : '#3a3540'),
    hair: L(human ? HAIRC[app.hairc ?? 1] : '#222'),
    dye: L(human ? CLOTH[app.topc ?? 0] : kind === 'brute' ? '#a01f1f' : '#7a3f36'),
    cloth: L(human ? CLOTH[app.legsc ?? 3] : '#39342f'), shoe: L(human ? SHOEC[app.feetc ?? 0] : '#33241a'),
    trim: L(human ? '#7a6a4c' : '#5a5040'), leather: L('#5b3f29'), dleather: L('#33241a'),
    metal: L(kind === 'brute' ? '#7b7482' : mcol), dmetal: L(kind === 'brute' ? '#4a4452' : dcol),
    gold: L('#d6a94a'), wood: L('#6a4a2c'), eye: L('#16110e'), lip: L('#b5454f'), white: L('#f1ede4'),
    glow: new THREE.MeshBasicMaterial({ color: kind === 'brute' ? '#ff7a22' : kind === 'grunt' ? '#ff5a2a' : '#7fd0ff' }),
    blade: L(kind === 'grunt' ? '#cdbfae' : kind === 'brute' ? '#8a8490' : '#cfd6dc', kind === 'brute' ? '#000000' : null),
  };
  mats.push(M.glow); M.hair.side = THREE.DoubleSide;
  const style = human && STYLES[app.style] ? app.style : human ? 'grounded' : '';
  const P = human ? { fore: 1, head: 1, leg: 1, torso: 1, armLen: 1, eye: 1, nose: 1, brow: 1, ...BUILDS[build], face: 1 }
    : { sw: 0.2 * (bulk > 1 ? 1.25 : 0.95), cw: 0.155 * bulk, ww: 0.132 * bulk, hw: 0.158 * bulk, limb: 0.056 * bulk, arm: 1, thigh: 1, calf: 1, neck: 0.056 * bulk, legX: 0.092 * bulk, hand: bulk, foot: bulk, depth: 0.74, tall: 1, girdle: 0.05 * bulk, pec: 0, delt: 0, belly: 0, jaw: 0.074, face: 0, fore: 1, head: 1, leg: 1, torso: 1, armLen: 1, eye: 1, nose: 1, brow: 1 };
  if (human) P.head *= 0.8; // a head in more natural proportion to the body
  if (style) for (const k in STYLES[style]) P[k] *= STYLES[style][k];
  const hipDrop = P.hipDrop == null ? 0.04 : P.hipDrop, hipY = hipDrop + 0.84 * P.leg + 0.022 + 0.032 * P.foot; // hip height that puts the soles on the ground
  const root = new THREE.Group(), spin = grp(root, 0, hipY, 0), rig = grp(spin, 0, -hipY, 0);
  rig.scale.setScalar(P.tall);
  const J = { spin, rig };
  const body = gid('body'), legs = gid('legs'), hands = gid('hands'), feet = gid('feet'), head = gid('head'), back = gid('back'), neck = gid('neck'), ring = gid('ring');
  // Plain clothes show wherever no armour is worn.
  const top = human ? app.top || 'shirt' : null, bottom = human ? app.legs || 'trousers' : null, shoes = human ? app.feet || 'boots' : null, plain = human && body === 'none';
  const chestM = { leather: M.leather, chain: M.metal, plate: M.metal }[body] || M.dye;
  const sleeveM = { leather: M.dleather, chain: M.dmetal, rags: M.skin, plate: M.metal }[body] || (plain && top === 'vest' ? M.skin : M.dye);
  const handM = { gloves: M.dleather, gauntlets: M.metal, wraps: M.trim }[hands] || M.skin;
  const foreM = body === 'robe' || body === 'chain' || body === 'plate' ? sleeveM : plain && top === 'shirt' && hands === 'none' ? M.dye : handM;
  const legGearM = { leather: M.leather, plate: M.metal, bone: M.skin }[legs];
  const thighM = legGearM || M.cloth;
  const footM = { sabatons: M.dmetal, bone: M.skin }[feet] || (human ? (shoes === 'bare' ? M.skin : M.shoe) : M.dleather);
  const shinM = feet === 'sabatons' ? footM : legGearM || (human && bottom !== 'trousers' ? M.skin : M.cloth);
  const pelvisM = legGearM || M.cloth;

  // joints
  J.hips = grp(rig, 0, hipY, 0); J.spine = grp(J.hips, 0, 0.06, 0); J.chest = grp(J.spine, 0, 0.3 * P.torso, 0); J.head = grp(J.chest, 0, 0.32 * P.torso, 0); // the back bends in two places: at the waist, and under the ribs
  J.head.scale.setScalar(P.head);
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R';
    J['leg' + n] = grp(J.hips, s * P.legX, -hipDrop, 0); J['shin' + n] = grp(J['leg' + n], 0, -0.42 * P.leg, 0); J['foot' + n] = grp(J['shin' + n], 0, -0.42 * P.leg, 0);
    J['sh' + n] = grp(J.chest, s * P.sw * 0.3, 0.32 * P.torso - 0.1, 0); J['arm' + n] = grp(J['sh' + n], s * P.sw * 0.7, 0, 0); // the arm hangs from a shoulder that can itself lift and roll
    J['fore' + n] = grp(J['arm' + n], 0, -0.28 * P.armLen, 0); J['hand' + n] = grp(J['fore' + n], 0, -0.28 * P.armLen, 0);
  }
  // the body: one blended, skinned surface, generated once per build and reused
  bindPose(J, true); root.updateMatrixWorld(true);
  // Finer mesh for close-up test renders, lighter ones in play where characters are small on screen.
  const cell = human ? (o.fine ? 0.022 : 0.03) : kind === 'grunt' ? 0.034 : 0.034, headCell = human ? (o.fine ? 0.0075 : 0.012) : kind === 'grunt' ? 0.022 : 0.019, key = kind + build + style + cell;
  const shape = SHAPES[key] || (SHAPES[key] = buildShape(J, bodyPrims(P), cell, headCell));
  const geo = shape.geo.clone();
  // where each garment edge sits, measured in the rest pose
  const wp = j => J[j].getWorldPosition(new THREE.Vector3()), dir = (a, b) => wp(b).sub(wp(a)).normalize(), sc = P.tall, A = P.armLen * sc, G = P.leg * sc, cl = m => m.color;
  const tunic = plain && top === 'tunic', vest = plain && top === 'vest', shirt = plain && top === 'shirt' && hands === 'none';
  const shorts = human && legs === 'none' && bottom === 'shorts', boots = human && feet === 'none' && shoes === 'boots', ownLegs = human && legs === 'none';
  const sleeveEnd = shirt ? 0.535 * A : tunic ? 0.17 * A : -1; // long sleeves stop at the wrist, tunic sleeves above the elbow
  const legCut1 = shorts ? 0.27 * G : 0.42 * G, legCut2 = boots ? 0.59 * G : 0.84 * G - 0.05 * sc;
  M.body = bodyMaterial({
    uSh: [wp('armL'), wp('armR')], uArmDir: [dir('armL', 'foreL'), dir('armR', 'foreR')], uHip: [wp('legL'), wp('legR')], uLegDir: [dir('legL', 'shinL'), dir('legR', 'shinR')], uNeck: wp('head'),
    uArm: new THREE.Vector4(0.045 * sc, P.limb * 1.8 * sc + 0.02, tunic ? sleeveEnd : 0.28 * A, shirt ? sleeveEnd : 0.53 * A),
    uLeg: new THREE.Vector4(0.05 * sc, wp('legL').y + 0.02, legCut1, legCut2),
    uMisc: new THREE.Vector4(wp('spine').y + 0.04 * sc, (vest ? -0.165 : -0.075) * sc, 1.0, vest ? P.limb * 2.15 * sc : 0),
    uMouth: human ? new THREE.Vector4().copy(J.head.localToWorld(new THREE.Vector3(0, FACE.mouthY, shape.front(0, FACE.mouthY)))).setW(FACE.mouth * P.head * sc) : new THREE.Vector4(0, 0, 0, 0),
    cLip: cl(M.skin).clone().multiply(new THREE.Color(0.86, 0.64, 0.6)),
    uHead: human ? new THREE.Vector4().copy(wp('head')).setW(P.head * sc) : new THREE.Vector4(0, 0, 0, 0), cBrow: cl(M.hair),
    uTrim: new THREE.Vector4(sleeveEnd, shorts ? legCut1 : ownLegs && !boots ? legCut2 : -1, plain ? 1 : 0, 0.02 * sc),
    cSkin: cl(M.skin), cChest: cl(chestM), cPelvis: cl(pelvisM), cUpper: cl(sleeveM), cFore: cl(foreM), cHand: cl(handM), cThigh: cl(thighM), cShin: cl(shinM), cFoot: cl(footM),
  });
  mats.push(M.body);
  const skin = new THREE.SkinnedMesh(geo, M.body); skin.castShadow = true; skin.frustumCulled = false; root.add(skin);
  skin.bind(new THREE.Skeleton(BONES.map(b => J[b])), new THREE.Matrix4());
  bindPose(J, false);

  // things worn over the body
  for (const s of [1, -1]) {
    const shin = J['shin' + (s > 0 ? 'L' : 'R')];
    if (legs === 'plate') mesh(shin, sph(P.limb * 1.5, 8, 6), M.dmetal, 0, 0, 0.03);
    if (human && feet === 'none' && shoes === 'boots') { const cuff = mesh(shin, tor(P.limb * 1.02, 0.011), M.shoe, 0, -0.165 * P.leg, -0.006, false); cuff.rotation.x = Math.PI / 2; }
  }
  { const wx = shape.surf('spine', 0, 0.04, 0, 1, 0, 0), wz = shape.surf('spine', 0, 0.04, 0, 0, 0, 1), t = 0.017; // the belt hugs the waist as built
    const avg = (wx + wz) / 2, bt = mesh(J.spine, new THREE.TorusGeometry(1, t / avg, 6, 28), body === 'robe' ? M.trim : M.dleather, 0, 0.04, 0, false); bt.rotation.x = Math.PI / 2; bt.scale.set(wx + t * 0.3, wz + t * 0.3, avg * 1.5);
    mesh(J.spine, rbox(0.05, 0.045, 0.02, 0.008), M.gold, 0, 0.04, wz + t + 0.004, false); }
  if ((plain && top === 'tunic') || body === 'rags') {
    const hz = Math.max(0.88, P.depth * 1.12);
    mesh(J.hips, lathe([[P.hw * 1.5, -0.3], [P.hw * 1.44, -0.18], [P.hw * 1.34, -0.06], [P.ww * 1.2, 0.07], [P.ww * 1.12, 0.1]], 20), M.dye).scale.z = hz;
    if (plain) { const tm = L('#000000'); tm.color.copy(M.dye.color).multiplyScalar(0.68); mesh(J.hips, lathe([[P.hw * 1.512, -0.302], [P.hw * 1.5, -0.278]], 20, 0, Math.PI * 2, 2), tm, 0, 0, 0, false).scale.z = hz; } // hem band, matching the cuffs
  }
  if (body === 'robe') { const sk = mesh(J.hips, cyl(P.hw * 1.02, P.hw * 1.75, 0.78, 10), M.dye, 0, -0.36, 0); sk.scale.z = 0.8; mesh(J.spine, box(0.09, 0.5, 0.02), M.trim, 0, 0.3, P.cw * 0.63, false); }
  if (body === 'chain') { mesh(J.spine, box(P.cw * 1.1, 0.72, 0.03), M.dye, 0, 0.16, P.cw * 0.62, false); mesh(J.spine, box(P.cw * 1.1, 0.04, 0.035), M.trim, 0, -0.2, P.cw * 0.62, false); }
  if (body === 'leather') { const st = mesh(J.spine, box(0.07, 0.62, 0.03), M.dye, 0, 0.3, P.cw * 0.6, false); st.rotation.z = 0.55; }
  if (body === 'plate') { mesh(J.spine, rbox(P.cw * 1.5, 0.3, 0.09, 0.03), M.dmetal, 0, 0.38, P.cw * 0.6); mesh(J.spine, box(0.05, 0.28, 0.07), M.glow, 0, 0.36, P.cw * 0.66, false); mesh(J.hips, lathe([[P.hw * 1.55, -0.3], [P.hw * 1.4, -0.2], [P.hw * 1.16, -0.05], [P.hw * 1.08, 0.06]], 12), M.dmetal).scale.z = 0.78; }
  if (body === 'chain' || body === 'plate' || body === 'leather') for (const s of body === 'leather' ? [1] : [1, -1]) { const p = mesh(J.spine, sph(0.115 * bulk, 10, 8), body === 'leather' ? M.dleather : M.metal, s * (P.sw + 0.02), 0.54, 0); p.scale.y = 0.75; if (kind === 'brute') { const sp = mesh(J.spine, cone(0.05, 0.22, 6), M.dmetal, s * (P.sw + 0.1), 0.66, 0); sp.rotation.z = -s * 0.5; } }
  // face: each feature is seated on the skin surface
  // face: the nose, ears, jaw and sockets are sculpted into the skin; eyes and brows are set into it here
  const hr = kind === 'brute' ? 0.16 : 0.165, fz = (x, y) => shape.front(x, y), ez = fz(0.06, 0.213);
  for (const s of [1, -1]) {
    if (!human) { const g = mesh(J.head, sph(0.022, 10, 8), M.glow, s * 0.06, 0.213, ez - 0.006, false); g.scale.set(1.1, 0.85, 0.7); continue; }
    // the eye is a large ball set well back in the socket, so only an almond-shaped part of it shows between the lids
    const ex = FACE.eyeX, ey = FACE.eyeY, fl = fz(ex, ey), er = 0.03, deep = 0.022, show = Math.sqrt(er * er - deep * deep);
    const eb = mesh(J.head, sph(er, 14, 10), M.white, s * ex, ey, fl - deep, false); eb.scale.set(1.2, 0.62, 1);
    const ir = mesh(J.head, sph(0.0118, 10, 8), M.eye, s * (ex - 0.001), ey, fl - deep + er - 0.0012, false); ir.scale.set(1, 1, 0.3);
    const lash = mesh(J.head, tor(show, 0.0022, Math.PI), M.eye, s * ex, ey, fl + 0.0015, false); lash.scale.set(1.2, 0.62, 1); // the line of the upper lid
  }
  if (human) {
    if (head !== 'hood' && head !== 'helm' && app.hair !== 'bald') mesh(J.head, hairGeo(o.fine ? 0.0075 : 0.0155), M.hair);
    if (app.face) {
      // full beard: a layer grown out of the jaw, chin and upper lip, feathered away along its upper line and round the lips
      const HF = headField(), sm = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
      const field = (x, y, z) => { const ax = Math.abs(x), line = ax < 0.056 && z > 0.11 ? 0.153 : 0.205 - 0.08 * sm(0, 0.1, z); // its upper line: under the nose in front, sloping up to the ear at the side
        let t = sm(0, 0.022, line - y) * sm(0, 0.02, z + 0.03); if (z > 0.1) t *= sm(0.95, 1.4, Math.hypot(x / (FACE.mouth + 0.004), (y - FACE.mouthY) / 0.016));
        return HF.f(x, y, z) - 0.013 * t + 0.003 * (1 - t); };
      mesh(J.head, fieldMesh('beard' + (o.fine ? 'f' : ''), field, [-0.14, 0.02, -0.05], [0.14, 0.215, 0.19], o.fine ? 0.0065 : 0.0105), M.hair);
    }
  }
  if (head === 'hood') { const h = mesh(J.head, cap(hr * 1.22, 2.05), M.dye, 0, 0.2, -0.02); h.rotation.x = -0.42; const t = mesh(J.head, cone(0.11, 0.2, 6), M.dye, 0, 0.3, -0.16); t.rotation.x = -1.9; mesh(J.head, cyl(0.15 * bulk, 0.2 * bulk, 0.12, 8), M.dye, 0, 0.0, 0); }
  if (head === 'helm') { const h = mesh(J.head, cap(hr * 1.16, 1.75), M.metal, 0, 0.21, 0); h.rotation.x = -0.2; mesh(J.head, box(0.03, 0.16, 0.03), M.dmetal, 0, 0.2, hr * 1.1, false); mesh(J.head, tor(hr * 1.1, 0.014), M.dmetal, 0, 0.17, 0).rotation.x = Math.PI / 2 - 0.2; }
  if (head === 'circlet') { mesh(J.head, tor(hr * 1.03, 0.012), M.gold, 0, 0.27, 0, false).rotation.x = Math.PI / 2 - 0.15; mesh(J.head, sph(0.02, 6, 4), M.glow, 0, 0.275, hr * 1.02, false); }
  if (head === 'hat') { mesh(J.head, cyl(0.3, 0.3, 0.02, 12), M.dye, 0, 0.3, 0).rotation.x = -0.08; const c = mesh(J.head, cone(0.15, 0.42, 8), M.dye, 0, 0.5, -0.03); c.rotation.x = -0.25; mesh(J.head, cyl(0.152, 0.155, 0.04, 8), M.trim, 0, 0.325, 0, false); }
  if (head === 'horned') { const h = mesh(J.head, cap(hr * 1.25, 2.3), M.metal, 0, 0.2, 0); h.rotation.x = -0.1; mesh(J.head, box(0.2, 0.03, 0.03), M.glow, 0, 0.2, hr * 1.2, false); for (const s of [1, -1]) { const c = mesh(J.head, cone(0.05, 0.36, 6), M.dmetal, s * 0.2, 0.42, 0); c.rotation.z = -s * 0.45; } }
  if (neck !== 'none' && human) { mesh(J.spine, tor(0.085, 0.009), M.gold, 0, 0.6, 0.01, false).rotation.x = Math.PI / 2 + 0.35; mesh(J.spine, sph(0.024, 6, 4), new THREE.MeshBasicMaterial({ color: { vigor: '#ff4a4a', sapphire: '#4a8cff', amber: '#ff9a2a' }[neck] }), 0, 0.54, P.cw * 0.63 + 0.02, false); }
  // worn on the arms and hands
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', fore = J['fore' + n], hand = J['hand' + n];
    if (hands === 'gauntlets') mesh(fore, cyl(P.limb * 1.25, P.limb * 1.0, 0.14, 8), M.metal, 0, -0.18, 0);
    if (hands === 'wraps') mesh(fore, cyl(P.limb * 1.0, P.limb * 1.0, 0.03, 8), M.glow, 0, -0.2, 0, false);
    if (ring !== 'none' && s < 0 && human) mesh(hand, box(0.085, 0.02, 0.1), new THREE.MeshBasicMaterial({ color: { might: '#ff6a3a', swift: '#7dff8a', focus: '#8a9aff' }[ring] }), 0, -0.07, 0, false);
  }
  // back
  const sw = P.sw, cw = P.cw;
  J.cape = grp(J.spine, 0, 0.62 * P.torso - 0.06, -cw * 0.6 - 0.02); let cloth = null;
  if (back === 'crest') { // the town's cape: a real cloak. It rests on the shoulders, is pinned at the collarbones, falls in pleats to the calf and moves as cloth does (flowCape).
    const NX = 12, NY = 16, n = (NX + 1) * (NY + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), rest = new Float32Array(n * 3), idx = [], front = cw * 1.2 + 0.05;
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const u = i / NX * 2 - 1, v = j / NY, k = (j * (NX + 1) + i) * 3, au = Math.abs(u), top = Math.pow(1 - Math.min(1, v / 0.22), 2); // top: how much this part lies on the shoulders
      const x = u * (sw * 1.04 + 0.24 * v) * (1 - 0.1 * top * au), pleat = Math.cos(u * Math.PI * 3.5) * 0.045 * Math.min(1, v * 2.2);
      rest[k] = x; rest[k + 1] = -(0.0 + 1.06 * v) * (1 - 0.07 * au * au * v) - 0.05 * au * au * (1 - v) + 0.035 * top * (1 - au); rest[k + 2] = front * Math.pow(au, 2.4) * top - 0.02 - 0.09 * v - pleat;
      uv[k / 3 * 2] = i / NX; uv[k / 3 * 2 + 1] = 1 - v;
      if (i < NX && j < NY) { const p = j * (NX + 1) + i; idx.push(p, p + NX + 1, p + 1, p + 1, p + NX + 1, p + NX + 2); }
    }
    pos.set(rest); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const cm = new THREE.MeshLambertMaterial({ map: capeCloth(), side: THREE.DoubleSide }); cm.defines = { NO_SEE: 1 }; mats.push(cm); const cl = new THREE.Mesh(geo, cm); cl.castShadow = true; cl.frustumCulled = false; J.cape.add(cl);
    cloth = { geo, rest, NX, NY, f: 0 };
    const gd = M.gold, roll = mesh(J.cape, new THREE.TorusGeometry(sw * 0.62, 0.04, 7, 16, Math.PI), L('#274d32'), 0, 0.03, 0.07); roll.rotation.set(Math.PI / 2, 0, Math.PI); roll.scale.set(1, 0.75, 0.8); // the rolled collar behind the neck
    for (const s of [1, -1]) { const br = grp(J.cape, s * sw * 0.74, -0.075, front - 0.045); mesh(br, cyl(0.038, 0.038, 0.016, 10), gd, 0, 0, 0, false).rotation.x = Math.PI / 2; mesh(br, cyl(0.022, 0.022, 0.02, 8), L('#2f5a3a'), 0, 0, 0.004, false).rotation.x = Math.PI / 2; mesh(br, new THREE.TorusGeometry(0.038, 0.007, 5, 12), gd, 0, 0, 0.008, false); } // a brooch at each collarbone
    const cord = mesh(J.cape, new THREE.TorusGeometry(sw * 0.74, 0.011, 5, 16, Math.PI), gd, 0, -0.075, front - 0.04, false); cord.rotation.z = Math.PI; cord.scale.y = 0.22; // and a cord between them
  }
  if (back === 'cape') { mesh(J.cape, box(sw * 2.1, 0.95, 0.025), M.dye, 0, -0.47, 0); mesh(J.cape, box(sw * 2.1, 0.05, 0.03), M.trim, 0, -0.92, 0, false); }
  if (back === 'tatter' || back === 'wcape') { const w = back === 'wcape' ? 1.25 : 0.62; for (let i = 0; i < 4; i++) { const c = mesh(J.cape, cone(sw * 0.62, w + (i % 2) * 0.16, 4), back === 'wcape' ? M.dye : M.cloth, (i - 1.5) * sw * 0.52, -(w + (i % 2) * 0.16) / 2, 0); c.rotation.x = Math.PI; c.scale.z = 0.14; } }
  if (back === 'quiver') { const q = grp(J.spine, -0.08, 0.3, -cw * 0.6 - 0.07); q.rotation.z = -0.45; mesh(q, cyl(0.055, 0.045, 0.5, 7), M.leather); for (let i = 0; i < 3; i++) { mesh(q, cyl(0.008, 0.008, 0.2, 4), M.wood, (i - 1) * 0.025, 0.33, 0, false); mesh(q, box(0.03, 0.06, 0.004), M.trim, (i - 1) * 0.025, 0.42, 0, false); } }
  // weapons
  const W = {};
  const swd = W.sword = grp(J.handR, 0, -0.07, 0);
  const big = kind === 'brute' ? 1.9 : 1;
  mesh(swd, box(0.055 * big, 0.018 * big, 0.78 * big), M.blade, 0, 0, 0.46 * big);
  mesh(swd, box(0.24 * big, 0.04, 0.05), human ? M.gold : M.dmetal, 0, 0, 0.06);
  mesh(swd, cyl(0.02, 0.02, 0.17 * big, 6), M.dleather, 0, 0, -0.03 * big).rotation.x = Math.PI / 2;
  if (kind === 'brute') W.edge = mesh(swd, box(0.012, 0.03, 0.78 * big), M.glow, 0.03 * big, 0, 0.46 * big, false);
  if (human) {
    const shd = W.shield = grp(J.foreL, 0.075, -0.15, 0);
    const d = mesh(shd, cyl(0.33, 0.33, 0.04, 12), M.wood); d.rotation.z = Math.PI / 2;
    const r = mesh(shd, tor(0.33, 0.025), M.metal, 0.005, 0, 0); r.rotation.y = Math.PI / 2;
    mesh(shd, sph(0.08, 8, 6), M.metal, 0.03, 0, 0);
    const bw = W.bow = grp(J.handL, 0, 0, 0);
    mesh(bw, bowGeo(), M.wood); mesh(bw, box(0.006, 0.006, 0.976), M.trim, 0, 0.18, 0, false);
    const bk = gpiece('off').book; if (bk) { const b = W.book = grp(J.handL, 0, -0.06, 0.06), cm = new THREE.MeshLambertMaterial({ color: (SCHOOLS[bk] || {}).cover || '#3f6f9a' }); b.rotation.x = 0.5; mesh(b, box(0.05, 0.26, 0.2), cm); mesh(b, box(0.036, 0.24, 0.205), M.cloth, 0, 0, 0.004, false); mesh(b, box(0.054, 0.06, 0.06), M.gold, 0, 0, 0, false); } /* the spellbook in the off hand (T033) */
    const stf = W.staff = grp(J.handR, 0, -0.07, 0);
    mesh(stf, cyl(0.022, 0.028, 1.5, 6), M.wood, 0, 0, 0.3).rotation.x = Math.PI / 2;
    mesh(stf, tor(0.07, 0.014), M.gold, 0, 0, 1.08).rotation.y = Math.PI / 2;
    W.orb = mesh(stf, sph(0.055, 8, 6), M.glow, 0, 0, 1.08, false);
    // tools, held like the sword: a hatchet, a pickaxe and a fishing rod with its line
    const hat = W.hatchet = grp(J.handR, 0, -0.07, 0); mesh(hat, cyl(0.016, 0.02, 0.56, 6), M.wood, 0, 0, 0.2).rotation.x = Math.PI / 2;
    mesh(hat, box(0.026, 0.1, 0.1), M.metal, 0, -0.045, 0.43); mesh(hat, box(0.012, 0.19, 0.08), M.blade, 0, -0.13, 0.43); mesh(hat, cyl(0.022, 0.022, 0.07, 6), M.dleather, 0, 0, -0.04).rotation.x = Math.PI / 2;
    const pk = W.pickaxe = grp(J.handR, 0, -0.07, 0); mesh(pk, cyl(0.018, 0.022, 0.72, 6), M.wood, 0, 0, 0.27).rotation.x = Math.PI / 2;
    mesh(pk, box(0.05, 0.07, 0.06), M.dmetal, 0, 0, 0.6); for (const s of [1, -1]) { const t = mesh(pk, cyl(0.004, 0.026, 0.3, 5), M.dmetal, 0, s * 0.17, 0.585); t.rotation.x = s > 0 ? -0.18 : Math.PI + 0.18; }
    { const sw2 = W.saw = grp(J.handR, 0, -0.07, 0), bl = new THREE.Shape(); bl.moveTo(0, 0.05); bl.lineTo(0.46, 0.075); bl.lineTo(0.46, 0.1); bl.lineTo(0, 0.15); bl.closePath(); const b2 = mesh(sw2, new THREE.ExtrudeGeometry(bl, { depth: 0.006, bevelEnabled: false }), M.metal, -0.003, -0.1, 0.06); b2.rotation.y = -Math.PI / 2; for (let i = 0; i < 12; i++) { const t = mesh(sw2, cone(0.012, 0.022, 3), M.metal, 0, -0.05 + i * 0.002, 0.09 + i * 0.036, false); t.rotation.x = Math.PI; } mesh(sw2, box(0.03, 0.13, 0.1), M.wood, 0, 0, 0.02); sw2.visible = false; } // a hand saw, for mending
    const ham = W.hammer = grp(J.handR, 0, -0.07, 0); mesh(ham, cyl(0.016, 0.019, 0.42, 6), M.wood, 0, 0, 0.14).rotation.x = Math.PI / 2; mesh(ham, box(0.07, 0.16, 0.075), M.dmetal, 0, 0, 0.34);
    const rod = W.rod = grp(J.handR, 0, -0.07, 0); mesh(rod, cyl(0.006, 0.014, 1.9, 5), M.wood, 0, 0.12, 0.85).rotation.x = Math.PI / 2 - 0.13;
    mesh(rod, cyl(0.0025, 0.0025, 1.5, 3), M.trim, 0, -0.5, 1.8, false); mesh(rod, sph(0.022, 6, 4), M.trim, 0, -1.25, 1.8, false);
  }
  { const cy = 0.3 * P.torso; for (const c of [...J.spine.children]) if (c !== J.chest && c.position.y > cy + 0.04) { c.position.y -= cy; J.chest.add(c); } } // what is worn on the upper body goes with the ribs
  const T = {};
  for (const k of ['hips', 'spine', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'legR', 'shinR', 'cape', 'chest', 'footL', 'footR', 'shL', 'shR']) T[k] = new THREE.Vector3();
  const ch = { root, J, T, W, M, mats, kind, lift: 0, weapon: 'sword', scale: 1, skin, hipY, liftK: P.leg, cloth, leg: P.leg, tall: P.tall || 1, V: {} };
  setWeapon(ch, o.weapon || 'sword');
  return ch;
}
// Which weapon exactly is in the hand (T015): a class and a tier, not just one of three. Its own model takes the place of the
// plain sword or staff. Bows keep the one drawn bow, longer or shorter by class.
export function setWeaponItem(ch, it) {
  if (ch.custom) { ch.custom.removeFromParent(); ch.custom = null; } ch.customFor = null; if (ch.W.bow) ch.W.bow.scale.setScalar(1);
  const m = it && it.model; if (!m || !m.cls) return setWeapon(ch, ch.weapon);
  if (it.wield === 'bow') { if (ch.W.bow) ch.W.bow.scale.setScalar(m.cls === 'longbow' ? 1.3 : m.cls === 'crossbow' ? 0.8 : m.cls === 'knives' ? 0.45 : 1); return setWeapon(ch, ch.weapon); }
  const base = it.wield === 'magic' ? ch.W.staff : ch.W.sword; if (!base) return;
  const g = weaponModel(m.cls, m.tint, m.wood); g.rotation.x = Math.PI / 2; g.position.copy(base.position); g.position.z += m.cls === 'spear' || m.cls === 'halberd' ? -0.42 : m.cls === 'warhammer' ? -0.15 : 0.06; g.scale.setScalar(1.18); /* long hafts are held part-way up, not by the butt */ g.traverse(q => { if (q.isMesh) q.castShadow = true; });
  base.parent.add(g); ch.custom = g; ch.customFor = it.wield === 'magic' ? 'magic' : 'sword'; setWeapon(ch, ch.weapon);
}
export function setWeapon(ch, w) {
  ch.weapon = w; const W = ch.W; if (ch.custom) ch.custom.visible = w === ch.customFor;
  if (W.sword) W.sword.visible = w === 'sword' && ch.customFor !== 'sword'; if (W.shield) W.shield.visible = false; // no shield for now
  if (W.book) W.book.visible = w !== 'bow' && w !== 'hammer' && w !== 'saw'; /* the off hand is the bow's, and a tool's */
  if (W.hammer) W.hammer.visible = w === 'hammer';
  if (W.saw) W.saw.visible = w === 'saw';
  if (W.bow) W.bow.visible = w === 'bow'; if (W.staff) W.staff.visible = w === 'magic' && ch.customFor !== 'magic';
  for (const k of ['hatchet', 'pickaxe', 'rod']) if (W[k]) W[k].visible = w === k;
}
export function disposeHumanoid(ch) { ch.root.removeFromParent(); for (const m of ch.mats) m.dispose(); if (ch.skin) { ch.skin.geometry.dispose(); ch.skin.skeleton.dispose(); } }

const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
// piecewise keyframes: k(p, p0,v0, p1,v1, ...)
function k(p, ...a) {
  if (p <= a[0]) return a[1];
  for (let i = 2; i < a.length; i += 2) if (p <= a[i]) return a[i - 1] + (a[i + 1] - a[i - 1]) * ss((p - a[i - 2]) / (a[i] - a[i - 2]));
  return a[a.length - 1];
}
/* st: {t, speed(0..1), walk(phase), act, p, v, air, weapon} */
// The cloth of the town cape, painted once: green wool with a weave, a gold border with a line of diamonds inside it, and the crest (a sheaf of wheat on a shield).
let capeTex = null;
function capeCloth() {
  if (capeTex) return capeTex; const W = 256, H = 384, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), gold = '#d6a94a', gold2 = '#a8802f';
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#356443'); bg.addColorStop(1, '#274d32'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.1; for (let x = 0; x < W; x += 3) { g.fillStyle = x % 6 ? '#000' : '#fff'; g.fillRect(x, 0, 1, H); } for (let y = 0; y < H; y += 4) { g.fillStyle = '#000'; g.fillRect(0, y, W, 1); } g.globalAlpha = 1; // the weave
  g.fillStyle = gold; g.fillRect(0, 0, 12, H); g.fillRect(W - 12, 0, 12, H); g.fillRect(0, H - 14, W, 14); g.fillStyle = gold2; g.fillRect(9, 0, 2, H - 14); g.fillRect(W - 11, 0, 2, H - 14); g.fillRect(9, H - 15, W - 18, 2);
  g.strokeStyle = gold; g.lineWidth = 2; g.strokeRect(20, -4, W - 40, H - 22); g.fillStyle = gold; for (let x = 34; x < W - 26; x += 18) { g.save(); g.translate(x, H - 36); g.rotate(Math.PI / 4); g.fillRect(-4, -4, 8, 8); g.restore(); } // an inner line, and diamonds along the hem
  g.save(); g.translate(W / 2, 168); g.beginPath(); g.moveTo(-46, -52); g.lineTo(46, -52); g.lineTo(46, 4); g.quadraticCurveTo(44, 46, 0, 66); g.quadraticCurveTo(-44, 46, -46, 4); g.closePath(); g.fillStyle = '#1f4029'; g.fill(); g.lineWidth = 5; g.strokeStyle = gold; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = gold2; g.stroke(); // the shield
  g.strokeStyle = gold; g.lineWidth = 3; g.lineCap = 'round'; for (const a of [-0.32, 0, 0.32]) { g.save(); g.translate(0, 34); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -62); g.stroke(); g.fillStyle = gold; for (let i = 0; i < 4; i++) for (const s of [1, -1]) { g.save(); g.translate(s * 4.5, -34 - i * 8); g.rotate(-s * 0.55); g.beginPath(); g.ellipse(0, 0, 3, 6.5, 0, 0, Math.PI * 2); g.fill(); g.restore(); } g.beginPath(); g.ellipse(0, -68, 3, 6.5, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  g.fillStyle = gold2; g.fillRect(-13, 22, 26, 6); g.fillStyle = gold; g.fillRect(-13, 22, 26, 2); g.restore(); // the sheaf, tied
  capeTex = new THREE.CanvasTexture(cv); capeTex.colorSpace = THREE.SRGBColorSpace; capeTex.anisotropy = 4; return capeTex;
}
// How the cape moves. It is pinned along the shoulders and freer the further down it hangs: it sways and breathes when
// the wearer stands, and streams out behind with a ripple running down it when he runs, dashes or is in the air.
function flowCape(c, t, flow, dt) {
  c.f += (flow - c.f) * Math.min(1, dt * 5); const f = c.f, p = c.geo.attributes.position.array, r = c.rest, NX = c.NX, NY = c.NY;
  for (let j = 0; j <= NY; j++) { const v = j / NY, w = v * v; for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, k = (j * (NX + 1) + i) * 3;
    p[k] = r[k] * (1 - 0.14 * f * w) + 0.025 * w * Math.sin(t * 1.9 + v * 3);
    p[k + 1] = r[k + 1] + f * 0.26 * w + 0.012 * w * Math.sin(t * 2.3 + u * 2);
    p[k + 2] = r[k + 2] - f * 0.5 * w - 0.045 * w * Math.sin(t * 2.6 + u * 2 + v * 2.5) * (0.5 + f) + f * 0.055 * v * Math.sin(t * 11 - v * 8 + u * 2.2); } }
  c.geo.attributes.position.needsUpdate = true; c.geo.computeVertexNormals();
}
// how quickly each joint answers (against the move's own pace), and how firmly it is damped: 1 settles without passing, less runs past
const SPRING = { _: [1, 1], hips: [1.25, 1], spine: [1.1, 0.9], chest: [0.92, 0.72], head: [0.75, 0.62], shL: [1, 0.8], shR: [1, 0.8], armL: [1, 0.7], armR: [1, 0.7], foreL: [0.86, 0.6], foreR: [0.86, 0.6], handL: [0.72, 0.55], handR: [0.72, 0.55],
  legL: [1.6, 1], legR: [1.6, 1], shinL: [1.6, 1], shinR: [1.6, 1], footL: [1.6, 1], footR: [1.6, 1], cape: [1, 1] };
export function animate(ch, st, dt) {
  const T = ch.T, J = ch.J; for (const n in T) T[n].set(0, 0, 0);
  const t = st.t, sp = st.speed || 0, ph = st.walk || 0, w = ch.weapon, act = st.act, p = st.p || 0;
  let lift = 0, rate = 20, spinX = 0, spinY = 0;
  // standing: never still. Breath lifts the chest, the weight shifts from foot to foot, and the body is set in a fighter's
  // stance: turned a little side-on, left foot forward, knees and elbows bent.
  const br = Math.sin(t * 2.1), sway = Math.sin(t * 0.9), idle = 1 - Math.min(1, sp * 3);
  T.spine.x = 0.05 + br * 0.03; T.spine.z = sway * 0.03 * idle; T.hips.z = -sway * 0.035 * idle; T.hips.y = 0.2 * idle; T.spine.y = -0.12 * idle;
  T.head.y = (-0.08 + Math.sin(t * 0.37) * 0.14) * idle; T.head.x = -br * 0.02;
  T.armL.z = 0.16 + br * 0.012; T.armR.z = -0.16 - br * 0.012; T.foreL.x = -0.3; T.foreR.x = -0.3;
  T.legL.set(-0.22 * idle, 0, 0.07 * idle); T.shinL.x = 0.36 * idle; T.legR.set(0.17 * idle, 0, -0.07 * idle); T.shinR.x = 0.32 * idle; lift = (-0.04 + br * 0.006) * idle;
  // weapon carry, with the elbows bent so the arms are ready
  let wl = 1, wr = 1; // how freely each arm swings when running
  if (w === 'sword') { T.armR.set(-0.38, 0, -0.3); T.foreR.x = -0.95; T.handR.x = -0.25; T.armL.set(-0.5, 0, 0.3); T.foreL.x = -1.25; wl = 0.4; wr = 0.6; }
  else if (w === 'bow') { T.armL.set(-0.45, 0, 0.2); T.foreL.x = -0.9; T.foreR.x = -0.55; wl = 0.6; }
  else if (w === 'magic') { T.armR.set(-0.6, 0, -0.3); T.foreR.x = -0.8; T.handR.x = -0.6; T.foreL.x = -0.6; wr = 0.5; }
  else if (w === 'great') { T.armR.x = -0.5; T.foreR.x = -0.7; T.handR.x = -0.5; T.armL.x = -0.5; T.foreL.x = -0.9; T.armL.z = -0.3; wl = wr = 0.4; }
  // running: thighs swing wide, the knee folds as each leg comes through and the heel kicks up behind, the arms pump with
  // bent elbows, and the shoulders turn against the hips
  if (sp > 0.02) {
    const s = Math.sin(ph), c = Math.cos(ph);
    T.legL.x = (-s * 1.0 - 0.14) * sp; T.legR.x = (s * 1.0 - 0.14) * sp;
    T.shinL.x = (0.22 + Math.max(0, c) * 1.6 + Math.max(0, -s) * 0.3) * sp; T.shinR.x = (0.22 + Math.max(0, -c) * 1.6 + Math.max(0, s) * 0.3) * sp;
    T.armL.x += s * 0.85 * sp * wl; T.armR.x += -s * 0.85 * sp * wr; T.foreL.x += (-0.8 + s * 0.4) * sp * wl; T.foreR.x += (-0.8 - s * 0.4) * sp * wr;
    T.spine.x += 0.22 * sp; T.spine.y += s * 0.26 * sp; T.hips.y += -s * 0.15 * sp; T.head.y += -s * 0.1 * sp; T.spine.z += c * 0.04 * sp; lift += (Math.abs(c) * 0.075 - 0.035) * sp;
    T.cape.x = 0.25 + 0.55 * sp + Math.sin(t * 7) * 0.06;
  } else T.cape.x = 0.08 + Math.sin(t * 1.7) * 0.03;
  // Feet that grip. When the caller says how far the cycle turns for each pace travelled (st.kpm), each foot is put down
  // ahead, stays where it landed while the body passes over it, then lifts and swings through; the thigh and knee are
  // worked back from where the foot must be. The hips ride lower at a run and bob once for each step.
  let toeL = 0, toeR = 0, planted = 0;
  if (st.kpm && sp > 0.02 && !st.air) {
    const G = ch.leg, l = 0.42 * G, q = Math.min(1, sp), f = 0.42 - 0.12 * q, S = Math.min(1.35 * G, 6.2832 * f / st.kpm / ch.tall), w = Math.min(1, sp * 4), c0 = (ph - Math.PI / 2) / 6.2832;
    const dyh = 0.84 * G * (0.975 - 0.02 * q) - 0.035 * G * q * Math.cos(2 * (6.2832 * c0 - Math.PI * f)); planted = w;
    for (const n of ['L', 'R']) { let c = c0 + (n === 'L' ? 0 : 0.5); c -= Math.floor(c); let z, y, pitch;
      if (c < f) { const u = c / f; z = S * (0.5 - u); y = 0; pitch = u < 0.2 ? -0.32 * (1 - u / 0.2) : u > 0.55 ? 0.8 * (u - 0.55) / 0.45 : 0; } // strike on the heel, roll, push off the toe
      else { const v = (c - f) / (1 - f), e = v * v * (3 - 2 * v); z = S * (-0.5 + e); y = (0.05 + 0.1 * q) * G * Math.sin(Math.PI * Math.pow(v, 0.72)); pitch = 0.6 * (1 - v) * (1 - v) - 0.3 * v * v * v; }
      const dn = dyh - y, D = Math.min(Math.hypot(z, dn), 1.99 * l), al = Math.acos(D / (2 * l)), a = Math.atan2(z, dn) + al, leg = T['leg' + n], shin = T['shin' + n];
      leg.x += (-a - leg.x) * w; shin.x += (2 * al - shin.x) * w; if (n === 'L') toeL = pitch * w; else toeR = pitch * w; }
    lift += ((dyh - 0.84 * G) * ch.tall / G - lift) * w;
  }
  if (ch.cloth) { T.cape.x = 0; flowCape(ch.cloth, t, Math.max(sp, st.air ? 0.75 : 0, st.act === 'dash' ? 1 : 0), dt || 0.016); } // a cloth cape is not swung from a hinge: it flows
  if (st.block && !act) {
    if (w === 'sword') { T.armL.set(-1.25, -0.5, 0.1); T.foreL.set(-0.75, 0, -0.5); T.armR.x = -0.2; }
    else { T.armL.set(-1.3, 0, -0.5); T.foreL.x = -1.2; T.armR.set(-1.3, 0, 0.5); T.foreR.x = -1.2; }
    T.spine.x += 0.14; lift -= 0.07; T.legL.x -= 0.3; T.shinL.x += 0.45; T.legR.x += 0.2; T.shinR.x += 0.3;
  }
  if (st.air && !act) { T.legL.x = -0.9; T.shinL.x = 1.3; T.legR.x = 0.25; T.shinR.x = 0.7; T.armL.x = -0.8; T.armL.z = 0.7; T.armR.z = -0.7; }
  rate = 20;
  switch (act) {
    case 'atk': {
      // Each blow has a wind-up (to p 0.35), the swing (to 0.6) and a follow-through. The whole body throws it: the hips and
      // shoulders wind back and unwind, the front knee drives forward and sinks as it lands, the elbow whips straight, and the
      // other arm swings the opposite way to balance.
      rate = 45; const v = st.v || 0, wind = k(p, 0, 0, 0.35, 1, 0.6, 0, 1, 0), hit = k(p, 0, 0, 0.35, 0, 0.6, 1, 1, 0.3);
      T.legL.set(-0.25 - 0.15 * wind - 0.6 * hit, 0, 0.08); T.shinL.x = 0.35 + 0.2 * wind + 0.6 * hit; T.legR.set(0.2 + 0.1 * wind + 0.5 * hit, 0, -0.08); T.shinR.x = 0.12 + 0.5 * wind + 0.1 * hit;
      lift = -0.06 * wind - 0.14 * hit; T.spine.x = 0.05 - 0.14 * wind + 0.32 * hit; T.spine.z = 0;
      if (v === 0) { // across the body, right to left
        T.hips.y = k(p, 0, 0, 0.35, -0.4, 0.6, 0.45, 1, 0.1); T.spine.y = k(p, 0, 0, 0.35, -0.85, 0.6, 0.85, 1, 0.15); T.head.y = -T.spine.y * 0.5;
        T.armR.set(k(p, 0, -0.6, 0.35, -1.75, 0.6, -1.3, 1, -0.5), 0, k(p, 0, -0.3, 0.35, -1.35, 0.6, 0.8, 1, 0));
        T.foreR.x = k(p, 0, -0.9, 0.35, -1.65, 0.6, -0.06, 1, -0.7); T.handR.x = k(p, 0, -0.3, 0.35, 0.1, 0.6, 1.3, 1, 0);
        T.armL.set(k(p, 0, -0.5, 0.35, -1.15, 0.6, 0.4, 1, -0.4), 0, k(p, 0, 0.3, 0.35, 0.1, 0.6, 0.8, 1, 0.3)); T.foreL.x = k(p, 0, -1.25, 0.35, -1.35, 0.6, -0.55, 1, -1.2);
      } else if (v === 1) { // back across, left to right
        T.hips.y = k(p, 0, 0.3, 0.35, 0.45, 0.6, -0.4, 1, -0.05); T.spine.y = k(p, 0, 0.6, 0.35, 0.9, 0.6, -0.85, 1, -0.1); T.head.y = -T.spine.y * 0.5;
        T.armR.set(k(p, 0, -1.3, 0.35, -1.6, 0.6, -1.35, 1, -0.5), 0, k(p, 0, 0.5, 0.35, 0.85, 0.6, -1.2, 1, -0.2));
        T.foreR.x = k(p, 0, -0.4, 0.35, -1.6, 0.6, -0.06, 1, -0.7); T.handR.x = k(p, 0, 0.6, 0.35, 0.4, 0.6, 1.3, 1, 0);
        T.armL.set(k(p, 0, 0.2, 0.35, 0.4, 0.6, -1.0, 1, -0.45), 0, k(p, 0, 0.6, 0.35, 0.7, 0.6, 0.2, 1, 0.3)); T.foreL.x = k(p, 0, -0.7, 0.35, -0.6, 0.6, -1.3, 1, -1.2);
      } else if (v === 3) { // a thrust: sink low with the weapon drawn back at the hip and the free hand reaching out, then drive it straight forward
        T.hips.y = k(p, 0, 0, 0.35, -0.5, 0.6, 0.3, 1, 0); T.spine.y = k(p, 0, 0, 0.35, -0.55, 0.6, 0.45, 1, 0); T.spine.x = 0.3 * wind + 0.5 * hit; T.head.x = -0.3 * wind - 0.3 * hit; T.head.y = -T.spine.y * 0.6;
        T.armR.set(k(p, 0, -0.4, 0.35, 0.85, 0.6, -0.9, 1, -0.5), 0, k(p, 0, -0.3, 0.35, -0.45, 0.6, -0.05, 1, -0.2)); T.foreR.x = k(p, 0, -0.9, 0.35, -1.7, 0.6, -0.2, 1, -0.7); T.handR.x = k(p, 0, -0.3, 0.35, 0.9, 0.6, 1.1, 1, 0);
        T.armL.set(k(p, 0, -0.5, 0.35, -1.35, 0.6, 0.6, 1, -0.4), 0, k(p, 0, 0.3, 0.35, 0.15, 0.6, 0.6, 1, 0.3)); T.foreL.x = k(p, 0, -1.2, 0.35, -0.15, 0.6, -0.8, 1, -1.2);
        lift = -0.24 * wind - 0.16 * hit; T.legL.x = -0.55 * wind - 0.95 * hit - 0.1; T.shinL.x = 1.05 * wind + 0.9 * hit + 0.2; T.legR.x = 0.1 + 0.25 * wind + 0.65 * hit; T.shinR.x = 0.95 * wind + 0.1;
      } else if (v === 4) { // a ragged chop (the grunt's): the weapon hauled up behind the head, back arched, free hand clawing out front; then the whole body falls into it
        T.hips.y = 0.15 * wind; T.spine.y = k(p, 0, 0, 0.35, -0.35, 0.6, 0.5, 1, 0.1); T.spine.x = k(p, 0, 0.25, 0.35, -0.55, 0.6, 0.85, 1, 0.45); T.head.x = k(p, 0, 0, 0.35, 0.35, 0.6, -0.3, 1, 0); T.head.y = 0;
        T.armR.set(k(p, 0, -0.6, 0.35, -2.4, 0.6, -0.6, 1, -0.3), 0, k(p, 0, -0.3, 0.35, -0.7, 0.6, 0.45, 1, 0)); T.foreR.x = k(p, 0, -0.9, 0.35, -0.8, 0.6, -0.05, 1, -0.5); T.handR.x = k(p, 0, 0, 0.35, 1.0, 0.6, 1.2, 1, 0.2);
        T.armL.set(k(p, 0, -0.5, 0.35, -1.5, 0.6, 0.7, 1, -0.2), 0, k(p, 0, 0.3, 0.35, 0.5, 0.6, 0.9, 1, 0.4)); T.foreL.x = k(p, 0, -1.0, 0.35, -0.3, 0.6, -0.9, 1, -1.0);
        lift = 0.06 * wind - 0.2 * hit; T.legL.x = 0.25 * wind - 0.85 * hit - 0.1; T.shinL.x = 0.2 + 0.1 * wind + 0.9 * hit; T.legR.x = -0.2 * wind + 0.6 * hit + 0.1; T.shinR.x = 0.3 * wind + 0.2;
      } else if (v === 5) { // the great sweep (the boss's): both hands drag the blade far back and low on the right, the body coiled nearly side-on in a wide sunk stance, then it scythes all the way across
        T.hips.y = k(p, 0, 0, 0.35, -0.7, 0.6, 0.6, 1, 0.2); T.spine.y = k(p, 0, 0, 0.35, -1.15, 0.6, 1.05, 1, 0.3); T.spine.x = 0.25 * wind + 0.3 * hit; T.head.y = -T.spine.y * 0.6;
        T.armR.set(k(p, 0, -0.6, 0.35, -0.3, 0.6, -1.35, 1, -0.6), 0, k(p, 0, -0.3, 0.35, -0.9, 0.6, 0.9, 1, 0.1)); T.foreR.x = k(p, 0, -0.9, 0.35, -0.3, 0.6, -0.05, 1, -0.6); T.handR.x = k(p, 0, -0.3, 0.35, 0.6, 0.6, 1.2, 1, 0);
        T.armL.set(k(p, 0, -0.5, 0.35, -1.3, 0.6, -1.2, 1, -0.5), 0, k(p, 0, 0.3, 0.35, -1.2, 0.6, 0.9, 1, 0.3)); T.foreL.x = k(p, 0, -1.2, 0.35, -1.2, 0.6, -0.3, 1, -1.0);
        lift = -0.3 * wind - 0.2 * hit; T.legL.set(-0.5 - 0.2 * hit, 0, 0.3 * wind + 0.15); T.shinL.x = 0.8 * wind + 0.7 * hit + 0.2; T.legR.set(0.35 * wind + 0.5 * hit, 0, -0.3 * wind - 0.1); T.shinR.x = 0.75 * wind + 0.2;
      } else if (v === 6) { // the return cut (the boss's): the blade is hauled up over the left shoulder, elbows high across the face, standing tall; then it steps through and cuts back the other way
        T.hips.y = k(p, 0, 0.3, 0.35, 0.55, 0.6, -0.5, 1, -0.1); T.spine.y = k(p, 0, 0.6, 0.35, 1.0, 0.6, -0.95, 1, -0.2); T.spine.x = -0.1 * wind + 0.3 * hit; T.head.y = -T.spine.y * 0.6;
        T.armR.set(k(p, 0, -1.3, 0.35, -1.6, 0.6, -1.4, 1, -0.5), 0, k(p, 0, 0.6, 0.35, 1.1, 0.6, -1.3, 1, -0.2)); T.foreR.x = k(p, 0, -0.4, 0.35, -1.6, 0.6, -0.05, 1, -0.6); T.handR.x = k(p, 0, 0.5, 0.35, 0.8, 0.6, 1.2, 1, 0);
        T.armL.set(k(p, 0, -1.2, 0.35, -2.0, 0.6, -1.2, 1, -0.5), 0, k(p, 0, 0.6, 0.35, 0.5, 0.6, -0.8, 1, 0.3)); T.foreL.x = k(p, 0, -0.8, 0.35, -1.9, 0.6, -0.4, 1, -1.0);
        lift = 0.08 * wind - 0.22 * hit; T.legL.set(0.2 * wind + 0.3 * hit, 0, 0.12); T.shinL.x = 0.2 + 0.3 * hit; T.legR.set(-0.3 * wind - 0.75 * hit, 0, -0.12); T.shinR.x = 0.3 * wind + 0.8 * hit + 0.1;
      } else if (v === 7) { // the slam (the boss's): both arms straight up, back arched, risen to full height; then everything comes down and it ends on one knee
        T.hips.y = 0; T.spine.y = 0; T.spine.x = k(p, 0, 0, 0.35, -0.5, 0.6, 0.95, 1, 0.5); T.head.x = k(p, 0, 0, 0.35, -0.4, 0.6, 0.3, 1, 0.2); T.head.y = 0;
        T.armR.set(k(p, 0, -1.2, 0.35, -2.8, 0.6, -0.6, 1, -0.4), 0, -0.2); T.foreR.x = k(p, 0, -0.6, 0.35, -0.2, 0.6, -0.05, 1, -0.4); T.handR.x = k(p, 0, 0, 0.35, 0.9, 0.6, 1.1, 1, 0.3);
        T.armL.set(T.armR.x, 0, 0.3); T.foreL.x = T.foreR.x - 0.25;
        lift = k(p, 0, 0, 0.35, 0.14, 0.6, -0.5, 1, -0.3); T.legL.set(k(p, 0, -0.2, 0.35, 0.05, 0.6, -1.2, 1, -0.8), 0, 0.15); T.shinL.x = k(p, 0, 0.3, 0.35, 0.05, 0.6, 1.3, 1, 1.0); T.legR.set(k(p, 0, 0.2, 0.35, 0, 0.6, 0.5, 1, 0.3), 0, -0.15); T.shinR.x = k(p, 0, 0.1, 0.35, 0.05, 0.6, 1.2, 1, 0.9);
      } else { // overhead, down the middle: rise onto the toes, then drop the whole weight into it
        T.hips.y = 0; T.spine.y = 0; T.spine.x = k(p, 0, 0, 0.38, -0.5, 0.6, 0.72, 1, 0.15);
        T.armR.set(k(p, 0, -1.2, 0.38, -3.1, 0.6, -0.75, 1, -0.4), 0, -0.15);
        T.foreR.x = k(p, 0, -0.6, 0.38, -1.5, 0.6, -0.05, 1, -0.6); T.handR.x = k(p, 0, 0, 0.38, -0.3, 0.6, 1.1, 1, 0);
        T.armL.set(k(p, 0, -0.5, 0.38, -1.6, 0.6, 0.5, 1, -0.4), 0, k(p, 0, 0.3, 0.38, 0.5, 0.6, 0.7, 1, 0.3)); T.foreL.x = k(p, 0, -1.2, 0.38, -0.9, 0.6, -0.5, 1, -1.2);
        if (w === 'great') { T.armL.set(T.armR.x, 0, 0.35); T.foreL.x = T.foreR.x - 0.3; }
        lift = k(p, 0, 0, 0.38, 0.09, 0.6, -0.2, 1, -0.03); T.shinL.x = k(p, 0, 0.3, 0.38, 0.15, 0.6, 1.0, 1, 0.4); T.shinR.x = k(p, 0, 0.3, 0.38, 0.1, 0.6, 0.75, 1, 0.3); T.legL.x = k(p, 0, -0.2, 0.38, -0.1, 0.6, -0.85, 1, -0.3);
      }
      if (w === 'great' && v < 2) { T.armL.set(T.armR.x * 0.8, 0, -0.5); T.foreL.x = -0.9; }
      break;
    }
    case 'shoot': { // side-on, feet planted wide; the string hand draws right back past the cheek and snaps open
      rate = 40; const m = 1 - Math.min(1, sp * 4), draw = k(p, 0, 0.2, 0.5, 1, 0.62, 0, 1, 0);
      T.hips.y = -0.45 * m; T.spine.y = -0.3 - 0.25 * m; T.head.y = 0.5 + 0.2 * m; T.spine.x = 0.02 - 0.1 * draw; T.spine.z = -0.06 * draw;
      T.armL.set(-1.5, 0, 0.55); T.foreL.x = -0.05; T.handL.x = 0;
      T.armR.set(-1.45, 0, -0.1 - 0.25 * draw); T.foreR.set(k(p, 0, -0.6, 0.5, -2.25, 0.62, -0.7, 1, -0.6), 0, 0.6);
      if (m > 0) { T.legL.set(-0.4 * m, 0, 0.12 * m); T.shinL.x = 0.35 * m; T.legR.set(0.42 * m, 0, -0.12 * m); T.shinR.x = 0.3 * m; lift = (-0.07 - 0.03 * draw) * m; }
      break;
    }
    case 'cast': { // gather the staff back over the shoulder, then step and thrust it out
      rate = 40; const m = 1 - Math.min(1, sp * 4), wind = k(p, 0, 0, 0.4, 1, 0.6, 0, 1, 0), hit = k(p, 0, 0, 0.4, 0, 0.6, 1, 1, 0.2);
      T.armR.set(k(p, 0, -0.6, 0.4, -2.5, 0.6, -1.5, 1, -0.6), 0, -0.2 - 0.3 * wind); T.foreR.x = k(p, 0, -0.8, 0.4, -1.3, 0.6, -0.05, 1, -0.8); T.handR.x = k(p, 0, -0.7, 0.4, -0.5, 0.6, 0.9, 1, -0.6);
      T.armL.set(-1.1 - 0.4 * hit, 0, 0.5 - 0.3 * hit); T.foreL.x = -0.9 + 0.7 * hit; T.spine.x = k(p, 0, 0, 0.4, -0.22, 0.6, 0.32, 1, 0); T.spine.y = 0.3 * hit - 0.35 * wind; T.hips.y = 0.15 * hit - 0.15 * wind;
      if (m > 0) { T.legL.set((-0.25 - 0.5 * hit) * m, 0, 0.08 * m); T.shinL.x = (0.35 + 0.5 * hit) * m; T.legR.set((0.2 + 0.4 * hit) * m, 0, -0.08 * m); T.shinR.x = (0.15 + 0.4 * wind) * m; lift = (-0.05 * wind - 0.11 * hit) * m; }
      break;
    }
    case 'nova': { // crouch and gather, then burst upright with both arms flung wide
      rate = 30; const u = k(p, 0, 0, 0.35, 1, 0.7, 1, 1, 0), wind = k(p, 0, 0, 0.3, 1, 0.4, 0, 1, 0);
      T.armR.set(-0.3 - 0.9 * wind, 0, -2.2 * u + 0.5 * wind); T.armL.set(-0.3 - 0.9 * wind, 0, 2.2 * u - 0.5 * wind); T.foreR.x = T.foreL.x = -1.5 * wind - 0.1; T.handR.x = -1;
      T.spine.x = 0.45 * wind - 0.28 * u; T.head.x = -0.3 * u; lift = -0.2 * wind + 0.1 * u; T.legL.x = -0.6 * wind - 0.1; T.shinL.x = 1.0 * wind + 0.1; T.legR.x = -0.5 * wind + 0.1; T.shinR.x = 0.95 * wind + 0.1;
      break;
    }
    case 'whirl': { rate = 40; spinY = p * Math.PI * 4; const u = Math.sin(p * Math.PI); T.hips.y = 0; T.spine.y = 0.35; T.spine.x = 0.22; T.armR.set(-0.25, 0, -1.55); T.foreR.x = -0.05; T.handR.x = 1.3; T.armL.set(-0.4, 0, 1.3); T.foreL.x = -0.7; lift = -0.1 - 0.08 * u; T.legL.set(-0.55, 0, 0.25); T.shinL.x = 0.75; T.legR.set(0.45, 0, -0.25); T.shinR.x = 0.6 + 0.3 * u; break; }
    case 'rush': { rate = 40; T.hips.y = 0.25; T.spine.y = 0.2; T.spine.x = 0.6; T.head.x = -0.35; T.armL.set(-1.45, -0.55, 0); T.foreL.set(-0.75, 0, -0.5); T.legL.x = -1.05; T.shinL.x = 0.95; T.legR.x = 0.8; T.shinR.x = 0.9; T.armR.set(0.7, 0, -0.3); T.foreR.x = -0.9; lift = -0.14; break; }
    case 'leap': {
      rate = 40; const u = k(p, 0, 0, 0.3, 1, 0.75, 1, 0.9, 0);
      T.armR.set(k(p, 0, -1, 0.3, -3.0, 0.78, -3.0, 0.92, -0.6, 1, -0.5), 0, -0.1); T.foreR.x = -0.3; T.handR.x = k(p, 0, 0, 0.78, -0.2, 0.92, 1.1);
      if (w === 'great' || w === 'sword') { T.armL.set(T.armR.x, 0, 0.2); T.foreL.x = -0.4; }
      T.legL.x = -0.9 * u; T.shinL.x = 1.3 * u; T.legR.x = 0.4 * u; T.shinR.x = 0.9 * u; T.spine.x = k(p, 0, 0, 0.7, -0.25, 0.92, 0.55, 1, 0.2);
      if (w === 'great') { const c = k(p, 0, 0, 0.16, 1, 0.24, 1, 0.32, 0); lift = -0.5 * c; T.spine.x += 0.6 * c; T.legL.x = -1.1 * c - 0.9 * u * (1 - c); T.legR.x = -0.9 * c + 0.4 * u * (1 - c); T.shinL.x = Math.max(T.shinL.x, 1.6 * c); T.shinR.x = Math.max(T.shinR.x, 1.5 * c); } // a deep crouch first: the launch can be seen coming
      break;
    }
    case 'roll': { rate = 60; spinX = p * Math.PI * 2; const u = Math.sin(p * Math.PI); lift = -0.42 * u; T.spine.x = 0.9 * u; T.head.x = 0.5 * u; T.legL.x = T.legR.x = -1.5 * u; T.shinL.x = T.shinR.x = 1.9 * u; T.armL.x = T.armR.x = -1.0 * u; T.foreL.x = T.foreR.x = -1.4 * u; break; }
    case 'dash': { rate = 55; const u = Math.sin(Math.min(1, p * 1.15) * Math.PI); lift = -0.17 * u; T.hips.y = 0; T.spine.y = 0; T.spine.x = 0.78 * u; T.head.x = -0.45 * u; T.legL.x = -1.25 * u; T.shinL.x = 1.15 * u; T.legR.x = 0.95 * u; T.shinR.x = 0.45 * u; T.armL.set(1.15 * u, 0, 0.4 * u); T.armR.set(1.15 * u, 0, -0.4 * u); T.foreL.x = T.foreR.x = -0.65 * u; break; } // a sprinter's lunge: lead knee up, back leg long, arms swept behind
    case 'cleave': { rate = 40; T.hips.y = 0; T.spine.y = 0; T.armR.set(k(p, 0, -1, 0.4, -3.1, 0.54, -3.1, 0.66, -0.5, 1, -0.5), 0, -0.1); T.foreR.x = k(p, 0, -0.6, 0.4, -1.4, 0.54, -1.2, 0.66, -0.05, 1, -0.5); T.handR.x = k(p, 0, 0, 0.54, -0.2, 0.66, 1.1); T.armL.set(T.armR.x, 0, 0.2); T.foreL.x = T.foreR.x - 0.2; T.spine.x = k(p, 0, 0, 0.45, -0.5, 0.66, 0.8, 1, 0.25); lift = k(p, 0, 0, 0.3, -0.1, 0.52, 0.16, 0.66, -0.24, 1, -0.05); T.legL.x = k(p, 0, -0.3, 0.3, -0.6, 0.52, -0.2, 0.66, -0.95, 1, -0.4); T.shinL.x = k(p, 0, 0.3, 0.3, 0.9, 0.52, 0.2, 0.66, 1.1, 1, 0.5); T.legR.x = k(p, 0, 0.2, 0.3, -0.3, 0.52, 0.3, 0.66, 0.6, 1, 0.3); T.shinR.x = k(p, 0, 0.3, 0.3, 0.9, 0.52, 0.15, 0.66, 0.7, 1, 0.4); break; } // crouch, spring up with the blade high, and bring it down with everything
    case 'backstep': { rate = 40; const u = Math.sin(p * Math.PI); lift = 0.2 * u; T.hips.y = 0; T.spine.x = -0.32 * u + 0.1; T.head.x = 0.2 * u; T.legL.x = -1.0 * u; T.shinL.x = 1.3 * u; T.legR.x = -0.35 * u; T.shinR.x = 1.1 * u; T.armL.set(-0.8 * u, 0, 0.75 * u + 0.2); T.armR.set(-0.8 * u, 0, -0.75 * u - 0.2); T.foreL.x = T.foreR.x = -0.9 * u - 0.2; break; } // a hop back with both knees tucked and the arms thrown out for balance
    case 'tumble': { rate = 60; spinX = -p * Math.PI * 2; const u = Math.sin(p * Math.PI); lift = -0.3 * u + 0.25 * u; T.spine.x = 0.7 * u; T.legL.x = T.legR.x = -1.4 * u; T.shinL.x = T.shinR.x = 1.8 * u; break; }
    case 'flask': { rate = 14; T.armL.set(-1.7, 0, -0.35); T.foreL.x = -1.9; T.head.x = -0.45; T.spine.x = -0.18; T.armR.set(0.15, 0, -0.35); T.foreR.x = -0.5; break; }
    case 'hurt': { rate = 50; const u = 1 - p; T.spine.x = -0.6 * u; T.spine.y = 0.35 * u; T.head.x = -0.5 * u; T.head.z = 0.25 * u; T.armL.set(-0.3 * u, 0, 1.0 * u + 0.15); T.armR.set(-0.2 * u, 0, -1.0 * u - 0.15); T.foreL.x = -0.8 * u - 0.2; T.foreR.x = -0.7 * u - 0.2; T.legL.x = -0.5 * u; T.shinL.x = 0.75 * u + 0.1; T.legR.x = 0.15 * u; T.shinR.x = 0.65 * u + 0.1; lift = -0.1 * u; break; } // thrown back off the blow, knees buckling
    case 'stun': { rate = 12; T.spine.x = 0.55; T.head.x = 0.5 + Math.sin(t * 6) * 0.12; T.head.z = Math.sin(t * 4) * 0.25; T.armL.set(0.1, 0, 0.2); T.armR.set(0.1, 0, -0.2); T.foreR.x = -0.2; lift = -0.18; T.legL.x = -0.6; T.shinL.x = 1.0; T.legR.x = -0.5; T.shinR.x = 0.9; break; }
    case 'work': { // st.v says which: chopping swings from the shoulder across the body, mining comes down from overhead, fishing waits, cooking kneels
      rate = 16; const wd = k(p, 0, 0, 0.42, 1, 0.5, 1, 0.62, 0, 1, 0), ht = k(p, 0, 0, 0.5, 0, 0.6, 1, 0.8, 1, 1, 0);
      if (st.v === 'chop') {
        T.hips.y = -0.25 * wd + 0.3 * ht; T.spine.y = -0.3 - 0.55 * wd + 0.95 * ht; T.spine.x = 0.12 + 0.3 * ht; T.head.y = -T.spine.y * 0.5;
        T.armR.set(-1.1 - 1.2 * wd + 0.35 * ht, 0, -0.3 - 0.35 * wd + 0.8 * ht); T.foreR.x = -1.0 - 0.4 * wd + 0.8 * ht; T.handR.x = 0.25 + 0.6 * wd + 0.55 * ht;
        T.armL.set(T.armR.x + 0.25, 0, 0.55 - 0.2 * ht); T.foreL.x = T.foreR.x - 0.35;
        lift = -0.08 - 0.06 * ht; T.legL.x = -0.4; T.shinL.x = 0.5 + 0.2 * ht; T.legR.x = 0.28; T.shinR.x = 0.35;
      } else if (st.v === 'mine') {
        T.spine.x = 0.05 - 0.35 * wd + 0.6 * ht; T.head.x = 0.2 * wd - 0.1 * ht;
        T.armR.set(-1.4 - 1.5 * wd + 0.8 * ht, 0, -0.15); T.foreR.x = -0.7 + 0.1 * wd + 0.55 * ht; T.handR.x = 0.3 + 0.5 * wd + 0.7 * ht;
        T.armL.set(T.armR.x, 0, 0.35); T.foreL.x = T.foreR.x - 0.3;
        lift = 0.03 * wd - 0.2 * ht; T.legL.x = -0.3 - 0.3 * ht; T.shinL.x = 0.4 + 0.5 * ht; T.legR.x = 0.25 + 0.2 * ht; T.shinR.x = 0.3 + 0.4 * ht;
      } else if (st.v === 'fish') {
        const tug = k(p, 0, 0, 0.74, 0, 0.82, 1, 0.92, 0.2, 1, 0), bob = 0.04 * Math.sin(st.t * 2.2);
        T.spine.x = 0.08 - 0.2 * tug; T.armR.set(-1.05 + bob - 0.7 * tug, 0, -0.1); T.foreR.x = -0.55 - 0.5 * tug; T.handR.x = 0.35;
        T.armL.set(-0.75 + bob - 0.5 * tug, 0, 0.3); T.foreL.x = -1.0; lift = -0.03; T.legL.x = -0.2; T.shinL.x = 0.25; T.legR.x = 0.15; T.shinR.x = 0.2;
      } else if (st.v === 'light') { // kneeling low over the tinder: strike, strike, strike, then lean in and breathe on it
        const s = p < 0.76 ? Math.max(0, Math.sin(p * Math.PI * 10 - 0.6)) : 0, blow = k(p, 0, 0, 0.76, 0, 0.86, 1, 1, 0.5);
        lift = -0.5; T.legL.x = -1.55; T.shinL.x = 1.6; T.legR.x = 0.2; T.shinR.x = 1.55; T.spine.x = 0.55 + 0.28 * blow; T.head.x = 0.35 + 0.2 * blow;
        T.armL.set(-0.8, 0, 0.38); T.foreL.x = -0.85; T.handL.x = 0.3; T.armR.set(-0.9 + 0.4 * s, 0, -0.32); T.foreR.x = -0.75 - 0.55 * s; T.handR.x = 0.5 * s;
      } else if (st.v === 'stir') { // crouched at a fire, turning the food over it, with a flick of the wrist as it is done
        const a = st.t * 4.5; lift = -0.46; T.legL.x = -1.5; T.shinL.x = 1.55; T.legR.x = 0.15; T.shinR.x = 1.5; T.spine.x = 0.42 + 0.04 * Math.sin(a); T.head.x = 0.32;
        T.armR.set(-1.1 + 0.1 * Math.sin(a), 0, -0.15 + 0.16 * Math.cos(a)); T.foreR.x = -0.4 + 0.14 * Math.sin(a + 1) - 0.5 * ht; T.handR.x = 0.3 * Math.cos(a) + 0.8 * ht; T.armL.set(-0.6, 0, 0.45); T.foreL.x = -1.2;
      } else if (st.v === 'stove') { // standing at a range, stirring the pot, the other hand steadying it
        const a = st.t * 4.5; T.spine.x = 0.16 + 0.03 * Math.sin(a); T.head.x = 0.3; T.armR.set(-0.95 + 0.07 * Math.sin(a), 0, -0.1 + 0.14 * Math.cos(a)); T.foreR.x = -0.75 + 0.12 * Math.sin(a + 1) - 0.3 * ht; T.handR.x = 0.25 * Math.cos(a);
        T.armL.set(-0.6, 0, 0.3); T.foreL.x = -0.9; T.legL.x = -0.06; T.legR.x = 0.06;
      } else {
        lift = -0.46; T.legL.x = -1.5; T.shinL.x = 1.55; T.legR.x = 0.15; T.shinR.x = 1.5; T.spine.x = 0.35; T.head.x = 0.3;
        T.armR.set(-1.0 - 0.25 * wd, 0, -0.1); T.foreR.x = -0.5 - 0.3 * ht; T.armL.set(-0.5, 0, 0.3); T.foreL.x = -1.1;
      }
      break;
    }
    case 'kneel': case 'rest': { rate = 8; lift = -0.46; T.legL.x = -1.5; T.shinL.x = 1.55; T.legR.x = 0.15; T.shinR.x = 1.5; T.spine.x = 0.3; T.head.x = 0.35; if (act === 'rest') { T.armL.set(-0.9, 0, -0.3); T.foreL.x = -1.3; T.armR.set(-0.9, 0, 0.3); T.foreR.x = -1.3; } break; }
    case 'call': { rate = 14; const u = k(p, 0, 0, 0.2, 1, 0.85, 1, 1, 0); T.spine.x = -0.25 * u; T.head.x = -0.6 * u; T.armR.set(-2.0 * u - 0.3, 0, -0.1); T.foreR.x = -0.2; T.handR.x = 0.9 * u; T.armL.set(-0.2, 0, 0.9 * u + 0.2); T.foreL.x = -0.4; lift = -0.12 * u; T.legL.x = -0.4 * u; T.shinL.x = 0.6 * u; T.legR.x = 0.3 * u; T.shinR.x = 0.4 * u; break; } // one arm drives the blade at the sky, head thrown back: something is being called down
    case 'roar': { rate = 14; const u = k(p, 0, 0, 0.25, 1, 0.8, 1, 1, 0); T.spine.x = -0.4 * u; T.head.x = -0.5 * u; T.armL.set(-0.4, 0, 1.3 * u); T.armR.set(-0.4, 0, -1.3 * u); T.foreL.x = T.foreR.x = -0.6; lift = 0.05 * u; break; }
    case 'dead': { rate = 7; spinX = -Math.PI / 2 * ss(p * 1.6); lift = -0.78 * ss(p * 1.6); T.armL.z = 1.1; T.armR.z = -1.1; T.legL.x = -0.2; T.legR.x = 0.15; T.head.x = -0.3; break; }
  }
  // the feet stay level with the ground whatever the legs do (less so in the air, or folded right under)
  for (const n of ['L', 'R']) { const lg = T['leg' + n], sh = T['shin' + n], fl = (st.air ? 0.3 : 0.9) * (1 - ss((sh.x - 1.0) / 0.5)) * (act === 'dead' ? 0 : 1); T['foot' + n].x = Math.max(-0.9, Math.min(0.9, -(lg.x + sh.x))) * Math.max(fl, planted) + (n === 'L' ? toeL : toeR); }
  // the back bends in two places, so a turn or a bow is shared between the waist and the ribs
  T.chest.x += T.spine.x * 0.5; T.chest.y += T.spine.y * 0.55; T.chest.z += T.spine.z * 0.5; T.spine.x *= 0.5; T.spine.y *= 0.45; T.spine.z *= 0.5;
  // a shoulder goes with its arm: it lifts as the arm rises past level, and rolls forward or back with a reach
  for (const [n, sd] of [['L', 1], ['R', -1]]) { const a = T['arm' + n], up = Math.max(0, Math.min(1.4, Math.abs(a.x) - 1.1)) + Math.max(0, sd * a.z - 0.5) * 0.6, h = T['sh' + n]; h.z += sd * 0.26 * up; h.y += -sd * 0.16 * Math.max(-1.2, Math.min(1.6, -a.x)); }
  // Every joint is on a spring, and they are not alike. The hips and legs answer at once; the ribs, arms, hands and head
  // come after and run a little past before they settle. So a move starts in the hips and arrives at the hand.
  const h0 = Math.min(dt || 0.016, 0.05), wb = rate * 1.5, steps = Math.max(1, Math.min(8, Math.ceil(wb * 1.6 * h0 / 0.35))), h = h0 / steps;
  for (const n in T) { const r = J[n].rotation, g = T[n], v = ch.V[n] || (ch.V[n] = new THREE.Vector3()), sp_ = SPRING[n] || SPRING._, w = wb * sp_[0], kq = w * w, kd = 2 * sp_[1] * w;
    for (let i = 0; i < steps; i++) { v.x += (kq * (g.x - r.x) - kd * v.x) * h; v.y += (kq * (g.y - r.y) - kd * v.y) * h; v.z += (kq * (g.z - r.z) - kd * v.z) * h; r.x += v.x * h; r.y += v.y * h; r.z += v.z * h; } }
  ch.lift += (lift - ch.lift) * (1 - Math.exp(-dt * 25));
  J.spin.rotation.x = spinX; J.spin.rotation.y = spinY; J.spin.position.y = ch.hipY + ch.lift * ch.liftK;
}
