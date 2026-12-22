// Создано tools/pc-gen.mjs из src/models.js, руками не править
static void init_models() {

{ Model m;
 m.id = "mug";
 m.bounds = {-0.82, 0, -0.82, 1.42, 1.72, 0.82};
 m.outer = [=](double x, double y, double z) -> double { const double b = cyl(x, y, z, 0.8, 0, 1.7, 0.09), hy = y - 0.87, ey = hy - max(-0.13, min(0.13, hy)); return smin(b, max(tor(x - 0.86, ey, z * 0.85, 0.36, 0.105), 0.74 - L2(x, z)), 0.1); };
 m.cavity = [=](double x, double y, double z) -> double { return cyl(x, y, z, 0.685, 0.15, 2.6, 0.12)

; };
 add(m); }
{ Model m;
 m.id = "bowl";
 m.bounds = {-1.12, 0, -1.12, 1.12, 1.06, 1.12};
 m.outer = [=](double x, double y, double z) -> double { return smin(smax(L3(x, y - 1.2, z) - 1.12, y - 1.04, 0.05), cyl(x, y, z, 0.5, 0, 0.3, 0.04), 0.06); };
 m.cavity = [=](double x, double y, double z) -> double { return min(L3(x, y - 1.2, z) - 1.0, cyl(x, y, z, 0.38, -1, 0.05, 0.02))

; };
 add(m); }
{
  const auto o = profile({{0, 0.5}, {0.12, 0.54}, {0.55, 0.86}, {0.95, 0.9}, {1.35, 0.62}, {1.68, 0.36}, {1.95, 0.36}, {2.2, 0.55}});
  const auto i = profile({{0.14, 0.4}, {0.3, 0.52}, {0.55, 0.745}, {0.95, 0.785}, {1.35, 0.505}, {1.68, 0.255}, {1.95, 0.25}, {2.2, 0.45}, {2.7, 0.7}});
  { Model m;
 m.id = "vase";
 m.bounds = {-0.92, 0, -0.92, 0.92, 2.2, 0.92};
 m.outer = [=](double x, double y, double z) -> double { return o(x, y, z); };
 m.cavity = [=](double x, double y, double z) -> double { return i(x, y, z)

  ; };
 add(m); }
}
{
  const double S = 0.86;
  const auto o = [=](double x, double y, double z) -> double {
    x = x / S + 0.12; y /= S; z /= S; double d = ell(x, y - 0.82, z, 0.92, 0.74, 0.92);
    d = smin(d, cyl(x, y, z, 0.5, 0, 0.3, 0.05), 0.1);
    d = smin(d, min(cap(x, y, z, 0.7, 0.62, 0, 1.08, 0.88, 0, 0.21, 0.13), cap(x, y, z, 1.08, 0.88, 0, 1.36, 1.34, 0, 0.13, 0.1)), 0.16);
    d = smin(d, max(tor(x + 0.98, y - 0.9, z, 0.38, 0.09), 0.6 - L3(x, y - 0.8, z)), 0.1);
    d = smin(d, L2(L2(x, z) - 0.46, y - 1.46) - 0.05, 0.05);
    d = smin(d, cap(x, y, z, 0, 1.5, 0, 0, 1.64, 0, 0.07), 0.05); d = smin(d, L3(x, y - 1.75, z) - 0.135, 0.04); return d * S;
  };
  { Model m;
 m.id = "teapot";
 m.bounds = {-1.4, 0, -0.82, 1.2, 1.66, 0.82};
 m.outer = o;
 m.cavity = [=](double x, double y, double z) -> double { const double X = x / S + 0.12, Y = y / S, Z = z / S; return min(ell(X, Y - 0.82, Z, 0.8, 0.62, 0.8), cap(X, Y, Z, 1.0, 0.84, 0, 1.4, 1.5, 0, 0.055)) * S; };
 add(m); }
}
{
  const auto o = [=](double x, double y, double z) -> double {
    const double az = abs(z); double d = ell(x, y - 0.86, z, 0.96, 0.7, 0.72);
    d = smin(d, ell(x - 0.62, y - 1.0, z, 0.5, 0.48, 0.5), 0.2);
    d = smin(d, min(cap(x, y, az, 0.45, 0.2, 0.36, 0.45, 0.5, 0.33, 0.19), cap(x, y, az, -0.48, 0.2, 0.36, -0.48, 0.5, 0.33, 0.19)), 0.1); d = smax(d, -y + 0.02, 0.05);
    const double u = x - 1.12; d = smin(d, max(L2(y - 0.98, z) - 0.2, abs(u) - 0.12) - 0.03, 0.06);
    d = smin(d, ell((x - 0.52) + (y - 1.42) * 0.3, y - 1.44, az - 0.3, 0.09, 0.2, 0.15), 0.06);
    d = smin(d, max(tor((x + 0.98), y - 1.02, z, 0.1, 0.045), -x - 1.2), 0.04); return d;
  };
  { Model m;
 m.id = "pig";
 m.bounds = {-1.16, 0, -0.76, 1.28, 1.66, 0.76};
 m.wall = 0.1;
 m.outer = o;
 m.sdf = [=](double x, double y, double z) -> double { return max(smax(o(x, y, z), -o(x, y, z) - 0.1, 0.02), -box(x + 0.12, y - 1.5, z, 0.2, 0.2, 0.035, 0.02))

  ; };
 add(m); }
}
{
  const auto o = [=](double x, double y, double z) -> double {
    double d = smin(ell(x + 0.18, y - 0.56, z, 0.98, 0.58, 0.64), ell(x + 0.62, y - 0.5, z, 0.58, 0.52, 0.6), 0.2);
    const double hx = x - 0.62, hy = y - 1.05, hz = z - 0.12; d = smin(d, ell(hx, hy, hz, 0.5, 0.44, 0.45), 0.16);
    const double ax = abs(hx); const double ear = max(ell(ax - 0.27, hy - 0.3, hz, 0.17, 0.36, 0.12), -hy + 0.1); d = smin(d, ear, 0.07);
    d = smin(d, ell(hx, hy + 0.13, hz - 0.38, 0.17, 0.12, 0.13), 0.06);
    d = smin(d, min(cap(x, y, z, 0.4, 0.2, 0.2, 0.42, 0.14, 0.62, 0.13), cap(x, y, z, 0.7, 0.2, 0.2, 0.74, 0.14, 0.6, 0.13)), 0.1);
    const double a = atan2(z, x + 0.2), R = L2((x + 0.2) / 1.0, z / 0.76); if (z > -0.2) d = smin(d, L2((R - 0.98) * 0.8, y - 0.14) - 0.12 + max(0, 1.55 - a) * 0.3, 0.05);
    return smax(d, 0.02 - y, 0.05);
  };
  { Model m;
 m.id = "cat";
 m.bounds = {-1.38, 0, -0.8, 1.16, 1.74, 0.92};
 m.wall = 0.1;
 m.outer = o;
 add(m); }
}
{
  const auto o = profile({{0, 0.56}, {0.1, 0.62}, {0.55, 0.8}, {0.95, 0.75}, {1.3, 0.5}, {1.5, 0.5}, {1.75, 0.56}, {2.0, 0.46}, {2.16, 0.26}, {2.22, 0.08}});
  { Model m;
 m.id = "doll";
 m.bounds = {-0.82, 0, -0.82, 0.82, 2.24, 0.82};
 m.wall = 0.12;
 m.outer = [=](double x, double y, double z) -> double { return o(x, y, z)

  ; };
 add(m); }
}
{
  const auto o = [=](double x, double y, double z) -> double {
    const double b = box(x, y - 0.52, z, 0.68, 0.54, 0.56, 0.05), ax = abs(x);
    const double rf = max((ax * 0.72 + (y - 1.72) * 0.694), 0.86 - y, abs(z) - 0.7) - 0.03; double d = min(max(b, 0), 1) + min(b, 0); d = smin(d, max(rf, -((ax * 0.72 + (y - 1.55) * 0.694)) - (y > 0.95 ? 9 : 0)), 0.03);
    return smin(d, box(x - 0.36, y - 1.45, z + 0.18, 0.13, 0.36, 0.13, 0.03), 0.03);
  };
  const auto holes = [=](double x, double y, double z) -> double { const double ax = abs(x); double d = max(box(ax - 0.4, y - 0.62, z, 0.13, 0.17, 2, 0.03), 0.3 - abs(z)); d = min(d, box(x, y - 0.66, z - 0, 2, 0.15, 0.14, 0.03)); return min(d, max(L2(x, y - 1.22) - 0.12, 0.3 - z)); };
  const auto cav = [=](double x, double y, double z) -> double { return min(box(x, y - 0.55, z, 0.56, 0.46, 0.44, 0.03), max(abs(x) * 0.72 + (y - 1.55) * 0.694, 0.9 - y, abs(z) - 0.44)); };
  { Model m;
 m.id = "house";
 m.bounds = {-0.92, -0.02, -0.76, 0.92, 1.86, 0.76};
 m.outer = o;
 m.cavity = cav;
 m.sdf = [=](double x, double y, double z) -> double { return smax(max(o(x, y, z), -cav(x, y, z)), -holes(x, y, z), 0.02)

  ; };
 add(m); }
}
{
  const auto pot = profile({{0, 0.5}, {0.08, 0.53}, {0.62, 0.68}, {0.66, 0.78}, {0.86, 0.8}, {0.9, 0.76}});
  const auto body = [=](double x, double y, double z) -> double { const double a = atan2(x, z), rb = 0.045 * cos(a * 11) * min(1, L2(x, z) * 3); return ell(x, y - 1.3, z, 0.6, 0.72, 0.6) - rb; };
  const auto o = [=](double x, double y, double z) -> double {
    double d = min(pot(x, y, z), body(x, y, z) * 0.85); d = smin(d, min(cap(x, y, z, 0.5, 1.2, 0.1, 0.86, 1.36, 0.14, 0.13, 0.17), cap(x, y, z, 0.86, 1.36, 0.14, 0.88, 1.62, 0.14, 0.18, 0.15)), 0.06);
    const double a = atan2(x, z), R = L2(x, z); return smin(d, ell(x, y - 2.06, z, 0.24 + 0.05 * cos(a * 6), 0.13, 0.24 + 0.05 * cos(a * 6)) + (R < 0.12 ? (0.12 - R) * 0.5 : 0), 0.04);
  };
  { Model m;
 m.id = "cactus";
 m.bounds = {-0.86, 0, -0.86, 1.08, 2.2, 0.86};
 m.outer = o;
 add(m); }
}
{
  const auto stem = profile({{0, 0.48}, {0.1, 0.52}, {0.5, 0.4}, {1.0, 0.32}, {1.2, 0.34}});
  const auto o = [=](double x, double y, double z) -> double { const double c = smax(ell(x, y - 1.0, z, 1.05, 0.86, 1.05), -ell(x, y - 0.72, z, 1.15, 0.42, 1.15), 0.08); return smin(stem(x, y, z), c, 0.1); };
  { Model m;
 m.id = "mushroom";
 m.bounds = {-1.08, 0, -1.08, 1.08, 1.88, 1.08};
 m.outer = o;
 add(m); }
}
// ---------- вторая дюжина (версия 1.6) ----------
{ // ляган: блюдо стоит на подставке, наклонено назад на 0.26 рад
  const double ct = cos(0.26), sn = sin(0.26);
  const auto o = [=](double x, double y, double z) -> double {
    const double q = y - 0.99, v = q * ct - z * sn, w = q * sn + z * ct, R = L2(x, v), t = max(0, (R - 0.5) / 0.48), s = 0.708 * t;
    double d = smax(abs(w - 0.17 * t * t) / sqrt(1 + s * s) - 0.05, R - 0.98, 0.05);
    d = smin(d, box(x, y - 0.1, z - 0.02, 0.56, 0.1, 0.36, 0.07), 0.05);
    return smin(d, cap(x, y, z, 0, 0.14, -0.24, 0, 0.92, -0.1, 0.09, 0.07), 0.05);
  };
  { Model m;
 m.id = "lagan";
 m.bounds = {-1.02, 0, -0.44, 1.02, 2.02, 0.5};
 m.outer = o;
 add(m); }
}
{ Model m;
 m.id = "pomegranate";
 m.bounds = {-0.98, 0, -0.98, 0.98, 2.08, 0.98};
 m.outer = [=](double x, double y, double z) -> double {
    const double a = atan2(x, z), R = L2(x, z), l = 0.022 * cos(a * 6) * min(1, R * 2); double d = ell(x, y - 0.84, z, 0.92, 0.84, 0.92) - l;
    const double k = max(0, (y - 1.55) / 0.45), cr = smax(abs(R - 0.2 - 0.17 * k * k) - 0.055, max(y - 1.84 - 0.17 * cos(a * 6), 1.5 - y), 0.03);
    d = smin(d, cr * 0.85, 0.09); return smax(d, 0.03 - y, 0.06);
  };
 add(m); }
{ Model m;
 m.id = "owl";
 m.bounds = {-0.96, 0, -0.8, 0.96, 2.28, 0.88};
 m.outer = [=](double x, double y, double z) -> double {
    const double ax = abs(x); double d = smin(ell(x, y - 0.92, z, 0.8, 0.94, 0.7), ell(x, y - 1.52, z, 0.72, 0.52, 0.62), 0.18);
    const double ex = ax - 0.45, ey = y - 1.98; d = smin(d, ell(ex * 0.94 + ey * 0.34, ey * 0.94 - ex * 0.34, z, 0.15, 0.32, 0.13), 0.12);
    d = smin(d, ell(ax - 0.76, y - 0.92, z + 0.04, 0.15, 0.6, 0.44), 0.06);
    d = smin(d, ell(ax - 0.27, y - 1.55, z - 0.55, 0.27, 0.27, 0.1), 0.04);
    d = smin(d, ell(x, y - 1.36, z - 0.68, 0.08, 0.14, 0.12), 0.03);
    d = smin(d, ell(ax - 0.27, y - 0.07, z - 0.52, 0.18, 0.09, 0.2), 0.04); return smax(d, 0.02 - y, 0.05);
  };
 add(m); }
{ Model m;
 m.id = "goose";
 m.bounds = {-1.34, 0, -0.8, 1.36, 2.18, 0.8};
 m.outer = [=](double x, double y, double z) -> double {
    const double az = abs(z); double d = ell(x + 0.16, y - 0.64, z, 0.96, 0.6, 0.62);
    d = smin(d, cap(x, y, z, -0.92, 0.82, 0, -1.2, 1.08, 0, 0.2, 0.07), 0.16); d = smin(d, ell(x + 0.28, y - 0.74, az - 0.55, 0.66, 0.36, 0.14), 0.05);
    d = smin(d, min(cap(x, y, z, 0.5, 0.78, 0, 0.72, 1.3, 0, 0.29, 0.2), cap(x, y, z, 0.72, 1.3, 0, 0.68, 1.8, 0, 0.2, 0.17)), 0.2);
    d = smin(d, ell(x - 0.75, y - 1.88, z, 0.32, 0.26, 0.24), 0.1); d = smin(d, ell(x - 1.1, y - 1.81, z, 0.23, 0.09, 0.14), 0.04);
    d = smin(d, L2(L2(x - 0.71, z) - 0.2, y - 1.34) - 0.085, 0.02); d = smin(d, cap(x, y, z, 0.86, 1.28, 0.16, 0.98, 0.9, 0.24, 0.07, 0.1), 0.03);
    d = smin(d, ell(x - 0.12, y - 0.06, az - 0.28, 0.32, 0.075, 0.17), 0.04); return smax(d, 0.015 - y, 0.04);
  };
 add(m); }
{
  const auto o = [=](double x, double y, double z) -> double {
    const double az = abs(z); double d = smin(cap(x, y, z * 0.8, -1.12, 0.1, 0, 0.7, 0.16, 0, 0.1, 0.2), cap(x, y, z, 0.62, 0.22, 0, 0.98, 0.82, 0, 0.23, 0.18), 0.2);
    d = smin(d, ell(x - 1.02, y - 0.9, z, 0.25, 0.22, 0.22), 0.08); d = smin(d, min(cap(x, y, az, 1.02, 1.0, 0.09, 1.12, 1.36, 0.17, 0.05), L3(x - 1.12, y - 1.4, az - 0.17) - 0.09), 0.05);
    const double X = x + 0.14, Y = y - 0.96, R = L2(X, Y), g = 0.03 * cos(log(max(R, 0.07)) * 10.2 - atan2(Y, X)); d = smin(d, ell(X, Y, z, 0.8, 0.78, 0.46) - g * min(1, R * 5), 0.04);
    return smax(d, 0.015 - y, 0.04);
  };
  { Model m;
 m.id = "snail";
 m.bounds = {-1.26, 0, -0.56, 1.3, 1.82, 0.56};
 m.outer = o;
 add(m); }
}
{ Model m;
 m.id = "clock";
 m.bounds = {-0.9, 0, -0.46, 0.9, 2.32, 0.5};
 m.outer = [=](double x, double y, double z) -> double {
    const double ax = abs(x), Y = y - 0.92; double d = cyl(x, z, Y, 0.78, -0.32, 0.32, 0.1); d = smin(d, tor(x, Y, z - 0.31, 0.71, 0.065), 0.03);
    d = smax(d, -cyl(x, z, Y, 0.655, 0.27, 1, 0.02), 0.03);
    const double px = ax - 0.47, py = y - 1.7, t = px * 0.42 + py * 0.907; d = smin(d, smin(smax(L3(px, py, z) - 0.33, -t, 0.05), L3(px - 0.15, py - 0.32, z) - 0.075, 0.03), 0.02);
    d = smin(d, cap(x, y, z, 0, 1.6, 0, 0, 1.9, 0, 0.045), 0.03); d = smin(d, L3(x, y - 1.93, z) - 0.09, 0.02); d = smin(d, cap(ax, y, z, 0.34, 1.52, 0, 0.5, 1.78, 0, 0.07), 0.03);
    d = smin(d, max(tor(x, y - 1.74, z, 0.52, 0.05), 1.74 - y), 0.03); d = smin(d, cap(ax, y, z, 0.42, 0.34, 0, 0.6, 0.1, 0, 0.085, 0.1), 0.05); return smax(d, 0.02 - y, 0.03);
  };
 add(m); }
{ Model m;
 m.id = "pumpkin";
 m.bounds = {-1.12, 0, -1.12, 1.12, 2.0, 1.12};
 m.outer = [=](double x, double y, double z) -> double {
    const double a = atan2(x, z), R = L2(x, z); double d = ell(x, y - 0.74, z, 1.02, 0.76, 1.02) - 0.05 * cos(a * 10) * min(1, R * 1.7);
    d = smax(d, -(L3(x, y - 1.68, z) - 0.36), 0.22); d = smin(d, min(cap(x, y, z, 0, 1.2, 0, 0.06, 1.62, 0.02, 0.17, 0.11), cap(x, y, z, 0.06, 1.62, 0.02, 0.3, 1.84, 0.06, 0.11, 0.09)), 0.12);
    const double u = x + 0.44, v = y - 1.42 - u * 0.34, w = z - 0.3; d = smin(d, ell(u, v + 0.25 * w, w, 0.36, 0.06, 0.25), 0.03); return smax(d, 0.03 - y, 0.08);
  };
 add(m); }
{
  const auto tw = profile({{0.16, 0.54}, {0.6, 0.45}, {1.0, 0.385}, {1.52, 0.33}});
  const auto o = [=](double x, double y, double z) -> double {
    const double R = L2(x, z), a = atan2(x, z); double d = smax(ell(x, y - 0.08, z, 0.98, 0.38, 0.9) - 0.035 * sin(x * 7 + 1) * sin(z * 6) - 0.03 * sin(a * 9), 0.02 - y, 0.05);
    d = smin(d, tw(x, y, z), 0.06); d = smin(d, cyl(x, y, z, 0.47, 1.5, 1.59, 0.03), 0.02); d = smin(d, L2(R - 0.43, y - 1.78) - 0.038, 0.02);
    const double k = round(a / (PI / 4)) * PI / 4; d = smin(d, max(L2(x - sin(k) * 0.43, z - cos(k) * 0.43) - 0.034, max(y - 1.78, 1.55 - y)), 0.02);
    d = smin(d, cyl(x, y, z, 0.25, 1.55, 1.94, 0.02), 0.02); d = smin(d, smax(ell(x, y - 1.92, z, 0.35, 0.28, 0.35), 1.92 - y, 0.03), 0.02); d = smin(d, L3(x, y - 2.22, z) - 0.065, 0.03);
    const double hx = x - 0.56, hz = z - 0.26, rf = max(abs(hx) * 0.76 + (y - 0.86) * 0.65, max(0.52 - y, abs(hz) - 0.25)); return smin(d, min(box(hx, y - 0.4, hz, 0.19, 0.2, 0.2, 0.02), rf), 0.02);
  };
  { Model m;
 m.id = "lighthouse";
 m.bounds = {-1.06, 0, -0.98, 1.06, 2.32, 0.98};
 m.outer = o;
 add(m); }
}
{ Model m;
 m.id = "radio";
 m.bounds = {-1.08, 0, -0.5, 1.08, 1.98, 0.56};
 m.outer = [=](double x, double y, double z) -> double {
    const double ax = abs(x), az = abs(z); double d = box(x, y - 0.68, z, 1.0, 0.54, 0.38, 0.16); d = smin(d, cap(ax, y, az, 0.74, 0.2, 0.2, 0.8, 0.06, 0.24, 0.09, 0.065), 0.03);
    d = smin(d, min(cap(ax, y, z, 0.66, 1.16, 0, 0.58, 1.44, 0, 0.06), cap(ax, y, z, 0.58, 1.44, 0, 0, 1.47, 0, 0.06, 0.075)), 0.05);
    d = smin(d, cyl(ax * 0 + x - 0.36, z, y - 0.42, 0.115, 0.2, 0.47, 0.03), 0.015); d = smin(d, cyl(x - 0.72, z, y - 0.42, 0.115, 0.2, 0.47, 0.03), 0.015);
    d = smin(d, min(cap(x, y, z, 0.82, 1.1, -0.2, 0.98, 1.84, -0.26, 0.04), L3(x - 0.99, y - 1.88, z + 0.26) - 0.07), 0.03); return smax(d, 0.01 - y, 0.03);
  };
 add(m); }
{ Model m;
 m.id = "snowman";
 m.bounds = {-1.24, 0, -0.86, 1.24, 2.3, 1.0};
 m.outer = [=](double x, double y, double z) -> double {
    const double ax = abs(x); double d = smin(ell(x, y - 0.62, z, 0.82, 0.68, 0.8), L3(x, y - 1.42, z) - 0.5, 0.08); d = smin(d, cap(x, y, z, 0, 1.4, 0.44, 0.05, 1.34, 0.86, 0.085, 0.03), 0.02);
    d = smin(d, L2(L2(x, z) - 0.42, y - 1.1) - 0.115, 0.03); d = smin(d, cap(x, y, z * 0.8 + 0.1, 0.28, 1.04, 0.5, 0.38, 0.58, 0.69, 0.1, 0.12), 0.03);
    d = smin(d, min(cap(ax, y, z, 0.66, 0.88, 0.05, 1.12, 1.26, 0.1, 0.06, 0.05), cap(ax, y, z, 0.98, 1.14, 0.08, 1.14, 1.08, 0.1, 0.045)), 0.03);
    const double X = x + 0.02 + (y - 1.8) * 0.14; d = smin(d, min(cyl(X, y, z, 0.46, 1.74, 1.82, 0.035), cyl(X, y, z, 0.32, 1.78, 2.24, 0.05)), 0.03); return smax(d, 0.02 - y, 0.06);
  };
 add(m); }
{
  const auto body = profile({{0.4, 0.3}, {0.56, 0.42}, {0.95, 0.52}, {1.35, 0.47}, {1.75, 0.3}, {2.08, 0.1}, {2.2, 0.045}});
  const auto o = [=](double x, double y, double z) -> double {
    const double R = L2(x, z), a = atan2(x, z), k = 2 * PI / 3, b = a - k / 2 - round((a - k / 2) / k) * k, X = R * sin(b), Z = R * cos(b);
    double d = body(x, y, z); d = smin(d, smax(min(cap(Z, y, 0, 0.36, 0.98, 0, 0.78, 0.5, 0, 0.14), cap(Z, y, 0, 0.78, 0.5, 0, 0.84, 0.18, 0, 0.14, 0.09)), abs(X) - 0.065, 0.05), 0.04);
    d = smin(d, cyl(x, y, z, 0.28, 0.2, 0.5, 0.04), 0.03); d = smin(d, tor(x, y - 1.24, z - 0.47, 0.17, 0.05), 0.02); d = smin(d, L3(x, y - 1.24, z - 0.4) - 0.14, 0.02);
    d = smin(d, smax(ell(x, y - 0.06, z, 0.8, 0.24, 0.8) - 0.055 * cos(a * 7), 0.015 - y, 0.04), 0.05); return d;
  };
  { Model m;
 m.id = "rocket";
 m.bounds = {-0.98, 0, -0.98, 0.98, 2.3, 0.98};
 m.outer = o;
 add(m); }
}
{ Model m;
 m.id = "whale";
 m.bounds = {-1.42, 0, -1.08, 1.16, 1.9, 1.08};
 m.outer = [=](double x, double y, double z) -> double {
    const double az = abs(z); double d = smin(ell(x - 0.14, y - 0.72, z, 0.98, 0.7, 0.74), min(cap(x, y, z, -0.55, 0.66, 0, -1.0, 0.92, 0, 0.4, 0.2), cap(x, y, z, -1.0, 0.92, 0, -1.12, 1.4, 0, 0.2, 0.12)), 0.2);
    d = smin(d, ell(x + 1.13 + (az - 0.3) * 0.35, y - 1.5 - az * 0.22, az - 0.3, 0.21, 0.085, 0.36), 0.1);
    d = smin(d, ell(x - 0.12 + (az - 0.8) * 0.5, y - 0.36 + (az - 0.8) * 0.45, az - 0.78, 0.26, 0.085, 0.26), 0.06);
    d = smin(d, min(cap(x, y, z, 0.2, 1.35, 0, 0.2, 1.62, 0, 0.09, 0.06), min(cap(x, y, z, 0.2, 1.62, 0, 0.2 + 0.2 * (x > 0.2 ? 1 : -1), 1.8, 0, 0.06), L3(abs(x - 0.2) - 0.24, y - 1.76, z) - 0.095)), 0.05);
    return smax(d, 0.02 - y, 0.06);
  };
 add(m); }

}
