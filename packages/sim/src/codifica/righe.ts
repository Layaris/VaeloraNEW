// Le righe delle fotografie pronte da spedire. La stessa riga (lo stesso oggetto) va a decine di giocatori: i suoi numeri interi si calcolano una volta sola.
import type { Azione, Evento, RigaFoto } from '@vaelora/protocol';
import { quantaDir8, quantaPos } from './byte.ts';

export const AZIONI: Azione[] = ['fermo', 'cammina', 'corre', 'attacca', 'abilita', 'schiva', 'colpito', 'stordito', 'a_terra', 'morto'];
const NUMERO = Object.fromEntries(AZIONI.map((a, i) => [a, i])) as Record<Azione, number>;
export interface Riga { x: number; z: number; dir: number; azione: number; vita: number }
/** che cosa c'è in una riga: posizione come differenza, posizione intera, direzione, azione, vita */
export const VICINO = 1, LONTANO = 2, DIR = 4, AZIONE = 8, VITA = 16, TUTTO = LONTANO | DIR | AZIONE | VITA;
export const maschera = (p: Riga, q: Riga) => (p.x !== q.x || p.z !== q.z ? (Math.abs(q.x - p.x) < 128 && Math.abs(q.z - p.z) < 128 ? VICINO : LONTANO) : 0) | (p.dir === q.dir ? 0 : DIR) | (p.azione === q.azione ? 0 : AZIONE) | (p.vita === q.vita ? 0 : VITA);
// Chi è vivo non arriva mai a 0: l'arrotondamento non deve far sembrare morto nessuno.
export const quantaVita = (v: number) => (v <= 0 ? 0 : Math.max(1, Math.min(1000, Math.round(v * 1000))));

// I campi nascosti hanno per nome un simbolo: non finiscono né nel JSON né nella copia che va al Web Worker.
const PRONTA = Symbol('pronta');
export const prontaDi = (r: RigaFoto): Riga => ((r as { [PRONTA]?: Riga })[PRONTA] ??= { x: quantaPos(r.x), z: quantaPos(r.z), dir: quantaDir8(r.dir), azione: NUMERO[r.azione] ?? 0, vita: quantaVita(r.vita) });

// ---- la scheda di chi appare: cambia quasi solo dov'è. Il resto del testo si prepara una volta e vale finché la scheda è quella.
export interface PezziScheda { testa: Uint8Array; coda: Uint8Array }
/** `di`: l'evento a cui sono stati dati. Chi ne fa una copia per cambiare il nome (il cartello di una bancarella per chi ha bloccato il padrone) non deve portarsi dietro il testo vecchio */ interface Nascosti { di: Evento; p: PezziScheda }
const PEZZI = Symbol('pezzi'), testo = new TextEncoder();
/** taglia il testo di un 'appare' prima di "x" e prima di "vitaMax": in mezzo restano solo quattro numeri. Dentro ai nomi le virgolette sono sempre precedute da una barra, quindi il taglio non sbaglia */
export function spezza(ev: Evento): PezziScheda | null {
  const j = JSON.stringify(ev), a = j.indexOf(',"x":'), b = j.indexOf(',"vitaMax":', a); return a > 0 && b > a ? { testa: testo.encode(j.slice(0, a)), coda: testo.encode(j.slice(b)) } : null;
}
export const conPezzi = <E extends Evento>(ev: E, p: PezziScheda | null): E => { if (p) (ev as { [PEZZI]?: Nascosti })[PEZZI] = { di: ev, p }; return ev; };
export const pezziDi = (ev: Evento) => { const n = (ev as { [PEZZI]?: Nascosti })[PEZZI]; return n && n.di === ev ? n.p : null; };
