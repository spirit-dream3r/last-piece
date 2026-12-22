// Сборка APK без Gradle: aapt2 -> javac -> d8 -> zipalign -> apksigner.   node android/build-apk.mjs [--debug]
import { execFileSync as X } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
const SDK = process.env.ANDROID_HOME || path.join(process.env.LOCALAPPDATA, 'Android/Sdk'), last = d => fs.readdirSync(d).sort().pop(), BT = path.join(SDK, 'build-tools', last(path.join(SDK, 'build-tools'))), JAR = path.join(SDK, 'platforms', last(path.join(SDK, 'platforms')), 'android.jar'), JH = process.env.JAVA_HOME;
const A = path.resolve('android'), O = path.join(A, 'out'), debug = process.argv.includes('--debug'), run = (c, a) => X(c, a, { stdio: 'inherit' }), java = path.join(JH, 'bin/java.exe');
fs.rmSync(O, { recursive: true, force: true }); fs.mkdirSync(O + '/assets/www', { recursive: true }); fs.mkdirSync(O + '/cls'); fs.mkdirSync(O + '/dex');
for (const f of fs.readdirSync('www')) if (!f.startsWith('_')) fs.copyFileSync('www/' + f, O + '/assets/www/' + f);
run(BT + '/aapt2.exe', ['compile', '--dir', A + '/res', '-o', O + '/res.zip']);
run(BT + '/aapt2.exe', ['link', '-o', O + '/base.apk', '-I', JAR, '--manifest', A + '/AndroidManifest.xml', '--java', O, ...(debug ? ['--debug-mode'] : []), O + '/res.zip']);
run(path.join(JH, 'bin/javac.exe'), ['-encoding', 'UTF-8', '-source', '11', '-target', '11', '-Xlint:-options', '-nowarn', '-cp', JAR, '-d', O + '/cls', A + '/src/com/skleika/game/MainActivity.java']);
const cls = fs.readdirSync(O + '/cls/com/skleika/game').map(f => O + '/cls/com/skleika/game/' + f);
run(java, ['-cp', BT + '/lib/d8.jar', 'com.android.tools.r8.D8', '--release', '--min-api', '26', '--lib', JAR, '--output', O + '/dex', ...cls]);
run(path.join(JH, 'bin/jar.exe'), ['uf', O + '/base.apk', '-C', O + '/dex', 'classes.dex', '-C', O, 'assets']);
run(BT + '/zipalign.exe', ['-f', '-p', '4', O + '/base.apk', O + '/al.apk']);
// ключ лежит вне репозитория git (android/keys в .gitignore): им подписываются все обновления
const K = A + '/keys/skleika.jks', PW = A + '/keys/password.txt'; if (!fs.existsSync(K)) { fs.mkdirSync(A + '/keys', { recursive: true }); const pw = [...crypto.getRandomValues(new Uint8Array(18))].map(b => b.toString(36)).join(''); fs.writeFileSync(PW, pw); X(path.join(JH, 'bin/keytool.exe'), ['-genkeypair', '-keystore', K, '-alias', 'skleika', '-keyalg', 'RSA', '-keysize', '3072', '-validity', '12000', '-storepass', pw, '-keypass', pw, '-dname', 'CN=Skleika'], { stdio: 'ignore' }); }
fs.mkdirSync('dist', { recursive: true }); const out = path.resolve('dist', debug ? 'LastPiece-debug.apk' : `LastPiece-${/versionName="([^"]+)"/.exec(fs.readFileSync(A + '/AndroidManifest.xml', 'utf8'))[1]}.apk`);
run(java, ['-jar', BT + '/lib/apksigner.jar', 'sign', '--ks', K, '--ks-pass', 'file:' + PW, '--out', out, O + '/al.apk']); run(java, ['-jar', BT + '/lib/apksigner.jar', 'verify', out]);
fs.rmSync(O, { recursive: true, force: true }); fs.rmSync(out + '.idsig', { force: true }); console.log(out, (fs.statSync(out).size / 1048576).toFixed(1), 'МБ');
