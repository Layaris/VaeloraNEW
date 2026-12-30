// Dove l'erba è calpestata: sotto i mostri vicini, chi è caduto e il bottino. Così il cerchio del bersaglio, i piedi e i fagotti si leggono, e il prato racconta dove si è combattuto.
import { Vector4 } from 'three';

export const POSTI = 8, RAGGIO = 15;
/** x, z, raggio, quanto (0..1). Lo leggono i programmi dell'erba. */
export const uPesta = { value: Array.from({ length: POSTI }, () => new Vector4()) };
interface Chi { scheda: { id: number; tipo: string }; x: number; z: number; fx?: number; fz?: number; corpo?: { altezza?: number } | null }
const chi: (number | null)[] = Array(POSTI).fill(null);

/** L'erba si piega in un quarto di secondo e si rialza in due. */
export function calpesta(dt: number, attori: Iterable<Chi>, x: number, z: number) {
  const vicini: { a: Chi; d: number; r: number }[] = [];
  for (const a of attori) { const t = a.scheda.tipo; if (t !== 'mostro' && t !== 'bottino') continue; const d = Math.hypot((a.fx ?? a.x) - x, (a.fz ?? a.z) - z); if (d < RAGGIO) vicini.push({ a, d, r: t === 'bottino' ? 0.75 : Math.min(3, 1.25 + 0.45 * (a.corpo?.altezza ?? 1)) }); }
  vicini.sort((p, q) => p.d - q.d); vicini.length = Math.min(vicini.length, POSTI); const v = uPesta.value;
  for (let i = 0; i < POSTI; i++) { const c = vicini.find((q) => q.a.scheda.id === chi[i]); if (c) { v[i].set(c.a.fx ?? c.a.x, c.a.fz ?? c.a.z, c.r, Math.min(1, v[i].w + dt * 4)); vicini.splice(vicini.indexOf(c), 1); } else if ((v[i].w = Math.max(0, v[i].w - dt * 0.5)) === 0) chi[i] = null; }
  // chi arriva prende un posto vuoto, o quello dell'erba che si sta già rialzando
  for (const c of vicini) { let i = chi.indexOf(null); if (i < 0) { let k = 2; for (let j = 0; j < POSTI; j++) if (v[j].w < k && v[j].w < 0.999) { k = v[j].w; i = j; } } if (i < 0) break; chi[i] = c.a.scheda.id; v[i].set(c.a.fx ?? c.a.x, c.a.fz ?? c.a.z, c.r, Math.min(1, dt * 4)); }
}
