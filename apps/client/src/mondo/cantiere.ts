// Il cantiere: tiene la fila dei quadrati da preparare, il più vicino all'eroe per primo, e li dà agli operai. Così attraversando la valle non ci sono scatti.
import { PEZZO, svolgi, type Esito, type Lavoro } from './calcoli.ts';

interface Attesa { l: Lavoro; fatto: (r: never) => void; peso: number }
export interface Cantiere {
  /** Mette in fila un lavoro; `peso` in metri: più è basso, prima si fa. */
  chiedi<L extends Lavoro>(l: L, peso: number, fatto: (r: Esito<L>) => void): void;
  /** Dove sta l'eroe: riordina la fila. */
  centro(x: number, z: number): void;
  /** Si risolve quando non resta niente da fare entro `m` metri dall'eroe (senza misura: niente del tutto). */
  vuoto(m?: number): Promise<void>;
  resta(): number; libera(): void;
}

export function creaCantiere(): Cantiere {
  const fila: Attesa[] = [], corso = new Map<number, Attesa>(), operai: { w: Worker; id: number }[] = [], attesi: { m: number; f: () => void }[] = []; let n = 0, cx = 0, cz = 0, chiuso = false, timer = 0;
  const dista = (a: Attesa) => Math.max(Math.abs((a.l.tx + 0.5) * PEZZO - cx), Math.abs((a.l.tz + 0.5) * PEZZO - cz)) + a.peso, resta = (m: number) => { if (m === Infinity) return fila.length + corso.size > 0; for (const a of fila) if (dista(a) < m) return true; for (const a of corso.values()) if (dista(a) < m) return true; return false; };
  const fine = () => { for (let i = attesi.length - 1; i >= 0; i--) if (!resta(attesi[i].m)) attesi.splice(i, 1)[0].f(); };
  const prossimo = () => { let b = 0, m = Infinity; fila.forEach((a, i) => { const d = dista(a); if (d < m) { m = d; b = i; } }); return fila.splice(b, 1)[0]; };
  const muovi = () => { if (chiuso) return; for (const o of operai) if (!o.id && fila.length) { const a = prossimo(); o.id = ++n; corso.set(o.id, a); o.w.postMessage({ id: o.id, l: a.l }); }
    if (!operai.length && fila.length && !timer) timer = window.setTimeout(() => { timer = 0; const a = prossimo(); a.fatto(svolgi(a.l) as never); fine(); muovi(); }, 4); }; // senza operai si lavora qui, un quadrato alla volta
  const rinuncia = (o: { w: Worker; id: number }) => { const i = operai.indexOf(o); if (i < 0) return; operai.splice(i, 1); o.w.terminate(); const a = corso.get(o.id); if (a) { corso.delete(o.id); fila.push(a); } muovi(); };
  try { const quanti = (navigator.hardwareConcurrency ?? 2) >= 4 ? 2 : 1; for (let i = 0; i < quanti; i++) { const o = { w: new Worker(new URL('./lavorante.ts', import.meta.url), { type: 'module' }), id: 0 }; operai.push(o);
    o.w.onmessage = (e: MessageEvent<{ id: number; r: unknown }>) => { const a = corso.get(e.data.id); corso.delete(e.data.id); o.id = 0; if (a && !chiuso) a.fatto(e.data.r as never); muovi(); fine(); }; o.w.onerror = () => rinuncia(o); } } catch { /* niente operai: si lavora qui */ }
  return {
    chiedi(l, peso, fatto) { fila.push({ l, peso, fatto: fatto as (r: never) => void }); queueMicrotask(muovi); }, centro(x, z) { cx = x; cz = z; },
    vuoto: (m = Infinity) => new Promise((r) => { if (!resta(m)) r(); else attesi.push({ m, f: r }); }), resta: () => fila.length + corso.size,
    libera() { chiuso = true; for (const o of operai) o.w.terminate(); operai.length = 0; fila.length = 0; corso.clear(); clearTimeout(timer); fine(); },
  };
}
