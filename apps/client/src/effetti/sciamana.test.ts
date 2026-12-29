// Le undici abilità della Sciamana: tempi della simulazione, colori suoi, nessun disegno in più mentre si gioca.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ABILITA } from '../gioco/azioni.ts';
import { Effetti, type Autore, type Mira } from './abilita.ts';
import { DELLA_SCIAMANA, dellaSciamana, FULMINI, TEMPI_SCIAMANA } from './sciamana.ts';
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
    expect(FULMINI.quanti * FULMINI.ogni).toBeCloseTo(3); const mire = Array.from({ length: 8 }, (_, i) => ({ x: i * 2, y: 0, z: 4, alto: 1.6 })), p = crea(1, mire), s = spia(p.e); p.e.mossa('saetta_errante', p.a, 0.5); p.avanti(1.5); const dove = (l: typeof s.mock.calls) => new Set(l.map(([q]) => `${q.x.toFixed(1)} ${q.z.toFixed(1)}`)).size; /* si contano i posti colpiti: ogni scarica trema più volte */ expect(dove(s.mock.calls.filter(([q]) => q.tipo === 12))).toBe(5); expect(s.mock.calls.every(([q]) => q.x < 9)).toBe(true);
    const q = crea(1, mire), z = spia(q.e); q.e.mossa('tempesta', q.a, 0.8); q.avanti(3.8); expect(dove(z.mock.calls.filter(([k]) => k.tipo === 12 && k.vy < -0.6))).toBe(5); /* solo quelli che cadono: gli altri corrono dentro la nube */
  });
  it('le quattro benedizioni lasciano un\'aura addosso, ognuna della sua forma, e si spengono con lo stato', () => {
    const forme = new Set<number>(); for (const id of ['scudo_giada', 'ardore_fenice', 'fonte_vita', 'ali_seta']) { const p = crea(3), n = p.scena.children.length; p.e.resta(id, true, p.a); const s = spia(p.e); p.avanti(4); const legate = s.mock.calls.filter(([q]) => q.tipo > 100); expect(legate.length, id).toBeGreaterThan(5); expect(legate.every(([q]) => Math.abs(q.x) < 1.5 && Math.abs(q.z) < 1.5 && q.y < 1.7), id).toBe(true); forme.add(legate[0][0].tipo); p.e.resta(id, false, p.a); s.mockClear(); p.avanti(2); expect(s.mock.calls.length, id).toBe(0); expect(p.scena.children.length).toBe(n); } expect(forme.size).toBe(4);
  });
  it('le aure sono solo di chi lancia: la magia di un altro non accende la mia', () => { const p = crea(2); p.a.mio = false; const s = spia(p.e); p.e.mossa('scudo_giada', p.a, 0.6); p.avanti(3); expect(s.mock.calls.some(([q]) => q.tipo > 100)).toBe(false); });
  it('le aure degli altri giocatori: solo i più vicini entro 18 metri, ognuno col suo posto, e se ne vanno con lui', () => {
    const p = crea(1); p.e.resta('scudo_giada', true, p.a); const altro = (x: number): Autore => ({ pos: new THREE.Vector3(x, 0, 0), dir: 0, petto: () => new THREE.Vector3(x, 1.2, 0) }); for (let i = 1; i <= 12; i++) p.e.aura(i, 'scudo_giada', true, altro(i * 2), 3); const s = spia(p.e); p.avanti(4);
    const posti = new Set(s.mock.calls.map(([q]) => Math.floor(q.tipo / 100)).filter((n) => n > 0)); expect([...posti].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]); expect(p.e.particelle.ancore.value.slice(1).every((v) => v.x >= 2 && v.x <= 14)).toBe(true);
    for (let i = 1; i <= 12; i++) if (i % 2) p.e.via(i); else p.e.aura(i, 'scudo_giada', false, null); s.mockClear(); p.avanti(3); expect(s.mock.calls.every(([q]) => q.tipo < 200)).toBe(true);
  });
  it('un\'aura di cui non arriva la fine si spegne da sola', () => { const p = crea(1), a: Autore = { pos: new THREE.Vector3(2, 0, 0), dir: 0, petto: () => new THREE.Vector3(2, 1.2, 0) }; p.e.resta('ali_seta', false, p.a); p.avanti(1); p.e.aura(7, 'scudo_giada', true, a, 3, 5); const s = spia(p.e); p.avanti(4); expect(s.mock.calls.length).toBeGreaterThan(3); p.avanti(6); s.mockClear(); p.avanti(4); expect(s.mock.calls.length).toBe(0); });
});
