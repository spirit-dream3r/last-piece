// Съёмка на видео: кадры камеры и датчики движения уходят в фоновый расчёт (film-worker.js), обратно приходят точки и готовая форма.
export const FULL = 2 * Math.PI;
export function film({ video, onFrame, onProgress, onDone, onFail, onNoSensor }) {
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, vw = video.videoWidth, vh = video.videoHeight, k = 320 / Math.max(vw, vh), w = Math.round(vw * k), h = Math.round(vh * k), K = Math.min(1, 960 / Math.max(vw, vh));
  const small = cvs(w, h), sg = small.getContext('2d', { willReadFrequently: true }), big = cvs(Math.round(vw * K), Math.round(vh * K)), bg = big.getContext('2d'); sg.imageSmoothingQuality = 'medium';
  const W = new Worker('film-worker.js'), shots = []; let imu = [], got = 0, busy = false, on = true, saving = 0, next = 0, t0 = performance.now(); W.postMessage({ t: 'init', w, h });
  const motion = e => { const r = e.rotationRate, a = e.accelerationIncludingGravity; if (!r || !a || r.alpha === null || a.x === null) return; const q = Math.PI / 180, now = performance.now(), t = Math.abs(e.timeStamp - now) < 1000 ? e.timeStamp : now; got++; imu.push(t / 1000, r.alpha * q, r.beta * q, r.gamma * q, a.x, a.y, a.z); };
  addEventListener('devicemotion', motion);
  const plan = () => { if (on) next = video.requestVideoFrameCallback ? video.requestVideoFrameCallback(tick) : requestAnimationFrame(n => tick(n, {})); };
  function tick(now, meta) {
    if (!on) return; plan(); if (!got && now - t0 > 1200) { stop(); return onNoSensor(); } if (busy || got < 12) return;
    busy = true; sg.drawImage(video, 0, 0, w, h); bg.drawImage(video, 0, 0, big.width, big.height); const buf = sg.getImageData(0, 0, w, h).data.buffer; W.postMessage({ t: 'imu', d: imu }); imu = []; W.postMessage({ t: 'frame', time: (meta.captureTime || now) / 1000, buf }, [buf]);
  }
  W.onmessage = async ({ data: m }) => {
    if (m.t === 'frame') { if (m.k >= 0) { const k = m.k; saving++; big.toBlob(b => { shots[k] = b; saving--; }, 'image/jpeg', 0.92); } busy = false; if (on && m.r) onFrame(m.r, m.xy, w, h); } else if (m.t === 'progress') onProgress(m.p); else if (m.t === 'fail') { stop(true); onFail(m.why); } else if (m.t === 'done') {
      const items = []; for (let i = 0; i < m.sel.length; i++) { const b = await createImageBitmap(shots[m.sel[i]]), c = cvs(b.width, b.height); c.getContext('2d').drawImage(b, 0, 0); b.close(); items.push({ canvas: c, mask: m.masks[i], w, h }); } stop(true); onDone(m, items); }
  };
  plan();
  W.onerror = () => { stop(true); onFail(); };
  function stop(kill = true) { on = false; removeEventListener('devicemotion', motion); if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(next); else cancelAnimationFrame(next); if (kill) W.terminate(); }
  return { stop, async finish() { stop(false); while (saving) await new Promise(r => setTimeout(r, 20)); W.postMessage({ t: 'finish', have: shots.map((b, i) => b ? i : -1).filter(i => i >= 0) }); } };
}
