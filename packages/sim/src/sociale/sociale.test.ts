import { expect, test } from 'vitest';
import type { Comando, Evento, RigaAmico } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco } from '../mondo/banco.ts';
import { AMICI_MASSIMI } from './index.ts';

function piazza() {
  const b = banco(), a = b.giocatore(0, 0, 20, 'Aria'), c = b.giocatore(3, 0, 20, 'Boro'), d = b.giocatore(6, 0, 20, 'Celio');
  const di = (e: Entita, x: object) => { b.eventi.length = 0; b.sim.comando(e.id, x as Comando); return b.tipo('esito').at(-1) as { ok: boolean; motivo?: string } | undefined; };
  const per = (e: Entita) => b.eventi.filter(({ a: q }) => q !== 'tutti' && (('solo' in q && q.solo === e.id) || ('a' in q && q.a.includes(e.id)))).map((x) => x.ev);
  const elenco = (e: Entita) => { di(e, { t: 'amico', azione: 'elenco' }); return (per(e).at(-1) as { amici: RigaAmico[] }).amici; };
  const stringi = (x: Entita, y: Entita) => { di(x, { t: 'amico', azione: 'chiedi', chi: y.id }); di(y, { t: 'amico', azione: 'accetta', chi: x.id }); };
  const sussurra = (x: Entita, nome: string, testo = 'ciao') => di(x, { t: 'chat', canale: 'privato', a: nome, testo });
  return { b, a, c, d, di, per, elenco, stringi, sussurra };
}
const chat = (l: Evento[]) => l.flatMap((e) => (e.t === 'chat' ? [[e.canale, e.da, e.a, e.testo]] : []));

test('sussurro: lo leggono solo i due, anche con maiuscole diverse; chi non c\'è, io stesso e l\'altro regno no', () => {
  const { b, a, c, d, per, sussurra } = piazza();
  sussurra(a, 'BORO'); expect(chat(per(a))).toEqual([['privato', 'Aria', 'Boro', 'ciao']]); expect(chat(per(c))).toEqual(chat(per(a))); expect(chat(per(d))).toEqual([]);
  expect(sussurra(a, 'Nessuno')!.motivo).toBe('sociale.non_qui'); expect(sussurra(a, 'aria')!.motivo).toBe('non_valida'); d.regno = 'umbrar'; expect(sussurra(a, 'Celio')!.motivo).toBe('sociale.altro_regno'); expect(chat(b.eventi.map((x) => x.ev))).toEqual([]);
});
test('canale del regno: dal livello scritto nei documenti', () => {
  const { b, a, di } = piazza(); a.livello = DATI.sociale.regno.dalLivello - 1; expect(DATI.sociale.regno.dalLivello).toBe(15);
  expect(di(a, { t: 'chat', canale: 'regno', testo: 'x' })!.motivo).toBe('sociale.regno_livello'); const lette = () => chat(b.sim.ritira(a.id)).length; expect(lette()).toBe(0); a.livello++; expect(di(a, { t: 'chat', canale: 'regno', testo: 'x' })).toBeUndefined(); expect(lette()).toBe(1);
});
test('amicizia: si chiede, si accetta, vale per tutti e due; la nota è solo mia; toglierla la toglie a tutti e due', () => {
  const { a, c, d, di, per, elenco, stringi } = piazza();
  expect(di(a, { t: 'amico', azione: 'chiedi', chi: c.id })!.motivo).toBe('sociale.chiesto'); expect(per(c)).toContainEqual({ t: 'amici', invito: { da: a.id, nome: 'Aria', livello: 20 } }); expect(a.g!.stato.amici ?? []).toHaveLength(0);
  expect(di(a, { t: 'amico', azione: 'chiedi', chi: c.id })!.motivo).toBe('sociale.gia_chiesto'); expect(di(d, { t: 'amico', azione: 'accetta', chi: a.id })!.motivo).toBe('sociale.scaduto');
  di(c, { t: 'amico', azione: 'accetta', chi: a.id }); expect(elenco(a)).toEqual([{ nome: 'Boro', stato: 'collegato', id: c.id, livello: 20, classe: 'guerriero', mappa: 'prova', x: 3, z: 0 }]); expect(elenco(c)[0]!.nome).toBe('Aria');
  expect(di(a, { t: 'amico', azione: 'chiedi', chi: c.id })!.motivo).toBe('sociale.gia_amici'); di(a, { t: 'amico', azione: 'nota', nome: 'boro', nota: 'cura bene' }); expect(elenco(a)[0]!.nota).toBe('cura bene'); expect(elenco(c)[0]!.nota).toBeUndefined();
  stringi(a, d); expect(elenco(a)).toHaveLength(2); di(c, { t: 'amico', azione: 'togli', nome: 'Aria' }); expect(elenco(c)).toHaveLength(0); expect(elenco(a).map((x) => x.nome)).toEqual(['Celio']);
});
test('due che si chiedono a vicenda sono subito amici; un rifiuto ferma le richieste per un po\'', () => {
  const { b, a, c, d, di, elenco } = piazza();
  di(a, { t: 'amico', azione: 'chiedi', nome: 'Boro' }); di(c, { t: 'amico', azione: 'chiedi', nome: 'Aria' }); expect(elenco(a)).toHaveLength(1); expect(elenco(c)).toHaveLength(1);
  di(a, { t: 'amico', azione: 'chiedi', chi: d.id }); di(d, { t: 'amico', azione: 'rifiuta', chi: a.id }); expect(b.tipo('esito').at(-1)).toMatchObject({ motivo: 'sociale.rifiutato' }); expect(di(a, { t: 'amico', azione: 'chiedi', chi: d.id })!.motivo).toBe('sociale.rifiutato_da_poco');
  b.avanza(21); expect(di(a, { t: 'amico', azione: 'chiedi', chi: d.id })!.motivo).toBe('sociale.chiesto'); b.avanza(61); expect(di(d, { t: 'amico', azione: 'accetta', chi: a.id })!.motivo).toBe('sociale.scaduto');
});
test('gli amici sanno chi entra, chi esce e chi è assente; chi mi ha tolto mentre non c\'ero sparisce anche da me', () => {
  const { b, a, c, di, per, elenco, stringi, sussurra } = piazza(); stringi(a, c); const stato = () => (per(a).filter((e) => e.t === 'amici').at(-1) as { amici: RigaAmico[] } | undefined)?.amici[0]!.stato;
  di(c, { t: 'assente', si: true }); expect(stato()).toBe('assente'); sussurra(a, 'Boro'); expect(per(a)).toContainEqual({ t: 'annuncio', chiave: 'sociale.e_assente', valori: { nome: 'Boro' } });
  b.eventi.length = 0; const salvato = b.sim.esci(c.id)!; expect(stato()).toBe('scollegato'); expect(salvato.stato.amici).toEqual([{ nome: 'Aria' }]);
  b.eventi.length = 0; const nuovo = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome: 'Boro', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, salvato))!; expect(stato()).toBe('collegato'); expect(nuovo.g!.stato.assente).toBeUndefined();
  const via = b.sim.esci(nuovo.id)!; di(a, { t: 'amico', azione: 'togli', nome: 'Boro' }); const torna = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome: 'Boro', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, via))!; expect(elenco(torna)).toEqual([]);
});
test('richieste: da tutti, solo da amici, da nessuno; chi ho bloccato non mi raggiunge mai', () => {
  const { b, a, c, d, di, stringi, sussurra, elenco } = piazza(); stringi(a, c);
  const prova = (da: Entita) => ({ scambio: di(da, { t: 'scambio', azione: 'chiedi', chi: a.id })!.motivo, gruppo: di(da, { t: 'gruppo', azione: 'invita', chi: a.id })!.motivo, duello: di(da, { t: 'duello', azione: 'proponi', chi: a.id })!.motivo, sussurri: sussurra(da, 'Aria')?.motivo });
  const cose = ['scambio', 'gruppo', 'duello', 'sussurri'] as const, tutte = (v: string) => { for (const cosa of [...cose, 'amicizia']) di(a, { t: 'richieste', cosa, da: v }); }, no = Object.fromEntries(cose.map((k) => [k, 'sociale.non_accetta']));
  expect(Object.values(prova(d))).not.toContain('sociale.non_accetta'); b.avanza(61); tutte('amici'); expect(prova(d)).toEqual(no); expect(Object.values(prova(c))).not.toContain('sociale.non_accetta'); expect(di(d, { t: 'amico', azione: 'chiedi', chi: a.id })!.motivo).toBe('sociale.non_accetta');
  b.avanza(61); tutte('nessuno'); expect(prova(c)).toEqual(no); tutte('tutti'); expect(a.g!.stato.richieste).toEqual({}); b.sim.ignora(a.id, ['boro']); expect(prova(c)).toEqual(no); b.sim.ignora(a.id, []); expect(sussurra(c, 'Aria')).toBeUndefined(); expect(elenco(a)).toHaveLength(1);
});
test('guardare l\'equipaggiamento: i pezzi indossati, mai la borsa; si può spegnere; da troppo lontano no', () => {
  const { b, a, c, di, per } = piazza(); b.m.s.oggetti.dai(c, b.m.s.oggetti.crea('collana_1')); di(a, { t: 'osserva', chi: c.id }); const o = per(a).find((e) => e.t === 'osservato') as Extract<Evento, { t: 'osservato' }>;
  expect(o).toMatchObject({ chi: c.id, nome: 'Boro', livello: 20, classe: 'guerriero' }); expect(o.indossato.arma!.id).toBe('spada_1'); expect(JSON.stringify(o)).not.toContain('collana_1'); expect(o.indossato.arma).not.toBe(c.g!.stato.indossato.arma);
  di(c, { t: 'richieste', cosa: 'osserva', da: 'nessuno' }); expect(di(a, { t: 'osserva', chi: c.id })!.motivo).toBe('sociale.non_si_fa_guardare'); expect(di(c, { t: 'richieste', cosa: 'osserva', da: 'amici' })!.motivo).toBe('non_valida');
  di(c, { t: 'richieste', cosa: 'osserva', da: 'tutti' }); c.x = 200; expect(di(a, { t: 'osserva', chi: c.id })!.motivo).toBe('sociale.non_si_vede'); expect(di(a, { t: 'osserva', chi: 9999 })!.motivo).toBe('sociale.non_si_vede');
});
test('guardare l\'equipaggiamento: chi è sotto il Velo non si vede, tranne per i suoi', () => {
  const { b, a, c, d, di, per } = piazza(); d.regno = d.g!.stato.regno = 'umbrar'; const guarda = (e: Entita) => { const r = di(e, { t: 'osserva', chi: c.id }); return r?.motivo ?? (per(e).some((x) => x.t === 'osservato') ? 'visto' : 'niente'); };
  expect(guarda(d)).toBe('visto'); b.m.s.combattimento.effetto(c, { id: 'velo', durata: 3, da: c }); expect(guarda(d)).toBe('sociale.non_si_vede'); expect(guarda(a)).toBe('visto'); di(c, { t: 'richieste', cosa: 'osserva', da: 'nessuno' }); expect(guarda(d)).toBe('sociale.non_si_vede'); di(c, { t: 'richieste', cosa: 'osserva', da: 'tutti' }); b.avanza(4); expect(guarda(d)).toBe('visto');
});
test('l\'elenco ha un tetto tecnico', () => {
  const { a, c, di } = piazza(); a.g!.stato.amici = Array.from({ length: AMICI_MASSIMI }, (_, i) => ({ nome: 'Amico' + i })); expect(di(a, { t: 'amico', azione: 'chiedi', chi: c.id })!.motivo).toBe('sociale.troppi_amici'); expect(di(c, { t: 'amico', azione: 'chiedi', chi: a.id })!.motivo).toBe('sociale.troppi_amici_altro');
});
test('mostrare in chat: oggetto, posto, gruppo e mostro come li vede il server; niente se non è mio o è lontano', () => {
  const { b, a, c, di } = piazza(), o = { ...structuredClone(a.g!.stato.indossato.arma!), piu: 5 }; a.g!.stato.borsa[7] = o; o.uid = 'mia-1';
  const dico = (mostra: unknown, canale = 'vicini') => { di(a, { t: 'chat', canale, testo: 'ecco [cosa]', mostra, ...(canale === 'privato' && { a: 'Boro' }) }); return b.sim.ritira(a.id).filter((e) => e.t === 'chat').at(-1) as Extract<Evento, { t: 'chat' }>; };
  expect(dico({ cosa: 'oggetto', uid: 'mia-1' })).toMatchObject({ testo: 'ecco [cosa]', mostra: { oggetto: { id: o.id, piu: 5 } } }); expect(dico({ cosa: 'oggetto', uid: 'mia-1' }, 'privato').mostra?.oggetto?.uid).toBe('mia-1'); expect(dico({ cosa: 'oggetto', uid: 'altrui' })).not.toHaveProperty('mostra');
  a.x = 12.4; expect(dico({ cosa: 'posizione' }).mostra).toEqual({ posto: { mappa: b.m.mappa.id, x: 12, z: 0 } }); expect(dico({ cosa: 'gruppo' })).not.toHaveProperty('mostra');
  di(a, { t: 'gruppo', azione: 'invita', chi: c.id }); di(c, { t: 'gruppo', azione: 'accetta', chi: a.id }); expect(dico({ cosa: 'gruppo' }).mostra).toEqual({ gruppo: { capo: a.id, nome: 'Aria', membri: 2 } });
  const l = b.m.s.mostri.crea('orso_bruno', 20, 0); expect(dico({ cosa: 'mostro', chi: l.id }).mostra?.mostro).toMatchObject({ nome: l.nome, x: 20 }); l.x = 200; expect(dico({ cosa: 'mostro', chi: l.id })).not.toHaveProperty('mostra'); expect(dico({ cosa: 'mostro', chi: c.id })).not.toHaveProperty('mostra');
});
