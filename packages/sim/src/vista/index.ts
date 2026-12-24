// Che cosa vede ogni giocatore: appare, sparisce, fotografie con le sole differenze, stato cambiato.
// Regge mille persone nello stesso punto: ogni entità si prepara una volta sola per passo e vale per tutti; ognuno tiene un elenco corto di chi vede;
// ogni entità sa chi la sta guardando, così un colpo si consegna solo a loro e non si prova con mille giocatori.
import { FOTO_AL_SECONDO, PASSO, type Evento, type IdEntita, type RigaFoto, type SchedaEntita, type StatoGiocatore } from '@vaelora/protocol';
import { conPrima } from '../codifica/righe.ts';
import type { Destinatari, Entita, Mondo } from '../nucleo.ts';

export function scheda(e: Entita): SchedaEntita {
  return {
    id: e.id, tipo: e.tipo, modello: e.modello, nome: e.nome, livello: e.livello, x: giro(e.x, 100), z: giro(e.z, 100), dir: giro(e.dir, 100), vita: e.vita, vitaMax: e.vitaMax,
    ...(e.regno && { regno: e.regno }), ...(e.corpo && { corpo: e.corpo }), ...(e.aspetto && { aspetto: { ...e.aspetto } }), ...(e.rarita && { rarita: e.rarita }), ...(e.ostile !== undefined && { ostile: e.ostile }), ...(e.fama && { fama: e.fama }), ...(e.libera && { libera: true }),
  };
}
const OGNI = Math.round(1 / FOTO_AL_SECONDO / PASSO);
const giro = (n: number, u: number) => Math.round(n * u) / u;

/** Tetto alle presenze mostrate a un giocatore quando il posto è affollato (docs/21.6): le più vicine, più chi conta sempre (sé stessi, gruppo, bersaglio, chi colpisce o è colpito, pietre, persone del villaggio). */
export const MASSIME_VISTE = 120;
/** docs/01.2: i 20 più vicini in dettaglio pieno. Nella folla solo di questi, del gruppo e del bersaglio arrivano anche i colpi scambiati con altri; degli altri la vita, dalla fotografia. */
const IN_DETTAGLIO = 20;
/** Vantaggio in metri per chi si vede già: al bordo del tetto nessuno lampeggia. */
const VANTAGGIO = 4;
/** Nella folla: ogni quante fotografie si rifà la scelta di chi si vede, e ogni quante arriva chi è lontano (docs/21.4: 5 al secondo, mai a zero). */
const SCEGLI_OGNI = 5, LONTANI_OGNI = 2;
/** Per tanti secondi chi mi ha colpito, o ho colpito, resta in vista comunque. */
const RICORDA_SCONTRO = 3;
/** Celle in cui si cerca chi è vicino, metri. */
const CELLA = 32;

/** Quello che serve di un'entità: si aggiorna una volta sola per passo e vale per tutti quelli che la guardano. */
interface Voce {
  e: Entita; /** posto nelle tavole di lavoro */ k: number; x: number; z: number; riga: RigaFoto;
  /** cresce quando cambia la scheda: nome, livello, vita massima, aspetto */ ver: number; nome: string; livello: number; vitaMax: number; ostile?: boolean; fama?: number; libera?: boolean; arma?: string; armatura?: string; piuArma: number; piuArmatura: number;
  velata: boolean; /** velata o riservata: da controllare a ogni sguardo */ segreta: boolean;
  /** la scheda pronta: vale per un passo e finché la riga è quella */ appare: Evento | null; appareA: number; appareCon: RigaFoto | null;
  guardie: Set<Occhi>; /** chi la guarda da vicino */ attente: Set<Occhi>;
}
/** 0 = lontana, 1 = a ritmo pieno, 2 = a ritmo pieno e con tutti i suoi colpi */
type Grado = 0 | 1 | 2;
/** viste, righe, versi, gradi vanno insieme: la voce, l'ultima riga mandata, la versione della scheda mandata, quanto è importante */
interface Occhi { io: Entita; coda: Evento[]; viste: Voce[]; righe: RigaFoto[]; versi: number[]; gradi: Grado[]; /** al tetto */ piena: boolean; foto: number; scontri: Map<Voce, number> }

/** copia di un pezzo di stato: solo JSON semplice */
function copia<T>(v: T): T {
  if (typeof v !== 'object' || v === null) return v;
  if (Array.isArray(v)) { const r = new Array(v.length); for (let i = 0; i < v.length; i++) r[i] = copia(v[i]); return r as T; }
  const r: Record<string, unknown> = {}; for (const k in v) r[k] = copia(v[k]); return r as T;
}

export function creaVista(m: Mondo, raggio: number) {
  const occhi = new Map<IdEntita, Occhi>(), voci = new Map<IdEntita, Voce>(), dentro2 = raggio * raggio, fuori = raggio + 8, fuori2 = fuori * fuori;
  const uguali = (a: RigaFoto, b: RigaFoto) => a.x === b.x && a.z === b.z && a.dir === b.dir && a.azione === b.azione && a.vita === b.vita;

  /** Velo della Notte: finché dura, chi è di un altro regno non riceve niente di lui (docs/21.4: un client modificato non può vedere quello che non riceve) */
  const velata = (e: Entita) => { if (e.tipo === 'giocatore') for (const f of e.effetti) if (f.id === 'velo') return true; return false; };
  const amici = (a: Entita, b: Entita) => a === b || a.regno === b.regno || m.s.gruppo.stesso(a, b);
  const nascostaA = (v: Voce, g: Entita) => (v.velata && !amici(v.e, g)) || (!!v.e.visibileA && !v.e.visibileA.includes(g.id));

  // ---------------------------------------------------------------- le voci
  const liberi: number[] = []; let posti = 0;
  function rigaDi(e: Entita, prima?: RigaFoto): RigaFoto {
    const x = giro(e.x, 100), z = giro(e.z, 100), dir = giro(e.dir, 100), vita = giro(Math.max(0, e.vita) / e.vitaMax, 1000);
    return prima && prima.x === x && prima.z === z && prima.dir === dir && prima.azione === e.azione && prima.vita === vita ? prima : { id: e.id, x, z, dir, azione: e.azione, vita };
  }
  function aggiorna(v: Voce): Voce {
    const e = v.e, a = e.aspetto; v.x = e.x; v.z = e.z; v.riga = rigaDi(e, v.riga);
    if (v.nome !== e.nome || v.livello !== e.livello || v.vitaMax !== e.vitaMax || v.ostile !== e.ostile || v.fama !== e.fama || v.libera !== e.libera || v.arma !== a?.arma || v.armatura !== a?.armatura || v.piuArma !== (a?.piuArma ?? -1) || v.piuArmatura !== (a?.piuArmatura ?? -1)) {
      v.ver++; v.nome = e.nome; v.livello = e.livello; v.vitaMax = e.vitaMax; v.ostile = e.ostile; v.fama = e.fama; v.libera = e.libera; v.arma = a?.arma; v.armatura = a?.armatura; v.piuArma = a?.piuArma ?? -1; v.piuArmatura = a?.piuArmatura ?? -1;
    }
    v.velata = velata(e); v.segreta = v.velata || !!e.visibileA; return v;
  }
  function voce(e: Entita): Voce {
    let v = voci.get(e.id); if (v) return v;
    v = { e, k: liberi.pop() ?? posti++, x: e.x, z: e.z, riga: rigaDi(e), ver: 0, nome: '', livello: -1, vitaMax: -1, ostile: undefined, arma: undefined, armatura: undefined, piuArma: -1, piuArmatura: -1, velata: false, segreta: false, appare: null, appareA: -1, appareCon: null, guardie: new Set(), attente: new Set() };
    voci.set(e.id, v); return aggiorna(v);
  }
  const apparizione = (v: Voce): Evento => { if (!v.appare || v.appareA !== m.passo || v.appareCon !== v.riga) { v.appare = { t: 'appare', e: scheda(v.e) }; v.appareA = m.passo; v.appareCon = v.riga; } return v.appare; };

  /** tutte le voci del passo, divise per celle; `segrete` = ce n'è almeno una da nascondere a qualcuno */
  const celle = new Map<number, Voce[]>(); let segrete = false;
  const cella = (cx: number, cz: number) => (cx + 4096) * 8192 + cz + 4096;
  function prepara() {
    for (const l of celle.values()) l.length = 0; segrete = false;
    for (const e of m.entita.values()) { const v = aggiorna(voce(e)); if (v.segreta) segrete = true; const k = cella(Math.floor(v.x / CELLA), Math.floor(v.z / CELLA)), l = celle.get(k); if (l) l.push(v); else celle.set(k, [v]); }
  }

  // ---------------------------------------------------------------- mandare
  function manda(ev: Evento, a: Destinatari) {
    if (a === 'tutti') { for (const o of occhi.values()) o.coda.push(ev); return; }
    if ('solo' in a) { occhi.get(a.solo)?.coda.push(ev); return; }
    if ('a' in a) { for (const id of a.a) occhi.get(id)?.coda.push(ev); return; }
    const r = 'tipo' in a.vicino ? raggio : a.vicino.raggio ?? raggio, r2 = r * r, { x, z } = a.vicino;   // si può passare un'entità: il suo raggio è quello del corpo, non della vista
    switch (ev.t) {                                                                 // di chi parla l'evento? Serve solo a chi lo vede
      case 'colpo': if (ev.tipo !== 'cura') { incontra(ev.a, ev.da); incontra(ev.da, ev.a); } return aChiVede(ev, ev.a, ev.da, true, x, z, r2);
      case 'effetto': return aChiVede(ev, ev.su, null, true, x, z, r2);
      case 'mossa': case 'rialzato': case 'livello': return aChiVede(ev, ev.chi, null, false, x, z, r2);
      case 'caduto': return aChiVede(ev, ev.chi, ev.da ?? null, false, x, z, r2);
    }
    for (const o of occhi.values()) { const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz <= r2) o.coda.push(ev); }
  }
  /** a chi vede il primo o il secondo; `vicino`: solo a chi li guarda da vicino (fuori dalla folla sono tutti) */
  function aChiVede(ev: Evento, primo: IdEntita, secondo: IdEntita | null, vicino: boolean, x: number, z: number, r2: number) {
    const ea = m.entita.get(primo), eb = secondo === null ? undefined : m.entita.get(secondo), va = ea && voce(ea), vb = eb && voce(eb), velati = [ea, eb].filter((e): e is Entita => !!e && velata(e));
    const la = va && (vicino ? va.attente : va.guardie), lb = vb && (vicino ? vb.attente : vb.guardie);
    const passa = (o: Occhi) => {
      const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz > r2) return;
      for (const e of velati) if (!amici(e, o.io) && !(ev.t === 'colpo' && ev.a === o.io.id)) return;   // chi è colpito sente il colpo, senza sapere da dove
      o.coda.push(ev);
    };
    if (la) for (const o of la) passa(o);
    if (lb) for (const o of lb) if (!la?.has(o)) passa(o);
  }
  /** chi colpisce o è colpito si vede sempre, da subito, anche se la folla lo aveva lasciato fuori */
  function incontra(chi: IdEntita, altro: IdEntita) {
    const o = occhi.get(chi), e = o && m.entita.get(altro); if (!e || chi === altro) return;
    const v = voce(e); if (velata(e) && !amici(e, o.io)) return;
    o.scontri.set(v, m.ora); if (v.guardie.has(o) || (e.visibileA && !e.visibileA.includes(chi))) return;
    aggiorna(v); o.coda.push(apparizione(v)); o.viste.push(v); o.righe.push({ ...v.riga, azione: 'fermo' }); o.versi.push(v.ver); o.gradi.push(o.piena ? 1 : 2); v.guardie.add(o); if (!o.piena) v.attente.add(o);
  }

  // ---------------------------------------------------------------- scegliere chi si vede
  // Tavole di lavoro, un posto per voce: valgono solo se portano il numero del giro in corso.
  let giri = 0, visto = new Int32Array(512), dove = new Int32Array(512), fisso = new Int32Array(512), quanto = new Uint8Array(512);
  function spazio() { if (posti <= visto.length) return; const n = posti * 2; visto = new Int32Array(n); dove = new Int32Array(n); fisso = new Int32Array(n); quanto = new Uint8Array(n); giri = 0; }
  const anelli = new Uint16Array(256), scelte: Voce[] = [], lontane: number[] = [], gradi: Grado[] = [], anello: number[] = [];
  /** Troppa gente: tiene sempre chi conta; degli altri i più vicini. */
  function sfoltisci(o: Occhi) {
    const g = o.io, segna = (v: Voce | undefined, q: Grado) => { if (!v || (fisso[v.k] === giri && quanto[v.k]! >= q)) return; fisso[v.k] = giri; quanto[v.k] = q; };
    segna(voci.get(g.id), 2); for (const x of m.s.gruppo.membri(g)) segna(voci.get(x.id), 2); if (g.g!.bersaglio !== null) segna(voci.get(g.g!.bersaglio), 2);
    for (const [v, ora] of o.scontri) if (m.ora - ora > RICORDA_SCONTRO || voci.get(v.e.id) !== v) o.scontri.delete(v); else segna(v, 1);
    anelli.fill(0); const n = scelte.length;
    for (let i = 0; i < n; i++) {
      const v = scelte[i]!, fermo = fisso[v.k] === giri, tipo = v.e.tipo; let a = 0; gradi[i] = 0;
      if (fermo) gradi[i] = quanto[v.k] as Grado; else if (tipo === 'pietra' || tipo === 'png') gradi[i] = 1; else a = 1 + Math.min(254, Math.max(0, Math.floor((Math.sqrt(lontane[i]!) - (visto[v.k] === giri ? VANTAGGIO : 0)) * 2)));
      anello[i] = a; anelli[a]!++;
    }
    let limite = 0, posto = Math.max(0, MASSIME_VISTE - anelli[0]!), vicini = 0, attorno = IN_DETTAGLIO, tenute = 0;
    while (limite < 254 && posto >= anelli[limite + 1]!) posto -= anelli[++limite]!; while (vicini < limite && attorno >= anelli[vicini + 1]!) attorno -= anelli[++vicini]!;
    for (let i = 0; i < n; i++) {
      const a = anello[i]!; if (a > limite && !(a === limite + 1 && posto-- > 0)) continue;
      scelte[tenute] = scelte[i]!; gradi[tenute++] = a > 0 && (a <= vicini || (a === vicini + 1 && attorno-- > 0)) ? 2 : gradi[i]!;
    }
    scelte.length = tenute;
  }
  function scegli(o: Occhi, righe: RigaFoto[], prima: (RigaFoto | undefined)[]) {
    const g = o.io, coda = o.coda; spazio(); giri++; scelte.length = 0;
    for (let i = 0; i < o.viste.length; i++) { const k = o.viste[i]!.k; visto[k] = giri; dove[k] = i; }
    const x0 = Math.floor((g.x - fuori) / CELLA), x1 = Math.floor((g.x + fuori) / CELLA), z0 = Math.floor((g.z - fuori) / CELLA), z1 = Math.floor((g.z + fuori) / CELLA);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const l = celle.get(cella(cx, cz)); if (!l || !l.length) continue;
      for (const v of l) {
        const dx = v.x - g.x, dz = v.z - g.z, d2 = dx * dx + dz * dz; if (d2 > fuori2) continue;
        if (d2 > dentro2 && v.e.tipo !== 'pietra' && visto[v.k] !== giri) continue;   // esce a raggio + 8: niente tremolii
        if (v.segreta && nascostaA(v, g)) continue;                                   // non è per lui: sparisce da sola se il campo cambia
        lontane[scelte.length] = d2; scelte.push(v);
      }
    }
    o.piena = scelte.length > MASSIME_VISTE; if (o.piena) sfoltisci(o); else for (let i = 0; i < scelte.length; i++) gradi[i] = 2;
    let gia = 0; for (const v of scelte) if (visto[v.k] === giri) gia++;
    const n = scelte.length;
    if (gia === n && n === o.viste.length) { for (let i = 0; i < n; i++) { const v = scelte[i]!, k = dove[v.k]!; if (o.gradi[k] !== gradi[i]) { o.gradi[k] = gradi[i]!; if (gradi[i] === 2) v.attente.add(o); else v.attente.delete(o); } } return; }
    const ordine = Array.from({ length: n }, (_, i) => i).sort((a, b) => scelte[a]!.e.id - scelte[b]!.e.id), viste: Voce[] = [], mandate: RigaFoto[] = [], versi: number[] = [], importanza: Grado[] = [];
    for (const i of ordine) {
      const v = scelte[i]!, q = gradi[i]!, nuova = visto[v.k] !== giri, k = dove[v.k]!; viste.push(v); importanza.push(q);
      if (nuova) { coda.push(apparizione(v)); mandate.push(v.riga); versi.push(v.ver); v.guardie.add(o); if (v.riga.azione !== 'fermo') { righe.push(v.riga); prima.push(undefined); } }   // la scheda non dice l'azione: chi appare mentre corre o è a terra ha bisogno della sua riga
      else { mandate.push(o.righe[k]!); versi.push(o.versi[k]!); visto[v.k] = -giri; }
      if (q === 2) v.attente.add(o); else v.attente.delete(o);
    }
    for (const v of o.viste) if (visto[v.k] === giri) { v.guardie.delete(o); v.attente.delete(o); coda.push({ t: 'sparisce', id: v.e.id, motivo: 'lontano' }); }
    o.viste = viste; o.righe = mandate; o.versi = versi; o.gradi = importanza;
  }
  function guarda(o: Occhi) {
    const righe: RigaFoto[] = [], prima: (RigaFoto | undefined)[] = [], k = o.foto++;
    let rifai = !o.piena || k % SCEGLI_OGNI === 0; if (!rifai && segrete) for (const v of o.viste) if (v.segreta && nascostaA(v, o.io)) { rifai = true; break; }
    if (rifai) scegli(o, righe, prima);
    const tutte = !o.piena || k % LONTANI_OGNI === 0, { viste, righe: mandate, versi, gradi: q } = o;
    for (let i = 0; i < viste.length; i++) {
      if (!tutte && q[i] === 0) continue;
      const v = viste[i]!, r = v.riga, p = mandate[i]!;
      // Cambio di livello, nome o aspetto (arma nuova): la scheda si rimanda con lo stesso id.
      if (versi[i] !== v.ver) { versi[i] = v.ver; mandate[i] = r; o.coda.push(apparizione(v)); if (r.azione !== 'fermo') { righe.push(r); prima.push(undefined); } continue; }
      if (r === p) continue; mandate[i] = r; if (!uguali(r, p)) { righe.push(r); prima.push(p); }
    }
    if (righe.length) o.coda.push(conPrima({ t: 'foto', ora: m.ora, n: o.io.g!.n, righe }, prima));
  }
  function mandaStato(o: Occhi) {
    const d = o.io.g!; if (!d.sporco.size) return;
    const p: Partial<StatoGiocatore> = {};
    for (const k of d.sporco) (p as any)[k] = copia(d.stato[k]);
    d.sporco.clear(); o.coda.push({ t: 'stato', stato: p });
  }
  function chiudi(id: IdEntita) { const o = occhi.get(id); if (!o) return; for (const v of o.viste) { v.guardie.delete(o); v.attente.delete(o); } occhi.delete(id); }
  return {
    manda,
    entra(e: Entita) {
      chiudi(e.id); const o: Occhi = { io: e, coda: [], viste: [], righe: [], versi: [], gradi: [], piena: false, foto: 0, scontri: new Map() }; occhi.set(e.id, o); e.g!.sporco.clear();
      o.coda.push({ t: 'benvenuto', io: e.id, ora: m.ora, mappa: m.mappa.id, seme: m.seme, stato: copia(e.g!.stato) });
      prepara(); guarda(o);
    },
    esce: chiudi,
    tolta(e: Entita, motivo: 'morto' | 'raccolto' | 'uscito') {
      const v = voci.get(e.id); if (!v) return; voci.delete(e.id); liberi.push(v.k);
      for (const o of v.guardie) { const i = o.viste.indexOf(v); if (i < 0) continue; for (const l of [o.viste, o.righe, o.versi, o.gradi]) l.splice(i, 1); o.scontri.delete(v); o.coda.push({ t: 'sparisce', id: e.id, motivo }); }
    },
    /** Stato e fotografia partono insieme, 10 volte al secondo per giocatore; metà giocatori in un passo e metà nell'altro, così il lavoro è uguale in tutti i passi. */
    passo() { if (!occhi.size) return; prepara(); for (const o of occhi.values()) if ((m.passo + o.io.id) % OGNI === 0) { mandaStato(o); guarda(o); } },
    ritira(id: IdEntita): Evento[] { const o = occhi.get(id); if (!o?.coda.length) return []; const c = o.coda; o.coda = []; return c; },
  };
}
