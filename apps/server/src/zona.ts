// Durable Object di una zona (mappa + canale). Qui c'è solo l'attacco a Cloudflare: il gioco sta in stanza.ts e in packages/sim.
//
// Che cosa dorme e che cosa no. I WebSocket sono accettati con la Hibernation API (ctx.acceptWebSocket): restano collegati anche
// quando l'oggetto dorme, e il battito ha risposta automatica senza svegliarlo. MA un setTimeout in attesa impedisce il sonno:
// finché c'è almeno un personaggio nel mondo il timer della simulazione gira e la durata si paga. L'ibernazione serve quindi a chi è
// collegato ma non ancora entrato, e alla zona appena svuotata: senza personaggi non c'è nessun timer, e dopo circa 10 secondi
// l'oggetto dorme e non costa più niente. (developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle)
import { DurableObject, type FiloServer, type StatoOggetto } from 'cloudflare:workers';
import { BATTITO, CHIUSURA, VERSIONE_RETE } from '@vaelora/sim/src/codifica/index.ts';
import { DOVE, type Ambiente, type Perche } from './ambiente.ts';
import { creaStanza, type Filo, type Stanza } from './stanza.ts';

/** Quello che un collegamento ricorda anche se l'oggetto dorme. */
interface Nota { auto: boolean; parlato?: boolean }

export class Zona extends DurableObject<Ambiente> {
  private stanza: Stanza | null = null;
  private fili = new WeakMap<WebSocket, Filo>();
  constructor(ctx: StatoOggetto, env: Ambiente) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(BATTITO.domanda, BATTITO.risposta)); }

  /** Il nome dell'oggetto è "mappa/canale". */
  private apri(): Stanza {
    const nome = this.ctx.id.name ?? 'valle_lumeria/1';
    return (this.stanza ??= creaStanza({ nome, mappa: nome.split('/')[0], massimo: +this.env.GIOCATORI_PER_CANALE || 100, seme: () => crypto.getRandomValues(new Uint32Array(1))[0], conto: (id) => this.env.CONTO.getByName(id, DOVE), cambia: (accesa) => console.log(`zona ${nome}: ${accesa ? 'accesa' : 'spenta'}`) }));
  }
  private filo(ws: WebSocket): Filo {
    let f = this.fili.get(ws);
    if (!f) this.fili.set(ws, (f = { manda: (b) => ws.send(b), chiudi: (codice, motivo) => { try { ws.close(codice, motivo); } catch { /* già chiuso */ } } }));
    return f;
  }
  async fetch(r: Request): Promise<Response> {
    // Pieno conta chi gioca, non chi ha solo aperto il collegamento. Chi chiede proprio questo canale entra lo stesso: forse il suo personaggio
    // è ancora qui, e se non c'è posto glielo dice la stanza.
    const auto = !new URL(r.url).pathname.split('/')[3];
    if (auto && this.apri().occupati() >= (+this.env.GIOCATORI_PER_CANALE || 100)) return new Response('canale pieno', { status: 503 });
    const coppia = new WebSocketPair(), server = coppia[1];
    if (new URL(r.url).searchParams.get('v') !== VERSIONE_RETE) { (server as WebSocket & { accept(): void }).accept(); server.close(CHIUSURA.versione, 'versione'); }
    else { this.ctx.acceptWebSocket(server); (server as FiloServer).serializeAttachment({ auto } satisfies Nota); this.apri().aperta(this.filo(server), auto); }
    return new Response(null, { status: 101, webSocket: coppia[0] } as ResponseInit);
  }
  webSocketMessage(ws: FiloServer, dati: ArrayBuffer | string) {
    const s = this.apri(), f = this.filo(ws), nota = ws.deserializeAttachment() as Nota | null;
    if (!s.conosce(f)) {
      // L'oggetto si è svegliato da capo. Chi non era ancora entrato prosegue; chi giocava deve rientrare (il mondo non c'è più).
      if (nota?.parlato) return ws.close(CHIUSURA.riparti, 'zona ripartita');
      s.aperta(f, nota?.auto);
    }
    if (!nota?.parlato) ws.serializeAttachment({ auto: !!nota?.auto, parlato: true } satisfies Nota);
    return s.messaggio(f, dati);
  }
  webSocketClose(ws: FiloServer, codice: number) { this.stanza?.chiusa(this.filo(ws), codice); }
  webSocketError(ws: FiloServer) { this.stanza?.chiusa(this.filo(ws), 1006); }
  async cede(conto: string, sessione: string, perche: Perche) { return this.stanza?.cede(conto, sessione, perche) ?? { ok: true as const, scheda: null }; }
  async rapporto() { return this.stanza?.rapporto() ?? { accesa: false, giocatori: 0 }; }
}
