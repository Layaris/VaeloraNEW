// Lavoratore in disparte: dipinge il suolo della carta senza rubare tempo al gioco. Riceve { id, n }, risponde con i pixel.
import { suolo } from './carta-suolo.ts';
const posta = self as unknown as { onmessage: ((e: MessageEvent<{ id: string; n: number }>) => void) | null; postMessage(m: unknown, trasferiti: Transferable[]): void };
posta.onmessage = ({ data: { id, n } }) => { const dati = new Uint8ClampedArray(n * n * 4), riga = suolo(id, n); for (let y = 0; y < n; y++) riga(y, dati, y * n * 4); posta.postMessage({ n, dati }, [dati.buffer]); };
