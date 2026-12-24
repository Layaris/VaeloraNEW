// La stanza del server provata senza Cloudflare: un conto finto in memoria e fili finti. Cerca richieste che spariscono senza risposta.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { Comando, Evento } from '@vaelora/protocol';
import { CHIUSURA, creaDecodificatore, scriviComando } from '@vaelora/sim/src/codifica/index.ts';
import { creaStanza } from '../../apps/server/src/stanza.ts';

const dorme = (ms: number) => new Promise((s) => setTimeout(s, ms));
function banco() {
  const schede = new Map<string, string>();
  const stanza = creaStanza({ nome: 'valle_lumeria/1', mappa: 'valle_lumeria', prova: true, seme: () => 7, conto: (id) => ({ prendi: async ({ chiave }) => ({ ok: true, scheda: schede.has(id + chiave) ? JSON.parse(schede.get(id + chiave)!) : null, mutoFino: 0, bloccati: [] }), vale: async () => null, blocca: async () => [], salva: async (_s, chiave, testo) => { if (testo) schede.set(id + chiave, testo); return true; } }) });
  return {
    schede, stanza,
    async collega(nome: string, gettone: string) {
      const eventi: Evento[] = [], leggi = creaDecodificatore(); let chiuso = 0;
      const filo = { manda: (b: Uint8Array<ArrayBuffer>) => { eventi.push(...leggi(b)); }, chiudi: (c: number) => { chiuso = c; } };
      stanza.aperta(filo); const invia = (c: Comando) => stanza.messaggio(filo, scriviComando(c).buffer); invia({ t: 'entra', nome, classe: 'guerriero', corpo: 'm', regno: 'solenne', gettone });
      for (let k = 0; k < 40 && !eventi.some((e) => e.t === 'benvenuto'); k++) await dorme(25);
      return { eventi, invia, esci: () => stanza.chiusa(filo, CHIUSURA.esco), get chiuso() { return chiuso; } };
    },
  };
}
test('ogni operazione della borsa e dei negozi riceve una risposta, anche se arrivano in fretta', async () => {
  const b = banco(), c = await b.collega('Svelto', 'a'.repeat(43)); expect(c.eventi.some((e) => e.t === 'benvenuto')).toBe(true);
  const op = Array.from({ length: 8 }, (_, i) => 'op' + i); for (const o of op) c.invia({ t: 'vendi', op: o, casella: 40, quanti: 1 }); await dorme(500);
  const risposte = new Set(c.eventi.flatMap((e) => (e.t === 'esito' ? [e.op] : []))); c.esci(); await dorme(300);
  expect(op.filter((o) => !risposte.has(o))).toEqual([]);
});
test('chi esce lascia la scheda nel conto e la zona si spegne', async () => {
  const b = banco(), c = await b.collega('Uscente', 'b'.repeat(43)); c.esci(); await dorme(400);
  expect(b.schede.size).toBe(1); expect(b.stanza.rapporto().accesa).toBe(false); expect(b.stanza.rapporto().timer).toBe(false);
});
test('ogni motivo per cui il server chiude ha un testo: chi gioca deve sapere perché si è fermato tutto', () => {
  const testi = JSON.parse(readFileSync(new URL('../../content/testi/it.json', import.meta.url), 'utf8')) as { rete?: { chiusa?: Record<string, string>; canale?: Record<string, string> } };
  const motivi = [...Object.keys(CHIUSURA).filter((k) => k !== 'esco' && k !== 'riparti' && k !== 'torna'), 'nome', 'gettone', 'troppi_personaggi'];
  expect(motivi.filter((k) => !testi.rete?.chiusa?.[k])).toEqual([]);
  // 'torna' non chiude il gioco: riporta sul canale di prima e lo dice con un annuncio
  expect(['presto', 'combattimento'].filter((k) => !testi.rete?.canale?.[k])).toEqual([]);
});
