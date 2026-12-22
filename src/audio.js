// Весь звук синтезируется: керамика, треск свечи, тихая музыкальная шкатулка.
let C, master, fx, mus, on = { sound: true, music: true };
const R = Math.random;
export function initAudio(o) {
  on = o; if (C) { if (C.state === 'suspended') C.resume(); return; }
  try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = C.createDynamicsCompressor(); master.connect(C.destination); fx = C.createGain(); mus = C.createGain(); fx.connect(master);
  // мягкая комната
  const rv = C.createConvolver(), len = C.sampleRate * 1.8, b = C.createBuffer(2, len, C.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < len; i++) { l += ((R() * 2 - 1) - l) * 0.35; d[i] = l * Math.pow(1 - i / len, 3.2); } } rv.buffer = b;
  const w = C.createGain(); w.gain.value = 0.35; fx.connect(w); mus.connect(w); w.connect(rv); rv.connect(master); mus.connect(master); setAudio(o); loop(); crackle();
}
export function setAudio(o) { on = o; if (!C) return; fx.gain.setTargetAtTime(o.sound ? 0.9 : 0, C.currentTime, 0.05); mus.gain.setTargetAtTime(o.music ? 0.5 : 0, C.currentTime, 0.4); }
export const pauseAudio = p => { if (C) p ? C.suspend() : C.resume(); };
const tone = (f, t, d, v, type = 'sine', out = fx, a = 0.002) => { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02); };
let nb; const noise = (t, d, v, f, q = 1, type = 'bandpass', out = fx) => { if (!nb) { nb = C.createBuffer(1, C.sampleRate, C.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = R() * 2 - 1; } const s = C.createBufferSource(), g = C.createGain(), b = C.createBiquadFilter(); s.buffer = nb; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, R() * 0.6, d + 0.05); };
let last = 0;
export function clink(v = 0.5, size = 1) { if (!C || !on.sound || C.currentTime - last < 0.022) return; last = C.currentTime; const t = last, f = (900 + R() * 900) / (0.6 + size); for (const [k, a, d] of [[1, 1, 0.16], [2.32, 0.6, 0.11], [4.1, 0.35, 0.07], [6.2, 0.2, 0.04]]) tone(f * k * (0.98 + R() * 0.04), t, d * (0.6 + size), 0.10 * v * a); noise(t, 0.02, 0.14 * v, 3200, 0.8); }
export function crash() { if (!C || !on.sound) return; const t = C.currentTime; noise(t, 0.35, 0.7, 2600, 0.5); noise(t, 0.12, 0.8, 300, 0.7, 'lowpass'); for (let i = 0; i < 26; i++) { const s = t + Math.pow(R(), 2.2) * 0.75, f = 700 + R() * 3200, v = 0.10 * (1 - (s - t)); tone(f, s, 0.08 + R() * 0.2, v); tone(f * 2.4, s, 0.06 + R() * 0.1, v * 0.5); } }
export function snap() { if (!C || !on.sound) return; const t = C.currentTime; noise(t, 0.03, 0.4, 1500, 1.2); tone(320, t, 0.09, 0.22, 'triangle'); tone(660, t + 0.03, 0.4, 0.11); tone(990, t + 0.05, 0.5, 0.06); }
export function pick() { if (!C || !on.sound) return; const t = C.currentTime; noise(t, 0.05, 0.08, 2400, 0.8); tone(1200 + R() * 300, t, 0.07, 0.035); }
export function tap() { if (!C || !on.sound) return; const t = C.currentTime; tone(420, t, 0.07, 0.09, 'triangle'); noise(t, 0.015, 0.08, 1800); }
export function nope() { if (!C || !on.sound) return; const t = C.currentTime; tone(220, t, 0.12, 0.10, 'triangle'); tone(185, t + 0.09, 0.16, 0.09, 'triangle'); }
export function shutter() { if (!C || !on.sound) return; const t = C.currentTime; noise(t, 0.03, 0.35, 3000); noise(t + 0.07, 0.04, 0.25, 2200); }
export function win() { if (!C || !on.sound) return; const t = C.currentTime; [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => { bell(f, t + i * 0.13, 0.14, fx); }); }
const bell = (f, t, v, out) => { tone(f, t, 2.2, v, 'sine', out); tone(f * 3.01, t, 0.7, v * 0.25, 'sine', out); tone(f * 5.4, t, 0.25, v * 0.1, 'sine', out); };
// Фмаж7 – Ля м7 – Ре м9 – До: медленные мягкие аккорды и редкие ноты шкатулки
const CH = [[174.61, 220, 261.63, 329.63], [220, 261.63, 329.63, 392], [146.83, 220, 261.63, 349.23], [130.81, 196, 246.94, 329.63]], SC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66]; let bar = 0, mel = 3;
function loop() { if (C.state === 'running' && on.music) { const t = C.currentTime + 0.1, c = CH[bar++ % 4]; c.forEach((f, i) => { const o = C.createOscillator(), g = C.createGain(), l = C.createBiquadFilter(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = (R() - 0.5) * 8; l.type = 'lowpass'; l.frequency.value = 620; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 1.6 + i * 0.12); g.gain.linearRampToValueAtTime(0, t + 7.4); o.connect(l); l.connect(g); g.connect(mus); o.start(t); o.stop(t + 7.6); }); for (let i = 0; i < 8; i++) if (R() < 0.42) { mel = Math.max(0, Math.min(SC.length - 1, mel + Math.round((R() - 0.5) * 4))); bell(SC[mel], t + i * 0.75 + R() * 0.03, 0.035 + R() * 0.02, mus); } } setTimeout(loop, 6000); }
function crackle() { if (C.state === 'running' && on.music) { const t = C.currentTime; for (let i = 0; i < 1 + R() * 4; i++) noise(t + R() * 0.5, 0.006 + R() * 0.014, 0.05 + R() * 0.12, 1500 + R() * 3500, 2, 'bandpass', mus); } setTimeout(crackle, 300 + R() * 1300); }
