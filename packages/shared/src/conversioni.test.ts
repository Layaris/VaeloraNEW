import { expect, test } from 'vitest';
import { classeInChiave, converti, convertiTesto, DATI, voceCatalogo } from './index.ts';

const [vecchia, nuova] = Object.entries(DATI.conversioni.classi)[0]!;
test('un salvataggio con il nome vecchio della classe si legge con quello nuovo, e la sua chiave non cambia', () => {
  const s = { stato: { nome: vecchia + ' il Prode', classe: vecchia, via: 'via_lama_oscura' } }; expect(converti(s)).toEqual({ stato: { nome: vecchia + ' il Prode', classe: nuova, via: 'via_lama_oscura' } });
  expect(classeInChiave(nuova)).toBe(vecchia); expect(classeInChiave('ninja')).toBe('ninja'); for (const c of DATI.classi.classi) expect(Object.keys(DATI.conversioni.classi)).not.toContain(c.id);
});
test('senza niente da cambiare torna proprio quello che ha ricevuto', () => { const s = { classe: 'ninja', borsa: [null, { id: 'spada_5' }] }; expect(converti(s)).toBe(s); expect(converti(undefined)).toBe(undefined); expect(convertiTesto('null')).toBe('null'); });
test('ogni oggetto vecchio diventa uno che esiste, con lo stesso posto, livello e ingombro; quelli vecchi non ci sono più', () => {
  for (const [v, n] of Object.entries(DATI.conversioni.oggetti as Record<string, string>)) for (const { livello } of DATI.oggetti.serie) {
    const o = { uid: 'u1', id: `${v}_${livello}`, quanti: 1, piu: 7, rarita: 'raro', livello, incisioni: [{ tipo: 'critico %', valore: 3 }] }; expect(() => voceCatalogo(o.id)).toThrow(); expect(converti(o)).toEqual({ ...o, id: `${n}_${livello}` });
    expect(voceCatalogo(`${n}_${livello}`)).toMatchObject({ posto: 'arma', serie: livello, livello });
  }
});
