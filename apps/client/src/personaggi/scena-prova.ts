// Il personaggio e il gioco in piccolo, per le prove: niente schermo, stessa simulazione e stesse chiamate di main.ts.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { CORSA, PASSO_MOTO, nuovoMoto, passoMoto, type Voglia } from '../gioco/movimento.ts';
import { dividi, monta, type Corredo } from './corredi.ts';
import { MOSSE } from './mosse-guerriero.ts';
import { MOSSE_SPADONE } from './mosse-spadone.ts';
import { MOSSE_PUGNALI } from './mosse-pugnali.ts';
import { MOSSE_SPADA_NINJA } from './mosse-spada_ninja.ts';
import { MOSSE_ARCO } from './mosse-arco.ts';
import { MOSSE_ECLISSARIO } from './mosse-eclissario.ts';
import { MOSSE_VENTAGLIO } from './mosse-ventaglio.ts';
import { Personaggio, type ModelloPersonaggio } from './index.ts';

let modello: ModelloPersonaggio;
export let spadone: Corredo; export let pugnali: Corredo; export let spadaNinja: Corredo; export let arco: Corredo; export let luna: Corredo; export let ventaglio: Corredo;
/** corpo, ferri e mosse veri letti dal disco: solo ossa, senza pelle né tavole di colori */
export async function caricaProva() {
  const file = (n: string) => { const b = readFileSync(new URL(`../../public/modelli/personaggi/${n}.glb`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file('guerriero_mosse'), '');
  // lo scheletro vero, letto dal modello più leggero: solo le ossa, senza pelle né texture
  const l2 = file('guerriero_l2'), j = JSON.parse(new TextDecoder().decode(new Uint8Array(l2, 20, new DataView(l2).getUint32(12, true)))) as { nodes: { name: string; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[]; scenes: { nodes: number[] }[]; skins: { joints: number[] }[] };
  const giunti = new Set(j.skins[0].joints), ossa: THREE.Bone[] = [], nodo = (i: number): THREE.Object3D => { const d = j.nodes[i], n = giunti.has(i) ? new THREE.Bone() : new THREE.Object3D(); n.name = d.name; if (d.translation) n.position.fromArray(d.translation); if (d.rotation) n.quaternion.fromArray(d.rotation); if (d.scale) n.scale.fromArray(d.scale); if (giunti.has(i)) ossa.push(n as THREE.Bone); for (const f of d.children ?? []) n.add(nodo(f)); return n; };
  const s = new THREE.Group(); for (const i of j.scenes[0].nodes) s.add(nodo(i)); const pelle = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); pelle.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); s.updateMatrixWorld(true); pelle.bind(new THREE.Skeleton(ossa), new THREE.Matrix4()); s.add(pelle);
  const clip = dividi(g.animations);
  const punti = (nome: string) => { const sc = new Uint8Array(file(nome).slice(0)), js = JSON.parse(new TextDecoder().decode(sc.subarray(20, 20 + new DataView(sc.buffer).getUint32(12, true)))) as { nodes: { name: string; translation?: number[] }[] }, arma = new THREE.Group(); for (const n of ['base_lama', 'punta_lama']) { const o = new THREE.Object3D(); o.name = n; o.position.fromArray(js.nodes.find((d) => d.name === n)!.translation!); arma.add(o); } return arma; };
  const arma = punti('sciabola'); spadone = monta(punti('spadone'), (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file('guerriero_mosse_spadone'), '')).animations, MOSSE_SPADONE);
  pugnali = monta(punti('pugnali'), (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file('guerriero_mosse_pugnali'), '')).animations, MOSSE_PUGNALI, 'pugnali');
  spadaNinja = monta(punti('sciabola'), (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file('guerriero_mosse_spada_ninja'), '')).animations, MOSSE_SPADA_NINJA, 'spada_ninja');
  luna = monta(punti('spada_luna'), (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file('guerriero_mosse_eclissario'), '')).animations, MOSSE_ECLISSARIO, 'spada_luna'); ventaglio = monta(punti('ventaglio'), (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file('guerriero_mosse_ventaglio'), '')).animations, MOSSE_VENTAGLIO, 'ventaglio');
  // l'arco: solo i punti e una scheggia per pezzo, la forma vera qui non serve
  const legno = new THREE.Group(); for (const n of ['arco', 'freccia']) { const o = new THREE.Group(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0.8, -0.1, 0, -0.5, -0.1], 3)); o.name = n; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); m.name = n + '_l0'; o.add(m); legno.add(o); }
  arco = monta(legno, (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file('guerriero_mosse_arco'), '')).animations, MOSSE_ARCO, 'arco');
  modello = { id: 'prova', livelli: [s, new THREE.Group(), new THREE.Group()], base: { nome: 'sciabola', arma, clip, mosse: MOSSE, piatto: [0, 0, -0.65, 0], tocca: /^(caduta|morte)$/ } };
  return modello;
}

/** il gioco in piccolo: stessa simulazione e stesse chiamate di main.ts */
export function scena(altezza: (x: number, z: number) => number = () => 0) {
  const p = new Personaggio(modello), mappa = { lato: 400, altezza, ostacoli: [] } as never, m = nuovoMoto(0, 0, 0, mappa), v: Voglia = { dx: 0, dz: 0, salta: false, moltiplicatore: 1, guarda: null }; p.suolo = altezza;
  const prima = [new THREE.Vector3(), new THREE.Vector3()], era = [false, false], stato = { striscia: [0, 0], alto: 0, scarto: 0, vista: 0 }; const q = p as unknown as { piedi: { pianta: THREE.Bone; fermo: boolean }[]; massa: { x: number; z: number }; vista: number };
  const passo = (secondi: number, ogni?: () => void) => { for (let i = 0; i < Math.round(secondi * 60); i++) {
    passoMoto(m, v, mappa); const l = Math.min(1, Math.hypot(v.dx, v.dz)), vel = Math.hypot(m.vx, m.vz); p.radice.position.set(m.x, m.y, m.z); p.radice.rotation.y = m.dir; p.intento = { vel: l * CORSA * v.moltiplicatore, dir: l > 0.05 ? Math.atan2(v.dx, v.dz) : m.dir };
    p.stato(vel > 3.2 ? 'corre' : vel > 0.25 ? 'cammina' : 'fermo', vel); p.aggiorna(PASSO_MOTO, 4); p.radice.updateMatrixWorld(true); stato.alto = 0; stato.vista = q.vista; stato.scarto = Math.hypot(q.massa.x, q.massa.z);
    q.piedi.forEach((f, j) => { const o = new THREE.Vector3().setFromMatrixPosition(f.pianta.matrixWorld); if (f.fermo && era[j] && o.y - altezza(o.x, o.z) < 0.03) stato.striscia[j] += Math.hypot(o.x - prima[j].x, o.z - prima[j].z); else stato.striscia[j] = 0; stato.alto = Math.max(stato.alto, o.y - altezza(o.x, o.z)); prima[j].copy(o); era[j] = f.fermo; }); ogni?.();
  } };
  return { p, m, v, stato, passo };
}
