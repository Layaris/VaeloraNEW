// Giocatori finti in rete: node tools/b/giocatori-finti.mjs ws://127.0.0.1:8791 8 [secondi] [--ritardo=150]
// Con --accendi avvia da solo una copia congelata del server locale sulla porta dell'indirizzo; altrimenti prima: npm run avvio -w @vaelora/server
// (quello si ricarica a ogni file salvato e butta fuori tutti).
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { creaTrasportoRete } from '../../packages/sim/src/rete.ts';
import { creaFinto } from '../../packages/sim/src/prove/finto.ts';
import { METE_VALLE } from '../../packages/sim/src/prove/partita.ts';
const [url = 'ws://127.0.0.1:8791', quanti = 8, secondi = 30] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!/^wss?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/.test(url)) { console.error('Solo contro un server locale: i giocatori finti non si mandano su un server vero.'); process.exit(2); }
const ritardo = +(process.argv.find((a) => a.startsWith('--ritardo='))?.slice(10) ?? 0), indirizzo = new URL(url).pathname.length > 1 ? url : url.replace(/\/$/, '') + '/zona/valle_lumeria';
const dopo = (f) => (ritardo ? setTimeout(f, ritardo / 2) : f()), dorme = (ms) => new Promise((r) => setTimeout(r, ms));
let server = null, cartella = '';
async function accendi() {
  const { build } = await import('esbuild'), radice = fileURLToPath(new URL('../../', import.meta.url)); cartella = mkdtempSync(tmpdir() + '/finti-'); let log = '';
  await build({ entryPoints: [radice + 'apps/server/src/index.ts'], outfile: cartella + '/codice/server.mjs', bundle: true, format: 'esm', target: 'es2022', external: ['cloudflare:workers'], logLevel: 'error' });
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CF_|CLOUDFLARE_)/.test(k))), porta = new URL(url).port;
  server = spawn(process.execPath, [radice + 'node_modules/wrangler/bin/wrangler.js', 'dev', cartella + '/codice/server.mjs', '--no-bundle', '--config', radice + 'apps/server/wrangler.jsonc', '--local', '--port', porta, '--inspector-port', String(+porta + 500), '--persist-to', cartella + '/stato', '--var', 'PROVA:1'], { env: { ...env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, detached: true, stdio: 'pipe' });
  server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 40; i++) { if (await fetch(indirizzo.replace(/^ws/, 'http').replace('/zona/', '/stato/'), { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false)) return; await dorme(500); }
  console.error(log); throw new Error('il server locale non parte');
}
async function spegni() { if (server) { const f = new Promise((r) => server.on('exit', r)); try { process.kill(-server.pid, 'SIGINT'); } catch {} await Promise.race([f, dorme(4000)]); try { process.kill(-server.pid, 'SIGKILL'); } catch {} } if (cartella) rmSync(cartella, { recursive: true, force: true }); }
if (process.argv.includes('--accendi')) try { await accendi(); } catch (e) { console.error(e.message); await spegni(); process.exit(1); }
const lista = Array.from({ length: +quanti }, (_, i) => {
  const s = { eco: [], chiuso: '', errori: 0 }, t = creaTrasportoRete(indirizzo, { gettone: randomBytes(32).toString('hex'), stato: (x, m) => { if (x === 'riprovo') s.cadute = (s.cadute ?? 0) + 1; if (x !== 'collegato') s.chiuso = `${x} ${m ?? ''}`; else s.chiuso = ''; } });
  const f = creaFinto((c) => dopo(() => t.invia(c)), { nome: 'Finto ' + String.fromCharCode(65 + ((i / 26) | 0), 97 + (i % 26)), classe: ['guerriero', 'ninja', 'shura', 'sciamana'][i % 4], meta: METE_VALLE[i % 3], sopra: 9 });
  t.allaRicezione((e) => dopo(() => { try { if (e.t === 'eco') s.eco.push(performance.now() - e.ms); f.evento(e); } catch (x) { s.errori++; console.error(x); } })); f.entra(); return { f, t, s };
});
const t0 = performance.now(), battito = setInterval(() => { for (const { f } of lista) if (f.stato) f.passo((performance.now() - t0) / 1000); }, 100), eco = setInterval(() => { for (const { t } of lista) t.invia({ t: 'eco', ms: performance.now() }); }, 2000);
await dorme(+secondi * 1000); clearInterval(battito); clearInterval(eco);
const ms = lista.flatMap((x) => x.s.eco).sort((a, b) => a - b), dentro = lista.filter((x) => x.f.stato && !x.s.chiuso);
console.log(`${dentro.length} su ${lista.length} dentro dopo ${secondi} s. Andata e ritorno: metà ${ms[ms.length >> 1]?.toFixed(1)} ms, p95 ${ms[Math.floor(ms.length * 0.95)]?.toFixed(1)} ms.`);
console.log(lista.map(({ f, s }) => `${f.io}: livello ${f.stato?.livello}, uccisi ${f.visti.uccisi}, eventi ${f.visti.eventi}, cadute ${s.cadute ?? 0}${s.chiuso ? ' ' + s.chiuso : ''}`).join('\n'));
const r = await fetch(indirizzo.replace(/^ws/, 'http').replace('/zona/', '/stato/')).then((x) => (x.ok ? x.json() : null)).catch(() => null); if (r) console.log('zona', JSON.stringify(r));
for (const { t } of lista) t.chiudi(); await dorme(500); await spegni(); process.exit(dentro.length === lista.length && !lista.some((x) => x.s.errori) ? 0 : 1);
