// Процедурные бесшовные текстуры стола: R — тон (0 тёмный … 1 светлый), G — шероховатость; карта нормалей из рельефа.
const { sin, cos, abs, floor, sqrt, PI, min, max, imul, pow } = Math;
const N = 768;
const hh = (x, y, s) => { let n = imul(x, 374761393) ^ imul(y, 668265263) ^ imul(s, 982451653); n = imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) & 0xffff) / 65535; };
const pn = (x, y, px, py, s) => { // значение-шум с периодом px,py
  let i = floor(x), j = floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const i0 = ((i % px) + px) % px, i1 = (i0 + 1) % px, j0 = ((j % py) + py) % py, j1 = (j0 + 1) % py;
  return (hh(i0, j0, s) * (1 - u) + hh(i1, j0, s) * u) * (1 - v) + (hh(i0, j1, s) * (1 - u) + hh(i1, j1, s) * u) * v;
};
const ss = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const fr = x => x - floor(x);

// (u,v) в 0..1 -> [тон, шероховатость, рельеф]
const GEN = {
  planks: { bump: 5, scale: 0.2, f: (u, v) => {
    const n = 5, r = floor(v * n), y = fr(v * n), s = r * 7 + 3, du = u + hh(r, 1, 5);
    const wob = pn(du * 4, v * n * 2, 4, n * 2, s) * 0.5 + pn(du * 9, v * 40, 9, 40, s) * 0.12;
    const rings = 0.5 + 0.5 * sin((y * 2.2 + wob * 2.4 + hh(r, 3, 1) * 5) * 9), fine = pn(du * 14, v * 420, 14, 420, s), por = pn(du * 40, v * 300, 40, 300, s + 1);
    const gap = min(y, 1 - y) * 768 / n, g = ss(1, 4.5, gap), jx = fr(du + 0.5), jg = ss(1, 4, min(jx, 1 - jx) * 768);
    const k = min(g, jg), t = (0.42 + 0.26 * hh(r, 9, 2) + 0.2 * rings * 0.8 + 0.24 * (fine - 0.5) - 0.3 * ss(0.78, 0.95, por)) * (0.25 + 0.75 * k);
    return [t, 0.46 + 0.2 * fine, k * 0.9 + rings * 0.05 + fine * 0.09 - 0.1 * ss(0.78, 0.95, por)];
  } },
  slab: { bump: 2.2, scale: 0.2, f: (u, v) => {
    const w = pn(u * 2, v * 3, 2, 3, 11) * 1.6 + pn(u * 5, v * 7, 5, 7, 12) * 0.35, a = sin((v * 3 + w * 0.75) * 2 * PI * 5), fine = pn(u * 10, v * 380, 10, 380, 13), k = pn(u * 3, v * 5, 3, 5, 14);
    return [0.3 + 0.34 * pow(0.5 + 0.5 * a, 1.6) + 0.22 * k + 0.2 * (fine - 0.5), 0.3 + 0.14 * fine, a * 0.05 + fine * 0.1];
  } },
  linen: { bump: 5.5, scale: 0.34, f: (u, v) => {
    const n = 110, x = u * n, y = v * n, i = floor(x), j = floor(y), a = fr(x) - 0.5, b = fr(y) - 0.5, over = (i + j) & 1;
    const wx = 0.75 + 0.5 * pn(i, v * 14, n, 14, 4), wy = 0.75 + 0.5 * pn(u * 14, j, 14, n, 5);
    const hx = sqrt(max(0, 1 - pow(a * 2 / wx, 2))) * (over ? 1 : 0.55 + abs(b)), hy = sqrt(max(0, 1 - pow(b * 2 / wy, 2))) * (over ? 0.55 + abs(a) : 1);
    const h = max(hx, hy); return [0.36 + 0.4 * h + 0.24 * (hx > hy ? hh(i, floor(v * 20), 7) : hh(floor(u * 20), j, 8)) - 0.1, 0.95, h];
  } },
  knit: { bump: 7, scale: 0.3, f: (u, v) => {
    const c = 18, r = 24, x = u * c, i = floor(x), a = fr(x) - 0.5; let h = 0, id = 0;
    for (const s of [-1, 1]) for (let q = -1; q <= 1; q++) { const y = v * r, j = floor(y) + q, b = y - j - 0.5, px = a - s * 0.235, X = px * 0.88 - s * b * 0.36, Y = s * px * 0.5 + b * 0.8, d = pow(X / 0.25, 2) + pow(Y / 0.74, 2); const e = sqrt(max(0, 1 - d)) * (1 - 0.13 * (b + 0.5)); if (e > h) { h = e; id = hh(i, ((j % r) + r) % r, 3); const st = 0.5 + 0.5 * sin((X * 1.0 + Y * 0.35) * 60); h = e * (0.93 + 0.07 * st); } }
    return [0.12 + 0.72 * h + 0.1 * id, 0.97, h];
  } },
  marble: { bump: 0.35, scale: 0.17, f: (u, v) => {
    const wx = pn(u * 3, v * 3, 3, 3, 21) + 0.5 * pn(u * 7, v * 7, 7, 7, 22) + 0.25 * pn(u * 15, v * 15, 15, 15, 23), wy = pn(u * 3, v * 3, 3, 3, 24) + 0.5 * pn(u * 7, v * 7, 7, 7, 25);
    const X = u * 3 + wx * 1.2, Y = v * 3 + wy * 1.2, a = 1 - abs(pn(X, Y, 999, 999, 0) * 2 - 1);
    const p = abs(sin((u + v + wx * 0.85) * 2 * PI)), q = abs(sin((2 * u - v + wy * 0.9) * 2 * PI)), vein = max(1 - ss(0, 0.13, p), 0.7 * (1 - ss(0, 0.06, q)));
    return [0.93 - 0.5 * vein * (0.4 + 0.6 * pn(u * 6, v * 6, 6, 6, 27)) - 0.12 * wx * 0.6 + 0 * a, 0.14 + 0.1 * vein, 0.5 - vein * 0.2];
  } },
  cork: { bump: 2.4, scale: 0.24, f: (u, v) => {
    const n = 46, x = u * n, y = v * n, i = floor(x), j = floor(y); let d1 = 9, d2 = 9, id = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const I = ((i + a) % n + n) % n, J = ((j + b) % n + n) % n, dx = i + a + hh(I, J, 1) - x, dy = j + b + hh(I, J, 2) - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = hh(I, J, 3); } else if (d < d2) d2 = d; }
    const e = sqrt(d2) - sqrt(d1), k = ss(0, 0.22, e), f = pn(u * 200, v * 200, 200, 200, 4), dark = id > 0.9 ? 0.4 : 0;
    return [(0.45 + 0.42 * id - dark) * (0.62 + 0.38 * k) + 0.14 * (f - 0.5), 0.88, k * 0.6 + f * 0.3 - dark * 0.8];
  } },
};
const cache = {};
export function tableTexture(id) {
  if (cache[id]) return cache[id];
  const g = GEN[id], H = new Float32Array(N * N), A = new Uint8Array(N * N * 4), B = new Uint8Array(N * N * 4);
  for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) { const r = g.f(x / N, y / N); A[q * 4] = max(0, min(255, r[0] * 255)); A[q * 4 + 1] = max(0, min(255, r[1] * 255)); A[q * 4 + 3] = 255; H[q] = r[2]; }
  for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) {
    const dx = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * g.bump, dy = (H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]) * g.bump, l = 1 / sqrt(dx * dx + dy * dy + 4);
    B[q * 4] = (-dx * l * 0.5 + 0.5) * 255; B[q * 4 + 1] = (-dy * l * 0.5 + 0.5) * 255; B[q * 4 + 2] = (2 * l * 0.5 + 0.5) * 255; B[q * 4 + 3] = 255;
  }
  return cache[id] = { N, tone: A, normal: B, scale: g.scale };
}
export const TEXTURES = [
  { id: 'planks', light: 'lamp' }, { id: 'slab', light: 'lamp' }, { id: 'knit', light: 'candle' },
  { id: 'linen', light: 'morning' }, { id: 'marble', light: 'sunset' }, { id: 'cork', light: 'morning' },
];
export const COLORS = [
  { id: 'honey', c: '#c98a4b' }, { id: 'walnut', c: '#80502f' }, { id: 'cherry', c: '#93463a' }, { id: 'cream', c: '#e6d2ae' }, { id: 'sage', c: '#8d9a6d' },
  { id: 'rose', c: '#c98c80' }, { id: 'blueberry', c: '#50506e' }, { id: 'cocoa', c: '#4e372c' },
];
