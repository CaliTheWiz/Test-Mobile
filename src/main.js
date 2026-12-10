// Boot, render loop, camera, menus (title, saves, creator, settings, pause) and persistence.
import * as THREE from 'three';
import { buildWorld, LANTERN } from './world.js';
import { createFx } from './fx.js';
import { createInput } from './input.js';
import { createGame } from './game.js';
import { buildHumanoid, disposeHumanoid, animate, setWeapon } from './character.js';
import { loadSettings, saveSettings, loadSlots, writeSlot, deleteSlot, lastSlot, newSave, defaultApp, defaultGear } from './save.js';
import { initAudio, unlockAudio, applyVolume, sfx, suspendAudio } from './audio.js';
import { SKIN, HAIRC, DYES, HAIR, FACE, SLOTS, SLOT_NAME, GEAR, STAT_NAME, PATHS, SKILLS, SKILL_INFO, levelFor, xpFor, combatLevel, gearStats, KIT } from './data.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = loadSettings(); initAudio(S);
const touch = navigator.maxTouchPoints > 0;
let mode = 'loading', slot = -1, quality = 'medium', portraitOk = false;

const canvas = $('#c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !touch || devicePixelRatio < 2.5, powerPreference: 'high-performance' }); }
catch (e) { $('#loadtxt').textContent = 'This device could not start 3D graphics (WebGL). Try another browser.'; throw e; }
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.45; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.5, 140);
$('#loadbar').style.width = '35%';
const world = buildWorld(scene);
$('#loadbar').style.width = '80%';
const fx = createFx(scene, camera, $('#world'));
const input = createInput(S);
const previewLight = new THREE.PointLight('#ffe6c4', 0, 10, 1.4); scene.add(previewLight);
const heroLight = new THREE.PointLight('#ffe9cf', 0, 9, 1.3); scene.add(heroLight);

// ---------- ui helpers
const ui = {
  toast(t) { const d = document.createElement('div'); d.className = 'tst'; d.textContent = t; const box = $('#toast'); box.appendChild(d); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => d.remove(), 3000); },
  banner(t, p) { const b = $('#banner'); $('#banT').textContent = t; $('#banP').textContent = p || ''; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); },
  xpDrop(skill, n) { const i = SKILL_INFO[skill], d = document.createElement('div'); d.className = 'xp'; d.innerHTML = `<b style="background:${i.c}">${i.l}</b>+${n} ${i.name}`; const box = $('#xpd'); box.appendChild(d); while (box.children.length > 5) box.firstChild.remove(); setTimeout(() => d.remove(), 1600); },
  persist() { if (game.save && slot >= 0) { game.save.saved = Date.now(); writeSlot(slot, game.save); } },
  died() { if (mode !== 'play') return; setMode('dead'); const d = $('#died'); d.classList.add('on'); requestAnimationFrame(() => d.classList.add('show')); },
};
const game = createGame({ scene, camera, world, fx, input, S, ui });

function show(id, on = true) { $('#' + id).classList.toggle('on', on); }
function setMode(m) {
  mode = m;
  for (const id of ['title', 'saves', 'creator']) show(id, m === id);
  $('#hud').classList.toggle('on', m === 'play' || m === 'pause' || m === 'dead');
  show('pause', m === 'pause'); if (m !== 'dead') { show('died', false); $('#died').classList.remove('show'); }
  input.enabled = m === 'play'; if (m !== 'play') input.reset();
  previewLight.intensity = m === 'creator' ? 9 : 0; if (m === 'title' || m === 'saves' || m === 'creator') heroLight.intensity = 0;
  if (m !== 'creator' && preview) { disposeHumanoid(preview); preview = null; }
  checkRotate();
}
function checkRotate() { const need = touch && innerHeight > innerWidth * 1.05 && !portraitOk && ['play', 'pause', 'creator'].includes(mode); show('rotate', need); if (need && mode === 'play') pause(); }
let cfYes = null;
function confirmBox(title, text, yes, label = 'Confirm') { $('#cfT').textContent = title; $('#cfP').textContent = text; $('#cfY').textContent = label; cfYes = yes; show('confirm'); }
const fmtTime = s => { const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`; };

// ---------- quality
function applyQuality() {
  quality = S.quality === 'auto' ? (autoQ || (touch ? 'medium' : 'high')) : S.quality;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1));
  world.moon.castShadow = quality !== 'low'; const ms = quality === 'high' ? 2048 : 1024; if (world.moon.shadow.mapSize.x !== ms) { world.moon.shadow.mapSize.set(ms, ms); if (world.moon.shadow.map) { world.moon.shadow.map.dispose(); world.moon.shadow.map = null; } }
  world.setQuality(quality); resize();
}
let autoQ = null;
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w >= h ? 34 : Math.min(62, 34 / (w / h) * 0.72); camera.updateProjectionMatrix(); input.layout(); checkRotate(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));

// ---------- title / saves
function openTitle() { game.stop(); slot = -1; setMode('title'); $('#btnContinue').style.display = lastSlot() >= 0 ? '' : 'none'; }
function openSaves() {
  setMode('saves'); const slots = loadSlots();
  $('#slotList').innerHTML = slots.map((s, i) => {
    if (!s) return `<button class="slot empty" data-slot="${i}"><span class="plus">+</span><span>New game</span></button>`;
    const lv = {}; for (const k of SKILLS) lv[k] = levelFor(s.xp[k]);
    return `<div class="slot" data-slot="${i}" role="button" tabindex="0"><span class="k">Slot ${i + 1}</span><h3>${esc(s.name)}</h3><p>Combat level ${combatLevel(lv)} · ${PATHS[s.path].n}</p><p>${fmtTime(s.played)} played · ${s.embers.toLocaleString()} currency</p><p>${s.bossDown ? 'Boss defeated' : 'Boss alive'}${s.deaths ? ` · ${s.deaths} death${s.deaths > 1 ? 's' : ''}` : ''}</p><button class="del" data-del="${i}" aria-label="Delete save">✕</button></div>`;
  }).join('');
}
function loadGame(i) { const s = loadSlots()[i]; if (!s) return; slot = i; game.start(s); setMode('play'); writeSlot(i, s); ui.banner('Area 1', 'Rest at the checkpoint to save'); goFull(); }
function goFull() { if (!touch) return; try { const d = document.documentElement; if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => { }); } catch (e) { } }

// ---------- character creator
let preview = null, cr = null, prevAng = 0.35, ctab = 'body';
function openCreator(i) {
  slot = i; cr = { app: defaultApp(), path: 'sword', gear: defaultGear('sword') }; ctab = 'body'; prevAng = 0.35; $('#cname').value = '';
  setMode('creator'); rebuildPreview(); renderCreator();
}
function rebuildPreview() { if (preview) disposeHumanoid(preview); preview = buildHumanoid({ kind: 'human', app: cr.app, gear: cr.gear, weapon: cr.path }); preview.root.scale.setScalar(0.94); preview.root.position.set(2.6, 0, 13.4); scene.add(preview.root); }
function statText(s) { return s ? Object.entries(s).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${STAT_NAME[k].replace(' %', '%')}`).join(', ') : 'No bonus'; }
function renderCreator() {
  $$('#ctabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === ctab));
  const a = cr.app, sw = (key, arr) => `<div class="swatches">${arr.map((c, i) => `<button class="sw ${a[key] === i ? 'on' : ''}" style="background:${c}" data-set="${key}" data-v="${i}" aria-label="${key} ${i + 1}"></button>`).join('')}</div>`;
  const pick = (key, name, sub = '') => `<div class="pick"><button class="arr" data-cyc="${key}" data-d="-1" aria-label="Previous">‹</button><div class="val">${name}${sub ? `<small>${sub}</small>` : ''}</div><button class="arr" data-cyc="${key}" data-d="1" aria-label="Next">›</button></div>`;
  let h = '';
  if (ctab === 'body') h = `
    <div class="row"><span class="lab">Race</span><div class="chips"><button class="chip on">Human</button><button class="chip" disabled>Elf</button><button class="chip" disabled>Dwarf</button><button class="chip" disabled>Orc</button></div></div>
    <div class="row"><span class="lab">Body</span><div class="chips"><button class="chip ${a.sex === 'm' ? 'on' : ''}" data-sex="m">Male</button><button class="chip ${a.sex === 'f' ? 'on' : ''}" data-sex="f">Female</button></div></div>
    <div class="row"><span class="lab">Skin</span>${sw('skin', SKIN)}</div>
    <div class="row"><span class="lab">Hair</span>${pick('hair', HAIR[a.hair])}</div>
    <div class="row"><span class="lab">Hair colour</span>${sw('hairc', HAIRC)}</div>
    <div class="row"><span class="lab">Face</span>${pick('face', FACE[a.face])}</div>
    <div class="row"><span class="lab">Cloth dye</span>${sw('dye', DYES)}</div>
    <div class="row"><span class="lab">Trim</span>${sw('trim', DYES)}</div>
    <p class="note">Other races are not in this build yet.</p>`;
  else if (ctab === 'gear') { const g = gearStats(cr.gear); h = SLOTS.map(s => { const it = GEAR[s][cr.gear[s]]; return `<div class="row"><span class="lab">${SLOT_NAME[s]}</span>${pick('g:' + s, esc(it.n), statText(it.s))}</div>`; }).join('') + `<p class="note">Total: ${statText(Object.fromEntries(Object.entries(g).filter(([, v]) => v)))}</p>`; }
  else h = Object.entries(PATHS).map(([k, p]) => `<button class="pathcard ${cr.path === k ? 'on' : ''}" data-path="${k}"><b>${p.n}</b> · ${p.w}<p>${p.d}</p><p>${KIT[k].a.map(x => x.n).join(' · ')}</p></button>`).join('') + `<p class="note">This sets your starting weapon and outfit. You carry all three weapons and can swap in a fight.</p>`;
  $('#cbody').innerHTML = h;
}
$('#cbody').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.disabled) return; const a = cr.app; sfx('ui');
  if (t.dataset.sex) a.sex = t.dataset.sex;
  else if (t.dataset.set) a[t.dataset.set] = +t.dataset.v;
  else if (t.dataset.cyc) { const k = t.dataset.cyc, d = +t.dataset.d; if (k === 'hair') a.hair = (a.hair + d + HAIR.length) % HAIR.length; else if (k === 'face') a.face = (a.face + d + FACE.length) % FACE.length; else { const s = k.slice(2), n = GEAR[s].length; cr.gear[s] = (cr.gear[s] + d + n) % n; } }
  else if (t.dataset.path) { cr.path = t.dataset.path; cr.gear = defaultGear(cr.path); }
  else return;
  const sc = $('#cbody').scrollTop; rebuildPreview(); renderCreator(); $('#cbody').scrollTop = sc;
});
$('#ctabs').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; ctab = t.dataset.tab; sfx('ui'); renderCreator(); $('#cbody').scrollTop = 0; });
let drag = null;
canvas.addEventListener('pointerdown', e => { if (mode === 'creator') drag = { x: e.clientX, a: prevAng }; });
addEventListener('pointermove', e => { if (drag) prevAng = drag.a + (e.clientX - drag.x) * 0.012; });
addEventListener('pointerup', () => drag = null); addEventListener('pointercancel', () => drag = null);

// ---------- settings
function settingsHTML() {
  const sl = (k, label, min, max, step) => `<div class="row"><label for="s_${k}">${label}</label><input type="range" id="s_${k}" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${S[k]}"><span class="num">${Math.round(S[k] * 100)}</span></div>`;
  const ch = (k, label, opts) => `<div class="row"><span class="lab">${label}</span><div class="chips">${opts.map(([v, n]) => `<button class="chip ${String(S[k]) === String(v) ? 'on' : ''}" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div></div>`;
  const tg = (k, label) => ch(k, label, [[true, 'On'], [false, 'Off']]);
  return `<h3>Sound</h3>${sl('master', 'Master', 0, 1, 0.05)}${sl('music', 'Music', 0, 1, 0.05)}${sl('sfx', 'Effects', 0, 1, 0.05)}
  <h3>Controls</h3>${ch('joystick', 'Joystick', [['float', 'Floating'], ['fixed', 'Fixed']])}${sl('ctrl', 'Button size', 0.75, 1.3, 0.05)}${tg('lefty', 'Left-handed')}${tg('aim', 'Aim assist')}${tg('vibrate', 'Vibration')}
  <h3>Camera and display</h3>${sl('zoom', 'Camera zoom', 0.75, 1.3, 0.05)}${tg('shake', 'Screen shake')}${tg('nums', 'Damage numbers')}${tg('bars', 'Health bars')}
  <h3>Graphics</h3>${ch('quality', 'Quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']])}${tg('fps', 'Show FPS')}
  ${document.documentElement.requestFullscreen ? `<div class="row"><span class="lab">Screen</span><div class="chips"><button class="chip" data-full="1">Toggle fullscreen</button></div></div>` : ''}
  <p class="note">On iPhone, add the game to your home screen to play without browser bars.</p>`;
}
function bindSettings(root) {
  root.innerHTML = settingsHTML();
  root.oninput = e => { const k = e.target.dataset.k; if (!k) return; S[k] = +e.target.value; e.target.nextElementSibling.textContent = Math.round(S[k] * 100); applySettings(); };
  root.onclick = e => {
    const t = e.target.closest('button'); if (!t) return; sfx('ui');
    if (t.dataset.full) { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); } catch (x) { } return; }
    const k = t.dataset.k; if (!k) return; let v = t.dataset.v; S[k] = v === 'true' ? true : v === 'false' ? false : v; if (k === 'quality') autoQ = null;
    for (const b of t.parentElement.children) b.classList.toggle('on', b === t); applySettings();
  };
}
function applySettings() { saveSettings(S); applyVolume(); applyQuality(); $('#fps').style.display = S.fps ? 'block' : 'none'; }

// ---------- pause
let ptab = 'char';
function pause() { if (mode !== 'play') return; setMode('pause'); renderPause(); sfx('ui'); }
function resume() { if (mode !== 'pause') return; setMode('play'); sfx('uiBack'); }
function renderPause() {
  $$('#pause [data-ptab]').forEach(b => b.classList.toggle('on', b.dataset.ptab === ptab));
  const b = $('#pbody'), s = game.save; b.onclick = b.oninput = null; b.classList.toggle('set', ptab === 'settings');
  if (ptab === 'settings') return bindSettings(b);
  const L = game.levels();
  if (ptab === 'skills') {
    const tot = SKILLS.reduce((a, k) => a + L[k], 0);
    b.innerHTML = `<p class="note" style="margin-top:0">Skills grow by doing. Total level ${tot} · Combat level ${combatLevel(L)}</p><div class="skills">` + SKILLS.map(k => { const i = SKILL_INFO[k], lv = L[k], x = s.xp[k], a = xpFor(lv), n = lv >= 99 ? x : xpFor(lv + 1), pc = lv >= 99 ? 100 : Math.round((x - a) / (n - a) * 100); return `<div class="sk"><div class="ic" style="background:${i.c}">${i.l}</div><div class="tx"><div class="nm">${i.name}</div><small>${i.d} · ${lv >= 99 ? 'Mastered' : `${Math.ceil(n - x).toLocaleString()} xp to go`}</small><div class="pb"><i style="width:${pc}%"></i></div></div><div class="lv">${lv}</div></div>`; }).join('') + '</div>';
    return;
  }
  const st = game.stats();
  b.innerHTML = `<div class="pmain"><div><h3 style="font-size:18px;color:#f3e3bd">${esc(s.name)}</h3><p class="note" style="margin:2px 0 8px">${PATHS[s.path].n} · Combat level ${st.cl} · ${fmtTime(s.played)} played</p>
    <div class="stats"><div><b>${st.hp}</b><small>Health</small></div><div><b>${st.st}</b><small>Stamina</small></div><div><b>${st.mp}</b><small>Mana</small></div><div><b>${st.def}%</b><small>Defence</small></div><div><b>+${st.dmg}%</b><small>Damage</small></div><div><b>${s.flasks}</b><small>Flasks</small></div></div>
    <p class="note">${s.embers.toLocaleString()} currency held${s.drop ? ` · ${s.drop.n.toLocaleString()} lying where you fell` : ''}. ${s.bossDown ? 'Boss defeated. Respawn it at the altar.' : 'The boss is beyond the fog gate.'}</p></div>
    <div><div class="eq">${SLOTS.map(k => { const it = GEAR[k][s.gear[k]]; return `<div><small>${SLOT_NAME[k]}</small>${esc(it.n)}</div>`; }).join('')}</div></div></div>`;
}

// ---------- global click routing
document.addEventListener('pointerdown', unlockAudio, { capture: true });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-slot],[data-del],[data-ptab]'); if (!t) return;
  if (t.dataset.del != null) { e.stopPropagation(); const i = +t.dataset.del; return confirmBox('Delete this save?', 'This save will be gone for good.', () => { deleteSlot(i); openSaves(); }, 'Delete'); }
  if (t.dataset.slot != null) { sfx('ui'); const i = +t.dataset.slot; return loadSlots()[i] ? loadGame(i) : openCreator(i); }
  if (t.dataset.ptab) { ptab = t.dataset.ptab; sfx('ui'); return renderPause(); }
  const a = t.dataset.act; sfx(a === 'back' || a.startsWith('close') ? 'uiBack' : 'ui');
  if (a === 'continue') loadGame(lastSlot());
  else if (a === 'play') openSaves();
  else if (a === 'settings') { bindSettings($('#setBody')); show('settings'); }
  else if (a === 'closeSettings') show('settings', false);
  else if (a === 'howto') show('howto'); else if (a === 'closeHow') show('howto', false);
  else if (a === 'back') { if (mode === 'creator') openSaves(); else openTitle(); }
  else if (a === 'begin') { const name = $('#cname').value.trim() || 'Player'; const s = newSave(name, cr.app, cr.gear, cr.path); writeSlot(slot, s); loadGame(slot); setTimeout(() => ui.toast('Left thumb moves. Gold button attacks. Drag an ability to aim it.'), 3800); }
  else if (a === 'resume') resume();
  else if (a === 'saveQuit') { ui.persist(); openTitle(); }
  else if (a === 'cfNo') show('confirm', false); else if (a === 'cfYes') { show('confirm', false); if (cfYes) cfYes(); }
  else if (a === 'portrait') { portraitOk = true; checkRotate(); }
});
$('#died').addEventListener('click', () => { if (mode !== 'dead') return; game.respawn(); setMode('play'); });
$('#slotList').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.slot != null) e.target.click(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); ui.persist(); suspendAudio(true); } else suspendAudio(false); });
addEventListener('pagehide', () => ui.persist());
$('#rotate').insertAdjacentHTML('beforeend', '<button class="btn" data-act="portrait" style="width:auto;margin-top:8px">Play upright anyway</button>');

// ---------- loop
const clock = new THREE.Clock(); let t = 0, fpsA = 60, fpsT = 0, lowT = 0, shake = 0, saveT = 0;
const camPos = new THREE.Vector3(), look = new THREE.Vector3();
const pst = { t: 0, speed: 0, walk: 0 };
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta()); t += dt;
  if (mode === 'play' || mode === 'dead') {
    while (input.take('pause')) pause();
    game.update(dt); saveT += dt; if (saveT > 45) { saveT = 0; ui.persist(); }
  } else if (input.take('pause')) { if (mode === 'pause') resume(); }
  let cx = 0, cz = 0;
  if (game.active) {
    const f = game.focus, z = S.zoom * (camera.aspect < 1 ? 1.12 : 1); cx = f.x; cz = f.z;
    shake = S.shake ? game.shake : 0; game.shake = Math.max(0, game.shake - dt * 2.4);
    camPos.set(f.x + (Math.random() - .5) * shake * 0.5, 11.3 * z + (Math.random() - .5) * shake * 0.4, f.z + 7.9 * z + (Math.random() - .5) * shake * 0.5); look.set(f.x, 0.9, f.z);
    heroLight.position.set(f.x, 3.4, f.z + 2.2); heroLight.intensity = 9;
    camera.position.copy(camPos); camera.lookAt(look);
  } else if (mode === 'creator') {
    const d = camera.aspect > 1.2 ? 4.5 : 5.6, vw = 2 * d * Math.tan(camera.fov * Math.PI / 360) * camera.aspect, off = camera.aspect > 1.2 ? Math.min(0.27, 0.5 - 0.5 * (1 - Math.min(440, innerWidth * 0.56) / innerWidth)) * vw : 0;
    camera.position.set(2.6 + off, 1.45, 13.4 + d); camera.lookAt(2.6 + off, 1.0, 13.4); cx = 2; cz = 12;
    previewLight.position.set(2.6 + off * 0.3 - 1.2, 2.4, 13.4 + 2.6);
    if (preview) { pst.t = t; preview.root.rotation.y = prevAng; if (!drag) prevAng += dt * 0.25; animate(preview, pst, dt); }
  } else {
    const a = Math.sin(t * 0.06) * 0.55; camera.position.set(Math.sin(a) * 15 + 3, 6.2, 5 + Math.cos(a) * 14); camera.lookAt(-2.5, 1.6, 0); cx = 0; cz = 4;
  }
  world.update(dt, t, cx, cz); fx.update(mode === 'pause' ? 0 : dt);
  renderer.render(scene, camera);
  // fps + automatic quality
  fpsA += (1 / Math.max(dt, 0.001) - fpsA) * 0.05; fpsT += dt;
  if (fpsT > 0.5) { fpsT = 0; if (S.fps) $('#fps').textContent = `${Math.round(fpsA)} fps · ${quality}`; if (S.quality === 'auto' && mode === 'play' && t > 4) { lowT = fpsA < 40 ? lowT + 0.5 : 0; if (lowT >= 3 && quality !== 'low') { autoQ = quality === 'high' ? 'medium' : 'low'; lowT = 0; applyQuality(); } } }
}
applySettings(); openTitle();
$('#loadbar').style.width = '100%';
renderer.compile(scene, camera);
setTimeout(() => { show('loading', false); }, 150);
frame();
if ('serviceWorker' in navigator && ((location.protocol === 'https:' && /github\.io$/.test(location.hostname)) || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { });
window.__game = game;
