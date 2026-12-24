// Dal server al client. Un pacchetto = tutti gli eventi di un giocatore in quel momento, uno dietro l'altro.
// Codificatore e decodificatore hanno memoria (ultima riga di ogni entità, elenco dei nomi già detti):
// se ne crea UNA coppia per collegamento, e si riparte da capo a ogni collegamento. WebSocket garantisce ordine e consegna.
import type { Azione, Evento, FormaPericolo, IdEntita, Oggetto, RigaFoto, SchedaEntita } from '@vaelora/protocol';
import { daDir8, daPos, Lettore, quantaDir8, quantaPos, Scrittore } from './byte.ts';

/** Chi aggiunge un campo a un evento di questo elenco deve aggiungerlo anche qui sotto; tutti gli altri viaggiano interi in JSON. */
const T = { json: 0, foto: 1, colpo: 2, mossa: 3, pericolo: 4, sparisce: 5, correggi: 6, eco: 7, effetto: 8 } as const;
const AZIONI: Azione[] = ['fermo', 'cammina', 'corre', 'attacca', 'abilita', 'schiva', 'colpito', 'stordito', 'a_terra', 'morto'];
const COLPI = ['normale', 'abilita', 'dot', 'cura', 'mancato'] as const;
const MOTIVI = ['lontano', 'morto', 'raccolto', 'uscito'] as const;
const GRADI = ['C', 'B', 'A', 'S'] as const;           // nei bit alti: 0 = nessun grado
const FORME = ['cerchio', 'anello', 'cono', 'linea'] as const;
const C = { vicino: 1, lontano: 2, dir: 4, azione: 8, vita: 16 } as const;
const MASSIMO_TESTO = 1 << 20;

type Riga = { x: number; z: number; dir: number; azione: number; vita: number };
const daScheda = (e: SchedaEntita): Riga => ({ x: quantaPos(e.x), z: quantaPos(e.z), dir: quantaDir8(e.dir), azione: 0, vita: quantaVita(e.vita / (e.vitaMax || 1)) });
// Chi è vivo non arriva mai a 0: l'arrotondamento non deve far sembrare morto nessuno.
const quantaVita = (v: number) => (v <= 0 ? 0 : Math.max(1, Math.min(1000, Math.round(v * 1000))));

// Borsa e magazzino sono quasi tutti vuoti: nel JSON viaggiano solo le caselle piene.
type Rada = { n: number; v: [number, Oggetto][] };
const strizza = (b: (Oggetto | null)[]): Rada => ({ n: b.length, v: b.flatMap((o, i) => (o ? [[i, o] as [number, Oggetto]] : [])) });
const allarga = (r: Rada) => { const b: (Oggetto | null)[] = Array(r.n).fill(null); for (const [i, o] of r.v) b[i] = o; return b; };
const conBorsa = (e: Evento, f: (b: any) => unknown): Evento => {
  if (e.t !== 'stato' && e.t !== 'benvenuto') return e;
  const { borsa, magazzino } = e.stato; if (!borsa && !magazzino) return e;
  return { ...e, stato: { ...e.stato, ...(borsa && { borsa: f(borsa) }), ...(magazzino && { magazzino: f(magazzino) }) } } as Evento;
};

export function creaCodificatore() {
  let righe = new Map<IdEntita, Riga>(); const nomi = new Map<string, number>();
  let s: Scrittore;
  const nome = (t: string) => { const i = nomi.get(t); if (i !== undefined) return s.var(i + 1); nomi.set(t, nomi.size); s.var(0); s.str(t); };
  const facolta = (n?: number) => s.var(n === undefined ? 0 : n + 1);
  function foto(e: Extract<Evento, { t: 'foto' }>) {
    const pezzi: [IdEntita, number, Riga, Riga | undefined][] = [];
    for (const r of e.righe) {
      const p = righe.get(r.id), q: Riga = { x: quantaPos(r.x), z: quantaPos(r.z), dir: quantaDir8(r.dir), azione: Math.max(0, AZIONI.indexOf(r.azione)), vita: quantaVita(r.vita) };
      const dx = p ? q.x - p.x : 999, dz = p ? q.z - p.z : 999;
      const m = (dx || dz ? (Math.abs(dx) < 128 && Math.abs(dz) < 128 ? C.vicino : C.lontano) : 0) | (p?.dir === q.dir ? 0 : C.dir) | (p?.azione === q.azione ? 0 : C.azione) | (p?.vita === q.vita ? 0 : C.vita);
      if (m) { pezzi.push([r.id, m, q, p]); righe.set(r.id, q); }
    }
    s.u8(T.foto); s.var(e.ora * 1000); s.var(e.n); s.var(pezzi.length);
    let prima = 0;
    for (const [id, m, q, p] of pezzi) {
      s.sv(id - prima); prima = id; s.u8(m);
      if (m & C.vicino) { s.i8(q.x - p!.x); s.i8(q.z - p!.z); } else if (m & C.lontano) { s.i16(q.x); s.i16(q.z); }
      if (m & C.dir) s.u8(q.dir); if (m & C.azione) s.u8(q.azione); if (m & C.vita) s.u16(q.vita);
    }
  }
  function uno(e: Evento) {
    switch (e.t) {
      case 'foto': return foto(e);
      case 'colpo': {
        s.u8(T.colpo); s.var(e.da); s.var(e.a); s.u8(COLPI.indexOf(e.tipo) | (e.critico ? 8 : 0) | (e.mossa !== undefined ? 16 : 0) | (e.spinta !== undefined ? 32 : 0) | (e.pieno !== undefined ? 64 : 0));
        s.var(e.danno); s.var(Math.ceil(e.vita)); if (e.mossa !== undefined) nome(e.mossa); if (e.spinta !== undefined) s.sv(Math.round(e.spinta * 100)); if (e.pieno !== undefined) s.var(e.pieno); return;   // spinta negativa = attira
      }
      case 'mossa': s.u8(T.mossa); s.var(e.chi); nome(e.mossa); s.dir(e.dir); s.var(e.durata * 1000); s.var(e.impatti.length); for (const i of e.impatti) s.var(i * 1000); facolta(e.bersaglio); s.u8((e.punto ? 1 : 0) | (e.resta !== undefined ? 2 : 0) | (e.grado ? (GRADI.indexOf(e.grado) + 1) << 2 : 0)); if (e.punto) s.pos(e.punto.x, e.punto.z); if (e.resta !== undefined) s.var(e.resta * 1000); return;
      case 'pericolo': {
        s.u8(T.pericolo); s.var(e.id); s.var(e.chi); s.pos(e.x, e.z); s.dir(e.dir); s.var(e.durata * 1000); s.u8(FORME.indexOf(e.forma.tipo)); const f = e.forma;
        if (f.tipo === 'linea') { s.u16(f.lunghezza * 100); s.u16(f.larghezza * 100); } else { s.u16(f.raggio * 100); if (f.tipo === 'anello') s.u16(f.interno * 100); if (f.tipo === 'cono') s.u16(f.angolo * 10000); } return;
      }
      case 'sparisce': righe.delete(e.id); s.u8(T.sparisce); s.var(e.id); s.u8(MOTIVI.indexOf(e.motivo)); return;
      case 'correggi': s.u8(T.correggi); s.var(e.n); s.pos(e.x, e.z); return;
      case 'eco': s.u8(T.eco); s.var(e.ms); s.var(e.ora * 1000); return;
      case 'effetto': s.u8(T.effetto); s.var(e.su); nome(e.id); s.var(e.durata * 1000); s.u8((e.attivo ? 1 : 0) | (e.grado ? (GRADI.indexOf(e.grado) + 1) << 2 : 0)); return;
      case 'benvenuto': righe = new Map(); break;
      case 'appare': righe.set(e.e.id, daScheda(e.e)); break;
    }
    s.u8(T.json); s.str(JSON.stringify(conBorsa(e, strizza)));
  }
  return (eventi: Evento[]): Uint8Array<ArrayBuffer> => { s = new Scrittore(); for (const e of eventi) uno(e); return s.fine(); };
}

export function creaDecodificatore() {
  let righe = new Map<IdEntita, Riga>(); const nomi: string[] = [];
  function uno(l: Lettore): Evento {
    const nome = () => { const i = l.var(); if (i) { const t = nomi[i - 1]; if (t === undefined) throw new Error('nome mai detto'); return t; } const t = l.str(256); nomi.push(t); return t; };
    const da = <X>(lista: readonly X[], i: number): X => { if (i >= lista.length) throw new Error('voce sconosciuta'); return lista[i]; };
    const tipo = l.u8();
    switch (tipo) {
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
      case T.colpo: { const chi = l.var(), a = l.var(), f = l.u8(), danno = l.var(), vita = l.var(); return { t: 'colpo', da: chi, a, danno, critico: !!(f & 8), tipo: da(COLPI, f & 7), vita, ...(f & 16 && { mossa: nome() }), ...(f & 32 && { spinta: l.sv() / 100 }), ...(f & 64 && { pieno: l.var() }) }; }
      case T.mossa: { const chi = l.var(), mossa = nome(), dir = l.dir(), durata = l.var() / 1000, impatti: number[] = []; for (let i = l.var(); i > 0; i--) impatti.push(l.var() / 1000); const b = l.var(), f = l.u8(); return { t: 'mossa', chi, mossa, dir, durata, impatti, ...(b && { bersaglio: b - 1 }), ...(f & 1 && { punto: l.pos() }), ...(f & 2 && { resta: l.var() / 1000 }), ...(f >> 2 && { grado: da(GRADI, (f >> 2) - 1) }) }; }
      case T.pericolo: {
        const id = l.var(), chi = l.var(), p = l.pos(), dir = l.dir(), durata = l.var() / 1000, f = da(FORME, l.u8()), a = l.u16() / 100;
        const forma: FormaPericolo = f === 'linea' ? { tipo: f, lunghezza: a, larghezza: l.u16() / 100 } : f === 'anello' ? { tipo: f, raggio: a, interno: l.u16() / 100 } : f === 'cono' ? { tipo: f, raggio: a, angolo: l.u16() / 10000 } : { tipo: 'cerchio', raggio: a };
        return { t: 'pericolo', id, chi, forma, ...p, dir, durata };
      }
      case T.sparisce: { const id = l.var(); righe.delete(id); return { t: 'sparisce', id, motivo: da(MOTIVI, l.u8()) }; }
      case T.correggi: return { t: 'correggi', n: l.var(), ...l.pos() };
      case T.eco: return { t: 'eco', ms: l.var(), ora: l.var() / 1000 };
      case T.effetto: { const su = l.var(), id = nome(), durata = l.var() / 1000, f = l.u8(); return { t: 'effetto', su, id, durata, attivo: !!(f & 1), ...(f >> 2 && { grado: da(GRADI, (f >> 2) - 1) }) }; }
      case T.json: {
        const e = conBorsa(JSON.parse(l.str(MASSIMO_TESTO)) as Evento, allarga);
        if (e.t === 'benvenuto') righe = new Map(); else if (e.t === 'appare') righe.set(e.e.id, daScheda(e.e));
        return e;
      }
      default: throw new Error('evento sconosciuto ' + tipo);
    }
  }
  /** Tutti gli eventi del pacchetto. Se il pacchetto è rovinato lancia: chi lo usa si ricollega. */
  return (b: ArrayBuffer | Uint8Array): Evento[] => { const l = new Lettore(b instanceof Uint8Array ? b : new Uint8Array(b)), r: Evento[] = []; while (!l.finito) r.push(uno(l)); return r; };
}
