// The nine peoples (build 82). Every one is the same jointed figure as the hero (character.js) with a build, a skin, a
// height and a few marks of its own (ears, horns, tusks, a snout, a tail, wings). Which people is like what is the owner's;
// what is here is only enough to tell them apart at a glance. Names are the plain names of the peoples.
import * as THREE from 'three';
import { buildHumanoid, setWeapon } from './character.js';

// build, skin, height, hair colours, clothes colours (indexes into CLOTH), marks
export const RACES = {
  human: { n: 'Human', one: 'Townsman', build: ['slim', 'athletic', 'heavy', 'brawny'], skin: null, tall: 0.92, hair: [0, 1, 2, 3, 5], cloth: [0, 1, 2, 3, 5, 7], marks: [] },
  elf: { n: 'Elf', one: 'Elf', build: ['slim', 'slim', 'athletic'], skin: ['#f2e2cf', '#e8d6bc', '#dcc8a8'], tall: 1.0, hair: [3, 4, 7, 2], cloth: [2, 10, 9, 4], marks: ['ears'] },
  orc: { n: 'Orc', one: 'Orc', build: ['brawny', 'heavy', 'brawny'], skin: ['#5f7a3a', '#526e34', '#6a8040'], tall: 1.14, hair: null, cloth: [0, 6, 0, 6], marks: ['tusks', 'ears'] },
  goblin: { n: 'Goblin', one: 'Goblin', build: ['slim', 'athletic'], skin: ['#8aa04a', '#7a9a52', '#9aa858'], tall: 0.6, hair: [0, 5], cloth: [3, 5, 6, 11], marks: ['bigears'] },
  pixie: { n: 'Pixie', one: 'Pixie', build: ['slim'], skin: ['#f4dcec', '#e4e0f8', '#dcf0e4'], tall: 0.5, hair: [4, 7, 6, 3], cloth: [8, 10, 4, 9], marks: ['wings', 'ears'] },
  imp: { n: 'Imp', one: 'Imp', build: ['slim', 'athletic'], skin: ['#c0402a', '#a83828', '#d05a30'], tall: 0.56, hair: [0], cloth: [6, 0, 3], marks: ['horns', 'tail'] },
  giant: { n: 'Giant', one: 'Giant', build: ['heavy', 'brawny'], skin: ['#c8b8a0', '#b8a890', '#d0c4b0'], tall: 2.1, hair: [5, 7, 1], cloth: [7, 5, 3], marks: [] },
  rept: { n: 'Reptilian', one: 'Reptilian', build: ['slim', 'athletic'], skin: ['#2f9a8a', '#3aa890', '#2a8a9a'], tall: 1.0, hair: null, cloth: [10, 4, 10, 2], marks: ['snout', 'tail', 'crest'] },
  beast: { n: 'Beastfolk', one: 'Beastfolk', build: ['athletic', 'brawny'], skin: ['#8a5a2e', '#7a4a24', '#a06a34'], tall: 1.06, hair: null, cloth: [3, 5, 7, 3], marks: ['muzzle', 'topears', 'tail'] },
};
// a few neutral words each, until the owner writes what they say
export const WORDS = { human: ['Good day to you.', 'Mind the road after dark.'], elf: ['Walk softly here.', 'The woods are older than the roads.'], orc: ['You are far from your walls.', 'Speak plainly or move on.'], goblin: ['Got anything shiny?', 'Not for sale. Maybe for sale.'], pixie: ['Oh! A tall one.', 'Do not step on the ring.'],
  imp: ['Warm enough for you?', 'Mind the vents.'], giant: ['Hm. Small folk.', 'The mountain keeps its own.'], rept: ['The water is rising again.', 'Tread on the planks, not the mud.'], beast: ['You smell of the city.', 'The herds moved south.'] };
const M = (c) => { const m = new THREE.MeshLambertMaterial({ color: c }); m.defines = { NO_SEE: 1 }; return m; };
export function buildFolk(race, i = 0, o = {}) {
  const R = RACES[race] || RACES.human, pick = a => a[i % a.length], skinCol = R.skin ? pick(R.skin) : null;
  const app = { hair: R.hair ? ['short', 'short', 'long', 'tail'][i % 4] : 'bald', top: o.top || ['shirt', 'tunic', 'shirt'][i % 3], legs: 'trousers', feet: 'boots', feetc: 0, build: pick(R.build), skin: (i * 5) % 6, skinCol, hairc: R.hair ? R.hair[(i * 3 + 1) % R.hair.length] : 0, topc: o.dark ? 6 : R.cloth[(i * 7 + 3) % R.cloth.length], legsc: o.dark ? 3 : (i * 3 + 1) % 7, face: race === 'human' || race === 'giant' ? i % 2 : 0 }; /* a beard only on humans and giants (T043) */
  const ch = buildHumanoid({ kind: 'human', app, gear: o.gear || {}, weapon: o.weapon || 'none' }); setWeapon(ch, o.weapon || 'none'); ch.root.scale.setScalar(R.tall * (0.97 + 0.05 * ((i * 7) % 3 - 1))); ch.race = race;
  const head = new THREE.Group(); head.position.y = 0.2; ch.J.head.add(head); /* the middle of the head is a hand's breadth above its joint */ const sk = M(skinCol || '#e0b48f'), bone = M('#e8dfc8'), add = (parent, geo, m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.scale.set(sx, sy, sz); parent.add(q); ch.mats.push(m); return q; };
  for (const k of R.marks) {
    if (k === 'ears' || k === 'bigears') { const L = k === 'bigears' ? 0.2 : 0.11; for (const s of [1, -1]) add(head, new THREE.ConeGeometry(0.03, L, 4), sk, s * 0.105, 0.03, 0, 0, 0, -s * (k === 'bigears' ? 1.25 : 0.7), 1, 1, 0.4); }
    if (k === 'topears') for (const s of [1, -1]) add(head, new THREE.ConeGeometry(0.06, 0.2, 4), sk, s * 0.08, 0.17, 0, 0, 0, -s * 0.25, 1, 1, 0.5);
    if (k === 'tusks') for (const s of [1, -1]) add(head, new THREE.ConeGeometry(0.03, 0.15, 5), bone, s * 0.055, -0.045, 0.11);
    if (k === 'horns') for (const s of [1, -1]) add(head, new THREE.ConeGeometry(0.02, 0.11, 5), M('#2a1a16'), s * 0.06, 0.13, 0.03, 0.3, 0, -s * 0.35);
    if (k === 'snout') { add(head, new THREE.ConeGeometry(0.1, 0.42, 6), sk, 0, -0.03, 0.22, Math.PI / 2, 0, 0, 1, 1, 0.7); add(head, new THREE.ConeGeometry(0.09, 0.36, 6), M('#d8d890'), 0, -0.07, 0.2, Math.PI / 2, 0, 0, 1, 1, 0.4); }
    if (k === 'muzzle') { add(head, new THREE.SphereGeometry(0.075, 8, 6), M('#e8d8b8'), 0, -0.04, 0.11, 0, 0, 0, 1, 0.8, 1.5); add(head, new THREE.SphereGeometry(0.026, 6, 5), M('#2b211c'), 0, -0.02, 0.215); for (let q = 0; q < 5; q++) add(head, new THREE.ConeGeometry(0.04, 0.12, 4), M('#4a2e16'), 0, 0.14 - q * 0.03, -0.02 - q * 0.045, -0.5 - q * 0.2); }
    if (k === 'crest') for (let q = 0; q < 5; q++) add(head, new THREE.ConeGeometry(0.035, 0.2 - q * 0.025, 4), M('#e8702a'), 0, 0.17 - q * 0.03, 0.04 - q * 0.05, -0.3 - q * 0.25, 0, 0, 0.5, 1, 1);
    if (k === 'tail') add(ch.J.hips, new THREE.ConeGeometry(race === 'rept' ? 0.11 : race === 'beast' ? 0.09 : 0.03, race === 'rept' ? 1.0 : race === 'beast' ? 0.7 : 0.5, 6), race === 'imp' ? M('#8a2a1e') : race === 'beast' ? M('#4a2e16') : sk, 0, race === 'rept' ? -0.2 : -0.1, race === 'rept' ? -0.42 : -0.3, race === 'beast' ? -1.2 : -2.0);
    if (k === 'wings') for (const s of [1, -1]) add(ch.J.chest || ch.J.spine, new THREE.CircleGeometry(0.3, 8), new THREE.MeshLambertMaterial({ color: '#c8f0ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide }), s * 0.2, 0.22, -0.14, 0, s * 0.9, s * 0.3, 0.6, 1.3, 1);
  }
  return ch;
}
