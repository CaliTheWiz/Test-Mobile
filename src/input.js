// Touch joystick, Wild Rift style skill buttons with drag-to-aim, and keyboard fallback.
import { ICON } from './data.js';
const $ = s => document.querySelector(s);
// Each button: id, size, distance of its centre from the thumb-side edge, height of its centre above the bottom edge.
// The dodge sits right beside the attack on the bottom row. The four abilities make one crescent round the attack, from
// just above the dodge up and over to the edge of the screen, ending in the ultimate. The flask is up in the corner above
// them; lock sits on the outer edge between the attack button and the ultimate; dash and jump share the bottom row.
const LAYOUT = [
  ['atk', 92, 70, 66, 'atk'], ['dash', 62, 148, 36], ['jump', 56, 214, 40], ['a0', 58, 198, 123], ['a1', 58, 160, 173], ['a2', 58, 104, 202],
  ['a3', 64, 38, 203, 'ult'], ['flask', 50, 44, 274, 'small'], ['lock', 44, 33, 140, 'small']
];
export function createInput(S) {
  const I = { mx: 0, my: 0, atk: false, q: [], casts: [], aim: null, dashAim: null, enabled: false, btn: {}, now: 0, portrait: false };
  const joy = $('#joy'), knob = $('#knob'), zone = $('#joyZone'), cluster = $('#cluster'), cancel = $('#cancel');
  const keys = {}, held = []; // held: every control that can be let go when its release is lost
  let cs = 1, jid = null, jx = 0, jy = 0, jr = 55;
  for (const [id, , , , cls] of LAYOUT) {
    const el = document.createElement('div'); el.className = 'skb pe ' + (cls || ''); el.dataset.b = id;
    el.innerHTML = `<svg viewBox="0 0 24 24"></svg><div class="cd"></div><div class="cdt"></div><span class="cnt"></span>`;
    cluster.appendChild(el); I.btn[id] = { el, svg: el.firstChild, cd: el.children[1], cdt: el.children[2], cnt: el.children[3], last: {} };
    bind(id, el);
  }
  I.icon = (id, svg) => { const b = I.btn[id]; if (b.last.icon !== svg) { b.svg.innerHTML = svg; b.last.icon = svg; } };
  I.icon('dash', ICON.dash); I.icon('jump', ICON.jump); I.icon('flask', ICON.flask); I.icon('lock', ICON.lock);
  I.hide = (id, off) => { const b = I.btn[id]; if (b.last.hide !== off) { b.el.style.display = off ? 'none' : ''; b.last.hide = off; } };
  // state: {cd:0..1, text, off:boolean, count, on:boolean}
  I.show = (id, st) => {
    const b = I.btn[id], l = b.last;
    const cd = Math.round((st.cd || 0) * 50);
    if (l.cd !== cd) { b.cd.style.background = cd > 0 ? `conic-gradient(rgba(0,0,0,0) ${(50 - cd) * 7.2}deg, rgba(4,3,8,.78) 0)` : 'none'; l.cd = cd; }
    const tx = st.text || ''; if (l.tx !== tx) { b.cdt.textContent = tx; l.tx = tx; }
    const off = !!st.off; if (l.off !== off) { b.el.classList.toggle('nores', off); l.off = off; }
    const cn = st.count == null ? '' : String(st.count); if (l.cn !== cn) { b.cnt.textContent = cn; l.cn = cn; }
    const on = !!st.on; if (l.on !== on) { b.el.style.borderColor = on ? '#ffe9a8' : ''; b.el.style.boxShadow = on ? '0 0 14px #ffcf6a' : ''; l.on = on; }
  };
  I.layout = () => {
    I.portrait = innerHeight > innerWidth;
    cs = 0.85 * (I.portrait ? Math.min(1, innerWidth / 520) : Math.min(1, innerHeight / 330)); // 85% of the designed size
    document.documentElement.style.setProperty('--cs', cs);
    const side = S.lefty ? 'left' : 'right', other = S.lefty ? 'right' : 'left', sv = S.lefty ? 'var(--sl)' : 'var(--sr)', ov = S.lefty ? 'var(--sr)' : 'var(--sl)';
    for (const [id, size, x, y] of LAYOUT) { const st = I.btn[id].el.style; st.width = st.height = size * cs + 'px'; st[other] = 'auto'; st[side] = `calc(${sv} + ${(x - size / 2) * cs}px)`; st.bottom = `calc(var(--sb) + ${(y - size / 2) * cs}px)`; }
    cancel.style[other] = 'auto'; cancel.style[side] = `calc(${sv} + ${292 * cs}px)`; cancel.style.bottom = `calc(var(--sb) + ${262 * cs}px)`;
    zone.style[other] = '0'; zone.style[side] = 'auto';
    const pr = $('#prompt').style; pr.left = pr.right = 'auto'; pr.transform = ''; if (I.portrait) { pr.left = '50%'; pr.transform = 'translateX(-50%)'; pr.bottom = `calc(var(--sb) + ${300 * cs}px)`; } else { pr[side] = `calc(${sv} + ${300 * cs}px)`; pr.bottom = `calc(var(--sb) + ${120 * cs}px)`; }
    const bb = $('#bossbar').style; if (I.portrait) { bb.top = 'calc(var(--st0) + 62px)'; bb.bottom = 'auto'; bb.left = bb.right = '14%'; } else { bb.top = 'auto'; bb.bottom = 'calc(var(--sb) + 6px)'; bb[side] = `calc(${sv} + ${310 * cs}px)`; bb[other] = `calc(${ov} + ${188 * cs}px)`; }
    I.home = { side: other, x: 105 * cs, y: 100 * cs, ov }; jr = 55 * cs; restJoy();
  };
  function restJoy() { joy.style.left = joy.style.right = 'auto'; joy.style[I.home.side] = `calc(${I.home.ov} + ${I.home.x - 65 * cs}px)`; joy.style.marginLeft = '0'; joy.style.top = 'auto'; joy.style.bottom = `calc(var(--sb) + ${I.home.y - 65 * cs}px)`; joy.style.marginTop = '0'; knob.style.transform = ''; joy.classList.remove('act'); }
  function ev(e) { e.preventDefault(); e.stopPropagation(); }
  // ---- the camera: drag on any empty part of the screen to turn it round the hero (left and right) or tilt it (up and down).
  // Tilted all the way down it looks out over the hero's shoulder to the skyline.
  const ELEV = Math.atan2(11.3, 7.9); I.yaw = 0; I.elev = ELEV; I.sx = I.sy = 0;
  // A direction on the screen (right, down) as a direction on the ground, given which way the camera faces.
  I.rot = (x, y) => { const c = Math.cos(I.yaw), s = Math.sin(I.yaw); return [x * c + y * s, -x * s + y * c]; };
  I.turn = () => { [I.mx, I.my] = I.rot(I.sx, I.sy); };
  // Point and click, as in the old-school game on phones: a tap on the world walks there or does the first thing that can be
  // done to what was tapped; a long press (or a right click) opens the list of everything that can be done to it. A finger
  // that drags turns the camera instead; two fingers pinch to zoom (the mouse wheel does the same).
  // I.onTap(x, y, long) is set by the game.
  let cid = null, cx0 = 0, cy0 = 0, sx0 = 0, sy0 = 0, dragged = false, lpT = null, pin = null; const canvas = $('#c'), pts = new Map();
  I.zoom = 1; const zoomBy = f => { I.zoom = Math.max(0.55, Math.min(1.7, I.zoom * f)); };
  const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('pointerdown', e => {
    if (!I.enabled) return; ev(e); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { canvas.setPointerCapture(e.pointerId); } catch (x) { }
    if (pts.size === 2) { clearTimeout(lpT); lpT = null; cid = null; pin = spread(); return; } // a second finger: pinch, and the first press is no tap
    if (pts.size > 2 || cid != null) return;
    cid = e.pointerId; cx0 = sx0 = e.clientX; cy0 = sy0 = e.clientY; dragged = false;
    if (e.button === 2) { cid = null; if (I.onTap) I.onTap(sx0, sy0, true); return; } // right click: the list at once
    lpT = setTimeout(() => { lpT = null; if (cid === e.pointerId && !dragged) { cid = null; if (I.onTap) I.onTap(sx0, sy0, true); } }, 430);
  });
  addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; }
    if (pin && pts.size === 2 && p) { ev(e); const s = spread(); if (s > 0 && pin > 0) zoomBy(pin / s); pin = s; return; }
    if (e.pointerId !== cid) return; ev(e);
    if (!dragged && Math.hypot(e.clientX - sx0, e.clientY - sy0) < 10) return; // a finger that wobbles is still a tap
    if (!dragged) { dragged = true; clearTimeout(lpT); lpT = null; cx0 = e.clientX; cy0 = e.clientY; }
    I.yaw -= (e.clientX - cx0) * 0.0065; I.elev = Math.max(0.14, Math.min(1.3, I.elev + (e.clientY - cy0) * 0.0045)); cx0 = e.clientX; cy0 = e.clientY; I.turn();
  }, true);
  const cend = (e, cancelled) => {
    pts.delete(e.pointerId); if (pts.size < 2) pin = null;
    if (e.pointerId !== cid) return; cid = null; const wasLp = lpT == null; clearTimeout(lpT); lpT = null;
    if (!cancelled && !dragged && !wasLp && I.onTap) I.onTap(sx0, sy0, false);
  };
  addEventListener('pointerup', e => cend(e, false), true); addEventListener('pointercancel', e => cend(e, true), true);
  canvas.addEventListener('wheel', e => { if (!I.enabled) return; e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  // joystick
  zone.addEventListener('pointerdown', e => {
    ev(e); if (!I.enabled) return; if (jid != null) jdrop(); jid = e.pointerId; try { zone.setPointerCapture(jid); } catch (x) { } // a second press here means the first was lost: start again
    if (S.joystick === 'float') { jx = e.clientX; jy = e.clientY; } else { const r = joy.getBoundingClientRect(); jx = r.left + r.width / 2; jy = r.top + r.height / 2; }
    joy.style.right = joy.style.bottom = 'auto'; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; joy.style.marginLeft = joy.style.marginTop = -65 * cs + 'px'; joy.classList.add('act'); jmove(e);
  });
  function jmove(e) { let dx = e.clientX - jx, dy = e.clientY - jy; const d = Math.hypot(dx, dy); if (d > jr) { dx *= jr / d; dy *= jr / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, d / jr); if (m < 0.14) { I.sx = I.sy = 0; } else { I.sx = dx / jr; I.sy = dy / jr; } I.turn(); }
  const jdrop = () => { jid = null; I.sx = I.sy = I.mx = I.my = 0; restJoy(); }, jend = e => { if (e.pointerId === jid) jdrop(); };
  addEventListener('pointermove', e => { if (e.pointerId === jid) { ev(e); jmove(e); } }, true);
  addEventListener('pointerup', jend, true); addEventListener('pointercancel', jend, true);
  // Every held control, so a press whose release never arrives (a system gesture took the finger, the page lost focus) can be let go.
  held.push(jdrop, () => { cid = null; clearTimeout(lpT); lpT = null; pts.clear(); pin = null; });
  // buttons
  function bind(id, el) {
    // Abilities and the dodge can be aimed by dragging off the button. The dodge is one button: aimed (by dragging it, or by
    // holding the stick) it is a dash that way; pressed with no aim at all it is a backstep.
    let pid = null, x0 = 0, y0 = 0, aiming = false, hot = false, fired = false; const dodge = id === 'dash', slot = id[0] === 'a' && id.length === 2 ? +id[1] : dodge ? 'dash' : -1, aimable = slot !== -1;
    el.addEventListener('pointerdown', e => {
      ev(e); if (!I.enabled) return; if (pid != null) finish(true); pid = e.pointerId; try { el.setPointerCapture(pid); } catch (x) { } // pressed again while still marked held: that hold was lost, so drop it and take this press
      const r = el.getBoundingClientRect(); x0 = r.left + r.width / 2; y0 = r.top + r.height / 2; aiming = false; hot = false; el.classList.add('press');
      fired = false;
      if (id === 'atk') { I.atk = true; I.q.push('atk'); } else if (dodge) { if (Math.hypot(I.mx, I.my) > 0.1) { I.dashAim = null; I.q.push('dash'); fired = true; } } else if (!aimable) I.q.push(id); // with the stick held, the dodge goes at once
    });
    addEventListener('pointermove', e => {
      if (e.pointerId !== pid || !aimable || fired) return; ev(e);
      const dx = e.clientX - x0, dy = e.clientY - y0, d = Math.hypot(dx, dy);
      if (d > 20 * cs) aiming = true;
      if (aiming) { const c = cancel.getBoundingClientRect(); hot = e.clientX > c.left - 8 && e.clientX < c.right + 8 && e.clientY > c.top - 8 && e.clientY < c.bottom + 8; cancel.classList.add('on'); cancel.classList.toggle('hot', hot); if (d > 6) { const [x, z] = I.rot(dx / d, dy / d); I.aim = { slot, x, z, mag: Math.min(1, d / (80 * cs)), hot }; } else I.aim = null; }
    }, true);
    const end = (e, cancelled) => { if (e.pointerId === pid) finish(cancelled); };
    const finish = cancelled => {
      pid = null; el.classList.remove('press');
      if (id === 'atk') I.atk = false;
      else if (dodge) { if (!fired && !cancelled && !(aiming && hot)) { I.dashAim = aiming && I.aim ? { x: I.aim.x, z: I.aim.z } : null; I.q.push('dash'); } I.aim = null; cancel.classList.remove('on', 'hot'); }
      else if (slot >= 0) { if (!cancelled && !(aiming && hot)) I.casts.push(aiming && I.aim ? { slot, x: I.aim.x, z: I.aim.z, mag: I.aim.mag } : { slot }); I.aim = null; cancel.classList.remove('on', 'hot'); }
    };
    addEventListener('pointerup', e => end(e, false), true); addEventListener('pointercancel', e => end(e, true), true); // at window level: the finger may come up anywhere
    held.push(c => { if (pid != null) finish(c); });
    el.addEventListener('contextmenu', ev);
  }
  const dropAll = cancelled => { for (const f of held) f(cancelled); };
  // If every finger is off the glass, nothing can still be held: a missed release is treated as a release.
  for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { if (!e.touches || !e.touches.length) setTimeout(() => dropAll(t === 'touchcancel'), 0); }, true);
  addEventListener('blur', () => dropAll(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) dropAll(true); });
  I.release = () => dropAll(true);
  $('#prompt').addEventListener('pointerdown', e => { ev(e); I.q.push('interact'); });
  $('#pauseBtn').addEventListener('pointerdown', e => { ev(e); I.q.push('pause'); });
  // keyboard
  const KM = { ShiftLeft: 'dash', ShiftRight: 'dash', Space: 'jump', KeyQ: 'flask', Tab: 'lock', KeyE: 'interact', Escape: 'pause', KeyP: 'pause' };
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) I.q.push('pause'); e.preventDefault(); return; }
    if (!I.enabled) return;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return; keys[e.code] = true;
    if (KM[e.code]) I.q.push(KM[e.code]);
    if (e.code === 'KeyJ') { I.atk = true; I.q.push('atk'); }
    if (e.code === 'Digit1') I.casts.push({ slot: 0 }); if (e.code === 'Digit2') I.casts.push({ slot: 1 }); if (e.code === 'Digit3') I.casts.push({ slot: 2 }); if (e.code === 'Digit4') I.casts.push({ slot: 3 });
  });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyJ') I.atk = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; I.atk = false; });
  I.poll = () => {
    if (jid == null) {
      const x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), d = Math.hypot(x, y);
      I.sx = d ? x / d : 0; I.sy = d ? y / d : 0;
    }
    I.turn();
  };
  I.take = name => { const i = I.q.indexOf(name); if (i < 0) return false; I.q.splice(i, 1); return true; };
  I.reset = () => { dropAll(true); I.q.length = 0; I.casts.length = 0; I.atk = false; I.aim = null; I.dashAim = null; I.mx = I.my = I.sx = I.sy = 0; I.yaw = 0; I.elev = ELEV; };
  document.addEventListener('touchstart', e => { if (e.target.closest && !e.target.closest('#tabs,#panel') && (e.target.closest('#hud') || e.target.id === 'c')) e.preventDefault(); }, { passive: false }); // (not on the tabs and the side panel: there a touch must become a click, and a drag must scroll)
  for (const t of ['touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, e => { if (!e.target.closest || !e.target.closest('.scroll,.cscroll,.pbody,.foods,#pcontent,input')) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => e.preventDefault());
  return I;
}
