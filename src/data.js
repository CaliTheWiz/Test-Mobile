// Static game data: skills, gear, abilities, settings defaults
export const SKILLS = ['attack', 'strength', 'defence', 'ranged', 'magic', 'constitution', 'agility'];
export const SKILL_INFO = {
  attack: { name: 'Attack', c: '#c9a35a', l: 'At', d: 'Crit chance with melee' },
  strength: { name: 'Strength', c: '#5fb04f', l: 'St', d: 'Melee damage' },
  defence: { name: 'Defence', c: '#6d9fd6', l: 'De', d: 'Damage reduction' },
  ranged: { name: 'Ranged', c: '#7fb43a', l: 'Ra', d: 'Bow damage' },
  magic: { name: 'Magic', c: '#7a7cf0', l: 'Ma', d: 'Spell damage, mana regen' },
  constitution: { name: 'Constitution', c: '#e0565c', l: 'Co', d: 'Maximum health' },
  agility: { name: 'Agility', c: '#4fb6b0', l: 'Ag', d: 'Stamina pool and regen' },
};
// RuneScape experience curve
const XP = [0, 0];
{ let p = 0; for (let l = 1; l < 99; l++) { p += Math.floor(l + 300 * Math.pow(2, l / 7)); XP[l + 1] = Math.floor(p / 4); } }
export const xpFor = l => XP[Math.max(1, Math.min(99, l))];
export function levelFor(xp) { let l = 1; while (l < 99 && xp >= XP[l + 1]) l++; return l; }
export function combatLevel(lv) {
  const base = 0.25 * (lv.defence + lv.constitution);
  const melee = 0.325 * (lv.attack + lv.strength), rng = 0.325 * 1.5 * lv.ranged, mag = 0.325 * 1.5 * lv.magic;
  return Math.floor(base + Math.max(melee, rng, mag));
}
export function freshXp() { const x = {}; for (const s of SKILLS) x[s] = 0; x.constitution = xpFor(10); return x; }

export const SKIN = ['#f1d0b5', '#e0b48f', '#c68e63', '#9c6a43', '#6e4529', '#4a2e1c'];
export const HAIRC = ['#1c1410', '#4a2e1a', '#8a5a2b', '#c99a4b', '#e6d3a0', '#8c8c8c', '#a33a26', '#e8e8e8'];
export const CLOTH = ['#6b1f24', '#2d3e66', '#2f4a2a', '#4b3524', '#3c2a52', '#7a6a4c', '#1d1b20', '#8a7d68', '#a8506a', '#cfc3a4', '#2f6a66', '#b98a3a'];
export const SHOEC = ['#3a2a1e', '#5b3f29', '#1d1b20', '#7a6a4c'];
// There is one hero, with one look. (The colour lists above are still used to draw him, and will dress NPCs later.)
export function defaultApp() { return { skin: 1, hair: 'short', hairc: 1, face: 0, top: 'shirt', topc: 1, legs: 'trousers', legsc: 7, feet: 'boots', feetc: 0 }; }
// Saves made while there was a character creator carry other looks; they all become the one hero.
export function fixApp() { return defaultApp(); }

// Gear slots. stats: hp, st, mp (flat), def (% reduction), dmg (%), str (stamina regen %), mpr (mana regen %)
export const SLOTS = ['head', 'body', 'legs', 'hands', 'feet', 'back', 'neck', 'ring'];
export const SLOT_NAME = { head: 'Head', body: 'Body', legs: 'Legs', hands: 'Hands', feet: 'Feet', back: 'Back', neck: 'Necklace', ring: 'Ring' };
// Index 0 of every slot is empty. A new character starts with nothing equipped and wears plain clothes.
export const GEAR = {
  head: [{ id: 'none', n: 'Empty' }, { id: 'hood', n: 'Hood', s: { def: 1 } }, { id: 'helm', n: 'Helmet', s: { def: 4, st: -5 } }, { id: 'circlet', n: 'Circlet', s: { mp: 10 } }, { id: 'hat', n: 'Pointed hat', s: { mp: 20, def: -1 } }],
  body: [{ id: 'none', n: 'Empty' }, { id: 'leather', n: 'Leather armor', s: { def: 3, st: 5 } }, { id: 'chain', n: 'Chainmail', s: { def: 7, st: -10 } }, { id: 'robe', n: 'Robe', s: { def: 1, mp: 25 } }],
  legs: [{ id: 'none', n: 'Empty' }, { id: 'leather', n: 'Leather pants', s: { def: 2 } }, { id: 'plate', n: 'Plate legs', s: { def: 4, st: -5 } }],
  hands: [{ id: 'none', n: 'Empty' }, { id: 'gloves', n: 'Gloves', s: { def: 1 } }, { id: 'gauntlets', n: 'Gauntlets', s: { def: 3 } }, { id: 'wraps', n: 'Wraps', s: { mpr: 15 } }],
  feet: [{ id: 'none', n: 'Empty' }, { id: 'sabatons', n: 'Plate boots', s: { def: 3, st: -5 } }],
  back: [{ id: 'none', n: 'Empty' }, { id: 'cape', n: 'Cape', s: { def: 1 } }, { id: 'quiver', n: 'Quiver', s: { dmg: 3 } }, { id: 'tatter', n: 'Mantle', s: { str: 8 } }],
  neck: [{ id: 'none', n: 'Empty' }, { id: 'vigor', n: 'Health necklace', s: { hp: 20 } }, { id: 'sapphire', n: 'Mana necklace', s: { mp: 20 } }, { id: 'ember', n: 'Stamina necklace', s: { st: 15 } }],
  ring: [{ id: 'none', n: 'Empty' }, { id: 'might', n: 'Damage ring', s: { dmg: 8 } }, { id: 'swift', n: 'Stamina ring', s: { str: 20 } }, { id: 'focus', n: 'Mana ring', s: { mpr: 30 } }],
};
export const emptyGear = () => Object.fromEntries(SLOTS.map(s => [s, 0]));
export const STAT_NAME = { hp: 'Health', st: 'Stamina', mp: 'Mana', def: 'Defence %', dmg: 'Damage %', str: 'Stamina regen %', mpr: 'Mana regen %' };
export function gearStats(gear) {
  const t = { hp: 0, st: 0, mp: 0, def: 0, dmg: 0, str: 0, mpr: 0 };
  for (const s of SLOTS) { const it = GEAR[s][gear[s] || 0]; if (it && it.s) for (const k in it.s) t[k] += it.s[k]; }
  return t;
}
export const WEAPONS = ['sword', 'bow', 'magic'];

const I = {
  slash: '<path d="M5 19L19 5M14 5h5v5M7 13l4 4"/>',
  shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 7v10"/>',
  spin: '<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M17 2v4h-4"/><path d="M12 9v6M9 12h6"/>',
  leap: '<path d="M4 20c3-9 9-14 16-14"/><path d="M15 3l5 3-3 5"/><path d="M3 21h8"/>',
  arrow: '<path d="M4 20L20 4M14 4h6v6M4 20l3-1 1-3"/>',
  volley: '<path d="M4 18L18 4M8 20L20 8M3 13L13 3"/>',
  tumble: '<path d="M18 18a7 7 0 1 1 0-12"/><path d="M14 3l4 3-4 3"/><path d="M8 12h12"/>',
  pierce: '<path d="M2 12h18M16 7l5 5-5 5M6 8v8M10 9v6"/>',
  bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  nova: '<path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"/><circle cx="12" cy="12" r="3"/>',
  blink: '<path d="M3 12h4M5 7h5M5 17h5"/><circle cx="16" cy="12" r="5"/>',
  meteor: '<circle cx="15" cy="15" r="5"/><path d="M3 3l8 8M7 3l6 6M3 7l6 6"/>',
  dash: '<path d="M3 17h7M5 12h6M3 7h7"/><path d="M14 5l6 7-6 7"/>',
  cleave: '<path d="M4 20L16 8M13 5l6 6M16 8l4-4"/><path d="M3 9c4-5 11-6 17-2"/>',
  storm: '<path d="M6 3v8M12 2v10M18 3v8M4 9l2 2 2-2M10 10l2 2 2-2M16 9l2 2 2-2"/><path d="M4 19h16M7 16l-1 3M17 16l1 3"/>',
  starfall: '<path d="M12 2l2.2 5.2 5.6.5-4.3 3.7 1.3 5.5L12 14l-4.8 2.9 1.3-5.5L4.2 7.7l5.6-.5z"/><path d="M4 21l3-3M12 22v-3M20 21l-3-3"/>',
  flask: '<path d="M10 3h4M10 3v5L6 16a3 3 0 0 0 3 5h6a3 3 0 0 0 3-5l-4-8V3"/><path d="M8 15h8"/>',
  lock: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
  bow: '<path d="M6 3c10 3 10 15 0 18"/><path d="M6 3v18M6 12h14M16 9l4 3-4 3"/>',
  staff: '<path d="M6 21L16 8"/><circle cx="18" cy="6" r="3"/>',
};
export const ICON = I;

// Abilities. aim: dir | point | none. range in world units.
// Costs: every ability takes mana; basic attacks (and the dodge, in game.js) take stamina.
export const KIT = {
  sword: {
    atk: { icon: I.slash, st: 17, range: 2.4 },
    a: [
      { id: 'rush', n: 'Shield Rush', icon: I.shield, cd: 8, mp: 8, aim: 'dir', range: 5.5 },
      { id: 'whirl', n: 'Whirlwind', icon: I.spin, cd: 10, mp: 12, aim: 'none', range: 3.2 },
      { id: 'leap', n: 'Leap Slam', icon: I.leap, cd: 17, mp: 16, aim: 'point', range: 7, r: 2.8 },
      { id: 'cleave', n: 'Great Cleave', icon: I.cleave, cd: 40, mp: 24, aim: 'dir', range: 6, w: 5, ult: true },
    ]
  },
  bow: {
    atk: { icon: I.arrow, st: 12, range: 15 },
    a: [
      { id: 'volley', n: 'Volley', icon: I.volley, cd: 9, mp: 10, aim: 'dir', range: 12, cone: 0.7 },
      { id: 'tumble', n: 'Tumble Shot', icon: I.tumble, cd: 8, mp: 8, aim: 'dir', range: 12 },
      { id: 'pierce', n: 'Piercing Arrow', icon: I.pierce, cd: 16, mp: 16, aim: 'dir', range: 22, w: 1 },
      { id: 'storm', n: 'Arrow Storm', icon: I.storm, cd: 45, mp: 24, aim: 'point', range: 13, r: 3.6, ult: true },
    ]
  },
  magic: {
    atk: { icon: I.bolt, st: 12, range: 14 },
    a: [
      { id: 'nova', n: 'Frost Nova', icon: I.nova, cd: 12, mp: 12, aim: 'none', range: 4.5 },
      { id: 'blink', n: 'Blink', icon: I.blink, cd: 9, mp: 8, aim: 'dir', range: 6.5 },
      { id: 'meteor', n: 'Meteor', icon: I.meteor, cd: 18, mp: 20, aim: 'point', range: 10, r: 3 },
      { id: 'starfall', n: 'Starfall', icon: I.starfall, cd: 50, mp: 24, aim: 'point', range: 11, r: 4.2, ult: true },
    ]
  },
};

export const DEFAULT_SETTINGS = {
  master: 0.8, music: 0.45, sfx: 0.85, quality: 'auto', fps: false,
  joystick: 'float', ctrl: 1, lefty: false, aim: true, vibrate: true,
  zoom: 1, shake: true, nums: true, bars: true, backstep: 'neutral'
};
