import { DEFAULT_SETTINGS, freshXp, fixApp, emptyGear, emptyBag, BAG_SIZE, SKILLS, xpFor, SUPPLIES, bagAdd } from './data.js';
const KS = 'testmobile.v1.settings', KSL = 'testmobile.v1.slots', KL = 'testmobile.v1.last';
// Saves made under the old storage name are carried over once.
try { for (const k of ['settings', 'slots', 'last']) { const o = localStorage.getItem('ashenvigil.v1.' + k); if (o != null && localStorage.getItem('testmobile.v1.' + k) == null) localStorage.setItem('testmobile.v1.' + k, o); } } catch (e) { }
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
  // Version 3: one skill per combat style (the old Attack and Strength become Melee, Constitution becomes HP, Defence and
  // Agility are gone), the trades are added, and the save gains a bag and a quest log.
  if (s.v < 3) { const o = s.xp || {}, x = freshXp(); x.melee = (o.attack || 0) + (o.strength || 0); x.ranged = o.ranged || 0; x.magic = o.magic || 0; x.hp = Math.max(xpFor(10), o.constitution || 0); s.xp = x; s.v = 3; }
  for (const k of SKILLS) if (typeof s.xp[k] !== 'number') s.xp[k] = 0;
  if (!Array.isArray(s.bag)) s.bag = emptyBag(); while (s.bag.length < BAG_SIZE) s.bag.push(null);
  if (!s.quests || typeof s.quests !== 'object') s.quests = {};
  if (!Array.isArray(s.taken)) s.taken = [];
  if (!s.flags || typeof s.flags !== 'object') s.flags = {};
  if (!s.flags.forged) s.weapon = 'none'; // a weapon is something you make
  // The odd jobs grew from five stages to seven; a quest begun under the old list is moved to the matching stage.
  { const j = s.quests.jobs; if (j && j.v !== 3) { if (!j.done) j.s = j.s > 0 ? 1 : 0; j.v = 3; } } // the jobs changed order: an unfinished one picks up at the miner
  if (typeof s.coin !== 'number') s.coin = s.embers || 0; delete s.embers;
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
    v: 3, name, created: Date.now(), saved: Date.now(), played: 0, app: fixApp(app), gear: emptyGear(), weapon: 'none',
    xp: freshXp(), coin: 0, flasks: 3, bossDown: false, drop: null, deaths: 0, bag: SUPPLIES.reduce((b, [id, n]) => (bagAdd(b, id, n), b), emptyBag()), quests: {}, taken: []
  };
}
