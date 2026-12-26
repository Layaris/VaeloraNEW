// Una squadra di giocatori finti che fa la Cripta intera, per misurare quanto dura e quanto è dura. Lo usano le prove e tools/b/cripta.mjs; non entra nel gioco.
import { cripta as LUOGO, caricaMappa, MAPPA_CRIPTA } from '@vaelora/mappe';
import { type Classe, type Evento, type FormaPericolo } from '@vaelora/protocol';
import { attArma, creaCaso, CRIPTA_DATI, difSet, moltPiu } from '@vaelora/shared';
import { banco, eroe } from '../combattimento/banco.ts';
import { ARMA, VIE } from '../combattimento/duellanti.ts';
import { ABILITA } from '../combattimento/interprete.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import type { Entita, Mondo, Salvataggio } from '../nucleo.ts';
import { creaSimulazione } from '../simulazione.ts';

/** l'equipaggiamento del giocatore tipico di strumenti/bilanciamento.mjs */
const piu = (l: number) => 2 + 5 * (l / 99) ** 0.7, INC = (l: number) => ({ vita: Math.round(2600 * (l / 99) ** 1.6), 'attacco %': 20 * (l / 99) ** 1.1, 'difesa %': 15 * (l / 99) ** 1.1, 'critico %': 10 * l / 99 });
const PUNTI: Record<Classe, [string, number][]> = { guerriero: [['for', .5], ['vit', .3], ['des', .2]], ninja: [['des', .5], ['vit', .3], ['for', .2]], eclissario: [['for', .38], ['int', .32], ['vit', .3]], sciamana: [['int', .5], ['vit', .4], ['des', .1]] };
export const ADESSO = 1.8e9;
/** un salvataggio pronto per la Cripta: `sala` è quella del biglietto */
export function salvatoPer(via: string, livello: number, nome: string, o: { sala?: number; id?: string; extra?: object } = {}): Salvataggio {
  const { classe } = VIE.find((v) => v.via === via)!, b = banco({}, 3), e = eroe(b, { classe, via, livello, abilita: Math.min(10, livello >> 1), nome }), st = e.g!.stato, n = st.puntiCaratteristica;
  for (const [k, q] of PUNTI[classe]) { const d = Math.min(st.puntiCaratteristica, Math.round(n * q)); (st.caratteristiche as any)[k] += d; st.puntiCaratteristica -= d; } st.pozioni = { vita: 60, mana: 60 }; b.sim.mondo.s.giocatore.ricalcola(e); e.vita = e.vitaMax; st.vita = Math.ceil(e.vita); st.mana = st.manaMax;
  const s = b.sim.salva(e.id)!; (s.extra.oggetti as any).cripta = { id: o.id ?? '1', fino: ADESSO + CRIPTA_DATI.limiteMinuti * 60, sala: o.sala ?? 0, da: { x: 436, z: -421, canale: 1 }, ...o.extra }; return s;
}
export interface EsitoCripta { finita: boolean; minuti: number; /** secondi: ossari, dal primo colpo al Custode alla sua fine, lo stesso per il Re */ ossari: number; custode: number; re: number; cadute: number; ripartenze: number; pozioni: number }
/** per guardare dentro mentre gioca */ export const spia: { f?: (m: Mondo, e: Evento) => void } = {};
/** schiva: quante volte su 1 esce in tempo da un cerchio */
export function giocaCripta(o: { vie: string[]; livello: number; seme: number; schiva?: number; tetto?: number }): EsitoCripta {
  const sim = creaSimulazione({ mappa: caricaMappa(MAPPA_CRIPTA), seme: o.seme, inizio: ADESSO }), m = sim.mondo, O = m.s.oggetti, vero = O.bonus.bind(O), caso = creaCaso(o.seme * 13 + 5), L = o.livello;
  O.bonus = (e) => ({ ...vero(e), arma: { tipo: ARMA[e.g!.stato.via ?? ''] ?? 'spada', livello: L, piu: 0 }, attArma: attArma(L) * moltPiu(piu(L)), difesa: difSet(L) * moltPiu(piu(L)) * (['via_lama', 'via_pugnale', 'via_arco', 'via_fenice'].includes(e.g!.stato.via ?? '') ? 0.78 : 1), incisioni: INC(L) });
  const cerchi: { x: number; z: number; dir: number; forma: FormaPericolo; fine: number; si: Map<number, boolean> }[] = [], r: EsitoCripta = { finita: false, minuti: 0, ossari: 0, custode: 0, re: 0, cadute: 0, ripartenze: 0, pozioni: 0 };
  let sala = 0, da = -1; const manda = m.manda; m.manda = (e: Evento, a) => {
    spia.f?.(m, e);
    if (e.t === 'pericolo') cerchi.push({ x: e.x, z: e.z, dir: e.dir, forma: e.forma, fine: m.ora + e.durata, si: new Map() });
    if (e.t === 'annuncio' && e.chiave === 'cripta.da_capo') { r.ripartenze++; } if (e.t === 'cripta' && e.stato) { if (e.stato.sala !== sala) { if (sala === 0) r.ossari = m.ora; else r.custode = m.ora - da; sala = e.stato.sala; da = -1; } if (e.stato.fatta && !r.finita) { r.finita = true; r.re = m.ora - da; r.minuti = m.ora / 60; } } manda(e, a); };
  m.quando('danno', ({ da: chi, a }) => { if (da < 0 && chi.g && sala && (a.modello === 'custode_cripta' || a.modello === 're_sepolto')) da = m.ora; }); m.quando('morte', ({ chi }) => { if (chi.g) r.cadute++; });
  const gente = o.vie.map((via, i) => m.giocatori.get(sim.entra({ t: 'entra', nome: 'Finto' + 'abcd'[i], classe: VIE.find((v) => v.via === via)!.classe, corpo: 'm', regno: 'solenne' }, salvatoPer(via, L, 'Finto' + 'abcd'[i])))!);
  for (const e of gente) { m.s.giocatore.ricalcola(e); e.vita = e.vitaMax; } for (const e of gente.slice(1)) { sim.comando(gente[0]!.id, { t: 'gruppo', azione: 'invita', chi: e.id }); sim.comando(e.id, { t: 'gruppo', azione: 'accetta', chi: gente[0]!.id }); }
  let k = 0; const fermi: { x: number; z: number; da: number; gira: number; verso: number }[] = [], pensaA = new Map<number, number>();
  function pensa(e: Entita, i: number) {
    const st = e.g!.stato, cmd = (c: any) => sim.comando(e.id, { n: ++k, ...c }), l = lavoro(e); if (e.morto) { if (m.passo % 40 === 0) cmd({ t: 'rialzati', dove: 'villaggio' }); return; }
    // chi spinge contro un pilastro o un braciere senza avanzare gli gira attorno, come fa una persona
    const muovi = (dir: number | null) => { const f = (fermi[i] ??= { x: e.x, z: e.z, da: m.ora, gira: 0, verso: 1 }); if (dir === null || Math.hypot(e.x - f.x, e.z - f.z) > 0.5) Object.assign(f, { x: e.x, z: e.z, da: m.ora }); else if (m.ora - f.da > 0.8) Object.assign(f, { da: m.ora, gira: m.ora + 0.7, verso: -f.verso }); vai(dir !== null && m.ora < f.gira ? dir + 1.7 * f.verso : dir); };
    const vai = (dir: number | null) => cmd({ t: 'muovi', dx: dir === null ? 0 : Math.sin(dir), dz: dir === null ? 0 : Math.cos(dir), x: e.x, z: e.z });
    if (e.vita < e.vitaMax * 0.5 && st.pozioni.vita && l.pozione.vita.prontaA <= m.ora) { cmd({ t: 'pozione', tipo: 'vita' }); r.pozioni++; } if (st.mana < st.manaMax * 0.3 && l.pozione.mana.prontaA <= m.ora) cmd({ t: 'pozione', tipo: 'mana' });
    for (const c of cerchi) {   // via dal cerchio, con il tempo di reazione di una persona
      if (c.fine <= m.ora || !m.s.combattimento.nellaForma(c.forma, c.x, c.z, c.dir, e)) continue; if (!c.si.has(e.id)) c.si.set(e.id, caso.prova(o.schiva ?? 0.7)); if (!c.si.get(e.id) || c.fine - m.ora > 0.85) continue;
      const via = c.forma.tipo === 'linea' ? c.dir + Math.PI / 2 : Math.atan2(e.x - c.x, e.z - c.z); if (st.schivate.cariche && c.fine - m.ora < 0.45) cmd({ t: 'schiva', dir: via }); else muovi(via); return;
    }
    if (l.mossa && m.ora < l.mossa.fine) return; if ((pensaA.get(e.id) ?? 0) > m.ora) return;
    let b: Entita | null = null, d = Infinity; for (const x of m.elenco) if (x.tipo === 'mostro' && !x.morto) { const q = Math.hypot(x.x - e.x, x.z - e.z) - (x.modello === 'ossuto_cripta' && sala === 2 ? 4 : 0); if (q < d && (q < 14 || LUOGO.salaDi(x.z) === sala)) { d = q; b = x; } }
    const guida = gente[0]!; if (!b || (i && !guida.morto && d > 22 && Math.hypot(guida.x - e.x, guida.z - e.z) > 5)) { b = null; if (i === 0 || guida.morto) return muovi(null); }
    const meta = b ?? guida, porta = Math.hypot(meta.x - e.x, meta.z - e.z) > 12 && (LUOGO.salaDi(e.z) < LUOGO.salaDi(meta.z) || e.z > 39) ? { x: 0, z: e.z - 8 } : meta, dir = Math.atan2(porta.x - e.x, porta.z - e.z); if (!b || porta !== meta) return muovi(dir);
    // sempre meno di mezzo giro di vita prima di andare avanti: chi sta male aspetta
    if (d > 15 && e.vita < e.vitaMax * 0.6) return muovi(null);
    // chi tira da lontano arretra davanti al Re, che è più lento di lui, girando attorno alla sala
    if (l.arma.portata > 5 && b.modello === 're_sepolto' && d < 5.5 && caso.prova(0.6)) return muovi(Math.atan2(-e.x, -36 - e.z) + (Math.hypot(e.x, e.z + 36) > 6 ? 0.9 : 1.7));
    d = Math.hypot(b.x - e.x, b.z - e.z) - b.raggio; const tiro = l.arma.portata > 5, ideale = tiro ? Math.min(l.arma.portata - 1.5, 11) : l.arma.portata * 0.75; muovi(d > ideale ? dir : null);
    for (const v of [...st.abilita].sort((p, q) => ABILITA.get(q.id)!.coefficiente - ABILITA.get(p.id)!.coefficiente)) {
      const a = ABILITA.get(v.id)!; if (!v.livello || v.prontaA > m.ora || st.mana < v.mana) continue;
      if (a.tipo === 'cura') { const chi = gente.filter((x) => !x.morto && x.vita < x.vitaMax * 0.6)[0]; if (chi) { cmd({ t: 'abilita', id: v.id, dir, bersaglio: chi.id }); return; } continue; }
      if (a.tipo === 'potenziamento') { if (d < 10 && !m.s.combattimento.ha(e, v.id)) { cmd({ t: 'abilita', id: v.id, dir }); return; } continue; }
      const f = a.forma!, portata = f.tipo === 'linea' ? f.lunghezza : 'gittata' in f ? f.gittata : f.raggio; if (d <= portata - 0.2) { cmd({ t: 'abilita', id: v.id, dir, punto: { x: b.x, z: b.z }, bersaglio: b.id }); pensaA.set(e.id, m.ora + 0.15); return; }
    }
    if (d <= l.arma.portata + 0.2) cmd({ t: 'attacca', dir, bersaglio: b.id });
  }
  while (!r.finita && m.ora < (o.tetto ?? 2390)) { gente.forEach(pensa); sim.passo(); if (m.passo % 100 === 0) { for (const e of gente) sim.ritira(e.id); while (cerchi.length && cerchi[0]!.fine < m.ora) cerchi.shift(); } }
  if (!r.finita) r.minuti = m.ora / 60; return r;
}
export const DUE: Record<string, string[]> = { guerriero: ['via_lama', 'via_scudo'], ninja: ['via_pugnale', 'via_arco'], eclissario: ['via_lama_oscura', 'via_eclissi'], sciamana: ['via_fulmine', 'via_fenice'] };
