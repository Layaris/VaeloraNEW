// Le armature delle prime serie (docs/06): ogni livello ha i suoi pezzi per ogni corpo, e il vestito prende la tinta della serie senza toccare i colori del regno.
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { CON_PEZZI, serieDi } from './vesti.ts';
import { segnaPanno, tingeAbito } from './tinte.ts';

const CORPI = ['guerriero', 'guerriera', 'ninja', 'ninja_f', 'eclissario', 'eclissario_f', 'sciamana', 'sciamana_f'], file = (n: string) => fileURLToPath(new URL(`../../public/modelli/armature/${n}.glb`, import.meta.url));
const testa = (n: string) => { const b = readFileSync(file(n)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };
describe('armature serie per serie', () => {
  it('dal livello 1 in su ogni armatura ha la sua serie', () => {
    for (const s of [1, 5, 10, 15, 20, 26, 32, 95]) expect(serieDi('corazza_' + s)).toBe(s); for (const n of [undefined, '', 'spada_10', 'inventata_5']) expect(serieDi(n)).toBeNull();
  });
  it('i pezzi ci sono per gli otto corpi, in tre livelli, leggeri, e solo con ossa che il corpo ha', () => {
    for (const c of CORPI) for (const s of CON_PEZZI) {
      const n = `${c}_${s}`; expect(existsSync(file(n)), n).toBe(true); expect(statSync(file(n)).size, n).toBeLessThan(560 * 1024); const j = testa(n), maglie = j.nodes.filter((q: any) => q.mesh !== undefined), tri = (q: any) => j.accessors[j.meshes[q.mesh].primitives[0].indices].count / 3;
      expect(maglie.map((q: any) => q.name).sort(), n).toEqual(['serie', 'serie_l1', 'serie_l2']); const [a, b, d] = ['serie', 'serie_l1', 'serie_l2'].map((k) => tri(maglie.find((q: any) => q.name === k))); expect(a, n).toBeLessThan(10000); expect(b, n).toBeLessThan(a * 0.5); expect(d, n).toBeLessThan(1300);
      const corpo = readFileSync(fileURLToPath(new URL(`../../public/modelli/personaggi/${c}_l1.glb`, import.meta.url))), ossa = new Set(JSON.parse(corpo.subarray(20, 20 + corpo.readUInt32LE(12)).toString()).nodes.map((q: any) => q.name)); for (const o of j.skins[0].joints) expect(ossa.has(j.nodes[o].name), `${n}: ${j.nodes[o].name}`).toBe(true);
    }
  });
  it('la tinta del vestito è una copia per serie, un programma per classe, e dalla 20 il Guerriero ha la corazza', () => {
    const m = new THREE.MeshStandardMaterial({ name: 'guerriero' }), a = tingeAbito(m, 'guerriera', 5); expect(tingeAbito(m, 'guerriera', 5)).toBe(a); expect(a).not.toBe(m); expect(a.customProgramCacheKey()).toBe(tingeAbito(m, 'guerriera', 15).customProgramCacheKey()); expect(tingeAbito(m, 'guerriera', 20)).toBe(m); expect(tingeAbito(m, 'ninja_f', 20)).not.toBe(m); expect(tingeAbito(m, 'sciamana_f', 5).customProgramCacheKey()).not.toBe(a.customProgramCacheKey());
  });
  it('sulla Sciamana la carne resta fuori dalla tinta', () => {
    const g = new THREE.BufferGeometry(); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array([0, 0, 0, 0, 1, 0, 0, 0]), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array([1, 0, 0, 0, 1, 0, 0, 0]), 4)); segnaPanno(g, [{ name: 'head' }, { name: 'spine_03' }], 'sciamana_f'); expect([...g.getAttribute('aPanno').array]).toEqual([0, 255]);
  });
});
