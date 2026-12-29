// Quello che non serve per entrare: si mette in fila qui e parte quando il gioco è già in mano a chi gioca, una cosa per volta (docs/36-fluidita.md).
type Lavoro = () => Promise<unknown>;
const fila: Lavoro[] = []; let aperta = false, giro: Promise<void> | null = null;

async function scorri() { await null; // prima si segna il giro in corso, poi si lavora: con la fila vuota altrimenti restava segnato per sempre
  while (fila.length) { try { await fila.shift()!(); } catch (e) { console.error('dopo', e); } await new Promise((r) => setTimeout(r, 50)); } giro = null; }
/** Mette un lavoro in fila; se si sta già giocando comincia appena tocca a lui. `presto`: passa davanti (la gente che manca viene prima delle immagini più nitide). */
export function dopo(f: Lavoro, presto = false) { if (presto) fila.unshift(f); else fila.push(f); if (aperta) giro ??= scorri(); }
/** Toglie dalla fila un lavoro che per ora non serve; vero se c'era ancora. */
export function rinvia(f: Lavoro): boolean { const i = fila.indexOf(f); if (i >= 0) fila.splice(i, 1); return i >= 0; }
/** Si è entrati: la fila parte. Si risolve quando è finita (gli scatti la aspettano, chi gioca no). */
export function apriFila(): Promise<void> { aperta = true; return (giro ??= scorri()); }
/** Se si sta già giocando parte subito, senza coda; se si sta ancora entrando aspetta, davanti a tutti. Per le cose del mondo intorno: a volte arrivavano prima della fine dell'ingresso e lo appesantivano. */
export function appenaDentro(f: Lavoro) { if (aperta) void f(); else dopo(f, true); }
