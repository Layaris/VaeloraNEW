import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ASPETTI, tagliDi } from '../interfaccia/accesso/aspetti.ts';
import it_ from '../../../../content/testi/it.json';
import en_ from '../../../../content/testi/en.json';
import { conTaglio, DA_QUI, forbici, TAGLI } from './tagli.ts';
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
  it('la pagina offre proprio i tagli che esistono, con un nome in ogni lingua', () => {
    for (const [corpo, nomi] of Object.entries(ASPETTI.tagli)) { expect(nomi.length, corpo).toBe(TAGLI); expect(new Set(nomi).size).toBe(TAGLI); for (const l of [it_, en_]) for (const n of nomi) expect((l.accesso.aspetto.tagli as Record<string, string>)[n], n).toBeTruthy(); }
    expect(tagliDi('ninja', 'f')).toBe(ASPETTI.tagli.ninja_f); for (const c of ['eclissario', 'sciamana'] as const) { expect(tagliDi(c, 'm')).toBe(ASPETTI.tagli[c]); expect(tagliDi(c, 'f')).toBe(ASPETTI.tagli[`${c}_f`]); expect(ASPETTI.tagli[c]).not.toEqual(ASPETTI.tagli[`${c}_f`]); }
  });
  it('un taglio toglie i capelli di base e cuce i suoi nella stessa maglia, una volta sola', () => {
    // i capelli di base stanno nella metà alta dell'immagine
    const { m } = testa(), scena = new THREE.Group(), gruppo = new THREE.Group(), nuovi = testa().m, f0 = m.geometry; scena.userData = { via: [[0, 0.75, 1, 1]] }; gruppo.name = 'taglio_1_l0'; gruppo.add(nuovi.parent!); scena.add(gruppo);
    const f = forbici(scena), a = () => new THREE.Matrix4(), g = conTaglio(m, 1, 0, f, a), da = g.userData[DA_QUI] as number, uv = g.attributes.uv;
    expect(conTaglio(m, 1, 0, f, a)).toBe(g); expect(m.geometry).toBe(f0); expect(da).toBeLessThan(f0.attributes.position.count); expect(g.attributes.position.count).toBe(da + nuovi.geometry.attributes.position.count);
    for (let i = 0; i < g.index!.count; i += 3) { const v = [0, 1, 2].map((k) => g.index!.getX(i + k)); expect(Math.max(...v)).toBeLessThan(g.attributes.position.count); if (v[0] < da) expect(v.every((k) => uv.getY(k) >= 0.75)).toBe(false); }
    // un pettinino più alto della testa di base, che nel file è compressa: non deve finire fuori scala
    const q = testa().m, P = q.geometry.attributes.position, corto = new Int16Array(P.count * 3); for (let i = 0; i < P.count; i++) corto.set([P.getX(i), P.getY(i), P.getZ(i)].map((x) => Math.round((x / 1.8) * 32767)), i * 3); q.geometry.setAttribute('position', new THREE.BufferAttribute(corto, 3, true));
    const alto = conTaglio(q, 1, 0, f, (s) => (s === q ? new THREE.Matrix4().makeScale(1.8, 1.8, 1.8) : new THREE.Matrix4().makeTranslation(0, 0.4, 0))).attributes.position; let su = 0; for (let i = 0; i < alto.count; i++) su = Math.max(su, alto.getY(i)); expect(su * 1.8).toBeCloseTo(2.2, 2);
    // senza forbici, o a un livello che non c'è, resta il taglio di base
    expect(conTaglio(m, 1, 0, undefined, a)).toBe(f0); expect(conTaglio(m, 2, 0, f, a)).toBe(f0);
  });
});
