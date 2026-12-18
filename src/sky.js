// The sky and the weather: the turning of the day (an hour of play to a day), the sun and moon and stars, clouds and
// the shadows they throw, rain, thunder, snow, mist, and the four seasons. It owns the light the whole world is lit by.
import * as THREE from 'three';
import { landY, hillY } from './land.js';
import { windTick, wetness } from './wind.js';
import { LEAVES } from './stations.js';
import { weatherSound, sfx } from './audio.js';
import { AIR } from './atmos.js';

export const DAY = 3600, SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'], SEASON_DAYS = 2, MOON_DAYS = 8;
const col = h => new THREE.Color(h), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// what each kind of weather is made of
const KINDS = { clear: { cloud: 0.12 }, cloudy: { cloud: 0.55 }, overcast: { cloud: 1, fog: 0.15 }, rain: { cloud: 1, rain: 0.7, fog: 0.22 }, storm: { cloud: 1, rain: 1, storm: 1, fog: 0.3 }, snow: { cloud: 0.9, snow: 0.9, fog: 0.3 }, mist: { cloud: 0.45, fog: 1 } };
// how likely each is, season by season
const ODDS = [{ clear: 4, cloudy: 3, overcast: 1, rain: 3, storm: 1, mist: 2 }, { clear: 6, cloudy: 3, overcast: 1, rain: 1, storm: 2, mist: 0.5 }, { clear: 2, cloudy: 3, overcast: 3, rain: 3, storm: 1, mist: 3 }, { clear: 3, cloudy: 2, overcast: 3, snow: 4, mist: 2 }];
// the colour the land takes in each season, and what the leaves turn towards
const LAND = [col('#f6fff0'), col('#ffffff'), col('#ffe9b0'), col('#d6dde2')], LEAF = [[col('#8fc060'), 0.3], [col('#ffffff'), 0], [col('#c98a2e'), 0.72], [col('#7d7a70'), 0.62]], LEAF2 = col('#b8542a');

export function createSky({ scene, camera, world }) {
  const R = camera.far * 0.88, S = { clock: DAY * 0.375, w: { cloud: 0.12, rain: 0, snow: 0, fog: 0, storm: 0 }, kind: 'clear', next: 200, wind: 0.6, cover: 0, wet: 0, flash: 0 };
  // ---- the dome
  const U = { top: { value: col('#5b9fe0') }, hor: { value: col('#cfe2ee') }, sunC: { value: col('#fff1d6') }, sunD: { value: new THREE.Vector3(0, 1, 0) }, gradeP: { value: AIR.grade } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 18), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sunC; uniform vec3 sunD; varying vec3 vP; void main(){ vec3 d = normalize(vP); float h = clamp(d.y * 1.15 + 0.03, 0.0, 1.0); vec3 c = mix(hor, top, pow(h, 0.5)); float s = max(dot(d, sunD), 0.0); c += sunC * (pow(s, 90.0) * 0.5 + pow(s, 9.0) * 0.16); gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  dome.renderOrder = -20; dome.frustumCulled = false; scene.add(dome);
  // ---- stars: more of the faint ones, a few bright
  const SN = 900, sp = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) { const a = Math.random() * 6.283, y = Math.pow(Math.random(), 0.7) * 0.98 + 0.02, r = Math.sqrt(1 - y * y); sp.set([Math.cos(a) * r * R * 0.97, y * R * 0.97, Math.sin(a) * r * R * 0.97], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#e8eeff', size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.renderOrder = -19; stars.frustumCulled = false; scene.add(stars);
  // ---- the sun, with a halo, and the moon, which waxes and wanes
  const disc = (r, c, o = 1, add) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: c, transparent: o < 1 || !!add, opacity: o, fog: false, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.frustumCulled = false; return m; };
  const sun = new THREE.Group(); sun.add(disc(R * 0.034, '#fff6d8')); sun.add(disc(R * 0.075, '#ffd98a', 0.28, true)); sun.add(disc(R * 0.14, '#ffb060', 0.1, true)); sun.renderOrder = -18; scene.add(sun);
  const moon = new THREE.Group(), moonFace = disc(R * 0.028, '#e8ecf5'), moonDark = disc(R * 0.0285, '#0a0e1c'); moon.add(moonFace); for (const [x, y, r] of [[-0.3, 0.25, 0.22], [0.35, -0.1, 0.16], [-0.05, -0.45, 0.13], [0.1, 0.4, 0.1]]) { const c = disc(R * 0.028 * r, '#c9cfdc'); c.position.set(x * R * 0.028, y * R * 0.028, 0.01); moon.add(c); } moonDark.position.z = 0.05; moon.add(moonDark); moon.add(disc(R * 0.07, '#9fb4e8', 0.12, true)); scene.add(moon);
  sun.traverse(o => { o.renderOrder = -18; }); moon.traverse(o => { o.renderOrder = -18; }); moonDark.renderOrder = -17;
  // ---- clouds in the sky: each a heap of soft lumps, drifting on the wind
  const CN = 22, clouds = [], cmat = new THREE.MeshLambertMaterial({ color: '#ffffff', fog: false, flatShading: true }); // lit by the sun, so they have a bright side and a shaded one
  for (let i = 0; i < CN; i++) { const g = new THREE.Group(), n = 4 + (i % 4); for (let k = 0; k < n; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + 9 * Math.sin(i * 3 + k * 2), 1), cmat); m.position.set((k - n / 2) * 15 + 5 * Math.sin(k * 5 + i), 4 * Math.sin(k * 3 + i), 8 * Math.cos(k * 2 + i * 1.7)); m.scale.set(1.5, 0.55, 1); g.add(m); } g.userData = { a: i / CN * 6.283 + Math.sin(i * 7) * 0.2, r: 150 + (i * 53 % 190), y: 62 + (i * 29 % 46), s: 0.8 + (i % 3) * 0.3 }; g.traverse(o => { o.frustumCulled = false; o.renderOrder = -16; }); scene.add(g); clouds.push(g); }
  // ---- the shadows of clouds, passing over the ground: a sheet of soft dark patches laid on the land, moving with the wind
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; { const g = cv.getContext('2d'); for (let i = 0; i < 15; i++) { const x = (Math.sin(i * 12.9) * 0.5 + 0.5) * 256, y = (Math.sin(i * 78.2 + 1) * 0.5 + 0.5) * 256, r = 13 + 15 * (Math.sin(i * 3.3) * 0.5 + 0.5); for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } } }
  const stex = new THREE.CanvasTexture(cv); stex.wrapS = stex.wrapT = THREE.RepeatWrapping; const SH = 180, shade = new THREE.Mesh(new THREE.PlaneGeometry(SH, SH, 36, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: stex, transparent: true, opacity: 0, depthWrite: false, color: '#0a1020', vertexColors: true })); shade.renderOrder = 2; shade.frustumCulled = false; scene.add(shade); let shadeAt = null;
  { const p = shade.geometry.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { c[i * 4] = c[i * 4 + 1] = c[i * 4 + 2] = 1; c[i * 4 + 3] = 1 - ss(0.62, 0.97, Math.hypot(p.getX(i), p.getZ(i)) / (SH / 2)); } shade.geometry.setAttribute('color', new THREE.BufferAttribute(c, 4)); } // the shadows thin out to nothing towards the rim of the sheet, so it has no edge to be seen
  // ---- rain: slanting streaks. Snow: drifting flakes. Both fall in a box that goes where the hero goes.
  const RN = 900, BOX = 24, TOPY = 16, rp = new Float32Array(RN * 6), rs = new Float32Array(RN * 4); for (let i = 0; i < RN; i++) rs.set([Math.random() * 2 * BOX - BOX, Math.random() * TOPY, Math.random() * 2 * BOX - BOX, 0.7 + Math.random() * 0.6], i * 4);
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#cfe0f0', transparent: true, opacity: 0.5, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  const FN = 800, fp = new Float32Array(FN * 3), fs = new Float32Array(FN * 4); for (let i = 0; i < FN; i++) fs.set([Math.random() * 2 * BOX - BOX, Math.random() * TOPY, Math.random() * 2 * BOX - BOX, Math.random() * 6.283], i * 4);
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); const snow = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.16, transparent: true, opacity: 0.9, depthWrite: false })); snow.frustumCulled = false; snow.visible = false; scene.add(snow);
  // ---- lightning: a forked line down the sky, for an instant
  const bolt = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3)), new THREE.LineBasicMaterial({ color: '#f4f8ff', fog: false })); bolt.frustumCulled = false; bolt.visible = false; scene.add(bolt); let boltT = 0, strikeIn = 6;
  // ---- things that glow: brighter by night (windows, lamps), found once the village is built
  let glow = null; const findGlow = () => { glow = []; const seen = new Set(); scene.traverse(o => { const m = o.material; if (o.isMesh && m && m.emissive && !seen.has(m) && m.emissive.r + m.emissive.g + m.emissive.b > 0.12 && m.emissive.r > m.emissive.b) { seen.add(m); glow.push(m); } }); };
  const dial = document.getElementById('sky'), tmp = new THREE.Color(), tmp2 = new THREE.Color(), sunDir = new THREE.Vector3(), key = new THREE.Vector3(), mDir = new THREE.Vector3();
  const cTopD = col('#4f96de'), cTopN = col('#060917'), cTopS = col('#3d4f96'), cHorD = col('#c6ddef'), cHorN = col('#121830'), cHorS = col('#f0a060'), cGrey = col('#8f98a2'), cSunD = col('#ffeacb'), cSunS = col('#ffb070'), cMoon = col('#8fa6e0'), hD = col('#dfeeff'), hN = col('#7088c8'), gD = col('#7d8a5a'), gN = col('#343a4c'), white = col('#ffffff');
  let tintT = 0, dialT = 0, landC = new THREE.Color(1, 1, 1);
  // The weather is off for now (T064, the owner's word, to spare the phone): the sky stays clear, with no rain, snow, storm,
  // mist or dawn mist. The day still turns and the seasons still colour the land. Set WEATHER to true to bring it back.
  const WEATHER = false;
  const pickWeather = () => { if (!WEATHER) return 'clear'; const o = ODDS[sky.season], keys = Object.keys(o); let t = Math.random() * keys.reduce((a, k) => a + o[k], 0); for (const k of keys) if ((t -= o[k]) <= 0) return k; return 'clear'; };
  const sky = {
    get clock() { return S.clock; }, set clock(v) { S.clock = v; tintT = 0; },
    get day() { return Math.floor(S.clock / DAY); }, get hour() { return (S.clock % DAY) / DAY * 24; }, get season() { return Math.floor(sky.day / SEASON_DAYS) % 4; }, get kind() { return S.kind; }, state: S, shade,
    label() { const h = Math.floor(sky.hour), m = Math.floor((sky.hour % 1) * 60); return `Day ${sky.day + 1}, ${SEASONS[sky.season]}, ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}, ${S.kind}`; },
    set(kind, now) { if (!WEATHER) kind = 'clear'; S.kind = kind; S.next = 300 + Math.random() * 300; if (now) Object.assign(S.w, { cloud: 0, rain: 0, snow: 0, fog: 0, storm: 0 }, KINDS[kind]); }, // debug, and what sleep uses
    sleep() { S.clock = (Math.floor(S.clock / DAY) + 1) * DAY + DAY * 0.27; sky.set(pickWeather(), true); tintT = 0; }, // to the next morning
    update(dt, fx, fy, fz) {
      S.clock += dt; if (!WEATHER && S.kind !== 'clear') sky.set('clear', true); /* (a save made in the rain wakes to a clear sky) */ if ((S.next -= dt) <= 0) sky.set(pickWeather());
      const W = S.w, K = KINDS[S.kind]; for (const k in W) W[k] += ((K[k] || 0) - W[k]) * Math.min(1, dt / 22); S.wind = 0.6 + 0.9 * W.storm + 0.3 * W.rain + 0.25 * Math.sin(S.clock * 0.01); windTick(dt, (S.wind - 0.3) / 1.5); wetness(S.wet);
      const f = (S.clock % DAY) / DAY, a = (f - 0.25) * 6.2832, e = Math.sin(a), dayK = ss(-0.14, 0.24, e), dusk = Math.max(0, 1 - Math.abs(e) / 0.32) * ss(-0.3, -0.05, e);
      sunDir.set(Math.cos(a) * 0.86, e, 0.36).normalize();
      // the sky's colours, greyed by cloud
      const grey = tmp2.copy(cGrey).multiplyScalar(0.18 + 0.82 * dayK), top = U.top.value.copy(cTopN).lerp(cTopD, dayK).lerp(cTopS, dusk * 0.6).lerp(grey, W.cloud * 0.78), hor = U.hor.value.copy(cHorN).lerp(cHorD, dayK).lerp(cHorS, dusk * (1 - 0.7 * W.cloud)).lerp(grey, W.cloud * 0.7);
      if (S.flash > 0) { S.flash = Math.max(0, S.flash - dt * 5); top.lerp(white, S.flash * 0.5); hor.lerp(white, S.flash * 0.6); }
      U.sunD.value.copy(e > -0.1 ? sunDir : tmp.set(0, 0, 0) && sunDir.clone().negate()); U.sunC.value.copy(e > -0.1 ? cSunD : cMoon).lerp(cSunS, dusk).multiplyScalar((e > -0.1 ? 1 : 0.35) * (1 - 0.85 * W.cloud));
      scene.background.copy(hor); scene.fog.color.copy(hor); const dawnMist = WEATHER ? Math.max(0, 1 - Math.abs(f - 0.26) / 0.07) * 0.5 : 0;
      // the haze (atmos.js): thin and blue on a clear day, so the far hills and the castle show as paler and paler shapes;
      // thick and close in mist, rain and snow. It lies thickest at the hero's own level and thins going up.
      const thick = Math.max(W.fog, dawnMist * (1 - W.rain)), wet = Math.max(W.rain, W.snow);
      scene.fog.density = 0.0046 + 0.034 * thick + 0.007 * W.rain + 0.009 * W.snow + 0.0025 * W.cloud + 0.002 * (1 - dayK);
      AIR.start.x = 20 * (1 - 0.75 * Math.max(thick, wet * 0.6));
      AIR.shape.x = fy - 2; AIR.shape.y = 46 - 24 * W.fog; AIR.shape.z = 0.86 + 0.1 * Math.max(thick, wet, W.cloud * 0.6, 1 - dayK);
      { const sd = e > -0.1 ? sunDir : mDir.copy(sunDir).negate(), g = (e > -0.1 ? 0.3 + 1.1 * dusk : 0.1) * (1 - 0.85 * W.cloud) * (1 - thick * 0.5), sc = e > -0.1 ? tmp2.copy(cSunD).lerp(cSunS, Math.min(1, dusk * 1.3)) : tmp2.copy(cMoon);
        AIR.sunDir.x = sd.x; AIR.sunDir.y = sd.y; AIR.sunDir.z = sd.z; AIR.sunCol.x = sc.r * g; AIR.sunCol.y = sc.g * g; AIR.sunCol.z = sc.b * g; }
      AIR.lamps = ss(0.35, 0.9, 1 - dayK) * (1 - 0.85 * thick) * (1 - 0.5 * wet);
      // the grade: warm and a little richer by day, neutral under heavy cloud, cooler by night
      AIR.grade.x = (0.25 + 0.75 * dayK + 0.5 * dusk) * (1 - 0.55 * W.cloud); AIR.grade.y = (0.04 + 0.1 * dayK) * (1 - 0.6 * W.cloud);
      dome.position.copy(camera.position); stars.position.copy(camera.position); stars.material.opacity = (1 - dayK) * (1 - 0.85 * W.cloud); stars.rotation.y = f * 6.2832 * 0.2;
      sun.position.copy(camera.position).addScaledVector(sunDir, R * 0.93); sun.lookAt(camera.position); sun.visible = e > -0.12; sun.children.forEach((m, i) => { m.material.opacity = [1, 0.28, 0.1][i] * (1 - 0.92 * W.cloud); m.material.transparent = true; if (!i) m.material.color.copy(cSunD).lerp(cSunS, dusk); });
      moon.position.copy(camera.position).addScaledVector(sunDir, -R * 0.93); moon.lookAt(camera.position); moon.visible = e < 0.12; const ph = (S.clock / DAY / MOON_DAYS) % 1; moonDark.position.x = (ph < 0.5 ? ph * 4 - 0 : (ph - 0.5) * 4 - 2) * R * 0.0285 * (ph < 0.5 ? 1 : 1); moonDark.material.color.copy(top); moon.children.forEach(m => { if (m !== moonDark) { m.material.transparent = true; m.material.opacity = (m.material.blending === THREE.AdditiveBlending ? 0.12 : 1) * (1 - dayK * 0.6) * (1 - 0.9 * W.cloud); } });
      // the light on the world: the sun by day, the moon by night, dimmed by cloud; lightning whitens everything for an instant
      const up = e > 0.03, moonLit = 0.55 + 0.45 * Math.sin(ph * Math.PI); key.copy(up ? sunDir : sunDir.clone().negate()); key.y = Math.max(0.5, key.y); key.normalize();
      const L = world.moon, H = world.hemi; L.position.set(fx + key.x * 24, fy + key.y * 24, fz + key.z * 24); L.target.position.set(fx, fy, fz);
      L.color.copy(up ? cSunD : cMoon).lerp(cSunS, up ? dusk : 0); L.intensity = (up ? 2.5 * ss(0.0, 0.26, e) * (1 - 0.62 * W.cloud) + 0.7 : 1.25 * ss(0.0, 0.2, -e) * moonLit * (1 - 0.45 * W.cloud) + 0.7) + S.flash * 4; // never less than a twilight glimmer
      H.color.copy(hN).lerp(hD, dayK).lerp(cGrey, W.cloud * 0.35); H.groundColor.copy(gN).lerp(gD, dayK); H.intensity = (1.75 + 0.8 * dayK) * (1 - 0.2 * W.cloud) + S.flash * 3; // nights are blue and dim, but you can see to fight
      // clouds, and their shadows on the land
      const cc = tmp.copy(white).multiplyScalar(0.3 + 0.7 * dayK).lerp(cHorS, dusk * 0.35).lerp(tmp2.set('#5a626c').multiplyScalar(0.35 + 0.65 * dayK), Math.max(W.rain, W.snow * 0.5)); cmat.color.copy(cc);
      clouds.forEach((g, i) => { const u = g.userData; u.a += dt * 0.0016 * S.wind * (1 + (i % 3) * 0.3); g.position.set(camera.position.x + Math.cos(u.a) * u.r, u.y + fy * 0.4, camera.position.z + Math.sin(u.a) * u.r); g.rotation.y = -u.a; const show = ss(i / CN - 0.12, i / CN + 0.1, W.cloud * 1.1); g.visible = show > 0.02; g.scale.setScalar(u.s * (0.6 + 0.4 * show) * (1 + 0.6 * W.cloud)); });
      cmat.emissive.copy(cc).multiplyScalar(0.32);
      shade.material.opacity = 0.5 * dayK * Math.min(1, W.cloud * 2.4) * (1 - 0.7 * ss(0.75, 1, W.cloud)); shade.visible = shade.material.opacity > 0.01;
      if (shade.visible) { const sx = Math.round(fx / 4) * 4, sz = Math.round(fz / 4) * 4, p = shade.geometry.attributes.position; if (shadeAt !== sx + ',' + sz) { shadeAt = sx + ',' + sz; shade.position.set(sx, 0, sz); for (let i = 0; i < p.count; i++) p.setY(i, hillY(sx + p.getX(i), sz + p.getZ(i)) + 0.09); p.needsUpdate = true; } stex.offset.set(sx / SH + S.clock * 0.004 * S.wind, -sz / SH + S.clock * 0.0017); }
      // rain below, snow above the snowline (and in a snowfall)
      const high = ss(8, 13, fy), rainAmt = W.rain * (1 - high), snowAmt = Math.min(1, W.snow + W.rain * high);
      rain.visible = rainAmt > 0.02; if (rain.visible) { const slant = 0.12 + 0.2 * S.wind, n = Math.floor(RN * rainAmt); for (let i = 0; i < n; i++) { let y = rs[i * 4 + 1] - dt * 26 * rs[i * 4 + 3]; if (y < 0) { y += TOPY; rs[i * 4] = Math.random() * 2 * BOX - BOX; rs[i * 4 + 2] = Math.random() * 2 * BOX - BOX; } rs[i * 4 + 1] = y; const x = fx + rs[i * 4] + y * slant, z = fz + rs[i * 4 + 2]; rp.set([x, fy + y, z, x + slant * 0.9, fy + y + 0.9, z], i * 6); } rg.setDrawRange(0, n * 2); rg.attributes.position.needsUpdate = true; rain.material.opacity = 0.25 + 0.35 * rainAmt; }
      snow.visible = snowAmt > 0.02; if (snow.visible) { const n = Math.floor(FN * snowAmt); for (let i = 0; i < n; i++) { let y = fs[i * 4 + 1] - dt * 1.9; if (y < 0) { y += TOPY; fs[i * 4] = Math.random() * 2 * BOX - BOX; fs[i * 4 + 2] = Math.random() * 2 * BOX - BOX; } fs[i * 4 + 1] = y; fs[i * 4] += dt * 0.5 * S.wind; if (fs[i * 4] > BOX) fs[i * 4] -= 2 * BOX; fp.set([fx + fs[i * 4] + 0.5 * Math.sin(S.clock * 1.3 + fs[i * 4 + 3]), fy + y, fz + fs[i * 4 + 2] + 0.5 * Math.cos(S.clock * 1.1 + fs[i * 4 + 3])], i * 3); } fg.setDrawRange(0, n); fg.attributes.position.needsUpdate = true; }
      weatherSound(rainAmt, S.wind * (0.15 + 0.5 * Math.max(W.storm, W.snow)));
      // lightning
      if (W.storm > 0.5 && dt > 0) { if ((strikeIn -= dt) <= 0) { strikeIn = 5 + Math.random() * 14; S.flash = 1; boltT = 0.16; const ba = Math.random() * 6.283, bd = 70 + Math.random() * 110, p = bolt.geometry.attributes.position; let x = fx + Math.cos(ba) * bd, z = fz + Math.sin(ba) * bd; for (let i = 0; i < 16; i++) { p.setXYZ(i, x, fy + 95 - i * 6.3, z); x += (Math.random() - 0.5) * 9; z += (Math.random() - 0.5) * 9; } p.needsUpdate = true; setTimeout(() => sfx('thunder'), 300 + bd * 12); setTimeout(() => { if (S.w.storm > 0.3) S.flash = 0.7; }, 120); } }
      bolt.visible = (boltT -= dt) > 0;
      // the seasons on the land and in the leaves; snow lying; ground wet with rain. Done once a second.
      S.wet += ((rainAmt > 0.1 ? 1 : 0) - S.wet) * Math.min(1, dt / 30); const winter = sky.season === 3; S.cover = Math.max(winter ? 0.16 : 0, Math.min(1, S.cover + dt * (snowAmt > 0.1 ? 0.012 * snowAmt : winter ? -0.002 : -0.01)));
      if ((tintT -= dt) <= 0) { tintT = 1; const si = sky.season, sn = (si + 1) % 4, bl = ss(0.7, 1, (S.clock / DAY / SEASON_DAYS) % 1); landC.copy(LAND[si]).lerp(LAND[sn], bl).multiplyScalar(1 - 0.16 * S.wet);
        for (const o of scene.children) { const ud = o.userData; if (!ud.land && !ud.grass) continue; if (ud.grass && !ud.own) { o.material = o.material.clone(); ud.own = 1; ud.base = o.material.color.clone(); } const m = o.material; if (ud.grass) m.color.copy(ud.base).multiply(landC); else m.color.copy(landC); m.emissive.setScalar(0.42 * S.cover * (ud.grass ? 0.8 : 1)); }
        for (let i = 0; i < LEAVES.length; i++) { const lf = LEAVES[i]; if (lf.ever) { lf.m.color.copy(lf.base); } else { const [c0, k0] = LEAF[si], [c1, k1] = LEAF[sn]; lf.m.color.copy(lf.base).lerp(si === 2 && i % 2 ? LEAF2 : c0, lf.red && si === 2 ? 0 : k0); if (bl > 0) lf.m.color.lerp(tmp.copy(lf.base).lerp(sn === 2 && i % 2 ? LEAF2 : c1, lf.red && sn === 2 ? 0 : k1), bl); } lf.m.emissive.setScalar(0.3 * S.cover); }
        if (!glow && scene.children.length > 60) findGlow(); if (glow) for (const m of glow) m.emissiveIntensity = 0.45 + 2.3 * (1 - dayK); }
      if (dial && (dialT -= dt) <= 0) { dialT = 2; const ang = up ? (f - 0.25) * 2 * Math.PI : ((f + 0.25) % 1 - 0.5) * 2 * Math.PI + Math.PI; dial.style.background = `linear-gradient(#${top.getHexString(THREE.SRGBColorSpace)},#${hor.getHexString(THREE.SRGBColorSpace)})`; const mk = dial.firstChild; mk.style.transform = `translate(${-Math.cos(up ? (f - 0.25) * 2 * Math.PI : (f < 0.25 ? f + 0.25 : f - 0.75) * 2 * Math.PI) * 9}px,${-Math.sin(up ? (f - 0.25) * 2 * Math.PI : (f < 0.25 ? f + 0.25 : f - 0.75) * 2 * Math.PI) * 8 + 4}px)`; mk.className = up ? 'sun' : 'moon'; dial.dataset.w = W.rain > 0.3 ? 'rain' : W.snow > 0.3 ? 'snow' : W.fog > 0.5 ? 'mist' : W.cloud > 0.5 ? 'cloud' : ''; dial.title = dial.ariaLabel = sky.label(); }
    },
  };
  return sky;
}
