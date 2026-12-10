// Touch joystick, Wild Rift style skill buttons with drag-to-aim, and keyboard fallback.
import { ICON } from './data.js';
const $ = s => document.querySelector(s);
const LAYOUT = [
  ['atk', 92, 70, 66, 'atk'], ['a0', 62, 172, 48], ['a1', 62, 150, 133], ['a2', 62, 74, 170],
  ['dash', 60, 246, 103, 'small'], ['jump', 54, 212, 177, 'small'], ['block', 54, 149, 228, 'small'], ['flask', 50, 76, 246, 'small'],
  ['lock', 44, 254, 36, 'small'], ['swap', 44, 316, 40, 'small'],
];
export function createInput(S) {
  const I = { mx: 0, my: 0, atk: false, block: false, blockAt: -9, q: [], casts: [], aim: null, enabled: false, btn: {}, now: 0, portrait: false };
  const joy = $('#joy'), knob = $('#knob'), zone = $('#joyZone'), cluster = $('#cluster'), cancel = $('#cancel');
  const keys = {};
  let cs = 1, jid = null, jx = 0, jy = 0, jr = 55;
  for (const [id, , , , cls] of LAYOUT) {
    const el = document.createElement('div'); el.className = 'skb pe ' + (cls || ''); el.dataset.b = id;
    el.innerHTML = `<svg viewBox="0 0 24 24"></svg><div class="cd"></div><div class="cdt"></div><span class="cnt"></span>`;
    cluster.appendChild(el); I.btn[id] = { el, svg: el.firstChild, cd: el.children[1], cdt: el.children[2], cnt: el.children[3], last: {} };
    bind(id, el);
  }
  I.icon = (id, svg) => { const b = I.btn[id]; if (b.last.icon !== svg) { b.svg.innerHTML = svg; b.last.icon = svg; } };
  I.icon('dash', ICON.dash); I.icon('jump', ICON.jump); I.icon('block', ICON.block); I.icon('flask', ICON.flask); I.icon('lock', ICON.lock); I.icon('swap', ICON.swap);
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
    cs = S.ctrl * (I.portrait ? Math.min(1, innerWidth / 520) : Math.min(1, innerHeight / 330));
    document.documentElement.style.setProperty('--cs', cs);
    const side = S.lefty ? 'left' : 'right', other = S.lefty ? 'right' : 'left', sv = S.lefty ? 'var(--sl)' : 'var(--sr)', ov = S.lefty ? 'var(--sr)' : 'var(--sl)';
    for (const [id, size, x, y] of LAYOUT) { const st = I.btn[id].el.style; st.width = st.height = size * cs + 'px'; st[other] = 'auto'; st[side] = `calc(${sv} + ${(x - size / 2) * cs}px)`; st.bottom = `calc(var(--sb) + ${(y - size / 2) * cs}px)`; }
    cancel.style[other] = 'auto'; cancel.style[side] = `calc(${sv} + ${250 * cs}px)`; cancel.style.bottom = `calc(var(--sb) + ${255 * cs}px)`;
    zone.style[other] = '0'; zone.style[side] = 'auto';
    const pr = $('#prompt').style; pr.left = pr.right = 'auto'; pr.transform = ''; if (I.portrait) { pr.left = '50%'; pr.transform = 'translateX(-50%)'; pr.bottom = `calc(var(--sb) + ${300 * cs}px)`; } else { pr[side] = `calc(${sv} + ${300 * cs}px)`; pr.bottom = `calc(var(--sb) + ${120 * cs}px)`; }
    I.home = { side: other, x: 105 * cs, y: 100 * cs, ov }; jr = 55 * cs; restJoy();
  };
  function restJoy() { joy.style.left = joy.style.right = 'auto'; joy.style[I.home.side] = `calc(${I.home.ov} + ${I.home.x - 65 * cs}px)`; joy.style.marginLeft = '0'; joy.style.top = 'auto'; joy.style.bottom = `calc(var(--sb) + ${I.home.y - 65 * cs}px)`; joy.style.marginTop = '0'; knob.style.transform = ''; joy.classList.remove('act'); }
  function ev(e) { e.preventDefault(); e.stopPropagation(); }
  // joystick
  zone.addEventListener('pointerdown', e => {
    ev(e); if (jid != null || !I.enabled) return; jid = e.pointerId; try { zone.setPointerCapture(jid); } catch (x) { }
    if (S.joystick === 'float') { jx = e.clientX; jy = e.clientY; } else { const r = joy.getBoundingClientRect(); jx = r.left + r.width / 2; jy = r.top + r.height / 2; }
    joy.style.right = joy.style.bottom = 'auto'; joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; joy.style.marginLeft = joy.style.marginTop = -65 * cs + 'px'; joy.classList.add('act'); jmove(e);
  });
  function jmove(e) { let dx = e.clientX - jx, dy = e.clientY - jy; const d = Math.hypot(dx, dy); if (d > jr) { dx *= jr / d; dy *= jr / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, d / jr); if (m < 0.14) { I.mx = I.my = 0; } else { I.mx = dx / jr; I.my = dy / jr; } }
  zone.addEventListener('pointermove', e => { if (e.pointerId === jid) { ev(e); jmove(e); } });
  const jend = e => { if (e.pointerId !== jid) return; jid = null; I.mx = I.my = 0; restJoy(); };
  zone.addEventListener('pointerup', jend); zone.addEventListener('pointercancel', jend); zone.addEventListener('lostpointercapture', jend);
  // buttons
  function bind(id, el) {
    let pid = null, x0 = 0, y0 = 0, aiming = false, hot = false; const slot = id[0] === 'a' && id.length === 2 ? +id[1] : -1;
    el.addEventListener('pointerdown', e => {
      ev(e); if (pid != null || !I.enabled) return; pid = e.pointerId; try { el.setPointerCapture(pid); } catch (x) { }
      const r = el.getBoundingClientRect(); x0 = r.left + r.width / 2; y0 = r.top + r.height / 2; aiming = false; hot = false; el.classList.add('press');
      if (id === 'atk') { I.atk = true; I.q.push('atk'); } else if (id === 'block') { I.block = true; I.blockAt = I.now; } else if (slot < 0) I.q.push(id);
    });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== pid || slot < 0) return; ev(e);
      const dx = e.clientX - x0, dy = e.clientY - y0, d = Math.hypot(dx, dy);
      if (d > 20 * cs) aiming = true;
      if (aiming) { const c = cancel.getBoundingClientRect(); hot = e.clientX > c.left - 8 && e.clientX < c.right + 8 && e.clientY > c.top - 8 && e.clientY < c.bottom + 8; cancel.classList.add('on'); cancel.classList.toggle('hot', hot); I.aim = d > 6 ? { slot, x: dx / d, z: dy / d, mag: Math.min(1, d / (80 * cs)), hot } : null; }
    });
    const end = (e, cancelled) => {
      if (e.pointerId !== pid) return; pid = null; el.classList.remove('press');
      if (id === 'atk') I.atk = false; else if (id === 'block') I.block = false;
      else if (slot >= 0) { if (!cancelled && !(aiming && hot)) I.casts.push(aiming && I.aim ? { slot, x: I.aim.x, z: I.aim.z, mag: I.aim.mag } : { slot }); I.aim = null; cancel.classList.remove('on', 'hot'); }
    };
    el.addEventListener('pointerup', e => end(e, false)); el.addEventListener('pointercancel', e => end(e, true));
    el.addEventListener('contextmenu', ev);
  }
  $('#prompt').addEventListener('pointerdown', e => { ev(e); I.q.push('interact'); });
  $('#pauseBtn').addEventListener('pointerdown', e => { ev(e); I.q.push('pause'); });
  // keyboard
  const KM = { ShiftLeft: 'dash', ShiftRight: 'dash', Space: 'jump', KeyQ: 'flask', Tab: 'lock', KeyF: 'swap', KeyE: 'interact', Escape: 'pause', KeyP: 'pause' };
  addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) I.q.push('pause'); e.preventDefault(); return; }
    if (!I.enabled) return;
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return; keys[e.code] = true;
    if (KM[e.code]) I.q.push(KM[e.code]);
    if (e.code === 'KeyJ') { I.atk = true; I.q.push('atk'); }
    if (e.code === 'KeyK') { I.block = true; I.blockAt = I.now; }
    if (e.code === 'Digit1') I.casts.push({ slot: 0 }); if (e.code === 'Digit2') I.casts.push({ slot: 1 }); if (e.code === 'Digit3') I.casts.push({ slot: 2 });
  });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyJ') I.atk = false; if (e.code === 'KeyK') I.block = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; I.atk = I.block = false; });
  I.poll = () => {
    if (jid == null) {
      const x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), d = Math.hypot(x, y);
      I.mx = d ? x / d : 0; I.my = d ? y / d : 0;
    }
  };
  I.take = name => { const i = I.q.indexOf(name); if (i < 0) return false; I.q.splice(i, 1); return true; };
  I.reset = () => { I.q.length = 0; I.casts.length = 0; I.atk = I.block = false; I.aim = null; I.mx = I.my = 0; };
  document.addEventListener('touchstart', e => { if (e.target.closest && (e.target.closest('#hud') || e.target.id === 'c')) e.preventDefault(); }, { passive: false });
  for (const t of ['touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, e => { if (!e.target.closest || !e.target.closest('.scroll,.cscroll,.pbody,input')) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => e.preventDefault());
  return I;
}
