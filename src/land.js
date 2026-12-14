// The lie of the land north of the village: how high the ground is, and where the road runs. No imports: everything uses this.
// North is towards smaller z. The road leaves the village's north gate (z = 84), crosses the forest and the valley,
// climbs the mountain and ends before the castle gate.
export const NORTH = 84, FOREST_END = -60, VALLEY_END = -190, PEAK = -320, GATE = -372, TOP = 22, EDGE = 56;
export const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// height of the walkable ground: level through forest and valley, then one long climb
// height of the walkable ground: level through forest and valley, one long climb to the gate at the top of the pass,
// and beyond the gate a way down again to the city, which lies level in its own bowl
export const CITY = { x0: -122, x1: 122, z0: -748, z1: -488 }; // the city's outer wall
// ---- the lie of the city. It is built on a hill in steps: the lower town at the gate, the market above it, the temple
// ward above that, the citadel on top; and one quarter sunk below the lower town, along a canal. Each step is level, and the
// ways between them are ramps and stairs. The ground is laid out in squares two paces across; every edge below is on that grid.
// Terraces: [x0, x1, z0, z1, height]; a later one lies over an earlier one.
export const TERRACES = [
  [-122, 122, -748, -488, 0],                                              // the lower town
  [54, 122, -556, -496, -5], [84, 92, -556, -496, -6.2], [84, 92, -530, -526, -5], // the canal quarter, its channel, and the footbridge over it
  [-122, 122, -644, -574, 7],                                              // the market terrace
  [-122, 122, -748, -644, 14],                                             // the temple ward and the upper wards
  [-62, 62, -748, -700, 22], [-68, -62, -748, -740, 22],                   // the citadel, and the landing at the head of its back stair
];
// Ways up and down: [x0, x1, z0, z1, axis, from, height there, to, height there, stair?]. They lie over the terraces.
export const RAMPS = [
  [-120, -112, -574, -546, 'z', -546, 0, -574, 7, 0],    // the cart road up the west wall to the market
  [-6, 6, -574, -560, 'z', -560, 0, -574, 7, 1],         // the great stair from the lower town to the market (gated at the top)
  [60, 66, -574, -562, 'z', -562, 0, -574, 7, 1],        // a side stair to the market (gated at the top)
  [46, 54, -534, -526, 'x', 46, 0, 54, -5, 1],           // down into the canal quarter
  [100, 106, -574, -556, 'z', -556, -5, -574, 7, 1],     // from the canal quarter up to the market
  [110, 116, -646, -556, 'z', -556, -5, -646, 14, 0],    // the old vault: a cut that climbs from the canal quarter, under the market, to the temple ward
  [94, 102, -644, -628, 'z', -628, 7, -644, 14, 1],      // from the market up to the temple ward, at the east end
  [-6, 6, -644, -630, 'z', -630, 7, -644, 14, 1],        // the middle stair from the market to the temple ward (gated at the top)
  [-6, 6, -700, -686, 'z', -686, 14, -700, 22, 1],       // the stair to the citadel's great gate (gated at the top)
  [-68, -62, -740, -718, 'z', -718, 14, -740, 22, 1],    // the citadel's back stair
];
const CG = 2, CX = CITY.x0, CZ = CITY.z0, CNX = (CITY.x1 - CITY.x0) / CG, CNZ = (CITY.z1 - CITY.z0) / CG, CH = new Float32Array(CNX * CNZ), CR = new Int8Array(CNX * CNZ).fill(-1);
for (const [x0, x1, z0, z1, h] of TERRACES) for (let j = (z0 - CZ) / CG; j < (z1 - CZ) / CG; j++) for (let i = (x0 - CX) / CG; i < (x1 - CX) / CG; i++) CH[j * CNX + i] = h;
RAMPS.forEach(([x0, x1, z0, z1], r) => { for (let j = (z0 - CZ) / CG; j < (z1 - CZ) / CG; j++) for (let i = (x0 - CX) / CG; i < (x1 - CX) / CG; i++) CR[j * CNX + i] = r; });
export const CITY_GRID = { size: CG, nx: CNX, nz: CNZ, ramp: (i, j) => CR[j * CNX + i] };
// the height of square (i, j) of the city at the point (x, z): level, or along its ramp
export const cellY = (i, j, x, z) => { const r = CR[j * CNX + i]; if (r < 0) return CH[j * CNX + i]; const R = RAMPS[r], t = Math.max(0, Math.min(1, ((R[4] === 'x' ? x : z) - R[5]) / (R[7] - R[5]))); return R[6] + t * (R[8] - R[6]); };
const cityY = (x, z) => cellY(Math.min(CNX - 1, Math.floor((x - CX) / CG)), Math.min(CNZ - 1, Math.floor((z - CZ) / CG)), x, z);
export const inCity = (x, z) => x >= CITY.x0 && x < CITY.x1 && z >= CITY.z0 && z < CITY.z1;
export const landY = (x, z) => inCity(x, z) ? cityY(x, z) : TOP * ss(0, 1, (VALLEY_END - z) / (VALLEY_END - PEAK)) * ss(GATE - 104, GATE - 10, z);
// where the middle of the road is, for any z
export const roadX = z => { const d = NORTH - z; return (18 * Math.sin(d * 0.019) + 9 * Math.sin(d * 0.043 + 1.3)) * ss(0, 16, d) * ss(GATE + 6, GATE + 40, z); };

// ---- the land beyond where you can walk. One shape for the whole country, so that every piece of ground is cut from the same cloth.
// where the hills at the sides begin: close in along the road north, further out round the village
export const sideStart = z => EDGE - 4 + 22 * ss(NORTH - 34, NORTH - 4, z) + 84 * ss(GATE - 66, GATE - 112, z); // and far out round the city
// how high the near hills stand: low wooded banks by the village and the forest, walls of rock up the valley and the mountain
const riseAt = z => 5 + 15 * ss(FOREST_END + 20, FOREST_END - 30, z) + 10 * ss(VALLEY_END + 20, VALLEY_END - 30, z) - 4 * ss(PEAK + 10, PEAK - 20, z);
export const sideK = (x, z) => { const s = sideStart(z); return ss(s, s + 34, Math.abs(x)); };
// the far ranges that close the view: both sides, behind the castle, and far down the south road
export const ridgeY = (x, z) => (34 + 8 * Math.sin(z * 0.021 + x * 0.013) + 5 * Math.sin(z * 0.057)) * ss(104 + 70 * ss(GATE - 66, GATE - 112, z), 250 + 70 * ss(GATE - 66, GATE - 112, z), Math.abs(x)) + 46 * ss(CITY.z0 - 22, CITY.z0 - 100, z) * (0.8 + 0.2 * Math.sin(x * 0.03)) + 30 * ss(228, 330, z) * (0.75 + 0.25 * Math.sin(x * 0.027));
// height of the ground anywhere at all, walkable or not
export const hillY = (x, z) => landY(x, z) + sideK(x, z) * (riseAt(z) + 4 * Math.sin(z * 0.11 + x * 0.05) + 3 * Math.sin(z * 0.043)) + ridgeY(x, z);
