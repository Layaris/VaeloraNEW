/**
 * Il peso di chi si muove. Il gioco sposta il personaggio come gli serve: parte e si ferma anche in un fotogramma, perché i conti devono essere giusti.
 * Disegnato così com'è, il corpo dà uno strappo. Qui la velocità che si vede non salta mai: quando quella vera cambia di colpo, il corpo continua un attimo con la sua
 * e raggiunge il posto giusto in un paio di decimi. A velocità costante lo scarto è zero: nessun ritardo mentre si corre (Daniele, 27/12: "a scatti").
 */
export class Peso {
  x = 0; z = 0; private ox = 0; private oz = 0; private wx = 0; private wz = 0; private px = NaN; private pz = NaN; private vx = 0; private vz = 0;
  /** rapido: quanto in fretta si recupera, al secondo. salto: oltre questi metri in un fotogramma è un trasporto, non una corsa */
  constructor(private rapido = 15, private salto = 1.2) {}
  passa(x: number, z: number, dt: number) {
    const dx = x - this.px, dz = z - this.pz; if (dt <= 0) { if (Number.isNaN(this.px)) this.ferma(x, z); this.x = x + this.ox; this.z = z + this.oz; return this; }
    if (!(Math.hypot(dx, dz) < Math.max(this.salto, 40 * dt))) return this.ferma(x, z);
    const vx = dx / dt, vz = dz / dt; this.wx += this.vx - vx; this.wz += this.vz - vz; this.vx = vx; this.vz = vz; this.px = x; this.pz = z;
    const l = this.rapido, e = Math.exp(-l * dt), ax = (this.wx + this.ox * l) * dt, az = (this.wz + this.oz * l) * dt;
    this.wx = (this.wx - ax * l) * e; this.wz = (this.wz - az * l) * e; this.ox = (this.ox + ax) * e; this.oz = (this.oz + az) * e; this.x = x + this.ox; this.z = z + this.oz; return this;
  }
  /** da fermo in un posto nuovo: niente strada disegnata fra i due */
  ferma(x: number, z: number) { this.px = this.x = x; this.pz = this.z = z; this.ox = this.oz = this.wx = this.wz = this.vx = this.vz = 0; return this; }
}
