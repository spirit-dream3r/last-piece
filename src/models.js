// Встроенные предметы: форма — поле расстояний на JS, роспись — GLSL по координатам целого предмета (перед = +z).
const { sqrt, abs, max, min, cos, sin, atan2, PI } = Math;
const L2 = (a, b) => sqrt(a * a + b * b), L3 = (a, b, c) => sqrt(a * a + b * b + c * c);
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
const ell = (x, y, z, a, b, c) => { const k = L3(x / a, y / b, z / c), l = L3(x / (a * a), y / (b * b), z / (c * c)); return l < 1e-6 ? -min(a, b, c) : k * (k - 1) / l; };
const cap = (x, y, z, ax, ay, az, bx, by, bz, r, r1 = r) => { const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, t = max(0, min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz))); return L3(px - dx * t, py - dy * t, pz - dz * t) - r - (r1 - r) * t; };
const cyl = (x, y, z, R, y0, y1, q) => { const a = L2(x, z) - R + q, b = abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + q; return min(max(a, b), 0) + L2(max(a, 0), max(b, 0)) - q; };
const box = (x, y, z, a, b, c, q = 0) => { x = abs(x) - a + q; y = abs(y) - b + q; z = abs(z) - c + q; return min(max(x, y, z), 0) + L3(max(x, 0), max(y, 0), max(z, 0)) - q; };
const tor = (x, y, z, R, r) => L2(L2(x, y) - R, z) - r; // ось z
// плавный профиль вращения [[y,r],...]
export function profile(pts) {
  const n = 256, y0 = pts[0][0], y1 = pts[pts.length - 1][0], T = new Float32Array(n + 1), K = new Float32Array(n + 1);
  const m = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
  for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; let s = 0; while (s < pts.length - 2 && y > pts[s + 1][0]) s++; const a = pts[s], b = pts[s + 1], h = b[0] - a[0], t = (y - a[0]) / h, t2 = t * t, t3 = t2 * t; T[i] = a[1] * (2 * t3 - 3 * t2 + 1) + m[s] * h * (t3 - 2 * t2 + t) + b[1] * (3 * t2 - 2 * t3) + m[s + 1] * h * (t3 - t2); }
  for (let i = 0; i <= n; i++) { const d = (T[min(n, i + 1)] - T[max(0, i - 1)]) / ((min(n, i + 1) - max(0, i - 1)) * (y1 - y0) / n); K[i] = 1 / sqrt(1 + d * d); }
  return (x, y, z, o = 0) => { const f = max(0, min(n - 0.001, (y - y0) / (y1 - y0) * n)), i = f | 0, t = f - i; return smax((L2(x, z) - T[i] * (1 - t) - T[i + 1] * t) * (K[i] * (1 - t) + K[i + 1] * t) + o, max(y0 - y, y - y1) + o, 0.06); };
}
const hex = s => { const v = parseInt(s.slice(1), 16), f = c => { c /= 255; return (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).toFixed(4); }; return `vec3(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`; };

export const GLSL_LIB = `
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float st(float d){float w=max(fwidth(d),.004);return 1.-smoothstep(-w,w,d);}
float ov(vec2 p,vec2 c,vec2 r){return (length((p-c)/r)-1.)*min(r.x,r.y);}
vec2 rt(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float speck(vec3 p,float k){return smoothstep(.80,.86,ns(p*k));}
#define TAU 6.2831853
`;

const M = [];
const add = m => { const t = m.wall || 0.11; m.cavity = m.cavity || ((x, y, z) => m.outer(x, y, z) + t); m.sdf = m.sdf || ((x, y, z) => smax(m.outer(x, y, z), -m.cavity(x, y, z), 0.03)); M.push(m); };

add({
  id: 'mug', clay: '#d8bd97', bounds: [-0.82, 0, -0.82, 1.42, 1.72, 0.82],
  outer: (x, y, z) => { const b = cyl(x, y, z, 0.8, 0, 1.7, 0.09), hy = y - 0.87, ey = hy - max(-0.13, min(0.13, hy)); return smin(b, max(tor(x - 0.86, ey, z * 0.85, 0.36, 0.105), 0.74 - L2(x, z)), 0.1); },
  cavity: (x, y, z) => cyl(x, y, z, 0.685, 0.15, 2.6, 0.12),
  paint: `float a=atan(p.x,p.z);float l=.62+.10*sin(a*3.+1.)+.13*ns(vec3(a*3.2,0.,2.))-.16*pow(max(0.,sin(a*4.5+.6)),6.);
   vec3 raw=${hex('#cfae84')}*(.92+.16*ns(p*9.));raw=mix(raw,${hex('#7c5638')},speck(p,34.)*.8);
   vec3 gl=mix(${hex('#3f6a5a')},${hex('#6f9a7c')},smoothstep(l,1.75,p.y)*.8+.25*ns(p*3.));gl=mix(gl,${hex('#e9d7b0')},smoothstep(1.6,1.69,p.y));
   float g=st(l-p.y);c=mix(raw,gl,g);r=mix(.85,.2,g);c=mix(c,${hex('#f1e2c4')},inner);if(inner>.5){r=.25;c=mix(c,${hex('#b98a5a')},speck(p,30.)*.5);}`
});
add({
  id: 'bowl', clay: '#f3e6d2', bounds: [-1.12, 0, -1.12, 1.12, 1.06, 1.12],
  outer: (x, y, z) => smin(smax(L3(x, y - 1.2, z) - 1.12, y - 1.04, 0.05), cyl(x, y, z, 0.5, 0, 0.3, 0.04), 0.06),
  cavity: (x, y, z) => min(L3(x, y - 1.2, z) - 1.0, cyl(x, y, z, 0.38, -1, 0.05, 0.02)),
  paint: `vec3 w=${hex('#f7ecd9')},b=${hex('#33548c')},t=${hex('#c96f4a')};c=w;r=.16;float a=atan(p.x,p.z);float R=length(p.xz);
   if(inner<.5){float s=fract(a/TAU*10.)-.5;vec2 q=vec2(s*(.63*R+.08),p.y-.58);
     float pet=min(min(ov(q,vec2(0.,.10),vec2(.045,.11)),ov(rt(q,.8),vec2(0.,.12),vec2(.04,.1))),ov(rt(q,-.8),vec2(0.,.12),vec2(.04,.1)));
     c=mix(c,b,st(pet));c=mix(c,t,st(length(q-vec2(0.,-.02))-.045));
     c=mix(c,b,st(abs(p.y-.93)-.022));c=mix(c,b,st(abs(p.y-.33+.03*cos(a*20.))-.018));c=mix(c,b,st(p.y-.1));}
   else{float s=fract(a/TAU*8.)-.5;vec2 q=vec2(s*R*.78,R-.26);c=mix(c,b,st(ov(q,vec2(0.),vec2(.07,.15))));c=mix(c,t,st(R-.08));c=mix(c,b,st(abs(p.y-.92)-.02));c=mix(c,b,st(abs(p.y-.82+.025*cos(a*24.))-.012));}
   c=mix(c,${hex('#c9973f')},st(1.015-p.y));`
});
{
  const o = profile([[0, 0.5], [0.12, 0.54], [0.55, 0.86], [0.95, 0.9], [1.35, 0.62], [1.68, 0.36], [1.95, 0.36], [2.2, 0.55]]);
  const i = profile([[0.14, 0.4], [0.3, 0.52], [0.55, 0.745], [0.95, 0.785], [1.35, 0.505], [1.68, 0.255], [1.95, 0.25], [2.2, 0.45], [2.7, 0.7]]);
  add({
    id: 'vase', clay: '#d99c78', bounds: [-0.92, 0, -0.92, 0.92, 2.2, 0.92], outer: (x, y, z) => o(x, y, z), cavity: (x, y, z) => i(x, y, z),
    paint: `float a=atan(p.x,p.z);c=mix(${hex('#e6b39a')},${hex('#d58f78')},smoothstep(.0,2.2,p.y));r=.55;
     float k=a/TAU*9.,id=floor(k),R=max(.3,length(p.xz));vec2 q=vec2((fract(k)-.5)*TAU/9.*R,p.y);float hh=.95+.38*fract(sin(id*12.9+3.)*43.7);q.x+=.035*sin(q.y*5.+id*2.);
     vec3 lf=${hex('#5f7350')};float e=max(abs(q.x)-.011,max(.14-q.y,q.y-hh));
     for(int i=0;i<4;i++){float y=.3+.17*float(i),s=mod(float(i),2.)<.5?1.:-1.;vec2 v=rt(q-vec2(0.,y),s*.8);e=min(e,ov(v,vec2(0.,.09),vec2(.03,.085)));}
     c=mix(c,lf,st(e));vec2 f=q-vec2(0.,hh+.04);float an=atan(f.x,f.y),pt=length(f)-.082*(.72+.28*cos(an*6.));
     vec3 fc=mod(id,3.)<.5?${hex('#fbeed3')}:mod(id,3.)<1.5?${hex('#a8413c')}:${hex('#eeb04f')};c=mix(c,fc,st(pt));c=mix(c,${hex('#8a4a2a')},st(length(f)-.026));
     c=mix(c,${hex('#fbeed3')},st(abs(p.y-1.62)-.014)+st(abs(p.y-1.70)-.008));c=mix(c,${hex('#a8413c')},st(.09-(2.2-p.y))*0.+st(2.13-p.y));c*=.95+.1*ns(p*14.);
     if(inner>.5){c=${hex('#c9805f')};r=.8;}`
  });
}
{
  const S = 0.86;
  const o = (x, y, z) => {
    x = x / S + 0.12; y /= S; z /= S; let d = ell(x, y - 0.82, z, 0.92, 0.74, 0.92);
    d = smin(d, cyl(x, y, z, 0.5, 0, 0.3, 0.05), 0.1);
    d = smin(d, min(cap(x, y, z, 0.7, 0.62, 0, 1.08, 0.88, 0, 0.21, 0.13), cap(x, y, z, 1.08, 0.88, 0, 1.36, 1.34, 0, 0.13, 0.1)), 0.16);
    d = smin(d, max(tor(x + 0.98, y - 0.9, z, 0.38, 0.09), 0.6 - L3(x, y - 0.8, z)), 0.1);
    d = smin(d, L2(L2(x, z) - 0.46, y - 1.46) - 0.05, 0.05);
    d = smin(d, cap(x, y, z, 0, 1.5, 0, 0, 1.64, 0, 0.07), 0.05); d = smin(d, L3(x, y - 1.75, z) - 0.135, 0.04); return d * S;
  };
  add({
    id: 'teapot', clay: '#ead2b0', bounds: [-1.4, 0, -0.82, 1.2, 1.66, 0.82], outer: o,
    cavity: (x, y, z) => { const X = x / S + 0.12, Y = y / S, Z = z / S; return min(ell(X, Y - 0.82, Z, 0.8, 0.62, 0.8), cap(X, Y, Z, 1.0, 0.84, 0, 1.4, 1.5, 0, 0.055)) * S; },
    paint: `vec3 q=p/${S};q.x+=.12;vec3 cr=${hex('#f6e6c8')};c=mix(${hex('#b8433a')},${hex('#9c3230')},ns(p*2.));r=.17;
     float body=step(length(q-vec3(0.,.82,0.)),1.02);float a=atan(q.x,q.z);float y=(q.y-.3)/.27;float row=floor(y);float R=length(q.xz);
     float cnt=row==1.||row==2.?12.:9.;float s=(fract(a/TAU*cnt+row*.5)-.5)*TAU/cnt*R;float dd=length(vec2(s,(fract(y)-.5)*.27))-.072;
     if(q.y<1.36&&q.y>.3&&body>.5)c=mix(c,cr,st(dd));
     c=mix(c,cr,st(abs(q.y-1.46)-.05)*step(R,.6));c=mix(c,cr,st(length(q-vec3(0.,1.75,0.))-.15));c=mix(c,cr,st(q.y-.13));c=mix(c,cr,st(1.27-q.y)*step(.9,q.x));if(inner>.5)c=cr;`
  });
}
{
  const o = (x, y, z) => {
    const az = abs(z); let d = ell(x, y - 0.86, z, 0.96, 0.7, 0.72);
    d = smin(d, ell(x - 0.62, y - 1.0, z, 0.5, 0.48, 0.5), 0.2);
    d = smin(d, min(cap(x, y, az, 0.45, 0.2, 0.36, 0.45, 0.5, 0.33, 0.19), cap(x, y, az, -0.48, 0.2, 0.36, -0.48, 0.5, 0.33, 0.19)), 0.1); d = smax(d, -y + 0.02, 0.05);
    const u = x - 1.12; d = smin(d, max(L2(y - 0.98, z) - 0.2, abs(u) - 0.12) - 0.03, 0.06);
    d = smin(d, ell((x - 0.52) + (y - 1.42) * 0.3, y - 1.44, az - 0.3, 0.09, 0.2, 0.15), 0.06);
    d = smin(d, max(tor((x + 0.98), y - 1.02, z, 0.1, 0.045), -x - 1.2), 0.04); return d;
  };
  add({
    id: 'pig', clay: '#f0c9b0', bounds: [-1.16, 0, -0.76, 1.28, 1.66, 0.76], wall: 0.1, outer: o,
    sdf: (x, y, z) => max(smax(o(x, y, z), -o(x, y, z) - 0.1, 0.02), -box(x + 0.12, y - 1.5, z, 0.2, 0.2, 0.035, 0.02)),
    paint: `c=mix(${hex('#eda69a')},${hex('#f5c2ae')},smoothstep(.2,1.5,p.y));r=.2;float z=abs(p.z);
     c=mix(c,${hex('#d9776f')},st(length(vec2(p.y-.98,p.z))-.215)*smoothstep(1.17,1.2,p.x)*.75);c=mix(c,${hex('#7c3a36')},st(ov(vec2(p.y,z),vec2(.98,.075),vec2(.065,.035)))*step(1.2,p.x));
     if(p.x>.6){float ey=length(p-vec3(.96,1.17,sign(p.z)*.27))-.075;c=mix(c,${hex('#33201e')},st(ey));c=mix(c,vec3(1.),st(length(p-vec3(1.0,1.21,sign(p.z)*.25))-.027));
      c=mix(c,${hex('#e0695f')},.6*smoothstep(.17,.03,length(p-vec3(.88,.92,sign(p.z)*.42))));}
     float a=atan(p.y-.86,p.x);vec2 q=vec2(p.x+.25,p.y-.9);float an=atan(q.x,q.y);if(z>.4&&p.x<.4){float f=length(q)-.2*(.75+.25*cos(an*5.));c=mix(c,${hex('#fbeed3')},st(f));c=mix(c,${hex('#e7a83e')},st(length(q)-.06));}
     c=mix(c,${hex('#c96b66')},st(p.y-.09));if(inner>.5){c=${hex('#e8b7a2')};r=.8;}`
  });
}
{
  const o = (x, y, z) => {
    let d = smin(ell(x + 0.18, y - 0.56, z, 0.98, 0.58, 0.64), ell(x + 0.62, y - 0.5, z, 0.58, 0.52, 0.6), 0.2);
    const hx = x - 0.62, hy = y - 1.05, hz = z - 0.12; d = smin(d, ell(hx, hy, hz, 0.5, 0.44, 0.45), 0.16);
    const ax = abs(hx); const ear = max(ell(ax - 0.27, hy - 0.3, hz, 0.17, 0.36, 0.12), -hy + 0.1); d = smin(d, ear, 0.07);
    d = smin(d, ell(hx, hy + 0.13, hz - 0.38, 0.17, 0.12, 0.13), 0.06);
    d = smin(d, min(cap(x, y, z, 0.4, 0.2, 0.2, 0.42, 0.14, 0.62, 0.13), cap(x, y, z, 0.7, 0.2, 0.2, 0.74, 0.14, 0.6, 0.13)), 0.1);
    const a = atan2(z, x + 0.2), R = L2((x + 0.2) / 1.0, z / 0.76); if (z > -0.2) d = smin(d, L2((R - 0.98) * 0.8, y - 0.14) - 0.12 + max(0, 1.55 - a) * 0.3, 0.05);
    return smax(d, 0.02 - y, 0.05);
  };
  add({
    id: 'cat', clay: '#efd3ab', bounds: [-1.38, 0, -0.8, 1.16, 1.74, 0.92], wall: 0.1, outer: o,
    paint: `vec3 w=${hex('#fbeedb')};float n=ns(p*4.);c=mix(${hex('#e39a4e')},${hex('#efb46c')},smoothstep(.1,1.2,p.y)+.2*n);r=.3;
     float sx=sin((p.x+.12*n)*13.+p.y*1.5);if(p.x<.32)c=mix(c,${hex('#b8652f')},smoothstep(.35,.6,sx)*smoothstep(.3,.62,p.y));
     vec3 h=p-vec3(.62,1.05,.12);if(p.x>.18&&p.y>.72){float ax=abs(h.x);
      c=mix(c,${hex('#b8652f')},st(max(abs(ax-.10)-.028,.2-h.y))*step(h.y,.44)*step(.0,h.z));c=mix(c,${hex('#b8652f')},st(max(abs(h.y-.02+ax*.25)-.02,.34-ax))*step(-.1,h.z));
      if(h.z>.1){c=mix(c,w,st(ov(h.xy,vec2(0.,-.15),vec2(.2,.15))));float e=length(vec2(ax-.2,h.y-.04))-.085;c=mix(c,${hex('#4a2a20')},st(max(abs(e)-.014,h.y-.04)));
       c=mix(c,${hex('#d4716a')},st(ov(h.xy,vec2(0.,-.065),vec2(.05,.034))));float mo=length(vec2(ax-.045,h.y+.13))-.045;c=mix(c,${hex('#4a2a20')},st(max(abs(mo)-.009,h.y+.13)));
       c=mix(c,${hex('#e88f78')},.45*smoothstep(.1,.03,length(vec2(ax-.3,h.y+.1))));
       c=mix(c,w,st(sg(vec2(ax,h.y),vec2(.24,-.12),vec2(.42,-.09))-.006)*.8+st(sg(vec2(ax,h.y),vec2(.24,-.16),vec2(.41,-.19))-.006)*.8);
       c=mix(c,${hex('#e59a88')},st(ov(vec2(ax,h.y),vec2(.27,.42),vec2(.075,.16))));}}
     else if(p.z>.56&&p.y<.3&&p.x>.2)c=mix(c,w,.95);
     c=mix(c,w,st(ov(vec2(p.x,p.y),vec2(.62,.5),vec2(.3,.22)))*step(.3,p.z));if(inner>.5){c=${hex('#e8c597')};r=.8;}`
  });
}
{
  const o = profile([[0, 0.56], [0.1, 0.62], [0.55, 0.8], [0.95, 0.75], [1.3, 0.5], [1.5, 0.5], [1.75, 0.56], [2.0, 0.46], [2.16, 0.26], [2.22, 0.08]]);
  add({
    id: 'doll', clay: '#e3bf8b', bounds: [-0.82, 0, -0.82, 0.82, 2.24, 0.82], wall: 0.12, outer: (x, y, z) => o(x, y, z),
    paint: `float a=atan(p.x,p.z);float ax=abs(a);vec3 red=${hex('#b63e36')},cr=${hex('#f9ead0')},gn=${hex('#55704e')},yl=${hex('#ecb250')};r=.18;
     vec2 f=vec2(p.x,p.y-1.66);c=red;float dt=length(vec2((fract(a/TAU*14.)-.5)*.24,(fract(p.y*5.)-.5)*.2))-.028;if(p.y>1.32)c=mix(c,yl,st(dt));
     if(p.z>0.){float fc=ov(f,vec2(0.,0.),vec2(.36,.34));c=mix(c,yl,st(fc-.045));c=mix(c,${hex('#6a3a22')},st(fc));float sk=max(ov(f,vec2(0.,-.02),vec2(.33,.3)),-ov(vec2(abs(f.x),f.y),vec2(.24,.3),vec2(.25,.2)));c=mix(c,${hex('#f7d9b6')},st(sk));
      float m=abs(f.x);c=mix(c,${hex('#3a2420')},st(ov(vec2(m,f.y),vec2(.13,.01),vec2(.032,.042))));c=mix(c,vec3(1.),st(length(vec2(m-.122,f.y-.025))-.011));c=mix(c,${hex('#5c3323')},st(abs(length(vec2(m-.13,f.y+.03))-.12)-.01)*step(.06,f.y));
      c=mix(c,${hex('#e9836f')},.7*smoothstep(.085,.03,length(vec2(m-.2,f.y+.09))));c=mix(c,${hex('#b6343a')},st(ov(f,vec2(0.,-.14),vec2(.05,.026))));
      if(p.y<1.32){vec2 q=vec2(p.x,p.y-.66);float ap=ov(q,vec2(0.,-.02),vec2(.52,.6));c=mix(c,cr,st(ap-.03));c=mix(c,yl,st(ap));float an=atan(q.x,q.y),R=length(q);
       float lf=min(ov(rt(vec2(abs(q.x),q.y+.18),.9),vec2(0.,.2),vec2(.06,.16)),ov(rt(vec2(abs(q.x),q.y-.1),1.5),vec2(0.,.26),vec2(.05,.12)));c=mix(c,gn,st(lf));
       c=mix(c,red,st(R-.21*(.85+.15*cos(an*7.))));c=mix(c,${hex('#e0776a')},st(R-.13*(.85+.15*cos(an*6.+1.))));c=mix(c,cr,st(R-.05));}}
     if(p.y<1.36&&p.y>1.22)c=mix(c,yl,st(abs(p.y-1.29)-.03));c=mix(c,gn,st(p.y-.2));c=mix(c,yl,st(abs(p.y-.21)-.02));if(inner>.5){c=${hex('#d8b07a')};r=.85;}`
  });
}
{
  const o = (x, y, z) => {
    const b = box(x, y - 0.52, z, 0.68, 0.54, 0.56, 0.05), ax = abs(x);
    const rf = max((ax * 0.72 + (y - 1.72) * 0.694), 0.86 - y, abs(z) - 0.7) - 0.03; let d = min(max(b, 0), 1) + min(b, 0); d = smin(d, max(rf, -((ax * 0.72 + (y - 1.55) * 0.694)) - (y > 0.95 ? 9 : 0)), 0.03);
    return smin(d, box(x - 0.36, y - 1.45, z + 0.18, 0.13, 0.36, 0.13, 0.03), 0.03);
  };
  const holes = (x, y, z) => { const ax = abs(x); let d = max(box(ax - 0.4, y - 0.62, z, 0.13, 0.17, 2, 0.03), 0.3 - abs(z)); d = min(d, box(x, y - 0.66, z - 0, 2, 0.15, 0.14, 0.03)); return min(d, max(L2(x, y - 1.22) - 0.12, 0.3 - z)); };
  const cav = (x, y, z) => min(box(x, y - 0.55, z, 0.56, 0.46, 0.44, 0.03), max(abs(x) * 0.72 + (y - 1.55) * 0.694, 0.9 - y, abs(z) - 0.44));
  add({
    id: 'house', clay: '#e6c79d', bounds: [-0.92, -0.02, -0.76, 0.92, 1.86, 0.76], outer: o, cavity: cav, glow: 1,
    sdf: (x, y, z) => smax(max(o(x, y, z), -cav(x, y, z)), -holes(x, y, z), 0.02),
    paint: `vec3 w=${hex('#f4e2c3')};c=w*(.94+.1*ns(p*7.));r=.6;float ax=abs(p.x);float roof=step(.84,p.y)*step(1.6-p.y*1.0,ax*1.037+.0)*step(.02,n.y);
     bool rf=p.y>.84&&(ax*.72+(p.y-1.72)*.694)>-.06&&!(p.x>.22&&p.x<.5&&p.z<-.04&&p.z>-.32&&p.y>1.5-.0*p.x&&n.y<.6);
     float sl=ax*.694-p.y*.72;float row=floor(sl*9.);vec2 q=vec2(fract(p.z*6.+mod(row,2.)*.5)-.5,fract(sl*9.));float sc=length(vec2(q.x*1.2,q.y-.1));
     if(rf){c=mix(${hex('#8e3f30')},${hex('#c26648')},hs(vec3(row,floor(p.z*6.+mod(row,2.)*.5),1.)));c*=1.-.45*smoothstep(.55,.72,sc)*step(.05,n.y);r=.5;if(abs(p.z)>.66)c=${hex('#fbf0dc')};}
     else if(p.y>1.3&&p.x>.2)c=${hex('#a85a42')}*(.8+.3*step(.12,fract(p.y*11.)));
     else if(p.z>.5){vec2 f=p.xy;float dr=max(abs(f.x)-.15,max(-f.y,f.y-.5));float da=min(dr,length(f-vec2(0.,.5))-.15);c=mix(c,${hex('#6d8a6b')},st(da));c=mix(c,${hex('#4d6650')},st(abs(da+.03)-.008));c=mix(c,${hex('#e7b44e')},st(length(f-vec2(.08,.32))-.022));
       float wn=max(abs(ax-.4)-.17,abs(f.y-.62)-.21);c=mix(c,${hex('#8e4a34')},st(wn));vec2 fl=vec2(ax-.4,f.y-.4);c=mix(c,${hex('#5e7d56')},st(max(abs(fl.x)-.17,abs(fl.y)-.05)));c=mix(c,${hex('#d6605a')},st(length(vec2(fract(fl.x*12.)-.5,fl.y*12.-.2))-.28)*step(abs(fl.x),.17));
       c=mix(c,${hex('#8e4a34')},st(abs(length(f-vec2(0.,1.22))-.14)-.025));}
     else if(abs(p.x)>.6){float wn=max(abs(p.z)-.18,abs(p.y-.66)-.19);c=mix(c,${hex('#8e4a34')},st(wn));}
     if(p.y<.08)c=${hex('#b99672')};if(inner>.5){c=${hex('#ffd38a')};r=.9;c=vec3(.8,.4,.1);e=vec3(1.,.42,.09)*.8;}`
  });
}
{
  const pot = profile([[0, 0.5], [0.08, 0.53], [0.62, 0.68], [0.66, 0.78], [0.86, 0.8], [0.9, 0.76]]);
  const body = (x, y, z) => { const a = atan2(x, z), rb = 0.045 * cos(a * 11) * min(1, L2(x, z) * 3); return ell(x, y - 1.3, z, 0.6, 0.72, 0.6) - rb; };
  const o = (x, y, z) => {
    let d = min(pot(x, y, z), body(x, y, z) * 0.85); d = smin(d, min(cap(x, y, z, 0.5, 1.2, 0.1, 0.86, 1.36, 0.14, 0.13, 0.17), cap(x, y, z, 0.86, 1.36, 0.14, 0.88, 1.62, 0.14, 0.18, 0.15)), 0.06);
    const a = atan2(x, z), R = L2(x, z); return smin(d, ell(x, y - 2.06, z, 0.24 + 0.05 * cos(a * 6), 0.13, 0.24 + 0.05 * cos(a * 6)) + (R < 0.12 ? (0.12 - R) * 0.5 : 0), 0.04);
  };
  add({
    id: 'cactus', clay: '#cf8f62', bounds: [-0.86, 0, -0.86, 1.08, 2.2, 0.86], outer: o,
    paint: `float a=atan(p.x,p.z),R=length(p.xz);bool pt=p.y<.9&&(p.y<.62||R>.62);r=.45;
     if(pt){c=${hex('#c97048')}*(.92+.14*ns(p*8.));vec3 w=${hex('#f8e6c6')};float z=abs(fract(a/TAU*12.)-.5)*.2;c=mix(c,w,st(abs(p.y-.3-z)-.022));c=mix(c,${hex('#7a3b2a')},st(abs(p.y-.2-z)-.012));c=mix(c,w,st(length(vec2((fract(a/TAU*12.+.5)-.5)*.32,p.y-.5))-.03));if(p.y>.66)c=mix(c,w,st(abs(p.y-.76)-.03));r=.7;}
     else if(p.y>1.96&&R<.34){c=mix(${hex('#f3c14e')},${hex('#e5727e')},smoothstep(.06,.12,R));c=mix(c,${hex('#f7b0ab')},smoothstep(.17,.28,R));}
     else{c=mix(${hex('#4f7a4c')},${hex('#8db071')},.5+.5*cos(a*11.));if(p.x>.64)c=mix(${hex('#5f8a55')},${hex('#8db071')},ns(p*7.));float s=fract(a/TAU*11.+.0);vec2 q=vec2((s>.5?s-1.:s)*TAU/11.*max(R,.2),(fract(p.y*7.)-.5)/7.);c=mix(c,${hex('#fbf3d8')},st(min(abs(q.x)-.004+abs(q.y)*.25,max(length(q)-.016,-1.))+.0)*.0+st(length(q)-.02));c=mix(c,${hex('#fbf3d8')},st(max(length(q)-.05,min(abs(abs(q.x)-abs(q.y)),9.)-.004)));}
     if(inner>.5){c=${hex('#b9875c')};r=.85;}`
  });
}
{
  const stem = profile([[0, 0.48], [0.1, 0.52], [0.5, 0.4], [1.0, 0.32], [1.2, 0.34]]);
  const o = (x, y, z) => { const c = smax(ell(x, y - 1.0, z, 1.05, 0.86, 1.05), -ell(x, y - 0.72, z, 1.15, 0.42, 1.15), 0.08); return smin(stem(x, y, z), c, 0.1); };
  add({
    id: 'mushroom', clay: '#ecd5ae', bounds: [-1.08, 0, -1.08, 1.08, 1.88, 1.08], outer: o,
    paint: `float a=atan(p.x,p.z),R=length(p.xz);r=.22;vec3 cr=${hex('#fbeccd')};bool cp=p.y>.95&&n.y>-.25;
     if(cp){c=mix(${hex('#a5322c')},${hex('#d2563e')},smoothstep(.9,1.8,p.y)+.15*ns(p*5.));float f=1e3;
       for(int i=0;i<16;i++){float t=float(i),y=1.-1.05*(t+.4)/16.,g=t*2.39996+.5;vec3 d=vec3(sin(g)*sqrt(max(0.,1.-y*y)),y,cos(g)*sqrt(max(0.,1.-y*y)));vec3 v=normalize(vec3(p.x,(p.y-1.)*1.22,p.z));f=min(f,acos(clamp(dot(d,v),-1.,1.))-.1-.055*fract(t*.37));}c=mix(c,cr,st(f));}
     else if(R>.42&&p.y>.7){c=cr*(.72+.28*smoothstep(-.4,.4,sin(a*52.)));e=vec3(1.,.6,.25)*.12;r=.7;}
     else{c=mix(${hex('#e9d2a8')},cr,smoothstep(0.,1.,p.y));vec2 q=vec2(a*.45,p.y);if(p.z>0.){float d=max(abs(q.x)-.11,max(-q.y,q.y-.3));d=min(d,length(q-vec2(0.,.3))-.11);c=mix(c,${hex('#7a4a30')},st(d));c=mix(c,${hex('#a56a43')},st(d+.025));c=mix(c,${hex('#e7b44e')},st(length(q-vec2(.055,.22))-.016));float w=length(q-vec2(0.,.62))-.075;c=mix(c,${hex('#7a4a30')},st(w-.02));if(w<0.){c=${hex('#ffd98f')};e=vec3(1.,.45,.12)*.5;}c=mix(c,${hex('#7a4a30')},st(min(abs(q.x),abs(q.y-.62))-.009)*st(w));}}
     c=mix(c,${hex('#7f9160')},st(p.y-.05-.05*ns(vec3(a*6.,1.,1.))));if(inner>.5){c=${hex('#e6c795')};r=.85;}`
  });
}
// ---------- вторая дюжина (версия 1.6) ----------
{ // ляган: блюдо стоит на подставке, наклонено назад на 0.26 рад
  const ct = cos(0.26), sn = sin(0.26);
  const o = (x, y, z) => {
    const q = y - 0.99, v = q * ct - z * sn, w = q * sn + z * ct, R = L2(x, v), t = max(0, (R - 0.5) / 0.48), s = 0.708 * t;
    let d = smax(abs(w - 0.17 * t * t) / sqrt(1 + s * s) - 0.05, R - 0.98, 0.05);
    d = smin(d, box(x, y - 0.1, z - 0.02, 0.56, 0.1, 0.36, 0.07), 0.05);
    return smin(d, cap(x, y, z, 0, 0.14, -0.24, 0, 0.92, -0.1, 0.09, 0.07), 0.05);
  };
  add({
    id: 'lagan', clay: '#e2b48c', bounds: [-1.02, 0, -0.44, 1.02, 2.02, 0.5], outer: o,
    paint: `vec3 w=${hex('#f7efdf')},b=${hex('#24539c')},t=${hex('#2f9ea6')},dk=${hex('#1c2f60')},oc=${hex('#d8963a')};float q=p.y-.99,v=q*.9664-p.z*.2571,h=q*.2571+p.z*.9664,R=length(vec2(p.x,v)),a=atan(p.x,v);float u=max(0.,(R-.5)/.48);
     bool dish=abs(h-.17*u*u)<.085&&R<1.01&&!(p.y<.2&&(h>.23||h<.05));r=.14;c=w;
     if(!dish){c=mix(${hex('#7a4a2c')},${hex('#a56a3e')},ns(vec3(p.x*3.,p.y*22.,p.z*3.)));r=.5;}
     else if(n.z*.9664+n.y*.2571>-.1){
       float s=fract(a/TAU*8.+.5)-.5;vec2 k=vec2(s*TAU/8.*R,R);c=mix(c,b,st(ov(k,vec2(0.,.2),vec2(.062,.13))));c=mix(c,t,st(ov(k,vec2(0.,.2),vec2(.03,.085))));c=mix(c,oc,st(R-.075));c=mix(c,dk,st(abs(R-.078)-.008));
       c=mix(c,dk,st(abs(R-.375)-.010));c=mix(c,t,st(abs(R-.405)-.012));
       float s2=fract(a/TAU*12.)-.5;vec2 m=rt(vec2(s2*TAU/12.*R,R-.54),.35);float bu=ov(m,vec2(0.),vec2(.075*(1.-m.y*3.),.105));c=mix(c,b,st(bu));c=mix(c,w,st(bu+.018));c=mix(c,t,st(bu+.030));c=mix(c,oc,st(length(m-vec2(0.,-.03))-.018));
       float s3=fract(a/TAU*12.+.5)-.5;c=mix(c,dk,st(length(vec2(s3*TAU/12.*R,R-.60))-.022));
       c=mix(c,dk,st(abs(R-.675)-.010));float s4=abs(fract(a/TAU*24.)-.5);c=mix(c,b,st((R-.70-.36*s4)*.8)*step(.685,R));c=mix(c,t,st((R-.70-.36*(s4-.17))*.8)*step(.685,R));
       c=mix(c,oc,st(length(vec2((fract(a/TAU*24.)-.5)*TAU/24.*R,R-.895))-.016));c=mix(c,t,st(.945-R));c=mix(c,dk,st(abs(R-.94)-.006));}
     else{c=mix(w,b,st(abs(R-.6)-.012));}`
  });
}
add({
  id: 'pomegranate', clay: '#d99b78', bounds: [-0.98, 0, -0.98, 0.98, 2.08, 0.98],
  outer: (x, y, z) => {
    const a = atan2(x, z), R = L2(x, z), l = 0.022 * cos(a * 6) * min(1, R * 2); let d = ell(x, y - 0.84, z, 0.92, 0.84, 0.92) - l;
    const k = max(0, (y - 1.55) / 0.45), cr = smax(abs(R - 0.2 - 0.17 * k * k) - 0.055, max(y - 1.84 - 0.17 * cos(a * 6), 1.5 - y), 0.03);
    d = smin(d, cr * 0.85, 0.09); return smax(d, 0.03 - y, 0.06);
  },
  paint: `float a=atan(p.x,p.z);c=mix(${hex('#8e1f2c')},${hex('#c93a35')},smoothstep(.1,1.5,p.y+.35*ns(p*2.5)));c=mix(c,${hex('#e58a4c')},.55*smoothstep(1.2,1.62,p.y));r=.15;
   vec2 q=vec2(a*.86,p.y-.82);float wv=.035*sin(atan(q.x,q.y)*7.+1.);float f=ov(q,vec2(0.),vec2(.46+wv,.52+wv));
   if(p.z>0.&&p.y<1.5){c=mix(c,${hex('#f4dcae')},st(f-.05));c=mix(c,${hex('#e0b878')},st(f));
     vec2 g=q/.155;float row=floor(g.y*1.15);vec2 k=vec2(fract(g.x+mod(row,2.)*.5)-.5,fract(g.y*1.15)-.5);float s=ov(k,vec2(0.),vec2(.44,.5));vec3 sc=mix(${hex('#7d0f22')},${hex('#d8283c')},smoothstep(.45,-.35,k.y+.3*k.x));sc=mix(sc,${hex('#ffb3a6')},st(length(k-vec2(-.14,.18))-.09));c=mix(c,sc,st(s)*st(f+.02));}
   if(p.y>1.56){c=mix(${hex('#b9402f')},${hex('#e9b65a')},smoothstep(1.6,1.98,p.y));if(length(p.xz)<.2)c=${hex('#7a4a2a')};r=.3;}
   c=mix(c,${hex('#e9b65a')},st(abs(p.y-1.6)-.014)*step(1.57,p.y));if(inner>.5){c=${hex('#e2b893')};r=.8;}`
});
add({
  id: 'owl', clay: '#dcb48a', bounds: [-0.96, 0, -0.8, 0.96, 2.28, 0.88],
  outer: (x, y, z) => {
    const ax = abs(x); let d = smin(ell(x, y - 0.92, z, 0.8, 0.94, 0.7), ell(x, y - 1.52, z, 0.72, 0.52, 0.62), 0.18);
    const ex = ax - 0.45, ey = y - 1.98; d = smin(d, ell(ex * 0.94 + ey * 0.34, ey * 0.94 - ex * 0.34, z, 0.15, 0.32, 0.13), 0.12);
    d = smin(d, ell(ax - 0.76, y - 0.92, z + 0.04, 0.15, 0.6, 0.44), 0.06);
    d = smin(d, ell(ax - 0.27, y - 1.55, z - 0.55, 0.27, 0.27, 0.1), 0.04);
    d = smin(d, ell(x, y - 1.36, z - 0.68, 0.08, 0.14, 0.12), 0.03);
    d = smin(d, ell(ax - 0.27, y - 0.07, z - 0.52, 0.18, 0.09, 0.2), 0.04); return smax(d, 0.02 - y, 0.05);
  },
  paint: `float ax=abs(p.x);vec3 br=${hex('#8a5a3e')},cr=${hex('#f6e4c4')},oc=${hex('#e2a23f')},dk=${hex('#4b2d22')};r=.24;c=mix(br,${hex('#a87450')},ns(p*3.));
   float row=floor(p.y*7.),s=fract(p.x*5.5+mod(row,2.)*.5)-.5;vec2 k=vec2(s,fract(p.y*7.));float sc=length(vec2(s*1.05,k.y-1.))-.62;
   if(p.z>0.){float bl=ov(p.xy,vec2(0.,.72),vec2(.52,.66));c=mix(c,cr,st(bl));c=mix(c,${hex('#c98f5f')},st(abs(sc)-.055)*st(bl+.03)*step(p.y,1.24));}
   if(ax>.72&&p.y<1.55){float w=fract(p.y*5.+.25*sin(p.z*7.));c=mix(${hex('#6b4130')},${hex('#91603f')},st(abs(w-.5)-.28));}
   if(p.y>1.98&&ax>.3)c=mix(c,${hex('#e9b48f')},st(ov(vec2(ax,p.y),vec2(.5,2.06),vec2(.06,.13)))*step(0.,p.z));
   if(p.z>.38&&p.y>1.24){float R=length(vec2(ax-.27,p.y-1.55));float sp=abs(fract(atan(ax-.27,p.y-1.55)/TAU*18.)-.5);c=mix(c,cr,st(R-.27));c=mix(c,${hex('#d9a870')},st(sp-.12)*st(R-.255)*st(.19-R));c=mix(c,oc,st(R-.185));c=mix(c,${hex('#2c1a18')},st(R-.13));c=mix(c,vec3(1.),st(length(vec2(ax-.225,p.y-1.61))-.036)+st(length(vec2(ax-.31,p.y-1.50))-.016));
     if(p.z>.6&&ax<.1&&p.y<1.52){c=oc;}}
   if(p.y<.17&&p.z>.4&&ax<.48){c=mix(oc,dk,st(abs(fract((ax-.27)*11.+.5)-.5)-.07)*step(.6,p.z)*.6);}if(inner>.5){c=${hex('#d8b088')};r=.8;}`
});
add({
  id: 'goose', clay: '#ead9bd', bounds: [-1.34, 0, -0.8, 1.36, 2.18, 0.8],
  outer: (x, y, z) => {
    const az = abs(z); let d = ell(x + 0.16, y - 0.64, z, 0.96, 0.6, 0.62);
    d = smin(d, cap(x, y, z, -0.92, 0.82, 0, -1.2, 1.08, 0, 0.2, 0.07), 0.16); d = smin(d, ell(x + 0.28, y - 0.74, az - 0.55, 0.66, 0.36, 0.14), 0.05);
    d = smin(d, min(cap(x, y, z, 0.5, 0.78, 0, 0.72, 1.3, 0, 0.29, 0.2), cap(x, y, z, 0.72, 1.3, 0, 0.68, 1.8, 0, 0.2, 0.17)), 0.2);
    d = smin(d, ell(x - 0.75, y - 1.88, z, 0.32, 0.26, 0.24), 0.1); d = smin(d, ell(x - 1.1, y - 1.81, z, 0.23, 0.09, 0.14), 0.04);
    d = smin(d, L2(L2(x - 0.71, z) - 0.2, y - 1.34) - 0.085, 0.02); d = smin(d, cap(x, y, z, 0.86, 1.28, 0.16, 0.98, 0.9, 0.24, 0.07, 0.1), 0.03);
    d = smin(d, ell(x - 0.12, y - 0.06, az - 0.28, 0.32, 0.075, 0.17), 0.04); return smax(d, 0.015 - y, 0.04);
  },
  paint: `float az=abs(p.z);vec3 w=${hex('#fbf3e3')},or=${hex('#e8893a')},rd=${hex('#b8403a')},cr=${hex('#f6e0b8')};c=mix(w,${hex('#e6d9c4')},.7*smoothstep(.6,.1,p.y)+.15*ns(p*5.));r=.26;
   vec2 q=vec2(p.x+.28,p.y-.74);float wg=ov(q,vec2(0.),vec2(.66,.36));if(az>.4&&p.x<.45){c=mix(c,${hex('#cfc3b4')},st(wg));float s=fract((q.x+q.y*.5)*6.);c=mix(c,${hex('#9d9084')},st(abs(length(vec2(s-.5,fract(q.y*5.)-.9))-.42)-.05)*st(wg+.03)*step(q.x,.25));}
   if(p.x<-1.02)c=mix(c,${hex('#cfc3b4')},.8);
   float sc=abs(p.y-1.34);bool tl=p.x>.8&&p.y<1.34&&p.y>.78&&p.z>.06&&length(vec2(p.x-.92,p.z-.2))<.2&&p.x>.78+.0*p.y;if((sc<.1&&p.x>.38)||tl){c=mix(rd,cr,st(abs(fract((tl?p.y*7.:atan(p.z,p.x-.71)/TAU*14.))-.5)-.13));if(tl&&p.y<.86)c=cr;r=.75;}
   if(p.x>.98&&p.y>1.66&&p.y<1.96){c=mix(or,${hex('#c9652a')},st(abs(p.y-1.8+.02*sin(p.x*9.))-.008)*step(.06,az));c=mix(c,${hex('#6d3420')},st(length(vec2(p.x-1.17,az-.07))-.016)*step(1.82,p.y));}
   if(p.y>1.7&&p.x<1.){float ey=length(p-vec3(.86,1.96,sign(p.z)*.2))-.062;c=mix(c,${hex('#2c1c1a')},st(ey));c=mix(c,vec3(1.),st(length(p-vec3(.89,1.99,sign(p.z)*.235))-.022));c=mix(c,${hex('#f0a58c')},.6*smoothstep(.12,.03,length(p-vec3(.8,1.84,sign(p.z)*.22))));}
   if(p.y<.14&&p.x>-.24&&az<.47)c=mix(or,${hex('#c9652a')},st(abs(fract(az*12.)-.5)-.06)*step(.2,p.x));if(inner>.5){c=${hex('#e3cfae')};r=.8;}`
});
{
  const o = (x, y, z) => {
    const az = abs(z); let d = smin(cap(x, y, z * 0.8, -1.12, 0.1, 0, 0.7, 0.16, 0, 0.1, 0.2), cap(x, y, z, 0.62, 0.22, 0, 0.98, 0.82, 0, 0.23, 0.18), 0.2);
    d = smin(d, ell(x - 1.02, y - 0.9, z, 0.25, 0.22, 0.22), 0.08); d = smin(d, min(cap(x, y, az, 1.02, 1.0, 0.09, 1.12, 1.36, 0.17, 0.05), L3(x - 1.12, y - 1.4, az - 0.17) - 0.09), 0.05);
    const X = x + 0.14, Y = y - 0.96, R = L2(X, Y), g = 0.03 * cos(Math.log(max(R, 0.07)) * 10.2 - atan2(Y, X)); d = smin(d, ell(X, Y, z, 0.8, 0.78, 0.46) - g * min(1, R * 5), 0.04);
    return smax(d, 0.015 - y, 0.04);
  };
  add({
    id: 'snail', clay: '#e0c096', bounds: [-1.26, 0, -0.56, 1.3, 1.82, 0.56], outer: o,
    paint: `float az=abs(p.z);vec2 q=vec2(p.x+.14,p.y-.96);float R=length(q),k=log(max(R,.07))*10.2-atan(q.y,q.x);bool sh=length(vec3(q/vec2(.86,.84),p.z/.52))<1.02&&!(p.y<.3&&az<.24);
     c=mix(${hex('#e9cf9c')},${hex('#d9b27a')},ns(p*4.));r=.3;c=mix(c,${hex('#b98a58')},st(abs(fract(p.x*9.)-.5)-.10)*step(p.y,.12));
     if(sh){float v=.5+.5*cos(k);c=mix(${hex('#7b3b52')},${hex('#d9777a')},smoothstep(.0,.9,v));c=mix(c,${hex('#f4c38a')},smoothstep(.82,.97,v)*.8);float tu=floor((k+PI2)/TAU);c=mix(c,${hex('#f9e6c4')},st(length(vec2(fract(atan(q.y,q.x)/TAU*14.+.5*tu)-.5,(fract((k+PI2)/TAU)-.5)*1.2))-.13)*step(.2,R));r=.16;}
     if(p.x>.9&&p.y>1.3){c=mix(c,${hex('#2c1c1a')},st(length(p-vec3(1.16,1.41,sign(p.z)*.22))-.062));c=mix(c,vec3(1.),st(length(p-vec3(1.185,1.45,sign(p.z)*.235))-.02));}
     if(p.x>.9&&p.y<1.05&&p.y>.7){c=mix(c,${hex('#e8907a')},.7*smoothstep(.1,.03,length(p-vec3(1.13,.88,sign(p.z)*.17))));float m=length(vec2(p.y-.9,p.z))-.09;c=mix(c,${hex('#7a4030')},st(max(abs(m)-.010,p.y-.86))*step(1.1,p.x));}if(inner>.5){c=${hex('#dcbd8f')};r=.8;}`.replaceAll('PI2', '3.14159')
  });
}
add({
  id: 'clock', clay: '#d8c3a0', bounds: [-0.9, 0, -0.46, 0.9, 2.32, 0.5],
  outer: (x, y, z) => {
    const ax = abs(x), Y = y - 0.92; let d = cyl(x, z, Y, 0.78, -0.32, 0.32, 0.1); d = smin(d, tor(x, Y, z - 0.31, 0.71, 0.065), 0.03);
    d = smax(d, -cyl(x, z, Y, 0.655, 0.27, 1, 0.02), 0.03);
    const px = ax - 0.47, py = y - 1.7, t = px * 0.42 + py * 0.907; d = smin(d, smin(smax(L3(px, py, z) - 0.33, -t, 0.05), L3(px - 0.15, py - 0.32, z) - 0.075, 0.03), 0.02);
    d = smin(d, cap(x, y, z, 0, 1.6, 0, 0, 1.9, 0, 0.045), 0.03); d = smin(d, L3(x, y - 1.93, z) - 0.09, 0.02); d = smin(d, cap(ax, y, z, 0.34, 1.52, 0, 0.5, 1.78, 0, 0.07), 0.03);
    d = smin(d, max(tor(x, y - 1.74, z, 0.52, 0.05), 1.74 - y), 0.03); d = smin(d, cap(ax, y, z, 0.42, 0.34, 0, 0.6, 0.1, 0, 0.085, 0.1), 0.05); return smax(d, 0.02 - y, 0.03);
  },
  paint: `vec3 tl=${hex('#3d7f7c')},bs=${hex('#dba347')},cr=${hex('#fbf0d8')},dk=${hex('#3a2622')};vec2 q=vec2(p.x,p.y-.92);float R=length(q),ax=abs(p.x);c=mix(tl,${hex('#2f6664')},ns(p*2.5)*.7);r=.2;
   if(p.z<-.28){c=mix(c,bs,st(abs(R-.6)-.022));c=mix(c,bs,st(min(length(q-vec2(-.24,.0)),length(q-vec2(.24,.0)))-.10));c=mix(c,dk,st(min(sg(q,vec2(-.31,0.),vec2(-.17,0.)),sg(q,vec2(.24,-.07),vec2(.24,.07)))-.016));}
   if(p.z>.24&&R>.62&&R<.8){c=bs;r=.28;}
   if(p.z>.2&&R<.66&&n.z>.5){c=cr;r=.35;float a=atan(q.x,q.y);float s=fract(a/TAU*60.+.5)-.5;c=mix(c,dk,st(max(abs(s)*TAU/60.*R-.004,abs(R-.585)-.018)));float s2=fract(a/TAU*12.+.5)-.5;c=mix(c,dk,st(max(abs(s2)*TAU/12.*R-.016,abs(R-.555)-.052)));
     float s4=fract(a/TAU*4.+.5)-.5;c=mix(c,${hex('#c2473d')},st(length(vec2(s4*TAU/4.*R,R-.45))-.026));
     vec2 h=vec2(sin(-.96),cos(-.96)),m=vec2(sin(1.05),cos(1.05)),al=vec2(sin(3.75),cos(3.75));c=mix(c,${hex('#c2473d')},st(sg(q,vec2(0.),al*.26)-.012));c=mix(c,dk,st(sg(q,-h*.06,h*.29)-.030));c=mix(c,dk,st(sg(q,-m*.07,m*.44)-.021));c=mix(c,bs,st(R-.045));
     c=mix(c,${hex('#e99a86')},.55*smoothstep(.07,.02,length(vec2(ax-.27,q.y+.16))));c=mix(c,dk,st(max(abs(length(vec2(q.x,q.y+.13))-.09)-.011,q.y+.165)));}
   if(p.y>1.62&&(R>.84)){c=mix(bs,${hex('#f0c878')},smoothstep(1.7,2.1,p.y));r=.22;if(ax<.13&&p.y<2.1)c=${hex('#c2473d')};}
   if(p.y<.3&&ax>.4&&R>.79){c=bs;r=.28;}if(inner>.5){c=${hex('#cdb48c')};r=.8;}`
});
add({
  id: 'pumpkin', clay: '#e2a56c', bounds: [-1.12, 0, -1.12, 1.12, 2.0, 1.12],
  outer: (x, y, z) => {
    const a = atan2(x, z), R = L2(x, z); let d = ell(x, y - 0.74, z, 1.02, 0.76, 1.02) - 0.05 * cos(a * 10) * min(1, R * 1.7);
    d = smax(d, -(L3(x, y - 1.68, z) - 0.36), 0.22); d = smin(d, min(cap(x, y, z, 0, 1.2, 0, 0.06, 1.62, 0.02, 0.17, 0.11), cap(x, y, z, 0.06, 1.62, 0.02, 0.3, 1.84, 0.06, 0.11, 0.09)), 0.12);
    const u = x + 0.44, v = y - 1.42 - u * 0.34, w = z - 0.3; d = smin(d, ell(u, v + 0.25 * w, w, 0.36, 0.06, 0.25), 0.03); return smax(d, 0.03 - y, 0.08);
  },
  paint: `float a=atan(p.x,p.z),R=length(p.xz),l=.5+.5*cos(a*10.);c=mix(${hex('#b9531f')},${hex('#ee9138')},smoothstep(0.,.75,l));c=mix(c,${hex('#f8b45c')},.5*smoothstep(.75,1.,l)*smoothstep(.2,1.1,p.y));c*=.93+.12*ns(vec3(a*16.,p.y*3.,2.));r=.24;c=mix(c,${hex('#f9c874')},.7*speck(p,22.));
   vec3 g=mix(${hex('#5d6f3a')},${hex('#8d9a52')},.5+.5*sin(a*9.));bool lf=p.x<-.08&&length(vec2((p.x+.44)/.4,(p.z-.3)/.29))<1.&&p.y>1.12&&abs(p.y-1.42-(p.x+.44)*.34+.25*(p.z-.3))<.1;
   if(R<.34&&p.y>1.32&&!lf)c=mix(g,${hex('#a9894a')},smoothstep(1.7,1.95,p.y));if(lf){vec2 q=vec2(p.x+.44,p.z-.3);c=mix(${hex('#4f7040')},${hex('#7f9c55')},ns(p*6.));c=mix(c,${hex('#c3cc86')},st(min(abs(q.y)-.010,max(abs(abs(q.y)-fract(q.x*6.)*.16+.0)-.008,abs(q.y)-.17))));}
   if(p.y<.06)c=${hex('#c98a55')};if(inner>.5){c=${hex('#f2c98a')};r=.8;}`
});
{
  const tw = profile([[0.16, 0.54], [0.6, 0.45], [1.0, 0.385], [1.52, 0.33]]);
  const o = (x, y, z) => {
    const R = L2(x, z), a = atan2(x, z); let d = smax(ell(x, y - 0.08, z, 0.98, 0.38, 0.9) - 0.035 * sin(x * 7 + 1) * sin(z * 6) - 0.03 * sin(a * 9), 0.02 - y, 0.05);
    d = smin(d, tw(x, y, z), 0.06); d = smin(d, cyl(x, y, z, 0.47, 1.5, 1.59, 0.03), 0.02); d = smin(d, L2(R - 0.43, y - 1.78) - 0.038, 0.02);
    const k = Math.round(a / (PI / 4)) * PI / 4; d = smin(d, max(L2(x - sin(k) * 0.43, z - cos(k) * 0.43) - 0.034, max(y - 1.78, 1.55 - y)), 0.02);
    d = smin(d, cyl(x, y, z, 0.25, 1.55, 1.94, 0.02), 0.02); d = smin(d, smax(ell(x, y - 1.92, z, 0.35, 0.28, 0.35), 1.92 - y, 0.03), 0.02); d = smin(d, L3(x, y - 2.22, z) - 0.065, 0.03);
    const hx = x - 0.56, hz = z - 0.26, rf = max(abs(hx) * 0.76 + (y - 0.86) * 0.65, max(0.52 - y, abs(hz) - 0.25)); return smin(d, min(box(hx, y - 0.4, hz, 0.19, 0.2, 0.2, 0.02), rf), 0.02);
  };
  add({
    id: 'lighthouse', clay: '#e4cba6', bounds: [-1.06, 0, -0.98, 1.06, 2.32, 0.98], outer: o,
    paint: `float a=atan(p.x,p.z),R=length(p.xz);vec3 w=${hex('#f8ecd4')},rd=${hex('#b9443a')},gr=${hex('#8d8478')},bl=${hex('#4e6f7e')};r=.4;vec2 h=vec2(p.x-.56,p.z-.26);bool hut=abs(h.x)<.33&&abs(h.y)<.28&&p.y>.3&&p.y<.92&&p.x>.34&&R>.44;
     if(hut){if(p.y>.5&&abs(h.x)*.76+(p.y-.86)*.65>-.05){c=mix(${hex('#4c6a78')},${hex('#6d8d97')},step(.5,fract(p.y*14.)));}else{c=w;if(h.y>.17){float d=max(abs(h.x)-.07,abs(p.y-.44)-.075);c=mix(c,${hex('#7a4a30')},st(d-.02));if(d<0.){c=${hex('#ffd98f')};e=vec3(1.,.45,.12)*.5;}}}}
     else if(p.y>1.94){c=rd;r=.25;if(p.y>2.17)c=${hex('#e5b050')};}
     else if(p.y>1.6&&R<.3){c=${hex('#ffe3a0')};float s=abs(fract(a/TAU*8.)-.5);e=vec3(1.,.58,.18)*1.1;if(s>.45||p.y<1.64||p.y>1.9){c=${hex('#5a4038')};e=vec3(0.);}}
     else if(p.y>1.48){c=${hex('#5a4038')};if(p.y<1.6)c=w;r=.45;}
     else if(R<.56-.1*p.y+.03&&p.y>.3){float s=step(.5,fract((p.y-.02)*1.9));c=mix(w,rd,s);c*=.96+.06*ns(p*18.);r=.3;vec2 q=vec2(a*.45,p.y);if(p.z>0.){float d=max(abs(q.x)-.1,max(.3-q.y,q.y-.66));d=min(d,length(q-vec2(0.,.66))-.1);c=mix(c,${hex('#f3dcae')},st(d-.025));c=mix(c,${hex('#5e7f86')},st(d));c=mix(c,${hex('#e7b44e')},st(length(q-vec2(.055,.52))-.016));}
       float d2=length(vec2(p.x,p.y-1.14)*vec2(1.,.8))-.062;if(p.z>0.){c=mix(c,${hex('#5a4038')},st(d2-.02));if(d2<0.){c=${hex('#ffd98f')};e=vec3(1.,.45,.12)*.5;}}}
     else{c=mix(gr,${hex('#5f5852')},ns(p*7.));c=mix(c,${hex('#7f9160')},smoothstep(.25,.4,p.y+.18*ns(p*5.)));c=mix(c,${hex('#dbe6de')},st(p.y-.075-.045*ns(vec3(a*7.,1.,2.))));c=mix(c,bl,st(p.y-.035-.02*ns(vec3(a*9.,3.,2.))));r=.65;}
     if(inner>.5){c=${hex('#dcc19a')};r=.85;}`
  });
}
add({
  id: 'radio', clay: '#dcb98e', bounds: [-1.08, 0, -0.5, 1.08, 1.98, 0.56],
  outer: (x, y, z) => {
    const ax = abs(x), az = abs(z); let d = box(x, y - 0.68, z, 1.0, 0.54, 0.38, 0.16); d = smin(d, cap(ax, y, az, 0.74, 0.2, 0.2, 0.8, 0.06, 0.24, 0.09, 0.065), 0.03);
    d = smin(d, min(cap(ax, y, z, 0.66, 1.16, 0, 0.58, 1.44, 0, 0.06), cap(ax, y, z, 0.58, 1.44, 0, 0, 1.47, 0, 0.06, 0.075)), 0.05);
    d = smin(d, cyl(ax * 0 + x - 0.36, z, y - 0.42, 0.115, 0.2, 0.47, 0.03), 0.015); d = smin(d, cyl(x - 0.72, z, y - 0.42, 0.115, 0.2, 0.47, 0.03), 0.015);
    d = smin(d, min(cap(x, y, z, 0.82, 1.1, -0.2, 0.98, 1.84, -0.26, 0.04), L3(x - 0.99, y - 1.88, z + 0.26) - 0.07), 0.03); return smax(d, 0.01 - y, 0.03);
  },
  paint: `vec3 mt=${hex('#7fa893')},cr=${hex('#f8ebce')},bs=${hex('#dba347')},dk=${hex('#45302a')};c=mix(mt,${hex('#6b9481')},ns(p*2.));r=.22;vec2 q=vec2(p.x,p.y-.68);
   if(p.z>.3&&n.z>.4&&length(q-vec2(.36,-.26))>.13&&length(q-vec2(.72,-.26))>.13){float pn=max(abs(q.x)-.86,abs(q.y)-.41);c=mix(c,cr,st(pn));c=mix(c,bs,st(abs(pn)-.012));
     vec2 s=q-vec2(-.42,0.);float R=length(s);c=mix(c,bs,st(abs(R-.345)-.016));if(R<.33){vec2 g=fract(s*13.)-.5;c=mix(${hex('#b98a5a')},dk,st(length(g)-.27));r=.8;}
     vec2 d=q-vec2(.42,.14);float w=max(abs(d.x)-.36,abs(d.y)-.14);c=mix(c,dk,st(w-.022));if(w<0.){c=${hex('#ffe2a4')};e=vec3(1.,.5,.15)*.35;float tk=abs(fract(d.x*14.)-.5)/14.;c=mix(c,dk,st(max(tk-.004,abs(d.y+.05)-(abs(fract(d.x*14./4.)-.5)<.14?.05:.028))));c=mix(c,${hex('#c2473d')},st(max(abs(d.x-.09)-.009,abs(d.y)-.12)));e*=1.-st(max(abs(d.x-.09)-.009,abs(d.y)-.12));}
     c=mix(c,${hex('#c2473d')},st(length(q-vec2(.54,-.10))-.022));}
   else if(p.z>.34){c=mix(bs,${hex('#f0c878')},.5);float k=p.x<.54?.36:.72;c=mix(c,dk,st(sg(vec2(p.x-k,p.y-.42),vec2(0.),vec2(.05,.075))-.012)*step(.44,p.z));r=.25;}
   if(p.z<-.3&&n.z<-.4){float v=max(abs(abs(q.x)-.42)-.30,abs(q.y)-.26);c=mix(c,dk,st(abs(fract(q.y*11.)-.5)-.17)*st(v)*.8);c=mix(c,bs,st(min(length(abs(q)-vec2(.84,.38)),9.)-.022));}
   if(p.y>1.24){c=p.x>.72?mix(${hex('#c9c2b6')},${hex('#8f877c')},.3):mix(${hex('#7a4a2c')},${hex('#9c6238')},ns(vec3(p.x*3.,p.y*20.,p.z*20.)));r=.35;if(p.y>1.8)c=${hex('#c2473d')};}if(p.y<.13){c=${hex('#7a4a2c')};}if(inner>.5){c=${hex('#d5b081')};r=.85;}`
});
add({
  id: 'snowman', clay: '#dfe3e2', bounds: [-1.24, 0, -0.86, 1.24, 2.3, 1.0],
  outer: (x, y, z) => {
    const ax = abs(x); let d = smin(ell(x, y - 0.62, z, 0.82, 0.68, 0.8), L3(x, y - 1.42, z) - 0.5, 0.08); d = smin(d, cap(x, y, z, 0, 1.4, 0.44, 0.05, 1.34, 0.86, 0.085, 0.03), 0.02);
    d = smin(d, L2(L2(x, z) - 0.42, y - 1.1) - 0.115, 0.03); d = smin(d, cap(x, y, z * 0.8 + 0.1, 0.28, 1.04, 0.5, 0.38, 0.58, 0.69, 0.1, 0.12), 0.03);
    d = smin(d, min(cap(ax, y, z, 0.66, 0.88, 0.05, 1.12, 1.26, 0.1, 0.06, 0.05), cap(ax, y, z, 0.98, 1.14, 0.08, 1.14, 1.08, 0.1, 0.045)), 0.03);
    const X = x + 0.02 + (y - 1.8) * 0.14; d = smin(d, min(cyl(X, y, z, 0.46, 1.74, 1.82, 0.035), cyl(X, y, z, 0.32, 1.78, 2.24, 0.05)), 0.03); return smax(d, 0.02 - y, 0.06);
  },
  paint: `float a=atan(p.x,p.z),R=length(p.xz);vec3 w=${hex('#fbf6ec')},dk=${hex('#2f2422')},rd=${hex('#b8403a')},gr=${hex('#5d7a58')};c=mix(${hex('#d3dde0')},w,smoothstep(.0,.9,p.y+.4*ns(p*3.)));r=.5;float X=p.x+.02+(p.y-1.8)*.14;
   bool ar=abs(p.x)>.72&&p.y>.8&&p.y<1.34&&abs(p.x)>.58+.0*p.y&&length(vec2(p.x/.84,(p.y-.62)/.7))>1.;bool tail=p.x>.12&&p.y<1.06&&p.y>.42&&p.z>.42&&abs(p.x-.28-(1.04-p.y)*.22)<.14&&length(vec3(p.x/.82,(p.y-.62)/.68,p.z/.8))>1.04;
   if(p.y>1.73&&length(vec2(X,p.z))<.5&&(p.y>1.86||length(vec2(X,p.z))>.3)){c=mix(dk,${hex('#463733')},ns(p*9.));r=.7;c=mix(c,rd,st(abs(p.y-1.9)-.05)*step(length(vec2(X,p.z)),.36));}
   else if(ar){c=mix(${hex('#6b4530')},${hex('#8a5c3e')},ns(p*14.));r=.8;}
   else if((abs(p.y-1.1)<.13&&R>.4)||tail){float s=tail?p.y*6.:a/TAU*18.;c=mix(rd,${hex('#f3dcae')},st(abs(fract(s)-.5)-.12));c=mix(c,gr,st(abs(fract(s+.5)-.5)-.05));c*=.86+.2*abs(sin(p.y*70.));r=.9;}
   else if(p.z>.44&&length(vec2(p.x-.02,p.y-1.38))<.1&&p.z>.5){c=mix(${hex('#e98233')},${hex('#c9602a')},.6*st(abs(fract(p.z*13.)-.5)-.10));r=.45;}
   else if(p.z>0.){float ax=abs(p.x);c=mix(c,dk,st(length(vec2(ax-.18,p.y-1.55))-.055));c=mix(c,vec3(1.),st(length(vec2(ax-.165,p.y-1.57))-.015));for(int i=0;i<5;i++){float t=(float(i)-2.)*.44;c=mix(c,dk,st(length(vec2(p.x-.21*sin(t),p.y-1.48+.21*cos(t)))-.024));}
     c=mix(c,${hex('#f0a08e')},.6*smoothstep(.1,.03,length(vec2(ax-.31,p.y-1.4))));c=mix(c,dk,st(min(length(vec2(p.x,p.y-.84)),min(length(vec2(p.x,p.y-.6)),length(vec2(p.x,p.y-.36))))-.05));}
   if(inner>.5){c=${hex('#d3d6d2')};r=.85;}`
});
{
  const body = profile([[0.4, 0.3], [0.56, 0.42], [0.95, 0.52], [1.35, 0.47], [1.75, 0.3], [2.08, 0.1], [2.2, 0.045]]);
  const o = (x, y, z) => {
    const R = L2(x, z), a = atan2(x, z), k = 2 * PI / 3, b = a - k / 2 - Math.round((a - k / 2) / k) * k, X = R * sin(b), Z = R * cos(b);
    let d = body(x, y, z); d = smin(d, smax(min(cap(Z, y, 0, 0.36, 0.98, 0, 0.78, 0.5, 0, 0.14), cap(Z, y, 0, 0.78, 0.5, 0, 0.84, 0.18, 0, 0.14, 0.09)), abs(X) - 0.065, 0.05), 0.04);
    d = smin(d, cyl(x, y, z, 0.28, 0.2, 0.5, 0.04), 0.03); d = smin(d, tor(x, y - 1.24, z - 0.47, 0.17, 0.05), 0.02); d = smin(d, L3(x, y - 1.24, z - 0.4) - 0.14, 0.02);
    d = smin(d, smax(ell(x, y - 0.06, z, 0.8, 0.24, 0.8) - 0.055 * cos(a * 7), 0.015 - y, 0.04), 0.05); return d;
  };
  add({
    id: 'rocket', clay: '#dcc4a4', bounds: [-0.98, 0, -0.98, 0.98, 2.3, 0.98], outer: o,
    paint: `float a=atan(p.x,p.z),R=length(p.xz);vec3 cr=${hex('#f8ecd2')},rd=${hex('#c2453a')},bs=${hex('#dba347')},bl=${hex('#3f6f8c')};r=.2;float f=length(vec2(p.x,p.y-1.24));float by=R-(.52-.0*p.y);
     if(p.y<.33&&(R>.3||p.y<.2)&&!(R>.68&&p.y>.13&&abs(sin((a-PI3)*1.5))<.14)){c=mix(${hex('#f7ead2')},${hex('#efc391')},smoothstep(.75,.3,R)+.25*ns(p*6.));e=vec3(1.,.42,.1)*.30*smoothstep(.6,.25,R);r=.8;}
     else if(p.y<.5&&R<.31){c=${hex('#6a5a52')};r=.35;}
     else if(R>.545||(p.y<.62&&R>.44)){c=rd;c=mix(c,bs,st(abs(R-.72)-.018));}
     else{c=cr;c=mix(c,rd,st(1.66-p.y));c=mix(c,bs,st(abs(p.y-1.64)-.018));c=mix(c,bl,st(abs(p.y-.76)-.06));c=mix(c,bs,st(abs(abs(p.y-.76)-.075)-.010));float s=(fract(a/TAU*16.)-.5)*TAU/16.*R;c=mix(c,bs,st(length(vec2(s,p.y-1.55))-.02));
       if(p.z>0.){c=mix(c,bs,st(f-.225));if(f<.145){c=mix(${hex('#23475e')},${hex('#7fb4c4')},smoothstep(-.12,.14,p.y-1.24+p.x*.6));c=mix(c,vec3(1.),st(length(vec2(p.x+.05,p.y-1.30))-.028));r=.08;}
         vec2 q=vec2(a*.5,p.y-.98);float an=atan(q.x,q.y),sr=.085*(.72+.28*cos(an*5.));c=mix(c,rd,st(length(q)-sr));}}
     if(inner>.5){c=${hex('#d6bd98')};r=.85;}`.replaceAll('PI3', '1.0472')
  });
}
add({
  id: 'whale', clay: '#c9d0cc', bounds: [-1.42, 0, -1.08, 1.16, 1.9, 1.08],
  outer: (x, y, z) => {
    const az = abs(z); let d = smin(ell(x - 0.14, y - 0.72, z, 0.98, 0.7, 0.74), min(cap(x, y, z, -0.55, 0.66, 0, -1.0, 0.92, 0, 0.4, 0.2), cap(x, y, z, -1.0, 0.92, 0, -1.12, 1.4, 0, 0.2, 0.12)), 0.2);
    d = smin(d, ell(x + 1.13 + (az - 0.3) * 0.35, y - 1.5 - az * 0.22, az - 0.3, 0.21, 0.085, 0.36), 0.1);
    d = smin(d, ell(x - 0.12 + (az - 0.8) * 0.5, y - 0.36 + (az - 0.8) * 0.45, az - 0.78, 0.26, 0.085, 0.26), 0.06);
    d = smin(d, min(cap(x, y, z, 0.2, 1.35, 0, 0.2, 1.62, 0, 0.09, 0.06), min(cap(x, y, z, 0.2, 1.62, 0, 0.2 + 0.2 * (x > 0.2 ? 1 : -1), 1.8, 0, 0.06), L3(abs(x - 0.2) - 0.24, y - 1.76, z) - 0.095)), 0.05);
    return smax(d, 0.02 - y, 0.06);
  },
  paint: `float az=abs(p.z);vec3 bl=${hex('#4d7f9e')},cr=${hex('#f7ead0')},dk=${hex('#26343f')};c=mix(${hex('#3d6883')},${hex('#74a5bb')},smoothstep(.3,1.5,p.y+.25*ns(p*3.)));r=.2;float by=p.y-.5-.10*p.x*step(0.,p.x)+.22*smoothstep(-.3,-1.1,p.x)*0.-.02*sin(p.x*4.);
   bool fin=az>.74-.0*p.x&&p.y<.62&&length(vec2((p.x-.14)/.98,p.z/.74))>1.02;if(p.x>-.86&&!fin){c=mix(c,cr,st(by));c=mix(c,${hex('#d3bf9f')},st(abs(fract(p.y*13.)-.5)-.09)*st(by+.05)*step(-.55,p.x));}
   float s=1e3;for(int i=0;i<7;i++){float t=float(i);vec2 d=vec2(-.5+.18*t,1.02+.10*sin(t*2.4)+.12*sin(t*.55));s=min(s,length(vec2(p.x-d.x,p.y-d.y-.12))-.028-.012*sin(t*5.));}if(p.y>.85&&p.x>-.75&&p.x<.8)c=mix(c,${hex('#bfdde0')},st(s));
   if(p.x>.4&&p.y<1.2){vec3 q=vec3(p.xy,az);c=mix(c,dk,st(length(q-vec3(.82,.84,.52))-.075));c=mix(c,vec3(1.),st(length(q-vec3(.87,.88,.53))-.026));c=mix(c,${hex('#ef9d8c')},.65*smoothstep(.12,.03,length(q-vec3(.8,.62,.58))));c=mix(c,dk,st(max(abs(length(vec2(p.x-.98,p.y-.73))-.12)-.010,p.y-.70))*step(p.x,1.1)*step(.2,az));}
   if(p.y>1.38&&p.x>-.3&&p.x<.75){c=mix(${hex('#8fcfd8')},${hex('#e4f5f2')},smoothstep(1.45,1.85,p.y));r=.12;}if(p.x<-.85&&p.y>1.36)c=mix(c,${hex('#3a6480')},.6);if(inner>.5){c=${hex('#b9c4c0')};r=.8;}`
});
export const MODELS = M;
