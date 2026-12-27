// Il corpo reagisce quando la lama lo tocca, una volta sola, chiunque arrivi prima: la lama o la simulazione.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Regista } from './regista.ts';

function prova() {
  let reazioni = 0; const effetti = { impatto() {}, versoLama: () => 1, trascina() {}, caduta() {}, allArrivo: () => false } as never;
  const r = new Regista(new THREE.Object3D(), effetti, () => 0, { vicino: 0, scuoti() {}, ioColpito() {}, correggi() {}, ioMorto() {}, ioRialzato() {}, io: () => ({ x: 0, z: 0, dir: 0 }) }); r.io = 1;
  const lupo = (id: number, x: number, z: number, altezza = 1) => r.attori.set(id, { scheda: { id, tipo: 'mostro', vita: 100, vitaMax: 100 }, foto: [], x, y: 0, z, fx: x, fz: z, sx: 0, sz: 0, dir: 0, azione: 'fermo', corpo: { altezza, radice: new THREE.Object3D(), stato() {}, aggiorna() {}, colpito() { reazioni++; } }, via: 0, urto: { dir: 0, forza: 0, da: -9 } } as never);
  const colpo = (a: number, mossa: string, vita: number) => r.evento({ t: 'colpo', da: 1, a, danno: 10, critico: false, tipo: mossa.startsWith('base') ? 'normale' : 'abilita', vita, mossa } as never);
  return { r, lupo, colpo, get reazioni() { return reazioni; } };
}
describe('il colpo si vede quando la lama tocca', () => {
  it('l’urlo colpisce chi è lontano quando l’onda gli arriva', () => { const q = prova(); q.lupo(5, 0, 5); q.r.anticipa('urlo_guerra', 0, 0, 0); expect(q.reazioni).toBe(0); q.r.aggiorna(0.1, 0.1, new THREE.Vector3()); expect(q.reazioni).toBe(0); q.r.aggiorna(0.1, 0.2, new THREE.Vector3()); expect(q.reazioni).toBe(1); });
  it('prima la lama, poi la simulazione: una sola reazione, la vita scende', () => { const q = prova(); q.lupo(5, 0, 2); q.r.anticipa('attacco', 0, 0, 0); expect(q.reazioni).toBe(1); q.colpo(5, 'base1', 90); expect(q.reazioni).toBe(1); expect(q.r.attori.get(5)!.scheda.vita).toBe(90); });
  it('prima la simulazione, poi la lama: una sola reazione', () => { const q = prova(); q.lupo(5, 0, 2); q.colpo(5, 'base2', 90); q.r.anticipa('attacco', 0, 0, 0); expect(q.reazioni).toBe(1); });
  it('ogni giro della Ruota conta', () => { const q = prova(); q.lupo(5, 0, 2); for (let i = 0; i < 3; i++) { q.r.anticipa('ruota_tempesta', 0, 0, 0); q.colpo(5, 'ruota_tempesta', 90 - i); } expect(q.reazioni).toBe(3); });
  it('un nemico enorme si tocca sul fianco: reagisce subito anche se il centro è lontano', () => { const q = prova(); q.lupo(5, 0, 3.1, 2.4); q.lupo(6, 0, 3.1); q.r.anticipa('attacco', 0, 0, 0); expect(q.reazioni).toBe(1); });
  it('se una volta la simulazione è arrivata prima, il colpo dopo si vede comunque subito', () => { const q = prova(); q.lupo(5, 0, 2); q.colpo(5, 'base1', 90); for (let i = 1; i < 5; i++) q.r.aggiorna(0.08, 0.08 * i, new THREE.Vector3()); q.r.anticipa('attacco', 0, 0, 0, 2); expect(q.reazioni).toBe(2); q.colpo(5, 'base2', 80); expect(q.reazioni).toBe(2); });
  it('chi è lontano o alle spalle non reagisce', () => { const q = prova(); q.lupo(5, 0, 6); q.lupo(6, 0, -2.4); q.r.anticipa('attacco', 0, 0, 0); expect(q.reazioni).toBe(0); });
});
