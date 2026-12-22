// Слежение за движением телефона по камере, гироскопу и акселерометру — тот же принцип, что в ARCore и ARKit,
// но своими силами: характерные точки ведём от кадра к кадру, гироскоп подсказывает поворот, а в конце все ключевые
// кадры и точки уточняются вместе (bundle adjustment). Чистая математика: работает в воркере, без сети и библиотек.
// Мир: y вверх, метры или условные единицы. Камера: x вправо, y вниз, z вперёд; Xc = R·(X − C).
const { sqrt, abs, min, max, floor, round, sin, cos, atan2, hypot, PI } = Math;

export const mul = (A, B) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return o; };
export const tr = A => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
export const app = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
export const appT = (A, v) => [A[0] * v[0] + A[3] * v[1] + A[6] * v[2], A[1] * v[0] + A[4] * v[1] + A[7] * v[2], A[2] * v[0] + A[5] * v[1] + A[8] * v[2]];
export const expm = w => { const a = hypot(w[0], w[1], w[2]), s = a < 1e-8 ? 1 : sin(a) / a, c = a < 1e-8 ? 0.5 : (1 - cos(a)) / (a * a), [x, y, z] = w; return [1 - c * (y * y + z * z), c * x * y - s * z, c * x * z + s * y, c * x * y + s * z, 1 - c * (x * x + z * z), c * y * z - s * x, c * x * z - s * y, c * y * z + s * x, 1 - c * (x * x + y * y)]; };
export const logm = R => { const c = max(-1, min(1, (R[0] + R[4] + R[8] - 1) / 2)), a = Math.acos(c), k = a < 1e-6 ? 0.5 : a / (2 * sin(a)); return [(R[7] - R[5]) * k, (R[2] - R[6]) * k, (R[3] - R[1]) * k]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const median = a => a.length ? Float64Array.from(a).sort()[a.length >> 1] : 0;
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

// ---------- картинки ----------
const half = ({ w, h, d }) => { const W = w >> 1, H = h >> 1, o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0, i = y * 2 * w, q = y * W; x < W; x++, i += 2, q++) o[q] = (d[i] + d[i + 1] + d[i + w] + d[i + w + 1] + 2) >> 2; return { w: W, h: H, d: o }; };
export const pyramid = (d, w, h, n = 4) => { const p = [{ w, h, d }]; while (p.length < n) p.push(half(p[p.length - 1])); return p; };
const HW = 5, PS = 2 * HW + 1, TS = PS + 2, tpl = new Float32Array(TS * TS), Tg = new Float32Array(PS * PS), Gx = new Float32Array(PS * PS), Gy = new Float32Array(PS * PS);
function patch(im, x, y, r, out) { // билинейная выборка (2r+1)²; false — вышли за кадр
  const x0 = floor(x), y0 = floor(y), n = 2 * r + 1, { w, h, d } = im; if (x0 - r < 0 || y0 - r < 0 || x0 + r + 1 >= w || y0 + r + 1 >= h) return false;
  const u = x - x0, v = y - y0, a = (1 - u) * (1 - v), b = u * (1 - v), c = (1 - u) * v, e = u * v; for (let j = 0, q = 0; j < n; j++) { let i = (y0 - r + j) * w + x0 - r; for (let k = 0; k < n; k++, i++, q++) out[q] = a * d[i] + b * d[i + 1] + c * d[i + w] + e * d[i + w + 1]; } return true;
}
const cur = new Float32Array(PS * PS);
// подгонка сдвига шаблона (Tg, Gx, Gy без среднего) на картинке: Лукас — Канаде с поправкой на яркость
function align(im, x, y, iters, H) {
  let r = 0; for (let t = 0; t < iters; t++) {
    if (!patch(im, x, y, HW, cur)) return null; let m = 0; const n = PS * PS; for (let i = 0; i < n; i++) m += cur[i]; m /= n; let bx = 0, by = 0; r = 0; for (let i = 0; i < n; i++) { const e = cur[i] - m - Tg[i]; bx += e * Gx[i]; by += e * Gy[i]; r += abs(e); } r /= n;
    const dx = -(H[2] * bx - H[1] * by) * H[3], dy = -(H[0] * by - H[1] * bx) * H[3]; x += dx; y += dy; if (dx * dx + dy * dy < 4e-4) break;
  } return [x, y, r];
}
function setTemplate(src) { // src: TS×TS → шаблон, градиенты, матрица [xx, xy, yy, 1/det]
  let m = 0, q = 0, sx = 0, sy = 0; for (let j = 0; j < PS; j++) for (let i = 0; i < PS; i++, q++) { const c = (j + 1) * TS + i + 1; Tg[q] = src[c]; m += src[c]; sx += Gx[q] = (src[c + 1] - src[c - 1]) / 2; sy += Gy[q] = (src[c + TS] - src[c - TS]) / 2; }
  const n = PS * PS; m /= n; sx /= n; sy /= n; let xx = 0, xy = 0, yy = 0; for (let i = 0; i < n; i++) { Tg[i] -= m; Gx[i] -= sx; Gy[i] -= sy; xx += Gx[i] * Gx[i]; xy += Gx[i] * Gy[i]; yy += Gy[i] * Gy[i]; }
  const det = xx * yy - xy * xy; return det < 1e3 ? null : [xx, xy, yy, 1 / det];
}
export function track(P, Q, x, y, gx, gy) { // из пирамиды P в Q, начальная догадка gx, gy
  let r = 99; for (let l = P.length - 1; l >= 0; l--) {
    const k = 1 / (1 << l), o = (k - 1) / 2; if (!patch(P[l], x * k + o, y * k + o, HW + 1, tpl)) { if (l) continue; return null; }
    const H = setTemplate(tpl); if (!H) { if (l) continue; return null; } const a = align(Q[l], gx * k + o, gy * k + o, l ? 6 : 10, H); if (!a) { if (l) continue; return null; }
    const nx = (a[0] - o) / k, ny = (a[1] - o) / k; if (hypot(nx - gx, ny - gy) > (l ? 24 : 7)) { if (l) continue; return null; } gx = nx; gy = ny; r = a[2];
  } return [gx, gy, r];
}
// уточнить место по рисунку из прошлого ключевого кадра: не даёт дорожке уползать шаг за шагом
function anchor(P, Q, x, y, gx, gy) { if (!patch(P[0], x, y, HW + 1, tpl)) return null; const H = setTemplate(tpl); if (!H) return null; return align(Q[0], gx, gy, 10, H); }
// углы Ши — Томаси: по одному лучшему на клетку, где ещё никого не ведём
export function corners({ w, h, d }, busy, cell = 15, maxN = 260) {
  const n = w * h, xx = new Float32Array(n), xy = new Float32Array(n), yy = new Float32Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) { const gx = d[i + 1] - d[i - 1], gy = d[i + w] - d[i - w]; xx[i] = gx * gx; xy[i] = gx * gy; yy[i] = gy * gy; }
  const box = a => { const t = new Float32Array(n), r = 3; for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += a[y * w + x]; if (x >= 7) s -= a[y * w + x - 7]; if (x >= 6) t[y * w + x - r] = s; } } a.fill(0); for (let x = 0; x < w; x++) { let s = 0; for (let y = 0; y < h; y++) { s += t[y * w + x]; if (y >= 7) s -= t[(y - 7) * w + x]; if (y >= 6) a[(y - r) * w + x] = s; } } }; box(xx); box(xy); box(yy);
  const occ = new Uint8Array(n); for (const [x, y] of busy) for (let j = -8; j <= 8; j++) { const Y = round(y) + j; if (Y >= 0 && Y < h) occ.fill(1, Y * w + max(0, round(x) - 8), Y * w + min(w, round(x) + 9)); }
  const out = [], m = 9; for (let cy = m; cy < h - m; cy += cell) for (let cx = m; cx < w - m; cx += cell) { let b = 0, bi = -1; for (let y = cy; y < min(h - m, cy + cell); y++) for (let x = cx, i = y * w + cx; x < min(w - m, cx + cell); x++, i++) { if (occ[i]) continue; const s = xx[i] + yy[i], q = (s - sqrt((xx[i] - yy[i]) ** 2 + 4 * xy[i] * xy[i])) / 2; if (q > b) { b = q; bi = i; } } if (b > 2200) out.push([bi % w, (bi / w) | 0, b]); }
  return out.sort((a, b) => b[2] - a[2]).slice(0, max(0, maxN - busy.length));
}

// ---------- датчики ----------
export class Imu { // показания в осях телефона (x вправо, y вверх, z на игрока) → оси камеры
  constructor() { this.t = []; this.g = []; this.a = []; }
  push(t, g, a) { if (this.t.length && t <= this.t[this.t.length - 1]) return; this.t.push(t); this.g.push([g[0], -g[1], -g[2]]); this.a.push([a[0], -a[1], -a[2]]); }
  at(t) { let l = 0, h = this.t.length - 1; while (l < h) { const m = (l + h) >> 1; if (this.t[m] < t) l = m + 1; else h = m; } return l; }
  // поворот камеры между моментами: R(t1) = ΔR·R(t0)
  rot(t0, t1, bias = [0, 0, 0]) { let R = I3; if (t1 <= t0 || !this.t.length) return R; let i = this.at(t0), t = t0; for (; t < t1; i++) { const e = i < this.t.length ? min(t1, this.t[i]) : t1, k = min(i, this.t.length - 1), p = this.g[max(0, k - 1)], q = this.g[k], g = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], d = e - t; if (d > 0) R = mul(expm([-(g[0] - bias[0]) * d, -(g[1] - bias[1]) * d, -(g[2] - bias[2]) * d]), R); t = e; if (i >= this.t.length) break; } return R; }
  mean(t0, t1) { const s = [0, 0, 0]; let n = 0; for (let i = this.at(t0); i < this.t.length && this.t[i] <= t1; i++, n++) for (let k = 0; k < 3; k++) s[k] += this.a[i][k]; return n ? s.map(v => v / n) : null; }
}
// поворот, в котором направление «вверх» в осях камеры — это y мира
export function level(up) { const y = norm(up); let z = [0, 0, 1]; const d = dot(z, y); z = norm([z[0] - d * y[0], z[1] - d * y[1], z[2] - d * y[2]]); const b = [-z[0], -z[1], -z[2]], x = cross(y, b); return [x[0], y[0], b[0], x[1], y[1], b[1], x[2], y[2], b[2]]; } // смотрим вдоль −z мира
export const azimuth = R => { const f = [R[6], R[7], R[8]]; return atan2(-f[0], -f[2]); }; // с какой стороны от предмета стоит камера

// общий сдвиг и крен картинки между кадрами (медианы)
function shift(A, B, cx, cy, t0, t1) { const m = new Map(A.map(q => [q.id, q])), dx = [], dy = [], a = []; for (const q of B) { const p = m.get(q.id); dx.push(q.x - p.x); dy.push(q.y - p.y); } if (dx.length < 15) return null; const mx = median(dx), my = median(dy); for (const q of B) { const p = m.get(q.id), x = p.x - cx, y = p.y - cy, d = x * x + y * y; if (d > 900) a.push((x * (q.y - p.y - my) - y * (q.x - p.x - mx)) / d); } return { t0, t1, v: [mx, my, median(a)] }; }
// насколько показания гироскопа отстают от картинки: ищем сдвиг, при котором дрожь рук совпадает
export function delay(T, f) {
  const S = T.sh.filter(Boolean); if (S.length < 60) return 0; const N = S.length, LO = 16, hp = a => { const c = new Float64Array(N + 1); for (let i = 0; i < N; i++) c[i + 1] = c[i] + a[i]; return a.map((v, i) => { const l = max(0, i - 6), h = min(N, i + 7); return v - (c[h] - c[l]) / (h - l); }); };
  const vis = [0, 1, 2].map(k => hp(S.map(s => s.v[k] / (k < 2 ? f : 1)))); let b = null; const E = []; for (let q = -LO; q <= 14; q++) { const l = q / 100, w = S.map(s => logm(T.imu.rot(s.t0 + l, s.t1 + l))); let e = 0; [[1, 1], [0, -1], [2, 1]].forEach(([ax, sg], k) => { const g = hp(w.map(v => v[ax] * sg)); let vv = 0, vg = 0, gg = 0; for (let i = 0; i < N; i++) { vv += vis[k][i] ** 2; vg += vis[k][i] * g[i]; gg += g[i] ** 2; } const c = vg / sqrt(vv * gg + 1e-12); e += c * sqrt(gg); }); E.push(e); if (b === null || e > E[b]) b = E.length - 1; }
  if (b === 0 || b === E.length - 1 || E[b] <= 0) return 0; const d = (E[b - 1] - E[b + 1]) / (2 * (E[b - 1] - 2 * E[b] + E[b + 1])); return (b - LO + max(-1, min(1, d))) / 100;
}
// ---------- живое слежение ----------
export class Tracker {
  constructor(w, h, f = 0.8) { Object.assign(this, { w, h, f: f * max(w, h), imu: new Imu(), frames: [], sh: [], keys: [], live: [], next: 0, R: null, yaw: 0, y0: null, prev: null, rate: 0, span: 0, lag: 0 }); }
  frame(d, t, { step = 0.13, maxN = 220 } = {}) {
    const P = pyramid(d, this.w, this.h), p = this.prev, cx = this.w / 2, cy = this.h / 2, f = this.f;
    if (!this.R) { const a = this.imu.mean(t - 0.5, t + 0.05); if (!a) return null; this.R = level(a); }
    let flow = 0, dR = I3; if (p) {
      if (this.sh.length === 90 && !this.lag) this.lag = delay(this, this.f); dR = this.imu.rot(p.t + this.lag, t + this.lag); this.R = mul(dR, this.R); const g = logm(dR); this.rate = hypot(...g) / max(0.01, t - p.t);
      // наклон держит акселерометр: медленно подтягиваем «вверх»
      const a = this.imu.mean(t + this.lag - 0.12, t + this.lag); if (a && abs(hypot(...a) - 9.81) < 1.2) { const u = norm(a), v = [this.R[1], this.R[4], this.R[7]], c = cross(v, u); this.R = mul(expm(c.map(q => q * 0.02)), this.R); }
      const out = [], fl = []; for (const q of this.live) { const v = app(dR, [(q.x - cx) / f, (q.y - cy) / f, 1]); if (v[2] < 0.2) continue; const r = track(p.P, P, q.x, q.y, v[0] / v[2] * f + cx, v[1] / v[2] * f + cy); if (!r || r[2] > 16 || r[0] < 7 || r[1] < 7 || r[0] > this.w - 8 || r[1] > this.h - 8) continue; const b = track(P, p.P, r[0], r[1], q.x, q.y); if (!b || hypot(b[0] - q.x, b[1] - q.y) > 0.7) continue; fl.push(hypot(r[0] - q.x, r[1] - q.y)); out.push({ id: q.id, x: r[0], y: r[1], n: q.n + 1, k: q.k }); } this.sh.push(shift(this.live, out, cx, cy, p.t, t)); this.live = out; flow = median(fl);
    }
    const az = azimuth(this.R); if (this.y0 === null) this.y0 = az; else { const e = atan2(sin(az - this.az), cos(az - this.az)); this.yaw += e; } this.az = az; this.span = max(this.span, abs(this.yaw));
    const last = this.keys[this.keys.length - 1], turned = last ? abs(this.yaw - last.yaw) : 9, key = !last || (turned > step && this.rate < 0.55) || turned > step * 1.7 || (this.live.length < 40 && t - last.t > 0.4);
    if (key) { this.live = this.live.filter(q => { if (q.k) { const a = anchor(q.k.P, P, q.k.x, q.k.y, q.x, q.y); if (!a || a[2] > 14 || hypot(a[0] - q.x, a[1] - q.y) > 2) return false; q.x = a[0]; q.y = a[1]; } q.k = { P, x: q.x, y: q.y }; return true; }); const c = corners(P[0], this.live.map(q => [q.x, q.y]), 15, maxN); for (const [x, y] of c) this.live.push({ id: this.next++, x, y, n: 0, k: { P, x, y } }); this.keys.push({ i: this.frames.length, t, yaw: this.yaw, R: this.R, P }); }
    this.frames.push({ t, id: Int32Array.from(this.live, q => q.id), xy: Float32Array.from(this.live.flatMap(q => [q.x, q.y])) }); this.prev = { P, t }; let tab = 0; for (const q of this.live) { const X = (q.x - cx) / f, Y = (q.y - cy) / f, u = this.R[1] * X + this.R[4] * Y + this.R[7]; if (u < -0.2 * hypot(X, Y, 1) && (abs(q.x - cx) > 0.23 * this.w || q.y - cy > 0.24 * this.h)) tab++; } // точки на столе вокруг предмета
    return { key, tab, n: this.live.length, yaw: this.yaw, span: this.span, rate: this.rate, flow, el: Math.asin(max(-1, min(1, -this.R[7]))) };
  }
}

// ---------- совместное уточнение кадров и точек ----------
function chol(A, n) { for (let i = 0; i < n; i++) { const a = i * n; for (let j = 0; j <= i; j++) { const b = j * n; let s = A[a + j]; for (let k = 0; k < j; k++) s -= A[a + k] * A[b + k]; if (i === j) { if (s <= 0) return false; A[a + i] = sqrt(s); } else A[a + j] = s / A[b + j]; } } return true; }
function cholSolve(A, n, b) { for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= A[i * n + k] * b[k]; b[i] = s / A[i * n + i]; } for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[k * n + i] * b[k]; b[i] = s / A[i * n + i]; } return b; }
const inv3 = (V, o) => { const [a, b, c, , e, f, , , i] = V, A = e * i - f * f, B = c * f - b * i, C = b * f - c * e, d = 1 / (a * A + b * B + c * C || 1e-30); o[0] = A * d; o[1] = o[3] = B * d; o[2] = o[6] = C * d; o[4] = (a * i - c * c) * d; o[5] = o[7] = (b * c - a * f) * d; o[8] = (a * e - b * b) * d; return o; };

// M: {R[], C[], f, k1, cx, cy, pts: [{X, on, c: Int32[], u: Float64[], n}]}, gyro: [{i, j, R, w}]
export function project(M, i, X) { const R = M.R[i], C = M.C[i], a = X[0] - C[0], b = X[1] - C[1], c = X[2] - C[2], z = R[6] * a + R[7] * b + R[8] * c; if (z < 1e-3) return null; const x = (R[0] * a + R[1] * b + R[2] * c) / z, y = (R[3] * a + R[4] * b + R[5] * c) / z, d = 1 + M.k1 * (x * x + y * y); return [M.f * x * d + M.cx, M.f * y * d + M.cy, z]; }
export const ray = (M, i, u, v) => { let x = (u - M.cx) / M.f, y = (v - M.cy) / M.f; const x0 = x, y0 = y; for (let k = 0; k < 3; k++) { const d = 1 + M.k1 * (x * x + y * y); x = x0 / d; y = y0 / d; } return norm(appT(M.R[i], [x, y, 1])); };
const BS = 0.004 ** 2; // обычная постоянная ошибка гироскопа телефона, рад/с
const turnErr = (M, g) => { const r = logm(mul(mul(M.R[g.j], tr(M.R[g.i])), tr(g.R))), e = app(g.J, [M.b[0] - g.b[0], M.b[1] - g.b[1], M.b[2] - g.b[2]]); return [r[0] - e[0], r[1] - e[1], r[2] - e[2]]; };
function cost(M, s2, gyro) { let c = 0; for (const p of M.pts) if (p.on) for (let k = 0; k < p.c.length; k++) { const q = project(M, p.c[k], p.X); c += q ? Math.log1p(((q[0] - p.u[2 * k]) ** 2 + (q[1] - p.u[2 * k + 1]) ** 2) / s2) : 9; } for (const g of gyro) { const r = turnErr(M, g); c += g.w * dot(r, r); } c += dot(M.b, M.b) / BS; c += (Math.log(M.f / M.f0) / 0.12) ** 2 + (M.k1 / 0.04) ** 2; return c; }
export function bundle(M, { iters = 10, sigma = 1.5, gyro = [], freeR = true, freeF = true } = {}) {
  const n = M.R.length, N = 6 * n + 5, s2 = sigma * sigma, G = 6 * n, Bi = G + 2; M.b ||= [0, 0, 0]; let lam = 1e-3, c0 = cost(M, s2, gyro); const Vi = new Float64Array(9), J = new Float64Array(12), Jg = new Float64Array(4), Jx = new Float64Array(6);
  for (let it = 0; it < iters; it++) {
    const A = new Float64Array(N * N), b = new Float64Array(N), on = M.pts.filter(p => p.on);
    for (const p of on) {
      const m = p.c.length, W = p.W && p.W.length === 18 * m ? p.W : (p.W = new Float64Array(18 * m)), Wg = p.Wg ||= new Float64Array(6), V = p.V ||= new Float64Array(9), bp = p.b ||= new Float64Array(3); W.fill(0); Wg.fill(0); V.fill(0); bp.fill(0);
      for (let k = 0; k < m; k++) {
        const i = p.c[k], R = M.R[i], C = M.C[i], a0 = p.X[0] - C[0], a1 = p.X[1] - C[1], a2 = p.X[2] - C[2], X = R[0] * a0 + R[1] * a1 + R[2] * a2, Y = R[3] * a0 + R[4] * a1 + R[5] * a2, Z = R[6] * a0 + R[7] * a1 + R[8] * a2; if (Z < 1e-3) continue;
        const x = X / Z, y = Y / Z, r2 = x * x + y * y, d = 1 + M.k1 * r2, F = M.f * d, ex = M.f * x * d + M.cx - p.u[2 * k], ey = M.f * y * d + M.cy - p.u[2 * k + 1], w = 1 / (s2 + ex * ex + ey * ey), fz = F / Z, q = 2 * M.k1 * M.f / Z;
        const u0 = fz + q * x * x, u1 = q * x * y, u2 = -(u0 * x + u1 * y), v0 = u1, v1 = fz + q * y * y, v2 = -(v0 * x + v1 * y); // d(u,v)/dXc
        for (let c = 0; c < 3; c++) { Jx[c] = u0 * R[c] + u1 * R[3 + c] + u2 * R[6 + c]; Jx[3 + c] = v0 * R[c] + v1 * R[3 + c] + v2 * R[6 + c]; }
        J[0] = -u1 * Z + u2 * Y; J[1] = u0 * Z - u2 * X; J[2] = -u0 * Y + u1 * X; J[6] = -v1 * Z + v2 * Y; J[7] = v0 * Z - v2 * X; J[8] = -v0 * Y + v1 * X; for (let c = 0; c < 3; c++) { J[3 + c] = -Jx[c]; J[9 + c] = -Jx[3 + c]; } if (!freeR) for (const c of [0, 1, 2, 6, 7, 8]) J[c] = 0;
        Jg[0] = M.f * x * d; Jg[2] = M.f * y * d; Jg[1] = M.f * x * r2; Jg[3] = M.f * y * r2; if (!freeF) Jg.fill(0);
        const o = 6 * i; for (let r = 0; r < 6; r++) { const j0 = J[r] * w, j1 = J[6 + r] * w; for (let c = 0; c <= r; c++) A[(o + r) * N + o + c] += j0 * J[c] + j1 * J[6 + c]; b[o + r] -= j0 * ex + j1 * ey; for (let c = 0; c < 2; c++) A[(G + c) * N + o + r] += j0 * Jg[c] + j1 * Jg[2 + c]; for (let c = 0; c < 3; c++) W[18 * k + 3 * r + c] = j0 * Jx[c] + j1 * Jx[3 + c]; }
        for (let r = 0; r < 2; r++) { const j0 = Jg[r] * w, j1 = Jg[2 + r] * w; for (let c = 0; c <= r; c++) A[(G + r) * N + G + c] += j0 * Jg[c] + j1 * Jg[2 + c]; b[G + r] -= j0 * ex + j1 * ey; for (let c = 0; c < 3; c++) Wg[3 * r + c] += j0 * Jx[c] + j1 * Jx[3 + c]; }
        for (let r = 0; r < 3; r++) { const j0 = Jx[r] * w, j1 = Jx[3 + r] * w; for (let c = 0; c < 3; c++) V[3 * r + c] += j0 * Jx[c] + j1 * Jx[3 + c]; bp[r] -= j0 * ex + j1 * ey; }
      }
    }
    for (const g of gyro) { const Rr = mul(M.R[g.j], tr(M.R[g.i])), r = turnErr(M, g), oi = 6 * g.i, oj = 6 * g.j, w = g.w; if (!freeR) break; for (let a = 0; a < 3; a++) { A[(oj + a) * N + oj + a] += w; b[oj + a] -= w * r[a]; for (let c = 0; c < 3; c++) { b[oi + a] += w * Rr[3 * c + a] * r[c]; if (oj > oi) A[(oj + a) * N + oi + c] -= w * Rr[3 * a + c]; else A[(oi + c) * N + oj + a] -= w * Rr[3 * a + c]; } A[(oi + a) * N + oi + a] += w; }
      for (let a = 0; a < 3; a++) { for (let c = 0; c < 3; c++) { A[(Bi + a) * N + oj + c] -= w * g.J[3 * c + a]; b[Bi + a] += w * g.J[3 * c + a] * r[c]; for (let k = 0; k < 3; k++) { A[(Bi + a) * N + oi + c] += w * g.J[3 * k + a] * Rr[3 * k + c]; if (c <= a) A[(Bi + a) * N + Bi + c] += w * g.J[3 * k + a] * g.J[3 * k + c]; } } } }
    for (let a = 0; a < 3; a++) { A[(Bi + a) * N + Bi + a] += 1 / BS; b[Bi + a] -= M.b[a] / BS; }
    A[G * N + G] += 1 / 0.12 ** 2; b[G] -= Math.log(M.f / M.f0) / 0.12 ** 2; A[(G + 1) * N + G + 1] += 1 / 0.04 ** 2; b[G + 1] -= M.k1 / 0.04 ** 2;
    let ok = false; for (let tryN = 0; tryN < 6 && !ok; tryN++) {
      const S = A.slice(), y = b.slice(); for (let i = 0; i < N; i++) S[i * N + i] += lam * A[i * N + i] + 1e-9; for (let r = 0; r < 6; r++) S[r * N + r] += 1e14; if (!freeR) for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) S[(6 * i + r) * N + 6 * i + r] += 1e14; if (!freeR) for (let a = 0; a < 3; a++) S[(Bi + a) * N + Bi + a] += 1e14; if (!freeF) { S[G * N + G] += 1e14; S[(G + 1) * N + G + 1] += 1e14; }
      for (const p of on) {
        const m = p.c.length, V = p.V.slice(); V[0] *= 1 + lam; V[4] *= 1 + lam; V[8] *= 1 + lam; V[0] += 1e-9; V[4] += 1e-9; V[8] += 1e-9; inv3(V, Vi); const Y = p.Y && p.Y.length === 18 * m ? p.Y : (p.Y = new Float64Array(18 * m)), W = p.W, Wg = p.Wg, bp = p.b, vi = p.Vi ||= new Float64Array(9); vi.set(Vi);
        for (let k = 0; k < 6 * m; k++) { const a = W[3 * k], e = W[3 * k + 1], c = W[3 * k + 2]; Y[3 * k] = a * Vi[0] + e * Vi[3] + c * Vi[6]; Y[3 * k + 1] = a * Vi[1] + e * Vi[4] + c * Vi[7]; Y[3 * k + 2] = a * Vi[2] + e * Vi[5] + c * Vi[8]; }
        for (let k = 0; k < m; k++) { const oi = 6 * p.c[k]; for (let r = 0; r < 6; r++) { const q = 18 * k + 3 * r, a = Y[q], e = Y[q + 1], c = Y[q + 2], row = (oi + r) * N; y[oi + r] -= a * bp[0] + e * bp[1] + c * bp[2]; for (let l = 0; l <= k; l++) { const oj = 6 * p.c[l]; if (oj > oi) continue; for (let s = 0; s < 6; s++) { const z = 18 * l + 3 * s; S[row + oj + s] -= a * W[z] + e * W[z + 1] + c * W[z + 2]; } } for (let g = 0; g < 2; g++) S[(G + g) * N + oi + r] -= a * Wg[3 * g] + e * Wg[3 * g + 1] + c * Wg[3 * g + 2]; } }
        for (let g = 0; g < 2; g++) { const a = Wg[3 * g] * Vi[0] + Wg[3 * g + 1] * Vi[3] + Wg[3 * g + 2] * Vi[6], e = Wg[3 * g] * Vi[1] + Wg[3 * g + 1] * Vi[4] + Wg[3 * g + 2] * Vi[7], c = Wg[3 * g] * Vi[2] + Wg[3 * g + 1] * Vi[5] + Wg[3 * g + 2] * Vi[8]; y[G + g] -= a * bp[0] + e * bp[1] + c * bp[2]; for (let s = 0; s <= g; s++) S[(G + g) * N + G + s] -= a * Wg[3 * s] + e * Wg[3 * s + 1] + c * Wg[3 * s + 2]; }
      }
      if (!chol(S, N)) { lam = max(lam * 10, 1e-4); continue; } cholSolve(S, N, y);
      const old = { R: M.R, C: M.C, f: M.f, k1: M.k1, b: M.b, X: on.map(p => p.X) }; M.R = M.R.map((R, i) => freeR ? mul(expm([y[6 * i], y[6 * i + 1], y[6 * i + 2]]), R) : R); M.C = M.C.map((C, i) => [C[0] + y[6 * i + 3], C[1] + y[6 * i + 4], C[2] + y[6 * i + 5]]); M.f *= Math.exp(max(-0.2, min(0.2, y[G]))); M.k1 = max(-0.3, min(0.3, M.k1 + y[G + 1])); if (freeR) M.b = M.b.map((v, a) => v + y[Bi + a]);
      for (const p of on) { const m = p.c.length, v = p.b.slice(); for (let k = 0; k < m; k++) { const o = 6 * p.c[k]; for (let r = 0; r < 6; r++) { const d = y[o + r], z = 18 * k + 3 * r; v[0] -= p.W[z] * d; v[1] -= p.W[z + 1] * d; v[2] -= p.W[z + 2] * d; } } for (let g = 0; g < 2; g++) for (let c = 0; c < 3; c++) v[c] -= p.Wg[3 * g + c] * y[G + g]; const i = p.Vi; p.X = [p.X[0] + i[0] * v[0] + i[1] * v[1] + i[2] * v[2], p.X[1] + i[3] * v[0] + i[4] * v[1] + i[5] * v[2], p.X[2] + i[6] * v[0] + i[7] * v[1] + i[8] * v[2]]; }
      const c1 = cost(M, s2, gyro); if (c1 < c0) { ok = true; lam = max(1e-7, lam * 0.2); const e = (c0 - c1) / c0; c0 = c1; if (e < 1e-5) return c0; } else { M.R = old.R; M.C = old.C; M.f = old.f; M.k1 = old.k1; M.b = old.b; on.forEach((p, i) => { p.X = old.X[i]; }); lam = max(lam * 6, 1e-5); }
    } if (!ok) break;
  } return c0;
}
// точка по лучам: середина, затем пара шагов уточнения; false — плохо видна
export function triangulate(M, p, maxErr, minAng = 0.035) {
  const D = p.c.map ? Array.from(p.c, (i, k) => ray(M, i, p.u[2 * k], p.u[2 * k + 1])) : []; const A = new Float64Array(9), b = [0, 0, 0], O = new Float64Array(9); let far = 1; for (let k = 0; k < D.length; k++) { const d = D[k], C = M.C[p.c[k]]; far = min(far, dot(d, D[0]), dot(d, D[D.length >> 1])); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const q = (r === c ? 1 : 0) - d[r] * d[c]; A[3 * r + c] += q; b[r] += q * C[c]; } }
  if (far > cos(minAng)) return p.on = false; inv3(A, O); let X = app(O, b), best = null; for (let t = 0; t < 4; t++) { const H = new Float64Array(9), g = [0, 0, 0]; let e = 0, bad = 0; for (let k = 0; k < D.length; k++) { const R = M.R[p.c[k]], q = project(M, p.c[k], X); if (!q) { bad++; continue; } const ex = q[0] - p.u[2 * k], ey = q[1] - p.u[2 * k + 1], r = ex * ex + ey * ey, w = 1 / (1 + r / (maxErr * maxErr)); e += min(r, 4 * maxErr * maxErr); const x = (q[0] - M.cx) / M.f, y = (q[1] - M.cy) / M.f, F = M.f / q[2], jx = [0, 1, 2].map(c => F * (R[c] - x * R[6 + c])), jy = [0, 1, 2].map(c => F * (R[3 + c] - y * R[6 + c])); for (let r2 = 0; r2 < 3; r2++) { g[r2] -= w * (jx[r2] * ex + jy[r2] * ey); for (let c = 0; c < 3; c++) H[3 * r2 + c] += w * (jx[r2] * jx[c] + jy[r2] * jy[c]); } } if (bad) return p.on = false; if (!best || e < best.e) best = { e, X }; H[0] *= 1.0001; H[4] *= 1.0001; H[8] *= 1.0001; inv3(H, O); const s = app(O, g); X = [X[0] + s[0], X[1] + s[1], X[2] + s[2]]; }
  p.X = best.X; let good = 0; for (let k = 0; k < p.c.length; k++) { const q = project(M, p.c[k], p.X); if (q && hypot(q[0] - p.u[2 * k], q[1] - p.u[2 * k + 1]) < maxErr) good++; } return p.on = good >= max(3, p.c.length * 0.7);
}
// выбросить отдельные плохие наблюдения
function prune(M, px) { let kept = 0; for (const p of M.pts) if (p.on) { const c = [], u = []; for (let k = 0; k < p.c.length; k++) { const q = project(M, p.c[k], p.X); if (q && hypot(q[0] - p.u[2 * k], q[1] - p.u[2 * k + 1]) < px) { c.push(p.c[k]); u.push(p.u[2 * k], p.u[2 * k + 1]); } } if (c.length < 3) { p.on = false; continue; } p.c = c; p.u = u; kept += c.length; } return kept; }
const errors = M => { const e = []; for (const p of M.pts) if (p.on) for (let k = 0; k < p.c.length; k++) { const q = project(M, p.c[k], p.X); e.push(q ? hypot(q[0] - p.u[2 * k], q[1] - p.u[2 * k + 1]) : 99); } return e; };

// ---------- мир: где верх, где стол, где предмет ----------
const turnWorld = (M, Q) => { const q = tr(Q); M.R = M.R.map(R => mul(R, q)); M.C = M.C.map(c => app(Q, c)); for (const p of M.pts) p.X = app(Q, p.X); };
const between = (a, b) => { const v = cross(a, b), s = hypot(...v), c = dot(a, b); return s < 1e-9 ? I3 : expm(v.map(x => x / s * atan2(s, c))); };
export function center(M) { const A = new Float64Array(9), b = [0, 0, 0], O = new Float64Array(9); M.R.forEach((R, i) => { const d = [R[6], R[7], R[8]], C = M.C[i]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const q = (r === c ? 1 : 0) - d[r] * d[c]; A[3 * r + c] += q; b[r] += q * C[c]; } }); return app(inv3(A, O), b); }
// самая людная горизонтальная плоскость ниже камеры: стол. Возвращает высоту или null
export function table(M, O, dist) {
  const near = M.pts.filter(p => p.on && hypot(p.X[0] - O[0], p.X[2] - O[2]) < 1.3 * dist && p.X[1] < O[1] + 0.05 * dist && p.X[1] > O[1] - 0.8 * dist); if (near.length < 25) return null; const tol = 0.012 * dist; let best = null; let sd = 7; const rnd = n => (sd = (sd * 16807) % 2147483647) % n;
  for (let t = 0; t < 400; t++) { const a = near[rnd(near.length)].X, b = near[rnd(near.length)].X, c = near[rnd(near.length)].X; let n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]); if (hypot(...n) < 1e-3 * dist * dist) continue; n = norm(n); if (n[1] < 0) n = n.map(v => -v); if (n[1] < 0.9985) continue; const d = dot(n, a); let k = 0; for (const p of near) if (abs(dot(n, p.X) - d) < tol) k++; if (!best || k > best.k) best = { k, n, d }; }
  if (!best || best.k < 30) return null; for (let r = 0; r < 3; r++) { const S = near.filter(p => abs(dot(best.n, p.X) - best.d) < tol), m = [0, 1, 2].map(k => S.reduce((s, p) => s + p.X[k], 0) / S.length); let xx = 0, xz = 0, zz = 0, xy = 0, zy = 0; for (const p of S) { const x = p.X[0] - m[0], y = p.X[1] - m[1], z = p.X[2] - m[2]; xx += x * x; xz += x * z; zz += z * z; xy += x * y; zy += z * y; } const D = xx * zz - xz * xz || 1e-12, a = (xy * zz - zy * xz) / D, b = (zy * xx - xy * xz) / D, n = norm([-a, 1, -b]); best = { k: S.length, n, d: dot(n, m) }; } return best.n[1] > 0.998 && best.k >= 30 ? best : null;
}
// найти уже известные точки в кадрах, где их дорожка прервалась: так замыкается круг и пропадает накопленный уход
const warped = new Float32Array(TS * TS), look = new Float32Array(PS * PS);
function rematch(M, K, plane, { lvl, r, minN }) {
  let add = 0, tried = 0; const n = K.length, sc = 1 << lvl, o = (1 / sc - 1) / 2, w = K[0].P[lvl].w, h = K[0].P[lvl].h;
  for (const p of M.pts) if (p.on) {
    const flat = plane && abs(dot(plane.n, p.X) - plane.d) < 0.02 * plane.dist; let ref = -1, bs = 9; const C = p.c.map(i => { const c = M.C[i]; return norm([c[0] - p.X[0], c[1] - p.X[1], c[2] - p.X[2]]); }); const m = norm([0, 1, 2].map(k => C.reduce((s, v) => s + v[k], 0))); C.forEach((v, k) => { const s = 1 - (flat ? dot(v, plane.n) : dot(v, m)); if (s < bs) { bs = s; ref = p.c[k]; } }); const N = flat ? plane.n : m, D = dot(N, p.X), have = new Set(p.c), fresh = [];
    for (let i = 0; i < n; i++) {
      if (have.has(i)) continue; const Ci = M.C[i], v = norm([Ci[0] - p.X[0], Ci[1] - p.X[1], Ci[2] - p.X[2]]); if (dot(v, N) < (flat ? 0.2 : 0.9)) continue; const q = project(M, i, p.X); if (!q || q[0] < 14 || q[1] < 14 || q[0] > M.cx * 2 - 14 || q[1] > M.cy * 2 - 14) continue; tried++;
      // рисунок точки, каким он должен выглядеть из этого кадра
      let bad = false; const px = q[0] / sc + o, py = q[1] / sc + o, im = K[ref].P[lvl]; for (let j = 0, z = 0; j < TS && !bad; j++) for (let k = 0; k < TS; k++, z++) { const d = ray(M, i, (px + k - HW - 1 - o) * sc, (py + j - HW - 1 - o) * sc), t = (D - dot(N, Ci)) / dot(N, d); if (!(t > 0)) { bad = true; break; } const e = project(M, ref, [Ci[0] + d[0] * t, Ci[1] + d[1] * t, Ci[2] + d[2] * t]); if (!e) { bad = true; break; } const x = e[0] / sc + o, y = e[1] / sc + o, x0 = floor(x), y0 = floor(y); if (x0 < 0 || y0 < 0 || x0 >= im.w - 1 || y0 >= im.h - 1) { bad = true; break; } const f = x - x0, g = y - y0, b = y0 * im.w + x0; warped[z] = (im.d[b] * (1 - f) + im.d[b + 1] * f) * (1 - g) + (im.d[b + im.w] * (1 - f) + im.d[b + im.w + 1] * f) * g; }
      if (bad) continue; const H = setTemplate(warped); if (!H || H[2] + H[0] < 800) continue; let tt = 0; for (let z = 0; z < PS * PS; z++) tt += Tg[z] * Tg[z]; let best = minN, bx = 0, by = 0; const J = K[i].P[lvl];
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (!patch(J, px + dx, py + dy, HW, look)) continue; let s = 0, ss = 0, st = 0; for (let z = 0; z < PS * PS; z++) { const a = look[z]; s += a; ss += a * a; st += a * Tg[z]; } const c = st / sqrt(tt * max(1, ss - s * s / (PS * PS))); if (c > best) { best = c; bx = px + dx; by = py + dy; } }
      if (best <= minN) continue; const a = align(J, bx, by, 10, H); if (!a || hypot(a[0] - bx, a[1] - by) > 1.5) continue; fresh.push([i, (a[0] - o) * sc, (a[1] - o) * sc]);
    }
    if (fresh.length) { add += fresh.length; const all = p.c.map((c, k) => [c, p.u[2 * k], p.u[2 * k + 1]]).concat(fresh).sort((a, b) => a[0] - b[0]); p.c = all.map(a => a[0]); p.u = all.flatMap(a => [a[1], a[2]]); }
  } return [add, tried];
}

// ---------- положение камеры по всей съёмке ----------
export function solve(T, { log = () => { }, progress = () => { } } = {}) {
  const K = T.keys, n = K.length; if (n < 8) return null; const kf = new Map(K.map((k, i) => [k.i, i])), tracks = new Map();
  for (const [fi, i] of kf) { const F = T.frames[fi]; for (let q = 0; q < F.id.length; q++) { let p = tracks.get(F.id[q]); if (!p) tracks.set(F.id[q], p = { id: F.id[q], X: [0, 0, 0], on: false, c: [], u: [] }); p.c.push(i); p.u.push(F.xy[2 * q], F.xy[2 * q + 1]); } }
  const M = { R: K.map(k => k.R), C: K.map(k => { const f = [k.R[6], k.R[7], k.R[8]]; return [-f[0], -f[1], -f[2]]; }), f: T.f, f0: T.f, k1: 0, cx: T.w / 2, cy: T.h / 2, pts: [...tracks.values()].filter(p => p.c.length >= 3) };
  // гироскоп связывает и соседние кадры, и далёкие; J — как поворот зависит от постоянной ошибки датчика
  const lag = delay(T, T.f); let G = null; M.b = [0, 0, 0]; const gyro = () => { if (G && hypot(...M.b.map((v, a) => v - G.b[a])) < 5e-4) return G.g; const b = M.b, g = []; for (const st of [1, 6, 24]) for (let i = 0; i + st < n; i++) { const t0 = K[i].t + lag, t1 = K[i + st].t + lag, dt = t1 - t0, R = T.imu.rot(t0, t1, b), J = new Array(9); for (let a = 0; a < 3; a++) { const c = [...b]; c[a] += 1e-3; const v = logm(mul(T.imu.rot(t0, t1, c), tr(R))); for (let k = 0; k < 3; k++) J[3 * k + a] = v[k] * 1e3; } g.push({ i, j: i + st, R, J, b, w: 1 / (0.0025 ** 2 + (0.0004 * dt) ** 2) }); } G = { b, g }; return g; };
  log(`датчик отстаёт на ${Math.round(lag * 1000)} мс`);
  const count = () => M.pts.reduce((s, p) => s + p.on, 0), tell = (t, e0) => log(`${t}: точек ${count()}/${M.pts.length}, ошибка ${e0.toFixed(2)} → ${median(errors(M)).toFixed(2)} px, f ${(M.f / max(T.w, T.h)).toFixed(3)}, k1 ${M.k1.toFixed(3)}, гироскоп ${M.b.map(v => v.toFixed(4)).join(' ')}`);
  const step = (thr, o) => { for (const p of M.pts) triangulate(M, p, thr); const e0 = median(errors(M)); bundle(M, { gyro: gyro(), ...o }); tell('порог ' + thr, e0); };
  step(60, { sigma: 15, iters: 10, freeR: false, freeF: false }); progress(0.15); step(30, { sigma: 6, iters: 10, freeF: false }); step(12, { sigma: 3, iters: 10 }); progress(0.3);
  // верх — средняя сила тяжести за всю съёмку: шаги и дрожь в среднем пропадают
  const upright = () => { const s = [0, 0, 0]; K.forEach((k, i) => { const a = T.imu.mean(k.t + lag - 0.25, k.t + lag + 0.25); if (a) appT(M.R[i], a).forEach((v, c) => { s[c] += v; }); }); if (hypot(...s) > 1) turnWorld(M, between(norm(s), [0, 1, 0])); };
  step(6, { sigma: 1.5, iters: 8 }); prune(M, 3); upright();
  const world = () => { const O = center(M), dist = M.C.reduce((s, c) => s + hypot(c[0] - O[0], c[1] - O[1], c[2] - O[2]), 0) / n, pl = table(M, O, dist); if (pl) { pl.dist = dist; } return { O, dist, plane: pl }; };
  let W = world(); log(W.plane ? `стол: ${W.plane.k} точек, наклон ${(Math.acos(min(1, W.plane.n[1])) * 57.3).toFixed(1)}°` : 'стол не найден');
  for (const [lvl, r, minN, sig, px] of [[1, 8, 0.8, 4, 8], [0, 5, 0.75, 1.5, 3], [0, 3, 0.75, 1, 2]]) {
    const [a, b] = rematch(M, K, W.plane, { lvl, r, minN }); let e0 = median(errors(M)); bundle(M, { gyro: gyro(), sigma: sig, iters: 10 }); prune(M, px); tell(`узнавание ${a} из ${b}`, e0); progress(0.4 + 0.15 * (3 - lvl - r / 8)); if (px > 2) for (const p of M.pts) if (!p.on && p.c.length >= 3) triangulate(M, p, px); upright(); W = world();
  }
  if (W.plane) turnWorld(M, between(W.plane.n, [0, 1, 0])); W = world();
  // первый кадр смотрит на предмет спереди: в игре это лицевая сторона
  { const a = -atan2(M.C[0][0] - W.O[0], M.C[0][2] - W.O[2]); turnWorld(M, [cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a)]); W = world(); } return Object.assign(M, W, { lag, err: median(errors(M)), seen: K.map((_, i) => M.pts.reduce((s, p) => s + (p.on && p.c.includes(i) ? 1 : 0), 0)) });
}
