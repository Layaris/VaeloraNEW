// Le undici abilità dell'Eclissario: tempi della simulazione, colori suoi, nessun disegno in più mentre si gioca.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ABILITA } from '../gioco/azioni.ts';
import { Effetti, type Autore, type Mira } from './abilita.ts';
import { DEL_ECLISSARIO, dellEclissario, TEMPI_ECLISSARIO, TINTE_ECLISSARIO } from './eclissario.ts';
vi.mock('./leone.ts', async () => { const { Texture } = await import('three'); return { disegnaLeone: () => new Texture() }; });
const crea = (grado: number, mire: Mira[] = []) => { const scena = new THREE.Scene(), e = new Effetti(scena, () => 0, 900, { scuoti() {}, ferma() {} }), pos = new THREE.Vector3(), petto = new THREE.Vector3(), a: Autore = { pos, dir: 0.4, petto: () => petto.copy(pos).setY(1.2), mio: true, grado: () => grado, mira: () => mire[0] ?? null, tutti: () => mire }; let t = 0; const avanti = (s: number) => { for (const fine = t + s; t < fine; ) { t += 1 / 60; e.aggiorna(t); } }; avanti(0.05); return { scena, e, a, avanti }; };
const spia = (e: Effetti) => vi.spyOn(e.particelle, 'nasce');
describe('effetti dell\'Eclissario', () => {
  it('ci sono tutte e undici, con gesto e colore, e non rubano quelle degli altri', () => {
    const testo = readFileSync(new URL('../../../../dati/classi.json', import.meta.url), 'utf8'); expect(DEL_ECLISSARIO.size).toBe(11);
    for (const id of DEL_ECLISSARIO) { expect(testo).toContain(`"${id}"`); expect(ABILITA[id], id).toBeTruthy(); expect(dellEclissario(id)).not.toBeNull(); } expect(dellEclissario('raffica')).toBeNull(); expect(dellEclissario(undefined)).toBeNull();
  });
  it('i colpi cadono quando li dà la simulazione', () => {
    const sim = readFileSync(new URL('../../../../packages/sim/src/combattimento/mosse.ts', import.meta.url), 'utf8');
    for (const [id, quando] of Object.entries(TEMPI_ECLISSARIO)) { if (id === 'potenziamento') continue; const m = sim.match(new RegExp(`\\b${id}: \\{ t: ([.\\d]+)`)); expect(m, id).not.toBeNull(); expect(quando, id).toBeCloseTo(Number(m![1])); const g = ABILITA[id]; if (g.impatti.length) expect(Math.abs(g.impatti[0] * g.durata - quando), id).toBeLessThan(0.07); }
  });
  it('a ogni grado parte, finisce e non aggiunge disegni alla scena', () => {
    for (const grado of [0, 2, 4]) { const p = crea(grado, [{ x: 1, y: 0, z: 5, alto: 1.6 }, { x: 2, y: 0, z: 6, alto: 1.6 }]), n = p.scena.children.length; for (const id of DEL_ECLISSARIO) { const s = spia(p.e); p.e.mossa(id, p.a, 0.6); p.avanti(2.4); expect(s.mock.calls.length, `${id} ${grado}`).toBeGreaterThan(12); s.mockRestore(); } expect(p.scena.children.length).toBe(n); }
  });
  it('i Riflessi arrivano a quattro nemici al massimo e senza nemici partono lo stesso', () => {
    const mire = Array.from({ length: 7 }, (_, i) => ({ x: i, y: 0, z: 5 + i, alto: 1.6 })), p = crea(1, mire), s = spia(p.e); p.e.mossa('spiriti_vendicativi', p.a, 0.6); p.avanti(2); const lontani = s.mock.calls.filter(([q]) => q.x > 5.5 && q.tipo >= 4); expect(lontani.length).toBe(0); const q = crea(1), z = spia(q.e); q.e.mossa('spiriti_vendicativi', q.a, 0.6); q.avanti(1); expect(z.mock.calls.length).toBeGreaterThan(10);
  });
  it('la Luce è fredda e l\'Ombra è viola: il blu notte resta scuro', () => { const T = TINTE_ECLISSARIO; expect(T.azzurro.b).toBeGreaterThan(T.azzurro.r * 3); expect(T.viola.b).toBeGreaterThan(T.viola.g * 5); expect(Math.max(T.notte.r, T.notte.g, T.notte.b)).toBeLessThan(0.1); });
  it('i quattro potenziamenti lasciano un\'aura addosso, ognuna della sua forma, e si spengono con lo stato', () => {
    const forme = new Set<number>(); for (const id of ['lama_vorace', 'guscio_ombra', 'velo_cinereo', 'patto_sangue']) { const p = crea(3), n = p.scena.children.length; p.e.resta(id, true, p.a); const s = vi.spyOn(p.e.particelle, 'nasce'); p.avanti(4); const legate = s.mock.calls.filter(([q]) => q.tipo > 100); expect(legate.length, id).toBeGreaterThan(5); expect(legate.every(([q]) => q.y < 1.7), id).toBe(true); forme.add(legate[0][0].tipo); p.e.resta(id, false, p.a); s.mockClear(); p.avanti(2); expect(s.mock.calls.length, id).toBe(0); expect(p.scena.children.length).toBe(n); } expect(forme.size).toBe(4);
  });
});
