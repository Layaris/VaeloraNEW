// Giocatori finti in rete: node tools/b/giocatori-finti.mjs ws://127.0.0.1:8791 8 [secondi] [--ritardo=150]
// Con --accendi avvia da solo una copia congelata del server locale sulla porta dell'indirizzo; altrimenti prima: npm run avvio -w @vaelora/server
// --processi=3 divide i finti fra più processi (oltre i 150 un processo solo non sta dietro e la misura sarebbe la sua, non quella del server).
// --leggeri: tutti meno 10 per processo corrono e colpiscono senza leggere i pacchetti: serve a stancare il server e non la macchina che fa finta di essere mille telefoni.
// (quello si ricarica a ogni file salvato e butta fuori tutti).
import { spawn } from 'node:child_process'; import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { creaTrasportoRete } from '../../packages/sim/src/rete.ts';
import { VERSIONE_RETE, creaDecodificatore, scriviComando } from '../../packages/sim/src/codifica/index.ts';
import { creaFinto } from '../../packages/sim/src/prove/finto.ts';
import { METE_VALLE } from '../../packages/sim/src/prove/partita.ts';
const [url = 'ws://127.0.0.1:8791', quanti = 8, secondi = 30] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!/^wss?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/.test(url)) { console.error('Solo contro un server locale: i giocatori finti non si mandano su un server vero.'); process.exit(2); }
const ritardo = +(process.argv.find((a) => a.startsWith('--ritardo='))?.slice(10) ?? 0), indirizzo = new URL(url).pathname.length > 1 ? url : url.replace(/\/$/, '') + '/zona/valle_lumeria';
const opzione = (n, d) => +(process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d), processi = opzione('processi', 1), da = opzione('da', 0), nomeFinto = (i) => 'Finto ' + (i + 1); /* con tre lettere a caso il server ne rifiuterebbe qualcuno: ha il filtro delle parole */
const dopo = (f) => (ritardo ? setTimeout(f, ritardo / 2) : f()), dorme = (ms) => new Promise((r) => setTimeout(r, ms));
let server = null, cartella = '';
async function accendi() {
  const { build } = await import('esbuild'), radice = fileURLToPath(new URL('../../', import.meta.url)); cartella = mkdtempSync(tmpdir() + '/finti-'); let log = '';
  await build({ entryPoints: [radice + 'apps/server/src/index.ts'], outfile: cartella + '/codice/server.mjs', bundle: true, format: 'esm', target: 'es2022', external: ['cloudflare:workers'], logLevel: 'error' });
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CF_|CLOUDFLARE_)/.test(k))), porta = new URL(url).port;
  server = spawn(process.execPath, [radice + 'node_modules/wrangler/bin/wrangler.js', 'dev', cartella + '/codice/server.mjs', '--no-bundle', '--config', radice + 'apps/server/wrangler.jsonc', '--local', '--port', porta, '--inspector-port', String(+porta + 500), '--persist-to', cartella + '/stato', '--var', 'PROVA:1'], { env: { ...env, WRANGLER_SEND_METRICS: 'false', X_LOCAL_OBSERVABILITY: 'false', CI: '1' }, detached: true, stdio: 'pipe' });
  server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 40; i++) { if (await fetch(indirizzo.replace(/^ws/, 'http').replace('/zona/', '/stato/'), { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false)) return; await dorme(500); }
  console.error(log); throw new Error('il server locale non parte');
}
async function spegni() { if (server) { const f = new Promise((r) => server.on('exit', r)); try { process.kill(-server.pid, 'SIGINT'); } catch {} await Promise.race([f, dorme(4000)]); try { process.kill(-server.pid, 'SIGKILL'); } catch {} } if (cartella) rmSync(cartella, { recursive: true, force: true }); }
if (process.argv.includes('--accendi')) try { await accendi(); } catch (e) { console.error(e.message); await spegni(); process.exit(1); }
if (processi > 1) { // solo il capo: accende, divide, somma
  const figli = Array.from({ length: processi }, (_, k) => new Promise((fine) => { const n = Math.floor((+quanti * (k + 1)) / processi) - Math.floor((+quanti * k) / processi), c = spawn(process.execPath, [fileURLToPath(import.meta.url), indirizzo, String(n), String(secondi), '--da=' + Math.floor((+quanti * k) / processi), '--breve', ...(process.argv.includes('--leggeri') ? ['--leggeri'] : []), ...(ritardo ? ['--ritardo=' + ritardo] : [])], { stdio: ['ignore', 'pipe', 'inherit'] }); let o = ''; c.stdout.on('data', (d) => (o += d)); c.on('exit', () => fine(JSON.parse(o.trim().split('\n').at(-1) || '{}'))); }));
  /** processore (secondi) e memoria del motore locale che esegue il server: il più affaticato dei figli di wrangler */
  const macchina = () => { let cpu = 0, mb = 0; if (server) for (const p of readdirSync('/proc').filter((x) => /^\d+$/.test(x))) try { const s = readFileSync(`/proc/${p}/stat`, 'utf8'), c = s.slice(s.lastIndexOf(')') + 2).split(' '); if (+c[2] !== server.pid || !s.includes('(workerd)')) continue; const q = (+c[11] + +c[12]) / 100; if (q > cpu) { cpu = q; mb = (+c[21] * 4096) / 1e6; } } catch { /* finito intanto */ } return { cpu, mb }; };
  const letture = [], leggi = setInterval(async () => { const r = await fetch(indirizzo.replace(/^ws/, 'http').replace('/zona/', '/stato/'), { signal: AbortSignal.timeout(30000) }).then((x) => x.json()).catch(() => null); if (r) letture.push({ t: performance.now(), ...(r.cpu ? { cpu: (r.cpu.user + r.cpu.system) / 1e6, mb: r.mb } : macchina()), ora: r.ora, linee: r.linee, giocatori: r.giocatori, entita: r.entita, carico: r.carico?.volte, tardi: r.carico?.tardi, passi: r.passi, byte: r.rete?.reduce((s, x) => s + x.byteOutS, 0) / (r.rete?.length || 1), sale: r.rete?.reduce((s, x) => s + x.messaggiInS, 0) / (r.rete?.length || 1) }); }, 5000), esiti = await Promise.all(figli); clearInterval(leggi);
  const eco = esiti.flatMap((e) => e.eco ?? []).sort((a, b) => a - b), dentro = esiti.reduce((s, e) => s + (e.dentro ?? 0), 0); console.log(`${dentro} su ${quanti} dentro dopo ${secondi} s, cadute ${esiti.reduce((s, e) => s + (e.cadute ?? 0), 0)}, uccisi ${esiti.reduce((s, e) => s + (e.uccisi ?? 0), 0)}. Andata e ritorno: metà ${eco[eco.length >> 1]} ms, p95 ${eco[Math.floor(eco.length * 0.95)]} ms.`);
  // il tempo del mondo deve correre quanto quello vero: è la misura che non si può sbagliare
  const buone = letture.filter((l) => l.linee === letture.at(-1)?.linee), a = buone[0], b = buone.at(-1); if (a && b && b !== a) { const s = (b.t - a.t) / 1000; console.log(`Con ${b.giocatori} nel mondo, per ${s.toFixed(0)} s: il mondo va al ${(((b.ora - a.ora) / s) * 100).toFixed(0)}% del tempo vero, server ${((b.cpu - a.cpu) / s * 100).toFixed(0)}% di un processore, ${b.mb.toFixed(0)} MB, ${((b.passi.ms - a.passi.ms) / (b.passi.quanti - a.passi.quanti)).toFixed(1)} ms a passo, ritardo del timer ${b.tardi?.toFixed(0)} ms, rallentatore ${b.carico}, dal server (dall'ingresso) ${(b.byte / 1000).toFixed(1)} kB/s a testa, al server ${b.sale.toFixed(1)} messaggi/s a testa.`); }
 await spegni(); process.exit(dentro === +quanti ? 0 : 1);
}
/** corre in tondo attorno a dove nasce e colpisce; legge solo il benvenuto */
function leggero(i) {
  const s = { eco: [], chiuso: 'riprovo', errori: 0, cadute: 0, byte: 0 }, ws = new WebSocket(`${indirizzo}?v=${VERSIONE_RETE}`), leggi = creaDecodificatore(), manda = (c) => ws.readyState === 1 && ws.send(scriviComando(c)); let io = 0, x = 0, z = 0, n = 0, giro = i * 2.4, prima = 0; ws.binaryType = 'arraybuffer';
  ws.onopen = () => manda({ t: 'entra', nome: nomeFinto(da + i), classe: ['guerriero', 'ninja', 'eclissario', 'sciamana'][i % 4], corpo: 'm', regno: 'solenne', gettone: randomBytes(32).toString('hex') });
  ws.onclose = (e) => { s.cadute++; s.chiuso = 'chiuso ' + e.code; }; ws.onmessage = ({ data }) => { if (typeof data === 'string') return; s.byte += data.byteLength; if (io) return; for (const e of leggi(data)) if (e.t === 'benvenuto') { io = e.io; s.chiuso = ''; const g = e.stato; x = g.x ?? 0; z = g.z ?? 0; } else if (e.t === 'appare' && e.e.id === io) { x = e.e.x; z = e.e.z; } };
  return { s, t: { invia() {}, chiudi: () => ws.close() }, f: { io, visti: { uccisi: 0, eventi: 0 }, get stato() { return io ? {} : null; }, passo(ora) { if (ora - prima < 0.35) return; const dt = prima ? ora - prima : 0; prima = ora; x += Math.sin(giro) * 6.2 * dt; z += Math.cos(giro) * 6.2 * dt; giro += 0.35; manda({ t: 'muovi', n: ++n, dx: Math.sin(giro), dz: Math.cos(giro), x, z }); } } };
}
const lista = [], nasce = (i) => {
  if (process.argv.includes('--leggeri') && i >= 10) return leggero(i);
  const s = { eco: [], chiuso: '', errori: 0 }, t = creaTrasportoRete(indirizzo, { gettone: randomBytes(32).toString('hex'), stato: (x, m) => { if (x === 'riprovo') s.cadute = (s.cadute ?? 0) + 1; if (x !== 'collegato') s.chiuso = `${x} ${m ?? ''}`; else s.chiuso = ''; } });
  const f = creaFinto((c) => dopo(() => t.invia(c)), { nome: nomeFinto(da + i), classe: ['guerriero', 'ninja', 'eclissario', 'sciamana'][i % 4], meta: METE_VALLE[i % 3], sopra: 9 });
  t.allaRicezione((e) => dopo(() => { try { if (e.t === 'eco') s.eco.push(performance.now() - e.ms); f.evento(e); } catch (x) { s.errori++; console.error(x); } })); f.entra(); return { f, t, s };
};
const t0 = performance.now(), battito = setInterval(() => { for (const { f } of lista) if (f.stato) f.passo((performance.now() - t0) / 1000); }, 100), eco = setInterval(() => { for (const { t } of lista) t.invia({ t: 'eco', ms: performance.now() }); }, 2000);
// entrano un po' alla volta (--entrata=20 al secondo per processo); si misura solo quando sono tutti dentro da 10 secondi
const ritmo = opzione('entrata', 20); for (let i = 0; i < +quanti; i++) { lista.push(nasce(i)); await dorme(1000 / ritmo); }
await dorme(10_000); for (const { s } of lista) s.eco.length = 0;
await dorme(+secondi * 1000); clearInterval(battito); clearInterval(eco);
const ms = lista.flatMap((x) => x.s.eco).sort((a, b) => a - b), dentro = lista.filter((x) => x.f.stato && !x.s.chiuso);
if (process.argv.includes('--breve')) { console.log(JSON.stringify({ dentro: dentro.length, cadute: lista.reduce((n, x) => n + (x.s.cadute ?? 0), 0), uccisi: lista.reduce((n, x) => n + x.f.visti.uccisi, 0), eco: ms.map((x) => Math.round(x)) })); for (const { t } of lista) t.chiudi(); await dorme(500); process.exit(0); }
console.log(`${dentro.length} su ${lista.length} dentro dopo ${secondi} s. Andata e ritorno: metà ${ms[ms.length >> 1]?.toFixed(1)} ms, p95 ${ms[Math.floor(ms.length * 0.95)]?.toFixed(1)} ms.`);
console.log(lista.map(({ f, s }) => `${f.io}: livello ${f.stato?.livello}, uccisi ${f.visti.uccisi}, eventi ${f.visti.eventi}, cadute ${s.cadute ?? 0}${s.chiuso ? ' ' + s.chiuso : ''}`).join('\n'));
const r = await fetch(indirizzo.replace(/^ws/, 'http').replace('/zona/', '/stato/')).then((x) => (x.ok ? x.json() : null)).catch(() => null); if (r) console.log('zona', JSON.stringify(r));
for (const { t } of lista) t.chiudi(); await dorme(500); await spegni(); process.exit(dentro.length === lista.length && !lista.some((x) => x.s.errori) ? 0 : 1);
