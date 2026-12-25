// Chi sta vicino a chi, senza guardare tutti. Due misure di celle: quelle larghe si rifanno a fine passo e dicono chi può comparire in una ricerca;
// quelle strette seguono chi si muove anche durante il passo, così nella folla un colpo ad area guarda poche decine di corpi e non mille.
import type { FormaPericolo, TipoEntita } from '@vaelora/protocol';
import { scartoAngolo } from './combattimento/geometria.ts';
import { POSTO, type Entita } from './nucleo.ts';

const CELLA = 16, STRETTA = 4;
/** metri che un corpo può fare durante un passo prima che le celle strette lo sappiano (chi corre; gli spostamenti più lunghi li dicono da sé con `spostato`) */ const MARGINE = 1;
/** oltre questo raggio le celle strette sarebbero troppe: si usano le larghe */ const VICINO = 14;
const numero = (cx: number, cz: number) => (cx + 4096) * 8192 + cz + 4096;

/** dove sta un'entità: cella larga (com'era a fine passo) e stretta, con il posto nell'elenco: così toglierla non costa una ricerca */
export interface Posto { /** dov'era l'ultima volta: chi non si è mosso non fa rifare nessun conto */ x: number; z: number; cx: number; cz: number; k: number; i: number; sx: number; sz: number; s: number; j: number }

export function creaGriglia() {
  const larghe = new Map<number, Entita[]>(), strette = new Map<number, Entita[]>();
  /** il corpo più grosso visto finora */ let grosso = 1;
  // chi è stato trovato, da mettere in ordine di id: numeri e non oggetti, così l'ordine si fa senza chiamare una funzione a ogni confronto
  let quanti = 0, trovati: Entita[] = [], ordine = new Float64Array(256);
  const posto = (e: Entita) => e[POSTO] as Posto;

  function via(l: Entita[], i: number, stretta: boolean) { const u = l.pop()!; if (i < l.length) { l[i] = u; if (stretta) posto(u).j = i; else posto(u).i = i; } }
  function dentro(mappa: Map<number, Entita[]>, k: number, e: Entita): number { let l = mappa.get(k); if (!l) mappa.set(k, (l = [])); l.push(e); return l.length - 1; }

  function metti(e: Entita) {
    const cx = Math.floor(e.x / CELLA), cz = Math.floor(e.z / CELLA), sx = Math.floor(e.x / STRETTA), sz = Math.floor(e.z / STRETTA), k = numero(cx, cz), s = numero(sx, sz);
    if (e.raggio > grosso) grosso = e.raggio; e[POSTO] = { x: e.x, z: e.z, cx, cz, k, i: dentro(larghe, k, e), sx, sz, s, j: dentro(strette, s, e) };
  }
  /** si è mosso di parecchio adesso: chi lo cerca in questo stesso passo lo trova dov'è */
  function spostato(e: Entita) {
    const p = posto(e); if (!p) return; const sx = Math.floor(e.x / STRETTA), sz = Math.floor(e.z / STRETTA); if (sx === p.sx && sz === p.sz) return;
    via(strette.get(p.s)!, p.j, true); p.sx = sx; p.sz = sz; p.s = numero(sx, sz); p.j = dentro(strette, p.s, e);
  }
  /** a fine passo, per tutti */
  function rifai(e: Entita) {
    const p = posto(e); if (e.x === p.x && e.z === p.z) return; const cx = Math.floor(e.x / CELLA), cz = Math.floor(e.z / CELLA); spostato(e); p.x = e.x; p.z = e.z; if (cx === p.cx && cz === p.cz) return;
    via(larghe.get(p.k)!, p.i, false); p.cx = cx; p.cz = cz; p.k = numero(cx, cz); p.i = dentro(larghe, p.k, e);
  }
  function rifaiTutte(l: readonly Entita[]) { for (let i = 0; i < l.length; i++) { const e = l[i]!, p = e[POSTO] as Posto; if (e.x !== p.x || e.z !== p.z) rifai(e); } }
  function togli(e: Entita) { const p = posto(e); via(larghe.get(p.k)!, p.i, false); via(strette.get(p.s)!, p.j, true); e[POSTO] = undefined; }

  /** quelli trovati, in ordine di id */
  function raccolti(): Entita[] {
    const n = quanti; quanti = 0; if (n < 2) return n ? [trovati[0]!] : [];
    if (n > ordine.length) ordine = new Float64Array(n * 2); const o = n === ordine.length ? ordine : ordine.subarray(0, n); for (let i = 0; i < n; i++) o[i] = trovati[i]!.id * 65536 + i; o.sort();
    const r = new Array<Entita>(n); for (let i = 0; i < n; i++) r[i] = trovati[o[i]! % 65536]!; return r;
  }

  /** entità entro `raggio` dal centro, in ordine di id */
  function vicine(x: number, z: number, raggio: number, tipo?: TipoEntita, anche = false, tieni?: (e: Entita, d2: number) => boolean): Entita[] {
    const r2 = raggio * raggio, x0 = Math.floor((x - raggio) / CELLA), x1 = Math.floor((x + raggio) / CELLA), z0 = Math.floor((z - raggio) / CELLA), z1 = Math.floor((z + raggio) / CELLA); quanti = 0;
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const l = larghe.get(numero(cx, cz)); if (!l) continue;
      for (let i = 0; i < l.length; i++) {
        const e = l[i]!; if ((tipo && e.tipo !== tipo) || (!anche && e.morto)) continue;
        const dx = e.x - x, dz = e.z - z, d2 = dx * dx + dz * dz; if (d2 <= r2 && (!tieni || tieni(e, d2))) trovati[quanti++] = e;
      }
    }
    return raccolti();
  }
  /** corpi vivi che toccano il cerchio (centro entro raggio + corpo) e, se c'è, la forma messa lì e girata verso `dir`; in ordine di id. `vale(chi, corpo)` si chiede solo a loro.
      I conti della forma sono gli stessi di toccaForma, scritti qui dentro: è il giro più battuto di tutti, e chiamando una funzione diversa per ogni ricerca ogni corpo guardato creava oggetti da buttare */
  function toccati(x: number, z: number, raggio: number, chi: Entita, vale: (chi: Entita, e: Entita) => boolean, forma?: FormaPericolo, dir = 0): Entita[] {
    const largo = raggio + 4, x0 = Math.floor((x - largo) / CELLA), x1 = Math.floor((x + largo) / CELLA), z0 = Math.floor((z - largo) / CELLA), z1 = Math.floor((z + largo) / CELLA);
    const lontano = raggio > VICINO, mappa = lontano ? larghe : strette, max = raggio + Math.min(4, grosso), max2 = max * max * 1.000001, giro = max + MARGINE;
    const a0 = lontano ? x0 : Math.floor((x - giro) / STRETTA), a1 = lontano ? x1 : Math.floor((x + giro) / STRETTA), b0 = lontano ? z0 : Math.floor((z - giro) / STRETTA), b1 = lontano ? z1 : Math.floor((z + giro) / STRETTA);
    const tipo = forma ? forma.tipo : 'cerchio', cono = tipo === 'cono', linea = tipo === 'linea', anello = tipo === 'anello';
    const fuori = forma && 'raggio' in forma ? forma.raggio : 0, interno = forma?.tipo === 'anello' ? forma.interno : 0, mezzo = forma?.tipo === 'cono' ? forma.angolo / 2 : 0, lungo = forma?.tipo === 'linea' ? forma.lunghezza : 0, fianco = forma?.tipo === 'linea' ? forma.larghezza / 2 : 0;
    const sin = linea ? Math.sin(dir) : 0, cos = linea ? Math.cos(dir) : 0; let n = 0;
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) {
      const l = mappa.get(numero(a, b)); if (!l) continue;
      for (let i = 0; i < l.length; i++) {
        const e = l[i]!, dx = e.x - x, dz = e.z - z, d2 = dx * dx + dz * dz; if (d2 > max2 || e.morto) continue;
        const r = e.raggio, d = Math.sqrt(d2); if (d > raggio + r) continue;
        if (linea) { const avanti = dx * sin + dz * cos; if (!(avanti >= -r && avanti <= lungo + r && Math.abs(dx * cos - dz * sin) <= fianco + r)) continue; }
        else if (cono) { if (d > fuori + r || (d > r && !(Math.abs(scartoAngolo(Math.atan2(dx, dz), dir)) <= mezzo + Math.asin(Math.min(1, r / d))))) continue; }
        else if (forma && !(d <= fuori + r && (!anello || d >= interno - r))) continue;
        if (!lontano) { const p = e[POSTO] as Posto; if (p.cx < x0 || p.cx > x1 || p.cz < z0 || p.cz > z1) continue; }
        if (vale(chi, e)) trovati[n++] = e;
      }
    }
    quanti = n; return raccolti();
  }
  return { metti, togli, rifai, rifaiTutte, spostato, vicine, toccati };
}
