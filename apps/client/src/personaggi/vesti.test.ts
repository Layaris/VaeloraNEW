import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { aspettoDi, haPesante, POSTO_REGNO, tinge } from './vesti.ts';
import { rivesti, vestiRegno } from './regno.ts';

describe('armatura che si vede', () => {
  it('fino ai Predoni il corpo di sempre, dai Tumuli la pesante con la sua serie', () => {
    for (const id of [undefined, '', 'corazza_1', 'corazza_15', 'spada_20', 'elmo_32', 'inventata_40']) expect(aspettoDi(id), String(id)).toBeNull();
    for (const l of [20, 26, 32, 38, 45, 52, 60, 68, 75, 82, 90, 95]) expect(aspettoDi('corazza_' + l)).toBe(l); expect(aspettoDi('pesante')).toBe(38);
  });
  it('la tinta è una copia sola per serie e la Capitale sente il regno', () => {
    const m = new THREE.MeshStandardMaterial({ name: 'pesante' }), a = tinge(m, 32); expect(tinge(m, 32)).toBe(a); expect(a.name).toBe('pesante'); expect(tinge(m, 38)).toBe(m); expect(tinge(m, 26).customProgramCacheKey()).not.toBe(a.customProgramCacheKey()); expect(tinge(m, 20).customProgramCacheKey()).toBe(a.customProgramCacheKey());
    const s = { uniforms: {}, vertexShader: '', fragmentShader: '#include <map_fragment>\n#include <emissivemap_fragment>' } as any, r = new THREE.Group(), q = new THREE.Mesh(new THREE.BufferGeometry(), a); r.add(q); a.onBeforeCompile({ ...s, uniforms: {} }, null as any); vestiRegno(r, 'umbrar'); (q.material as THREE.Material).onBeforeCompile(s, null as any);
    expect(s.fragmentShader).not.toContain(POSTO_REGNO); expect(s.fragmentShader).toContain('float dove = cambiaRegno'); q.material = tinge(m, 45); rivesti(r); expect(q.material).not.toBe(tinge(m, 45));
  });
  it('la pesante c\'è per tutti gli otto corpi; quelle del Ninja e dell\'Eclissario tengono gli orli d\'argento e i panni suoi', () => {
    for (const c of ['guerriero', 'guerriera', 'ninja', 'ninja_f', 'eclissario', 'eclissario_f', 'sciamana', 'sciamana_f']) expect(haPesante(c), c).toBe(true); expect(haPesante('altro')).toBe(false);
    const di = (name: string) => { const s = { uniforms: {}, vertexShader: '', fragmentShader: '#include <map_fragment>\n#include <emissivemap_fragment>' } as any; tinge(new THREE.MeshStandardMaterial({ name }), 45).onBeforeCompile(s, null as any); return s.fragmentShader as string; };
    for (const n of ['ninja_pesante', 'eclissario_pesante']) expect(di(n)).toContain('ORLI_ARGENTO'); expect(di('sciamana_pesante')).not.toContain('#define ORLI_ARGENTO'); expect(di('sciamana_pesante')).toContain('#define SETA_CHIARA'); expect(di('pesante')).not.toContain('#define SETA_CHIARA'); expect(di('pesante')).not.toContain('#define ORLI_ARGENTO');
  });
});
