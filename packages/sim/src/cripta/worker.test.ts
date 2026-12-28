// Da soli, senza server: il lavoratore spegne la valle, accende la Cripta e riporta fuori, con la stessa borsa e senza doppioni.
import { expect, test, vi } from 'vitest';
import type { Evento } from '@vaelora/protocol';
import { SIGILLO_CRIPTA } from '@vaelora/shared';
import { banco, eroe } from '../combattimento/banco.ts';
const cassetto = vi.hoisted(() => ({ m: new Map<string, any>() }));
vi.mock('../codifica/deposito.ts', () => ({ deposito: { leggi: async () => [...cassetto.m.values()][0], scrivi: async (k: string, s: unknown) => { cassetto.m.set(k, s); }, cancella: async () => { cassetto.m.clear(); } } }));
const attesa = (ms: number) => new Promise((s) => setTimeout(s, ms)), sigilli = (st: any) => st.borsa.reduce((n: number, o: any) => n + (o?.id === SIGILLO_CRIPTA ? o.quanti : 0), 0);

test('dalla valle alla Cripta e ritorno nel gioco senza server', async () => {
  const b = banco({}, 3), e = eroe(b, { classe: 'guerriero', via: 'via_lama', livello: 20, abilita: 10, nome: 'Aldo' }), O = b.sim.mondo.s.oggetti; O.dai(e, O.crea(SIGILLO_CRIPTA, { quanti: 2 })); const s = b.sim.salva(e.id)!; s.x = 436; s.z = -415; cassetto.m.set('x', s);
  const eventi: Evento[] = [], guasti: string[] = [], qui: any = { postMessage: (m: any) => { if (m.k === 'eventi') eventi.push(...m.e); if (m.k === 'errore') guasti.push(m.m); }, close() {} }; vi.stubGlobal('self', qui); await import('../worker.ts'); const manda = (m: unknown) => qui.onmessage({ data: m });
  const finche = async (f: () => boolean) => { for (let i = 0; i < 300 && !f(); i++) await attesa(20); return f(); }, benvenuti = () => eventi.filter((x) => x.t === 'benvenuto') as Extract<Evento, { t: 'benvenuto' }>[];
  manda({ k: 'avvio', idMappa: 'valle_lumeria', seme: 7, daZero: false, salva: true }); manda({ k: 'comando', c: { t: 'entra', nome: 'Aldo', classe: 'guerriero', corpo: 'm', regno: 'solenne' } }); expect(await finche(() => benvenuti().length === 1)).toBe(true); expect(sigilli(benvenuti()[0]!.stato)).toBe(2);
  manda({ k: 'comando', c: { t: 'cripta', op: 'a1', azione: 'apri' } }); expect(await finche(() => benvenuti().length === 2)).toBe(true); expect(benvenuti()[1]!.mappa).toBe('cripta_lumeria'); expect(sigilli(benvenuti()[1]!.stato)).toBe(1); expect(await finche(() => eventi.some((x) => x.t === 'cripta' && x.stato?.sala === 0))).toBe(true);
  manda({ k: 'comando', c: { t: 'cripta', op: 'a2', azione: 'esci' } }); expect(await finche(() => benvenuti().length === 3)).toBe(true); expect(benvenuti()[2]!.mappa).toBe('valle_lumeria'); expect(sigilli(benvenuti()[2]!.stato)).toBe(1);
  manda({ k: 'comando', c: { t: 'cripta', op: 'a3', azione: 'rientra' } }); expect(await finche(() => benvenuti().length === 4)).toBe(true); expect(benvenuti()[3]!.mappa).toBe('cripta_lumeria'); expect(sigilli([...cassetto.m.values()].at(-1).stato)).toBe(1); expect(guasti).toEqual([]); manda({ k: 'chiudi' }); await attesa(100); vi.unstubAllGlobals();
}, 30_000);
