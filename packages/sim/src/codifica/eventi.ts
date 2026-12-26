// Dal server al client. Un pacchetto = tutti gli eventi di un giocatore in quel momento, uno dietro l'altro.
// Codificatore e decodificatore hanno memoria (ultima riga di ogni entità, elenco dei nomi già detti):
// se ne crea UNA coppia per collegamento, e si riparte da capo a ogni collegamento. WebSocket garantisce ordine e consegna.
// Lo stesso evento (lo stesso oggetto) va spesso a decine di giocatori: i suoi byte si scrivono una volta e poi si copiano.
// Per questo i nomi (mosse, effetti) hanno un numero uguale per tutti; chi non lo ha ancora sentito riceve prima la definizione.
import type { Evento, FormaPericolo, IdEntita, Oggetto, RigaFoto, SchedaEntita } from '@vaelora/protocol';
import { daDir8, daPos, Lettore, quantaDir8, quantaPos, Scrittore } from './byte.ts';
import { fotoPronta } from './foto.ts';
import { AZIONE, AZIONI, DIR, LONTANO, maschera, pezziDi, prontaDi, quantaVita, type Riga, TUTTO, VICINO, VITA } from './righe.ts';

/** Chi aggiunge un campo a un evento di questo elenco deve aggiungerlo anche qui sotto; tutti gli altri viaggiano interi in JSON. */
const T = { json: 0, foto: 1, colpo: 2, mossa: 3, pericolo: 4, sparisce: 5, correggi: 6, eco: 7, effetto: 8, nome: 9 } as const;
const COLPI = ['normale', 'abilita', 'dot', 'cura', 'mancato'] as const;
const MOTIVI = ['lontano', 'morto', 'raccolto', 'uscito'] as const;
const GRADI = ['C', 'B', 'A', 'S'] as const;           // nei bit alti: 0 = nessun grado
const FORME = ['cerchio', 'anello', 'cono', 'linea'] as const;
const C = { vicino: VICINO, lontano: LONTANO, dir: DIR, azione: AZIONE, vita: VITA } as const;
const MASSIMO_TESTO = 1 << 20;

const daScheda = (e: SchedaEntita): Riga => ({ x: quantaPos(e.x), z: quantaPos(e.z), dir: quantaDir8(e.dir), azione: 0, vita: quantaVita(e.vita / (e.vitaMax || 1)) });

// Borsa e magazzino sono quasi tutti vuoti: nel JSON viaggiano solo le caselle piene.
type Rada = { n: number; v: [number, Oggetto][] };
const strizza = (b: (Oggetto | null)[]): Rada => ({ n: b.length, v: b.flatMap((o, i) => (o ? [[i, o] as [number, Oggetto]] : [])) });
const allarga = (r: Rada) => { const b: (Oggetto | null)[] = Array(r.n).fill(null); for (const [i, o] of r.v) b[i] = o; return b; };
const conBorsa = (e: Evento, f: (b: any) => unknown): Evento => {
  if (e.t !== 'stato' && e.t !== 'benvenuto') return e;
  const { borsa, magazzino } = e.stato; if (!borsa && !magazzino) return e;
  return { ...e, stato: { ...e.stato, ...(borsa && { borsa: f(borsa) }), ...(magazzino && { magazzino: f(magazzino) }) } } as Evento;
};

/** Numeri dei nomi, uguali per tutti i collegamenti di questo programma. */
const numeri = new Map<string, number>(), testi: string[] = [];
const numeroDi = (t: string) => { let n = numeri.get(t); if (n === undefined) { numeri.set(t, (n = testi.length)); testi.push(t); } return n; };
interface Pronto { /** l'evento di cui sono i byte: una copia ({ ...evento, altro }) si porta dietro anche i campi nascosti, e non deve usarli */ di: Evento; b: Uint8Array; da: number; a: number; /** il nome che usa, -1 = nessuno */ nome: number }
/** I byte già scritti di un evento: un campo nascosto dell'evento stesso, se ne va con lui. */
const BYTE = Symbol('byte');
const banco = new Scrittore(), uscita = new Scrittore();
/** I byte degli eventi stanno uno dietro l'altro in pagine: un elenco a testa costerebbe più dei byte. La pagina se ne va con l'ultimo evento che la usa. */
const PAGINA = 1 << 16; let pagina = new Uint8Array(PAGINA), occupato = 0;
function inPagina(di: Evento, nome: number): Pronto {
  const n = banco.lungo; if (n > PAGINA / 4) return { di, b: banco.fine(), da: 0, a: n, nome };
  if (occupato + n > PAGINA) { pagina = new Uint8Array(PAGINA); occupato = 0; }
  banco.versa(pagina, occupato); occupato += n; return { di, b: pagina, da: occupato - n, a: occupato, nome };
}
/** l'evento che si sta scrivendo e il nome che usa */ let inCorso: Evento, usato = -1;
// funzioni a parte e non dentro `cuoci`: gli eventi sono migliaia al passo, e tre funzioni nuove per ognuno pesavano più dei byte
const nome = (t: string) => { usato = numeroDi(t); banco.var(usato); }, facolta = (n?: number) => banco.var(n === undefined ? 0 : n + 1), fine = () => inPagina(inCorso, usato);
/** Tutti gli eventi che non sono fotografie: gli stessi byte per chiunque. */
function cuoci(e: Exclude<Evento, { t: 'foto' }>): Pronto {
  const s = banco; s.lungo = 0; inCorso = e; usato = -1;
  switch (e.t) {
    case 'colpo': {
      s.u8(T.colpo); s.var(e.da); s.var(e.a); s.u8(COLPI.indexOf(e.tipo) | (e.critico ? 8 : 0) | (e.mossa !== undefined ? 16 : 0) | (e.spinta !== undefined ? 32 : 0) | (e.pieno !== undefined ? 64 : 0) | (e.parato ? 128 : 0));
      s.var(e.danno); s.var(Math.ceil(e.vita)); if (e.mossa !== undefined) nome(e.mossa); if (e.spinta !== undefined) s.sv(Math.round(e.spinta * 100)); if (e.pieno !== undefined) s.var(e.pieno); return fine();   // spinta negativa = attira
    }
    case 'mossa': s.u8(T.mossa); s.var(e.chi); nome(e.mossa); s.dir(e.dir); s.var(e.durata * 1000); s.var(e.impatti.length); for (const i of e.impatti) s.var(i * 1000); facolta(e.bersaglio); s.u8((e.punto ? 1 : 0) | (e.resta !== undefined ? 2 : 0) | (e.grado ? (GRADI.indexOf(e.grado) + 1) << 2 : 0)); if (e.punto) s.pos(e.punto.x, e.punto.z); if (e.resta !== undefined) s.var(e.resta * 1000); return fine();
    case 'pericolo': {
      s.u8(T.pericolo); s.var(e.id); s.var(e.chi); s.pos(e.x, e.z); s.dir(e.dir); s.var(e.durata * 1000); s.u8(FORME.indexOf(e.forma.tipo)); const f = e.forma;
      if (f.tipo === 'linea') { s.u16(f.lunghezza * 100); s.u16(f.larghezza * 100); } else { s.u16(f.raggio * 100); if (f.tipo === 'anello') s.u16(f.interno * 100); if (f.tipo === 'cono') s.u16(f.angolo * 10000); } return fine();
    }
    case 'sparisce': s.u8(T.sparisce); s.var(e.id); s.u8(MOTIVI.indexOf(e.motivo)); return fine();
    case 'correggi': s.u8(T.correggi); s.var(e.n); s.pos(e.x, e.z); return fine();
    case 'eco': s.u8(T.eco); s.var(e.ms); s.var(e.ora * 1000); return fine();
    case 'effetto': s.u8(T.effetto); s.var(e.su); nome(e.id); s.var(e.durata * 1000); s.u8((e.attivo ? 1 : 0) | (e.grado ? (GRADI.indexOf(e.grado) + 1) << 2 : 0) | (e.riuscito === undefined ? 0 : e.riuscito ? 64 : 32)); return fine();
  }
  const pezzi = e.t === 'appare' && pezziDi(e);
  if (pezzi) {                                                               // le stesse lettere di JSON.stringify, senza rifarle
    const { x, z, dir, vita } = e.e, mezzo = `,"x":${x},"z":${z},"dir":${dir},"vita":${vita}`; s.u8(T.json); s.var(pezzi.testa.length + mezzo.length + pezzi.coda.length);
    s.copia(pezzi.testa, 0, pezzi.testa.length); s.ascii(mezzo); s.copia(pezzi.coda, 0, pezzi.coda.length); return fine();
  }
  s.u8(T.json); s.str(JSON.stringify(conBorsa(e, strizza))); return fine();
}

export function creaCodificatore() {
  /** serve solo per le fotografie che non dicono che cosa si sapeva già */
  let righe = new Map<IdEntita, Riga>(); let detti: boolean[] = [];
  const s = uscita;
  function foto(e: Extract<Evento, { t: 'foto' }>) {
    const l = e.righe, n = l.length, pronta = fotoPronta(e); s.u8(T.foto); s.var(e.ora * 1000); s.var(e.n);
    const posto = s.lungo, largo = n < 128 ? 1 : 3; s.salta(largo);
    if (pronta) { s.copia(pronta.b, pronta.da, pronta.a); s.scriviIn(posto, pronta.quante, largo); return; }   // l'ha già scritta la vista
    let quante = 0, prima = 0;
    for (let i = 0; i < n; i++) {
      const r = l[i]!, q = prontaDi(r), p = righe.get(r.id); righe.set(r.id, q); const m = p ? maschera(p, q) : TUTTO; if (!m) continue;
      s.sv(r.id - prima); prima = r.id; quante++; s.riga(m, m & C.vicino ? q.x - p!.x : q.x, m & C.vicino ? q.z - p!.z : q.z, q);
    }
    s.scriviIn(posto, quante, largo);
  }
  function uno(e: Evento) {
    if (e.t === 'foto') return foto(e);
    if (e.t === 'benvenuto') righe = new Map(); else if (e.t === 'sparisce') righe.delete(e.id); else if (e.t === 'appare' && righe.size) righe.set(e.e.id, daScheda(e.e));
    let p = (e as { [BYTE]?: Pronto })[BYTE]; if (!p || p.di !== e) p = (e as { [BYTE]?: Pronto })[BYTE] = cuoci(e);
    if (p.nome >= 0 && !detti[p.nome]) { detti[p.nome] = true; s.u8(T.nome); s.var(p.nome); s.str(testi[p.nome]!); }
    s.copia(p.b, p.da, p.a);
  }
  return (eventi: Evento[]): Uint8Array<ArrayBuffer> => { s.lungo = 0; for (const e of eventi) uno(e); return s.fine(); };
}

export function creaDecodificatore() {
  let righe = new Map<IdEntita, Riga>(); const nomi = new Map<number, string>();
  function uno(l: Lettore): Evento | null {
    const nome = () => { const t = nomi.get(l.var()); if (t === undefined) throw new Error('nome mai detto'); return t; };
    const da = <X>(lista: readonly X[], i: number): X => { if (i >= lista.length) throw new Error('voce sconosciuta'); return lista[i]; };
    const tipo = l.u8();
    switch (tipo) {
      case T.nome: { const n = l.var(); nomi.set(n, l.str(256)); return null; }
      case T.foto: {
        const ora = l.var() / 1000, n = l.var(), quante = l.var(), r: RigaFoto[] = []; let id = 0;
        for (let i = 0; i < quante; i++) {
          id += l.sv(); const m = l.u8(), q = righe.get(id) ?? { x: 0, z: 0, dir: 0, azione: 0, vita: 0 };
          if (m & C.vicino) { q.x += l.i8(); q.z += l.i8(); } else if (m & C.lontano) { q.x = l.i16(); q.z = l.i16(); }
          if (m & C.dir) q.dir = l.u8(); if (m & C.azione) q.azione = l.u8(); if (m & C.vita) q.vita = l.u16();
          righe.set(id, q); r.push({ id, x: daPos(q.x), z: daPos(q.z), dir: daDir8(q.dir), azione: da(AZIONI, q.azione), vita: q.vita / 1000 });
        }
        return { t: 'foto', ora, n, righe: r };
      }
      case T.colpo: { const chi = l.var(), a = l.var(), f = l.u8(), danno = l.var(), vita = l.var(); return { t: 'colpo', da: chi, a, danno, critico: !!(f & 8), tipo: da(COLPI, f & 7), vita, ...(f & 16 && { mossa: nome() }), ...(f & 32 && { spinta: l.sv() / 100 }), ...(f & 64 && { pieno: l.var() }), ...(f & 128 && { parato: true as const }) }; }
      case T.mossa: { const chi = l.var(), mossa = nome(), dir = l.dir(), durata = l.var() / 1000, impatti: number[] = []; for (let i = l.var(); i > 0; i--) impatti.push(l.var() / 1000); const b = l.var(), f = l.u8(); return { t: 'mossa', chi, mossa, dir, durata, impatti, ...(b && { bersaglio: b - 1 }), ...(f & 1 && { punto: l.pos() }), ...(f & 2 && { resta: l.var() / 1000 }), ...(f >> 2 && { grado: da(GRADI, (f >> 2) - 1) }) }; }
      case T.pericolo: {
        const id = l.var(), chi = l.var(), p = l.pos(), dir = l.dir(), durata = l.var() / 1000, f = da(FORME, l.u8()), a = l.u16() / 100;
        const forma: FormaPericolo = f === 'linea' ? { tipo: f, lunghezza: a, larghezza: l.u16() / 100 } : f === 'anello' ? { tipo: f, raggio: a, interno: l.u16() / 100 } : f === 'cono' ? { tipo: f, raggio: a, angolo: l.u16() / 10000 } : { tipo: 'cerchio', raggio: a };
        return { t: 'pericolo', id, chi, forma, ...p, dir, durata };
      }
      case T.sparisce: { const id = l.var(); righe.delete(id); return { t: 'sparisce', id, motivo: da(MOTIVI, l.u8()) }; }
      case T.correggi: return { t: 'correggi', n: l.var(), ...l.pos() };
      case T.eco: return { t: 'eco', ms: l.var(), ora: l.var() / 1000 };
      case T.effetto: { const su = l.var(), id = nome(), durata = l.var() / 1000, f = l.u8(); return { t: 'effetto', su, id, durata, attivo: !!(f & 1), ...((f >> 2) & 7 && { grado: da(GRADI, ((f >> 2) & 7) - 1) }), ...(f >> 5 && { riuscito: f >> 5 === 2 }) }; }
      case T.json: {
        const e = conBorsa(JSON.parse(l.str(MASSIMO_TESTO)) as Evento, allarga);
        if (e.t === 'benvenuto') righe = new Map(); else if (e.t === 'appare') righe.set(e.e.id, daScheda(e.e));
        return e;
      }
      default: throw new Error('evento sconosciuto ' + tipo);
    }
  }
  /** Tutti gli eventi del pacchetto. Se il pacchetto è rovinato lancia: chi lo usa si ricollega. */
  return (b: ArrayBuffer | Uint8Array): Evento[] => { const l = new Lettore(b instanceof Uint8Array ? b : new Uint8Array(b)), r: Evento[] = []; while (!l.finito) { const e = uno(l); if (e) r.push(e); } return r; };
}
