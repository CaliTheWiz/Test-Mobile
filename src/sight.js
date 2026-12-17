// Nothing stands between the camera and the hero. Whatever scenery would (a tree's crown, a roof, a wall, a rock face) is cut
// away where it is drawn, in a tunnel along the line of sight: narrow at the hero, widening towards the camera, with a soft
// edge a tenth of its width deep (T019, build 76: it was two fifths, and read as a ragged, dotted hole). The camera itself never moves for it, so the view never jumps.
// Left whole: anything at or below the hero's waist (so floors, roads, water, fences and boxes stay), and anything whose
// material is marked NO_SEE (the ground, the hero, people, beasts, livestock). A new kind of living thing must be marked too,
// and marked again on any copy made with clone(), which drops the mark.
// Must be imported before anything is drawn.
import * as THREE from 'three';

// Shared by reference with every material (plain objects survive three's uniform cloning, so one write reaches them all).
const SEE = { x: 0, y: 0, z: -1, w: 0 }, UP = { x: 0, y: 1, z: 0, w: 0 }; // SEE: the hero as the camera sees him, and how wide the tunnel is (0 = off). UP: which way is up as the camera sees it, and how far above the camera the cut begins
const L = THREE.ShaderLib.lambert; L.uniforms.uSee = { value: SEE }; L.uniforms.uSeeUp = { value: UP };
L.fragmentShader = L.fragmentShader.replace('void main() {', `uniform vec4 uSee; uniform vec4 uSeeUp;
void main() {
#ifndef NO_SEE
  if (uSee.w > 0.0) { vec3 sf = -vViewPosition;
    if (dot(uSeeUp.xyz, sf) > uSeeUp.w) { float sh = dot(uSee.xyz, uSee.xyz), st = dot(sf, uSee.xyz) / sh;
      if (st > 0.0 && st < 1.0) { float sd = (1.0 - st) * sqrt(sh), sr = sd < 0.5 ? 0.0 : min(uSee.w, 0.9 * sd + 0.05);
        if (sr > 0.0) { float sn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (length(sf - st * uSee.xyz) < sr * (0.9 + 0.1 * sn)) discard; } } } }
#endif`);
if (!L.fragmentShader.includes('uSeeUp')) console.warn('sight: the shader has changed shape; things may hide the hero');

const v = new THREE.Vector3();
// Call once the camera is placed. (x, y, z) is the hero's chest; nothing at or below `floor` is cut.
export function sight(camera, x, y, z, floor, r = 2.7) { // (r: how wide the cut is; 1.7 until build 78, when the owner asked for more: T029)
  camera.updateMatrixWorld(); const e = camera.matrixWorldInverse.elements; v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
  SEE.x = v.x; SEE.y = v.y; SEE.z = v.z; SEE.w = r; UP.x = e[4]; UP.y = e[5]; UP.z = e[6]; UP.w = floor - camera.position.y;
}
export function sightOff() { SEE.w = 0; }
