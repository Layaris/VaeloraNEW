// Le segnalazioni (docs/16.4). Decide sempre una persona: qui si raccolgono, si leggono e si scrive la decisione. Le conseguenze stanno nel conto.
import { DurableObject, type StatoOggetto } from 'cloudflare:workers';
import type { Ambiente, PortaModerazione, Segnalazione } from './ambiente.ts';

export class Moderazione extends DurableObject<Ambiente> implements PortaModerazione {
  constructor(ctx: StatoOggetto, env: Ambiente) { super(ctx, env); ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS segnalazione (id INTEGER PRIMARY KEY AUTOINCREMENT, quando INTEGER NOT NULL, da TEXT NOT NULL, conto_da TEXT NOT NULL, contro TEXT NOT NULL, perche TEXT NOT NULL, zona TEXT NOT NULL, messaggi TEXT NOT NULL, decisione TEXT, decisa INTEGER)"); }
  async segnala(s: Segnalazione) { this.ctx.storage.sql.exec('INSERT INTO segnalazione (quando, da, conto_da, contro, perche, zona, messaggi) VALUES (?, ?, ?, ?, ?, ?, ?)', Date.now(), s.da, s.daConto, s.contro, s.perche, s.zona, JSON.stringify(s.messaggi)); }
  async elenco(tutte = false) { return this.ctx.storage.sql.exec<{ id: number; quando: number; da: string; contro: string; perche: string; zona: string; messaggi: string; decisione: string | null }>(`SELECT id, quando, da, contro, perche, zona, messaggi, decisione FROM segnalazione ${tutte ? '' : 'WHERE decisione IS NULL '}ORDER BY id DESC LIMIT 200`).toArray().map((r) => ({ ...r, messaggi: JSON.parse(r.messaggi) as Segnalazione['messaggi'] })); }
  async decidi(id: number, decisione: string) { return this.ctx.storage.sql.exec('UPDATE segnalazione SET decisione = ?, decisa = ? WHERE id = ? AND decisione IS NULL RETURNING id', decisione, Date.now(), id).toArray().length > 0; }
}
