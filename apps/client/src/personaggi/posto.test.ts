// Il corpo resta vicino al posto del personaggio: è il gioco a portarlo avanti. Se la mossa lo porta via per conto suo, alla fine il corpo deve scivolare indietro, e si vede come uno scatto.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { beforeAll, expect, it, vi } from 'vitest';
import { caricaProva, scena } from './scena-prova.ts';
vi.setConfig({ testTimeout: 60000 }); beforeAll(caricaProva);
import { MOSSE } from './mosse-guerriero.ts';
import { MOSSE_ARCO } from './mosse-arco.ts';
import { MOSSE_ECLISSARIO } from './mosse-eclissario.ts';
import { MOSSE_PUGNALI } from './mosse-pugnali.ts';
import { MOSSE_SPADA_NINJA } from './mosse-spada_ninja.ts';
import { MOSSE_SPADONE } from './mosse-spadone.ts';
import { MOSSE_VENTAGLIO } from './mosse-ventaglio.ts';
const ARMI = [['', MOSSE], ['_spadone', MOSSE_SPADONE], ['_pugnali', MOSSE_PUGNALI], ['_spada_ninja', MOSSE_SPADA_NINJA], ['_arco', MOSSE_ARCO], ['_eclissario', MOSSE_ECLISSARIO], ['_ventaglio', MOSSE_VENTAGLIO]] as const;
it.each(ARMI)('mosse%s: il bacino non si allontana dal suo posto e non corre via da solo', async (arma, mosse) => {
  const b = readFileSync(new URL(`../../public/modelli/personaggi/guerriero_mosse${arma}.glb`, import.meta.url));
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, '');
  const e = scena(), padre = (e.p as unknown as { ossa: Map<string, THREE.Bone> }).ossa.get('pelvis')!.parent!; padre.updateWorldMatrix(true, false); const gira = new THREE.Quaternion().setFromRotationMatrix(padre.matrixWorld);
  for (const c of g.animations) {
    if (/morte|caduta|cammina|corre|arresto|giro|parte|schiv|rialza|sied/.test(c.name)) continue;
    const t = c.tracks.find((q) => /(pelvis|Hips)\.position$/.test(q.name)); if (!t) continue;
    const s = new THREE.LinearInterpolant(t.times, t.values, 3, new Float32Array(3)), p = (x: number) => { const v = s.evaluate(x), o = new THREE.Vector3(v[0], v[1], v[2]).applyQuaternion(gira), m = (mosse as Record<string, { strada?: readonly number[] }>)[c.name]?.strada, i = Math.min(x * 60, (m?.length ?? 1) - 1), n = Math.floor(i), via = m ? m[n] + ((m[n + 1] ?? m[n]) - m[n]) * (i - n) : 0; return [o.x, o.z + via]; }, z = p(0); let lontano = 0, quando = 0, veloce = 0, qv = 0, prima = z;
    for (let x = 1 / 60; x <= c.duration; x += 1 / 60) { const o = p(x), d = Math.hypot(o[0] - z[0], o[1] - z[1]), v = Math.hypot(o[0] - prima[0], o[1] - prima[1]) * 60; if (d > lontano) { lontano = d; quando = x; } if (v > veloce) { veloce = v; qv = x; } prima = o; }
    if (process.env.VEDI) console.log(`MIS ${arma} ${c.name} lontano ${lontano.toFixed(2)} a ${quando.toFixed(2)} veloce ${veloce.toFixed(1)} a ${qv.toFixed(2)} dura ${c.duration.toFixed(2)}`);
    expect(lontano, `${c.name}: lontano a ${quando.toFixed(2)}`).toBeLessThan(0.75); expect(veloce, `${c.name}: corre a ${qv.toFixed(2)}`).toBeLessThan(/^colpito/.test(c.name) ? 8 : arma === '_arco' ? 5.5 : 4.6); /* un colpo ricevuto butta davvero indietro; chi colpisce sposta il peso, non vola */
  }
});
