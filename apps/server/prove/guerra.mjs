// Le Tre Torri con il server vero (wrangler dev in locale) e quattro giocatori: ci si iscrive, si va nello stesso campo in due squadre pari, si prende una torre, ci si batte, uno perde la linea e rientra, il server cade e riparte, si arriva alla classifica e si torna a casa.
//   node apps/server/prove/guerra.mjs [cartella per lo stato]
// Non tocca nessun account Cloudflare. Solo qui dentro, nel pacchetto di prova: chi nasce è di livello 20 e tutti i tempi sono corti (la guerra comincia fra poco e dura due minuti e mezzo, bastano quattro persone). Tutto il resto è il server com'è.
import { spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync } from 'node:fs'; import net from 'node:net'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { randomBytes } from 'node:crypto';
import { build } from 'esbuild';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';
const PORTA = 8816, FILO = 8817, qui = fileURLToPath(new URL('..', import.meta.url)), stato = mkdtempSync(path.join(process.argv[2] ?? tmpdir(), 'guerra-'));
const attesa = (ms) => new Promise((s) => setTimeout(s, ms)); let sbagliate = 0, w, log = '';
const prova = (nome, ok, nota = '') => { if (!ok) sbagliate++; console.log(`${ok ? 'sì ' : 'NO '} ${nome}${nota ? '  (' + nota + ')' : ''}`); };
const finche = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(50)) { const r = await f(); if (r) return r; } return null; };
const rapporto = async (zona = 'valle_lumeria/1') => (await fetch(`http://127.0.0.1:${PORTA}/stato/${zona}`)).json();
/** l'ora in cui comincia: tra due minuti pieni o quasi, così il server ha il tempo di accendersi e tutti di iscriversi */
const ORA = new Date(Math.ceil((Date.now() + 95_000) / 60_000) * 60_000), ORE = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ORA);
const AGGIUNTA = `
export function creaSimulazione(o) { const s = creaVera(o), entra = s.entra.bind(s), M = s.mondo; let n = 0;
  s.entra = (c, sal) => { const id = entra(c, sal), e = M.giocatori.get(id); if (!sal) { e.livello = e.g.stato.livello = 20; e.x = n++ * 2 - 3; e.z = 8; M.s.giocatore.ricalcola(e); e.vita = e.vitaMax; s.rientra(id); } return id; };
  return s; }`;
const corti = { name: 'prova-guerra', setup(b) {
  b.onLoad({ filter: /sim[\\/]src[\\/]simulazione\.ts$/ }, (a) => ({ contents: readFileSync(a.path, 'utf8').replace('export function creaSimulazione(', 'function creaVera(').concat('\n// @ts-nocheck', AGGIUNTA), loader: 'ts' }));
  b.onLoad({ filter: /dati[\\/]guerra\.json$/ }, (a) => { const d = JSON.parse(readFileSync(a.path, 'utf8')); Object.assign(d.proposte, { iscrizioneMinuti: 5, chiudeSecondi: 15, minimoGiocatori: 4, classificaSecondi: 8 }); d.proposte.conquista = { daSolo: 8, inOtto: 4, tornaDaSola: 60 }; d.proposte.pietra.primaSecondi = 20; return { contents: JSON.stringify(d), loader: 'json' }; });
  b.onLoad({ filter: /dati[\\/]eventi\.json$/ }, (a) => { const d = JSON.parse(readFileSync(a.path, 'utf8')), e = d.giornalieri.find((x) => x.nome === 'Le Tre Torri'); e.ore = [ORE]; e.durata = 2.5; return { contents: JSON.stringify(d), loader: 'json' }; });
} };
await build({ entryPoints: [qui + 'src/index.ts'], outfile: stato + '/codice/server.mjs', bundle: true, format: 'esm', target: 'es2022', external: ['cloudflare:workers'], logLevel: 'error', plugins: [corti] });
async function accendi() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CF_|CLOUDFLARE_)/.test(k)));
  w = spawn(process.execPath, [fileURLToPath(new URL('../../../node_modules/wrangler/bin/wrangler.js', import.meta.url)), 'dev', stato + '/codice/server.mjs', '--no-bundle', '--config', qui + 'wrangler.jsonc', '--local', '--port', PORTA, '--inspector-port', '9266', '--var', 'PROVA:1', '--persist-to', stato + '/archivi', '--show-interactive-dev-session=false'], { cwd: qui, env: { ...env, WRANGLER_SEND_METRICS: 'false', /* wrangler non esce da questo computer */ CLOUDFLARE_CF_FETCH_ENABLED: 'false', X_LOCAL_OBSERVABILITY: 'false', CI: '1' }, detached: true });
  w.stdout.on('data', (d) => (log += d)); w.stderr.on('data', (d) => (log += d));
  if (!(await finche(async () => { try { await rapporto(); return true; } catch { return false; } }, 90000))) { console.log(log); throw new Error('wrangler dev non parte'); }
}
const spegni = async (segno = 'SIGINT') => { if (!w) return; const f = new Promise((s) => w.on('exit', s)); try { process.kill(-w.pid, segno); } catch { return; } await Promise.race([f, attesa(5000)]); try { process.kill(-w.pid, 'SIGKILL'); } catch { /* già spento */ } w = null; };
const cavi = [], passaggio = net.createServer((q) => { const v = net.connect(PORTA, '127.0.0.1'); q.pipe(v); v.pipe(q); q.on('error', () => v.destroy()); v.on('error', () => q.destroy()); q.on('close', () => v.destroy()); v.on('close', () => q.destroy()); cavi.push(q); }).listen(FILO, '127.0.0.1');
function cliente(nome, classe) {
  const c = { nome, viste: new Map(), stato: null, io: 0, n: 0, mappe: [], esiti: [], note: [], fatti: [], invito: null, guerra: null, tua: null, classifica: null, caduto: false, rialzi: 0, colpi: [] };
  c.filo = creaTrasportoRete(`ws://127.0.0.1:${FILO}/zona`, { gettone: randomBytes(32).toString('hex'), stato: () => {} });
  c.filo.allaRicezione((e) => {
    if (e.t === 'benvenuto') { c.io = e.io; c.stato = e.stato; c.viste.clear(); c.guerra = null; c.mappe.push(e.mappa); } else if (e.t === 'appare') c.viste.set(e.e.id, { ...e.e }); else if (e.t === 'sparisce') c.viste.delete(e.id);
    else if (e.t === 'foto') for (const r of e.righe) Object.assign(c.viste.get(r.id) ?? {}, { x: r.x, z: r.z, azione: r.azione, vita: r.vita }); else if (e.t === 'stato') Object.assign(c.stato, e.stato); else if (e.t === 'esito') c.esiti.push(e); else if (e.t === 'annuncio') c.note.push(e.chiave); else if (e.t === 'colpo' && e.da === c.io && e.danno) c.colpi.push(e.a);
    else if (e.t === 'guerra') { if (e.invito) c.invito = e.invito; if (e.stato) c.guerra = e.stato; if (e.tua !== undefined) c.tua = e.tua; if (e.fatto) c.fatti.push(e.fatto); if (e.classifica) c.classifica = e.classifica; } else if (e.t === 'caduto' && e.chi === c.io) c.caduto = true; else if (e.t === 'rialzato' && e.chi === c.io) { c.caduto = false; c.rialzi++; }
  });
  c.me = () => c.viste.get(c.io); c.qui = () => c.mappe.at(-1); c.filo.invia({ t: 'entra', nome, classe, corpo: 'm', regno: 'solenne' });
  /** cammina dritto; se da quasi un secondo non avanza (un muretto) gira attorno: prima da un lato, poi dall'altro per più tempo, come fa una persona */ const giro = { x: 0, z: 0, da: 0, fino: 0, lato: 1, volte: 0 };
  c.verso = (x, z) => { const m = c.me(); if (!m) return; const d = Math.hypot(x - m.x, z - m.z), ora = Date.now(); let dx = d > 0.6 ? (x - m.x) / d : 0, dz = d > 0.6 ? (z - m.z) / d : 0;
    if (d <= 0.6 || Math.hypot(m.x - giro.x, m.z - giro.z) > 1.5) { if (ora > giro.fino + 1500) giro.volte = 0; Object.assign(giro, { x: m.x, z: m.z, da: ora }); } else if (ora > giro.fino && ora - giro.da > 900) { giro.lato = -giro.lato; giro.fino = ora + 700 * ++giro.volte; giro.da = giro.fino; }
    if (ora < giro.fino) [dx, dz] = [-dz * giro.lato, dx * giro.lato];
    c.filo.invia({ t: 'muovi', n: ++c.n, dx, dz, x: m.x, z: m.z }); };
  /** verso il Guado; chi è nemico e vicino si colpisce */ c.gioca = (altri) => { const m = c.me(); if (!m || !c.guerra || c.caduto || c.guerra.fase !== 'battaglia') return; const b = altri.map((o) => ({ id: o.io, e: c.viste.get(o.io), o })).filter((q) => q.e && q.o.tua !== c.tua && q.e.azione !== 'morto').map((q) => ({ ...q, d: Math.hypot(q.e.x - m.x, q.e.z - m.z) })).sort((p, q) => p.d - q.d)[0];
    if (b && b.d < 14) { if (b.d > 1.7) c.verso(b.e.x, b.e.z); else { c.verso(m.x, m.z); c.filo.invia({ t: 'attacca', n: ++c.n, dir: Math.atan2(b.e.x - m.x, b.e.z - m.z), bersaglio: b.id }); } } else c.verso(c.tua ? 4 : -4, 5 + (c.io % 3)); };
  return c;
}
const op = (() => { let n = 0; return () => 'pg-' + ++n; })(), chiede = async (c, azione) => { const o = op(); c.filo.invia({ t: 'guerra', op: o, azione }); return finche(() => c.esiti.find((e) => e.op === o), 6000); };
const CAMPO = 'campo_tre_torri', giocano = async (chi, fine, ms) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(120)) { if (fine()) return true; for (const c of chi) c.gioca(chi); } return !!fine(); };
try {
  await accendi(); const G = []; for (const [n, k] of [['Aria', 'guerriero'], ['Bruno', 'ninja'], ['Clio', 'guerriero'], ['Dario', 'ninja']]) { G.push(cliente(n, k)); await finche(() => G.at(-1).stato?.livello === 20, 30000); } const [a, b] = G;
  prova('arriva l’invito', !!(await finche(() => G.every((c) => c.invito?.fase === 'aperta' && c.invito.puo), 60000)), JSON.stringify(a.invito)); for (const c of G) { const r = await chiede(c, 'partecipa'); if (!r?.ok) prova('iscrizione di ' + c.nome, false, r?.motivo); } prova('iscritti in quattro', !!(await finche(() => a.invito.iscritti === 4 && a.invito.iscritto, 8000)), 'iscritti ' + a.invito.iscritti);
  prova('alla chiusura si passa tutti nello stesso campo', !!(await finche(() => G.every((c) => c.qui() === CAMPO && c.guerra), 150000)), G.map((c) => c.qui() + ' ' + c.note.slice(-1)).join(' ')); await finche(() => a.guerra?.presenti[0] + a.guerra.presenti[1] === 4); prova('due squadre pari', G.filter((c) => c.tua === 0).length === 2 && a.guerra.presenti.join() === '2,2', G.map((c) => c.tua).join(' '));
  prova('comincia all’ora giusta', !!(await finche(() => a.guerra.fase === 'battaglia', 40000)) && Math.abs(Date.now() - ORA) < 4000, `${((Date.now() - ORA) / 1000).toFixed(1)} s dall'ora scritta`); const amico = G.find((c) => c !== a && c.tua === a.tua), nemici = G.filter((c) => c.tua !== a.tua);
  prova('il compagno si vede con la squadra giusta', a.viste.get(amico.io)?.squadra === a.tua && !a.viste.has(nemici[0].io), String(a.viste.get(amico.io)?.squadra));
  // una squadra sola prende il Guado, l'altra aspetta
  prova('due prendono il Guado e arrivano i punti', await giocano([a, amico], () => a.guerra.torri[2].di === a.tua && a.guerra.punti[a.tua] > 0, 45000), JSON.stringify(a.guerra.torri[2]) + ' ' + a.guerra.punti);
  const quante = G.map((c) => c.mappe.length); cavi.at(-1).resetAndDestroy(); prova('chi perde la linea rientra nella sua squadra', !!(await finche(() => G.some((c, i) => c.mappe.length > quante[i] && c.qui() === CAMPO && c.guerra), 20000)) && G.every((c) => c.qui() === CAMPO), G.map((c) => c.mappe.length + ':' + c.tua).join(' '));
  prova('ci si batte, uno cade e torna in piedi nel suo campo', await giocano(G, () => G.some((c) => c.rialzi > 0), 60000), 'colpi ' + G.map((c) => c.colpi.length).join(' ')); const buoni = new Map(G.map((c) => [c.io, c.tua])); prova('nessuno ha ferito un compagno', G.every((c) => c.colpi.every((x) => buoni.get(x) !== c.tua))); prova('nessuno ha perso Fama', G.every((c) => (c.stato.fama ?? 0) >= 0));
  const punti = [...a.guerra.punti], era = G.map((c) => c.mappe.length); await attesa(6000); await spegni('SIGKILL'); await attesa(500); await accendi(); prova('il server cade: tornano tutti nel campo, con i punti di prima', !!(await finche(() => G.every((c, i) => c.mappe.length > era[i] && c.qui() === CAMPO && c.guerra), 60000)) && (await attesa(1500), /* ognuno porta la sua foto, salvata in un momento diverso: lo stato con la più nuova arriva entro un secondo */ a.guerra.punti[a.tua] >= punti[a.tua] - 1), `prima ${punti}, dopo ${a.guerra?.punti}`);
  const usc = G.at(-1), sq = usc.tua; const alUscita = [...a.guerra.punti]; await chiede(usc, 'esci'); prova('si esce quando si vuole, e si torna dov’era', !!(await finche(() => usc.qui() === 'valle_lumeria' && usc.me(), 15000)) && Math.hypot(usc.me().x, usc.me().z - 8) < 12, `${usc.qui()} ${Math.round(usc.me()?.x)},${Math.round(usc.me()?.z)}`);
  prova('e si può rientrare', !!(await finche(() => usc.invito?.entra, 6000)) && (await chiede(usc, 'entra'))?.ok && !!(await finche(() => usc.qui() === CAMPO && usc.guerra, 15000)) && usc.tua === sq, 'squadra ' + usc.tua);
  await attesa(1500); prova('chi rientra non riporta indietro il punteggio', a.guerra.punti.every((n, k) => n >= alUscita[k]) && usc.guerra.punti.every((n, k) => n >= alUscita[k]), `prima ${alUscita}, dopo ${a.guerra.punti}`);
  prova('alla fine arriva la classifica a tutti', !!(await giocano(G, () => G.every((c) => c.classifica), 170000)), JSON.stringify(a.classifica && { punti: a.classifica.punti, vince: a.classifica.vince, posto: a.classifica.posto, mia: a.classifica.mia })); prova('e tutti tornano nella valle', !!(await finche(() => G.every((c) => c.qui() === 'valle_lumeria' && c.me()), 25000)), G.map((c) => c.qui()).join(' '));
  for (const x of G) x.filo.chiudi(); void b; const errori = log.split('\n').filter((l) => /error|errore|Uncaught/i.test(l)); prova('nessun errore nel registro del server', !errori.length, errori.slice(0, 3).join(' | ').slice(0, 600));
} catch (e) { sbagliate++; console.log('PROVA INTERROTTA', e, log.slice(-1500)); }
finally { await spegni(); passaggio.close(); rmSync(stato, { recursive: true, force: true }); }
console.log(sbagliate ? 'SBAGLIATE ' + sbagliate : 'TUTTO GIUSTO'); process.exit(sbagliate ? 1 : 0);
