// Эталон для сверки раскола телефонной версии и версии для ПК:  node tools/pc-ref.mjs, затем pc/tools/test_core.gd
import fs from 'node:fs'; import { MODELS } from '../src/models.js'; import { fracture } from '../src/fracture.js';
const out = []; for (const [i, m] of MODELS.entries()) { const count = [7, 12, 20, 32][i % 4], seed = 1000 + i * 37, f = await fracture(m, { h: 0.0285, count, seed }); let v = 0, sum = 0, links = 0; for (const p of f.pieces) { v += p.pos.length / 3; links += p.near.size; for (const x of p.pos) sum += Math.abs(x); } out.push({ id: m.id, i, count, seed, n: f.pieces.length, v, links, sum }); }
fs.writeFileSync('pc/tools/ref.json', JSON.stringify(out)); console.log('эталон', out.length);
