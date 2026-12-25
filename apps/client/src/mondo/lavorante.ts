// L'operaio in disparte: fa i conti di calcoli.ts senza fermare il gioco.
import { svolgi, type Lavoro } from './calcoli.ts';
const io = self as unknown as { onmessage: (e: MessageEvent<{ id: number; l: Lavoro }>) => void; postMessage(m: unknown, t: Transferable[]): void };
io.onmessage = (e) => { const r = svolgi(e.data.l), t: Transferable[] = []; for (const v of Object.values(r)) if (ArrayBuffer.isView(v)) t.push(v.buffer as ArrayBuffer); io.postMessage({ id: e.data.id, r }, t); };
