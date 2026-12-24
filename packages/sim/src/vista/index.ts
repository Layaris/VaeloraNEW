// Che cosa vede ogni giocatore: appare, sparisce, fotografie con le sole differenze, stato cambiato.
// Regge mille persone nello stesso punto: ogni entità si prepara una volta sola per passo e vale per tutti; ognuno tiene un elenco corto di chi vede;
// ogni entità sa chi la sta guardando, così un colpo si consegna solo a loro e non si prova con mille giocatori.
import { FOTO_AL_SECONDO, PASSO, type Evento, type IdEntita, type RigaFoto, type SchedaEntita, type StatoGiocatore } from '@vaelora/protocol';
import { conPrima } from '../codifica/righe.ts';
import { VISTA, type Destinatari, type Entita, type Mondo } from '../nucleo.ts';

export function scheda(e: Entita): SchedaEntita {
  return {
    id: e.id, tipo: e.tipo, modello: e.modello, nome: e.nome, livello: e.livello, x: giro(e.x, 100), z: giro(e.z, 100), dir: giro(e.dir, 100), vita: e.vita, vitaMax: e.vitaMax,
    ...(e.regno && { regno: e.regno }), ...(e.corpo && { corpo: e.corpo }), ...(e.aspetto && { aspetto: { ...e.aspetto } }), ...(e.rarita && { rarita: e.rarita }), ...(e.ostile !== undefined && { ostile: e.ostile }), ...(e.fama && { fama: e.fama }), ...(e.libera && { libera: true }), ...(e.sella && { sella: e.sella }), ...(e.seduto && { seduto: true }),
  };
}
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
/** Fuori dalla folla la scelta si rifà una fotografia sì e una no: con questi metri di anticipo, più di quanto corrano in un decimo due che si vengono incontro, nessuno arriva tardi. Chi nasce vicino si vede comunque subito. */
const RIVEDI_OGNI = 2, ANTICIPO = 2.5;
/** Per tanti secondi chi mi ha colpito, o ho colpito, resta in vista comunque. */
const RICORDA_SCONTRO = 3;
/** Celle in cui si cerca chi è vicino, metri. */
const CELLA = 32;

/** Quello che serve di un'entità: si aggiorna una volta sola per passo e vale per tutti quelli che la guardano. Sta anche nell'entità stessa (e.vista), così non si cerca. */
interface Voce {
  e: Entita; /** posto nelle tavole */ k: number; riga: RigaFoto; nome: string; livello: number; vitaMax: number; ostile?: boolean; fama?: number; libera?: boolean; sella?: number; seduto?: boolean; arma?: string; armatura?: string; piuArma: number; piuArmatura: number;
  velata: boolean; /** a chi è riservata */ per?: IdEntita[]; /** la scheda pronta: vale per un passo e finché la riga è quella */ appare: Evento | null; appareA: number; appareCon: RigaFoto | null;
  guardie: Set<Occhi>; /** chi la guarda da vicino */ attente: Set<Occhi>; /** se è un giocatore, i suoi occhi */ occhi: Occhi | null;
  /** passo dell'ultimo colpo raccontato agli estranei */ dettoA: number; /** passo dell'ultimo sguardo di uno che non è nella folla */ liberaA: number;
}
/** 0 = lontana, 1 = a ritmo pieno, 2 = a ritmo pieno e con tutti i suoi colpi */
type Grado = 0 | 1 | 2;
/** viste, righe, numeri, versi, gradi vanno insieme: la voce, l'ultima riga mandata e il suo numero, la versione della scheda mandata, quanto è importante */
interface Occhi { io: Entita; coda: Evento[]; viste: Voce[]; righe: RigaFoto[]; numeri: number[]; versi: number[]; gradi: Grado[]; /** al tetto */ piena: boolean; /** conta le fotografie, partendo da un numero diverso per ognuno: così non tocca a tutti nello stesso passo */ foto: number; /** posto per posto, 1 se la vede */ vede: Uint8Array; /** chi ha colpito o l'ha colpito, uno dietro l'altro, con il passo */ scontri: Voce[]; passi: number[]; /** da rifare subito, senza aspettare il turno */ rivedi: boolean }

/** copia di un pezzo di stato: solo JSON semplice */
function copia<T>(v: T): T {
  if (typeof v !== 'object' || v === null) return v;
  if (Array.isArray(v)) { const r = new Array(v.length); for (let i = 0; i < v.length; i++) r[i] = copia(v[i]); return r as T; }
  const r: Record<string, unknown> = {}; for (const k in v) r[k] = copia(v[k]); return r as T;
}

export function creaVista(m: Mondo, raggio: number) {
  const occhi = new Map<IdEntita, Occhi>(), voci = new Map<IdEntita, Voce>(), dentro2 = (raggio + ANTICIPO) ** 2, fuori = raggio + 8 - ANTICIPO, fuori2 = fuori * fuori;
  const uguali = (a: RigaFoto, b: RigaFoto) => a.x === b.x && a.z === b.z && a.dir === b.dir && a.azione === b.azione && a.vita === b.vita;

  /** Velo della Notte: finché dura, chi è di un altro regno non riceve niente di lui (docs/21.4: un client modificato non può vedere quello che non riceve) */
  const velata = (e: Entita) => { if (e.tipo === 'giocatore') for (const f of e.effetti) if (f.id === 'velo') return true; return false; };
  const amici = (a: Entita, b: Entita) => a === b || a.regno === b.regno || m.s.gruppo.stesso(a, b);
  const nascostaA = (v: Voce, g: Entita) => (v.velata && !amici(v.e, g)) || (!!v.e.visibileA && !v.e.visibileA.includes(g.id));

  // ---------------------------------------------------------------- le tavole
  // Un posto per voce, numeri uno dietro l'altro: chi sceglie tra mille persone legge solo queste, senza toccare le entità.
  let largo = 512, px = new Float64Array(largo), pz = new Float64Array(largo), nomi = new Float64Array(largo);   // nomi: gli id
  /** sempre in vista: 1 pietra (anche al bordo), 2 persona del villaggio */ let ferma = new Uint8Array(largo);
  /** velata o riservata: da controllare a ogni sguardo */ let segreta = new Uint8Array(largo);
  /** numero della riga: cresce quando cambia */ let riga = new Int32Array(largo);
  /** cresce quando cambia la scheda: nome, livello, vita massima, aspetto */ let ver = new Int32Array(largo);
  // Tavole di lavoro: valgono solo se portano il numero del giro in corso.
  let giri = 0, visto = new Int32Array(largo), dove = new Int32Array(largo), fisso = new Int32Array(largo), quanto = new Uint8Array(largo), incontrato = new Int32Array(largo);
  const aPosto: Voce[] = [];
  function allarga() {
    largo *= 2; const f = (a: Float64Array) => { const b = new Float64Array(largo); b.set(a); return b; }, n = (a: Int32Array) => { const b = new Int32Array(largo); b.set(a); return b; }, u = (a: Uint8Array) => { const b = new Uint8Array(largo); b.set(a); return b; };
    px = f(px); pz = f(pz); nomi = f(nomi); ferma = u(ferma); segreta = u(segreta); riga = n(riga); ver = n(ver); visto = n(visto); dove = n(dove); fisso = n(fisso); incontrato = n(incontrato); scelte = n(scelte); lontane = f(lontane); ordine = f(ordine); gradi = u(gradi); anello = u(anello); quanto = u(quanto); for (const o of occhi.values()) o.vede = u(o.vede);
  }

  // ---------------------------------------------------------------- le voci
  const liberi: number[] = []; let posti = 0;
  /** nate, o tornate visibili, da quando si è guardato l'ultima volta: chi è vicino le vede senza aspettare il suo turno */ const nate: Voce[] = [];
  function rigaDi(e: Entita, prima?: RigaFoto): RigaFoto {
    const x = giro(e.x, 100), z = giro(e.z, 100), dir = giro(e.dir, 100), vita = giro(Math.max(0, e.vita) / e.vitaMax, 1000);
    return prima && prima.x === x && prima.z === z && prima.dir === dir && prima.azione === e.azione && prima.vita === vita ? prima : { id: e.id, x, z, dir, azione: e.azione, vita };
  }
  function aggiorna(v: Voce): Voce {
    const e = v.e, k = v.k, a = e.aspetto, r = rigaDi(e, v.riga); px[k] = e.x; pz[k] = e.z; if (r !== v.riga) { v.riga = r; riga[k]!++; }
    if (v.nome !== e.nome || v.livello !== e.livello || v.vitaMax !== e.vitaMax || v.ostile !== e.ostile || v.fama !== e.fama || v.libera !== e.libera || v.sella !== e.sella || v.seduto !== e.seduto || v.arma !== a?.arma || v.armatura !== a?.armatura || v.piuArma !== (a?.piuArma ?? -1) || v.piuArmatura !== (a?.piuArmatura ?? -1)) {
      ver[k]!++; v.nome = e.nome; v.livello = e.livello; v.vitaMax = e.vitaMax; v.ostile = e.ostile; v.fama = e.fama; v.libera = e.libera; v.sella = e.sella; v.seduto = e.seduto; v.arma = a?.arma; v.armatura = a?.armatura; v.piuArma = a?.piuArma ?? -1; v.piuArmatura = a?.piuArmatura ?? -1;
    }
    const velo = e.effetti.length > 0 && velata(e); if ((v.velata && !velo) || v.per !== e.visibileA) nate.push(v); v.velata = velo; v.per = e.visibileA; segreta[k] = v.velata || e.visibileA ? 1 : 0; return v;
  }
  function voce(e: Entita): Voce {
    if (e[VISTA]) return e[VISTA] as Voce;
    const k = liberi.pop() ?? posti++; if (k >= largo) allarga();
    const v: Voce = { e, k, riga: rigaDi(e), nome: '', livello: -1, vitaMax: -1, ostile: undefined, fama: undefined, libera: undefined, sella: undefined, seduto: undefined, arma: undefined, armatura: undefined, piuArma: -1, piuArmatura: -1, velata: false, per: e.visibileA, appare: null, appareA: -1, appareCon: null, guardie: new Set(), attente: new Set(), occhi: null, dettoA: -9, liberaA: -9 };
    e[VISTA] = v; aPosto[k] = v; nomi[k] = e.id; ferma[k] = e.tipo === 'pietra' ? 1 : e.tipo === 'png' ? 2 : 0; visto[k] = fisso[k] = incontrato[k] = 0; voci.set(e.id, v); nate.push(v); return aggiorna(v);
  }
  const apparizione = (v: Voce): Evento => { if (!v.appare || v.appareA !== m.passo || v.appareCon !== v.riga) { v.appare = { t: 'appare', e: scheda(v.e) }; v.appareA = m.passo; v.appareCon = v.riga; } return v.appare; };

  /** i posti di tutte le voci del passo, divisi per celle; `segrete` = ce n'è almeno una da nascondere a qualcuno */
  const celle = new Map<number, { n: number; l: number[] }>(); let segrete = false;
  const cella = (cx: number, cz: number) => (cx + 4096) * 8192 + cz + 4096;
  function prepara() {
    for (const c of celle.values()) c.n = 0; segrete = false;
    for (const e of m.entita.values()) { const { k } = aggiorna(voce(e)); if (segreta[k]) segrete = true; const c = cella(Math.floor(px[k]! / CELLA), Math.floor(pz[k]! / CELLA)), q = celle.get(c); if (q) q.l[q.n++] = k; else celle.set(c, { n: 1, l: [k] }); }
  }

  // ---------------------------------------------------------------- mandare
  function manda(ev: Evento, a: Destinatari) {
    if (a === 'tutti') { for (const o of occhi.values()) o.coda.push(ev); return; }
    if ('solo' in a) { occhi.get(a.solo)?.coda.push(ev); return; }
    if ('a' in a) { for (const id of a.a) occhi.get(id)?.coda.push(ev); return; }
    const r = 'tipo' in a.vicino ? raggio : a.vicino.raggio ?? raggio, r2 = r * r, { x, z } = a.vicino;   // si può passare un'entità: il suo raggio è quello del corpo, non della vista
    switch (ev.t) {                                                                 // di chi parla l'evento? Serve solo a chi lo vede
      case 'colpo': return colpo(ev, x, z, r2);
      case 'effetto': return aChiVede(ev, ev.su, null, true, x, z, r2);
      case 'mossa': case 'rialzato': case 'livello': case 'gesto': return aChiVede(ev, ev.chi, null, false, x, z, r2);
      case 'caduto': return aChiVede(ev, ev.chi, ev.da ?? null, false, x, z, r2);
    }
    for (const o of occhi.values()) { const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz <= r2) o.coda.push(ev); }
  }
  /** Un colpo: chi lo dà e chi lo prende lo sentono sempre; gli altri se guardano da vicino uno dei due. */
  function colpo(ev: Extract<Evento, { t: 'colpo' }>, x: number, z: number, r2: number) {
    const ea = m.entita.get(ev.a), eb = m.entita.get(ev.da), va = ea && voce(ea), vb = eb && voce(eb);
    if (!va || !vb || va === vb) return aChiVede(ev, ev.a, ev.da, true, x, z, r2);
    if (ev.tipo !== 'cura') { incontra(va, vb); incontra(vb, va); }
    if ((ea!.effetti.length && velata(ea!)) || (eb!.effetti.length && velata(eb!))) return aChiVede(ev, ev.a, ev.da, true, x, z, r2);
    const oa = va.occhi, ob = vb.occhi; if (oa) oa.coda.push(ev);
    if (ob) { const dx = ob.io.x - x, dz = ob.io.z - z; if (dx * dx + dz * dz <= r2) ob.coda.push(ev); }
    const ancora = m.passo - va.dettoA < ogni, liberi = m.passo - va.liberaA <= ogni || m.passo - vb.liberaA <= ogni; if (ancora && !liberi) return;
    if (!ancora) va.dettoA = m.passo;
    for (const o of va.attente) if (o !== oa && o !== ob && !(ancora && o.piena)) { const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz <= r2) o.coda.push(ev); }
    for (const o of vb.attente) if (o !== oa && o !== ob && !(ancora && o.piena) && !va.attente.has(o)) { const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz <= r2) o.coda.push(ev); }
  }
  /** a chi vede il primo o il secondo; `vicino`: solo a chi li guarda da vicino (fuori dalla folla sono tutti) */
  function aChiVede(ev: Evento, primo: IdEntita, secondo: IdEntita | null, vicino: boolean, x: number, z: number, r2: number) {
    const ea = m.entita.get(primo), eb = secondo === null ? undefined : m.entita.get(secondo), va = ea && voce(ea), vb = eb && voce(eb);
    const la = va && (vicino ? va.attente : va.guardie), lb = vb && (vicino ? vb.attente : vb.guardie), na = !!ea && velata(ea), nb = !!eb && velata(eb);
    const passa = (o: Occhi) => {
      const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz > r2) return;
      if ((na && !amici(ea!, o.io)) || (nb && !amici(eb!, o.io))) if (!(ev.t === 'colpo' && ev.a === o.io.id)) return;   // chi è colpito sente il colpo, senza sapere da dove
      o.coda.push(ev);
    };
    if (la) for (const o of la) passa(o);
    if (lb) for (const o of lb) if (!la?.has(o)) passa(o);
  }
  /** chi colpisce o è colpito si vede sempre, da subito, anche se la folla lo aveva lasciato fuori */
  function incontra(chi: Voce, v: Voce) {
    const o = chi.occhi, e = v.e, k = v.k; if (!o || (e.effetti.length && velata(e) && !amici(e, o.io))) return;
    if (o.piena) { o.scontri.push(v); o.passi.push(m.passo); } if (o.vede[k] || (e.visibileA && !e.visibileA.includes(chi.e.id))) return;
    aggiorna(v); o.coda.push(apparizione(v)); o.viste.push(v); o.righe.push({ ...v.riga, azione: 'fermo' }); o.numeri.push(-1); o.versi.push(ver[k]!); o.gradi.push(o.piena ? 1 : 2); o.vede[k] = 1; v.guardie.add(o); if (!o.piena) v.attente.add(o);
  }

  // ---------------------------------------------------------------- scegliere chi si vede
  const anelli = new Uint16Array(256);
  // elenchi a misura fissa: accorciarli e riallungarli ogni volta costava più della scelta
  let quante = 0, ordine = new Float64Array(largo), scelte = new Int32Array(largo), lontane = new Float64Array(largo), gradi = new Uint8Array(largo), anello = new Uint8Array(largo);
  /** Troppa gente: tiene sempre chi conta; degli altri i più vicini. */
  function sfoltisci(o: Occhi) {
    const g = o.io, segna = (v: Voce | undefined, q: Grado) => { if (!v || (fisso[v.k] === giri && quanto[v.k]! >= q)) return; fisso[v.k] = giri; quanto[v.k] = q; };
    segna(voci.get(g.id), 2); for (const x of m.s.gruppo.membri(g)) segna(voci.get(x.id), 2); if (g.g!.bersaglio !== null) segna(voci.get(g.g!.bersaglio), 2);
    // dal più recente: ognuno resta una volta sola, chi è vecchio o non c'è più si lascia
    let tenuti = o.scontri.length; const primoPasso = m.passo - RICORDA_SCONTRO / PASSO;
    for (let i = tenuti - 1; i >= 0; i--) { const v = o.scontri[i]!, p = o.passi[i]!; if (p < primoPasso) break; if (v.e[VISTA] !== v || incontrato[v.k] === giri) continue; incontrato[v.k] = giri; segna(v, 1); tenuti--; o.scontri[tenuti] = v; o.passi[tenuti] = p; }
    o.scontri.splice(0, tenuti); o.passi.splice(0, tenuti);
    anelli.fill(0); const n = quante;
    for (let i = 0; i < n; i++) {
      const k = scelte[i]!; let a = 0; gradi[i] = 0;
      if (fisso[k] === giri) gradi[i] = quanto[k]!; else if (ferma[k]) gradi[i] = 1; else a = 1 + Math.min(254, Math.max(0, Math.floor((Math.sqrt(lontane[i]!) - (visto[k] === giri ? VANTAGGIO : 0)) * 2)));
      anello[i] = a; anelli[a]!++;
    }
    let limite = 0, posto = Math.max(0, MASSIME_VISTE - anelli[0]!), vicini = 0, attorno = IN_DETTAGLIO, tenute = 0;
    while (limite < 254 && posto >= anelli[limite + 1]!) posto -= anelli[++limite]!; while (vicini < limite && attorno >= anelli[vicini + 1]!) attorno -= anelli[++vicini]!;
    for (let i = 0; i < n; i++) {
      const a = anello[i]!; if (a > limite && !(a === limite + 1 && posto-- > 0)) continue;
      scelte[tenute] = scelte[i]!; gradi[tenute++] = a > 0 && (a <= vicini || (a === vicini + 1 && attorno-- > 0)) ? 2 : gradi[i]!;
    }
    quante = tenute;
  }
  function scegli(o: Occhi, righe: RigaFoto[], prima: (RigaFoto | undefined)[]) {
    const g = o.io, coda = o.coda, gx = g.x, gz = g.z; giri++; quante = 0; o.rivedi = false; let gia = 0;
    for (let i = 0; i < o.viste.length; i++) { const k = o.viste[i]!.k; visto[k] = giri; dove[k] = i; }
    const x0 = Math.floor((gx - fuori) / CELLA), x1 = Math.floor((gx + fuori) / CELLA), z0 = Math.floor((gz - fuori) / CELLA), z1 = Math.floor((gz + fuori) / CELLA);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const c = celle.get(cella(cx, cz)); if (!c) continue; const l = c.l;
      for (let i = 0; i < c.n; i++) {
        const k = l[i]!, dx = px[k]! - gx, dz = pz[k]! - gz, d2 = dx * dx + dz * dz; if (d2 > fuori2) continue;
        if (d2 > dentro2 && ferma[k] !== 1 && visto[k] !== giri) continue;             // esce a raggio + 8: niente tremolii
        if (segreta[k] && nascostaA(aPosto[k]!, g)) continue;                          // non è per lui: sparisce da sola se il campo cambia
        lontane[quante] = d2; scelte[quante++] = k;
      }
    }
    o.piena = quante > MASSIME_VISTE; if (o.piena) sfoltisci(o); else gradi.fill(2, 0, quante); const n = quante;
    for (let i = 0; i < n; i++) if (visto[scelte[i]!] === giri) gia++;
    if (gia === n && n === o.viste.length) { for (let i = 0; i < n; i++) { const k = scelte[i]!, j = dove[k]!, q = gradi[i]! as Grado; if (o.gradi[j] !== q) { o.gradi[j] = q; if (q === 2) aPosto[k]!.attente.add(o); else aPosto[k]!.attente.delete(o); } } return; }
    // qualcosa è cambiato: gli elenchi si rifanno in ordine di id, così le righe della fotografia costano meno byte
    for (let i = 0; i < n; i++) ordine[i] = nomi[scelte[i]!]! * 65536 + i; ordine.subarray(0, n).sort();   // solo numeri: nessuna funzione da chiamare a ogni confronto
    const viste: Voce[] = [], mandate: RigaFoto[] = [], numeri: number[] = [], versi: number[] = [], importanza: Grado[] = [];
    for (let h = 0; h < n; h++) {
      const i = ordine[h]! % 65536, k = scelte[i]!, v = aPosto[k]!, q = gradi[i]! as Grado, j = dove[k]!; viste.push(v); importanza.push(q);
      if (visto[k] !== giri) { coda.push(apparizione(v)); mandate.push(v.riga); numeri.push(riga[k]!); versi.push(ver[k]!); o.vede[k] = 1; v.guardie.add(o); if (q === 2) v.attente.add(o); if (v.riga.azione !== 'fermo') { righe.push(v.riga); prima.push(undefined); } }   // la scheda non dice l'azione: chi appare mentre corre o è a terra ha bisogno della sua riga
      else { mandate.push(o.righe[j]!); numeri.push(o.numeri[j]!); versi.push(o.versi[j]!); visto[k] = -giri; if (o.gradi[j] !== q) if (q === 2) v.attente.add(o); else v.attente.delete(o); }
    }
    for (const v of o.viste) if (visto[v.k] === giri) { o.vede[v.k] = 0; v.guardie.delete(o); v.attente.delete(o); coda.push({ t: 'sparisce', id: v.e.id, motivo: 'lontano' }); }
    o.viste = viste; o.righe = mandate; o.numeri = numeri; o.versi = versi; o.gradi = importanza;
  }
  /** 1, o ALLUNGA quando la folla è grande */ let calma = 1; /** passi tra due fotografie: di più se chi ospita la simulazione è in affanno */ let ogni = OGNI;
  function guarda(o: Occhi) {
    const righe: RigaFoto[] = [], prima: (RigaFoto | undefined)[] = [], turno = o.foto++;
    let rifai = o.rivedi || turno % (o.piena ? SCEGLI_OGNI * calma : RIVEDI_OGNI) === 0; if (!rifai && segrete) for (const v of o.viste) if (segreta[v.k] && nascostaA(v, o.io)) { rifai = true; break; }
    if (rifai) scegli(o, righe, prima);
    const piena = o.piena, tutte = !piena || turno % (LONTANI_OGNI * calma) === 0, { viste, righe: mandate, numeri, versi, gradi: q } = o;
    for (let i = 0; i < viste.length; i++) {
      if (!tutte && q[i] === 0) continue;
      const v = viste[i]!, k = v.k; if (!piena) v.liberaA = m.passo;
      if (numeri[i] === riga[k] && versi[i] === ver[k]) continue;
      const r = v.riga, p = mandate[i]!; numeri[i] = riga[k]!; mandate[i] = r;
      // Cambio di livello, nome o aspetto (arma nuova): la scheda si rimanda con lo stesso id.
      if (versi[i] !== ver[k]) { versi[i] = ver[k]!; o.coda.push(apparizione(v)); if (r.azione !== 'fermo') { righe.push(r); prima.push(undefined); } continue; }
      if (r !== p && !uguali(r, p)) { righe.push(r); prima.push(p); }
    }
    if (righe.length) { const f: Evento = { t: 'foto', ora: m.ora, n: o.io.g!.n, righe }; o.coda.push(conPrima(f, prima)); }
  }
  function mandaStato(o: Occhi) {
    const d = o.io.g!; if (!d.sporco.size) return;
    const p: Partial<StatoGiocatore> = {};
    for (const k of d.sporco) (p as any)[k] = copia(d.stato[k]);
    d.sporco.clear(); o.coda.push({ t: 'stato', stato: p });
  }
  function chiudi(id: IdEntita) { const o = occhi.get(id); if (!o) return; for (const v of o.viste) { v.guardie.delete(o); v.attente.delete(o); } occhi.delete(id); const v = o.io[VISTA] as Voce | undefined; if (v?.occhi === o) v.occhi = null; }
  return {
    manda,
    entra(e: Entita) {
      chiudi(e.id); const o: Occhi = { io: e, coda: [], viste: [], righe: [], numeri: [], versi: [], gradi: [], piena: false, foto: e.id >> 1, vede: new Uint8Array(largo), scontri: [], passi: [], rivedi: true }; occhi.set(e.id, o); voce(e).occhi = o; e.g!.sporco.clear();
      o.coda.push({ t: 'benvenuto', io: e.id, ora: m.ora, mappa: m.mappa.id, seme: m.seme, stato: copia(e.g!.stato) });
      prepara(); guarda(o);
    },
    esce: chiudi,
    tolta(e: Entita, motivo: 'morto' | 'raccolto' | 'uscito') {
      const v = voci.get(e.id); if (!v) return; voci.delete(e.id); e[VISTA] = undefined; liberi.push(v.k);
      for (const o of v.guardie) { const i = o.viste.indexOf(v); if (i < 0) continue; for (const l of [o.viste, o.righe, o.numeri, o.versi, o.gradi]) l.splice(i, 1); o.vede[v.k] = 0; o.coda.push({ t: 'sparisce', id: e.id, motivo }); }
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
