// Piante e sassi delle terre nuove, quadrato per quadrato: ognuno nasce da solo, quindi spostare un branco non cambia il bosco accanto.
import type { natura, Cespuglio, Masso, Pianta } from './disposizione.ts';
import { CRIPTA, dalLago, dalSentiero, fuoriConca, LAGO, TUMULI, zonaDi } from './terre.ts';
import { casoDi, liscio, lungo, rumore } from './rumore.ts';

type Natura = ReturnType<typeof natura>;
const dalViale = (x: number, z: number) => Math.min(...VIALI.map(([a, b, c, d]) => { const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); return lungo(x - a - u * t, z - b - v * t); }));
const VIALI = [[-86, -322, -112, -404], [-186, -330, -112, -404]] as const;
const LATO = 32, META = 16, BORDO = 506;

const spigolo = (alt: (x: number, z: number) => number, x: number, z: number, h: number, e: number, t: number) => { const a = alt(x + e, z), b = alt(x - e, z), c = alt(x, z + e), d = alt(x, z - e); return Math.abs((a + b) / 2 - h) > t || Math.abs((c + d) / 2 - h) > t || lungo(a - b, c - d) > 1.77 * e; };
/** Vero dove il terreno fa uno spigolo o una scarpata: lì una pianta resterebbe con le radici all'aria. */
export const storto = (alt: (x: number, z: number) => number, x: number, z: number, quanto = 0.13) => { const h = alt(x, z); return spigolo(alt, x, z, h, 1.3, quanto) || spigolo(alt, x, z, h, 2.3, quanto * 2.4); };

/** @param radura quanto manca (metri) alla radura più vicina, negativo dentro
 *  @param solo soltanto alberi e massi, quelli che fermano chi cammina: gli stessi di quando nasce tutto, in un terzo del tempo */
export function naturaTerre(alt: (x: number, z: number) => number, radura: (x: number, z: number) => number, pesi: (x: number, z: number) => number[], solo = false): Natura {
  const n: Natura = { alberi: [], massi: [], canne: [], cespugli: [], fondo: [], felci: [], ciuffi: [] };
  const vicino = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) < 256; // lì ci pensa la valle vicina
  const pende = (x: number, z: number) => lungo(alt(x + 1.2, z) - alt(x - 1.2, z), alt(x, z + 1.2) - alt(x, z - 1.2)) / 2.4;
  const TIPI = ['roccia_a', 'roccia_b', 'roccia_c'] as const;
  for (let i = -META; i < META; i++) for (let j = -META; j < META; j++) {
    const x0 = i * LATO, z0 = j * LATO; if (vicino(x0 + 1, z0 + 1) && vicino(x0 + LATO - 1, z0 + LATO - 1)) continue;
    const r = casoDi(i, j, 11), posti: Pianta[] = [], M = 6, p = LATO / M;
    for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) {
      const x = x0 + (a + 0.18 + r() * 0.64) * p, z = z0 + (b + 0.18 + r() * 0.64) * p, tiro = r(), q = r(), giro = r() * 360, v: 0 | 1 = r() > 0.5 ? 1 : 0, t = r(); if (Math.max(Math.abs(x), Math.abs(z)) > BORDO) continue;
      const d = fuoriConca(x, z), macchia = rumore(x * 0.034 + 5, z * 0.034 + 2);
      if (d > 7) { // il monte: bosco di fondo, non ferma nessuno
        if (solo && !(d < 22 && t < 0.12)) continue;
        if (tiro < (d < 70 ? 0.36 : 0.16) * liscio(0.38, 0.56, macchia + 0.06) && pende(x, z) < 0.95) n.fondo.push({ x, z, v, giro, s: 0.75 + q * q * 1.5 }); else if (d < 22 && t < 0.12) n.massi.push({ m: TIPI[Math.floor(q * 3)], x, z, giro, s: 1.2 + q * 1.6 }); continue; }
      if (d > -1.5) { if (tiro < 0.3) n.massi.push({ m: TIPI[Math.floor(q * 3)], x, z, giro, s: 1.1 + t * 1.7 }); continue; } // spuntoni sulla balza
      const zona = zonaDi(x, z).id, s0 = dalSentiero(x, z), ra = radura(x, z), la = dalLago(x, z); if (s0 < 4.4 || ra < 2.5 || la < 4 || lungo(x - CRIPTA.x, z - CRIPTA.z) < 20 || TUMULI.some(([u, w, k]) => lungo(x - u, z - w) < k + 1)) continue;
      const orlo = liscio(-16, -5, d), corona = liscio(16, 5, ra), f = zona === 'cedrombra' ? 0.66 : zona === 'tumuli' || zona === 'cripta' ? 0.05 * orlo : zona === 'braci' ? 0 : zona === 'lago' ? (0.02 + 0.62 * orlo + 0.34 * liscio(0.5, 0.6, macchia)) * liscio(0.43, 0.57, rumore(x * 0.045 + 71, z * 0.045 + 3)) : 0.05 + 0.5 * liscio(0.46, 0.56, macchia) + 0.35 * orlo + 0.15 * corona;
      // il Cedro Nero si vede dall'ingresso e dal centro del bosco: un viale e una radura liberi davanti a lui
      if (zona === 'cedrombra' && (lungo(x + 112, z + 404) < 19 || dalViale(x, z) < 8.5)) continue;
      if (tiro < f && pende(x, z) < 0.7) { posti.push({ x, z, v, giro, s: zona === 'cedrombra' ? 0.55 + q ** 1.5 * (lungo(x + 112, z + 404) < 48 ? 0.7 : 1.35) : zona === 'lago' ? 0.55 + q ** 1.4 * 1.55 : 0.75 + q * 0.95 }); if (zona === 'cedrombra' && t < 0.7) { const m = 3 + Math.floor(t * 6); for (let k = 0; k < m; k++) { const g = giro + k * 71 + t * 90, a = g * Math.PI / 180, e = (0.62 + 0.62 * q) * (0.95 + ((k * 0.37 + t) % 1) * 0.75); n.felci.push({ x: x + Math.cos(a) * e, z: z + Math.sin(a) * e, giro: g, s: 0.75 + ((k * 0.61 + q) % 1) * 0.8 }); } } continue; }
      if (tiro > 1 - (0.05 + 0.32 * orlo + 0.05 * corona)) { const s = 0.35 + q * q * (orlo > 0.5 ? 2.2 : 1.3); n.massi.push({ m: s > 1.5 ? 'roccia_a' : TIPI[Math.floor(t * 3)], x, z, giro, s }); if (t < 0.6 && zona !== 'braci') n.cespugli.push({ x: x + Math.cos(giro) * (s + 0.5), z: z + Math.sin(giro) * (s + 0.5), giro, s: 0.5 + t }); }
      else if (t < (zona === 'braci' ? 0 : zona === 'cedrombra' ? 0.10 : 0.12 + 0.12 * orlo)) n.cespugli.push({ x, z, giro, s: 0.45 + q * 0.9 });
    }
    n.alberi.push(...posti);
    // erba alta e felci, più fitte e più piccole: solo dove l'erba c'è
    if (solo) continue; const c = casoDi(i, j, 23), K = 9, pk = LATO / K; for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) {
      const x = x0 + (a + c()) * pk, z = z0 + (b + c()) * pk, tiro = c(), giro = c() * 360, s = c(); if (tiro > 0.42 || fuoriConca(x, z) > -2.5) continue; const zona = zonaDi(x, z).id; if (zona === 'braci' || dalSentiero(x, z) < 3 || dalLago(x, z) < 3 || radura(x, z) < -3 || pesi(x, z)[0] < 0.5) continue;
      if (zona === 'cedrombra') { if (tiro < 0.10) n.felci.push({ x, z, giro, s: 0.6 + s * 0.8 }); } else for (let k = 0; k < 2; k++) n.ciuffi.push({ x: x + (c() - 0.5) * 2.4, z: z + (c() - 0.5) * 2.4, giro: giro + k * 140, s: 0.7 + c() * 0.8 }); }
  }
  // canne a gruppi sulla riva del lago
  const c = casoDi(1, 1, 77), canne: Cespuglio[] = []; for (const [a, quante, largo] of [[0.62, 80, 7.5], [-0.50, 95, 8.5], [2.75, 70, 7]] as const) { let r = 30; while (dalLago(LAGO.x + Math.cos(a) * r, LAGO.z + Math.sin(a) * r) < -0.4) r += 0.4; for (let k = 0; k < quante; k++) { const e = Math.sqrt(c()) * c() ** 0.4 * largo, v = c() * 6.283, x = LAGO.x + Math.cos(a) * r + Math.cos(v) * e, z = LAGO.z + Math.sin(a) * r + Math.sin(v) * e, d = dalLago(x, z); if (d > -1.9 && d < 0.7) canne.push({ x, z, giro: c() * 360, s: (0.75 + c() * 0.95) * (1.15 - 0.55 * e / largo) }); } }
  for (const [u, v, s] of [[-6.4, 3.2, 1.3], [5.2, -5.4, 1], [6.6, 3.4, 0.7], [-3, -7.4, 0.8], [11.2, 1.6, 1.5], [9.6, 5.2, 0.8], [-10.8, -4.8, 1.15], [1.8, 9.8, 1.0], [-12.4, 6.6, 0.7]]) { n.massi.push({ m: s > 1.2 ? 'roccia_c' : 'roccia_a', x: LAGO.isola.x + u, z: LAGO.isola.z + v, giro: u * 40, s }); n.cespugli.push({ x: LAGO.isola.x + u * 0.62 + 0.8, z: LAGO.isola.z + v * 0.62, giro: v * 50, s: 0.7 + s * 0.4 }); }
  n.canne = canne; if (solo) { n.alberi = n.alberi.filter((o) => !storto(alt, o.x, o.z)); n.massi = n.massi.filter((o) => !storto(alt, o.x, o.z, 0.26)); return n; } for (const k of ['alberi', 'fondo', 'cespugli', 'felci', 'ciuffi'] as const) (n[k] as Cespuglio[]) = (n[k] as Cespuglio[]).filter((o) => !storto(alt, o.x, o.z)); n.massi = n.massi.filter((o) => !storto(alt, o.x, o.z, 0.26)); const grossi = n.massi.filter((m: Masso) => m.s > 0.8); const perQ = new Map<number, Masso[]>(); for (const m of grossi) { const k = Math.floor(m.x / 8) * 4096 + Math.floor(m.z / 8), l = perQ.get(k); if (l) l.push(m); else perQ.set(k, [m]); }
  const dentro = (o: { x: number; z: number }) => { const i = Math.floor(o.x / 8), j = Math.floor(o.z / 8); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const m of perQ.get((i + a) * 4096 + j + b) ?? []) if (lungo(m.x - o.x, m.z - o.z) < m.s * 0.95) return true; return false; };
  n.cespugli = n.cespugli.filter((o) => !dentro(o) && dalSentiero(o.x, o.z) > 3.4); n.ciuffi = n.ciuffi.filter((o) => !dentro(o)); n.felci = n.felci.filter((o) => !dentro(o)); return n;
}
