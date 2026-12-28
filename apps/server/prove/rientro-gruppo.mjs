// Prova vera del rientro nel gruppo dopo una caduta di linea, con wrangler dev in locale.
//   node apps/server/prove/rientro-gruppo.mjs
// Non tocca nessun account Cloudflare.
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { randomBytes } from 'node:crypto';
import { build } from 'esbuild';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';
import { scriviComando } from '../../../packages/sim/src/codifica/index.ts';

const PORTA = 8792, qui = fileURLToPath(new URL('..', import.meta.url)), stato = mkdtempSync(path.join(process.argv[2] ?? tmpdir(), 'zona-'));
const attesa = (ms) => new Promise((s) => setTimeout(s, ms)); let sbagliate = 0, w, log = '';
const prova = (nome, ok, nota = '') => { if (!ok) sbagliate++; console.log(`${ok ? 'sì ' : 'NO '} ${nome}${nota ? '  (' + nota + ')' : ''}`); };
const finche = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(50)) { const r = await f(); if (r) return r; } return null; };
const rapporto = async (c = 1) => (await fetch(`http://127.0.0.1:${PORTA}/stato/valle_lumeria/${c}`)).json();

// (Lo stato sta in un'altra cartella: wrangler sorveglia quella del codice.) Il server si impacchetta una volta sola: wrangler dev si ricarica a ogni file salvato e durante la prova butterebbe fuori tutti.
await build({ entryPoints: [qui + 'src/index.ts'], outfile: stato + '/codice/server.mjs', bundle: true, format: 'esm', target: 'es2022', external: ['cloudflare:workers'], logLevel: 'error' });
async function accendi() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CF_|CLOUDFLARE_)/.test(k)));
  w = spawn(process.execPath, [fileURLToPath(new URL('../../../node_modules/wrangler/bin/wrangler.js', import.meta.url)), 'dev', stato + '/codice/server.mjs', '--no-bundle', '--config', qui + 'wrangler.jsonc', '--local', '--port', PORTA, '--inspector-port', '9292', '--var', 'PROVA:1', '--persist-to', stato + '/dati', '--show-interactive-dev-session=false'], { cwd: qui, env: { ...env, WRANGLER_SEND_METRICS: 'false', /* wrangler non esce da questo computer */ CLOUDFLARE_CF_FETCH_ENABLED: 'false', X_LOCAL_OBSERVABILITY: 'false', CI: '1' }, detached: true });
  w.stdout.on('data', (d) => (log += d)); w.stderr.on('data', (d) => (log += d));
  if (!(await finche(async () => { try { await rapporto(); return true; } catch { return false; } }, 40000))) { console.log(log); throw new Error('wrangler dev non parte'); }
}
const spegni = async () => { if (!w) return; const f = new Promise((s) => w.on('exit', s)); try { process.kill(-w.pid, 'SIGINT'); } catch { return; } await Promise.race([f, attesa(5000)]); try { process.kill(-w.pid, 'SIGKILL'); } catch { /* già spento */ } w = null; };

function cliente(nome, gettone, classe = 'guerriero', zona = '/zona') {
  const c = { nome, viste: new Map(), stato: null, io: 0, conta: {}, note: [], legame: [], n: 0, foto: 0, benvenuti: 0, esiti: [] };
  c.filo = creaTrasportoRete(`ws://127.0.0.1:8793${zona}`, { gettone, stato: (s, m) => c.legame.push(m ? s + ':' + m : s) });
  c.filo.allaRicezione((e) => {
    c.conta[e.t] = (c.conta[e.t] ?? 0) + 1;
    if (e.t === 'benvenuto') { c.io = e.io; c.stato = e.stato; c.viste.clear(); c.benvenuti++; }
    else if (e.t === 'appare') c.viste.set(e.e.id, { ...e.e }); else if (e.t === 'sparisce') c.viste.delete(e.id);
    else if (e.t === 'foto') for (const r of e.righe) Object.assign(c.viste.get(r.id) ?? {}, { x: r.x, z: r.z, azione: r.azione });
    else if (e.t === 'stato') Object.assign(c.stato, e.stato); else if (e.t === 'gruppo') { c.gruppi = (c.gruppi ?? 0) + 1; c.gruppo = e.gruppo; if (e.invito) c.invito = e.invito; } else if (e.t === 'esito') c.esiti.push(e); else if (e.t === 'annuncio') c.note.push(e.chiave);
  });
  c.entra = () => c.filo.invia({ t: 'entra', nome, classe, corpo: 'f', regno: 'solenne' });
  c.me = () => c.viste.get(c.io);
  /** come il gioco vero: un 'muovi' a ogni fotogramma, il trasporto ne lascia passare pochi */
  c.corri = async (dx, dz, ms) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(16)) { const m = c.me(); if (m) c.filo.invia({ t: 'muovi', n: ++c.n, dx, dz, x: m.x, z: m.z }); } const m = c.me(); if (m) c.filo.invia({ t: 'muovi', n: ++c.n, dx: 0, dz: 0, x: m.x, z: m.z }); };
  c.entra(); return c;
}

import net from 'node:net';
const cavi = []; const passaggio = net.createServer((q) => { const v = net.connect(PORTA, '127.0.0.1'); q.pipe(v); v.pipe(q); q.on('error', () => v.destroy()); v.on('error', () => q.destroy()); q.on('close', () => v.destroy()); v.on('close', () => q.destroy()); cavi.push(q); }); passaggio.listen(8793, '127.0.0.1');
const gettone = () => randomBytes(32).toString('hex'), membri = (c) => (c.gruppo?.membri ?? []).map((m) => m.nome).sort().join('+');
try {
  await accendi(); const ga = gettone(), gb = gettone();
  const a = cliente('Aria', ga); await finche(() => a.stato); const b = cliente('Bruno', gb, 'ninja'); await finche(() => b.stato && a.viste.has(b.io)); const filoB = cavi.at(-1);
  const c = cliente('Carla', gettone()); await finche(() => c.stato && a.viste.has(c.io));
  for (const x of [b, c]) { a.filo.invia({ t: 'gruppo', azione: 'invita', chi: x.io }); await finche(() => x.invito); x.filo.invia({ t: 'gruppo', azione: 'accetta', chi: a.io }); await finche(() => membri(x).includes('Aria')); await attesa(300); }
  prova('gruppo di tre fatto', !!(await finche(() => membri(a) === 'Aria+Bruno+Carla')), membri(a));
  // 1. caduta breve: la linea torna entro 30 s
  const ben = b.benvenuti, idB = b.io; b.gruppo = undefined; const t0 = Date.now(); filoB.resetAndDestroy();
  prova('caduta breve: rientra da solo con lo stesso id', !!(await finche(() => b.benvenuti > ben, 20000)) && b.io === idB, `${((Date.now() - t0) / 1000).toFixed(1)} s, legame ${b.legame.join(' > ')}`);
  prova('caduta breve: gli altri lo hanno ancora nel gruppo', membri(a) === 'Aria+Bruno+Carla', membri(a));
  prova('caduta breve: rivede il gruppo senza che nessuno si muova', !!(await finche(() => membri(b) === 'Aria+Bruno+Carla', 3000)), membri(b));
  // 2. caduta lunga: il personaggio esce davvero dal mondo e poi torna con lo stesso conto
  cavi.at(-1).resetAndDestroy(); b.filo.chiudi(); const t1 = Date.now(); prova('caduta lunga (cavo tagliato): è uscito dal mondo e dal gruppo', !!(await finche(() => membri(a) === 'Aria+Carla' && !a.viste.has(idB), 40000)), membri(a) + ' dopo ' + Math.round((Date.now() - t1) / 1000) + ' s'); await attesa(1500);
  const falso = cliente('Bruno', gettone(), 'ninja'); await finche(() => falso.stato); await attesa(1500);
  prova('un altro conto con lo stesso nome resta fuori', membri(a) === 'Aria+Carla' && !falso.gruppo, membri(a));
  const b2 = cliente('Bruno', gb, 'ninja'); await finche(() => b2.stato);
  prova('chi è caduto rientra nel suo gruppo', !!(await finche(() => membri(b2) === 'Aria+Bruno+Carla' && membri(a) === 'Aria+Bruno+Carla', 5000)), membri(b2) + ' / ' + membri(a));
  prova('è proprio lui, non il falso', a.gruppo.membri.some((m) => m.id === b2.io) && !a.gruppo.membri.some((m) => m.id === falso.io));
  // 3. il capo cade di colpo e non torna in tempo; poi torna
  cavi[0].resetAndDestroy(); a.filo.chiudi(); prova('via il capo: il comando passa', !!(await finche(() => membri(c) === 'Bruno+Carla' && c.gruppo.capo !== a.io, 40000)), membri(c)); await attesa(1500);
  const a2 = cliente('Aria', ga); prova('il capo torna entro 2 minuti e riprende il comando', !!(await finche(() => membri(c) === 'Aria+Bruno+Carla' && c.gruppo.capo === a2.io, 8000)), membri(c));
  // 4. la macchina della zona si ferma di colpo e riparte dagli stessi archivi: il gruppo stava solo in memoria
  await attesa(2500); const prima = [a2, b2, c].map((x) => x.benvenuti); try { process.kill(-w.pid, 'SIGKILL'); } catch { /* già spento */ } await attesa(1500); await accendi();
  prova('il server cade e riparte: tutti rientrano e il gruppo è quello di prima', !!(await finche(() => [a2, b2, c].every((x, i) => x.benvenuti > prima[i] && membri(x) === 'Aria+Bruno+Carla') && c.gruppo.capo === a2.io, 45000)), [a2, b2, c].map((x) => membri(x) || 'nessuno').join(' / '));
  // 5. un telefono si spegne: nessuno avvisa il server, il cavo resta attaccato e muto
  const d = cliente('Dora', gettone()); await finche(() => d.stato); const cavo = cavi.at(-1), t2 = Date.now(), vivi = () => rapporto().then((r) => r.giocatori), era = await vivi(); cavo.unpipe(); for (const che of ['close', 'error']) cavo.removeAllListeners(che); cavo.on('error', () => {}); d.filo.chiudi();
  prova('un telefono spento esce dal mondo da solo', !!(await finche(async () => (await vivi()) === era - 1, 150000)), `${era} prima, ${await vivi()} dopo ${Math.round((Date.now() - t2) / 1000)} s`);
  for (const x of [a2, b2, c, falso]) x.filo.chiudi();
  const errori = log.split('\n').filter((l) => /error|errore|Uncaught/i.test(l)); prova('nessun errore nel registro del server', !errori.length, errori.slice(0, 3).join(' | ').slice(0, 600));
} catch (e) { sbagliate++; console.log('PROVA INTERROTTA', e, log.slice(-1500)); }
finally { await spegni(); rmSync(stato, { recursive: true, force: true }); }
console.log(sbagliate ? 'SBAGLIATE ' + sbagliate : 'TUTTO GIUSTO'); process.exit(sbagliate ? 1 : 0);
