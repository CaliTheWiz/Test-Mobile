// The beasts of the wide world (build 81). All are built on the one four-legged model (town.js foxModel) and fight by the
// tick as the first four do (game.js updateFox). Each kind has a level; its health, its bite and its purse follow from it,
// in the scale the first four set (a fox is 1, a bear 15). calm: it grazes in the open and fights only when struck.
// Names say what the animal is; none is a name from the world's story.
// [name, level, calm?, how it bites, weak to, tough against, look]
const S = {
  rabbit: ['Rabbit', 1, 1, 'pierce', 'slash', null, { coat: '#a89478', belly: '#e8e0d0', scale: 0.7, len: 0.8, tail: 'stub', ears: 'long' }],
  sheep: ['Sheep', 2, 1, 'crush', 'slash', null, { coat: '#e8e2d2', belly: '#d8d0c0', scale: 2.0, bulk: 1.5, len: 0.9, lw: 1.1, tail: 'stub', wool: 1 }],
  cow: ['Cow', 3, 1, 'crush', 'pierce', null, { coat: '#7a5238', belly: '#e8dccb', scale: 2.2, bulk: 1.5, len: 1.05, lw: 1.5, tail: 'stub', snout: 'bear', ears: 'round', horns: 'horn' }],
  deer: ['Deer', 4, 1, 'crush', 'pierce', null, { coat: '#a8743e', belly: '#e8dcc0', scale: 1.9, bulk: 0.95, len: 1.0, lw: 0.8, tail: 'stub', horns: 'antler', tall: 1.35 }],
  goat: ['Goat', 6, 1, 'crush', 'slash', null, { coat: '#b8ae9a', belly: '#d8d0c0', scale: 1.4, bulk: 1.1, lw: 0.9, tail: 'stub', horns: 'horn' }],
  wildcat: ['Wildcat', 12, 0, 'slash', 'crush', null, { coat: '#8a7a5a', belly: '#c8bca0', scale: 1.25, len: 1.05, ears: 'round' }],
  stag: ['Stag', 14, 1, 'pierce', 'pierce', null, { coat: '#7a5230', belly: '#c8b490', scale: 2.3, bulk: 1.1, lw: 0.9, tail: 'stub', horns: 'antler', tall: 1.4 }],
  ram: ['Hill ram', 16, 0, 'crush', 'slash', 'crush', { coat: '#8a8478', belly: '#b8b0a0', scale: 1.7, bulk: 1.4, lw: 1.1, tail: 'stub', horns: 'ram', wool: 1 }],
  jackal: ['Jackal', 20, 0, 'pierce', 'slash', null, { coat: '#b89858', belly: '#e0d0a8', scale: 1.4 }],
  hyena: ['Hyena', 24, 0, 'pierce', 'slash', null, { coat: '#9a8660', belly: '#b8a880', scale: 1.8, bulk: 1.25, mane: 1, hump: 1, tail: 'stub', ears: 'round' }],
  lynx: ['Lynx', 25, 0, 'slash', 'crush', null, { coat: '#b0a088', belly: '#e0d8c8', scale: 1.6, tail: 'stub' }],
  antelope: ['Antelope', 22, 1, 'pierce', 'pierce', null, { coat: '#c89858', belly: '#f0e4c8', scale: 1.8, bulk: 0.9, lw: 0.75, tail: 'stub', horns: 'horn', tall: 1.35 }],
  marshlizard: ['Marsh lizard', 28, 0, 'pierce', 'pierce', 'slash', { coat: '#4f6a3a', belly: '#a8b070', scale: 2.0, bulk: 1.2, len: 1.45, lw: 1.3, squat: 0.6, snout: 'boar', notusk: 1 }],
  direwolf: ['Dire wolf', 30, 0, 'pierce', 'slash', null, { coat: '#3e3a40', belly: '#7a747a', scale: 2.2, bulk: 1.2, mane: 1 }],
  bison: ['Bison', 32, 1, 'crush', 'pierce', 'crush', { coat: '#4a3424', belly: '#5a4230', scale: 2.7, bulk: 1.7, lw: 1.5, tail: 'stub', hump: 1, mane: 1, snout: 'bear', ears: 'round', horns: 'horn' }],
  lion: ['Plains lion', 36, 0, 'slash', 'pierce', null, { coat: '#c8a058', belly: '#e8d8a8', scale: 2.3, bulk: 1.3, mane: 1, ears: 'round', snout: 'bear' }],
  giantrat: ['Giant rat', 38, 0, 'pierce', 'crush', null, { coat: '#5a5048', belly: '#8a7a70', scale: 1.5, len: 1.1, ears: 'round', squat: 0.8 }],
  mossboar: ['Moss boar', 40, 0, 'crush', 'pierce', 'slash', { coat: '#4a5a3a', belly: '#5f6a48', scale: 2.0, bulk: 1.5, len: 0.92, lw: 1.3, snout: 'boar', tail: 'stub', mane: 1, hump: 1 }],
  greatlizard: ['Great lizard', 42, 0, 'pierce', 'pierce', 'slash', { coat: '#3f7a5a', belly: '#c8c070', scale: 2.7, bulk: 1.3, len: 1.5, lw: 1.4, squat: 0.6, snout: 'boar', notusk: 1, mane: 1 }],
  cavebear: ['Cave bear', 44, 0, 'slash', 'slash', 'crush', { coat: '#3a302a', belly: '#5a4a40', scale: 3.1, bulk: 1.7, len: 0.95, lw: 1.9, snout: 'bear', ears: 'round', tail: 'stub', hump: 1 }],
  panther: ['Panther', 46, 0, 'slash', 'crush', null, { coat: '#22222a', belly: '#3a3a44', scale: 2.1, len: 1.1, ears: 'round' }],
  feystag: ['Pale stag', 45, 1, 'pierce', 'pierce', null, { coat: '#d8d8e8', belly: '#f4f4ff', scale: 2.4, bulk: 1.05, lw: 0.85, tail: 'stub', horns: 'antler', tall: 1.4 }],
  hornbeast: ['Horned beast', 48, 1, 'crush', 'pierce', 'slash', { coat: '#7a7068', belly: '#8a8078', scale: 3.0, bulk: 1.8, lw: 1.8, tail: 'stub', snout: 'boar', horns: 'nose', ears: 'round', hump: 1 }],
  ashhound: ['Ash hound', 50, 0, 'pierce', 'crush', null, { coat: '#3a3230', belly: '#c8502a', scale: 2.1, bulk: 1.15, mane: 1 }],
  snowwolf: ['Snow wolf', 52, 0, 'pierce', 'slash', null, { coat: '#e4e8ec', belly: '#f8f8f8', scale: 2.2, bulk: 1.2 }],
  elk: ['Great elk', 50, 1, 'crush', 'pierce', null, { coat: '#5a4634', belly: '#8a7660', scale: 2.9, bulk: 1.25, lw: 1.1, tail: 'stub', horns: 'antler', tall: 1.4, mane: 1 }],
  whitebear: ['White bear', 60, 0, 'slash', 'slash', 'crush', { coat: '#e8e8e0', belly: '#f4f4ec', scale: 3.2, bulk: 1.7, len: 0.98, lw: 1.9, snout: 'bear', ears: 'round', tail: 'stub', hump: 1 }],
  tusker: ['Great tusker', 65, 1, 'crush', 'pierce', 'crush', { coat: '#6a5644', belly: '#7a6654', scale: 3.0, bulk: 1.9, lw: 2.1, tail: 'stub', snout: 'bear', horns: 'horn', ears: 'round', hump: 1, mane: 1 }],
};
// what each leaves: things the game already has (meat, hide, pelt, bone, wool, tusk)
const LEAVES = { rabbit: [[1, 'pelt', 1]], sheep: [[1, 'mutton', 1], [1, 'wool', 1]], cow: [[1, 'beef', 1], [1, 'hide', 1]], deer: [[1, 'hide', 1], [0.5, 'bone', 1]], goat: [[1, 'hide', 1]], stag: [[1, 'hide', 1], [0.6, 'bone', 1]], antelope: [[1, 'hide', 1]], bison: [[1, 'beef', 2], [1, 'hide', 2]], elk: [[1, 'hide', 2], [0.6, 'bone', 2]], feystag: [[1, 'hide', 1]], hornbeast: [[1, 'hide', 2], [0.5, 'tusk', 1]], tusker: [[1, 'hide', 3], [1, 'tusk', 2]],
  mossboar: [[1, 'boarmeat', 2], [0.6, 'hide', 1], [0.5, 'tusk', 1]], cavebear: [[1, 'bearmeat', 2], [1, 'bearpelt', 1]], whitebear: [[1, 'bearmeat', 2], [1, 'bearpelt', 2]] };
export const SPECIES = {}, SPECIES_NAME = {}, SPECIES_DROPS = {};
for (const k in S) { const [n, lv, calm, atk, weak, tough, look] = S[k], big = look.scale || 1.3, heavy = (look.bulk || 1) > 1.35;
  SPECIES[k] = { lv, calm: !!calm, weak, tough: tough || undefined, atk, ticks: heavy ? 5 : 4, hp: Math.round((10 + lv * 2) * (heavy ? 1.25 : 1) * (calm ? 0.8 : 1)), dmg: +(1 + lv * 0.13).toFixed(2) * (calm ? 0.7 : 1), coin: calm ? 0 : Math.round(4 + lv * 1.2),
    r: +(0.32 * big * (look.bulk || 1) ** 0.5).toFixed(2), h: +(0.75 * big * (look.tall || 1) + 0.5).toFixed(2), poise: Math.round(20 + lv * 0.8 + (heavy ? 20 : 0)), ring: 3.4, leap: 0, windS: 0.8, windN: 0.5, reach: +(1.2 + 0.38 * big).toFixed(2), rest: 1.1, run: calm ? 2.6 : heavy ? 2.8 : 3.5, look };
  SPECIES_NAME[k] = n; SPECIES_DROPS[k] = LEAVES[k] || [[0.6, 'bone', 1], [0.4, 'pelt', 1]]; }
// the first four have levels too (for the wide world's tables)
export const FIRST_LV = { fox: 1, wolf: 5, boar: 8, bear: 15 };
