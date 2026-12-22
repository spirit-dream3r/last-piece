// Фоновый расчёт видеосъёмки: слежение за каждым кадром, а после круга — положение камеры, контуры и форма.
import { Tracker, solve } from './vio.js';
import { silhouettes, buildViews, pack } from './views.js';
let T = null, imgs = [], blur = [], tabs = [], w = 0, h = 0, why = '';
const say = p => postMessage({ t: 'progress', p });
function gray(d) { const g = new Uint8Array(w * h); for (let i = 0, q = 0; q < g.length; i += 4, q++) g[q] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8; return g; }
// положение камеры по точкам, форма по силуэтам с перспективой. Не вышло — в why остаётся причина для подсказки игроку
function build(have) {
  if ([...tabs].sort((a, b) => a - b)[tabs.length >> 1] < 18) why = 'plain'; const M = solve(T, { progress: p => say(p * 0.55) }); if (!M || !M.plane || M.err > 0.9) return null;
  if ([...M.seen].sort((a, b) => a - b)[Math.floor(M.seen.length * 0.1)] < 14) return null;
  why = ''; const masks = silhouettes(M, imgs, { progress: p => say(0.55 + p * 0.35) }); if (!masks) return null; say(0.92);
  const B = buildViews(M, masks); if (B && B.big) why = 'big'; if (!B || B.big) return null; const shape = pack(M, B, masks, { have, blur, imgs }); if (shape.sel.length < 6) return null;
  return { shape, sel: shape.sel, masks: shape.sel.map(i => masks[i]), info: { err: M.err, plane: M.plane.k, lag: M.lag, f: M.f / Math.max(w, h), ...shape.note } };
}
onmessage = ({ data: m }) => {
  if (m.t === 'init') { w = m.w; h = m.h; T = new Tracker(w, h, m.f || 0.78); imgs = []; blur = []; tabs = []; } else if (m.t === 'imu') { for (let i = 0; i < m.d.length; i += 7) T.imu.push(m.d[i], [m.d[i + 1], m.d[i + 2], m.d[i + 3]], [m.d[i + 4], m.d[i + 5], m.d[i + 6]]); } else if (m.t === 'frame') {
    const t0 = performance.now(), d = new Uint8ClampedArray(m.buf), r = T.frame(gray(d), m.time); if (r) { r.ms = performance.now() - t0; r.lag = T.lag; } if (r) tabs.push(r.tab); if (r && r.key) { imgs.push({ width: w, height: h, data: d }); blur.push(r.rate); }
    const F = T.frames[T.frames.length - 1], xy = r ? F.xy.slice() : new Float32Array(0); postMessage({ t: 'frame', r, k: r && r.key ? T.keys.length - 1 : -1, xy }, [xy.buffer]);
  } else if (m.t === 'finish') { let out = null; try { out = build(m.have); } catch (e) { out = null; console.error(e); } postMessage(out ? { t: 'done', ...out } : { t: 'fail', why }); }
};
