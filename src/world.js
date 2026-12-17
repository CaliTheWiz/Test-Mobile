// The test courtyard: one dense courtyard with a fog-gated boss arena to the north.
import * as THREE from 'three';
import { landY, walkY } from './land.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const ARENA = { x: 0, z: -37, r: 13 };
export const GATE_Z = -22.5;
export const SPAWN = { x: 0, z: 11.5 };
export const LANTERN = { x: 0, z: 14 };
export const ALTAR = { x: 0, z: -47 };
export const GRUNT_SPAWNS = [[-7, 1.5], [8, -3], [-9.5, -12], [6.5, -15.5], [0.5, -8]];

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function floorTexture(R) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#131217'; g.fillRect(0, 0, 512, 512);
  const n = 9, s = 512 / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const ox = (j % 2) * s * 0.5, x = i * s + ox, y = j * s, l = 20 + R() * 16, h = 225 + R() * 40;
    g.fillStyle = `hsl(${h},${5 + R() * 7}%,${l}%)`;
    const pad = 2 + R() * 2, r = 5 + R() * 6;
    for (const dx of [0, -512]) { g.beginPath(); g.roundRect(x + dx + pad, y + pad, s - pad * 2, s - pad * 2, r); g.fill(); }
    if (R() < 0.3) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.2; g.beginPath(); const cx = x + R() * s, cy = y + R() * s; g.moveTo(cx, cy); g.lineTo(cx + (R() - .5) * s, cy + (R() - .5) * s); g.lineTo(cx + (R() - .5) * s, cy + (R() - .5) * s); g.stroke(); }
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '160,160,180'},${R() * 0.12})`; g.fillRect(R() * 512, R() * 512, 1 + R() * 2, 1 + R() * 2); }
  for (let i = 0; i < 16; i++) { const x = R() * 512, y = R() * 512, r = 20 + R() * 46, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(52,70,38,.38)'); gr.addColorStop(1, 'rgba(52,70,38,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function glowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,.35)') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(0.35, mid); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function fogTexture(R) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 90; i++) { const x = R() * 256, y = R() * 256, r = 20 + R() * 50; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, `rgba(255,255,255,${0.08 + R() * 0.1})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function buildWorld(scene) {
  const before = scene.children.length; // everything added after this belongs to the old yard
  const R = rng(7741), geos = [], glow = [], cols = [], flames = [], lights = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();
  const G = {
    box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6), taper: new THREE.CylinderGeometry(0.6, 1, 1, 7),
    cone: new THREE.ConeGeometry(1, 1, 6), cone3: new THREE.ConeGeometry(1, 1, 3), sph: new THREE.SphereGeometry(1, 8, 6), rock: new THREE.DodecahedronGeometry(1, 0),
    half: new THREE.CylinderGeometry(1, 1, 1, 10, 1, false, 0, Math.PI), disc: new THREE.CylinderGeometry(1, 1, 1, 16), tor: new THREE.TorusGeometry(1, 0.12, 5, 14, Math.PI), ring: new THREE.TorusGeometry(1, 0.06, 5, 24),
  };
  // P: add a primitive to the static batch with a tint; vertices darken toward the ground for fake occlusion.
  function P(geo, color, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0, list = geos, jit = 0.05) {
    let g = (typeof geo === 'string' ? G[geo] : geo); g = g.index ? g.toNonIndexed() : g.clone(); g.deleteAttribute('uv');
    e.set(rx, ry, rz); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, s3.set(sx, sy, sz)); g.applyMatrix4(m4);
    col.set(color); if (jit) col.offsetHSL((R() - 0.5) * 0.02, 0, (R() - 0.5) * jit);
    const pos = g.attributes.position, n = pos.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const f = list === glow ? 1 : 0.5 + 0.5 * Math.min(1, Math.max(0, pos.getY(i)) / 1.3); a[i * 3] = col.r * f; a[i * 3 + 1] = col.g * f; a[i * 3 + 2] = col.b * f; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g);
  }
  const circle = (x, z, r) => cols.push({ t: 'c', x, z, r });
  const rect = (x0, x1, z0, z1) => cols.push({ t: 'b', x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
  const STONE = '#6f6c78', STONE2 = '#585661', DARK = '#3b3942', IRON = '#26252b', WOOD = '#4a3626', MOSS = '#3d4a2e', BONE = '#b8b09a', WAX = '#d9cfb0';
  const pools = [];
  const pool = (x, z, r, c = '#ff9a3c', o = 0.5) => pools.push({ x, z, r, c, o });

  // ---- floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshLambertMaterial({ map: floorTexture(R), color: '#b9b6c6' }));
  floor.material.map.repeat.set(15, 15); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -15); floor.receiveShadow = true; scene.add(floor);
  // processional path and arena ring inlay. Each raised slab is noted, so that things can be set down on top of it.
  const slabs = [], slab = (x, z, sx, sz, ry, top) => slabs.push({ x, z, hx: sx / 2, hz: sz / 2, c: Math.cos(ry), s: Math.sin(ry), top });
  for (let z = 16; z > -22; z -= 2.02) for (const x of [-1.05, 1.05]) if (R() > 0.08) { const c = R() < 0.5 ? '#77747f' : '#676470', px = x + (R() - .5) * 0.08, ry = (R() - .5) * 0.04; P('box', c, px, 0.02, z, 2.0, 0.06, 1.94, ry, 0, 0, geos, 0.08); slab(px, z, 2.0, 1.94, ry, 0.05); }
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; P('box', i % 2 ? '#5d5a66' : '#6d6a76', ARENA.x + Math.sin(a) * 7, 0.02, ARENA.z + Math.cos(a) * 7, 1.5, 0.05, 0.7, a, 0, 0, geos, 0.06); slab(ARENA.x + Math.sin(a) * 7, ARENA.z + Math.cos(a) * 7, 1.5, 0.7, a, 0.045); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P('box', '#514e59', ARENA.x + Math.sin(a) * 3.4, 0.02, ARENA.z + Math.cos(a) * 3.4, 0.5, 0.05, 6.4, a, 0, 0, geos, 0.05); slab(ARENA.x + Math.sin(a) * 3.4, ARENA.z + Math.cos(a) * 3.4, 0.5, 6.4, a, 0.045); }
  P('disc', '#3a3742', ARENA.x, 0.03, ARENA.z, 1.6, 0.05, 1.6);

  // ---- props
  function pillar(x, z, h, broken) {
    P('box', STONE2, x, 0.22, z, 1.5, 0.44, 1.5, R() * 0.1); P('box', STONE, x, 0.56, z, 1.2, 0.24, 1.2);
    P('cyl', STONE, x, 0.68 + h / 2, z, 0.47, h, 0.47, R() * 3);
    if (!broken) { P('box', STONE, x, 0.68 + h + 0.12, z, 1.15, 0.24, 1.15); P('box', STONE2, x, 0.68 + h + 0.4, z, 1.45, 0.32, 1.45); }
    else { P('cyl', STONE2, x + 0.1, 0.68 + h + 0.15, z, 0.44, 0.5, 0.44, 0, 0.5, 0.2); for (let i = 0; i < 4; i++) P('rock', STONE2, x + (R() - .5) * 3, 0.18, z + (R() - .5) * 3, 0.3 + R() * 0.3, 0.2 + R() * 0.2, 0.3 + R() * 0.3, R() * 6); }
    circle(x, z, 0.78);
  }
  function tomb(x, z, ry, kind = Math.floor(R() * 3)) {
    const lean = (R() - 0.5) * 0.25;
    P('box', STONE2, x, 0.09, z, 1.0, 0.18, 0.5, ry);
    if (kind === 0) { P('box', STONE, x, 0.6, z, 0.74, 0.9, 0.17, ry, lean); P('half', STONE, x, 1.04, z, 0.37, 0.17, 0.37, ry + Math.PI / 2, lean, Math.PI / 2); }
    else if (kind === 1) { P('box', STONE, x, 0.8, z, 0.2, 1.4, 0.16, ry, lean); P('box', STONE, x, 1.05, z, 0.8, 0.2, 0.16, ry, lean); }
    else { P('box', STONE, x, 0.5, z, 0.66, 0.74, 0.2, ry, lean); P('cone', STONE, x, 1.05, z, 0.42, 0.4, 0.14, ry, lean); }
    circle(x, z, 0.5);
  }
  function sarcophagus(x, z, ry) {
    P('box', STONE2, x, 0.35, z, 1.1, 0.7, 2.3, ry); P('box', STONE, x + 0.06, 0.78, z, 1.24, 0.18, 2.44, ry + 0.07); P('box', DARK, x, 0.93, z, 0.5, 0.14, 1.5, ry + 0.07);
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hx = (1.2 * c + 2.4 * s) / 2, hz = (1.2 * s + 2.4 * c) / 2; rect(x - hx, x + hx, z - hz, z + hz);
  }
  function statue(x, z, ry, big = 1) {
    P('box', STONE2, x, 0.5 * big, z, 1.3 * big, 1.0 * big, 1.3 * big, ry); P('box', STONE, x, 1.05 * big, z, 1.05 * big, 0.14 * big, 1.05 * big, ry);
    P('taper', STONE, x, 2.05 * big, z, 0.42 * big, 1.9 * big, 0.36 * big, ry); P('sph', STONE, x, 3.2 * big, z, 0.26 * big, 0.3 * big, 0.26 * big);
    P('cone', STONE2, x, 3.3 * big, z, 0.36 * big, 0.5 * big, 0.36 * big, ry);
    const sx = Math.cos(ry), sz = -Math.sin(ry);
    for (const s of [1, -1]) P('box', STONE2, x + s * sx * 0.55 * big, 2.6 * big, z + s * sz * 0.55 * big - Math.cos(ry) * 0.2 * big, 0.7 * big, 1.3 * big, 0.08 * big, ry, 0, s * 0.5);
    P('box', IRON, x + Math.sin(ry) * 0.42 * big, 1.9 * big, z + Math.cos(ry) * 0.42 * big, 0.07 * big, 1.9 * big, 0.04 * big, ry);
    circle(x, z, 0.92 * big);
  }
  function brazier(x, z, light) {
    for (let i = 0; i < 3; i++) { const a = i * 2.094; P('cyl6', IRON, x + Math.sin(a) * 0.22, 0.55, z + Math.cos(a) * 0.22, 0.035, 1.15, 0.035, 0, Math.cos(a) * 0.3, -Math.sin(a) * 0.3); }
    P('taper', IRON, x, 1.2, z, 0.5, 0.3, 0.5, 0, Math.PI); P('disc', '#1a1210', x, 1.34, z, 0.44, 0.04, 0.44);
    for (let i = 0; i < 5; i++) P('rock', '#ff7a2a', x + (R() - .5) * 0.5, 1.38, z + (R() - .5) * 0.5, 0.08, 0.06, 0.08, R() * 6, 0, 0, glow);
    flames.push({ x, y: 1.4, z, s: 1 }); pool(x, z, 5.5, '#ff8a30', 0.55); circle(x, z, 0.5);
    if (light) lights.push({ x, y: 2.3, z, c: '#ff8a3a', i: 26, d: 15 });
  }
  function candles(x, z, n = 4, y = 0) {
    for (let i = 0; i < n; i++) { const cx = x + (R() - .5) * 0.5, cz = z + (R() - .5) * 0.5, h = 0.12 + R() * 0.32; P('cyl6', WAX, cx, y + h / 2, cz, 0.035, h, 0.035, 0, 0, 0, geos, 0.02); P('cone', '#ffcf6a', cx, y + h + 0.05, cz, 0.022, 0.09, 0.022, 0, 0, 0, glow); }
    P('disc', '#8f8468', x, y + 0.01, z, 0.36, 0.02, 0.36, 0, 0, 0, geos, 0.02); if (y < 0.5) pool(x, z, 2.2, '#ffb050', 0.4);
  }
  function tree(x, z, h = 4) {
    const lx = (R() - .5) * 0.5, lz = (R() - .5) * 0.5;
    P('taper', '#2a2320', x, h / 2, z, 0.36, h, 0.36, R() * 3, lz * 0.3, -lx * 0.3);
    for (let i = 0; i < 6; i++) { const a = R() * 6.28, y = h * (0.5 + R() * 0.5), l = 0.9 + R() * 1.5, t = 0.7 + R() * 0.6; P('taper', '#2a2320', x + lx * y / h + Math.sin(a) * l * 0.35, y + l * 0.3, z + lz * y / h + Math.cos(a) * l * 0.35, 0.07, l, 0.07, 0, Math.cos(a) * t, -Math.sin(a) * t); }
    for (let i = 0; i < 4; i++) { const a = R() * 6.28; P('taper', '#2a2320', x + Math.sin(a) * 0.5, 0.1, z + Math.cos(a) * 0.5, 0.1, 0.9, 0.1, 0, Math.cos(a) * 1.35, -Math.sin(a) * 1.35); }
    circle(x, z, 0.42);
  }
  function fence(x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), n = Math.round(len / 0.42);
    for (let i = 0; i <= n; i++) { const t = i / n, px = x0 + dx * t, pz = z0 + dz * t, post = i % 5 === 0, lean = R() < 0.12 ? (R() - .5) * 0.5 : 0; P('box', IRON, px, post ? 0.75 : 0.62, pz, post ? 0.09 : 0.04, post ? 1.5 : 1.24, post ? 0.09 : 0.04, ry, lean); P('cone', IRON, px, post ? 1.6 : 1.32, pz, post ? 0.08 : 0.045, 0.2, post ? 0.08 : 0.045, ry, lean); }
    for (const y of [0.3, 1.08]) P('box', IRON, (x0 + x1) / 2, y, (z0 + z1) / 2, 0.035, 0.05, len, ry);
    const pad = 0.14; rect(Math.min(x0, x1) - pad, Math.max(x0, x1) + pad, Math.min(z0, z1) - pad, Math.max(z0, z1) + pad);
  }
  function rubble(x, z, n = 5, sp = 1.2) { for (let i = 0; i < n; i++) { const s = 0.08 + R() * 0.22; P(R() < 0.6 ? 'rock' : 'box', R() < 0.5 ? STONE : STONE2, x + (R() - .5) * sp, s * 0.5, z + (R() - .5) * sp, s * (1 + R()), s, s * (1 + R()), R() * 6, R(), R()); } }
  function grass(x, z, n = 6, sp = 1) { for (let i = 0; i < n; i++) { const h = 0.18 + R() * 0.34; P('cone3', R() < 0.7 ? MOSS : '#4b4a2c', x + (R() - .5) * sp, h / 2, z + (R() - .5) * sp, 0.05, h, 0.05, R() * 6, (R() - .5) * 0.5, (R() - .5) * 0.5, geos, 0.08); } }
  function bones(x, z) { for (let i = 0; i < 4; i++) P('cyl6', BONE, x + (R() - .5) * 0.8, 0.04, z + (R() - .5) * 0.8, 0.025, 0.3 + R() * 0.25, 0.025, R() * 6, Math.PI / 2, 0); P('sph', BONE, x, 0.1, z, 0.11, 0.1, 0.13, R() * 6); }
  function crate(x, z, s = 0.8) { P('box', WOOD, x, s / 2, z, s, s, s, R() * 0.6); P('box', '#33251a', x, s / 2, z, s * 1.04, s * 0.12, s * 1.04, 0); circle(x, z, s * 0.62); }
  function barrel(x, z) { P('cyl', WOOD, x, 0.5, z, 0.36, 1.0, 0.36); for (const y of [0.2, 0.8]) P('cyl', IRON, x, y, z, 0.375, 0.07, 0.375); circle(x, z, 0.42); }
  function wall(x0, z0, x1, z1, h, th = 1.2, crenel = true) {
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    P('box', STONE2, cx, h / 2, cz, th, h, len, ry, 0, 0, geos, 0.02); P('box', DARK, cx, 0.3, cz, th + 0.3, 0.6, len + 0.1, ry); P('box', STONE, cx, h + 0.1, cz, th + 0.24, 0.22, len + 0.1, ry);
    const n = Math.floor(len / 1.7);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, px = x0 + dx * t, pz = z0 + dz * t; if (crenel && i % 2 === 0 && R() > 0.15) P('box', STONE2, px, h + 0.5, pz, th + 0.1, 0.6, len / n * 0.9, ry); if (i % 3 === 1) { P('box', STONE, px, h * 0.5, pz, th + 0.7, h, 0.7, ry); P('box', DARK, px, h * 0.25, pz, th + 1.0, h * 0.5, 0.9, ry); } }
  }

  // ---- court shell (x ±16, z -22.5 .. 18)
  wall(-16.6, 18, -16.6, -23, 4.2); wall(16.6, 18, 16.6, -23, 4.2);
  wall(-16.6, -23.1, -2.6, -23.1, 3.6, 1.3); wall(2.6, -23.1, 16.6, -23.1, 3.6, 1.3);
  wall(-16.6, 18.6, -3, 18.6, 1.3, 1, false); wall(3, 18.6, 16.6, 18.6, 1.3, 1, false);
  rect(-18, -16, -24, 20); rect(16, 18, -24, 20); rect(-18, 18, 18, 20); rect(-18, -2.5, -23.8, -22.4); rect(2.5, 18, -23.8, -22.4);
  // gate arch
  for (const s of [-1, 1]) { P('box', STONE, s * 3.0, 2.0, -23.1, 1.3, 4.0, 1.7); P('box', DARK, s * 3.0, 0.4, -23.1, 1.7, 0.8, 2.1); P('cone', STONE2, s * 3.0, 4.6, -23.1, 0.9, 1.3, 0.9, Math.PI / 4); statue(s * 5.2, -20.9, 0, 0.9); }
  // side wall niches with candles
  for (const s of [-1, 1]) for (let z = 14; z > -20; z -= 5.6) { P('box', '#17161b', s * 15.95, 1.5, z, 0.2, 2.2, 1.3, 0, 0, 0, geos, 0); P('half', '#17161b', s * 15.95, 2.6, z, 0.65, 0.2, 0.65, 0, Math.PI / 2, Math.PI / 2, geos, 0); P('box', STONE, s * 15.7, 0.45, z, 0.6, 0.12, 1.3); candles(s * 15.6, z, 3, 0.5); pool(s * 15.2, z, 2.6, '#ffb050', 0.35); }
  // lantern shrine
  P('disc', STONE2, LANTERN.x, 0.12, LANTERN.z, 1.5, 0.24, 1.5); P('disc', STONE, LANTERN.x, 0.3, LANTERN.z, 1.1, 0.14, 1.1);
  P('cyl6', IRON, LANTERN.x, 1.5, LANTERN.z, 0.06, 2.4, 0.06); P('box', IRON, LANTERN.x + 0.3, 2.66, LANTERN.z, 0.7, 0.06, 0.06); P('cyl6', IRON, LANTERN.x + 0.6, 2.5, LANTERN.z, 0.015, 0.3, 0.015);
  P('cyl6', IRON, LANTERN.x + 0.6, 2.16, LANTERN.z, 0.17, 0.05, 0.17); P('cyl6', IRON, LANTERN.x + 0.6, 2.42, LANTERN.z, 0.17, 0.05, 0.17); P('cone', IRON, LANTERN.x + 0.6, 2.54, LANTERN.z, 0.19, 0.2, 0.19);
  P('cyl6', '#ffd27a', LANTERN.x + 0.6, 2.29, LANTERN.z, 0.12, 0.22, 0.12, 0, 0, 0, glow);
  circle(LANTERN.x, LANTERN.z, 0.5); pool(LANTERN.x + 0.3, LANTERN.z, 7.5, '#ffc060', 0.65); lights.push({ x: LANTERN.x + 0.6, y: 2.4, z: LANTERN.z, c: '#ffc878', i: 30, d: 17, key: true });
  candles(LANTERN.x - 0.9, LANTERN.z + 0.5, 5, 0.24); candles(LANTERN.x + 0.2, LANTERN.z + 1.0, 4, 0.24);
  // pillars lining the nave
  for (let i = 0; i < 6; i++) { const z = 9 - i * 5.6; pillar(-4.6, z, i === 2 ? 1.5 : 3.3, i === 2); pillar(4.6, z, i === 4 ? 1.9 : 3.3, i === 4); }
  // graveyard west
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (R() > 0.14) tomb(-13.6 + c * 2.1 + (R() - .5) * 0.4, 10 - r * 3.3 + (R() - .5) * 0.5, (R() - .5) * 0.3);
  fence(-15.2, 12.2, -6.6, 12.2); fence(-6.6, 12.2, -6.6, 6.5); fence(-6.6, 3.2, -6.6, -1.2);
  tree(-12.6, 5.2, 4.6); tree(-8.3, -4.8, 3.8); sarcophagus(-12.6, -8.4, 0.35); sarcophagus(-9.4, -17.2, 1.45); statue(-13.4, -3.6, Math.PI / 2);
  for (let i = 0; i < 6; i++) tomb(-14 + R() * 5.5, -11.5 - R() * 8, R() * 0.6 - 0.3);
  // east: ruined chapel yard
  statue(13.2, 6, -Math.PI / 2); sarcophagus(10.6, 10.4, 0); sarcophagus(13.4, 12.4, 1.57); tree(8.6, 4.2, 4.2); tree(13, -8.6, 5);
  fence(7, -0.4, 15.2, -0.4); fence(7, -0.4, 7, 2.6);
  crate(13.6, 1.4); crate(14.4, 2.3, 0.6); barrel(12.4, 1.2); barrel(14.6, 0.9); crate(8.2, -19.6, 0.9); barrel(9.4, -20.2);
  for (let i = 0; i < 7; i++) tomb(8.6 + R() * 6, -4.5 - R() * 6, R() * 0.6 - 0.3);
  P('box', WOOD, 11.6, 0.55, -16.6, 2.4, 0.12, 1.3, 0.4); for (const [a, b] of [[-1, -.5], [1, -.5], [-1, .5], [1, .5]]) P('box', WOOD, 11.6 + a * 1.0 * Math.cos(.4) + b * Math.sin(.4), 0.27, -16.6 - a * Math.sin(.4) + b * Math.cos(.4), 0.1, 0.54, 0.1); rect(10.4, 12.8, -17.5, -15.7);
  for (const s of [-1, 1]) { P('cyl', WOOD, 11.6 + s * 0.2, 0.3, -18.2 - s * 0.2, 0.55, 0.12, 0.55, 0, Math.PI / 2 + 0.2); }
  brazier(-3.1, 2.2, true); brazier(3.1, -9.2, true); brazier(-11.2, -14.6, false); brazier(11.4, -10.6, false); brazier(-3.3, -19.4, true); brazier(3.3, -19.4, false);
  // scatter
  for (let i = 0; i < 70; i++) { const x = (R() - .5) * 30, z = 17 - R() * 38; if (Math.abs(x) > 2.4) grass(x, z, 3 + Math.floor(R() * 6), 1.4); }
  for (let i = 0; i < 34; i++) { const x = (R() - .5) * 30, z = 17 - R() * 38; if (Math.abs(x) > 2) rubble(x, z, 2 + Math.floor(R() * 4), 1.6); }
  for (let i = 0; i < 12; i++) bones((R() - .5) * 28, 15 - R() * 35);
  for (let i = 0; i < 12; i++) { const x = (R() - .5) * 27, z = 14 - R() * 32; if (Math.abs(x) > 2.6) candles(x, z, 2 + Math.floor(R() * 4)); }
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, z = 15 - i * 4; grass(s * 15.3, z, 9, 1.2); rubble(s * 15.2, z + 1.5, 3, 1); }

  // ---- arena shell
  const AR = ARENA.r + 0.9, seg = 22;
  for (let i = 0; i < seg; i++) {
    const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, am = (a0 + a1) / 2;
    const x0 = ARENA.x + Math.sin(a0) * AR, z0 = ARENA.z + Math.cos(a0) * AR, x1 = ARENA.x + Math.sin(a1) * AR, z1 = ARENA.z + Math.cos(a1) * AR;
    const north = Math.cos(am); // -1 = far side from camera
    if (north > 0.88) continue; // gate side is the court wall
    const h = north < -0.1 ? 8.5 : north < 0.45 ? 5.2 : 3.4;
    wall(x0, z0, x1, z1, h, 1.3, h < 6);
    if (north < -0.1 && i % 2 === 0) { const wx = ARENA.x + Math.sin(am) * (AR - 0.7), wz = ARENA.z + Math.cos(am) * (AR - 0.7); P('box', '#31406a', wx, 4.6, wz, 1.1, 3.6, 0.1, am, 0, 0, glow, 0); P('cone', '#31406a', wx, 6.9, wz, 0.62, 1.1, 0.06, am, 0, 0, glow, 0); for (const y of [3.6, 4.8, 6]) P('box', DARK, wx - Math.sin(am) * 0.06, y, wz - Math.cos(am) * 0.06, 1.2, 0.08, 0.1, am); P('box', DARK, wx - Math.sin(am) * 0.06, 5, wz - Math.cos(am) * 0.06, 0.08, 4.4, 0.1, am); }
  }
  // rose window and altar on the north wall
  P('disc', '#5a2a22', 0, 6.4, ARENA.z - AR + 0.75, 2.3, 0.1, 2.3, 0, Math.PI / 2, 0, glow, 0); P('disc', '#c06a2a', 0, 6.4, ARENA.z - AR + 0.8, 1.1, 0.1, 1.1, 0, Math.PI / 2, 0, glow, 0);
  for (let i = 0; i < 8; i++) P('box', DARK, 0, 6.4, ARENA.z - AR + 0.9, 0.12, 4.7, 0.1, 0, 0, i * Math.PI / 8); P('ring', STONE2, 0, 6.4, ARENA.z - AR + 0.9, 2.35, 2.35, 3);
  P('box', STONE2, ALTAR.x, 0.25, ALTAR.z, 5, 0.5, 2.6); P('box', STONE, ALTAR.x, 0.95, ALTAR.z - 0.3, 2.8, 0.9, 1.2); P('box', DARK, ALTAR.x, 1.45, ALTAR.z - 0.3, 3.1, 0.14, 1.4);
  rect(ALTAR.x - 2.5, ALTAR.x + 2.5, ALTAR.z - 1.5, ALTAR.z + 1.3); candles(ALTAR.x - 1, ALTAR.z - 0.3, 5, 1.52); candles(ALTAR.x + 1, ALTAR.z - 0.3, 5, 1.52); pool(ALTAR.x, ALTAR.z + 1, 6, '#ffa040', 0.5);
  for (const s of [-1, 1]) statue(s * 5.6, ARENA.z - 10.2, 0, 1.5);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; if (Math.cos(a) > 0.8) continue; const x = ARENA.x + Math.sin(a) * 11.2, z = ARENA.z + Math.cos(a) * 11.2; pillar(x, z, Math.cos(a) < 0.1 ? 5.5 : 0.7, Math.cos(a) >= 0.1); if (i % 2) { const bx = ARENA.x + Math.sin(a + 0.33) * 11.6, bz = ARENA.z + Math.cos(a + 0.33) * 11.6; brazier(bx, bz, Math.cos(a) < 0.3 && Math.abs(Math.sin(a)) > 0.5); } }
  for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = 3 + R() * 9; const x = ARENA.x + Math.sin(a) * r, z = ARENA.z + Math.cos(a) * r; R() < 0.5 ? rubble(x, z, 3, 1.4) : bones(x, z); }
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = 10.5 + R() * 2; grass(ARENA.x + Math.sin(a) * r, ARENA.z + Math.cos(a) * r, 6, 1.2); }
  for (let i = 0; i < 10; i++) { const a = R() * 6.28, r = 12; candles(ARENA.x + Math.sin(a) * r, ARENA.z + Math.cos(a) * r, 3); }
  // distant spires for depth
  for (let i = 0; i < 9; i++) { const x = -40 + i * 10 + R() * 4, z = -62 - R() * 10, h = 14 + R() * 16; P('box', '#14141d', x, h / 2, z, 4, h, 4, R(), 0, 0, geos, 0); P('cone', '#14141d', x, h + 3, z, 3, 7, 3, R(), 0, 0, geos, 0); }

  const merged = mergeGeometries(geos); merged.computeVertexNormals();
  const stat = new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); stat.castShadow = true; stat.receiveShadow = true; scene.add(stat);
  const gl = new THREE.Mesh(mergeGeometries(glow), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); scene.add(gl);
  for (const g of geos) g.dispose(); for (const g of glow) g.dispose();

  // light pools (additive decals)
  const gt = glowTexture('rgba(255,255,255,.9)', 'rgba(255,255,255,.3)');
  { const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2); const arr = [];
    for (const p of pools) { const g = pg.clone(); m4.compose(v.set(p.x, 0.07, p.z), q.identity(), s3.set(p.r * 2, 1, p.r * 2)); g.applyMatrix4(m4); col.set(p.c).multiplyScalar(p.o); const a = new Float32Array(12); for (let i = 0; i < 4; i++) a.set([col.r, col.g, col.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); arr.push(g); }
    const pm = new THREE.Mesh(mergeGeometries(arr), new THREE.MeshBasicMaterial({ map: gt, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pm.renderOrder = 1; scene.add(pm); }
  // flames
  const fGeo = new THREE.ConeGeometry(0.22, 0.7, 6); fGeo.translate(0, 0.35, 0);
  const fMat = new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const fMat2 = new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const f of flames) { f.a = new THREE.Mesh(fGeo, fMat); f.b = new THREE.Mesh(fGeo, fMat2); f.a.position.set(f.x, f.y, f.z); f.b.position.set(f.x, f.y, f.z); f.ph = R() * 10; scene.add(f.a, f.b); }
  // fog gate
  const ft = fogTexture(R), ft2 = ft.clone(); ft2.needsUpdate = true;
  const gateG = new THREE.Group(); gateG.position.set(0, 0, GATE_Z - 0.4);
  const fm1 = new THREE.MeshBasicMaterial({ map: ft, color: '#cfd8ff', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const fm2 = new THREE.MeshBasicMaterial({ map: ft2, color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const fg1 = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.8), fm1), fg2 = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.8), fm2); fg1.position.y = fg2.position.y = 1.9; fg2.position.z = 0.25; gateG.add(fg1, fg2); scene.add(gateG);
  ft.repeat.set(1, 1); ft2.repeat.set(1.6, 1.2);
  // drifting motes
  const MN = 110, mp = new Float32Array(MN * 3), ms = [];
  for (let i = 0; i < MN; i++) { mp[i * 3] = (R() - .5) * 34; mp[i * 3 + 1] = R() * 6; mp[i * 3 + 2] = (R() - .5) * 30; ms.push(0.2 + R() * 0.5, R() * 6.28); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: gt, color: '#ffb060', size: 0.16, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); motes.frustumCulled = false; scene.add(motes);

  // ---- lights
  scene.fog = new THREE.FogExp2('#0b0c17', 0.015); scene.background = new THREE.Color('#0b0c17');
  const hemi = new THREE.HemisphereLight('#8ea2dc', '#3a2c22', 2.0); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#a9bdf2', 2.3); moon.position.set(-9, 18, 7); scene.add(moon, moon.target);
  moon.shadow.mapSize.set(1024, 1024); const sc = moon.shadow.camera; sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 50; moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.03;
  const pls = lights.map(l => { const p = new THREE.PointLight(l.c, l.i, l.d, 1.6); p.position.set(l.x, l.y, l.z); p.userData = l; scene.add(p); return p; });

  let gateOpen = 1, gateTarget = 1; // 1 visible fog
  const world = {
    cols, gateSolid: false, flames, moon, hemi, pls, stat,
    setFog(on) { gateTarget = on ? 1 : 0; },
    // Day or night. The old yard is a night place; the town is in daylight.
    setDay(day) {
      if (world.day === day) return; world.day = day; world.showYard(!day); gateG.visible = !day; if (world.retired) return; // the sky owns colour and light
      scene.fog.color.set(day ? '#cfe2ee' : '#0b0c17'); scene.fog.density = day ? 0.0045 : 0.015; scene.background.set(day ? '#cfe2ee' : '#0b0c17');
      hemi.color.set(day ? '#dfeeff' : '#8ea2dc'); hemi.groundColor.set(day ? '#7d8a5a' : '#3a2c22'); hemi.intensity = day ? 2.5 : 2.0;
      moon.color.set(day ? '#fff1d6' : '#a9bdf2'); moon.intensity = day ? 3.0 : 2.3; motes.visible = !day && world.q !== 'low';
    },
    setQuality(qv) { world.q = qv; stat.castShadow = qv !== 'low'; const max = qv === 'low' ? 2 : qv === 'medium' ? 5 : 9; pls.forEach((p, i) => p.visible = i < max); motes.visible = qv !== 'low' && !world.day; },
    update(dt, t, cx, cz) {
      for (const f of flames) { const a = 0.85 + Math.sin(t * 11 + f.ph) * 0.12 + Math.sin(t * 23 + f.ph * 2) * 0.07; f.a.scale.set(1.25 * a, 1.1 + Math.sin(t * 9 + f.ph) * 0.25, 1.25 * a); f.b.scale.set(0.6 * a, 0.7 + Math.sin(t * 13 + f.ph) * 0.2, 0.6 * a); f.a.rotation.y = t * 3 + f.ph; }
      for (const p of pls) p.intensity = world.day ? 0 : p.userData.i * (0.88 + Math.sin(t * 9 + p.userData.x) * 0.07 + Math.sin(t * 17.3 + p.userData.z) * 0.05);
      ft.offset.y = -t * 0.12; ft.offset.x = Math.sin(t * 0.3) * 0.1; ft2.offset.y = -t * 0.21; ft2.offset.x = t * 0.04;
      gateOpen += (gateTarget - gateOpen) * Math.min(1, dt * 2); gateG.visible = gateOpen > 0.02 && !world.day; fm1.opacity = 0.85 * gateOpen; fm2.opacity = 0.7 * gateOpen;
      const a = mg.attributes.position.array;
      for (let i = 0; i < MN; i++) { a[i * 3 + 1] += ms[i * 2] * dt; a[i * 3] += Math.sin(t * 0.7 + ms[i * 2 + 1]) * dt * 0.35; if (a[i * 3 + 1] > 6.5) { a[i * 3 + 1] = 0; a[i * 3] = cx + (Math.random() - .5) * 34; a[i * 3 + 2] = cz + (Math.random() - .5) * 28; } }
      mg.attributes.position.needsUpdate = true;
      if (!world.retired) { moon.position.set(cx - 9, 18, cz + 7); moon.target.position.set(cx, 0, cz); } // the sky sets the light now
    },
    // push a circle of radius r out of all colliders; returns true if it touched something
    // How high the floor is at a spot: the ground, or the top of a raised slab.
    groundY(x, z) { if (world.retired) return walkY(x, z); let y = Math.hypot(x - ARENA.x, z - ARENA.z) < 1.6 ? 0.055 : 0; for (const b of slabs) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) < b.hx && Math.abs(dx * b.s + dz * b.c) < b.hz && b.top > y) y = b.top; } return y; },
    // How high the top of whatever low thing is under these feet: a bed, a table, a fence rail. 0 on plain floor.
    topAt(p) { let top = 0; const y = (p.y || 0) + 0.3, lv = p.lv || 0; for (const c of cols) { if (c.h == null || c.h <= top || c.h > y || (c.lv || 0) !== lv) continue; if (c.t === 'c' ? Math.hypot(p.x - c.x, p.z - c.z) < c.r + 0.1 : p.x > c.x0 - 0.1 && p.x < c.x1 + 0.1 && p.z > c.z0 - 0.1 && p.z < c.z1 + 0.1) top = c.h; } return top; },
    resolve(p, r) {
      let hit = false;
      for (let it = 0; it < 2; it++) {
        for (const c of cols) {
          if ((c.lv || 0) !== (p.lv || 0)) continue; // each floor of a building has its own walls
          if (c.h != null && (p.y || 0) >= c.h - 0.06) continue; // a low thing does not stop feet that are above it
          if (c.t === 'c') { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { const k = d > 1e-4 ? (m - d) / d : 0; p.x += dx * k || m; p.z += dz * k; hit = true; } }
          else { const nx = Math.max(c.x0, Math.min(p.x, c.x1)), nz = Math.max(c.z0, Math.min(p.z, c.z1)), dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz; if (d2 < r * r) { hit = true; if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; } else { const l = p.x - c.x0, rr = c.x1 - p.x, t0 = p.z - c.z0, b = c.z1 - p.z, m = Math.min(l, rr, t0, b); if (m === l) p.x = c.x0 - r; else if (m === rr) p.x = c.x1 + r; else if (m === t0) p.z = c.z0 - r; else p.z = c.z1 + r; } } }
        }
        if (world.retired) continue;
        if (world.gateSolid) { const c = { x0: -2.6, x1: 2.6, z0: GATE_Z - 0.9, z1: GATE_Z + 0.1 }; const nx = Math.max(c.x0, Math.min(p.x, c.x1)), nz = Math.max(c.z0, Math.min(p.z, c.z1)), dx = p.x - nx, dz = p.z - nz; if (dx * dx + dz * dz < r * r) { p.z = p.z < GATE_Z - 0.4 ? c.z0 - r : c.z1 + r; hit = true; } }
        if (p.z < GATE_Z - 1.2) { const dx = p.x - ARENA.x, dz = p.z - ARENA.z, d = Math.hypot(dx, dz), m = ARENA.r - r; if (d > m && !(Math.abs(p.x) < 2.4 && p.z > GATE_Z - 2.2)) { p.x = ARENA.x + dx / d * m; p.z = ARENA.z + dz / d * m; hit = true; } }
      }
      return hit;
    },
  };
  const yard = scene.children.slice(before).filter(o => o !== hemi && o !== moon && o !== moon.target);
  // The old test yard is retired: its walls no longer stop anything, and the country is built over where it stood.
  const yardCols = cols.length; world.retire = () => { if (world.retired) return; world.retired = true; cols.splice(0, yardCols); world.showYard(false); };
  world.yardExtra = []; world.showYard = on => { for (const o of yard.concat(world.yardExtra)) if (!o.isLight) o.visible = on; };
  return world;
}
