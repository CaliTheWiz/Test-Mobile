// Boot, render loop, camera, menus (title, saves, settings, pause) and persistence.
import * as THREE from 'three';
import './atmos.js'; // the haze and the grade; must come before anything is drawn
import './surf.js'; // what things are made of, as they are drawn
import { sight, sightOff } from './sight.js'; // nothing between the camera and the hero; likewise
import { createSky, DAY } from './sky.js';
import { hillY, chunkAt, chunkOf, COLS } from './land.js';
import { GROUND } from './ground.js';
import { buildWorld, LANTERN } from './world.js';
import { createFx } from './fx.js';
import { createInput } from './input.js';
import { createGame } from './game.js';
import { buildHumanoid, disposeHumanoid, animate, setWeapon } from './character.js';
import { makeIcons } from './icons.js';
import { loadSettings, saveSettings, loadSlots, writeSlot, deleteSlot, lastSlot, newSave } from './save.js';
import { initAudio, unlockAudio, applyVolume, sfx, suspendAudio } from './audio.js';
import { svg, defaultApp, emptyGear, SLOTS, SLOT_NAME, GEAR, SKILLS, COMBAT, TRADES, SKILL_INFO, levelFor, xpFor, combatLevel, ITEMS, QUESTS, QSTATE, gearItem } from './data.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = loadSettings(); initAudio(S);
const touch = navigator.maxTouchPoints > 0;
let mode = 'loading', slot = -1, quality = 'medium', portraitOk = false;

const canvas = $('#c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !touch || devicePixelRatio < 2.5, powerPreference: 'high-performance' }); }
catch (e) { $('#loadtxt').textContent = 'This device could not start 3D graphics (WebGL). Try another browser.'; throw e; }
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.localClippingEnabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.45; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.5, 900);
$('#loadbar').style.width = '35%';
const world = buildWorld(scene);
const sky = createSky({ scene, camera, world }); let skySave = null; window.__sky = sky;
$('#loadbar').style.width = '80%';
const fx = createFx(scene, camera, $('#world'));
const input = createInput(S);
const previewLight = new THREE.PointLight('#ffe6c4', 0, 10, 1.4); scene.add(previewLight);
const heroLight = new THREE.PointLight('#ffe9cf', 0, 9, 1.3); scene.add(heroLight);

// ---------- ui helpers
const ui = {
  sleep() { sky.sleep(); }, // a night in a bed: on to the next morning
  // The cooking card: which food, and how many. pick(id, n) is called when Cook is pressed.
  cook(list, pick, title = 'Cook', verb = 'Cook') { // also the making card and the store: a list to choose from, and how many
    const el = $('#cook'); let sel = Math.max(0, list.findIndex(f => f.n > 0)), n = 1; el.querySelector('header b').textContent = title; el.querySelector('[data-c="go"]').textContent = verb;
    const draw = () => { n = Math.max(1, Math.min(list[sel].n, n)); el.querySelector('.foods').innerHTML = list.map((f, i) => `<button class="chip${i === sel ? ' on' : ''}${f.n ? '' : ' no'}" data-f="${i}"><span class="ic">${f.icon}</span><span>${f.name}${f.sub ? `<i>${f.sub}</i>` : ''}</span><small>${f.n ? '×' + f.n : ''}</small></button>`).join(''); el.querySelector('.qty b').textContent = n; el.querySelector('[data-c="go"]').disabled = !list[sel].n; };
    el.onclick = e => { const t = e.target.closest('button'); if (!t) { if (e.target === el) el.classList.remove('on'); return; }
      if (t.dataset.f != null) { sel = +t.dataset.f; n = Math.min(n, list[sel].n); } else if (t.dataset.c === '-') n--; else if (t.dataset.c === '+') n++; else if (t.dataset.c === 'all') n = list[sel].n;
      else if (t.dataset.c === 'x') return el.classList.remove('on'); else if (t.dataset.c === 'go') { if (!list[sel].n) return; el.classList.remove('on'); return pick(list[sel].id, n, list[sel]); }
      draw(); };
    draw(); el.classList.add('on');
  },
  say(who, text) { const e = $('#say'); e.classList.toggle('on', !!who); if (who) { e.firstElementChild.textContent = who; e.lastElementChild.textContent = text; } },
  toast(t) { const d = document.createElement('div'); d.className = 'tst'; d.textContent = t; const box = $('#toast'); box.appendChild(d); while (box.children.length > 2) box.firstChild.remove(); setTimeout(() => d.remove(), 3000); },
  banner(t, p) { const b = $('#banner'); $('#banT').textContent = t; $('#banP').textContent = p || ''; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); },
  xpDrop(skill, n) { const i = SKILL_INFO[skill], d = document.createElement('div'); d.className = 'xp'; d.innerHTML = `<b style="background:${i.c}">${i.i}</b>+${n}`; const box = $('#xpd'); box.appendChild(d); while (box.children.length > 5) box.firstChild.remove(); setTimeout(() => d.remove(), 1600); },
  ride(has, on) { const o = $('#orbRide'); o.hidden = !has; o.classList.toggle('on', !!on); }, /* the saddle button: shown once a mount is earned, lit while riding (T035) */
  persist() { if (game.save && slot >= 0) { game.keepPlace(); game.save.saved = Date.now(); writeSlot(slot, game.save); } },
  died() { if (mode !== 'play') return; setMode('dead'); const d = $('#died'); d.classList.add('on'); requestAnimationFrame(() => d.classList.add('show')); },
};
const game = createGame({ scene, camera, world, fx, input, S, ui });
makeIcons(renderer); // pictures of every item and skill, drawn from their models (icons.js)

function show(id, on = true) { $('#' + id).classList.toggle('on', on); }
function setMode(m) {
  mode = m;
  for (const id of ['title', 'saves']) show(id, m === id);
  $('#hud').classList.toggle('on', m === 'play' || m === 'pause' || m === 'dead');
  show('pause', m === 'pause'); if (m !== 'dead') { show('died', false); $('#died').classList.remove('show'); }
  input.enabled = m === 'play'; if (m !== 'play') input.reset();
  previewLight.intensity = m === 'inspect' ? 9 : 0; if (m === 'title' || m === 'saves' || m === 'inspect') heroLight.intensity = 0;
  if (m !== 'inspect' && preview) { disposeHumanoid(preview); preview = null; }
  checkRotate();
}
function checkRotate() { const need = touch && innerHeight > innerWidth * 1.05 && !portraitOk && ['play', 'pause'].includes(mode); show('rotate', need); if (need && mode === 'play') pause(); }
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
    return `<div class="slot" data-slot="${i}" role="button" tabindex="0"><span class="k">Slot ${i + 1}</span><h3>${esc(s.name)}</h3><p>Combat level ${combatLevel(lv)}</p><p>${fmtTime(s.played)} played · ${s.coin.toLocaleString()} currency</p><p>${s.bossDown ? 'Boss defeated' : 'Boss alive'}${s.deaths ? ` · ${s.deaths} death${s.deaths > 1 ? 's' : ''}` : ''}</p><button class="del" data-del="${i}" aria-label="Delete save">✕</button></div>`;
  }).join('');
}
function loadGame(i) { const s = loadSlots()[i]; if (!s) return; slot = i; game.start(s); setMode('play'); openTab('bag'); writeSlot(i, s); ui.banner('Area 1', ''); goFull(); }
function goFull() { if (!touch) return; try { const d = document.documentElement; if (d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => { }); } catch (e) { } }

// ---------- there is one hero, so a new game starts straight away
function newGame(i) { slot = i; writeSlot(i, newSave('Player', defaultApp())); loadGame(i); }
// A close look at the hero on his own. Not reachable from the menus: the screenshot tests use it to check the model.
let preview = null, prevAng = 0.35; const insp = { d: 4.5, y: 1.0 };
function inspect(app, d = 4.5, y = 1.0) {
  insp.d = d; insp.y = y; setMode('inspect'); if (preview) disposeHumanoid(preview);
  preview = buildHumanoid({ kind: 'human', app: { ...defaultApp(), ...app }, gear: emptyGear(), weapon: 'none', fine: true }); preview.root.scale.setScalar(0.94); preview.root.position.set(2.6, 0, 13.4); scene.add(preview.root);
}
// ---------- settings
function settingsHTML() {
  const sl = (k, label, min, max, step) => `<div class="row"><label for="s_${k}">${label}</label><input type="range" id="s_${k}" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${S[k]}"><span class="num">${Math.round(S[k] * 100)}</span></div>`;
  const ch = (k, label, opts) => `<div class="row"><span class="lab">${label}</span><div class="chips">${opts.map(([v, n]) => `<button class="chip ${String(S[k]) === String(v) ? 'on' : ''}" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div></div>`;
  const tg = (k, label) => ch(k, label, [[true, 'On'], [false, 'Off']]);
  return `<h3>Sound</h3>${sl('master', 'Master', 0, 1, 0.05)}${sl('music', 'Music', 0, 1, 0.05)}${sl('sfx', 'Effects', 0, 1, 0.05)}
  <h3>Controls</h3>${ch('ui', 'Interface size', [['tiny', 'Tiny'], ['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']])}${tg('vibrate', 'Vibration')}
  <h3>Camera and display</h3>${tg('shake', 'Screen shake')}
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
function applySettings() { document.documentElement.style.setProperty('--ui', window.__ui = { tiny: 0.66, small: 0.82, medium: 1, large: 1.2 }[S.ui] || 0.82); saveSettings(S); applyVolume(); applyQuality(); $('#fps').style.display = S.fps ? 'block' : 'none'; }

// ---------- pause
let ptab = 'settings'; // the pause screen is now only the settings; everything else is in the side panel
function pause() { if (mode !== 'play') return; setMode('pause'); renderPause(); sfx('ui'); }
function resume() { if (mode !== 'pause') return; setMode('play'); sfx('uiBack'); }
function renderPause() {
  $$('#pause [data-ptab]').forEach(b => b.classList.toggle('on', b.dataset.ptab === ptab));
  const b = $('#pbody'), s = game.save; b.onclick = b.oninput = null; b.classList.toggle('set', ptab === 'settings');
  if (ptab === 'settings') { bindSettings(b); b.insertAdjacentHTML('beforeend', '<button class="btn" data-act="saveQuit" style="margin-top:14px;width:100%">Save and quit</button>'); return; }
  const L = game.levels();
  if (ptab === 'skills') {
    const row = k => { const i = SKILL_INFO[k], lv = L[k], x = s.xp[k], a = xpFor(lv), n = lv >= 99 ? x : xpFor(lv + 1), pc = lv >= 99 ? 100 : Math.round((x - a) / (n - a) * 100); return `<div class="sk"><div class="ic" style="background:${i.c}">${i.i}</div><div class="tx"><div class="nm">${i.name}</div><small>${Math.floor(x).toLocaleString()} xp${lv >= 99 ? '' : ` · ${Math.ceil(n - x).toLocaleString()} to go`}</small><div class="pb"><i style="width:${pc}%"></i></div></div><div class="lv">${lv}</div></div>`; };
    b.innerHTML = `<p class="note" style="margin-top:0">Total level ${SKILLS.reduce((a, k) => a + L[k], 0)} · Combat level ${combatLevel(L)}</p><div class="skills">${COMBAT.map(row).join('')}</div><div class="skills" style="margin-top:8px">${TRADES.map(row).join('')}</div>`;
    return;
  }
  if (ptab === 'bag') return renderBag(b, s);
  if (ptab === 'quests') return renderQuests(b);
  if (ptab === 'spells') return renderSpells(b);
  renderChar(b, s);
}
// One cell of the bag or of what is worn.
const cell = (it, on, attr, n, ghost) => `<button class="cell${on ? ' on' : ''}${it ? '' : ' empty'}" ${attr}>${it ? it.i : ghost || ''}${n > 1 ? `<u>${n > 9999 ? Math.floor(n / 1000) + 'k' : n}</u>` : ''}</button>`;
// The character page: a close look at the hero with what he wears set either side of him, and his numbers beside that.
let wsel = null, portDirty = false; // the worn slot picked; whether the close-up needs drawing again
function renderChar(b, s) {
  if (wsel && !s.gear[wsel]) wsel = null;
  const st = game.stats(), wc = k => { const id = gearItem(k, s.gear[k]); return cell(id && ITEMS[id], wsel === k, `data-worn="${k}" aria-label="${SLOT_NAME[k]}"`, 0, `<small>${SLOT_NAME[k]}</small>`); };
  const it = wsel && ITEMS[gearItem(wsel, s.gear[wsel])];
  b.innerHTML = `<div class="charwrap"><div class="doll"><div class="col">${SLOTS.slice(0, 4).map(wc).join('')}</div><canvas id="pport"></canvas><div class="col">${SLOTS.slice(4).map(wc).join('')}</div></div>
    <div><h3 style="font-size:18px;color:#f3e3bd;margin:0">${esc(s.name)}</h3><p class="note" style="margin:2px 0 8px">Combat level ${st.cl} · ${fmtTime(s.played)} played</p>
    <div class="stats"><div><b>${st.hp}</b><small>Health</small></div><div><b>${st.st}</b><small>Stamina</small></div><div><b>${st.mp}</b><small>Mana</small></div><div><b>${st.def}%</b><small>Defence</small></div><div><b>+${st.dmg}%</b><small>Damage</small></div><div><b>${s.flasks}</b><small>Flasks</small></div></div>
    <p class="note">${s.coin.toLocaleString()} currency${s.drop ? ` · ${s.drop.n.toLocaleString()} where you fell` : ''}</p>
    <div class="idet">${it ? `<div class="nm">${esc(it.n)}</div><small>${esc(it.d || '')}</small><div class="acts"><button class="chip" data-bact="off">Take off</button></div>` : ''}</div></div></div>`;
  portDirty = true;
  b.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.worn) { wsel = s.gear[t.dataset.worn] ? t.dataset.worn : null; sfx('ui'); }
    else if (t.dataset.bact === 'off') { if (game.bag.unequip(wsel)) wsel = null; }
    else return;
    renderChar(b, s);
  };
}
// The close-up is the hero himself, as he stands in the world, seen by a second camera from in front of him.
const portCam = new THREE.PerspectiveCamera(24, 1, 0.3, 60);
function drawPortrait() {
  const cv = $('#pport'), P = game.player; if (!cv || !P || !cv.clientWidth) return;
  const pr = renderer.getPixelRatio(), w = Math.min(cv.clientWidth, innerWidth), h = Math.min(cv.clientHeight, innerHeight); cv.width = Math.round(w * pr); cv.height = Math.round(h * pr);
  const a = P.ang + 0.35; portCam.aspect = w / h; portCam.updateProjectionMatrix(); portCam.position.set(P.x + Math.sin(a) * 5.4, 1.5, P.z + Math.cos(a) * 5.4); portCam.lookAt(P.x, 0.93, P.z);
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true); renderer.render(scene, portCam);
  cv.getContext('2d').drawImage(renderer.domElement, 0, renderer.domElement.height - cv.height, cv.width, cv.height, 0, 0, cv.width, cv.height);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.render(scene, camera);
}
// The bag: 32 slots. Tap a thing to see it; its buttons do the rest.
let bsel = null; // the bag slot picked
function renderBag(b, s) {
  if (bsel != null && !s.bag[bsel]) bsel = null;
  const x = bsel != null ? s.bag[bsel] : null, it = x && ITEMS[x.id];
  b.innerHTML = `<div class="bagwrap"><div class="grid">${s.bag.map((x, i) => cell(x && ITEMS[x.id], bsel === i, `data-bag="${i}"`, x ? x.n : 0)).join('')}</div>
    <div class="idet" style="margin-top:0">${it ? `<div class="nm">${esc(it.n)}${x.n > 1 ? ` ×${x.n.toLocaleString()}` : ''}</div><small>${esc(it.d || '')}</small><div class="acts">${it.slot ? `<button class="chip on" data-bact="wear">Wear</button>` : ''}${it.eat ? `<button class="chip on" data-bact="eat">Eat</button>` : ''}${it.wield ? `<button class="chip on" data-bact="wield">${s.weapon === it.wield ? 'Put away' : 'Wield'}</button>` : ''}${/logs$/.test(x.id) && s.bag.some(q => q && q.id === 'tinderbox') ? `<button class="chip on" data-bact="light">Light</button>` : ''}<button class="chip" data-bact="drop">Drop</button></div>` : ''}</div></div>`;
  b.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.bag != null) { const i = +t.dataset.bag; bsel = s.bag[i] ? i : null; sfx('ui'); }
    else if (t.dataset.bact === 'wear') { game.bag.equip(bsel); bsel = null; }
    else if (t.dataset.bact === 'wield') game.bag.wield(bsel);
    else if (t.dataset.bact === 'drop') { game.bag.drop(bsel); bsel = null; }
    else if (t.dataset.bact === 'eat') game.bag.eat(bsel);
    else if (t.dataset.bact === 'light') { if (game.bag.light(bsel)) return resume(); }
    else return;
    renderBag(b, s);
  };
}
// The spell book: a list of places; casting one carries the hero there.
// The page of the spellbook in hand (T033): every spell as an icon, as in old-school RuneScape; greyed until it can be read;
// ringed in gold when it is the bolt being cast; and under them the words for the one last tapped.
function spellPage() { const pg = game.spells.page(); return `<p class="sbook">${esc(pg.book || 'No spellbook')}</p><div class="sgrid">${pg.rows.map(r => `<button class="scell${r.locked ? ' locked' : r.low ? ' low' : ''}${r.on ? ' on' : ''}${r.sel ? ' sel' : ''}" data-spell="${r.id}" aria-label="${esc(r.n)}">${r.icon}${r.locked ? `<small${r.needLv ? '' : ' class="wy"'}>${r.needLv ? r.lv : '◆'}</small>` : ''}</button>`).join('')}</div><p class="sinfo">${esc(pg.info)}</p>`; }
function renderSpells(b) {
  b.innerHTML = spellPage();
  b.onclick = e => { const t = e.target.closest('[data-spell]'); if (!t) return; const r = game.spells.cast(t.dataset.spell); if (r === true) resume(); else if (r) renderSpells(b); };
}
// The quest log: every quest, coloured by how far along it is, and the journal of the one picked.
let qsel = null;
// the log's order (T046): what is in hand first, then what is not begun, then what is done; each as the list has them
const questOrder = () => { const Q = game.quest, rank = x => [1, 0, 2][Q.state(x.id)]; return QUESTS.map((q, i) => [q, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(a => a[0]); };
function renderQuests(b) {
  const Q = game.quest, [have, all] = Q.points(), cls = ['none', 'going', 'done'];
  if (qsel && !QUESTS.some(q => q.id === qsel)) qsel = null;
  const q = QUESTS.find(x => x.id === qsel), st = q ? Q.state(q.id) : 0, stage = q ? Q.stage(q.id) : -1;
  const need = q && q.req ? [...Object.entries(q.req.skills || {}).map(([k, v]) => `${SKILL_INFO[k].name} ${v}`), ...(q.req.quests || []).map(id => (QUESTS.find(x => x.id === id) || { n: id }).n)] : [];
  const w = q && q.reward || {}, pay = q ? [q.qp ? `${q.qp} quest point${q.qp > 1 ? 's' : ''}` : '', ...Object.entries(w.xp || {}).map(([k, v]) => `${v.toLocaleString()} ${SKILL_INFO[k].name} xp`), ...(w.items || []).map(([id, n]) => ITEMS[id].n + (n > 1 ? ` ×${n}` : '')), w.coin ? `${w.coin.toLocaleString()} currency` : ''].filter(Boolean) : [];
  b.innerHTML = `<p class="note" style="margin-top:0">Quest points ${have} / ${all}</p><div class="qwrap"><div class="qlist">${questOrder().map(x => `<button class="q ${cls[Q.state(x.id)]}${x.id === qsel ? ' on' : ''}" data-q="${x.id}">${esc(x.n)}</button>`).join('')}</div>
    <div class="qlog">${q ? `<h3>${esc(q.n)}</h3>${st === QSTATE.NONE ? `<p>${esc(q.hint || '')}</p>${need.length ? `<p class="req">Needs ${need.map(esc).join(', ')}</p>` : ''}` : q.steps.slice(0, Math.min(q.steps.length, stage + 1)).map((t, i) => `<p class="${i < stage ? 'past' : ''}">${esc(t)}</p>`).join('')}${st === QSTATE.DONE ? `<p class="fin">Complete</p><p class="req">${pay.map(esc).join(' · ')}</p>` : ''}` : ''}</div></div>`;
  b.onclick = e => { const t = e.target.closest('[data-q]'); if (!t) return; qsel = t.dataset.q; sfx('ui'); renderQuests(b); };
}


// ---------- the side panel: bag, worn, skills, quests, spells. It opens beside the tabs and the world stays live behind it,
// so the hero can be walked about, and fights go on, with it open. A tap on a thing in the bag does the first thing it
// offers; a long press (or a right click) lists everything that can be done with it.
const TABS = [['bag', 'Inventory', '<path d="M6 9h12l1 11H5z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/><path d="M9 14h6"/>'], ['worn', 'Worn', '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>'],
  ['skills', 'Skills', '<path d="M5 20V11M10 20V5M15 20v-7M20 20V8"/>'], ['quests', 'Quests', '<path d="M6 3h10l3 3v15H6z"/><path d="M9 9h7M9 13h7M9 17h4"/>'],
  ['spells', 'Spells', '<path d="M5 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H5z"/><path d="M19 5h-4a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h4z"/>'], ['menu', 'Menu', '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>']];
let tab = null, psig = '', pT = 0, qopen = null;
$('#tabs').innerHTML = TABS.map(([id, n, d]) => `<button data-tab="${id}" aria-label="${n}">${svg(d)}</button>`).join('');
// A tap of our own making, from pointer events, so that it never depends on the browser turning a touch into a click:
// the finger comes down and goes up on the same spot. fn is given the element first touched and where.
function onTap(el, fn) { let d = null; el.addEventListener('pointerdown', e => { d = { t: e.target, x: e.clientX, y: e.clientY, id: e.pointerId }; });
  el.addEventListener('pointerup', e => { const p = d; d = null; if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 12) fn({ target: p.t, clientX: e.clientX, clientY: e.clientY }); });
  el.addEventListener('pointercancel', () => { d = null; }); }
onTap($('#tabs'), e => { const t = e.target.closest('[data-tab]'); if (!t || mode !== 'play') return; sfx('ui'); if (t.dataset.tab === 'menu') return pause(); openTab(tab === t.dataset.tab ? null : t.dataset.tab); });
function openTab(id) { tab = id; qopen = null; $$('#tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); show('panel', !!tab); psig = ''; if (tab) renderPanel(); }
const bagActs = (s, i) => { const x = s.bag[i], it = x && ITEMS[x.id]; if (!it) return []; const B = game.bag, a = [];
  if (it.eat) a.push(['Eat', () => { B.eat(i); }]); if (it.wield) a.push([s.weapon === it.wield ? 'Put away' : 'Wield', () => { B.wield(i); }]); if (it.slot) a.push(['Wear', () => { B.equip(i); }]);
  if (/logs$/.test(x.id) && s.bag.some(q => q && q.id === 'tinderbox')) a.push(['Light', () => { B.light(i); }]);
  a.push(['Examine', () => ui.toast(`${it.n}${x.n > 1 ? ' ×' + x.n.toLocaleString() : ''}. ${it.d || ''}${it.eat ? ` Heals ${it.eat}.` : ''}`)], ['Drop', () => { B.drop(i); }]); return a; }; // a tap on a thing with no use of its own only looks at it; dropping is always a choice from the list
function panelSig() { const s = game.save; if (!s) return ''; return tab + '|' + (tab === 'bag' ? JSON.stringify(s.bag) + s.coin + s.weapon : tab === 'worn' ? JSON.stringify(s.gear) + s.weapon + JSON.stringify(game.stats()) : tab === 'skills' ? SKILLS.map(k => Math.floor(s.xp[k])).join() : tab === 'quests' ? qopen + JSON.stringify(s.quests) : Math.floor(game.player.mp / 5)); }
function renderPanel() {
  const s = game.save, c = $('#pcontent'), L = game.levels(); if (!s || !tab) return; psig = panelSig(); $('#ptitle').textContent = TABS.find(t => t[0] === tab)[1]; let note = '';
  if (tab === 'bag') { note = s.coin.toLocaleString() + ' coins'; c.innerHTML = `<div class="pgrid">${s.bag.map((x, i) => cell(x && ITEMS[x.id], false, `data-bag="${i}"`, x ? x.n : 0)).join('')}</div>`; }
  else if (tab === 'worn') { const st = game.stats(), w = s.weapon && s.weapon !== 'none' ? { sword: 'Sword', bow: 'Bow', magic: 'Staff' }[s.weapon] : 'None';
    c.innerHTML = `<div class="pgrid">${SLOTS.map(k => { const id = gearItem(k, s.gear[k]); return cell(id && ITEMS[id], false, `data-worn="${k}" aria-label="${SLOT_NAME[k]}"`, 0, `<small>${SLOT_NAME[k]}</small>`); }).join('')}</div>
      <div class="prow" style="margin-top:5px"><span>Weapon</span><b>${w}</b></div><div class="prow"><span>Health</span><b>${st.hp}</b></div><div class="prow"><span>Mana</span><b>${st.mp}</b></div><div class="prow"><span>Defence</span><b>${st.def}%</b></div><div class="prow"><span>Damage</span><b>+${st.dmg}%</b></div>`; }
  else if (tab === 'skills') { note = 'Combat ' + combatLevel(L); c.innerHTML = `<div class="skg">${SKILLS.map(k => `<button class="skc" data-sk="${k}"><span style="background:${SKILL_INFO[k].c}">${SKILL_INFO[k].i}</span><em>${L[k]}</em></button>`).join('')}</div><p style="text-align:center;color:#ffff00">Total level ${SKILLS.reduce((a, k) => a + L[k], 0)}</p>`; }
  else if (tab === 'quests') { const Q = game.quest, [have, all] = Q.points(), cls = ['none', 'going', 'done'], q = QUESTS.find(x => x.id === qopen); note = `${have} / ${all}`;
    if (!q) c.innerHTML = questOrder().map(x => `<button class="pl ${cls[Q.state(x.id)]}" data-q="${x.id}">${esc(x.n)}</button>`).join('');
    else { const st = Q.state(q.id), stage = Q.stage(q.id), need = q.req ? [...Object.entries(q.req.skills || {}).map(([k, v]) => `${SKILL_INFO[k].name} ${v}`), ...(q.req.quests || []).map(id => (QUESTS.find(x => x.id === id) || { n: id }).n)] : [];
      c.innerHTML = `<button class="pl plain" data-q="">‹ ${esc(q.n)}</button>${st === QSTATE.NONE ? `<p>${esc(q.hint || '')}</p>${need.length ? `<p class="req">Needs ${need.map(esc).join(', ')}</p>` : ''}` : q.steps.slice(0, Math.min(q.steps.length, stage + 1)).map((t, i) => `<p class="${i < stage ? 'past' : ''}">${esc(t)}</p>`).join('')}${st === QSTATE.DONE ? '<p class="fin">Complete</p>' : ''}`; } }
  else if (tab === 'spells') c.innerHTML = spellPage();
  $('#pnote').textContent = note;
}
{ const c = $('#pcontent'); let lp = null, held = false;
  const menuFor = (t, x, y) => { const s = game.save; if (t.dataset.bag != null) { const i = +t.dataset.bag, it = s.bag[i] && ITEMS[s.bag[i].id]; if (!it) return false; game.showMenu(x, y, bagActs(s, i).map(([w, f]) => [w, { name: it.n, k: 'item' }, () => { f(); renderPanel(); }])); return true; }
    if (t.dataset.worn && s.gear[t.dataset.worn]) { const k = t.dataset.worn, it = ITEMS[gearItem(k, s.gear[k])]; game.showMenu(x, y, [['Remove', { name: it.n, k: 'item' }, () => { game.bag.unequip(k); renderPanel(); }], ['Examine', { name: it.n, k: 'item' }, () => ui.toast(`${it.n}. ${it.d || ''}`)]]); return true; } return false; };
  c.addEventListener('pointerdown', e => { const t = e.target.closest('[data-bag],[data-worn]'); held = false; clearTimeout(lp); if (!t) return; const x = e.clientX, y = e.clientY; lp = setTimeout(() => { held = menuFor(t, x, y); }, 430); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(ev, () => clearTimeout(lp)); c.addEventListener('pointermove', e => { if (Math.abs(e.movementY) > 6) clearTimeout(lp); });
  c.addEventListener('contextmenu', e => { e.preventDefault(); const t = e.target.closest('[data-bag],[data-worn]'); if (t) held = menuFor(t, e.clientX, e.clientY); });
  onTap(c, e => { if (held) { held = false; return; } const t = e.target.closest('button'), s = game.save; if (!t || mode !== 'play') return;
    if (t.dataset.bag != null) { const a = bagActs(s, +t.dataset.bag); if (a.length) a[0][1](); }
    else if (t.dataset.worn) { if (s.gear[t.dataset.worn]) game.bag.unequip(t.dataset.worn); }
    else if (t.dataset.sk) { const k = t.dataset.sk, lv = game.levels()[k], x = s.xp[k]; ui.toast(`${SKILL_INFO[k].name} ${lv}: ${Math.floor(x).toLocaleString()} xp${lv >= 99 ? '' : `, ${Math.ceil(xpFor(lv + 1) - x).toLocaleString()} to level ${lv + 1}`}`); return; }
    else if (t.dataset.q != null) { qopen = t.dataset.q || null; sfx('ui'); }
    else if (t.dataset.spell) { const r = game.spells.cast(t.dataset.spell); if (r === true) { openTab(null); return; } if (!r) return; }
    renderPanel(); }); }

// ---------- global click routing
document.addEventListener('pointerdown', unlockAudio, { capture: true });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act],[data-slot],[data-del],[data-ptab]'); if (!t) return;
  if (t.dataset.del != null) { e.stopPropagation(); const i = +t.dataset.del; return confirmBox('Delete this save?', 'This save will be gone for good.', () => { deleteSlot(i); openSaves(); }, 'Delete'); }
  if (t.dataset.slot != null) { sfx('ui'); const i = +t.dataset.slot; return loadSlots()[i] ? loadGame(i) : newGame(i); }
  if (t.dataset.ptab) { ptab = t.dataset.ptab; sfx('ui'); return renderPause(); }
  const a = t.dataset.act; sfx(a === 'back' || a.startsWith('close') ? 'uiBack' : 'ui');
  if (a === 'continue') loadGame(lastSlot());
  else if (a === 'play') openSaves();
  else if (a === 'settings') { bindSettings($('#setBody')); show('settings'); }
  else if (a === 'closeSettings') show('settings', false);
  else if (a === 'howto') show('howto'); else if (a === 'closeHow') show('howto', false);
  else if (a === 'back') openTitle();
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
const camPos = new THREE.Vector3(), look = new THREE.Vector3(), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pst = { t: 0, speed: 0, walk: 0 };
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(window.__dtMax || 0.05, clock.getDelta()); // __dtMax: the automated tests run faster on a slow machine t += dt;
  if (mode === 'play' || mode === 'dead') {
    while (input.take('pause')) pause();
    game.night = sky.hour < 5.5 || sky.hour > 20.5; game.update(dt); saveT += dt; if (saveT > 45) { saveT = 0; ui.persist(); }
  } else if (input.take('pause')) { if (mode === 'pause') resume(); }
  let cx = 0, cz = 0; sightOff();
  if (game.active) {
    const f = game.focus, z = 1.38 * (camera.aspect < 1 ? 1.12 : 1); // closer in when indoors cx = f.x; cz = f.z; // the camera distance is fixed
    shake = S.shake ? game.shake : 0; game.shake = Math.max(0, game.shake - dt * 2.4);
    const el = input.elev, low = ss(0.58, 0.14, el), D = Math.hypot(11.3, 7.9) * z * (1 - 0.2 * low) * (input.zoom || 1), sy = Math.sin(input.yaw), cy = Math.cos(input.yaw), back = D * Math.cos(el); // the camera orbits the hero at a fixed distance
    camPos.set(f.x + back * sy + (Math.random() - .5) * shake * 0.5, game.baseY + D * Math.sin(el) + (Math.random() - .5) * shake * 0.4, f.z + back * cy + (Math.random() - .5) * shake * 0.5); look.set(f.x, 0.9 + game.baseY + 1.7 * low, f.z); // tilted low, it looks over the hero's head, so he stands in the lower part of the picture and the skyline is above him
    heroLight.position.set(f.x + 2.2 * sy, 3.4, f.z + 2.2 * cy); heroLight.intensity = world.day ? 0 : 9;
    // the camera never goes under the hills: where the land rises between it and the hero it is lifted clear, so the hero stays in sight
    if (world.retired) { let need = camPos.y; for (const t of [0.4, 0.6, 0.8, 1]) { const g = hillY(look.x + (camPos.x - look.x) * t, look.z + (camPos.z - look.z) * t) + 1.1; need = Math.max(need, look.y + (g - look.y) / t); } camPos.y = need; }
    camera.position.copy(camPos); camera.lookAt(look); sight(camera, f.x, 1.1 + game.baseY, f.z, game.baseY + 1.0);
    window.__gl = renderer.info.render;
    if (window.__cam) { camera.position.set(...window.__cam.at); camera.lookAt(...window.__cam.look); } // for looking at far things when testing
  } else if (mode === 'inspect') {
    camera.position.set(2.6, insp.y + 0.45 * insp.d / 4.5, 13.4 + insp.d); camera.lookAt(2.6, insp.y, 13.4); cx = 2; cz = 12;
    previewLight.position.set(2.6 - 1.2, 2.4, 13.4 + 2.6);
    if (preview) { pst.t = t; preview.root.rotation.y = prevAng; animate(preview, pst, dt); }
  } else {
    const a = Math.sin(t * 0.06) * 0.55; camera.position.set(Math.sin(a) * 17 + 2, 8.5, 126 + Math.cos(a) * 15); camera.lookAt(-1, 6.4, 117); cx = 0; cz = 124; world.setDay(true); // the title looks over the town to the castle on the skyline
  }
  world.update(dt, t, cx, cz); fx.update(mode === 'pause' ? 0 : dt);
  if (game.active && game.save) { if (skySave !== game.save) { skySave = game.save; sky.clock = game.save.clock != null ? game.save.clock : DAY * 0.375; } game.save.clock = sky.clock; } // the hour is kept with the save
  sky.update(mode === 'pause' ? 0 : dt, game.active ? game.focus.x : cx, game.active ? game.baseY : 0, game.active ? game.focus.z : cz);
  renderer.render(scene, camera);
  if (portDirty && mode === 'pause') { portDirty = false; drawPortrait(); }
  if (tab && mode === 'play' && (pT -= dt) <= 0) { pT = 0.25; if (panelSig() !== psig) renderPanel(); }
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
window.__game = game; window.__input = input; window.__renderer = renderer; // (tests read renderer.info: what one frame draws)
// Debug hooks used by the automated screenshot tests.
window.__dbg = { pst, preview: () => preview, turn: a => { prevAng = a; }, inspect, weapon: w => setWeapon(preview, w) };

onTap($('#orbRide'), () => { if (game.ride && mode === 'play') game.ride.toggle(); });

// ---------- the map of the world (T051): tap the small map to see the whole of it. Each chunk of the plan is a square in
// the colour of its ground, with its working title and level; the seats are ringed; waystones that are yours are blue;
// the ferries are dashed lines; the hero is the white mark. Tap again to put it away.
const WHO_INK = { sea: '#2a4a68' };
function drawWorldMap() { const cv = $('#wmap canvas'), c = cv.getContext('2d'), S = 100, P = game.player, W = game.ways ? game.ways() : {};
  c.fillStyle = '#1a2a3a'; c.fillRect(0, 0, 1100, 1100); c.textBaseline = 'top';
  for (let r = 0; r < 11; r++) for (let q = 0; q < 11; q++) { const A = chunkAt(q, r), x = q * S, y = r * S, sea = A.b === 'sea'; c.fillStyle = sea ? '#3f7fa8' : (GROUND[A.b] || GROUND.fields)[A.b === 'city' || A.b === 'core' ? 2 : 0]; c.fillRect(x, y, S, S); c.strokeStyle = 'rgba(0,0,0,.28)'; c.strokeRect(x + 0.5, y + 0.5, S, S);
    if (sea) continue; const dark = ['snow', 'salt', 'tundra', 'plains', 'dry', 'steppe', 'coast', 'isles'].includes(A.b); c.fillStyle = dark ? '#1a1510' : '#fff8e0'; c.font = '700 11px system-ui,sans-serif'; c.fillText(COLS[q] + (r + 1), x + 4, y + 3);
    c.font = '600 11px system-ui,sans-serif'; let line = '', yy = y + 18; for (const w of A.n.split(' ')) { if (c.measureText((line + ' ' + w).trim()).width > S - 8 && line) { c.fillText(line, x + 4, yy); yy += 12; line = w; } else line = (line + ' ' + w).trim(); } c.fillText(line, x + 4, yy);
    if (A.lv[1]) { c.font = '400 10px system-ui,sans-serif'; c.fillText('level ' + A.lv[0] + '-' + A.lv[1], x + 4, y + S - 15); } }
  const px = x => (x + 130) / 260 * S + 5 * S, pz = z => (z + 750) / 260 * S + 5 * S;
  c.setLineDash([7, 5]); c.strokeStyle = '#f4f0e0'; c.lineWidth = 2; for (const [a, b] of [[-347, -680], [347, 675]]) { c.beginPath(); c.moveTo(px(a), pz(-590)); c.lineTo(px(b), pz(-620)); c.stroke(); } c.setLineDash([]);
  for (const k of ['B4', 'J4', 'A9', 'I9', 'F1', 'B1', 'H1', 'J1', 'F10']) { const q = COLS.indexOf(k[0]), r = +k.slice(1) - 1; c.strokeStyle = '#ffd24a'; c.lineWidth = 3; c.strokeRect(q * S + 3, r * S + 3, S - 6, S - 6); }
  for (const k in game.wayAt || {}) { const [x, z] = game.wayAt[k]; c.beginPath(); c.arc(px(x), pz(z), 5, 0, 6.3); c.fillStyle = W[k] ? '#4aa8ff' : '#8a8a8a'; c.fill(); c.strokeStyle = '#0a0a0a'; c.lineWidth = 1; c.stroke(); }
  c.beginPath(); c.arc(px(P.x), pz(P.z), 7, 0, 6.3); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 2.5; c.stroke(); }
onTap($('#mini'), () => { if (mode !== 'play') return; drawWorldMap(); const w = $('#wmap'); w.hidden = false; const P = game.player, k = 990 / 1100; w.scrollLeft = ((P.x + 130) / 260 * 100 + 500) * k - w.clientWidth / 2; w.scrollTop = ((P.z + 750) / 260 * 100 + 500) * k - w.clientHeight / 2; sfx('ui'); }); /* opened on the hero's own part of the world; drag to see the rest */
onTap($('#wmap'), () => { $('#wmap').hidden = true; });
