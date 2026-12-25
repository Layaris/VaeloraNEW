// Quanto costa ogni fotogramma al processore, senza contare la scheda video (docs/36-fluidita.md).
//   node tools/fluidita.mjs                                          tre scene, tre qualità, processore pieno e rallentato 4 volte
//   node tools/fluidita.mjs --scene=caccia --qualita=media --cpu=1 --profilo=/tmp/profili
//   node tools/fluidita.mjs --memoria=120 --scene=caccia --qualita=bassa    memoria creata, pause e crescita in due minuti di gioco
//   node tools/fluidita.mjs --avvio                                  versione costruita: peso, tempo e programmi preparati
//   node tools/fluidita.mjs --contro=<altra copia>                    prima e dopo a giri alterni, così il carico del computer pesa uguale su tutte e due
//   altre opzioni: --radice=<copia del progetto da misurare>  --secondi=10  --giri=3  --json=<file>
// Come funziona: il gioco avanza a passi fissi di 1/60, sempre con lo stesso caso. Le chiamate che disegnano (drawElements e simili) non fanno niente, tutto il
// resto passa davvero: così si misura solo il nostro codice e quello di three. La simulazione, che nel gioco vero sta in un altro filo, è tolta dal conto.
// Il tempo è quello che il processore ha speso davvero per la pagina (orologio del filo, dal registro di Chrome), non quello del muro: gli altri programmi non contano.
// Ogni scena si ripete e di ogni fotogramma si tiene il tempo migliore: i disturbi spariscono, il lavoro vero resta.
import { build, createServer, preview } from 'vite'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { join, resolve } from 'node:path'; import { loadavg } from 'node:os';
const { chromium } = createRequire(import.meta.url)('playwright');
const opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? (process.argv.includes(`--${n}`) ? '1' : d);
const SCENE = {
  borgo: 'copione=corsa&seme=9&livello=20&via=via_lama',
  caccia: 'copione=caccia&luogo=52,-120&livello=20&seme=9&via=via_lama',
  piazza: 'folla=piazza&seme=9&livello=20&via=via_lama', ondata: 'folla=piazza&ondate=1&seme=9&livello=20&via=via_lama', ressa: 'folla=caccia&pos=35,-101&luogo=35,-101&fx=35&fz=-110&dir=3.14&livello=20&seme=9&via=via_lama', // la folla: 125 giocatori attorno; ondata: ogni quattro secondi trenta se ne vanno e trenta arrivano
  duello: 'copione=duello&luogo=52,-120&livello=20&seme=9&via=via_lama',
};
const radici = [opz('contro', ''), opz('radice', fileURLToPath(new URL('..', import.meta.url)))].filter(Boolean).map((r) => resolve(r)), client = (r) => join(r, 'apps/client'), nomeDi = (r) => (radici.length < 2 ? undefined : r === radici[0] ? 'prima' : 'dopo'), secondi = +opz('secondi', 10), giri = +opz('giri', 3);
const scene = opz('scene', 'borgo,caccia,duello').split(','), qualita = opz('qualita', 'bassa,media,alta').split(','), cpu = opz('cpu', '1,4').split(',').map(Number);
const isolati = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }; // orologio preciso al centesimo di millisecondo
const cache = `/tmp/vite-fluidita-${process.pid}`, risultati = [];
const q = (v, p) => { const o = [...v].sort((a, b) => a - b); return o.length ? o[Math.min(o.length - 1, Math.floor(o.length * p))] : 0; }, cifra = (v, n = 2) => Number(v.toFixed(n)), MB = (b) => cifra(b / 1048576);

/** gira nella pagina prima del gioco: caso sempre uguale e contatori sulla scheda video */
function preparaPagina(spento) {
  let s = 12345; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const G = WebGL2RenderingContext.prototype, F = (window.FLUIDITA = { spento, disegni: 0, byte: 0, programmi: 0, compilati: [], quadro: -1 });
  for (const k of ['drawElements', 'drawArrays', 'drawRangeElements', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'blitFramebuffer']) { const vera = G[k]; G[k] = function (...a) { F.disegni++; if (!F.spento) return vera.apply(this, a); }; }
  const peso = (a) => (typeof a === 'number' ? 0 : a?.byteLength ?? 0);
  const sub = G.bufferSubData; G.bufferSubData = function (t, o, d, da, n) { F.byte += n ? n * (d.BYTES_PER_ELEMENT ?? 1) : peso(d); return n === undefined ? sub.call(this, t, o, d) : sub.call(this, t, o, d, da, n); };
  const dati = G.bufferData; G.bufferData = function (...a) { F.byte += peso(a[1]); return dati.apply(this, a); };
  const lega = G.linkProgram; G.linkProgram = function (p) { F.programmi++; return lega.call(this, p); };
}
/** gira nella pagina a gioco pronto: cronometri sulle parti */
function preparaCronometri() {
  const F = window.FLUIDITA, V = window.VAELORA, P = V.partita, segna = (o, k, nome) => { if (!o?.[k]) return; const f = o[k]; o[k] = function (...a) { performance.mark('<' + nome); try { return f.apply(this, a); } finally { performance.mark('>' + nome); } }; };
  for (const k of ['passo', 'ritira', 'comando']) segna(P?.filo?.sim, k, 'simulazione'); segna(V.folla, 'aggiorna', 'simulazione');
  segna(V.mondo, 'aggiorna', 'mondo'); segna(V.paesani, 'aggiorna', 'abitanti'); segna(V.eroe, 'aggiorna', 'eroe'); segna(V.effetti, 'aggiorna', 'effetti'); segna(P?.regista, 'aggiorna', 'nemici'); segna(P?.interfaccia, 'aggiorna', 'interfaccia'); segna(V.motore, 'disegna', 'preparazione del disegno');
  F.gl = V.motore.renderer.getContext(); F.gl.finish(); F.noti = new Set(V.motore.renderer.info.programs.map((p) => p.cacheKey));
}
/** manda avanti il gioco: disegni, byte spediti e programmi nuovi di ogni fotogramma */
async function gioca(n) {
  const F = window.FLUIDITA, info = window.VAELORA.motore.renderer.info, disegni = [], byte = [], triangoli = [], respiro = new MessageChannel();
  for (let i = 0; i < n; i++) {
    F.quadro++; F.disegni = F.byte = 0; const legati = F.programmi; performance.mark('<tutto'); window.PASSO(1 / 60); performance.mark('>tutto'); performance.clearMarks(); disegni.push(info.render.calls); triangoli.push(info.render.triangles); byte.push(F.byte);
    if (F.programmi !== legati) for (const p of info.programs) if (!F.noti.has(p.cacheKey)) { F.noti.add(p.cacheKey); F.compilati.push({ quadro: F.quadro, tipo: p.name || p.type }); }
    F.gl.finish(); await new Promise((r) => { respiro.port1.onmessage = r; respiro.port2.postMessage(0); });
  }
  return { disegni, triangoli, byte, compilati: F.compilati, programmi: info.programs.length, geometrie: info.memory.geometries, texture: info.memory.textures };
}
async function apri(b, base, domanda) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERRORE', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('errore', m.text().slice(0, 300)));
  await p.addInitScript(preparaPagina, true); await p.goto(`${base}/?${domanda}&manuale=1`); await p.waitForFunction('window.PRONTO', null, { timeout: 300000 }); await p.waitForTimeout(1500); await p.evaluate(preparaCronometri); return { c, p, cdp: await c.newCDPSession(p) };
}
/** dal profilo di Chrome: tempo proprio di ogni funzione, in millisecondi per fotogramma */
function classifica(profilo, n) {
  const per = new Map(), nodo = new Map(profilo.nodes.map((x) => [x.id, x])); profilo.samples.forEach((id, i) => { const { functionName: f, url, lineNumber: r } = nodo.get(id).callFrame, k = `${f || '(senza nome)'} ${url.split('/').pop().split('?')[0]}:${r + 1}`; per.set(k, (per.get(k) ?? 0) + (profilo.timeDeltas[i] ?? 0)); });
  return [...per].filter(([k]) => !/^\((idle|program|root)\)|^finish /.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 45).map(([k, v]) => `${(v / 1000 / n).toFixed(3)} ms  ${k}`);
}
/** millisecondi di processore di ogni fotogramma, simulazione esclusa, e delle sue parti: dai segni lasciati nel registro */
async function cronometra(b, p, n) {
  await b.startTracing(p, { categories: ['-*', 'blink.user_timing'] }); const r = await p.evaluate(gioca, n), ms = [], parti = []; let ora = null; const aperti = {};
  for (const { name: k, tts } of JSON.parse((await b.stopTracing()).toString()).traceEvents.filter((e) => /^[<>]/.test(e.name) && e.tts).sort((a, z) => a.tts - z.tts)) { const nome = k.slice(1); if (k[0] === '<') { aperti[nome] = tts; if (nome === 'tutto') ora = {}; } else if (ora) { ora[nome] = (ora[nome] ?? 0) + (tts - aperti[nome]) / 1000; if (nome === 'tutto') { const { tutto, simulazione = 0, ...altre } = ora; ms.push(tutto - simulazione); parti.push(altre); } } }
  return { ...r, ms, parti };
}
async function misuraFotogrammi(b, basi) {
  const cartella = opz('profilo', ''), n = Math.round(secondi * 60); if (cartella) mkdirSync(cartella, { recursive: true });
  for (const s of scene) for (const ql of qualita) for (const lento of cpu) {
    const tutte = basi.map(() => []);
    for (let g = 0; g < giri; g++) for (const [i, { base, nome }] of basi.entries()) {
      const { c, p, cdp } = await apri(b, base, `${SCENE[s]}&qualita=${ql}`); if (lento > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: lento });
      const profila = cartella && g === 0; if (profila) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
      const r = await cronometra(b, p, n); if (profila) { const { profile } = await cdp.send('Profiler.stop'), dove = join(cartella, [s, ql, lento + 'x', nome].filter(Boolean).join('-')); writeFileSync(dove + '.cpuprofile', JSON.stringify(profile)); writeFileSync(dove + '.txt', classifica(profile, n).join('\n') + '\n'); }
      tutte[i].push(r); await c.close();
    }
    for (const [i, prove] of tutte.entries()) {
      // il primo secondo scalda il codice e non fa media, ma conta per lo scatto peggiore
      const meglio = (f) => prove[0].ms.map((_, k) => Math.min(...prove.map((x) => f(x, k) ?? Infinity))), tutti = meglio((x, k) => x.ms[k]), ms = tutti.slice(60), parti = {}; for (const k of new Set(prove[0].parti.flatMap((x) => Object.keys(x)))) { const v = meglio((x, j) => x.parti[j]?.[k] ?? 0).slice(60); parti[k] = cifra(v.reduce((a, z) => a + z, 0) / v.length); }
      const comp = prove[0].compilati, r = { quale: basi[i].nome, scena: s, qualita: ql, cpu: lento, mediana: cifra(q(ms, 0.5)), p95: cifra(q(ms, 0.95)), massimo: cifra(Math.max(...tutti)), peggiori: tutti.map((v, k) => [v, k]).sort((a, z) => z[0] - a[0]).slice(0, 4).map(([v, k]) => `${cifra(v, 1)}@${k}`), parti, disegni: q(prove[0].disegni, 0.5), disegniMassimo: Math.max(...prove[0].disegni), triangoli: q(prove[0].triangoli, 0.5), triangoliMassimo: Math.max(...prove[0].triangoli), triangoliA: [0.9, 0.95, 0.99].map((v) => q(prove[0].triangoli, v)), quandoMassimo: prove[0].triangoli.indexOf(Math.max(...prove[0].triangoli)), kbPerFotogramma: cifra(q(prove[0].byte, 0.5) / 1024, 0), programmi: prove[0].programmi, compilatiGiocando: comp.length, compilati: comp.map((x) => `${x.tipo}@${x.quadro}`), carico: cifra(loadavg()[0], 1) };
      risultati.push(r); console.log(JSON.stringify(r));
    }
  }
}
async function misuraMemoria(b, basi) {
  const durata = +opz('memoria', 120) || 120;
  for (const s of scene) for (const ql of qualita) for (const { base, nome } of basi) {
    const { c, p, cdp } = await apri(b, base, `${SCENE[s]}&qualita=${ql}`); await cdp.send('HeapProfiler.enable'); await p.evaluate(gioca, 300); // prima si scalda
    const pesa = async () => { await p.evaluate(() => { if (window.SUONI_VIDEO) window.SUONI_VIDEO.length = 0; }); /* il registro dei suoni c'è solo nelle prove a passi fissi (audio/annota.ts): non è memoria del gioco */ await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
    // quanto si crea per fotogramma, e chi lo crea
    const n = 600; await cdp.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); await p.evaluate(gioca, n); const { profile } = await cdp.send('HeapProfiler.stopSampling');
    const per = new Map(); let tot = 0; (function gira(x) { const f = x.callFrame, k = `${f.functionName || '(senza nome)'} ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber + 1}`; per.set(k, (per.get(k) ?? 0) + x.selfSize); tot += x.selfSize; x.children.forEach(gira); })(profile.head);
    const chi = [...per].sort((a, z) => z[1] - a[1]).slice(0, 14).map(([k, v]) => `${(v / n / 1024).toFixed(1)} KB ${k}`);
    // pause: dal registro di Chrome
    await b.startTracing(p, { categories: ['-*', 'devtools.timeline', 'v8'] }); await p.evaluate(gioca, n); const traccia = JSON.parse((await b.stopTracing()).toString()).traceEvents, pause = traccia.filter((e) => /^(MinorGC|MajorGC)$/.test(e.name) && e.ph === 'X').map((e) => e.dur / 1000);
    const prima = await pesa(), r0 = await p.evaluate(gioca, 1), resta = Math.max(0, Math.round(durata * 60)); for (let i = 0; i < resta; i += 600) await p.evaluate(gioca, Math.min(600, resta - i)); const dopo = await pesa(), r1 = await p.evaluate(gioca, 1);
    const r = { quale: nome, scena: s, qualita: ql, kbPerFotogramma: cifra(tot / n / 1024, 1), pause: pause.length, pausaMassima: cifra(Math.max(0, ...pause)), pauseMsAlSecondo: cifra(pause.reduce((a, z) => a + z, 0) / (n / 60)), memoriaMB: [MB(prima), MB(dopo)], geometrie: [r0.geometrie, r1.geometrie], texture: [r0.texture, r1.texture], programmi: [r0.programmi, r1.programmi], chi };
    risultati.push(r); console.log(JSON.stringify(r, null, 1)); await c.close();
  }
}
/** tutto quello che scende dalla rete, visto dal browser; compresso come farebbe il server */
async function misuraAvvio(b, radice) {
  const dist = `/tmp/fluidita-dist-${process.pid}`; await build({ root: client(radice), logLevel: 'error', build: { outDir: dist, emptyOutDir: true } }); const s = await preview({ root: client(radice), build: { outDir: dist }, preview: { port: 5900 + (process.pid % 90), headers: isolati }, logLevel: 'error' }), base = `http://localhost:${s.config.preview.port}`;
  try {
    for (const ql of qualita) {
      const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage(), file = new Map(), cdp = await c.newCDPSession(p); p.on('response', async (r) => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && !file.has(u.pathname)) file.set(u.pathname, 0); }); await p.addInitScript(preparaPagina, false); await cdp.send('Performance.enable'); await cdp.send('Profiler.enable'); await cdp.send('Profiler.start');
      const t = Date.now(); await p.goto(`${base}/?${SCENE.borgo}&qualita=${ql}&manuale=1`); await p.waitForFunction('window.PRONTO', null, { timeout: 300000 }); const tempo = Date.now() - t, { profile } = await cdp.send('Profiler.stop'), m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])), programmi = await p.evaluate('FLUIDITA.programmi');
      const tipi = {}; let peso = 0; for (const k of file.keys()) { let f = join(dist, k === '/' ? 'index.html' : decodeURIComponent(k)), n; try { n = /\.(js|css|html|json|wasm|svg|glb)$/.test(f) ? gzipSync(readFileSync(f)).length : statSync(f).size; } catch { continue; } const e = f.split('.').pop(); tipi[e] = (tipi[e] ?? 0) + n; peso += n; }
      const r = { quale: nomeDi(radice), qualita: ql, avvioSecondi: cifra(tempo / 1000, 1), codiceSecondi: cifra(m.ScriptDuration, 1), richieste: file.size, pesoMB: MB(peso), tipi: Object.fromEntries(Object.entries(tipi).map(([k, v]) => [k, MB(v)])), programmi, chi: classifica(profile, 1).slice(0, 16) }; risultati.push(r); console.log(JSON.stringify(r, null, 1)); await c.close();
    }
  } finally { await s.close?.(); s.httpServer?.close(); rmSync(dist, { recursive: true, force: true }); }
}
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
try {
  if (opz('avvio', '')) for (const r of radici) await misuraAvvio(b, r);
  else {
    const servizi = []; for (const [i, r] of radici.entries()) { const s = await createServer({ root: client(r), server: { port: 5200 + (process.pid % 700) + i, hmr: false, watch: null, headers: isolati }, logLevel: 'error', cacheDir: cache + i }); await s.listen(); servizi.push({ s, base: `http://localhost:${s.config.server.port}`, nome: nomeDi(r) }); }
    try { await (opz('memoria', '') ? misuraMemoria : misuraFotogrammi)(b, servizi); } finally { for (const [i, { s }] of servizi.entries()) { await s.close(); rmSync(cache + i, { recursive: true, force: true }); } }
  }
} finally { await b.close(); }
if (opz('json', '')) writeFileSync(opz('json', ''), JSON.stringify(risultati, null, 1));
