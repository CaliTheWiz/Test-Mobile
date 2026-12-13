// The air between you and what you see, and the colour of the light. Every material in the game is drawn through these
// two pieces of shader, so it costs nothing extra to draw:
//  - Haze: far things fade into the colour of the sky, as they do outdoors. It thickens with distance, thins with height
//    (so hilltops and the castle stand out above a hazy valley), glows warm towards the sun, and never quite swallows the
//    far hills on a clear day. Mist, rain and snow thicken it until it does.
//  - Grade: after the light is worked out, colours are warmed in the highlights, cooled a touch in the shade, and given a
//    little more colour, so the whole picture sits in one palette.
// sky.js sets the numbers every frame. Must be imported before anything is drawn.
import * as THREE from 'three';

// Shared by reference with every material (plain objects survive three's uniform cloning, so one write reaches them all).
export const AIR = {
  sunDir: { x: 0, y: 1, z: 0 }, // which way the sun (or moon) is
  sunCol: { x: 0, y: 0, z: 0 }, // the glow the haze takes on looking towards it
  shape: { x: 0, y: 60, z: 0.9 }, // x: the height where the haze is thickest; y: how fast it thins going up; z: the most it ever hides on a clear day
  start: { x: 20, y: 0, z: 0 }, // x: how far off the haze begins
  grade: { x: 1, y: 0.1, z: 0 },
  lamps: 0, // how much far lights (lit windows) show through the dark: 0 by day, up to 1 on a clear night // x: warmth of the grade (0 = none); y: how much more colour (0 = as is). Unset, both are 0: no change.
};
const U = { fogSunDir: AIR.sunDir, fogSunCol: AIR.sunCol, fogShape: AIR.shape, fogStart: AIR.start, gradeP: AIR.grade };

const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogW;\n#endif\n';
// where the point is in the world: the view matrix is a turn and a shift, so undo them without a full inverse
C.fog_vertex = '#ifdef USE_FOG\n vFogW = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);\n#endif\n';
C.fog_pars_fragment = `#ifdef USE_FOG
 uniform vec3 fogColor; uniform float fogDensity; uniform vec3 fogSunDir; uniform vec3 fogSunCol; uniform vec3 fogShape; uniform vec3 fogStart;
 varying vec3 vFogW;
#endif
`;
C.fog_fragment = `#ifdef USE_FOG
 { vec3 r = vFogW - cameraPosition; float d = length(r);
   float hy = mix(cameraPosition.y, vFogW.y, 0.7) - fogShape.x; // the height the line of sight mostly passes through
   float od = fogDensity * max(d - fogStart.x, 0.0) * exp(-max(hy, 0.0) / fogShape.y);
   float fogFactor = min(fogShape.z, 1.0 - exp(-od));
   float s = max(dot(r / max(d, 0.001), fogSunDir), 0.0);
   vec3 fc = fogColor + fogSunCol * (s * s * s * s * s * s * 0.8 + s * s * 0.12);
   gl_FragColor.rgb = mix(gl_FragColor.rgb, fc, fogFactor); }
#endif
`;
// the grade: a split tone (warm light, slightly cool shade) and a touch more colour, after the filmic curve
C.tonemapping_pars_fragment = C.tonemapping_pars_fragment + '\nuniform vec3 gradeP;\n';
C.tonemapping_fragment = `#if defined( TONE_MAPPING )
 gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
 { vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
   c = max(mix(vec3(l), c, 1.0 + gradeP.y), 0.0);
   float hi = smoothstep(0.05, 0.75, l);
   c *= mix(vec3(1.0) + vec3(-0.03, 0.0, 0.05) * gradeP.x, vec3(1.0) + vec3(0.08, 0.02, -0.08) * gradeP.x, hi);
   gl_FragColor.rgb = c; }
#endif
`;
// give every built-in material the new numbers
for (const k in THREE.ShaderLib) Object.assign(THREE.ShaderLib[k].uniforms, Object.fromEntries(Object.entries(U).map(([n, v]) => [n, { value: v }])));
