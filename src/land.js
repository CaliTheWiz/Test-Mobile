// The lie of the land: how high the ground is, and where the road runs. Everything uses this; it uses only the table of chunks.
import { ATLAS } from './atlas.js';
// North is towards smaller z. The road leaves the village's north gate (z = 84), crosses the forest and the valley,
// climbs the mountain and ends before the castle gate.
export const NORTH = 84, FOREST_END = -60, VALLEY_END = -190, PEAK = -320, GATE = -372, TOP = 22, EDGE = 56;
export const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// height of the walkable ground: level through forest and valley, then one long climb
// height of the walkable ground: level through forest and valley, one long climb to the gate at the top of the pass,
// and beyond the gate a way down again to the city, which lies level in its own bowl
export const CITY = { x0: -122, x1: 122, z0: -748, z1: -488 }; // the city's outer wall
// ---- the lie of the city (rebuilt for build 74; see docs/CITY.md). Nine districts in three rows of three, with the castle
// on a mound of rock in the middle one. All of it is level with the gates in the four walls, but for the castle's mound, the
// canal quarter sunk in the south-east corner, and the platform the temple stands on. The ground is laid out in squares two
// paces across; every edge below is on that grid.
// Terraces: [x0, x1, z0, z1, height]; a later one lies over an earlier one.
export const MOUND = { x0: -38, x1: 38, z0: -658, z1: -588, y: 8 };
export const TERRACES = [
  [-122, 122, -748, -488, 0],                                              // the city's floor
  [54, 122, -556, -496, -5], [84, 92, -556, -496, -6.2], [84, 92, -530, -526, -5], // the canal quarter, its channel, and the way over it (walked at the footbridge's deck: BRIDGES; drawn as channel under it)
  [MOUND.x0, MOUND.x1, MOUND.z0, MOUND.z1, MOUND.y], [-44, -38, -640, -632, MOUND.y], // the castle's mound, and the landing at the head of its back stair
  [-110, -66, -738, -694, 3],                                              // the temple's platform
];
// Ways up and down: [x0, x1, z0, z1, axis, from, height there, to, height there, stair?]. They lie over the terraces.
export const RAMPS = [
  [46, 54, -534, -526, 'x', 46, 0, 54, -5, 1],           // down into the canal quarter
  [100, 106, -566, -556, 'z', -556, -5, -566, 0, 1],     // from the canal quarter up to the trades
  [-6, 6, -588, -572, 'z', -572, 0, -588, MOUND.y, 1],   // the great stair to the castle's gate (gated at the top)
  [-44, -38, -632, -616, 'z', -616, 0, -632, MOUND.y, 1], // the castle's back stair, against the west face of the mound
  [-92, -84, -694, -688, 'z', -688, 0, -694, 3, 1],      // the temple steps
];
// The country outside the west, east and north gates: how far the level ground runs before the hills begin.
export const OUT = { west: { x0: -250, x1: -122, z0: -702, z1: -536 }, east: { x0: 122, x1: 250, z0: -692, z1: -528 }, north: { x0: -92, x1: 96, z0: -884, z1: -748 } };
const CG = 2, CX = CITY.x0, CZ = CITY.z0, CNX = (CITY.x1 - CITY.x0) / CG, CNZ = (CITY.z1 - CITY.z0) / CG, CH = new Float32Array(CNX * CNZ), CR = new Int8Array(CNX * CNZ).fill(-1);
for (const [x0, x1, z0, z1, h] of TERRACES) for (let j = (z0 - CZ) / CG; j < (z1 - CZ) / CG; j++) for (let i = (x0 - CX) / CG; i < (x1 - CX) / CG; i++) CH[j * CNX + i] = h;
RAMPS.forEach(([x0, x1, z0, z1], r) => { for (let j = (z0 - CZ) / CG; j < (z1 - CZ) / CG; j++) for (let i = (x0 - CX) / CG; i < (x1 - CX) / CG; i++) CR[j * CNX + i] = r; });
export const CITY_GRID = { size: CG, nx: CNX, nz: CNZ, ramp: (i, j) => CR[j * CNX + i] };
// the height of square (i, j) of the city at the point (x, z): level, or along its ramp
export const cellY = (i, j, x, z) => { const r = CR[j * CNX + i]; if (r < 0) return CH[j * CNX + i]; const R = RAMPS[r], t = Math.max(0, Math.min(1, ((R[4] === 'x' ? x : z) - R[5]) / (R[7] - R[5]))); return R[6] + t * (R[8] - R[6]); };
const cityY = (x, z) => cellY(Math.min(CNX - 1, Math.floor((x - CX) / CG)), Math.min(CNZ - 1, Math.floor((z - CZ) / CG)), x, z);
export const inCity = (x, z) => x >= CITY.x0 && x < CITY.x1 && z >= CITY.z0 && z < CITY.z1;
// ---- the wide world (T036, build 81; docs/WORLD_PLAN.md). The world is eleven chunks by eleven, each 260 paces square;
// the city is the middle one. Each chunk has a height it lies at and an amount it rolls (atlas.js). Within a chunk the land
// is its own; towards a border it runs into its neighbour's, so a shore, or the foot of a mountain, falls near a border.
export const CHK = 260, COLS = 'ABCDEFGHIJK', SEA = -0.45;
export const chunkOf = (x, z) => [Math.floor((x + 130) / CHK) + 5, Math.floor((z + 750) / CHK) + 5]; // [column 0..10, row 0..10]; off the grid is open sea
export const chunkId = (c, r) => c < 0 || c > 10 || r < 0 || r > 10 ? null : COLS[c] + (r + 1);
export const chunkRect = (c, r) => ({ x0: -130 + (c - 5) * CHK, x1: 130 + (c - 5) * CHK, z0: -750 + (r - 5) * CHK, z1: -490 + (r - 5) * CHK });
const GRID = []; for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) GRID.push(ATLAS[COLS[c] + (r + 1)]);
const OFF = { who: 'sea', n: 'Open sea', lv: [0, 0], b: 'sea', h: -7, amp: 0.6 };
export const chunkAt = (c, r) => c < 0 || c > 10 || r < 0 || r > 10 ? OFF : GRID[r * 11 + c];
// the four chunks a point lies between, and how much of each: wholly its own chunk in the middle 60 paces in a hundred
export const mix = (x, z, out) => { const u = (x + 130) / CHK + 4.5, v = (z + 750) / CHK + 4.5, i = Math.floor(u), j = Math.floor(v), fu = ss(0.3, 0.7, u - i), fv = ss(0.3, 0.7, v - j);
  out[0] = chunkAt(i, j); out[1] = chunkAt(i + 1, j); out[2] = chunkAt(i, j + 1); out[3] = chunkAt(i + 1, j + 1); out[4] = (1 - fu) * (1 - fv); out[5] = fu * (1 - fv); out[6] = (1 - fu) * fv; out[7] = fu * fv; return out; };
const MX = [];
const roll = (x, z) => 0.5 * Math.sin(x * 0.031 + 1.7 * Math.sin(z * 0.017)) * Math.cos(z * 0.027 + 1.3 * Math.sin(x * 0.019)) + 0.3 * Math.sin(x * 0.083 + z * 0.061) + 0.2 * Math.sin(x * 0.19 - z * 0.23);
// ---- the shape of the land (T065, build 95; docs/MAP_PLAN.md, M1). Until build 94 a chunk had one height and one gentle
// roll, and the highest "mountain" rose a pace in fourteen. Now the land is made of layers laid over that: broad hills,
// ranges with ridges and peaks, and small shape underfoot. Each kind of country says how much of each it has, and those
// amounts run into its neighbours' with everything else, so a plain rises through foothills into mountains without a step.
// Chunks that lie level by design (the city, the old road, the three with country built by hand outside the city's
// gates) have none. Layers only ever raise the land, so no shore moves and no new water appears.
// [hills, ranges, small shape], in paces
const LAND = { sea: [0, 0, 0], fields: [2.2, 0, 0.3], marsh: [0.5, 0, 0.2], swamp: [0.4, 0, 0.25], coast: [2, 0, 0.3], plains: [3, 0, 0.3], salt: [0.2, 0, 0.06], isles: [1.5, 2, 0.4],
  heath: [4.5, 0, 0.5], moor: [6, 3, 0.5], forest: [5, 2, 0.5], elfwood: [7, 6, 0.5], glade: [4, 0, 0.4], jungle: [4, 3, 0.5], taiga: [4, 4, 0.5], tundra: [3, 0, 0.4],
  hills: [9, 9, 0.6], mountain: [8, 52, 0.9], snow: [7, 32, 0.8], ash: [5, 16, 0.7], warren: [7, 4, 1.1], badland: [4, 13, 0.6], redrock: [4, 11, 0.6], burnt: [3, 3, 0.5], steppe: [3.5, 0, 0.35], dry: [3, 2, 0.4] }, LAND0 = [2, 0, 0.3];
const hash2 = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
// smooth noise between 0 and 1: a number at each crossing of a grid, eased between
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10), a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
// broad hills, 0 to 1: swells a hundred paces and more across, with lesser ones on them, and level ground between
const hills = (x, z) => { const n = 0.58 * noise(x / 120 + 3.1, z / 120 - 7.7) + 0.29 * noise((x * 0.8 + z * 0.6) / 52 + 11, (z * 0.8 - x * 0.6) / 52) + 0.13 * noise((x * 0.6 - z * 0.8) / 23, (z * 0.6 + x * 0.8) / 23 + 5); return Math.min(1, n * n * 1.5); };
// ranges, 0 to 1: long ridges where the noise crosses its middle, sharpened, with spurs and crags on the high ground only
const ridge = (x, z) => { const a = 1 - Math.abs(2 * noise(x / 250 - 1.3, z / 250 + 4.2) - 1), b = 1 - Math.abs(2 * noise((x * 0.8 + z * 0.6) / 104 + 9, (z * 0.8 - x * 0.6) / 104 - 2) - 1), c = 1 - Math.abs(2 * noise((x * 0.6 - z * 0.8) / 43 + 1, (z * 0.6 + x * 0.8) / 43 + 8) - 1), m = a * a; return 0.6 * m + 0.28 * m * b + 0.12 * m * c; };
// small shape underfoot, about nought: knolls and hollows a few paces across
const rough = (x, z) => 0.6 * noise(x / 24 + 17, z / 24 + 3) + 0.4 * noise((x + z) / 13, (z - x) / 13 + 21) - 0.5;
const wob = (x, z, o) => 2 * noise(x / 180 + o, z / 180 - o) - 1;
// Roads level their own bed (M1): near a road, and round the meeting at a chunk's middle, the hills and ranges are pressed
// almost flat, so a road through a range runs in a pass with the heights standing either side of it. The chunks' roads
// are worked out by chunks.js, which tells this file how to ask for them (setRoadFn); how near the nearest road is, is
// kept for each chunk on a grid four paces to the square, made the first time it is asked for.
let roadFn = null; export const setRoadFn = f => { roadFn = f; };
const RC = 4, RNN = CHK / RC + 1, RG = new Map();
function roadGrid(c, r) { const key = c * 16 + r; let g = RG.get(key); if (g) return g; g = new Float32Array(RNN * RNN).fill(99); RG.set(key, g); if (!roadFn) return g;
  const X0 = -130 + (c - 5) * CHK, Z0 = -750 + (r - 5) * CHK, stamp = (px, pz, wide) => { const R = 46 + wide; if (px < X0 - R || px > X0 + CHK + R || pz < Z0 - R || pz > Z0 + CHK + R) return; const i0 = Math.max(0, Math.floor((px - R - X0) / RC)), i1 = Math.min(RNN - 1, Math.ceil((px + R - X0) / RC)), j0 = Math.max(0, Math.floor((pz - R - Z0) / RC)), j1 = Math.min(RNN - 1, Math.ceil((pz + R - Z0) / RC)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(X0 + i * RC - px, Z0 + j * RC - pz) - wide, k = j * RNN + i; if (d < g[k]) g[k] = d; } };
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const f = roadFn(c + dc, r + dr); if (!f) continue; if (f.hub) stamp(f.hub[0], f.hub[1], f.hub[2]); for (const pts of f.roads) for (let i = 0; i < pts.length; i += 2) stamp(pts[i][0], pts[i][1], 0); }
  return g; }
// how much a point is on a road's bed: 1 on it, 0 from forty paces off
const roadK = (x, z) => { const u = (x + 130) / CHK + 5, v = (z + 750) / CHK + 5, c = Math.floor(u), r = Math.floor(v); if (c < 0 || c > 10 || r < 0 || r > 10 || !roadFn) return 0; const g = roadGrid(c, r), gx = (u - c) * (RNN - 1), gz = (v - r) * (RNN - 1), i = Math.min(RNN - 2, Math.floor(gx)), j = Math.min(RNN - 2, Math.floor(gz)), fx = gx - i, fz = gz - j, k = j * RNN + i, d = (g[k] * (1 - fx) + g[k + 1] * fx) * (1 - fz) + (g[k + RNN] * (1 - fx) + g[k + RNN + 1] * fx) * fz; return ss(40, 9, d); };
// Which kinds of country a point lies between, and how much of each (M2): as mix(), but along borders that wander by up
// to seventy paces instead of running straight down the grid. Beside ground that lies level by design they do not wander.
export const blend = (x, z, out) => { mix(x, z, out); let F = 0; for (let k = 0; k < 4; k++) if (out[k].amp === 0) F += out[4 + k]; if (F < 0.999) { const a = 70 * (1 - F) * (1 - F); mix(x + a * wob(x, z, 0), z + a * wob(x, z, 31.7), out); } return out; };
const outY0 = (x, z, raw) => { blend(x, z, MX); let h = 0, a = 0, H = 0, G = 0, S = 0; for (let k = 0; k < 4; k++) { const c = MX[k], w = MX[4 + k]; if (!w) continue; h += c.h * w; a += c.amp * w; if (c.amp) { const L = LAND[c.b] || LAND0; H += L[0] * w; G += L[1] * w; S += L[2] * w; } }
  let y = h + a * roll(x, z); if (H + G + S > 0.01 && y > SEA + 0.2) { const k = raw ? 0 : roadK(x, z), up = ss(SEA + 0.2, SEA + 2.4, y); /* (nothing is added at the water's edge: the shore stays where it was, road or no road) */ y += up * ((H * hills(x, z) + G * ridge(x, z)) * (1 - 0.9 * k) + S * rough(x, z) * (1 - 0.7 * k)); } return y; };
const outY = (x, z) => outY0(x, z, false);
// how much a point belongs to the road that was built first, from the village up over the pass: there the land is as it
// was made (level, with the pass's one long climb, and hills shutting in both sides); away from it, the wide world's.
export const coreK = (x, z) => ss(150, 112, Math.abs(x)) * ss(-520, -482, z) * ss(262, 232, z);
const passY = z => TOP * ss(0, 1, (VALLEY_END - z) / (VALLEY_END - PEAK)) * ss(GATE - 104, GATE - 10, z);
export const landY = (x, z) => { if (inCity(x, z)) return cityY(x, z); const k = coreK(x, z); return k >= 1 ? passY(z) : k <= 0 ? outY(x, z) : k * passY(z) + (1 - k) * outY(x, z); };
// the land before any road has levelled its bed: what the roads themselves are laid out on
export const rawY = (x, z) => { if (inCity(x, z)) return cityY(x, z); const k = coreK(x, z); return k >= 1 ? passY(z) : k <= 0 ? outY0(x, z, true) : k * passY(z) + (1 - k) * outY0(x, z, true); };
// how steep the land is at a point (rise over run). Above STEEP it is rock that cannot be walked (the owner's word, M1).
export const STEEP = 0.9;
export const slopeAt = (x, z, e = 1.5) => Math.hypot(landY(x + e, z) - landY(x - e, z), landY(x, z + e) - landY(x, z - e)) / (2 * e);
// where the middle of the road is, for any z
export const roadX = z => { const d = NORTH - z; return (18 * Math.sin(d * 0.019) + 9 * Math.sin(d * 0.043 + 1.3)) * ss(0, 16, d) * ss(GATE + 6, GATE + 40, z); };
// ---- bridges (T022, build 75). On a bridge the hero walks on its deck, not on the ground under it: walkY is the height
// to stand at, landY stays the ground (the land and the city floor are drawn from it). [x0, x1, z0, z1, the way it runs,
// how far its deck stands above the ground at the ends, how much it humps in the middle]
export const BRIDGES = [
  [-3.1, 3.1, CITY.z1 + 1.6, CITY.z1 + 10, 'z', 0.27, 0],   // the drawbridge over the moat
  [83, 93, -530, -526, 'x', 0.12, 0.95],                     // the canal footbridge: a hump of stone
  ...[[28, 3.2], [-128, 7]].map(([wz, ww]) => [roadX(wz) - 1.5, roadX(wz) + 1.5, wz - ww / 2 - 0.7, wz + ww / 2 + 0.9, 'z', 0.39, 0]), // the plank bridges in the wilds (forest, valley)
];
export const deckLift = (b, x, z) => { const t = b[4] === 'x' ? (x - b[0]) / (b[1] - b[0]) : (z - b[2]) / (b[3] - b[2]); return b[5] * ss(0, 0.07, t) * ss(1, 0.93, t) + b[6] * Math.sin(Math.PI * Math.max(0, Math.min(1, t))); };
export const walkY = (x, z) => { const y = landY(x, z); for (const b of BRIDGES) if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) return y + deckLift(b, x, z); return y; };

// ---- the land beyond where you can walk. One shape for the whole country, so that every piece of ground is cut from the same cloth.
// where the hills at the sides begin: close in along the road north, further out round the village
export const sideStart = z => EDGE - 4 + 22 * ss(NORTH - 34, NORTH - 4, z) + 84 * ss(GATE - 66, GATE - 112, z) + 118 * ss(CITY.z1 + 14, CITY.z1 - 26, z); // far out round the city, and further still beside it, where there is country outside its west and east gates
// how high the near hills stand: low wooded banks by the village and the forest, walls of rock up the valley and the mountain
const riseAt = z => 5 + 15 * ss(FOREST_END + 20, FOREST_END - 30, z) + 10 * ss(VALLEY_END + 20, VALLEY_END - 30, z) - 4 * ss(PEAK + 10, PEAK - 20, z);
export const sideK = (x, z) => { const s = sideStart(z); return ss(s, s + 34, Math.abs(x)); };
// the far ranges that closed the view before the world was made wide (kept for reference; no longer part of the land)
export const oldRidgeY = (x, z) => (34 + 8 * Math.sin(z * 0.021 + x * 0.013) + 5 * Math.sin(z * 0.057)) * ss(104 + 70 * ss(GATE - 66, GATE - 112, z) + 100 * ss(CITY.z1 + 14, CITY.z1 - 26, z), 250 + 70 * ss(GATE - 66, GATE - 112, z) + 100 * ss(CITY.z1 + 14, CITY.z1 - 26, z), Math.abs(x)) + 46 * ss(CITY.z0 - 150, CITY.z0 - 240, z) * (0.8 + 0.2 * Math.sin(x * 0.03)) + 30 * ss(228, 330, z) * (0.75 + 0.25 * Math.sin(x * 0.027));
// height of the ground anywhere at all, walkable or not
// ways through the side hills, where a track leaves the road for the country beside it: [z, side (1 east, -1 west), half its width]
export const GAPS = [[52, 1, 7], [-20, -1, 7], [-95, -1, 7], [-160, 1, 7], [-250, 1, 7]];
const gapK = (x, z) => { let k = 1; for (const g of GAPS) if (x * g[1] > 0) k = Math.min(k, ss(g[2], g[2] + 9, Math.abs(z - g[0]))); return k; };
export const hillY = (x, z) => { const k = coreK(x, z); return landY(x, z) + (k > 0 ? k * gapK(x, z) * sideK(x, z) * (riseAt(z) + 4 * Math.sin(z * 0.11 + x * 0.05) + 3 * Math.sin(z * 0.043)) : 0); };
export const ridgeY = () => 0;
