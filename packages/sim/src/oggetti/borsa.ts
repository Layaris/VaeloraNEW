// La borsa: funzioni pure sul vettore di 180 caselle, più in coda la borsa a parte dei materiali (docs/06.3). O cambiano tutto o non cambiano niente.
import type { Oggetto } from '@vaelora/protocol';
import { CASELLE, caselleCoperte, cisiSta, nellaSacca, occupazione, PILE_SACCA, primaLibera, voceCatalogo } from '@vaelora/shared';

export type Borsa = (Oggetto | null)[];
export const borsaVuota = (caselle = CASELLE): Borsa => new Array(caselle).fill(null);
export const copia = (o: Oggetto): Oggetto => ({ ...o, ...(o.incisioni && { incisioni: o.incisioni.map((i) => ({ ...i })) }), ...(o.echi && { echi: [...o.echi] }) });

/** casella dell'oggetto che copre quella toccata, -1 se vuota */
export const origine = (b: Borsa, casella: number) => (Number.isInteger(casella) && casella >= 0 && casella < b.length ? (b[casella] ? casella : occupazione(b)[casella]) : -1);
/** due pile che possono diventare una */
export const siUnisce = (a: Oggetto, b: Oggetto) => a.id === b.id && a.livello === b.livello && a.rarita === b.rarita && !a.bloccato === !b.bloccato && a.piu === b.piu && voceCatalogo(a.id).impila > 1;

/** il primo posto della borsa a parte, -1 se è piena. Il magazzino (più corto) non ce l'ha */
const postoInSacca = (b: Borsa) => { let i = CASELLE; while (i < b.length && b[i]) i++; return i < CASELLE + PILE_SACCA ? i : -1; };
const haSacca = (b: Borsa) => b.length >= CASELLE;

/** Mette tutto l'oggetto (unendo le pile, poi in caselle libere) o niente. Non tocca `o` se torna false; se torna true `o` non va più usato. */
export function metti(b: Borsa, o: Oggetto, preferita = -1): boolean {
  const v = voceCatalogo(o.id);
  if (v.impila === 1) {
    const dove = preferita >= 0 && cisiSta(b, preferita, v.ingombro) ? preferita : primaLibera(b, v.ingombro);
    if (dove < 0) return false;
    b[dove] = o; return true;
  }
  let resta = o.quanti; const giunte: [Oggetto, number][] = [];
  for (const p of b) if (p && resta > 0 && siUnisce(p, o) && p.quanti < v.impila) { const n = Math.min(resta, v.impila - p.quanti); giunte.push([p, n]); resta -= n; }
  if (resta > 0) {                                        // una pila sola non supera mai v.impila: basta una casella
    const dove = haSacca(b) && nellaSacca(o.id) ? postoInSacca(b) : primaLibera(b, v.ingombro); if (dove < 0 || resta > v.impila) return false;
    b[dove] = { ...o, quanti: resta };
  }
  for (const [p, n] of giunte) p.quanti += n;
  return true;
}

export type EsitoSposta = 'ok' | 'vuota' | 'fuori' | 'occupata';
/** Sposta su `a` (angolo in alto a sinistra): casella libera, unione di pile uguali o scambio con un solo oggetto. */
export function sposta(b: Borsa, da: number, a: number): EsitoSposta {
  da = origine(b, da); const o = da < 0 ? null : b[da];
  if (!o) return 'vuota';
  if (a === da) return 'ok'; if (haSacca(b) && (da >= CASELLE || a >= CASELLE)) return 'fuori';   // nella borsa a parte non c'è un posto da scegliere
  const v = voceCatalogo(o.id), coperte = caselleCoperte(a, v.ingombro, Math.min(b.length, CASELLE));
  if (!coperte) return 'fuori';
  const occ = occupazione(b, [da]), sotto = [...new Set(coperte.map((k) => occ[k]).filter((k) => k >= 0))];
  if (!sotto.length) { b[da] = null; b[a] = o; return 'ok'; }
  if (sotto.length > 1) return 'occupata';
  const j = sotto[0], altro = b[j]!;
  if (siUnisce(o, altro) && altro.quanti < v.impila) {
    const n = Math.min(o.quanti, v.impila - altro.quanti);
    altro.quanti += n; o.quanti -= n; if (!o.quanti) b[da] = null;
    return 'ok';
  }
  b[da] = b[j] = null; b[a] = o;
  if (cisiSta(b, da, voceCatalogo(altro.id).ingombro)) { b[da] = altro; return 'ok'; }
  b[a] = null; b[da] = o; b[j] = altro;
  return 'occupata';
}

/** Riordina: prima unisce le pile, poi i pezzi più grandi in alto. null = non è riuscito a incastrarli (la borsa resta com'era). */
export function ordina(b: Borsa): Borsa | null {
  const area = (o: Oggetto) => { const [l, a] = voceCatalogo(o.id).ingombro; return a * 100 + l; };
  const lista = b.filter((o): o is Oggetto => !!o).map(copia).sort((x, y) => area(y) - area(x) || (x.id < y.id ? -1 : x.id > y.id ? 1 : y.piu - x.piu || (x.uid < y.uid ? -1 : 1)));
  const n = borsaVuota(Math.min(b.length, CASELLE));
  return lista.every((o) => metti(n, o)) ? n : null;
}

/** Borse salvate prima della borsa a parte: i materiali escono dalle pagine. */
export function separa(b: Borsa) { for (let i = 0; i < CASELLE && i < b.length; i++) { const o = b[i]; if (!o || !nellaSacca(o.id)) continue; b[i] = null; if (!metti(b, o)) b[i] = o; } }

/** Quanti ce ne sono (le pile col lucchetto non contano). */
export const conta = (b: Borsa, id: string, livelloMinimo = 0) => b.reduce((s, o) => s + (o && o.id === id && !o.bloccato && o.livello >= livelloMinimo ? o.quanti : 0), 0);
/** Toglie `quanti` pezzi, dal livello più basso che va bene. Da chiamare solo dopo conta(). */
export function leva(b: Borsa, id: string, quanti: number, livelloMinimo = 0) {
  const pile = b.map((o, i) => ({ o, i })).filter((x) => x.o && x.o.id === id && !x.o.bloccato && x.o.livello >= livelloMinimo).sort((x, y) => x.o!.livello - y.o!.livello || x.i - y.i);
  for (const { o, i } of pile) { const n = Math.min(quanti, o!.quanti); o!.quanti -= n; quanti -= n; if (!o!.quanti) b[i] = null; if (!quanti) return; }
}
