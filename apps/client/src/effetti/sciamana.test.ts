// Le undici abilità della Sciamana: tempi della simulazione, colori suoi, nessun disegno in più mentre si gioca.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ABILITA } from '../gioco/azioni.ts';
import { Effetti, type Autore, type Mira } from './abilita.ts';
import { DELLA_SCIAMANA, dellaSciamana, FULMINI, TEMPI_SCIAMANA } from './sciamana.ts';
vi.mock('./leone.ts', async () => { const { Texture } = await import('three'); return { disegnaLeone: () => new Texture() }; });
const crea = (grado: number, mire: Mira[] = []) => { const scena = new THREE.Scene(), e = new Effetti(scena, () => 0, 900, { scuoti() {}, ferma() {} }), pos = new THREE.Vector3(), petto = new THREE.Vector3(), a: Autore = { pos, dir: 0.4, petto: () => petto.copy(pos).setY(1.2), mio: true, grado: () => grado, mira: () => mire[0] ?? null, tutti: () => mire }; let t = 0; const avanti = (s: number) => { for (const fine = t + s; t < fine; ) { t += 1 / 60; e.aggiorna(t); } }; avanti(0.05); return { scena, e, a, avanti }; };
const spia = (e: Effetti) => vi.spyOn(e.particelle, 'nasce');
describe('effetti della Sciamana', () => {
  it('ci sono tutte e undici, con gesto e colore, e non rubano quelle degli altri', () => {
    const testo = readFileSync(new URL('../../../../dati/classi.json', import.meta.url), 'utf8'); expect(DELLA_SCIAMANA.size).toBe(11);
    for (const id of DELLA_SCIAMANA) { expect(testo).toContain(`"${id}"`); expect(ABILITA[id], id).toBeTruthy(); expect(dellaSciamana(id)).not.toBeNull(); } expect(dellaSciamana('raffica')).toBeNull(); expect(dellaSciamana(undefined)).toBeNull();
  });
  it('i colpi cadono quando li dà la simulazione', () => {
    const sim = readFileSync(new URL('../../../../packages/sim/src/combattimento/mosse.ts', import.meta.url), 'utf8');
    for (const [id, quando] of Object.entries(TEMPI_SCIAMANA)) { if (id === 'potenziamento') continue; const m = sim.match(new RegExp(`\\b${id}: \\{ t: ([.\\d]+)`)); expect(m, id).not.toBeNull(); expect(quando, id).toBeCloseTo(Number(m![1])); const g = ABILITA[id]; if (g.impatti.length) expect(Math.abs(g.impatti[0] * g.durata - quando), id).toBeLessThan(0.07); }
  });
  it('a ogni grado parte, finisce e non aggiunge disegni alla scena', () => {
    for (const grado of [0, 2, 4]) { const p = crea(grado, [{ x: 1, y: 0, z: 5, alto: 1.6 }, { x: 2, y: 0, z: 6, alto: 1.6 }]), n = p.scena.children.length; for (const id of DELLA_SCIAMANA) { const s = spia(p.e); p.e.mossa(id, p.a, 0.6); p.avanti(3.8); expect(s.mock.calls.length, `${id} ${grado}`).toBeGreaterThan(12); s.mockRestore(); } expect(p.scena.children.length).toBe(n); }
  });
  it('la Tempesta dà cinque fulmini in tre secondi, la Saetta arriva a cinque nemici', () => {
    expect(FULMINI.quanti * FULMINI.ogni).toBeCloseTo(3); const mire = Array.from({ length: 8 }, (_, i) => ({ x: i * 2, y: 0, z: 4, alto: 1.6 })), p = crea(1, mire), s = spia(p.e); p.e.mossa('saetta_errante', p.a, 0.5); p.avanti(1.5); expect(s.mock.calls.filter(([q]) => q.tipo === 12).length).toBe(15); expect(s.mock.calls.every(([q]) => q.x < 9)).toBe(true);
    const q = crea(1, mire), z = spia(q.e); q.e.mossa('tempesta', q.a, 0.8); q.avanti(3.8); expect(z.mock.calls.filter(([k]) => k.tipo === 12).length).toBe(15);
  });
});
