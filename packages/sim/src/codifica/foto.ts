// Le fotografie si scrivono qui, già in byte, mentre la vista sceglie che cosa mandare. Quasi tutti quelli che guardano la stessa persona avevano una delle sue ultime righe:
// la differenza da ognuna di quelle si calcola una volta e poi si copia, da tavole di soli numeri. In mille nello stesso posto sono sessantamila righe al passo.
import type { RigaFoto } from '@vaelora/protocol';
import { maschera, prontaDi, TUTTO, VICINO, type Riga } from './righe.ts';

/** quante righe indietro si ricordano le differenze */ const INDIETRO = 8; /** e quante da quella con cui uno è apparso (che è "ferma") */ const APPARSO = 4; const FILA = INDIETRO + APPARSO;
const NIENTE = 255, SI_RIFA = 254;
/** una riga al massimo: 5 byte di numero e 9 di dati, più quelli che si scrivono in anticipo */ const RIGA = 24;
const PAGINA = 1 << 18;
export interface FotoPronta { di: object; b: Uint8Array; da: number; a: number; quante: number }
const PRONTE = Symbol('fotografia');
/** solo per la fotografia vera: una sua copia, magari con righe diverse, si scrive da capo */
export const fotoPronta = (foto: object): FotoPronta | undefined => { const p = (foto as { [PRONTE]?: FotoPronta })[PRONTE]; return p?.di === foto ? p : undefined; };

export function creaFotografo() {
  let largo = 512, di = new Int32Array(largo * FILA), lungo = new Uint8Array(largo * FILA), basso = new Int32Array(largo * FILA), alto = new Int32Array(largo * FILA);
  let pagina = new Uint8Array(PAGINA), p = 0, inizio = 0, prima = 0, quante = 0;
  const uguali = (a: RigaFoto, b: RigaFoto) => a.x === b.x && a.z === b.z && a.dir === b.dir && a.azione === b.azione && a.vita === b.vita;
  function numero(id: number) {                                              // come Scrittore.sv
    let n = id - prima; prima = id; n = n < 0 ? -n * 2 - 1 : n * 2; while (n > 127) { pagina[p++] = (n % 128) | 128; n = Math.floor(n / 128); } pagina[p++] = n;
  }
  function scrivi(m: number, a: Riga | undefined, q: Riga) {
    const b = pagina; b[p++] = m;
    if (m & VICINO) { b[p++] = q.x - a!.x; b[p++] = q.z - a!.z; } else if (m & 2) { b[p++] = q.x; b[p++] = q.x >> 8; b[p++] = q.z; b[p++] = q.z >> 8; }
    if (m & 4) b[p++] = q.dir; if (m & 8) b[p++] = q.azione; if (m & 16) { b[p++] = q.vita; b[p++] = q.vita >> 8; }
  }
  return {
    allarga(n: number) { const giri = n * FILA, i = (a: Int32Array) => { const b = new Int32Array(giri); b.set(a); return b; }, l = new Uint8Array(giri); l.set(lungo); di = i(di); basso = i(basso); alto = i(alto); lungo = l; largo = n; },
    inizia(righe: number) { if (p + righe * RIGA + RIGA > pagina.length) { pagina = new Uint8Array(Math.max(PAGINA, righe * RIGA + RIGA)); p = 0; } inizio = p; prima = 0; quante = 0; },
    /** riga di chi non si era mai visto */
    nuova(ora: RigaFoto) { numero(ora.id); quante++; scrivi(TUTTO, undefined, prontaDi(ora)); },
    /** k = posto, versione = numero di questa riga, indietro = quante righe fa era `vecchia`; se è quella con cui è apparso, -1 meno quel numero. Falso = non è cambiato niente */
    riga(k: number, versione: number, indietro: number, id: number, vecchia: RigaFoto, ora: RigaFoto): boolean {
      const h = indietro > 0 ? (indietro <= INDIETRO ? k * FILA + indietro - 1 : -1) : indietro >= -APPARSO ? k * FILA + INDIETRO - 1 - indietro : -1;
      if (h >= 0 && di[h] === versione && lungo[h] !== SI_RIFA) {
        const n = lungo[h]!; if (n === NIENTE) return false; if (!n) return true;
        const d = id - prima; if (d > 0 && d < 64) { prima = id; pagina[p++] = d * 2; } else numero(id);
        const b = pagina, u = basso[h]!, o = p; b[o] = u; b[o + 1] = u >> 8; b[o + 2] = u >> 16; b[o + 3] = u >> 24; if (n > 4) { const w = alto[h]!; b[o + 4] = w; b[o + 5] = w >> 8; b[o + 6] = w >> 16; b[o + 7] = w >> 24; }
        p = o + n; quante++; return true;
      }
      if (h >= 0) di[h] = versione; if (ora === vecchia || uguali(ora, vecchia)) { if (h >= 0) lungo[h] = NIENTE; return false; }
      const q = prontaDi(ora), a = prontaDi(vecchia), m = maschera(a, q); if (!m) { if (h >= 0) lungo[h] = 0; return true; }
      numero(id); quante++; const qui = p, b = pagina; scrivi(m, a, q); const n = p - qui; if (h < 0) return true; if (n > 8) { lungo[h] = SI_RIFA; return true; }
      let u = 0, w = 0; for (let i = 0; i < n; i++) if (i < 4) u |= b[qui + i]! << (i * 8); else w |= b[qui + i]! << (i * 8 - 32); lungo[h] = n; basso[h] = u; alto[h] = w; return true;
    },
    /** attacca i byte alla fotografia: chi codifica li copia */
    fine<E extends object>(foto: E): E { (foto as { [PRONTE]?: FotoPronta })[PRONTE] = { di: foto, b: pagina, da: inizio, a: p, quante }; return foto; },
  };
}
