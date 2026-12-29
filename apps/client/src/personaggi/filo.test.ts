// Ogni colpo taglia con il filo, non con il piatto né con il dorso (Daniele, 28/12/2026: "le spade e i pugnali sembrano mantenute al contrario").
// Si guarda la lama nel gioco vero, fotogramma per fotogramma: il filo è +x della presa, la lama +y. Se fallisce si rifà il giro del ferro (filo_lama.py), mai il limite.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { Corredo } from './corredi.ts';
import { caricaProva, pugnali, scena, spadaNinja, spadone } from './scena-prova.ts';

beforeAll(caricaProva);
/** gradi fra il filo e il verso del taglio nel tratto veloce del colpo: il valore di mezzo */
const storto = (c: Corredo | null, nome: string, sec: number, mano: 'r' | 'l' = 'r') => {
  const s = scena(); if (c) s.p.cambia(c); s.p.allerta = true; s.passo(0.8); const q = s.p as unknown as { ossa: Map<string, THREE.Object3D>; presa: number; presaS: number; corredo: Corredo }, osso = q.ossa.get('presa_' + mano)!, lunga = mano === 'l' || c === pugnali ? 0.35 : 0.8;
  const righe: { p: THREE.Vector3; b: THREE.Vector3; e: THREE.Vector3; u: number }[] = []; let t = 0; const k = +nome.at(-1)!; if (k > 1) { s.p.mossa('attacco' + (k - 1), sec); s.passo(sec); } /* come in partita: ogni colpo nasce da quello prima */ s.p.mossa(nome, sec);
  s.passo(sec, () => { const m = osso.matrixWorld, b = new THREE.Vector3().setFromMatrixColumn(m, 1).normalize(), e = new THREE.Vector3().setFromMatrixColumn(m, 0).normalize().applyAxisAngle(b, mano === 'r' ? q.presa : q.presaS); righe.push({ p: new THREE.Vector3().setFromMatrixPosition(m).addScaledVector(b, lunga), b, e, u: (t += 1 / 60) / sec }); });
  const m = q.corredo.mosse[nome], sc = m.eventi.filter((e) => e[1].startsWith('scia')).map((e) => e[0]), tratti = m.lame?.[mano] ?? (mano === 'r' ? [[sc[0] ?? 0.2, sc[1] ?? 0.6]] : []), v: [number, number][] = [];
  for (let i = 1; i < righe.length - 1; i++) { const r = righe[i]; if (!tratti.some(([a, z]) => r.u >= a && r.u <= z)) continue; const w = righe[i + 1].p.clone().sub(righe[i - 1].p); w.addScaledVector(r.b, -w.dot(r.b)); v.push([w.length() * 30, THREE.MathUtils.radToDeg(r.e.angleTo(w))]); }
  if (!v.length) return null; const max = Math.max(...v.map((x) => x[0])), g = v.filter((x) => x[0] > max * 0.55).map((x) => x[1]).sort((a, b) => a - b); return g[Math.floor(g.length / 2)];
};
describe('il filo va avanti in ogni colpo', () => {
  for (const [nome, c, sec] of [['spada', () => null, 0.667], ['spadone', () => spadone, 0.833], ['pugnali', () => pugnali, 0.425], ['spada del Ninja', () => spadaNinja, 0.556]] as const) it(nome, () => {
    const conti: string[] = []; for (let i = 1; i <= 5; i++) for (const l of ['r', 'l'] as const) { if (l === 'l' && nome !== 'pugnali') continue; const g = storto(c(), 'attacco' + i, sec, l); if (g !== null && g > 35) conti.push(`attacco${i} ${l}: ${g.toFixed(0)} gradi`); }
    expect(conti).toEqual([]);
  });
});
