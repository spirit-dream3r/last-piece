// node tools/cdp.mjs "<js>" — выполнить выражение в игре на подключённом Android (debug-сборка, порт 9333)
const j = await (await fetch('http://127.0.0.1:9333/json')).json(), w = new WebSocket(j[0].webSocketDebuggerUrl);
w.onopen = () => w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: process.argv[2], awaitPromise: true, returnByValue: true, replMode: true } }));
w.onmessage = m => { const d = JSON.parse(m.data); if (d.id === 1) { console.log(JSON.stringify(d.result.result?.value ?? d.result.exceptionDetails?.exception?.description ?? null)); process.exit(0); } }; setTimeout(() => { console.log('нет ответа'); process.exit(1); }, 50000);
