// Un processo di combattenti finti per le Tre Torri: ognuno ha il client di rete vero del gioco e la sua linea. Li comanda tools/b/guerra-160.mjs.
import { randomBytes } from 'node:crypto';
import { creaTrasportoRete } from '../../../packages/sim/src/rete.ts';
import { ABILITA } from '../../../packages/sim/src/combattimento/interprete.ts';
import { TORRI, BASI } from '../../../packages/mappe/src/torri.ts';
import { ReteLenta, conta } from './rete-lenta.mjs';
const url = process.argv[2], CAMPO = 'campo_tre_torri', dorme = (ms) => new Promise((r) => setTimeout(r, ms)), ora = () => performance.now(), caso = (n) => Math.floor(Math.random() * n), fili = new Map(), fermi = new Map(), tutti = new Map();
globalThis.WebSocket = class extends ReteLenta { constructor(u) { super(u); const f = new URL(u).searchParams.get('f'); fili.set(f, this); if ((fermi.get(f) ?? 0) > ora()) setTimeout(() => this.taglia(), 80); } };
const cose = (st) => [...st.borsa, ...(st.taschino ?? []), ...(st.magazzino ?? []), ...Object.values(st.indossato)].filter(Boolean).map((o) => `${o.uid}x${o.quanti}`).sort().join(' ');

function nasce(o) {
  const g = { ...o, k: 0, viste: new Map(), stato: null, io: 0, mappa: '', mappe: [], ora: 0, invito: null, guerra: null, tua: null, tue: new Set(), classifica: null, morto: false, cadute: 0, abbattuti: 0, fatti: [], esiti: new Map(), note: [], chiuso: '', taglio: null, rientri: [], errori: 0, torre: caso(3), fino: 0, via: 0, bloccato: 0, px: 0, pz: 0, compagni: 0, dietro: 0, foto: 0, buchi: [] };
  g.t = creaTrasportoRete(`${url}/zona?f=${encodeURIComponent(o.nome)}`, { gettone: randomBytes(32).toString('hex'), stato: (s, m) => { if (s === 'chiuso') g.chiuso = m ?? 'chiuso'; if (s === 'riprovo' && !g.taglio) g.taglio = { che: 'passaggio o caduta', quando: ora() }; } });
  g.t.allaRicezione((e) => { try {
    if (e.t === 'benvenuto') { g.io = e.io; g.stato = e.stato; g.ora = e.ora; g.viste.clear(); g.guerra = null; g.mappa = e.mappa; g.mappe.push(e.mappa); g.morto = e.stato.vita <= 0; g.fotoA = 0; if (g.taglio) { g.rientri.push({ che: g.taglio.che, ms: ora() - g.taglio.quando, qui: e.mappa }); g.taglio = null; } }
    else if (e.t === 'appare') { g.viste.set(e.e.id, { ...e.e }); if (e.e.tipo === 'giocatore' && e.e.squadra !== undefined && e.e.id === g.io && e.e.squadra !== g.tua && g.tua !== null) g.note.push('squadra cambiata'); }
    else if (e.t === 'sparisce') g.viste.delete(e.id);
    else if (e.t === 'foto') { g.ora = e.ora; const q = ora(); if (g.fotoA) g.buchi.push(q - g.fotoA); g.fotoA = q; for (const r of e.righe) { const v = g.viste.get(r.id); if (v) { v.x = r.x; v.z = r.z; v.quanta = r.vita; v.morto = r.azione === 'morto'; } } }
    else if (e.t === 'correggi') { const m = g.viste.get(g.io); if (m) { m.x = e.x; m.z = e.z; } }
    else if (e.t === 'stato') Object.assign(g.stato, e.stato); else if (e.t === 'esito') { g.esiti.get(e.op)?.(e); g.esiti.delete(e.op); } else if (e.t === 'annuncio') g.note.push(e.chiave);
    else if (e.t === 'caduto') { const v = g.viste.get(e.chi); if (v) v.morto = true; if (e.chi === g.io) { g.morto = true; if (g.mappa === CAMPO) g.cadute++; } else if (e.da === g.io) { g.abbattuti++; if (v?.squadra === g.tua) g.compagni++; } }
    else if (e.t === 'rialzato') { const v = g.viste.get(e.chi); if (v) v.morto = false; if (e.chi === g.io) { g.morto = false; if (v) { v.x = e.x; v.z = e.z; } } }
    else if (e.t === 'guerra') { if (e.invito) g.invito = e.invito; if (e.tua !== undefined) { g.tua = e.tua; g.tue.add(e.tua); } if (e.fatto) g.fatti.push({ ...e.fatto, ora: Math.round(g.ora * 10) / 10 }); if (e.classifica) g.classifica = e.classifica;
      if (e.stato) { if (g.guerra) { const s = e.stato.punti, p = g.guerra.punti; if (s[0] < p[0] || s[1] < p[1]) g.dietro++; } g.guerra = e.stato; } }
  } catch (x) { g.errori++; console.error(o.nome, x); } });
  g.t.invia({ t: 'entra', nome: o.nome, classe: o.classe, corpo: o.corpo, regno: 'solenne' }); tutti.set(o.nome, g); return g;
}
const chiedi = (g, azione, ms = 12_000) => new Promise((fine) => { const op = `gu-${g.nome.replace(' ', '')}-${caso(1e9).toString(36)}`; g.esiti.set(op, fine); g.t.invia({ t: 'guerra', op, azione }); setTimeout(() => { if (g.esiti.delete(op)) fine(null); }, ms); });
const finche = async (f, ms) => { for (const t = ora() + ms; ora() < t; await dorme(100)) if (f()) return true; return false; };
const nemico = (g, v) => !v.morto && v.id !== g.io && ((v.tipo === 'giocatore' && v.squadra !== undefined && v.squadra !== g.tua) || (v.tipo === 'mostro') || (v.tipo === 'pietra' && v.vita !== 0));

/** come i finti della simulazione (packages/sim/src/guerra/finti.ts), ma con quello che sa un client e basta */
function gioca(g) {
  const m = g.viste.get(g.io), st = g.stato; if (!m || !st || g.taglio || g.mappa !== CAMPO || g.tua === null || g.fermo) return; const cmd = (c) => g.t.invia({ n: ++g.k, ...c }), muovi = (dir) => cmd({ t: 'muovi', dx: dir === null ? 0 : Math.sin(dir), dz: dir === null ? 0 : Math.cos(dir), x: m.x, z: m.z });
  if (g.morto) return; if (g.guerra?.fase !== 'battaglia') return muovi(null); const adesso = g.ora;
  if (adesso > g.fino) { g.fino = adesso + 25 + caso(35); if (caso(2)) g.torre = caso(3); if (g.guerra.fiaccole[g.tua].accesa && Math.hypot(BASI[g.tua].fiaccola.x - m.x, BASI[g.tua].fiaccola.z - m.z) < 40) g.prende = true; }
  if (st.vita < st.vitaMax * 0.45 && st.pozioni.vita && adesso > (g.beve ?? 0)) { g.beve = adesso + 3; cmd({ t: 'pozione', tipo: 'vita' }); } if (st.mana < st.manaMax * 0.3 && st.pozioni.mana && adesso > (g.beveM ?? 0)) { g.beveM = adesso + 3; cmd({ t: 'pozione', tipo: 'mana' }); }
  const verso = (x, z) => { const d = Math.atan2(x - m.x, z - m.z), mosso = Math.hypot(m.x - g.px, m.z - g.pz); g.px = m.x; g.pz = m.z; g.bloccato = mosso < 0.12 ? g.bloccato + 1 : Math.max(0, g.bloccato - 1); if (g.bloccato > 4) { g.via = adesso + 0.9; g.bloccato = 0; g.lato = caso(2) ? 1.3 : -1.3; } muovi(adesso < g.via ? d + g.lato : d); };
  const B = BASI[g.tua], F = B.fiaccola; if (g.prende) { if (!g.guerra.fiaccole[g.tua].accesa) g.prende = false; else if (Math.hypot(F.x - m.x, F.z - m.z) > 2) return verso(F.x, F.z); else { g.prende = false; void chiedi(g, 'fiaccola'); return; } }
  const porto = g.guerra.fiaccole[g.tua].chi === g.io, T = TORRI[g.torre], dT = Math.hypot(T.x - m.x, T.z - m.z); if (Math.hypot(B.x - m.x, B.z - m.z) < B.raggio + 1) return verso(B.x + Math.sin(B.dir) * 18, B.z); if (porto && dT > 3) return verso(T.x, T.z);
  let b = null, d = 15; for (const v of g.viste.values()) { if (!nemico(g, v)) continue; const q = Math.hypot(v.x - m.x, v.z - m.z); if (q < d) { d = q; b = v; } }
  if (!b) { const a = (g.io * 2.4) % 6.28, r = 3.4 + (g.io % 5); return dT < 9 && Math.hypot(T.x + Math.sin(a) * r - m.x, T.z + Math.cos(a) * r - m.z) < 1.5 ? muovi(null) : verso(T.x + Math.sin(a) * r, T.z + Math.cos(a) * r); }
  d -= b.raggio ?? 0.45; const dir = Math.atan2(b.x - m.x, b.z - m.z); if (d > (g.tiro ? 9 : 1.4)) verso(b.x, b.z); else muovi(null);
  for (const v of [...st.abilita].sort((p, r) => ABILITA.get(r.id).coefficiente - ABILITA.get(p.id).coefficiente)) {
    const a = ABILITA.get(v.id); if (!v.livello || v.prontaA > adesso || st.mana < v.mana) continue; if (a.tipo === 'cura') { if (st.vita < st.vitaMax * 0.6) return cmd({ t: 'abilita', id: v.id, dir, bersaglio: g.io }); continue; } if (a.tipo === 'potenziamento') { if (d < 10) return cmd({ t: 'abilita', id: v.id, dir }); continue; }
    const f = a.forma, portata = f.tipo === 'linea' ? f.lunghezza : 'gittata' in f ? f.gittata : f.raggio; if (d <= portata - 0.2) return cmd({ t: 'abilita', id: v.id, dir, punto: { x: b.x, z: b.z }, bersaglio: b.id });
  }
  if (d <= (g.tiro ? 11 : 1.9)) cmd({ t: 'attacca', dir, bersaglio: b.id });
}
let volta = 0; setInterval(() => { volta++; let i = 0; for (const g of tutti.values()) if (i++ % 5 === volta % 5) try { gioca(g); } catch (x) { g.errori++; console.error(x); } }, 50);

const scegli = (nomi) => nomi.map((n) => tutti.get(n)).filter(Boolean), taglio = (g, che, piu = 0) => { g.taglio = { che, quando: ora() + piu }; };
const fai = {
  async nascono({ lista, alSecondo }) { for (const o of lista) { nasce(o); await dorme(1000 / alSecondo); } return finche(() => lista.every((o) => tutti.get(o.nome).stato), 60_000); },
  async iscrivi({ nomi }) { const r = await Promise.all(scegli(nomi).map(async (g, i) => { await dorme(i * 25); await finche(() => g.invito?.fase === 'aperta' && !g.taglio, 60_000); return [g.nome, await chiedi(g, 'partecipa')]; })); return r.filter(([, e]) => !e?.ok).map(([n, e]) => `${n}: ${e?.motivo ?? 'nessuna risposta'}`); },
  async entra({ nomi }) { const r = await Promise.all(scegli(nomi).map(async (g) => { await finche(() => g.invito?.entra && !g.taglio, 15_000); const e = await chiedi(g, 'entra'); await finche(() => g.mappa === CAMPO, 20_000); return [g.nome, e, g.mappa]; })); return r.filter(([, e, m]) => !e?.ok || m !== CAMPO).map(([n, e, m]) => `${n}: ${e?.motivo ?? 'nessuna risposta'} ${m}`); },
  async esciTorna({ nomi, ms }) { const r = await Promise.all(scegli(nomi).map(async (g) => { const e = await chiedi(g, 'esci'); await finche(() => g.mappa === 'valle_lumeria', 20_000); const fuori = g.mappa; await dorme(ms); await finche(() => g.invito?.entra && !g.taglio, 15_000); const e2 = await chiedi(g, 'entra'); await finche(() => g.mappa === CAMPO, 20_000); return [g.nome, !!e?.ok, fuori, e2?.ok ?? e2?.motivo, g.mappa]; })); return r.filter((x) => !x[1] || x[2] !== 'valle_lumeria' || x[3] !== true || x[4] !== CAMPO).map((x) => x.join(' ')); },
  taglia({ nomi }) { for (const g of scegli(nomi)) { taglio(g, 'linea caduta'); fili.get(g.nome).taglia(); } return true; },
  muta({ nomi }) { for (const g of scegli(nomi)) { taglio(g, 'cambio di rete'); fili.get(g.nome).muta(); } return true; },
  spegne({ nomi }) { for (const g of scegli(nomi)) { taglio(g, 'linea muta, se ne accorge il client'); fili.get(g.nome).spegne(); } return true; },
  ferma({ nomi, ms }) { for (const g of scegli(nomi)) { fermi.set(g.nome, ora() + ms); taglio(g, `senza rete per ${ms / 1000} s`, ms); fili.get(g.nome).taglia(); } return true; },
  crollo() { for (const g of tutti.values()) taglio(g, 'server caduto'); return true; },
  segna({ dove }) { for (const g of tutti.values()) g[dove] = { cose: cose(g.stato), aurei: g.stato.aurei, fama: g.stato.fama ?? 0, livello: g.stato.livello, esp: g.stato.esp, x: g.viste.get(g.io)?.x, z: g.viste.get(g.io)?.z }; return true; },
  rapporto() { const r = { conta: { ...conta }, gente: [...tutti.values()].map((g) => ({ nome: g.nome, mappa: g.mappa, mappe: g.mappe.length, tua: g.tua, tue: [...g.tue], fase: g.guerra?.fase, punti: g.guerra?.punti, torri: g.guerra?.torri?.map((t) => t.di), presenti: g.guerra?.presenti, invito: g.invito, classifica: g.classifica, cadute: g.cadute, abbattuti: g.abbattuti, compagni: g.compagni, dietro: g.dietro, chiuso: g.chiuso, fuori: g.taglio?.che, errori: g.errori, note: g.note.splice(0), rientri: g.rientri.splice(0), buchi: g.buchi.splice(0), fatti: g.fatti, prima: g.prima, dopo: g.dopo, io: g.io })) }; for (const k of Object.keys(conta)) conta[k] = 0; return r; },
  esci() { for (const g of tutti.values()) g.t.chiudi(); return true; },
};
process.on('message', async ({ id, che, dati }) => { let r; try { r = await fai[che](dati ?? {}); } catch (e) { console.error(che, e); r = { errore: String(e) }; } process.send({ id, r }); });
process.on('disconnect', () => process.exit(0)); process.send({ id: 0, r: 'pronto' });
