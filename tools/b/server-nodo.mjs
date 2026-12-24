// La stessa stanza del server (apps/server/src/stanza.ts) su Node, senza Cloudflare e senza salvare niente: serve solo a misurare con più collegamenti veri
// di quanti ne regga wrangler in locale, che da solo si ferma tra i 400 e gli 800 anche con un server che non fa niente.
//   node tools/b/server-nodo.mjs 8821     poi: node tools/b/giocatori-finti.mjs ws://127.0.0.1:8821 1000 60 --processi=2 --leggeri
import { createServer } from 'node:http'; import { WebSocketServer } from 'ws'; // arriva con wrangler
import { creaStanza } from '../../apps/server/src/stanza.ts'; import { BATTITO } from '../../packages/sim/src/codifica/index.ts';
const porta = +(process.argv[2] ?? 8821), z = creaStanza({ nome: 'valle_lumeria/1', mappa: 'valle_lumeria', prova: true, seme: () => 5, conto: () => ({ prendi: async () => ({ ok: true, scheda: null, mutoFino: 0, bloccati: [] }), salva: async () => true, vale: async () => 'prova', blocca: async () => [] }) });
const http = createServer((r, s) => { s.setHeader('Content-Type', 'application/json'); s.end(JSON.stringify({ ...z.rapporto(), cpu: process.cpuUsage(), mb: process.memoryUsage().rss / 1e6, mucchio: process.memoryUsage().heapUsed / 1e6 })); });
new WebSocketServer({ server: http, perMessageDeflate: false }).on('connection', (ws) => {
  ws.binaryType = 'nodebuffer'; const filo = { manda: (b) => ws.send(b), chiudi: (c, m) => ws.close(c, m) }; z.aperta(filo, true);
  ws.on('message', (d, binario) => { if (!binario) { if (String(d) === BATTITO.domanda) ws.send(BATTITO.risposta); return; } void z.messaggio(filo, d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)); }); ws.on('close', (c) => z.chiusa(filo, c)); ws.on('error', () => {});
});
http.listen(porta, '127.0.0.1', () => console.log('stanza su Node, porta', porta));
