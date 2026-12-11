import { DEFAULT_SETTINGS, freshXp, fixApp, emptyGear } from './data.js';
const KS = 'ashenvigil.v1.settings', KSL = 'ashenvigil.v1.slots', KL = 'ashenvigil.v1.last';
const mem = {};
function get(k) { try { const v = localStorage.getItem(k); return v == null ? mem[k] ?? null : v; } catch (e) { return mem[k] ?? null; } }
function set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { } }
export function loadSettings() {
  let s = {}; try { s = JSON.parse(get(KS) || '{}') || {}; } catch (e) { }
  return Object.assign({}, DEFAULT_SETTINGS, s);
}
export function saveSettings(s) { set(KS, JSON.stringify(s)); }
// Bring a save from an older build up to date. Version 2 dropped starting armour and classes:
// everyone wears plain clothes, nothing is equipped, and the look uses the new design fields.
function upgrade(s) {
  if (!s || typeof s !== 'object') return null;
  if ((s.v || 1) < 2) { if (s.app && s.app.face === 2) s.app.face = 0; s.gear = emptyGear(); s.weapon = s.weapon || 'sword'; delete s.path; s.v = 2; }
  s.app = fixApp(s.app || {});
  return s;
}
export function loadSlots() {
  let a = []; try { a = JSON.parse(get(KSL) || '[]') || []; } catch (e) { }
  while (a.length < 3) a.push(null);
  return a.slice(0, 3).map(upgrade);
}
export function writeSlot(i, data) { const a = loadSlots(); a[i] = data; set(KSL, JSON.stringify(a)); set(KL, String(i)); }
export function deleteSlot(i) { const a = loadSlots(); a[i] = null; set(KSL, JSON.stringify(a)); }
export function lastSlot() { const v = parseInt(get(KL)); const a = loadSlots(); return a[v] ? v : a.findIndex(x => x); }
export function newSave(name, app) {
  return {
    v: 2, name, created: Date.now(), saved: Date.now(), played: 0, app: fixApp(app), gear: emptyGear(), weapon: 'sword',
    xp: freshXp(), embers: 0, flasks: 3, bossDown: false, drop: null, deaths: 0
  };
}
