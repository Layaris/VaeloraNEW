// Le Tre Torri sul server: ci si iscrive nella valle, si finisce nella stessa zona in due squadre pari, chi cade rientra nella sua, chi non ha il biglietto resta fuori, chi esce torna dov'era. Stanze e conti veri, in memoria.
import { expect, test, vi } from 'vitest';
import { oraItaliana } from '@vaelora/shared';
import { bigliettoGuerra, durataIstanza } from '@vaelora/sim';
import { CHIUSURA } from '@vaelora/sim/src/codifica/index.ts';
import { accese, dentro, eroe, regno, respira, tra, V1 } from './banco-prova.ts';

const NOMI = ['Aldo', 'Bice', 'Carlo', 'Dina', 'Ezio', 'Fina', 'Gino', 'Ilde', 'Lapo', 'Maia'];
const alle = (ore: number, minuti: number, secondi = 0) => { const t = Date.UTC(2027, 0, 15, 12) / 1000; vi.setSystemTime((t - oraItaliana(t).secondi + ore * 3600 + minuti * 60 + secondi) * 1000); };
const scheda = (r: ReturnType<typeof regno>, nome: string) => { for (const c of (r.env.CONTO as { m: Map<string, any> }).m.values()) for (const { scheda } of c.sql('SELECT scheda FROM personaggio')) { const s = JSON.parse(scheda); if (s.salvato.stato.nome === nome) return s.salvato; } };
/** dieci giocatori veri che si iscrivono a dieci secondi dalla chiusura */
async function parte(r: ReturnType<typeof regno>) {
  alle(20, 28, 50); const z = r.zona(), g: Record<string, string> = {}, l: Record<string, Awaited<ReturnType<typeof dentro>>> = {}; for (const n of NOMI) { g[n] = await r.ospite(); l[n] = await dentro(z, n, g[n]!); const e = eroe(n); e.livello = e.g!.stato.livello = 20; e.x = 30; e.z = -90 - NOMI.indexOf(n); }
  for (const n of NOMI) l[n]!.invia({ t: 'guerra', op: 'iscrive-' + n, azione: 'partecipa' }); for (let k = 0; k < 14 && !l.Aldo!.chiuso; k++) await respira(1000); await respira(300); return { z, g, l, dove: l.Aldo!.chiuso!.motivo.slice(7) };
}

test("ci si iscrive e si finisce tutti nello stesso campo, in due squadre pari; chi non ha il biglietto resta fuori e non accende niente", async () => {
  const r = regno(), { g, l, dove } = await parte(r); for (const n of NOMI) expect(l[n]!.chiuso, n).toMatchObject({ codice: CHIUSURA.torna, motivo: expect.stringMatching(/^cripta:campo_tre_torri\/\d{15}$/) }); expect(new Set(NOMI.map((n) => l[n]!.chiuso!.motivo)).size).toBe(1);
  const estraneo = await r.ospite(), x = r.zona(dove), prima = accese.length, e = await dentro(x, 'Estraneo', estraneo); expect(e.chiuso).toMatchObject({ codice: CHIUSURA.torna, motivo: 'cripta:' + V1 }); expect(accese.length).toBe(prima);
  const c = r.zona(dove), q = {} as typeof l; for (const n of NOMI) { q[n] = await dentro(c, n, g[n]!); expect(q[n]!.chiuso, n).toBeNull(); } await respira(1500); const tue = NOMI.map((n) => (q[n]!.eventi.find((v) => v.t === 'guerra' && v.tua !== undefined) as any).tua); expect(tue.filter((t) => t === 0).length).toBe(5); expect((q.Aldo!.eventi.filter((v) => v.t === 'guerra' && v.stato).at(-1) as any).stato).toMatchObject({ fase: 'attesa', presenti: [5, 5] });
  const visti = q.Aldo!.eventi.filter((v) => v.t === 'appare' && v.e.nome !== 'Aldo') as any[]; expect(visti.length).toBeGreaterThan(3); for (const v of visti) expect(v.e.squadra).toBe(tue[NOMI.indexOf(v.e.nome)]);
  // esce quando vuole e torna dov'era; poi può rientrare, nella stessa squadra
  q.Aldo!.invia({ t: 'guerra', op: 'esce-1', azione: 'esci' }); await respira(400); expect(q.Aldo!.chiuso).toMatchObject({ codice: CHIUSURA.torna, motivo: 'cripta:' + V1 }); const v = r.zone.get(V1)!, a = await dentro(v, 'Aldo', g.Aldo!); expect(a.chiuso).toBeNull(); const eA = accese.map((s) => eroe('Aldo', s)).find(Boolean)!; expect([eA.x, eA.z]).toEqual([30, -90]); expect(eA.squadra).toBeUndefined();
  a.invia({ t: 'guerra', op: 'torna-1', azione: 'entra' }); await respira(400); expect(a.chiuso).toMatchObject({ motivo: 'cripta:' + dove }); const a2 = await dentro(c, 'Aldo', g.Aldo!); await respira(300); expect((a2.eventi.find((k) => k.t === 'guerra' && k.tua !== undefined) as any).tua).toBe(tue[0]);
}, 60_000);

test('chi cade dalla linea, e anche se cade la zona intera, rientra nella sua squadra con punti e torri', async () => {
  const r = regno(), { g, dove } = await parte(r), c = r.zona(dove), q = {} as Record<string, Awaited<ReturnType<typeof dentro>>>; for (const n of NOMI) q[n] = await dentro(c, n, g[n]!); await respira(300); const s = accese.at(-1)!, tua = eroe('Bice', s).squadra!;
  s.mondo.adesso = ((v) => () => v() + 60)(s.mondo.adesso); await respira(1500); const stato = () => (q.Bice!.eventi.filter((v) => v.t === 'guerra' && v.stato).at(-1) as any).stato; expect(stato().fase).toBe('battaglia');
  for (const n of NOMI) { const e = eroe(n, s); if (e.squadra === tua) { e.x = 4; e.z = -2 + NOMI.indexOf(n) * 0.5; } } for (let k = 0; k < 42; k++) await respira(1000); expect(stato().torri[2].di).toBe(tua); const punti = stato().punti[tua]; expect(punti).toBeGreaterThan(1);
  q.Bice!.cade(); await respira(1000); const b2 = await dentro(c, 'Bice', g.Bice!); expect(b2.chiuso).toBeNull(); expect(eroe('Bice', s).squadra).toBe(tua); await respira(500);
  expect(bigliettoGuerra(scheda(r, 'Bice'))!.foto!.punti[tua]).toBeGreaterThan(0); tra(60_000); const nuova = r.cade(dove), b3 = await dentro(nuova, 'Bice', g.Bice!); expect(b3.chiuso).toBeNull(); await respira(1300); const dopo = (b3.eventi.filter((v) => v.t === 'guerra' && v.stato).at(-1) as any).stato; expect(dopo.torri[2].di).toBe(tua); expect(dopo.punti[tua]).toBeGreaterThan(0); expect(dopo.fase).toBe('battaglia');
}, 60_000);

test('la durata di una zona della guerra copre attesa, battaglia e classifica', () => { expect(durataIstanza('campo_tre_torri')).toBeGreaterThanOrEqual(60 + 25 * 60 + 45); expect(durataIstanza('cripta_lumeria')).toBe(42 * 60); });
