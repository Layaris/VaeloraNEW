import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Molla, Reazione } from './reazione.ts';

/** una bestia di ossa: tronco steso lungo z, quattro zampe con il ginocchio già un po' piegato */
function bestia() {
  const radice = new THREE.Group(), nomi = new Map<string, THREE.Object3D>(), osso = (n: string, p: THREE.Object3D, x: number, y: number, z: number) => { const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z); p.add(b); nomi.set(n, b); return b; };
  const bacino = osso('bacino', radice, 0, 0.7, -0.4), lombi = osso('lombi', bacino, 0, 0, 0.2), dorso = osso('dorso', lombi, 0, 0, 0.2), torace = osso('torace', dorso, 0, 0, 0.3), collo1 = osso('collo1', torace, 0, 0.1, 0.15), collo2 = osso('collo2', collo1, 0, 0.1, 0.1); osso('mandibola', osso('testa', collo2, 0, 0.1, 0.1), 0, -0.05, 0.1); osso('coda1', bacino, 0, 0, -0.1);
  for (const [l, x] of [['s', 0.12], ['d', -0.12]] as const) { osso('piede_' + l, osso('tibia_' + l, osso('femore_' + l, bacino, x, 0, 0), 0, -0.32, 0.08), 0, -0.32, -0.08); osso('mano_' + l, osso('avambraccio_' + l, osso('omero_' + l, osso('scapola_' + l, torace, x, 0, 0), 0, 0, 0), 0, -0.32, -0.08), 0, -0.32, 0.08); }
  radice.updateMatrixWorld(true); return { radice, nomi, r: new Reazione(radice, nomi, 1), dove: (n: string) => new THREE.Vector3().setFromMatrixPosition(nomi.get(n)!.matrixWorld) };
}
const DT = 1 / 60;
describe('molla', () => {
  it('torna a zero da sola e i colpi si sommano senza esplodere', () => { const m = new Molla(12, 0.3); for (let i = 0; i < 40; i++) { m.spingi(0.3, 0.8); for (let k = 0; k < 4; k++) m.passo(DT); expect(Math.abs(m.x)).toBeLessThan(1.6); } for (let i = 0; i < 180; i++) m.passo(DT); expect(Math.abs(m.x)).toBeLessThan(0.002); });
  it('un fotogramma lungo non la fa scoppiare', () => { const m = new Molla(19, 0.4); m.spingi(0.3, 0.8); m.passo(0.5); expect(Math.abs(m.x)).toBeLessThan(0.5); });
});
describe('reazione ai colpi', () => {
  it('ferma non tocca niente', () => { const b = bestia(), q = b.nomi.get('torace')!.quaternion.clone(); b.r.applica(DT, true); expect(b.nomi.get('torace')!.quaternion.equals(q)).toBe(true); });
  it('il corpo cede, i piedi restano a terra', () => { const b = bestia(), testa = b.dove('testa'), piede = b.dove('piede_s'); b.r.colpo(Math.PI, 0.8, 1); let mossa = 0, scivola = 0; for (let i = 0; i < 16; i++) { b.r.ripristina(); b.r.applica(DT, true); mossa = Math.max(mossa, b.dove('testa').distanceTo(testa)); scivola = Math.max(scivola, b.dove('piede_s').distanceTo(piede)); } expect(mossa).toBeGreaterThan(0.1); expect(scivola).toBeLessThan(0.03); });
  it('la testa arriva dopo il bacino', () => { const b = bestia(), t0 = b.nomi.get('testa')!.quaternion.clone(), b0 = b.nomi.get('bacino')!.quaternion.clone(); let qt = 0, qb = 0, mt = 0, mb = 0; b.r.colpo(Math.PI, 0, 1); for (let i = 0; i < 25; i++) { b.r.ripristina(); b.r.applica(DT, true); const a = b.nomi.get('testa')!.quaternion.angleTo(t0), c = b.nomi.get('bacino')!.quaternion.angleTo(b0); if (a > mt) { mt = a; qt = i; } if (c > mb) { mb = c; qb = i; } } expect(qt).toBeGreaterThan(qb); });
  it('se la spinta porta via il corpo, le zampe fanno un passo e lo raggiungono', () => { const b = bestia(); b.r.colpo(Math.PI, 0, 1.5); for (let i = 0; i < 90; i++) { b.radice.position.z = -Math.min(0.5, i * 0.05); b.r.ripristina(); b.r.applica(DT, true); } expect(b.dove('piede_s').z).toBeCloseTo(-0.9, 1); expect(b.dove('piede_s').y).toBeCloseTo(0.06, 1); });
  it('dopo il combattimento rimette le ossa esattamente com\'erano', () => { const b = bestia(), prima = [...b.nomi.values()].map((o) => o.quaternion.clone()); b.r.colpo(0.4, -0.8, 1); for (let i = 0; i < 400; i++) { b.r.ripristina(); b.r.applica(DT, true); } b.r.ripristina(); [...b.nomi.values()].forEach((o, i) => expect(o.quaternion.angleTo(prima[i])).toBeLessThan(1e-6)); expect(b.r.attiva).toBe(false); });
  it('due colpi uguali non danno la stessa posa', () => { const b = bestia(), pose: THREE.Vector3[] = []; for (let i = 0; i < 52; i++) { if (i % 26 === 0) b.r.colpo(Math.PI, 0.5, 0.75); b.r.ripristina(); b.r.applica(DT, true); if (i % 26 === 7) pose.push(b.dove('testa')); } expect(pose[0].distanceTo(pose[1])).toBeGreaterThan(0.02); });
  it('in salita ogni piede sta sul terreno, anche senza colpi', () => { const b = bestia(), quota = (_x: number, z: number) => z * 0.35, zampe = ['piede_s', 'piede_d', 'mano_s', 'mano_d'], prima = zampe.map((n) => b.dove(n)); b.r.terra = quota; for (let i = 0; i < 5; i++) { b.r.ripristina(); b.r.applica(DT, true); } zampe.forEach((n, i) => { const p = b.dove(n); expect(Math.abs(p.y - quota(p.x, p.z) - prima[i].y)).toBeLessThan(0.02); }); expect(b.dove('bacino').y).toBeLessThan(0.7); });
  it('in piano il terreno non cambia niente', () => { const b = bestia(), q = b.nomi.get('bacino')!.position.clone(); b.r.terra = () => 3; b.r.applica(DT, true); expect(b.nomi.get('bacino')!.position.equals(q)).toBe(true); });
});
