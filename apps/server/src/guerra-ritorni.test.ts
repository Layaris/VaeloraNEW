// Tre casi in cui si perdeva qualcosa delle Tre Torri: valle con l'orologio indietro, valle spenta o caduta appena partita la guerra, campo rimasto vuoto. Stanze e conti veri, in memoria.
import { expect, test, vi } from 'vitest';
import { oraItaliana } from '@vaelora/shared';
import { bigliettoGuerra } from '@vaelora/sim';
import { CHIUSURA } from '@vaelora/sim/src/codifica/index.ts';
import { accese, dentro, eroe, regno, respira, tra, V1 } from './banco-prova.ts';

const NOMI = ['Aldo', 'Bice', 'Carlo', 'Dina', 'Ezio', 'Fina', 'Gino', 'Ilde', 'Lapo', 'Maia'];
const alle = (ore: number, minuti: number, secondi = 0) => { const t = Date.UTC(2027, 0, 15, 12) / 1000; vi.setSystemTime((t - oraItaliana(t).secondi + ore * 3600 + minuti * 60 + secondi) * 1000); };
type L = Awaited<ReturnType<typeof dentro>>;
const pronto = (n: string, i: number) => { const e = eroe(n); e.livello = e.g!.stato.livello = 20; e.x = 30; e.z = -90 - i; return e; };
const stato = (l: L) => (l.eventi.filter((v) => v.t === 'guerra' && v.stato).at(-1) as any).stato;
async function parte(r: ReturnType<typeof regno>, alla?: string) {
  alle(20, 28, 50); const z = r.zona(), g: Record<string, string> = {}, l: Record<string, L> = {};
  for (const [i, n] of NOMI.entries()) { g[n] = await r.ospite(); l[n] = await dentro(z, n, g[n]!); pronto(n, i); }
  for (const n of NOMI) l[n]!.invia({ t: 'guerra', op: 'iscrive-' + n, azione: 'partecipa' }); await respira(1200); if (alla) { const e = eroe(alla); e.morto = true; e.vita = 0; }
  for (let k = 0; k < 14 && !l.Aldo!.chiuso; k++) await respira(1000); await respira(300); return { z, g, l, dove: l.Aldo!.chiuso!.motivo.slice(7) };
}

test("se il server salta dei passi l'orologio vero della valle non resta indietro", async () => {
  alle(12, 0); const r = regno(), z = r.zona(), g = await r.ospite(); await dentro(z, 'Aldo', g); const m = accese.at(-1)!.mondo, scarto = () => Date.now() / 1000 - m.adesso(); await respira(500); expect(Math.abs(scarto())).toBeLessThan(0.2);
  const prima = m.ora; for (let k = 0; k < 5; k++) { vi.setSystemTime(Date.now() + 40_000); await respira(300); }   // cinque volte fermo per 40 secondi
  expect(z.rapporto().passi.persi).toBeGreaterThan(3500); expect(Math.abs(scarto())).toBeLessThan(0.2); expect(m.ora - prima).toBeLessThan(5);                            // il gioco non corre per recuperare
});

test('la valle si spegne perché sono andati tutti in guerra: chi arriva in ritardo entra nella stessa guerra', async () => {
  const r = regno(), { dove } = await parte(r); for (let k = 0; k < 30 && r.zona().rapporto().accesa; k++) await respira(100); expect(r.zona().rapporto().accesa).toBe(false); alle(20, 32);
  const l = await dentro(r.zona(), 'Nora', await r.ospite()); pronto('Nora', 0); await respira(1200); l.invia({ t: 'guerra', op: 'tardi', azione: 'entra' }); await respira(400); expect(l.chiuso).toMatchObject({ codice: CHIUSURA.torna, motivo: 'cripta:' + dove });
}, 60_000);

test('la valle cade appena partita la guerra: niente seconda guerra, chi era a terra ha il suo biglietto, chi è in ritardo entra', async () => {
  const r = regno(), { g, dove } = await parte(r, 'Maia'), nuova = r.cade(V1); alle(20, 29, 20);
  const maia = await dentro(nuova, 'Maia', g.Maia!), e = eroe('Maia'); expect(bigliettoGuerra(accese.at(-1)!.salva(e.id))?.id).toBe(dove.split('/')[1]);
  const nora = await dentro(nuova, 'Nora', await r.ospite()); pronto('Nora', 3); await respira(1500); expect(maia.eventi.some((v) => v.t === 'annuncio' && v.chiave === 'guerra.annullata')).toBe(false);
  nora.invia({ t: 'guerra', op: 'tardi', azione: 'entra' }); await respira(400); expect(nora.chiuso).toMatchObject({ motivo: 'cripta:' + dove });
}, 60_000);

test('il campo resta vuoto e si spegne: chi torna ritrova punti e torri', async () => {
  const r = regno(), { g, dove } = await parte(r), c = r.zona(dove), q = {} as Record<string, L>; for (const n of NOMI) q[n] = await dentro(c, n, g[n]!); await respira(300); const s = accese.at(-1)!, tua = eroe('Bice', s).squadra!; alle(20, 30, 1);
  for (let k = 0; k < 4; k++) await respira(1000); for (const [i, n] of NOMI.entries()) { const e = eroe(n, s); if (e.squadra === tua) { e.x = 4; e.z = -2 + i * 0.5; } } for (let k = 0; k < 42; k++) await respira(1000); const era = structuredClone(stato(q.Bice!)); expect(era.torri[2].di).toBe(tua); expect(era.punti[tua]).toBeGreaterThan(1);
  for (const n of NOMI) q[n]!.invia({ t: 'guerra', op: 'via-' + n, azione: 'esci' }); for (let k = 0; k < 30 && (r.zone.get(dove)?.rapporto().accesa ?? false); k++) await respira(100); expect(r.zone.get(dove)?.rapporto().accesa ?? false).toBe(false);
  tra(20_000); const b = await dentro(r.zona(V1), 'Bice', g.Bice!); expect(b.chiuso).toBeNull(); await respira(1200); b.invia({ t: 'guerra', op: 'torna', azione: 'entra' }); await respira(400); expect(b.chiuso).toMatchObject({ motivo: 'cripta:' + dove });
  const b2 = await dentro(r.zona(dove), 'Bice', g.Bice!); expect(b2.chiuso).toBeNull(); await respira(1300); expect(stato(b2).fase).toBe('battaglia'); expect(stato(b2).punti[tua]).toBeGreaterThanOrEqual(era.punti[tua]); expect(stato(b2).torri[2].di).toBe(tua);
}, 60_000);

test('chi è già iscritto vede crescere il numero degli iscritti', async () => {
  alle(20, 25); const r = regno(), z = r.zona(), l: L[] = []; for (const [i, n] of NOMI.slice(0, 3).entries()) { l.push(await dentro(z, n, await r.ospite())); pronto(n, i); } await respira(1200);
  for (const [i, x] of l.entries()) { x.invia({ t: 'guerra', op: 'iscrive-' + i, azione: 'partecipa' }); await respira(100); } await respira(3200); const invito = (x: L) => (x.eventi.filter((v) => v.t === 'guerra' && v.invito).at(-1) as any).invito; for (const x of l) expect(invito(x)).toMatchObject({ iscritto: true, iscritti: 3 });
});
