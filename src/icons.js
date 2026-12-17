// Pictures for the bag and the skills tab (T014, build 74). Every item already has a model: the thing itself, as it lies
// on the ground when a foe drops it (loot.js). Its picture is that model, drawn once when the game starts, from above and
// to one side, on a clear ground, and kept as an image. So the picture of a thing is always the thing, a new item gets a
// picture the moment it has a model, and nothing is downloaded. An item with no model yet keeps its old line drawing.
// A skill is shown by the thing most used in it (a hatchet for Woodcutting); Health, which has no thing, is a red heart.
import * as THREE from 'three';
import { ITEMS, SKILL_INFO } from './data.js';
import { lootModel, hasLoot } from './loot.js';

const SKILL_ITEM = { melee: 'w.sword', ranged: 'w.bow', magic: 'w.staff', woodcutting: 'hatchet', fishing: 'trout', mining: 'pickaxe', cooking: 'stew', weaponcraft: 'hammer', armorcraft: 'head.helm', crafting: 'saw', construction: 'logs', farming: 'wheat', alchemy: 'tonic' };
const HEART = '<svg class="ico" viewBox="0 0 24 24"><path fill="#d8342c" stroke="#3a0907" stroke-width="1.6" stroke-linejoin="round" d="M12 20.5s-7.6-4.7-7.6-10.6a4.3 4.3 0 0 1 7.6-2.7 4.3 4.3 0 0 1 7.6 2.7c0 5.9-7.6 10.6-7.6 10.6z"/><path fill="#ff9a8c" stroke="none" d="M7.2 8.6c.9-1.3 2.6-1.4 3.4-.5-1.2-.1-2.3.5-3 1.7z"/></svg>';

export function makeIcons(renderer) {
  const S = 128, rt = new THREE.WebGLRenderTarget(S, S), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  sc.add(new THREE.HemisphereLight('#ffffff', '#8a7c68', 1.6)); /* bright, so that dark things (iron, dark wood) still read on the dark slots */ const sun = new THREE.DirectionalLight('#fff2d8', 1.9); sun.position.set(-3, 6, 4); sc.add(sun); const rim = new THREE.DirectionalLight('#bcd0ff', 0.5); rim.position.set(4, 2, -5); sc.add(rim);
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const ctx = cv.getContext('2d'), buf = new Uint8Array(S * S * 4), img = ctx.createImageData(S, S), box = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3(), dir = new THREE.Vector3(0.5, 1.15, 0.75).normalize();
  const lut = new Uint8Array(256); for (let i = 0; i < 256; i++) lut[i] = Math.round(255 * Math.min(1, Math.pow(i / 255, 1 / 2.2) * 1.06)); // the picture is drawn in linear light; this brings it to what a screen shows
  const prevT = renderer.getRenderTarget(), prevC = new THREE.Color(), prevA = renderer.getClearAlpha(), tm = renderer.toneMapping; renderer.getClearColor(prevC);
  // one picture, taken whenever it is wanted: the renderer is put back as it was found
  const snap = id => { const pT = renderer.getRenderTarget(), pC = new THREE.Color(), pA = renderer.getClearAlpha(), tm0 = renderer.toneMapping; renderer.getClearColor(pC); renderer.toneMapping = THREE.NoToneMapping; try { return shot(id); } finally { renderer.toneMapping = tm0; renderer.setRenderTarget(pT); renderer.setClearColor(pC, pA); } };
  const made = {}, shot = id => { if (made[id]) return made[id]; if (!hasLoot(id)) return null;
    const m = lootModel(id, 1, {}); m.position.set(0, -3000, 0); sc.add(m); m.updateMatrixWorld(true); box.setFromObject(m); box.getSize(sz);
    // a long thin thing (a sword, a rod, a staff) lies corner to corner in its square, and is drawn stouter than it is, or it would be a hair
    { const longX = sz.x >= sz.z, long = Math.max(sz.x, sz.z), thin = Math.max(Math.min(sz.x, sz.z), sz.y, 1e-3), asp = long / thin; if (asp > 2.2) { const k = Math.min(3.4, Math.max(1, asp / 3.6)); m.scale.set(longX ? 1 : k, k, longX ? k : 1); m.rotation.y = longX ? 1.48 : -0.084; /* turned so that, from where the picture is taken, its length runs up the square from corner to corner */ m.updateMatrixWorld(true); box.setFromObject(m); } }
    box.getCenter(c); box.getSize(sz); if (!isFinite(sz.x + sz.y + sz.z + c.x + c.y + c.z)) { sc.remove(m); return null; } const cls = ITEMS[id].model && ITEMS[id].model.cls, fill = { dagger: 0.6, knives: 0.8, wand: 0.58, claws: 0.72, sword: 0.82, scimitar: 0.85, mace: 0.8, axe: 0.85, shortbow: 0.8 }[cls] || 1, r = Math.max(0.04, Math.max(Math.hypot(sz.x, sz.z) * 0.5, sz.y * 0.62)) * 0.94 / fill; /* a small weapon is drawn small in its square, so a dagger is not taken for a sword */
    cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r; cam.updateProjectionMatrix(); cam.position.copy(c).addScaledVector(dir, 20); cam.lookAt(c);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, S, S, buf); sc.remove(m);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const s = ((S - 1 - y) * S + x) * 4, d = (y * S + x) * 4; img.data[d] = lut[buf[s]]; img.data[d + 1] = lut[buf[s + 1]]; img.data[d + 2] = lut[buf[s + 2]]; img.data[d + 3] = buf[s + 3]; }
    // a pale rim round the thing, drawn into the picture, so that a thin or dark thing (a bow, a rod, a cord) stands out from the dark slot
    { const A = new Uint8Array(S * S), R = 5; for (let i = 0; i < S * S; i++) A[i] = img.data[i * 4 + 3] > 40 ? 1 : 0;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = (y * S + x) * 4; if (A[y * S + x]) continue; let near = 0;
        for (let v = -R; v <= R && !near; v++) for (let u = -R; u <= R; u++) { if (u * u + v * v > R * R) continue; const xx = x + u, yy = y + v; if (xx >= 0 && yy >= 0 && xx < S && yy < S && A[yy * S + xx]) { near = 1; break; } }
        if (near) { img.data[d] = 236; img.data[d + 1] = 220; img.data[d + 2] = 186; img.data[d + 3] = 150; } } }
    ctx.putImageData(img, 0, 0); return made[id] = `<img class="ico" alt="" draggable="false" src="${cv.toDataURL()}">`; };
  const none = [];
  try {
    renderer.toneMapping = THREE.NoToneMapping;
    // There are hundreds of items now (T015), so a picture is drawn the first time it is asked for, not all at the start.
    for (const id in ITEMS) { const it = ITEMS[id], line = it.i; if (!hasLoot(id)) { none.push(id); continue; }
      Object.defineProperty(it, 'i', { configurable: true, enumerable: true, get() { let p = null; try { p = snap(id); } catch (e) { console.warn('icon', id, e); } p = p || line; Object.defineProperty(it, 'i', { value: p, writable: true, configurable: true, enumerable: true }); return p; } }); }
    // the town cape's own model is cloth that only takes shape when worn; until it has one that lies still, it is shown as a cape of another colour
    if (none.includes('back.crest') && shot('back.cape')) { ITEMS['back.crest'].i = made['back.cape'].replace('class="ico"', 'class="ico" style="filter:hue-rotate(215deg) saturate(1.3) drop-shadow(0 1px 1px rgba(0,0,0,.6))"'); none.splice(none.indexOf('back.crest'), 1); }
    for (const k in SKILL_INFO) { const p = k === 'hp' ? HEART : SKILL_ITEM[k] && shot(SKILL_ITEM[k]); if (p) SKILL_INFO[k].i = p; }
  } catch (e) { console.warn('icons', e); }
  renderer.toneMapping = tm; renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA); /* the drawing surface is kept: pictures are still to be taken */
  if (none.length) console.info('no picture yet for', none.join(' '));
  return none;
}
