// Banco di prova dell'audio: node tools/b/prova-audio.mjs <cartella di uscita>. Rende brani e scene fuori tempo reale, controlla picchi e errori, prova anche l'audio dal vivo.
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { mkdirSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const uscita = process.argv[2] ?? '/tmp/audio'; mkdirSync(uscita, { recursive: true });
const wav = (pcm) => { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]); };
const server = await createServer({ root: fileURLToPath(new URL('../../apps/client', import.meta.url)), server: { port: 5184, strictPort: true, hmr: false, watch: null }, logLevel: 'error', cacheDir: '/tmp/vite-audio-b' }); await server.listen();
const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] }); let male = 0; const controlla = (ok, t) => { console.log(ok ? '  bene ' : '  MALE ', t); if (!ok) male++; };
try {
  const p = await b.newPage(), errori = []; p.on('pageerror', (e) => errori.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && errori.push(m.text()));
  await p.goto('http://localhost:5184/prove-b/audio.html'); await p.waitForFunction('window.PRONTO');
  await p.evaluate(() => { const a = window.audio; a.suona('colpo'); a.ambiente('borgo'); a.evento({ t: 'livello', chi: 1, livello: 2 }); a.evento({ t: 'colpo', da: 1, a: 2, danno: 3, critico: true, tipo: 'normale', vita: 0.4 }); });
  await p.waitForTimeout(400); controlla(errori.length === 0 && (await p.evaluate(() => window.audio.misure().voci)) === 0, 'muto e senza errori prima di sbloccare ' + errori.join(' | '));
  for (const [nome, cosa] of [['tema-borgo', ['brano', 'borgo', 46]], ['valle', ['brano', 'valle', 30]], ['combattimento', ['brano', 'valle', 26, { melodia: 0, ritmo: 1, pericolo: 1 }]], ['caduta-pietra', ['caduta']], ['mischia', ['mischia', 12]]]) {
    const t0 = Date.now(), pcm = Buffer.from(await p.evaluate(([f, ...a]) => window[f](...a), cosa), 'base64'), s = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2); let m = 0, e = 0; for (const x of s) { m = Math.max(m, Math.abs(x)); e += x * x; }
    writeFileSync(`${uscita}/${nome}.wav`, wav(pcm)); const db = 20 * Math.log10(Math.sqrt(e / s.length) / 32768), oltre = await p.evaluate('window.OLTRE');
    controlla(m < 32500 && db > -40 && oltre < 0.05, `${nome}: picco ${(m / 32768).toFixed(2)}, livello medio ${db.toFixed(1)} dB, tetto in azione ${(oltre * 100).toFixed(2)}% del tempo, reso in ${Date.now() - t0} ms`);
    if (process.argv.includes('--mp3')) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${uscita}/${nome}.wav`, '-b:a', '160k', `${uscita}/${nome}.mp3`]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${uscita}/${nome}.wav`, '-lavfi', 'showspectrumpic=s=1200x420:legend=1:scale=log:fscale=log:color=intensity', `${uscita}/${nome}.png`]);
  }
  // chi guarda verso +Z ha la propria destra verso -X
  const destra = await p.evaluate(() => window.lato(-8)), sinistra = await p.evaluate(() => window.lato(8)); controlla(destra > 3 && sinistra < -3, `posizione: a destra ${destra.toFixed(1)} dB, a sinistra ${sinistra.toFixed(1)} dB`);
  // dal vivo: primo tocco vero, poi 6 secondi di partita finta
  await p.click('text=borgo'); const cottura = await p.evaluate(async () => { const t = performance.now(); await window.audio.pronto; return performance.now() - t; });
  const vivo = await p.evaluate(async () => {
    const a = window.audio, d = { x: 6, y: 0, z: 4 }; const st = { aurei: 5, vita: 100, vitaMax: 100 }; a.evento({ t: 'benvenuto', io: 1, ora: 0, mappa: 'valle_lumeria', seme: 1, stato: st });
    const sch = (id, tipo, modello, x) => a.evento({ t: 'appare', e: { id, tipo, modello, nome: '', livello: 5, x, z: 4, dir: 0, vita: 10, vitaMax: 10 } }); sch(1, 'giocatore', 'guerriero', 0); sch(2, 'mostro', 'lupo_grigio', 5); sch(3, 'pietra', 'branco', 8); a.punto('fabbro_martello', d);
    for (let i = 0; i < 30; i++) { a.evento({ t: 'mossa', chi: 1, mossa: i % 3 ? 'base1' : 'ruota_tempesta', dir: 0, durata: 0.5, impatti: [0.2] }); a.evento({ t: 'colpo', da: 1, a: i % 2 ? 2 : 3, danno: 5, critico: i % 5 === 0, tipo: 'normale', vita: 0.5 }); a.evento({ t: 'colpo', da: 2, a: 1, danno: 5, critico: false, tipo: 'normale', vita: 0.5 }); await new Promise((r) => setTimeout(r, 150)); }
    a.evento({ t: 'caduto', chi: 2 }); a.evento({ t: 'livello', chi: 1, livello: 2 }); a.evento({ t: 'esito', op: 'x', ok: true, dati: { riuscito: true, gradoPrima: 8, gradoDopo: 9 } }); a.evento({ t: 'stato', stato: { aurei: 90 } }); for (const f of ['annuncio', 'cade', 'impatto', 'ondata', 'rotta']) a.evento({ t: 'pietra', fase: f, id: 3, x: 8, z: 4, livello: 5 });
    await new Promise((r) => setTimeout(r, 1500)); return a.misure();
  });
  controlla(vivo.voci > 0 && vivo.note > 0 && errori.length === 0, `dal vivo: ${JSON.stringify(vivo)}, cottura ${Math.round(cottura)} ms ${errori.join(' | ')}`);
} finally { await b.close(); await server.close(); }
process.exit(male ? 1 : 0);
