// Forme dei colpi, ostacoli, bordo e pendii. Convenzioni: dir = atan2(x, z); il "giro" dei rettangoli è la rotation.y di Three.js.
import type { FormaPericolo, MappaSim, Ostacolo } from '@vaelora/protocol';

/** Oltre 50 gradi non si sale. */
export const PENDENZA_MASSIMA = Math.tan((50 * Math.PI) / 180);
/** Passo massimo di un controllo: più corto del raggio di chi si muove, così non si attraversano muri sottili. */
const TRATTO = 0.35;
/** Si misura la salita su questo tratto (metri): un gradino basso non ferma. */
const SONDA = 0.5;
const MARGINE_BORDO = 1;
/** Chi gioca si ferma prima dell'orlo, dove cominciano le montagne: lo stesso posto sul suo schermo e sul server. Le mappe piccole hanno i loro muri. */
const MARGINE_GIOCATORE = 26, MAPPA_PICCOLA = 90;
/** raggio del corpo di chi gioca, come lo crea la simulazione */
export const RAGGIO_GIOCATORE = 0.45;
const CELLA = 8;
/** Dove il terreno è dolce non serve misurare la salita a ogni passo: quadrati di questo lato, guardati una volta sola ogni SONDA metri. Dolce = meno di questa quota della pendenza massima, così resta margine per quello che c'è tra una misura e l'altra. */
const PIANO = 4, DOLCE = 0.55;

/** Lo stesso numero di Math.hypot, cifra per cifra, tre volte più in fretta (e uguale su ogni macchina, cosa che Math.hypot non promette) */
export function lungo2(x: number, z: number): number { x = Math.abs(x); z = Math.abs(z); const m = x > z ? x : z; if (!(m > 0) || m === Infinity) return x + z; x /= m; z /= m; return Math.sqrt(x * x + z * z) * m; }
export const TAU = Math.PI * 2;
/** Differenza tra due direzioni, -PI..PI */
export const scartoAngolo = (a: number, b: number): number => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; };
export const versoDa = (da: { x: number; z: number }, a: { x: number; z: number }): number => Math.atan2(a.x - da.x, a.z - da.z);
export const distanza = (a: { x: number; z: number }, b: { x: number; z: number }): number => { const x = a.x - b.x, z = a.z - b.z; return Math.sqrt(x * x + z * z); };   // Math.hypot costa dieci volte tanto

/** Vero se il corpo (cerchio) tocca la forma messa in x, z e girata verso dir. Gli angoli sono in radianti e interi (90° = PI/2). */
export function toccaForma(f: FormaPericolo, x: number, z: number, dir: number, c: { x: number; z: number; raggio: number }): boolean {
  const dx = c.x - x, dz = c.z - z, d = Math.sqrt(dx * dx + dz * dz);
  if (f.tipo === 'cerchio') return d <= f.raggio + c.raggio;
  if (f.tipo === 'anello') return d <= f.raggio + c.raggio && d >= f.interno - c.raggio;
  if (f.tipo === 'cono') {
    if (d > f.raggio + c.raggio) return false;
    if (d <= c.raggio) return true;
    return Math.abs(scartoAngolo(Math.atan2(dx, dz), dir)) <= f.angolo / 2 + Math.asin(Math.min(1, c.raggio / d));
  }
  const avanti = dx * Math.sin(dir) + dz * Math.cos(dir), lato = dx * Math.cos(dir) - dz * Math.sin(dir);
  return avanti >= -c.raggio && avanti <= f.lunghezza + c.raggio && Math.abs(lato) <= f.larghezza / 2 + c.raggio;
}

export function creaTerreno(mappa: MappaSim) {
  let griglia = new Map<number, Ostacolo[]>(), contati = -1;
  const chiave = (cx: number, cz: number) => (cx + 4096) * 8192 + cz + 4096;
  function prepara() {
    contati = mappa.ostacoli.length; griglia = new Map();
    for (const o of mappa.ostacoli) {
      const r = (o.f === 'cerchio' ? o.r : lungo2(o.mx, o.mz)) + 2;
      for (let cx = Math.floor((o.x - r) / CELLA); cx <= Math.floor((o.x + r) / CELLA); cx++) for (let cz = Math.floor((o.z - r) / CELLA); cz <= Math.floor((o.z + r) / CELLA); cz++) {
        const k = chiave(cx, cz), l = griglia.get(k); if (l) l.push(o); else griglia.set(k, [o]);
      }
    }
  }
  /** Spinge il punto fuori dagli ostacoli e dentro la mappa. Modifica p. */
  function libera(p: { x: number; z: number }, raggio: number): boolean {
    if (contati !== mappa.ostacoli.length) prepara();
    let toccato = false;
    for (let giro = 0; giro < 3; giro++) {
      let mosso = false;
      for (const o of griglia.get(chiave(Math.floor(p.x / CELLA), Math.floor(p.z / CELLA))) ?? []) {
        const dx = p.x - o.x, dz = p.z - o.z;
        if (o.f === 'cerchio') {
          const d = lungo2(dx, dz), r = o.r + raggio;
          if (d >= r - 1e-9) continue;
          if (d < 1e-6) p.z = o.z + r; else { p.x = o.x + (dx / d) * r; p.z = o.z + (dz / d) * r; }
        } else {
          const c = Math.cos(o.giro), s = Math.sin(o.giro);
          let lx = dx * c - dz * s, lz = dx * s + dz * c;
          const px = Math.min(o.mx, Math.max(-o.mx, lx)), pz = Math.min(o.mz, Math.max(-o.mz, lz)), ex = lx - px, ez = lz - pz, d = lungo2(ex, ez);
          if (d >= raggio - 1e-9) continue;
          if (d > 1e-6) { lx = px + (ex / d) * raggio; lz = pz + (ez / d) * raggio; }
          else if (o.mx - Math.abs(lx) < o.mz - Math.abs(lz)) lx = (lx < 0 ? -1 : 1) * (o.mx + raggio);
          else lz = (lz < 0 ? -1 : 1) * (o.mz + raggio);
          p.x = o.x + lx * c + lz * s; p.z = o.z - lx * s + lz * c;
        }
        mosso = toccato = true;
      }
      if (!mosso) break;
    }
    const m = mappa.lato / 2 - ((p as { tipo?: string }).tipo === 'giocatore' && mappa.lato > MAPPA_PICCOLA ? MARGINE_GIOCATORE : MARGINE_BORDO + raggio);
    p.x = Math.min(m, Math.max(-m, p.x)); p.z = Math.min(m, Math.max(-m, p.z));
    return !toccato;
  }
  // 0 = da guardare, 1 = dolce, 2 = da misurare ogni volta
  const lato = Math.ceil(mappa.lato / PIANO) + 4, mezzo = lato / 2 | 0, dolci = new Uint8Array(lato * lato);
  function guarda(cx: number, cz: number): number {
    const n = PIANO / SONDA + 3, x0 = cx * PIANO - SONDA, z0 = cz * PIANO - SONDA, max = PENDENZA_MASSIMA * DOLCE * SONDA, h = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) h[i * n + j] = mappa.altezza(x0 + i * SONDA, z0 + j * SONDA);
    let gx = 0, gz = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = h[i * n + j]!; if (i) gx = Math.max(gx, Math.abs(q - h[(i - 1) * n + j]!)); if (j) gz = Math.max(gz, Math.abs(q - h[i * n + j - 1]!)); }
    return gx * gx + gz * gz <= max * max ? 1 : 2;
  }
  function dolce(x: number, z: number): boolean {
    const cx = Math.floor(x / PIANO), cz = Math.floor(z / PIANO), i = cx + mezzo, j = cz + mezzo; if (!(i >= 0 && j >= 0 && i < lato && j < lato)) return false;
    return (dolci[i * lato + j] ||= guarda(cx, cz)) === 1;
  }
  const ripido = (x: number, z: number, ux: number, uz: number) => !dolce(x, z) && (mappa.altezza(x + ux * SONDA, z + uz * SONDA) - mappa.altezza(x, z)) / SONDA > PENDENZA_MASSIMA;

  /** Muove p di dx, dz scivolando lungo ostacoli e pareti. Falso se è rimasto quasi fermo. */
  function muovi(p: { x: number; z: number }, dx: number, dz: number, raggio: number): boolean {
    const lungo = lungo2(dx, dz); if (lungo < 1e-9) return true;
    const x0 = p.x, z0 = p.z, n = Math.ceil(lungo / TRATTO);
    for (let i = 0; i < n; i++) {
      let sx = dx / n, sz = dz / n; const l = lungo2(sx, sz);
      if (ripido(p.x, p.z, sx / l, sz / l)) {                        // parete: resta solo il movimento di traverso
        const gx = mappa.altezza(p.x + SONDA, p.z) - mappa.altezza(p.x - SONDA, p.z), gz = mappa.altezza(p.x, p.z + SONDA) - mappa.altezza(p.x, p.z - SONDA), g = lungo2(gx, gz) || 1;
        const su = (sx * gx + sz * gz) / g; sx -= (gx / g) * su; sz -= (gz / g) * su;
        const l2 = lungo2(sx, sz); if (l2 < 1e-4 || ripido(p.x, p.z, sx / l2, sz / l2)) break;
      }
      p.x += sx; p.z += sz; libera(p, raggio);
    }
    return lungo2(p.x - x0, p.z - z0) > lungo * 0.1;
  }
  return { muovi, libera, dolce };
}
export type Terreno = ReturnType<typeof creaTerreno>;
