// Durable Object di una zona (mappa + canale). Qui c'è solo l'attacco a Cloudflare: il gioco sta in stanza.ts e in packages/sim.
//
// Che cosa dorme e che cosa no. I WebSocket sono accettati con la Hibernation API (ctx.acceptWebSocket): restano collegati anche
// quando l'oggetto dorme, e il battito ha risposta automatica senza svegliarlo. MA un setTimeout in attesa impedisce il sonno:
// finché c'è almeno un personaggio nel mondo il timer della simulazione gira e la durata si paga. L'ibernazione serve quindi a chi è
// collegato ma non ancora entrato, e alla zona appena svuotata: senza personaggi non c'è nessun timer, e dopo circa 10 secondi
// l'oggetto dorme e non costa più niente. (developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle)
import { DurableObject, type FiloServer, type StatoOggetto } from 'cloudflare:workers';
import { BATTITO, CHIUSURA, VERSIONE_RETE } from '@vaelora/sim/src/codifica/index.ts';
import { DOVE, type Ambiente, type Banco, type DettoPiazza, type EsitoSussurro, type NotiziaCompagnia, type Ordine, type Perche, type RigaAltrove } from './ambiente.ts';
import type { CosaMostrata } from '@vaelora/protocol';
import { creaStanza, type Diario, type Filo, type Scritta, type Stanza } from './stanza.ts';

/** Quello che un collegamento ricorda anche se l'oggetto dorme. */
interface Nota { auto: boolean; parlato?: boolean }

export class Zona extends DurableObject<Ambiente> {
  private stanza: Stanza | null = null;
  private fili = new WeakMap<WebSocket, Filo>(); private parlato = new WeakSet<WebSocket>();
  constructor(ctx: StatoOggetto, env: Ambiente) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(BATTITO.domanda, BATTITO.risposta)); }

  /** Il nome dell'oggetto è "mappa/canale". */
  private apri(): Stanza {
    const nome = this.ctx.id.name ?? 'valle_lumeria/1';
    return (this.stanza ??= creaStanza({ nome, mappa: nome.split('/')[0], seme: () => crypto.getRandomValues(new Uint32Array(1))[0], conto: (id) => this.env.CONTO.getByName(id, DOVE), diario: this.diario(), segnala: (s) => this.env.MODERAZIONE.getByName('tutto', DOVE).segnala(s), altrove: { nome, presenze: (regno) => this.env.PRESENZE.getByName(regno, DOVE), zona: (z) => this.env.ZONA.getByName(z, DOVE) }, mercato: () => this.env.MERCATO.getByName('tutto', DOVE), compagnie: () => this.env.COMPAGNIE.getByName('tutto', DOVE), prova: this.env.PROVA === '1', sveglia: (q) => { this.ctx.waitUntil((q === null ? this.ctx.storage.deleteAlarm() : this.ctx.storage.setAlarm(q)).catch((e) => console.error('sveglia', e))); }, cambia: (accesa) => console.log(`zona ${nome}: ${accesa ? 'accesa' : 'spenta'}`), finita: () => this.butta() }));
  }
  /** in SQLite, dentro alla zona: le scritture diventano vere prima che partano i messaggi verso chi gioca */
  private diario(): Diario {
    const sql = this.ctx.storage.sql, leggi = () => sql.exec<Scritta>('SELECT conto, sessione, chiave, testo, numero, perche FROM diario ORDER BY id').toArray();
    sql.exec('CREATE TABLE IF NOT EXISTS diario (id INTEGER PRIMARY KEY, conto TEXT NOT NULL, sessione TEXT NOT NULL, chiave TEXT NOT NULL, testo TEXT NOT NULL, numero INTEGER NOT NULL, perche TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS foglio (genere TEXT NOT NULL, chiave TEXT NOT NULL, testo TEXT NOT NULL, PRIMARY KEY (genere, chiave)) WITHOUT ROWID');   // bancarelle, compere da lontano, notizie per il mercato
    return { leggi, fogli: (g) => sql.exec<{ chiave: string; testo: string }>('SELECT chiave, testo FROM foglio WHERE genere = ?', g).toArray(), foglio: (g, k) => sql.exec<{ testo: string }>('SELECT testo FROM foglio WHERE genere = ? AND chiave = ?', g, k).toArray()[0]?.testo ?? null,
      scrivi: (l, fogli = []) => this.ctx.storage.transactionSync(() => { for (const f of fogli) if (f.testo === null) sql.exec('DELETE FROM foglio WHERE genere = ? AND chiave = ?', f.genere, f.chiave); else sql.exec('INSERT OR REPLACE INTO foglio VALUES (?, ?, ?)', f.genere, f.chiave, f.testo); for (const s of l) sql.exec('INSERT INTO diario (conto, sessione, chiave, testo, numero, perche) VALUES (?, ?, ?, ?, ?, ?)', s.conto, s.sessione, s.chiave, s.testo, s.numero, s.perche); }), togli: (sessione, finoA) => { sql.exec('DELETE FROM diario WHERE sessione = ? AND numero <= ?', sessione, finoA); } };
  }
  /** una Cripta finita non lascia niente: il suo database si cancella intero. Prima si guarda che sia davvero vuoto */
  private butta() {
    const sql = this.ctx.storage.sql; if (sql.exec('SELECT 1 FROM diario LIMIT 1').toArray().length || sql.exec('SELECT 1 FROM foglio LIMIT 1').toArray().length || this.ctx.getWebSockets().some((w) => w.readyState === 1)) return;
    this.stanza = null; this.ctx.waitUntil(this.ctx.storage.deleteAll().catch((e) => console.error('cripta', e)));
  }
  private filo(ws: WebSocket): Filo {
    let f = this.fili.get(ws);
    if (!f) this.fili.set(ws, (f = { manda: (b) => ws.send(b), sentito: () => this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0, chiudi: (codice, motivo) => { try { ws.close(codice, motivo); } catch { /* già chiuso */ } } }));
    return f;
  }
  async fetch(r: Request): Promise<Response> {
    // Non c'è un limite: chi non ha scelto il canale va dove lo manda l'ingresso (index.ts), chi lo ha scelto entra sempre.
    const auto = !new URL(r.url).pathname.split('/')[3];
    const coppia = new WebSocketPair(), server = coppia[1];
    if (new URL(r.url).searchParams.get('v') !== VERSIONE_RETE) { (server as WebSocket & { accept(): void }).accept(); server.close(CHIUSURA.versione, 'versione'); }
    else { this.ctx.acceptWebSocket(server); (server as FiloServer).serializeAttachment({ auto } satisfies Nota); this.apri().aperta(this.filo(server), auto); }
    return new Response(null, { status: 101, webSocket: coppia[0] } as ResponseInit);
  }
  webSocketMessage(ws: FiloServer, dati: ArrayBuffer | string) {
    const s = this.apri(), f = this.filo(ws); if (this.parlato.has(ws)) return s.messaggio(f, dati);                        // la strada di quasi tutti i messaggi: niente letture dalla nota
    const nota = ws.deserializeAttachment() as Nota | null;
    if (!s.conosce(f)) {
      // L'oggetto si è svegliato da capo. Chi non era ancora entrato prosegue; chi giocava deve rientrare (il mondo non c'è più).
      if (nota?.parlato) return ws.close(CHIUSURA.riparti, 'zona ripartita');
      s.aperta(f, nota?.auto);
    }
    if (!nota?.parlato) ws.serializeAttachment({ auto: !!nota?.auto, parlato: true } satisfies Nota);
    this.parlato.add(ws); return s.messaggio(f, dati);
  }
  webSocketClose(ws: FiloServer, codice: number) { this.stanza?.chiusa(this.filo(ws), codice); }
  webSocketError(ws: FiloServer) { this.stanza?.chiusa(this.filo(ws), 1006); }
  async cede(conto: string, sessione: string, perche: Perche) { return this.apri().cede(conto, sessione, perche); }
  async scollega(conto: string, impronta: string | null) { this.stanza?.scollega(conto, impronta); }
  async silenzia(conto: string, fino: number) { this.stanza?.silenzia(conto, fino); }
  // Chi arriva da un'altra zona non accende questa: se è spenta non c'è nessuno da avvisare.
  async amicoAltrove(r: RigaAltrove, dentro: boolean, a: string[]) { return this.stanza?.altrove?.amicoAltrove(r, dentro, a) ?? []; }
  async amicoTolto(a: string, da: string) { this.stanza?.altrove?.amicoTolto(a, da); }
  async rinominato(vecchio: string, nuovo: string | null) { this.stanza?.rinominato(vecchio, nuovo); }
  async sussurro(da: string, a: string, testo: string, mostra?: CosaMostrata, compagnia?: number): Promise<EsitoSussurro> { return this.stanza?.altrove?.sussurro(da, a, testo, mostra, compagnia) ?? { ok: false, motivo: 'sociale.non_qui' }; }
  async compagnia(l: NotiziaCompagnia[]) { await this.stanza?.compagnia(l); }
  async piazza(l: DettoPiazza[]) { return (await this.stanza?.piazza(l)) ?? []; }
  async compagniaAccetta(a: string, da: string) { return (await this.stanza?.compagniaAccetta(a, da)) ?? false; }
  // La bancarella vive nel database della zona: queste rispondono anche a mondo spento, senza accenderlo.
  async banco(nome: string, id: string) { return this.apri().banchi.banco(nome, id); }
  async bancoAltrove(b: Banco) { this.stanza?.banchi.arriva(b); }
  async bancoPreso(nome: string, id: string) { this.apri().banchi.preso(nome, id); }
  async ordine(o: Ordine) { return this.apri().banchi.ordine(o); }
  async ordineChiuso(id: string) { this.apri().banchi.ordineChiuso(id); }
  /** Suona solo se la zona ha ancora qualcosa da raccontare all'archivio delle Compagnie: com'è finita una guerra, che cosa si è cacciato. Non accende il mondo. */
  async alarm() { await this.apri().svegliata(); }
  async presenti() { return this.stanza?.occupati() ?? 0; }
  async rapporto() { return this.stanza?.rapporto() ?? { accesa: false, giocatori: 0 }; }
}
