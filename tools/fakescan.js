// Рендерит встроенный предмет на «столе» как фотографии и прогоняет через настоящий сканер.
window.skShots = async (id, n, el = 0.28, bg = '#8fa3ad', phi0 = 0, D = 7) => {
  const sk = window.__sk, { G } = sk, T = G.THREE, m = sk.models().find(m => m.id === id), W = 600, H = 800, R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H); R.shadowMap.enabled = true; R.toneMapping = T.ACESFilmicToneMapping;
  const src = await window.__mesh(m), s = new T.Scene(); s.background = new T.Color(bg).multiplyScalar(0.8); const fl = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ color: bg, roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s.add(fl); const g = new T.Group(); g.add(src); s.add(g); const l = new T.DirectionalLight('#fff', 2.4); l.position.set(3, 6, 4); l.castShadow = true; s.add(l, new T.HemisphereLight('#fff', '#ccc', 1.6)); const b = m.bounds, cy = (b[1] + b[4]) / 2, c = new T.PerspectiveCamera(30, W / H, 0.1, 50), out = [];
  for (let i = 0; i < n; i++) { const phi = i / n * Math.PI * 2; g.rotation.y = -phi - phi0; c.position.set(0, cy + Math.sin(el) * D, Math.cos(el) * D); c.lookAt(0, cy, 0); R.render(s, c); const v = document.createElement('canvas'); v.width = W; v.height = H; v.getContext('2d').drawImage(R.domElement, 0, 0); const im = sk.scanner.shrink(v, 190), mask = sk.scanner.segment(im); out.push({ k: i, phi, el, canvas: v, mask, w: im.width, h: im.height }); }
  R.dispose(); return out;
};
// Точность контура: 10 предметов × 5 фонов, IoU с эталонной маской
window.skSegEval = async (seg = window.__sk.scanner.segment) => {
  const sk = window.__sk, T = sk.G.THREE, R = new T.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true }), W = 143, H = 190, res = {}, bgs = ['#d9d2c4', '#8fa3ad', '#b98a5a', '#f2f2f0', '#4a4038'];
  R.setSize(W * 3, H * 3); R.shadowMap.enabled = true; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
  for (const m of sk.models().filter(m => !m.scan)) {
    const s = new T.Scene(), me = await window.__mesh(m), fl = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ roughness: 0.9 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; me.rotation.y = 0.5; const l = new T.DirectionalLight('#fff3e0', 2.4); l.position.set(3, 6, 4); l.castShadow = true; s.add(me, fl, l, new T.HemisphereLight('#fff', '#ccc', 1.4)); const b = m.bounds, cy = (b[1] + b[4]) / 2, c = new T.PerspectiveCamera(30, W / H, 0.1, 80); c.position.set(0, cy + 2.6, 8.6); c.lookAt(0, cy, 0);
    const shot = () => { R.render(s, c); g.clearRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(R.domElement, 0, 0, W, H); return g.getImageData(0, 0, W, H); };
    fl.visible = false; s.background = null; R.setClearColor(0, 0); const tr = shot(); fl.visible = true; res[m.id] = [];
    for (const bg of bgs) { fl.material.color.set(bg); s.background = new T.Color(bg).multiplyScalar(0.7); const im = shot(); for (let i = 0; i < im.data.length; i += 4) for (let k = 0; k < 3; k++) im.data[i + k] += (Math.random() - 0.5) * 14; const k = seg(im); let I = 0, U = 0; for (let i = 0; i < W * H; i++) { const a = tr.data[i * 4 + 3] > 127, q = k ? k[i] : 0; I += a && q; U += a || q; } res[m.id].push(+(I / U).toFixed(2)); }
  } R.dispose(); const all = Object.values(res).flat(); return { bgs, ...res, mean: +(all.reduce((a, b) => a + b) / all.length).toFixed(3), bad: all.filter(v => v < 0.85).length };
};
