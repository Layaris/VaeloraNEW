// LA TEMPESTA DI PIETRE (docs/05, docs/15): sabato e domenica alle 17 italiane, per trenta minuti cade una Pietra ogni venti secondi su tutta la mappa.
import { DATI, oraItaliana } from '@vaelora/shared';
import type { Mondo } from '../nucleo.ts';
import { vietato } from '../mostri/comune.ts';

const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], NOME = 'Tempesta di Pietre';
const E = DATI.eventi.settimanali.find((e) => e.nome === NOME)!, T = DATI.pietre.tipiSpeciali.find((t) => t.nome === NOME)!;
const [ora, minuto] = /(\d\d):(\d\d)/.exec(E.quando)!.slice(1).map(Number) as [number, number], OGNI = Number(/ogni (\d+) secondi/.exec(T.cosa)![1]);
const DA = ora * 3600 + minuto * 60, A = DA + E.durata * 60, QUANDO = GIORNI.flatMap((g, i) => (E.quando.includes(g) ? [i] : []));
export const inTempesta = (adesso: number): boolean => { const t = oraItaliana(adesso); return QUANDO.includes(t.settimana) && t.secondi >= DA && t.secondi < A; };

/** ogni quanti passi si guarda l'orologio */ const CONTROLLO = 20, /** lati della griglia con cui si cercano i posti dove si arriva a piedi */ N = 128, SALITA = Math.tan((50 * Math.PI) / 180), TENTATIVI = 40, /** i posti si cercano un pezzo per passo, cominciando un po' prima dell'ora: tutti insieme fermerebbero il canale per mezzo secondo */ PEZZO = 64, ANTICIPO = 60;
/** `cade`: prova a far cadere una Pietra in quel punto, falso se lì non si può (troppo vicino al villaggio o a un'altra) */
export function creaTempesta(m: Mondo, cade: (x: number, z: number) => boolean) {
  let attiva = false, prossima = 0, posti: { x: number; z: number }[] | null = null, cerca: Iterator<unknown, { x: number; z: number }[]> | null = null;
  /** i punti che si raggiungono camminando dal villaggio: una Pietra in cima a una montagna non servirebbe a nessuno */
  function* raggiungibili() {
    const { lato, altezza, nascita } = m.mappa, c = lato / N, h = new Float64Array(N * N), dentro = new Uint8Array(N * N), in_ = (v: number) => Math.min(N - 1, Math.max(0, Math.floor((v + lato / 2) / c))), x = (i: number) => (i % N + 0.5) * c - lato / 2, z = (i: number) => (Math.floor(i / N) + 0.5) * c - lato / 2;
    for (let i = 0; i < h.length; i++) { h[i] = altezza(x(i), z(i)); if (i % PEZZO === PEZZO - 1) yield; }
    const coda = [in_(nascita.z) * N + in_(nascita.x)]; dentro[coda[0]!] = 1;
    for (const i of coda) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const a = i % N + dx, b = Math.floor(i / N) + dz, j = b * N + a; if (a < 0 || b < 0 || a >= N || b >= N || dentro[j] || Math.abs(h[j]! - h[i]!) / c > SALITA) continue;
      dentro[j] = 1; coda.push(j);
    }
    return coda.map((i) => ({ x: x(i), z: z(i) }));
  }
  function una() {
    for (let k = 0; k < TENTATIVI; k++) { const q = m.caso.scegli(posti!); if (!vietato(m, q.x, q.z) && cade(q.x, q.z)) return; }
  }
  const dice = (chiave: string, a: { solo: number } | 'tutti') => m.manda({ t: 'annuncio', chiave, valori: { minuti: Math.max(1, Math.ceil((A - oraItaliana(m.adesso()).secondi) / 60)) } }, a);
  m.quando('entrato', ({ chi }) => { if (attiva) dice('tempesta.inizio', { solo: chi.id }); });
  return {
    passo() {
      if (cerca) { const f = cerca.next(); if (f.done) { posti = f.value; cerca = null; } }
      if (m.passo % CONTROLLO) return; const adesso = m.adesso(), ora = inTempesta(adesso); if (!posti && !cerca && (ora || inTempesta(adesso + ANTICIPO))) cerca = raggiungibili();
      if (ora !== attiva) { attiva = ora; if (ora) { prossima = m.ora; dice('tempesta.inizio', 'tutti'); } else { posti = null; m.manda({ t: 'annuncio', chiave: 'tempesta.fine' }, 'tutti'); } }
      if (attiva && posti && m.ora >= prossima) { if (m.ora - prossima > OGNI / 4) prossima = m.ora; prossima += OGNI; una(); }
    },
  };
}
