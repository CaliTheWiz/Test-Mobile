// Procedural low-poly humanoid: build from primitives, dress from gear, animate by pose targets.
import * as THREE from 'three';
import { SKIN, HAIRC, DYES, GEAR } from './data.js';

const GC = {};
const cyl = (rt, rb, h, s = 8) => GC[`c${rt},${rb},${h},${s}`] ||= new THREE.CylinderGeometry(rt, rb, h, s);
const box = (w, h, d) => GC[`b${w},${h},${d}`] ||= new THREE.BoxGeometry(w, h, d);
const sph = (r, w = 10, h = 8) => GC[`s${r},${w},${h}`] ||= new THREE.SphereGeometry(r, w, h);
const cone = (r, h, s = 8) => GC[`k${r},${h},${s}`] ||= new THREE.ConeGeometry(r, h, s);
const tor = (r, t, a = Math.PI * 2) => GC[`t${r},${t},${a}`] ||= new THREE.TorusGeometry(r, t, 5, 14, a);
const cap = (r, a) => GC[`h${r},${a}`] ||= new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, a);
function bowGeo() {
  if (GC.bow) return GC.bow;
  const R = 0.6, g = new THREE.TorusGeometry(R, 0.022, 5, 12, 1.9);
  g.rotateZ(-0.95); g.rotateZ(-Math.PI / 2); g.rotateY(-Math.PI / 2); g.translate(0, R - 0.07, 0);
  return GC.bow = g;
}
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, sh = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; parent.add(m); return m;
}
function grp(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

export function buildHumanoid(o) {
  const kind = o.kind || 'human', app = o.app || {}, gear = o.gear || {};
  const fem = app.sex === 'f', bulk = kind === 'hollow' ? 0.72 : kind === 'warden' ? 1.32 : 1;
  const mats = [];
  const L = (c, e) => { const m = new THREE.MeshLambertMaterial({ color: c }); if (e) { m.emissive = new THREE.Color(e); } mats.push(m); return m; };
  const gid = s => kind === 'human' ? (GEAR[s][gear[s] || 0] || GEAR[s][0]).id : (gear[s] || 'none');
  const dye = kind === 'human' ? DYES[app.dye ?? 0] : kind === 'warden' ? '#a01f1f' : '#7a3f36';
  const trim = kind === 'human' ? DYES[app.trim ?? 5] : '#5a5040';
  const M = {
    skin: L(kind === 'human' ? SKIN[app.skin ?? 1] : kind === 'hollow' ? '#d6ceb4' : '#3a3540'),
    hair: L(kind === 'human' ? HAIRC[app.hairc ?? 1] : '#222'),
    dye: L(dye), trim: L(trim), leather: L('#5b3f29'), dleather: L('#33241a'),
    metal: L(kind === 'warden' ? '#7b7482' : '#8d9299'), dmetal: L(kind === 'warden' ? '#4a4452' : '#555a62'),
    cloth: L('#39342f'), gold: L('#d6a94a'), wood: L('#6a4a2c'), eye: L('#16110e'),
    glow: new THREE.MeshBasicMaterial({ color: kind === 'warden' ? '#ff7a22' : kind === 'hollow' ? '#ff5a2a' : '#7fd0ff' }),
    blade: L(kind === 'hollow' ? '#8a6a58' : kind === 'warden' ? '#8a8490' : '#cfd6dc', kind === 'warden' ? '#000000' : null),
  };
  mats.push(M.glow);
  const root = new THREE.Group(), spin = grp(root, 0, 0.95, 0), rig = grp(spin, 0, -0.95, 0);
  const J = { spin, rig };
  const sw = (fem ? 0.215 : 0.25) * (bulk > 1 ? 1.25 : bulk < 1 ? 0.9 : 1);
  const cw = (fem ? 0.19 : 0.225) * bulk, ww = (fem ? 0.145 : 0.18) * bulk, hw = (fem ? 0.185 : 0.18) * bulk;
  const limb = 0.072 * bulk * (fem ? 0.9 : 1);
  const body = gid('body'), legs = gid('legs'), hands = gid('hands'), feet = gid('feet'), head = gid('head'), back = gid('back'), neck = gid('neck'), ring = gid('ring');
  const chestM = { tunic: M.dye, leather: M.leather, chain: M.metal, robe: M.dye, rags: M.dye, plate: M.metal }[body] || M.dye;
  const sleeveM = { tunic: M.dye, leather: M.dleather, chain: M.dmetal, robe: M.dye, rags: M.skin, plate: M.metal }[body] || M.dye;
  const legM = { trousers: M.cloth, leather: M.leather, plate: M.metal, bone: M.skin }[legs] || M.cloth;
  const footM = { boots: M.dleather, sabatons: M.dmetal, sandals: M.skin, bone: M.skin }[feet] || M.dleather;
  const handM = { bare: M.skin, gloves: M.dleather, gauntlets: M.metal, wraps: M.trim }[hands] || M.skin;

  // hips + legs
  J.hips = grp(rig, 0, 0.95, 0);
  const pel = mesh(J.hips, cyl(ww, hw, 0.2, 8), legM, 0, 0, 0); pel.scale.z = 0.62;
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R';
    const leg = J['leg' + n] = grp(J.hips, s * 0.1 * bulk, -0.04, 0);
    mesh(leg, cyl(limb * 1.45, limb * 1.15, 0.44, 7), legM, 0, -0.21, 0);
    const shin = J['shin' + n] = grp(leg, 0, -0.42, 0);
    mesh(shin, cyl(limb * 1.15, limb * 0.9, 0.42, 7), feet === 'boots' || feet === 'sabatons' ? footM : legM, 0, -0.2, 0);
    if (legs === 'plate') mesh(shin, sph(limb * 1.5, 7, 5), M.dmetal, 0, 0, 0.03);
    const f = mesh(shin, box(0.13 * bulk, 0.1, 0.28 * bulk), footM, 0, -0.44, 0.06);
    if (feet === 'sandals') mesh(shin, box(0.12 * bulk, 0.03, 0.06), M.dleather, 0, -0.41, 0.08, false);
    if (feet === 'sabatons') f.scale.set(1.15, 1.15, 1.1);
  }
  // spine, chest
  J.spine = grp(J.hips, 0, 0.06, 0);
  const chest = mesh(J.spine, cyl(cw, ww, 0.5, 8), chestM, 0, 0.29, 0); chest.scale.z = 0.62;
  if (fem && kind === 'human') { const b = mesh(J.spine, sph(0.105, 8, 6), chestM, 0, 0.36, 0.075); b.scale.set(1.5, 0.8, 0.75); }
  const sh = mesh(J.spine, cyl(sw + 0.02, cw, 0.1, 8), chestM, 0, 0.55, 0); sh.scale.z = 0.6;
  mesh(J.spine, box(ww * 2.1, 0.06, ww * 1.4), body === 'robe' ? M.trim : M.dleather, 0, 0.05, 0);
  if (body === 'tunic' || body === 'rags') { const sk = mesh(J.hips, cyl(hw * 1.05, hw * 1.3, 0.3, 8, 1), M.dye, 0, -0.1, 0); sk.scale.z = 0.72; }
  if (body === 'robe') { const sk = mesh(J.hips, cyl(hw * 1.02, hw * 1.75, 0.78, 10), M.dye, 0, -0.36, 0); sk.scale.z = 0.8; mesh(J.spine, box(0.09, 0.5, 0.02), M.trim, 0, 0.3, cw * 0.63, false); }
  if (body === 'chain') { mesh(J.spine, box(cw * 1.1, 0.72, 0.03), M.dye, 0, 0.16, cw * 0.62, false); mesh(J.spine, box(cw * 1.1, 0.04, 0.035), M.trim, 0, -0.2, cw * 0.62, false); }
  if (body === 'leather') { const st = mesh(J.spine, box(0.07, 0.62, 0.03), M.dye, 0, 0.3, cw * 0.6, false); st.rotation.z = 0.55; }
  if (body === 'plate') { mesh(J.spine, box(cw * 1.5, 0.3, 0.06), M.dmetal, 0, 0.38, cw * 0.6); mesh(J.spine, box(0.05, 0.28, 0.07), M.glow, 0, 0.36, cw * 0.62, false); const fl = mesh(J.hips, cyl(hw * 1.1, hw * 1.5, 0.34, 8), M.dmetal, 0, -0.12, 0); fl.scale.z = 0.75; }
  if (body === 'chain' || body === 'plate' || body === 'leather') for (const s of body === 'leather' ? [1] : [1, -1]) { const p = mesh(J.spine, sph(0.115 * bulk, 8, 6), body === 'leather' ? M.dleather : M.metal, s * (sw + 0.02), 0.54, 0); p.scale.y = 0.75; if (kind === 'warden') { const sp = mesh(J.spine, cone(0.05, 0.22, 5), M.dmetal, s * (sw + 0.1), 0.66, 0); sp.rotation.z = -s * 0.5; } }
  // head
  J.head = grp(J.spine, 0, 0.62, 0);
  mesh(J.head, cyl(0.055 * bulk, 0.065 * bulk, 0.1, 6), M.skin, 0, 0.0, 0);
  const hr = kind === 'warden' ? 0.16 : 0.165;
  const hd = mesh(J.head, sph(hr, 12, 9), M.skin, 0, 0.19, 0); hd.scale.set(0.94, 1.05, 1);
  const eyeM = kind === 'human' ? M.eye : M.glow;
  for (const s of [1, -1]) mesh(J.head, box(0.035, kind === 'human' ? 0.03 : 0.022, 0.02), eyeM, s * 0.06, 0.2, hr - 0.012, false);
  if (kind === 'human') {
    const hs = app.hair ?? 0, covered = head === 'hood' || head === 'helm';
    if (hs !== 4 && !covered) { const c = mesh(J.head, cap(hr * 1.08, 1.75), M.hair, 0, 0.2, -0.012); c.rotation.x = -0.35; }
    if (hs === 1) { const d = mesh(J.head, box(0.3, 0.34, 0.09), M.hair, 0, 0.06, -0.13); d.rotation.x = 0.12; }
    if (hs === 2) { const p = mesh(J.head, cyl(0.045, 0.02, 0.32, 6), M.hair, 0, 0.14, -0.2); p.rotation.x = 0.7; }
    if (hs === 3) for (const s of [1, -1]) mesh(J.head, cyl(0.032, 0.022, 0.34, 6), M.hair, s * 0.14, 0.02, 0.02);
    if (app.face === 1) { const b = mesh(J.head, box(0.17, 0.11, 0.06), M.hair, 0, 0.085, hr - 0.045, false); b.rotation.x = -0.15; }
    if (app.face === 2) { const s = mesh(J.head, box(0.014, 0.12, 0.012), L('#8f3a36'), 0.06, 0.2, hr - 0.004, false); s.rotation.z = 0.3; }
  }
  if (head === 'hood') { const h = mesh(J.head, cap(hr * 1.22, 2.05), M.dye, 0, 0.2, -0.02); h.rotation.x = -0.42; const t = mesh(J.head, cone(0.11, 0.2, 6), M.dye, 0, 0.3, -0.16); t.rotation.x = -1.9; mesh(J.head, cyl(0.15 * bulk, 0.2 * bulk, 0.12, 8), M.dye, 0, 0.0, 0); }
  if (head === 'helm') { const h = mesh(J.head, cap(hr * 1.16, 1.75), M.metal, 0, 0.21, 0); h.rotation.x = -0.2; mesh(J.head, box(0.03, 0.16, 0.03), M.dmetal, 0, 0.2, hr * 1.1, false); mesh(J.head, tor(hr * 1.1, 0.014), M.dmetal, 0, 0.17, 0).rotation.x = Math.PI / 2 - 0.2; }
  if (head === 'circlet') { mesh(J.head, tor(hr * 1.03, 0.012), M.gold, 0, 0.27, 0, false).rotation.x = Math.PI / 2 - 0.15; mesh(J.head, sph(0.02, 6, 4), M.glow, 0, 0.275, hr * 1.02, false); }
  if (head === 'hat') { mesh(J.head, cyl(0.3, 0.3, 0.02, 12), M.dye, 0, 0.3, 0).rotation.x = -0.08; const c = mesh(J.head, cone(0.15, 0.42, 8), M.dye, 0, 0.5, -0.03); c.rotation.x = -0.25; mesh(J.head, cyl(0.152, 0.155, 0.04, 8), M.trim, 0, 0.325, 0, false); }
  if (head === 'horned') { const h = mesh(J.head, cap(hr * 1.25, 2.3), M.metal, 0, 0.2, 0); h.rotation.x = -0.1; mesh(J.head, box(0.2, 0.03, 0.03), M.glow, 0, 0.2, hr * 1.2, false); for (const s of [1, -1]) { const c = mesh(J.head, cone(0.05, 0.36, 6), M.dmetal, s * 0.2, 0.42, 0); c.rotation.z = -s * 0.45; } }
  if (neck !== 'none' && kind === 'human') { mesh(J.spine, tor(0.085, 0.009), M.gold, 0, 0.6, 0.01, false).rotation.x = Math.PI / 2 + 0.35; mesh(J.spine, sph(0.024, 6, 4), new THREE.MeshBasicMaterial({ color: { vigor: '#ff4a4a', sapphire: '#4a8cff', ember: '#ff9a2a' }[neck] }), 0, 0.54, cw * 0.63 + 0.02, false); }
  // arms
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R';
    const arm = J['arm' + n] = grp(J.spine, s * sw, 0.52, 0);
    mesh(arm, cyl(limb * 1.1, limb * 0.95, 0.3, 7), sleeveM, 0, -0.14, 0);
    const fore = J['fore' + n] = grp(arm, 0, -0.28, 0);
    mesh(fore, cyl(limb * 0.95, limb * 0.8, 0.28, 7), body === 'robe' || body === 'chain' || body === 'plate' ? sleeveM : hands === 'bare' ? M.skin : handM, 0, -0.13, 0);
    if (hands === 'gauntlets') mesh(fore, cyl(limb * 1.25, limb * 1.0, 0.14, 7), M.metal, 0, -0.18, 0);
    if (hands === 'wraps') mesh(fore, cyl(limb * 1.0, limb * 1.0, 0.03, 7), M.glow, 0, -0.2, 0, false);
    const hand = J['hand' + n] = grp(fore, 0, -0.28, 0);
    mesh(hand, box(0.075 * bulk, 0.1 * bulk, 0.09 * bulk), handM, 0, -0.05, 0);
    if (ring !== 'none' && s < 0 && kind === 'human') mesh(hand, box(0.085, 0.02, 0.1), new THREE.MeshBasicMaterial({ color: { might: '#ff6a3a', swift: '#7dff8a', focus: '#8a9aff' }[ring] }), 0, -0.07, 0, false);
  }
  // back
  J.cape = grp(J.spine, 0, 0.56, -cw * 0.6 - 0.02);
  if (back === 'cape') { const c = mesh(J.cape, box(sw * 2.1, 0.95, 0.025), M.dye, 0, -0.47, 0); mesh(J.cape, box(sw * 2.1, 0.05, 0.03), M.trim, 0, -0.92, 0, false); c.geometry; }
  if (back === 'tatter' || back === 'wcape') { const w = back === 'wcape' ? 1.25 : 0.62; for (let i = 0; i < 4; i++) { const c = mesh(J.cape, cone(sw * 0.62, w + (i % 2) * 0.16, 4), back === 'wcape' ? M.dye : M.cloth, (i - 1.5) * sw * 0.52, -(w + (i % 2) * 0.16) / 2, 0); c.rotation.x = Math.PI; c.scale.z = 0.14; } }
  if (back === 'quiver') { const q = grp(J.spine, -0.08, 0.3, -cw * 0.6 - 0.07); q.rotation.z = -0.45; mesh(q, cyl(0.055, 0.045, 0.5, 7), M.leather); for (let i = 0; i < 3; i++) { mesh(q, cyl(0.008, 0.008, 0.2, 4), M.wood, (i - 1) * 0.025, 0.33, 0, false); mesh(q, box(0.03, 0.06, 0.004), M.trim, (i - 1) * 0.025, 0.42, 0, false); } }
  // weapons
  const W = {};
  const swd = W.sword = grp(J.handR, 0, -0.07, 0);
  const big = kind === 'warden' ? 1.9 : 1;
  mesh(swd, box(0.055 * big, 0.018 * big, 0.78 * big), M.blade, 0, 0, 0.46 * big);
  mesh(swd, box(0.24 * big, 0.04, 0.05), kind === 'human' ? M.gold : M.dmetal, 0, 0, 0.06);
  mesh(swd, cyl(0.02, 0.02, 0.17 * big, 6), M.dleather, 0, 0, -0.03 * big).rotation.x = Math.PI / 2;
  if (kind === 'warden') W.edge = mesh(swd, box(0.012, 0.03, 0.78 * big), M.glow, 0.03 * big, 0, 0.46 * big, false);
  if (kind === 'human') {
    const shd = W.shield = grp(J.foreL, 0.075, -0.15, 0);
    const d = mesh(shd, cyl(0.33, 0.33, 0.04, 12), M.dye); d.rotation.z = Math.PI / 2;
    const r = mesh(shd, tor(0.33, 0.025), M.metal, 0.005, 0, 0); r.rotation.y = Math.PI / 2;
    mesh(shd, sph(0.08, 8, 6), M.gold, 0.03, 0, 0);
    const bw = W.bow = grp(J.handL, 0, 0, 0);
    mesh(bw, bowGeo(), M.wood); mesh(bw, box(0.006, 0.006, 0.976), M.trim, 0, 0.18, 0, false);
    const stf = W.staff = grp(J.handR, 0, -0.07, 0);
    mesh(stf, cyl(0.022, 0.028, 1.5, 6), M.wood, 0, 0, 0.3).rotation.x = Math.PI / 2;
    mesh(stf, tor(0.07, 0.014), M.gold, 0, 0, 1.08).rotation.y = Math.PI / 2;
    W.orb = mesh(stf, sph(0.055, 8, 6), M.glow, 0, 0, 1.08, false);
  }
  const T = {};
  for (const k of ['hips', 'spine', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'legR', 'shinR', 'cape']) T[k] = new THREE.Vector3();
  const ch = { root, J, T, W, M, mats, kind, lift: 0, weapon: 'sword', scale: 1 };
  setWeapon(ch, o.weapon || 'sword');
  return ch;
}
export function setWeapon(ch, w) {
  ch.weapon = w; const W = ch.W;
  if (W.sword) W.sword.visible = w === 'sword'; if (W.shield) W.shield.visible = w === 'sword';
  if (W.bow) W.bow.visible = w === 'bow'; if (W.staff) W.staff.visible = w === 'magic';
}
export function disposeHumanoid(ch) { ch.root.removeFromParent(); for (const m of ch.mats) m.dispose(); }

const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
// piecewise keyframes: k(p, p0,v0, p1,v1, ...)
function k(p, ...a) {
  if (p <= a[0]) return a[1];
  for (let i = 2; i < a.length; i += 2) if (p <= a[i]) return a[i - 1] + (a[i + 1] - a[i - 1]) * ss((p - a[i - 2]) / (a[i] - a[i - 2]));
  return a[a.length - 1];
}
/* st: {t, speed(0..1), walk(phase), act, p, v, block, air, weapon} */
export function animate(ch, st, dt) {
  const T = ch.T, J = ch.J; for (const n in T) T[n].set(0, 0, 0);
  const t = st.t, sp = st.speed || 0, ph = st.walk || 0, w = ch.weapon, act = st.act, p = st.p || 0;
  let lift = 0, rate = 20, spinX = 0, spinY = 0;
  T.spine.x = Math.sin(t * 2.1) * 0.025; T.armL.z = 0.13; T.armR.z = -0.13;
  // weapon carry
  if (w === 'sword') { T.armR.x = -0.3; T.foreR.x = -0.55; T.handR.x = -0.35; T.armL.x = -0.25; T.foreL.x = -0.95; T.armL.z = 0.25; }
  else if (w === 'bow') { T.armL.x = -0.35; T.foreL.x = -0.7; }
  else if (w === 'magic') { T.armR.x = -0.55; T.foreR.x = -0.6; T.handR.x = -0.75; T.armR.z = -0.3; }
  else if (w === 'great') { T.armR.x = -0.5; T.foreR.x = -0.7; T.handR.x = -0.5; T.armL.x = -0.5; T.foreL.x = -0.9; T.armL.z = -0.3; }
  // locomotion
  if (sp > 0.02) {
    const s = Math.sin(ph), c = Math.cos(ph);
    T.legL.x = -s * 0.85 * sp; T.legR.x = s * 0.85 * sp;
    T.shinL.x = Math.max(0, c) * 1.2 * sp + 0.1; T.shinR.x = Math.max(0, -c) * 1.2 * sp + 0.1;
    T.armL.x += s * 0.55 * sp; T.armR.x += -s * 0.55 * sp;
    T.spine.x += 0.16 * sp; T.spine.y = s * 0.12 * sp; lift = Math.abs(c) * 0.045 * sp;
    T.cape.x = 0.25 + 0.55 * sp + Math.sin(t * 7) * 0.06;
  } else T.cape.x = 0.08 + Math.sin(t * 1.7) * 0.03;
  if (st.block && !act) {
    if (w === 'sword') { T.armL.set(-1.25, -0.5, 0.1); T.foreL.set(-0.75, 0, -0.5); T.armR.x = -0.2; }
    else { T.armL.set(-1.3, 0, -0.5); T.foreL.x = -1.2; T.armR.set(-1.3, 0, 0.5); T.foreR.x = -1.2; }
    T.spine.x += 0.14; lift -= 0.07; T.legL.x -= 0.3; T.shinL.x += 0.45; T.legR.x += 0.2; T.shinR.x += 0.3;
  }
  if (st.air && !act) { T.legL.x = -0.9; T.shinL.x = 1.3; T.legR.x = 0.25; T.shinR.x = 0.7; T.armL.x = -0.8; T.armL.z = 0.7; T.armR.z = -0.7; }
  rate = 20;
  switch (act) {
    case 'atk': {
      rate = 45; const v = st.v || 0;
      if (v === 0) {
        T.spine.y = k(p, 0, 0, 0.35, -0.85, 0.6, 0.75, 1, 0.1);
        T.armR.set(k(p, 0, -0.6, 0.35, -1.5, 0.6, -1.35, 1, -0.5), 0, k(p, 0, -0.3, 0.35, -1.1, 0.6, 0.55, 1, 0));
        T.foreR.x = k(p, 0, -0.5, 0.35, -0.9, 0.6, -0.1, 1, -0.5); T.handR.x = k(p, 0, -0.3, 0.35, 0.2, 0.6, 1.2, 1, 0);
      } else if (v === 1) {
        T.spine.y = k(p, 0, 0.6, 0.35, 0.8, 0.6, -0.75, 1, -0.1);
        T.armR.set(k(p, 0, -1.3, 0.35, -1.5, 0.6, -1.35, 1, -0.5), 0, k(p, 0, 0.5, 0.35, 0.7, 0.6, -1.0, 1, -0.2));
        T.foreR.x = k(p, 0, -0.4, 0.35, -1.0, 0.6, -0.1, 1, -0.5); T.handR.x = k(p, 0, 0.6, 0.35, 0.4, 0.6, 1.2, 1, 0);
      } else {
        T.spine.x = k(p, 0, 0, 0.38, -0.3, 0.6, 0.5, 1, 0.1);
        T.armR.set(k(p, 0, -1.2, 0.38, -2.9, 0.6, -0.7, 1, -0.4), 0, -0.15);
        T.foreR.x = k(p, 0, -0.6, 0.38, -1.1, 0.6, -0.1, 1, -0.5); T.handR.x = k(p, 0, 0, 0.38, -0.2, 0.6, 1.0, 1, 0);
        if (w === 'great') { T.armL.set(T.armR.x, 0, 0.35); T.foreL.x = T.foreR.x - 0.3; }
        lift += k(p, 0, 0, 0.38, 0.06, 0.6, -0.1, 1, 0);
      }
      if (w === 'great' && v < 2) { T.armL.set(T.armR.x * 0.8, 0, -0.5); T.foreL.x = -0.9; }
      T.legL.x = -0.35; T.legR.x = 0.3; T.shinR.x = 0.35; T.shinL.x = 0.25;
      break;
    }
    case 'shoot': {
      rate = 40; T.spine.y = -0.55; T.head.y = 0.5;
      T.armL.set(-1.5, 0, 0.55); T.foreL.x = -0.05; T.handL.x = 0;
      T.armR.set(-1.45, 0, -0.1); T.foreR.set(k(p, 0, -0.6, 0.5, -2.0, 0.62, -0.9, 1, -0.6), 0, 0.6);
      break;
    }
    case 'cast': {
      rate = 40;
      T.armR.set(k(p, 0, -0.6, 0.4, -2.3, 0.6, -1.5, 1, -0.6), 0, -0.2); T.foreR.x = k(p, 0, -0.6, 0.4, -0.4, 0.6, -0.1, 1, -0.6); T.handR.x = k(p, 0, -0.7, 0.4, -0.5, 0.6, 0.9, 1, -0.6);
      T.armL.set(-1.1, 0, 0.5); T.foreL.x = -0.5; T.spine.x = k(p, 0, 0, 0.4, -0.15, 0.6, 0.25, 1, 0);
      break;
    }
    case 'nova': {
      rate = 30; const u = k(p, 0, 0, 0.35, 1, 0.7, 1, 1, 0);
      T.armR.set(-0.3, 0, -2.2 * u); T.armL.set(-0.3, 0, 2.2 * u); T.spine.x = -0.2 * u; lift = 0.08 * u; T.handR.x = -1;
      break;
    }
    case 'whirl': { rate = 40; spinY = p * Math.PI * 4; T.armR.set(-0.2, 0, -1.5); T.foreR.x = 0; T.handR.x = 1.3; T.armL.set(-0.3, 0, 1.2); lift -= 0.08; T.legL.x = -0.4; T.legR.x = 0.4; T.shinL.x = 0.4; T.shinR.x = 0.4; break; }
    case 'rush': { rate = 40; T.spine.x = 0.45; T.armL.set(-1.45, -0.55, 0); T.foreL.set(-0.6, 0, -0.5); T.legL.x = -0.8; T.legR.x = 0.7; T.shinR.x = 0.8; T.armR.x = 0.5; break; }
    case 'leap': {
      rate = 40; const u = k(p, 0, 0, 0.3, 1, 0.75, 1, 0.9, 0);
      T.armR.set(k(p, 0, -1, 0.3, -3.0, 0.78, -3.0, 0.92, -0.6, 1, -0.5), 0, -0.1); T.foreR.x = -0.3; T.handR.x = k(p, 0, 0, 0.78, -0.2, 0.92, 1.1);
      if (w === 'great' || w === 'sword') { T.armL.set(T.armR.x, 0, 0.2); T.foreL.x = -0.4; }
      T.legL.x = -0.9 * u; T.shinL.x = 1.3 * u; T.legR.x = 0.4 * u; T.shinR.x = 0.9 * u; T.spine.x = k(p, 0, 0, 0.7, -0.25, 0.92, 0.55, 1, 0.2);
      break;
    }
    case 'roll': { rate = 60; spinX = p * Math.PI * 2; const u = Math.sin(p * Math.PI); lift = -0.42 * u; T.spine.x = 0.9 * u; T.head.x = 0.5 * u; T.legL.x = T.legR.x = -1.5 * u; T.shinL.x = T.shinR.x = 1.9 * u; T.armL.x = T.armR.x = -1.0 * u; T.foreL.x = T.foreR.x = -1.4 * u; break; }
    case 'backstep': { rate = 40; const u = Math.sin(p * Math.PI); lift = 0.16 * u; T.spine.x = -0.28 * u; T.legL.x = -0.7 * u; T.legR.x = 0.5 * u; T.shinR.x = 0.9 * u; T.armL.z = 0.7; T.armR.z = -0.7; break; }
    case 'tumble': { rate = 60; spinX = -p * Math.PI * 2; const u = Math.sin(p * Math.PI); lift = -0.3 * u + 0.25 * u; T.spine.x = 0.7 * u; T.legL.x = T.legR.x = -1.4 * u; T.shinL.x = T.shinR.x = 1.8 * u; break; }
    case 'flask': { rate = 14; T.armL.set(-1.7, 0, -0.35); T.foreL.x = -1.9; T.head.x = -0.4; T.spine.x = -0.12; break; }
    case 'hurt': { rate = 50; const u = 1 - p; T.spine.x = -0.5 * u; T.head.x = -0.4 * u; T.armL.z = 0.9 * u; T.armR.z = -0.9 * u; T.legL.x = -0.4 * u; break; }
    case 'stun': { rate = 12; T.spine.x = 0.55; T.head.x = 0.5 + Math.sin(t * 6) * 0.12; T.head.z = Math.sin(t * 4) * 0.25; T.armL.set(0.1, 0, 0.2); T.armR.set(0.1, 0, -0.2); T.foreR.x = -0.2; lift = -0.18; T.legL.x = -0.6; T.shinL.x = 1.0; T.legR.x = -0.5; T.shinR.x = 0.9; break; }
    case 'kneel': case 'rest': { rate = 8; lift = -0.46; T.legL.x = -1.5; T.shinL.x = 1.55; T.legR.x = 0.15; T.shinR.x = 1.5; T.spine.x = 0.3; T.head.x = 0.35; if (act === 'rest') { T.armL.set(-0.9, 0, -0.3); T.foreL.x = -1.3; T.armR.set(-0.9, 0, 0.3); T.foreR.x = -1.3; } break; }
    case 'roar': { rate = 14; const u = k(p, 0, 0, 0.25, 1, 0.8, 1, 1, 0); T.spine.x = -0.4 * u; T.head.x = -0.5 * u; T.armL.set(-0.4, 0, 1.3 * u); T.armR.set(-0.4, 0, -1.3 * u); T.foreL.x = T.foreR.x = -0.6; lift = 0.05 * u; break; }
    case 'dead': { rate = 7; spinX = -Math.PI / 2 * ss(p * 1.6); lift = -0.78 * ss(p * 1.6); T.armL.z = 1.1; T.armR.z = -1.1; T.legL.x = -0.2; T.legR.x = 0.15; T.head.x = -0.3; break; }
  }
  const kk = 1 - Math.exp(-dt * rate);
  for (const n in T) { const r = J[n].rotation, g = T[n]; r.x += (g.x - r.x) * kk; r.y += (g.y - r.y) * kk; r.z += (g.z - r.z) * kk; }
  ch.lift += (lift - ch.lift) * (1 - Math.exp(-dt * 25));
  J.spin.rotation.x = spinX; J.spin.rotation.y = spinY; J.spin.position.y = 0.95 + ch.lift;
}
