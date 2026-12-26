// Le armi delle prime sei serie: un disegno loro per ogni tipo, lunghe come quella di sempre, leggere, e cambiarle non cambia le mosse.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { aspettoArma, conAspetto, conFerro, SERIE_ARMI } from './corredi.ts';
import { caricaProva, scena } from './scena-prova.ts';
import { OSSIDIANA, SERIE, tinge, TINTE } from './tinte.ts';
import { serieDi } from './vesti.ts';

let seme = 1; const caso = Math.random; beforeEach(() => { seme = 1; Math.random = () => (seme = (seme * 16807) % 2147483647) / 2147483647; }); afterAll(() => { Math.random = caso; });
beforeAll(caricaProva);
const MODELLI = fileURLToPath(new URL('../../public/modelli/', import.meta.url)), TIPI = { spada: 'sciabola', spadone: 'spadone', pugnali: 'pugnali', arco: 'arco', ventaglio: 'ventaglio', campana: 'campana' } as const;
interface Nodo { name: string; mesh?: number; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }
const leggi = (f: string) => { const b = readFileSync(MODELLI + f), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as { nodes: Nodo[]; meshes: { primitives: { indices: number }[] }[]; accessors: { count: number }[] }; const o = j.nodes.map((n) => { const q = new THREE.Object3D(); q.name = n.name; if (n.translation) q.position.fromArray(n.translation); if (n.rotation) q.quaternion.fromArray(n.rotation as [number, number, number, number]); if (n.scale) q.scale.fromArray(n.scale); return q; }); j.nodes.forEach((n, i) => n.children?.forEach((c) => o[i].add(o[c]))); for (const q of o) if (!q.parent) q.updateMatrixWorld(true);
  return { byte: b.length, nomi: j.nodes.map((n) => n.name), dove: (n: string) => new THREE.Vector3().setFromMatrixPosition(o[j.nodes.findIndex((q) => q.name === n)].matrixWorld), triangoli: (nome: string) => { const di = (i: number, primo = false): number => { const n = j.nodes[i]; if (!primo && n.name) return 0; return (n.mesh === undefined ? 0 : j.meshes[n.mesh].primitives.reduce((t, p) => t + j.accessors[p.indices].count / 3, 0)) + (n.children ?? []).reduce((t, c) => t + di(c), 0); }; return di(j.nodes.findIndex((n) => n.name === nome), true); } }; };

describe('le armi di serie', () => {
  it('ogni livello del catalogo trova il suo aspetto', () => {
    expect(aspettoArma('spada_1')).toEqual({ chiave: 'spada_1', file: 'spada_1' }); expect(aspettoArma('campana_26')?.file).toBe('campana_26'); expect(aspettoArma('arco_12')?.file).toBe('arco_10');
    expect(aspettoArma('spadone_32')).toEqual({ chiave: 'serie32', tinta: 32 }); for (const n of [undefined, 'mano', 'spadone', 'corazza_10', 'spada_']) expect(aspettoArma(n)).toBeNull();
    const armi = (JSON.parse(readFileSync(fileURLToPath(new URL('../../../../dati/oggetti.json', import.meta.url)), 'utf8')) as { serie: { livello: number }[] }).serie.map((s) => s.livello).filter((l) => l < 32); expect(armi).toEqual([...SERIE_ARMI]);
  });
  it('i rari della Cripta hanno un ferro loro, con le misure degli altri; e la Corazza Ossidiana sta fuori dalle serie', () => {
    for (const tipo of ['spada', 'spadone', 'pugnali', 'arco', 'campana'] as const) { const id = `${tipo}_20_cripta`, m = leggi(`armi/${id}.glb`), v = leggi(`armi/${tipo}_20.glb`); expect(aspettoArma(id)).toEqual({ chiave: id, file: id }); expect(m.byte, id).toBeLessThan(360_000); expect(m.dove('punta_lama').distanceTo(v.dove('punta_lama')), id).toBeLessThan(0.05); expect(m.dove('base_lama').distanceTo(v.dove('base_lama')), id).toBeLessThan(0.05); }
    expect(aspettoArma('ventaglio_20_cripta')?.file).toBe('ventaglio_20'); expect(serieDi('corazza_20_cripta')).toBe(OSSIDIANA); expect(SERIE).not.toContain(OSSIDIANA); expect(TINTE[OSSIDIANA]).toBeTruthy(); for (const c of ['guerriero', 'guerriera']) expect(existsSync(MODELLI + `armature/${c}_20_cripta.glb`), c).toBe(true);
  });
  it('trentasei modelli, lunghi come l\'arma di sempre, con i livelli lontani più leggeri', () => {
    expect(readdirSync(MODELLI + 'armi').filter((f) => f.endsWith('.glb') && !f.includes('cripta')).length).toBe(36);
    for (const [tipo, vecchia] of Object.entries(TIPI)) { const v = leggi(`personaggi/${vecchia}.glb`), lunga = v.dove('punta_lama').length(); for (const s of SERIE_ARMI) {
      const nome = `${tipo}_${s}`, m = leggi(`armi/${nome}.glb`), pezzo = tipo === 'arco' ? 'arco' : nome; expect(m.byte, nome).toBeLessThan(360_000); expect(Math.abs(m.dove('punta_lama').length() - lunga), nome).toBeLessThan(0.03); expect(m.dove('base_lama').distanceTo(v.dove('base_lama')), nome).toBeLessThan(0.05);
      if (tipo === 'arco') for (const n of ['corda', 'punta_alto', 'punta_basso', 'freccia', 'freccia_l1', 'freccia_l2']) expect(m.nomi, nome).toContain(n);
      const t = ['', '_l1', '_l2'].map((l) => m.triangoli(pezzo + l)); expect(t[0], nome).toBeGreaterThan(500); expect(t[0], nome).toBeLessThan(4400); expect(t[1], nome).toBeLessThan(t[0] * 0.5); expect(t[2], nome).toBeLessThan(t[0] * 0.2);
    } }
  });
  const finta = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.01), new THREE.MeshStandardMaterial()); m.name = 'spada_5'; for (const l of [1, 2]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.01), m.material); k.name = 'spada_5_l' + l; g.add(k); } for (const [n, y] of [['base_lama', 0.1], ['punta_lama', 0.96]] as const) { const p = new THREE.Object3D(); p.name = n; p.position.y = y; m.add(p); } g.add(m); return g; };
  it('cambiare il ferro lascia le stesse mosse, anche a metà di un colpo, e si torna indietro', () => {
    const s = scena(); s.passo(0.5); const prima = s.p['corredo'], c = conFerro(prima, finta(), 'spada_5'); expect(c.clip).toBe(prima.clip); expect(c.mosse).toBe(prima.mosse); expect(c.forme!.length).toBe(3); expect(c.arma.children.filter((o) => (o as THREE.Mesh).isMesh).length).toBe(1);
    s.p.mossa('attacco1', 0.43); s.passo(0.15); s.p.cambia(c); expect(s.p['corso']?.nome).toBe('attacco1'); s.passo(0.4); expect(s.p['corredo'].aspetto).toBe('spada_5'); expect(new THREE.Vector3().setFromMatrixPosition(s.p.puntaLama.matrixWorld).length()).toBeGreaterThan(0.2);
    s.p.impugna('spada_38'); s.passo(1); expect(s.p['corredo'].aspetto).toBeUndefined(); expect(s.p['corredo'].arma).toBe(prima.arma);
  });
  it('nella mano del Ninja e dell\'Eclissario la stessa spada è più stretta, non più corta', () => {
    const s = scena(), b = s.p['corredo']; for (const nome of ['spada_ninja', 'spada_luna'] as const) { const c = conFerro({ ...b, nome }, finta(), 'spada_5'); expect(c.arma.scale.y).toBe(1); expect(c.arma.scale.x).toBeLessThan(0.85); }
  });
  it('la 38 è l\'arma com\'è nata; dalla 32 in su cambia solo il colore, e l\'acciaio resta acciaio', async () => {
    const s = scena(), b = s.p['corredo']; expect(await conAspetto(b, 'spada_38')).toBe(b); const c = await conAspetto(b, 'spada_60'); expect(c.aspetto).toBe('serie60'); expect(c.clip).toBe(b.clip); expect(await conAspetto(b, 'spada_60')).toBe(c);
    const m = new THREE.MeshStandardMaterial(), leggi = (q: THREE.MeshStandardMaterial) => { const x = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: '', fragmentShader: '' }; q.onBeforeCompile(x as never, null as never); return x.uniforms; }; expect(leggi(tinge(m, 60, 0.5)).vPia.value[0].w).toBe(0.5); expect(leggi(tinge(m, 60)).vPia.value[0].w).toBe(1); expect(leggi(tinge(m, 60, 0.5)).vMat.value.x).toBe(-1);
  });
  it('sorgenti e modelli vanno insieme', () => { for (const t of Object.keys(TIPI)) expect(existsSync(fileURLToPath(new URL(`../../../../art/sorgenti/armi/serie/${t}.py`, import.meta.url))), t).toBe(true); });
});
