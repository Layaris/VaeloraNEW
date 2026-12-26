// I suoni che stanno fermi in un posto (docs/23.3): il fuoco dei falò e della forgia, il ruscello, la riva del lago, e il Fabbro che batte e poi si riposa.
import { BRACIERI_CRIPTA, dalRuscello, ID_CRIPTA } from '@vaelora/mappe';
import type { Audio3D } from '../contratti.ts';
type P = { x: number; y: number; z: number };
/** punti lungo il ruscello, uno ogni 16 metri */
export function rive(): { x: number; z: number }[] { const r: { x: number; z: number }[] = []; for (let x = -200; x <= 200; x += 16) { let m = 99, z0 = 0; for (let z = -92; z <= -55; z += 1.5) { const d = dalRuscello(x, z); if (d < m) { m = d; z0 = z; } } if (m < 2) r.push({ x, z: z0 }); } return r; }
export class SuoniLuoghi {
  private forgia: P | null; private t = 2; private colpi = 0;
  constructor(private audio: Audio3D, mappa: { id?: string; altezza(x: number, z: number): number; png: readonly { id: string; x: number; z: number }[]; falo?: readonly { x: number; z: number }[]; acque?: readonly { x: number; z: number; ambiente?: string }[] }) {
    const su = (q: { x: number; z: number }, h = 0.6): P => ({ x: q.x, y: mappa.altezza(q.x, q.z) + h, z: q.z }), f = mappa.png.find((p) => p.id === 'fabbro'); this.forgia = f ? su(f, 1) : null;
    for (const q of mappa.falo ?? []) audio.punto?.('fuoco', su(q), 1); if (this.forgia) audio.punto?.('fuoco', this.forgia, 0.7);
    if (mappa.id === ID_CRIPTA) { for (const [x, y, z] of BRACIERI_CRIPTA) audio.punto?.('fuoco', { x, y, z }, 0.55); return; }
    for (const q of rive()) audio.punto?.('letto_acqua', su(q, 0.2), 0.8); for (const q of mappa.acque ?? []) audio.punto?.('letto_acqua', su(q, 0.2), 0.45);
  }
  /** cinque o sei martellate a tempo, poi una pausa: guarda il pezzo, lo rimette sul fuoco */
  aggiorna(dt: number) { if (!this.forgia || (this.t -= dt) > 0) return; if (this.colpi <= 0) this.colpi = 5 + Math.floor(Math.random() * 3); this.audio.suona('fabbro_martello', this.forgia, 0.5); this.t = --this.colpi > 0 ? 1.35 + Math.random() * 0.1 : 7 + Math.random() * 9; }
}
