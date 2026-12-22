import * as THREE from 'three';
import { GLSL_LIB } from './models.js';
import { tableTexture } from './textures.js';

export const LIGHTS = {
  lamp: { key: '#ffd3a4', ki: 3.7, kp: [-3.6, 7.4, 3.4], pen: 0.9, sky: '#ffcf9a', hi: 0.55, bg: ['#5b382a', '#2c1a18'], bokeh: '#ffb765', bi: 0.95, candle: 7, env: ['#ffb978', 5.5, '#7d5a48', 0.5], expo: 1.0, gobo: null, dust: 0.5 },
  morning: { key: '#ffe3ba', ki: 5.2, kp: [-5.4, 6.6, 1.6], pen: 0.5, sky: '#fff0d8', hi: 1.15, bg: ['#d9b48c', '#a87c5c'], bokeh: '#fff1cf', bi: 0.5, candle: 1.5, env: ['#fff0d6', 5, '#e2c19a', 0.8], expo: 0.92, gobo: 'window', dust: 0.8 },
  sunset: { key: '#ff9c57', ki: 6.4, kp: [-6.4, 4.6, 2.6], pen: 0.5, sky: '#ffb9a0', hi: 0.8, bg: ['#b8674a', '#54302f'], bokeh: '#ffcb83', bi: 0.8, candle: 3.5, env: ['#ff9f62', 5.5, '#a76a5c', 0.65], expo: 0.98, gobo: 'leaves', dust: 1 },
  candle: { key: '#ffcfa0', ki: 2.5, kp: [-2.2, 5.2, 4.4], pen: 1, sky: '#e8b896', hi: 0.45, bg: ['#38211d', '#160e10'], bokeh: '#ff9d4a', bi: 1.1, candle: 11, env: ['#ffbd88', 4.2, '#5e453a', 0.5], expo: 1.08, gobo: null, dust: 0.3 },
};
const col = s => new THREE.Color(s);

export function createScene(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  const pm = new THREE.PMREMGenerator(R), aniso = Math.min(8, R.capabilities.getMaxAnisotropy());

  // ---- фон: размытая комната с гирляндой
  const bgU = { a: { value: col('#5b382a') }, b: { value: col('#2c1a18') }, k: { value: col('#ffb765') }, bi: { value: 1 }, t: { value: 0 } };
  const bg = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: bgU,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a,b,k;uniform float bi,t;float h(float n){return fract(sin(n*91.7)*4375.5);}
     void main(){vec3 n=normalize(d);float az=atan(n.x,-n.z),el=n.y;vec3 c=mix(b,a,smoothstep(-.75,.1,el));c+=a*.35*exp(-pow(length(vec2(az+.35,el+.12))*2.2,2.));
     float g=0.;for(int i=0;i<34;i++){float f=float(i);float x=(f-16.5)*.062+h(f)*.05,y=-.17-.075*cos((f-16.5)*.42)-.045*h(f+7.)-(mod(f,3.)<.5?.10:0.);float r=.021+.017*h(f+3.);float l=length(vec2(az-x,el-y));
      float ds=smoothstep(r,r-.006,l)*(.55+.45*smoothstep(r*.55,r,l));g+=ds*(.35+.65*h(f+11.))*(.85+.15*sin(t*(.6+h(f))+f*4.))+.10*exp(-l*l*160.);}
     gl_FragColor=vec4(c+k*g*bi*.55,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     }` }));
  scene.add(bg);

  // ---- свет
  const key = new THREE.SpotLight('#fff', 4, 0, 0.62, 0.8, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 2; key.shadow.camera.far = 18; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.018; key.shadow.radius = 5;
  key.target.position.set(0, 0.3, 0.6); scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight('#fff', '#000', 1); scene.add(hemi);
  const cl = new THREE.PointLight('#ffae66', 6, 9, 1.6); cl.position.set(-1.75, 1.05, -2.75); scene.add(cl);
  const gobo = kind => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.filter = 'blur(7px)'; g.fillStyle = '#4a3a33';
    if (kind === 'window') { g.lineWidth = 26; g.strokeStyle = '#4a3a33'; g.save(); g.translate(256, 256); g.rotate(0.35); for (const o of [-170, 0, 170]) { g.beginPath(); g.moveTo(o, -500); g.lineTo(o, 500); g.stroke(); g.beginPath(); g.moveTo(-500, o * 1.15); g.lineTo(500, o * 1.15); g.stroke(); } g.restore(); }
    else { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 8; i++) { g.save(); g.translate(r() * 512, r() * 512); g.rotate(r() * 6); for (let k = 0; k < 9; k++) { g.save(); g.translate(k * 22 - 90, 0); g.rotate(k & 1 ? 0.9 : -0.9); g.beginPath(); g.ellipse(24, 0, 28, 9, 0, 0, 7); g.fill(); g.restore(); } g.restore(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const gobos = {};

  // ---- стол
  const tu = { uA: { value: col('#000') }, uB: { value: col('#fff') } };
  const tm = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  const mkTex = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  tm.map = mkTex(); tm.roughnessMap = tm.map; tm.normalMap = mkTex();
  tm.onBeforeCompile = s => { Object.assign(s.uniforms, tu); s.fragmentShader = 'uniform vec3 uA,uB;\n' + s.fragmentShader.replace('#include <map_fragment>', 'float tn=texture2D(map,vMapUv).r;diffuseColor.rgb=tn<.5?mix(uA*.55,uA,tn*2.):mix(uA,uB,tn*2.-1.);'); };
  const prof = []; const TR = 5.4; prof.push([0.01, 0], [TR - 0.12, 0]); for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; prof.push([TR - 0.12 + 0.12 * Math.sin(a), -0.12 + 0.12 * Math.cos(a)]); } prof.push([TR, -0.4], [TR - 0.2, -0.45]);
  const tg = new THREE.LatheGeometry(prof.reverse().map(p => new THREE.Vector2(...p)), 96); const tp = tg.attributes.position, tuv = tg.attributes.uv; for (let i = 0; i < tp.count; i++) tuv.setXY(i, tp.getX(i), -tp.getZ(i));
  const table = new THREE.Mesh(tg, tm); table.receiveShadow = true; scene.add(table);

  // ---- гончарный круг
  const wheel = new THREE.Group(); scene.add(wheel);
  const lathe = (pts, mat, seg = 64) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), mat); m.castShadow = m.receiveShadow = true; return m; };
  const std = (c, r = 0.5, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
  const WR = 1.36, WH = 0.13;
  const felt = document.createElement('canvas'); felt.width = felt.height = 512; { const g = felt.getContext('2d'); g.fillStyle = '#8f8a86'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); for (let r = 6; r < 256; r += 9) { g.strokeStyle = r % 2 ? '#fff' : '#eee'; const n = Math.round(r * 0.55) + 4; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.save(); g.rotate(a); g.translate(r, 0); g.fillStyle = `hsl(30,8%,${86 + Math.random() * 12}%)`; g.beginPath(); g.ellipse(0, 0, 5.6, r / n * 3.7, 0.35, 0, 7); g.fill(); g.restore(); } } }
  const feltT = new THREE.CanvasTexture(felt); feltT.colorSpace = THREE.SRGBColorSpace; feltT.anisotropy = aniso;
  wheel.add(lathe([[0.01, 0], [WR - 0.05, 0], [WR, 0.03], [WR, 0.075], [WR - 0.03, 0.1], [0.01, 0.1]], std('#6d452d', 0.42)));
  wheel.add(lathe([[WR - 0.02, 0.028], [WR + 0.014, 0.035], [WR + 0.014, 0.062], [WR - 0.02, 0.07]], std('#c99a4e', 0.28, 0.9)));
  const pad = new THREE.Mesh(new THREE.CircleGeometry(WR - 0.08, 64), std('#d9a26b', 0.95, 0, { map: feltT, bumpMap: feltT, bumpScale: 1.6 })); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.112; pad.receiveShadow = true;
  const padS = lathe([[WR - 0.1, 0.1], [WR - 0.055, 0.105], [WR - 0.085, 0.117]], std('#c98f5a', 0.95)); wheel.add(pad, padS);
  const slot = new THREE.Group(); slot.position.y = WH - 0.012; wheel.add(slot);

  // ---- уютный реквизит в глубине стола
  const props = new THREE.Group(); scene.add(props);
  const candle = new THREE.Group(); candle.position.set(-1.8, 0, -2.9); props.add(candle);
  candle.add(lathe([[0.01, 0], [0.4, 0], [0.45, 0.05], [0.44, 0.1], [0.36, 0.08], [0.01, 0.08]], std('#b98a45', 0.3, 0.85)));
  const wax = std('#f8e2bb', 0.6, 0, { emissive: '#ff8a35', emissiveIntensity: 0.35 }); candle.add(lathe([[0.25, 0.08], [0.255, 0.7], [0.235, 0.76], [0.19, 0.72], [0.01, 0.7]], wax, 40));
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12), std('#33211a', 1)); wick.position.y = 0.76; candle.add(wick);
  const radial = (stops, w = 128, h = 128) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), q = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); stops.forEach(([p, s]) => q.addColorStop(p, s)); g.fillStyle = q; g.fillRect(0, 0, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const glowT = radial([[0, 'rgba(255,190,110,.75)'], [0.25, 'rgba(255,150,70,.28)'], [1, 'rgba(255,120,40,0)']]);
  const spr = (t, o = {}) => new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o }));
  const glow = spr(glowT); glow.scale.setScalar(2.6); glow.position.y = 0.98; candle.add(glow);
  const fg = new THREE.SphereGeometry(0.07, 16, 16); { const p = fg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.07; if (y > 0) { const k = 1 - y * y * 0.0 - Math.pow(y, 1.4) * 0.85; p.setXYZ(i, p.getX(i) * k / Math.sqrt(Math.max(0.05, 1 - y * y * 0.6)), y * 0.2, p.getZ(i) * k / Math.sqrt(Math.max(0.05, 1 - y * y * 0.6))); } } }
  const flame = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.05, 0.22) })); flame.position.y = 0.87; candle.add(flame);

  const books = new THREE.Group(); books.position.set(1.95, 0, -3.0); books.rotation.y = -0.32; props.add(books);
  const book = (w, h, d, c, y, r) => { const g = new THREE.Group(), cv = std(c, 0.75), pg = std('#efdfbf', 0.95); const b = (sx, sy, sz, m, px, py, pz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); q.position.set(px, py, pz); q.castShadow = q.receiveShadow = true; g.add(q); }; b(w, 0.03, d, cv, 0, 0.015, 0); b(w, 0.03, d, cv, 0, h - 0.015, 0); b(0.03, h, d, cv, -w / 2 + 0.015, h / 2, 0); b(w - 0.07, h - 0.06, d - 0.07, pg, 0, h / 2, 0); g.position.y = y; g.rotation.y = r; books.add(g); };
  book(1.7, 0.26, 1.2, '#7c3b34', 0, 0); book(1.5, 0.2, 1.08, '#596b4c', 0.26, 0.16);
  const tea = new THREE.Group(); tea.position.set(0.05, 0.46, 0); books.add(tea);
  const por = std('#f3e2c5', 0.22); tea.add(lathe([[0.01, 0.0], [0.34, 0.0], [0.46, 0.06], [0.45, 0.075], [0.3, 0.03], [0.01, 0.03]], por)); tea.add(lathe([[0.01, 0.03], [0.16, 0.03], [0.17, 0.07], [0.27, 0.2], [0.31, 0.42], [0.29, 0.42], [0.25, 0.21], [0.01, 0.1]], por));
  const tl = new THREE.Mesh(new THREE.CircleGeometry(0.285, 32), std('#8a3d16', 0.08)); tl.rotation.x = -Math.PI / 2; tl.position.y = 0.36; tea.add(tl); const th = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 10, 24), por); th.position.set(0.32, 0.25, 0); th.castShadow = true; tea.add(th);
  const stT = radial([[0, 'rgba(255,235,210,.34)'], [0.5, 'rgba(255,235,210,.12)'], [1, 'rgba(255,235,210,0)']]);
  const steam = [0, 1, 2, 3].map(i => { const s = spr(stT); tea.add(s); s.userData.o = i / 4; return s; });

  // пылинки в луче
  const dn = 46, dp = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) { dp[i * 3] = (Math.random() - 0.5) * 6; dp[i * 3 + 1] = Math.random() * 3.6; dp[i * 3 + 2] = (Math.random() - 0.5) * 6; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glowT, size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 })); scene.add(dust);

  // искры золота
  const sn = 160, sp = new Float32Array(sn * 3).fill(-99), sv = new Float32Array(sn * 3), sl = new Float32Array(sn); const sgm = new THREE.BufferGeometry(); sgm.setAttribute('position', new THREE.BufferAttribute(sp, 3)); let si = 0;
  const sparks = new THREE.Points(sgm, new THREE.PointsMaterial({ map: radial([[0, 'rgba(255,240,200,1)'], [0.3, 'rgba(255,190,90,.8)'], [1, 'rgba(255,150,40,0)']]), size: 0.13, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sparks.frustumCulled = false; scene.add(sparks);
  const spark = (p, n = 8, v = 1) => { for (let i = 0; i < n; i++) { const q = si = (si + 1) % sn; sp.set([p.x, p.y, p.z], q * 3); sv.set([(Math.random() - 0.5) * 2 * v, Math.random() * 1.8 * v, (Math.random() - 0.5) * 2 * v], q * 3); sl[q] = 0.6 + Math.random() * 0.7; } };

  // ---- материалы предметов
  const gold = { value: 0 }, time = { value: 0 };
  function material(model, center, extra = {}) {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, ...extra });
    const u = m.userData.u = { uC: { value: new THREE.Vector3(...(center || [0, 0, 0])) }, uClay: { value: col(model.clay || '#dcc09a') }, uGold: extra.goldU || gold, uHi: { value: 0 }, uTime: time, ...(model.uniforms || {}) };
    delete m.goldU;
    m.customProgramCacheKey = () => 'sk-' + (model.key || model.id);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = 'attribute vec3 aInfo;varying vec3 vI,vR,vRN;uniform vec3 uC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvI=aInfo;vR=position+uC;vRN=normal;');
      s.fragmentShader = `varying vec3 vI,vR,vRN;uniform vec3 uClay;uniform float uGold,uHi,uTime;\n${GLSL_LIB}\n${model.glsl || ''}
       void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){{${model.paint}}}\n` + s.fragmentShader
        .replace('#include <color_fragment>', `vec3 pc=vec3(.8),pe=vec3(0.);float pr=.3;paint(vR,normalize(vRN),step(.5,vI.z),pc,pr,pe);
          float ck=smoothstep(.42,.6,vI.x);vec3 clay=uClay*(.84+.26*ns(vR*26.))*(.93+.14*ns(vR*70.));pc=mix(pc,clay,ck);pr=mix(pr,.92,ck);pe*=1.-ck;
          float gw=.016+.007*ns(vR*9.),gd=uGold*(1.-smoothstep(gw,gw+.006,vI.y));pc=mix(pc,vec3(.93,.55,.17),gd);pr=mix(pr,.24,gd);diffuseColor.rgb=pc;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=pr;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gd*.85;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=pe+vec3(.5,.24,.05)*gd*.35+vec3(1.,.55,.18)*uHi*(.10+.9*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.5));');
    };
    return m;
  }
  const geometry = (P, N, A, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aInfo', new THREE.BufferAttribute(A, 3)); g.setIndex(new THREE.BufferAttribute(I instanceof Uint32Array ? I : Uint32Array.from(I), 1)); g.computeBoundingSphere(); return g; };
  const ghostMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0.5 }, c: { value: col('#ffd9a0') } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;uniform float k;uniform vec3 c;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(c,(.10+.75*f)*k);}' });

  // ---- тема
  let L = LIGHTS.lamp, tint = '#c98a4b', envRT = null;
  function setTable(texId, color) {
    const t = tableTexture(texId), up = (tx, d, id) => { if (tx.userData.id === id) return; tx.dispose(); tx.image = { data: d, width: t.N, height: t.N }; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.anisotropy = aniso; tx.userData.id = id; tx.needsUpdate = true; };
    up(tm.map, t.tone, texId); up(tm.normalMap, t.normal, texId); tm.map.repeat.setScalar(t.scale); tm.normalMap.repeat.setScalar(t.scale); tm.map.needsUpdate = tm.map.needsUpdate;
    tint = color; const c = col(color), h = {}; c.getHSL(h);
    tu.uA.value.setHSL((h.h + 0.997) % 1, h.s * 0.7, h.l * 0.6); tu.uB.value.setHSL((h.h + 0.018) % 1, h.s * 0.62, Math.min(0.94, h.l * 1.12 + 0.02)); setLight();
  }
  function setLight(id) {
    if (id) L = LIGHTS[id];
    R.toneMappingExposure = L.expo; key.color.set(L.key); key.intensity = L.ki; key.penumbra = L.pen; key.map = L.gobo ? (gobos[L.gobo] ||= gobo(L.gobo)) : null;
    hemi.color.set(L.sky); hemi.groundColor.copy(col(tint)).lerp(col(L.key), 0.25); hemi.intensity = L.hi;
    bgU.a.value.set(L.bg[0]); bgU.b.value.set(L.bg[1]); bgU.k.value.set(L.bokeh); bgU.bi.value = L.bi; dust.material.opacity = L.dust * 0.5;
    // отражения: тёплая комната + свет стола снизу
    const s = new THREE.Scene(), add = (g, c, i, p) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: col(L.env[2]).multiplyScalar(L.env[3]), side: THREE.BackSide })));
    const k = L.kp; add(new THREE.PlaneGeometry(5, 5), L.env[0], L.env[1], [k[0] * 1.2, k[1] * 1.1, k[2] * 1.2]); add(new THREE.PlaneGeometry(3, 6), L.env[0], L.env[1] * 0.35, [8, 4, 2]); add(new THREE.PlaneGeometry(12, 1.2), L.bokeh, 1.6 * L.bi, [0, 3, -10]);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(16, 24), new THREE.MeshBasicMaterial({ color: col(tint).multiplyScalar(0.4 * L.env[3] + 0.12), side: THREE.DoubleSide })); fl.rotation.x = Math.PI / 2; fl.position.y = -2; s.add(fl);
    const rt = pm.fromScene(s, 0.03); if (envRT) envRT.dispose(); envRT = rt; scene.environment = rt.texture; scene.environmentIntensity = 0.75;
  }

  // ---- камера. Поворот стола (az) — это облёт камеры, а комната, лампа и отражения едут вместе с ней:
  // на экране крутится стол со всем, что на нём, а физика и осколки остаются на своих местах
  const aim = new THREE.Vector3(), view = { az: 0, el: 0.6, zoom: 1, tx: 0, ty: 0.6, tz: 0.9, half: 2.25, sheet: 0 }, cur = { ...view };
  function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio, api.maxPR)); R.setSize(w, h, false); cam.aspect = w / h; }
  function place(dt) {
    const k = 1 - Math.exp(-dt * 5); for (const n in cur) cur[n] += (view[n] - cur[n]) * k; cur.az = view.az; // стол идёт за пальцем без запаздывания
    const sa = Math.sin(cur.az), ca = Math.cos(cur.az), at = (o, x, y, z) => o.set(x * ca + z * sa, y, z * ca - x * sa);
    const w = innerWidth, h = innerHeight, th = Math.tan(cam.fov * Math.PI / 360), D = Math.max(cur.half / (th * w / h), cur.half * 1.02 / th) / cur.zoom;
    at(cam.position, cur.tx, cur.ty + Math.sin(cur.el) * D, cur.tz + Math.cos(cur.el) * D); cam.lookAt(at(aim, cur.tx, cur.ty, cur.tz));
    at(key.position, ...L.kp); at(key.target.position, 0, 0.3, 0.6); bg.rotation.y = dust.rotation.y = scene.environmentRotation.y = cur.az;
    if (cur.sheet > 1) cam.setViewOffset(w, h, 0, cur.sheet / 2, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  let slow = 0;
  function frame(t, dt) {
    time.value = t; bgU.t.value = t; const f = 0.86 + 0.09 * Math.sin(t * 11.3) * Math.sin(t * 7.1) + 0.05 * Math.sin(t * 23);
    cl.intensity = L.candle * f; flame.scale.set(1, 0.9 + 0.2 * f, 1); flame.rotation.z = 0.06 * Math.sin(t * 3.1); glow.material.opacity = 0.75 * f; wax.emissiveIntensity = 0.3 * f;
    steam.forEach(s => { const a = (t * 0.16 + s.userData.o) % 1; s.position.set(0.09 * Math.sin(a * 5 + s.userData.o * 9), 0.42 + a * 1.1, 0); s.scale.setScalar(0.28 + a * 0.55); s.material.opacity = Math.sin(a * Math.PI) * 0.6; });
    for (let i = 0; i < dn; i++) { dp[i * 3] += Math.sin(t * 0.3 + i) * 0.0009; dp[i * 3 + 1] += 0.0007 + 0.0006 * Math.sin(t + i * 2); if (dp[i * 3 + 1] > 3.8) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true;
    for (let i = 0; i < sn; i++) if (sl[i] > 0) { sl[i] -= dt; for (let q = 0; q < 3; q++) sp[i * 3 + q] += sv[i * 3 + q] * dt; sv[i * 3 + 1] -= 2.2 * dt; if (sl[i] <= 0) sp[i * 3 + 1] = -99; } sgm.attributes.position.needsUpdate = true;
    place(dt); R.render(scene, cam);
    // если телефон не тянет — мягко снижаем разрешение
    slow = slow * 0.95 + (dt > 0.028 ? 1 : 0) * 0.05; if (slow > 0.7 && api.maxPR > 1) { api.maxPR = Math.max(1, api.maxPR - 0.25); slow = 0; resize(); }
  }
  // миниатюра предмета для полки
  const ts = new THREE.Scene(), tc = new THREE.PerspectiveCamera(26, 1, 0.1, 30), tkl = new THREE.DirectionalLight('#ffe0b8', 2.1); tkl.position.set(-3, 5, 4); ts.add(tkl, new THREE.HemisphereLight('#fff0dc', '#b98a5a', 0.55));
  function thumb(mesh, size = 200) {
    const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.SRGBColorSpace }), old = mesh.parent; ts.environment = scene.environment; ts.add(mesh);
    const b = new THREE.Box3().setFromObject(mesh), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2; tc.position.set(c.x + r * 0.9, c.y + r * 1.5, c.z + r * 4.2); tc.lookAt(c);
    const e = R.toneMappingExposure; R.toneMappingExposure = 1; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(ts, tc); R.setRenderTarget(null); R.toneMappingExposure = e;
    const d = new Uint8Array(size * size * 4); R.readRenderTargetPixels(rt, 0, 0, size, size, d); rt.dispose(); ts.remove(mesh); if (old) old.add(mesh);
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const im = new ImageData(size, size), lin = v => 255 * Math.pow(Math.min(1, v / 255 * 1.0), 1 / 2.2);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = ((size - 1 - y) * size + x) * 4, q = (y * size + x) * 4; im.data[q] = lin(d[a]); im.data[q + 1] = lin(d[a + 1]); im.data[q + 2] = lin(d[a + 2]); im.data[q + 3] = d[a + 3]; }
    cv.getContext('2d').putImageData(im, 0, 0); return cv.toDataURL();
  }
  const api = { THREE, R, scene, cam, wheel, slot, props, view, cur, gold, WR, WH, material, geometry, ghostMat, setTable, setLight, resize, frame, spark, thumb, maxPR: 1.75, get light() { return L; } };
  resize(); addEventListener('resize', resize); return api;
}
