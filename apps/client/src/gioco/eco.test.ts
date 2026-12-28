// Quanto dista il server si misura con l'eco. L'ora del gioco però va avanti al massimo di cinque centesimi a fotogramma: se il telefono si inceppa mentre l'eco è in viaggio, quell'eco sembra velocissimo.
import { expect, it } from 'vitest';
import type { Comando, Evento } from '@vaelora/protocol';
import { Partita } from './partita.ts';
import type { Regista } from './regista.ts';

/** una partita a 60 fotogrammi al secondo con la rete lunga `rete` secondi; negli istanti `inceppa` un fotogramma dura mezzo secondo */
function misura(rete: number | ((t: number) => number), inceppa: number[], secondi = 12, /** quando si combatte */ lotta = (_: number) => true, /** da quando si guarda la misura */ da = 3) {
  const posta: { quando: number; e: Evento }[] = []; let vero = 0, gioco = 0, mandati = 0, riceve = (_: Evento) => {};
  const filo = { invia: (c: Comando) => { if (c.t === 'eco') { mandati++; posta.push({ quando: vero + (typeof rete === 'number' ? rete : rete(vero)), e: { t: 'eco', ms: c.ms, ora: vero } }); } }, allaRicezione: (f: (e: Evento) => void) => { riceve = f; }, chiudi() {} };
  const regista = { attori: new Map(), evento() {}, aggiorna() {}, ora: (t: number) => t, bersaglio: null } as unknown as Regista;
  const p = new Partita(filo, regista, { x: 0, y: 0, z: 0, dir: 0 }, { arriva() {}, intervallo() {}, cade() {}, siRialza() {} });
  riceve({ t: 'benvenuto', io: 1, ora: 0, mappa: 'valle_lumeria', stato: { vita: 10 } } as unknown as Evento);
  const visti: number[] = []; while (vero < secondi) {
    const dt = inceppa.some((q) => vero <= q && q < vero + 1 / 60) ? 0.5 : 1 / 60; vero += dt; gioco += Math.min(0.05, dt);
    while (posta.length && posta[0]!.quando <= vero) riceve(posta.shift()!.e);
    if (lotta(vero)) p.combattimentoFino = gioco + 5; p.aggiorna(dt, gioco, { position: {} } as never, { dx: 0, dz: 0, salta: false, inScatto: false }, 0, { nome: '', suono: '' }); if (vero > da) visti.push(p.viaggio);
  } return { minimo: Math.min(...visti), massimo: Math.max(...visti), mandati };
}
it('con la rete regolare la misura è quella vera', () => { for (const rete of [0.03, 0.12, 0.25]) { const m = misura(rete, []); expect(m.minimo).toBeGreaterThan(rete - 0.02); expect(m.massimo).toBeLessThan(rete + 0.02); } });
it('un fotogramma inceppato con l\'eco in viaggio non fa credere che il server sia qui accanto', () => { for (let q = 4; q < 6; q += 0.05) expect(misura(0.12, [q]).minimo).toBeGreaterThan(0.1); });
it('la rete è peggiorata mentre si passeggiava: appena si combatte la misura si rifà, senza credere a quella vecchia; e chi passeggia non manda niente', () => {
  const m = misura((t) => (t < 20 ? 0.05 : 0.2), [], 66, (t) => t > 60, 61.5); expect(m.minimo).toBeGreaterThan(0.18); expect(misura(0.05, [], 60, () => false).mandati).toBeLessThan(7);
});
