// Quello che ha trovato la prova di carico (tools/b/prova-carico.mjs), un difetto alla volta: il gruppo dopo una zona caduta, i telefoni spenti che lasciavano fantasmi.
import { expect, test } from 'vitest';
import { creaDecodificatore, scriviComando } from '@vaelora/sim/src/codifica/index.ts';
import type { Filo } from './stanza.ts';
import { accese, dentro, eroe, linea, regno, respira, V1 } from './banco-prova.ts';

test('la zona cade cinque secondi dopo che il gruppo si è fatto: chi rientra ritrova i compagni, chi era appena uscito dal gruppo no', async () => {
  const r = regno(), z = r.zona(V1), nomi = ['Aria', 'Boro', 'Ciro'], g = await Promise.all(nomi.map(() => r.ospite())), l = []; for (const [i, n] of nomi.entries()) l.push(await dentro(z, n, g[i]!)); await respira(61_000);
  for (const i of [1, 2]) { l[0]!.invia({ t: 'gruppo', azione: 'invita', chi: eroe(nomi[i]!).id }); await respira(200); l[i]!.invia({ t: 'gruppo', azione: 'accetta', chi: eroe('Aria').id }); await respira(200); }
  await respira(3000); l[2]!.invia({ t: 'gruppo', azione: 'esci' }); await respira(5000); const nuova = r.cade(V1), q = []; for (const [i, n] of nomi.entries()) { q.push(await dentro(nuova, n, g[i]!)); await respira(1000); }
  const gruppo = accese.at(-1)!.mondo.s.gruppo; expect(gruppo.membri(eroe('Boro')).map((e) => e.nome).sort()).toEqual(['Aria', 'Boro']); expect(gruppo.stato(eroe('Boro'))!.capo).toBe(eroe('Aria').id); expect(gruppo.stato(eroe('Ciro'))).toBeNull();
  expect(q[0]!.eventi.filter((e) => e.t === 'gruppo').at(-1)).toMatchObject({ gruppo: { membri: [{ nome: 'Aria' }, { nome: 'Boro' }] } });
});

test('un telefono spento non lascia un fantasma: dopo cento secondi muti la linea è caduta, dopo altri trenta il personaggio è fuori; chi batte ancora resta', async () => {
  const r = regno(), z = r.zona(V1), g = await r.ospite(), altro = await r.ospite(); let batte = Date.now(), chiuso = 0; const leggi = creaDecodificatore();
  const filo: Filo = { manda: (b) => void leggi(b.slice().buffer), sentito: () => batte, chiudi: (c) => { chiuso = c; } }; z.aperta(filo); z.messaggio(filo, scriviComando({ t: 'entra', nome: 'Aria', classe: 'ninja', corpo: 'f', regno: 'solenne', gettone: g }).slice().buffer); await respira(200); await dentro(z, 'Boro', altro);
  for (let i = 0; i < 4; i++) { await respira(60_000); batte = Date.now(); } expect(z.rapporto()).toMatchObject({ giocatori: 2, linee: 2 });              // fermo, ma la scheda nascosta batte una volta al minuto
  await respira(95_000); expect(z.rapporto().linee).toBe(2); await respira(6000); expect(z.rapporto()).toMatchObject({ giocatori: 2, linee: 1 }); expect(chiuso).toBeGreaterThan(0); await respira(31_000); expect(z.rapporto().giocatori).toBe(1);
  const b = linea(z); await b.entra('Aria', g); await respira(300); expect(eroe('Aria')).toBeTruthy(); expect(b.chiuso).toBeNull(); expect(await r.conto(g).controlla()).toEqual([]);
});
