// Quante righe costa ogni scrittura (docs/31): su Cloudflare si pagano, e queste sono quelle che si ripetono per ogni giocatore, ogni minuto.
import { expect, test } from 'vitest';
import { dai, dentro, regno, respira } from './banco-prova.ts';

type Sql = { sql(t: string): Record<string, unknown>[] };
test('il registro e le presenze costano una riga a scrittura, e il registro torna in ordine', async () => {
  const r = regno(), z = r.zona(), g = await r.ospite(), l = await dentro(z, 'Aria', g); dai('Aria', 'prima'); await respira(61_000); dai('Aria', 'seconda'); await respira(61_000);
  const conto = r.conto(g), sql = (t: string) => (conto as unknown as Sql).sql(t);
  // AUTOINCREMENT scrive ogni volta anche in sqlite_sequence; una chiave di testo senza WITHOUT ROWID scrive anche il suo indice
  expect(sql("SELECT name FROM sqlite_master WHERE name = 'sqlite_sequence'").length ? sql("SELECT name FROM sqlite_sequence WHERE name = 'movimento'") : []).toEqual([]);
  const p = (r.env.PRESENZE as { m: Map<string, { ctx: { storage: { sql: { exec(t: string): { toArray(): unknown[] } } } } }> }).m.get('solenne')!; expect(p.ctx.storage.sql.exec("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name IN ('zona', 'presenza')").toArray()).toEqual([]);
  const m = await conto.movimenti(); expect(m.map((x) => x.cose).filter((c) => /prima|seconda/.test(c)).map((c) => (c.includes('seconda') ? 'seconda' : 'prima'))).toEqual(['seconda', 'prima']); expect(await conto.controlla()).toEqual([]); l.cade();
});
