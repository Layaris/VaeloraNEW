// Prova vera dell'accesso: accende wrangler dev in locale e fa tutto da fuori, come una pagina: ospite, e-mail finta, dispositivi, recupero, nomi unici, canali, magazzino del conto, chat, guasto.
//   node apps/server/prove/accesso.mjs      Non tocca nessun account Cloudflare.
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';

const PORTA = 8794, BASE = `http://127.0.0.1:${PORTA}`, qui = fileURLToPath(new URL('..', import.meta.url)), stato = mkdtempSync(path.join(tmpdir(), 'accesso-'));
const attesa = (ms) => new Promise((s) => setTimeout(s, ms)); let sbagliate = 0, w, log = '';
const prova = (nome, ok, nota = '') => { if (!ok) sbagliate++; console.log(`${ok ? 'sì ' : 'NO '} ${nome}${nota ? '  (' + nota + ')' : ''}`); };
const finche = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(50)) { const r = await f(); if (r) return r; } return null; };
await build({ entryPoints: [qui + 'src/index.ts'], outfile: stato + '/codice/server.mjs', bundle: true, format: 'esm', target: 'es2022', external: ['cloudflare:workers'], logLevel: 'error' });
async function accendi() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CF_|CLOUDFLARE_)/.test(k)));
  w = spawn(process.execPath, [fileURLToPath(new URL('../../../node_modules/wrangler/bin/wrangler.js', import.meta.url)), 'dev', stato + '/codice/server.mjs', '--no-bundle', '--config', qui + 'wrangler.jsonc', '--local', '--port', String(PORTA), '--inspector-port', '9294', '--var', 'PROVA:1', '--var', 'CANALI:2', '--persist-to', stato + '/dati'], { env: { ...env, WRANGLER_SEND_METRICS: 'false', /* wrangler non esce da questo computer */ CLOUDFLARE_CF_FETCH_ENABLED: 'false', X_LOCAL_OBSERVABILITY: 'false', CI: '1' }, detached: true });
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
  c.filo.allaRicezione((e) => { if (e.t === 'benvenuto') { c.io = e.io; c.stato = e.stato; c.viste.clear(); } else if (e.t === 'stato') Object.assign(c.stato, e.stato); else if (e.t === 'appare') c.viste.set(e.e.id, e.e); else if (e.t === 'sparisce') c.viste.delete(e.id); else if (e.t === 'esito') c.esiti.push(e); else if (e.t === 'chat') c.chat.push(e); else if (e.t === 'annuncio') c.note.push(e.chiave); });
  c.filo.invia({ t: 'entra', nome, classe, corpo: 'f', regno: 'solenne' }); return c;
}
try {
  await accendi();
  const g = await chiama('ospite', { dispositivo: d('telefono') }); prova('ospite: il conto nasce', g.stato === 200 && g.gettone?.length === 54 && g.cors === 'http://localhost:5173');
  const a = cliente('Aria', g.gettone); prova('ospite: si gioca', !!(await finche(() => a.stato)));
  const f = cliente('Falso', g.gettone.slice(0, -4) + 'AAAA'); prova('gettone falso: fuori', !!(await finche(() => f.legame.at(-1) === 'chiuso:gettone')), f.note.join());
  const g2 = await chiama('ospite', { dispositivo: d('altro') }), ladro = cliente('ARIA', g2.gettone, undefined, 'ninja'); prova('il nome è già di un altro: risposta chiara', !!(await finche(() => ladro.legame.at(-1) === 'chiuso:nome_preso')), ladro.note.join());
  const b = cliente('Boro', g2.gettone); await finche(() => b.stato);

  const canali = await fetch(BASE + '/canali/valle_lumeria').then((r) => r.json()); prova('elenco dei canali con quanti ci giocano', canali.canali.length === 1 && canali.canali[0].giocatori === 2 && !canali.canali[0].affollato, JSON.stringify(canali));

  a.filo.invia({ t: 'chat', canale: 'vicini', testo: 'parola brutta' }); await finche(() => b.chat.length); b.filo.invia({ t: 'segnala', op: 'seg-1', nome: 'Aria', perche: 'insulti' }); b.filo.invia({ t: 'ignora', op: 'ign-1', nome: 'Aria', si: true });
  prova('segnalare e ignorare rispondono', !!(await finche(() => b.esiti.some((e) => e.op === 'seg-1' && e.ok) && b.esiti.some((e) => e.op === 'ign-1' && e.ok))));
  const seg = await fetch(BASE + '/stato/moderazione').then((r) => r.json()); prova('la segnalazione arriva con i messaggi', seg[0]?.contro === 'Aria' && seg[0].messaggi.at(-1)?.testo === 'parola brutta', JSON.stringify(seg[0]));
  await fetch(BASE + '/stato/moderazione', { method: 'POST', body: JSON.stringify({ id: seg[0].id, nome: 'Aria', decisione: 'ora', motivo: 'insulti' }) }); await attesa(1600); a.filo.invia({ t: 'chat', canale: 'gruppo', testo: 'ci sono?' }); prova('silenzio di un’ora deciso da una persona', !!(await finche(() => a.note.includes('rete.muto'))));

  // cambio di canale (docs/21.8): 3 secondi, il personaggio arriva tutto intero, uno al minuto
  prova('si sa in che canale si è', a.filo.canale() === 1 && b.filo.canale() === 1); const prima = JSON.stringify(b.stato.borsa), da = Date.now(); b.stato = null; b.filo.cambiaCanale(2);
  prova('si passa al canale 2 in tre secondi con la stessa borsa', !!(await finche(() => b.stato && b.filo.canale() === 2)) && Date.now() - da >= 2900 && JSON.stringify(b.stato.borsa) === prima && b.note.includes('rete.canale.fatto'), `${Date.now() - da} ms`);
  b.filo.invia({ t: 'chat', canale: 'privato', a: 'Aria', testo: 'sono di là' }); prova('un sussurro arriva da un canale all’altro', !!(await finche(() => a.chat.some((e) => e.canale === 'privato' && e.da === 'Boro' && e.testo === 'sono di là') && b.chat.some((e) => e.a === 'Aria'))));
  const dopo = await finche(async () => { const l = (await fetch(BASE + '/canali/valle_lumeria').then((r) => r.json())).canali; return l[1].giocatori === 1 && l[0].giocatori === 1 && l; }); prova('i conteggi dei canali seguono', !!dopo, JSON.stringify(dopo));
  b.stato = null; b.filo.cambiaCanale(1); prova('un secondo cambio subito: si resta e si dice perché', !!(await finche(() => b.stato && b.note.includes('rete.canale.presto'))) && b.filo.canale() === 2, b.note.join());

  const c = await chiama('codice', { email: 'prova@posta.it' }), s = await chiama('entra', { email: 'prova@posta.it', codice: c.prova, dispositivo: d('telefono') }, g.gettone);
  prova('l’ospite si collega a un’e-mail e tiene il suo conto', s.gettone?.slice(0, 22) === g.gettone.slice(0, 22) && s.nuovo === true);
  const rec = await chiama('nuovo-recupero', {}, s.gettone), v = await chiama('conto', {}, s.gettone); prova('il conto si vede: personaggi, dispositivi, avvisi', v.email === 'p•••@p•••.it' && v.personaggi[0]?.nome === 'Aria' && v.dispositivi.length === 1 && v.recupero === true, JSON.stringify(v).slice(0, 300));
  prova('il codice nel registro del server è di prova e l’indirizzo è mascherato', log.includes('[posta di prova] p•••@p•••.it codice') && !log.includes('prova@posta.it'));

  // guasto: il server muore di colpo un attimo dopo che la risposta è arrivata
  const aurei = a.stato.aurei, livello = a.stato.livello; await attesa(1500); await spegni(true); await accendi();
  const a2 = cliente('Aria', s.gettone); prova('dopo il guasto si rientra con il gettone nuovo e il personaggio è quello', !!(await finche(() => a2.stato, 15000)) && a2.stato.aurei === aurei && a2.stato.livello === livello, `Aurei ${a2.stato?.aurei}, livello ${a2.stato?.livello}`);
  const r = await chiama('recupero', { codice: rec.recupero, dispositivo: d('nuovo') }); prova('codice di recupero: si entra da un dispositivo nuovo', r.gettone?.slice(0, 22) === g.gettone.slice(0, 22) && r.recupero !== rec.recupero);
  prova('chi stava giocando con il vecchio dispositivo esce subito', !!(await finche(() => a2.legame.at(-1) === 'chiuso:gettone')), a2.legame.join(' > ')); prova('il codice usato non vale più', (await chiama('recupero', { codice: rec.recupero, dispositivo: d('nuovo') })).motivo === 'recupero_sbagliato');
  let ultimo; for (let i = 0; i < 12; i++) ultimo = await chiama('ospite', { dispositivo: d('robot') }); prova('troppi conti dallo stesso indirizzo: si aspetta', ultimo.stato === 429 && ultimo.motivo === 'troppe_prove', `tra ${ultimo.tra} s`);
  for (const x of [a, b, a2, f, ladro]) x.filo.chiudi(); const errori = log.split('\n').filter((l) => /error|errore|Uncaught/i.test(l)); prova('nessun errore nel registro del server', !errori.length, errori.slice(0, 3).join(' | ').slice(0, 600));
} catch (e) { sbagliate++; console.log('PROVA INTERROTTA', e, log.slice(-1500)); }
finally { await spegni(); rmSync(stato, { recursive: true, force: true }); }
console.log(sbagliate ? `\n${sbagliate} prove NON passate` : '\ntutte le prove passate'); process.exit(sbagliate ? 1 : 0);
