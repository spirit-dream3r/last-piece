import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { createScene, LIGHTS } from './scene.js';
import { MODELS } from './models.js';
import { fracture, wholeMesh, cracksFromSeeds, rng } from './fracture.js';
import { TEXTURES, COLORS, tableTexture } from './textures.js';
import * as A from './audio.js';
import { toModel, loadAtlas, measure } from './scan.js';
import { initScanner } from './scanui.js';
import { initLadder, NAME, clean } from './ladder.js';
import { t as tr, num, onLang, setLang, language, languages } from './i18n.js';

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
export const IC = {
  shelf: svg('<path d="M3 10h18M3 20h18M6 10V5h4v5M14 10V7.500a2 2 0 0 1 4 0V10M7 20v-5a2 2 0 0 1 4 0v5M15 20v-6h3v6"/>'), lamp: svg('<path d="M8 3h8l3 8H5zM12 11v8M8 20h8"/>'), gear: svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  l: svg('<path d="M15 5l-7 7 7 7"/>'), r: svg('<path d="M9 5l7 7-7 7"/>'), scan: svg('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8.500 9h6v5a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2zM14.500 10.500h1a1.500 1.500 0 0 1 0 3h-1"/>'),
  eye: svg('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>'), bulb: svg('<path d="M9 18h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.6.5-.9 1-.9 1.700V18H9.400v-1.800c0-.7-.3-1.200-.9-1.700z"/>'), img: svg('<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M4 16l4.500-4.500 4 4 2.500-2.500 5 5"/>'), walk: svg('<path d="M12 4a8 8 0 1 1-7.500 5.200M4 4v5.500h5.500"/>'), bin: svg('<path d="M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13"/>'),
};
for (const [id, n] of [['bShelf', 'shelf'], ['bTable', 'lamp'], ['bSet', 'gear'], ['bExit', 'x'], ['prev', 'l'], ['next', 'r'], ['scX', 'x'], ['specX', 'x']]) $(id).innerHTML = IC[n];
document.querySelectorAll('[data-close]').forEach(b => { b.innerHTML = IC.x; b.onclick = () => closeSheets(); });
const ico = (e, icon, key) => { e.innerHTML = IC[icon]; e.append(tr(key)); }; // значок и подпись на языке игрока

// ---------- сохранения ----------
const KEY = 'skleika1', S = Object.assign({ tex: 'planks', color: COLORS[0].c, light: null, sound: true, music: true, vib: true, rot: false, count: 12, last: 'mug', done: {}, run: null, seen: {} }, JSON.parse(localStorage.getItem(KEY) || '{}'));
setLang(S.lang); onLang(() => { ico($('bScan'), 'scan', 'scan'); ico($('bGhost'), 'eye', 'ghost'); ico($('bHint'), 'bulb', 'hint'); });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const ladder = initLadder(S, save);
const db = new Promise(ok => { const r = indexedDB.open('skleika', 1); r.onupgradeneeded = () => r.result.createObjectStore('scans', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
const dbDo = async (mode, f) => { const d = await db; if (!d) return null; return new Promise((ok, no) => { const q = f(d.transaction('scans', mode).objectStore('scans')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };
const buzz = p => { if (S.vib && navigator.vibrate) try { navigator.vibrate(p); } catch { } };
let toastT; export function toast(t, ms = 2200) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------- сцена и физика ----------
const G = createScene($('gl')), { wheel, slot, view, cur, cam } = G;
let world, wheelBlock, state = 'home', models = [...MODELS], idx = 0, whole = null, P = [], held = null, run = null, seedsOf = {}, tweens = [], ghost = null, hintG = null, wheelV = 0, tableV = 0, walls = [], lastT = 0, simT = 0, pend = null;
const BX = 1.66, BZ0 = -1.7, BZ1 = 3.7; // сюда разлетаются осколки: место, которое видно на телефоне
const TABLE = 4.1, THINGS = [[-1.8, -2.9, 0.5], [1.95, -3.0, 1.05]]; // докуда можно класть осколки руками; свеча и книги: x, z, радиус
function initWorld() {
  world = new RAPIER.World({ x: 0, y: -13, z: 0 }); const fix = (d, x, y, z) => world.createCollider(d.setTranslation(x, y, z).setFriction(0.8).setRestitution(0.15));
  fix(RAPIER.ColliderDesc.cuboid(9, 0.5, 9), 0, -0.5, 0); fix(RAPIER.ColliderDesc.cylinder(G.WH / 2, G.WR), 0, G.WH / 2, 0);
  for (const [a, b, x, z] of [[0.3, 9, BX + 0.3, 0], [0.3, 9, -BX - 0.3, 0], [9, 0.3, 0, BZ0 - 0.3], [9, 0.3, 0, BZ1 + 0.3]]) walls.push(fix(RAPIER.ColliderDesc.cuboid(a, 6, b), x, 6, z));
  for (const [x, z, r] of THINGS) fix(RAPIER.ColliderDesc.cylinder(1.5, r), x, 1.5, z);
  wheelBlock = fix(RAPIER.ColliderDesc.cylinder(3, G.WR + 0.02), 0, 3, 0); wheelBlock.setEnabled(false);
}
const tw = (d, f, end, delay = 0) => { const t = { t: -delay, d, f, end }; tweens.push(t); return t; };
const ease = x => 1 - (1 - x) ** 3, wait = ms => new Promise(r => setTimeout(r, ms)), nextFrame = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; setTimeout(() => c.port2.postMessage(0), 0); });

// ---------- целый предмет ----------
const cache = new Map();
function wholeOf(m, res = 0.03) {
  const d = S.done[m.id], k = m.id + res + (d ? d.seed + '.' + d.count : ''); if (!m.scan && cache.has(k)) return cache.get(k);
  let cr = null; if (d && d.seeds) cr = cracksFromSeeds(d.seeds, d.seed);
  const w = wholeMesh(m, res, cr), g = G.geometry(w.P, w.N, w.A, w.I), e = { g, gold: !!cr }; if (!m.scan) { cache.set(k, e); if (cache.size > 16) { const f = cache.keys().next().value; if (cache.get(f).g !== whole?.geometry) { cache.get(f).g.dispose(); cache.delete(f); } } } return e;
}
const goldOn = { value: 1 };
function meshOf(m, res) { const w = wholeOf(m, res), me = new THREE.Mesh(w.g, G.material(m, null)); if (w.gold) me.material.userData.u.uGold = goldOn; me.castShadow = me.receiveShadow = true; return me; }
// предмет ставим на круг центром масс в середину
const offsetOf = m => { const b = m.bounds; return V(-(b[0] + b[3]) / 2, -Math.max(0, b[1]), m.scan ? -(b[2] + b[5]) / 2 : 0); };
function showWhole(m, dir = 0) {
  if (whole) { const o = whole; if (dir) tw(0.22, k => { o.position.x = o.userData.o.x - dir * k * 2.6; o.scale.setScalar(1 - k * 0.5); }, () => slot.remove(o)); else slot.remove(o); }
  slot.position.set(0, G.WH - 0.012, 0); slot.rotation.set(0, 0, 0);
  whole = meshOf(m); const o = whole.userData.o = offsetOf(m), w = whole; w.position.copy(o); slot.add(w);
  if (dir) { w.visible = false; tw(0.35, k => { w.visible = true; const e = ease(k); w.position.x = o.x + dir * (1 - e) * 2.6; w.scale.setScalar(0.5 + 0.5 * e); }, null, 0.08); }
}

// ---------- главный экран ----------
const model = () => models[idx], scanName = r => r.nameKey ? tr(r.nameKey) : r.name, nameOf = m => m.scan ? scanName(m.scan) : tr('m.' + m.id);
const shotsOf = r => r.shots === 1 ? tr('onePhoto') : tr('views', { n: r.shots }), noteOf = m => m.scan ? tr('scan.note', { what: shotsOf(m.scan).toLowerCase() }) : tr(`m.${m.id}.note`);
function drawHome() {
  const m = model(), d = S.done[m.id]; $('mn').textContent = nameOf(m); $('mt').textContent = d ? tr('mended', { n: d.n, time: clock(d.best) }) : noteOf(m);
  $('bCont').hidden = !S.run; if (S.run) { const r = models.find(x => x.id === S.run.id); if (r) $('bCont').textContent = tr('continue', { name: nameOf(r), k: S.run.placed.length, n: S.run.total }); else { S.run = null; $('bCont').hidden = true; } }
  S.last = m.id; save();
}
function go(d) { if (state !== 'home') return; idx = (idx + d + models.length) % models.length; A.tap(); showWhole(model(), d); wheel.rotation.y = view.az; drawHome(); }
const HV = { el: 0.36, zoom: 1.0, ty: 0.95, tz: 0, half: 1.72 }, PV = { el: 0.74, zoom: 1, ty: 0.35, tz: 0.75, half: 2.1 };
const setView = v => Object.assign(view, v);
const sheetH = id => { requestAnimationFrame(() => { view.sheet = innerWidth >= 900 ? 0 : id ? $(id).offsetHeight : 0; }); };
function home(m) {
  state = 'home'; clearPieces(); held = null; run = null; G.gold.value = 0; if (m) idx = Math.max(0, models.indexOf(m)); wheel.rotation.y = 0; wheelV = 0; tableHome(0.7); showWhole(model()); drawHome();
  for (const [i, v] of [['home', 1], ['brand', 1], ['bShelf', 1], ['bTable', 1], ['bSet', 1], ['hold', 0], ['play', 0], ['prog', 0], ['bExit', 0], ['done', 0]]) $(i).hidden = !v; setView(HV); sheetH('home');
}
function seg(id, items, get, set) { const e = $(id); e.innerHTML = ''; e.setAttribute('role', 'radiogroup'); const upd = () => [...e.children].forEach((b, i) => b.setAttribute('aria-checked', items[i][0] === get())); for (const [v, t] of items) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('role', 'radio'); b.onclick = () => { A.tap(); set(v); upd(); }; e.append(b); } upd(); return upd; }
seg('cnt', [[7, '7'], [12, '12'], [20, '20'], [32, '32']], () => S.count, v => { S.count = v; save(); });
const cntLbl = () => [...$('cnt').children].forEach((b, i) => { const n = [7, 12, 20, 32][i]; b.textContent = n === S.count ? tr('shards', { n }) : n; b.style.flex = n === S.count ? 2.6 : 1; }); $('cnt').addEventListener('click', cntLbl); onLang(cntLbl);
$('rot').checked = S.rot; $('rot').onchange = e => { S.rot = e.target.checked; save(); };
$('prev').onclick = () => go(-1); $('next').onclick = () => go(1);

// ---------- разбить ----------
async function lift() {
  if (state !== 'home') return; A.initAudio(S); state = 'lift'; closeSheets(); G.view.sheet = 0; $('home').hidden = true; for (const i of ['bShelf', 'bTable', 'bSet', 'brand']) $(i).hidden = true;
  const m = model(), seed = (Math.random() * 1e6) | 0; setView({ el: 0.5, zoom: 0.92, ty: 1.5, tz: 0.3, half: 2.1 }); tableHome(0.8); // осколки полетят к игроку
  tw(0.9, k => { slot.position.y = G.WH + ease(k) * 2.0; }); $('hold').hidden = false; $('bDrop').disabled = true; $('bDrop').style.opacity = 0.6;
  pend = null; await wait(350); const f = await fracture(m, { h: 0.0285, count: S.count, seed, tick: nextFrame }); if (state !== 'lift') return; pend = { f, m, seed, count: S.count }; $('bDrop').disabled = false; $('bDrop').style.opacity = 1;
}
function drop() {
  if (state !== 'lift' || !pend) return; state = 'fall'; $('hold').hidden = true; const y0 = slot.position.y, y1 = G.WH; const T = Math.sqrt(2 * (y0 - y1) / 15);
  tw(T, k => { slot.position.y = y0 - (y0 - y1) * k * k; slot.rotation.z = 0.22 * k; }, shatter);
}
function makePieces(f, m) {
  const off = offsetOf(m).add(V(0, G.WH, 0)); P = f.pieces.map(p => { const me = new THREE.Mesh(G.geometry(p.pos, p.nor, p.info, p.index), G.material(m, p.center)); me.castShadow = me.receiveShadow = true; const rest = V(...p.center).add(off); G.scene.add(me); return { ...p, me, rest, st: 'free', body: null, u: me.material.userData.u, q0: Q() }; });
}
function addBody(p, pos, q, vel, ang) {
  const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation(q).setLinearDamping(0.25).setAngularDamping(0.9).setCcdEnabled(true));
  const c = RAPIER.ColliderDesc.convexHull(p.hull) || RAPIER.ColliderDesc.ball(p.radius * 0.6); world.createCollider(c.setDensity(1).setFriction(0.75).setRestitution(0.12), b); if (vel) b.setLinvel(vel, true); if (ang) b.setAngvel(ang, true); p.body = b; p.st = 'free';
}
function clearPieces() { for (const p of P) { G.scene.remove(p.me); wheel.remove(p.me); p.me.geometry.dispose(); p.me.material.dispose(); if (p.body) world.removeRigidBody(p.body); p.body = null; p.st = 'gone'; } P = []; if (hintG) { wheel.remove(hintG); hintG = null; } if (ghost) { wheel.remove(ghost); ghost = null; } $('bGhost').setAttribute('aria-pressed', false); }
function shatter() {
  const { f, m, seed, count } = pend; pend = null; wheel.rotation.y = 0; slot.remove(whole); makePieces(f, m); A.crash(); buzz([40, 30, 20, 20, 60]); const R = rng(seed + 9), rot = Q().setFromAxisAngle(V(0, 0, 1), 0.22); wheelBlock.setEnabled(false); setWalls(true);
  for (const p of P) { const d = p.rest.clone(); d.y -= G.WH; d.applyQuaternion(rot); d.y += G.WH + 0.03; const o = V(p.rest.x, 0, p.rest.z).normalize(), k = 1.4 + R() * 2.2; addBody(p, d, rot, { x: o.x * k * 0.8 + (R() - 0.5), y: 1.2 + R() * 2.4, z: o.z * k + 0.9 + R() * 1.8 }, { x: (R() - 0.5) * 9, y: (R() - 0.5) * 9, z: (R() - 0.5) * 9 }); }
  G.spark(V(0, 0.6, 0.3), 14, 1.2); run = { m, seed, count, seeds: f.seeds, time: 0, hints: 0, rot: S.rot }; state = 'sim'; simT = 0; setView(PV); shake = 1;
}
let shake = 0;
const setWalls = on => walls.forEach(w => w.setEnabled(on));
// поворот стола: возврат в исходное положение короткой дорогой и поворот на угол a вслед за пальцем
let homing = null, turned = 0;
function tableHome(d) {
  tableV = 0; if (homing) homing.f = () => { }; homing = null; const a = view.az = Math.atan2(Math.sin(view.az), Math.cos(view.az)); if (Math.abs(a) < 0.001) { view.az = 0; return; }
  const me = homing = tw(d, k => { view.az = a * (1 - k * k * (3 - 2 * k)); }, () => { if (homing === me) homing = null; });
}
function turnTable(a) { if (homing) { homing.f = () => { }; homing = null; } view.az -= a; if (state === 'play' && !S.seen.table && (turned += Math.abs(a)) > 0.6) { S.seen.table = 1; save(); } }
// разложить всё, что осталось за кругом, на видное место
function freeSpot(r) { const L = P.filter(p => p.st === 'free' && p.body).map(p => p.body.translation()); let b = null, bs = -1; for (let i = 0; i < 40; i++) { const x = (Math.random() * 2 - 1) * (BX - 0.35), z = 0.5 + Math.random() * 2.75; if (Math.hypot(x, z) < G.WR + r * 0.8 + 0.1) continue; let d = 9; for (const q of L) d = Math.min(d, Math.hypot(q.x - x, q.z - z)); if (d > bs) { bs = d; b = V(x, 0, z); } } return b || V(1.2, 0, 2.2); }
function hop(p, delay = 0) {
  const a = V().copy(p.body.translation()), qa = Q().copy(p.body.rotation()), t = freeSpot(p.radius); p.st = 'hop'; p.body.setEnabled(false); p.body.setTranslation({ x: t.x, y: 0.5, z: t.z }, false);
  tw(0.55, k => { if (p.st !== 'hop') return; p.me.position.set(a.x + (t.x - a.x) * k, a.y + (0.55 - a.y) * k + Math.sin(k * Math.PI) * 1.1, a.z + (t.z - a.z) * k); p.me.quaternion.copy(qa); }, () => { if (p.st !== 'hop') return; p.st = 'free'; p.body.setTranslation(p.me.position, true); p.body.setRotation(qa, true); p.body.setEnabled(true); p.body.setLinvel({ x: 0, y: 0, z: 0 }, true); p.body.setAngvel({ x: 0, y: 0, z: 0 }, true); }, delay);
}
const badSpot = t => t.y < -0.3 || Math.abs(t.x) > BX - 0.1 || t.z > BZ1 - 0.15 || Math.hypot(t.x, t.z) < G.WR + 0.06 || (t.z < 0.35 && Math.abs(t.x) < 1.6) || t.z < -0.4;
function startPlay(placed) {
  state = 'play'; wheelBlock.setEnabled(true); setWalls(false); const free = P.filter(p => p.st === 'free'); let b = null; if (!placed) { let s = -1e9; b = P[0]; for (const p of P) { const v = p.pos.length / 3 / 400 - p.center[1] * 4; if (v > s) { s = v; b = p; } } setTimeout(() => state === 'play' && P.includes(b) && b.st !== 'glued' && glue(b, true), 350); placed = []; }
  let d = 0.1; for (const p of free) if (p !== b && p.st === 'free' && badSpot(p.body.translation())) hop(p, d += 0.05);
  $('play').hidden = false; $('prog').hidden = false; $('bExit').hidden = false; hud(); if (!S.seen.play) { S.seen.play = 1; save(); setTimeout(() => toast(tr('tip.pick'), 4200), 1300); }
  if (!S.seen.table) { const my = run; setTimeout(() => { if (state === 'play' && run === my && !S.seen.table) { S.seen.table = 1; save(); toast(tr('tip.table'), 4200); } }, 9000); }
}
const hud = () => { const n = P.filter(p => p.st === 'glued').length; $('pn').textContent = tr('progress', { k: n, n: P.length }); $('pb').style.width = n / P.length * 100 + '%'; };
const saveRun = () => { if (!run) return; S.run = { id: run.m.id, seed: run.seed, count: run.count, time: run.time, hints: run.hints, total: P.length, rot: S.rot, placed: P.filter(p => p.st === 'glued').map(p => p.id) }; save(); };
async function resume() {
  const r = S.run; if (!r || state !== 'home') return; A.initAudio(S); const m = models.find(x => x.id === r.id); state = 'load'; $('home').hidden = true; for (const i of ['bShelf', 'bTable', 'bSet', 'brand']) $(i).hidden = true; view.sheet = 0; setView(PV);
  const f = await fracture(m, { h: 0.0285, count: r.count, seed: r.seed, tick: nextFrame }); slot.remove(whole); makePieces(f, m); S.rot = r.rot; $('rot').checked = r.rot; run = { m, seed: r.seed, count: r.count, seeds: f.seeds, time: r.time, hints: r.hints, rot: r.rot }; const R = rng(r.seed);
  wheelBlock.setEnabled(true); for (const p of P) { if (r.placed.includes(p.id)) { p.st = 'glued'; seat(p); } else { const t = freeSpot(p.radius); addBody(p, V(t.x, 0.7 + R() * 1.6, t.z), Q().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6))); } } startPlay(r.placed.length ? r.placed : null);
}
const seat = p => { wheel.add(p.me); p.me.position.copy(p.rest); p.me.quaternion.identity(); p.me.scale.setScalar(1); };

// ---------- сборка ----------
function glue(p, base) {
  if (p.body) { world.removeRigidBody(p.body); p.body = null; } if (held === p) { held = null; $('pad').hidden = true; } p.st = 'glued'; p.u.uHi.value = 0; const iq = wheel.quaternion.clone().invert(), a = p.me.position.clone().applyQuaternion(iq), q = iq.multiply(p.me.quaternion); wheel.add(p.me); p.me.position.copy(a); p.me.quaternion.copy(q);
  tw(base ? 0.6 : 0.16, k => { const e = ease(k); p.me.position.lerpVectors(a, p.rest, e); if (base) p.me.position.y += Math.sin(k * Math.PI) * 0.8; p.me.quaternion.slerpQuaternions(q, Q(), e); }, () => { A.snap(); buzz(22); p.u.uHi.value = 1; tw(0.7, k => { p.u.uHi.value = 1 - k; }); if (!base) G.spark(p.me.getWorldPosition(V()), 9, 0.7); hud(); saveRun(); if (P.every(x => x.st === 'glued')) finish(); });
  if (hintG && hintG.userData.p === p) { wheel.remove(hintG); hintG = null; }
}
const world2 = p => p.rest.clone().applyMatrix4(wheel.matrixWorld), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const setRay = (x, y) => { ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, cam); return ray.ray; };
const objC = () => V(0, G.WH + (run ? (run.m.bounds[4] - run.m.bounds[1]) / 2 : 1), 0), objR = () => run ? Math.hypot(run.m.bounds[3] - run.m.bounds[0], run.m.bounds[4] - run.m.bounds[1]) / 2 : 1.2;
function pickPiece(x, y) {
  const r = setRay(x, y), list = P.filter(p => p.st === 'free' || p.st === 'float'), h = ray.intersectObjects(list.map(p => p.me), false)[0]; const block = ray.intersectObjects(P.filter(p => p.st === 'glued').map(p => p.me), false)[0]; if (h && (!block || block.distance > h.distance)) return list.find(p => p.me === h.object); if (block) return null;
  let b = null, bd = 34; for (const p of list) { const s = p.me.position.clone().project(cam), d = Math.hypot((s.x + 1) / 2 * innerWidth - x, (1 - s.y) / 2 * innerHeight - y); if (d < bd) { bd = d; b = p; } } return b;
}
function take(p) {
  if (held && held !== p) putBack(held); if (p.st === 'float') { held = p; p.st = 'held'; return; } held = p; p.st = 'held'; p.home = { p: p.me.position.clone(), q: p.me.quaternion.clone() }; p.body.setEnabled(false); p.u.uHi.value = 0.55; p.t0 = performance.now(); p.near = p.near; p.goal = p.me.position.clone(); A.pick(); buzz(8); $('pad').hidden = !S.rot;
}
function putBack(p) { if (held === p) held = null; $('pad').hidden = true; p.st = 'hop'; p.u.uHi.value = 0; const a = p.me.position.clone(), h = p.home.p; tw(0.3, k => { if (p.st !== 'hop') return; p.me.position.lerpVectors(a, h, ease(k)); p.me.position.y += Math.sin(k * Math.PI) * 0.3; }, () => { if (p.st !== 'hop') return; p.st = 'free'; p.body.setTranslation({ x: h.x, y: h.y + 0.04, z: h.z }, true); p.body.setRotation(p.me.quaternion, true); p.body.setEnabled(true); p.body.setLinvel({ x: 0, y: 0, z: 0 }, true); p.body.setAngvel({ x: 0, y: 0, z: 0 }, true); }); }
let warn = 0;
// точка на столе, куда можно положить осколок: не у самого края и не в свече или книгах
function onTable(t, r) {
  const l = Math.hypot(t.x, t.z), m = TABLE - r; if (l > m) { t.x *= m / l; t.z *= m / l; }
  for (const [x, z, R] of THINGS) { const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz) || 1, q = R + r; if (d < q) { t.x = x + dx / d * q; t.z = z + dz / d * q; } }
}
function dragTo(x, y, touch) {
  const p = held; if (!p) return; const r = setRay(x, y - (touch ? 46 : 0)), c = objC(), R = objR(), n = cam.getWorldDirection(V()), d = r.distanceToPoint(c), w = THREE.MathUtils.smoothstep(d, R * 1.15, R * 1.6);
  const front = c.clone().addScaledVector(n, -(R + 0.25)), a = r.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, front), V()) || front, t = r.intersectPlane(new THREE.Plane(V(0, 1, 0), -(0.35 + p.radius * 0.5)), V()) || a; onTable(t, p.radius); p.goal.lerpVectors(a, t, w); p.w = w;
}
function tryMatch(dt) {
  const p = held; if (!p || p.w > 0.6 || performance.now() - p.t0 < 160) { if (p) p.ok = 0; return; } const T = world2(p), dir = p.goal.clone().sub(cam.position).normalize(), off = new THREE.Ray(cam.position, dir).distanceToPoint(T), tol = Math.max(0.17, Math.min(0.34, p.radius * 0.55));
  if (off > tol) { p.ok = 0; return; } const now = performance.now(), say = t => { if (now - warn > 2600) { warn = now; toast(t); } };
  const behind = T.clone().sub(objC().applyMatrix4(wheel.matrixWorld)).dot(cam.getWorldDirection(V()).setY(0).normalize()); if (behind > objR() * 0.5) { // только по горизонтали: место у дна посередине не «сзади»
    p.back = (p.back || 0) + dt; if (p.back > 0.5) { p.back = 0; say(tr('tip.back')); } return; }
  const free = P.filter(q => q.st !== 'glued'), can = q => [...q.near].some(i => P[i].st === 'glued'); if (!can(p) && free.some(can)) { p.wt = (p.wt || 0) + dt; if (p.wt > 0.5) { p.wt = 0; say(tr('tip.alone')); } return; }
  const ang = p.me.quaternion.angleTo(wheel.quaternion); if (S.rot && ang > 0.55) { p.rt = (p.rt || 0) + dt; if (p.rt > 0.7) { p.rt = -2; say(tr('tip.turn')); } return; }
  p.ok = (p.ok || 0) + dt; p.u.uHi.value = 1; if (p.ok > 0.1) glue(p);
}
function release() {
  const p = held; if (!p) return; if (p.w > 0.6) { // положить на стол, где отпустили
    held = null; $('pad').hidden = true; p.u.uHi.value = 0; p.st = 'free'; const g = p.me.position; if (Math.hypot(g.x, g.z) < G.WR + p.radius * 0.7) { p.st = 'held'; putBack(p); return; } p.body.setTranslation(g, true); p.body.setRotation(p.me.quaternion, true); p.body.setEnabled(true); p.body.setLinvel({ x: 0, y: 0, z: 0 }, true); p.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  } else if (S.rot) p.st = 'float'; else { A.nope(); putBack(p); }
}
function hint() {
  if (state !== 'play') return; const free = P.filter(p => p.st !== 'glued'); if (!free.length) return; const can = p => [...p.near].some(i => P[i].st === 'glued'); const p = held && can(held) ? held : free.filter(can)[0] || free[0]; run.hints++;
  if (hintG) wheel.remove(hintG); hintG = new THREE.Mesh(p.me.geometry, G.ghostMat.clone()); hintG.material.uniforms.c.value = new THREE.Color('#ffb347'); hintG.material.depthTest = false; hintG.position.copy(p.rest); hintG.userData = { p, t: 0 }; wheel.add(hintG); p.u.uHi.value = 1; p.pulse = 5;
  const a = Math.atan2(p.rest.x, p.rest.z), a0 = wheel.rotation.y; if (Math.hypot(p.rest.x, p.rest.z) > 0.12) { let d = view.az - a - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); wheelV = 0; tw(0.6, k => { wheel.rotation.y = a0 + d * ease(k); }); } A.tap(); saveRun();
}
function toggleGhost() { const on = !ghost; if (ghost) { wheel.remove(ghost); ghost = null; } else if (run) { ghost = new THREE.Mesh(wholeOf(run.m).g, G.ghostMat); G.ghostMat.uniforms.k.value = 0.95; ghost.position.copy(offsetOf(run.m)); ghost.position.y += G.WH; ghost.scale.setScalar(1.002); wheel.add(ghost); } $('bGhost').setAttribute('aria-pressed', on); A.tap(); }
function finish() {
  if (state === 'done') return; state = 'done'; if (ghost) toggleGhost(); if (hintG) { wheel.remove(hintG); hintG = null; } $('play').hidden = true; $('prog').hidden = true; $('bExit').hidden = true; S.run = null; const id = run.m.id, o = S.done[id] || { n: 0, best: 1e9 }, best = run.time < o.best;
  S.done[id] = { n: o.n + 1, best: Math.min(o.best, run.time), seed: run.seed, count: run.count, seeds: run.seeds.map(s => s.map(v => +v.toFixed(4))) }; save(); setView({ ...HV, el: 0.42 });
  setTimeout(() => { if (state !== 'done') return; A.win(); buzz([20, 60, 20, 60, 40]); tw(1.6, k => { if (state !== 'done') return; G.gold.value = ease(k); if (Math.random() < 0.5) { const p = P[(Math.random() * P.length) | 0]; if (p) G.spark(p.me.getWorldPosition(V()), 4, 0.6); } }); wheelV = 2.4; }, 450);
  setTimeout(() => { if (state !== 'done') return; $('dn').textContent = tr('done.title'); $('dt').textContent = [tr('done.time', { shards: tr('shards', { n: P.length }), time: clock(run.time) }), run.hints ? tr('done.hints', { n: run.hints }) : tr('done.clean'), ...(best && o.n ? [tr('done.best')] : [])].join('. '); $('done').hidden = false; showLadder(); }, 2300);
}
// ---------- ладдер ----------
let ladE = null;
const ladSay = t => { $('ladT').textContent = t; $('ladF').hidden = true; sheetH('done'); };
function showLadder() {
  ladE = run.m.scan ? null : ladder.entry(run, run.rot); $('lad').hidden = !ladE; sheetH('done'); if (!ladE) return;
  if (ladder.on) return sendLadder(); $('ladF').hidden = false; $('ladN').value = ladder.name; $('ladT').textContent = tr('ladder.ask'); sheetH('done');
}
async function sendLadder() {
  const e = ladE, my = run; ladSay(tr('ladder.sending')); const a = await ladder.push(e); if (run !== my || state !== 'done') return;
  ladSay(!a ? tr('ladder.offline') : a.bad ? tr('ladder.rejected') : a.improved ? tr('ladder.place', { shards: tr('shards', { n: my.count }), place: a.place, total: a.total }) : tr('ladder.best', { time: clock(a.best), place: a.place, total: a.total }));
}
$('ladF').onsubmit = e => { e.preventDefault(); const n = clean($('ladN').value); if (!NAME.test(n)) { toast(tr('ladder.badName')); return; } $('ladN').blur(); A.tap(); ladder.join(n); sendLadder(); };
$('sLad').onchange = e => { if (e.target.checked) { ladder.join(ladder.name); ladder.flush(); } else ladder.leave(); };
addEventListener('online', () => ladder.flush());

// ---------- жесты ----------
const ptr = new Map(); let mode = null, pinch = 0, spin = 0, spun = 0, moved = 0, cv = $('gl');
cv.addEventListener('pointerdown', e => {
  try { cv.setPointerCapture(e.pointerId); } catch { } ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, t: performance.now() }); if (state === 'lift') return;
  if (ptr.size === 2) { if (mode === 'piece' && S.rot) { mode = 'twist'; return; } if (mode === 'piece') return; mode = 'pinch'; const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); spin = Math.atan2(b.y - a.y, b.x - a.x); spun = wheelV = tableV = 0; return; }
  if (state === 'play') { const p = pickPiece(e.clientX, e.clientY); if (p) { mode = 'piece'; take(p); dragTo(e.clientX, e.clientY, e.pointerType !== 'mouse'); p.me.material.userData.pid = e.pointerId; p.pid = e.pointerId; return; } if (held) putBack(held); const fl = P.find(q => q.st === 'float'); if (fl) { held = null; fl.st = 'held'; putBack(fl); } }
  mode = onWheel(e.clientX, e.clientY) ? 'orbit' : 'table'; wheelV = tableV = 0; // за круг и предмет — крутится круг, мимо них — весь стол
});
const onWheel = (x, y) => { setRay(x, y); return ray.intersectObject(wheel, true).length > 0; };
const twist = (p, dx, dy) => { const right = V(1, 0, 0).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion); p.me.quaternion.premultiply(Q().setFromAxisAngle(up, dx * 0.014)).premultiply(Q().setFromAxisAngle(right, dy * 0.014)); };
cv.addEventListener('pointermove', e => {
  const o = ptr.get(e.pointerId); if (!o) return; const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY;
  if (mode === 'piece' && held && held.pid === e.pointerId) dragTo(o.x, o.y, e.pointerType !== 'mouse');
  else if (mode === 'twist' && held) { if (held.pid === e.pointerId) dragTo(o.x, o.y, true); else twist(held, dx, dy); }
  else if (mode === 'pinch' && ptr.size >= 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); view.zoom = Math.max(0.7, Math.min(2.4, view.zoom * d / (pinch || d))); pinch = d; // стол поворачивается вслед за двумя пальцами
    const n = Math.atan2(b.y - a.y, b.x - a.x), q = Math.atan2(Math.sin(n - spin), Math.cos(n - spin)); spin = n; spun += q; if (Math.abs(spun) > 0.14) turnTable(-q); }
  else if (mode === 'orbit' || mode === 'table') { moved = performance.now(); if (mode === 'orbit') { wheel.rotation.y += dx * 0.0085; wheelV = dx * 0.0085 * 60; } else { turnTable(dx * 0.006); tableV = Math.max(-4, Math.min(4, dx * 0.006 * 60)); } view.el = Math.max(0.16, Math.min(1.35, view.el + dy * 0.004)); }
});
const up = e => { const o = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (!o) return; if ((mode === 'orbit' || mode === 'table') && performance.now() - moved > 90) wheelV = tableV = 0; // остановил палец и отпустил: без разгона
  if (mode === 'piece' && held && held.pid === e.pointerId) { release(); mode = null; } else if (mode === 'twist') { if (held && held.pid === e.pointerId) { release(); mode = null; } else mode = 'piece'; } else if (!ptr.size) mode = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', e => { view.zoom = Math.max(0.7, Math.min(2.4, view.zoom * Math.exp(-e.deltaY * 0.001))); }, { passive: true });
{ const pad = $('pad'); let l = null; pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); l = [e.clientX, e.clientY]; }); pad.addEventListener('pointermove', e => { const p = held || P.find(q => q.st === 'float'); if (l && p) { twist(p, e.clientX - l[0], e.clientY - l[1]); l = [e.clientX, e.clientY]; if (p.st === 'float') { held = p; tryMatch(0.03); if (held === p) held = null; } } }); pad.addEventListener('pointerup', () => { l = null; }); }

// ---------- панели ----------
function closeSheets() { let any = false; for (const i of ['shelf', 'tableS', 'setS']) if (!$(i).hidden) { $(i).hidden = true; any = true; } if (any && state === 'home') { $('home').hidden = false; setView(HV); sheetH('home'); } return any; }
function openSheet(id) { A.initAudio(S); A.tap(); closeSheets(); $('home').hidden = true; $(id).hidden = false; if (id === 'tableS') setView({ ...PV, ty: 0.75, tz: 0, half: 2.75, el: 0.5 }); sheetH(id); }
$('bTable').onclick = () => { buildTable(); openSheet('tableS'); }; $('bSet').onclick = () => { $('ladSw').hidden = !ladder.name; $('sLad').checked = ladder.on; openSheet('setS'); }; $('bShelf').onclick = () => { openSheet('shelf'); buildShelf(); };
for (const [i, k] of [['sSound', 'sound'], ['sMusic', 'music'], ['sVib', 'vib']]) { $(i).checked = S[k]; $(i).onchange = e => { S[k] = e.target.checked; save(); A.setAudio(S); }; }
$('ver').textContent = __VER__; onLang(() => { $('ladWho').textContent = tr('ladder.who', { name: ladder.name }); }); seg('lang', languages(), language, v => { S.lang = v; save(); setLang(v); sheetH('setS'); });
const thumbs = {}; let shelfRun = 0;
async function buildShelf() {
  const my = ++shelfRun, g = $('grid'); g.innerHTML = ''; const nw = document.createElement('button'); nw.className = 'card new'; ico(nw, 'scan', 'shelf.scan'); nw.onclick = () => { closeSheets(); scanner.open(); };
  const list = [...models.filter(m => m.scan), ...MODELS], imgs = []; g.append(nw); for (const m of list) { const b = document.createElement('button'), d = S.done[m.id]; b.className = 'card'; b.setAttribute('aria-current', m === model()); b.innerHTML = `<img alt="">${d ? `<em>${d.n}</em>` : ''}<span></span>`; b.querySelector('span').textContent = nameOf(m); b.onclick = () => { idx = models.indexOf(m); showWhole(m); drawHome(); closeSheets(); A.tap(); }; if (m.scan) { const u = document.createElement('u'); u.innerHTML = IC.bin; u.setAttribute('role', 'button'); u.setAttribute('aria-label', tr('shelf.remove')); let arm = 0; u.onclick = e => { e.stopPropagation(); if (Date.now() - arm > 3000) { arm = Date.now(); toast(tr('shelf.sure'), 2800); return; } removeScan(m); }; b.append(u); } g.append(b); imgs.push([m, b.querySelector('img')]); }
  for (const [m, im] of imgs) { const k = m.id + (S.done[m.id]?.seed || ''); if (!thumbs[k]) { await wait(12); if (my !== shelfRun) return; const me = meshOf(m, 0.046); thumbs[k] = G.thumb(me); me.material.dispose(); } im.src = thumbs[k]; }
}
async function removeScan(m) { await dbDo('readwrite', s => s.delete(m.id)); const curM = model(); models = models.filter(x => x !== m); delete S.done[m.id]; if (S.run?.id === m.id) S.run = null; idx = Math.max(0, models.indexOf(curM)); showWhole(model()); drawHome(); buildShelf(); }
const hexHsl = h => { const o = {}; new THREE.Color(h).getHSL(o, THREE.SRGBColorSpace); return o; };
const applyTable = () => { G.setTable(S.tex, S.color); G.setLight(S.light || TEXTURES.find(t => t.id === S.tex).light); save(); };
function buildTable() {
  const te = $('texs'), sw = {}; te.innerHTML = ''; const paint = () => { const h = hexHsl(S.color); for (const t of TEXTURES) { const c = sw[t.id], x = c.getContext('2d'), T = tableTexture(t.id), im = x.createImageData(96, 96), A0 = new THREE.Color().setHSL((h.h + 0.985) % 1, Math.min(1, h.s * 1.05), h.l * 0.6), B0 = new THREE.Color().setHSL(h.h, h.s * 0.95, Math.min(0.95, h.l * 1.2 + 0.03)); const a = [A0.r, A0.g, A0.b].map(v => v * 255), b = [B0.r, B0.g, B0.b].map(v => v * 255); const st = t.id === 'planks' || t.id === 'marble' || t.id === 'slab' ? 4 : 2; for (let y = 0; y < 96; y++) for (let xx = 0; xx < 96; xx++) { const q = (y * st * T.N + xx * st) * 4, k = T.tone[q] / 255, l = 1 + (T.normal[q] - T.normal[q + 1]) / 500, o = (y * 96 + xx) * 4; for (let i = 0; i < 3; i++) im.data[o + i] = (a[i] + (b[i] - a[i]) * k) * l; im.data[o + 3] = 255; } x.putImageData(im, 0, 0); } };
  const upd = () => { [...te.children].forEach((b, i) => b.setAttribute('aria-checked', TEXTURES[i].id === S.tex)); [...$('cols').children].forEach((b, i) => b.setAttribute('aria-checked', COLORS[i].c === S.color)); const h = hexHsl(S.color), css = (a, b, c) => `hsl(${a},${b}%,${c}%)`, H = h.h * 360, s = h.s * 100, l = h.l * 100; $('cH').value = H; $('cS').value = s; $('cL').value = l; $('cH').style.setProperty('--trk', `linear-gradient(90deg,${[0, 60, 120, 180, 240, 300, 360].map(a => css(a, 45, 55))})`); $('cS').style.setProperty('--trk', `linear-gradient(90deg,${css(H, 0, l)},${css(H, 80, l)})`); $('cL').style.setProperty('--trk', `linear-gradient(90deg,${css(H, s, 14)},${css(H, s, 50)},${css(H, s, 86)})`); };
  for (const t of TEXTURES) { const b = document.createElement('button'), c = sw[t.id] = document.createElement('canvas'); c.width = c.height = 96; b.append(c, tr('tex.' + t.id)); b.setAttribute('role', 'radio'); b.onclick = () => { A.tap(); S.tex = t.id; applyTable(); upd(); lights(); }; te.append(b); }
  const ce = $('cols'); ce.innerHTML = ''; for (const k of COLORS) { const b = document.createElement('button'); b.style.background = k.c; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', tr('color.' + k.id)); b.onclick = () => { A.tap(); S.color = k.c; applyTable(); upd(); paint(); }; ce.append(b); }
  const sl = () => { S.color = '#' + new THREE.Color().setHSL($('cH').value / 360, $('cS').value / 100, $('cL').value / 100, THREE.SRGBColorSpace).getHexString(); applyTable(); }; for (const i of ['cH', 'cS', 'cL']) { $(i).oninput = () => { sl(); [...ce.children].forEach(b => b.setAttribute('aria-checked', false)); }; $(i).onchange = () => { upd(); paint(); }; }
  const lights = seg('lights', [[null, tr('light.auto')], ...Object.keys(LIGHTS).map(k => [k, tr('light.' + k)])], () => S.light, v => { S.light = v; applyTable(); }); upd(); paint();
}

// ---------- скан и ТЗ ----------
let draft = null;
const scanner = initScanner({ $, ico, seg, toast, A, buzz, onRecord: openSpec, onClose: () => { if (!draft) { $('home').hidden = false; sheetH('home'); } } });
$('bScan').onclick = () => { A.initAudio(S); A.tap(); $('home').hidden = true; scanner.open(); };
async function openSpec(rec) {
  const img = await loadAtlas(rec); draft = { rec, img, m: null }; state = 'spec'; $('home').hidden = true; $('spec').hidden = false; for (const i of ['bShelf', 'bTable', 'bSet']) $(i).hidden = true; setView({ ...HV, half: 1.7, ty: 1.05 }); sheetH('spec'); $('tName').value = scanName(rec); $('tPal').innerHTML = rec.palette.map(c => `<i style="background:${c}"></i>`).join('');
  const s = rec.spec; seg('tHol', ['open', 'closed', 'solid'].map(k => [k, tr('inside.' + k)]), () => s.hollow, v => { s.hollow = v; rebuild(); }); seg('tFin', ['gloss', 'matte'].map(k => [k, tr('finish.' + k)]), () => s.finish, v => { s.finish = v; rebuild(); });
  for (const [i, k] of [['tCm', 'cm'], ['tWall', 'wall'], ['tCut', 'cut'], ['tDepth', 'depth']]) { $(i).value = s[k]; $(i).oninput = () => { s[k] = +$(i).value; labels(); clearTimeout(draft.t); draft.t = setTimeout(rebuild, 160); }; } $('lDepth').hidden = rec.kind !== 'free'; rebuild();
}
const unit = (u, v) => tr('unit.' + u, { v });
function labels() { const s = draft.rec.spec, q = draft.q; $('vCm').textContent = unit('cm', num(s.cm)); $('vCut').textContent = Math.round(s.cut * 100) + '%'; $('vDepth').textContent = Math.round(s.depth * 100) + '%'; if (q) $('vWall').textContent = unit('mm', num(s.wall * s.cm / (draft.m.bounds[4] - draft.m.bounds[1]) * 10)); }
function rebuild() {
  const { rec, img } = draft; draft.m = toModel(rec, img); draft.q = measure(draft.m, rec); const q = draft.q, spin = wheel.rotation.y; showWhole(draft.m); wheel.rotation.y = spin; labels();
  const solid = rec.spec.hollow === 'solid', rows = [['shape', tr('kind.' + rec.kind)], ['shots', shotsOf(rec)], ['size', `${num(q.w)}×${num(q.d)}×${num(q.h)}`], ['wall', solid ? tr('inside.solid') : unit('mm', num(q.wall))], [rec.spec.hollow === 'open' ? 'holds' : 'cavity', solid ? tr('info.none') : unit('ml', Math.round(q.ml))], ['weight', unit('g', Math.round(q.mass))]];
  $('tInfo').replaceChildren(...rows.map(([k, v]) => { const d = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = tr('info.' + k); b.textContent = v; d.append(a, b); return d; }));
}
$('tOk').onclick = async () => { const { rec } = draft; clearTimeout(draft.t); const nm = $('tName').value.trim(); if (!nm) rec.nameKey = 'scan.find'; else if (nm !== scanName(rec)) { rec.name = nm; delete rec.nameKey; } rebuild(); const m = draft.m; try { await dbDo('readwrite', s => s.put(rec)); } catch { toast(tr('scan.full')); } models = [m, ...models.filter(x => x.id !== m.id)]; draft = null; $('spec').hidden = true; home(m); toast(tr('scan.ready')); };
$('tRe').onclick = () => { draft = null; $('spec').hidden = true; home(); $('home').hidden = true; scanner.open(); }; $('specX').onclick = () => { draft = null; $('spec').hidden = true; home(); };

// ---------- кнопки ----------
$('bBreak').onclick = lift; $('bDrop').onclick = drop; $('bSpare').onclick = () => { state = 'home'; pend = null; const y = slot.position.y; tw(0.5, k => { slot.position.y = y + (G.WH - 0.012 - y) * ease(k); }, () => home()); }; $('bCont').onclick = resume; $('bGhost').onclick = toggleGhost; $('bHint').onclick = hint;
$('bExit').onclick = () => { saveRun(); toast(tr('tip.wait')); home(run.m); }; $('bHome').onclick = () => home(run.m); $('bAgain').onclick = () => { home(run.m); lift(); };
// системная кнопка «назад» (вызывается из Android): true — обработано
window.skBack = () => { if (!$('scan').hidden) { $('scX').click(); return true; } if (state === 'spec') { $('specX').click(); return true; } if (closeSheets()) return true; if (state === 'lift') { $('bSpare').click(); return true; } if (state === 'play') { $('bExit').click(); return true; } if (state === 'done') { $('bHome').click(); return true; } return false; };
document.addEventListener('visibilitychange', () => { A.pauseAudio(document.hidden); if (document.hidden && state === 'play') saveRun(); });

// ---------- цикл ----------
const evq = { q: null }; let acc = 0;
function step(dt) {
  if (P.some(p => p.body)) { acc = Math.min(acc + dt * (state === 'sim' && simT < 0.5 ? 0.45 : 1), 0.06); while (acc >= 1 / 60) { world.timestep = 1 / 60; for (const p of P) if (p.body && p.st === 'free') { const v = p.body.linvel(); p.sp = Math.hypot(v.x, v.y, v.z); } world.step(evq.q); acc -= 1 / 60; for (const p of P) if (p.body && p.st === 'free') { const v = p.body.linvel(), d = Math.abs(p.sp - Math.hypot(v.x, v.y, v.z)); if (d > 0.9) A.clink(Math.min(1, d / 5), p.radius); } } }
  for (const p of P) if (p.body && p.st === 'free') { const t = p.body.translation(), q = p.body.rotation(); p.me.position.set(t.x, t.y, t.z); p.me.quaternion.set(q.x, q.y, q.z, q.w); if (t.y < -1) { p.body.setTranslation({ x: 1, y: 1, z: 2 }, true); p.body.setLinvel({ x: 0, y: 0, z: 0 }, true); } }
}
function tick(now) {
  const real = (now - lastT) / 1000 || 0.016, dt = Math.min(0.05, real); lastT = now; requestAnimationFrame(tick); update(dt, now / 1000, Math.min(1, real));
}
function update(dt, t, real = dt) {
  for (const w of [...tweens]) { w.t += dt; if (w.t < 0) continue; const k = Math.min(1, w.t / w.d); w.f(k); if (k >= 1) { tweens.splice(tweens.indexOf(w), 1); w.end && w.end(); } }
  step(dt);
  if (state === 'sim') { simT += dt; if (simT > 1.4 && (simT > 3.6 || P.every(p => p.body.isSleeping() || Math.hypot(...Object.values(p.body.linvel())) < 0.12))) startPlay(); }
  if (state === 'play') { run.time += real; $('pt').textContent = clock(run.time); if (held) { const p = held, k = 1 - Math.exp(-dt * 18); p.me.position.lerp(p.goal, k); if (!S.rot) p.me.quaternion.slerp(wheel.quaternion, 1 - Math.exp(-dt * 10)); if (p.ok === 0 || !p.ok) p.u.uHi.value += (0.55 - p.u.uHi.value) * 0.2; tryMatch(dt); } }
  for (const p of P) if (p.pulse > 0) { p.pulse -= dt; if (p.st !== 'glued') p.u.uHi.value = p.pulse > 0 ? 0.6 + 0.4 * Math.sin(p.pulse * 6) : 0; }
  if (hintG) { hintG.userData.t += dt; hintG.material.uniforms.k.value = 0.9 + 0.5 * Math.sin(hintG.userData.t * 6); if (hintG.userData.t > 6) { wheel.remove(hintG); hintG = null; } }
  if (mode !== 'table' && Math.abs(tableV) > 0.002) { turnTable(tableV * dt); tableV *= Math.exp(-dt * 4.5); }
  if (mode !== 'orbit') { wheel.rotation.y += wheelV * dt; wheelV *= Math.exp(-dt * (state === 'done' ? 0.5 : 3)); if ((state === 'home' || state === 'done' || state === 'spec') && $('scan').hidden) wheel.rotation.y += dt * 0.16; if (state === 'lift') slot.rotation.y += dt * 0.5; } wheel.updateMatrixWorld();
  if (state === 'lift' && slot.position.y > 1.5) slot.rotation.z = 0.03 * Math.sin(t * 2.2);
  G.wheel.position.x = shake > 0.01 ? Math.sin(t * 70) * 0.03 * shake : 0; shake *= Math.exp(-dt * 9);
  if ($('scan').hidden) G.frame(t, dt);
}
const OLD = { 'Моя кружка': 'scan.mug', 'Мой стакан': 'scan.glass', 'Моя находка': 'scan.find' }; // имена по умолчанию из версий до 1.3
(async () => {
  await RAPIER.init(); initWorld(); try { for (const r of (await dbDo('readonly', s => s.getAll()) || []).reverse()) { if (!r.nameKey && OLD[r.name]) r.nameKey = OLD[r.name]; const m = toModel(r, await loadAtlas(r)); models.unshift(m); } } catch (e) { console.warn(e); }
  idx = Math.max(0, models.findIndex(m => m.id === S.last)); applyTable(); home(); let first = true; onLang(() => { if (!first && state === 'home') drawHome(); first = false; }); Object.assign(cur, view); await document.fonts.ready.catch(() => 0); requestAnimationFrame(t => { lastT = t; tick(t); setTimeout(() => $('load').classList.add('off'), 250); }); ladder.flush();
})();
window.__mesh = async m => { const w = wholeMesh(m, 0.03), me = new THREE.Mesh(G.geometry(w.P, w.N, w.A, w.I), G.material(m, null)); me.castShadow = true; return me; };
window.__sk = { G, S, get state() { return state; }, get P() { return P; }, get run() { return run; }, update, home, lift, drop, glue, hint, openSpec, scanner, models: () => models, applyTable, world2, cam, set idx(i) { idx = i; home(); }, setView, get held() { return held; }, get mode() { return mode; } };
