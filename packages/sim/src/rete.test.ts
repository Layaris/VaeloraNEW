// Il client in rete davanti a un server finto: dove si ricollega quando il personaggio è in un altro canale (docs/21.8).
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Evento } from '@vaelora/protocol';
import { CHIUSURA, creaCodificatore } from './codifica/index.ts';
import { creaTrasportoRete } from './rete.ts';

const g = globalThis as { WebSocket: unknown }, Vero = g.WebSocket;
class Finto { static tutti: Finto[] = []; readyState = 1; onopen?: () => void; onmessage?: (m: { data: unknown }) => void; onclose?: (e: { code: number; reason: string }) => void; mandati: unknown[] = []; constructor(public url: string) { Finto.tutti.push(this); } send(x: unknown) { this.mandati.push(x); } close() { this.readyState = 3; }
  chiudi(code: number, reason = '') { this.readyState = 3; this.onclose?.({ code, reason }); }
  dentro() { this.onopen?.(); this.onmessage?.({ data: creaCodificatore()([{ t: 'benvenuto', io: 1, ora: 1, mappa: 'valle_lumeria', seme: 1, stato: { nome: 'Aria', borsa: [], indossato: {} } as never }]).slice().buffer }); } }
beforeEach(() => { vi.useFakeTimers(); Finto.tutti = []; g.WebSocket = Finto; }); afterEach(() => { vi.useRealTimers(); g.WebSocket = Vero; });
const ultimo = () => Finto.tutti.at(-1)!, dove = () => new URL(ultimo().url).pathname;
function gioca(url = 'ws://prova/zona') { const note: string[] = [], stati: string[] = [], r = creaTrasportoRete(url, { gettone: 'a'.repeat(32), stato: (s) => stati.push(s) }); r.allaRicezione((e: Evento) => { if (e.t === 'annuncio') note.push(e.chiave); }); return { r, note, stati, entra: () => r.invia({ t: 'entra', nome: 'Aria', classe: 'ninja', corpo: 'f', regno: 'solenne' }) }; }

test('il server dice in quale canale è il personaggio: il client ci va da solo, e resta lì anche dopo una caduta', () => {
  const p = gioca(); p.entra(); ultimo().onopen?.(); ultimo().chiudi(CHIUSURA.torna, 'resta:valle_lumeria/2'); vi.advanceTimersByTime(10); expect(dove()).toBe('/zona/valle_lumeria/2'); expect(ultimo().url).toContain('v='); expect(p.note).toEqual([]);
  ultimo().dentro(); expect(p.stati.at(-1)).toBe('collegato'); ultimo().chiudi(1006); vi.advanceTimersByTime(10); expect(dove()).toBe('/zona/valle_lumeria/2'); p.r.chiudi();
});
test('cambio rifiutato: si torna dove si era e si legge perché, una volta sola', () => {
  const p = gioca('ws://prova/zona/valle_lumeria/3'); p.entra(); for (let i = 0; i < 3; i++) { ultimo().chiudi(CHIUSURA.torna, 'combattimento:valle_lumeria/1'); vi.advanceTimersByTime(12_000); expect(dove()).toBe('/zona/valle_lumeria/1'); }
  expect(p.note.filter((x) => x === 'rete.canale.combattimento')).toHaveLength(1); p.r.chiudi();
});
test('se il canale indicato non risponde o è pieno si riprova dalla porta principale; un indirizzo strano si ignora', () => {
  const p = gioca(); p.entra(); ultimo().chiudi(CHIUSURA.torna, 'resta:valle_lumeria/2'); vi.advanceTimersByTime(10); ultimo().chiudi(1006); vi.advanceTimersByTime(5000); expect(dove()).toBe('/zona');
  ultimo().chiudi(CHIUSURA.torna, 'resta:valle_lumeria/2'); vi.advanceTimersByTime(12_000); ultimo().chiudi(CHIUSURA.pieno, 'pieno'); vi.advanceTimersByTime(12_000); expect(dove()).toBe('/zona'); expect(p.stati.at(-1)).toBe('riprovo');
  ultimo().chiudi(CHIUSURA.torna, 'resta://altro.sito/x'); vi.advanceTimersByTime(12_000); expect(ultimo().url.startsWith('ws://prova/zona?')).toBe(true); p.r.chiudi();
});
test('chi non è ancora entrato non si ricollega di continuo: il collegamento si riapre quando sceglie il personaggio', () => {
  const p = gioca(); ultimo().onopen?.(); ultimo().chiudi(CHIUSURA.riparti, 'ingresso'); vi.advanceTimersByTime(120_000); expect(Finto.tutti).toHaveLength(1); p.entra(); expect(Finto.tutti).toHaveLength(2); ultimo().onopen?.(); expect(ultimo().mandati).toHaveLength(1); p.r.chiudi();
});
test('un collegamento che resta a metà (né aperto né chiuso) non blocca il gioco: dopo il silenzio massimo se ne apre un altro', () => {
  const p = gioca(); p.entra(); ultimo().dentro(); ultimo().readyState = 2; vi.advanceTimersByTime(60_000); expect(Finto.tutti.length).toBeGreaterThan(1); p.r.chiudi();
});
