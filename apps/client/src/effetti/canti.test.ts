// Le cose che si fanno stando fermi: la luce cresce per cinque secondi, scoppia solo se si arriva in fondo, e il suono tace quando ci si interrompe.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Effetti, type Autore } from './abilita.ts';
import { CANTI, CANTO } from './canti.ts';
import { PALLA } from './magia.ts';
vi.mock('./leone.ts', async () => { const { Texture } = await import('three'); return { disegnaLeone: () => new Texture() }; });
const crea = (giu = false) => {
  const scena = new THREE.Scene(), e = new Effetti(scena, () => 0, 900, { scuoti() {}, ferma() {} }), pos = new THREE.Vector3(), petto = new THREE.Vector3(), corpo = new THREE.Vector3(1.5, 0.2, 0);
  const a: Autore = { pos, dir: 0.4, petto: () => petto.copy(pos).setY(1.2), mio: true, grado: () => 0, mira: () => null, tutti: () => [], giu, steso: () => corpo }; let t = 0; const suoni: string[] = []; e.canti.avvisa = (id) => void suoni.push(id);
  const avanti = (s: number) => { for (const fine = t + s; t < fine; ) { t += 1 / 60; e.aggiorna(t); } }; avanti(0.05); return { scena, e, a, avanti, suoni };
};
describe('le cose che si fanno stando fermi', () => {
  it('tutte e quattro si accendono, finiscono e non lasciano disegni in più', () => {
    for (const id of CANTI) { const p = crea(id === 'rialza'), n = p.scena.children.length, s = vi.spyOn(p.e.particelle, 'nasce'); p.e.resta(id, true, p.a); p.avanti(CANTO); p.e.resta(id, false, p.a); p.avanti(0.1); expect(s.mock.calls.length, id).toBeGreaterThan(30); p.avanti(3); s.mockClear(); p.avanti(1); expect(s.mock.calls.length, id).toBe(0); expect(p.scena.children.length).toBe(n); s.mockRestore(); }
  });
  it('interrotte a metà non fanno il suono finale', () => {
    for (const [id, fine] of [['ritorno', 'canto_luce_via'], ['richiamo', 'canto_corno_via']] as const) { const p = crea(); p.e.resta(id, true, p.a); p.avanti(2.5); p.e.resta(id, false, p.a); p.avanti(1); expect(p.suoni.length, id).toBeGreaterThan(0); expect(p.suoni).not.toContain(fine); const q = crea(); q.e.resta(id, true, q.a); q.avanti(CANTO); q.e.resta(id, false, q.a); q.avanti(0.1); expect(q.suoni.at(-1)).toBe(fine); }
  });
  it('il ritorno ha cinque tocchi, uno al secondo', () => { const p = crea(); p.e.resta('ritorno', true, p.a); p.avanti(CANTO - 0.1); expect(p.suoni.filter((x) => x === 'canto_luce').length).toBeLessThanOrEqual(6); expect(p.suoni.length).toBeGreaterThanOrEqual(5); });
  it('la luce segue chi torna nel posto nuovo, e solo lui', () => { const p = crea(); p.avanti(1); expect(p.e.canti.saltato(80, 0, 80)).toBe(false); p.e.resta('ritorno', true, p.a); p.avanti(CANTO); expect(p.e.canti.saltato(80, 0, 80)).toBe(true); p.e.resta('ritorno', false, p.a); p.avanti(0.2); expect(p.e.canti.saltato(80, 0, 80)).toBe(true); p.avanti(1); expect(p.e.canti.saltato(80, 0, 80)).toBe(false); });
  it('chi è a terra ha la luce dove sta davvero il suo petto; chi aiuta non fa rumore', () => { const p = crea(true), s = vi.spyOn(p.e.particelle, 'nasce'); p.e.resta('rialza', true, p.a); p.avanti(2); const battiti = s.mock.calls.filter(([o]) => o.tipo === PALLA); expect(battiti.length).toBeGreaterThan(0); expect(battiti.every(([o]) => Math.abs(o.x - 1.5) < 0.01)).toBe(true); const q = crea(false); q.e.resta('rialza', true, q.a); q.avanti(4); expect(q.suoni).toEqual([]); });
  it('niente disegni piatti: né i canti né il livello usano più le forme', () => { for (const id of CANTI) { const p = crea(id === 'rialza'), s = vi.spyOn(p.e.forme, 'nasce'); p.e.resta(id, true, p.a); p.avanti(CANTO); p.e.resta(id, false, p.a); p.avanti(1); expect(s, id).not.toHaveBeenCalled(); } });
  it('salire di livello segue chi cammina e si spegne da solo', () => { const p = crea(), s = vi.spyOn(p.e.particelle, 'nasce'); let x = 0; p.e.canti.salita(() => ({ x, y: 0, z: 0 })); p.avanti(0.3); x = 20; s.mockClear(); p.avanti(1.4); expect(s.mock.calls.length).toBeGreaterThan(20); expect(s.mock.calls.every(([o]) => Math.abs(o.x - 20) < 3)).toBe(true); s.mockClear(); p.avanti(1); expect(s).not.toHaveBeenCalled(); });
});
describe('il colpo che arriva dopo il segnale di pericolo', () => {
  const forme = [{ tipo: 'cerchio', raggio: 3 }, { tipo: 'anello', interno: 4, raggio: 6 }, { tipo: 'cono', raggio: 6, angolo: 1.2 }, { tipo: 'linea', lunghezza: 8, larghezza: 2 }] as const;
  it('riempie la forma annunciata, solo quando scade', () => { for (const f of forme) { const p = crea(), s = vi.spyOn(p.e.particelle, 'nasce'); p.e.arriva(1, f, 10, 0, 0, 'terra', null, () => true); p.avanti(0.9); expect(s).not.toHaveBeenCalled(); p.avanti(0.3); expect(s.mock.calls.length, f.tipo).toBeGreaterThan(5); const largo = f.tipo === 'linea' ? f.lunghezza : f.raggio; for (const [o] of s.mock.calls) { expect(Math.hypot(o.x - 10, o.z), f.tipo).toBeLessThan(largo + 1); if (f.tipo === 'anello') expect(Math.hypot(o.x - 10, o.z)).toBeGreaterThan(3.9); } } });
  it('chi viene abbattuto prima non fa partire niente', () => { const p = crea(), s = vi.spyOn(p.e.particelle, 'nasce'); p.e.arriva(1, forme[0], 0, 0, 0, 'eruzione', new THREE.Color(1.7, 0.4, 0.05), () => false); p.avanti(1.5); expect(s).not.toHaveBeenCalled(); });
});
