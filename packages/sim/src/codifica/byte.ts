// Scrittura e lettura di byte. Il lettore non si fida di nessuno: fuori misura = errore, che chi lo usa trasforma in "messaggio scartato".
const testo = new TextEncoder(), daTesto = new TextDecoder('utf-8', { fatal: true });

export const PASSO_POS = 0.025;            // 2,5 cm in 16 bit: mappe fino a 1.638 m di lato (docs/21.5)
const GIRO = Math.PI * 2;
export const quantaPos = (v: number) => Math.max(-32768, Math.min(32767, Math.round(v / PASSO_POS)));
export const quantaDir8 = (d: number) => Math.round((((d % GIRO) + GIRO) % GIRO) / GIRO * 256) & 255;
/** da -PI a PI, come atan2 */
const inGiro = (a: number) => (a > Math.PI ? a - GIRO : a);
export const daDir8 = (b: number) => inGiro(b / 256 * GIRO);
export const daPos = (q: number) => Math.round(q * PASSO_POS * 1000) / 1000;

export class Scrittore {
  private b = new Uint8Array(512); private v = new DataView(this.b.buffer); lungo = 0;
  private spazio(n: number) {
    if (this.lungo + n <= this.b.length) return;
    const c = new Uint8Array(Math.max(this.b.length * 2, this.lungo + n)); c.set(this.b.subarray(0, this.lungo)); this.b = c; this.v = new DataView(c.buffer);
  }
  u8(n: number) { this.spazio(1); this.b[this.lungo++] = n; }
  i8(n: number) { this.u8(n & 255); }
  u16(n: number) { this.spazio(2); this.v.setUint16(this.lungo, Math.max(0, Math.min(65535, Math.round(n))), true); this.lungo += 2; }
  i16(n: number) { this.spazio(2); this.v.setInt16(this.lungo, n, true); this.lungo += 2; }
  /** intero da 0 a 2^53, in 1-8 byte */
  var(n: number) { n = Math.max(0, Math.round(n)) || 0; this.spazio(8); while (n > 127) { this.b[this.lungo++] = (n % 128) | 128; n = Math.floor(n / 128); } this.b[this.lungo++] = n; }
  /** intero con segno */
  sv(n: number) { this.var(n < 0 ? -n * 2 - 1 : n * 2); }
  pos(x: number, z: number) { this.i16(quantaPos(x)); this.i16(quantaPos(z)); }
  dir(d: number) { this.u16(Math.round((((d % GIRO) + GIRO) % GIRO) / GIRO * 65536) % 65536); }
  str(s: string) { const t = testo.encode(s); this.var(t.length); this.spazio(t.length); this.b.set(t, this.lungo); this.lungo += t.length; }
  fine(): Uint8Array<ArrayBuffer> { return this.b.slice(0, this.lungo); }
}
export class Lettore {
  p = 0; private b: Uint8Array; private v: DataView;
  constructor(b: Uint8Array) { this.b = b; this.v = new DataView(b.buffer, b.byteOffset, b.byteLength); }
  get finito() { return this.p >= this.b.length; }
  private avanti(n: number) { if (n > this.b.length - this.p) throw new Error('messaggio troncato'); const p = this.p; this.p += n; return p; }
  u8() { return this.b[this.avanti(1)]; }
  i8() { return this.v.getInt8(this.avanti(1)); }
  u16() { return this.v.getUint16(this.avanti(2), true); }
  i16() { return this.v.getInt16(this.avanti(2), true); }
  var() { let n = 0, m = 1; for (let i = 0; i < 8; i++) { const b = this.u8(); n += (b & 127) * m; if (b < 128) { if (n > Number.MAX_SAFE_INTEGER) break; return n; } m *= 128; } throw new Error('numero troppo lungo'); }
  sv() { const n = this.var(); return n % 2 ? -(n + 1) / 2 : n / 2; }
  pos() { return { x: daPos(this.i16()), z: daPos(this.i16()) }; }
  dir() { return inGiro(this.u16() / 65536 * GIRO); }
  str(massimo: number) { const n = this.var(); if (n > massimo) throw new Error('testo troppo lungo'); const p = this.avanti(n); return daTesto.decode(this.b.subarray(p, p + n)); }
}
