// Prova vera delle Compagnie (docs/12): accende wrangler dev in locale e gioca da fuori, tre persone su due canali più due che firmano soltanto.
//   node apps/server/prove/compagnie.mjs      Non tocca nessun account Cloudflare.
// Le regole sono quelle vere; qui, e solo qui, si nasce al livello 30 con 250.000 Aurei, così si può fondare.
import { spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';

const PORTA = 8797, BASE = `http://127.0.0.1:${PORTA}`, qui = fileURLToPath(new URL('..', import.meta.url)), stato = mkdtempSync(path.join(tmpdir(), 'compagnie-'));
const attesa = (ms) => new Promise((s) => setTimeout(s, ms)); let sbagliate = 0, w, log = '';
const prova = (nome, ok, nota = '') => { if (!ok) sbagliate++; console.log(`${ok ? 'sì ' : 'NO '} ${nome}${nota ? '  (' + nota + ')' : ''}`); };
const finche = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(50)) { const r = await f(); if (r) return r; } return null; };
const cambia = (che, da, a) => { if (!che.includes(da)) throw new Error('non trovo ' + da); return che.replace(da, a); }, finta = { name: 'ricchi', setup(b) {
  b.onLoad({ filter: /giocatore[\\/]index\.ts$/ }, (f) => ({ contents: cambia(readFileSync(f.path, 'utf8'), 'puntiAbilita: 0, aurei: 0,', 'puntiAbilita: 0, aurei: 250000,').replace('livello: 1,', 'livello: 30,'), loader: 'ts' }));
} };
await build({ plugins: [finta], entryPoints: [qui + 'src/index.ts'], outfile: stato + '/codice/server.mjs', bundle: true, format: 'esm', target: 'es2022', external: ['cloudflare:workers'], logLevel: 'error' });
async function accendi() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CF_|CLOUDFLARE_)/.test(k)));
  w = spawn(process.execPath, [fileURLToPath(new URL('../../../node_modules/wrangler/bin/wrangler.js', import.meta.url)), 'dev', stato + '/codice/server.mjs', '--no-bundle', '--config', qui + 'wrangler.jsonc', '--local', '--port', String(PORTA), '--inspector-port', '9297', '--var', 'PROVA:1', '--var', 'CANALI:2', '--persist-to', stato + '/dati'], { env: { ...env, WRANGLER_SEND_METRICS: 'false', /* wrangler non esce da questo computer */ CLOUDFLARE_CF_FETCH_ENABLED: 'false', X_LOCAL_OBSERVABILITY: 'false', CI: '1' }, detached: true });
  w.stdout.on('data', (d) => (log += d)); w.stderr.on('data', (d) => (log += d));
  if (!(await finche(() => fetch(BASE + '/stato/valle_lumeria').then((r) => r.ok, () => false), 40000))) { console.log(log); throw new Error('wrangler dev non parte'); }
}
/** `botto`: ucciso di colpo, come un guasto */
const spegni = async (botto = false) => { if (!w) return; const f = new Promise((s) => w.on('exit', s)); try { process.kill(-w.pid, botto ? 'SIGKILL' : 'SIGINT'); } catch { return; } await Promise.race([f, attesa(5000)]); try { process.kill(-w.pid, 'SIGKILL'); } catch { /* già spento */ } w = null; await attesa(500); };
const chiama = async (che, corpo = {}, gettone) => { const r = await fetch(`${BASE}/accesso/${che}`, { method: 'POST', body: JSON.stringify(corpo), headers: { Origin: 'http://localhost:5173', ...(gettone && { Authorization: 'Bearer ' + gettone }) } }); return { stato: r.status, cors: r.headers.get('Access-Control-Allow-Origin'), ...(await r.json()) }; };
const d = (n) => ({ id: n.padEnd(16, '0'), nome: n });
function cliente(nome, gettone, zona = '/zona/valle_lumeria/1', classe = 'guerriero') {
  const c = { nome, io: 0, stato: null, viste: new Map(), esiti: [], chat: [], legame: [], note: [], cmp: null };
  c.filo = creaTrasportoRete(`ws://127.0.0.1:${PORTA}${zona}`, { gettone, stato: (s, m) => c.legame.push(m ? s + ':' + m : s) });
  c.filo.allaRicezione((e) => { if (e.t === 'benvenuto') { c.io = e.io; c.stato = e.stato; c.viste.clear(); } else if (e.t === 'foto') { for (const r of e.righe) if (r.id === c.io) c.qui = { x: r.x, z: r.z }; } else if (e.t === 'stato') Object.assign(c.stato, e.stato); else if (e.t === 'appare') c.viste.set(e.e.id, e.e); else if (e.t === 'sparisce') c.viste.delete(e.id); else if (e.t === 'esito') c.esiti.push(e); else if (e.t === 'chat') c.chat.push(e); else if (e.t === 'compagnia') c.cmp = e; else if (e.t === 'annuncio') c.note.push(e.chiave); });
  c.filo.invia({ t: 'entra', nome, classe, corpo: 'f', regno: 'solenne' }); return c;
}
const op = async (c, x) => { const o = 'm' + ++giro; c.filo.invia({ op: o, ...x }); return finche(() => c.esiti.find((e) => e.op === o)); }; let giro = 0;
const cmp = (c, azione, altro = {}) => op(c, { t: 'compagnia', azione, ...altro }), entra = async (chi, canale, classe) => { const c = cliente(chi, gettoni[chi], '/zona/valle_lumeria/' + canale, classe); if (!(await finche(() => c.stato && c.cmp, 20000))) throw new Error(chi + ' non entra: ' + c.legame.join()); return c; }, gettoni = {};
const STENDARDO = [0, 4, 6, 3, 11, 1], detti = (c, testo) => c.chat.filter((e) => e.canale === 'compagnia' && e.testo === testo).length, segno = (c, id) => c.viste.get(id)?.compagnia?.sigla;
try {
  await accendi(); for (const n of ['Aria', 'Boro', 'Cleo', 'Dario', 'Elia']) gettoni[n] = (await chiama('ospite', { dispositivo: d(n.toLowerCase()) })).gettone;
  let a = await entra('Aria', 1), b = await entra('Boro', 2, 'ninja'), c = await entra('Cleo', 1, 'sciamana'); prova('tre persone su due canali, livello 30', a.stato.livello === 30 && a.stato.aurei === 250000, `liv ${a.stato.livello}, ${a.stato.aurei} Aurei`);
  const nome = 'Brace Mattutina'; prova('nome troppo corto: no', (await cmp(a, 'prepara', { nome: 'ab', sigla: 'BRMA', testo: '', stendardo: STENDARDO }))?.ok === false);
  // due preparano lo stesso nome nello stesso istante, scritto in due modi
  const due = await Promise.all([cmp(a, 'prepara', { nome, sigla: 'BRMA', testo: 'Avanti piano', stendardo: STENDARDO }), cmp(b, 'prepara', { nome: 'brace  mattutìna', sigla: 'ALTR', testo: '', stendardo: STENDARDO })]); prova('due insieme con lo stesso nome: uno solo', due.filter((x) => x?.ok).length === 1, due.map((x) => x?.motivo ?? 'sì').join(' / '));
  if (!due[0].ok) { await cmp(b, 'strappa'); prova('strappata la carta, il nome torna libero', (await cmp(a, 'prepara', { nome, sigla: 'BRMA', testo: 'Avanti piano', stendardo: STENDARDO }))?.ok); }
  prova('senza firme non si fonda, e non si paga', (await cmp(a, 'fonda'))?.motivo === 'compagnia.poche_firme' && a.stato.aurei === 250000);
  const firma = async (x) => { const k = await cmp(a, 'firma', { nome: x.nome }), i = await finche(() => x.cmp?.inviti.find((q) => q.genere === 'firma')); return k?.ok && i && (await cmp(x, 'accetta', { id: i.id }))?.ok; };
  prova('Boro firma dal canale 2', await firma(b)); prova('Cleo firma', await firma(c)); for (const n of ['Dario', 'Elia']) { const x = await entra(n, 2); prova(n + ' firma e se ne va', await firma(x)); x.filo.chiudi(); await attesa(400); }
  // doppio clic su Fonda
  const [f1, f2] = await Promise.all([cmp(a, 'fonda'), cmp(a, 'fonda')]); await finche(() => a.cmp.mia); prova('doppio clic su Fonda: una Compagnia, pagata una volta', f1?.ok && a.cmp.mia?.nome === nome && a.stato.aurei === 50000, `${f2?.ok} ${f2?.motivo ?? ''}, ${a.stato.aurei} Aurei`);
  await finche(() => b.cmp.mia && c.cmp.mia); prova('chi ha firmato ne fa parte, anche sull’altro canale', b.cmp.mia?.sigla === 'BRMA' && c.cmp.mia?.sigla === 'BRMA' && a.cmp.mia.quanti === 5, `${a.cmp.mia.quanti} membri`); prova('Cleo vede stendardo e sigla sopra Aria', (await finche(() => segno(c, a.io))) === 'BRMA');
  const el = (await cmp(a, 'stato'))?.dati?.membri ?? [], di = (n) => el.find((m) => m.nome === n); prova('elenco: canale di chi c’è, ultima volta di chi non c’è', di('Boro')?.canale === 2 && di('Cleo')?.canale === 1 && di('Dario')?.collegato === false && Date.now() / 1000 - di('Dario').visto < 120, JSON.stringify(el.map((m) => [m.nome, m.collegato, m.canale])));
  // chat e messaggio del giorno tra i canali
  a.filo.invia({ t: 'chat', canale: 'compagnia', testo: 'ci siete tutti' }); await finche(() => detti(b, 'ci siete tutti') && detti(c, 'ci siete tutti')); prova('chat di Compagnia: arriva una volta a tutti, su due canali', detti(a, 'ci siete tutti') === 1 && detti(b, 'ci siete tutti') === 1 && detti(c, 'ci siete tutti') === 1);
  prova('Cleo non può scrivere il messaggio del giorno', (await cmp(c, 'messaggio', { testo: 'comando io' }))?.motivo === 'compagnia.non_puoi'); prova('Aria sì, e Boro lo legge', (await cmp(a, 'messaggio', { testo: 'Stasera al lago' }))?.ok && !!(await finche(() => b.cmp.mia?.messaggio?.testo === 'Stasera al lago')));
  prova('un membro non allontana', (await cmp(c, 'espelli', { nome: 'Dario' }))?.motivo === 'compagnia.non_puoi'); prova('il Capitano non esce senza passare il comando', (await cmp(a, 'esci'))?.motivo === 'compagnia.passa_il_comando');
  // l'espulso è sull'altro canale
  prova('Boro, sull’altro canale, viene allontanato', (await cmp(a, 'espelli', { nome: 'Boro' }))?.ok && !!(await finche(() => !b.cmp.mia))); await attesa(1600); b.filo.invia({ t: 'chat', canale: 'compagnia', testo: 'sono ancora qui' }); await attesa(1200); prova('e la chat non lo sente più', !detti(a, 'sono ancora qui') && !detti(c, 'sono ancora qui'));
  // vetrina e richiesta
  prova('Aria mette la Compagnia in vetrina', (await cmp(a, 'vetrina', { vetrina: { testo: 'Si gioca di sera', stile: 'tranquilla', orario: 'sera', lingua: 'it', livello: 1 } }))?.ok); const v = (await cmp(b, 'cerca', { testo: 'brma' }))?.dati?.righe ?? []; prova('Boro la trova e chiede', v[0]?.nome === nome && (await cmp(b, 'chiedi', { id: v[0].id }))?.ok); prova('Aria accoglie', !!(await finche(() => a.cmp.mia?.richieste)) && (await cmp(a, 'accogli', { nome: 'Boro' }))?.ok && !!(await finche(() => b.cmp.mia)));
  prova('comando a Cleo: Aria diventa Vice', (await cmp(a, 'comando', { nome: 'Cleo' }))?.ok && !!(await finche(() => c.cmp.mia?.grado === 0 && a.cmp.mia?.grado === 1)));
  // tutti scollegati, poi il server muore di colpo
  for (const x of [a, b, c]) x.filo.chiudi(); await attesa(3000); await spegni(true); await accendi(); a = await entra('Aria', 2); b = await entra('Boro', 1, 'ninja'); c = await entra('Cleo', 2, 'sciamana');
  prova('dopo un guasto e con tutti fuori la Compagnia è com’era', a.cmp.mia?.nome === nome && a.cmp.mia.quanti === 5 && a.cmp.mia.grado === 1 && c.cmp.mia?.grado === 0 && b.cmp.mia?.messaggio?.testo === 'Stasera al lago' && JSON.stringify(a.cmp.mia.stendardo) === JSON.stringify(STENDARDO)); prova('gli Aurei pagati restano pagati', a.stato.aurei === 50000, String(a.stato.aurei)); prova('la sigla torna sopra i nomi', (await finche(() => segno(a, c.io))) === 'BRMA');
  prova('il nome è ancora occupato', (await cmp(b, 'esci'))?.ok && (await cmp(b, 'prepara', { nome: 'BRACE MATTUTINA', sigla: 'NUOV', testo: '', stendardo: STENDARDO }))?.motivo === 'compagnia.nome_preso');
  prova('Cleo la scioglie: Aria, collegata, lo sa subito', (await cmp(c, 'sciogli'))?.ok && !!(await finche(() => !a.cmp.mia)) && !!(await finche(() => !segno(a, c.io)))); prova('il nome torna libero', (await cmp(b, 'prepara', { nome, sigla: 'BRMA', testo: '', stendardo: STENDARDO }))?.ok);
  for (const x of [a, b, c]) x.filo.chiudi(); const errori = log.split('\n').filter((l) => /error|errore|Uncaught/i.test(l)); prova('nessun errore nel registro del server', !errori.length, errori.slice(0, 3).join(' | ').slice(0, 600));
} catch (e) { sbagliate++; console.log('PROVA INTERROTTA', e, log.slice(-1500)); }
finally { await spegni(); rmSync(stato, { recursive: true, force: true }); }
console.log(sbagliate ? `\n${sbagliate} prove NON passate` : '\ntutte le prove passate'); process.exit(sbagliate ? 1 : 0);
