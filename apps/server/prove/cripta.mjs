// La Cripta con il server vero (wrangler dev in locale) e due giocatori nello stesso gruppo: si apre, si entra tutti e due, uno perde la linea e rientra, il server cade e riparte, si batte il Re, si prende il premio, si esce.
//   node apps/server/prove/cripta.mjs [cartella per lo stato]
// Non tocca nessun account Cloudflare. Solo qui dentro, nel pacchetto di prova: chi nasce è di livello 20 davanti alla porta con un Sigillo, i mostri hanno poca vita e una sola ondata. Tutto il resto è il server com'è.
import { spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync } from 'node:fs'; import net from 'node:net'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { randomBytes } from 'node:crypto';
import { build } from 'esbuild';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';
const PORTA = 8796, FILO = 8797, qui = fileURLToPath(new URL('..', import.meta.url)), stato = mkdtempSync(path.join(process.argv[2] ?? tmpdir(), 'cripta-'));
const attesa = (ms) => new Promise((s) => setTimeout(s, ms)); let sbagliate = 0, w, log = '';
const prova = (nome, ok, nota = '') => { if (!ok) sbagliate++; console.log(`${ok ? 'sì ' : 'NO '} ${nome}${nota ? '  (' + nota + ')' : ''}`); };
const finche = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(50)) { const r = await f(); if (r) return r; } return null; };
const rapporto = async (zona = 'valle_lumeria/1') => (await fetch(`http://127.0.0.1:${PORTA}/stato/${zona}`)).json();
const AGGIUNTA = `
export function creaSimulazione(o) { const s = creaVera(o), entra = s.entra.bind(s), M = s.mondo, crea = M.s.mostri.crea.bind(M.s.mostri);
  M.s.mostri.crea = (...q) => { const e = crea(...q); if (!/custode_cripta|re_sepolto/.test(q[0])) e.vita = 1; return e; };
  s.entra = (c, sal) => { const id = entra(c, sal), e = M.giocatori.get(id); if (!sal) { e.livello = e.g.stato.livello = 20; e.x = 436; e.z = -415; M.s.giocatore.ricalcola(e); e.vita = e.vitaMax; M.s.oggetti.dai(e, M.s.oggetti.crea('sigillo_della_cripta', {})); s.rientra(id); } return id; };
  return s; }`;
const deboli = { name: 'prova-cripta', setup(b) {
  b.onLoad({ filter: /sim[\\/]src[\\/]simulazione\.ts$/ }, (a) => ({ contents: readFileSync(a.path, 'utf8').replace('export function creaSimulazione(', 'function creaVera(').concat('\n// @ts-nocheck', AGGIUNTA), loader: 'ts' }));
  b.onLoad({ filter: /dati[\\/]dungeon\.json$/ }, (a) => { const d = JSON.parse(readFileSync(a.path, 'utf8')), n = d.dungeon.find((k) => k.id === 'cripta').numeri; n.ossari.ondate = [1, 1, 1, 1]; n.custode.vita = 0.02; n.re.vita = 0.02; return { contents: JSON.stringify(d), loader: 'json' }; });
} };
await build({ entryPoints: [qui + 'src/index.ts'], outfile: stato + '/codice/server.mjs', bundle: true, format: 'esm', target: 'es2022', external: ['cloudflare:workers'], logLevel: 'error', plugins: [deboli] });
async function accendi() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CF_|CLOUDFLARE_)/.test(k)));
  w = spawn(process.execPath, [fileURLToPath(new URL('../../../node_modules/wrangler/bin/wrangler.js', import.meta.url)), 'dev', stato + '/codice/server.mjs', '--no-bundle', '--config', qui + 'wrangler.jsonc', '--local', '--port', PORTA, '--inspector-port', '9246', '--var', 'PROVA:1', '--persist-to', stato + '/archivi', '--show-interactive-dev-session=false'], { cwd: qui, env: { ...env, WRANGLER_SEND_METRICS: 'false', /* wrangler non esce da questo computer */ CLOUDFLARE_CF_FETCH_ENABLED: 'false', X_LOCAL_OBSERVABILITY: 'false', CI: '1' }, detached: true });
  w.stdout.on('data', (d) => (log += d)); w.stderr.on('data', (d) => (log += d));
  if (!(await finche(async () => { try { await rapporto(); return true; } catch { return false; } }, 90000))) { console.log(log); throw new Error('wrangler dev non parte'); }
}
const spegni = async (segno = 'SIGINT') => { if (!w) return; const f = new Promise((s) => w.on('exit', s)); try { process.kill(-w.pid, segno); } catch { return; } await Promise.race([f, attesa(5000)]); try { process.kill(-w.pid, 'SIGKILL'); } catch { /* già spento */ } w = null; };
const cavi = [], passaggio = net.createServer((q) => { const v = net.connect(PORTA, '127.0.0.1'); q.pipe(v); v.pipe(q); q.on('error', () => v.destroy()); v.on('error', () => q.destroy()); q.on('close', () => v.destroy()); v.on('close', () => q.destroy()); cavi.push(q); }).listen(FILO, '127.0.0.1');
function cliente(nome, classe) {
  const c = { nome, viste: new Map(), stato: null, io: 0, n: 0, mappe: [], esiti: [], note: [], legame: [], cripta: null, premio: undefined, porta: null, caduto: false };
  c.filo = creaTrasportoRete(`ws://127.0.0.1:${FILO}/zona`, { gettone: randomBytes(32).toString('hex'), stato: (s, m) => c.legame.push(m ? s + ':' + m : s) });
  c.filo.allaRicezione((e) => {
    if (e.t === 'benvenuto') { c.io = e.io; c.stato = e.stato; c.viste.clear(); c.cripta = null; c.mappe.push(e.mappa); }
    else if (e.t === 'appare') c.viste.set(e.e.id, { ...e.e }); else if (e.t === 'sparisce') c.viste.delete(e.id);
    else if (e.t === 'foto') for (const r of e.righe) Object.assign(c.viste.get(r.id) ?? {}, { x: r.x, z: r.z, azione: r.azione, vita: r.vita });
    else if (e.t === 'stato') Object.assign(c.stato, e.stato); else if (e.t === 'gruppo') { c.gruppo = e.gruppo; if (e.invito) c.invito = e.invito; } else if (e.t === 'esito') c.esiti.push(e); else if (e.t === 'annuncio') c.note.push(e.chiave);
    else if (e.t === 'cripta') { if (e.stato) c.cripta = e.stato; if (e.porta) c.porta = e.porta; if (e.premio !== undefined) c.premio = e.premio; } else if (e.t === 'caduto' && e.chi === c.io) c.caduto = true; else if (e.t === 'rialzato' && e.chi === c.io) c.caduto = false;
  });
  c.me = () => c.viste.get(c.io); c.qui = () => c.mappe.at(-1); c.filo.invia({ t: 'entra', nome, classe, corpo: 'm', regno: 'solenne' });
  /* fermo contro un pilastro o un braciere: un passo di lato, poi di nuovo dritto */ let ultimo = { x: 0, z: 0, da: 0 }, lato = 0, segno = 1;
  c.verso = (x, z) => { const m = c.me(), ora = Date.now(); if (!m) return; let d = Math.hypot(x - m.x, z - m.z); if (Math.hypot(m.x - ultimo.x, m.z - ultimo.z) > 0.25 || d <= 0.5) ultimo = { x: m.x, z: m.z, da: ora }; else if (ora - ultimo.da > 900) { lato = ora + 700; segno = -segno; ultimo.da = ora + 700; } if (ora < lato && d > 0.5) { const dx = (x - m.x) / d, dz = (z - m.z) / d; x = m.x - dz * segno * 3 + dx; z = m.z + dx * segno * 3 + dz; d = Math.hypot(x - m.x, z - m.z); } c.filo.invia({ t: 'muovi', n: ++c.n, dx: d > 0.5 ? (x - m.x) / d : 0, dz: d > 0.5 ? (z - m.z) / d : 0, x: m.x, z: m.z }); };
  /** cammina e picchia da solo: chi è vicino, altrimenti la strada della sala */ c.gioca = () => { const m = c.me(), s = c.cripta; if (!m || !s) return; if (c.caduto) return c.filo.invia({ t: 'rialzati', dove: 'villaggio' });
    const b = [...c.viste.entries()].filter(([, e]) => e.tipo === 'mostro' && e.azione !== 'morto').map(([id, e]) => ({ id, e, d: Math.hypot(e.x - m.x, e.z - m.z) })).sort((p, q) => p.d - q.d)[0], g = s.gruppi?.findIndex((k) => !k.fatto) ?? -1, gruppo = [[0, 25.5], [9.1, 14.9], [-9.1, 14.9]][Math.max(0, g)], porta = s.sala === 1 ? 12 : -14.8, meta = s.fatta ? [3.7, -42.4] : s.sala === 0 ? (gruppo[0] && m.z > 16 ? [0, 14.9] : gruppo) : m.z > porta - 2 ? (Math.abs(m.x) > 1 && m.z < porta + 6 ? [0, Math.max(m.z, porta + 1.5)] : [0, m.z - 6]) : s.sala === 1 ? [0, -5] : [0, -37];
    if (b && b.d < 12 && !s.fatta) { if (b.d > 1.7) c.verso(b.e.x, b.e.z); else { c.verso(m.x, m.z); c.filo.invia({ t: 'attacca', n: ++c.n, dir: Math.atan2(b.e.x - m.x, b.e.z - m.z), bersaglio: b.id }); } } else c.verso(meta[0], meta[1]); };
  return c;
}
const op = (() => { let n = 0; return () => 'pc-' + ++n; })(), chiede = async (c, azione, piu = {}) => { const o = op(); c.filo.invia({ t: 'cripta', op: o, azione, ...piu }); return finche(() => c.esiti.find((e) => e.op === o), 6000); };
const giocano = async (chi, fine, ms) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(120)) { if (fine()) return true; for (const c of chi) c.gioca(); } return !!fine(); }, sigilli = (c) => c.stato.borsa.filter((o) => o?.id === 'sigillo_della_cripta').reduce((s, o) => s + o.quanti, 0), membri = (c) => (c.gruppo?.membri ?? []).map((m) => m.nome).sort().join('+');
try {
  await accendi(); const a = cliente('Aria', 'guerriero'); await finche(() => a.stato?.livello === 20, 30000); const b = cliente('Bruno', 'ninja'); await finche(() => b.stato?.livello === 20 && a.viste.has(b.io), 30000);
  a.filo.invia({ t: 'gruppo', azione: 'invita', chi: b.io }); await finche(() => b.invito); b.filo.invia({ t: 'gruppo', azione: 'accetta', chi: a.io }); prova('gruppo di due', !!(await finche(() => membri(a) === 'Aria+Bruno')), membri(a));
  a.filo.invia({ t: 'cripta', op: 'guarda', azione: 'guarda' }); prova('la porta dice chi è pronto', !!(await finche(() => a.porta?.chi.length === 2 && a.porta.puo)), JSON.stringify(a.porta)); const no = await chiede(b, 'apri'); prova('chi non è capo non apre', no?.ok === false, no?.motivo);
  const t0 = Date.now(), si = await chiede(a, 'apri'); prova('tutti e due nella Cripta', !!(await finche(() => a.qui() === 'cripta_lumeria' && b.qui() === 'cripta_lumeria' && a.cripta && b.cripta, 15000)), `${JSON.stringify(si)} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  prova('nella stessa: si vedono e il gruppo c’è', !!(await finche(() => a.viste.has(b.io) && membri(b) === 'Aria+Bruno', 6000)), membri(b)); prova('pagato un Sigillo solo, dal capo', sigilli(a) === 0 && sigilli(b) === 1, `${sigilli(a)} e ${sigilli(b)}`);
  // uno perde la linea e torna
  const quante = b.mappe.length; cavi.at(-1).resetAndDestroy(); prova('chi perde la linea rientra nella stessa Cripta', !!(await finche(() => (a.mappe.length > 2 || b.mappe.length > quante) && a.qui() === 'cripta_lumeria' && b.qui() === 'cripta_lumeria' && a.viste.has(b.io) && b.cripta, 20000)), `mappe ${a.mappe.join(' ')} | ${b.mappe.join(' ')}`);
  const t1 = Date.now(); prova('gli Ossari in due', await giocano([a, b], () => a.cripta?.sala === 1 && b.cripta?.sala === 1, 180000), `${Math.round((Date.now() - t1) / 1000)} s, sala ${a.cripta?.sala}`); await attesa(1500);
  // il server cade di colpo e riparte dagli archivi
  const era = [a.mappe.length, b.mappe.length]; await spegni('SIGKILL'); await attesa(1000); await accendi();
  prova('il server cade: tutti e due rientrano nella Cripta, alla sala raggiunta', !!(await finche(() => a.mappe.length > era[0] && b.mappe.length > era[1] && a.cripta?.sala === 1 && b.cripta?.sala === 1 && a.viste.has(b.io), 60000)), `sale ${a.cripta?.sala} ${b.cripta?.sala}; ${a.qui()} ${b.qui()}`);
  prova('il Sigillo non è tornato né raddoppiato', sigilli(a) === 0 && sigilli(b) === 1); const t2 = Date.now(); prova('il Custode in due', await giocano([a, b], () => a.cripta?.sala === 2, 120000), `${Math.round((Date.now() - t2) / 1000)} s`); const t3 = Date.now(); prova('il Re in due', await giocano([a, b], () => a.cripta?.fatta && b.cripta?.fatta, 180000), `${Math.round((Date.now() - t3) / 1000)} s`);
  prova('un forziere a testa, con tre scelte', !!(await finche(() => a.premio?.scelte.length === 3 && b.premio?.scelte.length === 3))); await giocano([a], () => { const m = a.me(); return m && Math.hypot(m.x - 3.7, m.z + 44.2) < 2.2; }, 60000);
  const rari = (c) => c.stato.borsa.filter((o) => /_cripta$/.test(o?.id ?? '')).length, pr = await chiede(a, 'premio', { scelta: 0 }); prova('il premio di Aria è nella borsa', pr?.ok && !!(await finche(() => rari(a) >= 1)), JSON.stringify(pr)); const due = await chiede(a, 'premio', { scelta: 0 }); prova('il forziere si apre una volta sola', due?.ok === false, due?.motivo);
  const dove = await rapporto('valle_lumeria/1'); const n1 = rari(a); await chiede(a, 'esci'); await chiede(b, 'esci'); prova('fuori tutti e due, nella valle', !!(await finche(() => a.qui() === 'valle_lumeria' && b.qui() === 'valle_lumeria' && a.me() && b.me(), 15000)), `${a.qui()} ${b.qui()}`); void dove;
  prova('alla porta, con il premio in borsa', rari(a) === n1 && Math.hypot(a.me().x - 436, a.me().z + 421) < 20, `${Math.round(a.me().x)},${Math.round(a.me().z)}`); prova('chi è uscito col forziere chiuso lo apre dalla porta', !!(await finche(() => b.premio?.scelte.length === 3, 6000)) && (await chiede(b, 'premio', { scelta: 1 }))?.ok === true && rari(b) >= 1);
  for (const x of [a, b]) x.filo.chiudi(); const errori = log.split('\n').filter((l) => /error|errore|Uncaught/i.test(l)); prova('nessun errore nel registro del server', !errori.length, errori.slice(0, 3).join(' | ').slice(0, 600));
} catch (e) { sbagliate++; console.log('PROVA INTERROTTA', e, log.slice(-1500)); }
finally { await spegni(); passaggio.close(); rmSync(stato, { recursive: true, force: true }); }
console.log(sbagliate ? 'SBAGLIATE ' + sbagliate : 'TUTTO GIUSTO'); process.exit(sbagliate ? 1 : 0);
