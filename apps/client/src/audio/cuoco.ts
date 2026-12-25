// Cuoce i suoni fuori dal filo principale: il gioco non perde fotogrammi.
import { cuoci } from './ricette.ts';
self.onmessage = (m: MessageEvent<{ lista: [string, number][] }>) => {
  for (const [id, v] of m.data.lista) { const s = cuoci(id, v); (self as unknown as Worker).postMessage({ id, v, s }, [s.buffer]); }
  (self as unknown as Worker).postMessage({ fine: true });
};
