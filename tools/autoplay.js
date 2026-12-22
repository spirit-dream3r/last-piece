// В консоли страницы: играет настоящими pointer-событиями. await skAuto({count, stopAt, table}); table: true — вместо круга крутить стол
window.skAuto = async ({ count = 12, stopAt = 1, slow = 0, table = false } = {}) => {
  const sk = window.__sk, cv = document.querySelector('#gl'), W = ms => new Promise(r => setTimeout(r, ms)), log = [];
  const ev = (t, x, y, id = 7) => cv.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'mouse', clientX: x, clientY: y, buttons: 1, bubbles: true }));
  const scr = v => { const s = v.clone().project(sk.cam); return [(s.x + 1) / 2 * innerWidth, (1 - s.y) / 2 * innerHeight]; };
  if (sk.state === 'home') { sk.S.count = count; document.querySelector('#bBreak').click(); while (document.querySelector('#bDrop').disabled) await W(50); await W(900); document.querySelector('#bDrop').click(); }
  let g = 0; while (sk.state !== 'play' && g++ < 200) await W(50); await W(1600); const n = sk.P.length; let fails = 0;
  for (let it = 0; it < n * 4 && sk.state === 'play'; it++) {
    const gl = sk.P.filter(p => p.st === 'glued'); if (gl.length >= n * stopAt) break; const can = p => [...p.near].some(i => sk.P[i].st === 'glued'), fr = sk.P.filter(p => p.st === 'free'), c = fr.filter(can), p = (c.length ? c : fr)[it % Math.max(1, (c.length || fr.length))]; if (!p) { await W(200); continue; }
    // повернуть круг местом к себе — тоже жестом
    const T = sk.world2(p), az = sk.G.view.az, back = T.x * Math.sin(az) + T.z * Math.cos(az); if (back < 0.1 && Math.hypot(T.x, T.z) > 0.2) { let d = az - Math.atan2(T.x, T.z); d = Math.atan2(Math.sin(d), Math.cos(d)); const px = d / (table ? 0.006 : 0.0085), s = table ? [innerWidth / 2, innerHeight - 150] : [0, 0.5, -0.5, 0.9, -0.9].map(o => scr(new sk.G.THREE.Vector3(Math.sin(az + o) * 1.3, 0.1, Math.cos(az + o) * 1.3))).map(q => [q, Math.min(...sk.P.filter(p => p.st === 'free').map(p => { const c = scr(p.me.position); return Math.hypot(c[0] - q[0], c[1] - q[1]); }))]).reduce((m, v) => m[1] > 60 || m[1] >= v[1] ? m : v)[0]; /* за край круга, где не лежит осколок */ ev('pointerdown', ...s); const want = table ? 'table' : 'orbit'; if (sk.mode !== want) log.push('жест ' + sk.mode + ' вместо ' + want); if (sk.mode === 'piece') { ev('pointerup', ...s); } else { for (let i = 1; i <= 8; i++) { ev('pointermove', s[0] + px * i / 8, s[1]); await W(8); } await W(110); ev('pointerup', s[0] + px, s[1]); } await W(260); }
    const a = scr(p.me.position), b = scr(sk.world2(p)); ev('pointerdown', ...a); if (sk.held !== p) { ev('pointerup', ...a); if (sk.held !== p) { fails++; await W(450); const h = sk.held; log.push('взял другой'); } }
    const b2 = scr(sk.world2(p)); for (let i = 1; i <= 10; i++) { ev('pointermove', a[0] + (b2[0] - a[0]) * i / 10, a[1] + (b2[1] - a[1]) * i / 10); await W(16 + slow); } await W(380); ev('pointerup', ...b2); await W(260); if (p.st !== 'glued') fails++;
  }
  return { state: sk.state, n, glued: sk.P.filter(p => p.st === 'glued').length, fails, log, toast: document.querySelector('#toast').textContent };
};

// фоновая вкладка не получает кадры: крутим цикл сами
{ let n = 0, last = -1, t = performance.now() / 1000; const c = () => { n++; requestAnimationFrame(c); }; c(); setInterval(() => { if (n === last) for (let i = 0; i < 2; i++) { t += 1 / 60; window.__sk.update(1 / 60, t); } last = n; }, 33); }
