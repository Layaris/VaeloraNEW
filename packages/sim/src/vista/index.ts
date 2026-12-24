// Che cosa vede ogni giocatore: appare, sparisce, fotografie con le sole differenze, stato cambiato.
import { FOTO_AL_SECONDO, PASSO, type Evento, type IdEntita, type RigaFoto, type SchedaEntita, type StatoGiocatore } from '@vaelora/protocol';
import type { Destinatari, Entita, Mondo } from '../nucleo.ts';

export function scheda(e: Entita): SchedaEntita {
  return {
    id: e.id, tipo: e.tipo, modello: e.modello, nome: e.nome, livello: e.livello, x: giro(e.x, 100), z: giro(e.z, 100), dir: giro(e.dir, 100), vita: e.vita, vitaMax: e.vitaMax,
    ...(e.regno && { regno: e.regno }), ...(e.corpo && { corpo: e.corpo }), ...(e.aspetto && { aspetto: { ...e.aspetto } }), ...(e.rarita && { rarita: e.rarita }), ...(e.ostile !== undefined && { ostile: e.ostile }),
  };
}
const OGNI = Math.round(1 / FOTO_AL_SECONDO / PASSO);
const giro = (n: number, u: number) => Math.round(n * u) / u;

/** Tetto alle presenze mostrate a un giocatore: in un assedio si vedono le più vicine (docs/21.6). */
export const MASSIME_VISTE = 120;
/** Vantaggio in metri per chi si vede già: al bordo del tetto nessuno lampeggia. */
const VANTAGGIO = 4;

/** Quello che serve di un'entità in questo passo: si calcola una volta sola e vale per tutti quelli che la guardano. */
interface Voce { e: Entita; riga: RigaFoto; ver: string; velata: boolean }
/** Quello che un giocatore sa già di un'entità. */
interface Vista { riga: RigaFoto; ver: string; passo: number }
interface Occhi { io: Entita; coda: Evento[]; viste: Map<IdEntita, Vista>; /** al tetto: gli eventi di chi non si vede non partono */ piena: boolean }
/** Celle della griglia: 'di' dà la cella di un punto, 'intorno' tutte le entità (anche morte) che possono stare entro raggio da un punto di quella cella. */
export interface Celle { di(x: number, z: number): number; intorno(x: number, z: number, raggio: number): Entita[] }

export function creaVista(m: Mondo, raggio: number, celle: Celle) {
  const occhi = new Map<IdEntita, Occhi>();
  const versione = (e: Entita) => `${e.nome}|${e.livello}|${e.vitaMax}|${e.ostile}|${e.aspetto ? `${e.aspetto.arma},${e.aspetto.armatura},${e.aspetto.piuArma},${e.aspetto.piuArmatura}` : ''}`;
  const riga = (e: Entita): RigaFoto => ({ id: e.id, x: giro(e.x, 100), z: giro(e.z, 100), dir: giro(e.dir, 100), azione: e.azione, vita: giro(Math.max(0, e.vita) / e.vitaMax, 1000) });
  const uguali = (a: RigaFoto, b: RigaFoto) => a === b || (a.x === b.x && a.z === b.z && a.dir === b.dir && a.azione === b.azione && a.vita === b.vita);

  /** Velo della Notte: finché dura, chi è di un altro regno non riceve niente di lui (docs/21.4: un client modificato non può vedere quello che non riceve) */
  const velata = (e: Entita) => e.tipo === 'giocatore' && e.effetti.some((f) => f.id === 'velo');
  const amici = (a: Entita, b: Entita) => a === b || a.regno === b.regno || m.s.gruppo.stesso(a, b);

  // ---- memoria di un passo solo
  const voci = new Map<IdEntita, Voce>(), perCella = new Map<number, Voce[]>();
  const dimentica = () => { voci.clear(); perCella.clear(); };
  const voce = (e: Entita) => { let v = voci.get(e.id); if (!v) voci.set(e.id, (v = { e, riga: riga(e), ver: versione(e), velata: velata(e) })); return v; };
  /** in ordine di id; chi sta nella stessa cella guarda lo stesso elenco */
  function dintorni(g: Entita) { const k = celle.di(g.x, g.z); let l = perCella.get(k); if (!l) perCella.set(k, (l = celle.intorno(g.x, g.z, raggio + 8).sort((a, b) => a.id - b.id).map(voce))); return l; }

  /** chi parla in questo evento, se l'evento non serve a chi non lo vede */
  const soggetti = (e: Evento): IdEntita[] | null => (e.t === 'colpo' ? [e.da, e.a] : e.t === 'mossa' ? [e.chi] : e.t === 'effetto' ? [e.su] : null);
  function manda(ev: Evento, a: Destinatari) {
    if (a === 'tutti') { for (const o of occhi.values()) o.coda.push(ev); return; }
    if ('solo' in a) { occhi.get(a.solo)?.coda.push(ev); return; }
    if ('a' in a) { for (const id of a.a) occhi.get(id)?.coda.push(ev); return; }
    const r = 'tipo' in a.vicino ? raggio : a.vicino.raggio ?? raggio, r2 = r * r;   // si può passare un'entità: il suo raggio è quello del corpo, non della vista
    const di = soggetti(ev), { x, z } = a.vicino, velati = di?.map((s) => m.giocatori.get(s)).filter((e): e is Entita => !!e && velata(e));
    for (const o of occhi.values()) {
      const dx = o.io.x - x, dz = o.io.z - z; if (dx * dx + dz * dz > r2) continue;
      if (velati?.some((v) => !amici(v, o.io)) && !(ev.t === 'colpo' && ev.a === o.io.id)) continue;   // chi è colpito sente il colpo, senza sapere da dove
      if (di && o.piena && !di.some((s) => s === o.io.id || o.viste.has(s))) continue;
      o.coda.push(ev);
    }
  }

  const anelli = new Uint16Array(256);
  // Di lavoro, riusati: chi è presente, quanto dista (al quadrato), che cosa il giocatore ne sapeva già.
  let presenti: Voce[] = [], lontane: number[] = [], note: (Vista | undefined)[] = [];
  /** Troppa gente: tiene sempre sé stesso, gruppo, bersaglio, pietre, persone del villaggio; degli altri i più vicini. */
  function sfoltisci(g: Entita) {
    const fissi = new Set<IdEntita>([g.id, ...m.s.gruppo.membri(g).map((x) => x.id)]); if (g.g!.bersaglio !== null) fissi.add(g.g!.bersaglio);
    anelli.fill(0);
    const suoi = presenti.map((v, i) => { const a = fissi.has(v.e.id) || v.e.tipo === 'pietra' || v.e.tipo === 'png' ? 0 : 1 + Math.max(0, Math.floor((Math.sqrt(lontane[i]) - (note[i] ? VANTAGGIO : 0)) * 2)); anelli[a]++; return a; });
    let limite = 0, posto = MASSIME_VISTE - anelli[0], n = 0; while (limite < 255 && posto >= anelli[limite + 1]) posto -= anelli[++limite];
    for (let i = 0; i < suoi.length; i++) if (suoi[i] <= limite || (suoi[i] === limite + 1 && posto-- > 0)) { presenti[n] = presenti[i]; note[n++] = note[i]; }
    presenti.length = note.length = n;
  }
  function guarda(o: Occhi) {
    const g = o.io, mie = o.viste, coda = o.coda, righe: RigaFoto[] = [], dentro2 = raggio * raggio, fuori2 = (raggio + 8) ** 2;
    presenti = []; lontane = []; note = [];
    for (const v of dintorni(g)) {
      const e = v.e, dx = e.x - g.x, dz = e.z - g.z, d2 = dx * dx + dz * dz; if (d2 > fuori2) continue;
      if (e.visibileA && !e.visibileA.includes(g.id)) continue;                     // non è per lui: sparisce da sola se il campo cambia
      if (v.velata && !amici(e, g)) continue;
      const gia = mie.get(e.id);
      if (d2 > dentro2 && e.tipo !== 'pietra' && !gia) continue;                    // esce a raggio + 8: niente tremolii
      presenti.push(v); lontane.push(d2); note.push(gia);
    }
    o.piena = presenti.length > MASSIME_VISTE; if (o.piena) sfoltisci(g);
    for (let i = 0; i < presenti.length; i++) {
      const v = presenti[i], gia = note[i];
      // Cambio di livello, nome o aspetto (arma nuova): la scheda si rimanda con lo stesso id.
      if (!gia || gia.ver !== v.ver) {
        coda.push({ t: 'appare', e: scheda(v.e) }); mie.set(v.e.id, { riga: v.riga, ver: v.ver, passo: m.passo });
        if (v.e.azione !== 'fermo') righe.push(v.riga);                              // la scheda non dice l'azione: chi appare mentre corre o è a terra ha bisogno della sua riga
        continue;
      }
      if (!uguali(gia.riga, v.riga)) righe.push(v.riga);
      gia.riga = v.riga; gia.passo = m.passo;
    }
    if (mie.size > presenti.length) for (const [id, v] of mie) if (v.passo !== m.passo) { mie.delete(id); coda.push({ t: 'sparisce', id, motivo: 'lontano' }); }
    if (righe.length) coda.push({ t: 'foto', ora: m.ora, n: g.g!.n, righe });
  }
  function mandaStato(o: Occhi) {
    const d = o.io.g!; if (!d.sporco.size) return;
    const p: Partial<StatoGiocatore> = {};
    for (const k of d.sporco) { const v = d.stato[k]; (p as any)[k] = typeof v === 'object' ? structuredClone(v) : v; }
    d.sporco.clear(); o.coda.push({ t: 'stato', stato: p });
  }
  return {
    manda,
    entra(e: Entita) {
      const o: Occhi = { io: e, coda: [], viste: new Map(), piena: false }; occhi.set(e.id, o); e.g!.sporco.clear();
      o.coda.push({ t: 'benvenuto', io: e.id, ora: m.ora, mappa: m.mappa.id, seme: m.seme, stato: structuredClone(e.g!.stato) });
      dimentica(); guarda(o); dimentica();
    },
    esce(id: IdEntita) { occhi.delete(id); },
    tolta(e: Entita, motivo: 'morto' | 'raccolto' | 'uscito') { for (const o of occhi.values()) if (o.viste.delete(e.id)) o.coda.push({ t: 'sparisce', id: e.id, motivo }); },
    /** Stato e fotografia partono insieme, 10 volte al secondo per giocatore; metà giocatori in un passo e metà nell'altro, così il lavoro è uguale in tutti i passi. */
    passo() { for (const o of occhi.values()) if ((m.passo + o.io.id) % OGNI === 0) { mandaStato(o); guarda(o); } dimentica(); },
    ritira(id: IdEntita): Evento[] { const o = occhi.get(id); if (!o?.coda.length) return []; const c = o.coda; o.coda = []; return c; },
  };
}
