import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { AspettoFamiglio, Evento } from '@vaelora/protocol';
import { Famigli } from './famigli.ts';

const finto = () => { const c = { radice: new THREE.Group(), nascosto: false, paura: false, suolo: undefined as unknown, detto: [] as string[], arriva(p: { x: number; z: number }) { c.radice.position.set(p.x + 1, 0, p.z); c.detto.push('arriva'); }, vai(x: number, z: number, fa: string) { c.detto.push(`${fa} ${x} ${z}`); }, mossa(m: string) { c.detto.push(m); }, via(f: () => void) { c.detto.push('via'); c.fine = f; }, fine: () => {}, accompagna() {}, aggiorna() {}, libera() { c.detto.push('libera'); } }; return c; };
const altro = (x: number, f?: AspettoFamiglio) => { const radice = new THREE.Group(); radice.position.set(x, 0, 0); return { scheda: { famiglio: f } as never, x, z: 0, dir: 0, azione: 'fermo', via: 0, corpo: { radice } }; };
function scena(quanti = 3) {
  const nati: (ReturnType<typeof finto> & { chi?: string })[] = [], luci: boolean[] = [], attori = new Map<number, ReturnType<typeof altro>>(), s = new THREE.Scene(); let t = 0;
  const f = new Famigli(s, { attori, io: () => ({ id: 1, x: 0, z: 0, dir: 0 }), altezza: () => 0, luce: (_x, _y, _z, ok) => luci.push(ok), crea: (async (specie: string, stadio: number) => { const c = finto(); nati.push(Object.assign(c, { chi: specie + stadio })); return c; }) as never }, quanti);
  const passa = async (n = 3) => { for (let i = 0; i < n; i++) { t += 0.3; f.aggiorna(0.016, t, { x: 0, z: 0 }); for (let k = 0; k < 6; k++) await Promise.resolve(); } };
  return { f, s, nati, luci, attori, passa, mio: (a?: AspettoFamiglio) => f.evento({ t: 'appare', e: { id: 1, famiglio: a } } as unknown as Evento) };
}
describe('famigli in scena', () => {
  it('il mio nasce, raccoglie, morde al massimo ogni due secondi e saluta quando lo congedo', async () => {
    const { f, s, nati, attori, passa, mio } = scena(); attori.set(9, altro(4)); mio({ specie: 'riccio', stadio: 1 }); await passa(); expect(nati.map((n) => n.chi)).toEqual(['riccio1']); expect(s.children.length).toBe(1);
    f.evento({ t: 'famiglio', chi: 1, fa: 'raccoglie', x: 3, z: 2 }); for (let i = 0; i < 3; i++) f.evento({ t: 'colpo', da: 1, a: 9, mossa: 'famiglio', tipo: 'dot', danno: 1, vita: 1 } as Evento); expect(nati[0].detto).toEqual(['arriva', 'raccoglie 3 2', 'attacca 4 0']);
    mio(undefined); await passa(); expect(nati[0].detto.at(-1)).toBe('via'); nati[0].fine(); expect(s.children.length).toBe(0); expect(f.vivi).toBe(0);
  });
  it('in mezzo alla gente si vedono il mio e i più vicini; le specie senza modello non si mostrano', async () => {
    const { nati, attori, passa, mio, f } = scena(3); mio({ specie: 'volpe', stadio: 2 }); for (let i = 0; i < 9; i++) attori.set(10 + i, altro(20 - i * 2, { specie: 'gufetto', stadio: 1 })); attori.set(30, altro(1, { specie: 'mai_visto', stadio: 1 })); await passa();
    expect(f.vivi).toBe(3); expect(nati.map((n) => n.chi)).toEqual(['volpe2', 'gufetto1', 'gufetto1']); expect(nati.map((n) => n.radice.position.x).slice(1)).toEqual([5, 7]);
  });
  it('quando cresce il corpo cambia al suo posto, sotto una luce d\'oro, senza salutare', async () => {
    const { f, nati, luci, passa, mio, s } = scena(); mio({ specie: 'volpe', stadio: 1 }); await passa(); nati[0].radice.position.set(5, 0, 5); mio({ specie: 'volpe', stadio: 2 }); f.evento({ t: 'famiglio', chi: 1, fa: 'cresce' }); await passa();
    expect(nati.map((n) => n.chi)).toEqual(['volpe1', 'volpe2']); expect(nati[0].detto).toEqual(['arriva', 'libera']); expect(nati[1].radice.position.x).toBe(5); expect(nati[1].detto).toContain('esulta'); expect(luci).toEqual([true]); expect(s.children.length).toBe(1);
  });
});
