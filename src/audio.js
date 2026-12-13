// Procedural WebAudio: sound effects and a slow ambient score. No audio files.
let ctx = null, master, sfxG, musG, noiseBuf, started = false, musicTimer = null, S = null, tension = 0;
export function initAudio(settings) { S = settings; }
export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => { }); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    sfxG = ctx.createGain(); sfxG.connect(master);
    musG = ctx.createGain(); musG.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyVolume(); startMusic();
  } catch (e) { ctx = null; }
}
export function applyVolume() {
  if (!ctx) return;
  master.gain.value = S.master; sfxG.gain.value = S.sfx; musG.gain.value = S.music * 0.5;
}
export function suspendAudio(on) { if (ctx) { on ? ctx.suspend().catch(() => { }) : ctx.resume().catch(() => { }); } }
export function setTension(t) { tension = t; }
function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function noise(dur, f0, f1, peak, type = 'bandpass', q = 1, dest = sfxG, delay = 0) {
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain(); env(g, t, 0.01, dur, peak); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(type, f0, f1, dur, peak, dest = sfxG, delay = 0, attack = 0.005) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain(); env(g, t, attack, dur, peak); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + attack + 0.05);
}
// The weather's own sound: rain as a hiss of noise, wind as a low moan under it. Both run all the time at the loudness asked.
let rainG = null, windG = null;
export function weatherSound(rain, wind) {
  if (!ctx) return;
  if (!rainG) { const mk = (type, freq, q) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfxG); s.start(); return g; }; rainG = mk('highpass', 2600, 0.4); windG = mk('bandpass', 320, 0.7); }
  rainG.gain.setTargetAtTime(0.16 * rain, ctx.currentTime, 0.6); windG.gain.setTargetAtTime(0.12 * wind, ctx.currentTime, 1.2);
}
const FX = {
  thunder: () => { noise(2.6, 220, 40, 0.9, 'lowpass', 0.6); noise(0.5, 900, 120, 0.5, 'lowpass', 0.5); tone('sine', 70, 30, 1.8, 0.5); },
  swing: () => noise(0.18, 500, 2600, 0.35, 'bandpass', 1.2),
  heavy: () => { noise(0.3, 300, 1800, 0.45, 'bandpass', 1); tone('sine', 120, 60, 0.25, 0.3); },
  hit: () => { noise(0.09, 2200, 500, 0.5, 'bandpass', 0.8); tone('square', 190, 70, 0.1, 0.22); },
  crit: () => { noise(0.14, 3000, 600, 0.6, 'bandpass', 0.8); tone('square', 260, 60, 0.16, 0.3); tone('triangle', 1200, 900, 0.25, 0.12); },
  hurt: () => { tone('sawtooth', 170, 70, 0.22, 0.35); noise(0.12, 900, 300, 0.4, 'lowpass'); },
  block: () => { tone('triangle', 520, 300, 0.12, 0.3); noise(0.08, 3500, 1500, 0.35, 'highpass'); },
  parry: () => { tone('triangle', 1400, 1900, 0.35, 0.35); tone('sine', 2100, 2800, 0.4, 0.2); noise(0.06, 5000, 3000, 0.4, 'highpass'); },
  dash: () => noise(0.22, 1800, 400, 0.28, 'bandpass', 0.7),
  jump: () => tone('sine', 220, 420, 0.14, 0.2),
  land: () => { tone('sine', 110, 50, 0.14, 0.35); noise(0.08, 600, 200, 0.3, 'lowpass'); },
  bow: () => { tone('triangle', 330, 180, 0.12, 0.3); noise(0.14, 3000, 5000, 0.2, 'highpass'); },
  arrowHit: () => { noise(0.05, 2500, 800, 0.45); tone('square', 300, 120, 0.06, 0.18); },
  cast: () => { tone('sine', 500, 1100, 0.2, 0.2); noise(0.25, 1500, 4000, 0.15, 'bandpass', 3); },
  fire: () => { noise(0.4, 900, 200, 0.5, 'lowpass'); tone('sine', 90, 40, 0.35, 0.4); },
  frost: () => { noise(0.5, 6000, 2500, 0.3, 'highpass'); tone('sine', 1800, 700, 0.5, 0.15); },
  blink: () => { tone('sine', 300, 1600, 0.16, 0.25); tone('sine', 1600, 400, 0.2, 0.18, sfxG, 0.12); },
  boom: () => { noise(0.7, 500, 60, 0.9, 'lowpass'); tone('sine', 80, 28, 0.6, 0.7); },
  slam: () => { noise(0.45, 700, 80, 0.8, 'lowpass'); tone('sine', 100, 34, 0.45, 0.6); },
  roar: () => { tone('sawtooth', 90, 55, 1.1, 0.4, sfxG, 0, 0.1); tone('sawtooth', 136, 80, 1.0, 0.25, sfxG, 0, 0.15); noise(1.0, 400, 150, 0.35, 'lowpass'); },
  warn: () => tone('sine', 660, 640, 0.18, 0.12),
  grunt: () => { tone('sawtooth', 120, 70, 0.32, 0.16, sfxG, 0, 0.05); noise(0.28, 500, 180, 0.14, 'lowpass'); }, // an effort sound as a foe commits to a blow
  flask: () => { tone('sine', 400, 800, 0.4, 0.2, sfxG, 0, 0.05); tone('sine', 600, 1200, 0.4, 0.14, sfxG, 0.12, 0.05); },
  ui: () => tone('triangle', 700, 520, 0.06, 0.14),
  uiBack: () => tone('triangle', 420, 300, 0.07, 0.12),
  level: () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.35, 0.22, sfxG, i * 0.09)),
  rest: () => [196, 294, 392, 494].forEach((f, i) => tone('sine', f, f, 1.2, 0.16, sfxG, i * 0.15, 0.2)),
  death: () => { tone('sine', 220, 55, 2.2, 0.4, sfxG, 0, 0.1); tone('sine', 165, 41, 2.2, 0.3, sfxG, 0.1, 0.1); },
  victory: () => [262, 330, 392, 523, 659].forEach((f, i) => tone('triangle', f, f, 1.6, 0.2, sfxG, i * 0.14, 0.05)),
  pickup: () => { tone('sine', 880, 1320, 0.2, 0.2); tone('sine', 1320, 1760, 0.3, 0.14, sfxG, 0.1); },
  die: () => { noise(0.4, 800, 150, 0.4, 'lowpass'); tone('sawtooth', 140, 50, 0.4, 0.2); },
  nostam: () => tone('square', 150, 120, 0.08, 0.1),
  step: () => noise(0.05, 300, 150, 0.1, 'lowpass'),
  fog: () => noise(0.9, 300, 1200, 0.3, 'bandpass', 2),
};
const last = {};
export function sfx(name) {
  if (!ctx || ctx.state !== 'running' || !FX[name]) return;
  const now = ctx.currentTime; if (last[name] && now - last[name] < 0.03) return; last[name] = now;
  try { FX[name](); } catch (e) { }
}
// Ambient score: a D-minor drone with slow bell notes; a low pulse joins in when tension rises.
function startMusic() {
  if (started) return; started = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.connect(musG);
  for (const [f, v] of [[73.4, 0.22], [110, 0.12], [146.8, 0.08], [147.6, 0.06]]) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = v;
    const l = ctx.createOscillator(); l.frequency.value = 0.05 + Math.random() * 0.1; const lg = ctx.createGain(); lg.gain.value = v * 0.5; l.connect(lg); lg.connect(g.gain); l.start();
    o.connect(g); g.connect(lp); o.start();
  }
  const wind = ctx.createBufferSource(); wind.buffer = noiseBuf; wind.loop = true; const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 400; wf.Q.value = 0.6;
  const wg = ctx.createGain(); wg.gain.value = 0.05; const wl = ctx.createOscillator(); wl.frequency.value = 0.07; const wlg = ctx.createGain(); wlg.gain.value = 250; wl.connect(wlg); wlg.connect(wf.frequency); wl.start();
  wind.connect(wf); wf.connect(wg); wg.connect(musG); wind.start();
  const scale = [293.7, 349.2, 440, 523.3, 587.3, 466.2, 392];
  let beat = 0;
  musicTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    beat++;
    if (tension > 0.5) {
      tone('sine', 62, 40, 0.3, 0.55, musG);
      if (beat % 2 === 0) tone('sawtooth', beat % 8 < 4 ? 146.8 : 138.6, 73, 0.4, 0.12, musG, 0, 0.02);
      if (beat % 4 === 3) noise(0.12, 5000, 3000, 0.08, 'highpass', 1, musG);
    } else if (beat % 6 === 0 || (beat % 6 === 3 && Math.random() < 0.5)) {
      const f = scale[Math.floor(Math.random() * scale.length)];
      tone('sine', f, f, 3.2, 0.1, musG, 0, 0.4); tone('sine', f * 2, f * 2, 2.2, 0.03, musG, 0, 0.3);
    }
  }, 480);
}
export function vibrate(ms) { try { if (S && S.vibrate && navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }
