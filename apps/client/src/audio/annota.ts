// Nei video a passi fissi non si suona: si annota ogni richiesta con il suo istante, e prove-b/mixa.html la rifà fuori tempo reale con il motore vero.
import type { Audio3D } from '../contratti.ts';
export type Nota = [t: number, che: string, ...dati: unknown[]];
export function annotaSuoni(): Audio3D {
  const w = globalThis as unknown as { ORA_VIDEO?: number; SUONI_VIDEO?: Nota[] }, l: Nota[] = (w.SUONI_VIDEO = []), punto = (p?: { x: number; y: number; z: number }) => p && { x: p.x, y: p.y, z: p.z };
  const su = (che: string, ...d: unknown[]) => void l.push([w.ORA_VIDEO ?? 0, che, ...d]); let luogo = '', cielo = '';
  return {
    sblocca: async () => {}, volumi: { generale: 0.8, musica: 0.75, effetti: 0.9, ambiente: 0.7 },
    evento: (e, dove) => su('evento', structuredClone(e), punto(dove)), suona: (id, dove, v) => su('suona', id, punto(dove), v), mia: (n, d, i) => su('mia', n, d, [...i]), tocca: (a, da, n, t, c, dove, vero) => su('tocca', a, da, n, t, c, punto(dove), vero), punto: (id, dove, v) => { su('punto', id, punto(dove), v); return () => {}; },
    ambiente: (id) => { if (id !== luogo) su('ambiente', (luogo = id)); }, cielo: (n, p, tuono) => { const k = n.toFixed(1) + p.toFixed(1); if (k !== cielo || tuono) { cielo = k; su('cielo', n, p, tuono); } }, aggiorna: (dt, o, lotta) => su('aggiorna', dt, o, lotta),
  };
}
