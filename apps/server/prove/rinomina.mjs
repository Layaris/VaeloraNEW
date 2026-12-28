// Prova vera del cambio del nome e della cancellazione (docs/29, 183 e 184): wrangler dev in locale, prima come sono i dati (spenti), poi con le stesse memorie e le regole accese.
//   node apps/server/prove/rinomina.mjs      Non tocca nessun account Cloudflare.
import { spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';

const PORTA = 8817, BASE = `http://127.0.0.1:${PORTA}`, qui = fileURLToPath(new URL('..', import.meta.url)), stato = mkdtempSync(path.join(tmpdir(), 'rinomina-'));
const attesa = (ms) => new Promise((s) => setTimeout(s, ms)); let sbagliate = 0, w, log = '';
const prova = (nome, ok, nota = '') => { if (!ok) sbagliate++; console.log(`${ok ? 'sì ' : 'NO '} ${nome}${nota ? '  (' + nota + ')' : ''}`); };
const finche = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(50)) { const r = await f(); if (r) return r; } return null; };
/** il server di oggi, oppure con le due regole accese e tre secondi per ripensarci: cambia solo la copia costruita qui, mai i dati */
const costruisci = (acceso) => build({ entryPoints: [qui + 'src/index.ts'], outfile: stato + '/codice/server.mjs', bundle: true, format: 'esm', target: 'es2022', external: ['cloudflare:workers'], logLevel: 'error', plugins: acceso ? [{ name: 'acceso', setup(b) { b.onLoad({ filter: /dati\/regole\.json$/ }, (q) => { const r = JSON.parse(readFileSync(q.path, 'utf8')); r.cambioNome.approvato = r.cancellazione.approvato = true; r.cancellazione.giorni = 3 / 86400; return { contents: JSON.stringify(r), loader: 'json' }; }); } }] : [] });
async function accendi() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CF_|CLOUDFLARE_)/.test(k)));
  w = spawn(process.execPath, [fileURLToPath(new URL('../../../node_modules/wrangler/bin/wrangler.js', import.meta.url)), 'dev', stato + '/codice/server.mjs', '--no-bundle', '--config', qui + 'wrangler.jsonc', '--local', '--port', String(PORTA), '--inspector-port', '9294', '--var', 'PROVA:1', '--var', 'CANALI:2', '--persist-to', stato + '/dati'], { env: { ...env, WRANGLER_SEND_METRICS: 'false', X_LOCAL_OBSERVABILITY: 'false', CI: '1' }, detached: true });
  w.stdout.on('data', (d) => (log += d)); w.stderr.on('data', (d) => (log += d));
  if (!(await finche(() => fetch(BASE + '/stato/valle_lumeria').then((r) => r.ok, () => false), 40000))) { console.log(log); throw new Error('wrangler dev non parte'); }
}
/** `botto`: ucciso di colpo, come un guasto */
const spegni = async (botto = false) => { if (!w) return; const f = new Promise((s) => w.on('exit', s)); try { process.kill(-w.pid, botto ? 'SIGKILL' : 'SIGINT'); } catch { return; } await Promise.race([f, attesa(5000)]); try { process.kill(-w.pid, 'SIGKILL'); } catch { /* già spento */ } w = null; await attesa(500); };
const chiama = async (che, corpo = {}, gettone) => { const r = await fetch(`${BASE}/accesso/${che}`, { method: 'POST', body: JSON.stringify(corpo), headers: { Origin: 'http://localhost:5173', ...(gettone && { Authorization: 'Bearer ' + gettone }) } }); return { stato: r.status, cors: r.headers.get('Access-Control-Allow-Origin'), ...(await r.json()) }; };
const d = (n) => ({ id: n.padEnd(16, '0'), nome: n });
function cliente(nome, gettone, zona = '/zona/valle_lumeria/1', classe = 'guerriero') {
  const c = { nome, io: 0, stato: null, viste: new Map(), esiti: [], chat: [], legame: [], note: [] };
  c.filo = creaTrasportoRete(`ws://127.0.0.1:${PORTA}${zona}`, { gettone, stato: (s, m) => c.legame.push(m ? s + ':' + m : s) });
  c.filo.allaRicezione((e) => { if (e.t === 'benvenuto') { c.io = e.io; c.stato = e.stato; c.viste.clear(); } else if (e.t === 'stato') Object.assign(c.stato, e.stato); else if (e.t === 'amici') { if (e.amici) c.amici = e.amici; if (e.invito) c.invito = e.invito; } else if (e.t === 'appare') c.viste.set(e.e.id, e.e); else if (e.t === 'sparisce') c.viste.delete(e.id); else if (e.t === 'esito') c.esiti.push(e); else if (e.t === 'chat') c.chat.push(e); else if (e.t === 'annuncio') c.note.push(e.chiave); });
  c.filo.invia({ t: 'entra', nome, classe, corpo: 'f', regno: 'solenne' }); return c;
}
try {
  await costruisci(false); await accendi(); const email = 'aria@posta.it', c0 = await chiama('codice', { email }), s0 = await chiama('entra', { email, codice: c0.prova, dispositivo: d('telefono') }), g = s0.gettone, gb = (await chiama('ospite', { dispositivo: d('altro') })).gettone;
  let a = cliente('Aria', g), b = cliente('Boro', gb); await finche(() => a.stato && b.stato); const aurei = a.stato.aurei, borsa = JSON.stringify(a.stato.borsa);
  prova('spento: rinomina, cancella e tieni non ci sono', (await Promise.all([chiama('rinomina', { nome: 'Aria', nuovo: 'Alba' }, g), chiama('cancella', { nome: 'Aria', email, codice: '000000' }, g), chiama('tieni', { nome: 'Aria' }, g)])).every((r) => r.stato === 404 && r.motivo === 'niente_qui')); { const v = await finche(async () => { const q = await chiama('conto', {}, g); return q.personaggi?.[0] && q; }, 75000); /* il primo salvataggio arriva dopo un po' */ prova('spento: il conto non ne parla', !('cambioNome' in v) && !('cancellazione' in v) && !('rinominaFino' in v.personaggi[0])); }
  a.filo.invia({ t: 'amico', azione: 'chiedi', nome: 'Boro' }); await finche(() => b.invito); b.filo.invia({ t: 'amico', azione: 'accetta', chi: b.invito?.da }); const amici = (x) => (x.amici ?? []).map((q) => q.nome).join(); prova('i due sono amici', !!(await finche(() => amici(b) === 'Aria')), JSON.stringify([amici(a), amici(b), b.invito]));
  await attesa(1500); await spegni(); await costruisci(true); await accendi();

  a = cliente('Aria', g); b = cliente('Boro', gb); await finche(() => a.stato && b.stato); prova('acceso, stessi conti di prima: mentre gioca no', (await chiama('rinomina', { nome: 'Aria', nuovo: 'Alba' }, g)).motivo === 'in_gioco'); a.filo.chiudi(); const libero = await finche(async () => { const v = await chiama('conto', {}, g); return v.personaggi?.[0]?.rinominaFino > Date.now() && v; }, 45000); prova('uscito, il conto dice fino a quando può', !!libero, JSON.stringify(libero?.cambioNome));
  prova('i nomi offensivi, riservati o presi non passano', (await Promise.all(['Cazzone', 'Moderatore', 'Boro'].map((nuovo) => chiama('rinomina', { nome: 'Aria', nuovo }, g)))).map((r) => r.motivo).join() === 'nome_vietato,nome_riservato,nome_preso');
  const f = await chiama('rinomina', { nome: 'Aria', nuovo: 'Alba' }, g); prova('cambia nome', f.stato === 200 && f.nome === 'Alba', JSON.stringify(f)); prova('l’amico che gioca lo vede subito', !!(await finche(() => amici(b) === 'Alba')), amici(b)); prova('una volta sola', (await chiama('rinomina', { nome: 'Alba', nuovo: 'Alma' }, g)).motivo === 'nome_gia_cambiato');
  a = cliente('Alba', g); prova('entra col nome nuovo e le stesse cose', !!(await finche(() => a.stato)) && a.stato.aurei === aurei && JSON.stringify(a.stato.borsa) === borsa); const l = cliente('Aria', gb); prova('il nome vecchio è riservato', !!(await finche(() => l.legame.at(-1) === 'chiuso:nome_preso')), l.legame.join()); a.filo.chiudi(); b = cliente('Boro', gb); await finche(() => b.stato);

  const codice = async () => { let q; await finche(async () => (q = await chiama('codice', { email, scopo: 'cancellare' }, g)).prova, 90000); return q.prova; }, k = await codice(); let x; await finche(async () => (x = await chiama('cancella', { nome: 'Alba', email, codice: k }, g)).ok, 45000); prova('chiede la cancellazione', x.ok && x.scade > Date.now() - 500, JSON.stringify(x)); prova('e ci ripensa', (await chiama('tieni', { nome: 'Alba' }, g)).ok === true); await attesa(3500); prova('passati i giorni è ancora lì, e resta tra gli amici', (await chiama('conto', {}, g)).personaggi.length === 1 && amici(b) === 'Alba');
  const k2 = await codice(); x = await chiama('cancella', { nome: 'Alba', email, codice: k2 }, g); prova('la richiede', x.ok === true, JSON.stringify(x)); prova('allo scadere la sveglia vera lo toglie dagli amici, senza che il padrone torni', !!(await finche(() => amici(b) === '', 15000)), amici(b)); prova('e il conto è vuoto', (await chiama('conto', {}, g)).personaggi.length === 0);
} catch (e) { sbagliate++; console.log('PROVA INTERROTTA', e, log.slice(-1500)); }
finally { await spegni(); rmSync(stato, { recursive: true, force: true }); }
console.log(sbagliate ? `\n${sbagliate} prove NON passate` : '\ntutte le prove passate'); process.exit(sbagliate ? 1 : 0);
