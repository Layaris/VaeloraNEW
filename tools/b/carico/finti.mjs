// Un processo di giocatori finti dietro a una rete lenta. Li comanda tools/b/prova-carico.mjs: qui dentro ogni finto usa il client di rete vero del gioco.
import { randomBytes } from 'node:crypto';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';
import { creaFinto } from '../../../packages/sim/src/prove/finto.ts';
import { LENTA, PESSIMA, ReteLenta, conta, linea } from './rete-lenta.mjs';
const url = process.argv[2], dorme = (ms) => new Promise((r) => setTimeout(r, ms)), ora = () => performance.now(), caso = (n) => Math.floor(Math.random() * n), fili = new Map(), fermi = new Map(), tutti = new Map(); let n = 0;
globalThis.WebSocket = class extends ReteLenta { constructor(u) { super(u); const f = new URL(u).searchParams.get('f'); fili.set(f, this); if ((fermi.get(f) ?? 0) > ora()) setTimeout(() => this.taglia(), 80); } };

function nasce(o) {
  const g = { ...o, eco: [], echi: 0, lottaFino: 0, rientri: [], errori: 0, taglio: null, colpi: 0, scambi: 0, cacce: 0, affari: 0, negati: {}, patto: null, invito: null, fine: null, aspetta: new Map(), chiuso: '', ultimoColpo: 0 }, opz = { nome: o.nome, classe: o.classe, meta: o.meta, sopra: 6 };
  g.gettone = randomBytes(32).toString('hex'); tutti.set(o.nome, g); g.f = creaFinto((c) => { if (c.t === 'attacca' || c.t === 'abilita') { g.colpi++; g.ultimoColpo = ora(); } g.t.invia(c); }, opz); g.opz = opz; collega(g); return g;
}
/** apre il collegamento, o lo riapre con lo stesso conto dopo un'uscita */
function collega(g) {
  const o = g, f = g.f; g.chiuso = ''; const t = (g.t = creaTrasportoRete(`${url}?f=${encodeURIComponent(o.nome)}`, { gettone: g.gettone, stato: (s, m) => { if (s === 'chiuso') g.chiuso = m ?? 'chiuso'; if (s === 'riprovo' && !g.taglio) g.taglio = { che: 'caduta', quando: ora() }; } }));
  t.allaRicezione((e) => { try {
    if (e.t === 'colpo' && (e.a === f.io || e.da === f.io)) g.lottaFino = ora() + 5000; if (e.t === 'eco') { g.echi++; g.eco.push(ora() - e.ms); } else if (e.t === 'esito') { if (!e.ok) { const k = `${/-\w+-/.test(e.op) ? 'operazione' : e.op}: ${e.motivo}`; g.negati[k] = (g.negati[k] ?? 0) + 1; } g.aspetta.get(e.op)?.(e); g.aspetta.delete(e.op); }
    else if (e.t === 'scambio') { if (e.scambio) g.patto = e.scambio; else if (e.invito) g.invito = e.invito; else if (e.fine) { g.patto = null; g.fine = e.fine; if (e.fine === 'fatto') g.scambi++; } }
    else if (e.t === 'bancarella') g.guarda = e; else if (e.t === 'annuncio' && /^rete\.canale\./.test(e.chiave)) { g.note ??= {}; g.note[e.chiave] = (g.note[e.chiave] ?? 0) + 1; }
    f.evento(e); if (e.t === 'benvenuto') { g.entrato = ora(); g.patto = null; if (g.taglio) { g.rientri.push({ che: g.taglio.che, ms: ora() - g.taglio.quando }); g.taglio = null; } }
  } catch (x) { g.errori++; console.error(o.nome, x); } }); f.entra(); return g;
}
/** un'operazione con la sua chiave; torna l'esito, o null se non arriva */
const chiedi = (g, c, ms = 12_000) => new Promise((fine) => { const op = `${g.nome.replace(' ', '')}-${++n}-${caso(1e9).toString(36)}`; g.aspetta.set(op, fine); g.t.invia({ ...c, op }); setTimeout(() => { if (g.aspetta.delete(op)) fine(null); }, ms); });
const finche = async (f, ms) => { for (const t = ora() + ms; ora() < t; await dorme(80)) if (f()) return true; return false; };
const piene = (g, quali = () => true) => (g.f.stato?.borsa ?? []).flatMap((o, i) => (o && quali(o) ? [i] : []));

/** due al mercato: si scambiano cose e Aurei, comprano, vendono, mettono e tolgono dal deposito. Senza fermarsi */
async function commercia(a, b, listino) {
  while (a.vive && b.vive) {
    try {
      if (!a.f.stato || !b.f.stato || a.taglio || b.taglio) { await dorme(300); continue; }
      a.fine = b.fine = a.patto = b.patto = b.invito = null; a.t.invia({ t: 'scambio', azione: 'chiedi', chi: b.f.io });
      if (await finche(() => b.invito, 3000)) {
        b.t.invia({ t: 'scambio', azione: 'accetta', chi: a.f.io }); if (await finche(() => a.patto && b.patto, 3000)) {
          for (const g of [a, b]) { const l = piene(g); if (l.length) g.t.invia({ t: 'scambio', azione: 'metti', casella: l[caso(l.length)] }); g.t.invia({ t: 'scambio', azione: 'aurei', aurei: caso(Math.min(300, g.f.stato.aurei + 1)) }); }
          await dorme(4000); for (const g of [a, b]) g.t.invia({ t: 'scambio', azione: 'pronto', versione: g.patto?.versione ?? 0 }); await dorme(500); for (const g of [a, b]) g.t.invia({ t: 'scambio', azione: 'conferma', versione: g.patto?.versione ?? 0 }); if (!(await finche(() => a.fine || b.fine, 2500))) a.t.invia({ t: 'scambio', azione: 'annulla' });
        }
      }
      const fatto = await Promise.all([a, b].map(async (g) => {
        if (g.dove === 'mercante') { const v = listino[caso(listino.length)], c = await chiedi(g, { t: 'compra', negozio: 'mercante_generale', voce: v, quanti: 1 }), l = piene(g, (o) => !o.uid.startsWith('segnata-')); if (l.length > 1) await chiedi(g, { t: 'vendi', casella: l[0], quanti: 1 }); return c; }
        const l = piene(g); const d = l.length ? await chiedi(g, { t: 'magazzino', azione: 'deposita', da: l[caso(l.length)] }) : null, m = (g.f.stato.magazzino ?? []).flatMap((o, i) => (o ? [i] : [])); if (m.length) await chiedi(g, { t: 'magazzino', azione: 'preleva', da: m[caso(m.length)] }); return d;
      })); a.affari += fatto.filter((x) => x?.ok).length; await dorme(400 + caso(800));
    } catch (x) { a.errori++; console.error(x); await dorme(500); }
  }
}
/** la Caccia del Capitano del suo livello: la prende, la fa, la consegna, prende la prossima e cambia posto */
async function missioni(g, mete) {
  while (g.vive) {
    await dorme(2500 + caso(1500)); const st = g.f.stato; if (!st || g.taglio || g.f.morto) continue; const m = st.missioni?.find((x) => x.tipo === 'caccia');
    if (!m) { const l = (st.cacciaFatta ?? 0) + 1; if (l <= st.livello) await chiedi(g, { t: 'missione', azione: 'prendi', id: 'caccia_' + l }); }
    else if (m.pronta) { const e = await chiedi(g, { t: 'missione', azione: 'consegna', id: m.id, ...(m.scelte && { scelta: m.scelte[0] }) }); if (e?.ok) g.cacce++; }
    else { const p = m.passi.find((x) => x.fatti < x.quanti), z = p && mete[p.cosa]; if (z && !z.some((q) => Math.hypot(q.x - g.opz.meta.x, q.z - g.opz.meta.z) < 5)) g.opz.meta = z.reduce((a, b) => (Math.hypot(a.x - g.f.dove.x, a.z - g.f.dove.z) < Math.hypot(b.x - g.f.dove.x, b.z - g.f.dove.z) ? a : b)); }
  }
}
const libero = (g) => g.vive && g.f.stato && !g.taglio && !g.via;
/** banchi (prova lunga): comprano e vendono solo tra loro, da vicino e da lontano, si scambiano roba, usano il magazzino. Quello che c'è tra tutti deve tornare all'Aureo: cambia solo per le tasse */
async function mercante(g, altri) {
  const fa = async (che, c) => { const e = await chiedi(g, c); const k = e?.ok ? 'fatti' : 'negati2'; g[k] ??= {}; const n = e?.ok ? che : `${che}: ${e?.motivo ?? 'nessuna risposta'}`; g[k][n] = (g[k][n] ?? 0) + 1; return e; };
  while (g.vive) { try {
    await dorme(600 + caso(1800)); if (!libero(g)) continue; const st = g.f.stato, mia = st.bancarella, aperto = !!mia?.finoA, q = Math.random(), pieni = piene(g);
    if (!aperto && mia?.merce?.length) { await fa('chiudi', { t: 'bancarella', azione: 'chiudi' }); continue; }
    if (!aperto && pieni.length && q < 0.6) { const l = [...pieni].sort(() => Math.random() - 0.5).slice(0, 1 + caso(3)); await fa('apri', { t: 'bancarella', azione: 'apri', scritta: 'Banco ' + g.nome.split(' ')[1], banco: 0, colore: caso(6), merce: l.map((casella) => ({ casella, quanti: 1 + caso(st.borsa[casella].quanti), prezzo: 5 + caso(200) })) }); continue; }
    if (aperto && q < 0.12 && pieni.length) { const casella = pieni[caso(pieni.length)]; await fa('metti', { t: 'bancarella', azione: 'metti', casella, quanti: 1 + caso(st.borsa[casella].quanti), prezzo: 5 + caso(200) }); continue; }
    if (aperto && q < 0.18 && mia.merce.length) { await fa('togli', { t: 'bancarella', azione: 'togli', uid: mia.merce[caso(mia.merce.length)].oggetto.uid }); continue; }
    if (aperto && q < 0.23 && mia.merce.length) { await fa('prezzo', { t: 'bancarella', azione: 'prezzo', uid: mia.merce[caso(mia.merce.length)].oggetto.uid, prezzo: 5 + caso(200) }); continue; }
    if (aperto && q < 0.27) { await fa('chiudi', { t: 'bancarella', azione: 'chiudi' }); continue; }
    if (q < 0.55) { const e = await fa('cerca', { t: 'mercato', azione: 'cerca', ordine: 'prezzo', pagina: caso(2) }), l = (e?.dati?.righe ?? []).filter((r) => r.di !== g.nome && r.di.startsWith('Banco') && r.prezzo * 1.1 < st.aurei); if (l.length) { const r = l[caso(Math.min(6, l.length))]; await fa('compra da lontano', { t: 'mercato', azione: 'compra', di: r.di, uid: r.oggetto.uid, prezzo: r.prezzo }); } continue; }
    if (q < 0.75) { const b = [...g.f.vede.values()].filter((v) => v.tipo === 'png' && v.modello.startsWith('bancarella_') && Math.hypot(v.x - g.f.dove.x, v.z - g.f.dove.z) < 5.5); if (b.length) { g.guarda = null; g.t.invia({ t: 'interagisci', id: b[caso(b.length)].id }); if (await finche(() => g.guarda, 2500)) { const w = g.guarda, v = w.di !== g.nome && w.merce?.[caso(w.merce.length)]; if (v && v.prezzo < st.aurei) await fa('compra da vicino', { t: 'bancarella', azione: 'compra', chi: w.id, uid: v.oggetto.uid, prezzo: v.prezzo }); } } continue; }
    if (q < 0.87) { const m = (st.magazzino ?? []).flatMap((o, i) => (o ? [i] : [])); if (m.length && caso(2)) await fa('preleva', { t: 'magazzino', azione: 'preleva', da: m[caso(m.length)] }); else if (pieni.length > 2) await fa('deposita', { t: 'magazzino', azione: 'deposita', da: pieni[caso(pieni.length)] }); continue; }
    const b = altri.filter((x) => x !== g && libero(x) && !x.patto)[caso(altri.length)]; if (!b) continue; g.fine = b.fine = g.patto = b.patto = b.invito = null; g.t.invia({ t: 'scambio', azione: 'chiedi', chi: b.f.io }); if (!(await finche(() => b.invito, 1500))) continue; b.t.invia({ t: 'scambio', azione: 'accetta', chi: g.f.io }); if (!(await finche(() => g.patto && b.patto, 2000))) continue;
    for (const x of [g, b]) { const l = piene(x); if (l.length) x.t.invia({ t: 'scambio', azione: 'metti', casella: l[caso(l.length)] }); x.t.invia({ t: 'scambio', azione: 'aurei', aurei: caso(Math.min(300, x.f.stato.aurei + 1)) }); } await dorme(3600); for (const x of [g, b]) x.t.invia({ t: 'scambio', azione: 'pronto', versione: x.patto?.versione ?? 0 }); await dorme(400); for (const x of [g, b]) x.t.invia({ t: 'scambio', azione: 'conferma', versione: x.patto?.versione ?? 0 }); if (!(await finche(() => g.fine || b.fine, 2500))) g.t.invia({ t: 'scambio', azione: 'annulla' });
  } catch (x) { g.errori++; console.error(x); await dorme(500); } }
}
/** la vita di ognuno (prova lunga): ogni tanto esce e rientra, perde la linea, cambia rete, resta al buio, spegne il telefono, cambia canale */
async function vita(g, ogni, canali) {
  await dorme(caso(ogni)); while (g.vive) { try {
    await dorme(ogni * (0.5 + Math.random())); if (!libero(g)) continue; const q = Math.random(), che = q < 0.3 ? 'esce e rientra' : q < 0.5 ? 'linea caduta' : q < 0.65 ? 'cambio di rete' : q < 0.8 ? 'senza rete 40 s' : q < 0.88 ? 'telefono spento' : 'cambia canale';
    if (che === 'esce e rientra') { g.via = true; g.t.chiudi(); const turno = g.turno; await dorme(500 + caso(20_000)); if (!g.vive) return; if (g.turno !== turno) continue;   /* intanto sono usciti e rientrati tutti */ g.taglio = { che, quando: ora() }; collega(g); g.via = false; }
    else if (che === 'linea caduta') { g.taglio = { che, quando: ora() }; fili.get(g.nome).taglia(); } else if (che === 'cambio di rete') { g.taglio = { che, quando: ora() }; fili.get(g.nome).muta(); }
    else if (che === 'senza rete 40 s') { fermi.set(g.nome, ora() + 40_000); g.taglio = { che, quando: ora() + 40_000 }; fili.get(g.nome).taglia(); }
    else if (che === 'telefono spento') { g.taglio = { che, quando: ora() }; fili.get(g.nome).spegne(); }
    else if (canali > 1 && g.t.canale()) { const n = 1 + (g.t.canale() % canali); g.taglio = { che, quando: ora() }; g.cambi = (g.cambi ?? 0) + 1; g.t.cambiaCanale(n); }
    if (!(await finche(() => !g.taglio || !g.vive, 150_000))) { g.persi = (g.persi ?? 0) + 1; console.error('NON RIENTRA', g.nome, che, g.chiuso); g.taglio = null; }
  } catch (x) { g.errori++; console.error(x); } }
}
async function compagnia(l) { const capo = l[0]; for (let giro = 0; giro < 6 && (capo.f.gruppo?.membri.length ?? 1) < l.length; giro++) { for (const g of l.slice(1)) if (!capo.f.gruppo?.membri.some((m) => m.id === g.f.io)) { capo.t.invia({ t: 'gruppo', azione: 'invita', chi: g.f.io }); await dorme(150); } await dorme(1500); } }

let echi = true, vero = 0; conta.eco = 0;
setInterval(() => { for (const g of tutti.values()) if (g.f.stato && !g.dove && !g.taglio && !g.via) try { g.f.passo(ora() / 1000); } catch (x) { g.errori++; console.error(x); } }, 100);
setInterval(() => { if (echi) for (const g of tutti.values()) if (!g.taglio && !g.via) g.t.invia({ t: 'eco', ms: ora() }); }, 2000);
setInterval(() => { if (!vero) return; const q = ora(); for (const g of tutti.values()) if (g.f.stato && !g.taglio && !g.via && q - (g.ecoA ?? -1e9) >= (g.echi < 4 ? 300 : vero) && (g.echi < 4 || q < g.lottaFino)) { g.ecoA = q; conta.eco++; g.t.invia({ t: 'eco', ms: Math.round(q) }); } }, 50);
const fai = {
  async nascono({ lista, alSecondo }) { for (const o of lista) { nasce(o); await dorme(1000 / alSecondo); } return finche(() => [...tutti.values()].every((g) => g.f.stato), 30_000); },
  /** già dotati dal server: si raggruppano e cominciano */
  async comincia({ mete, listino }) {
    const l = [...tutti.values()]; for (const g of l) { g.vive = true; g.voce = listino[0]; } const gruppi = Object.values(Object.groupBy(l.filter((g) => g.gruppo !== undefined), (g) => g.gruppo)); await Promise.all(gruppi.map(compagnia));
    for (const g of l) if (!g.dove) void missioni(g, mete); const m = l.filter((g) => g.dove && g.dove !== 'banco'); for (let i = 0; i + 1 < m.length; i += 2) void commercia(m[i], m[i + 1], listino); return true;
  },
  /** prova lunga: i banchi aprono, e ognuno comincia ad andare e venire */
  /** chi non è ancora rientrato almeno una volta negli ultimi `ms` */ mancano({ ms }) { return [...tutti.values()].filter((g) => !((g.entrato ?? 0) > ora() - ms)).map((g) => g.nome); },
  senzaEco() { echi = false; return true; },
  /** 'eco' come lo manda il client vero (apps/client/src/gioco/partita.ts): quattro appena entrati, poi ogni `ogni` secondi finché l'ultimo colpo dato o preso ha meno di 5 secondi */ ecoVero({ ogni }) { echi = false; vero = ogni * 1000; return true; },
  vivono({ ogni, canali }) { const l = [...tutti.values()], b = l.filter((g) => g.dove === 'banco'); for (const g of b) { g.vive = true; void mercante(g, b); } for (const g of l) void vita(g, ogni, canali); return true; },
  /** esce ognuno, ma il conto resta: poi `tornano` */ async escono() { for (const g of tutti.values()) { g.via = true; g.turno = (g.turno ?? 0) + 1; g.taglio = null; g.t.chiudi(); } return true; },
  async tornano({ alSecondo }) { for (const g of tutti.values()) { g.taglio = { che: 'tutti insieme', quando: ora() }; fermi.delete(g.nome); collega(g); await dorme(1000 / alSecondo); } const bene = await finche(() => [...tutti.values()].every((g) => !g.taglio), 90_000); for (const g of tutti.values()) g.via = false; return bene; },
  lavoro() { const r = { fatti: {}, negati: {}, note: {}, persi: 0, cambi: 0 }; for (const g of tutti.values()) { for (const [a, b] of [['fatti', 'fatti'], ['negati', 'negati2'], ['note', 'note']]) { for (const [k, v] of Object.entries(g[b] ?? {})) r[a][k] = (r[a][k] ?? 0) + v; g[b] = {}; } r.persi += g.persi ?? 0; r.cambi += g.cambi ?? 0; g.persi = g.cambi = 0; } return r; },
  regole({ pessima }) { linea(pessima ? PESSIMA : LENTA); return true; },
  /** ognuno perde la linea una volta, in un momento a caso dei primi 15 secondi; chi caccia mentre sta colpendo. `volo`: con un'operazione appena partita */
  async tagli() {
    await Promise.all([...tutti.values()].map(async (g, i) => { if (fermi.get(g.nome)) return; await dorme(caso(15_000)); if (!g.dove) await finche(() => ora() - g.ultimoColpo < 600, 12_000); const che = ['netta', 'cambio rete', 'in volo'][i % 3], w = fili.get(g.nome); if (g.taglio) return; g.lottava = ora() - g.ultimoColpo < 600; if (che === 'in volo') { void (g.dove === 'mercante' ? chiedi(g, { t: 'compra', negozio: 'mercante_generale', voce: g.voce, quanti: 1 }) : chiedi(g, { t: 'dividi', casella: piene(g, (o) => o.quanti > 1)[0] ?? 0, quanti: 1 })); await dorme(caso(170)); } g.taglio = { che, quando: ora() }; if (che === 'cambio rete') w.muta(); else w.taglia(); }));
    return [...tutti.values()].filter((g) => g.lottava).length;
  },
  /** senza rete per tanti secondi; `spento`: e il server non lo sa */
  ferma({ nomi, ms, spento }) { for (const q of nomi) { const g = tutti.get(q); fermi.set(q, ms ? ora() + ms : Infinity); g.taglio = { che: spento ? 'telefono spento' : 'senza rete', quando: ora() + (ms ?? 0) }; if (spento) fili.get(q).spegne(); else fili.get(q).taglia(); } return true; },
  riaccendi({ nomi }) { for (const q of nomi) { fermi.delete(q); const g = tutti.get(q); g.taglio = { che: 'telefono spento', quando: ora() }; } return true; },
  crollo() { for (const g of tutti.values()) g.taglio = { che: 'server caduto', quando: ora() }; return true; },
  rapporto() {
    const l = [...tutti.values()], r = { dentro: l.filter((g) => !g.taglio && !g.chiuso && g.f.stato).length, chiusi: l.filter((g) => g.chiuso).map((g) => `${g.nome}: ${g.chiuso}`), eco: l.flatMap((g) => g.eco.splice(0).map(Math.round)), rientri: l.flatMap((g) => g.rientri.splice(0)), errori: l.reduce((s, g) => s + g.errori, 0), uccisi: l.reduce((s, g) => s + g.f.visti.uccisi, 0), morti: l.reduce((s, g) => s + g.f.visti.morti, 0), scambi: l.reduce((s, g) => s + g.scambi, 0), affari: l.reduce((s, g) => s + g.affari, 0), cacce: l.reduce((s, g) => s + g.cacce, 0), negati: {}, conta: { ...conta },
      visti: l.map((g) => ({ nome: g.nome, gruppo: (g.f.gruppo?.membri ?? []).map((m) => m.nome).sort(), fuori: !!g.taglio })) };
    for (const g of l) { for (const [k, v] of Object.entries(g.negati)) r.negati[k] = (r.negati[k] ?? 0) + v; g.negati = {}; } for (const k of Object.keys(conta)) conta[k] = 0; return r;
  },
  esci() { for (const g of tutti.values()) { g.vive = false; g.t.chiudi(); } return true; },
};
process.on('message', async ({ id, che, dati }) => { let r; try { r = await fai[che](dati ?? {}); } catch (e) { console.error(che, e); r = { errore: String(e) }; } process.send({ id, r }); });
process.on('disconnect', () => process.exit(0)); process.send({ id: 0, r: 'pronto' });
