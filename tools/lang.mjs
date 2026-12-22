// Языковые пакеты: чтение src/lang/*.json и проверка. node tools/lang.mjs — отчёт; сборка вызывает loadPacks сама.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/lang'), FIRST = ['ru', 'en', 'uz'], BASE = 'en';
const vars = s => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join(), forms = v => typeof v === 'string' ? [v] : Object.values(v);
export function checkPack(p, base) {
  const bad = []; if (!/^[a-z]{2,3}(-[A-Za-z0-9]+)*$/.test(p.code || '')) bad.push('code: нужен код языка, например «de»'); if (!p.name) bad.push('name: нужно название языка'); if (!p.strings) return [...bad, 'strings: нет текстов'];
  for (const [k, v] of Object.entries(p.strings)) {
    if (!(k in base.strings)) { bad.push(`${k}: такого ключа нет`); continue; } if (typeof v === 'object' && !v?.other) { bad.push(`${k}: нужна форма other`); continue; }
    const need = vars(forms(base.strings[k]).at(-1)); for (const s of forms(v)) if (typeof s !== 'string' || !s.trim()) bad.push(`${k}: пустой текст`); else if (vars(s) !== need && !(typeof v === 'object' && s !== v.other)) bad.push(`${k}: подстановки {${vars(s)}}, а нужны {${need}}`);
  } return bad;
}
export function loadPacks() {
  const list = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => ({ f, p: JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) })), base = list.find(x => x.p.code === BASE).p, at = p => { const i = FIRST.indexOf(p.code); return i < 0 ? 99 : i; }; const errors = [], missing = {};
  for (const { f, p } of list) { for (const e of checkPack(p, base)) errors.push(`${f}: ${e}`); if (f !== p.code + '.json') errors.push(`${f}: имя файла не совпадает с code «${p.code}»`); missing[p.code] = Object.keys(base.strings).filter(k => !(k in (p.strings || {}))); }
  return { packs: list.map(x => x.p).sort((a, b) => at(a) - at(b) || a.name.localeCompare(b.name)), errors, missing, total: Object.keys(base.strings).length };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { packs, errors, missing, total } = loadPacks(); for (const p of packs) console.log(`${p.code}  ${p.name}: ${total - missing[p.code].length} из ${total}${missing[p.code].length ? ', нет: ' + missing[p.code].join(' ') : ''}`);
  const code = ['src/game.js', 'src/scanui.js', 'src/scan.js', 'src/index.html', 'src/i18n.js'].map(f => fs.readFileSync(path.join(DIR, '../..', f), 'utf8')).join('\n'), base = packs.find(p => p.code === BASE).strings;
  const used = new Set([...code.matchAll(/\btr?\('([\w.+]+)'|data-t[ap]?="([\w.+]+)"|'((?:scan|cam|tip)\.\w+)'|\bico\([^;]*?, '\w+', '([\w.]+)'\)/g)].map(m => m[1] || m[2] || m[3] || m[4]).filter(k => !k.endsWith('.'))); for (const k of used) if (!(k in base)) errors.push(`в коде есть ключ «${k}», а в языках нет`);
  const dyn = /^(m|tex|color|light|kind|unit|inside|finish|info)\./, idle = Object.keys(base).filter(k => !used.has(k) && !dyn.test(k)); if (idle.length) console.log('не нашёл в коде:', idle.join(' '));
  for (const e of errors) console.log('ОШИБКА', e); process.exit(errors.length ? 1 : 0);
}
