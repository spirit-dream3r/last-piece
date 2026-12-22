// Раскол предмета: поле расстояний -> ячейки Вороного с неровными краями -> сетка каждого осколка.
const { sqrt, abs, max, min, floor, ceil, imul } = Math;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = imul(a ^ (a >>> 15), 1 | a);
    t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const h3 = (x, y, z) => {
  let n = imul(x, 374761393) ^ imul(y, 668265263) ^ imul(z, 1274126177);
  n = imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) & 0xffff) / 65535;
};
export function noise3(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z);
  let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const a = h3(i, j, k) * (1 - u) + h3(i + 1, j, k) * u, b = h3(i, j + 1, k) * (1 - u) + h3(i + 1, j + 1, k) * u;
  const c = h3(i, j, k + 1) * (1 - u) + h3(i + 1, j, k + 1) * u, d = h3(i, j + 1, k + 1) * (1 - u) + h3(i + 1, j + 1, k + 1) * u;
  return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w;
}

export function buildGrid(model, h) {
  const b = model.bounds, m = 2.6 * h;
  const ox = b[0] - m, oy = b[1] - m, oz = b[2] - m;
  const nx = ceil((b[3] + m - ox) / h) + 1, ny = ceil((b[4] + m - oy) / h) + 1, nz = ceil((b[5] + m - oz) / h) + 1;
  const d = new Float32Array(nx * ny * nz), f = model.sdf, B = 4, reach = h * B * 0.87 * 1.4 + h * 2;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const c = f(ox + (i0 + 1.5) * h, oy + (j0 + 1.5) * h, oz + (k0 + 1.5) * h), far = abs(c) > reach;
    const i1 = min(i0 + B, nx), j1 = min(j0 + B, ny), k1 = min(k0 + B, nz);
    for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) {
      let q = (k * ny + j) * nx + i0;
      for (let i = i0; i < i1; i++, q++) d[q] = far ? c : f(ox + i * h, oy + j * h, oz + k * h);
    }
  }
  return { nx, ny, nz, ox, oy, oz, h, d };
}

export function surfaceNets(F, nx, ny, nz, ox, oy, oz, h) {
  const map = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], sy = nx, sz = nx * ny;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) {
    let q = k * sz + j * sy;
    for (let i = 0; i < nx - 1; i++, q++) {
      const a = F[q], b = F[q + 1], c = F[q + sy], d = F[q + sy + 1], e = F[q + sz], f = F[q + sz + 1], g = F[q + sz + sy], o = F[q + sz + sy + 1];
      const n = (a < 0) + (b < 0) + (c < 0) + (d < 0) + (e < 0) + (f < 0) + (g < 0) + (o < 0);
      if (n === 0 || n === 8) continue;
      let x = 0, y = 0, z = 0, m = 0, t;
      if ((a < 0) !== (b < 0)) { x += a / (a - b); m++; }
      if ((c < 0) !== (d < 0)) { x += c / (c - d); y++; m++; }
      if ((e < 0) !== (f < 0)) { x += e / (e - f); z++; m++; }
      if ((g < 0) !== (o < 0)) { x += g / (g - o); y++; z++; m++; }
      if ((a < 0) !== (c < 0)) { y += a / (a - c); m++; }
      if ((b < 0) !== (d < 0)) { y += b / (b - d); x++; m++; }
      if ((e < 0) !== (g < 0)) { y += e / (e - g); z++; m++; }
      if ((f < 0) !== (o < 0)) { y += f / (f - o); x++; z++; m++; }
      if ((a < 0) !== (e < 0)) { z += a / (a - e); m++; }
      if ((b < 0) !== (f < 0)) { z += b / (b - f); x++; m++; }
      if ((c < 0) !== (g < 0)) { z += c / (c - g); y++; m++; }
      if ((d < 0) !== (o < 0)) { z += d / (d - o); x++; y++; m++; }
      t = 1 / m; map[q] = P.length / 3;
      P.push(ox + (i + x * t) * h, oy + (j + y * t) * h, oz + (k + z * t) * h);
    }
  }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) { const t = b; b = d; d = t; }
    const D = (p, q) => (P[p * 3] - P[q * 3]) ** 2 + (P[p * 3 + 1] - P[q * 3 + 1]) ** 2 + (P[p * 3 + 2] - P[q * 3 + 2]) ** 2;
    if (D(a, c) <= D(b, d)) I.push(a, b, c, a, c, d); else I.push(a, b, d, b, c, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = k * sz + j * sy + i, s = F[q] < 0;
    if (s !== F[q + 1] < 0) quad(map[q - sy - sz], map[q - sz], map[q], map[q - sy], !s);
    if (s !== F[q + sy] < 0) quad(map[q - sz - 1], map[q - 1], map[q], map[q - sz], !s);
    if (s !== F[q + sz] < 0) quad(map[q - 1 - sy], map[q - sy], map[q], map[q - 1], !s);
  }
  return { P: Float32Array.from(P), I };
}

// Описание трещин: зёрна ячеек + волнистость линии разлома. Детерминировано от seed.
export function makeCracks(grid, count, seed) {
  const R = rng(seed), { nx, ny, nz, ox, oy, oz, h, d } = grid, mat = [];
  for (let q = 0; q < d.length; q++) if (d[q] < -h * 0.4) mat.push(q);
  const pt = () => { const q = mat[floor(R() * mat.length)]; return [ox + (q % nx) * h, oy + (floor(q / nx) % ny) * h, oz + floor(q / (nx * ny)) * h]; };
  const S = [pt()];
  while (S.length < count) {
    let best = null, bd = -1;
    for (let c = 0; c < 9; c++) {
      const p = pt(); let m = 1e9;
      for (const s of S) m = min(m, (s[0] - p[0]) ** 2 + (s[1] - p[1]) ** 2 + (s[2] - p[2]) ** 2);
      if (m > bd) { bd = m; best = p; }
    }
    S.push(best);
  }
  return cracksFromSeeds(S, seed);
}
export function cracksFromSeeds(S, seed) {
  const n = S.length, sx = Float64Array.from(S, s => s[0]), sy = Float64Array.from(S, s => s[1]), sz = Float64Array.from(S, s => s[2]);
  const o = (seed % 97) * 1.37, dist = [], near = [];
  for (let i = 0; i < n; i++) {
    dist.push(Float64Array.from(S, s => 2 * sqrt((s[0] - sx[i]) ** 2 + (s[1] - sy[i]) ** 2 + (s[2] - sz[i]) ** 2) + 1e-9));
    near.push([...Array(n).keys()].filter(j => j !== i).sort((a, b) => dist[i][a] - dist[i][b]).slice(0, 16));
  }
  const W = [0, 0, 0], D = new Float64Array(n), A = 0.2, A2 = 0.05;
  const warp = (x, y, z) => {
    const a = x * 2.3 + o, b = y * 2.3 + o, c = z * 2.3 - o, e = x * 8 - o, f = y * 8 + o, g = z * 8 + o;
    W[0] = x + (noise3(a, b, c) - 0.5) * A + (noise3(e, f, g) - 0.5) * A2;
    W[1] = y + (noise3(a + 31, b, c) - 0.5) * A + (noise3(e, f + 17, g) - 0.5) * A2;
    W[2] = z + (noise3(a, b + 47, c) - 0.5) * A + (noise3(e, f, g + 29) - 0.5) * A2;
  };
  const cell = (i, x, y, z) => {
    warp(x, y, z);
    const e = (W[0] - sx[i]) ** 2 + (W[1] - sy[i]) ** 2 + (W[2] - sz[i]) ** 2; let m = -1e9;
    for (const j of near[i]) { const v = (e - (W[0] - sx[j]) ** 2 - (W[1] - sy[j]) ** 2 - (W[2] - sz[j]) ** 2) / dist[i][j]; if (v > m) m = v; }
    return m;
  };
  const all = (x, y, z) => { // расстояния до всех зёрен, возвращает ближайшее
    warp(x, y, z); let a = 0;
    for (let i = 0; i < n; i++) { D[i] = (W[0] - sx[i]) ** 2 + (W[1] - sy[i]) ** 2 + (W[2] - sz[i]) ** 2; if (D[i] < D[a]) a = i; }
    return a;
  };
  const border = (x, y, z) => { const a = all(x, y, z); let m = -1e9; for (let j = 0; j < n; j++) if (j !== a) m = max(m, (D[a] - D[j]) / dist[a][j]); return -m; };
  return { n, S, dist, D, cell, all, border, seed };
}

const G = [0, 0, 0];
function grad(f, x, y, z, e) {
  const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e);
  let gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d; const l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
  G[0] = gx / l; G[1] = gy / l; G[2] = gz / l; return l / (4 * e);
}
// Уточняет вершины по точному полю, считает нормали и info = (скол, расстояние до трещины, изнанка)
function refine(model, mesh, h, cellFn, gap, edgeFn) {
  const { P } = mesh, n = P.length / 3, N = new Float32Array(n * 3), A = new Float32Array(n * 3), s = model.sdf, e = h * 0.35;
  for (let v = 0; v < n; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], ds = s(x, y, z), dc = cellFn ? cellFn(x, y, z) + gap : -1e3;
    for (let it = 0; it < 3; it++) {
      const useC = dc > ds, val = useC ? dc : ds;
      if (abs(val) < h * 0.02) break;
      const g = grad(useC ? (a, b, c) => cellFn(a, b, c) + gap : s, x, y, z, e), st = max(-h * 0.7, min(h * 0.7, val / max(g, 0.5)));
      x -= G[0] * st; y -= G[1] * st; z -= G[2] * st; ds = s(x, y, z); if (cellFn) dc = cellFn(x, y, z) + gap;
    }
    const cut = max(0, min(1, (dc - ds) / h * 0.5 + 0.5));
    let nx = 0, ny = 0, nz = 0;
    if (cut < 0.98) { grad(s, x, y, z, e); nx += G[0] * (1 - cut); ny += G[1] * (1 - cut); nz += G[2] * (1 - cut); }
    if (cut > 0.02) { grad(cellFn, x, y, z, e); nx += G[0] * cut; ny += G[1] * cut; nz += G[2] * cut; }
    const l = sqrt(nx * nx + ny * ny + nz * nz) || 1;
    P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; N[v * 3] = nx / l; N[v * 3 + 1] = ny / l; N[v * 3 + 2] = nz / l;
    A[v * 3] = cut; A[v * 3 + 1] = cellFn ? max(0, -dc) : edgeFn ? edgeFn(x, y, z) : 1;
    const o = model.outer(x, y, z), c = model.cavity ? -model.cavity(x, y, z) : -1e3; A[v * 3 + 2] = c > o ? 1 : 0;
  }
  mesh.N = N; mesh.A = A; return mesh;
}

export function wholeMesh(model, h, cracks) {
  const g = buildGrid(model, h), m = surfaceNets(g.d, g.nx, g.ny, g.nz, g.ox, g.oy, g.oz, h);
  return refine(model, m, h, null, 0, cracks ? cracks.border : null);
}

function components(I, n) {
  const p = new Int32Array(n).map((_, i) => i), f = a => { while (p[a] !== a) a = p[a] = p[p[a]]; return a; };
  for (let i = 0; i < I.length; i += 3) { const a = f(I[i]); p[f(I[i + 1])] = a; p[f(I[i + 2])] = a; }
  const id = new Int32Array(n), m = new Map(); for (let i = 0; i < n; i++) { const r = f(i); if (!m.has(r)) m.set(r, m.size); id[i] = m.get(r); }
  return { id, n: m.size };
}
const extract = (m, id, c) => {
  const map = new Int32Array(id.length).fill(-1), P = [], N = [], A = [], I = [];
  for (let v = 0; v < id.length; v++) if (id[v] === c) { map[v] = P.length / 3; for (let q = 0; q < 3; q++) { P.push(m.P[v * 3 + q]); N.push(m.N[v * 3 + q]); A.push(m.A[v * 3 + q]); } }
  for (const i of m.I) if (map[i] >= 0) I.push(map[i]);
  return { P, N, A, I };
};
const append = (a, b) => { const o = a.P.length / 3; for (const k of ['P', 'N', 'A']) for (const v of b[k]) a[k].push(v); for (const i of b.I) a.I.push(i + o); };

export async function fracture(model, { h, count, seed, gap = 0.0055, tick }) {
  const g = buildGrid(model, h); if (tick) await tick(0.1);
  const cr = makeCracks(g, count, seed), { nx, ny, nz, ox, oy, oz, d } = g, n = cr.n, lim = 2.2 * h;
  const lists = Array.from({ length: n }, () => ({ q: [], v: [], b: [1e9, 1e9, 1e9, -1, -1, -1] }));
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
    const s = d[q]; if (s > 1.9 * h) continue;
    const a = cr.all(ox + i * h, oy + j * h, oz + k * h), D = cr.D;
    for (let t = 0; t < n; t++) {
      if (t !== a && (D[t] - D[a]) / cr.dist[t][a] > lim) continue;
      let m = -1e9; for (let u = 0; u < n; u++) if (u !== t) { const w = (D[t] - D[u]) / cr.dist[t][u]; if (w > m) m = w; }
      if (m > lim) continue;
      const L = lists[t], b = L.b; L.q.push(q); L.v.push(max(s, m + gap));
      if (i < b[0]) b[0] = i; if (j < b[1]) b[1] = j; if (k < b[2]) b[2] = k; if (i > b[3]) b[3] = i; if (j > b[4]) b[4] = j; if (k > b[5]) b[5] = k;
    }
  }
  if (tick) await tick(0.3);
  const parts = [], stray = [];
  for (let t = 0; t < n; t++) {
    const L = lists[t], b = L.b; if (!L.q.length) continue;
    const i0 = b[0] - 2, j0 = b[1] - 2, k0 = b[2] - 2, mx = b[3] - i0 + 3, my = b[4] - j0 + 3, mz = b[5] - k0 + 3;
    const F = new Float32Array(mx * my * mz).fill(lim);
    for (let e = 0; e < L.q.length; e++) { const q = L.q[e], i = q % nx, j = floor(q / nx) % ny, k = floor(q / (nx * ny)); F[((k - k0) * my + j - j0) * mx + i - i0] = L.v[e]; }
    const m = refine(model, surfaceNets(F, mx, my, mz, ox + i0 * h, oy + j0 * h, oz + k0 * h, h), h, (x, y, z) => cr.cell(t, x, y, z), gap);
    const c = components(m.I, m.P.length / 3);
    for (let u = 0; u < c.n; u++) { const e = extract(m, c.id, u); if (e.P.length >= 24) stray.push(e); }
    if (tick && t % 2) await tick(0.3 + 0.6 * t / n);
  }
  // мелкие отколовшиеся крошки приклеиваем к соседу, крупные становятся отдельной деталью
  const avg = stray.reduce((a, e) => a + e.P.length, 0) / n;
  stray.sort((a, b) => b.P.length - a.P.length);
  for (const e of stray) {
    if (e.P.length > avg * 0.22 || !parts.length) { parts.push(e); continue; }
    let best = parts[0], bd = 1e9;
    for (const p of parts) for (let v = 0; v < p.P.length; v += 9) for (let w = 0; w < e.P.length; w += 12) {
      const q = (p.P[v] - e.P[w]) ** 2 + (p.P[v + 1] - e.P[w + 1]) ** 2 + (p.P[v + 2] - e.P[w + 2]) ** 2; if (q < bd) { bd = q; best = p; }
    }
    append(best, e);
  }
  // соседство по общим поверхностям скола
  const hs = 2 * h, hash = new Map();
  parts.forEach((p, i) => { for (let v = 0; v < p.P.length; v += 3) if (p.A[v] > 0.6) { const k = `${floor(p.P[v] / hs)},${floor(p.P[v + 1] / hs)},${floor(p.P[v + 2] / hs)}`; let m = hash.get(k); if (!m) hash.set(k, m = new Set()); m.add(i); } });
  const cnt = new Map(); for (const m of hash.values()) if (m.size > 1) for (const a of m) for (const b of m) if (a < b) cnt.set(a * 999 + b, (cnt.get(a * 999 + b) || 0) + 1);
  const pieces = parts.map((p, i) => {
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (let v = 0; v < p.P.length; v += 3) for (let q = 0; q < 3; q++) { b[q] = min(b[q], p.P[v + q]); b[q + 3] = max(b[q + 3], p.P[v + q]); }
    const c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], pos = new Float32Array(p.P.length); let r = 0;
    for (let v = 0; v < pos.length; v += 3) { for (let q = 0; q < 3; q++) pos[v + q] = p.P[v + q] - c[q]; r = max(r, sqrt(pos[v] ** 2 + pos[v + 1] ** 2 + pos[v + 2] ** 2)); }
    // опорные точки выпуклой оболочки для физики
    const hull = [], dirs = 46; for (let t = 0; t < dirs; t++) { const y = 1 - 2 * (t + 0.5) / dirs, a = t * 2.39996, s = sqrt(1 - y * y), X = Math.cos(a) * s, Z = Math.sin(a) * s; let bv = 0, bd = -1e9; for (let v = 0; v < pos.length; v += 3) { const e = pos[v] * X + pos[v + 1] * y + pos[v + 2] * Z; if (e > bd) { bd = e; bv = v; } } hull.push(pos[bv], pos[bv + 1], pos[bv + 2]); }
    return { id: i, center: c, radius: r, pos, nor: Float32Array.from(p.N), info: Float32Array.from(p.A), index: Uint32Array.from(p.I), hull: Float32Array.from(hull), near: new Set() };
  });
  for (const [k, v] of cnt) if (v >= 2) { const a = floor(k / 999), b = k % 999; pieces[a].near.add(b); pieces[b].near.add(a); }
  return { pieces, seeds: cr.S, seed };
}
