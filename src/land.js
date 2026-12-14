// The lie of the land north of the village: how high the ground is, and where the road runs. No imports: everything uses this.
// North is towards smaller z. The road leaves the village's north gate (z = 84), crosses the forest and the valley,
// climbs the mountain and ends before the castle gate.
export const NORTH = 84, FOREST_END = -60, VALLEY_END = -190, PEAK = -320, GATE = -372, TOP = 22, EDGE = 56;
export const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// height of the walkable ground: level through forest and valley, then one long climb
// height of the walkable ground: level through forest and valley, one long climb to the gate at the top of the pass,
// and beyond the gate a way down again to the city, which lies level in its own bowl
export const CITY = { x0: -122, x1: 122, z0: -748, z1: -488 }; // the city's outer wall
export const landY = (x, z) => TOP * ss(0, 1, (VALLEY_END - z) / (VALLEY_END - PEAK)) * ss(GATE - 104, GATE - 10, z);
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
