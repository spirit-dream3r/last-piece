// Языки. Пакет — один файл src/lang/<код>.json, сборка подхватывает все файлы папки. Чего нет в пакете, берётся из английского.
// Тексты пакета попадают на страницу только как текст, не как разметка: чужой пакет не может ничего выполнить.
import PACKS from 'langs';
const packs = new Map(PACKS.map(p => [p.code, p])), subs = []; let cur = packs.get('en'), rules = new Intl.PluralRules('en');
export const languages = () => [...packs.values()].map(p => [p.code, p.name]), language = () => cur.code;
export function t(k, v = {}) { let s = cur.strings[k] ?? packs.get('en').strings[k] ?? k; if (typeof s === 'object') s = s[rules.select(v.n)] ?? s.other; return s.replace(/\{(\w+)\}/g, (m, x) => x in v ? v[x] : m); }
export const num = (v, d = 1) => v.toFixed(d).replace('.', cur.decimal || '.');
// f вызывается сразу после выбора языка и при каждой смене
export const onLang = f => { subs.push(f); f(); };
// язык телефона, если он есть в игре, иначе английский
export const guess = () => { for (const l of navigator.languages || [navigator.language]) { const c = l.toLowerCase(), p = [...packs.keys()].find(k => k.toLowerCase() === c) || [...packs.keys()].find(k => k === c.split('-')[0]); if (p) return p; } return 'en'; };
export function setLang(code) {
  cur = packs.get(code) || packs.get(guess()); rules = new Intl.PluralRules(cur.code); document.documentElement.lang = cur.code;
  for (const [a, set] of [['data-t', (e, s) => { e.textContent = s; }], ['data-ta', (e, s) => e.setAttribute('aria-label', s)], ['data-tp', (e, s) => { e.placeholder = s; }]]) document.querySelectorAll(`[${a}]`).forEach(e => set(e, t(e.getAttribute(a))));
  for (const f of subs) f();
}
