// Экран съёмки: видео вокруг предмета, одно фото или восемь ракурсов, живой контур и его правка.
import { segment, buildQuick, buildHull, makeRecord, bbox } from './scan.js';
import { film, FULL } from './film.js';
import { t as tr, onLang } from './i18n.js';
export function initScanner({ $, ico, seg, toast, A, buzz, onRecord, onClose }) {
  const video = $('cam'), ov = $('ov'), og = ov.getContext('2d'); let stream = null, mode = 'film', shots = [], live = 0, edit = null, brush = 'add', busy = false, ori = null, reel = null, yaw = 0, sure = 0;
  const N = 8; onLang(() => ico($('scFile'), 'img', 'cam.gallery'));
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // кадр ровно в том кадрировании, которое видит игрок
  function grab(maxSide) { const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return null; const W = innerWidth, H = innerHeight, k = Math.max(W / vw, H / vh), sw = W / k, sh = H / k, s = maxSide / Math.max(sw, sh), c = cvs(Math.round(sw * s), Math.round(sh * s)); c.getContext('2d', { willReadFrequently: true }).drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, c.width, c.height); return c; }
  const shrink = (c, m) => { const s = m / Math.max(c.width, c.height), o = cvs(Math.round(c.width * s), Math.round(c.height * s)), g = o.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); return g.getImageData(0, 0, o.width, o.height); };
  function onOri(e) { if (e.beta == null) return; const r = Math.PI / 180, a = (e.alpha || 0) * r, b = e.beta * r, g = (e.gamma || 0) * r, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g); const f = [-(ca * sg + sa * sb * cg), -(sa * sg - ca * sb * cg), -cb * cg]; ori = { el: Math.max(0, Math.min(1.2, Math.asin(Math.max(-1, Math.min(1, -f[2]))))) }; }
  const tip = t => { if ($('scTip').textContent !== t) $('scTip').textContent = t; };
  const tips = found => { if (!stream) return tip(tr('cam.none')); if (!found) return tip(tr('cam.center')); if (mode === 'film') return tip(tr('cam.filmStart')); if (mode === 'one') return tip(tr('cam.level')); tip(shots.length ? tr('cam.turning') : tr('cam.turnStart')); };
  // кольцо: сколько ракурсов снято или какая часть круга пройдена; 0 — снизу, там стоит игрок
  function ring(part) {
    const e = $('scRing'), n = mode === 'film' ? 24 : N, got = new Set(shots.map(q => q.k)), work = part !== undefined, turn = Math.min(1, Math.abs(yaw) / FULL); e.hidden = mode === 'one' || (mode === 'film' && !reel); let p = '';
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.4 / n, b = (i + 1) / n * 6.283 - 0.4 / n, d = mode === 'film' && yaw < 0 && !work ? -1 : 1, q = (r, t) => `${50 + d * r * Math.sin(t)} ${50 + r * Math.cos(t)}`, full = mode === 'film' ? (i + 0.5) / n < (work ? part : turn) : got.has(i); p += `<path d="M${q(46, a)}A46 46 0 0 ${d > 0 ? 0 : 1} ${q(46, b)}L${q(33, b)}A33 33 0 0 ${d > 0 ? 1 : 0} ${q(33, a)}Z" fill="${full ? '#eda953' : 'rgba(251,238,216,.28)'}" stroke="none"/>`; }
    e.innerHTML = `<svg viewBox="0 0 100 100" style="width:100%;height:100%">${p}<text x="50" y="57" text-anchor="middle" fill="#fbeed8" stroke="none" font-size="20" font-weight="700">${mode === 'film' ? (work ? Math.round(part * 100) + '%' : Math.round(turn * 360) + '°') : shots.length + '/' + n}</text></svg>`;
  }
  function drawMask(img, mask, tint) { ov.width = img.width; ov.height = img.height; const o = og.createImageData(img.width, img.height), w = img.width; for (let i = 0; i < mask.length; i++) { const m = mask[i], e = m && (!mask[i - 1] || !mask[i + 1] || !mask[i - w] || !mask[i + w]); if (e) o.data.set([237, 169, 83, 255], i * 4); else if (!m) o.data.set([29, 18, 16, tint], i * 4); } og.putImageData(o, 0, 0); }
  async function start() {
    $('scan').hidden = false; $('scCam').hidden = false; $('scEdit').hidden = true; $('scTip').hidden = false; edit = null; shots = []; drop(); ov.style.objectFit = 'cover'; video.hidden = false; ring(); ov.width = ov.width;
    if (!stream) { try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }); if ($('scan').hidden) { stream.getTracks().forEach(t => t.stop()); stream = null; return; } video.srcObject = stream; await video.play(); video.style.opacity = 1; } catch { stream = null; } } $('shot').disabled = !stream; $('shot').classList.toggle('film', mode === 'film'); addEventListener('deviceorientation', onOri); tips(true); clearTimeout(live); loop();
  }
  function loop() {
    if ($('scan').hidden || edit || reel) return; const c = stream && grab(120); if (c && !busy) { const im = c.getContext('2d').getImageData(0, 0, c.width, c.height), m = segment(im, { rounds: 1 }); if (m) drawMask(im, m, 110); else ov.width = ov.width; tips(!!m); } live = setTimeout(loop, 120);
  }
  // ---- видео: обходим предмет, положение камеры считается по точкам и датчикам
  const drop = () => { if (reel) reel.stop(); reel = null; busy = false; yaw = 0; $('shot').classList.remove('rec'); };
  function record() {
    if (reel) { if (busy) return; if (Math.abs(yaw) > FULL * 0.86) return wrap(); if (Date.now() - sure < 3000) { start(); return; } sure = Date.now(); toast(tr('cam.more', { n: Math.round((FULL - Math.abs(yaw)) * 57.3) }), 2800); return; }
    if (!stream || !video.videoWidth) return; clearTimeout(live); ov.width = ov.width; sure = 0; yaw = 0; let slow = 0, poor = 0, said = 0, t0 = performance.now();
    reel = film({ video, onFail: why => { const was = busy; drop(); if (was) { toast(tr(why === 'big' ? 'cam.tooBig' : why === 'plain' ? 'cam.plain' : 'cam.filmFail'), 5000); A.nope(); } start(); }, onNoSensor: () => { drop(); mode = 'round'; modes(); toast(tr('cam.noSensor'), 4000); start(); }, onProgress: p => { ring(p); },
      onDone: (m, items) => { console.log('видео:', JSON.stringify(m.info)); drop(); done(m.shape, items); },
      onFrame(r, xy, w, h) {
        yaw = r.yaw; ring(); if (ov.width !== w * 2) { ov.width = w * 2; ov.height = h * 2; } og.clearRect(0, 0, ov.width, ov.height); og.fillStyle = 'rgba(237,169,83,.95)'; for (let i = 0; i < xy.length; i += 2) { og.beginPath(); og.arc(xy[i] * 2, xy[i + 1] * 2, 2.6, 0, 7); og.fill(); }
        slow = Math.max(0, slow + (r.rate > 0.75 || r.flow > 16 ? 2 : -1)); poor = Math.max(0, Math.min(60, poor + (r.tab < 18 ? 1 : -2))); const now = performance.now(), say = slow > 10 ? 'cam.slower' : poor > 25 ? 'cam.plain' : 'cam.filming'; if (now - said > 900) { said = now; slow = Math.min(slow, 20); tip(tr(say)); }
        if (Math.abs(yaw) >= FULL * 1.02 || now - t0 > 120000) { if (Math.abs(yaw) > FULL * 0.8) wrap(); else { toast(tr('cam.filmFail'), 4500); start(); } }
      } }); $('shot').classList.add('rec'); A.tap(); buzz(18); ring(); tip(tr('cam.filming'));
  }
  function wrap() { busy = true; A.shutter(); buzz(30); ov.width = ov.width; $('shot').classList.remove('rec'); $('shot').disabled = true; tip(tr('cam.building')); ring(0); reel.finish(); }
  const close = () => { $('scan').hidden = true; clearTimeout(live); drop(); removeEventListener('deviceorientation', onOri); if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; video.style.opacity = 0; } edit = null; };
  function take() {
    const big = grab(1100); if (!big) return; const im = shrink(big, 320), m = segment(im); if (!m) { toast(tr('cam.unseen')); A.nope(); return; } const b = bbox(m, im.width, im.height); if (b.x0 < 3 || b.y0 < 3 || b.x1 > im.width - 3 || b.y1 > im.height - 3) { toast(tr('cam.tooBig')); return; }
    A.shutter(); buzz(18); if (mode === 'one') return openEdit(big);
    const k = shots.length, phi = k / N * FULL;
    shots.push({ k, phi, el: ori ? ori.el : 0.26, canvas: big, mask: m, w: im.width, h: im.height }); ring(); if (shots.length >= N) finish();
  }
  async function finish() { busy = true; tip(tr('cam.building')); $('shot').disabled = true; await new Promise(r => setTimeout(r, 60)); const s = [...shots], shape = buildHull(s); busy = false; if (!shape) { toast(tr('cam.mismatch'), 3500); shots = []; ring(); $('shot').disabled = false; return; } done(shape, shape.items); }
  function done(shape, items) { const rec = makeRecord(shape, items, 'scan-' + Date.now().toString(36)); onRecord(rec); close(); }
  // ---- правка контура для одного фото
  function openEdit(big) { edit = { big, im: shrink(big, 300), hints: null }; edit.hints = new Int8Array(edit.im.width * edit.im.height); clearTimeout(live); video.hidden = true; $('scCam').hidden = true; $('scEdit').hidden = false; $('scTip').hidden = true; $('scSens').value = 0; redo(); }
  function redo() { edit.mask = segment(edit.im, { sens: +$('scSens').value * 1.3, hints: edit.hints }); const w = edit.im.width, h = edit.im.height, K = 3; ov.width = w * K; ov.height = h * K; ov.style.objectFit = 'contain'; og.imageSmoothingQuality = 'high'; og.drawImage(edit.big, 0, 0, w * K, h * K); if (!edit.mask) return; const c = cvs(w, h), g = c.getContext('2d'), o = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const m = edit.mask[i], e = m && (!edit.mask[i - 1] || !edit.mask[i + 1] || !edit.mask[i - w] || !edit.mask[i + w]); if (e) o.data.set([237, 169, 83, 255], i * 4); else if (!m) o.data.set([29, 18, 16, 175], i * 4); } g.putImageData(o, 0, 0); og.drawImage(c, 0, 0, w * K, h * K); }
  const stroke = e => { if (!edit || !e.buttons) return; const r = ov.getBoundingClientRect(), w = edit.im.width, h = edit.im.height, k = Math.min(r.width / w, r.height / h), x = (e.clientX - r.left - (r.width - w * k) / 2) / k, y = (e.clientY - r.top - (r.height - h * k) / 2) / k, R = Math.max(2.5, 9 / k); for (let j = Math.floor(y - R); j <= y + R; j++) for (let i = Math.floor(x - R); i <= x + R; i++) if (i >= 0 && j >= 0 && i < w && j < h && (i - x) ** 2 + (j - y) ** 2 < R * R) edit.hints[j * w + i] = brush === 'add' ? 1 : -1; cancelAnimationFrame(edit.raf); edit.raf = requestAnimationFrame(redo); };
  ov.addEventListener('pointerdown', stroke); ov.addEventListener('pointermove', stroke); $('scSens').oninput = redo; onLang(() => seg('scBr', [['add', tr('cam.add')], ['del', tr('cam.erase')]], () => brush, v => { brush = v; }));
  $('scRe').onclick = () => start(); $('scOk').onclick = () => { if (!edit?.mask) { toast(tr('cam.noOutline')); return; } const it = { canvas: edit.big, mask: edit.mask, w: edit.im.width, h: edit.im.height }; done(buildQuick(it.mask, it.w, it.h), [it]); };
  const modes = () => seg('scMode', [['film', tr('cam.film')], ['one', tr('cam.one')], ['round', tr('cam.round')]], () => mode, v => { if (busy) return; mode = v; start(); }); onLang(modes);
  $('shot').onclick = () => mode === 'film' ? record() : take(); $('scX').onclick = () => { close(); onClose(); }; $('scFile').onclick = () => $('file').click();
  const fromImage = src => { const s = Math.min(1, 1100 / Math.max(src.width, src.height)), c = cvs(Math.round(src.width * s), Math.round(src.height * s)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c; };
  $('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { openEdit(fromImage(await createImageBitmap(f))); } catch { toast(tr('cam.badPhoto')); } };
  return { open: start, close, openEdit, fromImage, _run: s => { const shape = buildHull(s); if (shape) done(shape, shape.items); return !!shape; }, segment, shrink };
}
