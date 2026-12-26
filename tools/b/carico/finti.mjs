// Un processo di giocatori finti dietro a una rete lenta. Li comanda tools/b/prova-carico.mjs: qui dentro ogni finto usa il client di rete vero del gioco.
import { randomBytes } from 'node:crypto';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';
import { creaFinto } from '../../../packages/sim/src/prove/finto.ts';
import { LENTA, PESSIMA, ReteLenta, conta, linea } from './rete-lenta.mjs';
const url = process.argv[2], dorme = (ms) => new Promise((r) => setTimeout(r, ms)), ora = () => performance.now(), caso = (n) => Math.floor(Math.random() * n), fili = new Map(), fermi = new Map(), tutti = new Map(); let n = 0;
globalThis.WebSocket = class extends ReteLenta { constructor(u) { super(u); const f = new URL(u).searchParams.get('f'); fili.set(f, this); if ((fermi.get(f) ?? 0) > ora()) setTimeout(() => this.taglia(), 80); } };

function nasce(o) {
  const g = { ...o, eco: [], rientri: [], errori: 0, taglio: null, colpi: 0, scambi: 0, cacce: 0, affari: 0, negati: {}, patto: null, invito: null, fine: null, aspetta: new Map(), chiuso: '', ultimoColpo: 0 }, opz = { nome: o.nome, classe: o.classe, meta: o.meta, sopra: 6 };
  const t = (g.t = creaTrasportoRete(`${url}?f=${encodeURIComponent(o.nome)}`, { gettone: randomBytes(32).toString('hex'), stato: (s, m) => { if (s === 'chiuso') g.chiuso = m ?? 'chiuso'; if (s === 'riprovo' && !g.taglio) g.taglio = { che: 'caduta', quando: ora() }; } }));
  const f = (g.f = creaFinto((c) => { if (c.t === 'attacca' || c.t === 'abilita') { g.colpi++; g.ultimoColpo = ora(); } t.invia(c); }, opz)); g.opz = opz;
  t.allaRicezione((e) => { try {
    if (e.t === 'eco') g.eco.push(ora() - e.ms); else if (e.t === 'esito') { if (!e.ok) { const k = `${/-\w+-/.test(e.op) ? 'operazione' : e.op}: ${e.motivo}`; g.negati[k] = (g.negati[k] ?? 0) + 1; } g.aspetta.get(e.op)?.(e); g.aspetta.delete(e.op); }
    else if (e.t === 'scambio') { if (e.scambio) g.patto = e.scambio; else if (e.invito) g.invito = e.invito; else if (e.fine) { g.patto = null; g.fine = e.fine; if (e.fine === 'fatto') g.scambi++; } }
    f.evento(e); if (e.t === 'benvenuto') { g.patto = null; if (g.taglio) { g.rientri.push({ che: g.taglio.che, ms: ora() - g.taglio.quando }); g.taglio = null; } }
  } catch (x) { g.errori++; console.error(o.nome, x); } }); f.entra(); tutti.set(o.nome, g); return g;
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
async function compagnia(l) { const capo = l[0]; for (let giro = 0; giro < 6 && (capo.f.gruppo?.membri.length ?? 1) < l.length; giro++) { for (const g of l.slice(1)) if (!capo.f.gruppo?.membri.some((m) => m.id === g.f.io)) { capo.t.invia({ t: 'gruppo', azione: 'invita', chi: g.f.io }); await dorme(150); } await dorme(1500); } }

setInterval(() => { for (const g of tutti.values()) if (g.f.stato && !g.dove && !g.taglio) try { g.f.passo(ora() / 1000); } catch (x) { g.errori++; console.error(x); } }, 100);
setInterval(() => { for (const g of tutti.values()) if (!g.taglio) g.t.invia({ t: 'eco', ms: ora() }); }, 2000);
const fai = {
  async nascono({ lista, alSecondo }) { for (const o of lista) { nasce(o); await dorme(1000 / alSecondo); } return finche(() => [...tutti.values()].every((g) => g.f.stato), 30_000); },
  /** già dotati dal server: si raggruppano e cominciano */
  async comincia({ mete, listino }) {
    const l = [...tutti.values()]; for (const g of l) { g.vive = true; g.voce = listino[0]; } const gruppi = Object.values(Object.groupBy(l.filter((g) => g.gruppo !== undefined), (g) => g.gruppo)); await Promise.all(gruppi.map(compagnia));
    for (const g of l) if (!g.dove) void missioni(g, mete); const m = l.filter((g) => g.dove); for (let i = 0; i + 1 < m.length; i += 2) void commercia(m[i], m[i + 1], listino); return true;
  },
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
