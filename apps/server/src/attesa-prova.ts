// Solo per le prove: lascia finire promesse e crittografia vera, poi fa scorrere l'orologio finto.
import { vi } from 'vitest';
export const attesaVera = globalThis.setTimeout;
// La crittografia gira fuori dall'orologio finto: con il computer carico può metterci più di qualche millisecondo. Si contano le chiamate aperte e si aspetta che finiscano.
let cifrature = 0;
for (const nome of ['digest', 'importKey', 'sign', 'verify'] as const) {
  const vera = crypto.subtle[nome].bind(crypto.subtle) as (...a: unknown[]) => Promise<unknown>;
  crypto.subtle[nome] = ((...a: unknown[]) => { cifrature++; return vera(...a).finally(() => { cifrature--; }); }) as never;
}
export const respira = async (ms = 0): Promise<void> => {
  for (let giro = 0; giro < 2; giro++) {
    for (let calmi = 0; calmi < 6; calmi = cifrature ? 0 : calmi + 1) await new Promise((f) => setImmediate(f));
    if (!giro) await new Promise((f) => attesaVera(f, 4));
  }
  if (ms) { await vi.advanceTimersByTimeAsync(ms); await respira(); }
};
