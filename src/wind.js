// Wind in the grass and in the leaves. It is done where they are drawn (a few lines added to their shaders), so it costs
// almost nothing and every tuft and every crown moves, near or far. How hard it blows comes from the weather (sky.js).
// Also the puddles that lie on the roads after rain.
import * as THREE from 'three';

const T = { value: 0 }, K = { value: 0.4 }; // the wind's own clock, and how hard it blows (0 still air, 1 a storm)
export function windTick(dt, k) { K.value += (Math.max(0, Math.min(1, k)) - K.value) * Math.min(1, dt * 0.5); T.value += dt * (0.7 + 1.1 * K.value); }
const head = 'uniform float uWT; uniform float uWK;\n', hook = '#include <begin_vertex>';
// a tuft of grass bends from its root: the tip moves most, and leans further over the harder it blows
const GRASS = hook + `
#ifdef USE_INSTANCING
  { float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.29, bend = position.y * position.y * (0.3 + 0.9 * uWK);
    transformed.x += (sin(uWT * 1.9 + ph) * 0.4 + sin(uWT * 0.7 + ph * 0.3) * 0.45 + 0.5 * uWK) * bend; transformed.z += cos(uWT * 1.4 + ph * 1.3) * 0.35 * bend; }
#endif`;
// a crown of leaves stirs all over: each corner of it moves a little on its own beat, so the whole shape shifts and settles
const LEAF = hook + `
  { float ph = position.x * 0.9 + position.z * 0.7 + position.y * 0.5 + modelMatrix[3].x * 0.5 + modelMatrix[3].z * 0.4, amp = 0.025 + 0.085 * uWK;
    transformed.x += sin(uWT * 1.3 + ph) * amp; transformed.z += cos(uWT * 1.1 + ph * 1.3) * amp; transformed.y += sin(uWT * 1.7 + ph * 0.6) * amp * 0.35; }`;
function hang(m, code, key) { m.onBeforeCompile = sh => { sh.uniforms.uWT = T; sh.uniforms.uWK = K; sh.vertexShader = head + sh.vertexShader.replace(hook, code); }; m.customProgramCacheKey = () => key; return m; }
export const swayLeaf = m => { m.defines = { ...m.defines, SURF: 9 }; return hang(m, LEAF, 'wind-leaf'); }; // and a crown is dappled like leaves (surf.js)
export const grassMat = c => hang(new THREE.MeshLambertMaterial({ color: c }), GRASS, 'wind-grass'); // its own material each time: the seasons recolour each field's grass by itself

// ---- puddles: flat pools with ragged edges, there only while the ground is wet
export const PUDDLE = new THREE.MeshLambertMaterial({ color: '#4a6278', emissive: '#22323f', transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); PUDDLE.visible = false; PUDDLE.defines = { NO_SEE: 1 };
const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
// pools at the given spots [x, y, z, size], as one mesh
export function puddles(spots, seed = 0) {
  const pos = [];
  spots.forEach(([x, y, z, r], n) => { const N = 11, ring = []; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, rr = r * (0.55 + 0.5 * rnd(n * 13 + i, seed + 1)) * (1 + 0.25 * Math.sin(a * 2 + n)); ring.push([x + Math.cos(a) * rr * 1.35, z + Math.sin(a) * rr]); }
    for (let i = 0; i < N; i++) { const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % N]; pos.push(x, y, z, bx, y, bz, ax, y, az); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, PUDDLE); m.renderOrder = 1; return m;
}
export function wetness(w) { PUDDLE.visible = w > 0.04; PUDDLE.opacity = 0.62 * Math.min(1, w * 1.3); }
