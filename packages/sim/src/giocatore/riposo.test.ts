import { expect, test } from 'vitest';
import type { Evento } from '@vaelora/protocol';
import { mappaPiatta } from '../combattimento/banco.ts';
import type { Salvataggio } from '../nucleo.ts';
import { creaSimulazione } from '../simulazione.ts';

const ENTRA = { t: 'entra', nome: 'Prova', classe: 'guerriero', corpo: 'm', regno: 'solenne' } as const, ORA = 3600;
const mondo = (inizio: number) => creaSimulazione({ mappa: mappaPiatta({ sicure: [{ x: 0, z: 0, raggio: 10 }] }), seme: 1, inizio });
const DETTAGLIO = { base: 40, bonusGruppo: 0, affiatamento: 0, catena: 0 };
function uscito(x: number): Salvataggio { const sim = mondo(1000), id = sim.entra(ENTRA), e = sim.mondo.giocatori.get(id)!; e.x = x; return JSON.parse(JSON.stringify(sim.esci(id)!)); }
function rientra(s: Salvataggio, ore: number) { const sim = mondo(1000 + ore * ORA), id = sim.entra(ENTRA, s), e = sim.mondo.giocatori.get(id)!; sim.ritira(id); return { sim, e, st: e.g!.stato }; }

test('riposo: +5% di livello ogni 8 ore se si esce in un villaggio, fino al 30%', () => {
  expect(rientra(uscito(0), 8).st.riposo).toBeCloseTo(0.05, 3); expect(rientra(uscito(0), 24 * 30).st.riposo).toBe(0.3); expect(rientra(uscito(50), 48).st.riposo ?? 0).toBe(0);
  const { sim, e } = rientra(uscito(0), 8), s = JSON.parse(JSON.stringify(sim.esci(e.id)!)); const sim2 = mondo(1000 + 16 * ORA), id = sim2.entra(ENTRA, s); expect(sim2.mondo.giocatori.get(id)!.g!.stato.riposo).toBeCloseTo(0.1, 3);       // la scorta si somma
});
test('riposo: i mostri danno il 50% in più finché dura la scorta, le missioni no', () => {
  const { sim, e, st } = rientra(uscito(0), 24 * 30), G = sim.mondo.s.giocatore, scorta = 0.3 * st.espPerSalire; st.livello = 20; st.espPerSalire = 100000; st.riposo = 0.001;                                                  // scorta: 100 punti
  expect(scorta).toBeGreaterThan(0); G.esperienza(e, 100); expect(st.esp).toBe(100); expect(st.riposo).toBe(0.001);
  G.esperienza(e, 40, DETTAGLIO); expect(st.esp).toBe(160); const ev = sim.ritira(e.id).filter((x): x is Extract<Evento, { t: 'esperienza' }> => x.t === 'esperienza').at(-1)!; expect(ev).toMatchObject({ quanta: 60, base: 40, riposo: 20 }); expect(st.riposo).toBeCloseTo(0.0008);
  G.esperienza(e, 1000, DETTAGLIO); expect(st.esp).toBe(160 + 1080); expect(st.riposo).toBeCloseTo(0); G.esperienza(e, 100, DETTAGLIO); expect(st.esp).toBe(1340);
});
