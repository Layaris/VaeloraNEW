// Il server vero (apps/server/src/index.ts, tutti i Durable Object) acceso dentro a Node invece che dentro al motore di Cloudflare. Lo accende tools/b/prova-carico.mjs.
// Perché: sul motore di Cloudflare l'orologio sta fermo mentre si calcola, quindi quanto dura un passo non si può misurare; e qui il processo si può uccidere di colpo e riaccendere sugli stessi archivi.
// Ogni oggetto ha il suo archivio SQLite su disco, come là. Le chiamate fra oggetti sono copie, come là. Solo 127.0.0.1.
// Uso interno: node server.mjs <codice impacchettato> <cartella degli archivi> <porta>
import { createServer } from 'node:http'; import { mkdirSync, readdirSync } from 'node:fs'; import { DatabaseSync } from 'node:sqlite'; import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';
const [codice, cartella, porta] = process.argv.slice(2), adesso = () => performance.now();

// ---- quello che dà la piattaforma
class Vera extends Response { constructor(corpo, init) { if (init?.status === 101) { super(null, { status: 200 }); this.webSocket = init.webSocket; } else super(corpo, init); } }
globalThis.Response = Vera;
class Filo { // il capo del collegamento che resta al server
  #ws = null; #coda = []; #nota = null; sentitoA = null; oggetto = null; chiuso = false;
  attacca(ws) { this.#ws = ws; for (const f of this.#coda.splice(0)) f(ws); }
  accept() {} send(b) { if (this.chiuso) throw new Error('chiuso'); this.#fai((ws) => ws.send(b)); } close(c, m) { if (this.chiuso) return; this.chiuso = true; this.#fai((ws) => ws.close(c, m)); }
  #fai(f) { if (this.#ws) f(this.#ws); else this.#coda.push(f); } get attesa() { return this.#ws?.bufferedAmount ?? 0; }
  serializeAttachment(v) { this.#nota = structuredClone(v); } deserializeAttachment() { return structuredClone(this.#nota); }
}
globalThis.WebSocketPair = class { constructor() { const f = new Filo(); this[0] = f; this[1] = f; } };
globalThis.WebSocketRequestResponsePair = class { constructor(domanda, risposta) { this.domanda = domanda; this.risposta = risposta; } };
const fili = new Set(); let scritture = 0;
function contesto(classe, nome) {
  const db = new DatabaseSync(`${cartella}/${classe}/${encodeURIComponent(nome)}.sqlite`), pronte = new Map(); let dentro = 0, automatica = null; db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = OFF');
  const exec = (t, ...v) => { let s = pronte.get(t); if (!s) { s = db.prepare(t); if (!/^\s*(create|drop|alter)/i.test(t)) pronte.set(t, s); } if (!/^\s*select/i.test(t)) scritture++; const l = s.all(...v); return { toArray: () => l, one: () => l[0], rowsWritten: 0 }; };
  return { chiudi: () => db.close(), id: { name: nome, toString: () => nome }, waitUntil() {}, storage: { async deleteAll() { for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all()) db.exec(`DROP TABLE "${name}"`); pronte.clear(); }, sql: { exec }, transactionSync(f) { const s = 'p' + dentro++; db.exec('SAVEPOINT ' + s); try { const r = f(); db.exec('RELEASE ' + s); return r; } catch (e) { db.exec(`ROLLBACK TO ${s}; RELEASE ${s}`); throw e; } finally { dentro--; } } },
    acceptWebSocket(f) { f.oggetto = oggetti.get(classe + '/' + nome); fili.add(f); }, getWebSockets: () => [...fili].filter((f) => f.oggetto === oggetti.get(classe + '/' + nome)), setWebSocketAutoResponse(p) { automatica = p; }, get automatica() { return automatica; }, getWebSocketAutoResponseTimestamp: (f) => (f.sentitoA === null ? null : new Date(f.sentitoA)) };
}
const oggetti = new Map(), CLASSI = { ZONA: 'Zona', CONTO: 'Conto', INDICE: 'Indice', FRENO: 'Freno', POSTA: 'Posta', MODERAZIONE: 'Moderazione', PRESENZE: 'Presenze', MERCATO: 'Mercato', COMPAGNIE: 'Compagnie' }, env = { PROVA: '1', CONSIGLIATI_PER_CANALE: '1000', CANALI: '10', ORIGINI: '' };
let gioco; function prendi(classe, nome) { const k = classe + '/' + nome; let o = oggetti.get(k); if (!o) { const c = contesto(classe, nome); o = new gioco[classe](c, env); o.contesto = c; oggetti.set(k, o); } return o; }
for (const [dove, classe] of Object.entries(CLASSI)) { mkdirSync(`${cartella}/${classe}`, { recursive: true }); env[dove] = { getByName: (nome) => new Proxy({}, { get: (_, che) => (che === 'then' ? undefined : async (...v) => { await null; const o = prendi(classe, nome); if (che === 'fetch') return o.fetch(...v); const r = await o[che](...structuredClone(v)); return structuredClone(r); }) }) }; }

// ---- il perito: guarda da fuori ogni mondo che si accende. Non cambia niente: conta
const mondi = [], firme = new Map(), guai = [], volte = new Map(), cassa = new Map(); /** millisecondi di processore di ogni passo: quando la macchina è divisa con altri programmi l'orologio conta anche le attese, questo no */ let calcolo = []; let doppie = 0;
const soldi = (n) => { let c = cassa.get(n); if (!c) cassa.set(n, (c = { q: 0 })); return c; };
const guaio = (t) => { if (guai.length < 200) guai.push(t); };
const cose = (st) => [...st.borsa, ...(st.taschino ?? []), ...(st.magazzino ?? []), ...Object.values(st.indossato)].filter(Boolean).map((o) => `${o.uid}x${o.quanti} ${o.id}`).sort();
const firma = (st) => JSON.stringify([st.livello, st.esp, st.aurei, st.pozioni, st.missioni ?? [], st.cacciaFatta ?? 0, cose(st)]);
globalThis.__mondo = (s) => {
  for (let i = mondi.length; i--;) if (!mondi[i].mondo.giocatori.size) mondi.splice(i, 1);   // quelli spenti: a tenerli qui sembrerebbe che la memoria cresca
  mondi.push(s); const g = s.mondo.s.giocatore, { aurei } = g, { esci, entra, comando } = s;
  g.aurei = (e, q) => { const si = aurei(e, q); if (si !== false) soldi(e.nome).q += Math.round(q); return si; };
  const { passo } = s; s.passo = () => { const c = process.cpuUsage(); passo(); const d = process.cpuUsage(c); if (calcolo.length < 5000) calcolo.push((d.user + d.system) / 1000); };
  s.esci = (id) => { const e = s.mondo.giocatori.get(id), r = esci(id); if (e && r) firme.set(e.nome, firma(r.stato)); return r; };
  s.entra = (c, salvato) => { if ([...s.mondo.giocatori.values()].some((x) => x.nome === c.nome)) guaio(`${c.nome} è entrato due volte`); const prima = firme.get(c.nome), banco = structuredClone(salvato?.stato.bancarella), id = entra(c, salvato), e = s.mondo.giocatori.get(id); if (prima && prima !== firma(e.g.stato) && !dalBanco(prima, e.g.stato, banco)) guaio(`${c.nome} è rientrato diverso da com'era uscito: ${scarto(prima, firma(e.g.stato))}`); return id; };
  s.comando = (id, c) => { if (c.op && volte.size > 200_000) volte.clear(); if (c.op) { const k = `${s.mondo.giocatori.get(id)?.nome}/${c.op}`, n = (volte.get(k) ?? 0) + 1; volte.set(k, n); if (n > 1) { doppie++; guaio(`operazione fatta ${n} volte: ${k} ${c.t}`); } } return comando(id, c); };
};
/** Chi ha la bancarella può ritrovare più di quello che aveva: proprio gli Aurei venduti mentre non c'era, e la roba rimasta se nel frattempo si è chiusa. Niente di meno e niente d'altro */
const dalBanco = (prima, st, b) => { if (!b) return false; const p = JSON.parse(prima), q = JSON.parse(firma(st)), piu = q[2] - p[2], in_ = Math.round(b.incasso ?? 0); if (piu !== 0 && piu !== in_) return false; const conta = (l) => { const m = {}; for (const x of l) { const [, u, n] = /^(.*)x(\d+) /.exec(x); m[u] = (m[u] ?? 0) + +n; } return m; }, A = conta(p[6]), B = conta(q[6]), M = {}; for (const { oggetto: o } of b.merce ?? []) M[o.uid] = (M[o.uid] ?? 0) + o.quanti; if (Object.keys({ ...A, ...B }).some((u) => { const d = (B[u] ?? 0) - (A[u] ?? 0); return d !== 0 && d !== M[u]; })) return false; p[2] = q[2]; p[6] = q[6]; return JSON.stringify(p) === JSON.stringify(q); };
/** dove due firme cominciano a essere diverse */ const scarto = (a, b) => { const [x, y] = [a, b].map((t) => JSON.parse(t).map((v) => (Array.isArray(v) ? v : [v])).flat().map((v) => JSON.stringify(v))); return `${x.filter((v) => !y.includes(v)).join(' ')} -> ${y.filter((v) => !x.includes(v)).join(' ')}`; };
const sim = () => mondi.findLast((s) => s.mondo.giocatori.size) ?? null, trova = (nome) => { for (const s of mondi) for (const e of s.mondo.giocatori.values()) if (e.nome === nome) return { s, e }; return null; };
/** quanto ha fatto in tutto, livelli compresi */ const espTotale = (st) => { let t = st.esp; for (let l = 1; l < st.livello; l++) t += gioco.espLivello(l); return t; };
const scheda = (e, s) => { const st = e.g.stato, gr = s.mondo.s.gruppo.stato(e); return { nome: e.nome, id: e.id, x: e.x, z: e.z, morto: !!e.morto, livello: st.livello, esp: espTotale(st), salire: st.espPerSalire, aurei: st.aurei, cassa: soldi(e.nome).q, missioni: st.missioni ?? [], cacce: st.cacciaFatta ?? 0, cose: cose(st), gruppo: gr ? gr.membri.map((m) => m.nome).sort() : [], capo: gr ? s.mondo.giocatori.get(gr.capo)?.nome : null, lotta: s.mondo.s.combattimento.inCombattimento(e) }; };
const VESTI = { guerriero: ['spada', 'corazza', 'scudo'], ninja: ['arco', 'tenuta', 'faretra'], sciamana: ['campana', 'veste', 'catalizzatore'], eclissario: ['spada', 'giaco_oscuro', 'catalizzatore'] }, VIE = { guerriero: 'via_lama', ninja: 'via_arco', sciamana: 'via_fulmine', eclissario: 'via_lama_oscura' };
/** un personaggio di prova già cresciuto, al suo posto di caccia o al mercato, con tre cose segnate e qualche Aureo */
function dota({ nome, livello, x, z, cacce }) {
  const t = trova(nome); if (!t) return null; const { s, e } = t, g = s.mondo.s.giocatore, st = e.g.stato, grado = Math.max(1, Math.floor(livello / 5) * 5), [arma, veste, mano] = VESTI[st.classe], pezzo = (posto, che, l = grado) => ({ uid: `${posto}@${nome}`, id: `${che}_${l}`, quanti: 1, piu: 4, rarita: 'comune', livello: l });
  while (st.livello < livello) g.esperienza(e, st.espPerSalire); for (const [p, c] of [['arma', arma], ['armatura', veste], ['mano2', mano], ['elmo', 'elmo'], ['stivali', 'stivali'], ['bracciali', 'bracciali'], ['collana', 'collana']]) if (gioco.CATALOGO.has(`${c}_${grado}`)) st.indossato[p] = pezzo(p, c);
  st.borsa.fill(null); for (let i = 0; i < 3; i++) st.borsa[i * 15] = { uid: `segnata-${i}@${nome}`, id: 'collana_5', quanti: 1, piu: i, rarita: 'comune', livello: 5 }; st.borsa[45] = { uid: `pila@${nome}`, id: 'tonico_del_vento', quanti: 60, piu: 0, rarita: 'comune', livello: 1 }; g.aurei(e, 5000 - st.aurei); soldi(nome).q = 5000; st.pozioni.vita = st.pozioni.mana = 60; if (cacce) st.cacciaFatta = cacce;
  for (const p of s.mondo.mappa.png) { if (st.via || livello < 5) break; e.x = p.x; e.z = p.z; s.comando(e.id, { t: 'via', id: VIE[st.classe] }); }   // la Via si sceglie dal suo Maestro
  g.ricalcola(e); e.vita = e.vitaMax; e.x = x; e.z = z; st.missioni = []; s.mondo.sporca(e, 'borsa', 'indossato', 'pozioni', 'missioni', 'cacciaFatta'); s.mondo.manda({ t: 'correggi', n: e.g.n, x, z }, { solo: e.id }); return scheda(e, s);
}
/** quello che è scritto negli archivi, con tutti fuori: ogni cosa in un posto solo, il registro che torna */
async function scritto() {
  for (const f of readdirSync(cartella + '/Zona').filter((x) => x.endsWith('.sqlite'))) prendi('Zona', decodeURIComponent(f.slice(0, -7))).apri(); for (let i = 0; i < 100; i++) { await new Promise((f) => setTimeout(f, 50)); if (![...oggetti].some(([k, o]) => k.startsWith('Zona/') && o.contesto.storage.sql.exec('SELECT 1 FROM diario LIMIT 1').toArray().length)) break; }   // il diario si consegna da solo
  const righe = [], dove = new Map(), sbagli = [], mio = (o, chi, c) => { if (!o) return; if (dove.has(o.uid)) { doppi++; sbagli.push(`${o.uid} sta da ${dove.get(o.uid)} e da ${chi}`); } dove.set(o.uid, chi); c[o.id] = (c[o.id] ?? 0) + o.quanti; }, foglio = (zona, g, k) => { const t = prendi('Zona', zona).contesto.storage.sql.exec('SELECT testo FROM foglio WHERE genere = ? AND chiave = ?', g, k).toArray()[0]?.testo; return t ? JSON.parse(t) : null; }; let doppi = 0;
  for (const f of readdirSync(cartella + '/Conto').filter((x) => x.endsWith('.sqlite'))) {
    const c = prendi('Conto', decodeURIComponent(f.slice(0, -7))), no = await c.controlla(); sbagli.push(...no); if (c.sql('SELECT 1 FROM proprietario').length) sbagli.push('ancora preso da una zona: ' + f.slice(0, 12)); const mag = c.cose() ?? [];
    for (const { chiave } of c.sql('SELECT chiave FROM personaggio')) {
      const sc = c.scheda(chiave), st = sc.salvato.stato, cose = {}, riga = { nome: st.nome, livello: st.livello, esp: espTotale(st), aurei: st.aurei, cassa: soldi(st.nome).q, missioni: st.missioni ?? [], cacce: st.cacciaFatta ?? 0, sospesi: 0, cose }; righe.push(riga);
      for (const o of [...st.borsa, ...(st.taschino ?? []), ...mag, ...Object.values(st.indossato)]) mio(o, st.nome, cose);
      // la bancarella aperta vale quella della zona; le compere da lontano a metà valgono come dice la zona che vende (apps/server/src/bancarelle.ts)
      const b = sc.banco ? foglio(sc.banco.zona, 'banco', st.nome.toLowerCase())?.stato : st.bancarella; riga.sospesi += b?.incasso ?? 0; for (const v of b?.merce ?? []) mio(v.oggetto, 'banco di ' + st.nome, cose);
      for (const x of sc.compere ?? []) { const f = x.oggetto ? { ok: true, oggetto: x.oggetto } : foglio(x.zona, 'compera', x.id); if (f?.ok) mio(f.oggetto, 'in arrivo a ' + st.nome, cose); else riga.sospesi += x.costo; }
    }
  }
  for (const f of readdirSync(cartella + '/Zona').filter((x) => x.endsWith('.sqlite'))) { const nome = decodeURIComponent(f.slice(0, -7)), z = prendi('Zona', nome); z.apri(); const n = z.contesto.storage.sql.exec('SELECT COUNT(*) AS n FROM diario').toArray()[0].n; if (n) sbagli.push(`nel diario di ${nome} restano ${n} righe`); }
  return { righe, segnate: [...dove].filter(([u]) => u.startsWith('segnata-')).map(([u, d]) => [u, d]), doppi, sbagli, vendite: vendite() };
}
/** le vendite scritte: tasse e commissioni sono gli unici Aurei che escono */ function vendite() { const l = new Map(); const metti = (v) => l.set(v.id, v); for (const v of prendi('Mercato', 'tutto').sql('SELECT * FROM vendita')) metti(v); for (const [k, o] of oggetti) if (k.startsWith('Zona/')) for (const { testo } of o.contesto.storage.sql.exec("SELECT testo FROM foglio WHERE genere = 'notizia'").toArray()) { const n = JSON.parse(testo); if (n.vendita) metti(n.vendita); } return [...l.values()].map((v) => ({ da: v.da, a: v.a, prezzo: v.prezzo, usciti: v.tassa + v.commissione })); }
let chiusa = process.argv.includes('--chiusa'), prima = { t: adesso(), cpu: process.cpuUsage(), scritture: 0 };
const PROVA = {
  verita: () => mondi.flatMap((s) => [...s.mondo.giocatori.values()].map((e) => scheda(e, s))),
  dota: (l) => l.map(dota), scritto,
  /** a porta chiusa nessuno entra: si guardano gli archivi dopo una caduta, prima che qualcuno li cambi */ porta(si) { chiusa = !si; return true; },
  /** posti liberi per le bancarelle, a più di 3 metri uno dall'altro e dalle persone del villaggio */
  posti() { const P = gioco.DATI.commercio.bancarella.dove.find((d) => d.mappa === 'valle_lumeria').posti, m = gioco.caricaMappa('valle_lumeria'), l = []; for (const p of P) for (let x = -p.raggio; x <= p.raggio; x += 0.5) for (let z = -p.raggio; z <= p.raggio; z += 0.5) { const q = { x: p.x + x, z: p.z + z }; if (Math.hypot(x, z) < p.raggio - 0.4 && m.png.every((n) => Math.hypot(n.x - q.x, n.z - q.z) > 3.3) && l.every((n) => Math.hypot(n.x - q.x, n.z - q.z) > 3.3)) l.push(q); } return l; },
  /** quanto occupa: dopo aver buttato via quello che non serve più a nessuno */
  /** a mondo vuoto il perito dimentica le operazioni già contate: la sua memoria non deve sembrare quella del gioco */ memoria() { if (!fili.size) volte.clear(); globalThis.gc?.(); globalThis.gc?.(); const m = process.memoryUsage(); return { vivi: m.heapUsed / 1e6, fuori: (m.external + m.arrayBuffers) / 1e6, rss: m.rss / 1e6, oggetti: oggetti.size, fili: fili.size, mondi: mondi.length, entita: mondi.reduce((n, x) => n + x.mondo.entita.size, 0), firme: firme.size, volte: volte.size }; },
  /** chiusi quelli che non servono: un conto senza nessuno dentro, su Cloudflare, dorme e si butta via. Qui si fa a mano */
  dormono() { let n = 0; for (const [k, o] of oggetti) if (/^(Conto|Indice|Freno|Posta)\//.test(k)) { oggetti.delete(k); o.contesto.chiudi(); n++; } return n; },
  /** dopo un'accensione: la cassa riparte da quello che ognuno ha adesso */
  azzera() { for (const s of mondi) for (const e of s.mondo.giocatori.values()) soldi(e.nome).q = e.g.stato.aurei; return true; },
  misure(zona = 'valle_lumeria/1') {
    const r = oggetti.get('Zona/' + zona)?.stanza?.rapporto() ?? { accesa: false, giocatori: 0, linee: 0 }, t = adesso(), cpu = process.cpuUsage(prima.cpu), s = (t - prima.t) / 1000, m = process.memoryUsage();
    const nomi = new Set(), due = mondi.flatMap((q) => [...q.mondo.giocatori.values()]).filter((e) => nomi.size === nomi.add(e.nome).size).map((e) => e.nome); for (const n of due) guaio('due volte nel mondo: ' + n);
    const q = calcolo.sort((x, y) => x - y), a = (k) => q[Math.min(q.length - 1, Math.floor(q.length * k))] ?? 0; calcolo = [];
    const v = { zona: { ...r, rete: undefined }, calcolo: { media: q.reduce((x, y) => x + y, 0) / (q.length || 1), p95: a(0.95), p99: a(0.99), massimo: a(1) }, tipi: Object.fromEntries(Object.entries(Object.groupBy(sim()?.mondo.entita.values() ?? [], (e) => e.tipo)).map(([k, l]) => [k, l.length])), secondi: s, cpu: (cpu.user + cpu.system) / 1e6 / s, mb: m.rss / 1e6, vivi: m.heapUsed / 1e6, scritture: (scritture - prima.scritture) / s, attesa: Math.max(0, ...[...fili].map((f) => f.attesa)), guai: guai.splice(0), doppie }; prima = { t, cpu: process.cpuUsage(), scritture }; return v;
  },
};

// ---- acceso
gioco = await import(pathToFileURL(codice)); console.log = () => {};
const corpo = async (r) => { let t = ''; for await (const p of r) t += p; return t ? JSON.parse(t) : undefined; }, wss = new WebSocketServer({ noServer: true, perMessageDeflate: false });
const http = createServer(async (r, w) => { try { const [, che, cosa] = r.url.split('/'); if (che === 'prova') return w.end(JSON.stringify((await PROVA[cosa](await corpo(r))) ?? null)); const q = await gioco.default.fetch(new Request('http://127.0.0.1' + r.url, { method: r.method }), env); w.statusCode = q.status; w.end(await q.text()); } catch (e) { w.statusCode = 500; w.end(String(e?.stack ?? e)); } });
http.on('upgrade', async (r, presa, testa) => {
  if (chiusa) return presa.destroy();
  try {
    const q = await gioco.default.fetch(new Request('http://127.0.0.1' + r.url, { headers: { upgrade: 'websocket' } }), env), f = q.webSocket; if (!f) return presa.end(`HTTP/1.1 ${q.status} no\r\n\r\n`);
    wss.handleUpgrade(r, presa, testa, (ws) => {
      ws.binaryType = 'arraybuffer'; f.attacca(ws); const o = f.oggetto; if (!o) return; const dopo = (p) => { if (p?.catch) p.catch((e) => console.error('oggetto', e)); };
      ws.on('message', (d, binario) => { if (f.chiuso) return; const v = binario ? d : Buffer.from(d).toString(), a = o.contesto.automatica; if (a && v === a.domanda) { f.sentitoA = Date.now(); return ws.send(a.risposta); } dopo(o.webSocketMessage(f, v)); });
      ws.on('close', (c) => { f.chiuso = true; fili.delete(f); dopo(o.webSocketClose(f, c)); }); ws.on('error', () => {});
    });
  } catch (e) { console.error('ingresso', e); presa.destroy(); }
});
process.on('uncaughtException', (e) => { console.error('ROTTO', e); process.exit(1); });
process.stdin.resume().on('end', () => process.exit(0));   // chi l'ha acceso non c'è più
http.listen(+porta, '127.0.0.1', () => process.stdout.write('pronto\n'));
