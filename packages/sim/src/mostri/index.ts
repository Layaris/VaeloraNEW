// I MOSTRI: statistiche dalla curva, branchi, vista, minaccia, turni d'attacco, ritorno a casa, sonno. Mosse speciali in mosse.ts.
import { aureiMostro, curvaDi, MOSTRI, PEZZI, TIPI_MOSTRO } from '@vaelora/shared';
import type { Entita, IdEntita, Mondo, Oggetto, SistemaMostri, Sorpresa } from '../nucleo.ts';
import { tiraIncisioni } from '../oggetti/bottino.ts';
import { angolo, vietato, dist, girati, inSfida, notte, puntoLibero, sicura } from './comune.ts';
import { indoleDi, type Indole } from './indole.ts';
import { creaMosse } from './mosse.ts';
import { rialza } from './rialza.ts';
import { creaPercorsi } from '../mondo/percorso.ts';

/** Regole comuni di docs/04.9 (metri e secondi). */
export const SONNO = 75, GUINZAGLIO = 40, UDITO = 15, ATTACCANTI = 3;
/** docs/30.3: il Dorato scappa 20 s seminando Aurei e vale 30 mostri; l'Antico è l'élite del suo branco, con una mossa in più */
const DORATO = { fuga: 20, vale: 30, semina: 0.5, vista: 9 };
/** Portatore: più robusto. Smarrito: cammina piano verso un tesoro, aspetta chi lo segue, dopo un po' sparisce; il tesoro vale tanti mostri */
const PORTATORE = { vita: 3, vale: 3 }, SMARRITO = { lontano: [30, 45], passo: 2.6, segue: 9, vede: 14, pazienza: 90, vale: 40 } as const;
/** chi dà forza agli altri: metri, secondi di ogni rinnovo */ const AURA = { raggio: 12, sec: 3 }, /** secondi via dalla mischia quando si ritira */ RITIRATA = 2.5, /** secondi di ogni rinnovo del manto d'ombra */ VELO = 6;
const SALMA = 3, AIUTO = 20, PERSO = 36, SOSPETTO = 0.6, PENSIERO = 5, CONTROLLO_SONNO = 10;
const RARITA_SORPRESA = { dorato: 'leggendario', antico: 'raro', portatore: 'fine', smarrito: 'raro', ladro: 'leggendario' } as const, FUGGONO = new Set<Sorpresa>(['dorato', 'ladro', 'smarrito']);
const FORTI = new Set(['elite', 'capo', 'boss_dungeon']);
/** strade: celle da cercare che si guadagnano a ogni passo (una ricerca può andare in debito, e allora si aspetta), secondi prima di rifare i conti, secondi prima di rinunciare a chi non si raggiunge */
const CELLE_PER_PASSO = 500, RIFAI = 1.2, RINUNCIA = 8;
/** una strada appena trovata vale anche per i compagni vicini diretti allo stesso punto: secondi, metri dal punto d'arrivo, metri dal compagno */
const RIUSO = { sec: 0.6, arrivo: 1.5, vicino: 10 };
const PASSEGGIO = 0.32, GIRATA = 0.55, RITORNO = 1.35, RITORNO_MASSIMO = 20, RICUPERO = 0.25, ANELLO = 3.4, ARIA = 0.25, FIANCO = 0.7;

/** capi dei dungeon: metri oltre la soglia che valgono ancora come sala, perché da lì il capo ci arriva col suo colpo; secondi che aspetta se la sala si svuota (una schivata fuori dalla porta non annulla lo scontro) */
const SOGLIA = 1.5, ATTESA = 3; /** secondi dopo cui un capo rimasto senza nessuno in sala torna a posto e guarisce */ export const attesaDi = (ia: { attesa?: number }): number => ia.attesa ?? ATTESA;

export type StatoIa = 'dorme' | 'riposo' | 'giro' | 'sospetto' | 'insegue' | 'fugge' | 'ritorno' | 'scappa' | 'guida';
export interface Mente {
  stato: StatoIa; finoA: number; tx: number; tz: number; bersaglio: IdEntita | null;
  /** giocatore di cui occupa uno dei 3 turni d'attacco */ turno: IdEntita | null; turnoFinoA: number;
  prossimoAttacco: number; prossimaSpeciale: number; verso: 1 | -1; colpito: boolean; ululato: boolean; soglia: number; rialzato: boolean; premiato: boolean; /** un capo tornato apposta per una missione: conta, ma non lascia niente */ soloMissione?: boolean; morti: number;
  corsa: { dir: number; resta: number; vel: number; presi: Set<IdEntita>; innocua?: boolean; ancora: number } | null;
  /** la Pietra della Zanna ordina una carica */ caricaSu?: IdEntita;
  /** creato da un ululato: sparisce se resta solo */ evocato?: boolean; /** compagno di scorta: chi segue */ capo?: IdEntita; /** fino a quando dura il manto d'ombra */ velo?: number;
  sorpresa?: Sorpresa; semina?: number; /** Portatore: quello che ha sulle spalle */ carico?: Oggetto; /** Smarrito: il tesoro */ meta?: { x: number; z: number };
  /** giro attorno agli ostacoli in corso */ strada?: { punti: { x: number; z: number }[]; k: number; x: number; z: number; rifai: number } | null;
  /** la preda è in vista (niente muri in mezzo) */ vede?: boolean; /** da quando non la raggiunge */ chiusoDa?: number | undefined; /** in una sala stretta cerca la strada come se fosse più sottile, e poi striscia tra i pilastri: metri */ sottile?: number;
  /** capo di un dungeon: la sua sala, da cui non esce e in cui si batte. Combatte solo con chi c'è dentro, e torna a casa solo quando dentro non resta nessuno di vivo */ stanza?: { x0: number; x1: number; z0: number; z1: number }; /** da quando la sala è vuota */ vuotaDa?: number | undefined; /** quanto aspetta prima di tornare a posto, se non è il solito */ attesa?: number; /** quando ha detto a chi tira da fuori di entrare */ dettoA?: number;
  /** infuriato: quante volte più in fretta attacca */ svelto?: number;
  /** capobranco della Pietra del Branco */ capobranco?: boolean; /** quante volte la Pietra d'Osso lo ha rialzato */ risalite?: number;
}
export const mente = (e: Entita): Mente => e.m!.ia as unknown as Mente;

export function creaMostri(m: Mondo): SistemaMostri {
  const s = m.s;
  const tutti = new Set<Entita>();
  let svegli: Entita[] = [];
  const turni = new Map<IdEntita, number>();
  const speciali = new Map<string, Indole>();
  function indole(e: Entita): Indole {
    const base = indoleDi(MOSTRI.get(e.m!.dato)!), tipo = mente(e).sorpresa; if (!tipo || tipo === 'portatore') return base;
    const k = tipo + e.m!.dato; let i = speciali.get(k);
    if (!i) speciali.set(k, (i = tipo !== 'antico' ? { ...base, vista: DORATO.vista, fuga: 0 } : { ...base, vista: 12, fuga: 0, speciale: base.speciale ?? 'zampata', ricaricaSpeciale: base.ricaricaSpeciale ?? 7 }));
    return i;
  }
  const mosse = creaMosse(m, indole);
  /** 'velo': il Velo della Notte del Ninja, per 3 s nessuno lo aggancia */
  const inSala = (g: Entita, q: NonNullable<Mente['stanza']>): boolean => g.x >= q.x0 && g.x <= q.x1 && g.z >= q.z0 - SOGLIA && g.z <= q.z1 + SOGLIA;
  const qualcuno = (q: NonNullable<Mente['stanza']>): boolean => [...m.giocatori.values()].some((g) => !g.morto && inSala(g, q));
  const valido = (g: Entita | undefined, per?: Entita): g is Entita => !!g && (!per?.m || !mente(per).stanza || inSala(g, mente(per).stanza!)) && !g.morto && !g.effetti.some((f) => f.id === 'velo') && (per?.sfida ? inSfida(per, g) : !sicura(m, g.x, g.z));

  /** entra in lotta contro g; i compagni di squadra vicini lo seguono */
  function sfida(e: Entita, g: Entita, quanta = 1, aiuto = true): void {
    const ia = mente(e); if (e.morto || ia.stato === 'ritorno' || ia.stato === 'scappa') return;
    if (ia.sorpresa && FUGGONO.has(ia.sorpresa)) { ia.stato = 'scappa'; ia.finoA = m.ora + DORATO.fuga; ia.semina = m.ora + 1; return; }
    e.m!.minaccia.set(g.id, (e.m!.minaccia.get(g.id) ?? 0) + quanta);
    if (ia.stato === 'insegue' || ia.stato === 'fugge') return;
    ia.stato = 'insegue'; ia.bersaglio ??= g.id; ia.prossimoAttacco = Math.max(ia.prossimoAttacco, m.ora + m.caso.tra(0.1, 0.8));
    if (aiuto && e.m!.branco) for (const a of tutti) if (a !== e && a.m!.branco === e.m!.branco && dist(a, e) <= AIUTO) sfida(a, g, 1, false);
  }
  /** comando dell'ululato: i lupi liberi attorno arrivano */
  function chiama(e: Entita, g: Entita, raggio: number): void {
    const base = MOSTRI.get(e.m!.dato)!.modelloBase;
    for (const a of tutti) if (a !== e && !a.morto && MOSTRI.get(a.m!.dato)!.modelloBase === base && dist(a, e) <= raggio) sfida(a, g, 1, false);
  }

  /** un pezzo d'equipaggiamento fine della serie del livello */
  function caricoDi(livello: number): Oggetto | undefined {
    const serie = Math.max(...[...PEZZI.keys()].filter((s) => s <= livello)); if (!(serie > 0)) return undefined;
    const scelto = m.caso.scegli(PEZZI.get(serie)!);
    return s.oggetti.crea(scelto.id, { rarita: 'fine', incisioni: tiraIncisioni(scelto.id, 'fine', serie, m.caso) });
  }
  function crea(id: string, x: number, z: number, opz: Parameters<SistemaMostri['crea']>[3] = {}): Entita {
    const d = MOSTRI.get(id); if (!d) throw new Error('mostro sconosciuto: ' + id);
    const t = TIPI_MOSTRO[opz.sorpresa === 'antico' ? 'elite' : d.tipo]!, livello = opz.livello ?? d.livello, c = curvaDi(livello).mostro, i = indoleDi(d);
    const vita = Math.round(c.vita * (Number(t.vita) || 1) * (opz.moltVita ?? 1) * (opz.sorpresa === 'portatore' ? PORTATORE.vita : 1)), attacco = c.attacco * t.attacco;
    const ia: Mente = {
      stato: 'dorme', finoA: 0, tx: x, tz: z, bersaglio: null, turno: null, turnoFinoA: 0, prossimoAttacco: 0, prossimaSpeciale: m.ora + m.caso.tra(1, 4),
      verso: m.caso.prova(0.5) ? 1 : -1, colpito: false, ululato: false, soglia: 0, rialzato: false, premiato: false, morti: 0, corsa: null, ...(opz.sorpresa && { sorpresa: opz.sorpresa }),
    };
    const e = m.aggiungi({
      tipo: 'mostro', modello: d.id, nome: d.nome, livello, x, z, dir: m.caso.tra(-Math.PI, Math.PI), raggio: i.raggio, vita, vitaMax: vita, attacco, difesa: c.difesa, velocita: i.corsa, ostile: true, ...(opz.sorpresa && { rarita: RARITA_SORPRESA[opz.sorpresa] }),
      m: { dato: d.id, branco: opz.branco ?? 0, casa: { x, z }, ...(opz.pietra !== undefined && { pietra: opz.pietra }), danni: new Map(), minaccia: new Map(), moltEsp: t.esperienza * (opz.sorpresa === 'dorato' ? DORATO.vale : opz.sorpresa === 'portatore' ? PORTATORE.vale : 1), ia: ia as unknown as Record<string, any> },
    });
    if (i.guscio) e.difende = (da) => (Math.abs(angolo(Math.atan2(da.x - e.x, da.z - e.z) - e.dir)) > (Math.PI * 2) / 3 ? i.guscio! : 1);
    if (i.scudo) e.difende = (da) => (Math.abs(angolo(Math.atan2(da.x - e.x, da.z - e.z) - e.dir)) < Math.PI / 3 ? i.scudo! : 1);
    tutti.add(e);
    if (i.scorta && !opz.sorpresa && opz.pietra === undefined) {   // i compagni nascono con lui; quelli di prima ancora vivi contano, così non si ammucchiano
      const branco = (e.m!.branco ||= -e.id); let n = 0; for (const a of tutti) if (a !== e && !a.morto && a.m!.branco === branco && m.entita.get(a.id) === a) { n++; mente(a).capo = e.id; }
      for (let k = n; k < i.scorta.quanti; k++) { const a = (k / i.scorta.quanti) * Math.PI * 2, q = { x: x + Math.sin(a) * 2.6, z: z + Math.cos(a) * 2.6 }, dove = vietato(m, q.x, q.z) ? { x, z } : q; const c = mente(crea(i.scorta.dato, dove.x, dove.z, { branco })); c.evocato = true; c.capo = e.id; }
    }
    if (i.ogniDue && opz.branco && !opz.sorpresa && opz.pietra === undefined) {
      let uguali = 0, altri = 0; for (const a of tutti) if (!a.morto && a.m!.branco === opz.branco && m.entita.get(a.id) === a) { if (a.modello === d.id) uguali++; else if (a.modello === i.ogniDue) altri++; }
      if (uguali >= 2 * (altri + 1)) { const c = mente(crea(i.ogniDue, x, z, { branco: opz.branco })); c.evocato = true; }
    }
    if (opz.sorpresa === 'portatore') { ia.carico = caricoDi(livello); if (ia.carico) e.aspetto = { arma: ia.carico.id, piuArma: 0, piuArmatura: 0 }; }   // si vede prima di combattere
    if (opz.sorpresa === 'smarrito') { e.ostile = false; ia.meta = puntoLibero(m, x, z, SMARRITO.lontano[1], SMARRITO.lontano[0]); }
    const g = opz.bersaglio !== undefined ? m.giocatori.get(opz.bersaglio) : undefined;
    if (g) { ia.stato = 'riposo'; sfida(e, g, 1, false); }
    return e;
  }

  m.quando('danno', ({ da, a, danno, dot }) => {
    if (!a.m || !da.g || a.tipo !== 'mostro' || a.finto !== undefined) return;
    a.m.danni.set(da.id, (a.m.danni.get(da.id) ?? 0) + danno);
    if (a.vita <= 0) return;
    const ia = mente(a), i = indole(a);
    if (ia.stanza && !dot && ia.stato !== 'ritorno' && !qualcuno(ia.stanza)) {   // lo colpiscono da fuori con la sala vuota: niente vittorie gratis dal corridoio
      // chi è uscito un attimo per scansarsi ha ancora in volo una freccia o una pioggia di colpi: non contano, ma lo scontro non finisce per questo
      if (ia.stato === 'insegue' && (ia.vuotaDa === undefined || m.ora - ia.vuotaDa < attesaDi(ia))) { a.vita = Math.min(a.vitaMax, a.vita + danno); return; }
      if (m.ora - (ia.dettoA ?? -99) > 4) { ia.dettoA = m.ora; m.manda({ t: 'annuncio', chiave: 'cripta.da_fuori' }, { solo: da.id }); }   // chi tira dalla porta deve sapere perché non serve
      return aCasa(a, ia);
    }
    sfida(a, da, danno);
    if (i.ombra) s.combattimento.togliEffetto(a, 'velo');
    if (i.sbuffo && !ia.colpito) mosse.spaventa(a, 4);
    if (i.fuga && !ia.colpito && ia.stato === 'insegue') { ia.stato = 'fugge'; ia.finoA = m.ora + i.fuga; }
    ia.colpito = true;
  });
  m.quando('cura', ({ da, a, quanta }) => {
    if (da.g) for (const e of svegli) if (e.m!.minaccia.has(a.id) || e.m!.minaccia.has(da.id)) e.m!.minaccia.set(da.id, (e.m!.minaccia.get(da.id) ?? 0) + quanta * 0.5);
  });
  m.quando('morte', ({ chi }) => {
    if (chi.tipo !== 'mostro' || !chi.m) return;
    const ia = mente(chi), i = indole(chi), n = ++ia.morti;
    ia.turno = null; ia.corsa = null; ia.bersaglio = null; chi.morto = true; chi.azione = 'morto';
    if (i.aura) for (const a of svegli) if (a.effetti.some((x) => x.id === 'coraggio' && x.da === chi.id)) s.combattimento.togliEffetto(a, 'coraggio');   // caduto lui, cade il coraggio
    // lo scheletro che si rialza conta (esperienza, bottino) solo quando cade davvero
    if (i.rialza && !ia.rialzato && chi.m.pietra === undefined) { ia.rialzato = true; m.dopo(2, () => { if (chi.morto) { rialza(m, chi, i.rialza!); } }); return; }
    if (!ia.premiato) { ia.premiato = true; s.gruppo.premia(chi); }
    if (ia.carico) { let primo: Entita | undefined, max = 0; for (const [id, d] of chi.m.danni) { const g = m.giocatori.get(id); if (g && d > max) { max = d; primo = g; } } if (primo) s.oggetti.lascia(chi.x, chi.z, [{ oggetto: ia.carico }], s.gruppo.vicini(primo).map((g) => g.id)); delete ia.carico; }
    m.dopo(SALMA, () => { if (chi.morto && ia.morti === n && m.entita.get(chi.id) === chi) m.togli(chi.id, 'morto'); });
  });

  /** il capo della scorta è ancora in piedi */
  const capoVivo = (ia: Mente): boolean => { const c = ia.capo === undefined ? undefined : m.entita.get(ia.capo); return !!c && !c.morto; };
  /** chi porta uno stendardo, o guida il branco: i compagni vicini colpiscono più forte finché è vivo */
  function incoraggia(e: Entita, quota: number): void {
    const base = MOSTRI.get(e.m!.dato)!.modelloBase;
    for (const a of m.vicine(e.x, e.z, AURA.raggio, 'mostro')) {
      if (a === e || a.morto || a.finto !== undefined || MOSTRI.get(a.m!.dato)!.modelloBase !== base) continue; const f = a.effetti.find((x) => x.id === 'coraggio');
      if (!f || (f.da === e.id && f.finoA < m.ora + 1.2)) s.combattimento.effetto(a, { id: 'coraggio', durata: AURA.sec, stat: { attacco: quota }, da: e });
    }
  }
  function scegliBersaglio(e: Entita, ia: Mente): Entita | null {
    const provocato = e.effetti.find((f) => f.id === 'provocazione' && f.finoA > m.ora && f.da !== undefined);
    if (provocato) { const g = m.giocatori.get(provocato.da!); if (valido(g, e)) return g; }
    let meglio: Entita | null = null, max = 0;
    const attuale = ia.bersaglio;
    for (const [id, q] of e.m!.minaccia) {
      const g = m.giocatori.get(id);
      if (!valido(g, e) || (!indole(e).tenace && !ia.stanza && dist(e, g) > PERSO)) { if (!g || g.morto || (!e.sfida && sicura(m, g.x, g.z))) e.m!.minaccia.delete(id); continue; }
      const p = indole(e).debole ? 1.01 - g.vita / g.vitaMax : q, v = id === attuale ? p * 1.15 + 0.01 : p;   // non cambia idea per un soffio
      if (v > max) { max = v; meglio = g; }
    }
    // nel dungeon chi ha preso di mira è uscito, o è caduto: tocca al più vicino degli altri in sala, anche se non lo ha ancora colpito
    if (!meglio && ia.stanza) for (const g of m.giocatori.values()) if (valido(g, e) && (!meglio || dist(e, g) < dist(e, meglio))) meglio = g;
    return meglio;
  }
  function aCasa(e: Entita, ia: Mente): void {
    ia.strada = null; ia.chiusoDa = undefined; ia.vuotaDa = undefined; ia.stato = 'ritorno'; ia.finoA = m.ora + RITORNO_MASSIMO; ia.bersaglio = null; ia.turno = null; ia.colpito = false; ia.ululato = false; ia.soglia = 0;
    e.m!.minaccia.clear(); e.m!.danni.clear(); if (indole(e).allaSoglia === 'furia' || indole(e).allaSoglia === 'cripta') s.combattimento.togliEffetto(e, 'coraggio');
  }
  /** chi vede: davanti fino a "vista", tutto attorno a 4 m */
  function guarda(e: Entita, i: Indole): { g: Entita; sente: boolean } | null {
    let vicino: Entita | null = null, dv = Infinity, sente = false;
    for (const g of m.giocatori.values()) {
      const d = dist(e, g); if (d > UDITO || d >= dv || !valido(g, e)) continue;
      const vede = d <= i.vista && strade.aperta(e, g, 0.05) && (d < 4 || i.agguato || Math.abs(angolo(Math.atan2(g.x - e.x, g.z - e.z) - e.dir)) < 1.3);
      if (vede || m.ora - g.ultimoScontro < 3) { vicino = g; dv = d; sente = !vede; }
    }
    return vicino && { g: vicino, sente };
  }

  const strade = creaPercorsi(m.mappa);
  /** chi aspetta una strada, in ordine d'arrivo; il tetto si conta in celle e non in tempo, così la partita resta ripetibile */
  const fila = new Map<IdEntita, { e: Entita; x: number; z: number }>(); let credito = CELLE_PER_PASSO;
  let fatte: { punti: { x: number; z: number }[]; x: number; z: number; raggio: number; completa: boolean; ora: number }[] = [];
  function cercaStrade(): void {
    credito = Math.min(CELLE_PER_PASSO, credito + CELLE_PER_PASSO); if (!fila.size) return;
    fatte = fatte.filter((f) => m.ora - f.ora < RIUSO.sec);
    for (const [id, { e, x, z }] of fila) {
      if (credito <= 0) break; fila.delete(id);
      const ia = mente(e); if (e.morto || ia.stato === 'dorme' || m.entita.get(id) !== e) continue;
      let punti: { x: number; z: number }[] | null = null, completa = false;
      for (const f of fatte) {
        if (f.raggio < e.raggio || Math.hypot(f.x - x, f.z - z) > RIUSO.arrivo) continue;
        for (let k = f.punti.length - 1; k >= 0 && !punti; k--) if (dist(f.punti[k]!, e) < RIUSO.vicino && strade.aperta(e, f.punti[k]!, e.raggio, m.mappa.sicure.length > 0 && !e.sfida)) { punti = f.punti.slice(k); completa = f.completa; }
        if (punti) break;
      }
      if (!punti) {
        const r = strade.percorso(e, { x, z }, { raggio: ia.sottile ?? e.raggio, evitaSicure: m.mappa.sicure.length > 0 && !e.sfida }); credito -= r.costo; punti = r.punti; completa = r.completa;
        fatte.push({ punti: [{ x: e.x, z: e.z }, ...punti], x, z, raggio: e.raggio, completa, ora: m.ora });
      }
      ia.strada = { punti, k: 0, x, z, rifai: m.ora + RIFAI * (completa ? 1 : 2) + (e.id % 5) * 0.1 }; ia.chiusoDa = completa ? undefined : (ia.chiusoDa ?? m.ora);
    }
  }
  const v = { x: 0, z: 0 };
  /** come verso(), ma se la linea diretta è chiusa segue una strada attorno agli ostacoli */
  function vai(e: Entita, ia: Mente, x: number, z: number, vel: number, dt: number): void {
    if (m.mappa.ostacoli.length) {
      if (!ia.strada || (m.passo + e.id) % PENSIERO === 0) {
        if (strade.aperta(e, { x, z }, e.raggio)) { ia.strada = null; ia.chiusoDa = undefined; fila.delete(e.id); }
        else if ((!ia.strada || m.ora >= ia.strada.rifai || Math.hypot(ia.strada.x - x, ia.strada.z - z) > 3)) {
          const a = fila.get(e.id); if (a) { a.x = x; a.z = z; } else fila.set(e.id, { e, x, z });
        }
      }
      const s = ia.strada; if (s) {
        while (s.k < s.punti.length && Math.hypot(s.punti[s.k]!.x - e.x, s.punti[s.k]!.z - e.z) < 0.35) s.k++;
        const p = s.punti[s.k]; if (p) { verso(e, p.x, p.z, vel); girati(e, Math.atan2(v.x, v.z), 10, dt); } return;
      }
    }
    verso(e, x, z, vel);
  }
  const verso = (e: Entita, x: number, z: number, vel: number) => { const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz) || 1; const k = Math.min(vel, d / 0.05) / d; v.x = dx * k; v.z = dz * k; };

  /** decide la velocità voluta (in v) e l'azione */
  function pensa(e: Entita, ia: Mente, i: Indole, dt: number): 'fermo' | 'cammina' | 'corre' {
    v.x = v.z = 0;
    const pensiero = (m.passo + e.id) % PENSIERO === 0, casa = e.m!.casa;
    switch (ia.stato) {
      case 'riposo': case 'giro': {
        if (i.ombra && pensiero && (ia.velo ?? 0) < m.ora) { ia.velo = m.ora + VELO - 1; s.combattimento.effetto(e, { id: 'velo', durata: VELO, da: e }); }
        if (ia.sorpresa === 'smarrito') {
          if (pensiero) for (const g of m.giocatori.values()) if (valido(g) && dist(g, e) <= SMARRITO.vede) { ia.stato = 'guida'; ia.finoA = m.ora + SMARRITO.pazienza; m.manda({ t: 'annuncio', chiave: 'sorpresa.smarrito' }, { solo: g.id }); return 'fermo'; }
        } else if (pensiero && i.vista > 0) {
          const chi = guarda(e, i);
          if (chi && i.agguato) { if (!chi.sente) { ia.prossimaSpeciale = 0; sfida(e, chi.g); ia.prossimoAttacco = 0; return 'fermo'; } }
          else if (chi) { ia.stato = 'sospetto'; ia.finoA = m.ora + SOSPETTO; ia.bersaglio = chi.g.id; return 'fermo'; }
        }
        if (ia.stato === 'riposo') {
          if (m.ora >= ia.finoA && !i.agguato) {
            const a = m.caso.tra(-Math.PI, Math.PI), r = m.caso.tra(1.5, 6), x = casa.x + Math.sin(a) * r, z = casa.z + Math.cos(a) * r;
            if (!vietato(m, x, z)) { ia.tx = x; ia.tz = z; ia.stato = 'giro'; ia.finoA = m.ora + 8; } else ia.finoA = m.ora + 1;
          }
          return 'fermo';
        }
        if (Math.hypot(ia.tx - e.x, ia.tz - e.z) < 0.4 || m.ora >= ia.finoA) { ia.stato = 'riposo'; ia.finoA = m.ora + m.caso.tra(2, 7); return 'fermo'; }
        vai(e, ia, ia.tx, ia.tz, i.corsa * PASSEGGIO, dt); girati(e, Math.atan2(v.x, v.z), 4, dt); return 'cammina';
      }
      case 'sospetto': {
        const g = m.giocatori.get(ia.bersaglio ?? -1);
        if (!valido(g, e)) { ia.stato = 'riposo'; ia.bersaglio = null; return 'fermo'; }
        girati(e, Math.atan2(g.x - e.x, g.z - e.z), 6, dt);
        if (m.ora >= ia.finoA) { if (dist(e, g) <= i.vista) sfida(e, g); else { ia.stato = 'riposo'; ia.finoA = m.ora + 1.5; ia.bersaglio = null; } }
        return 'fermo';
      }
      case 'fugge': {
        const g = m.giocatori.get(ia.bersaglio ?? -1);
        if (m.ora >= ia.finoA || !g) { ia.stato = 'insegue'; return 'fermo'; }
        verso(e, e.x * 2 - g.x, e.z * 2 - g.z, 0); const d = dist(e, g) || 1;
        v.x = ((e.x - g.x) / d) * i.corsa; v.z = ((e.z - g.z) / d) * i.corsa; girati(e, Math.atan2(v.x, v.z), 12, dt); return 'corre';
      }
      case 'ritorno': {
        e.vita = Math.min(e.vitaMax, e.vita + e.vitaMax * RICUPERO * dt);
        if (Math.hypot(casa.x - e.x, casa.z - e.z) < 1.2) { e.vita = e.vitaMax; ia.stato = 'riposo'; ia.finoA = m.ora + 1; return 'fermo'; }
        if (m.ora >= ia.finoA) { e.x = casa.x; e.z = casa.z; return 'fermo'; }   // incastrato: riappare a casa
        vai(e, ia, casa.x, casa.z, i.corsa * RITORNO, dt); girati(e, Math.atan2(v.x, v.z), 10, dt); return 'corre';
      }
      case 'scappa': {
        if (m.ora >= ia.finoA) { m.togli(e.id, 'uscito'); return 'fermo'; }
        if (m.ora >= ia.semina! && ia.sorpresa !== 'smarrito') { ia.semina = m.ora + 1; s.oggetti.lascia(e.x, e.z, [{ aurei: Math.max(1, Math.round(aureiMostro(e.livello) * DORATO.semina)) }], []); }
        let g: Entita | null = null; for (const x of m.giocatori.values()) if (!x.morto && (!g || dist(x, e) < dist(g, e))) g = x;
        // via dal più vicino, un po' a zig zag; vicino al bordo della mappa piega verso il centro
        const via = g ? Math.atan2(e.x - g.x, e.z - g.z) + Math.sin(m.ora * 1.3 + e.id) * 0.6 : e.dir, bordo = Math.max(Math.abs(e.x), Math.abs(e.z)) > m.mappa.lato / 2 - 30;
        const dir = bordo ? Math.atan2(-e.x, -e.z) : via; v.x = Math.sin(dir) * i.corsa; v.z = Math.cos(dir) * i.corsa; girati(e, dir, 10, dt); return 'corre';
      }
      case 'guida': {
        const meta = ia.meta!, chi = [...m.giocatori.values()].filter((g) => valido(g) && dist(g, e) <= SMARRITO.segue);
        if (m.ora >= ia.finoA) { m.togli(e.id, 'uscito'); return 'fermo'; }
        if (!chi.length) return 'fermo';   // si ferma e aspetta
        if (Math.hypot(meta.x - e.x, meta.z - e.z) < 1.5) {   // il tesoro: per chi l'ha seguito fin qui
          const oggetto = caricoDi(e.livello), aurei = Math.round((aureiMostro(e.livello) * SMARRITO.vale) / 4), di = chi.map((g) => g.id);
          s.oggetti.lascia(e.x, e.z, [...(oggetto ? [{ oggetto }] : []), { aurei }, { aurei }, { aurei }, { aurei }], di);
          m.manda({ t: 'annuncio', chiave: 'sorpresa.tesoro' }, { a: di }); m.togli(e.id, 'uscito'); return 'fermo';
        }
        vai(e, ia, meta.x, meta.z, SMARRITO.passo, dt); girati(e, Math.atan2(v.x, v.z), 5, dt); return 'cammina';
      }
      case 'insegue': return insegue(e, ia, i, dt, pensiero);
    }
    return 'fermo';
  }

  function insegue(e: Entita, ia: Mente, i: Indole, dt: number, pensiero: boolean): 'fermo' | 'cammina' | 'corre' {
    if (!ia.stanza && Math.hypot(e.x - e.m!.casa.x, e.z - e.m!.casa.z) > GUINZAGLIO) { aCasa(e, ia); return 'fermo'; }
    if (ia.caricaSu !== undefined) { const g = m.giocatori.get(ia.caricaSu); delete ia.caricaSu; if (valido(g, e)) { ia.bersaglio = g.id; mosse.carica(e, ia, g, 0); return 'fermo'; } }
    let g = m.giocatori.get(ia.bersaglio ?? -1);
    if (pensiero || !valido(g, e)) {
      const nuovo = scegliBersaglio(e, ia); if (!nuovo) { if (ia.stanza) { if (qualcuno(ia.stanza)) ia.vuotaDa = undefined; /* c'è ancora, ma non si vede */ else ia.vuotaDa ??= m.ora; if (ia.vuotaDa === undefined || m.ora - ia.vuotaDa < attesaDi(ia)) return 'fermo'; } aCasa(e, ia); return 'fermo'; }
      ia.vuotaDa = undefined;
      if (nuovo.id !== ia.bersaglio) { ia.bersaglio = nuovo.id; ia.turno = null; } g = nuovo;
    }
    const b = g!, d = dist(e, b), portata = i.portata + e.raggio + b.raggio, dir = Math.atan2(b.x - e.x, b.z - e.z);
    if (pensiero || ia.vede === undefined) ia.vede = strade.aperta(e, b, 0.05);
    if (!ia.strada) girati(e, dir, 9, dt);
    if (!ia.stanza && ia.chiusoDa !== undefined && !ia.vede && m.ora - ia.chiusoDa > RINUNCIA) { aCasa(e, ia); return 'fermo'; }   // chiuso dietro un muro
    // annunci: ululato d'inizio, soglie di vita
    if (i.ululato && !ia.ululato && d < 14) { ia.ululato = true; mosse.ulula(e, () => { chiama(e, b, 30); if (i.risata) mosse.spaventa(e, 6); }); return 'fermo'; }
    if (i.soglie && ia.soglia < i.soglie.length && e.vita / e.vitaMax <= i.soglie[ia.soglia]!) {
      ia.soglia++; if (i.allaSoglia === 'fuga') { ia.stato = 'fugge'; ia.finoA = m.ora + RITIRATA; ia.turno = null; return 'fermo'; }
      if (i.allaSoglia === 'cripta') { const q = ia.soglia - 1; mosse.ulula(e, () => m.s.cripta?.soglia(e, q, b), q === i.soglie.length - 1 ? 'furia' : undefined); return 'fermo'; }
      mosse.ulula(e, i.allaSoglia === 'ruggito' ? () => mosse.spaventa(e) : i.allaSoglia === 'api' ? () => mosse.api(e) : i.allaSoglia === 'furia' ? () => mosse.infuria(e) : i.allaSoglia === 'fumo' ? () => mosse.fumo(e, ia, b) : () => { for (let k = 0; k < i.chiama!.quanti; k++) { const a = (k / i.chiama!.quanti) * Math.PI * 2; crea(i.chiama!.dato, e.x + Math.sin(a) * 7, e.z + Math.cos(a) * 7, { bersaglio: b.id, livello: Math.max(1, e.livello - 4) }).m!.ia.evocato = true; } });
      return 'fermo';
    }
    // il turno: al massimo 3 per giocatore, gli altri girano attorno
    const n = turni.get(b.id) ?? 0, gittata = i.distanza ? i.distanza + 3 : 8;
    if (ia.turno === null && m.ora >= ia.prossimoAttacco && n < ATTACCANTI && d < gittata && ia.vede) { ia.turno = b.id; ia.turnoFinoA = m.ora + 4; turni.set(b.id, n + 1); }
    if (ia.turno !== null && ia.vede) {
      if (i.speciale && m.ora >= ia.prossimaSpeciale && mosse.speciale(e, ia, b, d)) { ia.prossimaSpeciale = m.ora + (i.ricaricaSpeciale! * m.caso.tra(0.85, 1.25)) / (ia.svelto ?? 1); return 'fermo'; }
      if (d <= (i.distanza ? i.distanza + 2 : portata) && Math.abs(angolo(dir - e.dir)) < 0.6) { mosse.base(e, b, i.distanza ? i.distanza + 6 : portata + 0.8); ia.prossimoAttacco = e.azioneFinoA + (i.cadenza * m.caso.tra(0.75, 1.15)) / (ia.svelto ?? 1); if (i.mordiFuggi) { ia.stato = 'fugge'; ia.finoA = e.azioneFinoA + i.mordiFuggi; ia.turno = null; } return 'fermo'; }
      if (m.ora > ia.turnoFinoA) { ia.turno = null; ia.prossimoAttacco = m.ora + 1; }
    }
    if (i.distanza) {
      if (d > i.distanza || !ia.vede) { vai(e, ia, b.x, b.z, i.corsa, dt); return 'corre'; }
      ia.strada = null;
      if (d < i.distanza * 0.55) { v.x = (-(b.x - e.x) / (d || 1)) * i.corsa * 0.7; v.z = (-(b.z - e.z) / (d || 1)) * i.corsa * 0.7; return 'corre'; }
      return 'fermo';
    }
    const anello = ANELLO + e.raggio + b.raggio;
    if (ia.turno === null && (i.gira || n >= ATTACCANTI) && d < anello + 1.5) {
      const a = Math.atan2(e.x - b.x, e.z - b.z) + ia.verso * 0.45;
      verso(e, b.x + Math.sin(a) * anello, b.z + Math.cos(a) * anello, i.corsa * GIRATA); return 'cammina';
    }
    if (d > portata * 0.85 || !ia.vede) { vai(e, ia, b.x, b.z, i.corsa, dt); return 'corre'; }
    ia.strada = null;
    return 'fermo';
  }

  /** quanto si sovrappongono due corpi lunghi: petto e groppa dell'uno contro petto e groppa dell'altro. Scrive in `urto` da che parte allontanare b */
  const urto = { x: 0, z: 0 };
  function dentro(a: Entita, la: number, ra: number, b: Entita, lb: number, rb: number): number {
    const sa = Math.sin(a.dir) * la, ca = Math.cos(a.dir) * la, sb = Math.sin(b.dir) * lb, cb = Math.cos(b.dir) * lb, min = ra + rb + ARIA, x = b.x - a.x, z = b.z - a.z, m0 = a.raggio + b.raggio + ARIA, d0 = Math.hypot(x, z);
    let piu = Math.max(0, m0 - d0); urto.x = d0 ? x / d0 : 1; urto.z = d0 ? z / d0 : 0;   // prima centro contro centro: due corpi incrociati a X si staccano da qui
    for (let i = la ? -1 : 1; i <= 1; i += 2) for (let j = lb ? -1 : 1; j <= 1; j += 2) {
      const dx = b.x + sb * j - a.x - sa * i, dz = b.z + cb * j - a.z - ca * i, d = Math.hypot(dx, dz);
      if (min - d > piu) { piu = min - d; urto.x = d ? dx / d : 1; urto.z = d ? dz / d : 0; }
    }
    return piu;
  }
  const lungo = (e: Entita) => (indole(e).lungo ?? 0) * (MOSTRI.get(e.m!.dato)!.tipo === 'capo' ? 1.4 : 1);
  /** un corpo lungo è stretto: ai due capi basta un cerchio più piccolo del raggio usato per i colpi */
  const largo = (e: Entita, l: number) => (l ? e.raggio * FIANCO : e.raggio);
  /** chi cammina gira attorno ai corpi appena caduti: la parte di v che ci andrebbe sopra diventa un passo di lato, dalla parte in cui già sta andando */
  function attornoAiCaduti(e: Entita, salme: readonly Entita[]): void {
    const vel = Math.hypot(v.x, v.z), re = largo(e, lungo(e));
    for (const c of salme) {
      const x = e.x - c.x, z = e.z - c.z, lc = lungo(c), r = lc + largo(c, lc) + re, d = Math.hypot(x, z) || 1; if (d >= r) continue;
      const nx = x / d, nz = z / d; if (v.x * nx + v.z * nz >= 0) continue;
      const lato = v.z * nx - v.x * nz, segno = Math.abs(lato) > vel * 0.05 ? Math.sign(lato) : mente(e).verso, via = Math.min(vel, (r - d) * 6), giro = Math.sqrt(vel * vel - via * via); v.x = -nz * segno * giro + nx * via; v.z = nx * segno * giro + nz * via;
    }
  }
  /** nessun corpo dentro un altro (GR4): spinte calcolate in un solo giro, ordinando per x */
  function distanze(): void {
    const l = svegli.filter((e) => !e.morto).sort((a, b) => a.x - b.x || a.id - b.id);
    for (let i = 0; i < l.length; i++) {
      const a = l[i]!, la = lungo(a), ra = largo(a, la);
      for (let j = i + 1; j < l.length; j++) {
        const b = l[j]!; if (b.x - a.x > 3.2) break; if (Math.abs(b.z - a.z) > 3.2 || indole(a).attraversa || indole(b).attraversa) continue;
        const lb = lungo(b), k = dentro(a, la, ra, b, lb, largo(b, lb)) * 0.4; if (!k) continue;
        const x = urto.x * k, z = urto.z * k; sposta(a, -x, -z); sposta(b, x, z);
      }
      // anche dal giocatore: a spostarsi è sempre il mostro, mai chi gioca. Una carica o un balzo invece passano
      if (!mente(a).corsa) for (const g of m.vicine(a.x, a.z, la + ra + 1, 'giocatore')) { const k = dentro(g, 0, g.raggio + 0.15, a, la, ra) * 0.8; if (k) sposta(a, urto.x * k, urto.z * k); }
    }
  }
  /** muove senza mai entrare in una zona sicura; se è bloccato prova a scivolare di lato */
  function sposta(e: Entita, dx: number, dz: number): boolean {
    if (e.sfida) { const p = e.sfida, cx = e.x + dx - p.x, cz = e.z + dz - p.z, d = Math.hypot(cx, cz), r = p.raggio - e.raggio; if (d > r) { dx = p.x + (cx / d) * r - e.x; dz = p.z + (cz / d) * r - e.z; } return s.combattimento.sposta(e, dx, dz); }   // l'Ombra resta nel suo cerchio
    for (const z of m.mappa.sicure) {
      const cx = e.x + dx - z.x, cz = e.z + dz - z.z, d = Math.hypot(cx, cz), r = z.raggio + e.raggio;
      if (d < r) { const k = r / (d || 1); dx = z.x + (cx || 1) * k - e.x; dz = z.z + cz * k - e.z; const l = Math.hypot(dx, dz); if (l > 0.5) { dx *= 0.5 / l; dz *= 0.5 / l; } }
    }
    return s.combattimento.sposta(e, dx, dz);
  }

  return {
    crea,
    raduna(e, raggio) {
      if (!valido(e)) return 0; let n = 0;
      for (const x of m.entita.values()) { if (x.tipo !== 'mostro' || !x.m || x.morto || x.finto !== undefined || dist(x, e) > raggio) continue; const ia = mente(x); if (ia.sorpresa || !['dorme', 'riposo', 'giro', 'sospetto'].includes(ia.stato)) continue; sfida(x, e, 1, false); n++; }
      return n;
    },
    passo(dt) {
      svegli = []; turni.clear();
      for (const e of tutti) {
        const ia = mente(e); if (ia.stato === 'dorme' && (m.passo + e.id) % CONTROLLO_SONNO) continue;   // chi dorme si guarda solo al suo turno: nella valle grande sono quasi tutti
        if (m.entita.get(e.id) !== e) { tutti.delete(e); continue; }
        if (!e.morto && (m.passo + e.id) % CONTROLLO_SONNO === 0) {
          let vicino = false;
          for (const g of m.giocatori.values()) if ((g.x - e.x) ** 2 + (g.z - e.z) ** 2 <= SONNO * SONNO) { vicino = true; break; }
          if (vicino && ia.stato === 'dorme') { ia.stato = 'riposo'; ia.finoA = m.ora + m.caso.tra(0, 4); }
          else if (ia.capo !== undefined && !capoVivo(ia) && (ia.stato === 'riposo' || ia.stato === 'giro')) { m.togli(e.id, 'uscito'); tutti.delete(e); continue; }   // il capo è caduto e lo scontro è finito
          else if (!vicino && ia.stato !== 'dorme') {
            if ((ia.evocato && !capoVivo(ia)) || ia.stato === 'scappa' || ia.stato === 'guida' || (e.m!.pietra !== undefined && !m.entita.has(e.m!.pietra))) { m.togli(e.id, 'uscito'); tutti.delete(e); continue; }
            aCasa(e, ia); ia.stato = 'dorme'; ia.corsa = null; e.x = e.m!.casa.x; e.z = e.m!.casa.z; e.vita = e.vitaMax; e.azione = 'fermo'; e.azioneFinoA = 0;
          }
        }
        if (ia.stato === 'dorme') continue;
        svegli.push(e);
        if (!e.morto && ia.bersaglio !== null && (m.passo + e.id) % 20 === 0) { const q = indole(e).aura; if (q) incoraggia(e, q); }
        // il turno si libera quando l'attacco è finito
        if (ia.turno !== null) { if (e.morto || (ia.prossimoAttacco > m.ora && e.azioneFinoA <= m.ora && !ia.corsa)) ia.turno = null; else turni.set(ia.turno, (turni.get(ia.turno) ?? 0) + 1); }
      }
      cercaStrade(); const salme = svegli.filter((e) => e.morto);
      for (const e of svegli) {
        if (e.morto) continue;
        const ia = mente(e), i = indole(e);
        if (ia.corsa && !s.combattimento.puoAgire(e)) ia.corsa = null;   // stordito a metà carica
        if (ia.corsa) { mosse.corri(e, ia, dt, sposta); continue; }
        // un colpo ricevuto ferma i piedi per un attimo, non la voglia di attaccare; élite e capi non sentono niente
        const scosso = e.azione === 'colpito' && e.azioneFinoA > m.ora, fino = e.azioneFinoA;
        if (!scosso && fino > m.ora) continue;
        if (!s.combattimento.puoAgire(e)) continue;
        e.azioneFinoA = 0;
        const azione = pensa(e, ia, i, dt);
        if (e.azioneFinoA > m.ora) continue;   // è appena partita una mossa
        if (scosso && !FORTI.has(MOSTRI.get(e.m!.dato)!.tipo)) { e.azioneFinoA = fino; continue; }
        const vel = (s.combattimento.velocita(e) / e.velocita) * (i.notte && notte(m) ? 1 + i.notte : 1);
        if (salme.length && (v.x || v.z)) attornoAiCaduti(e, salme);
        if ((v.x || v.z) && vel > 0 && !sposta(e, v.x * vel * dt, v.z * vel * dt)) { const k = ia.verso * vel * dt; if (!sposta(e, v.z * k, -v.x * k)) ia.verso = ia.verso === 1 ? -1 : 1; if (ia.stato === 'giro') ia.finoA = 0; }
        e.azione = vel > 0 ? azione : 'fermo';
      }
      distanze();
      for (const e of svegli) { const q = mente(e).stanza; if (q && !e.morto) { e.x = Math.min(q.x1 - e.raggio, Math.max(q.x0 + e.raggio, e.x)); e.z = Math.min(q.z1 - e.raggio, Math.max(q.z0 + e.raggio, e.z)); } }   // nessuna carica o spinta lo porta oltre la soglia
    },
  };
}
