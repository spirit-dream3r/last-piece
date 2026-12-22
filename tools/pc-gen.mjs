// Общие предметы и тексты -> версия для ПК.   node tools/pc-gen.mjs
// src/models.js превращается в pc/native/models.gen.h (форма, C++) и pc/shaders/obj/*.gdshader (роспись), src/lang — в pc/lang.
import fs from 'node:fs'; import { MODELS, GLSL_LIB } from '../src/models.js'; import { TEXTURES, COLORS, tableTexture } from '../src/textures.js'; import zlib from 'node:zlib';
const src = fs.readFileSync('src/models.js', 'utf8').replace(/\r\n/g, '\n');

// ---------- форма: JS -> C++ ----------
let body = src.slice(src.indexOf('const add = m =>')); body = body.slice(body.indexOf('\n') + 1, body.indexOf('export const MODELS'));
const skipStr = (s, i) => { const q = s[i++]; while (s[i] !== q) { if (q === '`' && s[i] === '$' && s[i + 1] === '{') { let d = 1; i += 2; while (d) { if (s[i] === '{') d++; else if (s[i] === '}') d--; i++; } continue; } i += s[i] === '\\' ? 2 : 1; } return i + 1; };
for (let i; (i = body.indexOf('paint: `')) >= 0;) { let e = skipStr(body, i + 7), m; while ((m = /^\.replaceAll\('[^']*', '[^']*'\)/.exec(body.slice(e)))) e += m[0].length; body = body.slice(0, i).replace(/,\s*$/, '\n') + body.slice(e); }
// конец выражения на нулевой глубине скобок
const exprEnd = (s, i, stop) => { let d = 0; for (; i < s.length; i++) { const c = s[i]; if (c === "'" || c === '`') { i = skipStr(s, i) - 1; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) return i; d--; } else if (!d && stop.includes(c)) return i; } return i; };
const block = (s, i) => { let d = 0; for (; i < s.length; i++) { if (s[i] === '{') d++; else if (s[i] === '}' && !--d) return i + 1; } throw new Error('скобки'); };
function arrows(s) { // (x, y) => ... в лямбду
  let out = '', i = 0, m; const re = /\(([\w\s,]*)\)\s*=>\s*/g;
  while (re.lastIndex = i, (m = re.exec(s))) {
    out += s.slice(i, m.index) + `[=](${m[1].split(',').map(p => 'double ' + p.trim()).join(', ')}) -> double `; const b = m.index + m[0].length;
    if (s[b] === '{') { const e = block(s, b); out += arrows(s.slice(b, e)); i = e; } else { const e = exprEnd(s, b, ',;'); out += `{ return ${arrows(s.slice(b, e))}; }`; i = e; }
  } return out + s.slice(i);
}
function objects(s) { // add({ ... }) в заполнение структуры
  let out = '', i = 0, k; while ((k = s.indexOf('add({', i)) >= 0) {
    const e = block(s, k + 4); let t = s.slice(k + 5, e - 1), f = ''; while (t.trim()) { const m = /^\s*(\w+):\s*/.exec(t), z = exprEnd(t, m[0].length, ','); let v = t.slice(m[0].length, z).trim(); if (v[0] === '[' && v[1] !== '=') v = '{' + v.slice(1, -1) + '}'; if (v[0] === "'") v = '"' + v.slice(1, -1) + '"'; if (m[1] !== 'glow' && m[1] !== 'clay') f += ` m.${m[1]} = ${v};\n`; t = t.slice(z + 1); }
    out += s.slice(i, k) + `{ Model m;\n${f} add(m); }`; i = s.indexOf(')', e) + 1; if (s[i] === ';') i++;
  } return out + s.slice(i);
}
let cpp = objects(arrows(body.replace(/profile\((\[\[[^;]*?\]\])\)/g, (_, a) => `profile(${a.replaceAll('[', '{').replaceAll(']', '}')})`)));
cpp = cpp.replace(/const (\w+ = (?:\[=\]|profile\())/g, 'const auto $1').replace(/\bconst (?!auto)/g, 'const double ').replace(/\blet /g, 'double ').replaceAll('Math.', '');
const put = (f, d) => { d = Buffer.from(d); if (!fs.existsSync(f) || !fs.readFileSync(f).equals(d)) fs.writeFileSync(f, d); }; // без изменений файл не трогаем, иначе всё пересобирается
put('pc/native/models.gen.h', '// Создано tools/pc-gen.mjs из src/models.js, руками не править\nstatic void init_models() {\n' + cpp + '\n}\n');

// ---------- роспись: шейдеры ----------
fs.rmSync('pc/shaders/obj', { recursive: true, force: true }); fs.mkdirSync('pc/shaders/obj', { recursive: true });
const lin = h => { const v = parseInt(h.slice(1), 16), f = c => { c /= 255; return (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).toFixed(4); }; return `vec3(${f(v >> 16)},${f((v >> 8) & 255)},${f(v & 255)})`; };
for (const m of MODELS) put(`pc/shaders/obj/${m.id}.gdshader`, `// Создано tools/pc-gen.mjs, руками не править
shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
uniform vec3 center = vec3(0.0);
uniform float gold = 0.0;
uniform float hi = 0.0;
varying vec3 vI; varying vec3 vR; varying vec3 vRN;
void vertex() { vI = CUSTOM0.xyz; vR = VERTEX + center; vRN = NORMAL; }
${GLSL_LIB.replace(/#define TAU.*\n/, '')}
void paint(vec3 p,vec3 ${/\bfloat n=/.test(m.paint) ? 'n_' : 'n'},float inner,inout vec3 c,inout float r,inout vec3 ${/\bfloat e=/.test(m.paint) ? 'e_' : 'e'}){${m.paint}}
#include "res://shaders/object.gdshaderinc"
`.replace(/([^\w.])(\d+)\.(?=[^\d\w])/g, '$1$2.0').replaceAll('CLAY', lin(m.clay)) + `// clay ${lin(m.clay)}\n`);
const clay = Object.fromEntries(MODELS.map(m => [m.id, m.clay]));
put('pc/data/objects.json', JSON.stringify({ objects: MODELS.map(m => ({ id: m.id, clay: clay[m.id], bounds: m.bounds })), textures: TEXTURES, colors: COLORS }, null, 1));

// ---------- тексты ----------
fs.mkdirSync('pc/lang', { recursive: true }); for (const f of fs.readdirSync('src/lang')) { const a = JSON.parse(fs.readFileSync('src/lang/' + f, 'utf8')), x = `pc/lang-extra/${f}`; if (fs.existsSync(x)) Object.assign(a.strings, JSON.parse(fs.readFileSync(x, 'utf8'))); for (const k of Object.keys(a.strings)) if (/^(cam|spec|info|kind)\./.test(k)) delete a.strings[k]; put('pc/lang/' + f, JSON.stringify(a, null, 1)); }

// ---------- поверхности стола ----------
const crcT = [...Array(256)].map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0 >>> 0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const png = (w, h, rgb) => { const ch = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; }, raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) raw[y * (w * 3 + 1) + 1 + x * 3 + k] = rgb[(y * w + x) * 4 + k]; const hd = Buffer.alloc(13); hd.writeUInt32BE(w); hd.writeUInt32BE(h, 4); hd.set([8, 2, 0, 0, 0], 8); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', hd), ch('IDAT', zlib.deflateSync(raw, { level: 9 })), ch('IEND', Buffer.alloc(0))]); };
fs.mkdirSync('pc/textures', { recursive: true }); const sc = {}; for (const t of TEXTURES) { const T = tableTexture(t.id); sc[t.id] = T.scale; for (const [k, d] of [['tone', T.tone], ['normal', T.normal]]) { const f = `pc/textures/${t.id}_${k}.png`; if (!fs.existsSync(f)) put(f, png(T.N, T.N, d)); } }
// ---------- тени окна и листвы для света (то же, что gobo() в src/scene.js) ----------
{ const N = 512, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, dark = [0x4a, 0x3a, 0x33], save = (f, k) => { const o = Buffer.alloc(N * N * 4, 255); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = k(x, y); for (let i = 0; i < 3; i++) o[(y * N + x) * 4 + i] = 255 + (dark[i] - 255) * v; } put(f, png(N, N, o)); };
  save('pc/textures/gobo_window.png', (x, y) => { const c = Math.cos(0.35), s = Math.sin(0.35), a = x - 256, b = y - 256, u = a * c + b * s, v = b * c - a * s; let d = 1e9; for (const o of [-170, 0, 170]) d = Math.min(d, Math.abs(u - o), Math.abs(v - o * 1.15)); return 1 - sm(13 - 11, 13 + 11, d); });
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, L = []; for (let i = 0; i < 8; i++) { const px = r() * N, py = r() * N, A = r() * 6; for (let k = 0; k < 9; k++) { const q = k & 1 ? 0.9 : -0.9, lx = k * 22 - 90 + 24 * Math.cos(q), ly = 24 * Math.sin(q); L.push([px + lx * Math.cos(A) - ly * Math.sin(A), py + lx * Math.sin(A) + ly * Math.cos(A), A + q]); } }
  save('pc/textures/gobo_leaves.png', (x, y) => { let k = 1; for (const [a, b, q] of L) { const dx = x - a, dy = y - b; if (Math.abs(dx) > 48 || Math.abs(dy) > 48) continue; const c = Math.cos(q), n = Math.sin(q), u = (dx * c + dy * n) / 28, v = (dy * c - dx * n) / 9, l = Math.hypot(u, v), g = Math.hypot(u / 28, v / 9) || 1; k *= sm(-11, 11, l * (l - 1) / g); } return 1 - k; }); }
console.log(`ПК: предметов ${MODELS.length}, строк C++ ${cpp.split('\n').length}, шкала текстур`, JSON.stringify(sc));
