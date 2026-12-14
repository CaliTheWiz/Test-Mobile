// What things are made of. A surface is still one colour to the game, but where it is drawn it is given the look of its
// stuff: courses of stone with mortar between, stained plaster, the grain of wood, rows of roof tiles, combed thatch, trodden
// earth, mottled grass, cobbles. It is all worked out from where the surface is in the world, so nothing needs unwrapping,
// pieces that meet agree, and it costs no pictures. It fades out with distance, where it would only shimmer.
// A material asks for it with defines.SURF = one of the numbers below (town.js does so by colour).
// Must be imported before anything is drawn, like sight.js.
import * as THREE from 'three';
export const SURF = { stone: 1, plaster: 2, wood: 3, tile: 4, thatch: 5, earth: 6, grass: 7, cobble: 8, leaf: 9, rock: 10 };

const L = THREE.ShaderLib.lambert;
L.vertexShader = L.vertexShader.replace('void main() {', `#ifdef SURF
varying vec3 vWPos; varying vec3 vWNor;
#endif
void main() {`).replace('#include <project_vertex>', `#include <project_vertex>
#ifdef SURF
  { vec4 sw = vec4(transformed, 1.0); vec3 sn = objectNormal;
  #ifdef USE_INSTANCING
    sw = instanceMatrix * sw; sn = mat3(instanceMatrix) * sn;
  #endif
    vWPos = (modelMatrix * sw).xyz; vWNor = mat3(modelMatrix) * sn; }
#endif`);
L.fragmentShader = L.fragmentShader.replace('void main() {', `#ifdef SURF
varying vec3 vWPos; varying vec3 vWNor;
float sH(vec2 p) { p = mod(p, 289.0); p = fract(p * vec2(0.1031, 0.1030) + 0.37); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float sN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sH(i), sH(i + vec2(1.0, 0.0)), f.x), mix(sH(i + vec2(0.0, 1.0)), sH(i + vec2(1.0, 1.0)), f.x), f.y); }
vec3 surf() {
  vec3 p = vWPos, sn = normalize(vWNor), n = abs(sn); bool flat_ = n.y > 0.75;
  vec2 uv = flat_ ? p.xz : vec2(n.x > n.z ? p.z : p.x, p.y);
#if SURF == 1
  float h = 0.42, row = floor(uv.y / h), u = uv.x / 0.82 + 0.5 * mod(row, 2.0) + 0.35 * sH(vec2(row, 7.0)); vec2 c = vec2(floor(u), row), f = vec2(fract(u), fract(uv.y / h));
  float d = min(min(f.x, 1.0 - f.x) * 0.82, min(f.y, 1.0 - f.y) * h), t = sH(c);
  float s = mix(0.58, 0.84 + 0.3 * t, smoothstep(0.0, 0.04, d)) * (0.92 + 0.16 * sN(uv * 7.0)) * (t > 0.9 ? 0.86 : 1.0) * (flat_ ? 1.0 : 0.9 + 0.14 * sN(vec2(uv.x * 0.6, uv.y * 0.15)));
  return s * vec3(1.0 + 0.07 * (t - 0.5), 1.0, 1.0 - 0.08 * (t - 0.5));
#elif SURF == 2
  float s = 0.88 + 0.16 * sN(uv * 1.3) + 0.06 * sN(uv * 9.0) - (flat_ ? 0.0 : 0.16 * sN(vec2(uv.x * 3.2, uv.y * 0.3)));
  float low = flat_ ? 0.0 : (1.0 - smoothstep(0.1, 1.3, p.y + 0.5 * sN(vec2(uv.x * 2.4, 3.0)))) * step(p.y, 2.0); // rain-splashed and green at the foot of a wall
  float crack = flat_ ? 1.0 : mix(0.8, 1.0, smoothstep(0.0, 0.02, abs(sN(uv * vec2(1.1, 0.9) + 5.0) - 0.5) + 0.02 * step(sN(uv * 0.4), 0.55)));
  return s * crack * mix(vec3(1.0), vec3(0.78, 0.8, 0.66), low * 0.75);
#elif SURF == 3
  vec2 g = flat_ ? vec2(p.x * 1.1, p.z * 15.0) : vec2(uv.x * 15.0, uv.y * 1.1); float s = 0.8 + 0.32 * sN(g) + 0.07 * sN(g * vec2(3.0, 0.4));
  if (flat_) { float q = fract(p.z / 0.34); s *= mix(0.6, 1.0, smoothstep(0.0, 0.07, min(q, 1.0 - q))) * (0.9 + 0.18 * sH(vec2(floor(p.z / 0.34), 3.0))); }
  return vec3(s);
#elif SURF == 4
  float h = 0.3, v = p.y / h * (flat_ ? 1.8 : 1.0), u0 = n.x > n.z ? p.z : p.x;
  float row = floor(v), u = u0 / 0.36 + 0.5 * mod(row, 2.0); vec2 f = vec2(fract(u), fract(v)); float t = sH(vec2(floor(u), row));
  float e = smoothstep(0.0, 0.1, min(f.x, 1.0 - f.x)), s = mix(0.64, 1.0, e) * mix(1.1, 0.66, smoothstep(0.62, 1.0, f.y)) * (0.84 + 0.3 * t);
  return s * mix(vec3(1.0), vec3(0.8, 0.95, 0.72), 0.55 * smoothstep(0.6, 0.8, sN(vec2(u0, p.y) * 0.7))); // lichen in patches
#elif SURF == 5
  float al = n.x > n.z ? p.z : p.x, v = p.y / 0.42 + 0.6 * sN(vec2(al * 1.7, 2.0)), fr = fract(v);
  float s = (0.74 + 0.36 * sN(vec2(al * 30.0, p.y * 1.6)) + 0.1 * sN(vec2(al * 7.0, p.y * 0.6))) * mix(0.66, 1.08, smoothstep(0.0, 0.6, fr));
  return s * vec3(1.0, 0.98, 0.9 + 0.1 * sN(vec2(al, p.y) * 0.9));
#elif SURF == 6
  float peb = step(0.92, sH(floor(p.xz * 4.0))) * smoothstep(0.42, 0.2, length(fract(p.xz * 4.0) - 0.5));
  float s = 0.84 + 0.2 * sN(p.xz * 0.8) + 0.12 * sN(p.xz * 6.0) + 0.2 * peb - 0.1 * smoothstep(0.55, 0.75, sN(vec2(p.x * 2.2, p.z * 0.25)));
  return s * mix(vec3(1.0), vec3(0.86, 0.98, 0.74), 0.5 * smoothstep(0.62, 0.8, sN(p.xz * 0.45 + 9.0))); // grass creeping in
#elif SURF == 7
  float a = sN(p.xz * 0.21), b = sN(p.xz * 1.7), c = sN(p.xz * vec2(19.0, 7.0)) * sN(p.xz * vec2(6.0, 21.0));
  float s = (0.76 + 0.22 * a + 0.14 * b + 0.22 * c) * (1.0 - 0.16 * smoothstep(0.6, 0.68, sN(p.xz * 0.55 + 3.0)));
  vec3 t = mix(vec3(1.0), vec3(1.16, 1.03, 0.66), 0.8 * smoothstep(0.52, 0.8, sN(p.xz * 0.09 + 7.0))); // drier, yellower stretches
  vec2 fc = floor(p.xz * 7.0); float fl = step(0.975, sH(fc)) * smoothstep(0.5, 0.75, sN(p.xz * 0.16 + 21.0)) * smoothstep(0.3, 0.12, length(fract(p.xz * 7.0) - 0.5)); // small flowers, in drifts
  return s * t + fl * (sH(fc + 3.0) > 0.5 ? vec3(1.5, 1.4, 1.5) : vec3(1.7, 1.3, 0.3));
#elif SURF == 9
  float l = sN(p.xy * 3.4 + p.z * 1.3), m = sN(p.zy * 3.1 - p.x * 1.1), sp = smoothstep(0.3, 0.7, 0.5 * (l + m));
  return mix(0.7, 1.14, sp) * (0.9 + 0.2 * sN(p.xz * 8.0 + p.y * 5.0)) * mix(0.84, 1.1, 0.5 + 0.5 * sn.y) * vec3(1.0 + 0.1 * (l - 0.5), 1.0, 1.0 - 0.2 * (m - 0.5));
#elif SURF == 10
  float s = (0.78 + 0.26 * sN(uv * 1.5) + 0.12 * sN(uv * 6.5)) * mix(0.58, 1.0, smoothstep(0.0, 0.03, abs(sN(uv * 1.9 + 11.0) - 0.5)));
  return s * mix(vec3(1.0), vec3(0.7, 0.92, 0.5), (flat_ ? 0.75 : 0.2) * smoothstep(0.45, 0.7, sN(p.xz * 1.1 + p.y))); // moss, most on top
#else
  vec2 q = uv / 0.46, c = floor(q), j = vec2(sH(c), sH(c + 19.0)) - 0.5; vec2 e = abs(fract(q) - 0.5 - j * 0.16); float d = 0.62 * max(e.x, e.y) + 0.5 * length(e), t = sH(c + 5.0);
  return vec3(mix(0.56, 0.84 + 0.3 * t, smoothstep(0.5, 0.42, d)) * (0.86 + 0.2 * sN(uv * 0.35)) * (0.94 + 0.1 * sN(uv * 5.0)));
#endif
}
#endif
void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
#ifdef SURF
  diffuseColor.rgb *= mix(vec3(1.0), surf(), 1.0 - smoothstep(45.0, 120.0, length(vViewPosition)));
#endif`);
if (!L.fragmentShader.includes('surf()') || !L.vertexShader.includes('vWPos = ')) console.warn('surf: the shader has changed shape; surfaces will be plain');

// a copy of a material is of the same stuff (three's own copy leaves the marks behind)
const copy = THREE.MeshLambertMaterial.prototype.copy;
THREE.MeshLambertMaterial.prototype.copy = function (s) { copy.call(this, s); if (s.defines) this.defines = { ...s.defines }; return this; };
