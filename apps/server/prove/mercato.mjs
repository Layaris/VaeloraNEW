// Prova vera delle bancarelle e del mercato (docs/13.2): accende wrangler dev in locale e gioca da fuori con due persone su due canali.
//   node apps/server/prove/mercato.mjs      Non tocca nessun account Cloudflare.
// Si gioca nel Borgo con le regole vere (bancarella dal livello 1, negli spiazzi); qui, e solo qui, si parte con 5.000 Aurei.
import { spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';

const PORTA = 8795, BASE = `http://127.0.0.1:${PORTA}`, qui = fileURLToPath(new URL('..', import.meta.url)), stato = mkdtempSync(path.join(tmpdir(), 'mercato-'));
const attesa = (ms) => new Promise((s) => setTimeout(s, ms)); let sbagliate = 0, w, log = '';
const prova = (nome, ok, nota = '') => { if (!ok) sbagliate++; console.log(`${ok ? 'sì ' : 'NO '} ${nome}${nota ? '  (' + nota + ')' : ''}`); };
const finche = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(50)) { const r = await f(); if (r) return r; } return null; };
const cambia = (che, da, a) => { if (!che.includes(da)) throw new Error('non trovo ' + da); return che.replace(da, a); }, finta = { name: 'aurei', setup(b) {
  b.onLoad({ filter: /giocatore[\\/]index\.ts$/ }, (f) => ({ contents: cambia(readFileSync(f.path, 'utf8'), 'puntiAbilita: 0, aurei: 0,', 'puntiAbilita: 0, aurei: 5000,'), loader: 'ts' }));
} };
await build({ plugins: [finta], entryPoints: [qui + 'src/index.ts'], outfile: stato + '/codice/server.mjs', bundle: true, format: 'esm', target: 'es2022', external: ['cloudflare:workers'], logLevel: 'error' });
async function accendi() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CF_|CLOUDFLARE_)/.test(k)));
  w = spawn(process.execPath, [fileURLToPath(new URL('../../../node_modules/wrangler/bin/wrangler.js', import.meta.url)), 'dev', stato + '/codice/server.mjs', '--no-bundle', '--config', qui + 'wrangler.jsonc', '--local', '--port', String(PORTA), '--inspector-port', '9295', '--var', 'PROVA:1', '--var', 'CANALI:2', '--persist-to', stato + '/dati'], { env: { ...env, WRANGLER_SEND_METRICS: 'false', /* wrangler non esce da questo computer */ CLOUDFLARE_CF_FETCH_ENABLED: 'false', X_LOCAL_OBSERVABILITY: 'false', CI: '1' }, detached: true });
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
  c.filo.allaRicezione((e) => { if (e.t === 'benvenuto') { c.io = e.io; c.stato = e.stato; c.viste.clear(); } else if (e.t === 'foto') { for (const r of e.righe) if (r.id === c.io) c.qui = { x: r.x, z: r.z }; } else if (e.t === 'stato') Object.assign(c.stato, e.stato); else if (e.t === 'appare') c.viste.set(e.e.id, e.e); else if (e.t === 'sparisce') c.viste.delete(e.id); else if (e.t === 'esito') c.esiti.push(e); else if (e.t === 'chat') c.chat.push(e); else if (e.t === 'annuncio') c.note.push(e.chiave); });
  c.filo.invia({ t: 'entra', nome, classe, corpo: 'f', regno: 'solenne' }); return c;
}
const op = async (c, x) => { const o = 'm' + ++giro; c.filo.invia({ op: o, ...x }); return finche(() => c.esiti.find((e) => e.op === o)); }; let giro = 0;
const quanti = (c, uid) => (c.stato?.borsa ?? []).filter((o) => o?.uid === uid).length, cerca = async (c) => (await op(c, { t: 'mercato', azione: 'cerca' }))?.dati?.righe ?? [];
try {
  await accendi();
  const ga = (await chiama('ospite', { dispositivo: d('uno') })).gettone, gb = (await chiama('ospite', { dispositivo: d('due') })).gettone, a = cliente('Aria', ga), b = cliente('Boro', gb, '/zona/valle_lumeria/2', 'ninja'); await finche(() => a.stato && b.stato);
  a.filo.invia({ t: 'togli', posto: 'arma' }); await finche(() => !a.stato.indossato.arma); const arma = a.stato.borsa.find((o) => o && !o.id.startsWith('pozione')), casella = a.stato.borsa.indexOf(arma); prova('Aria ha un’arma in borsa', !!arma, arma?.id);
  const banco = { t: 'bancarella', azione: 'apri', scritta: 'Armi di Aria', banco: 0, colore: 2, merce: [{ casella, quanti: 1, prezzo: 1000 }] }, presto = await op(a, banco); prova('dove si nasce non è uno spiazzo: non si apre', presto?.motivo === 'bancarella.fuori_spiazzo', presto?.motivo);
  { let n = 0; const da = a.viste.get(a.io); a.qui ??= { x: da?.x ?? 0, z: da?.z ?? 6 }; for (const t = Date.now(); a.qui.z < 13 && Date.now() - t < 6000; await attesa(16)) a.filo.invia({ t: 'muovi', n: ++n, dx: 0, dz: 1, x: a.qui.x, z: a.qui.z }); a.filo.invia({ t: 'muovi', n: ++n, dx: 0, dz: 0, x: a.qui.x, z: a.qui.z }); await attesa(400); }
  const ap = await op(a, { t: 'bancarella', azione: 'apri', scritta: 'Armi di Aria', banco: 0, colore: 2, merce: [{ casella, quanti: 1, prezzo: 1000 }] }); prova('nello spiazzo la bancarella si apre, dal livello 1', ap?.ok && a.stato.livello === 1, `${ap?.motivo ?? ''} z ${a.qui.z}`); await finche(() => !quanti(a, arma.uid)); prova('la roba non è più in borsa', !quanti(a, arma.uid) && a.stato.bancarella?.merce.length === 1);
  const righe = await finche(async () => { const l = await cerca(b); return l.length && l; }); prova('dal canale 2 si trova', righe?.[0]?.oggetto.uid === arma.uid && righe[0].di === 'Aria' && righe[0].canale === 1 && righe[0].prezzo === 1000, JSON.stringify(righe)?.slice(0, 200));
  const vuota = await op(b, { t: 'mercato', azione: 'cerca', tipo: 'libro', incisioni: [{ tipo: 'critico %', valore: 1 }] }); prova('i filtri funzionano', vuota?.ok && vuota.dati.righe.length === 0);
  // il padrone esce, poi il server muore di colpo: la bancarella c'è ancora
  a.filo.chiudi(); await attesa(33_000); prova('senza nessuno il canale 1 è spento', (await fetch(BASE + '/stato/valle_lumeria/1').then((r) => r.json())).accesa === false); await spegni(true); b.filo.chiudi(); /* il server è già morto con Boro dentro: qui sotto Boro riapre il gioco, e la finestra di prima non deve riprendersi il posto a metà prova */ await accendi();
  const c = cliente('Boro', gb, '/zona/valle_lumeria/2', 'ninja'); await finche(() => c.stato, 15000); const ancora = await cerca(c); prova('dopo un guasto si trova ancora', ancora[0]?.oggetto.uid === arma.uid);
  const no = await op(c, { t: 'mercato', azione: 'compra', di: 'Aria', uid: arma.uid, prezzo: 999 }); prova('il prezzo dev’essere quello vero', no?.motivo === 'bancarella.prezzo_cambiato', no?.motivo);
  const si = await op(c, { t: 'mercato', azione: 'compra', di: 'Aria', uid: arma.uid, prezzo: 1000 }); await finche(() => quanti(c, arma.uid)); prova('si compra da lontano: 1.020 Aurei e l’arma in borsa', si?.ok && quanti(c, arma.uid) === 1 && c.stato.aurei === 3980, `${si?.motivo ?? ''} Aurei ${c.stato.aurei}`);
  const due = await op(c, { t: 'mercato', azione: 'compra', di: 'Aria', uid: arma.uid, prezzo: 1000 }); prova('una seconda volta no', due?.motivo === 'bancarella.venduto', due?.motivo); prova('il canale 1 è rimasto spento', (await fetch(BASE + '/stato/valle_lumeria/1').then((r) => r.json())).accesa === false);
  await spegni(true); await accendi(); const a2 = cliente('Aria', ga, '/zona/valle_lumeria/1'); await finche(() => a2.stato, 15000); await finche(() => a2.stato.aurei === 5950); prova('Aria trova i suoi 950 Aurei', a2.stato.aurei === 5950 && a2.note.includes('bancarella.mentre_non_ceri') && !quanti(a2, arma.uid), `Aurei ${a2.stato.aurei}`);
  const c2 = cliente('Boro', gb, '/zona/valle_lumeria/2', 'ninja'); await finche(() => c2.stato, 15000); prova('Boro ha ancora la sua arma, una', quanti(c2, arma.uid) === 1 && c2.stato.aurei === 3980, `Aurei ${c2.stato?.aurei}`);
  for (const x of [b, c, a2, c2]) x.filo.chiudi(); const errori = log.split('\n').filter((l) => /error|errore|Uncaught/i.test(l)); prova('nessun errore nel registro del server', !errori.length, errori.slice(0, 3).join(' | ').slice(0, 600));
} catch (e) { sbagliate++; console.log('PROVA INTERROTTA', e, log.slice(-1500)); }
finally { await spegni(); rmSync(stato, { recursive: true, force: true }); }
console.log(sbagliate ? `\n${sbagliate} prove NON passate` : '\ntutte le prove passate'); process.exit(sbagliate ? 1 : 0);
