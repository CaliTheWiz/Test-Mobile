// Static game data: skills, gear, abilities, settings defaults
// Skills. Four are for combat, one to a category; the rest are trades. There is no defence skill: defence comes
// from health and from the armour worn.
export const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const SI = {
  melee: '<path d="M20 4L9 15M16 4h4v4M6 12l6 6M8.5 15.5L4 20"/>',
  ranged: '<path d="M6 3c10 3 10 15 0 18"/><path d="M6 3v18M6 12h14M16 9l4 3-4 3"/>',
  magic: '<path d="M5 21L14 9"/><path d="M17 2l1.2 2.8L21 6l-2.8 1.2L17 10l-1.2-2.8L13 6l2.8-1.2z"/>',
  hp: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  woodcutting: '<path d="M5 20L15 6"/><path d="M12.5 9.5c1-3 3.5-5 6.5-5.5 0 3-1.5 6-4 7.5z"/>',
  fishing: '<path d="M3 12c3-4.5 9-5.5 13-2l4-3v10l-4-3c-4 3.5-10 2.5-13-2z"/><path d="M8 11v.5"/>',
  mining: '<path d="M5 20L15 8"/><path d="M7 6c5-3 10-1 12 5"/>',
  cooking: '<path d="M5 10h14v5a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z"/><path d="M3 10h18M9 6c0-1.5 1.5-1.5 1.5-3M13.5 6c0-1.5 1.5-1.5 1.5-3"/>',
  weaponcraft: '<path d="M4 8h13c0 2 1.5 3 4 3-1.5 2-4 3-7 3v3h3v3H6v-3h3v-3c-2.5 0-4-2-5-6z"/>',
  armorcraft: '<path d="M8 3L4 6l2 4v10h12V10l2-4-4-3c-1 2-2 3-4 3s-3-1-4-3z"/><path d="M12 6v14"/>',
  crafting: '<path d="M6 20L15 9"/><path d="M12 6l6 6 3-3-6-6z"/>',
  construction: '<path d="M3 20h18"/><path d="M5 20V10l7-6 7 6v10"/><path d="M10 20v-6h4v6"/>',
  farming: '<path d="M12 21v-9M7 21h10"/><path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6z"/><path d="M12 14c0-3 2.5-5 6-5 0 3-2.5 5-6 5z"/>',
  alchemy: '<path d="M10 3h4M10.5 3v5.5a6 6 0 1 0 3 0V3"/><path d="M7.5 14h9"/>',
};
export const COMBAT = ['melee', 'ranged', 'magic', 'hp'];
export const TRADES = ['woodcutting', 'fishing', 'mining', 'cooking', 'weaponcraft', 'armorcraft', 'crafting', 'construction', 'farming', 'alchemy'];
export const SKILLS = [...COMBAT, ...TRADES];
export const SKILL_INFO = {
  melee: { name: 'Melee', c: '#c9a35a', d: 'Sword damage' },
  ranged: { name: 'Ranged', c: '#7fb43a', d: 'Bow damage' },
  magic: { name: 'Magic', c: '#7a7cf0', d: 'Spell damage, mana' },
  hp: { name: 'HP', c: '#e0565c', d: 'Maximum health' },
  woodcutting: { name: 'Woodcutting', c: '#8a6a3c' },
  fishing: { name: 'Fishing', c: '#5aa7c9' },
  mining: { name: 'Mining', c: '#9a938a' },
  cooking: { name: 'Cooking', c: '#c96a3a' },
  weaponcraft: { name: 'Weapon crafting', c: '#b9b2a6' },
  armorcraft: { name: 'Armor crafting', c: '#8f9fb4' },
  crafting: { name: 'Crafting', c: '#b98a5a' },
  construction: { name: 'Construction', c: '#a8794a' },
  farming: { name: 'Farming', c: '#6fae4a' },
  alchemy: { name: 'Alchemy', c: '#a86ad0' },
};
for (const k of SKILLS) SKILL_INFO[k].i = svg(SI[k]);
// RuneScape experience curve
const XP = [0, 0];
{ let p = 0; for (let l = 1; l < 99; l++) { p += Math.floor(l + 300 * Math.pow(2, l / 7)); XP[l + 1] = Math.floor(p / 4); } }
export const xpFor = l => XP[Math.max(1, Math.min(99, l))];
export function levelFor(xp) { let l = 1; while (l < 99 && xp >= XP[l + 1]) l++; return l; }
// Combat level, after RuneScape's: a quarter of HP, plus the strongest of the three styles.
export function combatLevel(lv) { return Math.floor(0.25 * lv.hp + 0.325 * Math.max(2 * lv.melee, 1.5 * lv.ranged, 1.5 * lv.magic)); }
export function freshXp() { const x = {}; for (const s of SKILLS) x[s] = 0; x.hp = xpFor(10); return x; } // HP starts at 10, as it does there

export const SKIN = ['#f1d0b5', '#e0b48f', '#c68e63', '#9c6a43', '#6e4529', '#4a2e1c'];
export const HAIRC = ['#1c1410', '#4a2e1a', '#8a5a2b', '#c99a4b', '#e6d3a0', '#8c8c8c', '#a33a26', '#e8e8e8'];
export const CLOTH = ['#6b1f24', '#2d3e66', '#2f4a2a', '#4b3524', '#3c2a52', '#7a6a4c', '#1d1b20', '#8a7d68', '#a8506a', '#cfc3a4', '#2f6a66', '#b98a3a'];
export const SHOEC = ['#3a2a1e', '#5b3f29', '#1d1b20', '#7a6a4c'];
// There is one hero, with one look. (The colour lists above are still used to draw him, and will dress NPCs later.)
export function defaultApp() { return { skin: 1, hair: 'short', hairc: 1, face: 0, top: 'shirt', topc: 1, legs: 'trousers', legsc: 7, feet: 'boots', feetc: 0 }; }
// Saves made while there was a character creator carry other looks; they all become the one hero.
export function fixApp() { return defaultApp(); }

// Gear slots. stats: hp, st, mp (flat), def (% reduction), dmg (%), str (stamina regen %), mpr (mana regen %)
export const SLOTS = ['head', 'body', 'legs', 'hands', 'feet', 'back', 'neck', 'ring', 'off']; // off: the off hand (build 80): a spellbook now, shields later
export const SLOT_NAME = { head: 'Head', body: 'Body', legs: 'Legs', hands: 'Hands', feet: 'Feet', back: 'Back', neck: 'Neck', ring: 'Ring', off: 'Off hand' };
// Index 0 of every slot is empty. A new character starts with nothing equipped and wears plain clothes.
export const GEAR = {
  head: [{ id: 'none', n: 'Empty' }, { id: 'hood', n: 'Hood', s: { def: 1 } }, { id: 'helm', n: 'Helmet', s: { def: 4, st: -5 } }, { id: 'circlet', n: 'Circlet', s: { mp: 10 } }, { id: 'hat', n: 'Pointed hat', s: { mp: 20, def: -1 } }],
  body: [{ id: 'none', n: 'Empty' }, { id: 'leather', n: 'Leather armor', s: { def: 3, st: 5 } }, { id: 'chain', n: 'Chainmail', s: { def: 7, st: -10 } }, { id: 'robe', n: 'Robe', s: { def: 1, mp: 25 } }],
  legs: [{ id: 'none', n: 'Empty' }, { id: 'leather', n: 'Leather pants', s: { def: 2 } }, { id: 'plate', n: 'Plate legs', s: { def: 4, st: -5 } }],
  hands: [{ id: 'none', n: 'Empty' }, { id: 'gloves', n: 'Gloves', s: { def: 1 } }, { id: 'gauntlets', n: 'Gauntlets', s: { def: 3 } }, { id: 'wraps', n: 'Wraps', s: { mpr: 15 } }],
  feet: [{ id: 'none', n: 'Empty' }, { id: 'sabatons', n: 'Plate boots', s: { def: 3, st: -5 } }],
  back: [{ id: 'none', n: 'Empty' }, { id: 'cape', n: 'Cape', s: { def: 1 } }, { id: 'quiver', n: 'Quiver', s: { dmg: 3 } }, { id: 'tatter', n: 'Mantle', s: { str: 8 } }, { id: 'crest', n: 'Town cape', s: { def: 2, str: 6 } }],
  neck: [{ id: 'none', n: 'Empty' }, { id: 'vigor', n: 'Health necklace', s: { hp: 20 } }, { id: 'sapphire', n: 'Mana necklace', s: { mp: 20 } }, { id: 'amber', n: 'Stamina necklace', s: { st: 15 } }],
  // The off hand holds a spellbook: the book you hold is the spells you can read (the owner's rule, 2026-12-17). book: whose.
  off: [{ id: 'none', n: 'Empty' }, { id: 'book.human', n: 'Human spellbook', s: { mp: 5 }, book: 'human' }, { id: 'book.elf', n: 'Elven spellbook', s: { mp: 5 }, book: 'elf' },
    /* the other peoples' books (build 84): each is earned from the task at that people's seat */
    ...[['orc', 'Orcish'], ['goblin', 'Goblin'], ['pixie', 'Pixie'], ['imp', 'Imp'], ['giant', 'Giant'], ['rept', 'Reptilian'], ['beast', 'Beastfolk']].map(([k, n]) => ({ id: 'book.' + k, n: n + ' spellbook', s: { mp: 5 }, book: k }))],
  ring: [{ id: 'none', n: 'Empty' }, { id: 'might', n: 'Damage ring', s: { dmg: 8 } }, { id: 'swift', n: 'Stamina ring', s: { str: 20 } }, { id: 'focus', n: 'Mana ring', s: { mpr: 30 } }],
};
// ---------- tiers (T015; the design is docs/GEAR.md). Four are built; the list is made to take more. Names are placeholders.
// lv: the level asked to use it. col: its metal. bar: what it is forged from. wood/logs/wcol: what its bows and staves are of.
// hide/cloth: what its light armour is called. Tier 1 is what the village already made.
export const TIERS = [null,
  { n: 'Copper', lv: 1, col: '#c1693c', bar: 'bar', wood: 'Plain', logs: 'logs', wcol: '#8a6a44', hide: 'Soft leather', hcol: '#8a6240', cloth: 'Plain', ccol: '#b8ad94' },
  { n: 'Bronze', lv: 5, col: '#a9853f', bar: 'bronzebar', wood: 'Oak', logs: 'oaklogs', wcol: '#6e4f2e', hide: 'Leather', hcol: '#6b4a2e', cloth: 'Linen', ccol: '#d8d2c0' },
  { n: 'Iron', lv: 10, col: '#5f646b', bar: 'ironbar', wood: 'Willow', logs: 'willowlogs', wcol: '#a8935e', hide: 'Hard leather', hcol: '#4a3220', cloth: 'Wool', ccol: '#5f6f8c' },
  { n: 'Steel', lv: 20, col: '#98a2ae', bar: 'steelbar', wood: 'Maple', logs: 'maplelogs', wcol: '#d2b98a', hide: 'Studded leather', hcol: '#3a281a', cloth: 'Silk', ccol: '#7a3a5c' },
];
// Armour comes in four weights, each a set of five pieces in every tier. def: how much of plate's protection it gives.
// Each is strong against some blows and weak to others, and heavy armour spoils the aim of bows and spells (as it does
// in old-school RuneScape). req: the skill whose level it asks. as: which of the drawn pieces it looks like.
export const WEIGHTS = {
  plate: { n: 'plate', def: 1, req: 'melee', k: { ds: 1, dp: 0.5, dc: -1 }, s: { st: -2, ra: -1, ma: -1.5 }, mat: 'bar', as: { head: 'helm', body: 'plate', legs: 'plate', hands: 'gauntlets', feet: 'sabatons' }, pn: { head: 'helm', body: 'cuirass', legs: 'greaves', hands: 'gauntlets', feet: 'boots' }, q: { head: 2, body: 4, legs: 3, hands: 2, feet: 2 } },
  mail: { n: 'mail', def: 0.8, req: 'melee', k: { ds: 1, dp: -1, dc: 0 }, s: { ma: -1 }, mat: 'bar', as: { head: 'helm', body: 'chain', legs: 'leather', hands: 'gloves', feet: 'sabatons' }, pn: { head: 'coif', body: 'shirt', legs: 'leggings', hands: 'mittens', feet: 'shoes' }, q: { head: 1, body: 3, legs: 2, hands: 1, feet: 1 } },
  leather: { n: 'leather', def: 0.55, req: 'ranged', k: { ds: -0.5, dp: 0, dc: 0.5 }, s: { ra: 1 }, mat: 'hide', as: { head: 'hood', body: 'leather', legs: 'leather', hands: 'gloves', feet: 'sabatons' }, pn: { head: 'cap', body: 'jerkin', legs: 'trousers', hands: 'gloves', feet: 'boots' }, q: { head: 1, body: 3, legs: 2, hands: 1, feet: 1 } },
  cloth: { n: 'cloth', def: 0.3, req: 'magic', k: { ds: 0, dp: 0, dc: 0 }, s: { ma: 1.5, mp: 4 }, mat: 'wool', as: { head: 'hat', body: 'robe', legs: 'leather', hands: 'wraps', feet: 'sabatons' }, pn: { head: 'hat', body: 'robe', legs: 'skirts', hands: 'wraps', feet: 'slippers' }, q: { head: 1, body: 3, legs: 2, hands: 1, feet: 1 } },
};
const SLOT_F = { head: 1, body: 2, legs: 1.5, hands: 0.75, feet: 0.75 }, SLOT_LV = { head: 0, body: 4, legs: 2, hands: 0, feet: 1 };
export const ARMOUR_MAKE = []; // how each piece is made (joined to MAKE below)
for (let t = 1; t < TIERS.length; t++) for (const w in WEIGHTS) for (const slot in SLOT_F) {
  const W = WEIGHTS[w], T = TIERS[t], f = SLOT_F[slot], s = { def: Math.max(1, Math.round((1.7 + t) * f * W.def)) }, sc = 0.5 + 0.5 * t;
  for (const k in W.k) { const v = Math.round(W.k[k] * f * sc); if (v) s[k] = v; } for (const k in W.s) { const v = Math.round(W.s[k] * f * (k === 'st' ? 1 : sc)); if (v) s[k] = v; }
  const mat = w === 'plate' || w === 'mail' ? T.n : w === 'leather' ? T.hide : T.cloth, n = `${mat}${w === 'plate' || w === 'mail' ? ' ' + W.n : ''} ${W.pn[slot]}`, id = w + t;
  GEAR[slot].push({ id, n, s, as: W.as[slot], lootAs: w === 'plate' && slot === 'body' ? 'chain' : w === 'mail' && slot === 'legs' ? 'plate' : null, tier: t, wt: w, req: { [W.req]: T.lv }, tint: w === 'leather' ? T.hcol : w === 'cloth' ? T.ccol : T.col });
  const metal = W.mat === 'bar'; ARMOUR_MAKE.push({ st: metal ? 'anvil' : 'bench', id: slot + '.' + id, needs: { [metal ? T.bar : W.mat]: W.q[slot] * (metal ? 1 : t) }, skill: 'armorcraft', lv: Math.max(1, T.lv + SLOT_LV[slot] - (t === 1 ? 0 : 0)), xp: 18 * W.q[slot] * t, tier: t });
}
export const emptyGear = () => Object.fromEntries(SLOTS.map(s => [s, s === 'off' ? 1 : 0])); // (a new hero holds the human spellbook)
export const STAT_NAME = { hp: 'Health', st: 'Stamina', mp: 'Mana', def: 'Defence %', dmg: 'Damage %', str: 'Stamina regen %', mpr: 'Mana regen %', ra: 'Ranged aim %', ma: 'Magic aim %', ds: 'Against slash %', dp: 'Against pierce %', dc: 'Against crush %' };
export function gearStats(gear) {
  const t = { hp: 0, st: 0, mp: 0, def: 0, dmg: 0, str: 0, mpr: 0, ra: 0, ma: 0, ds: 0, dp: 0, dc: 0 };
  for (const s of SLOTS) { const it = GEAR[s][gear[s] || 0]; if (it && it.s) for (const k in it.s) t[k] += it.s[k]; }
  return t;
}

// ---------- items and the bag
// Every piece of gear is an item, named "<slot>.<id>". Other things are added to ITEMS below. Descriptions stay short.
const II = {
  head: '<path d="M5 14a7 7 0 0 1 14 0v4H5z"/><path d="M12 7v7M5 14h14"/>',
  body: SI.armorcraft,
  legs: '<path d="M7 3h10l1 18h-4l-2-11-2 11H6z"/>',
  hands: '<path d="M8 21v-5l-2.5-3.5a1.5 1.5 0 0 1 2.3-1.9L9 12V6.5a3 3 0 0 1 6 0V10a2 2 0 0 1 3 1.8V15l-1 6z"/>',
  feet: '<path d="M8 3h6v10l5 3a2 2 0 0 1 1 1.7V20H8z"/><path d="M8 16h5"/>',
  back: '<path d="M8 3h8l4 18c-3-1.5-5-1.5-8 0-3-1.5-5-1.5-8 0z"/>',
  neck: '<path d="M5 4c0 7 3 11 7 11s7-4 7-11"/><path d="M12 15l2.5 3-2.5 3-2.5-3z"/>',
  ring: '<circle cx="12" cy="14" r="6"/><path d="M9.5 8.5L12 4l2.5 4.5"/>',
  bone: '<path d="M7.5 16.5l9-9"/><circle cx="5.6" cy="16.2" r="1.9"/><circle cx="7.8" cy="18.4" r="1.9"/><circle cx="16.2" cy="5.6" r="1.9"/><circle cx="18.4" cy="7.8" r="1.9"/>',
};
const STAT_WORD = { hp: 'health', st: 'stamina', mp: 'mana', def: '% defence', dmg: '% damage', str: '% stamina regen', mpr: '% mana regen', ra: '% ranged aim', ma: '% magic aim', ds: '% vs slash', dp: '% vs pierce', dc: '% vs crush' };
const statLine = s => Object.entries(s || {}).map(([k, v]) => `${v > 0 ? '+' : '−'}${Math.abs(v)}${STAT_WORD[k][0] === '%' ? '' : ' '}${STAT_WORD[k]}`).join(' · ');
export const BAG_SIZE = 32;
export const ITEMS = {};
for (const s of SLOTS) GEAR[s].forEach((g, gi) => { if (gi) ITEMS[s + '.' + g.id] = { n: g.n, i: svg(II[s] || II.neck), slot: s, gi, d: statLine(g.s) + (g.req ? ' · needs ' + Object.entries(g.req).map(([k, v]) => k + ' ' + v).join(', ') : ''), ...(g.tier ? { tier: g.tier, req: g.req, model: { base: s + '.' + (g.lootAs || g.as), tint: g.tint, wt: g.wt } } : {}) }; });
ITEMS.bone = { n: 'Bone', i: svg(II.bone), stack: true, d: 'Old and dry.' };
// Plain things, plainly named. tool: what it lets you do. eat: health restored. All names are placeholders.
const IT = {
  hatchet: '<path d="M5 20L15 6"/><path d="M12.5 9.5c1-3 3.5-5 6.5-5.5 0 3-1.5 6-4 7.5z"/>',
  pickaxe: '<path d="M5 20L15 8"/><path d="M7 6c5-3 10-1 12 5"/>',
  rod: '<path d="M4 20L19 4"/><path d="M19 4v9"/><path d="M19 13c0 2-2 2-2 0"/>',
  tinderbox: '<path d="M4 9h16v10H4z"/><path d="M4 9l2-4h12l2 4M10 13h4"/>',
  sword: '<path d="M5 19l3-3 9-11 2 0 0 2-11 9z"/><path d="M6 14l4 4"/>',
  bow: '<path d="M7 3c8 3 8 15 0 18"/><path d="M7 3v18"/><path d="M7 12h12"/>',
  staff: '<path d="M8 21L15 7"/><circle cx="16" cy="5" r="2.5"/>',
  spade: '<path d="M12 3v11"/><path d="M9 3h6"/><path d="M8 14h8v3c0 3-2 4-4 4s-4-1-4-4z"/>',
  hammer: '<path d="M7 21L14 9"/><path d="M9 4l9 5-2 4-9-5z"/><path d="M18 9l2 2"/>',
  saw: '<path d="M3 15l14-9 2 3-13 9z"/><path d="M6 18l1-2 1 2 1-2 1 2 1-2 1 2"/><path d="M17 6l3-2 1 3-2 2"/>',
  bowl: '<path d="M3 10h18c0 5-4 9-9 9s-9-4-9-9z"/><path d="M9 19h6"/>',
  bucket: '<path d="M5 8l2 12h10l2-12z"/><path d="M5 8c0-5 14-5 14 0"/><path d="M6 13h12"/>',
  mug: '<path d="M6 6h10v13H6z"/><path d="M16 9h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2"/>',
  candle: '<path d="M9 10h6v10H9z"/><path d="M12 10V7"/><path d="M12 7c-2-2 0-3 0-5 2 2 2 3 0 5z"/><path d="M6 20h12"/>',
  rope: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3.5"/><path d="M17 17l3 4"/>',
  sickle: '<path d="M6 21l4-6"/><path d="M10 15c-4-7 3-13 10-10-6 0-9 5-7 9z"/>',
  wheat: '<path d="M12 21V8"/><path d="M12 8c-2-1-2-3 0-5 2 2 2 4 0 5z"/><path d="M12 12c-3 0-4-2-4-4 3 0 4 2 4 4zM12 12c3 0 4-2 4-4-3 0-4 2-4 4zM12 16c-3 0-4-2-4-4 3 0 4 2 4 4zM12 16c3 0 4-2 4-4-3 0-4 2-4 4z"/>',
  cabbage: '<circle cx="12" cy="12" r="8"/><path d="M12 4c-3 4-3 12 0 16M12 4c3 4 3 12 0 16M5 9c4 2 10 2 14 0"/>',
  berries: '<circle cx="8" cy="15" r="3"/><circle cx="15" cy="16" r="3"/><circle cx="12" cy="10" r="3"/><path d="M12 7c0-2 1-3 3-4"/>',
  herb: '<path d="M12 21v-9"/><path d="M12 12c-5 0-6-4-6-7 5 0 6 4 6 7zM12 14c5 0 6-4 6-7-5 0-6 4-6 7z"/>',
  bread: '<path d="M4 14c0-5 3-8 8-8s8 3 8 8c0 2-1 4-3 4H7c-2 0-3-2-3-4z"/><path d="M9 9l1 3M13 8l1 3"/>',
  logs: '<path d="M3 15h14a3 3 0 0 0 0-6H3a3 3 0 0 0 0 6z"/><path d="M3 9a3 3 0 0 1 0 6M9 12h5"/>',
  ore: '<path d="M4 17l3-8 5-3 6 3 2 7-5 3H8z"/><path d="M10 10l3 2M9 15h3"/>',
  fish: '<path d="M3 12c3-4.5 9-5.5 13-2l4-3v10l-4-3c-4 3.5-10 2.5-13-2z"/><path d="M8 11v.5"/>',
  stew: '<path d="M3 11h18a9 7 0 0 1-18 0z"/><path d="M9 7c0-1.5 1.5-1.5 1.5-3M14 7c0-1.5 1.5-1.5 1.5-3"/>',
  pelt: '<path d="M5 8c3-3 11-3 14 0l-1 9c-2 2-10 2-12 0z"/><path d="M19 13c2 1 2 4 0 6"/>',
  meat: '<path d="M6 9c0-3 5-5 9-3s5 7 2 10-8 2-10-1-1-4-1-6z"/><circle cx="12" cy="12" r="2"/>',
  feather: '<path d="M19 5c-7 0-12 5-13 13"/><path d="M19 5c0 7-4 11-10 12"/><path d="M6 18l-2 2"/>',
  bar: '<path d="M6 9h12l3 7H3z"/><path d="M6 9l2-2h8l2 2"/>',
  key: '<circle cx="7" cy="12" r="3.5"/><path d="M10.5 12H21M17 12v3M20 12v2"/>',
  package: '<path d="M4 8h16v12H4z"/><path d="M4 8l2-4h12l2 4M12 4v16M4 14h16"/><circle cx="12" cy="14" r="2"/>',
};
Object.assign(ITEMS, {
  hatchet: { n: 'Hatchet', i: svg(IT.hatchet), tool: 'chop', d: 'Cuts wood.' },
  pickaxe: { n: 'Pickaxe', i: svg(IT.pickaxe), tool: 'mine', d: 'Breaks rock.' },
  rod: { n: 'Fishing rod', i: svg(IT.rod), tool: 'fish', d: 'Line and hook.' },
  tinderbox: { n: 'Tinderbox', i: svg(IT.tinderbox), tool: 'light', d: 'Lights logs.' },
  bread: { n: 'Bread', i: svg(IT.bread), stack: true, eat: 15, d: 'A day old.' },
  logs: { n: 'Logs', i: svg(IT.logs), stack: true, d: 'Burns well.' },
  oaklogs: { n: 'Oak logs', i: svg(IT.logs), stack: true, d: 'Heavy, close-grained.' }, willowlogs: { n: 'Willow logs', i: svg(IT.logs), stack: true, d: 'Light and springy.' }, maplelogs: { n: 'Maple logs', i: svg(IT.logs), stack: true, d: 'Pale and hard.' }, yewlogs: { n: 'Yew logs', i: svg(IT.logs), stack: true, d: 'Red at the heart.' },
  wheat: { n: 'Wheat', i: svg(IT.wheat), stack: true, d: 'A sheaf, ripe.' }, cabbage: { n: 'Cabbage', i: svg(IT.cabbage), stack: true, eat: 8, d: 'Squeaks when cut.' }, berries: { n: 'Berries', i: svg(IT.berries), stack: true, eat: 4, d: 'Sharp, then sweet.' }, herb: { n: 'Herbs', i: svg(IT.herb), stack: true, d: 'Smells of summer.' },
  'w.sword': { n: 'Copper sword', i: svg(IT.sword), wield: 'sword', d: 'Forged by hand.' }, 'w.bow': { n: 'Shortbow', i: svg(IT.bow), wield: 'bow', d: 'Springy.' }, 'w.staff': { n: 'Staff', i: svg(IT.staff), wield: 'magic', d: 'Hums a little.' },
  tonic: { n: 'Tonic', i: svg(IT.herb), stack: true, eat: 60, d: 'Bitter. Mends you.' },
  spade: { n: 'Spade', i: svg(IT.spade), d: 'For digging.' }, hammer: { n: 'Hammer', i: svg(IT.hammer), d: 'For nails and iron.' }, saw: { n: 'Saw', i: svg(IT.saw), d: 'For boards.' }, sickle: { n: 'Sickle', i: svg(IT.sickle), d: 'For reaping.' },
  bowl: { n: 'Bowl', i: svg(IT.bowl), stack: true, d: 'Turned wood.' }, bucket: { n: 'Bucket', i: svg(IT.bucket), d: 'Holds water.' }, mug: { n: 'Mug', i: svg(IT.mug), stack: true, d: 'Empty.' }, candle: { n: 'Candle', i: svg(IT.candle), stack: true, d: 'Tallow.' }, rope: { n: 'Rope', i: svg(IT.rope), stack: true, d: 'A good length.' },
  ore: { n: 'Copper ore', i: svg(IT.ore), stack: true, d: 'Green-veined rock.' },
  trout: { n: 'Raw trout', i: svg(IT.fish), stack: true, d: 'Needs a fire.' },
  /* what the wide world yields above the first lands (build 90): two more fish, and three things from the rock that nothing is made of yet */
  salmon: { n: 'Raw salmon', i: svg(IT.fish), stack: true, d: 'From colder water. Needs a fire.' }, seafish: { n: 'Raw sea fish', i: svg(IT.fish), stack: true, d: 'From salt water. Needs a fire.' }, cookedsalmon: { n: 'Salmon', i: svg(IT.fish), stack: true, eat: 45, d: 'Pink and rich.' }, cookedseafish: { n: 'Sea fish', i: svg(IT.fish), stack: true, eat: 60, d: 'Firm white flesh.' },
  silverore: { n: 'Silver ore', i: svg(IT.ore), stack: true, d: 'Bright in the rock.', model: { base: 'ore', tint: '#d8dce4', wt: 'all' } }, goldore: { n: 'Gold ore', i: svg(IT.ore), stack: true, d: 'Heavy and yellow.', model: { base: 'ore', tint: '#e8c040', wt: 'all' } }, gemstone: { n: 'Rough gem', i: svg(IT.ore), stack: true, d: 'Uncut. It catches the light.', model: { base: 'ore', tint: '#7ad0e0', wt: 'all' } },
  cooked: { n: 'Trout', i: svg(IT.fish), stack: true, eat: 30, d: 'Cooked through.' },
  burnt: { n: 'Burnt fish', i: svg(IT.fish), stack: true, d: 'Ruined.' },
  roastfowl: { n: 'Roast chicken', i: svg(IT.meat), stack: true, eat: 25, d: 'Cooked through.' }, roastmutton: { n: 'Roast mutton', i: svg(IT.meat), stack: true, eat: 40, d: 'Cooked through.' }, roastbeef: { n: 'Roast beef', i: svg(IT.meat), stack: true, eat: 55, d: 'Cooked through.' }, burntmeat: { n: 'Burnt meat', i: svg(IT.meat), stack: true, d: 'Ruined.' },
  stew: { n: 'Stew', i: svg(IT.stew), stack: true, eat: 40, d: 'Still warm.' },
  pelt: { n: 'Fox pelt', i: svg(IT.pelt), stack: true, d: 'Thick winter fur.' },
  boarmeat: { n: 'Raw boar', i: svg(IT.meat), stack: true, d: 'Wants cooking.' }, roastboar: { n: 'Roast boar', i: svg(IT.meat), stack: true, eat: 50, d: 'Cooked through.' }, bearmeat: { n: 'Raw bear', i: svg(IT.meat), stack: true, d: 'Wants long cooking.' }, roastbear: { n: 'Roast bear', i: svg(IT.meat), stack: true, eat: 70, d: 'Cooked through.' }, tusk: { n: 'Boar tusk', i: svg(IT.bone), stack: true, d: 'Curved and yellow.' }, bearpelt: { n: 'Bear pelt', i: svg(IT.pelt), stack: true, d: 'Very heavy.' },
  beef: { n: 'Raw beef', i: svg(IT.meat), stack: true, d: 'Wants cooking.' }, hide: { n: 'Cowhide', i: svg(IT.pelt), stack: true, d: 'Heavy and stiff.' }, mutton: { n: 'Raw mutton', i: svg(IT.meat), stack: true, d: 'Wants cooking.' }, wool: { n: 'Wool', i: svg(IT.pelt), stack: true, d: 'Greasy to the touch.' }, fowl: { n: 'Raw chicken', i: svg(IT.meat), stack: true, d: 'Wants cooking.' }, feather: { n: 'Feathers', i: svg(IT.feather), stack: true, d: 'A handful.' },
  bar: { n: 'Copper bar', i: svg(IT.bar), stack: true, d: 'Ready for the anvil.' },
  key: { n: 'Brass key', i: svg(IT.key), d: 'Small. Well used.' },
  package: { n: 'Sealed package', i: svg(IT.package), d: 'A tower pressed in the wax.' },
});
// ---------- weapon classes (T015). Within a tier every class is about as strong: the most it hits goes with how slowly it
// strikes, so damage over time is level. They differ in speed (ticks between blows), reach, the kind of blow (slash, pierce,
// crush: beasts are weak to some and tough against others), and aim. wield: which of the three ways of fighting it is.
// q: bars or logs it takes. two: both hands (for when shields come).
export const WCLASS = {
  dagger: { n: 'dagger', wield: 'sword', ticks: 3, reach: 1.0, kind: 'pierce', acc: 0.04, q: 1 },
  sword: { n: 'sword', wield: 'sword', ticks: 4, reach: 1.25, kind: 'slash', acc: 0, q: 1 },
  scimitar: { n: 'curved sword', wield: 'sword', ticks: 4, reach: 1.25, kind: 'slash', acc: 0.05, q: 2 },
  rapier: { n: 'thrusting sword', wield: 'sword', ticks: 4, reach: 1.7, kind: 'pierce', acc: 0.03, q: 2 },
  axe: { n: 'axe', wield: 'sword', ticks: 5, reach: 1.25, kind: 'slash', acc: -0.03, hit: 1, q: 2 },
  mace: { n: 'mace', wield: 'sword', ticks: 5, reach: 1.25, kind: 'crush', acc: 0, q: 2 },
  spear: { n: 'spear', wield: 'sword', ticks: 5, reach: 2.3, kind: 'pierce', acc: 0, q: 1, haft: 1 },
  greatsword: { n: 'greatsword', wield: 'sword', ticks: 6, reach: 1.8, kind: 'slash', acc: 0, q: 3, two: 1 },
  warhammer: { n: 'great hammer', wield: 'sword', ticks: 7, reach: 1.4, kind: 'crush', acc: -0.02, hit: 1, q: 3, two: 1 },
  halberd: { n: 'halberd', wield: 'sword', ticks: 6, reach: 2.3, kind: 'slash', acc: -0.02, q: 2, haft: 1, two: 1 },
  claws: { n: 'claws', wield: 'sword', ticks: 3, reach: 0.9, kind: 'slash', acc: 0.02, q: 2 },
  shortbow: { n: 'shortbow', wield: 'bow', ticks: 3, reach: 7, kind: 'pierce', acc: 0, q: 2, wood: 1 },
  longbow: { n: 'longbow', wield: 'bow', ticks: 5, reach: 9, kind: 'pierce', acc: 0.02, q: 3, wood: 1, two: 1 },
  crossbow: { n: 'crossbow', wield: 'bow', ticks: 6, reach: 8, kind: 'pierce', acc: 0.06, q: 1, haft: 2 },
  knives: { n: 'throwing knives', wield: 'bow', ticks: 3, reach: 5, kind: 'slash', acc: 0.03, q: 1 },
  staff: { n: 'staff', wield: 'magic', ticks: 5, reach: 7.5, kind: 'magic', acc: 0, q: 2, wood: 1, feather: 2 },
  wand: { n: 'wand', wield: 'magic', ticks: 4, reach: 6, kind: 'magic', acc: 0.02, q: 1, wood: 1, feather: 1 },
};
const STYLE_SKILL = { sword: 'melee', bow: 'ranged', magic: 'magic' }, OLD_ID = { sword: 'w.sword', shortbow: 'w.bow', staff: 'w.staff' };
export const weaponId = (cls, t) => t === 1 && OLD_ID[cls] ? OLD_ID[cls] : `w.${cls}.${t}`; // the three the village made keep their old names
const wLine = (C, t, req, perk) => `${C.ticks} ticks · ${C.kind} · reach ${C.reach}${req ? ' · needs ' + req[0] + ' ' + req[1] : ''}${perk ? ' · ' + perk : ''}`;
export const WEAPON_MAKE = [];
for (let t = 1; t < TIERS.length; t++) for (const cls in WCLASS) {
  const C = WCLASS[cls], T = TIERS[t], id = weaponId(cls, t), skill = STYLE_SKILL[C.wield], lv = T.lv + (C.two && t > 1 ? 2 : 0), old = ITEMS[id];
  const base = { n: old ? old.n : `${C.wood ? T.wood : T.n} ${C.n}`, i: svg(IT[C.wield === 'magic' ? 'staff' : C.wield]), wield: C.wield, cls, tier: t, req: [skill, lv], d: wLine(C, t, lv > 1 ? [skill, lv] : null), model: { cls, tint: T.col, wood: T.wcol } };
  ITEMS[id] = base;
  const needs = C.wood ? { [T.logs]: C.q } : { [T.bar]: C.q }; if (C.haft) needs[T.logs] = C.haft; if (C.feather) needs.feather = C.feather;
  const made = C.wood ? { st: 'bench', tool: 'saw', skill: 'crafting' } : { st: 'anvil', skill: 'weaponcraft' };
  if (!old) WEAPON_MAKE.push({ ...made, id, needs, lv: Math.max(1, lv - (t === 1 ? 0 : 1)), xp: 25 * C.q * t, tier: t });
  // Reinforcing (going up without changing weapon): +1 to +3 at the same station, for more of its own material. +3 is as good as the next tier, plain.
  for (let k = 1; k <= 3; k++) { const pid = id + '+' + k; ITEMS[pid] = { ...base, n: base.n + ' +' + k, plus: k, d: base.d + ' · reinforced' };
    WEAPON_MAKE.push({ ...made, id: pid, needs: { [k === 1 ? id : id + '+' + (k - 1)]: 1, [C.wood ? T.logs : T.bar]: k }, lv: Math.max(1, lv + k), xp: 20 * k * t, tier: t, plus: k }); }
}
// Uniques: one-off pieces outside the tiers, each from one great beast, each with one thing no ordinary piece has.
// They are never simply the biggest number. Names say what they are and no more; their stories are the owner's.
export const UNIQUES = {
  'w.u.fang': { n: 'Great wolf fang', cls: 'dagger', tier: 3, perk: { leech: 2 }, say: 'a kill mends you 2' },
  'w.u.tusk': { n: 'Great boar tusk spear', cls: 'spear', tier: 3, perk: { first: 1 }, say: 'its first blow at a foe never misses' },
  'w.u.claw': { n: 'Great bear claws', cls: 'claws', tier: 3, perk: { beasts: 2 }, say: 'hits beasts 2 harder' },
};
for (const id in UNIQUES) { const U = UNIQUES[id], C = WCLASS[U.cls]; ITEMS[id] = { n: U.n, i: svg(IT.sword), wield: C.wield, cls: U.cls, tier: U.tier, unique: 1, perk: U.perk, req: ['melee', TIERS[U.tier].lv], d: wLine(C, U.tier, ['melee', TIERS[U.tier].lv], U.say), model: { cls: U.cls, tint: '#d8ceb6', wood: '#3a281a' } }; }
// ores and bars above copper
Object.assign(ITEMS, {
  tin: { n: 'Tin ore', i: svg(IT.ore), stack: true, d: 'Pale, soft rock.', model: { base: 'ore', tint: '#b9c0c4', wt: 'all' } }, ironore: { n: 'Iron ore', i: svg(IT.ore), stack: true, d: 'Rust-red and heavy.', model: { base: 'ore', tint: '#8a4a36', wt: 'all' } }, coal: { n: 'Coal', i: svg(IT.ore), stack: true, d: 'Black. Burns hot.', model: { base: 'ore', tint: '#2a2a2e', wt: 'all' } },
  bronzebar: { n: 'Bronze bar', i: svg(IT.bar), stack: true, d: 'Copper and tin.', model: { base: 'bar', tint: TIERS[2].col, wt: 'all' } }, ironbar: { n: 'Iron bar', i: svg(IT.bar), stack: true, d: 'Grey and hard.', model: { base: 'bar', tint: TIERS[3].col, wt: 'all' } }, steelbar: { n: 'Steel bar', i: svg(IT.bar), stack: true, d: 'Iron made harder.', model: { base: 'bar', tint: TIERS[4].col, wt: 'all' } },
});
// ---------- magic by spellbooks (T016, T033; docs/MAGIC.md). The owner's rule: magic is read from a book and channelled
// through something. The book held in the off hand is the spells you can read; a staff or wand in the other hand channels
// the bolts. Every spell of the book is shown on its page; one is castable once the Magic level is reached (and, for a
// teleport, once its waystone is yours). Which race's magic is like what is the owner's to say: names are placeholders.
// kind: bolt (cast at a foe on the tick, in place of the staff's plain bolt), self (on yourself), place (to a waystone).
// ticks: how long a bolt takes to gather (struck while a long one gathers, it is lost).
export const SCHOOLS = { human: { n: 'Human spellbook', col: '#bfe6ff', cover: '#3f6f9a' }, elf: { n: 'Elven spellbook', col: '#9ad08a', cover: '#4d7a42' }, orc: { n: 'Orcish spellbook', col: '#e06a4a', cover: '#7a2a20', seat: 'J4' }, goblin: { n: 'Goblin spellbook', col: '#c8c05a', cover: '#6a6a2a', seat: 'J1' }, pixie: { n: 'Pixie spellbook', col: '#e8a0e8', cover: '#8a4a9a', seat: 'B1' },
  imp: { n: 'Imp spellbook', col: '#ff8a30', cover: '#3a2a2a', seat: 'H1' }, giant: { n: 'Giant spellbook', col: '#c8d4e0', cover: '#6a7480', seat: 'F1' }, rept: { n: 'Reptilian spellbook', col: '#5ad0b0', cover: '#1f6a5a', seat: 'I9' }, beast: { n: 'Beastfolk spellbook', col: '#e0b060', cover: '#8a5a2a', seat: 'A9' } };
SCHOOLS.elf.seat = 'B4';
const SP = (col, body) => `<svg class="sic" viewBox="0 0 24 24" fill="${col}" stroke="#14100a" stroke-width="1.1" stroke-linejoin="round">${body}</svg>`;
export const SPELLS = {
  'h.bolt': { school: 'human', n: 'Force bolt', lv: 1, mp: 3, kind: 'bolt', mult: 1.4, ticks: 5, d: 'Hits harder than the staff alone.', i: SP('#bfe6ff', '<path d="M4 13l9-9-2 6h9l-9 9 2-6z"/>') },
  'h.home': { school: 'human', n: 'Way to the farm town', lv: 1, mp: 30, kind: 'place', way: 'village', d: 'Carries you to the farm town\'s waystone.', i: SP('#e8d9a8', '<path d="M3 12l9-8 9 8h-3v8h-4v-5h-4v5H6v-8z"/>') },
  'h.ward': { school: 'human', n: 'Ward', lv: 4, mp: 8, kind: 'self', ward: 15, last: 30, d: '+15% defence for 30 ticks.', i: SP('#8fb8e8', '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>') },
  'h.city': { school: 'human', n: 'Way to the city', lv: 5, mp: 30, kind: 'place', way: 'city', d: 'Carries you to the city\'s waystone.', i: SP('#d8ceb6', '<path d="M4 21V8h2.5V5h2v3h2.5V5h2v3h2.5V5h2v3H20v13h-5v-5h-4v5z"/>') },
  'h.mend': { school: 'human', n: 'Mend', lv: 8, mp: 10, kind: 'self', heal: 3, d: 'Mends 3 health, more with level.', i: SP('#f08a8a', '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>') },
  'h.bind': { school: 'human', n: 'Bind', lv: 14, mp: 6, kind: 'bolt', mult: 0.6, ticks: 5, hold: 5, d: 'Holds a foe back for 5 ticks.', i: SP('#bfe6ff', '<path fill-rule="evenodd" d="M12 3a9 9 0 110 18 9 9 0 010-18zm0 4.5a4.5 4.5 0 100 9 4.5 4.5 0 000-9z"/><circle cx="12" cy="12" r="2"/>') },
  'h.heath': { school: 'human', n: 'Way to the north heath', lv: 15, mp: 30, kind: 'place', way: 'heath', d: 'Carries you to the heath\'s waystone, once it is mended.', i: SP('#b0b6bd', '<path d="M3 21V10h4.5v11zm6.8 0V4h4.4v17zm6.7 0v-8H21v8z"/>') },
  'h.lance': { school: 'human', n: 'Force lance', lv: 22, mp: 7, kind: 'bolt', mult: 2.1, ticks: 7, d: 'Slow to gather. Hits hard.', i: SP('#e8f6ff', '<path d="M3 21l2-8L15 3h6v6L11 19z"/>') },
  'e.dart': { school: 'elf', n: 'Thorn dart', lv: 10, mp: 3, kind: 'bolt', mult: 1.25, ticks: 5, reach: 10.5, d: 'Flies far.', i: SP('#9ad08a', '<path d="M3 21L13 7l-.5 4.5L21 3l-5 12-2.5-3.5z"/>') },
  'e.grow': { school: 'elf', n: 'Regrowth', lv: 12, mp: 8, kind: 'self', regrow: 1, every: 3, last: 30, d: 'Mends 1 health every 3 ticks, for 30.', i: SP('#7fd06a', '<path d="M4 20C4 9 10 4 20 4c0 10-5 16-16 16z"/><path fill="none" d="M6 18l9-9"/>') },
  'e.root': { school: 'elf', n: 'Root', lv: 16, mp: 7, kind: 'bolt', mult: 0.5, ticks: 5, hold: 9, reach: 10.5, d: 'Holds a foe back for 9 ticks.', i: SP('#a8884a', '<path d="M10.5 3h3v6l5 5-2 2-3-3v8h-3v-8l-3 3-2-2 5-5z"/>') },
  'e.bark': { school: 'elf', n: 'Barkskin', lv: 20, mp: 9, kind: 'self', ward: 10, last: 60, d: '+10% defence for 60 ticks.', i: SP('#8a6a44', '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path fill="#9ad08a" d="M11 7h2v10h-2z"/>') },
  'e.long': { school: 'elf', n: 'Long shot', lv: 24, mp: 9, kind: 'bolt', mult: 2.7, ticks: 8, reach: 11.5, d: 'Very slow to gather. Hits very hard, from far off.', i: SP('#d8f0c8', '<path d="M3 19l11-11-3-1 10-4-4 10-1-3L5 21z"/>') },
};
// The other peoples' spells (build 84): four to a book, made of the same parts as the first two books (a bolt that is
// quick, heavy, far or holding; a mending or a warding on yourself; the way to that people's seat). Plain names; the
// owner's to rename and to say what each people's magic is like.
{ const I = { bolt: '<path d="M4 13l9-9-2 6h9l-9 9 2-6z"/>', heavy: '<path d="M3 21l2-8L15 3h6v6L11 19z"/>', hold: '<path fill-rule="evenodd" d="M12 3a9 9 0 110 18 9 9 0 010-18zm0 4.5a4.5 4.5 0 100 9 4.5 4.5 0 000-9z"/><circle cx="12" cy="12" r="2"/>', ward: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', mend: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', grow: '<path d="M4 20C4 9 10 4 20 4c0 10-5 16-16 16z"/>', way: '<path d="M12 2l3 7h7l-5.5 4.5 2 7.5L12 16.5 5.5 21l2-7.5L2 9h7z"/>' };
  const T = { // [id, name, level, mana, kind, icon, what it has, words]
    orc: [36, [['bolt', 'Hammer bolt', 0, 8, 'bolt', 'heavy', { mult: 3.0, ticks: 8 }, 'Slow to gather. Hits very hard.'], ['cry', 'War cry', 4, 9, 'self', 'ward', { ward: 20, last: 20 }, '+20% defence for 20 ticks.'], ['mend', 'Blood mend', 8, 12, 'self', 'mend', { heal: 6 }, 'Mends 6 health, more with level.']]],
    goblin: [34, [['dart', 'Quick dart', 0, 2, 'bolt', 'bolt', { mult: 1.0, ticks: 3 }, 'Weak, and very quick.'], ['snare', 'Snare', 4, 6, 'bolt', 'hold', { mult: 0.4, ticks: 5, hold: 8 }, 'Holds a foe back for 8 ticks.'], ['patch', 'Patch up', 8, 8, 'self', 'mend', { heal: 4 }, 'Mends 4 health, more with level.']]],
    pixie: [42, [['glim', 'Glimmer', 0, 4, 'bolt', 'bolt', { mult: 1.3, ticks: 4, reach: 11 }, 'Quick, and flies far.'], ['dust', 'Sleep dust', 5, 9, 'bolt', 'hold', { mult: 0.2, ticks: 5, hold: 12 }, 'Holds a foe back for 12 ticks.'], ['dew', 'Dew', 9, 9, 'self', 'grow', { regrow: 2, every: 3, last: 30 }, 'Mends 2 health every 3 ticks, for 30.']]],
    imp: [46, [['cinder', 'Cinder', 0, 5, 'bolt', 'bolt', { mult: 1.8, ticks: 5 }, 'A hot bolt.'], ['flare', 'Flare', 6, 11, 'bolt', 'heavy', { mult: 3.2, ticks: 9 }, 'Very slow to gather. Hits very hard.'], ['haze', 'Heat haze', 9, 9, 'self', 'ward', { ward: 12, last: 40 }, '+12% defence for 40 ticks.']]],
    giant: [52, [['boulder', 'Boulder', 0, 12, 'bolt', 'heavy', { mult: 3.6, ticks: 10, reach: 9 }, 'The slowest and the hardest.'], ['skin', 'Stone skin', 5, 12, 'self', 'ward', { ward: 25, last: 30 }, '+25% defence for 30 ticks.'], ['breath', 'Deep breath', 9, 16, 'self', 'mend', { heal: 10 }, 'Mends 10 health, more with level.']]],
    rept: [36, [['spit', 'Venom spit', 0, 5, 'bolt', 'bolt', { mult: 1.4, ticks: 5, hold: 4 }, 'Hurts, and holds a foe back for 4 ticks.'], ['mire', 'Mire', 5, 8, 'bolt', 'hold', { mult: 0.5, ticks: 5, hold: 10 }, 'Holds a foe back for 10 ticks.'], ['shed', 'Shed', 9, 9, 'self', 'grow', { regrow: 2, every: 2, last: 20 }, 'Mends 2 health every 2 ticks, for 20.']]],
    beast: [32, [['claw', 'Wind claw', 0, 4, 'bolt', 'bolt', { mult: 1.6, ticks: 4 }, 'A quick, sharp bolt.'], ['roar', 'Roar', 4, 7, 'bolt', 'hold', { mult: 0.8, ticks: 5, hold: 6 }, 'Hurts, and holds a foe back for 6 ticks.'], ['lick', 'Lick wounds', 8, 8, 'self', 'grow', { regrow: 1, every: 2, last: 40 }, 'Mends 1 health every 2 ticks, for 40.']]],
  };
  for (const k in T) { const [base, list] = T[k], col = SCHOOLS[k].col; for (const [id, n, up, mp, kind, ic, has, d] of list) SPELLS[k + '.' + id] = { school: k, n, lv: base + up, mp, kind, d, i: SP(col, I[ic]), ...has }; SPELLS[k + '.home'] = { school: k, n: 'Way to the ' + SCHOOLS[k].n.replace(' spellbook', '').toLowerCase() + ' seat', lv: base + 2, mp: 30, kind: 'place', way: SCHOOLS[k].seat, d: 'Carries you to the waystone at their seat.', i: SP('#e8d9a8', I.way) }; }
  SPELLS['e.home'] = { school: 'elf', n: 'Way to the elven seat', lv: 28, mp: 30, kind: 'place', way: 'B4', d: 'Carries you to the waystone at their seat.', i: SP('#e8d9a8', I.way) }; }
// Waystones: where a teleport arrives. A teleport spell works once its stone is yours: touched, and mended first if it is
// broken (needs: what the mending takes). at: where you arrive; stone: where it stands.
export const WAYS = {
  village: { n: 'Farm town waystone', stone: [6.5, 119.1], at: [4.8, 120.8], start: true },
  city: { n: 'City waystone', stone: [5.4, -510.6], at: [3.6, -512.6] },
  heath: { n: 'North heath waystone', stone: [44, -812], at: [42.2, -809.8], needs: { ironbar: 2 } },
};
// The rocks: what each gives, the Mining level it asks, and what it teaches.
export const ROCKS = { silver: { n: 'Silver rock', gives: 'silverore', lv: 30, xp: 65, col: '#d8dce4' }, gold: { n: 'Gold rock', gives: 'goldore', lv: 40, xp: 85, col: '#e8c040' }, gem: { n: 'Gem rock', gives: 'gemstone', lv: 50, xp: 110, col: '#7ad0e0' }, copper: { n: 'Copper rock', gives: 'ore', lv: 1, xp: 17.5, col: '#c1693c' }, tin: { n: 'Tin rock', gives: 'tin', lv: 1, xp: 17.5, col: '#b9c0c4' }, iron: { n: 'Iron rock', gives: 'ironore', lv: 10, xp: 35, col: '#8a4a36' }, coal: { n: 'Coal rock', gives: 'coal', lv: 20, xp: 50, col: '#2a2a2e' } };
// What a newcomer from the far lands carries: the clothes worn, and a bag of supplies.
for (const k in ITEMS) if (ITEMS[k].eat) ITEMS[k].eat = Math.max(1, Math.round(ITEMS[k].eat / 5)); // food heals in small numbers too: a cabbage 2, bread 3, a trout 6, a roast 5 to 10
export const SUPPLIES = [['bread', 3], ['hatchet', 1], ['tinderbox', 1]]; // no weapon, no armour: those are made or earned
// Gathering. Each try succeeds with a chance that rises with level, as in RuneScape; xp is paid per thing got.
export const TRADE = {
  chop: { skill: 'woodcutting', tool: 'hatchet', gives: 'logs', xp: 25, lo: 0.25, hi: 0.8, word: 'Chop' },
  pick: { skill: 'farming', tool: null, gives: 'wheat', xp: 12, lo: 1, hi: 1, word: 'Pick' },
  mine: { skill: 'mining', tool: 'pickaxe', gives: 'ore', xp: 17.5, lo: 0.2, hi: 0.75, word: 'Mine' },
  fish: { skill: 'fishing', tool: 'rod', gives: 'trout', xp: 50, lo: 0.15, hi: 0.6, word: 'Fish' },
  clear: { skill: 'mining', tool: 'pickaxe', gives: null, xp: 10, lo: 0.35, hi: 0.9, word: 'Break' }, // fallen rock, broken up for good
};
export const tradeChance = (t, lv) => t.lo + (t.hi - t.lo) * (lv - 1) / 98;
export const cookChance = lv => Math.min(1, 0.6 + (lv - 1) * 0.012); // of not burning it
export const gearItem = (slot, gi) => gi ? slot + '.' + GEAR[slot][gi].id : null;
export const emptyBag = () => Array(BAG_SIZE).fill(null);
// Put n of an item in the bag: on to an existing stack if it stacks, else into free slots. Returns how many did not fit.
export function bagAdd(bag, id, n = 1) {
  const it = ITEMS[id]; if (!it) return n;
  if (it.stack) { const s = bag.find(b => b && b.id === id); if (s) { s.n += n; return 0; } const f = bag.indexOf(null); if (f < 0) return n; bag[f] = { id, n }; return 0; }
  while (n > 0) { const f = bag.indexOf(null); if (f < 0) break; bag[f] = { id, n: 1 }; n--; }
  return n;
}
export const bagCount = (bag, id) => bag.reduce((a, b) => a + (b && b.id === id ? b.n : 0), 0);
// What foes leave behind: [chance, item or list to pick one from, how many]. Placeholder tables.
export const DROPS = {
  grunt: [[0.4, 'bone', 1], [0.1, ['head.hood', 'hands.gloves', 'legs.leather', 'body.leather', 'back.cape'], 1]],
  fox: [[1, 'pelt', 1]],
  boar: [[1, 'boarmeat', 1], [0.5, 'hide', 1], [0.35, 'tusk', 1]], bear: [[1, 'bearmeat', 1], [1, 'bearpelt', 1], [0.4, 'bone', 2]],
  cow: [[1, 'beef', 1], [1, 'hide', 1]], sheep: [[1, 'mutton', 1], [1, 'wool', 1]], chicken: [[1, 'fowl', 1], [1, 'feather', 1]],
  wolf: [[0.7, 'bone', 1]],
  brute: [[1, 'bone', 3], [1, ['ring.might', 'neck.vigor', 'body.chain', 'head.helm'], 1]],
};

// ---------- quests
// Kept the way old-school RuneScape keeps them: one log listing every quest as not started, in progress or complete;
// a journal that gains a line as each stage is reached; quest points and rewards at the end. None are written yet.
// { id, n, qp, hint: where it begins, steps: [journal line per stage], req: { skills: { mining: 5 }, quests: [id] },
//   reward: { xp: { melee: 100 }, items: [['bone', 2]], coin: 50 } }
export const QUESTS = [
  // The tutorial: a round of the basic trades and a first fight, taken up only if the player asks the farmer for work.
  // The townspeople drive it (see talk() in game.js); the town changes as it goes (buildQuestProps in town.js).
  { id: 'jobs', n: 'Odd jobs', qp: 1, hint: 'The farmer by the west field has work.',
    steps: ['Mend the hen run: 3 logs, a hammer and a saw.', 'Clear the rockfall for the miner.', 'Forge a blade at the smithy.', "Something steals the fisher's catch.", 'The fisher wants 2 raw trout.', 'Cook a trout for the innkeeper.', 'Return to the townsperson by the well.'],
    reward: { coin: 30, items: [['package', 1]] },
    on(type, what, Q, rec) { if (rec.s === 1 && type === 'cleared') Q.advance('jobs'); if (rec.s === 2 && type === 'forged') Q.advance('jobs'); if (rec.s === 3 && type === 'kill' && what === 'fox') Q.advance('jobs'); } },
];
// What the townspeople say. Kept short. `who` is the role shown over the words; none of them is named yet.
export const TALK = {
  greeter: { who: 'Townsperson', first: ['Welcome. You came in on the carriage?', 'This is a farm town. We grow what the city eats.', 'The city and its castle are up the north road. We like it quieter here.', 'The inn is there, if you want a bed.', 'If you want work, the farmer on the south lane could use a hand.'], again: ['The farmer on the south lane could use a hand.'], busy: ['Keeping busy? Good.'], pay: ['You have been busy. People have noticed.', 'This came on the carriage after you. Yours, they said.'], after: ['Good to see you settling in.'] },
  farmer: { who: 'Farmer', offer: ['Off the carriage, are you? Look at my hen run.', 'Something tore through the fence in the night.', 'Three logs will mend it. My hammer and saw lie by the run.', 'Trees stand at the west end of the high street.'], wait: ['Three logs, and the hammer and saw by the run. You have a hatchet in your bag.'], done: ['That will hold.', 'Take these gloves. My spare pair.', 'Whatever did this is still about. I would not go empty-handed.', 'The miner and the smith can see to that. North-east corner.'], after: ['The hens are laying again.'] },
  miner: { who: 'Miner', idle: ['Watch your feet up here.'], offer: ['The way to the copper is buried.', 'Here, a pickaxe. Break the fallen rock.'], wait: ['Break the fallen rock.'], done: ['That is the way open. Take this jerkin, it is too small for me.', 'You want a blade? Take ore to the smith.'], after: ['Watch your feet up here.'] },
  smith: { who: 'Smith', idle: ['Mind the sparks.'], offer: ['Nobody leaves my forge with a blade they did not make.', 'Two copper ore in the furnace. Then the bar on the anvil.'], wait: ['Two ore in the furnace. Then the anvil.'], done: ['Rough. But it will cut.', 'The fisher keeps losing the catch to something. Go and look.'], after: ['Keep it oiled.'] },
  fisher: { who: 'Fisher', idle: ['Mind the bank. It is slick.'], trouble: ['My catch keeps going missing.', 'I turn my back and it is gone. Bones in the reeds.'], hunt: ['Whatever it is, it comes from the reeds.'], offer: ['A fox. That explains the hens too.', 'Here, my old rod. Bring me two trout.'], wait: ['Two trout. They bite if you wait.'], done: ['Good fish. Keep the hood, it keeps the rain off.', 'The inn has had no cook for a week. Show them what you can do.'], after: ['They are biting today.'] },
  innkeeper: { who: 'Innkeeper', idle: ['Beds are upstairs when you need one.'], wait: ['The stove is cold and nobody here can cook.', 'Bring me a cooked trout and I will believe you can.'], done: ['Hm. Not bad.', 'Take some stew for the road.', 'The townsperson by the well was asking after you.'], after: ['Beds are upstairs when you need one.'] },
  shopkeeper: { who: 'Shopkeeper', idle: ['Nothing for sale.', 'Not to you. Not today.'] },
};
export const QSTATE = { NONE: 0, STARTED: 1, DONE: 2 };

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
  jump: '<path d="M12 21V7M6 12l6-6 6 6"/><path d="M5 3h14"/>',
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
  none: { atk: { icon: '', st: 0, range: 0 }, a: [] }, // empty hands: nothing to attack with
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
  joystick: 'float', lefty: false, vibrate: true, ui: 'small',
  shake: true, backstep: 'neutral'
};

// Trees, by kind: the woodcutting level needed, what each log teaches, how readily it gives, and how long it takes to grow back.
export const TREES = { tree: { n: 'Tree', lv: 1, xp: 25, gives: 'logs', ease: 1, back: 18 }, oak: { n: 'Oak', lv: 15, xp: 38, gives: 'oaklogs', ease: 0.8, back: 26 }, willow: { n: 'Willow', lv: 30, xp: 68, gives: 'willowlogs', ease: 0.65, back: 34 }, maple: { n: 'Maple', lv: 45, xp: 100, gives: 'maplelogs', ease: 0.5, back: 48 }, yew: { n: 'Yew', lv: 60, xp: 175, gives: 'yewlogs', ease: 0.32, back: 80 } };
// Plants to pick: what each gives and teaches.
export const PLANTS = { cabbage: { gives: 'cabbage', xp: 12, tool: 'spade' }, wheat: { gives: 'wheat', xp: 14, tool: 'sickle' }, berries: { gives: 'berries', xp: 10 }, herb: { gives: 'herb', xp: 18 } };

// What can be made, and where. needs: what is used up; tool: what must be in the bag; skill, lv, xp: what it asks and teaches.
export const MAKE = {
  anvil: [
    { id: 'w.sword', needs: { bar: 1 }, skill: 'weaponcraft', xp: 30 }, { id: 'head.helm', needs: { bar: 2 }, skill: 'armorcraft', xp: 50 }, { id: 'hands.gauntlets', needs: { bar: 2 }, skill: 'armorcraft', xp: 50 },
    { id: 'feet.sabatons', needs: { bar: 2 }, skill: 'armorcraft', lv: 5, xp: 55 }, { id: 'legs.plate', needs: { bar: 3 }, skill: 'armorcraft', lv: 8, xp: 80 }, { id: 'body.chain', needs: { bar: 4 }, skill: 'armorcraft', lv: 12, xp: 110 },
  ],
  bench: [
    { id: 'w.bow', needs: { logs: 3 }, tool: 'saw', skill: 'crafting', xp: 40 }, { id: 'w.staff', needs: { logs: 2, feather: 2 }, tool: 'saw', skill: 'crafting', xp: 40 }, { id: 'bowl', needs: { logs: 1 }, tool: 'saw', skill: 'construction', xp: 15 },
    { id: 'rope', needs: { wool: 2 }, skill: 'crafting', xp: 20 }, { id: 'hands.gloves', needs: { hide: 1 }, skill: 'armorcraft', xp: 20 }, { id: 'head.hood', needs: { wool: 2 }, skill: 'armorcraft', xp: 25 },
    { id: 'legs.leather', needs: { hide: 2 }, skill: 'armorcraft', xp: 45 }, { id: 'body.leather', needs: { hide: 3 }, skill: 'armorcraft', lv: 4, xp: 60 }, { id: 'back.quiver', needs: { hide: 1, feather: 3 }, skill: 'crafting', lv: 3, xp: 35 },
    { id: 'back.cape', needs: { wool: 3 }, skill: 'crafting', lv: 3, xp: 35 }, { id: 'neck.vigor', needs: { tusk: 2, rope: 1 }, skill: 'crafting', lv: 6, xp: 60 }, { id: 'back.tatter', needs: { bearpelt: 1 }, skill: 'armorcraft', lv: 10, xp: 90 },
  ],
  furnace: [
    { id: 'bar', needs: { ore: 2 }, skill: 'weaponcraft', xp: 12 }, { id: 'bronzebar', needs: { ore: 1, tin: 1 }, skill: 'weaponcraft', lv: 4, xp: 20 }, { id: 'ironbar', needs: { ironore: 2 }, skill: 'weaponcraft', lv: 9, xp: 35 }, { id: 'steelbar', needs: { ironore: 1, coal: 2 }, skill: 'weaponcraft', lv: 18, xp: 60 },
  ],
  range: [
    { id: 'bread', needs: { wheat: 2 }, skill: 'cooking', xp: 30 }, { id: 'stew', needs: { cabbage: 1, beef: 1, bowl: 1 }, skill: 'cooking', lv: 5, xp: 80 }, { id: 'tonic', needs: { herb: 2, berries: 1, bowl: 1 }, tool: 'bucket', skill: 'alchemy', xp: 45 },
  ],
};
for (const r of ARMOUR_MAKE.concat(WEAPON_MAKE)) { if (!MAKE[r.st].some(q => q.id === r.id)) MAKE[r.st].push(r); }
// What a store sells: [item, price in coin]. The first village has none, by the owner's choice; the trader's strongbox in the city's market sells from this list (build 77).
export const STORE = [['bread', 4], ['bowl', 5], ['bucket', 8], ['rope', 10], ['tinderbox', 10], ['sickle', 12], ['spade', 12], ['saw', 14], ['hatchet', 15], ['pickaxe', 20], ['rod', 20], ['head.hood', 30], ['w.bow', 80], ['body.leather', 90]];
for (let t = 1; t <= 2; t++) { for (const cls in WCLASS) STORE.push([weaponId(cls, t), 25 * WCLASS[cls].q * t * t + 15]); for (const w in WEIGHTS) for (const slot in WEIGHTS[w].q) STORE.push([slot + '.' + w + t, 18 * WEIGHTS[w].q[slot] * t * t + 10]); }
STORE.push(['bar', 12], ['bronzebar', 30], ['hammer', 12]);
// What the great beasts leave, besides what their kind does
DROPS.wolf.push([0.08, ['w.dagger.2', 'w.axe.2', 'hands.leather2', 'head.mail2'], 1]); DROPS.boar.push([0.08, ['w.mace.2', 'w.spear.2', 'feet.plate2', 'legs.leather2'], 1]); DROPS.bear.push([0.12, ['w.greatsword.3', 'w.halberd.3', 'body.mail3', 'head.plate3', 'w.longbow.3'], 1]);
DROPS['Great boar'] = [[1, 'w.u.tusk', 1], [1, 'tusk', 2], [1, 'body.leather', 1], [0.5, 'ring.might', 1]]; DROPS['Great wolf'] = [[1, 'w.u.fang', 1], [1, 'pelt', 2], [1, 'back.tatter', 1], [0.5, 'neck.amber', 1]]; DROPS['Great bear'] = [[1, 'w.u.claw', 1], [1, 'bearpelt', 2], [1, 'body.chain', 1], [0.5, 'ring.swift', 1], [0.35, 'w.staff', 1]];
