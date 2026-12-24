// Durable Object di un conto: i suoi personaggi salvati in SQLite e la regola "uno solo collegato, una sola zona proprietaria".
import { DurableObject, type StatoOggetto } from 'cloudflare:workers';
import { CAMBIO_MS, DOVE, UN_CAMBIO_OGNI_MS, type Ambiente, type PortaConto, type Richiesta, type Scheda } from './ambiente.ts';

/** docs/01.1 */ const PERSONAGGI_MASSIMI = 5;
/** Limite della riga SQLite di un Durable Object: 2 MB. Un personaggio pieno sta sotto i 60 KB: oltre questo è un errore. */
const SCHEDA_MASSIMA = 512 * 1024;

export class Conto extends DurableObject<Ambiente> implements PortaConto {
  private coda: Promise<unknown> = Promise.resolve();
  constructor(ctx: StatoOggetto, env: Ambiente) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS personaggio (chiave TEXT PRIMARY KEY, scheda TEXT NOT NULL, versione INTEGER NOT NULL) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS proprietario (uno INTEGER PRIMARY KEY CHECK (uno = 1), zona TEXT NOT NULL, sessione TEXT NOT NULL, chiave TEXT NOT NULL)');
    // Dov'era l'ultimo personaggio, quando ha lasciato e quando ha cambiato canale l'ultima volta (millisecondi). Resta anche se l'oggetto dorme.
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS passaggio (uno INTEGER PRIMARY KEY CHECK (uno = 1), zona TEXT NOT NULL, chiave TEXT NOT NULL, lasciato INTEGER NOT NULL, cambiato INTEGER NOT NULL)');
  }
  private sql<R>(testo: string, ...v: (string | number | null)[]) { return this.ctx.storage.sql.exec<R>(testo, ...v).toArray(); }
  private scrivi(chiave: string, scheda: string) {
    if (scheda.length > SCHEDA_MASSIMA) throw new Error('scheda troppo grande');
    this.sql('INSERT INTO personaggio VALUES (?, ?, 1) ON CONFLICT(chiave) DO UPDATE SET scheda = excluded.scheda, versione = versione + 1', chiave, scheda);
  }
  private zona(nome: string) { return this.env.ZONA.getByName(nome, DOVE); }
  /** docs/01.1: cinque personaggi per conto, tutti dello stesso regno */
  private vietato(chi: Richiesta): string | null {
    if (this.sql('SELECT 1 FROM personaggio WHERE chiave = ?', chi.chiave).length) return null;
    const altri = this.sql<{ scheda: string }>('SELECT scheda FROM personaggio'); if (altri.length >= PERSONAGGI_MASSIMI) return 'troppi_personaggi';
    return altri.length && (JSON.parse(altri[0].scheda) as Scheda).salvato.stato.regno !== chi.regno ? 'altro_regno' : null;
  }
  /** La zona chiede il personaggio. Se è ancora in un'altra zona, prima quella lo salva e lo lascia, poi questa lo prende. */
  prendi(chi: Richiesta): ReturnType<PortaConto['prendi']> {
    const fatto = this.coda.then(async (): ReturnType<PortaConto['prendi']> => {
      const [prima] = this.sql<{ zona: string; sessione: string; chiave: string }>('SELECT zona, sessione, chiave FROM proprietario');
      const [ultimo] = this.sql<{ zona: string; chiave: string; lasciato: number; cambiato: number }>('SELECT zona, chiave, lasciato, cambiato FROM passaggio');
      const cambio = ultimo?.chiave === chi.chiave && ultimo.zona !== chi.zona, vietato = this.vietato(chi); if (vietato) return { ok: false, motivo: vietato };
      if (prima && chi.auto && prima.zona !== chi.zona && prima.chiave === chi.chiave) {
        const r = await this.zona(prima.zona).cede(this.ctx.id.name!, prima.sessione, 'resta'); if (!r.ok) return { ok: false, motivo: r.motivo, dove: prima.zona };
        if (r.scheda) this.scrivi(prima.chiave, r.scheda);
      }
      if (cambio && Date.now() - ultimo.cambiato < UN_CAMBIO_OGNI_MS) return { ok: false, motivo: 'presto', dove: ultimo.zona };
      if (prima) {
        const r = await this.zona(prima.zona).cede(this.ctx.id.name!, prima.sessione, cambio ? 'cambio' : 'altro'); if (!r.ok) return { ok: false, motivo: r.motivo, dove: prima.zona };
        if (r.scheda) this.scrivi(prima.chiave, r.scheda);
      } else if (cambio) { const manca = ultimo.lasciato + CAMBIO_MS - Date.now(); if (manca > 0) await new Promise((f) => setTimeout(f, manca)); }   // è uscito da solo: i 3 secondi valgono lo stesso
      const [riga] = this.sql<{ scheda: string }>('SELECT scheda FROM personaggio WHERE chiave = ?', chi.chiave);
      if (ultimo?.zona !== chi.zona || ultimo.chiave !== chi.chiave) this.sql('INSERT INTO passaggio VALUES (1, ?, ?, 0, ?) ON CONFLICT(uno) DO UPDATE SET zona = excluded.zona, chiave = excluded.chiave, lasciato = 0, cambiato = excluded.cambiato', chi.zona, chi.chiave, cambio ? Date.now() : 0);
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
      if (lascia) { this.sql('DELETE FROM proprietario'); this.sql('UPDATE passaggio SET lasciato = ?', Date.now()); }
      return true;
    });
  }
}
