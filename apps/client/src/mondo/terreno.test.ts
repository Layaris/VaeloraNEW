import { expect, it } from 'vitest'; import type * as THREE from 'three';
import { creaTerreno } from './terreno.ts'; import { svolgi, type Lavoro } from './calcoli.ts'; import type { Cantiere } from './cantiere.ts';

it('due salti ravvicinati, andata e ritorno: il suolo torna quello fine, non resta la versione grossa', () => {
  const attesa: (() => void)[] = [], cantiere = { chiedi: (l: Lavoro, _p: number, f: (e: never) => void) => { if (l.t === 'suolo') attesa.push(() => f(svolgi(l) as never)); } } as unknown as Cantiere;
  const t = creaTerreno('bassa', cantiere, { copyTextureToTexture() {}, initTexture() {} } as unknown as THREE.WebGLRenderer), finisci = () => { while (attesa.length) attesa.shift()!(); };
  const A = { x: 52, z: -120 }, B = { x: -330, z: -20 }, d = t.pesi.image.data as Uint8Array, N = 512, n1 = 64;
  // confronta un quadrato della carta con il conto fatto da zero
  const diverso = (tx: number, tz: number) => { const s = svolgi({ t: 'suolo', tx, tz, N: n1, M: 64 }), P = (v: number) => ((v + 4) % 8 + 8) % 8; let e = 0; for (let r = 0; r < n1; r++) for (let c = 0; c < n1; c++) e += Math.abs(d[((P(tz) * n1 + r) * N + P(tx) * n1 + c) * 4] - s.pesi[(r * n1 + c) * 4]); return e / (n1 * n1); };
  t.servi(A.x, A.z); finisci(); expect(diverso(0, -2)).toBe(0); t.avvia();
  t.servi(B.x, B.z, true); /* si riparte prima che arrivi niente */ t.servi(A.x, A.z, true); finisci();
  for (const [x, z] of [[0, -2], [0, -3], [1, -2], [2, -4], [-3, 0]]) expect(diverso(x, z)).toBe(0);
  t.libera();
}, 600_000);
