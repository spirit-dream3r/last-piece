// Сканер: фото -> контур -> объём -> ТЗ. Всё считается на телефоне, без сети.
import * as THREE from 'three';
import { smin, smax, profile } from './models.js';
const { sqrt, abs, max, min, floor, ceil, round, sin, cos, exp, PI, hypot } = Math;

// ---------- отделение предмета от фона ----------
export const feat = (d, i) => { const r = d[i], g = d[i + 1], b = d[i + 2]; return [(r + g + b) / 3 * 0.55, (r - g) * 1.15, ((r + g) / 2 - b) * 1.0]; };
export function kmeans(F, idx, K, it = 5) {
  if (!idx.length) return [];
  const C = []; for (let k = 0; k < K; k++) { const i = idx[floor((k + 0.5) / K * idx.length)]; C.push([F[i * 3], F[i * 3 + 1], F[i * 3 + 2]]); }
  for (let t = 0; t < it; t++) { const S = C.map(() => [0, 0, 0, 0]); for (const i of idx) { let b = 0, bd = 1e9; for (let k = 0; k < K; k++) { const e = (F[i * 3] - C[k][0]) ** 2 + (F[i * 3 + 1] - C[k][1]) ** 2 + (F[i * 3 + 2] - C[k][2]) ** 2; if (e < bd) { bd = e; b = k; } } const s = S[b]; s[0] += F[i * 3]; s[1] += F[i * 3 + 1]; s[2] += F[i * 3 + 2]; s[3]++; } S.forEach((s, k) => { if (s[3]) C[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; }); }
  return C;
}
export const nearest = (F, i, C) => { let b = 1e9; for (const c of C) { const e = (F[i * 3] - c[0]) ** 2 + (F[i * 3 + 1] - c[1]) ** 2 + (F[i * 3 + 2] - c[2]) ** 2; if (e < b) b = e; } return sqrt(b); };

// расстояние до фона с учётом тени: тень — тот же цвет стола, только темнее
const toBack = (F, i, C) => { const x = F[i * 3], y = F[i * 3 + 1], z = F[i * 3 + 2]; let b = 1e9; for (const c of C) { const e = sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2); if (e < b) b = e; const k = max(0.42, min(1, (x * c[0] + y * c[1] + z * c[2]) / (c[0] ** 2 + c[1] ** 2 + c[2] ** 2 + 1e-6))), q = sqrt((x - k * c[0]) ** 2 + (y - k * c[1]) ** 2 + (z - k * c[2]) ** 2) * 1.5 + (1 - k) * SH; if (q < b) b = q; } return b; };
const SH = 13;
export function segment(img, { sens = 0, hints = null, rounds = 2 } = {}) {
  const { width: w, height: h, data } = img, n = w * h, F = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const f = feat(data, i * 4); F[i * 3] = f[0]; F[i * 3 + 1] = f[1]; F[i * 3 + 2] = f[2]; }
  const ring = [], core = [], bw = max(3, round(min(w, h) * 0.025));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if ((x < bw || y < bw || x >= w - bw || y >= h - bw) && (x + y) % 2 === 0) ring.push(i); if (((x / w - 0.5) / 0.3) ** 2 + ((y / h - 0.5) / 0.32) ** 2 < 1) core.push(i); }
  const B = kmeans(F, ring, 7); let spread = 0; for (const i of ring) spread += nearest(F, i, B); spread = spread / ring.length;
  const dB = new Float32Array(n); for (let i = 0; i < n; i++) dB[i] = toBack(F, i, B);
  const thr = max(7, spread * 2.4); let fgI = core.filter(i => dB[i] > thr); if (fgI.length < core.length * 0.03) return null;
  let S = new Float32Array(n), mask;
  for (let r = 0; r < rounds; r++) {
    const G = kmeans(F, fgI, 6), U = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, c = ((x / w - 0.5) / 0.5) ** 2 + ((y / h - 0.5) / 0.5) ** 2;
      let u = max(-1, min(1.6, (dB[i] - nearest(F, i, G)) / 16)) + max(-1.2, min(2.4, (dB[i] - thr) / 7)) - 0.55 * c * c + sens; if (x < 2 || y < 2 || x > w - 3 || y > h - 3) u = -3;
      if (hints && hints[i]) u = hints[i] * 6; U[i] = max(-3.2, min(3.2, u)); S[i] = Math.tanh(U[i]);
    }
    // сглаживание с учётом границ цвета
    const ew = (a, b) => exp(-((F[a * 3] - F[b * 3]) ** 2 + (F[a * 3 + 1] - F[b * 3 + 1]) ** 2 + (F[a * 3 + 2] - F[b * 3 + 2]) ** 2) / 260);
    const Wx = new Float32Array(n), Wy = new Float32Array(n); for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; Wx[i] = ew(i, i + 1); Wy[i] = ew(i, i + w); }
    for (let t = 0; t < 14; t++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; S[i] = Math.tanh(U[i] * 0.55 + 0.85 * (Wx[i] * S[i + 1] + Wx[i - 1] * S[i - 1] + Wy[i] * S[i + w] + Wy[i - w] * S[i - w])); }
    mask = new Uint8Array(n); for (let i = 0; i < n; i++) mask[i] = S[i] > 0 ? 1 : 0;
    fgI = []; for (let i = 0; i < n; i += 2) if (mask[i]) fgI.push(i); if (fgI.length < 20) return null;
  }
  return clean(mask, w, h);
}
function label(mask, w, h, v) {
  const L = new Int32Array(w * h), C = [null], st = [];
  for (let s = 0; s < w * h; s++) if (mask[s] === v && !L[s]) { const id = C.length, c = { n: 0, near: 1e9, edge: false }; C.push(c); L[s] = id; st.push(s); while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; c.n++; c.near = min(c.near, hypot(x / w - 0.5, y / h - 0.5)); if (!x || !y || x === w - 1 || y === h - 1) c.edge = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, q = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && mask[q] === v && !L[q]) { L[q] = id; st.push(q); } } } }
  return { L, C };
}
export function clean(mask, w, h) {
  let { L, C } = label(mask, w, h, 1), b = 0, bs = 0; C.forEach((c, i) => { if (c) { const s = c.n * exp(-c.near * 5); if (s > bs) { bs = s; b = i; } } }); if (!b || C[b].n < w * h * 0.004) return null;
  const m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = L[i] === b ? 1 : 0; const area = C[b].n;
  const H = label(m, w, h, 0); for (let i = 0; i < m.length; i++) if (!m[i]) { const c = H.C[H.L[i]]; if (!c.edge && c.n < area * 0.012) m[i] = 1; }
  return m;
}
export function bbox(m, w, h) { let x0 = w, y0 = h, x1 = -1, y1 = -1, a = 0, sx = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { a++; sx += x; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); } return { x0, y0, x1: x1 + 1, y1: y1 + 1, w: x1 + 1 - x0, h: y1 + 1 - y0, area: a, mx: sx / a + 0.5 }; }

// знаковое расстояние до контура, минус внутри
function edt(f, w, h) {
  const n = max(w, h), v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n), o = new Float64Array(n), D = Float64Array.from(f);
  const run = L => { let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < L; q++) { let s; do { const r = v[k]; s = (g[q] + q * q - g[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < L; q++) { while (z[k + 1] < q) k++; o[q] = (q - v[k]) ** 2 + g[v[k]]; } };
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) g[y] = D[y * w + x]; run(h); for (let y = 0; y < h; y++) D[y * w + x] = o[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) g[x] = D[y * w + x]; run(w); for (let x = 0; x < w; x++) D[y * w + x] = o[x]; } return D;
}
export function signed(m, w, h) {
  const a = edt(Array.from(m, v => v ? 0 : 1e9), w, h), b = edt(Array.from(m, v => v ? 1e9 : 0), w, h), d = new Float32Array(w * h); for (let i = 0; i < d.length; i++) d[i] = m[i] ? 0.5 - sqrt(b[i]) : sqrt(a[i]) - 0.5;
  // лёгкое размытие убирает ступеньки пикселей
  const t = new Float32Array(d.length); for (let r = 0; r < 2; r++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; t[i] = (d[y * w + max(0, x - 1)] + 2 * d[i] + d[y * w + min(w - 1, x + 1)]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = (t[max(0, y - 1) * w + x] + 2 * t[y * w + x] + t[min(h - 1, y + 1) * w + x]) / 4; }
  return { w, h, d, at(x, y) { x -= 0.5; y -= 0.5; const X = max(0, min(w - 1.001, x)), Y = max(0, min(h - 1.001, y)), i = X | 0, j = Y | 0, u = X - i, v = Y - j, q = j * w + i; return (d[q] * (1 - u) + d[q + 1] * u) * (1 - v) + (d[q + w] * (1 - u) + d[q + w + 1] * u) * v + hypot(x - X, y - Y); } };
}

// ---------- поле объёма ----------
function sample(f, b, h) { const m = 3 * h, o = [b[0] - m, b[1] - m, b[2] - m], n = [0, 1, 2].map(i => ceil((b[i + 3] - b[i] + 2 * m) / h) + 1), d = new Float32Array(n[0] * n[1] * n[2]); let q = 0; for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) d[q++] = f(o[0] + i * h, o[1] + j * h, o[2] + k * h); return { n, o, h, d }; }
export function gridFn(g) {
  const { n: [X, Y, Z], o, h, d } = g, sz = X * Y, ih = 1 / h;
  return (x, y, z) => {
    const fx = (x - o[0]) * ih, fy = (y - o[1]) * ih, fz = (z - o[2]) * ih, a = max(0, min(X - 1.001, fx)), b = max(0, min(Y - 1.001, fy)), c = max(0, min(Z - 1.001, fz)), i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, q = k * sz + j * X + i;
    const p = (d[q] * (1 - u) + d[q + 1] * u) * (1 - v) + (d[q + X] * (1 - u) + d[q + X + 1] * u) * v, r = (d[q + sz] * (1 - u) + d[q + sz + 1] * u) * (1 - v) + (d[q + sz + X] * (1 - u) + d[q + sz + X + 1] * u) * v;
    return p * (1 - w) + r * w + (abs(fx - a) + abs(fy - b) + abs(fz - c)) * h * 0.7;
  };
}
export function blurGrid(g, times) { const { n: [X, Y, Z], d } = g, t = new Float32Array(d.length); for (let r = 0; r < times; r++) for (const [s, N, div] of [[1, X, 1], [X, Y, X], [X * Y, Z, X * Y]]) { for (let q = 0; q < d.length; q++) { const c = floor(q / div) % N; t[q] = (d[c ? q - s : q] + 2 * d[q] + d[c < N - 1 ? q + s : q]) / 4; } d.set(t); } }

const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];

// Одно фото: ищем ось вращения; что не вписалось в тело вращения — ручки и носики.
export function buildQuick(mask, w, h) {
  const b = bbox(mask, w, h), s = 2.1 / max(b.h, b.w * 0.95), rows = [];
  const runAt = (y, x) => { let a = x | 0; if (!mask[y * w + a]) return null; let l = a, r = a; while (l > 0 && mask[y * w + l - 1]) l--; while (r < w - 1 && mask[y * w + r + 1]) r++; return [l, r + 1]; };
  let best = null; for (let c = b.x0 + b.w * 0.2; c <= b.x1 - b.w * 0.2; c += 0.5) { let a = 0; for (let y = b.y0; y < b.y1; y++) { const r = runAt(y, c); if (r) a += 2 * min(c - r[0], r[1] - c); } if (!best || a > best.a) best = { a, c }; }
  const ax = best.c, rad = []; for (let y = b.y0; y < b.y1; y++) { const r = runAt(y, ax); rad.push(r ? max(0, min(ax - r[0], r[1] - ax)) : 0); }
  const med = rad.map((_, i) => median(rad.slice(max(0, i - 4), i + 5).concat(rad[i]))), sm = med.map((_, i) => { let q = 0, k = 0; for (let e = -2; e <= 2; e++) if (med[i + e] !== undefined) { q += med[i + e]; k++; } return q / k; });
  const sym = best.a / b.area, revolve = sym > 0.77;
  // отростки
  let res = null, resArea = 0; if (revolve) {
    const R = new Uint8Array(w * h); for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) if (mask[y * w + x] && abs(x + 0.5 - ax) > sm[y - b.y0] + 1.2) R[y * w + x] = 1;
    const { L, C } = label(R, w, h, 1); C.forEach((c, i) => { if (c && c.n > b.area * 0.018) { c.ok = true; resArea += c.n; } });
    if (resArea) { for (let i = 0; i < R.length; i++) R[i] = L[i] && C[L[i]].ok ? 1 : 0; const T = R.slice(); for (let t = 0; t < 4; t++) { const P = T.slice(); for (let i = w; i < T.length - w; i++) if (!P[i] && mask[i] && (P[i - 1] || P[i + 1] || P[i - w] || P[i + w])) T[i] = 1; } res = signed(T, w, h); }
  }
  const Y = y => (b.y1 - y) * s, H = b.h * s, half = b.w * s; let f, bd;
  const depthOf = sd => { const v = []; for (let i = 0; i < sd.d.length; i++) if (sd.d[i] < -1) v.push(-sd.d[i]); v.sort((a, c) => a - c); return max(1.5, v[floor(v.length * 0.97)] || 2); };
  if (revolve) {
    const pts = [], N = 22; for (let i = 0; i <= N; i++) { const k = min(b.h - 1, round(i / N * (b.h - 1))); pts.push([i / N * H, max(0.02, sm[b.h - 1 - k] * s)]); }
    const P = profile(pts), rho = res ? depthOf(res) * 1.05 : 0, rm = max(...sm) * s; f = (x, y, z) => { let d = P(x, y, z); if (res) { const e = res.at(x / s + ax, b.y1 - y / s), q = hypot(z / s, max(0, rho + min(e, rho))) - rho; d = smin(d, (e > 0 ? hypot(e, max(0, abs(z / s) - rho * 0.7)) : q) * s * 0.9, 0.07); } return d; };
    bd = [(b.x0 - ax) * s, 0, -rm, (b.x1 - ax) * s, H, rm];
  } else {
    const sd = signed(mask, w, h), rho = depthOf(sd), cx = (b.x0 + b.x1) / 2; f = (x, y, z) => { const e = sd.at(x / s + cx, b.y1 - y / s), t = max(0, rho + e), zz = abs(z / s); return (e > 0 ? hypot(e, max(0, zz - 0.1)) : hypot(zz, t) - rho) * s * 0.92; };
    bd = [-half / 2, 0, -rho * s, half / 2, H, rho * s];
  }
  const cx = revolve ? ax : (b.x0 + b.x1) / 2, g = sample(f, bd, 0.036); blurGrid(g, 1);
  // эллипс кромки: снято чуть сверху
  const top = sm.slice(0, floor(b.h * 0.3)), rt = max(...top); let cut = 0, dome = false; if (revolve) { let k = 0; while (k < top.length && top[k] < rt * 0.955) k++; dome = k > rt * 0.6; cut = min(0.3, k / b.h); }
  const wide = revolve ? (sm[min(b.h - 1, floor(b.h * (cut + 0.04)))] || 0) / max(...sm) : 0;
  return { kind: revolve ? (resArea ? 'revolve+' : 'revolve') : 'free', sym, grid: g, bounds: bd, H, cut: wide > 0.62 && !dome ? cut : 0, open: wide > 0.62 && !dome, views: [{ phi: 0, el: 0, a0: cx / w, a1: 1 / (s * w), b0: b.y1 / h, b1: -1 / (s * h) }] };
}

// Обход: пересечение силуэтов со всех сторон.
export function buildHull(shots) {
  const V = shots.map(q => { const b = bbox(q.mask, q.w, q.h); return { ...q, src: q, b, sd: signed(q.mask, q.w, q.h), r: [cos(q.phi), 0, -sin(q.phi)], u: [-sin(q.el) * sin(q.phi), cos(q.el), -sin(q.el) * cos(q.phi)] }; });
  const mh = median(V.map(v => v.b.h)), mean = f => V.reduce((a, v) => a + f(v), 0) / V.length, ax = mean(v => (v.b.x0 + v.b.x1) / 2), ay = mean(v => (v.b.y0 + v.b.y1) / 2);
  const hyp = [V.map(() => ({ cx: ax, cy: ay, s: mh / 2 })), V.map(v => ({ cx: v.b.mx, cy: (v.b.y0 + v.b.y1) / 2, s: v.b.h / 2 })), V.map(v => ({ cx: (v.b.x0 + v.b.x1) / 2, cy: (v.b.y0 + v.b.y1) / 2, s: v.b.h / 2 }))];
  const mw = max(...V.map(v => v.b.w / mh)) * 1.1, bd = [-mw, -1.25, -mw, mw, 1.25, mw], N = 30, st = [(bd[3] - bd[0]) / N, 2.5 / N, (bd[5] - bd[2]) / N], P = [];
  for (let k = 0; k <= N; k++) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) P.push([bd[0] + i * st[0], bd[1] + j * st[1], bd[2] + k * st[2]]);
  const ev = (v, c, p) => v.sd.at(c.cx + (p[0] * v.r[0] + p[2] * v.r[2]) * c.s, c.cy - (p[0] * v.u[0] + p[1] * v.u[1] + p[2] * v.u[2]) * c.s) / c.s;
  const vol = H => { let n = 0; for (const p of P) { let ok = 1; for (let i = 0; i < V.length; i++) if (ev(V[i], H[i], p) > 0) { ok = 0; break; } n += ok; } return n; };
  let C = null, bv = -1; for (const H of hyp) { const v = vol(H); if (v > bv) { bv = v; C = H.map(c => ({ ...c })); } }
  // подгоняем каждый кадр, чтобы силуэты лучше сошлись
  for (let r = 0; r < 2; r++) for (let i = 0; i < V.length; i++) { const Q = P.filter(p => { for (let j = 0; j < V.length; j++) if (j !== i && ev(V[j], C[j], p) > 0) return false; return true; }), cnt = c => { let n = 0; for (const p of Q) if (ev(V[i], c, p) <= 0) n++; return n; }; let b = cnt(C[i]); const q = mh * (r ? 0.015 : 0.035); for (const [dx, dy] of [[q, 0], [-q, 0], [0, q], [0, -q]]) { const c = { ...C[i], cx: C[i].cx + dx, cy: C[i].cy + dy }, n = cnt(c); if (n > b) { b = n; C[i] = c; } } }
  // противоположные силуэты зеркальны: если у одного площадь заметно меньше, контур снят с дырой
  if (V.length >= 6) { const ar = V.map((v, i) => v.b.area / C[i].s ** 2), bad = V.map((v, i) => V.some((u, j) => cos(u.phi - v.phi) < -0.985 && ar[i] < ar[j] * 0.9)); for (let i = V.length - 1; i >= 0; i--) if (bad[i] && V.length > 5) { V.splice(i, 1); C.splice(i, 1); } }
  // касательные к силуэтам дают гранёный бок: скругляем рёбра между соседними ракурсами
  const pairs = [], used = new Set(); V.forEach((v, i) => { if (used.has(i)) return; let m = -1; V.forEach((u, j) => { if (j > i && !used.has(j) && cos(u.phi - v.phi) < -0.985) m = j; }); used.add(i); if (m >= 0) used.add(m); pairs.push(m >= 0 ? [i, m] : [i]); });
  const np = pairs.length, kf = 4 * (1 - cos(PI / 2 / max(3, np))) / 0.65, E = new Float64Array(np);
  const f = (x, y, z) => {
    const p = [x, y, z]; let m1 = 9, m2 = 9, r = -9; for (let i = 0; i < np; i++) { const q = pairs[i]; let a = ev(V[q[0]], C[q[0]], p); if (q.length > 1) a = max(a, ev(V[q[1]], C[q[1]], p)); E[i] = a; if (a < m1) { m2 = m1; m1 = a; } else if (a < m2) m2 = a; }
    const k = max(0.004, min(0.3, -m2 * kf)); for (let i = 0; i < np; i++) r = i ? smax(r, E[i], k) : E[i]; return r;
  };
  const G = sample(f, bd, (bd[3] - bd[0]) / 74); blurGrid(G, 1);
  // габариты того, что получилось, и приведение к размеру стола
  const box = [9, 9, 9, -9, -9, -9]; let vox = 0; { const [X, Y, Z] = G.n; for (let k = 0, q = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++, q++) if (G.d[q] < 0) { vox++; [i, j, k].forEach((v, t) => { const e = G.o[t] + v * G.h; box[t] = min(box[t], e - G.h / 2); box[t + 3] = max(box[t + 3], e + G.h / 2); }); } }
  if (vox < 60) return null;
  const k = 2.1 / max(box[4] - box[1], (box[3] - box[0]) * 0.95, (box[5] - box[2]) * 0.95), c = [(box[0] + box[3]) / 2, box[1], (box[2] + box[5]) / 2];
  const g = { n: G.n, h: G.h * k, o: G.o.map((o, i) => (o - c[i]) * k), d: G.d.map(d => d * k) }, H = (box[4] - box[1]) * k, bounds = [(box[0] - c[0]) * k, 0, (box[2] - c[2]) * k, (box[3] - c[0]) * k, H, (box[5] - c[2]) * k];
  const views = V.map((v, i) => { const q = C[i], cr = c[0] * v.r[0] + c[2] * v.r[2], cu = c[0] * v.u[0] + c[1] * v.u[1] + c[2] * v.u[2]; return { phi: v.phi, el: v.el, a0: (q.cx + cr * q.s) / v.w, a1: q.s / k / v.w, b0: (q.cy - cu * q.s) / v.h, b1: -q.s / k / v.h }; });
  return { kind: 'hull', sym: 0, grid: g, bounds, H, ...topOf(g, bounds, H, mean(v => v.el)), views, items: V.map(v => v.src) };
}
// площадь сечения сверху: широкий верх — скорее всего, посуда. cut — сколько срезать: над кромкой силуэты дают лишний конус
export function topOf(g, bounds, H, el) {
  const gf = gridFn(g), sec = y => { let n = 0; for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) if (gf(bounds[0] + (i + 0.5) / 40 * (bounds[3] - bounds[0]), y, bounds[2] + (j + 0.5) / 40 * (bounds[5] - bounds[2])) < 0) n++; return n; };
  const S = [...Array(12)].map((_, i) => sec(H * (i + 0.5) / 12)), mx = max(...S), open = S[9] > mx * 0.5 && S[10] > mx * 0.33, R = sqrt(S[8] / 1600 * (bounds[3] - bounds[0]) * (bounds[5] - bounds[2]) / PI);
  return { open, cut: open ? max(0, min(0.3, R * Math.tan(el) / H * 0.95)) : 0 };
}

// ---------- атлас фотографий ----------
export function makeAtlas(items) { // {canvas, mask, w, h}
  const n = items.length, k = n === 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4, W = n === 1 ? 1024 : 2048, cw = floor(W / k), at = document.createElement('canvas'); at.width = at.height = W; const ag = at.getContext('2d'), cells = [];
  items.forEach((it, i) => {
    const b = bbox(it.mask, it.w, it.h), pd = 0.05, x0 = b.x0 / it.w - pd, x1 = b.x1 / it.w + pd, y0 = b.y0 / it.h - pd, y1 = b.y1 / it.h + pd;
    const mc = document.createElement('canvas'); mc.width = it.w; mc.height = it.h; const im = new ImageData(it.w, it.h); for (let y = 1; y < it.h - 1; y++) for (let x = 1; x < it.w - 1; x++) { const q = y * it.w + x; if (it.mask[q] && it.mask[q - 1] && it.mask[q + 1] && it.mask[q - it.w] && it.mask[q + it.w]) im.data[q * 4 + 3] = 255; } mc.getContext('2d').putImageData(im, 0, 0);
    const c = document.createElement('canvas'); c.width = c.height = cw; const g = c.getContext('2d'), dr = (src, sw, sh) => g.drawImage(src, x0 * sw, y0 * sh, (x1 - x0) * sw, (y1 - y0) * sh, 0, 0, cw, cw);
    g.imageSmoothingQuality = 'high'; dr(mc, it.w, it.h); g.globalCompositeOperation = 'source-in'; dr(it.canvas, it.canvas.width, it.canvas.height); g.globalCompositeOperation = 'destination-over';
    for (let s = cw / 2; s >= 1; s /= 2) { const t = document.createElement('canvas'); t.width = t.height = ceil(s); t.getContext('2d').drawImage(c, 0, 0, t.width, t.width); for (let r = 0; r < 4; r++) g.drawImage(t, 0, 0, cw, cw); }
    const X = i % k, Y = floor(i / k); ag.drawImage(c, X * cw, Y * cw); cells.push({ x: X * cw / W, y: Y * cw / W, s: cw / W, x0, y0, sx: 1 / (x1 - x0), sy: 1 / (y1 - y0) });
  });
  return { canvas: at, cells };
}
export function palette(items, K = 5) { const px = []; for (const it of items) { const c = document.createElement('canvas'); c.width = it.w; c.height = it.h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(it.canvas, 0, 0, it.w, it.h); const d = g.getImageData(0, 0, it.w, it.h).data; for (let i = 0; i < it.mask.length; i += 3) if (it.mask[i]) px.push(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); } const F = Float32Array.from(px), idx = [...Array(px.length / 3).keys()], C = kmeans(F, idx, K, 8), n = C.map(() => 0); for (const i of idx) { let b = 0, bd = 1e9; C.forEach((c, k) => { const e = (F[i * 3] - c[0]) ** 2 + (F[i * 3 + 1] - c[1]) ** 2 + (F[i * 3 + 2] - c[2]) ** 2; if (e < bd) { bd = e; b = k; } }); n[b]++; } return C.map((c, i) => ({ c, n: n[i] })).sort((a, b) => b.n - a.n).map(o => '#' + o.c.map(v => round(v).toString(16).padStart(2, '0')).join('')); }

// ---------- запись скана -> предмет игры ----------
export function makeRecord(shape, items, id) {
  const { canvas, cells } = makeAtlas(items), pal = palette(items); shape.views.forEach((v, i) => { const c = cells[i]; if (shape.persp) { const a = c.sx * c.s, b = c.sy * c.s; v.u = v.u.map((q, j) => a * q + (c.x - c.x0 * a) * v.z[j]); v.v = v.v.map((q, j) => b * q + (c.y - c.y0 * b) * v.z[j]); return; } v.a0 = c.x + (v.a0 - c.x0) * c.sx * c.s; v.a1 *= c.sx * c.s; v.b0 = c.y + (v.b0 - c.y0) * c.sy * c.s; v.b1 *= c.sy * c.s; });
  const nameKey = shape.kind === 'revolve+' && shape.open ? 'scan.mug' : shape.kind === 'revolve' && shape.open ? 'scan.glass' : 'scan.find'; // пока игрок не дал своё имя
  return { id, nameKey, kind: shape.kind, persp: !!shape.persp, shots: shape.frames || items.length, grid: shape.grid, bounds: shape.bounds, H: shape.H, views: shape.views, atlas: canvas.toDataURL('image/jpeg', 0.9), palette: pal, spec: { hollow: shape.open ? 'open' : 'closed', wall: 0.11, cut: shape.cut, depth: 1, finish: 'gloss', cm: 10, inner: lighten(pal) } };
}
const lighten = pal => { const L = c => { const v = parseInt(c.slice(1), 16); return (v >> 16) + ((v >> 8) & 255) + (v & 255); }; return [...pal].slice(0, 3).sort((a, b) => L(b) - L(a))[0]; };
export const loadAtlas = rec => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = rec.atlas; });

const SCAN_GLSL = `uniform sampler2D uAt;uniform vec4 uV[12],uT[12];uniform int uN;uniform vec3 uIn;uniform float uRo,uDz;
vec3 vw(int i,vec3 p){float a=uV[i].x,e=uV[i].y;float U=p.x*cos(a)-p.z*sin(a),W=-sin(e)*(p.x*sin(a)+p.z*cos(a))+p.y*cos(e);vec4 t=uT[i];return texture(uAt,vec2(t.x+U*t.y,t.z+W*t.w)).rgb;}`;
const SCAN_PAINT = `r=uRo;if(inner>.5){c=uIn*(.95+.1*ns(p*8.));}else{vec3 P=vec3(p.xy,p.z/uDz);float a=-9.,b=-9.;int i1=0,i2=0;for(int i=0;i<12;i++){if(i>=uN)break;float w=dot(n,vec3(sin(uV[i].x)*cos(uV[i].y),sin(uV[i].y),cos(uV[i].x)*cos(uV[i].y)));if(w>a){b=a;i2=i1;a=w;i1=i;}else if(w>b){b=w;i2=i;}}
 c=vw(i1,P);if(uN>1)c=mix(c,vw(i2,P),.5*(1.-smoothstep(0.,.22,a-b)));c=min(c*1.12,vec3(1.));}`;
// съёмка на видео: у каждого вида своя точка съёмки и настоящая перспектива
const FILM_GLSL = `uniform sampler2D uAt;uniform vec4 uV[12],uPx[12],uPy[12],uPz[12];uniform int uN;uniform vec3 uIn;uniform float uRo,uDz;
vec3 vw(int i,vec3 p){vec4 P=vec4(p,1.);return texture(uAt,vec2(dot(uPx[i],P),dot(uPy[i],P))/dot(uPz[i],P)).rgb*uV[i].w;}`;
const FILM_PAINT = SCAN_PAINT.replace(/float w=dot\(n,vec3\(.*?\)\)\);if/, 'float w=dot(n,normalize(uV[i].xyz-P));if');
export function toModel(rec, img) {
  const s = rec.spec, g0 = gridFn(rec.grid), dz = s.depth || 1, top = rec.H * (1 - s.cut), b = rec.bounds.slice(); b[4] = top; b[2] *= dz; b[5] *= dz;
  const raw = dz === 1 ? g0 : (x, y, z) => g0(x, y, z / dz) * min(1, dz), outer = (x, y, z) => smax(smax(raw(x, y, z), y - top, 0.05), 0.012 - y, 0.05), t = s.wall, lip = max(0.25, top - 0.4);
  const cavity = s.hollow === 'solid' ? null : s.hollow === 'open' ? (x, y, z) => max(raw(x, min(y, lip), z) + t, t + 0.02 - y) : (x, y, z) => outer(x, y, z) + t;
  const tex = new THREE.Texture(img); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const V = [], T = [], F = { uPx: [], uPy: [], uPz: [] }; for (let i = 0; i < 12; i++) { const v = rec.views[i] || rec.views[0]; if (rec.persp) { V.push(new THREE.Vector4(...v.c, v.g)); F.uPx.push(new THREE.Vector4(...v.u)); F.uPy.push(new THREE.Vector4(...v.v)); F.uPz.push(new THREE.Vector4(...v.z)); } else V.push(new THREE.Vector4(v.phi, v.el, 0, 0)); T.push(new THREE.Vector4(v.a0, v.a1, v.b0, v.b1)); }
  const film = rec.persp ? { uPx: { value: F.uPx }, uPy: { value: F.uPy }, uPz: { value: F.uPz } } : { uT: { value: T } };
  return { id: rec.id, key: rec.persp ? 'film' : 'scan', scan: rec, clay: s.finish === 'gloss' ? '#e6d0ad' : '#cf9a70', bounds: b, outer, cavity, sdf: cavity ? (x, y, z) => smax(outer(x, y, z), -cavity(x, y, z), 0.03) : outer, paint: rec.persp ? FILM_PAINT : SCAN_PAINT, glsl: rec.persp ? FILM_GLSL : SCAN_GLSL,
    uniforms: { uAt: { value: tex }, uV: { value: V }, ...film, uN: { value: min(12, rec.views.length) }, uIn: { value: new THREE.Color(s.inner) }, uRo: { value: s.finish === 'gloss' ? 0.24 : 0.75 }, uDz: { value: dz } } };
}
// цифры для технического задания
export function measure(model, rec) {
  const b = model.bounds, k = rec.spec.cm / (b[4] - b[1]), N = 44, st = [(b[3] - b[0]) / N, (b[4] - b[1]) / N, (b[5] - b[2]) / N]; let mat = 0, cav = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let q = 0; q < N; q++) { const x = b[0] + (i + 0.5) * st[0], y = b[1] + (j + 0.5) * st[1], z = b[2] + (q + 0.5) * st[2]; if (model.sdf(x, y, z) < 0) mat++; else if (model.cavity && model.cavity(x, y, z) < 0) cav++; }
  const u = st[0] * st[1] * st[2] * k ** 3; return { w: (b[3] - b[0]) * k, h: rec.spec.cm, d: (b[5] - b[2]) * k, wall: rec.spec.wall * k * 10, ml: cav * u, mass: mat * u * 2.3 };
}
