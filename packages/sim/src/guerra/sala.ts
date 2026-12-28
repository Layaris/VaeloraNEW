// LA SALA DI UNA COMPAGNIA dalla parte delle regole (docs/12.4): chi arriva, le stanze che si aprono, i manichini, la porta. Chi è della Compagnia lo dice l'archivio; qui si guarda il biglietto (visita.ts).
import { MAPPA_SALA, sala as L } from '@vaelora/mappe';
import { STANZE } from '@vaelora/shared';
import type { Entita, Mondo, SistemaGuerra } from '../nucleo.ts';
import { no, unaVolta } from '../oggetti/privato.ts';
import { entraIn, fuoriDallaVisita, visita, visitaDi } from './visita.ts';

/** un manichino non cade mai: ha tanta vita e la ritrova */ const VITA = 1e9, LIVELLO = 30, SECONDO = 20, /** secondi senza colpi: la misura è finita */ SMETTE = 3, /** più corta di così non dice niente */ MINIMA = 3;
/** quanto aiuta la forgia della Compagnia, 0-1. Fuori dalla sala zero */
export const aiutoForgia = (m: Mondo) => (m.mappa.id === MAPPA_SALA && m.mappa.png.some((p) => p.id === 'fabbro') ? (STANZE.find((s) => s.id === 'forgia')!.potenziamento ?? 0) : 0);
export function creaSala(m: Mondo): SistemaGuerra {
  let fatte: string[] = []; const manichini: { e: Entita; x: number; z: number }[] = [];
  function stanze(l: readonly string[]) {   // si costruisce soltanto: una stanza non sparisce più
    const nuove = L.STANZE_SALA.map((s) => s.id).filter((s) => l.includes(s) && !fatte.includes(s)); if (!nuove.length) return; fatte = [...fatte, ...nuove]; const o = m.mappa.ostacoli; o.length = 0; o.push(...L.ostacoliSala(fatte));
    for (const g of L.GENTE_SALA) if ((nuove as string[]).includes(g.stanza)) { m.mappa.png.push({ id: g.id, x: g.x, z: g.z, dir: g.dir }); m.aggiungi({ tipo: 'png', modello: g.id, nome: 'png.' + g.id, livello: 0, x: g.x, z: g.z, dir: g.dir }); }
    if (nuove.includes('addestramento')) for (const p of L.MANICHINI) manichini.push({ e: m.aggiungi({ tipo: 'mostro', modello: 'disertore', nome: 'compagnia.manichino', livello: LIVELLO, x: p.x, z: p.z, dir: -Math.PI / 2, raggio: 0.5, vita: VITA, vitaMax: VITA, attacco: 0, difesa: 0, velocita: 0, ostile: false }), ...p });
    m.manda({ t: 'sala', stanze: [...fatte] }, 'tutti');
  }
  const fuori = (e: Entita) => { if (m.giocatori.get(e.id) !== e) return; if (e.morto) m.s.giocatore.inPiedi(e); m.annuncia('passa', { chi: e, verso: fuoriDallaVisita(visita(e)) }); }, saluta = (e: Entita) => m.manda({ t: 'sala', stanze: [...fatte] }, { solo: e.id });
  m.quando('entrato', ({ chi }) => saluta(chi));
  // quanto danno si fa ai manichini (docs/12.4): si somma finché si colpisce, e quando si smette lo si dice a chi colpiva
  const misure = new Map<number, { danno: number; da: number; a: number }>(); m.quando('danno', ({ da, a, danno }) => { if (!da.g || !manichini.some((q) => q.e === a)) return; const q = misure.get(da.id); if (q) { q.danno += danno; q.a = m.ora; } else misure.set(da.id, { danno, da: m.ora, a: m.ora }); }); m.quando('esce', ({ chi }) => { misure.delete(chi.id); });
  const misura = () => { for (const [id, q] of misure) { if (m.ora - q.a < SMETTE) continue; misure.delete(id); const t = q.a - q.da; if (t >= MINIMA) m.manda({ t: 'annuncio', chiave: 'compagnia.misura_danno', valori: { danno: Math.round(q.danno), secondi: Math.round(t), media: Math.round(q.danno / t) } }, { solo: id }); } };
  return {
    ferma: true, sala: { stanze, caccia: (e) => { m.manda({ t: 'annuncio', chiave: 'compagnia.sala_fuori' }, { solo: e.id }); fuori(e); } }, rientra: saluta,
    arriva(s) { const r = structuredClone(s), v = visitaDi(r); if (!v) return r; stanze(v.stanze ?? ['salone']); if (r.stato.vita <= 0) r.stato.vita = 1; const k = m.giocatori.size % 7, n = m.mappa.nascita; return entraIn(r, { x: n.x + (k - 3) * 0.8, z: n.z, dir: n.dir }); },
    comando(e, c) {
      switch (c.t) {
        case 'guerra': unaVolta(m, e, c.op, () => (c.azione === 'esci' ? (m.dopo(0.05, () => fuori(e)), { ok: true }) : no('guerra.non_qui')), true); return true;
        case 'duello': case 'bancarella': case 'segnalibro': case 'sella': m.manda({ t: 'esito', op: 'op' in c && typeof c.op === 'string' ? c.op : c.t, ok: false, motivo: 'compagnia.non_in_sala' }, { solo: e.id }); return true;
        case 'usa': if (e.g!.stato.borsa[c.casella]?.id !== 'pergamena_del_ritorno') return false; m.manda({ t: 'esito', op: c.op, ok: false, motivo: 'compagnia.non_in_sala' }, { solo: e.id }); return true;
      } return false;
    },
    passo() { if (m.passo % SECONDO) return; misura(); for (const q of manichini) { const e = q.e; if (e.vita < VITA) { e.vita = VITA; } if (e.x !== q.x || e.z !== q.z) { e.x = q.x; e.z = q.z; m.spostato(e); } } },
  };
}
