// The lie of the land north of the village: how high the ground is, and where the road runs. No imports: everything uses this.
// North is towards smaller z. The road leaves the village's north gate (z = 84), crosses the forest and the valley,
// climbs the mountain and ends before the castle gate.
export const NORTH = 84, FOREST_END = -60, VALLEY_END = -190, PEAK = -320, GATE = -372, TOP = 22, EDGE = 56;
export const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// height of the walkable ground: level through forest and valley, then one long climb
export const landY = (x, z) => TOP * ss(0, 1, (VALLEY_END - z) / (VALLEY_END - PEAK));
// where the middle of the road is, for any z
export const roadX = z => { const d = NORTH - z; return (18 * Math.sin(d * 0.019) + 9 * Math.sin(d * 0.043 + 1.3)) * ss(0, 16, d) * ss(GATE + 6, GATE + 40, z); };
