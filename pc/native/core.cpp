// Раскол и сетки предметов для версии на ПК: перенос src/fracture.js на C++ (числа совпадают с телефонной версией).
// Один класс LPCore с методом run(запрос: PackedByteArray) -> PackedByteArray, без внешних библиотек.
#include "gdextension_interface.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <functional>
#include <map>
#include <memory>
#include <set>
#include <string>
#include <unordered_map>
#include <vector>

namespace lp {
using std::vector;
typedef std::function<double(double, double, double)> Field;
static const double PI = 3.14159265358979323846;
static inline double sqrt(double v) { return std::sqrt(v); }
static inline double abs(double v) { return std::fabs(v); }
static inline double cos(double v) { return std::cos(v); }
static inline double sin(double v) { return std::sin(v); }
static inline double log(double v) { return std::log(v); }
static inline double floor(double v) { return std::floor(v); }
static inline double ceil(double v) { return std::ceil(v); }
static inline double round(double v) { return std::floor(v + 0.5); }
static inline double atan2(double a, double b) { return std::atan2(a, b); }
static inline double max(double a, double b) { return a > b ? a : b; }
static inline double min(double a, double b) { return a < b ? a : b; }
static inline double max(double a, double b, double c) { return max(max(a, b), c); }
static inline double min(double a, double b, double c) { return min(min(a, b), c); }
static inline double L2(double a, double b) { return std::sqrt(a * a + b * b); }
static inline double L3(double a, double b, double c) { return std::sqrt(a * a + b * b + c * c); }
static inline double smin(double a, double b, double k) { const double h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; }
static inline double smax(double a, double b, double k) { return -smin(-a, -b, k); }
static inline double ell(double x, double y, double z, double a, double b, double c) { const double k = L3(x / a, y / b, z / c), l = L3(x / (a * a), y / (b * b), z / (c * c)); return l < 1e-6 ? -min(a, b, c) : k * (k - 1) / l; }
static inline double cap(double x, double y, double z, double ax, double ay, double az, double bx, double by, double bz, double r, double r1) { const double px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, t = max(0, min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return L3(px - dx * t, py - dy * t, pz - dz * t) - r - (r1 - r) * t; }
static inline double cap(double x, double y, double z, double ax, double ay, double az, double bx, double by, double bz, double r) { return cap(x, y, z, ax, ay, az, bx, by, bz, r, r); }
static inline double cyl(double x, double y, double z, double R, double y0, double y1, double q) { const double a = L2(x, z) - R + q, b = abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + q; return min(max(a, b), 0) + L2(max(a, 0), max(b, 0)) - q; }
static inline double box(double x, double y, double z, double a, double b, double c, double q = 0) { x = abs(x) - a + q; y = abs(y) - b + q; z = abs(z) - c + q; return min(max(x, y, z), 0) + L3(max(x, 0), max(y, 0), max(z, 0)) - q; }
static inline double tor(double x, double y, double z, double R, double r) { return L2(L2(x, y) - R, z) - r; }

struct Profile {
	std::shared_ptr<vector<float>> T, K; double y0, y1;
	double operator()(double x, double y, double z, double o = 0) const {
		const double f = max(0, min(256 - 0.001, (y - y0) / (y1 - y0) * 256)); const int i = (int)f; const double t = f - i; const float *A = T->data(), *B = K->data();
		return smax((L2(x, z) - A[i] * (1 - t) - A[i + 1] * t) * (B[i] * (1 - t) + B[i + 1] * t) + o, max(y0 - y, y - y1) + o, 0.06);
	}
};
static Profile profile(const vector<vector<double>> &p) {
	const int n = 256, N = (int)p.size(); Profile r; r.y0 = p[0][0]; r.y1 = p[N - 1][0]; r.T = std::make_shared<vector<float>>(n + 1); r.K = std::make_shared<vector<float>>(n + 1); vector<float> &T = *r.T, &K = *r.K; vector<double> m(N);
	for (int i = 0; i < N; i++) { const auto &a = p[std::max(0, i - 1)], &b = p[std::min(N - 1, i + 1)]; m[i] = (b[1] - a[1]) / (b[0] - a[0]); }
	for (int i = 0; i <= n; i++) { const double y = r.y0 + (r.y1 - r.y0) * i / n; int s = 0; while (s < N - 2 && y > p[s + 1][0]) s++; const auto &a = p[s], &b = p[s + 1]; const double h = b[0] - a[0], t = (y - a[0]) / h, t2 = t * t, t3 = t2 * t; T[i] = (float)(a[1] * (2 * t3 - 3 * t2 + 1) + m[s] * h * (t3 - 2 * t2 + t) + b[1] * (3 * t2 - 2 * t3) + m[s + 1] * h * (t3 - t2)); }
	for (int i = 0; i <= n; i++) { const int a = std::max(0, i - 1), b = std::min(n, i + 1); const double d = ((double)T[b] - T[a]) / ((b - a) * (r.y1 - r.y0) / n); K[i] = (float)(1 / std::sqrt(1 + d * d)); }
	return r;
}

struct Model { std::string id; vector<double> bounds; double wall = 0.11; Field outer, cavity, sdf; };
static vector<Model> MODELS;
static void add(Model m) {
	const Field o = m.outer; const double t = m.wall; if (!m.cavity) m.cavity = [=](double x, double y, double z) { return o(x, y, z) + t; };
	const Field c = m.cavity; if (!m.sdf) m.sdf = [=](double x, double y, double z) { return smax(o(x, y, z), -c(x, y, z), 0.03); };
	MODELS.push_back(m);
}
#include "models.gen.h"

// ---------- шум и случайные числа ----------
struct Rng { uint32_t a; explicit Rng(uint32_t s) : a(s) {} double operator()() { a += 0x6d2b79f5u; uint32_t t = (a ^ (a >> 15)) * (1u | a); t = (t + (t ^ (t >> 7)) * (61u | t)) ^ t; return (t ^ (t >> 14)) / 4294967296.0; } };
static inline double h3(int x, int y, int z) { uint32_t n = (uint32_t)x * 374761393u ^ (uint32_t)y * 668265263u ^ (uint32_t)z * 1274126177u; n = (n ^ (n >> 13)) * 1103515245u; return ((n ^ (n >> 16)) & 0xffffu) / 65535.0; }
static double noise3(double x, double y, double z) {
	const double fi = std::floor(x), fj = std::floor(y), fk = std::floor(z); const int i = (int)fi, j = (int)fj, k = (int)fk; double u = x - fi, v = y - fj, w = z - fk; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
	const double a = h3(i, j, k) * (1 - u) + h3(i + 1, j, k) * u, b = h3(i, j + 1, k) * (1 - u) + h3(i + 1, j + 1, k) * u, c = h3(i, j, k + 1) * (1 - u) + h3(i + 1, j, k + 1) * u, d = h3(i, j + 1, k + 1) * (1 - u) + h3(i + 1, j + 1, k + 1) * u;
	return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w;
}

// ---------- поле и сетка ----------
struct Grid { int nx, ny, nz; double ox, oy, oz, h; vector<float> d; };
static Grid build_grid(const Model &M, double h) {
	const auto &b = M.bounds; const double m = 2.6 * h; Grid g; g.h = h; g.ox = b[0] - m; g.oy = b[1] - m; g.oz = b[2] - m;
	g.nx = (int)std::ceil((b[3] + m - g.ox) / h) + 1; g.ny = (int)std::ceil((b[4] + m - g.oy) / h) + 1; g.nz = (int)std::ceil((b[5] + m - g.oz) / h) + 1; g.d.assign((size_t)g.nx * g.ny * g.nz, 0);
	const int B = 4; const double reach = h * B * 0.87 * 1.4 + h * 2; const Field &f = M.sdf;
	for (int k0 = 0; k0 < g.nz; k0 += B) for (int j0 = 0; j0 < g.ny; j0 += B) for (int i0 = 0; i0 < g.nx; i0 += B) {
		const double c = f(g.ox + (i0 + 1.5) * h, g.oy + (j0 + 1.5) * h, g.oz + (k0 + 1.5) * h); const bool far_ = abs(c) > reach; const int i1 = std::min(i0 + B, g.nx), j1 = std::min(j0 + B, g.ny), k1 = std::min(k0 + B, g.nz);
		for (int k = k0; k < k1; k++) for (int j = j0; j < j1; j++) for (int i = i0; i < i1; i++) g.d[((size_t)k * g.ny + j) * g.nx + i] = (float)(far_ ? c : f(g.ox + i * h, g.oy + j * h, g.oz + k * h));
	}
	return g;
}
struct Mesh { vector<float> P, N, A; vector<int> I; };
static Mesh surface_nets(const vector<float> &F, int nx, int ny, int nz, double ox, double oy, double oz, double h) {
	vector<int> map((size_t)nx * ny * nz, -1); vector<double> P; Mesh M; const int sy = nx, sz = nx * ny;
	for (int k = 0; k < nz - 1; k++) for (int j = 0; j < ny - 1; j++) for (int i = 0, q = k * sz + j * sy; i < nx - 1; i++, q++) {
		const double a = F[q], b = F[q + 1], c = F[q + sy], d = F[q + sy + 1], e = F[q + sz], f = F[q + sz + 1], g = F[q + sz + sy], o = F[q + sz + sy + 1]; const int n = (a < 0) + (b < 0) + (c < 0) + (d < 0) + (e < 0) + (f < 0) + (g < 0) + (o < 0); if (n == 0 || n == 8) continue;
		double x = 0, y = 0, z = 0; int m = 0;
		if ((a < 0) != (b < 0)) { x += a / (a - b); m++; } if ((c < 0) != (d < 0)) { x += c / (c - d); y++; m++; } if ((e < 0) != (f < 0)) { x += e / (e - f); z++; m++; } if ((g < 0) != (o < 0)) { x += g / (g - o); y++; z++; m++; }
		if ((a < 0) != (c < 0)) { y += a / (a - c); m++; } if ((b < 0) != (d < 0)) { y += b / (b - d); x++; m++; } if ((e < 0) != (g < 0)) { y += e / (e - g); z++; m++; } if ((f < 0) != (o < 0)) { y += f / (f - o); x++; z++; m++; }
		if ((a < 0) != (e < 0)) { z += a / (a - e); m++; } if ((b < 0) != (f < 0)) { z += b / (b - f); x++; m++; } if ((c < 0) != (g < 0)) { z += c / (c - g); y++; m++; } if ((d < 0) != (o < 0)) { z += d / (d - o); x++; y++; m++; }
		const double t = 1.0 / m; map[q] = (int)(P.size() / 3); P.push_back(ox + (i + x * t) * h); P.push_back(oy + (j + y * t) * h); P.push_back(oz + (k + z * t) * h);
	}
	auto D = [&](int p, int q) { const double a = P[p * 3] - P[q * 3], b = P[p * 3 + 1] - P[q * 3 + 1], c = P[p * 3 + 2] - P[q * 3 + 2]; return a * a + b * b + c * c; };
	auto quad = [&](int a, int b, int c, int d, bool flip) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) std::swap(b, d); if (D(a, c) <= D(b, d)) M.I.insert(M.I.end(), { a, b, c, a, c, d }); else M.I.insert(M.I.end(), { a, b, d, b, c, d }); };
	for (int k = 1; k < nz - 1; k++) for (int j = 1; j < ny - 1; j++) for (int i = 1; i < nx - 1; i++) {
		const int q = k * sz + j * sy + i; const bool s = F[q] < 0;
		if (s != (F[q + 1] < 0)) quad(map[q - sy - sz], map[q - sz], map[q], map[q - sy], !s);
		if (s != (F[q + sy] < 0)) quad(map[q - sz - 1], map[q - 1], map[q], map[q - sz], !s);
		if (s != (F[q + sz] < 0)) quad(map[q - 1 - sy], map[q - sy], map[q], map[q - 1], !s);
	}
	M.P.assign(P.begin(), P.end()); return M;
}

// ---------- трещины ----------
struct Cracks {
	int n = 0; double seed = 0, o = 0; vector<double> sx, sy, sz, D; vector<vector<double>> dist; vector<vector<int>> near_; double W[3];
	void init(const vector<std::array<double, 3>> &S, double sd) {
		n = (int)S.size(); seed = sd; o = std::fmod(sd, 97) * 1.37; D.assign(n, 0); for (auto &s : S) { sx.push_back(s[0]); sy.push_back(s[1]); sz.push_back(s[2]); }
		for (int i = 0; i < n; i++) { vector<double> r; for (int j = 0; j < n; j++) r.push_back(2 * std::sqrt((sx[j] - sx[i]) * (sx[j] - sx[i]) + (sy[j] - sy[i]) * (sy[j] - sy[i]) + (sz[j] - sz[i]) * (sz[j] - sz[i])) + 1e-9); dist.push_back(r); vector<int> k; for (int j = 0; j < n; j++) if (j != i) k.push_back(j); std::stable_sort(k.begin(), k.end(), [&](int a, int b) { return r[a] < r[b]; }); if (k.size() > 16) k.resize(16); near_.push_back(k); }
	}
	void warp(double x, double y, double z) {
		const double a = x * 2.3 + o, b = y * 2.3 + o, c = z * 2.3 - o, e = x * 8 - o, f = y * 8 + o, g = z * 8 + o;
		W[0] = x + (noise3(a, b, c) - 0.5) * 0.2 + (noise3(e, f, g) - 0.5) * 0.05; W[1] = y + (noise3(a + 31, b, c) - 0.5) * 0.2 + (noise3(e, f + 17, g) - 0.5) * 0.05; W[2] = z + (noise3(a, b + 47, c) - 0.5) * 0.2 + (noise3(e, f, g + 29) - 0.5) * 0.05;
	}
	double sq(int i) const { const double a = W[0] - sx[i], b = W[1] - sy[i], c = W[2] - sz[i]; return a * a + b * b + c * c; }
	double cell(int i, double x, double y, double z) { warp(x, y, z); const double e = sq(i); double m = -1e9; for (int j : near_[i]) { const double v = (e - sq(j)) / dist[i][j]; if (v > m) m = v; } return m; }
	int all(double x, double y, double z) { warp(x, y, z); int a = 0; for (int i = 0; i < n; i++) { D[i] = sq(i); if (D[i] < D[a]) a = i; } return a; }
	double border(double x, double y, double z) { const int a = all(x, y, z); double m = -1e9; for (int j = 0; j < n; j++) if (j != a) m = max(m, (D[a] - D[j]) / dist[a][j]); return -m; }
};
static vector<std::array<double, 3>> make_seeds(const Grid &g, int count, uint32_t seed) {
	Rng R(seed); vector<int> mat; for (size_t q = 0; q < g.d.size(); q++) if (g.d[q] < -g.h * 0.4) mat.push_back((int)q);
	auto pt = [&]() { const int q = mat[(size_t)std::floor(R() * mat.size())]; return std::array<double, 3>{ g.ox + (q % g.nx) * g.h, g.oy + (q / g.nx % g.ny) * g.h, g.oz + (q / (g.nx * g.ny)) * g.h }; };
	vector<std::array<double, 3>> S{ pt() }; while ((int)S.size() < count) { std::array<double, 3> best{}; double bd = -1; for (int c = 0; c < 9; c++) { const auto p = pt(); double m = 1e9; for (auto &s : S) m = min(m, (s[0] - p[0]) * (s[0] - p[0]) + (s[1] - p[1]) * (s[1] - p[1]) + (s[2] - p[2]) * (s[2] - p[2])); if (m > bd) { bd = m; best = p; } } S.push_back(best); } return S;
}

// Уточняет вершины по точному полю, считает нормали и info = (скол, расстояние до трещины, изнанка)
template <class F> static double grad(const F &f, double x, double y, double z, double e, double *G) {
	const double a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e), gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d; double l = std::sqrt(gx * gx + gy * gy + gz * gz); if (l == 0) l = 1; G[0] = gx / l; G[1] = gy / l; G[2] = gz / l; return l / (4 * e);
}
static void refine(const Model &M, Mesh &m, double h, Cracks *cr, int id, double gap) {
	const size_t n = m.P.size() / 3; m.N.assign(n * 3, 0); m.A.assign(n * 3, 0); const Field &s = M.sdf; const double e = h * 0.35; const bool cut_ = id >= 0; auto cell = [&](double x, double y, double z) { return cr->cell(id, x, y, z); }; double G[3];
	for (size_t v = 0; v < n; v++) {
		double x = m.P[v * 3], y = m.P[v * 3 + 1], z = m.P[v * 3 + 2], ds = s(x, y, z), dc = cut_ ? cell(x, y, z) + gap : -1e3;
		for (int it = 0; it < 3; it++) { const bool useC = dc > ds; const double val = useC ? dc : ds; if (abs(val) < h * 0.02) break; const double g = useC ? grad(cell, x, y, z, e, G) : grad(s, x, y, z, e, G), st = max(-h * 0.7, min(h * 0.7, val / max(g, 0.5))); x -= G[0] * st; y -= G[1] * st; z -= G[2] * st; ds = s(x, y, z); if (cut_) dc = cell(x, y, z) + gap; }
		const double cut = max(0, min(1, (dc - ds) / h * 0.5 + 0.5)); double nx = 0, ny = 0, nz = 0;
		if (cut < 0.98) { grad(s, x, y, z, e, G); nx += G[0] * (1 - cut); ny += G[1] * (1 - cut); nz += G[2] * (1 - cut); }
		if (cut > 0.02) { grad(cell, x, y, z, e, G); nx += G[0] * cut; ny += G[1] * cut; nz += G[2] * cut; }
		double l = std::sqrt(nx * nx + ny * ny + nz * nz); if (l == 0) l = 1; float *P = &m.P[v * 3], *N = &m.N[v * 3], *A = &m.A[v * 3]; P[0] = (float)x; P[1] = (float)y; P[2] = (float)z; N[0] = (float)(nx / l); N[1] = (float)(ny / l); N[2] = (float)(nz / l);
		A[0] = (float)cut; A[1] = (float)(cut_ ? max(0, -dc) : cr ? cr->border(x, y, z) : 1); A[2] = -M.cavity(x, y, z) > M.outer(x, y, z) ? 1.f : 0.f;
	}
}

// ---------- раскол ----------
struct Piece { Mesh m; double c[3]; double r = 0; vector<float> hull; std::set<int> near_; };
static vector<Piece> fracture(const Model &M, double h, int count, uint32_t seed, vector<std::array<double, 3>> &seeds) {
	const double gap = 0.0055, lim = 2.2 * h; const Grid g = build_grid(M, h); seeds = make_seeds(g, count, seed); Cracks cr; cr.init(seeds, seed); const int n = cr.n, nx = g.nx, ny = g.ny;
	struct List { vector<int> q; vector<float> v; int b[6] = { 1 << 29, 1 << 29, 1 << 29, -1, -1, -1 }; }; vector<List> lists(n);
	for (int k = 0, q = 0; k < g.nz; k++) for (int j = 0; j < ny; j++) for (int i = 0; i < nx; i++, q++) {
		const double s = g.d[q]; if (s > 1.9 * h) continue; const int a = cr.all(g.ox + i * h, g.oy + j * h, g.oz + k * h); const auto &D = cr.D;
		for (int t = 0; t < n; t++) { if (t != a && (D[t] - D[a]) / cr.dist[t][a] > lim) continue; double m = -1e9; for (int u = 0; u < n; u++) if (u != t) { const double w = (D[t] - D[u]) / cr.dist[t][u]; if (w > m) m = w; } if (m > lim) continue; List &L = lists[t]; L.q.push_back(q); L.v.push_back((float)max(s, m + gap)); L.b[0] = std::min(L.b[0], i); L.b[1] = std::min(L.b[1], j); L.b[2] = std::min(L.b[2], k); L.b[3] = std::max(L.b[3], i); L.b[4] = std::max(L.b[4], j); L.b[5] = std::max(L.b[5], k); }
	}
	vector<Mesh> parts, stray;
	for (int t = 0; t < n; t++) {
		const List &L = lists[t]; if (L.q.empty()) continue; const int i0 = L.b[0] - 2, j0 = L.b[1] - 2, k0 = L.b[2] - 2, mx = L.b[3] - i0 + 3, my = L.b[4] - j0 + 3, mz = L.b[5] - k0 + 3; vector<float> F((size_t)mx * my * mz, (float)lim);
		for (size_t e = 0; e < L.q.size(); e++) { const int q = L.q[e], i = q % nx, j = q / nx % ny, k = q / (nx * ny); F[((size_t)(k - k0) * my + j - j0) * mx + i - i0] = L.v[e]; }
		Mesh m = surface_nets(F, mx, my, mz, g.ox + i0 * h, g.oy + j0 * h, g.oz + k0 * h, h); refine(M, m, h, &cr, t, gap);
		const int N = (int)(m.P.size() / 3); vector<int> p(N); for (int i = 0; i < N; i++) p[i] = i; auto f = [&](int a) { while (p[a] != a) a = p[a] = p[p[a]]; return a; };
		for (size_t i = 0; i < m.I.size(); i += 3) { const int a = f(m.I[i]); p[f(m.I[i + 1])] = a; p[f(m.I[i + 2])] = a; }
		vector<int> id(N), nu(N, -1); int cn = 0; for (int i = 0; i < N; i++) { const int r = f(i); if (nu[r] < 0) nu[r] = cn++; id[i] = nu[r]; }
		for (int u = 0; u < cn; u++) { Mesh e; vector<int> mp(N, -1); for (int v = 0; v < N; v++) if (id[v] == u) { mp[v] = (int)(e.P.size() / 3); for (int q = 0; q < 3; q++) { e.P.push_back(m.P[v * 3 + q]); e.N.push_back(m.N[v * 3 + q]); e.A.push_back(m.A[v * 3 + q]); } } if (e.P.size() < 24) continue; for (int i : m.I) if (mp[i] >= 0) e.I.push_back(mp[i]); stray.push_back(std::move(e)); }
	}
	double avg = 0; for (auto &e : stray) avg += (double)e.P.size(); avg /= n; std::stable_sort(stray.begin(), stray.end(), [](const Mesh &a, const Mesh &b) { return a.P.size() > b.P.size(); });
	for (auto &e : stray) {
		if (e.P.size() > avg * 0.22 || parts.empty()) { parts.push_back(std::move(e)); continue; } size_t best = 0; double bd = 1e9;
		for (size_t k = 0; k < parts.size(); k++) { const auto &P = parts[k].P; for (size_t v = 0; v < P.size(); v += 9) for (size_t w = 0; w < e.P.size(); w += 12) { const double a = (double)P[v] - e.P[w], b = (double)P[v + 1] - e.P[w + 1], c = (double)P[v + 2] - e.P[w + 2], q = a * a + b * b + c * c; if (q < bd) { bd = q; best = k; } } }
		Mesh &a = parts[best]; const int o = (int)(a.P.size() / 3); a.P.insert(a.P.end(), e.P.begin(), e.P.end()); a.N.insert(a.N.end(), e.N.begin(), e.N.end()); a.A.insert(a.A.end(), e.A.begin(), e.A.end()); for (int i : e.I) a.I.push_back(i + o);
	}
	const double hs = 2 * h; std::map<std::array<int, 3>, std::set<int>> hash; for (size_t i = 0; i < parts.size(); i++) for (size_t v = 0; v < parts[i].P.size(); v += 3) if (parts[i].A[v] > 0.6f) hash[{ (int)std::floor(parts[i].P[v] / hs), (int)std::floor(parts[i].P[v + 1] / hs), (int)std::floor(parts[i].P[v + 2] / hs) }].insert((int)i);
	std::map<std::pair<int, int>, int> cnt; for (auto &m : hash) if (m.second.size() > 1) for (int a : m.second) for (int b : m.second) if (a < b) cnt[{ a, b }]++;
	vector<Piece> out; for (auto &p : parts) {
		Piece o; double b[6] = { 1e9, 1e9, 1e9, -1e9, -1e9, -1e9 }; for (size_t v = 0; v < p.P.size(); v += 3) for (int q = 0; q < 3; q++) { b[q] = min(b[q], p.P[v + q]); b[q + 3] = max(b[q + 3], p.P[v + q]); }
		for (int q = 0; q < 3; q++) o.c[q] = (b[q] + b[q + 3]) / 2; for (size_t v = 0; v < p.P.size(); v += 3) { for (int q = 0; q < 3; q++) p.P[v + q] = (float)(p.P[v + q] - o.c[q]); o.r = max(o.r, L3(p.P[v], p.P[v + 1], p.P[v + 2])); }
		for (int t = 0; t < 46; t++) { const double y = 1 - 2 * (t + 0.5) / 46, a = t * 2.39996, s = std::sqrt(1 - y * y), X = std::cos(a) * s, Z = std::sin(a) * s; size_t bv = 0; double bd = -1e9; for (size_t v = 0; v < p.P.size(); v += 3) { const double e = p.P[v] * X + p.P[v + 1] * y + p.P[v + 2] * Z; if (e > bd) { bd = e; bv = v; } } o.hull.insert(o.hull.end(), { p.P[bv], p.P[bv + 1], p.P[bv + 2] }); }
		o.m = std::move(p); out.push_back(std::move(o));
	}
	for (auto &c : cnt) if (c.second >= 2) { out[c.first.first].near_.insert(c.first.second); out[c.first.second].near_.insert(c.first.first); } return out;
}

// ---------- обмен с игрой ----------
struct Out { vector<uint8_t> b; void raw(const void *p, size_t n) { const uint8_t *c = (const uint8_t *)p; b.insert(b.end(), c, c + n); } void i(int32_t v) { raw(&v, 4); } void f(double v) { const float x = (float)v; raw(&x, 4); }
	void mesh(const Mesh &m) { i((int)(m.P.size() / 3)); i((int)m.I.size()); raw(m.P.data(), m.P.size() * 4); raw(m.N.data(), m.N.size() * 4); raw(m.A.data(), m.A.size() * 4); vector<int> I = m.I; for (size_t k = 0; k < I.size(); k += 3) std::swap(I[k + 1], I[k + 2]); raw(I.data(), I.size() * 4); } }; // у Godot лицевая сторона по часовой стрелке
// запрос: числа double [действие, предмет, шаг, осколков, seed, число зёрен, x, y, z, ...]; 0 — целый предмет, 1 — раскол
static vector<uint8_t> run(const uint8_t *in, size_t len) {
	Out o; vector<double> a(len / 8); if (len) memcpy(a.data(), in, a.size() * 8); if (a.size() < 6 || a[1] < 0 || a[1] >= (double)MODELS.size() || !(a[2] >= 0.01) || !(a[3] <= 200)) return o.b; const Model &M = MODELS[(size_t)a[1]];
	if (a[0] == 0) { const Grid g = build_grid(M, a[2]); Mesh m = surface_nets(g.d, g.nx, g.ny, g.nz, g.ox, g.oy, g.oz, g.h); Cracks cr; const size_t k = (size_t)a[5]; if (k && a.size() >= 6 + k * 3) { vector<std::array<double, 3>> S; for (size_t i = 0; i < k; i++) S.push_back({ a[6 + i * 3], a[7 + i * 3], a[8 + i * 3] }); cr.init(S, a[4]); } refine(M, m, g.h, k ? &cr : nullptr, -1, 0); o.mesh(m); }
	else { vector<std::array<double, 3>> S; const auto P = fracture(M, a[2], std::max(2, (int)a[3]), (uint32_t)a[4], S); o.i((int)P.size()); o.i((int)S.size()); for (auto &s : S) for (double v : s) o.f(v); for (auto &p : P) { for (double v : p.c) o.f(v); o.f(p.r); o.i((int)p.near_.size()); for (int v : p.near_) o.i(v); o.i((int)(p.hull.size() / 3)); o.raw(p.hull.data(), p.hull.size() * 4); o.mesh(p.m); } }
	return o.b;
}
} // namespace lp

// ---------- привязка к Godot ----------
static GDExtensionClassLibraryPtr LIB; static GDExtensionInterfaceGetProcAddress GET;
template <class T> static T api(const char *n) { return (T)GET(n); }
struct SName { alignas(8) uint8_t d[8] = {}; explicit SName(const char *s) { static auto f = api<GDExtensionInterfaceStringNameNewWithUtf8Chars>("string_name_new_with_utf8_chars"); f(d, s); } }; // живут до конца игры
static GDExtensionVariantFromTypeConstructorFunc from_bytes; static GDExtensionTypeFromVariantConstructorFunc to_bytes; static GDExtensionPtrConstructor bytes_new; static GDExtensionPtrDestructor bytes_del; static GDExtensionPtrBuiltInMethod bytes_resize, bytes_size;
static GDExtensionInterfacePackedByteArrayOperatorIndex at; static GDExtensionInterfacePackedByteArrayOperatorIndexConst atc;
static void call_run(GDExtensionConstTypePtr in, GDExtensionTypePtr out) {
	int64_t n = 0; bytes_size((GDExtensionTypePtr)in, nullptr, &n, 0); const auto r = lp::run(n ? atc(in, 0) : nullptr, (size_t)n);
	int64_t m = (int64_t)r.size(), e = 0; const GDExtensionConstTypePtr a[1] = { &m }; bytes_resize(out, a, &e, 1); if (m) memcpy(at(out, 0), r.data(), r.size());
}
static void m_ptr(void *, GDExtensionClassInstancePtr, const GDExtensionConstTypePtr *a, GDExtensionTypePtr r) { call_run(a[0], r); }
static void m_call(void *, GDExtensionClassInstancePtr, const GDExtensionConstVariantPtr *a, GDExtensionInt n, GDExtensionVariantPtr r, GDExtensionCallError *e) {
	if (n != 1) { e->error = n < 1 ? GDEXTENSION_CALL_ERROR_TOO_FEW_ARGUMENTS : GDEXTENSION_CALL_ERROR_TOO_MANY_ARGUMENTS; e->expected = 1; return; }
	alignas(8) uint8_t in[16] = {}, out[16] = {}; to_bytes(in, (GDExtensionVariantPtr)a[0]); bytes_new(out, nullptr); call_run(in, out); from_bytes(r, out); bytes_del(in); bytes_del(out); e->error = GDEXTENSION_CALL_OK;
}
static GDExtensionObjectPtr make(void *, GDExtensionBool) { static const SName base("RefCounted"), me("LPCore"); auto o = api<GDExtensionInterfaceClassdbConstructObject2>("classdb_construct_object2")(base.d); api<GDExtensionInterfaceObjectSetInstance>("object_set_instance")(o, me.d, new int(1)); return o; }
static void drop(void *, GDExtensionClassInstancePtr p) { delete (int *)p; }
static void init(void *, GDExtensionInitializationLevel l) {
	if (l != GDEXTENSION_INITIALIZATION_SCENE) return; lp::init_models(); const auto T = GDEXTENSION_VARIANT_TYPE_PACKED_BYTE_ARRAY;
	from_bytes = api<GDExtensionInterfaceGetVariantFromTypeConstructor>("get_variant_from_type_constructor")(T); to_bytes = api<GDExtensionInterfaceGetVariantToTypeConstructor>("get_variant_to_type_constructor")(T); bytes_new = api<GDExtensionInterfaceVariantGetPtrConstructor>("variant_get_ptr_constructor")(T, 0); bytes_del = api<GDExtensionInterfaceVariantGetPtrDestructor>("variant_get_ptr_destructor")(T);
	const SName rs("resize"), sz("size"); auto bm = api<GDExtensionInterfaceVariantGetPtrBuiltinMethod>("variant_get_ptr_builtin_method"); bytes_resize = bm(T, rs.d, 848867239); bytes_size = bm(T, sz.d, 3173160232); at = api<GDExtensionInterfacePackedByteArrayOperatorIndex>("packed_byte_array_operator_index"); atc = api<GDExtensionInterfacePackedByteArrayOperatorIndexConst>("packed_byte_array_operator_index_const");
	static const SName me("LPCore"), base("RefCounted"), name("run"), arg("request"), none(""); GDExtensionClassCreationInfo4 c = {}; c.is_exposed = 1; c.create_instance_func = [](void *u, GDExtensionBool b) { return make(u, b); }; c.free_instance_func = drop; api<GDExtensionInterfaceClassdbRegisterExtensionClass4>("classdb_register_extension_class4")(LIB, me.d, base.d, &c);
	alignas(8) static uint8_t hint[8] = {}; api<GDExtensionInterfaceStringNewWithUtf8Chars>("string_new_with_utf8_chars")(hint, ""); GDExtensionPropertyInfo a = { T, (void *)arg.d, (void *)none.d, 0, hint, 6 }, r = { T, (void *)none.d, (void *)none.d, 0, hint, 6 }; GDExtensionClassMethodArgumentMetadata am = GDEXTENSION_METHOD_ARGUMENT_METADATA_NONE;
	GDExtensionClassMethodInfo m = {}; m.name = (void *)name.d; m.call_func = m_call; m.ptrcall_func = m_ptr; m.method_flags = GDEXTENSION_METHOD_FLAG_NORMAL; m.has_return_value = 1; m.return_value_info = &r; m.argument_count = 1; m.arguments_info = &a; m.arguments_metadata = &am; api<GDExtensionInterfaceClassdbRegisterExtensionClassMethod>("classdb_register_extension_class_method")(LIB, me.d, &m);
}
static void deinit(void *, GDExtensionInitializationLevel l) { if (l != GDEXTENSION_INITIALIZATION_SCENE) return; const SName me("LPCore"); api<GDExtensionInterfaceClassdbUnregisterExtensionClass>("classdb_unregister_extension_class")(LIB, me.d); lp::MODELS.clear(); }
extern "C" __declspec(dllexport) GDExtensionBool lp_init(GDExtensionInterfaceGetProcAddress g, GDExtensionClassLibraryPtr l, GDExtensionInitialization *r) { GET = g; LIB = l; r->minimum_initialization_level = GDEXTENSION_INITIALIZATION_SCENE; r->userdata = nullptr; r->initialize = init; r->deinitialize = deinit; return 1; }
