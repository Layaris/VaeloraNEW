// Battuti da un giocatore e poi il server cade: quello che si è perso non torna indietro e non si raddoppia (docs/11.6).
import { ANELLO, DATI } from '@vaelora/shared';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { accese, cosa, dentro, eroe, regno, respira, scritto } from './banco-prova.ts';

const C = DATI.regole.pvp.oggettoPerso, vero = C.tutti; beforeEach(() => { C.tutti = 1; }); afterEach(() => { C.tutti = vero; });
async function scena() {
  const r = regno(), z = r.zona(), g = [await r.ospite('primo'), await r.ospite('secondo')], l = [await dentro(z, 'Vince', g[0]!), await dentro(z, 'Perde', g[1]!)], a = eroe('Vince'), c = eroe('Perde'), s = accese.at(-1)!;
  for (const [i, e] of [a, c].entries()) { e.livello = e.g!.stato.livello = 30; e.x = 387; e.z = 66 + i * 2; /* Gola delle Braci: terra libera, lontano dai branchi: nel minuto di attesa nessun mostro deve metterci le mani */ e.g!.invulnerabileFinoA = 0; e.g!.stato.borsa = e.g!.stato.borsa.map(() => null); } c.regno = c.g!.stato.regno = 'umbrar'; a.g!.stato.modo = 'regno';
  const batti = async () => { c.vita = 1; s.mondo.s.combattimento.infliggi(a, c, { coeff: 5, tipo: 'normale' }); expect(c.morto).toBe(true); await respira(200); };
  return { r, z, g, l, a, c, batti };
}
test('il server cade subito dopo: chi ha perso l\'oggetto non lo ritrova, e in giro non ce ne sono due', async () => {
  const d = await scena(), o = cosa(); d.c.g!.stato.borsa[0] = o; await respira(61_000); expect(scritto(d.r).dove.get(o.uid)).toEqual(['Perde']); await d.batti(); expect(d.c.g!.stato.borsa.every((x) => !x)).toBe(true); expect(scritto(d.r).dove.get(o.uid)).toBeUndefined();
  const z2 = d.r.cade(); await dentro(z2, 'Perde', d.g[1]!); expect(eroe('Perde').g!.stato.borsa.some((x) => x?.uid === o.uid)).toBe(false);
});
test('l\'Anello spezzato resta spezzato, e quello che ha salvato è ancora nella borsa', async () => {
  const d = await scena(), o = cosa(), st = d.c.g!.stato; st.borsa[0] = o; st.indossato.anello = cosa(ANELLO); await d.batti(); const z2 = d.r.cade(); await dentro(z2, 'Perde', d.g[1]!);
  const dopo = eroe('Perde').g!.stato; expect(dopo.indossato.anello).toBeUndefined(); expect(scritto(d.r).dove.get(o.uid)).toEqual(['Perde']);
});
test('quello che si mette nel taschino è scritto subito, una volta sola', async () => {
  const d = await scena(), o = cosa(); d.c.g!.stato.borsa[0] = o; await d.l[1]!.invia({ t: 'taschino', op: 'tasca-1', azione: 'metti', da: 0 }); await respira(1500); expect(scritto(d.r).dove.get(o.uid)).toEqual(['Perde']);
  const z2 = d.r.cade(); await dentro(z2, 'Perde', d.g[1]!); expect(eroe('Perde').g!.stato.taschino![0]!.uid).toBe(o.uid);
});
