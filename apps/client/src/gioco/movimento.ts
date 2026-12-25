// Movimento del proprio personaggio a passi fissi da 1/60 (docs/04.1). Funzione pura: la rete la potrà rifare identica.
import { creaVicini } from '@vaelora/mappe';
import type { MappaSim } from '@vaelora/protocol';

export const PASSO_MOTO = 1 / 60;
export const CORSA = 6.2, SCHIVATA_V = 14, SCHIVATA_T = 0.34, GRAVITA = 20, SALTO_V = 6.6;
const RAGGIO = 0.38;

export interface StatoMoto { x: number; y: number; z: number; vx: number; vz: number; vy: number; dir: number; aTerra: boolean; schiva: number; schivaDir: number }
export interface Voglia { dx: number; dz: number; salta: boolean; moltiplicatore: number; /** forza lo sguardo */ guarda: number | null }

export const nuovoMoto = (x: number, z: number, dir: number, mappa: MappaSim): StatoMoto => ({ x, y: mappa.altezza(x, z), z, vx: 0, vz: 0, vy: 0, dir, aTerra: true, schiva: 0, schivaDir: dir });

export const giraVerso = (da: number, a: number, massimo: number) => {
  let d = (a - da) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  return da + Math.max(-massimo, Math.min(massimo, d));
};

export function passoMoto(s: StatoMoto, v: Voglia, mappa: MappaSim) {
  const dt = PASSO_MOTO;
  let tx: number, tz: number, accel: number;
  if (s.schiva > 0) {
    s.schiva -= dt;
    const k = Math.min(1, 0.35 + s.schiva / SCHIVATA_T);
    s.vx = Math.sin(s.schivaDir) * SCHIVATA_V * k; s.vz = Math.cos(s.schivaDir) * SCHIVATA_V * k; s.dir = s.schivaDir;
  } else {
    const l = Math.min(1, Math.hypot(v.dx, v.dz));
    tx = v.dx * CORSA * v.moltiplicatore; tz = v.dz * CORSA * v.moltiplicatore;
    accel = l > 0.01 ? CORSA / 0.12 : CORSA / 0.10;
    if (!s.aTerra) accel *= 0.35;
    const ex = tx - s.vx, ez = tz - s.vz, e = Math.hypot(ex, ez), m = accel * dt;
    if (e <= m) { s.vx = tx; s.vz = tz; } else { s.vx += (ex / e) * m; s.vz += (ez / e) * m; }
    if (v.guarda !== null) s.dir = giraVerso(s.dir, v.guarda, 22 * dt);
    else if (l > 0.05) s.dir = giraVerso(s.dir, Math.atan2(v.dx, v.dz), 12.57 * dt);
  }
  let nx = s.x + s.vx * dt, nz = s.z + s.vz * dt;
  for (const o of creaVicini(mappa.ostacoli)(nx, nz)) {
    if (o.f === 'cerchio') {
      const dx = nx - o.x, dz = nz - o.z, r = o.r + RAGGIO, d = Math.hypot(dx, dz);
      if (d < r && d > 1e-5) { nx = o.x + (dx / d) * r; nz = o.z + (dz / d) * r; }
    } else {
      const c = Math.cos(o.giro), q = Math.sin(o.giro), dx = nx - o.x, dz = nz - o.z;
      const lx = dx * c - dz * q, lz = dx * q + dz * c, px = o.mx + RAGGIO - Math.abs(lx), pz = o.mz + RAGGIO - Math.abs(lz);
      if (px > 0 && pz > 0) {
        const fx = px < pz ? Math.sign(lx || 1) * (o.mx + RAGGIO) : lx, fz = px < pz ? lz : Math.sign(lz || 1) * (o.mz + RAGGIO);
        nx = o.x + fx * c + fz * q; nz = o.z - fx * q + fz * c;
      }
    }
  }
  const limite = mappa.lato / 2 - 26;
  nx = Math.max(-limite, Math.min(limite, nx)); nz = Math.max(-limite, Math.min(limite, nz));
  // pendii troppo ripidi (oltre 50 gradi): si scivola di lato, non si sale
  const h0 = mappa.altezza(s.x, s.z), h1 = mappa.altezza(nx, nz), passo = Math.hypot(nx - s.x, nz - s.z);
  if (s.aTerra && passo > 1e-5 && (h1 - h0) / passo > 1.25) { nx = s.x; nz = s.z; }
  s.x = nx; s.z = nz;
  const suolo = mappa.altezza(nx, nz);
  if (v.salta && s.aTerra && s.schiva <= 0) { s.vy = SALTO_V; s.aTerra = false; }
  if (s.aTerra) s.y = suolo;
  else { s.vy -= GRAVITA * dt; s.y += s.vy * dt; if (s.y <= suolo) { s.y = suolo; s.vy = 0; s.aTerra = true; } }
}
