import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ASPETTI } from '../interfaccia/accesso/aspetti.ts';
import { CARNAGIONI, conFattezze, conVolto, fattezzeBuone, sposta, TINTE_CAPELLI, VOLTI } from './fattezze.ts';

/** una testa finta: una sfera attaccata all'osso della testa, più un braccio che non si deve muovere */
function testa(alta = 1.701) {
  const osso = new THREE.Bone(), braccio = new THREE.Bone(); osso.name = 'head'; braccio.name = 'hand_l'; osso.position.set(0, alta, 0.049); braccio.position.set(0.6, 1, 0); const r = new THREE.Group(); r.add(osso, braccio); r.updateMatrixWorld(true);
  const g = new THREE.SphereGeometry(0.1, 48, 32), n = g.attributes.position.count, k = alta / 1.701; g.scale(k, k, k); g.translate(0, 1.7 * k, 0.07 * k); const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { sw[i * 4] = 1; if (i < 5) si[i * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial()); r.add(m); m.bind(new THREE.Skeleton([osso, braccio]), new THREE.Matrix4()); return { r, m };
}
const quanto = (a: THREE.BufferGeometry, b: THREE.BufferGeometry) => { let d = 0; for (let i = 0; i < a.attributes.position.count; i++) d = Math.max(d, Math.hypot(a.attributes.position.getX(i) - b.attributes.position.getX(i), a.attributes.position.getY(i) - b.attributes.position.getY(i), a.attributes.position.getZ(i) - b.attributes.position.getZ(i))); return d; };
describe('fattezze', () => {
  it('la pagina della creazione offre proprio i volti e i colori che esistono', () => { expect([...ASPETTI.volti]).toEqual(VOLTI.map((v) => v.id)); expect(ASPETTI.tinte.length).toBe(TINTE_CAPELLI.length); expect(ASPETTI.pelli.length).toBe(CARNAGIONI.length); });
  it('un numero sbagliato arrivato dalla rete vale zero', () => { expect(fattezzeBuone({ volto: 99, tinta: -1, pelle: 1.5, capelli: NaN })).toEqual({ volto: 0, capelli: 0, tinta: 0, pelle: 0 }); expect(fattezzeBuone()).toEqual({ volto: 0, capelli: 0, tinta: 0, pelle: 0 }); });
  it('ogni volto cambia il viso di qualche millimetro, uguale a destra e a sinistra, e solo la testa', () => {
    for (let v = 1; v < VOLTI.length; v++) { const { m } = testa(), g = conVolto(m, v), d = quanto(m.geometry, g); expect(d).toBeGreaterThan(0.004); expect(d).toBeLessThan(0.02); expect(conVolto(m, v)).toBe(g); for (let i = 0; i < 5; i++) expect(g.attributes.position.getX(i)).toBe(m.geometry.attributes.position.getX(i));
      const a = sposta(new THREE.Vector3(0.05, 1.66, 0.08), VOLTI[v].mire), b = sposta(new THREE.Vector3(-0.05, 1.66, 0.08), VOLTI[v].mire); expect(a.x).toBeCloseTo(-b.x, 6); expect(a.y).toBeCloseTo(b.y, 6);
      const n = g.attributes.normal; for (let i = 0; i < n.count; i += 7) expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 3); }
  });
  it('su una donna, più bassa, lo stesso volto è più leggero', () => { const lui = testa(), lei = testa(1.599); expect(quanto(lei.m.geometry, conVolto(lei.m, 1))).toBeLessThan(quanto(lui.m.geometry, conVolto(lui.m, 1)) * 0.75); });
  it('il modello di sempre resta il suo, e chi sceglie uguale divide lo stesso', () => { const { r } = testa(), m = { livelli: [r] } as never; expect(conFattezze(m, { volto: 0 })).toBe(m); const a = conFattezze(m, { volto: 2, tinta: 3 }).livelli[0], b = conFattezze(m, { volto: 2, tinta: 3 }).livelli[0]; expect(a).toBe(b); expect(a).not.toBe(r); });
});
