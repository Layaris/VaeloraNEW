// Le undici abilità del Ninja: tempi della simulazione, corpo che torna sempre, nessun disegno in più mentre si gioca.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ABILITA } from '../gioco/azioni.ts';
import { PORTATA } from '../gioco/bersagli.ts';
import { Effetti, type Autore } from './abilita.ts';
import { SegniNinja } from './ninja-forme.ts';
import { DEL_NINJA, delNinja, RIAPPARE, TEMPI_NINJA } from './ninja.ts';

// il muso del leone è un disegno su tela, che fuori dal browser non c'è
vi.mock('./leone.ts', async () => { const { Texture } = await import('three'); return { disegnaLeone: () => new Texture() }; });

let grado = 2;
const crea = () => {
  const scena = new THREE.Scene(), e = new Effetti(scena, () => 0, 400, { scuoti() {}, ferma() {} }), pos = new THREE.Vector3(), petto = new THREE.Vector3(), viste: boolean[] = [];
  const a: Autore = { pos, dir: 0.4, petto: () => petto.copy(pos).setY(1.2), corpo: (si) => { viste.push(si); }, mio: true, grado: () => grado }, punta = new THREE.Vector3(0, 1, 1), base = new THREE.Vector3(0, 1, 0);
  let t = 0; const avanti = (sec: number) => { for (const fine = t + sec; t < fine; ) { t += 1 / 60; e.aggiorna(t, punta, base); } }; avanti(0.05); return { scena, e, a, viste, avanti };
};
describe('effetti del Ninja', () => {
  it('ci sono tutte le abilità delle due Vie e la base, con gesto e colore', () => {
    const classi = JSON.parse(readFileSync(new URL('../../../../dati/classi.json', import.meta.url), 'utf8')); const testo = JSON.stringify(classi);
    expect(DEL_NINJA.size).toBe(11); for (const id of DEL_NINJA) { expect(testo).toContain(`"${id}"`); expect(ABILITA[id], id).toBeTruthy(); expect(delNinja(id)).not.toBeNull(); } expect(delNinja('fendente_sole')).toBeNull(); expect(delNinja(undefined)).toBeNull();
  });
  it('i colpi cadono quando li dà la simulazione', () => {
    const sim = readFileSync(new URL('../../../../packages/sim/src/combattimento/mosse.ts', import.meta.url), 'utf8');
    for (const id of ['lame_gemelle', 'passo_ombra', 'pioggia_lame', 'freccia_perforante', 'raffica', 'cielo_frecce', 'lama_volante'] as const) { const m = sim.match(new RegExp(`\\b${id}: \\{ t: ([.\\d]+)`)); expect(m, id).not.toBeNull(); expect(TEMPI_NINJA[id][0], id).toBeCloseTo(Number(m![1])); }
    for (const id of ['lame_gemelle', 'pioggia_lame'] as const) { const m = ABILITA[id]; m.impatti.forEach((q, i) => expect(q * m.durata, `${id} ${i}`).toBeCloseTo(TEMPI_NINJA[id][0] + i * TEMPI_NINJA[id][1], 1)); expect(PORTATA[id]).toBeTruthy(); }
  });
  it('nel Passo d\'Ombra il corpo sparisce un attimo e torna sempre, anche se la mossa si interrompe', () => {
    const p = crea(); p.e.mossa('passo_ombra', p.a, 0.35); p.avanti(0.2); expect(p.viste.at(-1)).toBe(false); p.a.pos.set(3, 0, 5); p.avanti(RIAPPARE - 0.16); expect(p.viste.at(-1)).toBe(true);
    const lento = crea(); lento.e.mossa('passo_ombra', lento.a, 0.35); lento.avanti(0.34); expect(lento.viste.at(-1), 'il server risponde tardi: si aspetta').toBe(false); lento.a.pos.set(3, 0, 5); lento.avanti(0.1); expect(lento.viste.at(-1)).toBe(true);
    const mai = crea(); mai.e.mossa('passo_ombra', mai.a, 0.35); mai.avanti(0.52); expect(mai.viste.at(-1), 'nessun salto: il corpo torna lo stesso').toBe(true);
    const q = crea(); q.e.mossa('passo_ombra', q.a, 0.35); q.avanti(0.1); expect(q.viste.at(-1)).toBe(false); q.e.annullaInArrivo(); expect(q.viste.at(-1)).toBe(true); q.avanti(0.5); expect(q.viste.at(-1)).toBe(true);
  });
  it('a ogni grado tutte partono e finiscono senza numeri rotti e senza materiali nuovi al secondo giro', () => {
    const p = crea(), quanti = () => { const m = new Set<unknown>(); p.scena.traverse((o) => { if ((o as THREE.Mesh).material) m.add((o as THREE.Mesh).material); }); return m.size; };
    const giro = () => { for (const id of DEL_NINJA) for (let g = 0; g <= 4; g++) { grado = g; p.e.mossa(id, p.a, 0.5); p.avanti(id === 'cielo_frecce' ? 4 : 1.6); } }; giro(); const prima = quanti(); giro(); expect(quanti()).toBe(prima);
    p.scena.traverse((o) => { const g = (o as THREE.Mesh).geometry; for (const n of ['aPos', 'aVel', 'aCol', 'aDati', 'aGra', 'aForma', 'aVerso']) { const b = g?.getAttribute?.(n); if (b) for (const v of b.array as Float32Array) if (!Number.isFinite(v)) throw new Error(`numero rotto in ${n}`); } });
  });
  it('le sagome si spengono da sole: a mossa finita non resta niente acceso e niente da disegnare', () => {
    const p = crea(), segni = (p.e.ninja as unknown as { segni: SegniNinja }).segni, luci: THREE.Mesh[] = []; p.scena.traverse((o) => { if ((o as THREE.Mesh).geometry?.getAttribute('aForma')) luci.push(o as THREE.Mesh); }); expect(luci.length).toBe(2);
    for (const l of luci) { expect(l.visible, 'il programma si prepara al caricamento').toBe(true); l.onAfterRender(null as never, null as never, null as never, null as never, null as never, null as never); }
    for (const id of DEL_NINJA) { let massimo = 0; grado = 3; p.e.mossa(id, p.a, 0.5); for (let i = 0; i < 40; i++) { p.avanti(0.1); massimo = Math.max(massimo, segni.accesi); } expect(massimo, id).toBeGreaterThan(0); expect(massimo, `${id}: troppi disegni insieme`).toBeLessThan(48); p.avanti(0.6); expect(segni.accesi, id).toBe(0); expect(luci.some((l) => l.visible), id).toBe(false); }
  });
});
