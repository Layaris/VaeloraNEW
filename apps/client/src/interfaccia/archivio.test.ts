import { expect, it } from 'vitest';
import type { Evento } from '@vaelora/protocol';

(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= class { observe() {} disconnect() {} };
const tutto: unknown = new Proxy(() => tutto, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : tutto), set: () => true }); (globalThis as { document?: unknown }).document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => tutto }) };
const { Archivio } = await import('./archivio.ts');

it('rientrando dopo che il server è caduto non restano sullo schermo i compagni di prima: se il gruppo c\'è ancora, il server lo rimanda', () => {
  const a = new Archivio(), benvenuto = { t: 'benvenuto', io: 1, ora: 0, mappa: 'valle_lumeria', stato: { nome: 'Aria', borsa: [], indossato: {} } } as unknown as Evento, gruppo = { t: 'gruppo', gruppo: { capo: 1, modo: 'equa', membri: [] } } as unknown as Evento;
  a.evento(benvenuto); a.evento(gruppo); expect(a.gruppo).toBeTruthy(); a.sporco.clear(); a.evento(benvenuto); expect(a.gruppo).toBeNull(); expect(a.sporco.has('gruppo')).toBe(true); a.evento(gruppo); expect(a.gruppo).toBeTruthy();
});

const daCapo = (livello: number) => { const a = new Archivio(); a.evento({ t: 'benvenuto', io: 1, ora: 0, mappa: 'valle_lumeria', stato: { nome: 'Aria', livello, borsa: [], indossato: {}, storia: 0, missioni: [] } } as unknown as Evento); const appare = (id: number, tipo: string, x: number, z: number, l = 1) => a.evento({ t: 'appare', e: { id, tipo, nome: 'x', modello: 'x', livello: l, x, z, dir: 0, vita: 1, vitaMax: 1 } } as unknown as Evento); appare(1, 'giocatore', 0, 0); return { a, appare }; };
it('una Pietra annunciata lontano si ritrova anche dopo che l\'avviso è sparito: si va lì, non in un posto vuoto', () => {
  const { a, appare } = daCapo(10), pietra = (id: number, fase: string, x: number, livello: number, tra?: number) => a.evento({ t: 'pietra', fase, id, x, z: 0, livello, ...(tra && { tra }) } as unknown as Evento);
  expect(a.pietraPiuVicina()).toBeUndefined(); pietra(50, 'annuncio', 400, 12, 13); pietra(51, 'annuncio', 100, 25, 13); a.scorri(60);
  expect(a.pietraPiuVicina()).toMatchObject({ x: 400 });   // quella del 25 è più vicina ma lo butterebbe a terra
  pietra(52, 'impatto', 200, 10); expect(a.pietraPiuVicina()).toMatchObject({ x: 200 }); pietra(52, 'rotta', 200, 10); expect(a.pietraPiuVicina()).toMatchObject({ x: 400 });
  a.evento({ t: 'foto', ora: 61, righe: [{ id: 1, x: 395, z: 0, dir: 0, vita: 1, azione: 'fermo' }] } as unknown as Evento); expect(a.pietraPiuVicina()).toBeUndefined();   // sul posto non c'è: si è spenta
  appare(60, 'pietra', 390, 0, 10); expect(a.pietraPiuVicina()).toMatchObject({ x: 390 });
});
it('un incarico che chiede cinque persone, da soli, va dopo la caccia: il telefono mostra una riga sola', async () => {
  const { daSeguire } = await import('./finestre/storia.ts'), { a } = daCapo(15), pietra = { id: 'borgo_pietra', tipo: 'incarico', livello: 15, passi: [{ cosa: '', fatti: 0, quanti: 1 }], pronta: false }, caccia = { id: 'caccia_15', tipo: 'caccia', livello: 15, passi: [{ cosa: 'x', fatti: 0, quanti: 5 }], pronta: false };
  a.stato!.missioni = [pietra, caccia] as never; a.stato!.storia = 12;
  const ids = () => daSeguire(a).map((k) => k.id); expect(ids()).toEqual(['caccia_15', 'borgo_pietra']);
  a.gruppo = { membri: [1, 2, 3, 4, 5].map((id) => ({ id })) } as never; expect(ids()).toEqual(['borgo_pietra', 'caccia_15']);
});
