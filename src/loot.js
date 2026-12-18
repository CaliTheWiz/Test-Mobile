// What things look like lying on the ground. A foe leaves the thing itself, modelled: a helmet is a helmet, a pair of
// gloves is a pair of gloves. Each model is built once and copied for every drop.
import * as THREE from 'three';
import { CLOTH, ITEMS, SCHOOLS } from './data.js';
import { plantModel } from './stations.js';

const C = { leather: '#6b4a2e', dleather: '#3a281a', metal: '#8d9299', dmetal: '#555a62', gold: '#d6a94a', trim: '#7a6a4c', bone: '#d8ceb6', linen: '#cdc3ac', wood: '#6a4a2c', mail: '#7b828b', mantle: '#5a5148' };
const GEM = { red: ['#d23b44', '#6a1016'], blue: ['#4f86e8', '#162f70'], amber: ['#f09a3a', '#703a08'], green: ['#4fc070', '#10502a'] };
const mats = {};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (rt, rb, h, n = 8) => new THREE.CylinderGeometry(rt, rb, h, n);
const mat = (c, e) => mats[c + '|' + (e || '')] ||= new THREE.MeshLambertMaterial({ color: c, emissive: e || '#000000', side: THREE.DoubleSide });
const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const put = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
const grp = (parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent.add(o); return o; };
// Cloth and leather are never smooth: push a surface of revolution in and out so it has folds.
function folds(geo, amp, n = 5, tw = 6) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = 1 + amp * Math.sin(Math.atan2(z, x) * n + y * tw); p.setXYZ(i, x * w, y, z * w); }
  geo.computeVertexNormals(); return geo;
}
const gem = (g, kind, r, x, y, z) => put(g, new THREE.OctahedronGeometry(r, 1), mat(...GEM[kind]), x, y, z);

// ---- one long bone: a waisted shaft with a pair of knuckles at each end
function boneOne() {
  const o = new THREE.Group(), b = grp(o, 0, 0.046, 0, 0, 0, Math.PI / 2), m = mat(C.bone);
  put(b, lathe([[0, -0.215], [0.036, -0.2], [0.03, -0.14], [0.021, -0.04], [0.021, 0.04], [0.03, 0.14], [0.036, 0.2], [0, 0.215]], 10), m);
  for (const s of [1, -1]) for (const t of [1, -1]) put(b, new THREE.SphereGeometry(0.04, 10, 8), m, 0, s * 0.215, t * 0.027).scale.set(1.05, 0.9, 0.85);
  return o;
}

// ---- a torso garment: a shell from waist to collar, flattened front to back
function shell(pts, m, fold = 0) { const geo = lathe(pts, 20); if (fold) folds(geo, fold, 6, 5); geo.scale(1, 1, 0.55); return new THREE.Mesh(geo, m); }
// ---- a hand: palm, four fingers, thumb, and a cuff
function glove(m, cuff, cm, band) {
  const h = new THREE.Group();
  put(h, new THREE.CapsuleGeometry(0.048, 0.05, 4, 10), m, 0, 0.115, 0).scale.set(1, 1, 0.5);
  for (let i = 0; i < 4; i++) put(h, new THREE.CapsuleGeometry(0.0135, 0.062 - Math.abs(i - 1.4) * 0.009, 3, 6), m, (i - 1.5) * 0.027, 0.21, 0, 0, 0, -(i - 1.5) * 0.07).scale.z = 0.8;
  put(h, new THREE.CapsuleGeometry(0.016, 0.045, 3, 6), m, 0.064, 0.118, 0, 0, 0, -0.75).scale.z = 0.8;
  put(h, lathe(cuff, 12), cm || m).scale.z = 0.6;
  if (band) put(h, new THREE.TorusGeometry(0.05, 0.009, 5, 14), band, 0, 0.155, 0, Math.PI / 2).scale.set(1, 0.55, 1); // a knuckle plate
  return h;
}
// ---- a boot: shaft, foot, sole, and bands of plate over the foot
function boot(m, d) {
  const b = new THREE.Group();
  put(b, lathe([[0.064, 0.06], [0.058, 0.2], [0.066, 0.31], [0.077, 0.335]], 12), m);
  put(b, new THREE.CapsuleGeometry(0.058, 0.13, 4, 10), m, 0, 0.06, 0.06, Math.PI / 2).scale.set(1, 1, 0.85);
  put(b, new THREE.BoxGeometry(0.108, 0.02, 0.25), d, 0, 0.01, 0.06);
  for (const z of [0.03, 0.085, 0.14]) put(b, new THREE.TorusGeometry(0.061, 0.009, 5, 10, Math.PI), d, 0, 0.052, z);
  put(b, new THREE.TorusGeometry(0.066, 0.01, 5, 14), d, 0, 0.3, 0, Math.PI / 2);
  return b;
}
// ---- a length of cloth dropped on the ground: gathered at the collar, rucked into folds, spreading to the hem
function drape(g, w, l, m, hem, jag) {
  const map = (x, z) => {
    const t = (z + l / 2) / l, gather = 0.42 + 0.58 * Math.pow(t, 0.8), cut = jag && t > 0.6 ? 0.2 * Math.abs(Math.sin(x * 19 + 0.7)) * (t - 0.6) / 0.4 : 0;
    return [x * gather + 0.05 * Math.sin(z * 6), 0.014 + 0.05 * (1 - t * 0.55) * (0.5 + 0.5 * Math.sin(x * 26)) + 0.022 * (1 + Math.sin(z * 12 + x * 5)) * t, z - cut + 0.05 * Math.sin(x * 7)];
  };
  const lay = geo => { geo.rotateX(-Math.PI / 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = map(p.getX(i), p.getZ(i)); p.setXYZ(i, x, y + p.getY(i), z); } geo.computeVertexNormals(); return geo; };
  put(g, lay(new THREE.PlaneGeometry(w, l, 18, 22)), m);
  if (hem) put(g, lay(new THREE.PlaneGeometry(w, 0.05, 18, 1).translate(0, -l / 2 + 0.03, 0.004)), hem);
}
// ---- a chain dropped in a loose loop, link by link, with a stone on it
function necklace(g, kind) {
  const link = new THREE.TorusGeometry(0.0125, 0.0042, 4, 8), m = mat(C.gold), N = 30;
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, x = 0.12 * Math.cos(a) * (1 + 0.14 * Math.sin(a * 3 + 1)), z = 0.165 * Math.sin(a) + 0.02 * Math.sin(a * 2), yaw = -a + Math.PI / 2; put(g, link, m, x, 0.011, z, i % 2 ? 0.35 : Math.PI / 2, yaw, 0); }
  put(g, new THREE.TorusGeometry(0.018, 0.006, 5, 10), m, 0.004, 0.016, 0.188, Math.PI / 2);
  gem(g, kind, 0.04, 0.006, 0.028, 0.236).scale.set(0.8, 0.62, 1.2); g.scale.setScalar(1.35);
}
function ring(g, kind) {
  const r = grp(g, 0, 0.036, 0, -1.2, 0, 0.35), m = mat(C.gold); r.scale.setScalar(1.7);
  put(r, new THREE.TorusGeometry(0.05, 0.011, 8, 24), m);
  put(r, new THREE.CylinderGeometry(0.018, 0.025, 0.02, 8), m, 0, 0.062, 0);
  for (let i = 0; i < 4; i++) put(r, new THREE.ConeGeometry(0.006, 0.022, 4), m, Math.sin(i * 1.57 + 0.78) * 0.016, 0.078, Math.cos(i * 1.57 + 0.78) * 0.016); // claws holding the stone
  gem(r, kind, 0.023, 0, 0.084, 0).scale.y = 0.85;
}

const B = {
  bone(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const b = boneOne(); b.rotation.y = [0.3, -0.95, 1.9][i]; b.position.set([0, 0.06, -0.02][i], [0, 0, 0.075][i], [0, 0.1, 0.05][i]); if (i === 2) b.rotation.z = 0.12; g.add(b); } g.scale.setScalar(1.25); },

  'head.hood'(g, o) {
    const m = mat(o.dye);
    put(g, folds(new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, 1.9), 0.05, 6, 9), m, 0, 0.16, 0, -1.75).scale.set(1, 1.05, 0.8); // the cowl, on its back, opening towards you
    put(g, folds(lathe([[0.1, 0.05], [0.19, 0.06], [0.27, 0.025], [0.3, 0]], 18), 0.07, 7, 0), m, 0, 0, 0.05); // the collar spread under it
    put(g, new THREE.ConeGeometry(0.075, 0.24, 8), m, 0, 0.1, -0.26, -1.95); // the point
  },
  'head.helm'(g) {
    const h = grp(g, 0, 0.2, 0.12, -1.25, 0, 0.15), m = mat(C.metal), d = mat(C.dmetal); // on its side, so the opening and the nasal can be seen
    put(h, lathe([[0, 0.3], [0.08, 0.29], [0.15, 0.25], [0.19, 0.18], [0.2, 0.08], [0.2, 0.02], [0.222, 0]], 18), m);
    put(h, new THREE.TorusGeometry(0.203, 0.016, 6, 24), d, 0, 0.035, 0, Math.PI / 2); // brow band
    put(h, new THREE.TorusGeometry(0.2, 0.013, 6, 16, Math.PI), d, 0, 0.1, 0, 0, Math.PI / 2); // crest, front to back
    put(h, new THREE.BoxGeometry(0.034, 0.17, 0.022), d, 0, 0.03, 0.205); // nasal
  },
  'head.circlet'(g) {
    const r = grp(g, 0, 0.034, 0, -0.1), m = mat(C.gold); r.scale.setScalar(1.15);
    put(r, new THREE.TorusGeometry(0.15, 0.012, 6, 28), m, 0, 0, 0, Math.PI / 2);
    for (const a of [-0.45, 0.45]) put(r, new THREE.ConeGeometry(0.012, 0.05, 5), m, Math.sin(a) * 0.15, 0.03, Math.cos(a) * 0.15);
    gem(r, 'blue', 0.03, 0, 0.022, 0.152).scale.y = 1.4;
  },
  'head.hat'(g, o) {
    const m = mat(o.dye), brim = lathe([[0.13, 0.035], [0.2, 0.03], [0.27, 0.012], [0.31, 0]], 22), bp = brim.attributes.position;
    for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), z = bp.getZ(i), r = Math.hypot(x, z); bp.setY(i, bp.getY(i) + 0.035 * Math.sin(Math.atan2(z, x) * 3) * (r - 0.13) / 0.18); } brim.computeVertexNormals(); // a wavy brim
    const cone = lathe([[0.135, 0.03], [0.115, 0.14], [0.08, 0.27], [0.04, 0.4], [0, 0.5]], 14), cp = cone.attributes.position;
    for (let i = 0; i < cp.count; i++) { const y = cp.getY(i); cp.setX(i, cp.getX(i) + y * y * 0.75); cp.setY(i, y - y * y * 0.25); } cone.computeVertexNormals(); // the point flops over
    put(g, brim, m); put(g, cone, m); put(g, new THREE.TorusGeometry(0.133, 0.014, 6, 20), mat(C.trim), 0, 0.045, 0, Math.PI / 2);
  },

  'body.leather'(g) {
    const t = grp(g, 0, 0.115, 0.22, -Math.PI / 2), m = mat(C.leather), d = mat(C.dleather);
    t.add(shell([[0.165, 0], [0.175, 0.08], [0.185, 0.22], [0.21, 0.36], [0.17, 0.45], [0.1, 0.48]], m, 0.025));
    put(t, new THREE.TorusGeometry(0.172, 0.018, 6, 22), d, 0, 0.035, 0, Math.PI / 2).scale.set(1, 0.55, 1); // belt
    for (const s of [1, -1]) put(t, new THREE.SphereGeometry(0.075, 10, 8), d, s * 0.2, 0.4, 0).scale.set(1.1, 0.6, 0.8); // shoulder caps
    put(t, new THREE.BoxGeometry(0.038, 0.5, 0.012), d, 0, 0.23, 0.108, 0, 0, 0.6); // the strap across the chest
    put(t, new THREE.BoxGeometry(0.05, 0.05, 0.014), mat(C.gold), 0.06, 0.3, 0.112, 0, 0, 0.6);
  },
  'body.chain'(g) {
    const t = grp(g, 0, 0.115, 0.24, -Math.PI / 2), m = mat(C.mail), d = mat(C.dmetal);
    t.add(shell([[0.19, -0.1], [0.175, 0], [0.18, 0.1], [0.19, 0.24], [0.21, 0.36], [0.17, 0.45], [0.11, 0.48]], m));
    for (let i = 0; i < 6; i++) { const y = -0.07 + i * 0.085, r = [0.188, 0.176, 0.182, 0.19, 0.203, 0.2][i]; put(t, new THREE.TorusGeometry(r, 0.006, 4, 24), d, 0, y, 0, Math.PI / 2).scale.set(1, 0.55, 1); } // rows of rings
    for (const s of [1, -1]) put(t, new THREE.CylinderGeometry(0.075, 0.085, 0.16, 10, 1, true), m, s * 0.26, 0.37, 0, 0, 0, s * 1.15).scale.z = 0.7; // short sleeves
    put(t, new THREE.TorusGeometry(0.108, 0.011, 5, 18), mat(C.trim), 0, 0.48, 0, Math.PI / 2).scale.set(1, 0.55, 1);
  },
  'body.robe'(g, o) {
    const t = grp(g, 0, 0.1, 0.02, -Math.PI / 2), m = mat(o.dye), tr = mat(C.trim);
    const sh = shell([[0.31, -0.5], [0.25, -0.3], [0.18, -0.05], [0.185, 0.2], [0.2, 0.36], [0.15, 0.45], [0.09, 0.48]], m, 0.06); sh.scale.z = 0.75; t.add(sh);
    for (const s of [1, -1]) put(t, folds(lathe([[0.1, 0], [0.07, 0.2], [0.055, 0.36]], 10), 0.06, 4, 8), m, s * 0.19, 0.4, 0, 0, 0, s * 2.3).scale.z = 0.6; // long sleeves, flung out
    put(t, new THREE.BoxGeometry(0.05, 0.9, 0.012), tr, 0, -0.03, 0.088); // the trim down the front
    put(t, new THREE.TorusGeometry(0.182, 0.012, 5, 20), tr, 0, -0.05, 0, Math.PI / 2).scale.set(1, 0.42, 1); // sash
  },

  'legs.leather'(g) {
    const t = grp(g, 0, 0.062, -0.28, -Math.PI / 2), m = mat(C.leather), d = mat(C.dleather);
    for (const s of [1, -1]) { const hip = grp(t, s * 0.088, -0.02, 0, 0, 0, s * 0.13); put(hip, folds(new THREE.CylinderGeometry(0.084, 0.058, 0.56, 10, 5, true), 0.05, 4, 9), m, 0, -0.28, 0).scale.z = 0.7; put(hip, new THREE.SphereGeometry(0.068, 8, 6), d, 0, -0.27, 0.035).scale.set(1, 1.2, 0.4); } // legs, with knee patches
    put(t, lathe([[0.13, -0.12], [0.17, -0.03], [0.174, 0.07], [0.166, 0.09]], 18), m).scale.z = 0.55; // the seat
    put(t, new THREE.TorusGeometry(0.172, 0.014, 5, 20), d, 0, 0.06, 0, Math.PI / 2).scale.set(1, 0.55, 1); // belt
  },
  'legs.plate'(g) {
    const t = grp(g, 0, 0.07, -0.28, -Math.PI / 2), m = mat(C.metal), d = mat(C.dmetal);
    for (const s of [1, -1]) {
      const hip = grp(t, s * 0.09, -0.02, 0, 0, 0, s * 0.11);
      put(hip, new THREE.CylinderGeometry(0.088, 0.072, 0.26, 10, 1, true), m, 0, -0.14, 0).scale.z = 0.8;
      put(hip, new THREE.SphereGeometry(0.076, 10, 8), d, 0, -0.29, 0.01).scale.z = 0.85; // the knee cop
      put(hip, new THREE.ConeGeometry(0.05, 0.07, 4), d, 0, -0.29, 0.07, Math.PI / 2); // and its spike
      put(hip, new THREE.CylinderGeometry(0.068, 0.055, 0.26, 10, 1, true), m, 0, -0.44, 0).scale.z = 0.8;
      put(hip, new THREE.TorusGeometry(0.058, 0.008, 5, 12), d, 0, -0.56, 0, Math.PI / 2).scale.set(1, 0.8, 1);
    }
    put(t, lathe([[0.14, -0.1], [0.178, -0.02], [0.182, 0.07]], 18), m).scale.z = 0.55;
    put(t, new THREE.TorusGeometry(0.18, 0.015, 5, 20), d, 0, 0.065, 0, Math.PI / 2).scale.set(1, 0.55, 1);
  },

  'hands.gloves'(g) { const m = mat(C.leather), cuff = [[0.052, 0], [0.046, 0.05], [0.041, 0.078]]; const a = glove(m, cuff, mat(C.dleather)); a.rotation.set(-Math.PI / 2, 0, 0.25); a.position.set(-0.08, 0.03, 0.1); const b = glove(m, cuff, mat(C.dleather)); b.scale.x = -1; b.rotation.set(-Math.PI / 2, 0, -0.75); b.position.set(0.05, 0.052, 0.06); g.add(a, b); g.scale.setScalar(1.5); },
  'hands.gauntlets'(g) { const m = mat(C.metal), d = mat(C.dmetal), cuff = [[0.088, -0.07], [0.072, 0], [0.052, 0.06], [0.046, 0.082]]; const a = glove(m, cuff, m, d); a.rotation.set(-Math.PI / 2, 0, 0.3); a.position.set(-0.09, 0.05, 0.1); const b = glove(m, cuff, m, d); b.scale.x = -1; b.rotation.set(-Math.PI / 2, 0, -0.85); b.position.set(0.07, 0.075, 0.05); g.add(a, b); g.scale.setScalar(1.5); },
  'hands.wraps'(g) {
    const m = mat(C.linen), d = mat('#9c937e');
    for (const [x, z, ry] of [[-0.1, 0, 0.4], [0.1, 0.06, -0.9]]) { const r = grp(g, x, 0.07, z, 0, ry, 0); put(r, new THREE.CylinderGeometry(0.07, 0.07, 0.09, 16), m, 0, 0, 0, Math.PI / 2); for (const q of [0.022, 0.042, 0.06]) put(r, new THREE.TorusGeometry(q, 0.0045, 4, 14), d, 0, 0, 0.046); } // two rolls, the winding showing on the end
    const tail = new THREE.PlaneGeometry(0.34, 0.085, 12, 1).rotateX(-Math.PI / 2), p = tail.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setY(i, 0.012 + 0.012 * Math.sin(x * 30)); p.setZ(i, p.getZ(i) + 0.06 * Math.sin(x * 8)); } tail.computeVertexNormals();
    put(g, tail, m, -0.26, 0, 0.04, 0, 0.5, 0); // a loose end
  },

  'feet.sabatons'(g) { const m = mat(C.metal), d = mat(C.dmetal), a = boot(m, d); a.position.set(-0.09, 0, 0); a.rotation.y = 0.3; const b = boot(m, d); b.rotation.set(0, -0.6, Math.PI / 2); b.position.set(0.2, 0.062, 0.02); g.add(a, b); g.scale.setScalar(1.25); }, // one standing, one fallen over

  bar(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const sh = new THREE.Shape(); sh.moveTo(-0.07, 0); sh.lineTo(0.07, 0); sh.lineTo(0.045, 0.06); sh.lineTo(-0.045, 0.06); sh.closePath(); put(g, new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 }).translate(0, 0, -0.15), mat('#c9793a', '#3a1c08'), [0, 0.17, 0.085][i], [0, 0, 0.066][i], 0, 0, [0.1, -0.1, 0.05][i], 0); } g.scale.setScalar(1.3); }, // cast bars, stacked
  'back.crest'(g) { drape(g, 0.74, 0.98, mat('#2f5a3a'), mat(C.gold)); put(g, cyl(0.1, 0.1, 0.012, 5), mat(C.gold), 0.02, 0.085, -0.05); put(g, cyl(0.082, 0.082, 0.014, 5), mat('#234a2e'), 0.02, 0.086, -0.05); put(g, box(0.012, 0.012, 0.1), mat(C.gold), 0.02, 0.095, -0.05); for (const s of [1, -1]) for (let i = 0; i < 2; i++) put(g, box(0.04, 0.012, 0.014), mat(C.gold), 0.02 + s * 0.02, 0.095, -0.075 + i * 0.03, 0, s * 0.6, 0); },
  'back.cape'(g, o) { drape(g, 0.72, 0.95, mat(o.dye), mat(C.trim)); },
  'back.tatter'(g) { drape(g, 0.66, 0.7, mat(C.mantle), null, true); },
  'back.quiver'(g) {
    const q = grp(g, -0.3, 0.075, 0, 0, 0.2, -Math.PI / 2 + 0.07), m = mat(C.leather), d = mat(C.dleather);
    put(q, lathe([[0, 0], [0.05, 0], [0.056, 0.03], [0.062, 0.5], [0.07, 0.52], [0.062, 0.52]], 12), m);
    for (const y of [0.12, 0.42]) put(q, new THREE.TorusGeometry(0.062, 0.008, 5, 14), d, 0, y, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) { const a = grp(q, Math.cos(i * 1.7) * 0.025, 0.36, Math.sin(i * 1.7) * 0.025, Math.sin(i * 2.3) * 0.05, 0, Math.cos(i * 1.9) * 0.05); put(a, new THREE.CylinderGeometry(0.006, 0.006, 0.42, 5), mat(C.wood), 0, 0.21, 0); for (const r of [0, Math.PI / 2]) put(a, new THREE.BoxGeometry(0.036, 0.08, 0.003), mat(C.linen), 0, 0.37, 0, 0, r, 0); } // arrows, fletched
    put(q, new THREE.TorusGeometry(0.2, 0.008, 5, 18, Math.PI * 1.15), d, -0.05, 0.27, 0, 0, 0, Math.PI / 2 - 0.3).scale.set(1, 0.5, 1); // the strap
  },

  'neck.vigor'(g) { necklace(g, 'red'); }, 'neck.sapphire'(g) { necklace(g, 'blue'); }, 'neck.amber'(g) { necklace(g, 'amber'); },
  'ring.might'(g) { ring(g, 'red'); }, 'ring.swift'(g) { ring(g, 'green'); }, 'ring.focus'(g) { ring(g, 'blue'); },
};

// ---- tools, food and gathered goods
const haft = (len, r = 0.016) => { const g = new THREE.CylinderGeometry(r * 0.85, r, len, 7, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.012 * Math.sin((p.getY(i) / len + 0.5) * 3.1)); g.computeVertexNormals(); return g; }; // a handle with a slight curve to it
function axeHead() { const s = new THREE.Shape(); s.moveTo(0, 0.035); s.lineTo(0.07, 0.05); s.quadraticCurveTo(0.14, 0.07, 0.15, 0.1); s.quadraticCurveTo(0.175, 0, 0.15, -0.1); s.quadraticCurveTo(0.14, -0.07, 0.07, -0.05); s.lineTo(0, -0.035); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 1 }).translate(0, 0, -0.012); }
function fishGeo() { const g = lathe([[0, -0.2], [0.02, -0.17], [0.05, -0.08], [0.058, 0.02], [0.045, 0.12], [0.02, 0.19], [0.012, 0.2]], 10); g.scale(0.55, 1, 1); return g; }
function fishOne(m, fin) { const f = new THREE.Group(), b = grp(f, 0, 0.032, 0, 0, 0, Math.PI / 2); put(b, fishGeo(), m); const t = new THREE.Shape(); t.moveTo(0, 0); t.lineTo(0.07, 0.09); t.lineTo(0.03, 0); t.lineTo(0.07, -0.09); t.closePath(); put(b, new THREE.ShapeGeometry(t), fin, 0, 0.19, 0, 0, Math.PI / 2, Math.PI / 2); put(b, new THREE.SphereGeometry(0.008, 6, 4), mat('#111111'), 0.022, -0.14, 0.02); return f; }
Object.assign(B, {
  hatchet(g) { const t = grp(g, 0, 0.03, 0, 0, 0, Math.PI / 2); put(t, haft(0.52), mat(C.wood)); put(t, axeHead(), mat(C.metal), 0.005, 0.2, 0); put(t, new THREE.CylinderGeometry(0.021, 0.021, 0.07, 7), mat(C.dleather), 0, -0.22, 0); },
  pickaxe(g) {
    const t = grp(g, 0, 0.035, 0, 0, 0, Math.PI / 2); put(t, haft(0.62, 0.018), mat(C.wood));
    const c = new THREE.TorusGeometry(0.34, 0.02, 6, 14, 1.25).rotateZ(Math.PI / 2 - 0.625), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - Math.min(1, Math.abs(p.getX(i)) / 0.2) * 0.75; p.setZ(i, p.getZ(i) * k); p.setY(i, 0.34 + (p.getY(i) - 0.34) * (0.4 + 0.6 * k) ); } c.computeVertexNormals(); // a curved head tapering to two points
    put(t, c, mat(C.dmetal), 0, -0.07, 0); put(t, new THREE.BoxGeometry(0.06, 0.05, 0.05), mat(C.dmetal), 0, 0.27, 0);
  },
  rod(g) { const t = grp(g, 0, 0.02, 0, 0, 0.3, Math.PI / 2 - 0.04); const r = new THREE.CylinderGeometry(0.005, 0.014, 1.15, 6, 8), p = r.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) / 1.15 + 0.5; p.setX(i, p.getX(i) + 0.09 * u * u); } r.computeVertexNormals(); put(t, r, mat(C.wood)); put(t, new THREE.CylinderGeometry(0.018, 0.018, 0.16, 7), mat(C.dleather), 0, -0.5, 0); put(t, new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), mat(C.dmetal), 0.02, -0.38, 0, 0, 0, Math.PI / 2); put(g, new THREE.TorusGeometry(0.05, 0.003, 4, 12, 4.5), mat(C.linen), -0.5, 0.012, 0.16, Math.PI / 2); },
  tinderbox(g) { const m = mat(C.dmetal); put(g, new THREE.BoxGeometry(0.16, 0.06, 0.1), m, 0, 0.03, 0); const lid = grp(g, 0, 0.06, -0.05, -0.9); put(lid, new THREE.BoxGeometry(0.16, 0.012, 0.1), m, 0, 0, 0.05); put(g, new THREE.DodecahedronGeometry(0.028), mat('#2c2c30'), 0.035, 0.07, 0.01); put(g, new THREE.TorusGeometry(0.03, 0.008, 4, 10, Math.PI), mat(C.metal), -0.035, 0.062, 0.01, 0, 0.5, 0); g.scale.setScalar(1.3); }, // open, with flint and striker in it
  bread(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const b = grp(g, [0, 0.19, 0.08][i], [0, 0, 0.09][i], [0, 0.07, 0.03][i], 0, [0.3, -0.5, 1.2][i], 0); const lf = new THREE.SphereGeometry(0.11, 14, 10), p = lf.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) p.setY(j, p.getY(j) * 0.25); lf.computeVertexNormals(); put(b, lf, mat('#b47a3c'), 0, 0.03, 0).scale.set(1.35, 0.8, 0.9); for (const x of [-0.06, 0, 0.06]) put(b, new THREE.TorusGeometry(0.06, 0.008, 4, 8, Math.PI), mat('#e2c08a'), x, 0.045, 0, 0, Math.PI / 2 + 0.35, 0).scale.set(1, 0.9, 1); } }, // loaves, slashed on top
  logs(g, o) { const bark = mat('#5a4230'), end = mat('#c9a878'); for (let i = 0; i < Math.min(o.n, 3); i++) { const b = grp(g, [0, 0.02, 0.01][i], [0.075, 0.075, 0.2][i], [-0.085, 0.085, 0][i], 0, [0.06, -0.08, 0.12][i], Math.PI / 2); put(b, folds(new THREE.CylinderGeometry(0.075, 0.08, 0.62, 10, 1, true), 0.05, 7, 0), bark); for (const s of [1, -1]) put(b, new THREE.CircleGeometry(0.074, 10), end, 0, s * 0.31, 0, -s * Math.PI / 2); put(b, new THREE.CylinderGeometry(0.018, 0.024, 0.07, 5), bark, 0.085, 0.12, 0, 0, 0, -1.2); } }, // split lengths with the knot of a lopped branch
  ore(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const b = grp(g, [0, 0.2, 0.09][i], [0.07, 0.06, 0.05][i], [0, 0.05, 0.17][i], i, i * 2, 0); const r = new THREE.DodecahedronGeometry(0.1, 1), p = r.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), w = 1 + 0.22 * Math.sin(x * 31 + y * 17) * Math.cos(z * 23); p.setXYZ(j, x * w, y * w * 0.8, z * w); } r.computeVertexNormals(); put(b, r, mat('#7c766e')); for (const [x, y, z] of [[0.05, 0.05, 0.03], [-0.04, 0.03, 0.06], [0.01, 0.07, -0.04]]) put(b, new THREE.OctahedronGeometry(0.028), mat('#c9793a', '#3a1c08'), x, y, z); } }, // lumps of rock with copper showing
  trout(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const f = fishOne(mat('#8fa3a8'), mat('#6f8388')); f.position.set([0, 0.05, -0.03][i], [0, 0, 0.04][i], [0, 0.1, 0.05][i]); f.rotation.y = [0.2, -0.3, 1.3][i]; g.add(f); } g.scale.setScalar(1.25); },
  salmon(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const f = fishOne(mat('#c88a7a'), mat('#a86a5a')); f.position.set([0, 0.05, -0.03][i], [0, 0, 0.04][i], [0, 0.1, 0.05][i]); f.rotation.y = [0.2, -0.3, 1.3][i]; g.add(f); } g.scale.setScalar(1.45); },
  seafish(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const f = fishOne(mat('#6a8ab0'), mat('#4a6a90')); f.position.set([0, 0.05, -0.03][i], [0, 0, 0.04][i], [0, 0.1, 0.05][i]); f.rotation.y = [0.2, -0.3, 1.3][i]; g.add(f); } g.scale.setScalar(1.6); },
  cookedsalmon(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const f = fishOne(mat('#d89a5a'), mat('#a86a3a')); f.position.set([0, 0.05, -0.03][i], [0, 0, 0.04][i], [0, 0.1, 0.05][i]); f.rotation.y = [0.2, -0.3, 1.3][i]; g.add(f); } g.scale.setScalar(1.45); },
  cookedseafish(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const f = fishOne(mat('#c8a878'), mat('#98784a')); f.position.set([0, 0.05, -0.03][i], [0, 0, 0.04][i], [0, 0.1, 0.05][i]); f.rotation.y = [0.2, -0.3, 1.3][i]; g.add(f); } g.scale.setScalar(1.6); },
  cooked(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const f = fishOne(mat('#b8793f'), mat('#8a5528')); f.position.set([0, 0.05, -0.03][i], [0, 0, 0.04][i], [0, 0.1, 0.05][i]); f.rotation.y = [0.2, -0.3, 1.3][i]; g.add(f); } g.scale.setScalar(1.25); },
  stew(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const b = grp(g, [0, 0.27, 0.12][i], 0, [0, 0.06, 0.24][i]); put(b, lathe([[0, 0], [0.08, 0], [0.13, 0.04], [0.15, 0.1], [0.155, 0.12], [0.14, 0.12], [0.13, 0.06]], 14), mat(C.wood)); const top = new THREE.CircleGeometry(0.135, 14), tp = top.attributes.position; for (let j = 0; j < tp.count; j++) tp.setZ(j, 0.008 * Math.sin(tp.getX(j) * 60) * Math.cos(tp.getY(j) * 50)); top.computeVertexNormals(); put(b, top, mat('#7a4a26'), 0, 0.105, 0, -Math.PI / 2); for (let j = 0; j < 4; j++) put(b, new THREE.DodecahedronGeometry(0.022, 0), mat(j % 2 ? '#c98a3a' : '#5f8f3e'), Math.cos(j * 1.6) * 0.06, 0.11, Math.sin(j * 1.6) * 0.06); } }, // bowls of stew, bits of carrot and greens in it
  pelt(g) { const sh = new THREE.Shape(); sh.moveTo(-0.22, -0.3); sh.quadraticCurveTo(-0.34, 0, -0.2, 0.28); sh.quadraticCurveTo(0, 0.38, 0.2, 0.28); sh.quadraticCurveTo(0.34, 0, 0.22, -0.3); sh.quadraticCurveTo(0, -0.36, -0.22, -0.3); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.015, bevelSegments: 2 }); folds(geo, 0.04, 5, 9); put(g, geo, mat('#c4622d'), 0, 0.03, 0, -Math.PI / 2); for (const s of [1, -1]) put(g, new THREE.ConeGeometry(0.04, 0.16, 5), mat('#c4622d'), s * 0.28, 0.025, -0.24, Math.PI / 2, 0, -s * 0.9).scale.z = 0.4; const t = grp(g, 0, 0.04, 0.3, 0, 0.5, 0); put(t, new THREE.SphereGeometry(0.08, 8, 6), mat('#c4622d'), 0, 0, 0.12).scale.set(0.9, 0.5, 2); put(t, new THREE.SphereGeometry(0.06, 8, 6), mat('#efe8da'), 0, 0, 0.3).scale.set(0.9, 0.5, 1.4); g.scale.setScalar(1.3); }, // a pelt laid flat, legs splayed, the brush beside it
  key(g) { const k = grp(g, 0, 0.012, 0, -Math.PI / 2); put(k, new THREE.TorusGeometry(0.045, 0.012, 6, 14), mat(C.gold)); put(k, cyl(0.009, 0.009, 0.16, 6), mat(C.gold), 0.12, 0, 0, 0, 0, Math.PI / 2); for (const x of [0.17, 0.2]) put(k, box(0.018, 0.05, 0.016), mat(C.gold), x, -0.025, 0); put(k, new THREE.TorusGeometry(0.014, 0.005, 4, 8), mat(C.gold), 0.03, 0, 0); g.scale.setScalar(2.2); },
  package(g) { put(g, box(0.36, 0.16, 0.26), mat('#b39a74'), 0, 0.08, 0); for (const s of [1, -1]) { put(g, box(0.012, 0.16, 0.012), mat('#6a5636'), 0, 0.08, s * 0.131); put(g, box(0.012, 0.16, 0.012), mat('#6a5636'), s * 0.181, 0.08, 0); } put(g, box(0.37, 0.01, 0.012), mat('#6a5636'), 0, 0.162, 0); put(g, box(0.012, 0.01, 0.27), mat('#6a5636'), 0, 0.162, 0); put(g, cyl(0.04, 0.042, 0.014, 12), mat('#8a1f1c', '#2a0606'), 0, 0.17, 0); const tw = grp(g, 0, 0.179, 0); put(tw, box(0.016, 0.004, 0.032), mat('#6a1414'), 0, 0, 0); for (const x of [-0.011, 0, 0.011]) put(tw, box(0.006, 0.004, 0.008), mat('#6a1414'), x, 0, -0.019); g.scale.setScalar(1.3); }, // wrapped and tied, a tower pressed in the wax
  burnt(g, o) { for (let i = 0; i < Math.min(o.n, 3); i++) { const f = fishOne(mat('#2a2522'), mat('#1c1816')); f.position.set([0, 0.05, -0.03][i], [0, 0, 0.04][i], [0, 0.1, 0.05][i]); f.rotation.y = [0.2, -0.3, 1.3][i]; g.add(f); } g.scale.setScalar(1.25); },
});

const cache = {};
// The model for n of an item. `app` is the hero's look: dyed cloth lies there in the colour it would be worn in.
// What the stock leaves: a cut of meat, a folded hide, a bundle of wool, a few feathers.
const lm = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
const cut = c => g => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lm(c)); m.scale.set(1.3, 0.5, 0.95); m.position.y = 0.08; g.add(m); const f = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 5, 12), lm('#e9dcc8')); f.rotation.x = Math.PI / 2; f.scale.set(1.3, 0.95, 1); f.position.y = 0.1; g.add(f); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 6), lm('#efe8da')); b.position.y = 0.12; g.add(b); };
B.beef = cut('#a8433a'); B.boarmeat = cut('#9a4a44'); B.bearmeat = cut('#7a2f2c'); B.roastboar = cut('#7a4a2c'); B.roastbear = cut('#5e3520'); B.bearpelt = g => { B.pelt(g); g.scale.setScalar(1.5); g.traverse(o => { if (o.isMesh) o.material = lm('#4e3626'); }); }; B.tusk = g => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 6, 12, 1.9), lm('#e8dfc8')); m.rotation.x = -Math.PI / 2; m.position.y = 0.025; g.add(m); }; B.roastbeef = cut('#6e3d26'); B.roastmutton = cut('#7a4a2c'); B.roastfowl = cut('#b9782f'); B.burntmeat = cut('#2a221e'); B.mutton = cut('#b8574a'); B.fowl = cut('#e0b49a');
B.hide = g => { for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5 - i * 0.04, 0.035, 0.36 - i * 0.03), lm(i % 2 ? '#e9e2d6' : '#7a5236')); m.position.y = 0.02 + i * 0.036; m.rotation.y = i * 0.12; g.add(m); } };
B.wool = g => { for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), lm('#ece6d8')); m.position.set(Math.cos(i * 1.3) * 0.1, 0.1 + (i % 2) * 0.06, Math.sin(i * 1.3) * 0.1); g.add(m); } };
B.feather = g => { for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.06, 0.12, 0, 0.3); s.quadraticCurveTo(-0.06, 0.12, 0, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), lm(['#e8e0d0', '#a8683a', '#efe8da'][i])); m.rotation.set(-Math.PI / 2 + 0.1, 0, i * 0.9 - 0.9); m.position.set(i * 0.05 - 0.05, 0.02 + i * 0.006, 0); g.add(m); } };
// Things of the house and the field.
B.oaklogs = B.willowlogs = B.maplelogs = B.yewlogs = B.logs;
for (const k of ['cabbage', 'wheat', 'berries', 'herb']) B[k] = g => { const p = plantModel(k, 1).full; if (k === 'wheat') { p.rotation.z = Math.PI / 2 - 0.08; p.position.set(-0.4, 0.05, 0); } g.add(p); };
const LT = (pts, n = 14) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
B['w.sword'] = g => { const t = grp(g, 0, 0.02, 0, 0, 0, Math.PI / 2); put(t, box(0.05, 0.62, 0.012), mat(C.metal), 0, 0.2, 0); put(t, new THREE.ConeGeometry(0.025, 0.08, 4), mat(C.metal), 0, 0.55, 0).scale.z = 0.25; put(t, box(0.2, 0.03, 0.03), mat('#b87a4a'), 0, -0.12, 0); put(t, cyl(0.016, 0.018, 0.16, 7), mat(C.leather), 0, -0.21, 0); put(t, new THREE.SphereGeometry(0.026, 7, 6), mat('#b87a4a'), 0, -0.3, 0); };
B['w.bow'] = g => { const t = grp(g, 0, 0.02, 0, Math.PI / 2); const a = put(t, new THREE.TorusGeometry(0.42, 0.016, 6, 20, 2.0), mat(C.wood), -0.25, 0, 0, 0, 0, -1.0); put(t, cyl(0.003, 0.003, 0.72, 4), mat('#e8dfc8'), -0.022, 0, 0); put(t, cyl(0.022, 0.022, 0.12, 7), mat(C.leather), 0.17, 0, 0); };
B['w.staff'] = g => { const t = grp(g, 0, 0.03, 0, 0, 0, Math.PI / 2); put(t, haft(1.3, 0.02), mat(C.wood)); put(t, new THREE.IcosahedronGeometry(0.06, 1), mat('#8fd0ff', '#2a6a9a'), 0, 0.7, 0); for (let i = 0; i < 3; i++) put(t, new THREE.TorusGeometry(0.028, 0.006, 4, 8), mat(C.gold), 0, 0.56 + i * 0.03, 0, Math.PI / 2); };
B.tonic = g => { put(g, new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.06, 0.03], [0.055, 0.1], [0.02, 0.14], [0.02, 0.18], [0.028, 0.185], [0, 0.185]].map(([r, y]) => new THREE.Vector2(r, y)), 10), mat('#6fae7a', '#1c3a22')); put(g, cyl(0.022, 0.022, 0.03, 8), mat('#8a6a48'), 0, 0.2, 0); };
B.spade = g => { const t = grp(g, 0, 0.03, 0, 0, 0, Math.PI / 2); put(t, cyl(0.018, 0.02, 0.8, 7), mat(C.wood), 0, 0.1, 0); put(t, new THREE.TorusGeometry(0.06, 0.014, 6, 12, Math.PI), mat(C.wood), 0, 0.5, 0); put(t, cyl(0.014, 0.014, 0.12, 6), mat(C.wood), 0, 0.5, 0, 0, 0, Math.PI / 2); const s = new THREE.Shape(); s.moveTo(-0.09, 0); s.lineTo(0.09, 0); s.lineTo(0.085, -0.16); s.quadraticCurveTo(0, -0.27, -0.085, -0.16); s.closePath(); const bl = put(t, new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), mat(C.metal), 0, -0.3, -0.006); put(t, cyl(0.024, 0.02, 0.1, 7), mat(C.dmetal), 0, -0.27, 0); };
B.hammer = g => { const t = grp(g, 0, 0.035, 0, 0, 0, Math.PI / 2); put(t, cyl(0.016, 0.02, 0.36, 7), mat(C.wood), 0, 0, 0); put(t, box(0.06, 0.06, 0.16), mat(C.dmetal), 0, 0.17, 0.01); put(t, cyl(0.036, 0.036, 0.03, 8), mat(C.metal), 0, 0.17, 0.1, Math.PI / 2); for (const s of [-1, 1]) put(t, box(0.016, 0.05, 0.09), mat(C.dmetal), s * 0.014, 0.165, -0.1, 0.35, s * 0.12, 0); };
B.saw = g => { const s = new THREE.Shape(); s.moveTo(0, 0.02); s.lineTo(0.5, 0.05); s.lineTo(0.5, 0.075); s.lineTo(0, 0.13); s.closePath(); const t = grp(g, -0.3, 0.012, 0, -Math.PI / 2); put(t, new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }), mat(C.metal)); for (let i = 0; i < 16; i++) put(t, new THREE.ConeGeometry(0.012, 0.022, 3), mat(C.metal), 0.02 + i * 0.03, 0.012 + i * 0.0019, 0.003, 0, 0, Math.PI); const h = new THREE.Shape(); h.moveTo(-0.14, 0); h.lineTo(0, 0); h.lineTo(0, 0.14); h.lineTo(-0.1, 0.15); h.quadraticCurveTo(-0.17, 0.1, -0.14, 0); const hole = new THREE.Path(); hole.absellipse(-0.075, 0.075, 0.035, 0.045, 0, Math.PI * 2); h.holes.push(hole); put(t, new THREE.ExtrudeGeometry(h, { depth: 0.024, bevelEnabled: false }), mat(C.wood), 0.01, 0, -0.009); };
B.bowl = g => { put(g, LT([[0, 0.012], [0.07, 0.012], [0.075, 0], [0.085, 0.004], [0.15, 0.085], [0.158, 0.1], [0.146, 0.1], [0.08, 0.03], [0, 0.026]], 18), mat('#9a7448')); };
B.bucket = g => { put(g, LT([[0, 0.02], [0.13, 0.02], [0.13, 0], [0.14, 0], [0.175, 0.32], [0.16, 0.32], [0.125, 0.04], [0, 0.04]], 14), mat('#8a6a48')); for (const y of [0.07, 0.25]) put(g, new THREE.TorusGeometry(0.15 + y * 0.1, 0.01, 5, 18), mat(C.dmetal), 0, y, 0, Math.PI / 2); put(g, new THREE.TorusGeometry(0.17, 0.008, 5, 16, Math.PI), mat(C.dmetal), 0, 0.3, 0, -0.5); };
B.mug = g => { put(g, LT([[0, 0.012], [0.055, 0.012], [0.058, 0], [0.066, 0], [0.062, 0.14], [0.052, 0.14], [0.05, 0.025], [0, 0.025]], 12), mat('#b9a27a')); put(g, new THREE.TorusGeometry(0.036, 0.01, 5, 10, Math.PI), mat('#b9a27a'), 0.062, 0.075, 0, 0, 0, -Math.PI / 2); for (const y of [0.03, 0.115]) put(g, new THREE.TorusGeometry(0.064, 0.005, 4, 14), mat(C.dmetal), 0, y, 0, Math.PI / 2); };
B.candle = g => { put(g, LT([[0, 0.008], [0.07, 0.008], [0.085, 0.022], [0.078, 0.026], [0.03, 0.014], [0.03, 0.03], [0, 0.03]], 12), mat(C.dmetal)); put(g, new THREE.TorusGeometry(0.02, 0.006, 4, 8), mat(C.dmetal), 0.085, 0.022, 0); put(g, cyl(0.022, 0.026, 0.13, 8), mat('#e8dfc4'), 0, 0.095, 0); put(g, cyl(0.003, 0.003, 0.02, 4), mat('#2a221e'), 0, 0.168, 0); for (let i = 0; i < 3; i++) put(g, new THREE.SphereGeometry(0.008, 5, 4), mat('#e8dfc4'), Math.cos(i * 2.2) * 0.024, 0.12 - i * 0.03, Math.sin(i * 2.2) * 0.024).scale.y = 2; };
B.rope = g => { for (let i = 0; i < 4; i++) put(g, new THREE.TorusGeometry(0.15 - (i % 2) * 0.012, 0.022, 6, 18), mat(i % 2 ? '#b89a66' : '#a88a58'), (i % 2) * 0.01, 0.022 + i * 0.038, 0, Math.PI / 2, 0, i * 0.4); put(g, cyl(0.02, 0.02, 0.22, 6), mat('#a88a58'), 0.2, 0.022, 0.06, Math.PI / 2, 0, 0.5); };
B.sickle = g => { const t = grp(g, 0, 0.02, 0, -Math.PI / 2); put(t, cyl(0.017, 0.02, 0.16, 7), mat(C.wood), 0, -0.08, 0); const bl = put(t, new THREE.TorusGeometry(0.15, 0.012, 4, 16, Math.PI * 1.15), mat(C.metal), 0.15, 0.02, 0, 0, 0, Math.PI * 0.95); bl.scale.z = 0.35; };
// ---- weapons by class (T015). Each is built standing up from its grip, in the tier's metal and wood, then laid flat.
const WM = {
  dagger(t, M, W) { put(t, box(0.045, 0.3, 0.012), M, 0, 0.17, 0); put(t, new THREE.ConeGeometry(0.023, 0.07, 4), M, 0, 0.355, 0).scale.z = 0.25; put(t, box(0.13, 0.025, 0.03), W, 0, 0.01, 0); put(t, cyl(0.015, 0.017, 0.12, 7), mat(C.leather), 0, -0.06, 0); },
  sword(t, M, W) { put(t, box(0.05, 0.62, 0.012), M, 0, 0.33, 0); put(t, new THREE.ConeGeometry(0.025, 0.08, 4), M, 0, 0.68, 0).scale.z = 0.25; put(t, box(0.2, 0.03, 0.03), W, 0, 0.01, 0); put(t, cyl(0.016, 0.018, 0.16, 7), mat(C.leather), 0, -0.08, 0); put(t, new THREE.SphereGeometry(0.026, 7, 6), W, 0, -0.17, 0); },
  scimitar(t, M, W) { for (let i = 0; i < 5; i++) put(t, box(0.05 + 0.012 * i, 0.15, 0.012), M, 0.012 * i * i, 0.09 + i * 0.135, 0, 0, 0, -0.09 * i); put(t, new THREE.ConeGeometry(0.04, 0.1, 4), M, 0.21, 0.72, 0, 0, 0, -0.5).scale.z = 0.2; put(t, box(0.14, 0.03, 0.035), W, 0, 0.01, 0); put(t, cyl(0.016, 0.018, 0.15, 7), mat(C.leather), 0, -0.07, 0); },
  rapier(t, M, W) { put(t, cyl(0.004, 0.011, 0.82, 5), M, 0, 0.43, 0); put(t, new THREE.SphereGeometry(0.06, 10, 6, 0, 6.3, 0, 1.6), W, 0, 0.0, 0, Math.PI); put(t, cyl(0.014, 0.016, 0.14, 7), mat(C.leather), 0, -0.08, 0); put(t, new THREE.SphereGeometry(0.022, 7, 6), W, 0, -0.16, 0); },
  axe(t, M, W) { put(t, haft(0.66, 0.017), W, 0, 0.25, 0); const sh = new THREE.Shape(); sh.moveTo(0, -0.04); sh.lineTo(0.13, -0.11); sh.quadraticCurveTo(0.17, 0, 0.13, 0.11); sh.lineTo(0, 0.04); sh.closePath(); const hd = put(t, new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }), M, 0.01, 0.5, -0.015); hd.scale.set(1.5, 1.5, 1.5); put(t, box(0.05, 0.16, 0.04), M, 0, 0.5, 0); },
  mace(t, M, W) { put(t, haft(0.6, 0.017), W, 0, 0.22, 0); put(t, new THREE.IcosahedronGeometry(0.062, 1), M, 0, 0.55, 0); for (let i = 0; i < 6; i++) put(t, box(0.02, 0.13, 0.05), M, Math.cos(i * 1.047) * 0.06, 0.55, Math.sin(i * 1.047) * 0.06, 0, -i * 1.047); put(t, cyl(0.02, 0.02, 0.04, 7), M, 0, -0.1, 0); },
  spear(t, M, W) { put(t, haft(1.3, 0.016), W, 0, 0.45, 0); put(t, new THREE.ConeGeometry(0.04, 0.22, 4), M, 0, 1.2, 0).scale.z = 0.35; put(t, cyl(0.022, 0.02, 0.06, 7), M, 0, 1.07, 0); },
  greatsword(t, M, W) { put(t, box(0.085, 0.95, 0.015), M, 0, 0.52, 0); put(t, new THREE.ConeGeometry(0.043, 0.12, 4), M, 0, 1.05, 0).scale.z = 0.2; put(t, box(0.34, 0.035, 0.035), W, 0, 0.03, 0); put(t, cyl(0.018, 0.02, 0.3, 7), mat(C.leather), 0, -0.14, 0); put(t, new THREE.SphereGeometry(0.032, 7, 6), W, 0, -0.3, 0); },
  warhammer(t, M, W) { put(t, haft(1.0, 0.02), W, 0, 0.36, 0); put(t, box(0.28, 0.13, 0.13), M, 0, 0.86, 0); for (const s of [1, -1]) put(t, box(0.03, 0.16, 0.16), M, s * 0.14, 0.86, 0); put(t, cyl(0.024, 0.024, 0.05, 7), M, 0, -0.14, 0); },
  halberd(t, M, W) { put(t, haft(1.35, 0.017), W, 0, 0.5, 0); const sh = new THREE.Shape(); sh.moveTo(0, -0.05); sh.lineTo(0.15, -0.14); sh.quadraticCurveTo(0.2, 0, 0.15, 0.14); sh.lineTo(0, 0.05); sh.closePath(); const hd = put(t, new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false }), M, 0.01, 0.98, -0.014); hd.scale.set(1.7, 1.7, 1.7); put(t, new THREE.ConeGeometry(0.035, 0.34, 4), M, 0, 1.33, 0).scale.z = 0.4; put(t, new THREE.ConeGeometry(0.035, 0.2, 4), M, -0.1, 0.98, 0, 0, 0, Math.PI / 2); },
  claws(t, M, W) { put(t, cyl(0.06, 0.055, 0.13, 10, 1, true), mat(C.leather), 0, 0.02, 0); for (let i = -1; i <= 1; i++) { put(t, cyl(0.007, 0.012, 0.2, 5), M, i * 0.035, 0.18, 0.02, 0.25); put(t, new THREE.ConeGeometry(0.008, 0.09, 5), M, i * 0.035, 0.31, 0.065, 0.7); } put(t, box(0.13, 0.03, 0.02), M, 0, 0.09, 0.03); },
  shortbow(t, M, W) { t.rotation.set(Math.PI / 2, 0, 0); put(t, new THREE.TorusGeometry(0.42, 0.024, 6, 20, 2.0), W, -0.25, 0, 0, 0, 0, -1.0); put(t, cyl(0.003, 0.003, 0.72, 4), mat('#e8dfc8'), -0.022, 0, 0); put(t, cyl(0.022, 0.022, 0.12, 7), mat(C.leather), 0.17, 0, 0); },
  longbow(t, M, W) { t.rotation.set(Math.PI / 2, 0, 0); put(t, new THREE.TorusGeometry(0.78, 0.03, 6, 26, 1.5), W, -0.6, 0, 0, 0, 0, -0.75); put(t, cyl(0.003, 0.003, 1.06, 4), mat('#e8dfc8'), -0.03, 0, 0); put(t, cyl(0.024, 0.024, 0.16, 7), mat(C.leather), 0.18, 0, 0); for (const s of [1, -1]) put(t, new THREE.ConeGeometry(0.014, 0.05, 5), M, -0.03, s * 0.54, 0); },
  crossbow(t, M, W) { put(t, box(0.05, 0.6, 0.04), W, 0, 0.2, 0); put(t, new THREE.TorusGeometry(0.3, 0.014, 5, 16, 1.6), M, 0, 0.14, 0, 0, 0, Math.PI / 2 - 0.8); put(t, box(0.5, 0.004, 0.004), mat('#e8dfc8'), 0, 0.33, 0.01); put(t, box(0.02, 0.3, 0.01), M, 0, 0.28, 0.025); put(t, box(0.03, 0.06, 0.05), M, 0, 0.02, -0.035); },
  knives(t, M, W) { for (let i = -1; i <= 1; i++) { const k = grp(t, i * 0.07, 0.02, 0, 0, 0, -i * 0.35); put(k, box(0.032, 0.2, 0.008), M, 0, 0.14, 0); put(k, new THREE.ConeGeometry(0.016, 0.05, 4), M, 0, 0.265, 0).scale.z = 0.25; put(k, cyl(0.011, 0.011, 0.09, 6), W, 0, 0, 0); } },
  staff(t, M, W) { put(t, haft(1.3, 0.02), W, 0, 0.45, 0); put(t, new THREE.IcosahedronGeometry(0.06, 1), mat('#8fd0ff', '#2a6a9a'), 0, 1.15, 0); for (let i = 0; i < 3; i++) put(t, new THREE.TorusGeometry(0.028, 0.006, 4, 8), M, 0, 1.01 + i * 0.03, 0, Math.PI / 2); },
  wand(t, M, W) { put(t, haft(0.42, 0.013), W, 0, 0.14, 0); put(t, new THREE.OctahedronGeometry(0.035), mat('#8fd0ff', '#2a6a9a'), 0, 0.39, 0); put(t, new THREE.TorusGeometry(0.02, 0.005, 4, 8), M, 0, 0.34, 0, Math.PI / 2); },
};
export const weaponModel = (cls, tint, wood) => { const t = new THREE.Group(); WM[cls](t, mat(tint), mat(wood)); return t; }; // standing up from the grip (for the hand)
const col = new THREE.Color(), col2 = new THREE.Color();
// A thing that is another thing in a different stuff (iron for copper, hard leather for soft): the same model, recoloured.
function tinted(g, o, M) { B[M.base](g, o); const metal = M.wt === 'plate' || M.wt === 'mail', hexes = [C.metal, C.mail, C.dmetal].map(h => col.set(h).getHexString());
  g.traverse(q => { if (!q.isMesh) return; const h = q.material.color.getHexString(), e = '#' + q.material.emissive.getHexString(); if (metal) { const k = hexes.indexOf(h); if (k >= 0) q.material = mat('#' + col.set(M.tint).multiplyScalar(k === 2 ? 0.62 : k === 1 ? 0.9 : 1).getHexString()); } else q.material = mat('#' + col.copy(q.material.color).lerp(col2.set(M.tint), M.wt === 'all' ? 0.92 : 0.62).getHexString(), e === '#000000' ? undefined : e); }); }
const bookModel = (g, c) => { const b = grp(g, 0, 0.05, 0, 0, 0.3, 0); put(b, box(0.3, 0.07, 0.4), mat(c), 0, 0, 0); put(b, box(0.27, 0.05, 0.37), mat('#ece4d2'), 0.012, 0, 0); put(b, box(0.31, 0.012, 0.41), mat(c), 0, 0.036, 0); put(b, box(0.31, 0.012, 0.41), mat(c), 0, -0.036, 0); put(b, box(0.1, 0.014, 0.1), mat('#e8c040'), 0, 0.044, 0, 0, 0.78); };
const builder = id => { const M = ITEMS[id] && ITEMS[id].model; if (id.startsWith('off.book.')) { const c = (SCHOOLS[id.slice(9)] || {}).cover || '#3f6f9a'; return g => bookModel(g, c); } if (M && M.cls && WM[M.cls]) return g => { const t = grp(g, 0, 0.02, 0, 0, 0, Math.PI / 2); WM[M.cls](t, mat(M.tint), mat(M.wood)); t.position.x = 0.2; }; if (M && M.base && B[M.base]) return (g, o) => tinted(g, o, M); return B[id]; };
export const hasLoot = id => !!builder(id); // is there a model of this thing (and so a picture of it: icons.js)
export function lootModel(id, n = 1, app = {}) {
  const dye = CLOTH[app.topc ?? 0] || '#4a5f86', stack = ITEMS[id] && ITEMS[id].stack ? Math.min(n, 3) : 1, key = id + '|' + dye + '|' + stack;
  if (!cache[key]) { const g = new THREE.Group(); (builder(id) || B.bone)(g, { dye, n: stack }); cache[key] = g; }
  const out = new THREE.Group(); out.add(cache[key].clone()); return out;
}
