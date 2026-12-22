// Ладдер GameHub: отправка результатов. Включается самим игроком, когда он впервые вводит имя.
// Наружу уходят имя, время, предмет и случайный номер игрока; сканы и фото не отправляются никогда.
const SITE = 'https://gamehub.krmvgroup.uz', HINT = 15;
const url = () => (localStorage.getItem('skladder') || SITE) + '/ladder/last-piece'; // skladder — адрес тестового сервера
export const NAME = /^[\p{L}\p{N}_ .\-]{2,16}$/u, clean = s => s.replace(/['`‘’]/g, 'ʻ').replace(/\s+/g, ' ').trim(); // апостроф в узбекских именах (Oʻktam) — буква

export function initLadder(S, save) {
  S.lad = Object.assign({ on: false, name: '', id: '', q: {} }, S.lad); const L = S.lad; let busy = null;
  const send = async r => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { return await fetch(url(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ player: L.id, name: L.name, ...r }), signal: c.signal }); } finally { clearTimeout(t); } };
  // в очереди лежит лучший неотправленный результат на каждое число осколков
  const flush = () => busy ||= (async () => {
    const out = {}; try {
      while (L.on) { const m = Object.keys(L.q)[0]; if (!m) break; const r = L.q[m], a = await send(r); if (a.ok) out[m] = await a.json(); else if (a.status === 400) out[m] = { bad: true }; else break; if (L.q[m] === r) delete L.q[m]; save(); }
    } catch { } return out;
  })().finally(() => { busy = null; });
  return {
    get on() { return L.on; }, get name() { return L.name; },
    join(name) { L.name = clean(name); if (!L.id) L.id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); L.on = true; save(); },
    leave() { L.on = false; L.q = {}; save(); },
    // run: { m, count, time, hints } — время с надбавкой за подсказки
    entry: (run, rot) => ({ mode: 'p' + run.count, score: Math.round((run.time + run.hints * HINT) * 10) / 10, item: run.m.id, mark: rot ? 'hand' : '' }),
    async push(e) { if (!L.on) return null; if (!L.q[e.mode] || e.score < L.q[e.mode].score) L.q[e.mode] = e; save(); if (busy) await busy; return (await flush())[e.mode] || null; },
    flush,
  };
}
