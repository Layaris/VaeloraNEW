// La Cripta sul server: si entra in gruppo, ognuno ha la sua zona, chi cade rientra, chi non ha il biglietto resta fuori, la zona finita si butta. Stanze e conti veri, in memoria.
import { expect, test, vi } from 'vitest';
import { NUMERI_CRIPTA, SIGILLO_CRIPTA } from '@vaelora/shared';
import { bigliettoDi } from '@vaelora/sim';
import { CHIUSURA } from '@vaelora/sim/src/codifica/index.ts';
import { accese, dentro, eroe, linea, regno, respira, tra, V1 } from './banco-prova.ts';

type R = ReturnType<typeof regno>;
const scheda = (r: R, nome: string) => { for (const c of (r.env.CONTO as { m: Map<string, unknown> }).m.values()) for (const x of (c as { sql(t: string): { scheda: string }[] }).sql('SELECT scheda FROM personaggio')) { const s = JSON.parse(x.scheda); if (s.salvato.stato.nome === nome) return s.salvato; } return null; };
const pronto = (nome: string, sigilli = 0) => { const e = eroe(nome); e.x = 436; e.z = -421; e.livello = e.g!.stato.livello = 20; const s = accese.at(-1)!; s.mondo.s.giocatore.ricalcola(e); e.vita = e.vitaMax; if (sigilli) s.mondo.s.oggetti.dai(e, s.mondo.s.oggetti.crea(SIGILLO_CRIPTA, { quanti: sigilli })); return e; };
const quanti = (s: any, id = SIGILLO_CRIPTA) => s.stato.borsa.reduce((n: number, o: any) => n + (o?.id === id ? o.quanti : 0), 0);
/** due amici in gruppo davanti alla porta; il capo apre e tutti e due vengono mandati dentro */
async function apre(r: R) {
  const z = r.zone.get(V1) ?? r.zona(), g1 = await r.ospite('uno'), g2 = await r.ospite('due'), a = await dentro(z, 'Aldo', g1), b = await dentro(z, 'Bice', g2), A = pronto('Aldo', 2), B = pronto('Bice'); await respira(200);
  a.invia({ t: 'gruppo', azione: 'invita', chi: B.id }); await respira(200); b.invia({ t: 'gruppo', azione: 'accetta', chi: A.id }); await respira(200);
  a.invia({ t: 'cripta', op: 'apre-1', azione: 'apri' }); await respira(300); const dove = a.chiuso!.motivo.slice(7); return { z, g1, g2, a, b, dove };
}

test('il capo apre: tutti e due vanno nella stessa Cripta subito, il Sigillo è pagato una volta e il gruppo si ritrova', async () => {
  const r = regno(), { z, a, b, g1, g2, dove } = await apre(r); expect(a.chiuso).toEqual(b.chiuso); expect(a.chiuso).toMatchObject({ codice: CHIUSURA.torna, motivo: expect.stringMatching(/^cripta:cripta_lumeria\/\d{15}$/) });
  expect(a.eventi.some((e) => e.t === 'esito' && e.op === 'apre-1' && e.ok)).toBe(true); expect(z.rapporto()).toMatchObject({ giocatori: 0, accesa: false }); expect([quanti(scheda(r, 'Aldo')), quanti(scheda(r, 'Bice'))]).toEqual([1, 0]);
  const c = r.zona(dove), a2 = await dentro(c, 'Aldo', g1), b2 = await dentro(c, 'Bice', g2); expect(c.rapporto()).toMatchObject({ giocatori: 2, accesa: true }); expect(a2.chiuso ?? b2.chiuso).toBeNull();
  expect(a2.eventi.find((e) => e.t === 'benvenuto')).toMatchObject({ mappa: 'cripta_lumeria' }); expect(a2.eventi.find((e) => e.t === 'annuncio' && e.chiave === 'rete.qui')).toMatchObject({ valori: { canale: 0 } }); await respira(500); expect(a2.eventi.filter((e) => e.t === 'gruppo').at(-1)).toMatchObject({ gruppo: { membri: [{ nome: expect.any(String) }, { nome: expect.any(String) }] } });
  // si esce: si torna nel proprio canale, senza i tre secondi e senza "uno al minuto"
  a2.invia({ t: 'cripta', op: 'esce-1', azione: 'esci' }); await respira(300); expect(a2.chiuso).toMatchObject({ codice: CHIUSURA.torna, motivo: 'cripta:' + V1 }); const a3 = await dentro(z, 'Aldo', g1); expect(a3.chiuso).toBeNull(); expect([eroe('Aldo').x, eroe('Aldo').z]).toEqual([436, -421]); expect(quanti(scheda(r, 'Aldo'))).toBe(1);
});

test('se il conto non riesce a scrivere mentre si passa, dall\'altra parte arriva la scheda giusta', async () => {
  let rotto = false; const muto = vi.spyOn(console, 'error').mockImplementation(() => {}), r = regno({ guasta: () => { if (rotto) throw new Error('rete'); } }), z = r.zona(), g = await r.ospite(), a = await dentro(z, 'Aldo', g); pronto('Aldo', 1); await respira(200); rotto = true; a.invia({ t: 'cripta', op: 'x1', azione: 'apri' }); await respira(200);
  const c = r.zona(a.chiuso!.motivo.slice(7)); await dentro(c, 'Aldo', g); expect(c.rapporto().giocatori).toBe(1); expect(quanti(accese.at(-1)!.salva(eroe('Aldo').id))).toBe(0); rotto = false; await respira(5000); expect(quanti(scheda(r, 'Aldo'))).toBe(0); muto.mockRestore();
});

test('chi cade ha dieci minuti: rientra nella stessa Cripta anche a zona spenta, e dopo torna alla porta', async () => {
  const r = regno(), { g1, g2, dove } = await apre(r), c = r.zona(dove), a = await dentro(c, 'Aldo', g1), b = await dentro(c, 'Bice', g2);
  b.cade(); await respira(1000); expect(c.rapporto().giocatori).toBe(2); await respira(31_000); expect(c.rapporto().giocatori).toBe(1); const b2 = await dentro(c, 'Bice', g2); expect(b2.chiuso).toBeNull(); expect(c.rapporto().giocatori).toBe(2);
  a.cade(); b2.cade(); await respira(32_000); expect(c.rapporto()).toMatchObject({ giocatori: 0, accesa: false }); tra(5 * 60_000); const a2 = await dentro(c, 'Aldo', g1); expect(a2.chiuso).toBeNull(); expect(c.rapporto().accesa).toBe(true);
  tra(NUMERI_CRIPTA.rientroMinuti * 60_000); await respira(200); const b3 = await dentro(c, 'Bice', g2); expect(b3.chiuso).toMatchObject({ codice: CHIUSURA.torna, motivo: 'cripta:' + V1 }); const z = r.zone.get(V1)!, b4 = await dentro(z, 'Bice', g2); expect(b4.chiuso).toBeNull(); expect(eroe('Bice').x).toBeCloseTo(436, 0);
});

test('la zona cade di colpo: nessuno resta bloccato, la Cripta riparte dalla sala raggiunta', async () => {
  const r = regno(), { g1, dove } = await apre(r), c = r.zona(dove), a = await dentro(c, 'Aldo', g1), e = eroe('Aldo'), s = accese.at(-1)!; for (let k = 0; k < 60 && !(bigliettoDi(s.salva(e.id))!.sala > 0); k++) { for (const x of [...s.mondo.entita.values()]) if (x.tipo === 'mostro' && !x.morto) s.mondo.s.combattimento.infliggi(e, x, { coeff: 0, tipo: 'normale', fisso: 1e7 }); await respira(1000); }
  await respira(2000); expect(bigliettoDi(scheda(r, 'Aldo'))!.sala).toBe(1); void a; const nuova = r.cade(dove); const a2 = await dentro(nuova, 'Aldo', g1); expect(a2.chiuso).toBeNull(); expect(a2.eventi.filter((x) => x.t === 'cripta').at(-1)).toMatchObject({ stato: { sala: 1, aperte: 1 } });
});

test('senza biglietto non si entra e la Cripta non si accende nemmeno; chi apre un\'altra scheda del browser torna dov\'è', async () => {
  const r = regno(), z = r.zona(), g = await r.ospite(), a = await dentro(z, 'Aldo', g); await respira(200); a.cade(CHIUSURA.esco); await respira(300); const c = r.zona('cripta_lumeria/' + Math.floor(Date.now() / 1000) + '00100'), prima = accese.length, b = await dentro(c, 'Aldo', g);
  expect(b.chiuso).toMatchObject({ codice: CHIUSURA.torna, motivo: 'cripta:' + V1 }); expect(accese.length).toBe(prima); expect(c.rapporto().giocatori).toBe(0); const d = await dentro(z, 'Aldo', g); expect(d.chiuso).toBeNull(); expect(eroe('Aldo')).toBeTruthy();
});

test('a quaranta minuti la Cripta manda fuori tutti e si butta', async () => {
  const { creaStanza } = await import('./banco-prova.ts'), r = regno(), { g1, dove } = await apre(r); let buttata = 0;
  const c = creaStanza({ nome: dove, mappa: 'cripta_lumeria', prova: true, seme: () => 5, conto: (id) => (r.env.CONTO as any).getByName(id), finita: () => { buttata++; } }); (r.zone as Map<string, unknown>).set(dove, c); const l = linea(c); await l.entra('Aldo', g1); await respira(200); expect(c.rapporto().giocatori).toBe(1); expect(buttata).toBe(0);
  eroe('Aldo').vita = 1e9; const s = accese.at(-1)!; s.mondo.adesso = ((v) => () => v() + 41 * 60)(s.mondo.adesso); await respira(1500); expect(l.chiuso).toMatchObject({ codice: CHIUSURA.torna, motivo: 'cripta:' + V1 }); expect(c.rapporto()).toMatchObject({ giocatori: 0, accesa: false }); expect(buttata).toBe(1);
});
