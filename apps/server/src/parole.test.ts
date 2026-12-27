// Il filtro delle parole e i nomi riservati visti da chi gioca: decide il server, in tutti i posti dove un altro può leggere.
import type { Comando, Evento } from '@vaelora/protocol';
import { expect, test } from 'vitest';
import { cosa, dentro, eroe, linea, regno, respira } from './banco-prova.ts';

const P = 'porto_franco/1', P2 = 'porto_franco/2'; type Linea = ReturnType<typeof linea>;
const chat = (l: Linea) => l.eventi.filter((e): e is Extract<Evento, { t: 'chat' }> => e.t === 'chat').map((e) => e.testo), esito = (l: Linea, op: string) => l.eventi.find((e): e is Extract<Evento, { t: 'esito' }> => e.t === 'esito' && e.op === op);

test('un personaggio nuovo con un nome vietato o riservato non nasce, e chi gioca sa perché; il nome resta libero', async () => {
  const r = regno(), z = r.zona(), g = await r.ospite();
  for (const [nome, motivo] of [['Cazzone', 'nome_vietato'], ['C4zz0ne', 'nome_vietato'], ['GM Paolo', 'nome_riservato'], ['Re Sepolto', 'nome_riservato'], ['Vaelora', 'nome_riservato'], ['R4miro', 'nome_riservato']] as const) {
    const l = linea(z); await l.entra(nome, g); await respira(200); expect(l.chiuso, nome).toEqual({ codice: expect.any(Number), motivo }); expect(z.rapporto().giocatori).toBe(0);
  }
  const l = await dentro(z, 'Cassandra', g); expect(l.chiuso).toBeNull(); expect(eroe('Cassandra')).toBeTruthy();
});

test('chi aveva già quel nome continua a giocare', async () => {
  const r = regno(), z = r.zona(), g = await r.ospite(), l = await dentro(z, 'Aria', g); l.cade(4000); await respira(1000);
  // un nome preso prima che la regola ci fosse
  const c = r.conto(g) as unknown as { sql(t: string): { scheda: string }[] }, s = JSON.parse(c.sql('SELECT scheda FROM personaggio')[0]!.scheda); s.salvato.stato.nome = 'Ramiro'; (c as unknown as { scrivi(k: string, s: unknown): void }).scrivi('ninja/ramiro', s);
  const dopo = await dentro(z, 'Ramiro', g); expect(dopo.chiuso).toBeNull(); expect(eroe('Ramiro')).toBeTruthy();
});

test('chat, sussurri, cartelli e annunci: la parola arriva coperta a tutti, anche a chi l\'ha scritta; chi legge le segnalazioni vede la frase intera', async () => {
  const r = regno({ mappe: true }), z = r.zona(P), a = await dentro(z, 'Aria', await r.ospite('a')), b = await dentro(z, 'Boro', await r.ospite('b')), c = await dentro(r.zona(P2), 'Ciro', await r.ospite('c')), dice = async (x: object, ms = 1600) => { a.invia(x as Comando); await respira(ms); };
  for (const [i, n] of ['Aria', 'Boro'].entries()) { const e = eroe(n, undefined) ?? [...(await import('./banco-prova.ts')).accese].flatMap((s) => [...s.mondo.giocatori.values()]).find((g) => g.nome === n)!; e.x = i * 3; e.z = 30; e.livello = e.g!.stato.livello = 30; } await respira(200);
  await dice({ t: 'chat', canale: 'vicini', testo: 'che c4zz0 fai?' }); await dice({ t: 'chat', canale: 'privato', a: 'Boro', testo: 'sei uno s t r o n z o' }); await dice({ t: 'chat', canale: 'regno', testo: 'merda che drop' }); await dice({ t: 'chat', canale: 'commercio', testo: 'penne e cazzuole a 100' });
  for (const l of [a, b]) expect(chat(l)).toEqual(['che ***** fai?', 'sei uno * * * * * * *', '***** che drop', 'penne e cazzuole a 100']);
  await dice({ t: 'chat', canale: 'privato', a: 'Ciro', testo: 'vaffanculo' }); expect(chat(c)).toEqual(['**********']);                    // da un canale all'altro
  const io = [...(await import('./banco-prova.ts')).accese].flatMap((s) => [...s.mondo.giocatori.values()]).find((g) => g.nome === 'Aria')!; io.g!.stato.borsa[0] = cosa(); await dice({ t: 'bancarella', op: 'apri-1', azione: 'apri', scritta: 'Spade del cazzo', banco: 0, colore: 0, merce: [{ casella: 0, quanti: 1, prezzo: 5 }] });
  expect(esito(a, 'apri-1')?.ok).toBe(true); expect(io.g!.stato.bancarella!.scritta).toBe('Spade del *****'); expect(b.eventi.some((e) => e.t === 'appare' && e.e.nome === 'Spade del *****')).toBe(true); expect(JSON.stringify([a.eventi, b.eventi, c.eventi])).not.toMatch(/cazzo|c4zz0|stronz|vaffa|merda/);
  await dice({ t: 'gruppo', azione: 'invita', chi: [...b.eventi].find((e) => e.t === 'benvenuto')!.io }); const di = io.id; b.invia({ t: 'gruppo', azione: 'accetta', chi: di }); await respira(300); await dice({ t: 'cerca', azione: 'annuncia', testo: 'gruppo di merda', attivita: 'caccia', da: 1, a: 99 }); b.invia({ t: 'cerca', azione: 'elenco' }); await respira(300);
  const annunci = JSON.stringify(b.eventi.filter((e) => e.t === 'ricerca_gruppo')); expect(annunci).toContain('gruppo di *****'); expect(annunci).not.toContain('merda');
  b.invia({ t: 'segnala', op: 'segna-1', nome: 'Aria', perche: 'insulti' }); await respira(300); expect(r.segnalazioni[0]!.messaggi.map((m) => m.testo)).toContain('che c4zz0 fai?'); expect(r.segnalazioni[0]!.messaggi.map((m) => m.testo)).toContain('sei uno s t r o n z o');
});

test('un famiglio o un cavallo non prende un nome offensivo: si dice perché, e la stessa richiesta può riprovare', async () => {
  const r = regno(), z = r.zona(), l = await dentro(z, 'Aria', await r.ospite());
  for (const c of [{ t: 'famiglio', azione: 'nome', uid: 'x' }, { t: 'stalliere', fai: 'nome' }] as const) { const op = 'nome-' + c.t; l.invia({ ...c, op, nome: 'Merdina' } as Comando); await respira(200); expect(esito(l, op)).toMatchObject({ ok: false, motivo: 'nome_vietato' }); l.eventi.length = 0; l.invia({ ...c, op, nome: 'Fuffi' } as Comando); await respira(200); expect(esito(l, op)?.motivo).not.toBe('nome_vietato'); expect(esito(l, op)).toBeTruthy(); }
});
