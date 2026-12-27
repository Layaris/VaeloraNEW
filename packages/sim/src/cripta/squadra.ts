// Una squadra di giocatori finti che fa la Cripta intera, per misurare quanto dura e quanto è dura. Lo usano le prove e tools/b/cripta.mjs; non entra nel gioco.
import { cripta as LUOGO, caricaMappa, MAPPA_CRIPTA } from '@vaelora/mappe';
import { type Classe, type Evento, type FormaPericolo } from '@vaelora/protocol';
import { attArma, CATALOGO, creaCaso, CRIPTA_DATI, difSet, moltPiu } from '@vaelora/shared';
import { banco, eroe } from '../combattimento/banco.ts';
import { ARMA, VIE } from '../combattimento/duellanti.ts';
import { ABILITA } from '../combattimento/interprete.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import { mente } from '../mostri/index.ts';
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
/** Mette addosso pezzi comuni veri, i più alti che quel livello può portare: per provare la Cripta con i numeri degli oggetti e non con quelli del giocatore tipico. Senza Incisioni e senza gioielli rari. */
export function vesti(s: Salvataggio, via: string, piu: number): Salvataggio {
  const L = s.stato.livello, classe = s.stato.classe, posti = new Map<string, { id: string; livello: number }>();
  for (const v of CATALOGO.values()) if (v.posto && v.serie && !v.solo && v.livello <= L && v.classi.includes(classe) && (v.posto !== 'arma' || v.tipo === ARMA[via]) && (v.posto !== 'mano2' || !['via_lama', 'via_pugnale', 'via_arco', 'via_fenice'].includes(via)) && v.livello > (posti.get(v.posto)?.livello ?? 0)) posti.set(v.posto, v);
  s.stato.indossato = Object.fromEntries([...posti].map(([posto, v], i) => [posto, { uid: `prova-${s.stato.nome}-${i}`, id: v.id, livello: v.livello, quanti: 1, piu, rarita: 'comune' }])) as never; return s;
}
export interface EsitoCripta {
  finita: boolean; minuti: number; /** secondi: ossari, dal primo colpo al Custode alla sua fine, lo stesso per il Re */ ossari: number; custode: number; re: number; cadute: number;
  /** quante volte il capo è tornato a posto e guarito con qualcuno ancora in piedi */ guariti: number; /** quante volte sono caduti tutti e la sala è ricominciata */ ripartenze: number; pozioni: number;
  /** quanto giocano da persone: abilità partite, colpi a terra che li avrebbero presi e quanti ne hanno scansati, cure date, compagni rialzati, volte in cui si sono tirati indietro */
  gesti: { abilita: number; cerchi: number; scansati: number; cure: number; rialzati: number; ritirate: number };
  /** cadute per sala */ dove: [number, number, number]; /** quanti mostri aveva addosso chi cadeva, in media lo fa chi legge */ addosso: number;
}
/** Come gioca una persona. schiva: quante volte su 1 esce in tempo da un cerchio. ritirata: sotto questa parte di vita smette di picchiare e gira al largo finché le pozioni non lo rimettono in piedi. resa: dopo quante volte da capo il gruppo lascia perdere */
export interface Mano { schiva: number; pozione: number; ritirata: number; resa: number }
export const MANI: Record<'distratta' | 'normale' | 'attenta', Mano> = { distratta: { schiva: 0.5, pozione: 0.45, ritirata: 0, resa: 5 }, normale: { schiva: 0.7, pozione: 0.6, ritirata: 0.3, resa: 5 }, attenta: { schiva: 0.9, pozione: 0.7, ritirata: 0.45, resa: 5 } };
/** tornato sopra questa parte di vita ricomincia a picchiare */ const RIPRESO = 0.7, /** fuori dallo scontro si riparte sopra questa vita e questo mana */ PRONTO = { vita: 0.85, mana: 0.5 };
/** per guardare dentro mentre gioca */ export const spia: { f?: (m: Mondo, e: Evento) => void } = {};
export function giocaCripta(o: { vie: string[]; livello: number; seme: number; mano?: Mano; schiva?: number; tetto?: number; /** pozioni di vita e di mana a testa */ pozioni?: number; /** livello e più di arma e corredo, se diversi da quelli del giocatore tipico */ corredo?: { livello: number; piu: number }; /** addosso pezzi comuni veri con questo più, al posto dei numeri del giocatore tipico */ vestiti?: number }): EsitoCripta {
  const sim = creaSimulazione({ mappa: caricaMappa(MAPPA_CRIPTA), seme: o.seme, inizio: ADESSO }), m = sim.mondo, O = m.s.oggetti, vero = O.bonus.bind(O), caso = creaCaso(o.seme * 13 + 5), L = o.livello, C = m.s.combattimento, mano = { ...(o.mano ?? MANI.normale), ...(o.schiva !== undefined && { schiva: o.schiva }) };
  const cl = o.corredo?.livello ?? L, cp = o.corredo?.piu ?? piu(L);
  if (o.vestiti === undefined) O.bonus = (e) => ({ ...vero(e), arma: { tipo: ARMA[e.g!.stato.via ?? ''] ?? 'spada', livello: cl, piu: 0 }, attArma: attArma(cl) * moltPiu(cp), difesa: difSet(cl) * moltPiu(cp) * (['via_lama', 'via_pugnale', 'via_arco', 'via_fenice'].includes(e.g!.stato.via ?? '') ? 0.78 : 1), incisioni: INC(L) });
  interface Cerchio { x: number; z: number; dir: number; forma: FormaPericolo; fine: number; si: Map<number, boolean>; contato?: true }
  let cerchi: Cerchio[] = []; const r: EsitoCripta = { finita: false, minuti: 0, ossari: 0, custode: 0, re: 0, cadute: 0, guariti: 0, ripartenze: 0, pozioni: 0, gesti: { abilita: 0, cerchi: 0, scansati: 0, cure: 0, rialzati: 0, ritirate: 0 }, dove: [0, 0, 0], addosso: 0 };
  const suDi = (e: Entita) => m.elenco.filter((x) => x.tipo === 'mostro' && !x.morto && mente(x).bersaglio === e.id && mente(x).stato === 'insegue');
  let sala = 0, da = -1, tornava = false; const manda = m.manda; m.manda = (e: Evento, a) => {
    spia.f?.(m, e);
    if (e.t === 'pericolo') cerchi.push({ x: e.x, z: e.z, dir: e.dir, forma: e.forma, fine: m.ora + e.durata, si: new Map() });
    if (e.t === 'annuncio' && e.chiave === 'cripta.da_capo') r.ripartenze++; if (e.t === 'annuncio' && e.chiave === 'rialza.da') r.gesti.rialzati++;
    if (e.t === 'cripta' && e.stato) { if (e.stato.sala !== sala) { if (sala === 0) r.ossari = m.ora; else r.custode = m.ora - da; sala = e.stato.sala; da = -1; } if (e.stato.fatta && !r.finita) { r.finita = true; r.re = m.ora - da; r.minuti = m.ora / 60; } } manda(e, a); };
  m.quando('danno', ({ da: chi, a }) => { if (da < 0 && chi.g && sala && (a.modello === 'custode_cripta' || a.modello === 're_sepolto')) da = m.ora; }); m.quando('morte', ({ chi }) => { if (chi.g) { r.cadute++; r.dove[sala]!++; r.addosso += suDi(chi).length; } });
  const gente = o.vie.map((via, i) => m.giocatori.get(sim.entra({ t: 'entra', nome: 'Finto' + 'abcd'[i], classe: VIE.find((v) => v.via === via)!.classe, corpo: 'm', regno: 'solenne' }, o.vestiti === undefined ? salvatoPer(via, L, 'Finto' + 'abcd'[i]) : vesti(salvatoPer(via, L, 'Finto' + 'abcd'[i]), via, o.vestiti)))!);
  for (const e of gente) { m.s.giocatore.ricalcola(e); e.vita = e.vitaMax; if (o.pozioni !== undefined) e.g!.stato.pozioni = { vita: o.pozioni, mana: o.pozioni }; } for (const e of gente.slice(1)) { sim.comando(gente[0]!.id, { t: 'gruppo', azione: 'invita', chi: e.id }); sim.comando(e.id, { t: 'gruppo', azione: 'accetta', chi: gente[0]!.id }); }
  interface Testa { fermo: { x: number; z: number; da: number; gira: number; verso: number; /** quante volte di fila: ogni volta insiste di più */ volte: number }; pensaA: number; /** si sta tirando indietro */ indietro: boolean; verso: 1 | -1 }
  const teste = gente.map((e): Testa => ({ fermo: { x: e.x, z: e.z, da: 0, gira: 0, verso: 1, volte: 0 }, pensaA: 0, indietro: false, verso: 1 })); let k = 0; const PICCHI = new Map([...ABILITA.values()].map((a) => [a.id, a.coefficiente]));

  function pensa(e: Entita, i: number) {
    const st = e.g!.stato, T = teste[i]!, cmd = (c: any) => sim.comando(e.id, { n: ++k, ...c }), l = lavoro(e);
    const vai = (dir: number | null) => cmd({ t: 'muovi', dx: dir === null ? 0 : Math.sin(dir), dz: dir === null ? 0 : Math.cos(dir), x: e.x, z: e.z });
    if (e.morto) { T.indietro = false; if (m.passo % 40 === 0 && !m.s.canti.occupato(gente.find((x) => !x.morto && Math.hypot(x.x - e.x, x.z - e.z) < 3) ?? e)) cmd({ t: 'rialzati', dove: 'villaggio' }); return; }
    if (m.s.canti.occupato(e)) return;   // sta rialzando un compagno: fermo
    // chi spinge contro un pilastro o un braciere senza avanzare gli gira attorno, come fa una persona
    const muovi = (dir: number | null) => { const f = T.fermo; if (dir === null || Math.hypot(e.x - f.x, e.z - f.z) > 0.5) Object.assign(f, { x: e.x, z: e.z, da: m.ora }); else if (m.ora - f.da > 0.8) { f.volte++; Object.assign(f, { da: m.ora, gira: m.ora + 0.5 + 0.3 * f.volte, verso: -f.verso }); } if (m.ora - f.gira > 2) f.volte = 0; vai(dir !== null && m.ora < f.gira ? dir + 1.7 * f.verso : dir); };
    const verso = (x: { x: number; z: number }) => Math.atan2(x.x - e.x, x.z - e.z), lontano = (x: { x: number; z: number }) => Math.hypot(x.x - e.x, x.z - e.z);
    if (e.vita < e.vitaMax * mano.pozione && st.pozioni.vita && l.pozione.vita.prontaA <= m.ora) { cmd({ t: 'pozione', tipo: 'vita' }); r.pozioni++; } if (st.mana < st.manaMax * 0.35 && l.pozione.mana.prontaA <= m.ora) cmd({ t: 'pozione', tipo: 'mana' });
    for (const c of cerchi) {   // via dal cerchio, con il tempo di reazione di una persona
      if (c.fine <= m.ora || !C.nellaForma(c.forma, c.x, c.z, c.dir, e)) continue; if (!c.si.has(e.id)) c.si.set(e.id, caso.prova(mano.schiva)); if (!c.si.get(e.id) || c.fine - m.ora > 0.85) continue;
      const via = c.forma.tipo === 'linea' ? c.dir + Math.PI / 2 : Math.atan2(e.x - c.x, e.z - c.z); if (st.schivate.cariche && c.fine - m.ora < 0.45) cmd({ t: 'schiva', dir: via }); else muovi(via); return;
    }
    if (l.mossa && m.ora < l.mossa.fine) return; if (T.pensaA > m.ora) return;
    const vivi = m.elenco.filter((x) => x.tipo === 'mostro' && !x.morto), addosso = suDi(e), lotta = vivi.some((x) => mente(x).stato === 'insegue');
    // chi può toglie un compagno da terra: serve non essere nel mirino e non combattere da sei secondi (docs/02.5)
    const giu = gente.find((x) => x.morto && lavoro(x).rialzi < 3), chiVa = giu && gente.filter((x) => !x.morto && !suDi(x).length && x.vita > x.vitaMax * 0.4).sort((a, b) => Math.hypot(a.x - giu.x, a.z - giu.z) - Math.hypot(b.x - giu.x, b.z - giu.z))[0];
    if (giu && chiVa === e && (!lotta || gente.filter((x) => !x.morto).length > 1)) { if (lontano(giu) > 2.4) return muovi(verso(giu)); muovi(null); if (!C.inCombattimento(e)) cmd({ t: 'rialza', chi: giu.id }); return; }
    // chi sta per cadere si tira indietro: gira attorno alla sala, che i morti sono più lenti dei vivi
    if (!addosso.length || e.vita > e.vitaMax * RIPRESO || !st.pozioni.vita) T.indietro = false; else if (e.vita < e.vitaMax * mano.ritirata && !T.indietro) { T.indietro = true; r.gesti.ritirate++; const q = LUOGO.SALE[sala as 0].stanza, x0 = (q.x0 + q.x1) / 2, z0 = (q.z0 + q.z1) / 2, p = addosso[0]!; T.verso = Math.sin(Math.atan2(e.x - x0, e.z - z0) - Math.atan2(p.x - x0, p.z - z0)) >= 0 ? 1 : -1; }
    if (T.indietro) {
      const cura = st.abilita.find((v) => v.livello && v.prontaA <= m.ora && st.mana >= v.mana && (ABILITA.get(v.id)!.tipo === 'cura' || v.id === 'spirito_indomito')); if (cura) { r.gesti.cure++; cmd({ t: 'abilita', id: cura.id, dir: e.dir, bersaglio: e.id }); return; }
      const vicino = Math.min(...addosso.map(lontano)); if (vicino < 9) { const q = LUOGO.SALE[sala as 0].stanza, x0 = (q.x0 + q.x1) / 2, z0 = (q.z0 + q.z1) / 2, a = Math.atan2(e.x - x0, e.z - z0) + T.verso * 0.6, R = Math.min(q.x1 - q.x0, q.z1 - q.z0) / 2 - 3; return muovi(verso({ x: x0 + Math.sin(a) * R, z: z0 + Math.cos(a) * R })); }
      if (l.arma.portata <= 5) return muovi(null);
    }
    let b: Entita | null = null, d = Infinity; for (const x of vivi) { const q = lontano(x) - (x.modello === 'ossuto_cripta' && sala === 2 ? 4 : 0); if (q < d && (q < 14 || LUOGO.salaDi(x.z) === sala)) { d = q; b = x; } }
    // fuori dallo scontro si aspetta di essere tutti in piedi, curati e senza la debolezza di chi è appena caduto
    if (!lotta && (giu || gente.some((x) => !x.morto && (x.vita < x.vitaMax * PRONTO.vita || x.g!.stato.mana < x.g!.stato.manaMax * PRONTO.mana || C.ha(x, 'debolezza'))))) return muovi(null);
    const guida = gente[0]!; if (!b || (i && !guida.morto && d > 22 && lontano(guida) > 5)) { b = null; if (i === 0 || guida.morto) return muovi(null); }
    const meta = b ?? guida, porta = lontano(meta) > 12 && (LUOGO.salaDi(e.z) < LUOGO.salaDi(meta.z) || e.z > 39) ? { x: 0, z: e.z - 8 } : meta, dir = verso(porta); if (!b || porta !== meta) return muovi(dir);
    if (d > 15 && e.vita < e.vitaMax * 0.6) return muovi(null);
    // il capo si batte nella sua sala: dalla porta i colpi non contano, e il gioco lo dice
    if (sala) { const q = LUOGO.SALE[sala as 1].stanza; if (e.z > q.z1 - 0.5) return muovi(verso({ x: 0, z: q.z1 - 3 })); }
    // chi tira da lontano arretra davanti al Re, che è più lento di lui, girando attorno alla sala
    if (l.arma.portata > 5 && b.modello === 're_sepolto' && d < 5.5 && caso.prova(0.6)) return muovi(Math.atan2(-e.x, -36 - e.z) + (Math.hypot(e.x, e.z + 36) > 6 ? 0.9 : 1.7));
    d = lontano(b) - b.raggio; const tiro = l.arma.portata > 5, ideale = tiro ? Math.min(l.arma.portata - 1.5, 11) : l.arma.portata * 0.75; muovi(d > ideale ? dir : null);
    for (const v of [...st.abilita].sort((p, q) => PICCHI.get(q.id)! - PICCHI.get(p.id)!)) {
      const a = ABILITA.get(v.id)!; if (!v.livello || v.prontaA > m.ora || st.mana < v.mana) continue;
      if (a.tipo === 'cura') { const chi = gente.filter((x) => !x.morto && x.vita < x.vitaMax * 0.6).sort((p, q) => p.vita / p.vitaMax - q.vita / q.vitaMax)[0]; if (chi) { r.gesti.cure++; cmd({ t: 'abilita', id: v.id, dir, bersaglio: chi.id }); return; } continue; }
      if (a.tipo === 'potenziamento') { if (d < 10 && !C.ha(e, v.id) && (v.id !== 'spirito_indomito' || e.vita < e.vitaMax * 0.7)) { r.gesti.abilita++; cmd({ t: 'abilita', id: v.id, dir }); return; } continue; }
      const f = a.forma!, portata = f.tipo === 'linea' ? f.lunghezza : 'gittata' in f ? f.gittata : f.raggio; if (d <= portata - 0.2) { r.gesti.abilita++; cmd({ t: 'abilita', id: v.id, dir, punto: { x: b.x, z: b.z }, bersaglio: b.id }); T.pensaA = m.ora + 0.15; return; }
    }
    if (d <= l.arma.portata + 0.2) cmd({ t: 'attacca', dir, bersaglio: b.id });
  }
  while (!r.finita && r.ripartenze < mano.resa && m.ora < (o.tetto ?? 2390)) {
    // chi era nel cerchio quando è comparso: scansato se all'arrivo del colpo è fuori, o sta schivando
    for (const c of cerchi) { if (!c.contato && c.fine - m.ora < 0.03) { c.contato = true; r.gesti.cerchi += c.si.size; for (const id of c.si.keys()) { const e = m.giocatori.get(id); if (e && !e.morto && (e.g!.invulnerabileFinoA > m.ora || !C.nellaForma(c.forma, c.x, c.z, c.dir, e))) r.gesti.scansati++; } } }
    gente.forEach(pensa); sim.passo(); { const c = m.elenco.find((x) => x.modello === 'custode_cripta' || x.modello === 're_sepolto'), torna = !!c && !c.morto && mente(c).stato === 'ritorno'; if (torna && !tornava && gente.some((g) => !g.morto)) r.guariti++; tornava = torna; } if (m.passo % 100 === 0) { for (const e of gente) sim.ritira(e.id); cerchi = cerchi.filter((c) => c.fine >= m.ora); }
  }
  if (!r.finita) r.minuti = m.ora / 60; return r;
}
export const DUE: Record<string, string[]> = { guerriero: ['via_lama', 'via_scudo'], ninja: ['via_pugnale', 'via_arco'], eclissario: ['via_lama_oscura', 'via_eclissi'], sciamana: ['via_fulmine', 'via_fenice'] };
