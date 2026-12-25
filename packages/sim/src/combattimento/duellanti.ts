// Due giocatori guidati dal programma che si battono dentro la simulazione vera. Lo usano le prove e tools/b/duelli.mjs; non entra nel gioco.
import { type Classe, PASSO } from '@vaelora/protocol';
import { attArma, creaCaso, DATI, difSet, type Grado, moltPiu } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco, eroe } from './banco.ts';
import { distanza, versoDa } from './geometria.ts';
import { ABILITA } from './interprete.ts';
import { lavoro } from './lavoro.ts';

export const VIE = DATI.classi.classi.flatMap((c) => c.dottrine.map((d) => ({ classe: c.id as Classe, via: d.id })));
/** punti caratteristica per Via: gli stessi di strumenti/duelli.mjs */
const PUNTI: Record<string, Record<string, number>> = { via_lama: { for: .5, vit: .3, des: .2 }, via_scudo: { for: .42, vit: .43, des: .15 }, via_pugnale: { des: .5, vit: .3, for: .2 }, via_arco: { des: .5, vit: .3, for: .2 }, via_lama_oscura: { for: .38, int: .32, vit: .3 }, via_eclissi: { int: .45, for: .25, vit: .3 }, via_fenice: { int: .5, vit: .4, des: .1 }, via_fulmine: { int: .5, vit: .4, des: .1 } };
export const ARMA: Record<string, string> = { via_lama: 'spadone', via_scudo: 'spada', via_pugnale: 'pugnali', via_arco: 'arco', via_lama_oscura: 'spada', via_eclissi: 'spada', via_fenice: 'campana', via_fulmine: 'ventaglio' };

const SCHIVA: Record<string, number> = { passo_ombra: 0.2, spiriti_vendicativi: 0.22, saetta_errante: 0.22, fendente_sole: 0.6, pestone_sismico: 0.45, cielo_frecce: 0.45, tempesta: 0.45, fenice_nascente: 0.45 };
/** ultima abilità lanciata e schivata già decisa, per giocatore */ const ultima = new Map<number, string>(), decisa = new Map<number, { gettone: number; si: boolean }>();

function duellante(b: Banco, i: number, regno: 'solenne' | 'umbrar', livello: number, z: number): Entita {
  const { classe, via } = VIE[i], e = eroe(b, { classe, via, regno, livello, abilita: 10, x: 0, z, nome: regno }), st = e.g!.stato; let resta = st.puntiCaratteristica; const tot = resta;
  for (const [k, q] of Object.entries(PUNTI[via])) { const n = Math.min(resta, Math.round(tot * q), 90 - (st.caratteristiche as any)[k]); (st.caratteristiche as any)[k] += n; resta -= n; }
  for (const k of [...Object.keys(PUNTI[via]), 'vit', 'des', 'for', 'int']) { const n = Math.min(resta, 90 - (st.caratteristiche as any)[k]); (st.caratteristiche as any)[k] += n; resta -= n; }
  const grado: Grado = livello >= 99 ? 'S' : livello >= 75 ? 'A' : livello >= 50 ? 'B' : 'C'; for (const a of st.abilita) if (ABILITA.get(a.id)!.via) a.grado = grado;
  // equipaggiamento alla pari: arma e corredo comuni del proprio livello
  b.sim.mondo.s.giocatore.ricalcola(e); e.vita = e.vitaMax; st.mana = st.manaMax; return e;
}
function pensa(b: Banco, e: Entita, n: Entita, caso: ReturnType<typeof creaCaso>, k: number) {
  if (e.morto) return; const st = e.g!.stato, l = lavoro(e), ora = b.sim.mondo.ora, d = distanza(e, n), dir = versoDa(e, n), tiro = l.arma.portata > 5, ideale = tiro ? (st.via === 'via_fenice' ? 6 : Math.min(l.arma.portata - 1.5, 12)) : l.arma.portata * 0.8, C = b.sim.mondo.s.combattimento;
  const cmd = (c: any) => { if (c.t === 'abilita') ultima.set(e.id, c.id); return b.sim.comando(e.id, { n: k, ...c }); }, verso = d > ideale ? 1 : tiro && d < ideale - 3 ? -0.7 : 0;
  cmd({ t: 'muovi', dx: Math.sin(dir) * verso, dz: Math.cos(dir) * verso, x: e.x, z: e.z });
  // schivata da persona: decide una volta per abilità (stesse probabilità di strumenti/duelli.mjs) e parte poco prima dell'impatto
  const mn = lavoro(n).mossa, a = ABILITA.get(ultima.get(n.id) ?? '');
  if (mn?.tipo === 'abilita' && a?.tipo === 'attacco') {
    if (decisa.get(e.id)?.gettone !== mn.gettone) decisa.set(e.id, { gettone: mn.gettone, si: st.schivate.cariche > 0 && caso.prova(SCHIVA[a.id] ?? 0.38) });
    const volo = a.forma?.tipo === 'proiettile' || a.forma?.tipo === 'linea' ? d / 28 : a.forma?.tipo === 'salto' ? 0.35 : 0, q = decisa.get(e.id)!;
    if (q.si && ora >= mn.libera + volo - 0.16) { q.si = false; return cmd({ t: 'schiva', dir: dir + (tiro ? 3.14 : 0.6 * (caso.prova(0.5) ? 1 : -1)) }); }
  }
  if (l.mossa && ora < l.mossa.fine) return;
  for (const v of [...st.abilita].sort((p, q) => ABILITA.get(q.id)!.coefficiente - ABILITA.get(p.id)!.coefficiente)) {
    const a = ABILITA.get(v.id)!; if (v.prontaA > ora || st.mana < v.mana) continue;
    if (a.tipo === 'cura') { if (e.vita < e.vitaMax * 0.66) return cmd({ t: 'abilita', id: v.id, dir, bersaglio: e.id }); continue; }
    if (a.tipo === 'potenziamento') { if (!C.ha(e, v.id) && (a.id !== 'spirito_indomito' || e.vita < e.vitaMax * 0.7)) return cmd({ t: 'abilita', id: v.id, dir }); continue; }
    const f = a.forma!, portata = f.tipo === 'linea' ? f.lunghezza : 'gittata' in f ? f.gittata : f.raggio; if (d <= portata - 0.2) return cmd({ t: 'abilita', id: v.id, dir, punto: { x: n.x, z: n.z }, bersaglio: n.id });
  }
  if (d <= l.arma.portata + 0.4) cmd({ t: 'attacca', dir, bersaglio: n.id });
}
/** i e j sono posti in VIE. Il primo è di Solenne, il secondo di Umbrar: per una misura alla pari si gioca ogni coppia da tutte e due le parti. */
export function duello(i: number, j: number, livello: number, seme: number, armi: { solenne?: string; umbrar?: string } = {}): { vince: number; durata: number } {
  const b = banco({}, seme), O = b.sim.mondo.s.oggetti, vero = O.bonus.bind(O), caso = creaCaso(seme * 7 + 1);
  O.bonus = (e) => ({ ...vero(e), arma: { tipo: armi[e.regno as 'solenne'] ?? ARMA[e.g!.stato.via ?? ''] ?? 'spada', livello, piu: 0 }, attArma: ATT(livello), difesa: DIF(livello) * (['via_lama', 'via_pugnale', 'via_arco', 'via_fenice'].includes(e.g!.stato.via ?? '') ? 0.78 : 1), incisioni: INC(livello) });
  const A = duellante(b, i, 'solenne', livello, -6), B = duellante(b, j, 'umbrar', livello, 6), t = b.sim.mondo.ora; let k = 0; ultima.clear(); decisa.clear();
  while (!A.morto && !B.morto && b.sim.mondo.ora - t < 90) { k++; pensa(b, A, B, caso, k); pensa(b, B, A, caso, k); b.passi(PASSO); if (k % 200 === 0) { b.eventi(A); b.eventi(B); } }
  return { vince: A.morto ? 0 : B.morto ? 1 : A.vita / A.vitaMax > B.vita / B.vitaMax ? 1 : 0, durata: b.sim.mondo.ora - t };
}
const piu = (l: number) => 2 + 5 * (l / 99) ** 0.7, ATT = (l: number) => attArma(l) * moltPiu(piu(l)), DIF = (l: number) => difSet(l) * moltPiu(piu(l));
/** le Incisioni del giocatore tipico di strumenti/bilanciamento.mjs */
const INC = (l: number) => ({ vita: Math.round(2600 * (l / 99) ** 1.6), 'attacco %': 20 * (l / 99) ** 1.1, 'difesa %': 15 * (l / 99) ** 1.1, 'critico %': 10 * l / 99 });

/** Stessa Via, due armi diverse: quante volte su 1 vince la prima. Ognuna gioca da tutte e due le parti. */
export function armaControArma(via: string, a: string, b: string, livello: number, prove: number, seme = 0) {
  const i = VIE.findIndex((v) => v.via === via); let v = 0, durata = 0;
  for (let s = 0; s < prove; s++) { const p = duello(i, i, livello, seme + s * 2 + 1, { solenne: a, umbrar: b }), q = duello(i, i, livello, seme + s * 2 + 2, { solenne: b, umbrar: a }); v += p.vince + 1 - q.vince; durata += p.durata + q.durata; }
  return { vince: v / (2 * prove), durata: durata / (2 * prove) };
}

/** Vittorie di ogni Via su 100 a quel livello, e la tabella uno contro uno. soloVia: soltanto gli scontri di quella Via. */
export function torneo(livello: number, prove: number, soloVia?: string, seme = 0) {
  const n = VIE.length, M = VIE.map(() => VIE.map(() => 0)); let durata = 0, fatti = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && (!soloVia || VIE[i]!.via === soloVia || VIE[j]!.via === soloVia)) for (let s = 0; s < prove; s++) {
    const r = duello(i, j, livello, seme + s + 1 + i * 100 + j * 1000); M[i]![j]! += r.vince; M[j]![i]! += 1 - r.vince; durata += r.durata; fatti++;
  }
  const quote = M.map((r) => r.map((v) => v / (2 * prove)));
  return { vie: VIE.map((v) => v.via), quote, medie: quote.map((r) => r.reduce((a, b) => a + b, 0) / (n - 1)), durata: durata / fatti };
}
