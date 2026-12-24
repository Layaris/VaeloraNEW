// Durable Object di un conto: i suoi personaggi salvati in SQLite e la regola "uno solo collegato, una sola zona proprietaria".
import { DurableObject, type StatoOggetto } from 'cloudflare:workers';
import { DOVE, type Ambiente, type PortaConto } from './ambiente.ts';

/** docs/01.1 */ const PERSONAGGI_MASSIMI = 5;
/** Limite della riga SQLite di un Durable Object: 2 MB. Un personaggio pieno sta sotto i 60 KB: oltre questo è un errore. */
const SCHEDA_MASSIMA = 512 * 1024;

export class Conto extends DurableObject<Ambiente> implements PortaConto {
  private coda: Promise<unknown> = Promise.resolve();
  constructor(ctx: StatoOggetto, env: Ambiente) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS personaggio (chiave TEXT PRIMARY KEY, scheda TEXT NOT NULL, versione INTEGER NOT NULL) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS proprietario (uno INTEGER PRIMARY KEY CHECK (uno = 1), zona TEXT NOT NULL, sessione TEXT NOT NULL, chiave TEXT NOT NULL)');
  }
  private sql<R>(testo: string, ...v: (string | number | null)[]) { return this.ctx.storage.sql.exec<R>(testo, ...v).toArray(); }
  private scrivi(chiave: string, scheda: string) {
    if (scheda.length > SCHEDA_MASSIMA) throw new Error('scheda troppo grande');
    this.sql('INSERT INTO personaggio VALUES (?, ?, 1) ON CONFLICT(chiave) DO UPDATE SET scheda = excluded.scheda, versione = versione + 1', chiave, scheda);
  }
  /** La zona chiede il personaggio. Se è ancora in un'altra zona, prima quella lo salva e lo lascia, poi questa lo prende. */
  prendi(chi: { zona: string; sessione: string; chiave: string }): ReturnType<PortaConto['prendi']> {
    const fatto = this.coda.then(async (): ReturnType<PortaConto['prendi']> => {
      const [prima] = this.sql<{ zona: string; sessione: string; chiave: string }>('SELECT zona, sessione, chiave FROM proprietario');
      if (prima) {
        const scheda = await this.env.ZONA.getByName(prima.zona, DOVE).espelli(this.ctx.id.name!, prima.sessione);
        if (scheda) this.scrivi(prima.chiave, scheda);
      }
      const [riga] = this.sql<{ scheda: string }>('SELECT scheda FROM personaggio WHERE chiave = ?', chi.chiave);
      if (!riga && this.sql('SELECT 1 FROM personaggio').length >= PERSONAGGI_MASSIMI) return { ok: false, motivo: 'troppi_personaggi' };
      this.sql('INSERT INTO proprietario VALUES (1, ?, ?, ?) ON CONFLICT(uno) DO UPDATE SET zona = excluded.zona, sessione = excluded.sessione, chiave = excluded.chiave', chi.zona, chi.sessione, chi.chiave);
      return { ok: true, scheda: riga ? JSON.parse(riga.scheda) : null };
    });
    this.coda = fatto.catch(() => {});
    return fatto;
  }
  async salva(sessione: string, chiave: string, testo: string, lascia: boolean): Promise<boolean> {
    return this.ctx.storage.transactionSync(() => {
      const [p] = this.sql<{ sessione: string }>('SELECT sessione FROM proprietario');
      if (p?.sessione !== sessione) return false;
      if (testo) this.scrivi(chiave, testo);
      if (lascia) this.sql('DELETE FROM proprietario');
      return true;
    });
  }
}
