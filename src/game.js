// Gameplay: player controller, combat, abilities, foe and boss AI, skills, HUD.
import * as THREE from 'three';
import { buildHumanoid, setWeapon, setWeaponItem, animate, disposeHumanoid } from './character.js';
import { KIT, SKILL_INFO, SKILLS, levelFor, xpFor, combatLevel, gearStats, WEAPONS, ICON, ITEMS, DROPS, QUESTS, QSTATE, bagAdd, bagCount, gearItem, TRADE, tradeChance, cookChance, TALK, TREES, PLANTS, MAKE, STORE, WCLASS, ROCKS, GEAR, SPELLS, SCHOOLS, WAYS, TIERS, WEIGHTS, UNIQUES, weaponId } from './data.js';
import { ARENA, GATE_Z, SPAWN, LANTERN, ALTAR, GRUNT_SPAWNS } from './world.js';
import { sfx, vibrate, setTension } from './audio.js';
import { WILDS, buildWild } from './wilds.js';
import { landY, walkY, roadX, GATE, inCity, CITY, CITY_GRID, chunkOf, chunkAt, coreK, slopeAt, blend } from './land.js';
import { OUTS, buildOut } from './outskirts.js';
const MAP_VER = 2; // goes up when places are rebuilt so much that a spot saved on the old map may now be inside a wall
import { buildGround } from './ground.js';
import { CHUNKS, buildChunk, seatWay, SHIPS, quayAt } from './chunks.js';
for (const k of ['B4', 'J4', 'A9', 'I9', 'F1', 'B1', 'H1', 'J1', 'F10']) { const w = seatWay(k); if (w && !WAYS[k]) WAYS[k] = w; } /* a waystone at each of the nine seats (build 84) */
import { buildFolk, RACES, WORDS } from './folk.js';
import { worldQuests } from './tasks.js';
for (const q of worldQuests()) if (!QUESTS.some(x => x.id === q.id)) QUESTS.push(q); /* a task for every settled chunk (tasks.js) */
import { SPECIES, SPECIES_NAME, SPECIES_DROPS } from './bestiary.js';
import { lootModel } from './loot.js';
import { treeModel, rockModel, pondModel, fireModel, tableModel, shelfModel, plantModel, rangeModel } from './stations.js';
import { buildTown, TOWN_SPAWN, inTown, furnaceModel, anvilModel, buildRoad, cowModel, sheepModel, chickenModel, buildQuestProps, boulderModel, chestModel, foxModel, poseFox } from './town.js';

const $ = s => document.querySelector(s);
const TAU = Math.PI * 2;
const adiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function createGame({ scene, camera, world, fx, input: I, S, ui }) {
  const G = { active: false, time: 0, shake: 0, hitstop: 0, lock: null, inBoss: false, enemies: [], projs: [], waves: [], delayed: [], loot: [], save: null, focus: { x: 0, z: 0 } };
  const regions = {}; // the stretches of country that are built just now, by id
  let P = null, L = {}, gs = {}, boss = null, xpFrac = {};
  const layer = $('#world');
  // shared meshes
  const blobGeo = new THREE.CircleGeometry(1, 20); blobGeo.rotateX(-Math.PI / 2);
  const blobMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.38, depthWrite: false });
  const foeRingGeo = new THREE.RingGeometry(1.12, 1.3, 28).rotateX(-Math.PI / 2), foeRingMat = new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.75, depthWrite: false });
  const mkBlob = (r, foe) => { const m = new THREE.Mesh(blobGeo, blobMat); m.scale.setScalar(r); m.renderOrder = 1; scene.add(m); return m; };
  const arrowGeo = new THREE.BoxGeometry(0.05, 0.05, 1.0), arrowMat = new THREE.MeshBasicMaterial({ color: '#f1e3c0' });
  const boltGeo = new THREE.SphereGeometry(0.2, 8, 6), boltMat = new THREE.MeshBasicMaterial({ color: '#ffb050' }), pierceMat = new THREE.MeshBasicMaterial({ color: '#b8f0ff' });
  const lockRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 4, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); lockRing.visible = false; lockRing.renderOrder = 3; scene.add(lockRing);
  const aimMat = new THREE.MeshBasicMaterial({ color: '#7fd6ff', transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  const aimRect = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0).rotateX(-Math.PI / 2), aimMat), aimCirc = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), aimMat), aimRange = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 48).rotateX(-Math.PI / 2), aimMat);
  for (const m of [aimRect, aimCirc, aimRange]) { m.visible = false; m.position.y = 0.11; m.renderOrder = 3; scene.add(m); }
  const bossLight = new THREE.PointLight('#ff9a50', 0, 11, 1.3); scene.add(bossLight);
  const dropMesh = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb040' })); dropMesh.visible = false; scene.add(dropMesh);

  // ---------- stats & skills
  function recalc() {
    for (const s of SKILLS) L[s] = levelFor(G.save.xp[s]);
    gs = gearStats(G.save.gear);
    P.hpMax = L.hp + Math.round(gs.hp / 10); // small numbers with room to grow: health is the Health level (10 to begin with), one more a level
    P.stMax = Math.round(110 + gs.st); P.mpMax = Math.round(60 + L.magic * 1.5 + gs.mp);
    P.def = Math.min(0.6, gs.def / 100); // no defence skill: what protects you is health and what you wear
    $('#clvl').textContent = combatLevel(L);
  }
  function addXp(skill, amt) {
    if (amt <= 0) return; const before = L[skill]; G.save.xp[skill] += amt; const now = levelFor(G.save.xp[skill]);
    xpFrac[skill] = (xpFrac[skill] || 0) + amt; if (xpFrac[skill] >= 4) { ui.xpDrop(skill, Math.round(xpFrac[skill])); xpFrac[skill] = 0; }
    if (now > before) { const hp = P.hpMax; recalc(); if (skill === 'hp') P.hp += P.hpMax - hp; ui.toast(`${SKILL_INFO[skill].name} level ${now}`); sfx('level'); fx.burst(P.x, 1.2, P.z, SKILL_INFO[skill].c, 26, 4, 0.9, 1, 1.5); fx.ring(P.x, P.z, 0.5, 2.6, 0.5, SKILL_INFO[skill].c); }
  }
  // The weapon in hand (T015): its class says how fast it strikes, how far it reaches, what kind of blow it deals and how true it
  // is; its tier (and any reinforcing) says how hard. Bare of one of the new kind, the old figures stand.
  const held = () => (G.save && P && P.weapon !== 'none' && ITEMS[G.save.wid] && ITEMS[G.save.wid].wield === P.weapon) ? ITEMS[G.save.wid] : null;
  const heldClass = () => { const it = held(); return (it && WCLASS[it.cls]) || null; };
  function hitInfo(src, e) { const it = held(), C = heldClass(), mine = it && ({ sword: 'melee', bow: 'ranged', magic: 'magic' })[it.wield] === src, lvl = src === 'melee' ? L.melee : src === 'ranged' ? L.ranged : L.magic;
    let acc = 0.62 + lvl * 0.004 + (src === 'ranged' ? gs.ra : src === 'magic' ? gs.ma : 0) / 100, add = 0, k = 1;
    if (mine && C) { acc += C.acc + 0.02 * (it.plus || 0); add = (it.tier - 1) + (it.plus === 3 ? 1 : 0) + (C.hit || 0); k = C.ticks / 4; const B = e && e.B;
      if (B && C.kind === B.weak) acc += 0.12; if (B && C.kind === B.tough) acc -= 0.12; if (it.perk && it.perk.beasts && e && e.beast) add += it.perk.beasts; if (it.perk && it.perk.first && e && !e.struck) acc = 2; }
    return { acc: Math.max(0.1, Math.min(0.97, acc)) + (acc >= 2 ? 1 : 0), most: (2 + Math.floor(lvl / 6) + add + Math.round(gs.dmg / 4)) * k, ticks: mine && C ? C.ticks : null, reach: mine && C ? C.reach : null, kind: mine && C ? C.kind : null }; }
  function calc(src, mult) {
    // Small numbers, as in the old-school game: a blow either misses (0) or does 1 up to the most the hero can hit.
    // The most he can hit is 2 at level 1 and one more every six levels; gear that adds damage adds a point or two.
    const e = G.fight && G.fight.alive ? G.fight : null, H = hitInfo(src, e); if (e) { const first = !e.struck; e.struck = 1; if (!first && H.acc > 1) H.acc = 0.97; } if (Math.random() > H.acc) return { d: 0, crit: false }; // a miss: the blue splat
    const max = Math.max(1, Math.round(H.most * mult));
    return { d: 1 + Math.floor(Math.random() * max), crit: false };
  }

  // ---------- enemies
  function mkBar(name) { const el = document.createElement('div'); el.className = 'hpb'; el.innerHTML = `<i></i><div class="ps"></div>${name ? `<div class="nm">${name}</div>` : ''}`; el.style.display = 'none'; layer.appendChild(el); return el; }
  function spawnGrunt(x, z) {
    const ch = buildHumanoid({ kind: 'grunt', gear: { body: 'rags', legs: 'bone', feet: 'bone', head: Math.random() < 0.6 ? 'hood' : 'none', hands: 'bare', back: Math.random() < 0.4 ? 'tatter' : 'none' } });
    ch.root.scale.setScalar(0.97); scene.add(ch.root);
    const e = { type: 'grunt', ch, x, z, y: 0, ang: Math.random() * TAU, hp: 14, hpMax: 14, r: 0.45, h: 1.9, state: 'idle', t: 0, home: { x, z }, poise: 26, poiseMax: 26, slow: 0, stun: 0, cool: 0, alive: true, walk: 0, spd: 0, flash: 0, aggro: false, blob: mkBlob(0.55, true), bar: mkBar(''), coin: 45, st: { t: 0 } };
    G.enemies.push(e); return e;
  }
  function spawnBoss() {
    const ch = buildHumanoid({ kind: 'brute', gear: { body: 'plate', legs: 'plate', feet: 'sabatons', head: 'horned', hands: 'gauntlets', back: 'wcape' } });
    ch.weapon = 'great'; ch.root.scale.setScalar(2.05); scene.add(ch.root);
    boss = { type: 'brute', ch, x: ARENA.x, z: ARENA.z - 2, y: 0, ang: 0, hp: 120, hpMax: 120, r: 1.25, h: 4, state: 'dormant', t: 0, home: { x: ARENA.x, z: ARENA.z - 2 }, poise: 110, poiseMax: 110, slow: 0, stun: 0, cool: 1, alive: true, walk: 0, spd: 0, flash: 0, aggro: false, blob: mkBlob(1.5, true), bar: null, coin: 1500, phase: 1, st: { t: 0 }, shown: 1 };
    G.enemies.push(boss); return boss;
  }
  function removeEnemy(e) { if (e.type === 'brute') bossLight.intensity = 0; if (e.beast) scene.remove(e.ch.root); else disposeHumanoid(e.ch); scene.remove(e.blob); if (e.bar) e.bar.remove(); if (e.tele) e.tele.kill(); e.alive = false; e.gone = true; }
  // Practice dummies in the barracks' drill yard (T028): three figures that can be struck with blade, arrow or spell, show what
  // each blow did, never strike back and never fall. Each is weak to a different kind of blow. They teach nothing (no xp).
  const DUMMIES = [[82, -735.5, 'slash', 'Straw dummy (weak to slash)', '#c9aa55'], [90, -735.5, 'crush', 'Plank dummy (weak to crush)', '#8a6a44'], [98, -735.5, 'pierce', 'Sack dummy (weak to pierce)', '#b9ab8c']];
  function spawnDummies() { for (const [x, z, weak, name, c] of DUMMIES) { const root = new THREE.Group(), mats = [new THREE.MeshLambertMaterial({ color: '#5a4230' }), new THREE.MeshLambertMaterial({ color: c })], put = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, mats[m]); o.position.set(px, py, pz); o.castShadow = true; root.add(o); };
      put(new THREE.CylinderGeometry(0.09, 0.12, 1.9, 6), 0, 0, 0.95, 0); put(new THREE.BoxGeometry(1.5, 0.11, 0.11), 0, 0, 1.45, 0); put(new THREE.CapsuleGeometry(0.34, 0.6, 3, 8), 1, 0, 1.15, 0); put(new THREE.IcosahedronGeometry(0.25, 1), 1, 0, 1.98, 0); put(new THREE.CylinderGeometry(0.5, 0.56, 0.14, 8), 0, 0, 0.07, 0);
      const y = walkY(x, z); root.position.set(x, y, z); scene.add(root);
      G.enemies.push({ type: 'dummy', dummy: true, beast: true, B: { weak, r: 0.45, reach: 0 }, elite: name, dmg: 0, ch: { root, mats }, x, z, y: 0, ang: 0, hp: 60, hpMax: 60, r: 0.45, h: 2.1, state: 'still', t: 0, home: { x, z }, den: { x, z }, poise: 1e9, poiseMax: 1e9, slow: 0, stun: 0, cool: 0, alive: true, flash: 0, aggro: false, blob: mkBlob(0.55, true), bar: mkBar(name), coin: 0, st: { t: 0 }, pose: {} }); } }
  function resetEnemies() {
    for (const e of G.enemies) removeEnemy(e); G.enemies.length = 0; boss = null; G.lock = null;
    // the old test yard and its foes are shut away for now
    for (const id in regions) regions[id].dens.forEach(d => spawnBeast(d[0], [d[1], d[2]], id, d[3])); spawnLivestock(); spawnDummies();
    G.inBoss = false; world.gateSolid = false; world.setFog(!G.save.bossDown); $('#bossbar').style.display = 'none'; setTension(0);
    for (const w of G.waves) w.dead = true; for (const d of G.delayed) if (d.m) scene.remove(d.m); G.delayed.length = 0; fx.clear();
  }
  function tint(e, hex) { for (const m of e.ch.mats) if (m.emissive) m.emissive.set(hex); }
  // A blow lands only between two who stand at about the same height: not from a floor above, nor up a sheer drop.
  // Standing on a table or a box is not out of reach (that would be a cheap way to be safe).
  const level = e => Math.abs(G.baseY + P.y - world.groundY(e.x, e.z)) < 1.6;
  function damageEnemy(e, d, crit, src, poise = 10) {
    if (!e.alive || e.state === 'dormant') return;
    if (src === 'melee' && !level(e)) return;
    if (e.state === 'stun') d = Math.round(d * 1.3);
    splat(e.x, (e.beast ? surfY(e.x, e.z) : G.baseY) + e.h * 0.6, e.z, Math.max(0, Math.min(d, Math.ceil(e.hp))));
    if (d <= 0) { e.aggro = true; sfx('block'); return; }
    e.hp -= d; e.flash = 0.1; e.aggro = true; tint(e, '#7a2a20');
    fx.burst(e.x, e.h * 0.55, e.z, e.type === 'brute' ? '#ff8a3a' : '#e0d8c0', crit ? 16 : 8, 5, 0.45);
    sfx(crit ? 'crit' : src === 'ranged' ? 'arrowHit' : 'hit'); vibrate(crit ? 30 : 12); G.hitstop = Math.max(G.hitstop, crit ? 0.07 : 0.035); G.shake = Math.max(G.shake, crit ? 0.25 : 0.1);
    if (e.dummy) { e.mend = 4; if (e.hp <= 0) e.hp = e.hpMax; return; } // a practice dummy: it shows the blow and stands
    addXp(src, d * 4); addXp('hp', d * 1.33); // RuneScape's rates: 4 xp a point of damage to the style used, a third of that to HP
    if (e.hp <= 0) return killEnemy(e);
    e.poise -= poise;
    if (e.poise <= 0) { e.poise = e.poiseMax; if (e.tele) { e.tele.kill(); e.tele = null; } if (e.type === 'brute') { if (e.state !== 'leap' && e.state !== 'phase') { e.state = 'stun'; e.stun = 2.6; sfx('parry'); fx.ring(e.x, e.z, 1, 5, 0.5, '#ffe08a'); } } else if (e.state !== 'stun') { e.state = 'hurt'; e.t = 0; } }
    if (e.type === 'brute' && e.phase === 1 && e.hp <= e.hpMax * 0.5) { e.phase = 2; e.state = 'phase'; e.t = 0; if (e.tele) { e.tele.kill(); e.tele = null; } sfx('roar'); G.shake = 0.6; e.ch.M.glow.color.set('#ffb040'); if (e.ch.W.edge) e.ch.W.edge.scale.set(3.5, 2.4, 1.02); }
  }
  function killEnemy(e) {
    e.alive = false; e.state = 'dead'; e.t = 0; if (e.tele) { e.tele.kill(); e.tele = null; } if (e.bar) e.bar.style.display = 'none';
    if (e.type === 'fox' && !e.area) G.save.flags.fox = 1; G.save.coin += e.coin; sfx('die'); fx.burst(e.x, 1, e.z, '#ffb050', 20, 3, 1.2, 2, 2); rollDrops(e); questEvent('kill', e.type); if (e.chief) questEvent('chief', e.area); if (e.boss) { questEvent('boss', e.area); ui.banner('SLAIN', foeName(e)); }
    { const it = held(); if (it && it.perk && it.perk.leech && !P.dead) P.hp = Math.min(P.hpMax, P.hp + it.perk.leech); }
    if (G.lock === e) G.lock = null; if (G.fight === e) G.fight = null; // no new target is chosen for you
    if (e.type === 'brute') {
      G.save.bossDown = true; G.save.flasks = Math.min(6, G.save.flasks + 1); P.flasks = G.save.flasks; G.inBoss = false; world.gateSolid = false; world.setFog(false); setTension(0); $('#bossbar').style.display = 'none';
      for (const w of G.waves) w.dead = true; for (const d of G.delayed) if (d.m) scene.remove(d.m); G.delayed.length = 0; fx.clear(); G.hitstop = 0.5; G.shake = 1;
      setTimeout(() => { sfx('victory'); ui.banner('BOSS DEFEATED', ''); ui.persist(); }, 900);
    }
  }
  const nearest = (range, cone, from) => { let b = null, bs = 1e9; for (const e of G.enemies) { if (!e.alive || e.state === 'dormant') continue; const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz); if (d > range + e.r) continue; const a = cone ? Math.abs(adiff(Math.atan2(dx, dz), from)) : 0; if (cone && a > cone) continue; const s = d + a * 3; if (s < bs) { bs = s; b = e; } } return b; };
  const turn = (e, to, max) => { const d = adiff(to, e.ang); e.ang += clamp(d, -max, max); };
  function inCone(ex, ez, ang, range, half, tx, tz, tr = 0) { const dx = tx - ex, dz = tz - ez, d = Math.hypot(dx, dz); if (d > range + tr) return false; return d < 0.6 || Math.abs(adiff(Math.atan2(dx, dz), ang)) <= half; }
  function inRect(ex, ez, ang, w, l, tx, tz, tr = 0) { const dx = tx - ex, dz = tz - ez, f = dx * Math.sin(ang) + dz * Math.cos(ang), s = dx * Math.cos(ang) - dz * Math.sin(ang); return f > -tr && f < l + tr && Math.abs(s) < w / 2 + tr; }

  // ---------- player damage
  function hurtPlayer(dmg, sx, sz, src, o = {}) {
    if (P.dead) return false;
    if (src && src.alive && typeof src.x === 'number' && !level(src)) return false;
    if (P.iframe > 0) return false;
    if (P.riding) setRide(false); retaliate(src); P.iframe = 0.5; // one blow at a time, as a tick fight goes
    // what strikes the hero does 0 up to its most (an eighth of the old figures); armour turns more blows to 0
    const kind = src && src.B && src.B.atk, vs = kind ? (gs[{ slash: 'ds', pierce: 'dp', crush: 'dc' }[kind]] || 0) / 100 : 0, most = Math.max(1, Math.round(dmg / 8)); dmg = Math.random() < Math.max(0, Math.min(0.75, P.def + vs + (P.buffs && P.buffs.ward ? P.buffs.ward.v : 0))) * 0.8 ? 0 : Math.floor(Math.random() * (most + 1));
    if (dmg <= 0) { splat(P.x, G.baseY + P.y + 1.3, P.z, 0); sfx('block'); return false; }
    splat(P.x, G.baseY + P.y + 1.3, P.z, Math.min(dmg, Math.ceil(P.hp)));
    if (P.gather && P.atkCd > 0 && P.weapon === 'magic') { const sp = autoSpell(); if (sp && sp.ticks >= 7) { P.atkCd = TICK * sp.ticks; P.broken = (P.broken || 0) + 1; ui.toast('Cast broken'); } } // struck while a long bolt gathers: it is lost and must gather again (T027)
    P.hp -= dmg; P.hpLag = 0.6; sfx('hurt'); vibrate(40); G.shake = Math.max(G.shake, 0.2); fx.burst(P.x, G.baseY + 1.2, P.z, '#ff3030', 6, 3, 0.4);
    if (P.hp <= 0) return die();
    return true; // no knockback and no flinch: a blow does not break the hero's stride or his swing
  }
  function die() {
    P.hp = 0; P.dead = true; G.goal = null; G.fight = null; P.act = { name: 'dead', t: 0, dur: 99, f: {} }; G.lock = null; G.save.deaths++;
    if (G.save.coin > 0) { G.save.drop = { x: P.x, z: P.z, n: G.save.coin }; G.save.coin = 0; }
    sfx('death'); setTension(0); G.hitstop = 0.3; I.reset(); ui.persist(); setTimeout(() => ui.died(), 1300);
    return true;
  }

  const HERO_BAR = false; // foes carry a health bar over their heads; the hero does not (his are in the corner), and there are no damage numbers
  // ---------- player actions
  // A jump: only from standing or running, never out of another action, and paid for in stamina. It clears a shockwave.
  const JUMP_ST = 14;
  function tryJump() { if (P.y > (P.top || 0) + 0.01 || P.vy > 0 || P.act) return false; if (!spend(JUMP_ST)) return false; P.vy = 8.8; P.y = (P.top || 0) + 0.02; sfx('jump'); return true; }
  const RUN = 5.4; // running speed. Everything the hero does is paced so each move is a decision, not a button to mash.
  const SWING = { sword: 1.4, bow: 1.25, magic: 1.5 }; // how long a basic attack takes, by what is held: the heavier the weapon, the slower
  const RAW = { salmon: ['cookedsalmon', 95], seafish: ['cookedseafish', 120], trout: ['cooked', 70], fowl: ['roastfowl', 60], mutton: ['roastmutton', 90], beef: ['roastbeef', 110], boarmeat: ['roastboar', 120], bearmeat: ['roastbear', 150] }, rawHeld = () => Object.keys(RAW).find(k => hasItem(k)); // what can go on a fire, what it becomes and what it teaches
  function startAct(name, dur, extra) { P.act = Object.assign({ name, t: 0, dur, f: {}, move: 0 }, extra); return P.act; }
  const once = (a, key, time) => { if (a.t >= time && !a.f[key]) { a.f[key] = 1; return true; } return false; };
  function spend(st, mp) {
    if (st && P.st <= 0) { sfx('nostam'); return false; } if (mp && P.mp < mp) { sfx('nostam'); return false; }
    if (st) { P.st -= st; P.stDelay = 1.0; } if (mp) P.mp -= mp; return true;
  }
  const stickAng = () => Math.atan2(I.mx, I.my), moving = () => Math.hypot(I.mx, I.my) > 0.1;
  function aimAt() { const t = G.lock && G.lock.alive ? G.lock : null; if (t) P.ang = Math.atan2(t.x - P.x, t.z - P.z); else if (moving()) P.ang = stickAng(); return t; } // no aim assist: attacks go where you face, unless you have locked on to something
  function melee(range, half, mult, poise, kind = 'slash', flip = 1) {
    let n = 0; for (const e of G.enemies) if (e.alive && (!G.fight || e === G.fight) && inCone(P.x, P.z, P.ang, range, half, e.x, e.z, e.r)) { const c = calc('melee', mult); damageEnemy(e, c.d, c.crit, 'melee', poise); n++; }
    return n;
  }
  function shoot(kind, ang, mult, o = {}) {
    const pierce = !!o.pierce, sp = o.speed || (kind === 'bolt' ? 21 : 30);
    const m = new THREE.Mesh(kind === 'bolt' ? boltGeo : arrowGeo, pierce ? pierceMat : kind === 'bolt' ? boltMat : arrowMat); if (pierce) m.scale.set(3, 3, 2);
    const x = P.x + Math.sin(ang) * 0.8, z = P.z + Math.cos(ang) * 0.8; m.position.set(x, 1.25, z); m.rotation.y = ang; scene.add(m);
    G.projs.push({ m, x, z, vx: Math.sin(ang) * sp, vz: Math.cos(ang) * sp, life: (o.range || 16) / sp, kind, mult, pierce, src: kind === 'bolt' ? 'magic' : 'ranged', spell: o.spell, r: pierce ? 0.6 : 0.25, hit: new Set(), poise: o.poise || 8, tgt: G.fight && G.fight.alive ? G.fight : null }); // in a tick fight, a shot always flies to its mark
  }
  function tryAttack() {
    if (P.weapon === 'none') return false;
    const w = P.weapon, k = KIT[w].atk;
    if (!spend(0, k.mp)) return false; // no stamina in a tick fight; spells still cost mana
    const t = aimAt(k.range);
    if (w === 'sword') { const v = P.combo % 3; startAct('atk', (v === 2 ? 0.95 : 0.68) * SWING.sword, { v, hitAt: v === 2 ? 0.57 : 0.4, chain: v === 2 ? 0.84 : 0.58, lunge: t ? clamp(Math.hypot(t.x - P.x, t.z - P.z) - 1.6, 0, 1.8) : 1.1 }); P.combo++; P.comboT = 1.25 * SWING.sword; sfx(v === 2 ? 'heavy' : 'swing'); }
    else if (w === 'bow') startAct('shoot', 0.72 * SWING.bow, { move: 0.2, chain: 0.62, fireAt: 0.43 });
    else { const sp = autoSpell(); if (sp) { P.mp -= sp.mp; addXp('magic', sp.mp); } startAct('cast', 0.72 * SWING.magic, { move: 0.2, chain: 0.62, basic: true, fireAt: 0.43, spell: sp }); }
    return true;
  }
  function tryAbility(c) {
    if (P.weapon === 'none') return false;
    const ab = KIT[P.weapon].a[c.slot]; if (P.cds[c.slot] > 0) { sfx('nostam'); return false; }
    if (!spend(ab.st, ab.mp)) return false;
    P.cds[c.slot] = ab.cd;
    let ang, dist = ab.range;
    if (c.x != null) { ang = Math.atan2(c.x, c.z); dist = ab.range * c.mag; }
    else { const t = G.lock && G.lock.alive ? G.lock : null; if (t) { ang = Math.atan2(t.x - P.x, t.z - P.z); dist = Math.min(ab.range, Math.hypot(t.x - P.x, t.z - P.z)); } else { ang = moving() ? stickAng() : P.ang; dist = ab.range * 0.6; } } // tapped without aiming: at the locked target, or else the way you face
    if (ab.aim !== 'none') P.ang = ang;
    const tx = P.x + Math.sin(ang) * dist, tz = P.z + Math.cos(ang) * dist;
    switch (ab.id) {
      case 'rush': startAct('rush', 0.34, { ang }); P.iframe = Math.max(P.iframe, 0.12); sfx('dash'); break;
      case 'whirl': startAct('whirl', 0.85); sfx('heavy'); break;
      case 'leap': { const tp = { x: tx, z: tz }; world.resolve(tp, 0.4); startAct('leap', 0.82, { sx: P.x, sz: P.z, tx: tp.x, tz: tp.z }); P.iframe = Math.max(P.iframe, 0.6); sfx('jump'); break; }
      case 'volley': startAct('shoot', 0.75, { volley: 1, move: 0.15, fireAt: 0.45 }); break;
      case 'tumble': startAct('tumble', 0.5, { ang }); P.iframe = Math.max(P.iframe, 0.34); sfx('dash'); break;
      case 'pierce': startAct('shoot', 1.1, { charge: 1, move: 0.1, fireAt: 0.68 }); sfx('cast'); break;
      // ultimates
      case 'cleave': startAct('cleave', 1.1, { ang }); P.iframe = Math.max(P.iframe, 0.2); sfx('heavy'); break;
      case 'storm': { startAct('shoot', 0.8, { rain: 1, move: 0.15, fireAt: 0.48 }); sfx('cast'); for (let i = 0; i < 8; i++) { const a = Math.random() * TAU, q = i ? Math.sqrt(Math.random()) * ab.r * 0.55 : 0; G.delayed.push({ t: 0.9 + i * 0.3, x: tx + Math.sin(a) * q, z: tz + Math.cos(a) * q, r: i ? ab.r * 0.6 : ab.r * 0.8, friendly: true, mult: 1.1, src: 'ranged', arrows: 1 }); } break; }
      case 'starfall': { startAct('cast', 0.9, { noFire: 1, move: 0.1 }); sfx('cast'); for (let i = 0; i < 6; i++) { const a = i * 1.05 + Math.random() * 0.5, q = ab.r * 0.55; G.delayed.push({ t: 1.1 + i * 0.3, x: tx + Math.sin(a) * q, z: tz + Math.cos(a) * q, r: 2.3, friendly: true, mult: 1.9 }); } G.delayed.push({ t: 3.2, x: tx, z: tz, r: ab.r, friendly: true, mult: 4.2 }); break; }
      case 'nova': startAct('nova', 0.8); sfx('cast'); break;
      case 'blink': { const tp = { x: P.x, z: P.z }; for (let i = 1; i <= 12; i++) { const q = { x: P.x + Math.sin(ang) * dist * i / 12, z: P.z + Math.cos(ang) * dist * i / 12 }; const bx = q.x, bz = q.z; world.resolve(q, 0.4); if (Math.hypot(q.x - bx, q.z - bz) < 0.25) { tp.x = q.x; tp.z = q.z; } } fx.flash(P.x, 1, P.z, 1.3, '#9ab0ff'); fx.burst(P.x, 1, P.z, '#9ab0ff', 16, 4, 0.5, 0); P.x = tp.x; P.z = tp.z; P.iframe = Math.max(P.iframe, 0.3); fx.flash(P.x, 1, P.z, 1.3, '#9ab0ff'); fx.burst(P.x, 1, P.z, '#c0d0ff', 16, 4, 0.5, 0); sfx('blink'); addXp('magic', 12); addXp('agility', 6); startAct('cast', 0.22, { move: 1, noFire: 1 }); break; }
      case 'meteor': { startAct('cast', 0.75, { noFire: 1, move: 0.15 }); sfx('cast'); G.delayed.push({ t: 1.15, x: tx, z: tz, r: ab.r, friendly: true, mult: 3.2 }); break; }
    }
    return true;
  }
  function tryDash(aim) {
    if ((P.act && P.act.name === 'dash') || P.dashCd > 0) return false;
    const ang = aim ? Math.atan2(aim.x, aim.z) : moving() ? stickAng() : null, back = ang == null;
    if (!spend(back ? 10 : 16)) return false; P.dashCd = back ? 0.6 : 0.65; // a breath before the next one
    if (back) { startAct('backstep', 0.36, { ang: P.ang + Math.PI }); P.iframe = Math.max(P.iframe, 0.3); }
    else { P.ang = ang; startAct('dash', 0.3, { ang }); P.iframe = Math.max(P.iframe, 0.42); fx.ring(P.x, P.z, 0.3, 1.2, 0.2, '#cfe0ff'); } // a quick, upright burst of speed that slips through attacks
    sfx('dash'); return true;
  }
  function tryFlask() { if (P.flasks <= 0) { sfx('nostam');  return false; } P.flasks--; startAct('flask', 1.5, { move: 0.22, heal: Math.round(P.hpMax * 0.45 + 20) }); sfx('flask'); return true; }
  function wield(w, id) { P.weapon = G.save.weapon = w; if (w === 'none') delete G.save.wid; else if (id) G.save.wid = id; else if (!held()) { const b = G.save.bag.find(q => q && ITEMS[q.id] && ITEMS[q.id].wield === w); if (b) G.save.wid = b.id; } setWeapon(P.ch, w); setWeaponItem(P.ch, held()); P.combo = 0; P.cds = P.allCds[w]; refreshKit(); }
  function refreshKit() { const k = KIT[P.weapon], bare = P.weapon === 'none'; if (!bare) I.icon('atk', k.atk.icon); k.a.forEach((a, i) => I.icon('a' + i, a.icon)); for (const id of ['atk', 'a0', 'a1', 'a2', 'a3', 'lock', 'dash', 'jump', 'flask']) I.hide(id, true); if (bare) G.lock = null; } // tap to fight: no attack, ability, lock-on, dodge or jump buttons
  function toggleLock() { if (G.lock) { G.lock = null; sfx('uiBack'); return; } const t = nearest(18, 2.6, P.ang) || nearest(18); if (t) { G.lock = t; sfx('ui'); } }
  function rest() {
    startAct('rest', 99, {}); P.hp = P.hpMax; P.mp = P.mpMax; P.st = P.stMax; P.flasks = G.save.flasks; sfx('rest'); if (!inTown(P.z)) { G.save.home = 'yard'; fx.ring(LANTERN.x, LANTERN.z, 0.5, 5, 0.9, '#ffd27a'); fx.burst(LANTERN.x + 0.6, 2.3, LANTERN.z, '#ffd27a', 30, 3, 1.4, 1, 2); }
    if (ui.sleep) ui.sleep(); resetEnemies(); questEvent('rest'); ui.persist(); ui.toast('Rested');
  }

  function updatePlayer(dt) {
    const a = P.act; I.poll(); steer(dt);
    for (let i = 0; i < 4; i++) for (const w of WEAPONS) if (P.allCds[w][i] > 0) P.allCds[w][i] -= dt;
    P.iframe -= dt; P.dashCd = (P.dashCd || 0) - dt; P.comboT -= dt; if (P.comboT <= 0) P.combo = 0; P.hpLag -= dt;
    if (P.dead) { a.t += dt; animate(P.ch, { t: G.time, act: 'dead', p: Math.min(1, a.t / 1.2) }, dt); P.ch.root.position.set(P.x, G.baseY, P.z); return; }
    P.stDelay -= dt; if (P.stDelay <= 0) P.st = Math.min(P.stMax, P.st + 17.3 * (1 + gs.str / 100) * dt);
    P.mp = Math.min(P.mpMax, P.mp + (2.4 + L.magic * 0.07) * (1 + gs.mpr / 100) * dt);
    tickBuffs(dt);
    if (!P.dead && P.hp < P.hpMax) { P.heal = (P.heal || 0) + dt; if (P.heal >= 30) { P.heal = 0; P.hp = Math.min(P.hpMax, P.hp + 1); } } // one point of health every half minute, on its own
    // input → actions (with a short buffer so presses during recovery still come out)
    if (I.take('lock') && P.weapon !== 'none') toggleLock();
    if (I.take('dash')) { P.buf = 'dash'; P.bufT = 0.3; P.bufAim = I.dashAim; I.dashAim = null; } if (I.take('jump')) { P.buf = 'jump'; P.bufT = 0.2; } if (I.take('flask')) { P.buf = 'flask'; P.bufT = 0.3; } if (I.take('atk')) { P.buf = 'atk'; P.bufT = 0.3; }
    if (I.casts.length) { P.buf = I.casts.shift(); P.bufT = 0.35; I.casts.length = 0; }
    if (I.atk && !P.buf) { P.buf = 'atk'; P.bufT = 0.05; }
    P.bufT -= dt; if (P.bufT <= 0) P.buf = null;
    const free = !a || (a.chain && a.t >= a.chain), canDash = !a || (a.name !== 'hurt' && a.name !== 'dash' && a.name !== 'leap' && a.name !== 'tumble' && a.name !== 'backstep' && (a.name === 'rest' || a.name === 'flask' || a.t >= (a.hitAt || 0.2)));
    if (P.buf && P.y < (P.top || 0) + 0.01) {
      const b = P.buf; let done = false;
      if (b === 'dash') { if (canDash) { done = tryDash(P.bufAim); if (!done) P.buf = null; } }
      else if (a && a.name === 'rest') { P.act = null; }
      else if (free) { if (b === 'jump') done = tryJump(); else if (b === 'flask') done = tryFlask(); else if (b === 'atk') done = tryAttack(); else done = tryAbility(b); if (!done) P.buf = null; }
      if (done) P.buf = null;
    }
    if (P.act && P.act.name === 'rest' && moving()) P.act = null;
    if (P.act && P.act.name === 'work' && (moving() || P.buf)) P.act = null; // any other intent stops the work
    if (P.tool && !(P.act && P.act.name === 'work')) { P.tool = null; setWeapon(P.ch, P.weapon); }
    if (I.take('interact')) interact();
    // movement
    const act = P.act; let mvx = 0, mvz = 0, sp = RUN * (P.y > (P.top || 0) + 0.01 ? 0.9 : 1) * (P.riding ? 2 : 1); /* mounted: twice the pace (T035) */
    if (act) sp *= act.move || 0;
    if (moving() && sp > 0) { const m = Math.min(1, Math.hypot(I.mx, I.my)); mvx = I.mx * sp; mvz = I.my * sp; if (!act || act.move >= 1) { const to = I.aim && !act ? Math.atan2(I.aim.x, I.aim.z) : G.lock && G.lock.alive && !act ? Math.atan2(G.lock.x - P.x, G.lock.z - P.z) : stickAng(); turn(P, to, dt * 16); } P.kpm = 1.75 + 1.5 * (1 - Math.min(1, m * sp / RUN)); P.walk += dt * m * sp * P.kpm; }
    else if (!act && I.aim) turn(P, Math.atan2(I.aim.x, I.aim.z), dt * 14); // while you aim, the hero turns to face it: that is the only aiming feedback
    else if (!act && G.lock && G.lock.alive) turn(P, Math.atan2(G.lock.x - P.x, G.lock.z - P.z), dt * 12);
    const k = 1 - Math.exp(-dt * 14); P.vx += (mvx - P.vx) * k; P.vz += (mvz - P.vz) * k;
    let dx = P.vx * dt, dz = P.vz * dt;
    if (act) {
      act.t += dt; const p = act.t / act.dur, fs = Math.sin(P.ang), fc = Math.cos(P.ang);
      switch (act.name) {
        case 'work': workTick(act); break;
        case 'atk': if (act.t < act.hitAt) { dx += fs * act.lunge / act.hitAt * dt; dz += fc * act.lunge / act.hitAt * dt; }
          if (once(act, 'hit', act.hitAt)) { const v = act.v; fx.slash(P.x, P.z, P.ang, '#fff2c8', 'slash', 1.1, v === 2 ? 1.15 : 1, v === 1 ? -1 : 1); const n = melee(v === 2 ? 3.0 : 2.7, v === 2 ? 0.8 : 1.15, v === 2 ? 1.6 : 1, v === 2 ? 22 : 11); }
          break;
        case 'shoot': {
          const at = act.fireAt || 0.2;
          if (act.charge && act.t < at) fx.burst(P.x + fs * 0.7, 1.3, P.z + fc * 0.7, '#b8f0ff', 1, 1.5, 0.3, 0);
          if (once(act, 'fire', at)) { sfx('bow'); if (act.rain) { for (let i = -1; i <= 1; i++) fx.burst(P.x + fs * 0.6, 1.8, P.z + fc * 0.6, '#e8f6ff', 5, 6, 0.4, 6); } else if (act.volley) for (let i = -2; i <= 2; i++) shoot('arrow', P.ang + i * 0.16, 0.7, { range: 12 }); else if (act.charge) { shoot('arrow', P.ang, 2.8, { pierce: 1, range: 22, speed: 42, poise: 40 }); G.shake = 0.3; P.kx -= fs * 5; P.kz -= fc * 5; } else shoot('arrow', P.ang, 1); }
          break;
        }
        case 'cast': if (!act.noFire && once(act, 'fire', act.fireAt || 0.2)) { sfx('fire'); const sp = act.spell; shoot('bolt', P.ang, sp ? sp.mult : 1, { range: sp && sp.reach ? sp.reach + 4 : 14, spell: sp }); } break;
        case 'nova': if (once(act, 'hit', 0.32)) { sfx('frost'); fx.ring(P.x, P.z, 0.5, 4.6, 0.4, '#a8e4ff'); fx.disc(P.x, P.z, 4.5, '#6ab8ff', 0.5); fx.burst(P.x, 0.6, P.z, '#c8f0ff', 40, 9, 0.6, -2); for (const e of G.enemies) if (e.alive && Math.hypot(e.x - P.x, e.z - P.z) < 4.5 + e.r) { const c = calc('magic', 1.2); damageEnemy(e, c.d, c.crit, 'magic', 16); e.slow = e.type === 'brute' ? 2.5 : 3.5; } } break;
        case 'whirl': for (const [key, t] of [['h1', 0.24], ['h2', 0.56]]) if (once(act, key, t)) { fx.slash(P.x, P.z, P.ang, '#ffe7b0', 'full', 1.0, 1); sfx('swing'); for (const e of G.enemies) if (e.alive && Math.hypot(e.x - P.x, e.z - P.z) < 3.2 + e.r) { const c = calc('melee', 0.9); damageEnemy(e, c.d, c.crit, 'melee', 12); } } break;
        case 'cleave': {
          if (act.t < 0.66 && Math.random() < 0.7) fx.burst(P.x + fs * 0.4, 2.2, P.z + fc * 0.4, '#ffe9a0', 1, 2, 0.35, 0);
          if (once(act, 'hit', 0.66)) { sfx('slam'); G.shake = 0.8; G.hitstop = Math.max(G.hitstop, 0.1); vibrate(60); fx.slash(P.x, P.z, P.ang, '#ffd76a', 'slash', 1.0, 2.4); fx.slash(P.x, P.z, P.ang, '#fff2c8', 'slash', 1.3, 1.8, -1); fx.ring(P.x + fs * 2.5, P.z + fc * 2.5, 0.6, 4, 0.35, '#ffd27a'); fx.burst(P.x + fs * 2.5, 0.4, P.z + fc * 2.5, '#ffe2a0', 34, 9, 0.6);
            for (const e of G.enemies) if (e.alive && e.state !== 'dormant') { const ex = e.x - P.x, ez = e.z - P.z, dd = Math.hypot(ex, ez); if (dd < 6 + e.r && (dd < 1.6 || Math.abs(adiff(Math.atan2(ex, ez), P.ang)) < 1.05)) { const c = calc('melee', 4.6); damageEnemy(e, c.d, c.crit, 'melee', 130); } } }
          break;
        }
        case 'rush': {
          if (!act.f.hit) { dx += Math.sin(act.ang) * 17 * dt; dz += Math.cos(act.ang) * 17 * dt; if (Math.random() < 0.6) fx.burst(P.x, 0.3, P.z, '#b0a890', 1, 1.5, 0.4);
            for (const e of G.enemies) if (e.alive && e.state !== 'dormant' && Math.hypot(e.x - P.x, e.z - P.z) < 1.2 + e.r) { act.f.hit = 1; const c = calc('melee', 1.2); damageEnemy(e, c.d, c.crit, 'melee', 45); sfx('block'); fx.flash(e.x, 1.2, e.z, 1.4, '#ffe9a0'); G.shake = 0.4; if (e.alive && e.type === 'grunt') { e.state = 'stun'; e.stun = 1.6; if (e.tele) { e.tele.kill(); e.tele = null; } } addXp('defence', 14); act.dur = act.t + 0.14; break; } }
          break;
        }
        case 'leap': { const u = Math.min(1, act.t / 0.7), s = u * u * (3 - 2 * u); const nx = act.sx + (act.tx - act.sx) * s, nz = act.sz + (act.tz - act.sz) * s; dx = nx - P.x; dz = nz - P.z; P.y = Math.sin(u * Math.PI) * 2.6; P.vy = 0;
          if (once(act, 'hit', 0.7)) { P.y = 0; sfx('slam'); G.shake = 0.6; vibrate(50); fx.ring(P.x, P.z, 0.6, 3.2, 0.35, '#ffd27a'); fx.disc(P.x, P.z, 2.8, '#ffb050', 0.35); fx.burst(P.x, 0.3, P.z, '#c8b890', 30, 7, 0.6); for (const e of G.enemies) if (e.alive && Math.hypot(e.x - P.x, e.z - P.z) < 2.8 + e.r) { const c = calc('melee', 2.2); damageEnemy(e, c.d, c.crit, 'melee', 50); } }
          break; }
        case 'dash': { const v = p < 0.75 ? 13.5 : 4; dx = Math.sin(act.ang) * v * dt; dz = Math.cos(act.ang) * v * dt; fx.burst(P.x, 0.9, P.z, '#cfe0ff', 2, 1.2, 0.3, 0); if (Math.random() < 0.5) fx.burst(P.x, 0.2, P.z, '#9a927e', 1, 1.2, 0.4); break; }
        case 'backstep': { const v = p < 0.6 ? 12 : 3; dx = Math.sin(act.ang) * v * dt; dz = Math.cos(act.ang) * v * dt; break; }
        case 'tumble': { if (act.t < 0.32) { dx = -Math.sin(act.ang) * 15 * dt; dz = -Math.cos(act.ang) * 15 * dt; } if (once(act, 'fire', 0.36)) { sfx('bow'); shoot('arrow', act.ang, 1.5, { poise: 20 }); } break; }
        case 'flask': if (act.t > 0.6 && act.t < 1.4) { const h = act.heal * dt / 0.8; P.hp = Math.min(P.hpMax, P.hp + h); if (Math.random() < 0.5) fx.burst(P.x, 1.2, P.z, '#8fff9a', 1, 1.2, 0.6, 1.5); } break;
      }
      if (act.t >= act.dur && act === P.act) P.act = null;
    }
    // knockback + gravity
    dx += P.kx * dt; dz += P.kz * dt; const kd = Math.exp(-dt * 9); P.kx *= kd; P.kz *= kd;
    // Jumping, falling and landing. What is underfoot may be the floor or the top of something low: a bed, a table, a fence.
    { const top = P.top = world.topAt(P); if (!(P.act && P.act.name === 'leap')) { if (P.y > top + 0.001 || P.vy > 0) { P.vy -= 27 * dt; P.y += P.vy * dt; if (P.y <= top && P.vy <= 0) { const hard = P.vy < -3.5; P.y = top; P.vy = 0; if (hard) { sfx('land'); fx.burst(P.x, G.baseY + top + 0.1, P.z, '#9a927e', 6, 2.5, 0.4); } } } else P.y = top; } }
    P.x += dx; P.z += dz;
    for (const e of G.enemies) if (e.alive && P.y < 1.2 && !(P.act && (P.act.name === 'leap'))) { const ex = P.x - e.x, ez = P.z - e.z, d = Math.hypot(ex, ez), m = e.r + 0.4; if (d < m && d > 1e-3) { P.x += ex / d * (m - d); P.z += ez / d * (m - d); } }
    world.resolve(P, 0.4);
    const spd = Math.hypot(P.vx, P.vz) / RUN;
    const an = P.act ? P.act.name : null;
    animate(P.ch, { kpm: P.kpm || 1.75, t: G.time, speed: P.riding || an && an !== 'shoot' && an !== 'cast' && an !== 'flask' ? 0 : spd, walk: P.walk, act: an, p: P.act ? Math.min(1, P.act.t / P.act.dur) : 0, v: P.act && P.act.v, air: P.y > (P.top || 0) + 0.05 }, dt);
    P.ch.root.position.set(P.x - (P.riding ? Math.sin(P.ang) * 0.3 : 0), P.y + G.baseY + (P.riding ? 1.52 : 0), P.z - (P.riding ? Math.cos(P.ang) * 0.3 : 0)); P.ch.root.rotation.y = P.ang; rideTick(dt, spd);
    P.blob.position.set(P.x, 0.06 + G.baseY + (P.top || 0), P.z); P.blob.scale.setScalar(0.55 / (1 + Math.max(0, P.y - (P.top || 0)) * 0.5));
    if (P.ch.W.orb) P.ch.W.orb.scale.setScalar(1 + Math.sin(G.time * 5) * 0.15);
    // boss trigger, drop pickup
    if (boss && boss.state === 'dormant' && P.z < GATE_Z - 2.4) startBoss();
    updateNodes(dt); updateTown(dt); updateWalkers(dt); updateBuildings(dt); updateRegions(dt);
    for (const l of G.loot) { l.t += dt; l.gl.scale.setScalar(0.8 + 0.3 * Math.sin(l.t * 2.4)); l.gl.position.y = 0.62 + 0.05 * Math.sin(l.t * 1.3); }
    const d = G.save.drop; if (d && Math.hypot(d.x - P.x, d.z - P.z) < 1.4) { G.save.coin += d.n; ui.toast(`+${d.n}`); sfx('pickup'); fx.burst(d.x, 0.8, d.z, '#ffb040', 30, 4, 0.9, 1, 2); G.save.drop = null; }
  }
  function interact() {
    if (P.dead || P.act && P.act.name !== 'rest') return;
    const loot = !P.act && lootNear(); if (loot) return takeLoot(loot);
    if (G.say) return sayNext();
    const who = !P.act && npcNear(); if (who) return talk(who);
    const job = !P.act && jobNear(); if (job && job.kind === 'gate') return openGate(job.gate); if (job && job.kind === 'chest') return openChest(); if (job && (job.kind === 'forge' || job.kind === 'bench')) return askMake(job); if (job && (job.kind === 'smelt' || job.kind === 'mend')) return startCraft(job); if (job && job.kind === 'cook') return askCook(job); if (job) return startWork(job);
    if (!P.act && bedNear()) { G.save.home = 'town'; rest(); return; }
    if (!world.retired && Math.hypot(P.x - LANTERN.x, P.z - LANTERN.z) < 3 && !G.inBoss) { if (!P.act) rest(); }
    else if (G.save.bossDown && !boss && Math.hypot(P.x - ALTAR.x, P.z - (ALTAR.z + 2)) < 3.2) { G.save.bossDown = false; spawnBoss(); world.setFog(true); fx.burst(boss.x, 2, boss.z, '#ff7a2a', 50, 6, 1.2, 1, 2); sfx('fog'); }
  }
  // ---------- point and click
  // Everything is done by tapping the world, as in the old-school game on phones. A tap on open ground walks there; a tap on
  // something does the first thing that can be done to it (attack a beast, talk to a person, chop a tree, take an item); a
  // long press lists everything that can be done to it. The hero walks round walls and through doors to get there, then acts.
  // Fights go by the game tick (0.6 s): standing in reach, the hero strikes once every so many ticks, by weapon.
  const TICK = 0.6, ATK_TICKS = { sword: 4, bow: 4, magic: 5 }, REACH = { sword: 1.25, bow: 7.5, magic: 7.5 };
  G.goal = null; G.fight = null;
  const FOE_NAME = { grunt: 'Foe', brute: 'Brute', fox: 'Fox', wolf: 'Wolf', boar: 'Boar', bear: 'Bear', cow: 'Cow', sheep: 'Sheep', chicken: 'Chicken' };
  const foeName = e => e.label || e.elite || FOE_NAME[e.type] || e.type;
  const NODE_NAME = { armoury: "Quartermaster's chest", shop: 'Trader', mine: 'Copper rock', fish: 'Water', clear: 'Rockfall', smelt: 'Furnace', forge: 'Anvil', mend: 'Hen run', chest: 'Chest', table: 'Work table', range: 'Range' };
  const nodeName = n => n.kind === 'ship' ? 'Ship' : n.kind === 'ferry' ? 'Ferry' : n.kind === 'stable' ? 'Stable post' : n.way ? WAYS[n.way].n : n.school ? SCHOOLS[n.school].n.replace('spellbook', 'lectern') : n.rock ? n.rock.n : n.kind === 'chop' ? (n.tier ? n.tier.n : 'Tree') : n.kind === 'pick' ? (ITEMS[n.gives] || { n: 'Plant' }).n : NODE_NAME[n.kind] || n.kind;
  const lootName = l => { const it = ITEMS[l.id] || gearItem(l.id); return it ? it.n : 'Item'; };
  const surfY = (x, z) => world.groundY ? world.groundY(x, z) : walkY(x, z);
  // What there is to tap, each with where it stands, how big it is, what it is called, what can be done to it, and how near
  // the hero has to be to do it.
  function tappables() { try { return tappables0(); } catch (e) { console.error(e); return []; } } /* one faulty thing in the world must never stop every tap: the ground can still be walked (found in build 89) */
  function tappables0() {
    const out = [], lv0 = Math.round(P.lv) === 0;
    for (const e of G.enemies) if (e.alive && e.state !== 'dormant' && e.state !== 'dead') out.push({ k: 'foe', ref: e, x: e.x, z: e.z, y: e.beast ? surfY(e.x, e.z) : G.baseY, r: Math.max(0.5, e.r), h: e.h, name: foeName(e), lvl: e.dummy ? 0 : Math.round((e.lv || (e.B && e.B.lv) || { fox: 1, wolf: 5, boar: 8, bear: 15 }[e.type] || 0) * (e.boss ? 1.6 : e.elite || e.chief ? 1.25 : 1)), acts: ['Attack'], lv: 0 });
    if (lv0) for (const n of npcs) out.push({ k: 'npc', ref: n, x: n.x, z: n.z, y: surfY(n.x, n.z), r: 0.5, h: 1.8, name: (TALK[n.id] && TALK[n.id].who) || 'Villager', acts: ['Talk-to'], reach: 1.9, lv: 0 });
    for (const l of G.loot) out.push({ k: 'loot', ref: l, x: l.x, z: l.z, y: l.m ? l.m.position.y - 0.4 : surfY(l.x, l.z), r: 0.45, h: 0.6, name: lootName(l), acts: ['Take'], reach: 1.3, lv: l.lv || 0 });
    if (lv0) {
      for (const n of nodes) {
        let acts = [], name = nodeName(n), reach = n.reach - 0.2, h = 1.2;
        if (TRADE[n.kind]) { if (!(n.out > 0)) acts = [TRADE[n.kind].word]; h = n.kind === 'chop' ? 4 : n.kind === 'fish' ? 0.4 : n.kind === 'pick' ? 0.7 : 1.2; }
        else if (n.kind === 'range') acts = ['Cook'];
        else if (n.kind === 'table') { acts = ['Make']; reach = n.reach + 0.1; }
        else if (n.kind === 'shop') acts = ['Trade']; else if (n.kind === 'armoury') acts = ['Open']; else if (n.kind === 'stable') acts = ['Ask']; else if (n.kind === 'ferry') { acts = ['Cross']; h = 1.2; } else if (n.kind === 'ship') { acts = (SHIPS[n.key] || []).filter(k => quayAt(k)).map(k => 'Sail to ' + quayAt(k)[2]); h = 1.2; } else if (n.kind === 'way') { acts = [WAYS[n.way].needs && !(G.save.mended || {})[n.way] && !ways()[n.way] ? 'Mend' : 'Touch']; h = 1.6; } else if (n.kind === 'teach') { acts = ['Read']; h = 1.5; }
        else if (n.kind === 'smelt') { acts = ['Smelt']; h = 2; } else if (n.kind === 'forge') acts = ['Forge'];
        else if (n.kind === 'chest') { if (n.out === 0) acts = ['Open']; h = 0.8; }
        else if (n.kind === 'mend') { if (!G.save.flags.mended) acts = ['Mend']; }
        else continue;
        out.push({ k: 'node', ref: n, x: n.x, z: n.z, y: surfY(n.x, n.z), r: Math.max(0.5, n.r || 0.5), h, name, acts, reach: Math.max(0.9, reach), lv: 0 });
      }
      for (const f of fires) if ((f.lv || 0) === 0) out.push({ k: 'fire', ref: f, x: f.x, z: f.z, y: surfY(f.x, f.z), r: 0.5, h: 0.6, name: 'Fire', acts: ['Cook'], reach: 1.5, lv: 0 });
      for (const g of town.city.gates) if (!g.open) out.push({ k: 'gate', ref: g, x: g.x, z: g.z, y: (g.y || 0), r: g.w / 2, h: 3, name: 'Gate', acts: ['Open'], lv: 0 });
    }
    out.push({ k: 'bed', x: town.bed[0], z: town.bed[1], y: null, r: 0.7, h: 0.7, name: 'Bed', acts: ['Sleep'], reach: 1.4, lv: 1 });
    return out;
  }
  // The floor under a point: a building's floor at the hero's own storey when it is the one he is in, otherwise the land.
  function floorAt(x, z) { const b = at(x, z); if (!b) return walkY(x, z); const mine = at(P.x, P.z) === b; return lvY(b, mine ? Math.round(P.lv) : 0); }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  // A tap on the screen: the nearest thing under the finger, or else the point of floor or land it falls on.
  function pick(cx, cy) {
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    let ground = null;
    for (let t = 0.5, prev = 0; t < 320; prev = t, t += t < 60 ? 0.25 : 0.6) {
      const x = o.x + d.x * t, z = o.z + d.z * t, y = o.y + d.y * t;
      if (y <= floorAt(x, z)) { let a = prev, b = t; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (o.y + d.y * m <= floorAt(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } ground = { x: o.x + d.x * b, z: o.z + d.z * b, t: b }; break; }
    }
    let best = null, bt = 1e9;
    for (const c of tappables()) {
      if (c.k === 'bed') { const b = at(P.x, P.z); if (!b || Math.round(P.lv) !== 1 || at(c.x, c.z) !== b) continue; c.y = lvY(b, 1); }
      const pad = 0.35;
      for (const f of [0.15, 0.5, 0.85]) { const y = c.y + c.h * f; if (Math.abs(d.y) < 1e-4) continue; const t = (y - o.y) / d.y; if (t <= 0) continue; const hx = o.x + d.x * t - c.x, hz = o.z + d.z * t - c.z; if (Math.hypot(hx, hz) < c.r + pad && t < bt && (!ground || t < ground.t + 2)) { bt = t; best = c; } }
      if (ground && c.k !== 'gate') { const g = Math.hypot(ground.x - c.x, ground.z - c.z); const s = ground.t + g * 4; if (g < c.r + 0.45 && s < bt) { bt = s; best = c; } } // a near miss on the ground still counts, for small things and fat fingers
    }
    return { thing: best, ground };
  }

  // ---- paths: the floor round the hero, cut into half-metre squares, open or blocked by walls, furniture and fences on his storey
  const PG = { cs: 0.5 };
  function pathGrid(ax, az, bx, bz, lv) {
    const cs = PG.cs, pad = 14, R = 0.42;
    let x0 = Math.min(ax, bx) - pad, x1 = Math.max(ax, bx) + pad, z0 = Math.min(az, bz) - pad, z1 = Math.max(az, bz) + pad;
    const cap = 150; if (x1 - x0 > cap) { const m = (ax + bx) / 2; x0 = Math.max(x0, m - cap / 2); x1 = Math.min(x1, m + cap / 2); } if (z1 - z0 > cap) { const m = (az + bz) / 2; z0 = Math.max(z0, m - cap / 2); z1 = Math.min(z1, m + cap / 2); }
    const w = Math.ceil((x1 - x0) / cs), h = Math.ceil((z1 - z0) / cs), b = new Uint8Array(w * h);
    const mark = (cx0, cx1, cz0, cz1, test) => { const i0 = Math.max(0, Math.floor((cx0 - x0) / cs)), i1 = Math.min(w - 1, Math.floor((cx1 - x0) / cs)), j0 = Math.max(0, Math.floor((cz0 - z0) / cs)), j1 = Math.min(h - 1, Math.floor((cz1 - z0) / cs)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { if (!test || test(x0 + (i + 0.5) * cs, z0 + (j + 0.5) * cs)) b[j * w + i] = 1; } };
    for (const c of world.cols) {
      if ((c.lv || 0) !== lv) continue;
      if (c.t === 'c') { const r = c.r + R; if (c.x + r < x0 || c.x - r > x1 || c.z + r < z0 || c.z - r > z1) continue; if (npcs.some(n => n.col === c)) continue; mark(c.x - r, c.x + r, c.z - r, c.z + r, (x, z) => Math.hypot(x - c.x, z - c.z) < r); } // people step aside; they are not walls
      else { if (c.x1 + R < x0 || c.x0 - R > x1 || c.z1 + R < z0 || c.z0 - R > z1) continue; mark(c.x0 - R, c.x1 + R, c.z0 - R, c.z1 + R, (x, z) => { const nx = clamp(x, c.x0, c.x1), nz = clamp(z, c.z0, c.z1); return Math.hypot(x - nx, z - nz) < R; }); }
    }
    // flights of stairs are kept off every path: they are climbed on purpose, end to end, never cut across by chance
    for (const B of town.buildings) if (B.ramps && B.x + B.hw > x0 && B.x - B.hw < x1 && B.z + B.hd > z0 && B.z - B.hd < z1) for (const r of B.ramps) if (r.a === lv || r.b === lv) mark(r.x0 - R, r.x1 + R, r.z0 - R, r.z1 + R);
    return { x0, z0, w, h, b, cs };
  }
  const gcell = (g, x, z) => { const i = Math.floor((x - g.x0) / g.cs), j = Math.floor((z - g.z0) / g.cs); return i < 0 || j < 0 || i >= g.w || j >= g.h ? -1 : j * g.w + i; };
  const gx = (g, c) => g.x0 + (c % g.w + 0.5) * g.cs, gz = (g, c) => g.z0 + (Math.floor(c / g.w) + 0.5) * g.cs;
  function gopen(g, x, z, rad = 6) { const c = gcell(g, x, z); if (c >= 0 && !g.b[c]) return c; let best = -1, bd = 1e9; for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) { const k = gcell(g, x + di * g.cs, z + dj * g.cs); if (k < 0 || g.b[k]) continue; const d = Math.hypot(gx(g, k) - x, gz(g, k) - z); if (d < bd) { bd = d; best = k; } } return best; }
  function gclear(g, x0, z0, x1, z1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.2)); for (let i = 1; i < n; i++) { const c = gcell(g, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); if (c < 0 || g.b[c]) return false; } return true; }
  // A* over the squares, eight ways, never cutting a corner. If the goal can't be reached, the nearest square to it that can.
  function findPath(ax, az, bx, bz, lv) {
    const g = pathGrid(ax, az, bx, bz, lv), s = gopen(g, ax, az, 3), t = gopen(g, bx, bz, 8); if (s < 0 || t < 0) return [[bx, bz]];
    const N = g.w * g.h, cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), shut = new Uint8Array(N), heap = [], tx = t % g.w, tz = Math.floor(t / g.w);
    const H = c => { const dx = Math.abs(c % g.w - tx), dz = Math.abs(Math.floor(c / g.w) - tz); return (dx + dz) + (Math.SQRT2 - 2) * Math.min(dx, dz); };
    const push = (c, f) => { heap.push([f, c]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
    cost[s] = 0; push(s, H(s)); let near = s, nh = H(s), n = 0;
    while (heap.length && n++ < 60000) {
      const c = pop(); if (shut[c]) continue; shut[c] = 1; if (c === t) { near = t; break; }
      const hc = H(c); if (hc < nh) { nh = hc; near = c; }
      const i = c % g.w, j = Math.floor(c / g.w);
      for (const [di, dj] of NB) { const a = i + di, d = j + dj; if (a < 0 || d < 0 || a >= g.w || d >= g.h) continue; const k = d * g.w + a; if (g.b[k] || shut[k]) continue; if (di && dj && (g.b[j * g.w + a] || g.b[d * g.w + i])) continue; const nc = cost[c] + (di && dj ? Math.SQRT2 : 1); if (nc < cost[k]) { cost[k] = nc; from[k] = c; push(k, nc + H(k)); } }
    }
    const cells = []; for (let c = near; c >= 0; c = from[c]) cells.push(c); cells.reverse();
    // pull the string: from each corner, on to the farthest square that can be reached in a straight line
    const pts = []; let cx = ax, cz = az, k = 0;
    while (k < cells.length - 1) { let f = k + 1; for (let m = cells.length - 1; m > k + 1; m--) if (gclear(g, cx, cz, gx(g, cells[m]), gz(g, cells[m]))) { f = m; break; } cx = gx(g, cells[f]); cz = gz(g, cells[f]); pts.push([cx, cz]); k = f; }
    if (near === t && gclear(g, cx, cz, bx, bz) && !g.b[gcell(g, bx, bz)]) pts.push([bx, bz]);
    return pts.length ? pts : [[bx, bz]];
  }
  // A goal on another storey: walk to the foot (or head) of the stairs, up (or down) them, and plan again from there.
  function stairsToward(lvTo) {
    const B = at(P.x, P.z) || (G.goal && at(G.goal.x, G.goal.z)); if (!B || !B.ramps) return null;
    const lv = P.lv;
    for (const r of B.ramps) {
      const enter = t => { const v = r.from + (r.to - r.from) * t + (t ? 1 : -1) * Math.sign(r.to - r.from) * 0.45, c = r.ax === 'x' ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2; return r.ax === 'x' ? [v, c] : [c, v]; }; // just off one end of the flight
      if (lv === r.mid) { const up = Math.abs(r.b - lvTo) < Math.abs(r.a - lvTo); const [x, z] = enter(up ? 1 : 0); return { pts: [[x, z]], ramp: true }; } // already on the stairs: carry on to the end nearer the goal
      if (lv === r.a && Math.abs(r.b - lvTo) < Math.abs(r.a - lvTo)) return { foot: enter(0), top: enter(1) };
      if (lv === r.b && Math.abs(r.a - lvTo) < Math.abs(r.b - lvTo)) return { foot: enter(1), top: enter(0) };
    }
    return null;
  }
  function plan() {
    const g = G.goal; if (!g) return;
    const lvTo = g.lv ?? Math.round(P.lv);
    if (P.lv !== lvTo) { const s = stairsToward(lvTo); if (s) { if (s.ramp) { g.path = s.pts; g.stairs = true; } else { g.path = findPath(P.x, P.z, s.foot[0], s.foot[1], P.lv).concat([s.top]); g.stairs = true; } g.left = g.path.length; return; } }
    g.stairs = false; g.path = findPath(P.x, P.z, g.x, g.z, Math.round(P.lv)); g.left = g.path.length;
  }
  // The yellow cross for a walk, the red one for anything else, where the finger came down.
  function cross(x, y, red) { const el = document.createElement('div'); el.className = 'tapx' + (red ? ' red' : ''); el.style.left = x + 'px'; el.style.top = y + 'px'; el.innerHTML = '<svg viewBox="0 0 16 16"><path d="M3 3L13 13M13 3L3 13" stroke="#000" stroke-width="4.5" stroke-linecap="round"/><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'; document.body.appendChild(el); setTimeout(() => el.remove(), 520); }
  function walkTo(x, z) {
    G.fight = null; G.lock = null; const B = at(x, z), mine = B && B === at(P.x, P.z); let lv = mine ? Math.round(P.lv) : 0;
    // a tap on a flight of stairs means up them, or down them: to just off the far end
    if (B && B.ramps) for (const r of B.ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { const cur = mine ? P.lv : 0, upTo = Math.abs(cur - r.a) < Math.abs(cur - r.b) ? r.b : r.a, t = upTo === r.b ? 1 : 0, v = r.from + (r.to - r.from) * t + (t ? 1 : -1) * Math.sign(r.to - r.from) * 0.45, c = r.ax === 'x' ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2; [x, z] = r.ax === 'x' ? [v, c] : [c, v]; lv = upTo; break; }
    G.goal = { x, z, lv, thing: null }; plan();
  }
  function goDo(c, act) {
    if (act === 'Examine') { ui.toast(examine(c)); return; }
    if (c.k === 'foe') { if (P.weapon === 'none') { sfx('nostam'); ui.toast('Wield a weapon first (Bag)'); return; } G.goal = null; G.fight = c.ref; G.fightPath = null; return; }
    G.fight = null; G.lock = null;
    let x = c.x, z = c.z; if (c.k === 'gate') z = P.z < c.z ? c.z - 1.1 : c.z + 1.1; // a gate is opened from the side the hero stands on
    G.goal = { x, z, lv: c.lv, thing: c, act }; plan();
  }
  function examine(c) {
    if (c.k === 'foe') return `${c.name}. Hitpoints ${c.ref.hpMax}.`;
    if (c.k === 'node' && c.ref.tier) return `${c.name}. Woodcutting ${c.ref.tier.lv}.`;
    if (c.k === 'node' && c.ref.out > 0) return `${c.name}. Nothing left for now.`;
    if (c.k === 'loot') return `${c.name}${c.ref.n > 1 ? ' ×' + c.ref.n : ''}.`;
    return c.name + '.';
  }
  // Doing the thing, once in reach. Jobs are put together the way the old prompt did, then go the same way.
  function doThing(c, act) {
    if (P.dead || P.act && P.act.name !== 'rest') return;
    P.ang = Math.atan2(c.x - P.x, c.z - P.z);
    if (c.k === 'npc') return talk(c.ref);
    if (c.k === 'loot') return G.loot.includes(c.ref) ? takeLoot(c.ref) : null;
    if (c.k === 'bed') { G.save.home = 'town'; return rest(); }
    let job = null; const n = c.ref;
    if (c.k === 'gate') { if (!n.open) openGate(n); return; }
    if (c.k === 'fire') { if (!rawHeld()) { ui.toast('Nothing raw to cook'); return; } job = { kind: 'cook', word: 'Cook', x: n.x, z: n.z, fire: n }; }
    else if (n.kind === 'range') job = { kind: 'cook', word: 'Cook', x: n.x, z: n.z, fire: n };
    else if (n.kind === 'chest') { if (n.out === 0) openChest(); return; }
    else if (n.kind === 'mend') { if (jobsAt() !== 0 || G.save.flags.mended) { ui.toast('Not yet'); return; } job = { kind: 'mend', word: 'Mend', x: n.x, z: n.z, node: n }; }
    else if (n.kind === 'table') job = { kind: 'bench', word: 'Make', x: n.x, z: n.z, node: n };
    else if (n.kind === 'shop' || n.kind === 'teach' || n.kind === 'armoury' || n.kind === 'way' || n.kind === 'stable' || n.kind === 'ferry' || n.kind === 'ship') job = { kind: n.kind, word: act, x: n.x, z: n.z, node: n };
    else if (n.kind === 'smelt' || n.kind === 'forge') job = { kind: n.kind, word: act, x: n.x, z: n.z, node: n };
    else if (TRADE[n.kind]) { if (n.out > 0) { ui.toast('Nothing left for now'); return; } job = { kind: n.kind, word: TRADE[n.kind].word, x: n.x, z: n.z, node: n }; }
    if (!job) return;
    if (job.kind === 'shop') return openStore(); if (job.kind === 'teach') return openTeacher(job.node); if (job.kind === 'armoury') return openArmoury(); if (job.kind === 'way') return useWay(job.node); if (job.kind === 'stable') return openStable(); if (job.kind === 'ferry') return takeFerry(job.node); if (job.kind === 'ship') return sail(job.node, job.word); if (job.kind === 'forge' || job.kind === 'bench') return askMake(job); if (job.kind === 'smelt' || job.kind === 'mend') return startCraft(job); if (job.kind === 'cook') return askCook(job); return startWork(job);
  }
  function inReach(c) {
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (c.k === 'gate') return Math.abs(P.x - c.x) < c.ref.w / 2 + 0.3 && Math.abs(P.z - c.z) < 1.7;
    return d <= c.reach && Math.round(P.lv) === (c.lv || 0);
  }
  // the list a long press opens
  const menuEl = document.createElement('div'); menuEl.id = 'tapmenu'; document.body.appendChild(menuEl);
  const closeMenu = () => { menuEl.classList.remove('on'); };
  // rows: [words, {name, k} or null, what to do]
  function showMenu(cx, cy, rows) {
    rows = rows.concat([['Cancel', null, null]]);
    menuEl.innerHTML = '<div class="tmh">Choose Option</div>' + rows.map((r, i) => `<div class="tmr" data-i="${i}">${r[0]}${r[1] ? ` <b class="${r[1].k === 'foe' ? 'foe' : r[1].k === 'npc' ? 'npc' : r[1].k === 'item' ? 'item' : 'obj'}">${r[1].name}</b>${r[1].lvl ? ` <i class="lv ${r[1].lvl > combatLevel(L) + 5 ? 'hard' : r[1].lvl < combatLevel(L) - 5 ? 'easy' : 'even'}">(level ${r[1].lvl})</i>` : ''}` : ''}</div>`).join(''); /* a foe's level, coloured by how it stands to yours, as in old-school RuneScape (T052) */
    menuEl.classList.add('on');
    const k = window.__ui || 1, w = menuEl.offsetWidth * k, h = menuEl.offsetHeight * k; menuEl.style.left = clamp(cx - w / 2, 6, innerWidth - w - 6) + 'px'; menuEl.style.top = clamp(cy - 14, 6, innerHeight - h - 6) + 'px';
    let armed = false; menuEl.onpointerdown = e => { e.stopPropagation(); armed = true; }; // only a touch that begins on the list chooses from it: the press that opened it does not
    menuEl.onpointerup = e => { e.stopPropagation(); if (!armed) return; const el = e.target.closest('.tmr'); closeMenu(); if (!el) return; const f = rows[+el.dataset.i][2]; if (f) f(); }; // chosen on the lift of the finger, so that nothing under the list is tapped by the same touch
  }
  G.showMenu = showMenu;
  function openMenu(cx, cy, c, ground) {
    const rows = [];
    if (c) for (const a of c.acts) rows.push([a, c, () => { cross(cx, cy, true); goDo(c, a); }]);
    if (ground) rows.push(['Walk here', null, () => { cross(cx, cy, false); walkTo(ground.x, ground.z); }]);
    if (c) rows.push(['Examine', c, () => goDo(c, 'Examine')]);
    showMenu(cx, cy, rows);
  }
  addEventListener('pointerdown', e => { if (menuEl.classList.contains('on') && !menuEl.contains(e.target)) closeMenu(); }, true);
  I.onTap = (cx, cy, long) => {
    if (!G.active || P.dead) return;
    if (G.say) { sayNext(); return; } // in a conversation, a tap anywhere goes on to the next line
    closeMenu(); const { thing, ground } = pick(cx, cy);
    if (long) { if (thing || ground) openMenu(cx, cy, thing, ground); return; }
    if (thing && thing.acts.length) { cross(cx, cy, true); goDo(thing, thing.acts[0]); }
    else if (ground) { cross(cx, cy, false); walkTo(ground.x, ground.z); }
  };
  // Each frame: walk the path by setting the stick, as a thumb would; act on arrival; fight by the tick.
  function steer(dt) {
    P.atkCd = (P.atkCd || 0) - dt;
    if (P.dead) { G.goal = null; G.fight = null; return; }
    if (Math.hypot(I.sx, I.sy) > 0.1) { G.goal = null; G.fight = null; return; } // keys still work on a computer, and take over
    const e = G.fight;
    if (e) {
      if (!e.alive || e.state === 'dead') { G.fight = null; G.lock = null; return; }
      const d = Math.hypot(e.x - P.x, e.z - P.z) - e.r, rch = (autoSpell() || {}).reach || (heldClass() || {}).reach || REACH[P.weapon] || 1.25;
      if (d > rch) { // close in, on a path refreshed as the foe moves
        const fp = G.fightPath; if (!fp || G.time - fp.t > 0.5 || Math.hypot(fp.ex - e.x, fp.ez - e.z) > 1.5) G.fightPath = { t: G.time, ex: e.x, ez: e.z, path: findPath(P.x, P.z, e.x, e.z, Math.round(P.lv)) };
        G.lock = null; follow(G.fightPath.path, 0.25); return;
      }
      G.fightPath = null; G.lock = e;
      if (!P.act) turn(P, Math.atan2(e.x - P.x, e.z - P.z), dt * 14);
      if (P.atkCd <= 0 && (!P.act || P.act.name === 'rest')) { if (P.act) P.act = null; P.ang = Math.atan2(e.x - P.x, e.z - P.z); if (tryAttack(true)) { const sp = P.act && P.act.spell; P.atkCd = TICK * ((sp && sp.ticks) || (heldClass() || {}).ticks || ATK_TICKS[P.weapon] || 4); P.gather = sp && sp.ticks >= 7 ? 1 : 0; } else P.atkCd = TICK; }
      return;
    }
    const g = G.goal; if (!g) return;
    if (g.thing && inReach(g.thing)) { const c = g.thing, a = g.act; G.goal = null; I.mx = I.my = 0; doThing(c, a); return; }
    if (!g.path || !g.path.length) {
      if (g.stairs) { plan(); if (!g.path.length) G.goal = null; return; }
      if (g.thing && !g.tried) { g.tried = true; plan(); return; } // came up short of it: try once more
      if (g.thing) ui.toast("I can't reach that.");
      G.goal = null; return;
    }
    // stuck against something: plan again, and give up after a few tries
    g.st = g.st || { t: G.time, x: P.x, z: P.z, n: 0 };
    if (G.time - g.st.t > 0.8) { const moved = Math.hypot(P.x - g.st.x, P.z - g.st.z); if (moved < 0.25) { if (++g.st.n > 3) { G.goal = null; return; } plan(); } g.st.t = G.time; g.st.x = P.x; g.st.z = P.z; }
    follow(g.path, g.thing ? 0.3 : 0.12);
  }
  function follow(path, near) {
    while (path.length) { const [x, z] = path[0]; if (Math.hypot(x - P.x, z - P.z) < (path.length > 1 ? 0.35 : near)) path.shift(); else break; }
    if (!path.length) { I.mx = I.my = 0; return; }
    const [x, z] = path[0], dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz), sl = path.length > 1 ? 1 : Math.min(1, 0.35 + d * 1.2);
    I.mx = dx / d * sl; I.my = dz / d * sl;
  }
  // When something strikes the hero and he is doing nothing else, he turns on it (auto retaliate).
  function retaliate(src) { if (src && src.alive && typeof src.x === 'number' && !G.fight && !G.goal && P.weapon !== 'none' && (!P.act || P.act.name === 'rest')) { G.fight = src; G.lock = src; } }
  G.items = ITEMS;
  G.quests = QUESTS; G.dbg = { landY: (x, z) => landY(x, z), slope: (x, z) => slopeAt(x, z), country: (x, z) => { const m = blend(x, z, []); let b = 0; for (let k = 1; k < 4; k++) if (m[4 + k] > m[4 + b]) b = k; return m[b].b; }, quays: () => ['F10', 'C4', 'I4', 'E9', 'G9'].map(k => [k, quayAt(k)]), sail: (word) => sail(nodes.find(n => n.kind === 'ship' && Math.hypot(n.x - P.x, n.z - P.z) < 14), word), ferry: () => takeFerry(nodes.find(n => n.kind === 'ferry' && Math.hypot(n.x - P.x, n.z - P.z) < 12)), talk: n => talk(n), sayNext: () => sayNext(), strike: (e, d) => damageEnemy(e, d, false, 'melee'), stable: () => openStable(), regions: () => Object.keys(regions), region: id => regions[id], blocked: (x, z) => { const q = { x, z }; world.resolve(q, 0.4); return Math.hypot(q.x - x, q.z - z) > 0.05; }, useWay: id => useWay(G.wayNodes.find(n => n.way === id)), hurt: d => hurtPlayer(d, P.x + 1, P.z, null, {}), openArmoury, wield, pick, walkTo, goDo, tappables, findPath, hitInfo, held, recalc: () => recalc(), openStore: () => openStore(), make: (st) => recipeRows(st).map(r => [r.id, r.n]), project: (x, y, z) => fx.project(x, y, z) }; // for the automated tests
  // Hit splats: red with the damage, blue for a miss.
  const splats = [];
  function splat(x, y, z, n) { const el = document.createElement('div'); el.className = 'splat' + (n ? '' : ' miss'); el.textContent = n; layer.appendChild(el); splats.push({ el, x, y, z, t: 0, o: (Math.random() - 0.5) * 18 }); }
  function updateSplats(dt) { for (let i = splats.length - 1; i >= 0; i--) { const s = splats[i]; s.t += dt; if (s.t > 1.1) { s.el.remove(); splats.splice(i, 1); continue; } const [x, y, v] = fx.project(s.x, s.y, s.z); s.el.style.display = v ? 'flex' : 'none'; s.el.style.transform = `translate(${x + s.o}px,${y - s.t * 14}px)`; s.el.style.opacity = s.t > 0.8 ? (1.1 - s.t) / 0.3 : 1; } }
  function startBoss() { G.inBoss = true; world.gateSolid = true; world.setFog(true); boss.state = 'intro'; boss.t = 0; boss.aggro = true; sfx('fog'); setTimeout(() => sfx('roar'), 500); $('#bossbar').style.display = 'block'; setTension(1); if (P.z > GATE_Z - 1.6) P.z = GATE_Z - 1.6; }

  // ---------- enemy AI
  // Falling fire: a white-hot core in a shell of flame, dragging a long tapering tail back up the line it is falling along.
  const FALL = 1.0, fallDir = new THREE.Vector3(1.2, 10, -3).normalize(), fallQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), fallDir);
  const fallCore = new THREE.SphereGeometry(0.55, 18, 12), fallShell = new THREE.SphereGeometry(1, 20, 14).scale(1, 1.25, 1).translate(0, 0.15, 0), fallTail = new THREE.ConeGeometry(0.92, 6.5, 16, 6, true).translate(0, 3.6, 0);
  { const p = fallTail.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), w = 1 + 0.16 * Math.sin(a * 5 + y * 2.1) * Math.min(1, y / 2); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } } // licks of flame down the tail
  const fallMats = c => [new THREE.MeshBasicMaterial({ color: '#fff3c4' }), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, depthWrite: false }), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })];
  const fallFoe = fallMats('#ff6a30'), fallOwn = fallMats('#ffb050');
  function fallIn(d) { const m = new THREE.Group(), ms = d.friendly ? fallOwn : fallFoe; m.add(new THREE.Mesh(fallCore, ms[0]), new THREE.Mesh(fallShell, ms[1]), new THREE.Mesh(fallTail, ms[2])); m.quaternion.copy(fallQ); m.scale.setScalar(Math.max(0.3, d.r * 0.2)); scene.add(m); return m; }
  const windP = (t, wind) => { const u = Math.min(1, t / (wind * 0.6)); return 0.35 * u * u * (3 - 2 * u); }; // a wind-up is drawn back in the first part, then held until it lets go
  // ---------- finding a way round obstacles
  // The ground is cut into half-metre squares, each marked open or blocked. From wherever something is headed, a count of
  // steps is spread outward across the open squares; walking toward the neighbour with the lower count leads round
  // whatever is in the way. A foe that can see its goal in a straight line just walks at it.
  const NAV = { cs: 0.5, x0: 0, z0: 0, w: 0, h: 0, block: null, gate: null, toP: null, pCell: -1, pT: -9, homes: new Map(), off: false };
  G.nav = NAV;
  function navBuild() {
    let x0 = ARENA.x - ARENA.r, x1 = ARENA.x + ARENA.r, z0 = ARENA.z - ARENA.r, z1 = LANTERN.z;
    for (const c of world.cols) { if (inTown(c.t === 'c' ? c.z : c.z0)) continue; if (c.t === 'c') { x0 = Math.min(x0, c.x - c.r); x1 = Math.max(x1, c.x + c.r); z0 = Math.min(z0, c.z - c.r); z1 = Math.max(z1, c.z + c.r); } else { x0 = Math.min(x0, c.x0); x1 = Math.max(x1, c.x1); z0 = Math.min(z0, c.z0); z1 = Math.max(z1, c.z1); } }
    const cs = NAV.cs; NAV.x0 = x0 - 1.5; NAV.z0 = z0 - 1.5; NAV.w = Math.ceil((x1 - x0 + 3) / cs); NAV.h = Math.ceil((z1 - z0 + 3) / cs);
    const b = NAV.block = new Uint8Array(NAV.w * NAV.h), q = { x: 0, z: 0 };
    for (let j = 0; j < NAV.h; j++) for (let i = 0; i < NAV.w; i++) { const x = NAV.x0 + (i + 0.5) * cs, z = NAV.z0 + (j + 0.5) * cs; q.x = x; q.z = z; world.resolve(q, 0.45); b[j * NAV.w + i] = Math.hypot(q.x - x, q.z - z) > 0.1 ? 1 : 0; }
    NAV.gate = world.gateSolid; NAV.toP = null; NAV.pCell = -1; NAV.homes.clear();
  }
  const navCell = (x, z) => { const i = Math.floor((x - NAV.x0) / NAV.cs), j = Math.floor((z - NAV.z0) / NAV.cs); return i < 0 || j < 0 || i >= NAV.w || j >= NAV.h ? -1 : j * NAV.w + i; };
  const navX = c => NAV.x0 + (c % NAV.w + 0.5) * NAV.cs, navZ = c => NAV.z0 + (Math.floor(c / NAV.w) + 0.5) * NAV.cs;
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // the open neighbours of a square; a diagonal step is allowed only when it doesn't cut a corner
  function navNear(c, out) { const w = NAV.w, b = NAV.block, i = c % w, j = Math.floor(c / w); let n = 0;
    for (const [di, dj] of NB) { const a = i + di, d = j + dj; if (a < 0 || d < 0 || a >= w || d >= NAV.h) continue; const k = d * w + a; if (b[k]) continue; if (di && dj && (b[j * w + a] || b[d * w + i])) continue; out[n++] = k; } return n; }
  // the nearest open square to a point, for goals and walkers that sit just inside a blocked one
  function navOpen(x, z) { const c = navCell(x, z); if (c >= 0 && !NAV.block[c]) return c; let best = -1, bd = 1e9; for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const k = navCell(x + di * NAV.cs, z + dj * NAV.cs); if (k < 0 || NAV.block[k]) continue; const d = Math.hypot(navX(k) - x, navZ(k) - z); if (d < bd) { bd = d; best = k; } } return best; }
  function navField(tx, tz) { const f = new Uint16Array(NAV.w * NAV.h).fill(65535), s = navOpen(tx, tz); if (s < 0) return f; const qu = new Int32Array(NAV.w * NAV.h), nb = new Int32Array(8); let a = 0, z = 0; f[s] = 0; qu[z++] = s;
    while (a < z) { const c = qu[a++], d = f[c] + 1, n = navNear(c, nb); for (let i = 0; i < n; i++) { const k = nb[i]; if (f[k] > d) { f[k] = d; qu[z++] = k; } } } return f; }
  function navClear(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.25)); for (let i = 1; i <= n; i++) { const c = navCell(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); if (c < 0 || NAV.block[c]) return false; } return true; }
  function navToPlayer() { if (!NAV.block || NAV.gate !== world.gateSolid) navBuild(); const c = navCell(P.x, P.z); if (!NAV.toP || (c !== NAV.pCell && G.time - NAV.pT > 0.12)) { NAV.toP = navField(P.x, P.z); NAV.pCell = c; NAV.pT = G.time; } return NAV.toP; }
  function navHome(e) { if (!NAV.block || NAV.gate !== world.gateSolid) navBuild(); let f = NAV.homes.get(e); if (!f) { f = navField(e.home.x, e.home.z); NAV.homes.set(e, f); } return f; }
  const navNb = new Int32Array(8);
  // which way to walk to reach (tx, tz): straight at it when the way is clear, otherwise along the counted path, cutting
  // ahead to the farthest square on it that can be reached in a straight line
  function navAng(e, tx, tz, field) {
    const direct = Math.atan2(tx - e.x, tz - e.z); if (NAV.off || !field) return direct;
    if (navClear(e.x, e.z, tx, tz)) return direct;
    let cur = navOpen(e.x, e.z); if (cur < 0 || field[cur] === 65535) return direct;
    let best = -1;
    for (let s = 0; s < 10; s++) { let nxt = -1, nd = field[cur]; const n = navNear(cur, navNb); for (let i = 0; i < n; i++) if (field[navNb[i]] < nd) { nd = field[navNb[i]]; nxt = navNb[i]; } if (nxt < 0) break; cur = nxt; if (s === 0 || navClear(e.x, e.z, navX(cur), navZ(cur))) best = cur; else break; }
    return best < 0 ? direct : Math.atan2(navX(best) - e.x, navZ(best) - e.z);
  }
  function moveEnemy(e, sp, dt) { e.x += Math.sin(e.ang) * sp * dt; e.z += Math.cos(e.ang) * sp * dt; e.walk += dt * sp * 1.9 / (e.type === 'brute' ? 2 : 1); e.spd = sp; }
  function hitPlayerShape(e, shape, dmg, o) {
    const ok = shape.t === 'cone' ? inCone(e.x, e.z, e.ang, shape.r, shape.a / 2, P.x, P.z, 0.3) : shape.t === 'rect' ? inRect(e.x, e.z, e.ang, shape.w, shape.l, P.x, P.z, 0.3) : Math.hypot(P.x - shape.x, P.z - shape.z) < shape.r + 0.3;
    if (ok) hurtPlayer(dmg, e.x, e.z, e, o); return ok;
  }
  function updateGrunt(e, dt) {
    const dx = P.x - e.x, dz = P.z - e.z, dist = Math.hypot(dx, dz), toP = Math.atan2(dx, dz), slow = e.slow > 0 ? 0.45 : 1; e.slow -= dt; e.spd = 0;
    const st = e.st; st.act = null; st.p = 0;
    switch (e.state) {
      case 'idle': e.t += dt; if (!P.dead && (dist < 9 || e.aggro) && P.z > GATE_Z - 0.5) { e.state = 'chase'; e.aggro = true; e.cool = 0.9; } else if (Math.sin(e.t * 0.4 + e.home.x) > 0.8) e.ang += dt * 0.5; break;
      case 'chase':
        if (P.dead || P.z < GATE_Z - 1 || Math.hypot(e.x - e.home.x, e.z - e.home.z) > 26) { e.state = 'return'; e.aggro = false; break; }
        turn(e, dist > 1.9 ? navAng(e, P.x, P.z, navToPlayer()) : toP, 4.5 * dt * slow); e.cool -= dt;
        if (dist > 1.9) moveEnemy(e, 2.6 * slow, dt);
        if (e.cool <= 0) { if (dist < 2.5) { e.state = 'windup'; e.t = 0; e.atk = { k: 'slash', wind: 0.95, rec: 1.15, shape: { t: 'cone', r: 2.8, a: 1.7 }, v: 4 }; } else if (dist > 3.4 && dist < 7 && Math.random() < dt * 0.5) { e.state = 'windup'; e.t = 0; e.atk = { k: 'lunge', wind: 1.1, rec: 1.35, shape: { t: 'rect', w: 1.3, l: 6 }, v: 3 }; sfx('grunt'); } }
        break;
      case 'windup': e.t += dt * slow; if (e.t < e.atk.wind * 0.45) turn(e, toP, 1.8 * dt); st.act = 'atk'; st.v = e.atk.v; st.p = windP(e.t, e.atk.wind);
        if (e.t >= e.atk.wind) { e.tele = null; sfx('swing'); if (e.atk.k === 'slash') { fx.slash(e.x, e.z, e.ang, '#ff8a70', 'slash', 1.1, 1.05); hitPlayerShape(e, e.atk.shape, 26); e.state = 'recover'; e.t = 0; } else { e.state = 'dash'; e.t = 0; e.hitDone = false; } }
        break;
      case 'dash': e.t += dt; st.act = 'atk'; st.v = e.atk.v; st.p = 0.36 + 0.26 * Math.min(1, e.t / 0.2); moveEnemy(e, 27, dt); fx.burst(e.x, 0.3, e.z, '#9a927e', 1, 1.5, 0.3);
        if (!e.hitDone && dist < 1.3) { e.hitDone = true; hurtPlayer(32, e.x, e.z, e); } if (e.t >= 0.2) { e.state = 'recover'; e.t = 0.14; } break;
      case 'recover': e.t += dt; st.act = 'atk'; st.v = e.atk.v; st.p = e.t < 0.14 ? 0.36 + 0.26 * e.t / 0.14 : 0.62 + 0.38 * (e.t - 0.14) / (e.atk.rec - 0.14); if (e.t >= e.atk.rec) { e.state = 'chase'; e.cool = 0.9 + Math.random() * 0.9; } break;
      case 'hurt': e.t += dt; st.act = 'hurt'; st.p = e.t / 0.42; if (e.t > 0.42) { e.state = 'chase'; e.cool = Math.min(e.cool, 0.25); } break;
      case 'stun': e.stun -= dt; st.act = 'stun'; if (e.stun <= 0) { e.state = 'chase'; e.cool = 0.3; } break;
      case 'return': { const hx = e.home.x - e.x, hz = e.home.z - e.z, hd = Math.hypot(hx, hz); turn(e, hd > 0.4 ? navAng(e, e.home.x, e.home.z, navHome(e)) : Math.atan2(hx, hz), 6 * dt); if (hd > 0.4) moveEnemy(e, 3, dt); else e.state = 'idle'; e.hp = Math.min(e.hpMax, e.hp + 20 * dt); if (!P.dead && dist < 7 && P.z > GATE_Z) { e.state = 'chase'; e.aggro = true; } break; }
    }
  }
  const BA = {
    sweep: { wind: 1.45, rec: 1.35, shape: { t: 'cone', r: 5.2, a: 2.2 }, v: 5, dmg: 40 },
    back: { wind: 1.1, rec: 1.25, shape: { t: 'cone', r: 5.2, a: 2.2 }, v: 6, dmg: 38 },
    slam: { wind: 1.7, rec: 1.7, shape: { t: 'rect', w: 2.8, l: 7 }, v: 7, dmg: 52 },
  };
  function bossAttack(e, k) { const a = BA[k], f = e.phase === 2 ? 0.92 : 1; e.state = 'windup'; e.t = 0; e.atk = { ...a, k, wind: a.wind * f }; sfx('grunt'); }
  function updateBoss(e, dt) {
    const dx = P.x - e.x, dz = P.z - e.z, dist = Math.hypot(dx, dz), toP = Math.atan2(dx, dz), slow = e.slow > 0 ? 0.6 : 1, p2 = e.phase === 2; e.slow -= dt; e.spd = 0;
    const st = e.st; st.act = null; st.p = 0;
    switch (e.state) {
      case 'dormant': st.act = 'kneel'; e.ang = 0; break;
      case 'intro': e.t += dt; st.act = e.t < 0.6 ? 'kneel' : 'roar'; st.p = (e.t - 0.6) / 1.6; turn(e, toP, dt * 2); if (e.t > 0.6 && e.t < 0.7) G.shake = 0.5; if (e.t > 2.2) { e.state = 'chase'; e.cool = 0.6; } break;
      case 'phase': e.t += dt; st.act = 'roar'; st.p = e.t / 1.8; if (Math.random() < 0.7) fx.burst(e.x + (Math.random() - .5) * 2, 0.3, e.z + (Math.random() - .5) * 2, '#ff7a2a', 2, 3, 0.8, 3, 2); if (e.t > 1.8) { e.state = 'chase'; e.cool = 0.3; fx.ring(e.x, e.z, 1, 9, 0.5, '#ff8a30'); if (dist < 5 && P.y < 0.5) hurtPlayer(10, e.x, e.z, e, { kb: 14 }); } break;
      case 'chase':
        if (P.dead) { st.act = null; break; }
        turn(e, dist > 3.6 ? navAng(e, P.x, P.z, navToPlayer()) : toP, 2.6 * dt * slow); e.cool -= dt; if (dist > 3.6) moveEnemy(e, (p2 ? 3.5 : 2.9) * slow, dt);
        if (e.cool <= 0 && Math.abs(adiff(toP, e.ang)) < 0.7) {
          const r = Math.random();
          if (dist < 6) bossAttack(e, r < 0.45 ? 'sweep' : 'slam');
          else if (p2 && r < 0.3) { e.state = 'rain'; e.t = 0; sfx('roar'); for (let i = 0; i < 5; i++) { const x = P.x + (i ? (Math.random() - .5) * 7 : P.vx * 0.3), z = P.z + (i ? (Math.random() - .5) * 7 : P.vz * 0.3), t = 1.4 + i * 0.34; G.delayed.push({ t, x, z, r: 1.9, dmg: 30, src: e }); } }
          else if (r < 0.62) { e.state = 'leap'; e.t = 0; e.sx = e.x; e.sz = e.z; const tp = { x: P.x + P.vx * 0.2, z: P.z + P.vz * 0.2 }; world.resolve(tp, 1.3); e.tx = tp.x; e.tz = tp.z; e.dur = p2 ? 1.5 : 1.7; sfx('grunt'); }
          else bossAttack(e, 'slam');
        }
        break;
      case 'windup': e.t += dt * slow; if (e.t < e.atk.wind * 0.5) turn(e, toP, 1.2 * dt); /* it commits to a direction halfway through, so stepping round it works */ st.act = 'atk'; st.v = e.atk.v; st.p = windP(e.t, e.atk.wind);
        if (e.t >= e.atk.wind) {
          e.tele = null; sfx('heavy'); const k = e.atk.k;
          if (k === 'slam') { const ix = e.x + Math.sin(e.ang) * 4.2, iz = e.z + Math.cos(e.ang) * 4.2; sfx('slam'); G.shake = 0.8; vibrate(60); fx.burst(ix, 0.3, iz, '#ffb060', 36, 8, 0.7); fx.disc(ix, iz, 2.6, '#ff7a30', 0.4); hitPlayerShape(e, e.atk.shape, e.atk.dmg, { kb: 9 }); G.waves.push({ x: ix, z: iz, r: 1.2, max: 10, sp: 6.5, dmg: 20, src: e, m: fx.ring(ix, iz, 1.2, 10, (10 - 1.2) / 6.5, '#ff8a30') }); }
          else { fx.slash(e.x, e.z, e.ang, p2 ? '#ffb050' : '#ff7a60', 'wide', 1.6, 1.12, k === 'back' ? -1 : 1); G.shake = 0.35; hitPlayerShape(e, e.atk.shape, e.atk.dmg, { kb: 10 }); }
          e.state = 'recover'; e.t = 0;
        }
        break;
      case 'recover': e.t += dt; st.act = 'atk'; st.v = e.atk.v; st.p = e.t < 0.16 ? 0.36 + 0.26 * e.t / 0.16 : 0.62 + 0.38 * (e.t - 0.16) / (e.atk.rec - 0.16);
        if (e.t >= e.atk.rec * (p2 ? 0.9 : 1)) { if (p2 && e.atk.k === 'sweep' && dist < 7.5 && Math.random() < 0.5) { e.ang = toP; bossAttack(e, 'back'); } else if (p2 && e.atk.k === 'back' && dist < 8 && Math.random() < 0.35) { e.ang = toP; bossAttack(e, 'slam'); } else { e.state = 'chase'; e.cool = (p2 ? 0.7 : 1.1) + Math.random() * 0.8; } }
        break;
      case 'leap': { e.t += dt; const u = Math.min(1, e.t / e.dur), a = clamp((u - 0.25) / 0.7, 0, 1), s = a * a * (3 - 2 * a); st.act = 'leap'; st.p = u * 0.95; e.x = e.sx + (e.tx - e.sx) * s; e.z = e.sz + (e.tz - e.sz) * s; e.y = Math.sin(a * Math.PI) * 5; if (a < 0.5) turn(e, Math.atan2(e.tx - e.x, e.tz - e.z), dt * 6);
        if (u >= 1) { e.y = 0; e.tele = null; sfx('boom'); G.shake = 1; vibrate(80); fx.ring(e.x, e.z, 1, 5, 0.4, '#ff8a30'); fx.disc(e.x, e.z, 3.6, '#ff6a20', 0.45); fx.burst(e.x, 0.3, e.z, '#ffb060', 46, 9, 0.8); if (Math.hypot(P.x - e.x, P.z - e.z) < 3.8) hurtPlayer(46, e.x, e.z, e, { kb: 12 }); e.state = 'recover'; e.t = 0.16; e.atk = { rec: 1.6, v: 7, k: 'leap' }; }
        break; }
      case 'rain': e.t += dt; st.act = 'call'; st.p = e.t / 1.5; turn(e, toP, dt * 2); if (e.t > 1.5) { e.state = 'chase'; e.cool = 0.9; } break;
      case 'stun': e.stun -= dt; st.act = 'stun'; if (e.stun <= 0) { e.state = 'chase'; e.cool = 0.5; e.poise = e.poiseMax; } break;
    }
  }
  function updateEnemies(dt) {
    for (let i = G.enemies.length - 1; i >= 0; i--) {
      const e = G.enemies[i], st = e.st; st.t = G.time;
      if (e.flash > 0) { e.flash -= dt; if (e.flash <= 0) tint(e, e.slow > 0 ? '#12305a' : '#000000'); } else if (e.slow > 0 && e.alive) tint(e, '#12305a'); else if (e.slow > -0.1 && e.slow <= 0) tint(e, '#000000');
      if (e.dummy) { e.blob.position.set(e.x, e.ch.root.position.y + 0.06, e.z); e.ch.root.rotation.z = e.flash > 0 ? 0.08 : 0; if (e.mend > 0 && (e.mend -= dt) <= 0) e.hp = e.hpMax; continue; }
      if (e.live) { if (updateLive(e, dt)) { removeEnemy(e); G.enemies.splice(i, 1); } continue; }
      if (e.folk) { updateFolk(e, dt); continue; }
      if (e.beast) {
        if (!e.alive) { e.t += dt; e.pose.dead = Math.min(1, e.t / 0.5); e.pose.move = 0; e.pose.t = G.time; poseFox(e.ch, e.pose); e.blob.visible = false; if (e.t > 2.2) e.ch.root.position.y = -(e.t - 2.2) * 0.6; if (e.t > 3.2) { removeEnemy(e); G.enemies.splice(i, 1); } continue; }
        updateFox(e, dt); if (e.state !== 'dormant') world.resolve(e, e.r); { const gy = world.groundY(e.x, e.z); e.ch.root.position.set(e.x, gy, e.z); e.ch.root.rotation.y = e.ang + Math.PI; e.blob.position.set(e.x, gy + 0.06, e.z); } continue; // (the beast is modelled with its head towards -z, so it is turned about to face the way it is going)
      }
      if (!e.alive) {
        e.t += dt; st.act = 'dead'; st.p = Math.min(1, e.t / 1.2); st.speed = 0; animate(e.ch, st, dt);
        const lim = e.type === 'brute' ? 3.2 : 2.2; if (e.type === 'brute' && e.t < 2.4 && Math.random() < 0.6) fx.burst(e.x + (Math.random() - .5) * 3, 0.5, e.z + (Math.random() - .5) * 3, '#ff8a30', 3, 3, 1.2, 2, 2);
        if (e.t > lim - 1) e.ch.root.position.y = -(e.t - (lim - 1)) * 1.2 * (e.type === 'brute' ? 2 : 1); e.blob.visible = false;
        if (e.t > lim) { if (e.type === 'brute') { fx.burst(e.x, 1, e.z, '#ffd27a', 80, 8, 1.6, 1, 2); boss = null; bossLight.intensity = 0; } removeEnemy(e); G.enemies.splice(i, 1); }
        continue;
      }
      if (e.type === 'grunt') updateGrunt(e, dt); else { updateBoss(e, dt); bossLight.position.set(e.x, 3.2 + e.y, e.z + 2.4); bossLight.intensity = e.phase === 2 ? 26 : 16; }
      for (const o of G.enemies) if (o !== e && o.alive) { const ex = e.x - o.x, ez = e.z - o.z, d = Math.hypot(ex, ez), m = e.r + o.r + 0.2; if (d < m && d > 1e-3) { e.x += ex / d * (m - d) * 0.5; e.z += ez / d * (m - d) * 0.5; } }
      if (e.state !== 'leap') world.resolve(e, e.r);
      st.speed = Math.min(1, e.spd / (e.type === 'brute' ? 4 : 3.3)); st.walk = e.walk; st.kpm = e.type === 'brute' ? 0.95 : 1.9;
      animate(e.ch, st, dt); e.ch.root.position.set(e.x, e.y, e.z); e.ch.root.rotation.y = e.ang;
      e.blob.position.set(e.x, 0.06, e.z); e.blob.scale.setScalar((e.type === 'brute' ? 1.6 : 0.55) / (1 + e.y * 0.3));
    }
  }
  function updateWorldFx(dt) {
    for (let i = G.projs.length - 1; i >= 0; i--) {
      const p = G.projs[i]; if (p.tgt) { const t = p.tgt; if (!t.alive) p.life = 0; else { const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1, sp = Math.hypot(p.vx, p.vz); p.vx = dx / d * sp; p.vz = dz / d * sp; p.life = Math.max(p.life, 0.2); p.m.rotation.y = Math.atan2(dx, dz); } } p.x += p.vx * dt; p.z += p.vz * dt; p.life -= dt; p.m.position.set(p.x, 1.25, p.z); let dead = p.life <= 0;
      if (p.kind === 'bolt') fx.burst(p.x, 1.25, p.z, '#ff8a30', 1, 0.8, 0.3, 0); else if (p.pierce) fx.burst(p.x, 1.25, p.z, '#b8f0ff', 2, 0.8, 0.3, 0);
      for (const e of G.enemies) { if (!e.alive || e.state === 'dormant' || p.hit.has(e) || e.y > 2.5 || (p.tgt && e !== p.tgt)) continue; if (Math.hypot(e.x - p.x, e.z - p.z) < e.r + p.r) { p.hit.add(e); const c = calc(p.src, p.mult); damageEnemy(e, c.d, c.crit, p.src, p.poise); if (p.spell && p.spell.hold && e.alive) { e.slow = Math.max(e.slow || 0, p.spell.hold * TICK); e.cd = (e.cd || 0) + p.spell.hold * TICK * 0.5; fx.ring(e.x, e.z, e.r + 0.6, e.r, 0.5, p.spell.school === 'elf' ? '#7fae3a' : '#bfe6ff'); } /* held back: it moves at half speed and its next bite is put off */ if (p.kind === 'bolt') { fx.flash(p.x, 1.25, p.z, 0.9, '#ffb050'); } if (!p.pierce) { dead = true; break; } } }
      if (!dead && !p.tgt) { const q = { x: p.x, z: p.z }; if (world.resolve(q, 0.1) && Math.hypot(q.x - p.x, q.z - p.z) > 0.02) { dead = true; fx.burst(p.x, 1.25, p.z, p.kind === 'bolt' ? '#ffb050' : '#e0d8c0', 6, 3, 0.3); } }
      if (dead) { scene.remove(p.m); G.projs.splice(i, 1); }
    }
    for (let i = G.waves.length - 1; i >= 0; i--) {
      const w = G.waves[i]; w.r += w.sp * dt; const d = Math.hypot(P.x - w.x, P.z - w.z);
      if (!w.hit && !w.dead && Math.abs(d - w.r) < 0.55) { if (P.y > 0.55 || P.iframe > 0) { w.jumped = true; } else if (!w.jumped) { w.hit = true; hurtPlayer(w.dmg, w.x, w.z, w.src, { kb: 8 }); } }
      if (w.r >= w.max || w.dead) { if (w.dead && w.m) w.m.visible = false; G.waves.splice(i, 1); }
    }
    for (let i = G.delayed.length - 1; i >= 0; i--) {
      const d = G.delayed[i]; d.t -= dt;
      if (!d.arrows) { if (!d.m && d.t <= FALL) d.m = fallIn(d); if (d.m) d.m.position.set(d.x + d.t * 1.2, 0.4 + d.t / FALL * 10, d.z - d.t * 3); } // what is coming can be seen falling
      if (d.t <= 0) {
        G.delayed.splice(i, 1); if (d.m) { scene.remove(d.m); d.m = null; }
        if (d.arrows) { sfx('bow'); fx.disc(d.x, d.z, d.r, '#bfe6ff', 0.25); fx.burst(d.x, 0.3, d.z, '#e8f6ff', 14, 5, 0.4); G.shake = Math.max(G.shake, 0.15); }
        else { sfx('boom'); G.shake = Math.max(G.shake, 0.5); fx.flash(d.x, 0.8, d.z, d.r * 0.9, '#ffb050', 0.35); fx.disc(d.x, d.z, d.r, '#ff7a20', 0.45); fx.burst(d.x, 0.4, d.z, '#ffb060', 34, 8, 0.8); fx.ring(d.x, d.z, 0.5, d.r * 1.2, 0.35, '#ffd27a'); }
        if (d.friendly) { for (const e of G.enemies) if (e.alive && Math.hypot(e.x - d.x, e.z - d.z) < d.r + e.r) { const c = calc(d.src || 'magic', d.mult); damageEnemy(e, c.d, c.crit, d.src || 'magic', d.arrows ? 12 : 45); } }
        else if (Math.hypot(P.x - d.x, P.z - d.z) < d.r + 0.3) hurtPlayer(d.dmg, d.x, d.z, d.src);
      }
    }
  }

  // ---------- HUD
  const orbHp = $('#orbHp'), orbMp = $('#orbMp'); let orbMpN = -1;
  const hud = { hp: $('.b.hp i'), hpl: $('.b.hp u'), st: $('.b.st i'), mp: $('.b.mp i'), hpt: $('#hpt'), fl: $('#flaskInfo'), emb: $('#embn'), bb: $('#bossbar .bb i'), bbl: $('#bossbar .bb u'), prompt: $('#prompt'), mini: $('#mini').getContext('2d') };
  let lagHp = 1, lagBoss = 1, lastEmb = -1, lastPrompt = '', miniT = 0, meBar = null;
  function updateHud(dt) {
    const hp = clamp(P.hp / P.hpMax, 0, 1); hud.hp.style.transform = `scaleX(${hp})`; if (P.hpLag <= 0) lagHp += (hp - lagHp) * Math.min(1, dt * 5); if (lagHp < hp) lagHp = hp; hud.hpl.style.transform = `scaleX(${lagHp})`;
    hud.st.style.transform = `scaleX(${clamp(P.st / P.stMax, 0, 1)})`; hud.mp.style.transform = `scaleX(${clamp(P.mp / P.mpMax, 0, 1)})`;
    const ht = `${Math.ceil(P.hp)} / ${P.hpMax}`; if (hud.hpt.textContent !== ht) { hud.hpt.textContent = ht; orbHp.lastChild.textContent = Math.max(0, Math.ceil(P.hp)); orbHp.firstChild.style.height = hp * 100 + '%'; }
    const mt = Math.floor(P.mp); if (mt !== orbMpN) { orbMpN = mt; orbMp.lastChild.textContent = mt; orbMp.firstChild.style.height = clamp(P.mp / P.mpMax, 0, 1) * 100 + '%'; }
    if (G.save.coin !== lastEmb) { lastEmb = G.save.coin; hud.emb.textContent = lastEmb.toLocaleString(); }
    const k = KIT[P.weapon];
    I.show('atk', { off: P.st <= 0 });
    k.a.forEach((a, i) => { const cd = P.cds[i]; I.show('a' + i, { cd: cd > 0 ? cd / a.cd : 0, text: cd > 0 ? (cd < 1 ? cd.toFixed(1) : Math.ceil(cd)) : '', off: P.mp < a.mp }); });
    I.show('dash', { off: P.st <= 0 }); I.show('jump', { off: P.st < JUMP_ST || P.y > (P.top || 0) + 0.01 }); I.show('flask', { count: P.flasks, off: P.flasks <= 0 }); I.show('lock', { on: !!G.lock });
    // prompt
    let pr = ''; const free = false, job = null; if (G.say) pr = 'Next'; else if (true) { } else if (!P.dead && lootNear()) pr = 'Take'; else if (free && npcNear()) pr = 'Talk'; else if (job) pr = job.word; else if (free && bedNear()) pr = 'Rest'; else if (!P.dead && !G.inBoss && !world.retired) { if (Math.hypot(P.x - LANTERN.x, P.z - LANTERN.z) < 3 && !(P.act && P.act.name === 'rest')) pr = 'Rest'; else if (G.save.bossDown && !boss && Math.hypot(P.x - ALTAR.x, P.z - (ALTAR.z + 2)) < 3.2) pr = 'Wake'; }
    // and what, or who, it is
    let what = ''; if (pr === 'Take') { const l = lootNear(), it = ITEMS[l.id] || gearItem(l.id); what = it ? it.n : ''; } else if (pr === 'Talk') { const n = npcNear(); what = (TALK[n.id] && TALK[n.id].who) || ''; }
    else if (job && pr === job.word) what = job.kind === 'chop' ? (job.node.tier ? job.node.tier.n : 'Tree') : job.kind === 'pick' ? ITEMS[job.node.gives].n : job.kind === 'cook' ? (job.fire.kind === 'range' ? 'Range' : 'Fire') : job.node && job.node.rock ? job.node.rock.n : ({ mine: 'Copper rock', fish: 'Water', clear: 'Rockfall', smelt: 'Furnace', forge: 'Anvil', mend: 'Hen run', chest: 'Chest', bench: 'Work table' })[job.kind] || '';
    else if (pr === 'Rest') what = 'Bed';
    const key = pr + '|' + what; if (key !== lastPrompt) { lastPrompt = key; hud.prompt.textContent = pr; if (what) { const s = document.createElement('small'); s.textContent = what; hud.prompt.appendChild(s); } hud.prompt.classList.toggle('on', !!pr); }
    if (boss && G.inBoss) { const b = clamp(boss.hp / boss.hpMax, 0, 1); hud.bb.style.transform = `scaleX(${b})`; lagBoss += (b - lagBoss) * Math.min(1, dt * 2.5); hud.bbl.style.transform = `scaleX(${Math.max(b, lagBoss)})`; } else lagBoss = 1;
    // overhead bars
    for (const e of G.enemies) { if (!e.bar) continue; const show = e.alive && (e.aggro || e.hp < e.hpMax); if (show) { const [x, y, v] = fx.project(e.x, (e.beast ? world.groundY(e.x, e.z) : 0) + e.h + 0.35, e.z); e.bar.style.display = v ? 'block' : 'none'; e.bar.style.transform = `translate(${x}px,${y}px)`; e.bar.firstChild.style.transform = `scaleX(${clamp(e.hp / e.hpMax, 0, 1)})`; e.bar.children[1].style.transform = `scaleX(${e.state === 'stun' ? 0 : clamp(e.poise / e.poiseMax, 0, 1)})`; } else if (e.bar.style.display !== 'none') e.bar.style.display = 'none'; }
    if (HERO_BAR && !P.dead) { const [x, y] = fx.project(P.x, P.y + 2.25, P.z); meBar.style.display = 'block'; meBar.style.transform = `translate(${x}px,${y}px)`; meBar.firstChild.style.transform = `scaleX(${hp})`; meBar.children[1].style.transform = `scaleX(${clamp(P.st / P.stMax, 0, 1)})`; } else meBar.style.display = 'none';
    // lock ring + aim indicator
    if (G.lock && G.lock.alive) { lockRing.visible = true; lockRing.position.set(G.lock.x, 0.12, G.lock.z); lockRing.scale.setScalar(G.lock.r + 0.6 + Math.sin(G.time * 6) * 0.06); lockRing.rotation.y = G.time * 1.5; if (Math.hypot(G.lock.x - P.x, G.lock.z - P.z) > 24) G.lock = null; } else lockRing.visible = false;
    const d = G.save.drop; dropMesh.visible = !!d; if (d) { dropMesh.position.set(d.x, 0.8 + Math.sin(G.time * 2) * 0.15, d.z); if (Math.random() < 0.3) fx.burst(d.x, 0.8, d.z, '#ffb040', 1, 1, 0.8, 1.5, 1); }
    if (hud.fl.textContent) hud.fl.textContent = ''; // the flask button shows its own count, and the weapon is in the hero's hand
    updateSplats(dt);
    miniT -= dt; if (miniT <= 0) { miniT = 0.12; drawMini(); }
  }
  function drawMini() {
    const c = hud.mini, s = 4.6, W = 192; c.clearRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(96, 96, 94, 0, TAU); c.clip(); c.translate(96, 96); c.rotate(I.yaw); c.translate(-P.x * s, -P.z * s); // the map turns with the camera: up is the way the camera faces
    c.fillStyle = 'rgba(70,66,84,.75)'; c.fillRect(-16 * s, -22.5 * s, 32 * s, 40.5 * s); c.beginPath(); c.arc(ARENA.x * s, ARENA.z * s, ARENA.r * s, 0, TAU); c.fill(); c.fillRect(-2.5 * s, -24.5 * s, 5 * s, 3 * s);
    c.fillStyle = 'rgba(20,18,26,.9)'; for (const o of world.cols) { if (o.t === 'c') { if (o.r < 0.6) continue; c.beginPath(); c.arc(o.x * s, o.z * s, o.r * s, 0, TAU); c.fill(); } else if (o.x1 - o.x0 < 14 && o.z1 - o.z0 < 14) c.fillRect(o.x0 * s, o.z0 * s, (o.x1 - o.x0) * s, (o.z1 - o.z0) * s); }
    if (boss || !G.save.bossDown) { c.fillStyle = 'rgba(200,215,255,.85)'; c.fillRect(-2.5 * s, GATE_Z * s - 3, 5 * s, 5); }
    c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(LANTERN.x * s, LANTERN.z * s, 6, 0, TAU); c.fill();
    if (G.save.drop) { c.fillStyle = '#ff8a20'; c.beginPath(); c.arc(G.save.drop.x * s, G.save.drop.z * s, 5, 0, TAU); c.fill(); }
    for (const e of G.enemies) { if (!e.alive || e.state === 'dormant') continue; c.fillStyle = e.type === 'brute' ? '#ff3030' : '#e0484f'; c.beginPath(); c.arc(e.x * s, e.z * s, e.type === 'brute' ? 9 : 5, 0, TAU); c.fill(); }
    c.translate(P.x * s, P.z * s); c.rotate(-P.ang + Math.PI); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 8); c.lineTo(0, 4); c.lineTo(-7, 8); c.closePath(); c.fill(); c.restore();
  }

  // ---------- lifecycle
  // ---------- things on the ground, the bag, and wearing gear
  // What is left on the ground is the thing itself (see loot.js), with a faint glint over it so that small things can be found.
  const glintGeo = new THREE.SphereGeometry(0.1, 10, 8), glintMat = new THREE.MeshBasicMaterial({ color: '#fff0c4', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
  function dropLoot(id, n, x, z, o = {}) { const q = { x, z }; if (o.y == null) world.resolve(q, 0.3); const m = rimmed(lootModel(id, n, G.save.app)), gl = new THREE.Mesh(glintGeo, glintMat); const lv = o.y != null || !P ? 0 : P.lv; m.position.set(q.x, o.y != null ? o.y : world.groundY(q.x, q.z) + (lv > 0 ? town.FLOOR : 0), q.z); m.rotation.y = o.ry != null ? o.ry : Math.random() * 6.28; m.add(gl); scene.add(m); G.loot.push({ id, n, x: q.x, z: q.z, lv, m, gl, key: o.key, t: Math.random() * 6 }); }
  // A thing that can be picked up wears a very light rim, so that it reads as loose from a way off: the same shape,
  // a little larger, drawn pale and inside out behind it.
  const rimMat = new THREE.MeshBasicMaterial({ color: '#fff4d0', side: THREE.BackSide, transparent: true, opacity: 0.5, depthWrite: false });
  function rimmed(m) {
    m.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(m), c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3()), k = 1 + Math.min(0.5, 0.05 / Math.max(0.08, Math.max(size.x, size.y, size.z)) * 2), rim = new THREE.Group();
    m.traverse(o => { if (o.isMesh && o.geometry) { const q = new THREE.Mesh(o.geometry, rimMat); q.applyMatrix4(o.matrixWorld); rim.add(q); } });
    const hold = new THREE.Group(); hold.add(rim); rim.position.copy(c).multiplyScalar(-1); hold.position.copy(c); hold.scale.setScalar(k); m.add(hold); return m;
  }
  function clearLoot() { for (const l of G.loot) scene.remove(l.m); G.loot.length = 0; }
  function lootNear() { let b = null, bd = 1.7; for (const l of G.loot) { if ((l.lv || 0) !== P.lv) continue; const d = Math.hypot(l.x - P.x, l.z - P.z); if (d < bd) { bd = d; b = l; } } return b; }
  function takeLoot(l) {
    const left = bagAdd(G.save.bag, l.id, l.n), got = l.n - left;
    if (got) { ui.toast(ITEMS[l.id].n + (got > 1 ? ' ×' + got : '')); sfx('pickup'); questEvent('item', l.id); }
    if (left) { l.n = left; ui.toast('Bag full'); return; }
    scene.remove(l.m); G.loot.splice(G.loot.indexOf(l), 1); if (l.key) G.save.taken.push(l.key); // a thing set out in the world is taken once
  }
  function rollDrops(e) { if (e.boss) { const t = e.B.lv < 8 ? 1 : e.B.lv < 16 ? 2 : e.B.lv < 28 ? 3 : 4, cls = Object.keys(WCLASS), id = weaponId(cls[Math.floor(Math.random() * cls.length)], t); dropLoot('bone', 3, e.x + 0.5, e.z); if (ITEMS[id]) dropLoot(id, 1, e.x - 0.5, e.z + 0.4); } for (const [ch, what, n] of (e.elite && DROPS[e.elite] ? DROPS[e.type].concat(DROPS[e.elite]) : DROPS[e.type]) || []) if (Math.random() < ch) { const a = Math.random() * 6.28; dropLoot(Array.isArray(what) ? what[Math.floor(Math.random() * what.length)] : what, n, e.x + Math.sin(a) * 0.6, e.z + Math.cos(a) * 0.6); } }
  // Gear is modelled on the body, so changing it rebuilds the hero where he stands.
  function rebuildHero() { const old = P.ch, ch = buildHumanoid({ kind: 'human', app: G.save.app, gear: G.save.gear, weapon: P.weapon }); ch.weapon = P.weapon; setWeaponItem(ch, held()); ch.root.scale.setScalar(0.94); ch.root.position.copy(old.root.position); ch.root.rotation.copy(old.root.rotation); scene.add(ch.root); disposeHumanoid(old); P.ch = ch; }
  function gearChanged() { recalc(); P.hp = Math.min(P.hp, P.hpMax); P.st = Math.min(P.st, P.stMax); P.mp = Math.min(P.mp, P.mpMax); rebuildHero(); sfx('ui'); }
  G.bag = {
    equip(i) { const b = G.save.bag[i], it = b && ITEMS[b.id]; if (!it || !it.slot) return false; if (it.req) for (const k in it.req) if (L[k] < it.req[k]) { sfx('nostam'); ui.toast(`Needs ${SKILL_INFO[k].name.toLowerCase()} ${it.req[k]}`); return false; } const old = gearItem(it.slot, G.save.gear[it.slot]); G.save.gear[it.slot] = it.gi; G.save.bag[i] = old ? { id: old, n: 1 } : null; gearChanged(); return true; },
    unequip(slot) { const id = gearItem(slot, G.save.gear[slot]); if (!id) return false; if (bagAdd(G.save.bag, id, 1)) { ui.toast('Bag full'); return false; } G.save.gear[slot] = 0; gearChanged(); return true; },
    drop(i) { const b = G.save.bag[i]; if (!b) return false; G.save.bag[i] = null; if (ITEMS[b.id].wield === P.weapon && (b.id === G.save.wid ? !G.save.bag.some(q => q && q.id === b.id) : !G.save.bag.some(q => q && ITEMS[q.id].wield === P.weapon))) wield('none'); dropLoot(b.id, b.n, P.x + Math.sin(P.ang) * 0.9, P.z + Math.cos(P.ang) * 0.9); sfx('uiBack'); return true; },
    wield(i) { const b = G.save.bag[i], it = b && ITEMS[b.id]; if (!it || !it.wield || P.act) return false; if (it.req && L[it.req[0]] < it.req[1]) { sfx('nostam'); ui.toast(`Needs ${SKILL_INFO[it.req[0]].name.toLowerCase()} ${it.req[1]}`); return false; } const same = P.weapon === it.wield && (G.save.wid || b.id) === b.id; wield(same ? 'none' : it.wield, b.id); sfx('ui'); ui.persist(); return true; }, // again to put it away
    add(id, n = 1) { const left = bagAdd(G.save.bag, id, n); if (left) dropLoot(id, left, P.x, P.z); return left; }, // what does not fit lands at your feet
  };

  // ---------- quests
  // The log works as old-school RuneScape's does: every quest is not started, in progress or complete; its journal gains
  // a line as each stage is reached; finishing pays quest points and rewards.
  const qdef = id => QUESTS.find(q => q.id === id), qrec = id => G.save.quests[id];
  function questState(id) { const r = qrec(id); return !r ? QSTATE.NONE : r.done ? QSTATE.DONE : QSTATE.STARTED; }
  function questCan(id) { const q = qdef(id); if (!q) return false; const r = q.req || {}; for (const k in r.skills || {}) if (L[k] < r.skills[k]) return false; for (const o of r.quests || []) if (questState(o) !== QSTATE.DONE) return false; return true; }
  function questStart(id) { if (questState(id) !== QSTATE.NONE || !questCan(id)) return false; G.save.quests[id] = { s: 0, done: 0, v: 3 }; ui.toast(qdef(id).n); sfx('ui'); return true; }
  function questAdvance(id, to) { const q = qdef(id), r = qrec(id); if (!q || !r || r.done) return false; const s = to == null ? r.s + 1 : to; if (s <= r.s) return false; if (s >= q.steps.length) return questComplete(id); r.s = s; sfx('ui'); return true; }
  function questComplete(id) {
    const q = qdef(id), r = qrec(id); if (!q || !r || r.done) return false; r.done = 1; r.s = q.steps.length;
    const w = q.reward || {}; for (const k in w.xp || {}) addXp(k, w.xp[k]); for (const [it, n] of w.items || []) G.bag.add(it, n); if (w.coin) G.save.coin += w.coin;
    sfx('victory'); ui.banner('QUEST COMPLETE', q.n); ui.persist(); return true;
  }
  const questPoints = () => [QUESTS.reduce((a, q) => a + (questState(q.id) === QSTATE.DONE ? q.qp || 0 : 0), 0), QUESTS.reduce((a, q) => a + (q.qp || 0), 0)];
  // What happens in the world is reported here ('kill', 'item', 'rest'); a quest that cares has an on(type, what, quests, record) function.
  function questEvent(type, what) { for (const q of QUESTS) if (q.on && questState(q.id) === QSTATE.STARTED) q.on(type, what, G.quest, qrec(q.id)); }
  G.quest = { state: questState, stage: id => qrec(id) ? qrec(id).s : -1, can: questCan, start: questStart, advance: questAdvance, complete: questComplete, points: questPoints, event: questEvent };

  // ---------- places to work, and things set out in the world
  // Trees, ore rocks, a pond, a table and a shelf stand in the yard. Each is put at the nearest free spot to where it is wanted.
  const nodes = G.nodes = [], fires = [];
  function freeSpot(x, z, r) { for (let ring = 0; ring < 14; ring++) for (let i = 0; i < Math.max(1, ring * 6); i++) { const a = i / Math.max(1, ring * 6) * TAU, q = { x: x + Math.cos(a) * ring * 0.7, z: z + Math.sin(a) * ring * 0.7 }, w = { x: q.x, z: q.z }; world.resolve(w, r + 0.5); if (Math.hypot(w.x - q.x, w.z - q.z) < 0.01) return q; } return { x, z }; }
  function addNode(kind, x, z, r, build, reach) { const n = Object.assign({ kind, x, z, r, reach: reach || r + 1.15, out: 0 }, build(nodes.length)); n.g.position.set(x, world.groundY(x, z), z); scene.add(n.g); if (r) world.cols.push(n.col = { t: 'c', x, z, r }); nodes.push(n); return n; }
  world.retire(); const land = G.land = buildGround(scene), town = buildTown(scene, world.cols);
  // Every tree is one to chop. Its kind says what skill it asks, what it gives and how long it takes to grow back.
  // A tree, a plant or a rock is modelled once in each of a few shapes and copied after that (T062): modelling one afresh
  // took up to a hundredth of a second, and the wide world has thousands. A copy shares the first one's shape and stuff.
  const protos = {}, copyOf = (key, i, make, part) => { const v = Math.abs(Math.round(i)) % 6, k = key + v, p = protos[k] || (protos[k] = (() => { const m = make(v); if (m[part]) m[part].name = '_' + part; return m; })()), g = p.g.clone(true), o = { g }; if (p[part]) o[part] = g.getObjectByName('_' + part); g.rotation.y = i * 2.4; return o; };
  const oreMats = {}, addRock = (x, z, kind = 'copper', seed = 0) => { const n = addNode('mine', x, z, 0.62, () => copyOf('rock', seed, v => rockModel(v * 1.7), 'ore')), R = ROCKS[kind] || ROCKS.copper; n.rock = R; n.gives = R.gives; n.xp = R.xp; if (kind !== 'copper' && n.ore) { const m = oreMats[kind] ||= new THREE.MeshLambertMaterial({ color: R.col, emissive: new THREE.Color(R.col).multiplyScalar(0.25) }); n.ore.traverse(q => { if (q.isMesh) q.material = m; }); } return n; };
  const addTree = (x, z, kind = 'tree', s = 1) => { const n = addNode('chop', x, z, 0.36 * s, i => copyOf('tree.' + kind, i, v => treeModel(v * 1.9, kind), 'full')), T = TREES[kind]; n.g.scale.setScalar(s); n.tier = T; n.gives = T.gives; n.xp = T.xp; n.bonus = T.ease; n.back = T.back; return n; };
  const addPlant = (x, z, kind) => { const n = addNode('pick', x, z, 0, i => copyOf('plant.' + kind, i, v => plantModel(kind, v * 1.3), 'full'), 1.35), K = PLANTS[kind]; n.gives = K.gives; n.xp = K.xp; n.back = 45; n.tool = K.tool; return n; };
  for (const [x, z, kind, s] of town.trees) addTree(x, z, kind, s);
  for (const [x, z, kind] of town.plants) addPlant(x, z, kind);
  for (const [x, z] of town.rocks) addNode('mine', x, z, 0.62, i => rockModel(i * 2.3));
  addNode('fish', town.pond[0], town.pond[1], 2.0, () => pondModel(2.1), 3.1);
  const rockfall = [-0.65, 0.65].map((dx, i) => addNode('clear', town.gap[0] + dx, town.gap[1], 0.72, () => boulderModel(i * 2.2 + 1), 1.9)); // across the one way in to the copper
  const chest = addNode('chest', town.chest[0], town.chest[1], 0.5, () => chestModel(), 1.6); chest.g.rotation.y = Math.PI; // behind the barn, its back to the wall
  addNode('fish', town.pool[0], town.pool[1], 0.9, () => pondModel(1.0), 2.0).bonus = 1.6; // a small pool by the west hedge, where they bite more
  const props = buildQuestProps(scene, world.cols, town); let propsAt = null;
  addNode('smelt', town.furnace[0], town.furnace[1], 0.85, () => furnaceModel(), 2.1); addNode('forge', town.anvil[0], town.anvil[1], 0.4, () => anvilModel(), 1.6);
  // Cooking ranges, always lit: one in the bakery and one out of doors beside the inn. They cook as a fire does.
  for (const [x, z, ry] of [[-15.4, 114.6, 0], [8.05, 127.5, Math.PI * 1.5]]) { const n = addNode('range', x, z, 0.55, () => rangeModel(), 1.75); n.g.rotation.y = ry; }
  addNode('mend', town.hen[0], town.hen[1], 0, () => ({ g: new THREE.Group() }), 2.0); // the torn side of the hen run, to be mended with a hammer and a saw
  addNode('smelt', 100, -600, 0.85, () => furnaceModel(), 2.1); addNode('forge', 104, -603.5, 0.4, () => anvilModel(), 1.6); { const t = addNode('table', 97, -604, 0.78, () => tableModel()); t.col.h = 0.8; } // a smith's yard in the trades district of the city, open to all
  for (const [school, x, z, c] of [['human', -11.5, -541.5, '#bfe6ff'], ['elf', -28, -686, '#9ad08a']]) { const n = addNode('teach', x, z, 0.5, () => lecternModel(c), 1.9); n.school = school; } // where each school is taught: a lectern with its book (nobody stands at it yet)
  for (const id in WAYS) { const W = WAYS[id], n = addNode('way', W.stone[0], W.stone[1], 0.9, () => waystoneModel(), 2.0); n.way = id; (G.wayNodes ||= []).push(n); } // waystones: where teleports arrive (T034)
  addNode('stable', -33.2, -532.6, 0.9, () => stablePost(), 2.2); // the stables in the gate district: where the first mount is earned (T035)
  addNode('armoury', 110, -716.5, 0.7, () => ({ g: chestModel().g || new THREE.Group() }), 2.0); // the quartermaster's chest in the barracks' drill yard: every weapon, set and spell, for trying (T028)
  addNode('shop', -87, -633.6, 0.7, () => ({ g: chestModel().g || new THREE.Group() }), 2.0); // a trader's strongbox in the market: tap to trade
  const table = addNode('table', town.table[0], town.table[1], 0.78, () => tableModel()); table.col.h = 0.8; const shelf = addNode('shelf', town.shelf[0], town.shelf[1], 0, () => shelfModel());
  // What lies on them, until taken: [key, item, how many, on what, x and z offsets, which board]
  const SET_OUT = [['loaf', 'bread', 2, table, 0.42, -0.05, 0], ['loaf2', 'bread', 1, table, -0.35, 0.05, 0], ['wood', 'logs', 2, shelf, 0, 0.02, 0], ['wood2', 'logs', 1, shelf, 0.1, 0.02, 1], ['key', 'key', 1, null, town.key[0], town.key[1]],
    // things left about the village, as they would be: a number in place of a table is the height the thing rests at
    ['hammer', 'hammer', 1, 0, town.hen[0] + 0.9, town.hen[1] + 0.9], ['saw', 'saw', 1, 0, town.hen[0] + 1.3, town.hen[1] - 0.5], ['spade', 'spade', 1, 0, -31.0, 140.6], ['sickle', 'sickle', 1, 0, -25.4, 140.7], ['bucket', 'bucket', 1, 0, -1.9, 121.0], ['bowl', 'bowl', 1, 0.79, -9.3, 113.0], ['bowl2', 'bowl', 1, 1.02, -11.4, 112.9], ['mug', 'mug', 1, 0.79, -5.75, 111.9], ['candle', 'candle', 1, 0.79, 59.1, 109.0], ['rope', 'rope', 1, 0, 13.5, 164.0]]; // the key lies lost in the wheat
  function setOut() { for (const [key, id, n, on, ox, oz, board] of SET_OUT) if (!G.save.taken.includes(key)) dropLoot(id, n, (on && on.g ? on.x : 0) + ox, (on && on.g ? on.z : 0) + oz, on && on.g ? { y: on.g.position.y + on.tops[board], key, ry: 0.4 } : { y: world.groundY(ox, oz) + (on || 0), key, ry: 0.4 }); }
  // The city's gates: each is down until it is worked from the side it opens from, and then it is up for good.
  function openGate(g) { if (g.from && Math.sign(P.z - g.z) !== g.from) { ui.toast('It does not open from this side'); return; } g.open = true; G.save.flags['gate_' + g.id] = 1; g.col.x0 = g.col.x1 = 1e5; sfx('land'); ui.persist(); }
  function applyFlags() { const F = G.save.flags; for (const g of town.city.gates) { g.open = !!F['gate_' + g.id]; g.g.position.y = g.y + (g.open ? 4.5 : 0); g.col.x0 = g.open ? 1e5 : g.x - g.w / 2; g.col.x1 = g.open ? 1e5 : g.x + g.w / 2; } rockfall.forEach((n, i) => { const gone = !!F['rock' + i]; n.whole.visible = !gone; n.rubble.visible = gone; n.col.r = gone ? 0 : n.r; n.out = gone ? Infinity : 0; }); chest.lid.rotation.x = F.chest ? -1.9 : 0; chest.out = F.chest ? Infinity : 0; }
  function resetNodes() { for (const n of nodes) { n.out = 0; if (n.full) n.full.visible = true; if (n.ore) n.ore.visible = true; } for (const f of fires) scene.remove(f.g); fires.length = 0; }
  function updateNodes(dt) {
    for (const n of nodes) { if (n.out > 0 && n.out < Infinity && (n.out -= dt) <= 0) { if (n.full) n.full.visible = true; if (n.ore) n.ore.visible = true; } if (n.ring) { const u = (G.time * 0.5) % 1; n.ring.scale.setScalar(0.25 + u * 0.9); n.ring.material.opacity = 0.55 * (1 - u); } }
    for (let i = fires.length - 1; i >= 0; i--) { const f = fires[i]; f.life -= dt; const k = Math.min(1, f.life / 6); f.flames.forEach((m, j) => { m.scale.set(k * [1, 0.75, 0.6][j] * (1 + 0.12 * Math.sin(G.time * 9 + j * 2)), k * [1, 0.75, 0.6][j] * (1 + 0.25 * Math.sin(G.time * 7 + j)), k * [1, 0.75, 0.6][j]); }); f.light.intensity = 6 * k * (0.9 + 0.1 * Math.sin(G.time * 11)); if (f.life <= 0) { scene.remove(f.g); fires.splice(i, 1); } }
  }
  const hasItem = id => bagCount(G.save.bag, id) > 0;
  // What can be done from where the hero stands: work a tree, rock or pond, or cook at a fire.
  function jobNear() {
    if (P.lv) return null;
    for (const g of town.city.gates) if (!g.open && Math.abs(P.x - g.x) < g.w / 2 + 0.3 && Math.abs(P.z - g.z) < 1.8) return { kind: 'gate', word: 'Open', x: g.x, z: g.z, gate: g };
    for (const f of fires) if ((f.lv || 0) === P.lv && Math.hypot(f.x - P.x, f.z - P.z) < 1.7 && rawHeld()) return { kind: 'cook', word: 'Cook', x: f.x, z: f.z, fire: f };
    for (const n of nodes) if (n.kind === 'range' && !P.lv && Math.hypot(n.x - P.x, n.z - P.z) < n.reach) return { kind: 'cook', word: 'Cook', x: n.x, z: n.z, fire: n };
    if (chest.out === 0 && Math.hypot(chest.x - P.x, chest.z - P.z) < chest.reach) return { kind: 'chest', word: 'Open', x: chest.x, z: chest.z };
    for (const n of nodes) if (n.kind === 'mend' && jobsAt() === 0 && !G.save.flags.mended && Math.hypot(n.x - P.x, n.z - P.z) < n.reach) return { kind: 'mend', word: 'Mend', x: n.x, z: n.z, node: n };
    for (const n of nodes) if (n.kind === 'table' && Math.hypot(n.x - P.x, n.z - P.z) < n.reach + 0.3) return { kind: 'bench', word: 'Make', x: n.x, z: n.z, node: n };
    for (const n of nodes) if ((n.kind === 'smelt' || n.kind === 'forge') && Math.hypot(n.x - P.x, n.z - P.z) < n.reach) return { kind: n.kind, word: n.kind === 'smelt' ? 'Smelt' : 'Forge', x: n.x, z: n.z, node: n };
    let b = null, bd = 1e9; for (const n of nodes) { const t = TRADE[n.kind]; if (!t || n.out > 0) continue; const d = Math.hypot(n.x - P.x, n.z - P.z); if (d < n.reach && d < bd) { bd = d; b = n; } }
    return b ? { kind: b.kind, word: TRADE[b.kind].word, x: b.x, z: b.z, node: b } : null;
  }
  // What you can make of a recipe from what is in the bag, and a line saying what it takes.
  const itemOf = id => ITEMS[id] || { n: id, i: '' };
  const canMake = r => (r.tool && !hasItem(r.tool)) || L[r.skill] < (r.lv || 1) ? 0 : Math.min(...Object.keys(r.needs).map(k => Math.floor(bagCount(G.save.bag, k) / r.needs[k])));
  const needsLine = r => Object.keys(r.needs).map(k => r.needs[k] + ' ' + itemOf(k).n.toLowerCase()).join(', ') + (r.tool ? ', with a ' + itemOf(r.tool).n.toLowerCase() : '') + (L[r.skill] < (r.lv || 1) ? ' (' + SKILL_INFO[r.skill].name.toLowerCase() + ' ' + r.lv + ')' : '');
  const recipeRows = st => { const all = MAKE[st].map(r => ({ id: r.id, r, n: canMake(r) })), near = r => !r.tier || (r.tier === 1 && !r.plus) || Object.keys(r.needs).some(k => hasItem(k) && (r.plus ? ITEMS[k].wield : true));
    const pick = all.filter(q => q.n > 0 || near(q.r)).sort((a, b) => (b.n > 0) - (a.n > 0)).slice(0, 60); return pick.map(q => ({ ...q, name: itemOf(q.id).n, icon: itemOf(q.id).i, sub: needsLine(q.r) })); };
  function finishMake(r) { const was = G.save.wid; for (const k in r.needs) take(k, r.needs[k]); G.bag.add(r.id, 1); if (was && r.needs[was] && !hasItem(was)) { G.save.wid = r.id; setWeaponItem(P.ch, held()); } /* the weapon in hand, reinforced, is still in hand */ addXp(r.skill, r.xp); ui.toast(itemOf(r.id).n); if (r.id === 'w.sword') { G.save.flags.forged = 1; if (P.weapon === 'none') wield('sword'); questEvent('forged'); } ui.persist(); }
  // At the anvil and the work table: choose, then it is hammered out, five blows a piece.
  function askMake(job) {
    const st = job.kind === 'forge' ? 'anvil' : job.kind === 'smelt' ? 'furnace' : 'bench';
    ui.cook(recipeRows(st), (id, n, row) => { if (P.act || Math.hypot(job.x - P.x, job.z - P.z) > 2.6 || !canMake(row.r)) return; job.recipe = row.r; job.left = n; job.n = 0; P.ang = Math.atan2(job.x - P.x, job.z - P.z); P.tool = 'hammer'; setWeapon(P.ch, P.tool); startAct('work', 1.0, { v: 'mine', job }); }, job.kind === 'forge' ? 'Anvil' : job.kind === 'smelt' ? 'Furnace' : 'Work table', job.kind === 'smelt' ? 'Smelt' : 'Make');
  }
  // Before cooking, a card asks what to cook and how many.
  function askCook(job) {
    const list = Object.keys(RAW).filter(k => hasItem(k)).map(id => ({ id, name: ITEMS[id].n, icon: ITEMS[id].i, n: bagCount(G.save.bag, id) })).concat(recipeRows('range'));
    if (!list.some(f => f.n > 0)) ui.toast('Nothing to cook'); // the card still opens, to show what could be made
    ui.cook(list, (id, n, row) => { if (P.act || Math.hypot(job.x - P.x, job.z - P.z) > 2.4) return; if (row.r) { if (!canMake(row.r)) return; job.recipe = row.r; job.raw = null; } else { if (!hasItem(id)) return; job.recipe = null; job.raw = id; } job.left = n; startWork(job); }, 'Cook', 'Cook');
  }
  function startWork(job) {
    const t = TRADE[job.kind]; if (t && t.tool && !hasItem(t.tool)) { sfx('nostam'); ui.toast('No ' + ITEMS[t.tool].n.toLowerCase()); return; }
    if (job.node && job.node.tool && !hasItem(job.node.tool)) { sfx('nostam'); ui.toast('Needs a ' + ITEMS[job.node.tool].n.toLowerCase()); return; }
    if (job.node && job.node.rock && L.mining < job.node.rock.lv) { sfx('nostam'); ui.toast(job.node.rock.n + ': mining ' + job.node.rock.lv); return; }
    if (job.node && job.node.tier && L.woodcutting < job.node.tier.lv) { sfx('nostam'); ui.toast(job.node.tier.n + ': woodcutting ' + job.node.tier.lv); return; } // some trees want more skill
    P.ang = Math.atan2(job.x - P.x, job.z - P.z); P.tool = t && t.tool ? t.tool : 'none'; setWeapon(P.ch, P.tool);
    startAct('work', job.kind === 'fish' ? 2.4 : job.kind === 'cook' ? 2.0 : 1.3, { v: job.kind === 'clear' ? 'mine' : job.kind === 'pick' ? 'cook' : job.kind === 'cook' ? (job.fire.kind === 'range' ? 'stove' : 'stir') : job.kind, job });
  }
  // One stroke of work. Whether it yields anything is a roll against the skill's level; a full bag ends it.
  // Making a weapon: ore goes into the furnace and comes out a bar; the bar is beaten into a blade on the anvil, five blows.
  function startCraft(job) {
    P.ang = Math.atan2(job.x - P.x, job.z - P.z);
    if (job.kind === 'mend') { if (!hasItem('hammer') || !hasItem('saw')) { sfx('nostam'); ui.toast('Needs a hammer and a saw'); return; } if (bagCount(G.save.bag, 'logs') < 3) { sfx('nostam'); ui.toast('Needs 3 logs'); return; } job.n = 0; P.tool = 'saw'; setWeapon(P.ch, P.tool); startAct('work', 1.1, { v: 'cook', job }); return; } // first the sawing, kneeling; then the nailing
    if (job.kind === 'smelt' && ['tin', 'ironore', 'coal'].some(hasItem)) return askMake(job); // more than copper to smelt: choose what
    if (job.kind === 'smelt') { job.recipe = null; if (bagCount(G.save.bag, 'ore') < 2) { sfx('nostam'); ui.toast('Needs 2 copper ore'); return; } }
    else if (P.weapon !== 'none') { sfx('nostam'); return; } else if (!hasItem('bar')) { sfx('nostam'); ui.toast('Needs a copper bar'); return; }
    job.n = 0; P.tool = job.kind === 'forge' ? 'hammer' : 'none'; setWeapon(P.ch, P.tool); startAct('work', job.kind === 'forge' ? 1.0 : 2.2, { v: job.kind === 'forge' ? 'mine' : 'cook', job });
  }
  function workTick(act) {
    const job = act.job, t = TRADE[job.kind]; if (job.kind === 'light') return lightTick(act);
    if (job.kind === 'mend') {
      if (once(act, 'hit', act.dur * 0.5)) {
        job.n++; fx.burst(job.x + (P.x - job.x) * 0.3, 0.6, job.z + (P.z - job.z) * 0.3, '#c9a878', 6, 2, 0.4); sfx(job.n > 3 ? 'block' : 'hit');
        if (job.n === 3) { P.tool = 'hammer'; setWeapon(P.ch, P.tool); act.v = 'mine'; }
        if (job.n >= 7) { take('logs', 3); G.save.flags.mended = 1; addXp('construction', 60); ui.toast('Hen run mended'); sfx('victory'); ui.persist(); act.last = true; }
      }
      if (act.t >= act.dur - 0.02 && !act.last) { act.t = 0; act.f = {}; }
      return;
    }
    if (job.kind === 'smelt' || job.kind === 'forge' || job.kind === 'bench') {
      if (once(act, 'hit', act.dur * 0.5)) {
        job.n++; fx.burst(job.x + (P.x - job.x) * 0.25, 1.0, job.z + (P.z - job.z) * 0.25, job.kind === 'bench' ? '#c9a878' : '#ffb050', job.kind === 'smelt' ? 6 : 14, 4, 0.4);
        if (job.kind === 'smelt' && !job.recipe) { sfx('cast'); take('ore', 2); G.bag.add('bar', 1); addXp('weaponcraft', 12); ui.toast(ITEMS.bar.n); act.last = true; }
        else { sfx('block'); G.shake = Math.max(G.shake, 0.12); if (job.n >= 5) { if (!canMake(job.recipe)) { P.act = null; return; } finishMake(job.recipe); sfx('victory'); job.n = 0; if (--job.left <= 0 || !canMake(job.recipe)) act.last = true; } }
      }
      if (act.t >= act.dur - 0.02 && !act.last) { act.t = 0; act.f = {}; }
      return;
    }
    if (once(act, 'hit', act.dur * (job.kind === 'fish' ? 0.8 : 0.5))) {
      if (job.kind === 'cook') {
        if (job.recipe) { if (!canMake(job.recipe)) { P.act = null; return; } finishMake(job.recipe); sfx('pickup'); fx.burst(job.x, 1.0, job.z, '#f2efe6', 7, 1.2, 0.8); if (--job.left <= 0 || !canMake(job.recipe)) act.last = true; return; }
        const raw = job.raw && hasItem(job.raw) ? job.raw : rawHeld(), i = G.save.bag.findIndex(b => b && b.id === raw); if (i < 0 || !(fires.includes(job.fire) || job.fire.kind === 'range')) { P.act = null; return; }
        const ok = Math.random() < cookChance(L.cooking); if (--G.save.bag[i].n <= 0) G.save.bag[i] = null; G.bag.add(ok ? RAW[raw][0] : raw === 'trout' ? 'burnt' : 'burntmeat', 1); if (ok) addXp('cooking', RAW[raw][1]); sfx(ok ? 'pickup' : 'nostam'); fx.burst(job.x, 1.0, job.z, ok ? '#f2efe6' : '#3a342e', 7, 1.2, 0.8); if (job.left != null && --job.left <= 0) act.last = true; // a puff of steam, or of smoke
      } else {
        sfx(job.kind === 'fish' ? 'dash' : 'hit'); if (job.kind !== 'fish') fx.burst(job.x + (P.x - job.x) * 0.3, 1, job.z + (P.z - job.z) * 0.3, job.kind === 'chop' ? '#c9a878' : '#9a948c', 5, 2, 0.4);
        if (job.kind === 'clear') { if (Math.random() < tradeChance(t, L[t.skill])) { const n = job.node, i = rockfall.indexOf(n); G.save.flags['rock' + i] = 1; addXp(t.skill, t.xp); applyFlags(); sfx('slam'); G.shake = 0.3; fx.burst(n.x, 0.8, n.z, '#9a948c', 24, 4, 0.7); act.last = true; if (rockfall.every((q, k) => G.save.flags['rock' + k])) questEvent('cleared'); ui.persist(); } }
        else if (Math.random() < tradeChance(t, L[t.skill]) * (job.node.bonus || 1)) {
          const nd = job.node || {}, gives = nd.gives || t.gives; if (bagAdd(G.save.bag, gives, 1)) { ui.toast('Bag full'); P.act = null; return; }
          addXp(t.skill, nd.xp || t.xp); sfx('pickup'); questEvent('item', gives);
          const n = job.node; if (job.kind !== 'fish' && Math.random() < (job.kind === 'pick' ? 1 : job.kind === 'chop' ? 0.3 : 0.45)) { n.out = n.back || (job.kind === 'chop' ? 18 : 12); if (n.full) n.full.visible = false; if (n.ore) n.ore.visible = false; if (job.kind === 'chop') sfx('slam'); act.last = true; } // felled, or mined out, for a while
        }
      }
    }
    if (act.t >= act.dur - 0.02 && !act.last && (job.kind !== 'cook' || (job.recipe ? canMake(job.recipe) : job.raw ? hasItem(job.raw) : rawHeld()))) { act.t = 0; act.f = {}; } // and again, until stopped
  }
  function openChest() {
    P.ang = Math.atan2(chest.x - P.x, chest.z - P.z);
    if (!hasItem('key')) { sfx('nostam'); ui.toast('Locked'); return; }
    take('key', 1); G.save.flags.chest = 1; applyFlags(); sfx('pickup'); G.save.coin += 25; G.bag.add('back.crest', 1); ui.toast('+25 · ' + ITEMS['back.crest'].n); ui.persist();
  }
  // From the bag: eat food, or light logs with a tinderbox.
  G.bag.eat = i => { const b = G.save.bag[i], it = b && ITEMS[b.id]; if (!it || !it.eat) return false; P.hp = Math.min(P.hpMax, P.hp + it.eat); if (--b.n <= 0) G.save.bag[i] = null; sfx('flask'); return true; };
  G.bag.light = i => {
    const b = G.save.bag[i]; if (!b || !/logs$/.test(b.id) || !hasItem('tinderbox') || P.act || P.y > (P.top || 0) + 0.05) return false;
    const x = P.x + Math.sin(P.ang) * 1.1, z = P.z + Math.cos(P.ang) * 1.1, q = { x, z, lv: P.lv }; world.resolve(q, 0.4);
    P.ang = Math.atan2(q.x - P.x, q.z - P.z); P.tool = 'none'; setWeapon(P.ch, P.tool); startAct('work', 2.6, { v: 'light', job: { kind: 'light', x: q.x, z: q.z, lv: P.lv, slot: i } }); return true; // kneel, strike, and breathe on it
  };
  let laid = null; // logs laid but not yet alight; if the hero is knocked off the job they are lost
  function lightTick(act) {
    const job = act.job, y = world.groundY(job.x, job.z) + G.baseY;
    if (once(act, 'lay', act.dur * 0.08)) { const s = G.save.bag[job.slot]; if (!s || !/logs$/.test(s.id)) { P.act = null; return; } if (--s.n <= 0) G.save.bag[job.slot] = null; job.fire = Object.assign(fireModel(), { x: job.x, z: job.z, life: 90, lv: job.lv }); job.fire.g.position.set(job.x, y, job.z); job.fire.flames.forEach(m => m.scale.setScalar(0.001)); job.fire.light.intensity = 0; scene.add(job.fire.g); laid = job; sfx('pickup'); } // the logs are laid
    for (const [key, at] of [['s1', 0.3], ['s2', 0.5], ['s3', 0.7]]) if (once(act, key, act.dur * at)) { sfx('block'); fx.burst(job.x, y + 0.25, job.z, '#ffd070', 7, 2.4, 0.25); }
    if (act.t > act.dur * 0.72 && Math.random() < 0.3) fx.burst(job.x, y + 0.3, job.z, '#8a857c', 1, 0.8, 0.9);
    if (once(act, 'lit', act.dur * 0.9) && job.fire) { job.lit = true; laid = null; fires.push(job.fire); sfx('cast'); fx.burst(job.x, y + 0.3, job.z, '#ff9a3c', 10, 2, 0.5); }
    act.last = true;
  }

  // ---------- the town's people and animals
  const homeSpot = () => G.save.home === 'town' ? { x: town.bed[0], z: town.bed[1] - 1.0, lv: 1 } : { ...TOWN_SPAWN, lv: 0 }; // a new arrival steps down from the carriage; after that, the bed last slept in
  const bedNear = () => P.lv === 1 && Math.hypot(P.x - town.bed[0], P.z - town.bed[1]) < 1.7;
  // Buildings are part of the world: walk in at the door, up and down the stairs, and out again. Nothing is swapped.
  // All that changes is what is seen through: whatever is above the hero's head in the building he is in, and the wall
  // between him and the camera. The ground has a pit cut in it under a building with a cellar.
  G.baseY = 0; G.indoor = false;
  const at = (x, z) => town.buildings.find(b => Math.abs(x - b.x) < b.hw && Math.abs(z - b.z) < b.hd) || null;
  const lvY = (b, lv) => !b ? walkY(P.x, P.z) : b.y0 + (lv === 1 ? b.up : lv === -1 ? -b.dn : 0); // a building stands at its own height (b.y0): the village's at 0, the city's on its terraces
  function place(x, z, lv = 0) { P.x = x; P.z = z; P.lv = lv; G.baseY = at(x, z) ? lvY(at(x, z), lv) : walkY(x, z); G.focus.x = x; G.focus.z = z; }
  // The height of the floor under the hero. On a flight of stairs he is between two floors (P.lv is the half), and comes off at whichever end he leaves by.
  function floorY(B) {
    if (!B) { P.lv = 0; return walkY(P.x, P.z); }
    for (const r of B.ramps) {
      const inR = P.x >= r.x0 && P.x <= r.x1 && P.z >= r.z0 && P.z <= r.z1, t = Math.max(0, Math.min(1, ((r.ax === 'x' ? P.x : P.z) - r.from) / (r.to - r.from)));
      if (P.lv === r.mid) { if (inR) return B.y0 + r.y0 + t * (r.y1 - r.y0); P.lv = t < 0.5 ? r.a : r.b; }
      else if (inR && (P.lv === r.a || P.lv === r.b)) { P.lv = r.mid; return B.y0 + r.y0 + t * (r.y1 - r.y0); }
    }
    return lvY(B, P.lv);
  }
  const pit = [[-1, 0, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1]].map(n => new THREE.Plane(new THREE.Vector3(...n), 0)); let pitB = null; land.material.clippingPlanes = pit; land.material.clipIntersection = true; town.city.ground.material.clippingPlanes = pit; town.city.ground.material.clipIntersection = true;
  const FADES = ['top', 'n', 's', 'e', 'w', 'un', 'us', 'ue', 'uw', 'f0', 'f1'];
  function updateBuildings(dt) {
    if (laid && (!P.act || P.act.job !== laid)) { scene.remove(laid.fire.g); laid = null; }
    const B = at(P.x, P.z), y = floorY(B); G.baseY += (y - G.baseY) * Math.min(1, dt * 18); G.indoor = !!B;
    { let nb = null, nd = 1e9; for (const b of town.buildings) if (b.dn) { const q = Math.hypot(P.x - b.x, P.z - b.z); if (q < nd) { nd = q; nb = b; } } if (nb && nb !== pitB) { pitB = nb; pit[0].constant = nb.x - nb.rw; pit[1].constant = -(nb.x + nb.rw); pit[2].constant = nb.z - nb.rd; pit[3].constant = -(nb.z + nb.rd); } } // the pit is under the nearest cellar
    // beyond FAR_OFF a city building is drawn as its one-piece copy (one draw instead of about fifty). The camera is never more than
    // 36 paces from the hero, so a building further than 50 can never stand between them and need to be seen through (T023, build 75; was 70)
    const FAR_OFF = 50;
    const cs = Math.sin(I.yaw), cc = Math.cos(I.yaw), NRM = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }, k = Math.min(1, dt * 8);
    for (const b of town.buildings) {
      // a building the hero is not in, but which stands on the line from the hero to the camera below its own roof, goes thin as glass
      if (b.far) { const isFar = b !== B && Math.hypot(P.x - b.x, P.z - b.z) > FAR_OFF; if (isFar !== !!b.isFar) { b.isFar = isFar; b.far.visible = isFar; const f = b.fade || {}; for (const q in b.parts) b.parts[q].visible = !isFar && (f[q] ?? 1) > 0.02; for (const q in b.floors) b.floors[q].visible = !isFar && (f['f' + q] ?? 1) > 0.02; } if (isFar) continue; } // far off, its one-piece copy stands in for it
      let way = false; if (b !== B) { const cam = camera.position, dx = cam.x - P.x, dz = cam.z - P.z, hw = b.hw + 0.6, hd = b.hd + 0.6; let t0 = 0, t1 = 1;
        if (Math.abs(dx) < 1e-6) { if (Math.abs(P.x - b.x) > hw) t0 = 2; } else { const u = (b.x - hw - P.x) / dx, v = (b.x + hw - P.x) / dx; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
        if (Math.abs(dz) < 1e-6) { if (Math.abs(P.z - b.z) > hd) t0 = 2; } else { const u = (b.z - hd - P.z) / dz, v = (b.z + hd - P.z) / dz; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
        const roof = b.y0 + (b.up || 0) + 5.2; way = (t0 < t1 && G.baseY + 0.9 + t0 * (cam.y - G.baseY - 0.9) < roof) || (cam.y < roof && Math.abs(cam.x - b.x) < b.hw + 2.2 && Math.abs(cam.z - b.z) < b.hd + 2.2); } // ...and so does one the camera is in or hard up against
      // its inside (floors, furniture) is drawn only when it can be seen: the hero is in it, its walls are thin as glass, or he is near enough to look in at the door (T023, build 75)
      const shut = b !== B && !way && Math.hypot(P.x - b.x, P.z - b.z) > 14 + Math.max(b.hw, b.hd);
      const on = b === B, hi = on && b.up && G.baseY > b.y0 + b.up - 1.5, low = on && G.baseY < b.y0 - 1.0, bc = Math.round(Math.cos(b.rot * Math.PI / 2)), bs = Math.round(Math.sin(b.rot * Math.PI / 2)); b.fade = b.fade || {};
      for (const p of FADES) {
        const grp = p === 'f0' ? b.floors[0] : p === 'f1' ? b.floors[1] : b.parts[p]; if (!grp) continue;
        const nm = NRM[p[p.length - 1]] || NRM.s, near = (nm[0] * bc + nm[1] * bs) * cs + (-nm[0] * bs + nm[1] * bc) * cc > 0.25 ? 0.16 : 1; // the wall between the hero and the camera
        const want = !on ? (!way ? 1 : p === 'f1' || p === 'top' || p[0] === 'u' ? 0 : p === 'frame' ? 0.07 : 0.12) : p === 'top' ? 0 : p === 'f0' ? (low ? 0 : 1) : p === 'f1' ? (hi ? 1 : 0) : p[0] === 'u' ? (hi ? near : 0) : hi ? 1 : near;
        const was = b.fade[p], a = was == null ? want : Math.abs(want - was) < 0.01 ? want : was + (want - was) * k; if (p[0] === 'f') grp.visible = a > 0.02 && !shut; if (a === was) continue;
        b.fade[p] = a; grp.visible = a > 0.02 && !(p[0] === 'f' && shut); for (const m of grp.children) { m.material.transparent = a < 1; m.material.opacity = a; m.material.depthWrite = a > 0.5; m.castShadow = a > 0.9; }
      }
    }
    for (const n of npcs) { if (n.B === undefined) n.B = at(n.x, n.z); if (n.B) n.ch.root.visible = (n.B.fade.f0 ?? 1) > 0.05; } // those indoors go with their floor
  }
  // ---------- the spell book: places the hero can be carried to by magic. More are added as the world grows.
  // ---------- the mount (T035). Earned once at the stables, then called and sent away with the saddle button. Riding is
  // twice the running pace. A fight, a blow, a doorway, a stair or any work puts the hero back on his feet.
  let horse = null;
  const canRide = () => !G.indoor && !G.fight && !P.act && !P.dead && Math.round(P.lv || 0) === 0 && !(inCity(P.x, P.z) && CITY_GRID.ramp(Math.floor((P.x - CITY.x0) / CITY_GRID.size), Math.floor((P.z - CITY.z0) / CITY_GRID.size)) >= 0);
  function setRide(on) { if (on === !!P.riding) return; if (on && (!G.save.mount || !canRide())) { if (G.save.mount) ui.toast('Not here'); sfx('nostam'); return; } P.riding = on;
    if (on && !horse) { horse = foxModel({ coat: '#7a5232', belly: '#7a5232', scale: 2.7, bulk: 1.15, len: 1.2, lw: 1.0, tall: 1.4, mane: 1, snout: 'boar', notusk: 1, tail: 'stub', hairtail: 1 }); horse.pose = {}; horse.ph = 0; { const sd = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.36), new THREE.MeshLambertMaterial({ color: '#3a2418' })); sd.position.set(0, 0.2, 0.02); horse.J.body.add(sd); } scene.add(horse.root); }
    if (horse) horse.root.visible = on; sfx(on ? 'ui' : 'step'); if (ui.ride) ui.ride(!!G.save.mount, on); }
  function rideTick(dt, spd) { if (!P.riding) return; if (!canRide()) return setRide(false); horse.ph += dt * spd * 14; const ps = horse.pose; ps.move = Math.min(1, spd / 2); ps.ph = horse.ph; ps.t = G.time; ps.lash = 0.1; poseFox(horse, ps); horse.root.position.set(P.x, G.baseY + P.y, P.z); horse.root.rotation.y = P.ang + Math.PI; }
  G.ways = () => ways(); G.wayAt = Object.fromEntries(Object.entries(WAYS).map(([k, w]) => [k, w.stone]));
  G.ride = { toggle: () => setRide(!P.riding), on: () => !!P.riding, has: () => !!G.save.mount };
  // the ferries over the straits (T049): five coin a crossing; the boat sets you down on the far landing
  function takeFerry(n) { if (G.fight) { ui.toast('Not in a fight'); return; } if (G.save.coin < 5) { sfx('nostam'); ui.toast('The ferry costs five coin'); return; } G.save.coin -= 5; if (P.riding) setRide(false); G.goal = null; sfx('step'); place(n.to[0], n.to[1], 0); ui.toast('You cross the strait'); ui.persist(); }
  // ships between the harbours (T057): twenty coin a passage
  function sail(n, word) { const ks = (SHIPS[n.key] || []).filter(q => quayAt(q)), k = ks.find(q => 'Sail to ' + quayAt(q)[2] === word) || ks[0], to = k && quayAt(k); if (!to) return; if (G.fight) { ui.toast('Not in a fight'); return; } if (G.save.coin < 20) { sfx('nostam'); ui.toast('A passage costs twenty coin'); return; } G.save.coin -= 20; if (P.riding) setRide(false); G.goal = null; sfx('step'); place(to[0], to[1], 0); ui.toast('You land at ' + to[2]); ui.persist(); }
  // the stable keeper's post: the first mount is earned (a placeholder task until the owner says what it is: fodder)
  function openStable() { if (G.save.mount) { ui.toast('Your horse is stabled here. Call it with the saddle button'); return; } if (bagCount(G.save.bag, 'wheat') < 8) { sfx('nostam'); ui.toast('A horse for you to keep: bring eight sheaves of wheat for fodder'); return; } take('wheat', 8); G.save.mount = 1; sfx('level'); ui.toast('The horse is yours. Call it with the saddle button'); if (ui.ride) ui.ride(true, false); ui.persist(); }
  function stablePost() { const g = new THREE.Group(), W = new THREE.MeshLambertMaterial({ color: '#5a4230' }), H = new THREE.MeshLambertMaterial({ color: '#c8a850' }), put = (geo, m, x, y, z, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = rz; o.castShadow = true; g.add(o); };
    for (const x of [-1.1, 1.1]) put(new THREE.CylinderGeometry(0.09, 0.1, 1.3, 6), W, x, 0.65, 0); put(new THREE.CylinderGeometry(0.11, 0.11, 2.5, 6), new THREE.MeshLambertMaterial({ color: '#8a6a44' }), 0, 1.15, 0, Math.PI / 2); put(new THREE.BoxGeometry(1.5, 0.5, 0.7), W, 0, 0.25, 0.9); put(new THREE.BoxGeometry(1.3, 0.14, 0.5), H, 0, 0.5, 0.9); return { g }; }
  // ---------- magic by the book (T033, T034). The spellbook in the off hand is the spells you can read; a staff or wand
  // channels its bolts. Every spell of the book shows on its page; it can be cast once the Magic level is reached and, for a
  // teleport, once its waystone is yours. One bolt may be set to cast on the tick in place of the staff's plain bolt.
  const bookOf = () => (GEAR.off[G.save.gear.off || 0] || {}).book || null, ways = () => { const w = G.save.ways || (G.save.ways = {}); for (const k in WAYS) if (WAYS[k].start) w[k] = 1; return w; };
  const whyNot = sp => L.magic < sp.lv ? 'Magic ' + sp.lv : sp.way && !ways()[sp.way] ? (WAYS[sp.way].needs ? 'Mend and touch its waystone' : 'Touch its waystone') : '';
  const canRead = id => { const sp = SPELLS[id]; return !!sp && sp.school === bookOf() && !whyNot(sp); };
  const autoSpell = () => { const sp = SPELLS[G.save.auto]; return sp && canRead(G.save.auto) && P.weapon === 'magic' && P.mp >= sp.mp ? sp : null; };
  const buffs = () => P.buffs || (P.buffs = {});
  let picked = null; // the spell last tapped: its line of words shows under the page
  G.spells = {
    // the page of the book in hand: every spell, as an icon; what state each is in; and the words for the one last tapped
    page() { const b = bookOf(); if (!b) return { book: null, rows: [], info: 'No spellbook in the off hand. Wear one from the bag to read its spells.' };
      const rows = Object.keys(SPELLS).filter(id => SPELLS[id].school === b).map(id => { const sp = SPELLS[id], why = whyNot(sp); return { id, n: sp.n, icon: sp.i, lv: sp.lv, mp: sp.mp, locked: !!why, why, needLv: L.magic < sp.lv, sel: id === picked, low: !why && P.mp < sp.mp, on: G.save.auto === id && !why }; });
      const sp = SPELLS[picked] && SPELLS[picked].school === b ? SPELLS[picked] : null, why = sp && whyNot(sp);
      return { book: SCHOOLS[b].n, rows, info: sp ? `${sp.n} · ${sp.mp} mana · ${sp.kind === 'bolt' ? 'with a staff or wand' : sp.kind === 'place' ? 'carries you' : 'on yourself'}. ${sp.d}${why ? ' Needs: ' + why + '.' : ''}` : 'Tap a spell to read it. A bolt, once tapped, is cast with the staff until tapped again.' }; },
    // true: done and the panel may close. 'stay': something changed, show the page again. false: nothing happened.
    cast(id) { const sp = SPELLS[id]; if (P.dead || !sp || sp.school !== bookOf()) return false; picked = id;
      if (whyNot(sp)) { sfx('nostam'); return 'stay'; }
      if (sp.kind === 'bolt') { G.save.auto = G.save.auto === id ? null : id; sfx('ui'); if (G.save.auto && P.weapon !== 'magic') ui.toast('Needs a staff or wand in hand'); ui.persist(); return 'stay'; }
      if (P.act || P.mp < sp.mp) { sfx('nostam'); return 'stay'; }
      if (sp.kind === 'place') { if (G.fight) { ui.toast('Not in a fight'); return 'stay'; } const to = WAYS[sp.way].at; P.mp -= sp.mp; G.fight = null; G.goal = null; fx.ring(P.x, P.z, 0.4, 2.2, 0.5, '#bfe6ff'); place(to[0], to[1], 0); fx.ring(to[0], to[1], 2.2, 0.4, 0.5, '#bfe6ff'); sfx('cast'); addXp('magic', 10); return true; }
      P.mp -= sp.mp; sfx('cast'); addXp('magic', sp.mp * 2); const B = buffs();
      if (sp.heal) { const h = sp.heal + Math.floor(L.magic / 10); P.hp = Math.min(P.hpMax, P.hp + h); fx.ring(P.x, P.z, 0.3, 1.6, 0.5, '#9af0b0'); splat(P.x, G.baseY + 1.6, P.z, h); }
      if (sp.ward) { B.ward = { v: sp.ward / 100, t: sp.last * TICK }; fx.ring(P.x, P.z, 1.4, 0.5, 0.6, SCHOOLS[sp.school].col); }
      if (sp.regrow) { B.grow = { v: sp.regrow, every: sp.every * TICK, next: sp.every * TICK, t: sp.last * TICK }; fx.ring(P.x, P.z, 0.3, 1.6, 0.6, '#9ad08a'); }
      return true; },
    auto: () => autoSpell(), buffs, book: bookOf, canRead, ways,
  };
  const hasBook = b => G.save.bag.some(q => q && q.id === 'off.book.' + b) || (GEAR.off[G.save.gear.off || 0] || {}).book === b;
  // A waystone: touch it and it is yours (mend it first if it is broken); its spell then works. (T034)
  function useWay(n) { const W = WAYS[n.way], w = ways(); if (w[n.way]) { ui.toast(W.n + ': yours already'); return; }
    if (W.needs && !n.mended && !(G.save.mended || {})[n.way]) { for (const k in W.needs) if (bagCount(G.save.bag, k) < W.needs[k]) { sfx('nostam'); ui.toast('Broken. To mend it: ' + Object.entries(W.needs).map(([k2, v]) => v + ' ' + ITEMS[k2].n.toLowerCase()).join(', ')); return; } for (const k in W.needs) take(k, W.needs[k]); (G.save.mended ||= {})[n.way] = 1; setWayLook(n); sfx('craft'); addXp('construction', 60); ui.toast('Mended. Touch it to make it yours'); ui.persist(); return; }
    w[n.way] = 1; setWayLook(n); sfx('level'); fx.ring(n.x, n.z, 0.4, 2.4, 0.7, '#bfe6ff'); ui.toast(W.n + ' is yours'); ui.persist(); }
  const setWayLook = n => { const mine = !!ways()[n.way], broken = !!WAYS[n.way].needs && !(G.save.mended || {})[n.way] && !mine; if (n.gem) { n.gem.material.emissiveIntensity = mine ? 0.9 : 0.15; n.gem.visible = !broken; } if (n.top) n.top.rotation.z = broken ? 1.3 : 0, n.top.position.set(broken ? 0.75 : 0, broken ? 0.35 : 1.55, 0); };
  function waystoneModel() { const g = new THREE.Group(), S = new THREE.MeshLambertMaterial({ color: '#9a958c' }), put = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    put(new THREE.CylinderGeometry(1.7, 1.8, 0.1, 14), new THREE.MeshLambertMaterial({ color: '#3a3d48' }), 0, 0.05, 0); put(new THREE.CylinderGeometry(0.44, 0.46, 0.16, 8), new THREE.MeshLambertMaterial({ color: '#3f78c8', emissive: '#1a3a6a' }), 0, 0.42, 0); /* a dark ring of setts under it and a blue band round it: told from scenery at a glance (T038) */
    put(new THREE.CylinderGeometry(0.85, 0.95, 0.22, 10), S, 0, 0.11, 0); put(new THREE.CylinderGeometry(0.3, 0.42, 1.2, 6), S, 0, 0.8, 0); const top = put(new THREE.CylinderGeometry(0.16, 0.3, 0.9, 6), S, 0, 1.55, 0);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshLambertMaterial({ color: '#bfe6ff', emissive: '#7ac8ff', emissiveIntensity: 0.15 })); gem.position.set(0, 0.75, 0); top.add(gem); return { g, top, gem }; }
  // The lecterns (T033): at the human one a hero with no human spellbook is given one; at the elven one the elven spellbook is
  // earned. The task is a placeholder for a quest the owner has yet to write: Magic 10 and five herbs.
  function openTeacher(n) { const b = n.school; if (hasBook(b)) { ui.toast('You have this spellbook. Wear it in the off hand to read from it'); return; }
    if (b === 'elf') { if (L.magic < 10 || bagCount(G.save.bag, 'herb') < 5) { sfx('nostam'); ui.toast('The elven spellbook: Magic 10, and bring five herbs'); return; } take('herb', 5); }
    if (!G.bag.add('off.book.' + b, 1)) { ui.toast('Bag full'); return; } sfx('level'); ui.toast(SCHOOLS[b].n + ': in your bag'); ui.persist(); }
  function lecternModel(c) { const g = new THREE.Group(), W = new THREE.MeshLambertMaterial({ color: '#5a4230' }), put = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); return o; };
    put(new THREE.CylinderGeometry(0.3, 0.36, 0.12, 8), W, 0, 0.06, 0); put(new THREE.CylinderGeometry(0.07, 0.09, 1.0, 6), W, 0, 0.6, 0); put(new THREE.BoxGeometry(0.7, 0.05, 0.5), W, 0, 1.14, 0, 0.45); put(new THREE.BoxGeometry(0.56, 0.06, 0.38), new THREE.MeshLambertMaterial({ color: '#ece4d2' }), 0, 1.19, 0.01, 0.45); put(new THREE.OctahedronGeometry(0.2), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.6 }), 0, 1.95, 0); for (const sx of [1, -1]) { put(new THREE.CylinderGeometry(0.04, 0.05, 2.3, 6), W, sx * 0.75, 1.15, -0.3); put(new THREE.BoxGeometry(0.5, 0.9, 0.04), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), sx * 0.75, 1.75, -0.3); } return { g }; } /* a lectern with its book, a gem over it, and a banner each side in the school's colour, so it is seen from any side */
  function tickBuffs(dt) { const B = P.buffs; if (!B) return; if (B.ward && (B.ward.t -= dt) <= 0) delete B.ward; if (B.grow) { const g = B.grow; g.t -= dt; if ((g.next -= dt) <= 0) { g.next += g.every; if (!P.dead && P.hp < P.hpMax) { P.hp = Math.min(P.hpMax, P.hp + g.v); splat(P.x, G.baseY + 1.6, P.z, g.v); } } if (g.t <= 0) delete B.grow; } }
  // The quartermaster's chest in the drill yard (T028): everything, for nothing, so that it can be tried. A thing for testing
  // the game with, and plainly so; the owner decides whether it stays when the game is played in earnest.
  function openArmoury(sub) { const row = (id, name, sub2, icon = '') => ({ id, name, icon, n: 1, sub: sub2 }), give = id => { if (!G.bag.add(id, 1)) ui.toast('Bag full'); else sfx('pickup'); };
    if (!sub) { const rows = []; for (let t = 1; t < TIERS.length; t++) rows.push(row('w' + t, TIERS[t].n + ' weapons', 'all 17 kinds, level ' + TIERS[t].lv)); rows.push(row('u', 'The three uniques', 'from the great beasts'));
      for (const w in WEIGHTS) rows.push(row('a:' + w, w[0].toUpperCase() + w.slice(1) + ' armour', 'a full set of any tier')); rows.push(row('sp', 'Every spellbook, waystone and a horse', 'both books; all teleports opened; a mount'), row('lv', 'Levels for trying things', 'Melee, Ranged and Magic to 25'), row('mat', 'Bars, logs, hides and wool', '10 of each'), row('coin', '1000 coin', ''));
      return ui.cook(rows, id => { if (id === 'sp') { for (const b in SCHOOLS) if (!hasBook(b)) G.bag.add('off.book.' + b, 1); for (const k in WAYS) ways()[k] = 1; (G.wayNodes || []).forEach(setWayLook); G.save.mount = 1; if (ui.ride) ui.ride(true, !!P.riding); ui.toast('Both spellbooks are in your bag; every waystone is yours'); ui.persist(); }
        else if (id === 'lv') { for (const k of ['melee', 'ranged', 'magic']) G.save.xp[k] = Math.max(G.save.xp[k], xpFor(25)); recalc(); ui.toast('Melee, Ranged and Magic are 25'); ui.persist(); }
        else if (id === 'mat') { for (const k of ['bar', 'bronzebar', 'ironbar', 'steelbar', 'logs', 'hide', 'wool', 'feather']) if (ITEMS[k]) G.bag.add(k, 10); }
        else if (id === 'coin') { G.save.coin += 1000; sfx('pickup'); } else openArmoury(id); }, "Quartermaster's chest", 'Open'); }
    let rows = []; if (sub === 'u') rows = Object.keys(UNIQUES).map(id => row(id, ITEMS[id].n, ITEMS[id].d, ITEMS[id].i));
    else if (sub[0] === 'w') { const t = +sub.slice(1); rows = Object.keys(WCLASS).map(c => { const id = weaponId(c, t); return row(id, ITEMS[id].n, ITEMS[id].d, ITEMS[id].i); }); }
    else { const w = sub.slice(2); for (let t = 1; t < TIERS.length; t++) rows.push(row('set:' + w + t, 'Tier ' + t + ' ' + w + ' set', 'five pieces, ' + WEIGHTS[w].req + ' ' + TIERS[t].lv, ITEMS['body.' + w + t].i)); }
    ui.cook(rows, id => { if (id.startsWith('set:')) { for (const slot of ['head', 'body', 'legs', 'hands', 'feet']) give(slot + '.' + id.slice(4)); } else give(id); openArmoury(sub); }, 'Take', 'Take'); }
  // Each is the same figure as the hero in a different build, colouring and clothes. The other looks were kept for them.
  const LOOKS = {
    greeter: { build: 'slim', skin: 2, hairc: 5, topc: 9, legsc: 3, face: 1 }, farmer: { build: 'brawny', skin: 1, hairc: 2, topc: 2, legsc: 3 }, fisher: { build: 'average', skin: 3, hairc: 0, topc: 10, legsc: 7 },
    innkeeper: { build: 'heavy', skin: 0, hairc: 6, topc: 8, legsc: 6 }, miner: { build: 'athletic', skin: 4, hairc: 0, topc: 5, legsc: 6, face: 1 }, shopkeeper: { build: 'slim', skin: 1, hairc: 3, topc: 11, legsc: 4 }, smith: { build: 'brawny', skin: 3, hairc: 1, topc: 6, legsc: 6, face: 1 },
  };
  const npcs = G.npcs = Object.entries(town.people).map(([id, [x, z, ang]]) => {
    const ch = buildHumanoid({ kind: 'human', app: Object.assign({ hair: 'short', top: 'shirt', legs: 'trousers', feet: 'boots', feetc: 0 }, LOOKS[id]), gear: {}, weapon: 'none' }); setWeapon(ch, 'none');
    ch.root.scale.setScalar(0.94); ch.root.position.set(x, 0, z); ch.root.rotation.y = ang; scene.add(ch.root); const col = { t: 'c', x, z, r: 0.38 }; world.cols.push(col);
    return { id, x, z, ang, home: ang, ch, col, day: [x, z, ang] };
  });
  // Other townsfolk, who have no business with you. Each lives in one of the cottages: it comes out of its door, walks
  // down to the lane and along it, stands a while, and goes home again.
  const walkers = town.buildings.filter(b => /^cottage/.test(b.id)).filter((b, i) => i % 3 === 1).slice(0, 9).map((b, i) => {
    const ch = buildHumanoid({ kind: 'human', app: { hair: 'short', top: 'shirt', legs: 'trousers', feet: 'boots', feetc: 0, build: ['slim', 'athletic', 'heavy', 'brawny'][i % 4], skin: i % 6, hairc: (i * 3) % 7, topc: (i * 5 + 2) % 12, legsc: (i * 2) % 7, face: i % 2 }, gear: {}, weapon: 'none' }); setWeapon(ch, 'none'); ch.root.scale.setScalar(0.9 + 0.05 * (i % 3)); ch.root.visible = false; scene.add(ch.root);
    const c = Math.round(Math.cos(b.rot * Math.PI / 2)), s = Math.round(Math.sin(b.rot * Math.PI / 2)), d = b.door, pick = (list, v, dir) => list.filter(q => (q - v) * dir > 0).sort((p, q) => Math.abs(p - v) - Math.abs(q - v))[0];
    const lane = s ? [pick([-52, 0, 52], d[0], s) ?? d[0] + s * 3, d[1]] : [d[0], pick([102, 120, 138], d[1], c) ?? d[1] + c * 3], col = { t: 'c', x: 1e5, z: 1e5, r: 0.34 }; world.cols.push(col);
    return { ch, door: d, lane, along: s ? 'z' : 'x', x: d[0], z: d[1], ang: Math.atan2(s, c), path: [], wait: 1 + i * 2.3, walk: 0, col, home: true, b };
  });
  // By night the village goes indoors. Those with a name stand just inside their own door (you can still talk to them
  // there); the rest stay in once they are home. Nobody is moved while you are near enough to see it happen.
  { const cots = town.buildings.filter(b => /^cottage/.test(b.id)).filter((b, i) => i % 3 === 0), HOMES = { greeter: 'hall', farmer: 'farmhouse', smith: 'smithy', fisher: cots[0] && cots[0].id, miner: cots[1] && cots[1].id };
    for (const n of npcs) { const b = town.buildings.find(b => b.id === HOMES[n.id]); if (!b) continue; const c = Math.round(Math.cos(b.rot * Math.PI / 2)), s = Math.round(Math.sin(b.rot * Math.PI / 2)); n.bed = [b.door[0] - s * 1.9, b.door[1] - c * 1.9, Math.atan2(s, c)]; n.bedB = b; } }
  function updateHomes() {
    for (const n of npcs) { if (!n.bed || !!n.abed === !!G.night) continue; const to = G.night ? n.bed : n.day; if (G.time > 1 && (Math.hypot(P.x - n.x, P.z - n.z) < 24 || Math.hypot(P.x - to[0], P.z - to[1]) < 24)) continue;
      if (G.night && n.dayB === undefined) n.dayB = n.B || null; n.abed = !!G.night; n.x = n.col.x = to[0]; n.z = n.col.z = to[1]; n.ang = n.home = to[2]; n.B = G.night ? n.bedB : n.dayB; n.ch.root.position.set(n.x, 0, n.z); n.ch.root.rotation.y = n.ang; if (!n.B) n.ch.root.visible = true; }
  }
  // The people of the city: they walk its streets end to end and back, keeping to one side, and stop for you.
  // They are only there (and only cost anything) while you are near the city.
  const cityFolk = []; { const ways = town.city.ways; for (let i = 0; i < 20; i++) { const way = ways[i % ways.length];
      const ch = buildHumanoid({ kind: 'human', app: { hair: 'short', top: 'shirt', legs: 'trousers', feet: 'boots', feetc: 0, build: ['slim', 'athletic', 'heavy', 'brawny'][(i + 1) % 4], skin: (i * 5) % 6, hairc: (i * 2 + 1) % 7, topc: (i * 7 + 3) % 12, legsc: (i * 3 + 1) % 7, face: i % 2 }, gear: {}, weapon: 'none' }); setWeapon(ch, 'none'); ch.root.scale.setScalar(0.9 + 0.04 * (i % 4)); ch.root.visible = false; scene.add(ch.root);
      const col = { t: 'c', x: 1e5, z: 1e5, r: 0.34 }; world.cols.push(col); const k = (i * 7) % way.length; cityFolk.push({ ch, way, k, dir: i % 2 ? 1 : -1, x: way[k][0], z: way[k][1], ang: 0, side: (i % 2 ? 1 : -1) * (0.8 + 0.5 * (i % 3)), wait: i * 0.7, walk: i, col, speed: 1.25 + 0.1 * (i % 4) }); } }
  function updateCityFolk(dt) {
    for (const g of town.city.gates) if (g.open && g.g.position.y < g.y + 4.5) g.g.position.y = Math.min(g.y + 4.5, g.g.position.y + dt * 2.2); // a gate that has been opened draws up
    const near = P.z < GATE + 40; town.city.all.visible = P.z < GATE + 30; // the city is not drawn at all until you are at the gate of the pass
    for (const w of cityFolk) { if (!near) { if (w.ch.root.visible) { w.ch.root.visible = false; w.col.x = w.col.z = 1e5; } continue; } w.ch.root.visible = true; let moving = false;
      if (w.wait > 0) w.wait -= dt; else { let n = w.k + w.dir; if (n < 0 || n >= w.way.length) { w.dir = -w.dir; n = w.k + w.dir; w.side = -w.side; } const a = w.way[w.k], b = w.way[n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w.side, nz = (b[0] - a[0]) / L * w.side, tx = b[0] + nx, tz = b[1] + nz, dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { w.k = n; if (Math.random() < 0.3) w.wait = 2 + Math.random() * 6; } else { const to = Math.atan2(dx, dz); let da = to - w.ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; w.ang += da * Math.min(1, dt * 6); const blocked = Math.hypot(P.x - w.x - dx / d * 0.7, P.z - w.z - dz / d * 0.7) < 0.8 && !P.lv; if (!blocked) { w.x += dx / d * w.speed * dt; w.z += dz / d * w.speed * dt; w.walk += dt * w.speed * 3.4; moving = true; } } }
      w.col.x = w.x; w.col.z = w.z; w.ch.root.position.set(w.x, walkY(w.x, w.z), w.z); w.ch.root.rotation.y = w.ang; animate(w.ch, { kpm: 3.4, t: G.time + w.walk, speed: moving ? 0.42 : 0, walk: w.walk }, dt); }
  }
  function updateWalkers(dt) {
    updateHomes(); updateCityFolk(dt);
    for (const w of walkers) {
      let moving = false;
      if (w.path.length) { const [tx, tz] = w.path[0], dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz); if (d < 0.12) w.path.shift(); else { const to = Math.atan2(dx, dz); let da = to - w.ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; w.ang += da * Math.min(1, dt * 7); const blocked = Math.hypot(P.x - w.x - dx / d * 0.7, P.z - w.z - dz / d * 0.7) < 0.75 && !P.lv; if (!blocked) { w.x += dx / d * 1.5 * dt; w.z += dz / d * 1.5 * dt; w.walk += dt * 1.5 * 3.4; moving = true; } } // it stops for you if you stand in its way
        if (!w.path.length) w.wait = w.home || G.night ? 0 : 3 + Math.random() * 6; }
      else if ((w.wait -= dt) <= 0) {
        if (w.home && G.night) w.wait = 4; // the door stays shut till morning
        else if (w.home) { const L = w.lane, t = w.along === 'x' ? [clamp(L[0] + (Math.random() * 2 - 1) * 18, -50, 50), L[1]] : [L[0], clamp(L[1] + (Math.random() * 2 - 1) * 14, L[0] ? 103 : 90, L[0] ? 137 : 165)]; w.path = [L, t]; w.home = false; w.ch.root.visible = true; }
        else if (Math.hypot(w.x - w.door[0], w.z - w.door[1]) < 0.3) { w.home = true; w.ch.root.visible = false; w.col.x = w.col.z = 1e5; w.wait = 6 + Math.random() * 14; } // indoors for a while
        else w.path = [w.lane, w.door];
      }
      if (!w.ch.root.visible) continue;
      w.col.x = w.x; w.col.z = w.z; w.ch.root.position.set(w.x, 0, w.z); w.ch.root.rotation.y = w.ang; animate(w.ch, { kpm: 3.4, t: G.time + w.walk, speed: moving ? 0.42 : 0, walk: w.walk }, dt);
    }
  }
  const npcNear = () => { if (P.lv) return null; let b = null, bd = 2.3; for (const n of npcs) { const d = Math.hypot(n.x - P.x, n.z - P.z); if (d < bd) { bd = d; b = n; } } return b; };
  // The stock in the pens and the hens are living things like any other: they can be struck, they run, and they die and leave what they are made of.
  const LIVE = { cow: { hp: 8, r: 0.75, h: 1.7 }, sheep: { hp: 6, r: 0.5, h: 1.2 }, chicken: { hp: 3, r: 0.22, h: 0.7 } };
  function addLive(type, m, area, x, z) {
    const mats = new Map(), b = LIVE[type]; m.g.traverse(o => { if (o.isMesh) { if (!mats.has(o.material)) { const c = o.material.clone(); c.defines = { NO_SEE: 1 }; mats.set(o.material, c); } o.material = mats.get(o.material); } }); // its own materials, so that one can flash when struck
    m.g.position.set(x, 0, z); m.g.rotation.y = Math.random() * TAU; scene.add(m.g);
    G.enemies.push({ type, live: true, beast: true, ch: { root: m.g, mats: [...mats.values()], legs: m.legs, head: m.head }, peck: m.peck, step: m.step, area, x, z, y: 0, ang: 0, tx: x, tz: z, wait: Math.random() * 4, ph: Math.random() * 6, fear: 0, hp: b.hp, hpMax: b.hp, r: b.r, h: b.h, state: 'idle', t: 0, poise: 999, poiseMax: 999, slow: 0, stun: 0, cool: 0, flash: 0, aggro: false, alive: true, blob: mkBlob(b.r + 0.1, true), bar: mkBar(''), coin: 0, st: { t: 0 }, pose: {} });
  }
  function spawnLivestock() {
    const p = town.pens; for (let i = 0; i < 3; i++) addLive('cow', cowModel(i), p[0], p[0].x0 + 2 + i * 2.6, p[0].z0 + 2.5 + (i % 2) * 3);
    for (let i = 0; i < 4; i++) addLive('sheep', sheepModel(), p[1], p[1].x0 + 2 + i * 2, p[1].z0 + 2 + (i % 2) * 4);
    for (let i = 0; i < 5; i++) addLive('chicken', chickenModel(i), town.hens, town.hens.x0 + 0.3 + i * 0.4, town.hens.z0 + 0.4 + (i % 2) * 1.0);
  }
  // They drift about their pens: pick a spot, amble to it, stand a while. Struck, they fight back.
  function updateLive(a, dt) {
    const m = a.ch;
    if (!a.alive) { a.t += dt; m.root.rotation.z = Math.min(1, a.t / 0.35) * 1.5; a.blob.visible = false; if (a.t > 2.2) m.root.position.y = -(a.t - 2.2) * 0.5; return a.t > 3.2; }
    const A = a.area, spot = (x, z) => { a.tx = clamp(x, A.x0 + a.r, A.x1 - a.r); a.tz = clamp(z, A.z0 + a.r, A.z1 - a.r); };
    // Struck, they turn on whoever struck them: they come at him, and butt, kick or peck every four ticks while he is in reach.
    // They keep to their pen, and forget it when he has gone or a while after the last blow.
    if (a.aggro) { a.aggro = false; a.fear = 12; } const q = Math.hypot(a.x - P.x, a.z - P.z) || 1; let butt = 0;
    if (a.fear > 0) { a.fear -= dt; a.cool -= dt; if (P.dead || q > 11) a.fear = 0; else { const near = q < a.r + 1.0; if (near) { a.tx = a.x; a.tz = a.z; m.root.rotation.y += (() => { let da = Math.atan2(a.x - P.x, a.z - P.z) - m.root.rotation.y; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; return da; })() * Math.min(1, dt * 8); if (a.cool <= 0) { a.cool = TICK * 4; a.butt = 0.3; hurtPlayer(8, a.x, a.z, a); sfx('grunt'); } } else spot(P.x + (a.x - P.x) / q * (a.r + 0.6), P.z + (a.z - P.z) / q * (a.r + 0.6)); } }
    if (a.butt > 0) { a.butt -= dt; butt = Math.sin(Math.max(0, a.butt) / 0.3 * Math.PI); }
    const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), run = a.fear > 0 ? 2.6 : 1; let sw = 0;
    if (d > 0.15) { const to = Math.atan2(-dx, -dz); let da = to - m.root.rotation.y; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; m.root.rotation.y += da * Math.min(1, dt * 2.5 * run); a.x += dx / d * a.step * run * dt; a.z += dz / d * a.step * run * dt; a.ph += dt * (a.peck ? 16 : 6) * (run > 1 ? 1.8 : 1); sw = Math.sin(a.ph) * (a.peck ? 0.7 : 0.4) * (run > 1 ? 1.5 : 1); }
    else if ((a.wait -= dt) <= 0) { a.wait = 2 + Math.random() * 6; spot(A.x0 + Math.random() * (A.x1 - A.x0), A.z0 + Math.random() * (A.z1 - A.z0)); }
    m.legs.forEach((l, i) => { l.rotation.x = sw * (i % 3 ? 1 : -1); }); m.root.position.set(a.x - Math.sin(m.root.rotation.y) * butt * 0.35, 0, a.z - Math.cos(m.root.rotation.y) * butt * 0.35); a.ang = m.root.rotation.y; a.blob.position.set(a.x, 0.06, a.z);
    m.head.rotation.x = d > 0.15 ? 0 : a.peck ? Math.max(0, Math.sin(G.time * 3 + a.ph)) * 1.1 : 0.55 + 0.1 * Math.sin(G.time * 5 + a.ph); // standing: hens peck, beasts graze
    return false;
  }
  spawnLivestock();
  function updateTown(dt) {
    if (G.say && (P.dead || Math.hypot(P.x - G.say.n.x, P.z - G.say.n.z) > 4)) { G.say = null; ui.say(null); } // walking off, or worse, ends a conversation
    const eff = jobsAt(), pk = eff + (G.save.flags.mended ? 0.5 : 0); if (pk !== propsAt) { propsAt = pk; props.set(eff === 0 && G.save.flags.mended ? 1 : eff); } // the fence stands mended as soon as you have mended it
    if (eff === 1 && rockfall.every((q, k) => G.save.flags['rock' + k])) G.quest.advance('jobs'); if (eff === 2 && G.save.flags.forged) G.quest.advance('jobs'); // already done
    if (eff === 3) { if (G.save.flags.fox) G.quest.advance('jobs'); else if (!G.enemies.some(e => e.type === 'fox' && !e.area)) spawnFox(); }
    const here = inTown(P.z); world.setDay(here); if (!here) return; props.tick(G.time);
    for (const n of npcs) { const d = Math.hypot(P.x - n.x, P.z - n.z), to = d < 5 ? Math.atan2(P.x - n.x, P.z - n.z) : n.home; let da = to - n.ang; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; n.ang += da * Math.min(1, dt * 4); n.ch.root.rotation.y = n.ang; if (n.folk) n.ch.root.visible = d < 70; /* the peoples' figures are costly to draw: not drawn from far off */ if (d < 34) animate(n.ch, { t: G.time + n.x, speed: 0, act: null, p: 0 }, dt); }

  }
  // Talking: lines come one at a time; the last may carry something to do when it has been read.
  function say(n, lines, then) { G.say = { n, lines, i: 0, then }; ui.say(TALK[n.id].who, lines[0]); sfx('ui'); return true; }
  function sayNext() { const s = G.say; if (++s.i < s.lines.length) { ui.say(TALK[s.n.id].who, s.lines[s.i]); sfx('ui'); return; } G.say = null; ui.say(null); if (s.then) s.then(); }
  const take = (id, n) => { for (let i = 0; i < G.save.bag.length && n > 0; i++) { const b = G.save.bag[i]; if (b && b.id === id) { const k = Math.min(n, b.n); b.n -= k; n -= k; if (b.n <= 0) G.save.bag[i] = null; } } };
  const give = id => { if (!hasItem(id)) { G.bag.add(id, 1); ui.toast(ITEMS[id].n); } };
  // How far the odd jobs have got: -1 not begun, the stage while under way, 99 once done.
  const jobsAt = () => { const st = G.quest.state('jobs'); return st === QSTATE.NONE ? -1 : st === QSTATE.DONE ? 99 : G.quest.stage('jobs'); };
  const reward = id => { G.bag.add(id, 1); ui.toast(ITEMS[id].n); };
  // What each of them says depends on how far the odd jobs have got. Nothing starts unless the player asks the farmer.
  // A store: what a shopkeeper sells, for coin. Nobody keeps one yet (the first village has no shop); this waits for the first place that trades.
  function openStore() { ui.cook(STORE.map(([id, price]) => ({ id, price, name: itemOf(id).n, icon: itemOf(id).i, n: Math.floor(G.save.coin / price), sub: price + ' coin' })), (id, n, row) => { const cost = row.price * n; if (G.save.coin < cost) return; G.save.coin -= cost; G.bag.add(id, n); sfx('pickup'); ui.toast(itemOf(id).n + (n > 1 ? ' ×' + n : '')); ui.persist(); }, 'Store · ' + G.save.coin + ' coin', 'Buy'); }
  function talk(n) {
    if (n.folk) { P.ang = Math.atan2(n.x - P.x, n.z - P.z); const q = n.task && QUESTS.find(x => x.id === n.task); if (!q) return say(n, n.lines);
      const st = questState(q.id), rec = qrec(q.id); if (st === QSTATE.DONE) return say(n, ['It is done. We are in your debt.']);
      if (st === QSTATE.NONE) return say(n, q.offer, () => questStart(q.id));
      if (q.kind === 'bring' && rec.s === 0) { if (bagCount(G.save.bag, q.what) >= q.count) return say(n, ['That is what I asked for.'], () => { take(q.what, q.count); questAdvance(q.id); questComplete(q.id); }); return say(n, [q.steps[0]]); }
      if (rec.s >= 1) return say(n, ['You have done it. Take this.'], () => questComplete(q.id)); return say(n, [q.steps[0] + (q.kind === 'hunt' ? ' (' + (rec.n || 0) + ' so far)' : '')]); } /* one of the peoples of the wide world: a few neutral words (folk.js) */
    const T = TALK[n.id], Q = G.quest, s = jobsAt(), met = G.save.met || (G.save.met = {}), have = (id, k) => bagCount(G.save.bag, id) >= k;
    P.ang = Math.atan2(n.x - P.x, n.z - P.z);
    const done = (id, k, then) => say(n, T.done, () => { take(id, k); then(); Q.advance('jobs'); ui.persist(); });
    if (n.id === 'shopkeeper') return say(n, T.idle); // he turns you away: nothing is sold in the first village. openStore is kept for the first place that trades
    switch (n.id) {
      case 'greeter': { if (s === 6) return say(n, T.pay, () => Q.advance('jobs')); const first = !met.greeter; met.greeter = 1; return say(n, first ? T.first : s === 99 ? T.after : s >= 0 ? T.busy : T.again); }
      case 'farmer':
        if (s === -1) return say(n, T.offer, () => { Q.start('jobs'); ui.persist(); });
        if (s === 0) return G.save.flags.mended ? say(n, T.done, () => { reward('hands.gloves'); Q.advance('jobs'); ui.persist(); }) : say(n, T.wait);
        return say(n, T.after);
      case 'miner':
        if (s === 1) return say(n, met.miner1 ? T.wait : T.offer, () => { met.miner1 = 1; give('pickaxe'); });
        if (s >= 2 && !met.minerPaid) return say(n, T.done, () => { met.minerPaid = 1; reward('body.leather'); ui.persist(); });
        return say(n, s >= 2 ? T.after : T.idle);
      case 'smith':
        if (s === 2) return say(n, met.smith2 ? T.wait : T.offer, () => { met.smith2 = 1; });
        if (s >= 3 && !met.smithDone) return say(n, T.done, () => { met.smithDone = 1; });
        return say(n, s >= 3 ? T.after : T.idle);
      case 'fisher':
        if (s === 3) return say(n, met.fisher3 ? T.hunt : T.trouble, () => { met.fisher3 = 1; });
        if (s === 4) { if (!met.fisher4) return say(n, T.offer, () => { met.fisher4 = 1; give('rod'); }); return have('trout', 2) ? done('trout', 2, () => reward('head.hood')) : say(n, T.wait); }
        return say(n, s > 4 ? T.after : T.idle);
      case 'innkeeper':
        if (s === 5) return have('cooked', 1) ? done('cooked', 1, () => G.bag.add('stew', 3)) : say(n, T.wait);
        return say(n, s > 5 ? T.after : T.idle);
    }
    return say(n, T.idle);
  }

  // ---------- the fox: the first thing to fight. It lives in the reeds by the pond while the fisher's catch is going missing.
  // It never attacks out of nowhere: it circles, then crouches with its tail lashing before it springs, and stands
  // shaking its head after a miss, which is the time to hit it.
  const DEN = { x: town.pond[0] + 2.6, z: town.pond[1] - 2.2 };
  // Beasts share one way of fighting (see updateFox). A wolf is the fox's bigger, harder cousin, out in the country.
  // The beasts of the wilds. ticks: how many game ticks between its bites (T005). ring: how far off it circles; leap: how far it can spring; windS and windN: how long it
  // gathers itself for a spring and for a bite; reach: how far a bite or swipe carries; rest: how long it is spent after.
  const BEAST = {
    fox: { weak: 'crush', atk: 'pierce', ticks: 4, hp: 10, dmg: 1, coin: 5, r: 0.42, h: 1.55, poise: 22, ring: 3.3, leap: 6.5, windS: 0.75, windN: 0.5, reach: 1.6, rest: 1.0, run: 3.2, look: {} },
    wolf: { weak: 'slash', atk: 'pierce', ticks: 4, hp: 20, dmg: 1.5, coin: 9, r: 0.55, h: 1.9, poise: 26, ring: 3.6, leap: 7.5, windS: 0.8, windN: 0.5, reach: 2.0, rest: 1.0, run: 3.6, look: { coat: '#6e6a68', belly: '#b9b4ac', scale: 1.75 } },
    boar: { weak: 'pierce', tough: 'slash', atk: 'crush', ticks: 5, hp: 26, dmg: 1.8, coin: 12, r: 0.62, h: 1.8, poise: 40, ring: 5.2, leap: 11, windS: 1.0, windN: 0.6, reach: 1.9, rest: 1.7, run: 3.0, charge: 1, look: { coat: '#4a3a30', belly: '#5c4a3c', scale: 1.55, bulk: 1.4, len: 0.92, lw: 1.25, snout: 'boar', tail: 'stub', mane: 1, hump: 1 } },
    bear: { weak: 'slash', tough: 'crush', atk: 'slash', ticks: 6, hp: 40, dmg: 2.6, coin: 20, r: 0.9, h: 2.7, poise: 60, ring: 2.7, leap: 0, windS: 0.9, windN: 0.85, reach: 2.9, rest: 1.3, run: 2.6, look: { coat: '#4e3626', belly: '#6a4e38', scale: 2.5, bulk: 1.6, len: 0.95, lw: 1.8, snout: 'bear', ears: 'round', tail: 'stub', hump: 1 } },
  };
  Object.assign(BEAST, SPECIES); Object.assign(FOE_NAME, SPECIES_NAME); for (const k in SPECIES_DROPS) if (!DROPS[k]) DROPS[k] = SPECIES_DROPS[k]; /* the beasts of the wide world (bestiary.js) */
  function spawnBeast(type, den, area, elite, boss) {
    if (boss) elite = 'Old ' + (FOE_NAME[type] || type).toLowerCase();
    const b = BEAST[type], k = boss ? 1.75 : elite ? 1.32 : 1, ch = foxModel(elite ? { ...b.look, scale: (b.look.scale || 1.3) * k, coat: { boar: '#2e2622', wolf: '#3a3a40', bear: '#2a1f1a' }[type] || b.look.coat } : b.look); scene.add(ch.root); ch.root.visible = false;
    const hp = Math.round(b.hp * (boss ? 8 : elite ? 3.2 : 1));
    if (b.calm) ch.root.visible = true;
    G.enemies.push({ type, beast: true, boss: !!boss, B: b, area, elite: elite || null, dmg: b.dmg * (boss ? 1.7 : elite ? 1.5 : 1), den: { x: den[0], z: den[1] }, ch, x: den[0], z: den[1], y: 0, ang: -2.4, hp, hpMax: hp, r: b.r * k, h: b.h * k, state: b.calm ? 'graze' : 'dormant', t: 0, home: { x: den[0], z: den[1] }, poise: b.poise * (elite ? 2 : 1), poiseMax: b.poise * (elite ? 2 : 1), slow: 0, stun: 0, cool: 0, alive: true, walk: 0, spd: 0, flash: 0, aggro: false, blob: mkBlob(b.r * k + 0.1, true), bar: mkBar(elite || ''), coin: Math.max(b.coin, 10) * (boss ? 25 : elite ? 6 : 1), ph: 0, dir: 1, st: { t: 0 }, pose: {} });
  }
  function spawnFox() { if (G.enemies.some(e => e.type === 'fox' && !e.area) || G.save.flags.fox) return; spawnBeast('fox', [DEN.x, DEN.z]); }
  // ---------- regions: country that is built as the hero nears it and let go when he is far away again.
  // The world is cut into square chunks on a grid. Each stretch of country says which chunks it lies in; it is built
  // when the hero is in one of them or the next one over, which is always further off than he can see, and put away
  // when he is more than two away. So nothing is ever seen to arrive, and the ground is painted the same on both sides.
  const CHUNK = 48, cell = v => Math.floor(v / CHUNK);
  const AREAS = WILDS.map(A => ({ id: A.id, x0: -60, x1: 60, z0: A.z0, z1: A.z1, on: () => !!regions[A.id], build: () => loadWild(A), drop: () => dropWild(A.id) }));
  for (const A of OUTS) AREAS.push({ id: A.id, x0: A.x0, x1: A.x1, z0: A.z0, z1: A.z1, on: () => !!regions[A.id], build: () => loadWild(A, buildOut), drop: () => dropWild(A.id) }); // the country outside the city's west, east and north gates
  for (const A of CHUNKS) AREAS.push({ wide: true, id: A.id, x0: A.x0, x1: A.x1, z0: A.z0, z1: A.z1, on: () => !!regions[A.id], build: () => loadWild(A, A.make || buildChunk), drop: () => dropWild(A.id) }); // the wide world, a chunk at a time (chunks.js)
  function updateRegions(dt) {
    const px = cell(P.x), pz = cell(P.z);
    const tm0 = performance.now(), prof = G.prof || (G.prof = {}), clock = (k, t0) => { const d = performance.now() - t0; const q = prof[k] || (prof[k] = [0, 0, 0]); q[0]++; q[1] += d; if (d > q[2]) q[2] = d; }; /* what the making of things costs, by kind: [times, total ms, worst ms] (tests/roadrun.py) */
    { const t0 = performance.now(); land.update(P.x, P.z, false, 2); clock('ground', t0); } /* the ground itself, a chunk at a time (T036) */
    { const [cq, cr] = chunkOf(P.x, P.z), key = cq + ',' + cr; if (key !== G.inChunk) { const first = G.inChunk == null; G.inChunk = key; const A = chunkAt(cq, cr); if (!first && A.b !== 'sea') ui.toast(A.n + (A.lv[1] ? ' · level ' + A.lv[0] + ' to ' + A.lv[1] : '')); } } /* crossing into another chunk says where you are and how hard it is (T051) */
    wakeNear(dt); const tm = performance.now(), shut = coreK(P.x, P.z) >= 1 && Math.abs(P.x) < 58 || inCity(P.x, P.z); let made = 0; for (const a of AREAS) { const d = Math.max(cell(a.x0) - px, px - cell(a.x1), cell(a.z0) - pz, pz - cell(a.z1), 0), want = a.wide && shut ? 1 : 3; /* on the old road, shut in by its hills, or within the city's walls, the wide world's chunks cannot be seen: they are made only when the hero is all but in them (T062) */ if (!a.on() && d <= want) { if (!made++) { const t0 = performance.now(); a.build(); clock('area ' + (a.id || ''), t0); } } else if (a.on() && d > 4) a.drop(); } /* one area a frame */
    { const t0 = tm0 /* (the allowance counts what this frame has already spent on the ground and on a new area) */, budget = G.budget || (dt > 0.1 ? 90 : Math.max(5, (dt || 0.016) * 250)); /* (never a share of the last frame's own length on a slow machine: that fed on itself, each long frame allowing a longer one) */ /* (a machine already crawling, as the test machine does, gains nothing by spreading the work) */ let ran = made ? 1 : 0; /* (a frame that began an area has done its making) */ while (todo.length && (performance.now() - t0 < budget || !ran++)) { /* (one job at least, or the queue could stand still) */ const [id, run, kind, RR] = todo.shift(); if (regions[id] && regions[id] === RR) { /* (work for a region that has since been put away is dropped) */ const t1 = performance.now(); run(); clock('job ' + (kind || ''), t1); } } G.todo = todo.length; G.worst = Math.max(G.worst || 0, performance.now() - tm); } /* G.worst: the longest any frame has spent making country (tests/arrive.py); G.budget: a fixed allowance, to measure as a phone would run it */ // three chunks off (150 paces or more), where the haze hides what arrives
  }
  // What stands on a chunk of the wide world is made a little a frame (T055), not all at once: each tree, rock, beast and
  // person is a job in a queue, worked for a few thousandths of a second a frame, so walking into new country does not
  // stop the game while it is made. The old road's own areas are small and are still made at once.
  const todo = [];
  function loadWild(A, make = buildWild) {
    const R = regions[A.id] = make(scene, A); let colN = 0; const takeCols = () => { for (; colN < R.cols.length; colN++) world.cols.push(R.cols[colN]); }; takeCols(); R.nodes = []; R.wait = [];
    const wide = !!A.info, job = (fn, kind, x, z, r) => { const run = () => { const n = nodes.length; fn(); for (let i = n; i < nodes.length; i++) R.nodes.push(nodes[i]); }; if (wide && r) R.wait.push({ x, z, r, run, kind }); else todo.push([A.id, run, kind, R]); };
    // what stands on it. In the wide world a thing is made only when the hero comes near it (trees within 130 paces, beasts
    // 130, people 100, plants 90): most of a chunk a traveller passes is never needed at all.
    const populate = () => {
      if (R.ship) job(() => { const n = addNode('ship', R.ship[0], R.ship[1], 0, () => ({ g: new THREE.Group() }), 3.4); n.key = A.key; }, 'node');
      if (R.ferry) job(() => { const n = addNode('ferry', R.ferry[0], R.ferry[1], 0, () => ({ g: new THREE.Group() }), 3.2); n.to = [R.ferry[2], R.ferry[3]]; }, 'node');
      (R.stations || []).forEach(([kind, x, z]) => job(() => { if (kind === 'smelt') addNode('smelt', x, z, 0.85, () => furnaceModel(), 2.1); else if (kind === 'forge') addNode('forge', x, z, 0.4, () => anvilModel(), 1.6); else if (kind === 'range') addNode('range', x, z, 0.55, () => rangeModel(), 1.75); }, 'node', x, z, 110));
      (R.shops || []).forEach(([x, z]) => job(() => addNode('shop', x, z, 0.7, () => ({ g: chestModel().g || new THREE.Group() }), 2.0), 'node', x, z, 110));
      (R.folk || []).forEach(([race, x, z], i) => job(() => { const n = addFolk(race, x, z, A.id, i); if (i === 0 && A.key && QUESTS.some(q => q.id === 'w.' + A.key)) { n.task = 'w.' + A.key; n.id = 'elder.' + race; n.ch.root.scale.multiplyScalar(1.06); } }, 'folk', x, z, 100));
      R.chop.forEach(([x, z, kind, s]) => job(() => addTree(x, z, kind, s), 'tree', x, z, 130)); R.pick.forEach(([x, z, kind]) => job(() => addPlant(x, z, kind), 'plant', x, z, 90)); R.rocks.forEach(([x, z, kind], i) => job(() => addRock(x, z, kind, i * 2.3 + 4), 'rock', x, z, 110));
      R.fish.forEach(([x, z, gives]) => job(() => { const n = addNode('fish', x, z, 0, () => ({ g: new THREE.Group() }), 3.0); if (gives) { n.gives = gives; n.xp = gives === 'seafish' ? 90 : 70; } }, 'node', x, z, 90));
      R.dens.forEach(d => job(() => spawnBeast(d[0], [d[1], d[2]], A.id, d[3]), 'beast', d[1], d[2], 130)); if (R.boss) job(() => spawnBeast(R.boss[0], [R.boss[1], R.boss[2]], A.id, null, true), 'beast', R.boss[1], R.boss[2], 130); (R.raiders || []).forEach(([race, x, z, lv, chief], i) => job(() => spawnRaider(race, x, z, A.id, lv, i, chief), 'raider', x, z, 110));
      R.ready = true; };
    if (R.steps) { R.steps.forEach((st, i) => todo.push([A.id, () => { st(); takeCols(); }, G.stepNames ? 'step ' + A.id + ' ' + i : 'step', R])); todo.push([A.id, populate, 'step', R]); R.steps = null; } else populate();
  }
  // which waiting things the hero has come near enough to need: looked at a few times a second
  let waitT = 0;
  function wakeNear(dt) { if ((waitT -= dt) > 0) return; waitT = 0.2; for (const id in regions) { const W = regions[id].wait; if (!W || !W.length) continue; for (let i = W.length - 1; i >= 0; i--) { const w = W[i]; if (Math.abs(w.x - P.x) < w.r && Math.abs(w.z - P.z) < w.r && Math.hypot(w.x - P.x, w.z - P.z) < w.r) { todo.push([id, w.run, w.kind, regions[id]]); W[i] = W[W.length - 1]; W.pop(); } } } }
  function dropWild(id) {
    const R = regions[id]; if (!R) return; const gone = new Set(R.cols); for (const n of R.nodes) { scene.remove(n.g); if (n.col) gone.add(n.col); nodes.splice(nodes.indexOf(n), 1); }
    for (let i = world.cols.length - 1; i >= 0; i--) if (gone.has(world.cols[i])) world.cols.splice(i, 1);
    for (let i = G.enemies.length - 1; i >= 0; i--) if (G.enemies[i].area === id) { removeEnemy(G.enemies[i]); G.enemies.splice(i, 1); }
    dropFolk(id); for (const o of R.objs) { scene.remove(o); o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); } delete regions[id];
  }
  const dropRegion = () => { for (const id of Object.keys(regions)) dropWild(id); };
  { const ring0 = fx.ring; fx.ring = (x, z, r0, r1, dur, color, y) => ring0(x, z, r0, r1, dur, color, y ?? world.groundY(x, z) + 0.12); } /* rings lie on the ground wherever it is, now that the land is not all level */
  // ---------- the peoples (folk.js). Friendly ones stand about their settlements and have a few words; outlaws and
  // raiders keep camps and fight by the tick as beasts do: they come at you when you are near, strike every few ticks,
  // and go back to their fire if you run. (T042)
  for (const k in RACES) { TALK['folk.' + k] = { who: RACES[k].one }; TALK['elder.' + k] = { who: k === 'human' ? 'Village elder' : RACES[k].one + ' elder' }; }
  function addFolk(race, x, z, area, i) { const ch = buildFolk(race, i); scene.add(ch.root); const col = { t: 'c', x, z, r: 0.34 }; world.cols.push(col); const n = { folk: true, id: 'folk.' + race, race, x, z, ang: i * 2.4, home: i * 2.4, ch, area, col, lines: [WORDS[race][i % WORDS[race].length]] }; ch.root.position.set(x, world.groundY(x, z), z); npcs.push(n); return n; }
  function dropFolk(area) { for (let i = npcs.length - 1; i >= 0; i--) { const n = npcs[i]; if (!n.folk || n.area !== area) continue; disposeHumanoid(n.ch); const k = world.cols.indexOf(n.col); if (k >= 0) world.cols.splice(k, 1); npcs.splice(i, 1); } }
  const KIND = ['slash', 'pierce', 'crush'];
  function spawnRaider(race, x, z, area, lv, i, chief) { const R = RACES[race] || RACES.human, w = ['sword', 'sword', 'bow', 'magic'][chief ? 0 : i % 4], ch = buildFolk(race, i + 3, { dark: 1, weapon: w === 'magic' ? 'magic' : w, gear: chief ? { head: 1, body: 1 } : {} }); if (chief) ch.root.scale.multiplyScalar(1.15); scene.add(ch.root);
    const big = R.tall, hp = Math.round((12 + lv * 2.1) * (chief ? 2.6 : 1) * (big > 1.5 ? 1.5 : big < 0.7 ? 0.7 : 1)), B = { atk: KIND[i % 3], weak: KIND[(i + 1) % 3], ticks: w === 'bow' ? 5 : 4, reach: w === 'sword' ? 1.9 : 7.5, run: 3.1 * (big < 0.7 ? 1.15 : 1), far: w !== 'sword' };
    G.enemies.push({ type: 'folk', folk: true, race, B, area, label: chief ? R.n + ' chief' : R.n + (race === 'human' ? ' outlaw' : ' raider'), lv, dmg: (1 + lv * 0.13) * (chief ? 1.4 : 1), ch, x, z, y: 0, ang: i * 2.1, hp, hpMax: hp, r: 0.42 * Math.max(0.7, big), h: 1.9 * big, state: 'idle', t: 0, cd: 0, home: { x, z }, poise: 30 + lv, poiseMax: 30 + lv, slow: 0, stun: 0, cool: 0, alive: true, walk: 0, spd: 0, flash: 0, aggro: false, blob: mkBlob(0.5 * Math.max(0.7, big), true), bar: mkBar(chief ? R.n + ' chief' : ''), coin: Math.round((6 + lv * 1.6) * (chief ? 5 : 1)), st: { t: 0 }, chief: !!chief }); }
  function updateFolk(e, dt) { const st = e.st, gy = world.groundY(e.x, e.z);
    if (!e.alive) { e.t += dt; st.act = 'dead'; st.p = Math.min(1, e.t / 1.2); st.speed = 0; animate(e.ch, st, dt); e.blob.visible = false; e.ch.root.position.y = gy - Math.max(0, e.t - 1.6) * 1.2; if (e.t > 2.8) { removeEnemy(e); G.enemies.splice(G.enemies.indexOf(e), 1); } return; }
    const b = e.B, dx = P.x - e.x, dz = P.z - e.z, dist = Math.hypot(dx, dz), toP = Math.atan2(dx, dz), slow = e.slow > 0 ? 0.5 : 1, hd = Math.hypot(e.home.x - e.x, e.home.z - e.z); e.ch.root.visible = e.blob.visible = dist < 70; if (dist > 70 && e.state === 'idle') return; /* not drawn, and not thought about, from far off */ e.slow -= dt; e.spd = 0; st.act = null; st.p = 0;
    const go = (a, sp) => { turn(e, a, dt * 8); e.x += Math.sin(e.ang) * sp * dt; e.z += Math.cos(e.ang) * sp * dt; e.walk += dt * sp * 1.9; e.spd = sp; };
    if (e.state !== 'idle' && e.state !== 'home' && (P.dead || hd > 34)) { e.state = 'home'; e.aggro = false; }
    switch (e.state) {
      case 'idle': e.t += dt; if (!P.dead && (dist < 10 || e.aggro) && !P.lv) { e.state = 'fight'; e.aggro = true; e.cd = TICK; sfx('grunt'); } else if (Math.sin(e.t * 0.4 + e.home.x) > 0.8) e.ang += dt * 0.5; break;
      case 'home': if (hd > 0.6) go(Math.atan2(e.home.x - e.x, e.home.z - e.z), 3.2); else { e.state = 'idle'; e.hp = e.hpMax; e.bar.style.display = 'none'; } break;
      case 'hurt': e.t += dt; st.act = 'hurt'; st.p = e.t / 0.4; if (e.t > 0.4) e.state = 'fight'; break;
      case 'stun': e.stun -= dt; st.act = 'stun'; if (e.stun <= 0) e.state = 'fight'; break;
      default: { const want = b.far ? b.reach - 1.5 : e.r + 1.0; if (dist > want) go(toP, b.run * slow); else turn(e, toP, dt * 9); e.cd -= dt; if (e.swing > 0) { e.swing -= dt; st.act = 'atk'; st.v = 4; st.p = 1 - e.swing / 0.5; }
        if (e.cd <= 0 && dist < b.reach + 0.4) { e.cd += TICK * b.ticks; if (e.cd < 0) e.cd = TICK * b.ticks; e.swing = 0.5; sfx(b.far ? 'arrow' : 'swing'); if (b.far) fx.burst(e.x + Math.sin(e.ang), gy + 1.3, e.z + Math.cos(e.ang), '#e0d8c0', 4, 6, 0.25); hurtPlayer(Math.round(11 * e.dmg), e.x, e.z, e, {}); } else if (e.cd < 0) e.cd = 0; } }
    for (const o of G.enemies) if (o !== e && o.alive && o.state !== 'dormant') { const ex = e.x - o.x, ez = e.z - o.z, d = Math.hypot(ex, ez), m = e.r + o.r + 0.2; if (d < m && d > 1e-3) { e.x += ex / d * (m - d) * 0.5; e.z += ez / d * (m - d) * 0.5; } }
    world.resolve(e, e.r); st.speed = Math.min(1, e.spd / 3.3); st.walk = e.walk; st.kpm = 1.9; st.t = G.time; animate(e.ch, st, dt); const y = world.groundY(e.x, e.z); e.ch.root.position.set(e.x, y, e.z); e.ch.root.rotation.y = e.ang; e.blob.position.set(e.x, y + 0.06, e.z); }
  if (!DROPS.folk) DROPS.folk = [[0.5, 'bone', 1], [0.25, ['head.hood', 'hands.gloves', 'legs.leather', 'body.leather', 'back.cape'], 1], [0.2, 'herb', 2]];
  // How a beast fights: it comes out, stalks round you, gathers itself (the tell), then springs or bites, and is spent
  // for a moment after (your opening). It always turns to face you before it strikes, and it does not stand off for long.
  function updateFox(e, dt) {
    const b = e.B, dx = P.x - e.x, dz = P.z - e.z, dist = Math.hypot(dx, dz), toP = Math.atan2(dx, dz), slow = e.slow > 0 ? 0.5 : 1, ps = e.pose; e.slow -= dt;
    let mv = 0; ps.crouch = ps.lunge = ps.jaw = ps.ears = ps.shake = ps.hurt = 0; ps.lash = 0.15;
    const go = (a, sp) => { e.x += Math.sin(a) * sp * dt; e.z += Math.cos(a) * sp * dt; mv = Math.min(1, sp / 3); };
    const face = (a, k) => { let d = a - e.ang; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; e.ang += d * Math.min(1, k * dt); };
    if (e.state !== 'dormant' && e.state !== 'home' && e.state !== 'graze' && (P.dead || Math.hypot(P.x - e.den.x, P.z - e.den.z) > 36)) { e.state = 'home'; e.aggro = false; } // it will not follow far from its lair
    switch (e.state) {
      case 'dormant': e.ch.root.visible = false; e.blob.visible = false; if (!P.dead && !P.lv && Math.hypot(P.x - e.den.x, P.z - e.den.z) < 13) { e.state = 'emerge'; e.t = 0; e.ch.root.visible = e.blob.visible = true; e.aggro = true; sfx('grunt'); } break;
      case 'home': { const hx = e.den.x - e.x, hz = e.den.z - e.z, hd = Math.hypot(hx, hz); face(Math.atan2(hx, hz), 6); go(e.ang, 3.4); if (hd < 0.5) { e.state = b.calm ? 'graze' : 'dormant'; e.hp = e.hpMax; e.bar.style.display = 'none'; } break; }
      /* a calm beast grazes about its ground: a few steps, a long stand; struck, it turns and fights (T039) */
      case 'graze': { e.ch.root.visible = e.blob.visible = dist < 80; if (dist > 80 && !e.aggro) return; if (e.aggro) { e.state = 'fight'; e.cd = TICK; sfx('grunt'); break; } e.gz = (e.gz || 0) - dt; if (e.gz <= 0) { e.gz = 3 + 5 * Math.random(); const a = Math.random() * TAU, r = 2 + 5 * Math.random(); e.gx = e.den.x + Math.sin(a) * r; e.gzz = e.den.z + Math.cos(a) * r; }
        const gx = e.gx - e.x, gz = e.gzz - e.z, gd = Math.hypot(gx, gz); if (gd > 0.4 && e.gz > 1.5) { face(Math.atan2(gx, gz), 4); go(e.ang, 0.9); } else ps.crouch = 0.12; break; }
      case 'emerge': face(toP, 6); if (dist > e.r + 1.0) go(e.ang, b.run * slow); else { e.state = 'fight'; e.cd = Math.max(e.cd || 0, TICK); } break;
      // In reach it fights by the tick, as the hero does (T005, build 76): no gathering itself, no spring to step aside from. It keeps
      // close, and every so many ticks it snaps; whether the snap lands, and how hard, is rolled (hurtPlayer).
      case 'fight': { face(toP, 9); if (dist > e.r + 1.0) go(e.ang, b.run * slow); e.cd -= dt; if (e.snapT > 0) { e.snapT -= dt; ps.lunge = 0.5; ps.jaw = 1; } else ps.ears = 0.5;
        if (e.slam) { e.slam.t -= dt; ps.crouch = 1; if (e.slam.t <= 0) { const m = e.slam; e.slam = null; ps.lunge = 1; fx.ring(m.x, m.z, 0.4, 3.2, 0.35, '#ff5030'); fx.burst(m.x, 0.4, m.z, '#c8b090', 24, 5, 0.7, 2, 2); sfx('slam'); G.shake = Math.max(G.shake, 0.5); if (Math.hypot(P.x - m.x, P.z - m.z) < 2.7) hurtPlayer(Math.round(11 * e.dmg * 2.4), e.x, e.z, e, {}); e.cd = TICK * 3; } break; } /* a boss's slam (T044): it gathers for three ticks over a ring on the ground, and lands there; step out of the ring */
        if (e.cd <= 0 && e.boss && dist < b.reach + 3 && (e.nhit = (e.nhit || 0) + 1) % 4 === 0) { e.slam = { x: P.x, z: P.z, t: TICK * 3 }; fx.ring(P.x, P.z, 2.7, 2.5, TICK * 3, '#ff3020'); sfx('roar'); break; }
        if (e.cd <= 0 && dist < b.reach + 0.4) { e.cd += TICK * (b.ticks || 4); if (e.cd < 0) e.cd = TICK * (b.ticks || 4); e.snapT = 0.26; sfx('grunt'); (e.hits = e.hits || []).push(G.time); hurtPlayer(Math.round(11 * e.dmg), e.x, e.z, e, {}); } else if (e.cd < 0) e.cd = 0;
        break; }
      case 'hurt': e.t += dt; ps.hurt = 1; go(toP + Math.PI, 2.2 * (1 - e.t / 0.4)); face(toP, 8); if (e.t > 0.4) e.state = 'fight'; break; // struck, it gives ground, then comes straight back at you
      default: e.state = 'fight'; // anything it does not know how to be, it shakes off
    }
    if (mv) e.ph += dt * (6 + 8 * mv);
    ps.move = mv; ps.ph = e.ph; ps.t = G.time; if (e.ch.root.visible) poseFox(e.ch, ps); /* (one that is not drawn is not posed) */
  }



  G.start = save => {
    G.stop(); dropRegion(); clearLoot(); resetNodes(); G.save = save; G.active = true; G.time = 0; xpFrac = {};
    if (save.flags.forged && !save.bag.some(b => b && b.id === 'w.sword')) bagAdd(save.bag, 'w.sword', 1); // the sword made before weapons were things in the bag
    const ch = buildHumanoid({ kind: 'human', app: save.app, gear: save.gear, weapon: save.weapon }); ch.root.scale.setScalar(0.94); scene.add(ch.root);
    P = G.player = { ch, x: SPAWN.x, z: SPAWN.z, y: 0, vy: 0, ang: Math.PI, vx: 0, vz: 0, kx: 0, kz: 0, act: null, combo: 0, comboT: 0, iframe: 0, stDelay: 0, allCds: { none: [], sword: [0, 0, 0, 0], bow: [0, 0, 0, 0], magic: [0, 0, 0, 0] }, walk: 0, dead: false, buf: null, bufT: 0, weapon: save.weapon, hpLag: 0, lv: 0, blocking: false, flasks: save.flasks, blob: mkBlob(0.55) };
    if (P.weapon !== 'none' && !held()) { const b = save.bag.find(q => q && ITEMS[q.id] && ITEMS[q.id].wield === P.weapon); if (b) save.wid = b.id; } setWeaponItem(P.ch, held()); // which weapon exactly (older saves only knew which kind)
    if (save.gear.off == null) save.gear.off = 1; ways(); (G.wayNodes || []).forEach(setWayLook); if (ui.ride) ui.ride(!!save.mount, false); // a save from before spellbooks holds the human one; the waystones show whose they are
    P.cds = P.allCds[P.weapon]; recalc(); P.hp = P.hpMax; P.st = P.stMax; P.mp = P.mpMax; lagHp = 1; lastEmb = -1;
    meBar = mkBar(''); meBar.classList.add('me');
    { const h = homeSpot(), w = save.pos; place(h.x, h.z, h.lv); P.ang = Math.PI;
      // where the game was closed, if it was (T007). A spot saved on an older map of the city is not trusted: the city has been rebuilt since.
      if (w && isFinite(w.x) && isFinite(w.z)) { if ((w.map || 1) === MAP_VER || !inCity(w.x, w.z)) { place(w.x, w.z, w.lv || 0); P.ang = w.ang ?? Math.PI; } else { place(town.city.hub[0], town.city.hub[1], 0); } } } G.say = null; ui.say(null);
    applyFlags(); propsAt = null; refreshKit(); resetEnemies(); setOut(); I.reset(); G.focus.x = P.x; G.focus.z = P.z;
  };
  G.stop = () => {
    if (!G.active) return; G.active = false;
    for (const e of G.enemies) removeEnemy(e); G.enemies.length = 0; boss = null;
    for (const p of G.projs) scene.remove(p.m); G.projs.length = 0; G.waves.length = 0; G.delayed.length = 0; fx.clear(); clearLoot();
    if (P) { disposeHumanoid(P.ch); scene.remove(P.blob); } if (meBar) meBar.remove(); P = G.player = null; lockRing.visible = dropMesh.visible = false; aimRect.visible = aimCirc.visible = aimRange.visible = false; setTension(0); world.gateSolid = false;
    $('#bossbar').style.display = 'none'; hud.prompt.classList.remove('on'); lastPrompt = '';
  };
  // Where the hero stands goes into the save each time it is written, so that closing the game does not move him (T007).
  // Not while dead: then he wakes at home as before.
  G.keepPlace = () => { if (!P || !G.save) return; if (P.dead) { delete G.save.pos; return; } const lv = Math.round(P.lv); G.save.pos = { x: +P.x.toFixed(2), z: +P.z.toFixed(2), lv, ang: +P.ang.toFixed(2), map: MAP_VER }; };
  G.respawn = () => { let h = homeSpot(); { let best = Math.hypot(h.x - P.x, h.z - P.z); const w = ways(); for (const k in WAYS) if (w[k]) { const [x, z] = WAYS[k].at, d = Math.hypot(x - P.x, z - P.z); if (d < best - 1) { best = d; h = { x, z, lv: 0 }; } } } /* the hero wakes at whichever is nearest to where he fell: his bed, or a waystone that is his (T059) */ P.dead = false; if (P.riding) setRide(false); P.act = null; place(h.x, h.z, h.lv); P.y = 0; P.ang = Math.PI; P.vx = P.vz = P.kx = P.kz = 0; P.hp = P.hpMax; P.st = P.stMax; P.mp = P.mpMax; P.flasks = G.save.flasks; P.iframe = 1; for (const w of WEAPONS) P.allCds[w].fill(0); for (const p of G.projs) scene.remove(p.m); G.projs.length = 0; resetEnemies(); I.reset(); G.focus.x = P.x; G.focus.z = P.z; lagHp = 1; };
  G.update = dt => {
    if (!G.active) return; I.now = G.time;
    if (G.hitstop > 0) { G.hitstop -= dt; dt *= 0.08; }
    G.time += dt; G.save.played += dt;
    updatePlayer(dt); updateEnemies(dt); updateWorldFx(dt);
    // camera focus: lead toward a locked target or the boss
    let fxx = P.x, fzz = P.z; const t = G.inBoss && boss ? boss : G.lock; if (t && t.alive !== false) { fxx += clamp((t.x - P.x) * 0.25, -3, 3); fzz += clamp((t.z - P.z) * 0.22, -2.2, 1.6); }
    const k = 1 - Math.exp(-dt * 7); G.focus.x += (fxx - G.focus.x) * k; G.focus.z += (fzz - G.focus.z) * k;
    updateHud(dt);
  };
  G.town = town; G.region = () => regions.forest; G.regions = regions; G.debug = { walkers: () => walkers.map(w => ({ x: w.x, z: w.z, vis: w.ch.root.visible })), roadX, landY, world, damageEnemy, hurtPlayer, QUESTS, groundY: world.groundY, scene, spawnFox, place };
  G.levels = () => L; G.stats = () => ({ hp: P.hpMax, st: P.stMax, mp: P.mpMax, def: Math.round(P.def * 100), dmg: gs.dmg, cl: combatLevel(L) });
  return G;
}
