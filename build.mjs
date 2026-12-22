import { build } from 'esbuild'; import fs from 'node:fs'; import { loadPacks } from './tools/lang.mjs';
const { packs, errors, missing } = loadPacks(); if (errors.length) { console.error('Языки:\n  ' + errors.join('\n  ')); process.exit(1); }
for (const [c, m] of Object.entries(missing)) if (m.length) console.warn(`Язык ${c}: ${m.length} текстов будут на английском`);
const [, code, ver] = /versionCode="(\d+)" android:versionName="([^"]+)"/.exec(fs.readFileSync('android/AndroidManifest.xml', 'utf8')); // версия живёт только в манифесте
const langs = { name: 'langs', setup(b) { b.onResolve({ filter: /^langs$/ }, () => ({ path: 'langs', namespace: 'langs' })); b.onLoad({ filter: /.*/, namespace: 'langs' }, () => ({ contents: JSON.stringify(packs), loader: 'json' })); } };
fs.mkdirSync('www', { recursive: true });
await build({ entryPoints: ['src/game.js'], bundle: true, minify: true, charset: 'utf8', format: 'iife', target: 'chrome90', outfile: 'www/game.js', define: { __VER__: JSON.stringify(`Last Piece ${ver} (${code})`) }, legalComments: 'none', logLevel: 'warning', plugins: [langs] });
await build({ entryPoints: ['src/film-worker.js'], bundle: true, minify: true, charset: 'utf8', format: 'iife', target: 'chrome90', outfile: 'www/film-worker.js', legalComments: 'none', logLevel: 'warning' });
for (const f of ['index.html', 'style.css']) fs.copyFileSync('src/' + f, 'www/' + f);
for (const s of ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext']) fs.copyFileSync(`node_modules/@fontsource-variable/onest/files/onest-${s}-wght-normal.woff2`, `www/onest-${s}.woff2`);
console.log(`версия ${ver}, сборка ${code} | языки:`, packs.map(p => p.code).join(', '), '| www:', fs.readdirSync('www').map(f => `${f} ${(fs.statSync('www/' + f).size / 1024 | 0)}К`).join(', '));
