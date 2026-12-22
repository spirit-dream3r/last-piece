import { MODELS } from '../src/models.js'; import { fracture, wholeMesh } from '../src/fracture.js';
for (const m of MODELS) for (const count of [7, 32]) {
  let t = Date.now(); const w = wholeMesh(m, 0.034), t1 = Date.now() - t; t = Date.now();
  const f = await fracture(m, { h: 0.028, count, seed: 5 }), v = f.pieces.map(p => p.pos.length / 3);
  // связность: все ли детали достижимы от первой
  const seen = new Set([0]), q = [0]; while (q.length) for (const n of f.pieces[q.pop()].near) if (!seen.has(n)) { seen.add(n); q.push(n); }
  const b = [9, 9, 9, -9, -9, -9]; for (let i = 0; i < w.P.length; i++) { b[i % 3] = Math.min(b[i % 3], w.P[i]); b[i % 3 + 3] = Math.max(b[i % 3 + 3], w.P[i]); }
  console.log(m.id.padEnd(9), count, 'цел', t1 + 'мс', w.P.length / 3, '| осколков', f.pieces.length, 'за', Date.now() - t, 'мс верш', v.reduce((a, c) => a + c, 0), 'мин', Math.min(...v), 'связно', seen.size === f.pieces.length, count === 7 ? b.map(x => x.toFixed(2)).join(' ') : '');
}
