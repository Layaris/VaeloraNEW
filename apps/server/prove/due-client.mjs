// Prova vera del server: accende wrangler dev in locale, collega client veri (lo stesso rete.ts del gioco) e controlla tutto.
//   node apps/server/prove/due-client.mjs [cartella per lo stato temporaneo]
// Non tocca nessun account Cloudflare: le credenziali eventualmente presenti nell'ambiente non vengono passate.
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { randomBytes } from 'node:crypto';
import { build } from 'esbuild';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';
import { CHIUSURA, scriviComando, VERSIONE_RETE } from '../../../packages/sim/src/codifica/index.ts';

const PORTA = 8791, qui = fileURLToPath(new URL('..', import.meta.url)), stato = mkdtempSync(path.join(process.argv[2] ?? tmpdir(), 'zona-'));
const attesa = (ms) => new Promise((s) => setTimeout(s, ms)); let sbagliate = 0, w, log = '';
const prova = (nome, ok, nota = '') => { if (!ok) sbagliate++; console.log(`${ok ? 'sì ' : 'NO '} ${nome}${nota ? '  (' + nota + ')' : ''}`); };
const finche = async (f, ms = 8000) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(50)) { const r = await f(); if (r) return r; } return null; };
const rapporto = async (c = 1) => (await fetch(`http://127.0.0.1:${PORTA}/stato/valle_lumeria/${c}`)).json();

// (Lo stato sta in un'altra cartella: wrangler sorveglia quella del codice.) Il server si impacchetta una volta sola: wrangler dev si ricarica a ogni file salvato e durante la prova butterebbe fuori tutti.
await build({ entryPoints: [qui + 'src/index.ts'], outfile: stato + '/codice/server.mjs', bundle: true, format: 'esm', target: 'es2022', external: ['cloudflare:workers'], logLevel: 'error' });
async function accendi() {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CF_|CLOUDFLARE_)/.test(k)));
  w = spawn(process.execPath, [fileURLToPath(new URL('../../../node_modules/wrangler/bin/wrangler.js', import.meta.url)), 'dev', stato + '/codice/server.mjs', '--no-bundle', '--config', qui + 'wrangler.jsonc', '--local', '--port', PORTA, '--var', 'PROVA:1', '--persist-to', stato + '/dati', '--show-interactive-dev-session=false'], { cwd: qui, env: { ...env, WRANGLER_SEND_METRICS: 'false', /* wrangler non esce da questo computer */ CLOUDFLARE_CF_FETCH_ENABLED: 'false', X_LOCAL_OBSERVABILITY: 'false', CI: '1' }, detached: true });
  w.stdout.on('data', (d) => (log += d)); w.stderr.on('data', (d) => (log += d));
  if (!(await finche(async () => { try { await rapporto(); return true; } catch { return false; } }, 40000))) { console.log(log); throw new Error('wrangler dev non parte'); }
}
const spegni = async () => { if (!w) return; const f = new Promise((s) => w.on('exit', s)); try { process.kill(-w.pid, 'SIGINT'); } catch { return; } await Promise.race([f, attesa(5000)]); try { process.kill(-w.pid, 'SIGKILL'); } catch { /* già spento */ } w = null; };

function cliente(nome, gettone, classe = 'guerriero', zona = '/zona') {
  const c = { nome, viste: new Map(), stato: null, io: 0, conta: {}, note: [], legame: [], n: 0, foto: 0, benvenuti: 0, esiti: [] };
  c.filo = creaTrasportoRete(`ws://127.0.0.1:${PORTA}${zona}`, { gettone, stato: (s, m) => c.legame.push(m ? s + ':' + m : s) });
  c.filo.allaRicezione((e) => {
    c.conta[e.t] = (c.conta[e.t] ?? 0) + 1;
    if (e.t === 'benvenuto') { c.io = e.io; c.stato = e.stato; c.viste.clear(); c.benvenuti++; }
    else if (e.t === 'appare') c.viste.set(e.e.id, { ...e.e }); else if (e.t === 'sparisce') c.viste.delete(e.id);
    else if (e.t === 'foto') for (const r of e.righe) Object.assign(c.viste.get(r.id) ?? {}, { x: r.x, z: r.z, azione: r.azione });
    else if (e.t === 'stato') Object.assign(c.stato, e.stato); else if (e.t === 'esito') c.esiti.push(e); else if (e.t === 'annuncio') c.note.push(e.chiave);
  });
  c.entra = () => c.filo.invia({ t: 'entra', nome, classe, corpo: 'f', regno: 'solenne' });
  c.me = () => c.viste.get(c.io);
  /** come il gioco vero: un 'muovi' a ogni fotogramma, il trasporto ne lascia passare pochi */
  c.corri = async (dx, dz, ms) => { for (const t = Date.now(); Date.now() - t < ms; await attesa(16)) { const m = c.me(); if (m) c.filo.invia({ t: 'muovi', n: ++c.n, dx, dz, x: m.x, z: m.z }); } const m = c.me(); if (m) c.filo.invia({ t: 'muovi', n: ++c.n, dx: 0, dz: 0, x: m.x, z: m.z }); };
  c.entra(); return c;
}
const nemico = (c) => { const m = c.me(); return m && [...c.viste.values()].filter((e) => e.tipo === 'mostro' && e.azione !== 'morto').sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]; };
async function caccia(c, ms) {
  for (const t = Date.now(); Date.now() - t < ms;) {
    const m = c.me(), n = nemico(c); if (!m || !n || m.azione === 'morto') { if (m?.azione === 'morto') c.filo.invia({ t: 'rialzati', dove: 'villaggio' }); await attesa(300); continue; }
    const d = Math.hypot(n.x - m.x, n.z - m.z);
    if (d > 1.8) await c.corri((n.x - m.x) / d, (n.z - m.z) / d, Math.min(900, Math.max(120, (d - 1.2) / 5.8 * 1000)));
    else { c.filo.invia({ t: 'attacca', n: ++c.n, dir: Math.atan2(n.x - m.x, n.z - m.z), bersaglio: n.id }); for (const b of c.viste.values()) if (b.tipo === 'bottino' && Math.hypot(b.x - m.x, b.z - m.z) < 4) c.filo.invia({ t: 'raccogli', id: b.id }); await attesa(480); }
  }
}
const crudo = (zona = '/zona', v = VERSIONE_RETE) => new Promise((si, no) => { const s = new WebSocket(`ws://127.0.0.1:${PORTA}${zona}?v=${v}`); s.binaryType = 'arraybuffer'; s.fine = Promise.race([new Promise((f) => (s.onclose = (e) => f(e.code))), attesa(8000)]); s.onopen = () => si(s); s.onerror = () => no(new Error('non si apre')); });

try {
  await accendi();
  const ga = randomBytes(32).toString('hex'), gb = randomBytes(32).toString('hex');
  prova('la zona nasce spenta', !(await rapporto()).accesa);
  const a = cliente('Aria', ga), b = cliente('Bruno', gb, 'ninja');
  prova('due client entrano', !!(await finche(() => a.stato && b.stato)));
  prova('si vedono a vicenda', !!(await finche(() => a.viste.has(b.io) && b.viste.has(a.io))), `${b.viste.get(a.io)?.nome} e ${a.viste.get(b.io)?.nome}`);
  await b.corri(1, 0, 1500); await attesa(300);
  prova('uno vede l\'altro muoversi', a.viste.get(b.io)?.x > 5, 'x = ' + a.viste.get(b.io)?.x);
  a.filo.invia({ t: 'chat', canale: 'vicini', testo: 'ciao' }); prova('la chat arriva all\'altro', !!(await finche(() => b.conta.chat)));

  await Promise.all([a.corri(0.23, -0.97, 13500), b.corri(0.1, -0.99, 13500)]);
  const corsa = await rapporto();
  await Promise.all([caccia(a, 25000), caccia(b, 25000)]);
  const r = await rapporto();
  const tratto = (nome, x, y) => y.rete.map((l, i) => { const p = x?.rete[i], s = l.secondi - (p?.secondi ?? 0), d = (k) => (l[k] * l.secondi - (p ? p[k] * p.secondi : 0)) / s; console.log(`   ${nome}: al server ${d('messaggiInS').toFixed(1)} msg/s e ${d('byteInS').toFixed(0)} B/s, dal server ${d('messaggiOutS').toFixed(1)} msg/s e ${d('byteOutS').toFixed(0)} B/s (${s.toFixed(0)} s)`); return d('messaggiInS'); });
  console.log('MISURE per giocatore (senza le intestazioni di rete):'); const inCorsa = tratto('ingresso e corsa', null, corsa), inCaccia = tratto('caccia', corsa, r);
  console.log(`   zona: ${r.entita} entità, passo medio ${r.passi.mediaMs.toFixed(3)} ms, giro peggiore ${r.passi.peggiore} ms, passi persi ${r.passi.persi}`);
  prova('entrambi hanno guadagnato esperienza', a.stato.esp > 0 && b.stato.esp > 0, `${a.stato.esp} e ${b.stato.esp}`);
  prova('in corsa meno di 4 messaggi al secondo in arrivo, a caccia meno di 6', inCorsa.every((x) => x < 4) && inCaccia.every((x) => x < 6));

  const prima = structuredClone(a.stato), dove = { ...a.me() };
  a.filo.chiudi(); prova('chi esce sparisce dalla vista dell\'altro', !!(await finche(() => !b.viste.has(a.io), 34000)));
  const a2 = cliente('Aria', ga); await finche(() => a2.stato);
  const borsa = (s) => JSON.stringify(s.borsa.filter(Boolean));
  prova('rientra e ritrova livello, esperienza, Aurei', a2.stato?.livello === prima.livello && a2.stato.esp === prima.esp && a2.stato.aurei === prima.aurei, `livello ${a2.stato?.livello}, esp ${a2.stato?.esp}, Aurei ${a2.stato?.aurei}`);
  prova('rientra e ritrova la borsa e ciò che indossa', borsa(a2.stato) === borsa(prima) && JSON.stringify(a2.stato.indossato) === JSON.stringify(prima.indossato), `${a2.stato.borsa.filter(Boolean).length} oggetti in borsa, ${Object.keys(a2.stato.indossato).length} indossati`);
  await attesa(300); console.log('   punto di uscita', dove.x, dove.z, 'punto di rientro', a2.me()?.x, a2.me()?.z);

  const a3 = cliente('Aria', ga); await finche(() => a3.stato && a2.legame.at(-1) === 'chiuso:altrove');
  prova('secondo accesso con lo stesso conto: il primo viene chiuso e non riprova', a2.legame.at(-1) === 'chiuso:altrove' && a3.stato?.esp === a2.stato.esp, a2.note.join(','));
  // ---- cambio di canale (docs/21.8): 3 secondi, mai in combattimento, uno al minuto
  let a4, tCambio, vecchio = a3, rinvii = 0;
  for (let i = 0; i < 12; i++) {                                               // i mostri vicini possono tenerlo in combattimento: allora il server lo rimanda dov'era, e si riprova
    tCambio = Date.now(); a4 = cliente('Aria', ga, 'guerriero', '/zona/valle_lumeria/2'); await finche(() => a4.stato, 20000); tCambio = Date.now() - tCambio;
    if ((await rapporto(2)).giocatori === 1) break;
    if (a4.note.includes('rete.canale.combattimento')) rinvii++; vecchio = a4; await attesa(5000);
  }
  const [z1, z2] = (await finche(async () => { const q = [await rapporto(1), await rapporto(2)]; return q[0].giocatori === 1 && q[1].giocatori === 1 && vecchio.legame.at(-1) === 'chiuso:altrove' ? q : null; })) ?? [await rapporto(1), await rapporto(2)];
  prova('passaggio a un altro canale: la prima zona consegna il personaggio', vecchio.legame.at(-1) === 'chiuso:altrove' && a4.stato?.aurei === vecchio.stato?.aurei && z1.giocatori === 1 && z2.giocatori === 1, `Aurei ${vecchio.stato?.aurei} e ${a4.stato?.aurei}; canale 1: ${z1.giocatori}, canale 2: ${z2.giocatori}; rinvii per combattimento: ${rinvii}`);
  prova('il cambio di canale dura almeno 3 secondi', tCambio >= 3000, (tCambio / 1000).toFixed(1) + ' s');
  const a5 = cliente('Aria', ga, 'guerriero', '/zona/valle_lumeria/1'); await finche(() => a5.stato, 15000);
  prova('secondo cambio entro il minuto: resta nel canale 2 e legge perché', a5.note.includes('rete.canale.presto') && (await rapporto(1)).giocatori === 1 && (await rapporto(2)).giocatori === 1, a5.note.join());
  const a6 = cliente('Aria', ga); await finche(() => a6.stato, 15000);
  prova('chi rientra dalla porta principale torna nel suo canale, senza avvisi', !!a6.stato && !a6.note.length && (await rapporto(1)).giocatori === 1 && (await rapporto(2)).giocatori === 1, a6.legame.join(' > ')); a4 = a6;

  // ---- collegamenti aperti senza entrare: non tolgono il posto a chi gioca e si chiudono da soli
  const muti = []; for (let i = 0; i < 100; i++) muti.push(await crudo('/zona/valle_lumeria/1')); const tm = Date.now();
  for (const m of muti) m.chiusura = new Promise((k) => m.addEventListener('close', (e) => k(e.code)));
  const nuovo = cliente('Carla', randomBytes(32).toString('hex')); prova('con 100 collegamenti muti si entra lo stesso, nel canale 1', !!(await finche(() => nuovo.stato)) && (await rapporto(1)).giocatori === 2, nuovo.legame.join(' > '));
  // Metà manda il battito come il gioco vero, metà niente. Per chi non ha mai scritto wrangler in locale non chiude il cavo sotto, e Node aspetta: basta che il server l'abbia salutato.
  muti.forEach((m, i) => { if (i % 2) m.send('p'); }); const codici = await Promise.race([Promise.all(muti.filter((_, i) => i % 2).map((m) => m.chiusura)), attesa(26000)]);
  prova('i collegamenti muti li chiude il server', !!codici && codici.every((k) => k === CHIUSURA.riparti) && muti.every((m) => m.readyState >= 2) && (await rapporto(1)).linee === 2, `in ${((Date.now() - tm) / 1000).toFixed(0)} s, codici ${[...new Set(codici ?? ['nessuno'])]}, linee rimaste ${(await rapporto(1)).linee}`);
  nuovo.filo.chiudi(); prova('chi gioca non se ne accorge', b.legame.at(-1) === 'collegato' && a4.legame.at(-1) === 'collegato');

  // ---- client ostile
  const s = await crudo(); for (let i = 0; i < 15; i++) s.send(randomBytes(i * 7)); await attesa(300); prova('15 pacchetti a caso: il server resta in piedi e non caccia ancora', s.readyState === 1 && (await rapporto()).accesa);
  for (let i = 0; i < 10; i++) s.send('testo'); prova('oltre 20 messaggi rovinati: chiuso', (await s.fine) === 4003);
  const g = await crudo(); g.send(new Uint8Array(5000)); prova('messaggio oltre 4 KB: chiuso', (await g.fine) === 4003);
  const x = await crudo(); x.send(scriviComando({ t: 'entra', nome: 'Senza', classe: 'ninja', corpo: 'f', regno: 'solenne' })); prova('senza gettone non si entra', (await x.fine) === 4005);
  const nn = cliente('N0me<>', randomBytes(32).toString('hex')); prova('nome non valido: risposta chiara, niente attesa infinita', !!(await finche(() => nn.legame.at(-1) === 'chiuso:nome')), nn.note.join());
  const v = await crudo('/zona', 99); prova('versione sbagliata: chiuso con il suo codice', (await v.fine) === 4004);
  const vv = await crudo('/zona', '1'); prova('client di prima di questa versione: chiuso con lo stesso codice', (await vv.fine) === 4004);
  const f = await crudo(); for (let i = 0; i < 400; i++) f.send(scriviComando({ t: 'eco', ms: i })); prova('raffica di 400 messaggi: chiuso', (await f.fine) === 4003);
  const p = await crudo(); let pong = 0; p.onmessage = (e) => { if (e.data === 'P') pong++; }; p.send('p'); prova('battito con risposta automatica', !!(await finche(() => pong)));
  p.close();
  const nB = b.conta.foto; await b.corri(1, 0, 600); await attesa(200); prova('intanto il gioco dell\'altro continua', b.conta.foto > nB);

  // ---- caduta della linea: il server si spegne e riparte, il client rientra da solo
  b.filo.invia({ t: 'chat', canale: 'vicini', testo: 'salvami' }); const espB = b.stato.esp, ben = b.benvenuti; await attesa(1000);
  a4.filo.chiudi(); await attesa(1500);
  await spegni(); prova('server spento: il client se ne accorge', !!(await finche(() => b.note.includes('rete.persa'), 5000)));
  await accendi(); prova('server riacceso: il client rientra da solo', !!(await finche(() => b.benvenuti > ben, 20000)), b.legame.join(' > '));
  console.log(`   esperienza prima del guasto ${espB}, dopo ${b.stato.esp} (salvataggio a gruppi: si può perdere fino a 60 s)`);

  b.filo.chiudi(); const vuota = await finche(async () => { const q = await rapporto(); return !q.accesa && !q.timer ? q : null; }, 40000);
  prova('zona vuota = spenta, nessun timer', !!vuota, JSON.stringify(vuota));
  const errori = log.split('\n').filter((l) => /error|errore|Uncaught/i.test(l)); prova('nessun errore nel registro del server', !errori.length, errori.slice(0, 3).join(' | ').slice(0, 600));
} catch (e) { sbagliate++; console.log('PROVA INTERROTTA', e, log.slice(-1500)); }
finally { await spegni(); rmSync(stato, { recursive: true, force: true }); }
console.log(sbagliate ? `\n${sbagliate} prove NON passate` : '\ntutte le prove passate'); process.exit(sbagliate ? 1 : 0);
