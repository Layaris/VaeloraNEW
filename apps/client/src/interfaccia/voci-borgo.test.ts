import { describe, expect, it } from 'vitest';
import { PERSONE_BORGO } from '@vaelora/mappe';
import { VOCI } from '@vaelora/shared';
import IT from '../../../../content/testi/it.json' with { type: 'json' };
import EN from '../../../../content/testi/en.json' with { type: 'json' };
import type { Gente } from '../contratti.ts';
import { GIRI_PAESANI } from '../personaggi/giri-paesani.ts';
import { commento, Regia } from './regia-voci.ts';

const piano = (o: object, su = '', r: Record<string, string> = {}) => { for (const [k, v] of Object.entries(o)) if (typeof v === 'string') r[su + k] = v; else piano(v as object, su + k + '.', r); return r; };
const T = piano({ voci: IT.voci }), E = piano({ voci: EN.voci }), ha = (k: string) => k in T, seme = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const gente = (ids: string[], notte = 0, pioggia = 0): Gente => ({ notte, pioggia, persone: ids.map((id, i) => ({ id, x: 0, y: 0, lontano: 2 + i })) });

describe('le voci del Borgo', () => {
  it('ognuno ha le sue frasi, tradotte e corte, e chi parla esiste davvero', () => {
    const chi = new Set([...PERSONE_BORGO, ...GIRI_PAESANI].map((p) => p.id)); expect(Object.keys(E).sort()).toEqual(Object.keys(T).sort());
    for (const g of [IT.voci.gente, IT.voci.notte, IT.voci.pioggia]) for (const id of Object.keys(g)) expect(chi.has(id), id).toBe(true); for (const d of VOCI.due) for (const id of d) expect(chi.has(id), id).toBe(true);
    for (const [k, v] of [...Object.entries(T), ...Object.entries(E)]) { expect(v.length, k).toBeLessThan(72); expect(v.length, k).toBeGreaterThan(5); } VOCI.due.forEach((d, i) => expect(Object.keys(IT.voci.due[String(i) as '0']).length).toBeGreaterThanOrEqual(d.length));
  });
  it('commenta quello che si vede: ferite, arma che brilla, chi è nuovo, chi è forte', () => { expect(commento({ livello: 1, vita: 1, grado: 0 })).toBe('nuovo'); expect(commento({ livello: 10, vita: 1, grado: 8 })).toBe('brilla'); expect(commento({ livello: 10, vita: 0.2, grado: 8 })).toBe('ferito'); expect(commento({ livello: 22, vita: 1, grado: 3 })).toBe('esperto'); expect(commento({ livello: 10, vita: 1, grado: 3 })).toBeNull(); });
  it('non ripete una frase finché ce ne sono altre, tace se non c’è nessuno, di notte e con la pioggia ne ha di più', () => {
    const r = new Regia(ha, seme(7)); expect(r.scegli(0, gente([]), null)).toBeNull(); const dette: string[] = []; for (let i = 0; i < 4; i++) dette.push(r.scegli(i, gente(['fabbro']), null)!.chiave); expect(new Set(dette).size).toBe(4);
    const notte = new Set<string>(); for (let i = 0; i < 5; i++) notte.add(r.scegli(i, gente(['fabbro'], 1), null)!.chiave); expect([...notte].some((k) => k.startsWith('voci.notte.'))).toBe(true);
  });
  it('chi gioca viene commentato subito, poi non più per un pezzo', () => { const r = new Regia(ha, seme(3)), io = { livello: 1, vita: 1, grado: 0 }; expect(r.scegli(0, gente(['massaia']), io)!.chiave).toMatch(/^voci\.guarda\.nuovo/); expect(r.scegli(10, gente(['massaia']), io)!.chiave).not.toMatch(/guarda/); expect(r.scegli(VOCI.guardaDopo + 1, gente(['massaia']), io)!.chiave).toMatch(/guarda/); });
  it('due si parlano a turno e, se uno se ne va, lo scambio finisce', () => {
    const r = new Regia(ha, () => 0), a = r.scegli(0, gente(['cliente', 'comare']), null)!; expect(a).toEqual({ id: 'comare', chiave: 'voci.due.0.0' }); expect(r.risposta(() => true)).toEqual({ id: 'cliente', chiave: 'voci.due.0.1' }); expect(r.aperto).toBe(true); expect(r.risposta(() => false)).toBeNull(); expect(r.aperto).toBe(false);
  });
});
