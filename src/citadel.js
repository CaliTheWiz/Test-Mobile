// The castle and the city at the end of the road, behind the long wall with the shut gate. It is built once and is always
// there, so it stands on the skyline from the village and grows as the road brings you to it. Nothing here can be reached
// yet (the gate is shut), so it is all one fused backdrop: no collision, nobody home. Its windows are lit at night.
//
// It is made in the same hand as the rest of the country: the grey stone, crenellations and low slate caps of the wall and
// gate towers in front of it (wilds.js), and the plaster, dark timber and tile of the village's houses (town.js).
// From the front: a lower town in rows behind the wall, two terraces of houses round a rocky hill with a stair street
// climbing between them, and on the flat top the castle: a curtain wall with towers, a gatehouse, a square keep, a great
// hall, a chapel and a round tower.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GATE, TOP, ss, hillY } from './land.js';
import { AIR } from './atmos.js';

export const CITADEL = { x: 0, z: GATE - 68, top: TOP + 28 }; // the middle of the hill, and the height of its flat top
const TAU = Math.PI * 2, V2 = THREE.Vector2;
const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([r, y]) => new V2(Math.max(0.001, r), y)), seg);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// a square shaft with a profile (a four-sided lathe turned to face front): r is the half-width at each height
const shaft = pts => { const g = lathe(pts.map(([r, y]) => [r * Math.SQRT2, y]), 4).toNonIndexed(); g.computeVertexNormals(); return g.rotateY(Math.PI / 4); }; // its faces are flat, so its corners are sharp
// a roof with a ridge along x: w long, d across, with eaves that overhang
const gable = (w, d, rise, over = 0.45) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([new V2(-d / 2 - over, 0), new V2(d / 2 + over, 0), new V2(0, rise)]), { depth: w + over * 2, bevelEnabled: false }); g.translate(0, 0, -w / 2 - over); g.rotateY(Math.PI / 2); return g; };
// the round head of an arch, standing up and facing front
const arch = (r, t) => new THREE.CylinderGeometry(r, r, t, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
const tri = (d, rise) => new THREE.ShapeGeometry(new THREE.Shape([new V2(-d / 2, 0), new V2(d / 2, 0), new V2(0, rise)]));
// the same paints as the wall in front and the village behind you
const P = { stone: '#8f8a80', stone2: '#7d786f', stone3: '#a39d92', slate: '#525863', slate2: '#5f6672', tile: '#8a4a36', tile2: '#7a3f2e', thatch: '#b79a55', plaster: '#d9cdb4', plaster2: '#cfc0a2', timber: '#4f3826', door: '#3a2a1c', iron: '#2a2c30', glass: '#33434f', paving: '#b9ad98', earth: '#a59a86', rockA: '#8a857c', rockB: '#6d685f', snow: '#eef0f2', cloth: '#8c3b2c' };

export function buildCitadel(scene) {
  const { x: cx, z: cz, top: YT } = CITADEL, parts = { body: [], hill: [], glow: [], flag: [] }, lamps = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), cols = {};
  const colour = c => cols[c] || (cols[c] = new THREE.Color(c));

  // ---- the hill. It is a spur of the mountain behind: rock banks with level ground between them, a wide low step, a
  // narrower one above it, and the flat top. Where the mountain itself stands higher, the mountain wins.
  const RX = 58, RZ = 44;
  const lift = (u, v) => { const r = Math.hypot(u / RX, v / RZ); return 8 * ss(1.0, 0.94, r) + 9 * ss(0.78, 0.73, r) + 11 * ss(0.56, 0.51, r); };
  const FLIGHTS = [[48, 39.5, 0, 8], [39.5, 30.5, 8, 17], [30.5, 22.4, 17, 28]]; // the stair street: from, to (measured south from the middle), and the heights it climbs between
  const stairY = v => { for (const [v0, v1, h0, h1] of FLIGHTS) if (v <= v0 && v >= v1) return h0 + (h1 - h0) * (v0 - v) / (v0 - v1); return v > 48 ? 0 : 28; };
  const ground = (u, v) => Math.max(TOP + lift(u, v), hillY(cx + u, cz + v)); // where a thing stands
  { const S = 2, nu = 71, nv = 57, pos = [], idx = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = -70 + i * S, v = -56 + j * S, r = Math.hypot(u / RX, v / RZ), steep = Math.min(1, Math.abs(lift(u * 1.02, v * 1.02) - lift(u * 0.98, v * 0.98)) / 2.5);
      const rough = steep * (0.9 * Math.sin(u * 0.83 + v * 0.61) + 0.6 * Math.sin(u * 1.7 - v * 1.31) + 0.4 * Math.sin(u * 3.1 + v * 2.3)), wob = steep * (0.7 * Math.sin(v * 0.9 + u * 0.37)); // the banks are broken rock, the flats are flat
      pos.push(cx + u + wob * (r > 0 ? u / RX / r : 0), Math.max(hillY(cx + u, cz + v) - 3, TOP + (Math.abs(u) < 4.1 && v > 20 ? Math.min(lift(u, v) + rough, stairY(v) - 0.4) : lift(u, v) + rough)), cz + v + wob * (r > 0 ? v / RZ / r : 0)); }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i, b = a + 1, c = a + nu, d = c + 1; if ((i + j) % 2) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
    const p = g.attributes.position, nr = g.attributes.normal, c = new Float32Array(p.count * 3), rockA = colour(P.rockA), rockB = colour(P.rockB), earth = colour(P.earth), snow = colour(P.snow), pave = colour(P.paving);
    for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, up = nr.getY(i), u = x - cx, v = z - cz;
      const band = 0.5 + 0.5 * Math.sin(y * 0.9 + Math.sin(x * 0.11 + z * 0.07) * 2.2); col.copy(rockB).lerp(rockA, band * 0.75 + 0.25 * rnd(i, 3)).multiplyScalar(0.8 + 0.2 * ss(TOP, YT, y)); // rock, in beds
      if (up > 0.8) { const flat = ss(0.8, 0.93, up), street = Math.abs(u) < 4.5 && v > 16 ? 1 : 0, top = y > YT - 0.6 ? 0.6 : 0; // level ground: trodden earth, paved on the top and on the street, with snow lying where nobody walks
        col.lerp(earth, flat); col.lerp(pave, flat * Math.max(street, top)); col.lerp(snow, flat * (1 - street) * (1 - top * 0.7) * 0.75 * (0.45 + 0.55 * Math.sin(x * 0.17 - z * 0.21) ** 2)); }
      else col.lerp(snow, 0.35 * ss(0.45, 0.8, up) * rnd(i, 7)); // snow caught on the ledges
      for (let k = 0; k < 3; k++) col.toArray(c, (i + k) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.hill.push(g); }

  // ---- putting a piece in place. x, z are measured from the middle of the hill, y is a real height. Each piece is shaded
  // darker at its own foot, so it sits on what is under it, and its paint is laid into its corners so everything fuses into one mesh.
  const add = (kind, paint, geo, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1');
    m4.compose(new THREE.Vector3(cx + x, y, cz + z), q.setFromEuler(e.set(0, ry, 0)), new THREE.Vector3(sx, sy, sz)); g.applyMatrix4(m4); g.computeBoundingBox();
    const p = g.attributes.position, c = new Float32Array(p.count * 3), k0 = colour(paint), y0 = g.boundingBox.min.y, span = Math.min(6, Math.max(0.5, g.boundingBox.max.y - y0));
    for (let i = 0; i < p.count; i++) { const wy = p.getY(i), k = (0.8 + 0.2 * ss(y0, y0 + span, wy)) * (0.96 + 0.04 * Math.sin(p.getX(i) * 1.3 + wy * 2.1 + p.getZ(i) * 0.9)); c[i * 3] = k0.r * k; c[i * 3 + 1] = k0.g * k; c[i * 3 + 2] = k0.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts[kind].push(g); if (kind === 'glow') lamps.push(g.boundingBox.getCenter(new THREE.Vector3())); return g;
  };
  // a place to build at: its spot, which way it faces (its front is its own +z), and the height it stands at
  const site = (u, v, ry = 0, y = null) => ({ u, v, ry, y: y === null ? ground(u, v) : y, c: Math.cos(ry), s: Math.sin(ry) });
  const put = (S, kind, paint, geo, ox, oy, oz, r = 0, sx = 1, sy = 1, sz = 1) => add(kind, paint, geo, S.u + ox * S.c + oz * S.s, S.y + oy, S.v - ox * S.s + oz * S.c, S.ry + r, sx, sy, sz);
  // a window: dark glass, or lit from inside; round-headed in castle work
  const pane = (S, lit, w, h, ox, oy, oz, round = false) => { put(S, lit ? 'glow' : 'body', P.glass, box(w, h, 0.14), ox, oy, oz); if (round) put(S, lit ? 'glow' : 'body', P.glass, arch(w / 2, 0.14), ox, oy + h / 2, oz); };

  // ---- a town house, as in the village: a stone or plaster ground floor, timber-framed floors above that each jut a
  // little further out, a steep roof, a chimney. n floors; the door and the windows are on its front.
  const house = (S, w, d, n, roof, seed, plain = false) => { // plain: only its roof will ever be seen (it stands right behind the long wall), so it is left bare
    const stoneFoot = rnd(seed, 1) < 0.45, wall = rnd(seed, 2) < 0.5 ? P.plaster : P.plaster2;
    put(S, 'body', stoneFoot ? P.stone2 : wall, box(w, 4.4, d), 0, 1.0, 0); put(S, 'body', P.door, box(1.0, 2.0, 0.16), (rnd(seed, 3) - 0.5) * (w - 2.4), 1.0, d / 2 + 0.03);
    if (!stoneFoot && !plain) for (let i = 0; i <= Math.round(w / 2.4); i++) put(S, 'body', P.timber, box(0.2, 3.2, 0.1), -w / 2 + 0.1 + i * (w - 0.2) / Math.round(w / 2.4), 1.6, d / 2 + 0.02);
    let W = w, D = d, y = 3.2;
    for (let f = 1; f < n; f++, y += 2.7) { W += 0.5; D += 0.5; put(S, 'body', wall, box(W, 2.7, D), 0, y + 1.35, 0); put(S, 'body', P.timber, box(W + 0.14, 0.24, D + 0.14), 0, y + 0.1, 0); // the floor above juts out on its beam
      const studs = plain ? 0 : Math.round(W / 1.9); for (let i = 1; i < studs; i++) put(S, 'body', P.timber, box(0.2, 2.7, D + 0.08), -W / 2 + i * W / studs, y + 1.35, 0); // posts that show on the front and the back
      for (const sx of [1, -1]) for (const sz of [1, -1]) put(S, 'body', P.timber, box(0.24, 2.7, 0.24), sx * (W / 2 - 0.08), y + 1.35, sz * (D / 2 - 0.08)); // and one at each corner
      for (let i = 0; i < studs; i++) if (rnd(seed + i, f + 4) < 0.5) pane(S, rnd(seed + i, f + 9) < 0.3, 0.62, 1.0, -W / 2 + (i + 0.5) * W / studs, y + 1.5, D / 2 + 0.05); }
    put(S, 'body', P.timber, box(W + 0.14, 0.22, D + 0.14), 0, y + 0.02, 0);
    const rise = D * (roof === P.thatch ? 0.7 : 0.62); put(S, 'body', roof, gable(W, D, rise), 0, y, 0);
    for (const s of [1, -1]) { put(S, 'body', wall, tri(D * 0.84, rise * 0.84), s * (W / 2 + 0.47), y + 0.05, 0, s * Math.PI / 2); put(S, 'body', P.timber, box(0.16, rise * 0.8, 0.1), s * (W / 2 + 0.49), y + rise * 0.4, 0, Math.PI / 2); put(S, 'body', P.timber, box(D * 0.42, 0.14, 0.1), s * (W / 2 + 0.49), y + rise * 0.42, 0, Math.PI / 2); } // plaster gables with a king post and a collar
    put(S, 'body', P.stone2, shaft([[0.34, 0], [0.3, rise + 1.0], [0.4, rise + 1.1], [0.4, rise + 1.35], [0, rise + 1.35]]), (rnd(seed, 5) - 0.5) * W * 0.6, y, D * 0.18);
    if (rnd(seed, 6) < 0.35) { const ox = (rnd(seed, 8) - 0.5) * W * 0.4; put(S, 'body', roof, gable(1.5, 1.5, 1.2, 0.2), ox, y + rise * 0.3, D * 0.27, Math.PI / 2); pane(S, rnd(seed, 10) < 0.4, 0.6, 0.7, ox, y + rise * 0.3 + 0.45, D * 0.27 + 0.98); } // a dormer
  };

  // ---- castle work, as at the gate: battered at the foot, a walk carried out on a course of stone, a toothed parapet
  const merlons = (S, w, d, y, paint = P.stone3) => { for (const [L, ax] of [[w, 0], [d, 1]]) { const n = Math.max(2, Math.floor(L / 1.9)); for (let i = 0; i < n; i++) for (const s of [1, -1]) { const f = (i + 0.5) / n * L - L / 2; if (ax) put(S, 'body', paint, box(0.7, 1.25, 1.15), s * (w / 2 - 0.35), y, f); else put(S, 'body', paint, box(1.15, 1.25, 0.7), f, y, s * (d / 2 - 0.35)); } } };
  const slits = (S, r, h, n, seed) => { for (let i = 0; i < n; i++) { const a = rnd(seed + i, 3) * TAU; put(S, 'body', P.iron, box(0.3, 1.4, 0.2), Math.sin(a) * r, h * (0.3 + 0.5 * i / n), Math.cos(a) * r, a); } };
  const roundTower = (S, r, h, roofed, seed) => {
    put(S, 'body', P.stone, lathe([[r * 1.2, -4], [r * 1.12, 0.5], [r, 4], [r, h - 1.7], [r * 1.13, h - 0.9], [r * 1.15, h], [r * 0.92, h], [r * 0.92, h - 0.5], [0, h - 0.5]], 18), 0, 0, 0);
    const n = Math.round(TAU * r / 2.1); for (let i = 0; i < n; i++) { const a = i / n * TAU; put(S, 'body', P.stone3, box(1.1, 1.25, 0.7), Math.sin(a) * r * 1.02, h + 0.62, Math.cos(a) * r * 1.02, a); }
    if (roofed) put(S, 'body', P.slate, lathe([[r * 1.32, 0], [r * 1.05, r * 0.3], [r * 0.5, r * 1.05], [0.03, r * 1.75]], 18), 0, h + 1.2, 0);
    slits(S, r * 0.99, h, 3, seed);
  };
  const squareTower = (S, w, h, seed, roofed = false) => {
    put(S, 'body', P.stone, shaft([[w * 0.6, -4], [w * 0.56, 0.5], [w / 2, 4], [w / 2, h - 1.2], [w / 2 + 0.4, h - 0.6], [w / 2 + 0.4, h], [w / 2 - 0.5, h], [w / 2 - 0.5, h - 0.5], [0, h - 0.5]]), 0, 0, 0);
    merlons(S, w + 0.8, w + 0.8, h + 0.62); for (let i = 0; i < 4; i++) put(S, 'body', P.iron, box(0.3, 1.4, 0.2), Math.sin(i * TAU / 4) * w / 2, h * (0.35 + 0.12 * ((i + seed) % 3)), Math.cos(i * TAU / 4) * w / 2, i * TAU / 4);
    if (roofed) put(S, 'body', P.slate, new THREE.ConeGeometry(w * 0.78, w * 0.9, 4).rotateY(Math.PI / 4), 0, h + 1.2 + w * 0.45, 0);
  };
  // a curtain wall between two spots at one height
  const curtain = (u1, v1, u2, v2, y, h, t = 2.2) => { const L = Math.hypot(u2 - u1, v2 - v1), a = Math.atan2(v2 - v1, u2 - u1), S = site((u1 + u2) / 2, (v1 + v2) / 2, -a, y), out = (S.u * S.s + S.v * S.c) >= 0 ? 1 : -1; // which face looks away from the middle
    put(S, 'body', P.stone, box(L, h + 4, t), 0, (h - 4) / 2, 0); put(S, 'body', P.stone2, box(L, 0.5, t + 0.5), 0, h - 0.25, 0); for (let i = 1; i < 5; i++) put(S, 'body', P.stone2, box(L, 0.06, t + 0.06), 0, i * h / 5, 0);
    const n = Math.floor(L / 2.1); for (let i = 0; i < n; i++) put(S, 'body', P.stone3, box(1.15, 1.25, 0.65), (i + 0.5) / n * L - L / 2, h + 0.62, out * (t / 2 - 0.1)); };

  // ---- the lower town: rows of houses along a street behind the long wall, a clear way up the middle from the gate
  const roofs = [P.tile, P.tile2, P.slate2, P.tile, P.tile2, P.slate2, P.tile]; let hn = 0;
  const row = (v, face, u0, u1, d, plain) => { for (let u = u0; u < u1 - 5;) { const w = 5.6 + 3 * rnd(hn, 11), s = site(u + w / 2, v + (rnd(hn, 12) - 0.5) * 0.8, face + (rnd(hn, 13) - 0.5) * 0.08, TOP); if (u + w <= u1) house(s, w, d, 2 + (rnd(hn, 14) < 0.4 ? 1 : 0), roofs[hn % roofs.length], hn, plain); hn++; u += w + 0.5 + rnd(hn, 15) * 1.6; } };
  for (const s of [1, -1]) { row(61.4, Math.PI, s > 0 ? 6.5 : -51, s > 0 ? 51 : -6.5, 6.4, true); row(50.6, 0, s > 0 ? 6.5 : -49, s > 0 ? 49 : -6.5, 6.2); row(40.4, 0, s > 0 ? 31 : -50, s > 0 ? 50 : -31, 6); }
  // ---- the terraces: a ring of houses on each step of the hill, fronts looking out over the roofs below
  const ring = (rho, d, tall) => { for (let a = -0.42; a < Math.PI + 0.42;) { const w = 5.4 + 2.8 * rnd(hn, 21), u = Math.cos(a) * RX * rho, v = Math.sin(a) * RZ * rho, speed = Math.hypot(Math.sin(a) * RX * rho, Math.cos(a) * RZ * rho), nx = Math.cos(a) / RX, nz = Math.sin(a) / RZ;
      const clear = !(Math.abs(u) < 7.5 && v > 0) && TOP + lift(u, v) > hillY(cx + u, cz + v) + 1.5; // not on the stair street, and not where the mountain has buried the step
      if (clear) house(site(u, v, Math.atan2(nx, nz), TOP + lift(u, v)), w, d, tall + (rnd(hn, 22) < 0.35 ? 1 : 0), roofs[(hn + 3) % roofs.length], hn + 50); hn++; a += (w + 0.7 + rnd(hn, 23) * 1.4) / speed; } };
  ring(0.868, 6.2, 2); ring(0.648, 5.6, 2);
  // ---- the stair street: three flights straight up the front of the hill from the lower town to the castle gate
  for (const [v0, v1, h0, h1] of FLIGHTS) { const run = v0 - v1, rise = h1 - h0, wedge = (wd, lift2) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([new V2(-0.5, -4), new V2(run + 0.5, -4), new V2(run + 0.5, rise + lift2), new V2(run, rise + lift2), new V2(0, lift2), new V2(-0.5, lift2)]), { depth: wd, bevelEnabled: false }); g.translate(0, 0, -wd / 2); g.rotateY(Math.PI / 2); return g; };
    add('body', P.earth, wedge(5.2, 0), 0, TOP + h0, v0); for (const s of [1, -1]) add('body', P.stone2, wedge(0.6, 1.0), s * 2.9, TOP + h0, v0);
    const steps = Math.round(rise / 0.55); for (let i = 0; i < steps; i++) add('body', P.paving, box(5.2, 0.3, run / steps * 0.62), 0, TOP + h0 + (i + 0.75) * rise / steps, v0 - (i + 0.5) * run / steps); } // the treads, so it reads as a stair and not a ramp

  // ---- the castle, on the flat top
  const ward = []; for (let i = 0; i < 10; i++) { const a = (108 + 36 * i) / 360 * TAU; ward.push([Math.cos(a) * 25.5, Math.sin(a) * 19.5]); } // the corners of the curtain; the gate is in the middle of the side that faces the road
  for (let i = 0; i < 10; i++) { const [au, av] = ward[i], [bu, bv] = ward[(i + 1) % 10]; if (i !== 9) curtain(au, av, bu, bv, YT, 8.5);
    const S = site(au, av, Math.atan2(au, av), YT); if (i % 2) squareTower(S, 5.6, 12.5 + 2 * rnd(i, 31), i, i === 5); else roundTower(S, 3.0 + 0.3 * rnd(i, 32), 13 + 2.5 * rnd(i, 33), i !== 0, i); }
  { const [au, av] = ward[9], [bu, bv] = ward[0], G = site(0, (av + bv) / 2 + 0.4, 0, YT); // the gatehouse: two square towers, the passage between them under a chamber, a portcullis
    curtain(au, av, -6.4, G.v, YT, 8.5); curtain(6.4, G.v, bu, bv, YT, 8.5);
    for (const s of [1, -1]) squareTower(site(s * 4.9, G.v, 0, YT), 5.0, 14.5, 7 + s);
    put(G, 'body', P.stone, box(5.2, 7, 5), 0, 9.5, 0); put(G, 'body', P.stone2, box(5.6, 0.5, 5.4), 0, 13.2, 0); merlons(G, 5.2, 5.4, 14.1); put(G, 'body', P.door, arch(2.2, 0.3), 0, 5.6, 2.56); put(G, 'body', P.stone3, arch(2.6, 0.2), 0, 5.6, 2.52);
    put(G, 'body', P.door, box(4.4, 5.6, 0.4), 0, 2.8, 2.0); for (let i = 0; i < 5; i++) put(G, 'body', P.iron, box(0.14, 5.6, 0.5), -1.8 + i * 0.9, 2.8, 2.1); for (let i = 0; i < 4; i++) put(G, 'body', P.iron, box(4.4, 0.14, 0.52), 0, 0.9 + i * 1.3, 2.1);
    pane(G, true, 0.8, 1.4, 0, 10.6, 2.55, true); }

  { // the keep: a great square tower. A spreading foot, flat buttresses clasping the corners and one up the middle of each
    // face, two courses of stone round it, a walk carried out on corbels, corner turrets standing above the parapet, a low roof
    // inside it, and a stair turret at one corner that tops everything and carries the banner.
    const K = site(-5, -3, 0.1, YT), b = 15, h = 33, hb = b / 2;
    put(K, 'body', P.stone, shaft([[hb * 1.16, -4], [hb * 1.12, 0.5], [hb, 5.5], [hb, h], [0, h]]), 0, 0, 0);
    for (let s = 0; s < 4; s++) { const a = s * TAU / 4, F = site(K.u, K.v, K.ry + a, K.y);
      for (const o of [-hb + 1.1, 0, hb - 1.1]) put(F, 'body', P.stone3, shaft([[o ? 1.25 : 0.8, 0], [o ? 1.1 : 0.7, h - 6.4], [0.2, h - 5.8]]), o, 3.5, hb + 0.15, 0, 1, 1, 0.5);
      for (const yy of [h * 0.37, h * 0.66]) put(F, 'body', P.stone2, box(b + 0.5, 0.45, 0.5), 0, yy, hb + 0.1);
      for (let i = 0; i < 10; i++) put(F, 'body', P.stone2, shaft([[0.01, 0], [0.3, 0.9], [0.3, 1.1]]), -hb + 0.75 + i * (b - 1.5) / 9, h - 1.5, hb + 0.3, 0, 1, 1, 1.6); // corbels under the walk
      for (const [o, yy, lit] of [[-2.6, h * 0.5, s === 0], [2.6, h * 0.5, false], [-2.6, h * 0.78, false], [2.6, h * 0.78, s !== 2]]) { pane(F, lit, 0.9, 2.3, o, yy, hb + 0.08, true); put(F, 'body', P.stone3, box(1.3, 0.2, 0.3), o, yy - 1.25, hb + 0.1); } // round-headed windows with sills
      put(F, 'body', P.iron, box(0.3, 1.6, 0.2), 0, h * 0.24, hb + 0.4); }
    put(K, 'body', P.stone2, box(b + 1.5, 1.3, b + 1.5), 0, h - 0.1, 0); merlons(K, b + 1.5, b + 1.5, h + 1.17);
    put(K, 'body', P.slate, new THREE.ConeGeometry(b * 0.62, 3.6, 4).rotateY(Math.PI / 4), 0, h + 1.6, 0); // the roof, low behind the parapet
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1]]) { const T = site(K.u + (sx * K.c + sz * K.s) * (hb - 0.9), K.v + (-sx * K.s + sz * K.c) * (hb - 0.9), K.ry, K.y + h - 5); put(T, 'body', P.stone, shaft([[1.5, 1.2], [2.3, 2.6], [2.3, 9.4], [2.65, 9.9], [2.65, 10.5], [0, 10.5]]), 0, 0, 0); merlons(T, 5.3, 5.3, 11.1); }
    { const T = site(K.u + (-K.c - K.s) * (hb - 0.6), K.v + (K.s - K.c) * (hb - 0.6), K.ry, K.y); put(T, 'body', P.stone, lathe([[2.5, 0], [2.3, h - 4], [2.3, h + 9], [2.6, h + 9.6], [2.6, h + 10.4], [0, h + 10.4]], 14), 0, 0, 0); // the stair turret
      const n = 7; for (let i = 0; i < n; i++) put(T, 'body', P.stone3, box(1.0, 1.1, 0.6), Math.sin(i / n * TAU) * 2.35, h + 10.95, Math.cos(i / n * TAU) * 2.35, i / n * TAU);
      put(T, 'body', P.slate, lathe([[2.0, 0], [1.6, 0.7], [0.75, 2.6], [0.03, 4.6]], 14), 0, h + 10.4, 0); for (let i = 0; i < 4; i++) put(T, 'body', P.iron, box(0.3, 1.3, 0.2), Math.sin(i * 1.9 + 0.6) * 2.32, h * (0.3 + 0.2 * i), Math.cos(i * 1.9 + 0.6) * 2.32, i * 1.9 + 0.6);
      put(T, 'body', P.iron, new THREE.CylinderGeometry(0.07, 0.1, 6.5, 6), 0, h + 18, 0);
      put(T, 'flag', P.cloth, new THREE.ShapeGeometry(new THREE.Shape([new V2(0, 0), new V2(5.2, -0.25), new V2(4.3, -1.15), new V2(5.2, -2.05), new V2(0, -2.3)])), 0.09, h + 21, 0, -0.5); } // a swallow-tailed banner
    { const F = site(K.u + K.c * (hb + 3.2) + K.s * 1.5, K.v - K.s * (hb + 3.2) + K.c * 1.5, K.ry, K.y); put(F, 'body', P.stone, shaft([[3.7, -3], [3.4, 2], [3.4, 11], [0, 11]]), 0, 0, 0, 0, 1, 1, 1.5); put(F, 'body', P.slate, gable(10.2, 6.8, 3.4, 0.4), 0, 11, 0, Math.PI / 2); put(F, 'body', P.door, box(1.8, 3.2, 0.3), 0, 1.6, 5.15); put(F, 'body', P.stone3, box(3.4, 0.5, 2.6), 0, 0.1, 6.2); pane(F, true, 0.8, 1.6, 0, 7.6, 5.15, true); } // the forebuilding, with the way in
  }
  { // the great hall: tall lit windows between buttresses, a steep slate roof with a louvre on the ridge, a stack at one end
    const H = site(11.5, -6.5, -0.22, YT), w = 18, d = 8.4, h = 7.6, rise = 6.6;
    put(H, 'body', P.stone, box(w, h + 4, d), 0, (h - 4) / 2, 0); put(H, 'body', P.slate, gable(w, d, rise), 0, h, 0); for (const s of [1, -1]) put(H, 'body', P.stone, tri(d * 0.86, rise * 0.86), s * (w / 2 + 0.47), h, 0, s * Math.PI / 2);
    for (const s of [1, -1]) for (let i = 0; i <= 4; i++) { put(H, 'body', P.stone3, shaft([[0.55, 0], [0.5, h * 0.55], [0.3, h * 0.62], [0.3, h * 0.95], [0.02, h]]), -w / 2 + 0.5 + i * (w - 1) / 4, 0, s * (d / 2 + 0.3)); if (i < 4) { const ox = -w / 2 + 0.5 + (i + 0.5) * (w - 1) / 4; pane(H, (i + (s > 0 ? 0 : 1)) % 2 === 0, 1.0, 3.2, ox, h * 0.5, s * (d / 2 + 0.06), true); put(H, 'body', P.stone3, box(1.4, 0.22, 0.3), ox, h * 0.56 - 1.95, s * (d / 2 + 0.1)); } }
    put(H, 'body', P.stone2, shaft([[0.9, 0], [0.8, h + rise + 1.2], [0.95, h + rise + 1.4], [0.95, h + rise + 1.9], [0, h + rise + 1.9]]), w / 2 - 0.2, 0, 0); put(H, 'body', P.slate2, gable(1.6, 1.6, 1.5, 0.25), -2, h + rise - 0.5, 0); put(H, 'body', P.timber, box(1.3, 1.0, 1.3), -2, h + rise - 0.9, 0);
    put(H, 'body', P.stone, box(3.4, 4.2, 2.4), -w / 2 + 3.4, 2.1, d / 2 + 1.2); put(H, 'body', P.slate, gable(2.4, 3.4, 1.7, 0.3), -w / 2 + 3.4, 4.2, d / 2 + 1.2, Math.PI / 2); put(H, 'body', P.door, box(1.5, 2.8, 0.2), -w / 2 + 3.4, 1.4, d / 2 + 2.42); } // the porch
  { // the chapel: a nave, a rounded end, and a bell tower with openings under a short four-sided spire
    const C = site(9.5, 9.5, 0.12, YT), w = 11, d = 6, h = 6.2, rise = 4.8;
    put(C, 'body', P.stone, box(w, h + 4, d), 0, (h - 4) / 2, 0); put(C, 'body', P.slate2, gable(w, d, rise, 0.35), 0, h, 0); put(C, 'body', P.stone, tri(d * 0.86, rise * 0.86), -(w / 2 + 0.37), h, 0, -Math.PI / 2);
    put(C, 'body', P.stone, new THREE.CylinderGeometry(d / 2, d / 2, h + 4, 12, 1, false, 0, Math.PI), w / 2, (h - 4) / 2, 0); put(C, 'body', P.slate2, new THREE.ConeGeometry(d / 2 + 0.35, rise * 0.8, 12, 1, false, 0, Math.PI), w / 2, h + rise * 0.4, 0);
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) { pane(C, i === 1, 0.7, 2.4, -w / 2 + 2 + i * 3.2, h * 0.5, s * (d / 2 + 0.06), true); put(C, 'body', P.stone3, shaft([[0.4, 0], [0.34, h * 0.7], [0.02, h * 0.82]]), -w / 2 + 0.4 + i * 3.2, 0, s * (d / 2 + 0.25)); }
    const T = site(C.u - C.c * (w / 2 + 2.2), C.v + C.s * (w / 2 + 2.2), C.ry, YT), tw = 4.8, th = 15; put(T, 'body', P.stone, shaft([[tw * 0.6, -4], [tw * 0.55, 0.5], [tw / 2, 4], [tw / 2, th], [tw / 2 + 0.3, th + 0.3], [tw / 2 + 0.3, th + 0.8], [0, th + 0.8]]), 0, 0, 0);
    for (let s = 0; s < 4; s++) { const F = site(T.u, T.v, T.ry + s * TAU / 4, YT); for (const o of [-0.85, 0.85]) put(F, 'body', P.iron, box(0.7, 2.4, 0.2), o, th - 2.4, tw / 2); put(F, 'body', P.stone2, box(tw + 0.3, 0.3, 0.3), 0, th - 4.2, tw / 2); }
    put(T, 'body', P.slate, lathe([[tw * 0.82, 0], [tw * 0.6, 1.2], [tw * 0.28, 5.2], [0.03, 9.5]], 4).rotateY(Math.PI / 4), 0, th + 0.8, 0); }
  roundTower(site(-17.5, 5.5, 0, YT), 4.3, 22, true, 40); // the round tower by the wall, taller than the curtain
  house(site(-13, -12.5, 0.5, YT), 7, 5.5, 2, P.slate2, 90); house(site(0.5, 12.5, Math.PI, YT), 6.5, 5, 2, P.tile, 91); house(site(-8, 13.5, Math.PI - 0.15, YT), 6, 5, 2, P.tile2, 92); // the castle's own workshops and stores

  // ---- fuse each kind into one mesh
  const M = { body: new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true }), hill: new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, flatShading: true }),
    glow: new THREE.MeshLambertMaterial({ color: '#3a2a1a', emissive: '#c07a2c', emissiveIntensity: 0.45 }), flag: new THREE.MeshLambertMaterial({ color: P.cloth, side: THREE.DoubleSide }) };
  const root = new THREE.Group(); root.name = 'citadel';
  for (const k in parts) { if (!parts[k].length) continue; const g = mergeGeometries(parts[k]); if (k === 'glow' || k === 'flag') g.deleteAttribute('color'); g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, M[k]); mesh.matrixAutoUpdate = false; root.add(mesh); }
  // the lit windows, seen from far off at night: points of warm light that the haze does not swallow (mist and rain dim them)
  { const pm = new THREE.PointsMaterial({ color: '#ffc46a', size: 3.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }), pts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(lamps), pm);
    pts.onBeforeRender = () => { pm.opacity = AIR.lamps; }; pts.frustumCulled = false; root.add(pts); }
  scene.add(root); return root;
}
