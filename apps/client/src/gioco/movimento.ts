// Movimento del proprio personaggio a passi fissi da 1/60 (docs/04.1). Salite, ostacoli e bordo sono quelli del server, con la stessa funzione: due conti diversi portavano il corpo in due posti (insieme.test.ts).
import { creaTerreno, RAGGIO_GIOCATORE, type Terreno } from '@vaelora/sim/src/combattimento/geometria.ts';
import type { MappaSim } from '@vaelora/protocol';

export const PASSO_MOTO = 1 / 60;
export const CORSA = 6.2, SCHIVATA_V = 14, SCHIVATA_T = 0.34, GRAVITA = 20, SALTO_V = 6.6;
const terreni = new WeakMap<MappaSim, Terreno>();
/** il terreno di una mappa, uno solo per tutti: eroe e famigli */ export const terrenoDi = (m: MappaSim) => { let t = terreni.get(m); if (!t) terreni.set(m, (t = creaTerreno(m))); return t; };
const qui = { tipo: 'giocatore', x: 0, z: 0 };

export interface StatoMoto { x: number; y: number; z: number; vx: number; vz: number; vy: number; dir: number; aTerra: boolean; schiva: number; schivaDir: number; /** metri al secondo fatti davvero: contro un muro o una salita è zero anche con il tasto premuto, e il corpo non corre sul posto */ fatta: number }
export interface Voglia { dx: number; dz: number; salta: boolean; moltiplicatore: number; /** forza lo sguardo */ guarda: number | null }

export const nuovoMoto = (x: number, z: number, dir: number, mappa: MappaSim): StatoMoto => ({ x, y: mappa.altezza(x, z), z, vx: 0, vz: 0, vy: 0, dir, aTerra: true, schiva: 0, schivaDir: dir, fatta: 0 });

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
  qui.x = s.x; qui.z = s.z; terrenoDi(mappa).muovi(qui, s.vx * dt, s.vz * dt, RAGGIO_GIOCATORE); const nx = qui.x, nz = qui.z;
  /* vx e vz restano quelle volute: se scendessero a quelle della strada fatta, contro una salita si piegherebbe di lato quel tanto che basta per passare, e il server no */ s.fatta = Math.hypot(nx - s.x, nz - s.z) / dt;
  s.x = nx; s.z = nz;
  const suolo = mappa.altezza(nx, nz);
  if (v.salta && s.aTerra && s.schiva <= 0) { s.vy = SALTO_V; s.aTerra = false; }
  if (s.aTerra) s.y = suolo;
  else { s.vy -= GRAVITA * dt; s.y += s.vy * dt; if (s.y <= suolo) { s.y = suolo; s.vy = 0; s.aTerra = true; } }
}
