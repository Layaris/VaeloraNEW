// Dichiarazioni minime di quello che usiamo della piattaforma. I tipi ufficiali (@cloudflare/workers-types) sono globali e
// si scontrano con quelli del browser nel tsconfig comune. Fonte: developers.cloudflare.com/durable-objects/api, letta il 24/12/2026.
declare module 'cloudflare:workers' {
  export interface Cursore<R> { toArray(): R[]; one(): R; rowsWritten: number }
  export interface FiloServer extends WebSocket { serializeAttachment(v: unknown): void; deserializeAttachment(): unknown }
  export interface StatoOggetto {
    id: { name?: string; toString(): string };
    storage: { sql: { exec<R = Record<string, unknown>>(sql: string, ...valori: (string | number | null)[]): Cursore<R> }; transactionSync<R>(f: () => R): R; deleteAll(): Promise<void>; /** una sola sveglia per oggetto: quando suona si chiama alarm(), anche se l'oggetto dormiva. Se alarm() lancia, la piattaforma la richiama */ setAlarm(quando: number): Promise<void>; getAlarm(): Promise<number | null>; deleteAlarm(): Promise<void> };
    acceptWebSocket(ws: WebSocket, etichette?: string[]): void;
    getWebSockets(etichetta?: string): FiloServer[];
    setWebSocketAutoResponse(coppia?: unknown): void;
    getWebSocketAutoResponseTimestamp(ws: WebSocket): Date | null;
    waitUntil(p: Promise<unknown>): void;
  }
  export class DurableObject<E = unknown> { protected ctx: StatoOggetto; protected env: E; constructor(ctx: StatoOggetto, env: E); }
}
declare class WebSocketPair { 0: WebSocket; 1: WebSocket }
declare class WebSocketRequestResponsePair { constructor(domanda: string, risposta: string); }
