// Che cosa vede ogni giocatore: appare, sparisce, fotografie con le sole differenze, stato cambiato.
// Regge mille persone nello stesso punto: ogni entità si prepara una volta sola per passo e vale per tutti; ognuno tiene un elenco corto di chi vede;
// ogni entità sa chi la sta guardando, così un colpo si consegna solo a loro e non si prova con mille giocatori.
import { FOTO_AL_SECONDO, PASSO, type Evento, type IdEntita, type RigaFoto, type SchedaEntita, type StatoGiocatore, type Vec2 } from '@vaelora/protocol';
import { conti } from '../appunti.ts';
import { creaFotografo } from '../codifica/foto.ts';
import { conPezzi, spezza, type PezziScheda } from '../codifica/righe.ts';
import { VISTA, type Destinatari, type Entita, type Mondo } from '../nucleo.ts';

export function scheda(e: Entita): SchedaEntita {
  return {
    id: e.id, tipo: e.tipo, modello: e.modello, nome: e.nome, livello: e.livello, x: giro(e.x, 100), z: giro(e.z, 100), dir: giro(e.dir, 100), vita: e.vita, vitaMax: e.vitaMax,
    ...(e.regno && { regno: e.regno }), ...(e.corpo && { corpo: e.corpo }), ...(e.fattezze && { fattezze: { ...e.fattezze } }), ...(e.aspetto && { aspetto: { ...e.aspetto } }), ...(e.rarita && { rarita: e.rarita }), ...(e.ostile !== undefined && { ostile: e.ostile }), ...(e.fama && { fama: e.fama }), ...(e.libera && { libera: true }), ...(e.coperto && { coperto: true }), ...(e.squadra !== undefined && { squadra: e.squadra }), ...(e.sella && { sella: e.sella }), ...(e.seduto && { seduto: true }), ...(e.titolo && { titolo: e.titolo }), ...(e.compagnia && { compagnia: e.compagnia }), ...(e.famiglio && { famiglio: { ...e.famiglio } }), ...(e.b?.perso && { perso: { di: [...e.b.di], finoA: giro(e.b.riservatoFinoA, 100), ...(e.b.gruppo && { poi: [...e.b.gruppo], tuttiDa: giro(e.b.tuttiA!, 100) }) } }),
  };
}
/** `dati.grado` di un potenziamento, da numero a lettera (lo scrive combattimento/mosse.ts) */ const GRADI = [undefined, 'C', 'B', 'A', 'S'] as const;
const OGNI = Math.round(1 / FOTO_AL_SECONDO / PASSO);
const giro = (n: number, u: number) => Math.round(n * u) / u;

/** Tetto alle presenze mostrate a un giocatore quando il posto è affollato (docs/21.6): le più vicine, più chi conta sempre (sé stessi, gruppo, bersaglio, chi colpisce o è colpito, pietre, persone del villaggio). */
export const MASSIME_VISTE = 120;
/** docs/01.2: i 20 più vicini in dettaglio pieno. Nella folla solo di questi, del gruppo e del bersaglio arrivano anche i colpi scambiati con altri; degli altri la vita, dalla fotografia. Di chi prende tanti colpi insieme gli estranei ne ricevono uno per fotografia: chi dà e chi prende li ricevono tutti. */
const IN_DETTAGLIO = 20;
/** Vantaggio in metri per chi si vede già: al bordo del tetto nessuno lampeggia. */
const VANTAGGIO = 4;
/** Nella folla: ogni quante fotografie si rifà la scelta di chi si vede, e ogni quante arriva chi è lontano (docs/21.4: 5 al secondo, mai a zero). */
const SCEGLI_OGNI = 5, LONTANI_OGNI = 2;
/** Quando quelli nella folla sono più di così si allungano gli intervalli dei lontani e della scelta, mai il passo della simulazione né le fotografie dei vicini (docs/21.6). */
const FOLLA_GRANDE = 300, ALLUNGA = 2;
/** Nella folla grande quanti, tra i più vicini, restano sempre a 10 fotografie al secondo; gli altri con cui ci si batte arrivano a 5 (docs/21.4) */ const A_RITMO_PIENO = 40;
/** Fuori dalla folla la scelta si rifà una fotografia sì e una no: con questi metri di anticipo, più di quanto corrano in un decimo due che si vengono incontro, nessuno arriva tardi. Chi nasce vicino si vede comunque subito. */
const RIVEDI_OGNI = 2, ANTICIPO = 2.5;
/** Per tanti secondi chi mi ha colpito, o ho colpito, resta in vista comunque. */
const RICORDA_SCONTRO = 3;
/** Ogni quanti passi si riguarda un mostro che dorme (oltre i 75 metri da chiunque): la valle grande ne ha centinaia. */
const RIGUARDA_CHI_DORME = 10, addormentato = (e: Entita) => e.tipo === 'mostro' && !e.morto && (e.m?.ia as { stato?: string } | undefined)?.stato === 'dorme';
/** Celle in cui si cerca chi è vicino, metri. */
const CELLA = 32;

/** Quello che serve di un'entità: si aggiorna una volta sola per passo e vale per tutti quelli che la guardano. Sta anche nell'entità stessa (e.vista), così non si cerca. */
interface Voce {
  e: Entita; /** posto nelle tavole */ k: number; riga: RigaFoto; nome: string; livello: number; vitaMax: number; ostile?: boolean; fama?: number; libera?: boolean; coperto?: boolean; squadra?: 0 | 1; sella?: number; seduto?: boolean; titolo?: string; famiglio?: Entita['famiglio']; compagnia?: Entita['compagnia']; arma?: string; armatura?: string; tinta?: string; piuArma: number; piuArmatura: number;
  velata: boolean; /** a chi è riservata */ per?: IdEntita[]; /** la scheda pronta: vale per un passo e finché la riga è quella */ appare: Evento | null; appareA: number; appareCon: RigaFoto | null; /** il testo della scheda, e di quale versione */ pezzi: PezziScheda | null; pezziA: number; base: SchedaEntita | null; /** la riga di chi appare a metà di una mossa: la scheda non dice l'azione, quindi per chi guarda è ferma */ ferma: RigaFoto | null; fermaDi: RigaFoto | null;
  guardie: Set<Occhi>; /** chi la guarda da vicino */ attente: Set<Occhi>; /** se è un giocatore, i suoi occhi */ occhi: Occhi | null;
  /** passo dell'ultimo colpo raccontato agli estranei */ dettoA: number;
  /** la sua cella, e se all'ultimo sguardo era un mostro che dormiva: chi dorme sta lontano da tutti e non cambia */ cella: { n: number; l: number[] } | null; dorme: boolean;
}
/** 0 = lontana, 1 = a ritmo pieno, 2 = a ritmo pieno e con tutti i suoi colpi, 3 = nella folla grande, uno con cui ci si batte ma non tra i più vicini: a mezzo ritmo */
type Grado = 0 | 1 | 2 | 3;
/** posti, righe, numeri, versi, gradi vanno insieme: il posto della voce, l'ultima riga mandata e il suo numero, la versione della scheda mandata, quanto è importante */
const DA = 10, MAI = (DA - 9) << 1;
interface Occhi { io: Entita; coda: Evento[]; posti: number[]; righe: RigaFoto[]; numeri: number[]; versi: number[]; gradi: Grado[]; /** al tetto */ piena: boolean; /** metri entro cui l'ultima volta c'erano già tutti quelli da mostrare */ oltre: number; /** conta le fotografie, partendo da un numero diverso per ognuno: così non tocca a tutti nello stesso passo */ foto: number; /** chi ha colpito o l'ha colpito, ognuno una volta */ scontri: Voce[]; /** posto per posto, in un numero solo (si guarda a ogni colpo): bit 0 = la vede; il resto = il passo dell'ultimo colpo tra loro, più DA */ noti: Int32Array; /** da rifare subito, senza aspettare il turno */ rivedi: boolean }

/** copia di un pezzo di stato: solo JSON semplice */
function copia<T>(v: T): T {
  if (typeof v !== 'object' || v === null) return v;
  if (Array.isArray(v)) { const r = new Array(v.length); for (let i = 0; i < v.length; i++) r[i] = copia(v[i]); return r as T; }
  const r: Record<string, unknown> = {}; for (const k in v) r[k] = copia(v[k]); return r as T;
}

export function creaVista(m: Mondo, raggio: number) {
  const occhi = new Map<IdEntita, Occhi>(), voci = new Map<IdEntita, Voce>(), dentro2 = (raggio + ANTICIPO) ** 2, fuori = raggio + 8 - ANTICIPO, fuori2 = fuori * fuori;
  const fotografo = creaFotografo();

  /** Velo della Notte: finché dura, chi è di un altro regno non riceve niente di lui (docs/21.4: un client modificato non può vedere quello che non riceve) */
  const velata = (e: Entita) => e.tipo === 'giocatore' && e.effetti.length > 0 && conti(e).velo;
  const amici = (a: Entita, b: Entita) => a === b || (a.squadra !== undefined ? a.squadra === b.squadra : a.regno === b.regno || m.s.gruppo.stesso(a, b));
  const nascostaA = (v: Voce, g: Entita) => (v.velata && !amici(v.e, g)) || (!!v.e.visibileA && !v.e.visibileA.includes(g.id));

  // ---------------------------------------------------------------- le tavole
  // Un posto per voce, numeri uno dietro l'altro: chi sceglie tra mille persone legge solo queste, senza toccare le entità.
  let largo = 512, px = new Float64Array(largo), pz = new Float64Array(largo), nomi = new Float64Array(largo);   // nomi: gli id
  /** sempre in vista: 1 pietra (anche al bordo), 2 persona del villaggio */ let ferma = new Uint8Array(largo);
  /** velata o riservata: da controllare a ogni sguardo */ let segreta = new Uint8Array(largo);
  /** numero della riga: cresce quando cambia */ let riga = new Int32Array(largo);
  /** cresce quando cambia la scheda: nome, livello, vita massima, aspetto */ let ver = new Int32Array(largo);
  /** passo in cui il posto è stato preso da chi c'è adesso */ let natoA = new Int32Array(largo);
  /** passo dell'ultimo sguardo di uno che non è nella folla */ let liberaA = new Int32Array(largo);
  /** l'ultima riga di ognuno */ const ultime: RigaFoto[] = [];
  // Tavole di lavoro: valgono solo se portano il numero del giro in corso.
  let giri = 0, visto = new Int32Array(largo), dove = new Int32Array(largo), fisso = new Int32Array(largo), quanto = new Uint8Array(largo), incontrato = new Int32Array(largo);
  const aPosto: Voce[] = [];
  function allarga() {
    largo *= 2; const f = (a: Float64Array) => { const b = new Float64Array(largo); b.set(a); return b; }, n = (a: Int32Array) => { const b = new Int32Array(largo); b.set(a); return b; }, u = (a: Uint8Array) => { const b = new Uint8Array(largo); b.set(a); return b; };
    px = f(px); pz = f(pz); nomi = f(nomi); ferma = u(ferma); segreta = u(segreta); riga = n(riga); ver = n(ver); visto = n(visto); dove = n(dove); fisso = n(fisso); incontrato = n(incontrato); scelte = n(scelte); lontane = f(lontane); ordine = f(ordine); gradi = u(gradi); anello = u(anello); quanto = u(quanto); natoA = n(natoA); liberaA = n(liberaA); fotografo.allarga(largo); for (const o of occhi.values()) { o.noti = n(o.noti); }
  }

  // ---------------------------------------------------------------- le voci
  const liberi: number[] = []; let posti = 0;
  /** nate, o tornate visibili, da quando si è guardato l'ultima volta: chi è vicino le vede senza aspettare il suo turno */ const nate: Voce[] = [];
  function rigaDi(e: Entita, prima?: RigaFoto): RigaFoto {
    const x = giro(e.x, 100), z = giro(e.z, 100), dir = giro(e.dir, 100), vita = e.vita > 0 ? Math.max(0.001, giro(e.vita / e.vitaMax, 1000)) : 0;   // chi è vivo non arriva mai a zero: chi guarda lo crederebbe morto
    return prima && prima.x === x && prima.z === z && prima.dir === dir && prima.azione === e.azione && prima.vita === vita ? prima : { id: e.id, x, z, dir, azione: e.azione, vita };
  }
  function aggiorna(v: Voce): Voce {
    const e = v.e, k = v.k, a = e.aspetto, r = rigaDi(e, v.riga); px[k] = e.x; pz[k] = e.z; if (r !== v.riga) { v.riga = ultime[k] = r; riga[k]!++; }
    if (v.nome !== e.nome || v.livello !== e.livello || v.vitaMax !== e.vitaMax || v.ostile !== e.ostile || v.fama !== e.fama || v.libera !== e.libera || v.coperto !== e.coperto || v.squadra !== e.squadra || v.sella !== e.sella || v.seduto !== e.seduto || v.titolo !== e.titolo || v.famiglio !== e.famiglio || v.compagnia !== e.compagnia || v.arma !== a?.arma || v.armatura !== a?.armatura || v.piuArma !== (a?.piuArma ?? -1) || v.piuArmatura !== (a?.piuArmatura ?? -1) || v.tinta !== a?.tinta) {
      ver[k]!++; v.nome = e.nome; v.livello = e.livello; v.vitaMax = e.vitaMax; v.ostile = e.ostile; v.fama = e.fama; v.libera = e.libera; v.coperto = e.coperto; v.squadra = e.squadra; v.sella = e.sella; v.seduto = e.seduto; v.titolo = e.titolo; v.famiglio = e.famiglio; v.compagnia = e.compagnia; v.arma = a?.arma; v.armatura = a?.armatura; v.piuArma = a?.piuArma ?? -1; v.piuArmatura = a?.piuArmatura ?? -1; v.tinta = a?.tinta;
    }
    const velo = velata(e); if ((v.velata && !velo) || v.per !== e.visibileA) nate.push(v); v.velata = velo; v.per = e.visibileA; segreta[k] = v.velata || e.visibileA ? 1 : 0; return v;
  }
  function voce(e: Entita): Voce {
    if (e[VISTA]) return e[VISTA] as Voce;
    const k = liberi.pop() ?? posti++; if (k >= largo) allarga();
    const v: Voce = { e, k, riga: rigaDi(e), nome: '', livello: -1, vitaMax: -1, ostile: undefined, fama: undefined, libera: undefined, coperto: undefined, squadra: undefined, sella: undefined, seduto: undefined, titolo: undefined, famiglio: undefined, compagnia: undefined, arma: undefined, armatura: undefined, tinta: undefined, piuArma: -1, piuArmatura: -1, velata: false, per: e.visibileA, appare: null, appareA: -1, appareCon: null, pezzi: null, pezziA: -1, base: null, ferma: null, fermaDi: null, guardie: new Set(), attente: new Set(), occhi: null, dettoA: -9, cella: null, dorme: false };
    e[VISTA] = v; aPosto[k] = v; ultime[k] = v.riga; riga[k]! += 16; ver[k]!++; natoA[k] = m.passo; liberaA[k] = -9; nomi[k] = e.id; ferma[k] = e.tipo === 'pietra' ? 1 : e.tipo === 'png' ? 2 : 0; visto[k] = fisso[k] = incontrato[k] = 0; voci.set(e.id, v); nate.push(v); return aggiorna(v);
  }
  const apparizione = (v: Voce): Evento => { if (!v.appare || v.appareA !== m.passo || v.appareCon !== v.riga) {
    const k = v.k, e = v.e; let s: SchedaEntita; if (v.pezziA === ver[k] && v.base) { s = { ...v.base }; s.x = giro(e.x, 100); s.z = giro(e.z, 100); s.dir = giro(e.dir, 100); s.vita = e.vita; } else s = scheda(e);   // è cambiato solo dov'è e quanta vita ha
    const ev: Evento = { t: 'appare', e: s }; if (v.pezziA !== ver[k]) { v.pezziA = ver[k]!; v.pezzi = spezza(ev); v.base = { ...s }; }
    v.appare = conPezzi(ev, v.pezzi); v.appareA = m.passo; v.appareCon = v.riga;
  } return v.appare; };

  /** i posti di tutte le voci del passo, divisi per celle; `segrete` = ce n'è almeno una da nascondere a qualcuno */
  const celle = new Map<number, { n: number; l: number[] }>(); let segrete = false;
  const cella = (cx: number, cz: number) => (cx + 4096) * 8192 + cz + 4096;
  function prepara() {
    for (const c of celle.values()) c.n = 0; segrete = false; const tutte = m.elenco, adesso = m.passo;
    for (let i = 0; i < tutte.length; i++) {
      const e = tutte[i]!, prima = e[VISTA] as Voce | undefined;
      if (prima !== undefined && prima.dorme && (adesso + prima.k) % RIGUARDA_CHI_DORME && e.vita === e.vitaMax && e.vitaMax === prima.vitaMax && prima.cella && addormentato(e)) { const q = prima.cella; if (segreta[prima.k]) segrete = true; q.l[q.n++] = prima.k; continue; }
      const dorme = addormentato(e);
      const v = aggiorna(voce(e)), k = v.k; v.dorme = dorme; if (segreta[k]) segrete = true;
      const c = cella(Math.floor(px[k]! / CELLA), Math.floor(pz[k]! / CELLA)); let q = celle.get(c); if (!q) celle.set(c, (q = { n: 0, l: [] })); q.l[q.n++] = k; v.cella = q;
    }
  }

  // ---------------------------------------------------------------- mandare
  function manda(ev: Evento, a: Destinatari) {
    if (a === 'tutti') { for (const o of occhi.values()) o.coda.push(ev); return; }
    if ('solo' in a) { occhi.get(a.solo)?.coda.push(ev); return; }
    if ('a' in a) { for (const id of a.a) occhi.get(id)?.coda.push(ev); return; }
    const p = a.vicino, r = 'tipo' in p ? raggio : p.raggio ?? raggio;   // si può passare un'entità: il suo raggio è quello del corpo, non della vista
    switch (ev.t) {                                                                 // di chi parla l'evento? Serve solo a chi lo vede
      case 'colpo': return colpo(ev, p, r, 'tipo' in p ? p as Entita : undefined, a.da);
      case 'effetto': return aChiVede(ev, ev.su, null, true, p, r);
      case 'mossa': case 'rialzato': case 'livello': case 'gesto': case 'famiglio': return aChiVede(ev, ev.chi, null, false, p, r);
      case 'caduto': return aChiVede(ev, ev.chi, ev.da ?? null, false, p, r);
    }
    const { x, z } = p, r2 = r * r; for (const o of occhi.values()) { const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz <= r2) o.coda.push(ev); }
  }
  /** Un colpo: chi lo dà e chi lo prende lo sentono sempre; gli altri se guardano da vicino uno dei due. */
  function colpo(ev: Extract<Evento, { t: 'colpo' }>, p: Vec2, r: number, a?: Entita, da?: Entita) {
    const { x, z } = p, r2 = r * r;
    const ea = a?.id === ev.a ? a : m.entita.get(ev.a), eb = da?.id === ev.da ? da : m.entita.get(ev.da), va = ea && voce(ea), vb = eb && voce(eb);
    if (!va || !vb || va === vb) return aChiVede(ev, ev.a, ev.da, true, p, r);
    if (ev.tipo !== 'cura') { incontra(va, vb); incontra(vb, va); }
    if (velata(ea!) || velata(eb!)) return aChiVede(ev, ev.a, ev.da, true, p, r);
    const oa = va.occhi, ob = vb.occhi; if (oa) oa.coda.push(ev);
    if (ob) { const dx = ob.io.x - x, dz = ob.io.z - z; if (dx * dx + dz * dz <= r2) ob.coda.push(ev); }
    const ancora = m.passo - va.dettoA < ogni, liberi = m.passo - liberaA[va.k]! <= ogni || m.passo - liberaA[vb.k]! <= ogni; if (ancora && !liberi) return;
    if (!ancora) va.dettoA = m.passo;
    for (const o of va.attente) if (o !== oa && o !== ob && !(ancora && o.piena)) { const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz <= r2) o.coda.push(ev); }
    for (const o of vb.attente) if (o !== oa && o !== ob && !(ancora && o.piena) && !va.attente.has(o)) { const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz <= r2) o.coda.push(ev); }
  }
  /** `uno` e `due`: quelli dei due che sono sotto il Velo */
  function seNonVelato(o: Occhi, ev: Evento, p: Vec2, r: number, uno: Entita | null, due: Entita | null) {
    const dx = o.io.x - p.x, dz = o.io.z - p.z; if (dx * dx + dz * dz > r * r) return;
    if (uno && !amici(uno, o.io)) return;
    if (due && !amici(due, o.io)) {                                                                          // l'ha fatto uno sotto il Velo: il fatto si sa, l'autore no
      if (ev.t === 'colpo' && ev.a === o.io.id) o.coda.push({ ...ev, da: 0 }); else if (ev.t === 'caduto') o.coda.push({ t: 'caduto', chi: ev.chi }); return;
    }
    o.coda.push(ev);
  }
  /** a chi vede il primo o il secondo; `vicino`: solo a chi li guarda da vicino (fuori dalla folla sono tutti) */
  function aChiVede(ev: Evento, primo: IdEntita, secondo: IdEntita | null, vicino: boolean, p: Vec2, r: number) {
    const ea = m.entita.get(primo), eb = secondo === null ? undefined : m.entita.get(secondo), va = ea && voce(ea), vb = eb && voce(eb);
    const la = va && (vicino ? va.attente : va.guardie), lb = vb && (vicino ? vb.attente : vb.guardie), na = !!ea && velata(ea), nb = !!eb && velata(eb);
    const { x, z } = p, r2 = r * r; if (!na && !nb) {                                                        // quasi sempre: nessuno è velato, conta solo la distanza
      if (la) for (const o of la) { const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz <= r2) o.coda.push(ev); }
      if (lb) for (const o of lb) if (!la?.has(o)) { const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz <= r2) o.coda.push(ev); }
      return;
    }
    if (la) for (const o of la) seNonVelato(o, ev, p, r, na ? ea! : null, nb ? eb! : null);
    if (lb) for (const o of lb) if (!la?.has(o)) seNonVelato(o, ev, p, r, na ? ea! : null, nb ? eb! : null);
  }
  /** i campi uno per uno: una copia porterebbe con sé anche i numeri già pronti della riga vera, e chi guarda crederebbe di sapere già l'azione */
  function daFermo(v: Voce): RigaFoto { const r = v.riga; if (v.fermaDi !== r) { v.fermaDi = r; v.ferma = { id: r.id, x: r.x, z: r.z, dir: r.dir, azione: 'fermo', vita: r.vita }; } return v.ferma!; }
  /** Comincia a guardarla da vicino: se è un giocatore con dei potenziamenti già accesi glieli si dice adesso, con i secondi che restano, perché l'accensione non l'ha sentita (docs/CONTRATTI). Va chiamata dopo la sua apparizione. */
  function attento(o: Occhi, v: Voce) {
    if (v.attente.has(o)) return; v.attente.add(o); const e = v.e; if (e.tipo !== 'giocatore' || e.morto) return;
    for (const f of e.effetti) { const q = f.dati?.grado; if (q === undefined || f.finoA <= m.ora) continue; const grado = GRADI[q]; o.coda.push({ t: 'effetto', su: e.id, id: f.id, durata: Math.round((f.finoA - m.ora) * 1000) / 1000, attivo: true, ...(grado && { grado }) }); }
  }
  /** chi colpisce o è colpito si vede sempre, da subito, anche se la folla lo aveva lasciato fuori */
  function incontra(chi: Voce, v: Voce) {
    const o = chi.occhi, k = v.k; if (!o) return; const w = o.noti[k]!, u = (w >> 1) - DA; if (u === m.passo && w & 1 && u > natoA[k]!) return;   // già incontrato in questo passo
    const e = v.e; if (velata(e) && !amici(e, o.io)) return;
    if (o.piena) { if (u <= natoA[k]!) o.scontri.push(v); o.noti[k] = ((m.passo + DA) << 1) | (w & 1); } if (w & 1 || (e.visibileA && !e.visibileA.includes(chi.e.id))) return;
    aggiorna(v); o.coda.push(apparizione(v)); o.posti.push(k); o.righe.push(daFermo(v)); o.numeri.push(-1 - riga[k]!); o.versi.push(ver[k]!); o.gradi.push(o.piena ? 1 : 2); o.noti[k]! |= 1; v.guardie.add(o); if (!o.piena) attento(o, v);
  }

  // ---------------------------------------------------------------- scegliere chi si vede
  const anelli = new Uint16Array(256);
  // elenchi a misura fissa: accorciarli e riallungarli ogni volta costava più della scelta
  let quante = 0, ordine = new Float64Array(largo), scelte = new Int32Array(largo), lontane = new Float64Array(largo), gradi = new Uint8Array(largo), anello = new Uint8Array(largo);
  /** segna chi si tiene comunque: sé stessi, gruppo, bersaglio, chi ha colpito o è stato colpito da poco */
  function contano(o: Occhi) {
    const g = o.io, segna = (v: Voce | undefined, q: Grado) => { if (!v || (fisso[v.k] === giri && quanto[v.k]! >= q)) return; fisso[v.k] = giri; quanto[v.k] = q; };
    segna(voci.get(g.id), 2); for (const x of m.s.gruppo.membri(g)) segna(voci.get(x.id), 2); if (g.g!.bersaglio !== null) segna(voci.get(g.g!.bersaglio), 2);
    // chi è vecchio o non c'è più si lascia
    let tenuti = 0; const primoPasso = m.passo - RICORDA_SCONTRO / PASSO, l = o.scontri;
    for (let i = 0; i < l.length; i++) { const v = l[i]!, k = v.k; if (v.e[VISTA] !== v || incontrato[k] === giri) continue; const w = o.noti[k]!; if ((w >> 1) - DA < primoPasso) { o.noti[k] = MAI | (w & 1); continue; } incontrato[k] = giri; segna(v, 1); l[tenuti++] = v; }
    l.length = tenuti;
  }
  /** distanza in mezzi metri, da 1 in su */
  const anelloDi = (d2: number, sconto: number) => 1 + Math.min(254, Math.max(0, Math.floor((Math.sqrt(d2) - sconto) * 2)));
  /** Troppa gente: tiene sempre chi conta; degli altri i più vicini. Falso se per saperlo servivano anche quelli oltre `oltre` metri, che non si sono guardati */
  function sfoltisci(o: Occhi, oltre: number): boolean {
    anelli.fill(0); const n = quante;
    for (let i = 0; i < n; i++) {
      const k = scelte[i]!; let a = 0; gradi[i] = 0;
      if (fisso[k] === giri) gradi[i] = quanto[k]!; else if (ferma[k]) gradi[i] = 1; else a = anelloDi(lontane[i]!, visto[k] === giri ? VANTAGGIO : 0);
      anello[i] = a; anelli[a]!++;
    }
    let limite = 0, posto = Math.max(0, MASSIME_VISTE - anelli[0]!), vicini = 0, attorno = IN_DETTAGLIO, tenute = 0;
    while (limite < 254 && posto >= anelli[limite + 1]!) posto -= anelli[++limite]!; if (limite + 1 >= 1 + Math.floor(oltre * 2)) return false;
    o.oltre = (limite + 1) / 2 + VANTAGGIO; while (vicini < limite && attorno >= anelli[vicini + 1]!) attorno -= anelli[++vicini]!;
    for (let i = 0; i < n; i++) {
      const a = anello[i]!; if (a > limite && !(a === limite + 1 && posto-- > 0)) continue;
      scelte[tenute] = scelte[i]!; lontane[tenute] = lontane[i]!; gradi[tenute++] = a > 0 && (a <= vicini || (a === vicini + 1 && attorno-- > 0)) ? 2 : gradi[i]!;
    }
    quante = tenute; if (calma > 1) rallenta(); return true;
  }
  /** Folla grande: tra quelli con cui ci si sta battendo restano a ritmo pieno i più vicini; gli altri a mezzo ritmo, come chi è lontano fuori dalla folla. */
  function rallenta() {
    anelli.fill(0); let limite = 0, posto = A_RITMO_PIENO; for (let i = 0; i < quante; i++) anelli[anelloDi(lontane[i]!, 0)]!++;
    while (limite < 255 && posto >= anelli[limite + 1]!) posto -= anelli[++limite]!;
    for (let i = 0; i < quante; i++) if (gradi[i] === 1 && !ferma[scelte[i]!] && anelloDi(lontane[i]!, 0) > limite + 1) gradi[i] = 3;
  }
  function raccogli(o: Occhi, oltre: number): boolean {
    const g = o.io, gx = g.x, gz = g.z, oltre2 = oltre * oltre; quante = 0; let saltati = 0;
    const x0 = Math.floor((gx - fuori) / CELLA), x1 = Math.floor((gx + fuori) / CELLA), z0 = Math.floor((gz - fuori) / CELLA), z1 = Math.floor((gz + fuori) / CELLA);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const c = celle.get(cella(cx, cz)); if (!c) continue; const l = c.l;
      for (let i = 0; i < c.n; i++) {
        const k = l[i]!, dx = px[k]! - gx, dz = pz[k]! - gz, d2 = dx * dx + dz * dz; if (d2 > fuori2) continue;
        if (d2 > oltre2 && visto[k] !== giri && fisso[k] !== giri && !ferma[k]) { saltati++; continue; }
        if (d2 > dentro2 && ferma[k] !== 1 && visto[k] !== giri) continue;             // esce a raggio + 8: niente tremolii
        if (segreta[k] && nascostaA(aPosto[k]!, g)) continue;                          // non è per lui: sparisce da sola se il campo cambia
        lontane[quante] = d2; scelte[quante++] = k;
      }
    }
    return saltati > 0;
  }
  /** le righe della fotografia che si sta facendo: un elenco solo per tutti, chi la riceve ne ha una copia giusta di misura */ const righe: RigaFoto[] = []; let scritte = 0;
  let scorta: Pick<Occhi, 'posti' | 'righe' | 'numeri' | 'versi' | 'gradi'> = { posti: [], righe: [], numeri: [], versi: [], gradi: [] };
  function scegli(o: Occhi) {
    const coda = o.coda; giri++; o.rivedi = false; let gia = 0;
    const prima = o.posti; for (let i = 0; i < prima.length; i++) { const k = prima[i]!; visto[k] = giri; dove[k] = i; }
    // Chi era già nella folla guarda prima solo fin dove arrivava l'ultima volta: se bastano, quelli più in là non cambierebbero niente.
    let fatto = false; if (o.piena) { contano(o); const oltre = o.oltre + 1; if (raccogli(o, oltre) && quante > MASSIME_VISTE) fatto = sfoltisci(o, oltre); }
    if (!fatto) { const era = o.piena; raccogli(o, Infinity); o.piena = quante > MASSIME_VISTE; if (o.piena) { if (!era) contano(o); sfoltisci(o, Infinity); } else gradi.fill(2, 0, quante); }
    const n = quante;
    for (let i = 0; i < n; i++) if (visto[scelte[i]!] === giri) gia++;
    if (gia === n && n === prima.length) { for (let i = 0; i < n; i++) { const k = scelte[i]!, j = dove[k]!, q = gradi[i]! as Grado; if (o.gradi[j] !== q) { o.gradi[j] = q; if (q === 2) attento(o, aPosto[k]!); else aPosto[k]!.attente.delete(o); } } return; }
    // qualcosa è cambiato: gli elenchi si rifanno in ordine di id, così le righe della fotografia costano meno byte
    for (let i = 0; i < n; i++) ordine[i] = nomi[scelte[i]!]! * 65536 + i; ordine.subarray(0, n).sort();   // solo numeri: nessuna funzione da chiamare a ogni confronto
    const { posti, righe: mandate, numeri, versi, gradi: importanza } = scorta;             // gli elenchi vecchi di questo diventano quelli nuovi del prossimo
    for (let h = 0; h < n; h++) {
      const i = ordine[h]! % 65536, k = scelte[i]!, v = aPosto[k]!, q = gradi[i]! as Grado, j = dove[k]!; posti[h] = k; importanza[h] = q;
      if (visto[k] !== giri) { coda.push(apparizione(v)); mandate[h] = v.riga; numeri[h] = riga[k]!; versi[h] = ver[k]!; o.noti[k]! |= 1; v.guardie.add(o); if (q === 2) attento(o, v); if (v.riga.azione !== 'fermo') { righe[scritte++] = v.riga; fotografo.nuova(v.riga); } }   // la scheda non dice l'azione: chi appare mentre corre o è a terra ha bisogno della sua riga
      else { mandate[h] = o.righe[j]!; numeri[h] = o.numeri[j]!; versi[h] = o.versi[j]!; visto[k] = -giri; if (o.gradi[j] !== q) if (q === 2) attento(o, v); else v.attente.delete(o); }
    }
    for (const k of prima) if (visto[k] === giri) { const v = aPosto[k]!; o.noti[k]! &= ~1; v.guardie.delete(o); v.attente.delete(o); coda.push({ t: 'sparisce', id: v.e.id, motivo: 'lontano' }); }
    scorta = { posti: o.posti, righe: o.righe, numeri: o.numeri, versi: o.versi, gradi: o.gradi }; o.posti = posti; o.righe = mandate; o.numeri = numeri; o.versi = versi; o.gradi = importanza;
    if (posti.length > n) posti.length = mandate.length = numeri.length = versi.length = importanza.length = n;
  }
  /** 1, o ALLUNGA quando la folla è grande */ let calma = 1; /** passi tra due fotografie: di più se chi ospita la simulazione è in affanno */ let ogni = OGNI;
  function guarda(o: Occhi) {
    scritte = 0; const turno = o.foto++; fotografo.inizia(posti - liberi.length);
    let rifai = o.rivedi || turno % (o.piena ? SCEGLI_OGNI * calma : RIVEDI_OGNI) === 0; if (!rifai && segrete) for (const k of o.posti) if (segreta[k] && nascostaA(aPosto[k]!, o.io)) { rifai = true; break; }
    if (rifai) scegli(o);
    const piena = o.piena, tutte = !piena || turno % (LONTANI_OGNI * calma) === 0, mezzo = turno % 2 === 0, { posti: chi, righe: mandate, numeri, versi, gradi: q } = o;
    for (let i = 0; i < chi.length; i++) {
      const g = q[i]!; if ((g === 0 && !tutte) || (g === 3 && !mezzo)) continue;
      const k = chi[i]!, n = riga[k]!, prima = numeri[i]!; if (!piena) liberaA[k] = m.passo;
      if (prima === n && versi[i] === ver[k]) continue;
      const r = ultime[k]!, p = mandate[i]!; numeri[i] = n; mandate[i] = r;
      // Cambio di livello, nome o aspetto (arma nuova): la scheda si rimanda con lo stesso id.
      if (versi[i] !== ver[k]) { versi[i] = ver[k]!; o.coda.push(apparizione(aPosto[k]!)); if (r.azione !== 'fermo') { righe[scritte++] = r; fotografo.nuova(r); } continue; }
      if (fotografo.riga(k, n, prima < 0 ? -(n + prima) - 2 : n - prima, nomi[k]!, p, r)) righe[scritte++] = r;
    }
    if (scritte) o.coda.push(fotografo.fine({ t: 'foto', ora: m.ora, n: o.io.g!.n, righe: righe.slice(0, scritte) } as Evento));
  }
  function mandaStato(o: Occhi) {
    const d = o.io.g!; if (!d.sporco.size) return;
    const p: Partial<StatoGiocatore> = {};
    for (const k of d.sporco) (p as any)[k] = copia(d.stato[k]);
    d.sporco.clear(); o.coda.push({ t: 'stato', stato: p });
  }
  function chiudi(id: IdEntita) { const o = occhi.get(id); if (!o) return; for (const k of o.posti) { const v = aPosto[k]!; v.guardie.delete(o); v.attente.delete(o); } occhi.delete(id); const v = o.io[VISTA] as Voce | undefined; if (v?.occhi === o) v.occhi = null; }
  return {
    manda,
    entra(e: Entita) {
      chiudi(e.id); const o: Occhi = { io: e, coda: [], posti: [], righe: [], numeri: [], versi: [], gradi: [], piena: false, oltre: 0, foto: e.id >> 1, scontri: [], noti: new Int32Array(largo).fill(MAI), rivedi: true }; occhi.set(e.id, o); voce(e).occhi = o; e.g!.sporco.clear();
      o.coda.push({ t: 'benvenuto', io: e.id, ora: m.ora, mappa: m.mappa.id, seme: m.seme, stato: copia(e.g!.stato) });
      prepara(); guarda(o);
    },
    esce: chiudi,
    tolta(e: Entita, motivo: 'morto' | 'raccolto' | 'uscito') {
      const v = voci.get(e.id); if (!v) return; voci.delete(e.id); e[VISTA] = undefined; liberi.push(v.k);
      for (const o of v.guardie) { const i = o.posti.indexOf(v.k); if (i < 0) continue; for (const l of [o.posti, o.righe, o.numeri, o.versi, o.gradi]) l.splice(i, 1); o.noti[v.k]! &= ~1; o.coda.push({ t: 'sparisce', id: e.id, motivo }); }
    },
    /** Stato e fotografia partono insieme, 10 volte al secondo per giocatore; metà giocatori in un passo e metà nell'altro, così il lavoro è uguale in tutti i passi. */
    passo() {
      if (!occhi.size) return; prepara();
      if (nate.length) { for (const v of nate) if (v.e[VISTA] === v) for (const o of occhi.values()) { if (o.rivedi || (o.piena && !ferma[v.k] && !v.per?.includes(o.io.id))) continue;   // nella folla subito solo le Pietre e il bottino proprio
        const dx = px[v.k]! - o.io.x, dz = pz[v.k]! - o.io.z; if (dx * dx + dz * dz <= dentro2) o.rivedi = true; } nate.length = 0; }
      let piene = 0; for (const o of occhi.values()) if (o.piena) piene++; calma = piene > FOLLA_GRANDE ? ALLUNGA : 1;
      for (const o of occhi.values()) if ((m.passo + o.io.id) % ogni === 0) { mandaStato(o); guarda(o); }
    },
    /** 1 = tutto liscio; 2, 3... = fotografie tante volte più rade. Le regole e il passo non cambiano. */
    affanno(volte: number) { ogni = OGNI * volte; },
    ritira(id: IdEntita): Evento[] { const o = occhi.get(id); if (!o?.coda.length) return []; const c = o.coda; o.coda = []; return c; },
  };
}
