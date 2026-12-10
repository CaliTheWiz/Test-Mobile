// Visual effects: additive particles, ground telegraphs, slash arcs, shock rings, floating numbers.
import * as THREE from 'three';

export function createFx(scene, camera, layer) {
  // ---- particles
  const N = 500, pos = new Float32Array(N * 3), colr = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), base = new Float32Array(N * 3), grav = new Float32Array(N);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#fff'); gr.addColorStop(0.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.34, map: tex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  for (let i = 0; i < N; i++) pos[i * 3 + 1] = -99;
  let pi = 0; const tc = new THREE.Color();
  function burst(x, y, z, color, n = 10, speed = 4, lifeT = 0.5, gy = -6, up = 1) {
    tc.set(color);
    for (let k = 0; k < n; k++) {
      const i = pi; pi = (pi + 1) % N; const a = Math.random() * 6.283, e = Math.random() * 1.2 - 0.2, s = speed * (0.35 + Math.random() * 0.65);
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = Math.cos(a) * Math.cos(e) * s; vel[i * 3 + 1] = Math.sin(e) * s * up + up; vel[i * 3 + 2] = Math.sin(a) * Math.cos(e) * s;
      base[i * 3] = tc.r; base[i * 3 + 1] = tc.g; base[i * 3 + 2] = tc.b; life[i] = max[i] = lifeT * (0.6 + Math.random() * 0.6); grav[i] = gy;
    }
  }
  // ---- pooled transient meshes
  const live = [];
  const ringGeo = new THREE.RingGeometry(0.86, 1, 40); ringGeo.rotateX(-Math.PI / 2);
  const discGeo = new THREE.CircleGeometry(1, 36); discGeo.rotateX(-Math.PI / 2);
  const sphGeo = new THREE.SphereGeometry(1, 12, 8);
  function arcGeo(inner, outer, ang) { const s = new THREE.RingGeometry(inner, outer, 16, 1, -Math.PI / 2 - ang / 2, ang); s.rotateX(-Math.PI / 2); return s; }
  const arcs = { slash: arcGeo(1.1, 2.5, 2.3), wide: arcGeo(1.5, 5.2, 2.7), full: arcGeo(1.2, 3.3, Math.PI * 2) };
  function M(color, op) { return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); }
  function spawn(geo, color, op, dur, fn) { const m = new THREE.Mesh(geo, M(color, op)); m.renderOrder = 4; scene.add(m); live.push({ m, t: 0, dur, op, fn }); return m; }
  function slash(x, z, ang, color = '#fff2c8', kind = 'slash', y = 1.0, scale = 1, flip = 1) {
    const m = spawn(arcs[kind], color, 0.85, 0.2, (m, p) => { m.rotation.y = ang + flip * (p - 0.5) * (kind === 'full' ? 4 : 0.7); m.scale.setScalar(scale * (0.9 + p * 0.15)); });
    m.position.set(x, y, z); m.rotation.y = ang;
  }
  function ring(x, z, r0, r1, dur, color = '#ffb060', y = 0.12) { const m = spawn(ringGeo, color, 0.9, dur, (m, p) => m.scale.setScalar(r0 + (r1 - r0) * p)); m.position.set(x, y, z); return m; }
  function flash(x, y, z, r, color, dur = 0.25) { const m = spawn(sphGeo, color, 0.8, dur, (m, p) => m.scale.setScalar(r * (0.3 + p * 0.9))); m.position.set(x, y, z); }
  function disc(x, z, r, color, dur = 0.4) { const m = spawn(discGeo, color, 0.6, dur, (m, p) => m.scale.setScalar(r * (0.6 + 0.4 * p))); m.position.set(x, 0.1, z); }

  // ---- telegraphs (ground indicators)
  const tele = [];
  const tgeo = {};
  function shapeGeo(s) {
    const key = JSON.stringify(s); if (tgeo[key]) return tgeo[key];
    let g1;
    if (s.t === 'circle') g1 = new THREE.CircleGeometry(s.r, 40);
    else if (s.t === 'cone') g1 = new THREE.CircleGeometry(s.r, 24, -Math.PI / 2 - s.a / 2, s.a);
    else { g1 = new THREE.PlaneGeometry(s.w, s.l); g1.translate(0, -s.l / 2, 0); }
    g1.rotateX(-Math.PI / 2); return tgeo[key] = g1;
  }
  // shape: {t:'circle',r} | {t:'cone',r,a} | {t:'rect',w,l}. Returns handle; fill grows 0..1 over dur.
  function telegraph(shape, x, z, ang, dur, color = '#ff3838', follow = null) {
    const geo = shapeGeo(shape);
    const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false })), f = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.42, depthWrite: false }));
    o.position.set(x, 0.09, z); f.position.set(x, 0.1, z); o.rotation.y = f.rotation.y = ang; o.renderOrder = 2; f.renderOrder = 3; scene.add(o, f);
    const h = { o, f, t: 0, dur, shape, follow, dead: false, set(x, z, a) { o.position.x = f.position.x = x; o.position.z = f.position.z = z; if (a != null) o.rotation.y = f.rotation.y = a; }, kill() { h.dead = true; } };
    tele.push(h); return h;
  }
  // ---- DOM numbers
  const nums = [], v3 = new THREE.Vector3();
  function project(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * innerWidth, (-v3.y * 0.5 + 0.5) * innerHeight, v3.z < 1]; }
  function number(x, y, z, text, cls = '') {
    let n = nums.find(n => n.t >= n.dur);
    if (!n) { if (nums.length > 26) return; n = { el: document.createElement('div') }; layer.appendChild(n.el); nums.push(n); }
    n.el.className = 'dmg ' + cls; n.el.textContent = text; n.x = x + (Math.random() - .5) * 0.6; n.y = y; n.z = z; n.t = 0; n.dur = 0.85; n.vx = (Math.random() - .5) * 40; n.el.style.display = 'block';
  }
  function update(dt) {
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) continue; life[i] -= dt;
      if (life[i] <= 0) { pos[i * 3 + 1] = -99; continue; }
      vel[i * 3 + 1] += grav[i] * dt; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (pos[i * 3 + 1] < 0.03 && grav[i] < 0) { pos[i * 3 + 1] = 0.03; vel[i * 3 + 1] *= -0.3; vel[i * 3] *= 0.6; vel[i * 3 + 2] *= 0.6; }
      const f = life[i] / max[i]; colr[i * 3] = base[i * 3] * f; colr[i * 3 + 1] = base[i * 3 + 1] * f; colr[i * 3 + 2] = base[i * 3 + 2] * f;
    }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    for (let i = live.length - 1; i >= 0; i--) { const l = live[i]; l.t += dt; const p = Math.min(1, l.t / l.dur); l.fn(l.m, p); l.m.material.opacity = l.op * (1 - p * p); if (p >= 1) { scene.remove(l.m); l.m.material.dispose(); live.splice(i, 1); } }
    for (let i = tele.length - 1; i >= 0; i--) {
      const h = tele[i]; h.t += dt; const p = Math.min(1, h.t / h.dur);
      if (h.follow) h.set(h.follow.x, h.follow.z, h.follow.ang);
      if (h.shape.t === 'rect') h.f.scale.set(1, 1, Math.max(0.001, p)); else h.f.scale.setScalar(Math.max(0.001, p));
      if (h.dead || (h.dur > 0 && p >= 1 && !h.hold)) { scene.remove(h.o, h.f); h.o.material.dispose(); h.f.material.dispose(); tele.splice(i, 1); }
    }
    for (const n of nums) { if (n.t >= n.dur) continue; n.t += dt; const p = n.t / n.dur; if (p >= 1) { n.el.style.display = 'none'; continue; } const [sx, sy, vis] = project(n.x, n.y + p * 1.1, n.z); n.el.style.transform = `translate(${sx + n.vx * p}px,${sy}px) translate(-50%,-50%) scale(${p < 0.15 ? 0.6 + p * 4 : 1.2 - p * 0.3})`; n.el.style.opacity = vis ? (p > 0.7 ? (1 - p) / 0.3 : 1) : 0; }
  }
  function clear() { for (const h of tele) h.dead = true; }
  return { burst, slash, ring, flash, disc, telegraph, number, update, project, clear };
}
