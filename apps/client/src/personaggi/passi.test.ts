// Partenza, arresto e giro si approvano come mosse a sé: quando il corpo è fermo nessun piede è in volo, e un piede appoggiato non striscia mai.
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { CORSA, PASSO_MOTO, nuovoMoto, passoMoto, type Voglia } from '../gioco/movimento.ts';
import { MOSSE } from './mosse-guerriero.ts';
import { Personaggio, type ModelloPersonaggio } from './index.ts';

const SOPRA = /^(spine|clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb|neck|head|presa)/;
let modello: ModelloPersonaggio;
beforeAll(async () => {
  const file = (n: string) => { const b = readFileSync(new URL(`../../public/modelli/personaggi/${n}.glb`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file('guerriero_mosse'), '');
  // lo scheletro vero, letto dal modello più leggero: solo le ossa, senza pelle né texture
  const l2 = file('guerriero_l2'), j = JSON.parse(new TextDecoder().decode(new Uint8Array(l2, 20, new DataView(l2).getUint32(12, true)))) as { nodes: { name: string; children?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[]; scenes: { nodes: number[] }[]; skins: { joints: number[] }[] };
  const giunti = new Set(j.skins[0].joints), ossa: THREE.Bone[] = [], nodo = (i: number): THREE.Object3D => { const d = j.nodes[i], n = giunti.has(i) ? new THREE.Bone() : new THREE.Object3D(); n.name = d.name; if (d.translation) n.position.fromArray(d.translation); if (d.rotation) n.quaternion.fromArray(d.rotation); if (d.scale) n.scale.fromArray(d.scale); if (giunti.has(i)) ossa.push(n as THREE.Bone); for (const f of d.children ?? []) n.add(nodo(f)); return n; };
  const s = new THREE.Group(); for (const i of j.scenes[0].nodes) s.add(nodo(i)); const pelle = new THREE.SkinnedMesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); pelle.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); s.updateMatrixWorld(true); pelle.bind(new THREE.Skeleton(ossa), new THREE.Matrix4()); s.add(pelle);
  const clip = new Map<string, { sotto: THREE.AnimationClip; sopra: THREE.AnimationClip }>(); for (const c of g.animations) clip.set(c.name, { sopra: new THREE.AnimationClip(c.name, c.duration, c.tracks.filter((t) => SOPRA.test(t.name))), sotto: new THREE.AnimationClip(c.name, c.duration, c.tracks.filter((t) => !SOPRA.test(t.name))) });
  const sc = new Uint8Array(file('sciabola').slice(0)), js = JSON.parse(new TextDecoder().decode(sc.subarray(20, 20 + new DataView(sc.buffer).getUint32(12, true)))) as { nodes: { name: string; translation?: number[] }[] }, arma = new THREE.Group(); for (const n of ['base_lama', 'punta_lama']) { const o = new THREE.Object3D(); o.name = n; o.position.fromArray(js.nodes.find((d) => d.name === n)!.translation!); arma.add(o); }
  modello = { id: 'prova', livelli: [s, new THREE.Group(), new THREE.Group()], arma, clip };
});

/** il gioco in piccolo: stessa simulazione e stesse chiamate di main.ts */
function scena(altezza: (x: number, z: number) => number = () => 0) {
  const p = new Personaggio(modello), mappa = { lato: 400, altezza, ostacoli: [] } as never, m = nuovoMoto(0, 0, 0, mappa), v: Voglia = { dx: 0, dz: 0, salta: false, moltiplicatore: 1, guarda: null }; p.suolo = altezza;
  const prima = [new THREE.Vector3(), new THREE.Vector3()], era = [false, false], stato = { striscia: [0, 0], alto: 0, scarto: 0, vista: 0 }; const q = p as unknown as { piedi: { pianta: THREE.Bone; fermo: boolean }[]; massa: { x: number; z: number }; vista: number };
  const passo = (secondi: number, ogni?: () => void) => { for (let i = 0; i < Math.round(secondi * 60); i++) {
    passoMoto(m, v, mappa); const l = Math.min(1, Math.hypot(v.dx, v.dz)), vel = Math.hypot(m.vx, m.vz); p.radice.position.set(m.x, m.y, m.z); p.radice.rotation.y = m.dir; p.intento = { vel: l * CORSA * v.moltiplicatore, dir: l > 0.05 ? Math.atan2(v.dx, v.dz) : m.dir };
    p.stato(vel > 3.2 ? 'corre' : vel > 0.25 ? 'cammina' : 'fermo', vel); p.aggiorna(PASSO_MOTO, 4); p.radice.updateMatrixWorld(true); stato.alto = 0; stato.vista = q.vista; stato.scarto = Math.hypot(q.massa.x, q.massa.z);
    q.piedi.forEach((f, j) => { const o = new THREE.Vector3().setFromMatrixPosition(f.pianta.matrixWorld); if (f.fermo && era[j] && o.y - altezza(o.x, o.z) < 0.03) stato.striscia[j] += Math.hypot(o.x - prima[j].x, o.z - prima[j].z); else stato.striscia[j] = 0; stato.alto = Math.max(stato.alto, o.y - altezza(o.x, o.z)); prima[j].copy(o); era[j] = f.fermo; }); ogni?.();
  } };
  return { p, m, v, stato, passo };
}
const PIANO = () => 0, PENDIO = (_x: number, z: number) => z * 0.25, TRAVERSO = (x: number) => x * 0.25;
/** quanto è alto il punto più basso del piede: un piede regge anche col solo tallone */
const suolaBassa = (f: { pianta: THREE.Bone; piede: THREE.Bone; tacco: number }) => Math.min(new THREE.Vector3().setFromMatrixPosition(f.pianta.matrixWorld).y, new THREE.Vector3().setFromMatrixPosition(f.piede.matrixWorld).y - f.tacco - 0.007);
describe('partenze, arresti e giri del guerriero', () => {
  for (const [nome, suolo] of [['in piano', PIANO], ['in salita', PENDIO], ['di traverso', TRAVERSO]] as const) for (const [come, mol] of [['dalla corsa', 1], ['dalla camminata', 0.25]] as const)
    it(`arresto ${come} ${nome}: in ogni istante del passo, corpo fermo = piedi a terra`, () => {
      for (let k = 0; k < 12; k++) {
        const s = scena(suolo); s.v.moltiplicatore = mol; s.v.dz = 1; s.passo(1.2 + k * (mol === 1 ? 0.056 : 0.084)); s.v.dz = 0; let fermo = 0, t = 0; const dove = `istante ${k}`;
        s.passo(0.9, () => { t += PASSO_MOTO; fermo = s.stato.vista < 0.1 ? fermo + PASSO_MOTO : 0; if (fermo > 0.05) expect(s.stato.alto, `${dove} a ${t.toFixed(2)} s`).toBeLessThan(0.05); if (t > 0.5) expect(s.stato.alto, dove).toBeLessThan(0.03); expect(Math.max(...s.stato.striscia), `${dove} striscia a ${t.toFixed(2)} s`).toBeLessThan(0.015); expect(s.stato.scarto).toBeLessThan(0.37); });
        expect(s.stato.vista, dove).toBeLessThan(0.05);
      }
    });
  it('nessuno scatto: in partenza, in frenata e nei giri un piede non fa mai più di 55 cm in un fotogramma', () => { for (const t of [0.35, 0.8, 1.25, 1.33, 1.41, 1.5]) for (const poi of [0, -1]) { const s = scena(), q = s.p as unknown as { piedi: { pianta: THREE.Bone }[] }; let prima: THREE.Vector3[] | null = null; const guarda = () => { const ora = q.piedi.map((f) => new THREE.Vector3().setFromMatrixPosition(f.pianta.matrixWorld)); if (prima) ora.forEach((o, j) => expect(o.distanceTo(prima![j]), `${t} ${poi}`).toBeLessThan(0.55)); prima = ora; }; s.passo(0.3, guarda); s.v.dz = 1; s.passo(t, guarda); s.v.dz = poi; s.passo(0.25, guarda); s.v.dz = 1; s.passo(0.6, guarda); s.v.dz = 0; s.passo(0.6, guarda); } });
  const osso = (s: ReturnType<typeof scena>, n: string) => new THREE.Vector3().setFromMatrixPosition((s.p as unknown as { ossa: Map<string, THREE.Bone> }).ossa.get(n)!.matrixWorld);
  it('partenze e giri: prima di correre c\'è sempre un piede che regge, e il primo appoggio arriva entro un quarto di secondo', () => {
    for (const [prima, dx, dz] of [[0, 0, 1], [0, 0, -1], [0, 0.3, -1], [0, -0.3, -1], [0, 1, 0], [0, -1, 0], [1.2, 0, -1], [1.3, 0, -1], [1.4, 0.2, -1], [1.5, -0.2, -1]]) { const s = scena(), q = s.p as unknown as { piedi: { fermo: boolean }[] }, dove = `prima ${prima}, verso ${dx} ${dz}`; if (prima) { s.v.dz = 1; s.passo(prima); } else s.passo(1);
      const primaDi = q.piedi.map((f) => f.fermo); let vuoto = 0, peggio = 0, arrivo = 0, t = 0; s.v.dx = dx; s.v.dz = dz; s.passo(0.28, () => { t += PASSO_MOTO; vuoto = q.piedi.some((f) => f.fermo) ? 0 : vuoto + PASSO_MOTO; peggio = Math.max(peggio, vuoto); q.piedi.forEach((f, j) => { if (f.fermo && !primaDi[j] && !arrivo) arrivo = t; primaDi[j] = f.fermo; }); });
      expect(peggio, `${dove}: senza appoggio`).toBeLessThan(0.125); expect(arrivo, `${dove}: primo appoggio`).toBeGreaterThan(0.01); expect(arrivo, `${dove}: primo appoggio`).toBeLessThan(0.25); }
  });
  it('arresto finito: un piede resta avanti, la punta della lama non tocca terra e si ferma', () => {
    for (const mol of [1, 0.25]) for (const guardia of [false, true]) for (let k = 0; k < 10; k++) { const s = scena(), dove = `${mol} ${guardia} istante ${k}`; s.p.allerta = guardia; s.v.moltiplicatore = mol; s.v.dz = 1; s.passo(1.2 + k * 0.067); s.v.dz = 0; let punta = 9, t = 0; s.passo(0.95, () => { t += PASSO_MOTO; if (t > 0.1) punta = Math.min(punta, s.p.puntaLama.getWorldPosition(new THREE.Vector3()).y); });
      const avanti = Math.abs(osso(s, 'ball_l').z - osso(s, 'ball_r').z); expect(avanti, dove).toBeGreaterThan(0.3); expect(avanti, dove).toBeLessThan(guardia ? 0.55 : 0.43); expect(punta, dove).toBeGreaterThan(0.1); const p = s.p.puntaLama.getWorldPosition(new THREE.Vector3()); s.passo(0.05); expect(p.distanceTo(s.p.puntaLama.getWorldPosition(new THREE.Vector3())), `${dove}: lama ferma`).toBeLessThan(0.05); }
  });
  it('un tasto premuto durante la frenata la interrompe subito', () => { const s = scena(); s.v.dz = 1; s.passo(1.3); s.v.dz = 0; s.passo(0.2); s.v.dz = 1; s.passo(0.1); expect((s.p as unknown as { corso: unknown }).corso).toBeNull(); s.passo(0.2); expect(s.stato.vista).toBeGreaterThan(4); });
  it('mezzo giro da fermo e in corsa: il piede che fa perno non striscia', () => { for (const prima of [0, 1.3, 1.4, 1.5, 1.6]) for (const lato of [0, 0.2, -0.2]) { const s = scena(); if (prima) { s.v.dz = 1; s.passo(prima); } else s.passo(0.5); s.v.dz = -1; s.v.dx = lato; s.passo(0.9, () => expect(Math.max(...s.stato.striscia), `${prima} ${lato}`).toBeLessThan(0.03)); } });
  it('colpito: la reazione guarda da dove arriva il colpo', () => { for (const giro of [0, 2]) for (const [d, nome] of [[0, 'colpito'], [Math.PI, 'colpito_dietro'], [1.57, 'colpito_sinistra'], [-1.57, 'colpito_destra']] as const) { const s = scena(), q = s.p as unknown as { corso: { nome: string } | null }; s.passo(0.3); s.p.radice.rotation.y = s.m.dir = giro; s.p.colpitoDa({ x: s.m.x + Math.sin(giro + d) * 2, z: s.m.z + Math.cos(giro + d) * 2 }); expect(q.corso?.nome).toBe(nome); } });
  it('a terra resta disteso finché il gioco non lo rialza, poi si rimette in guardia', () => { const s = scena(), q = s.p as unknown as { corso: { nome: string; t: number } | null; ossa: Map<string, THREE.Bone> }, alto = () => new THREE.Vector3().setFromMatrixPosition(q.ossa.get('head')!.matrixWorld).y; const giu = (azione: 'a_terra' | 'fermo', t: number) => { for (let i = 0; i < t * 60; i++) { s.p.stato(azione, 0); s.p.aggiorna(PASSO_MOTO, 4); s.p.radice.updateMatrixWorld(true); } };
    s.passo(0.3); const inPiedi = alto(); giu('a_terra', 3); expect(alto()).toBeLessThan(inPiedi * 0.35); giu('fermo', 1.8); expect(q.corso).toBeNull(); expect(alto()).toBeGreaterThan(inPiedi * 0.8); });
  for (const nome of ['attacco1', 'attacco2', 'attacco3', 'colpito'] as const) it(`tasti lasciati mentre parte ${nome}: la mossa arriva in fondo, la lama fa la sua strada e i piedi si piantano`, () => {
    for (const ritardo of [-8, -4, -2, 0, 2, 4, 8]) for (let k = 0; k < 6; k++) { const s = scena(), q = s.p as unknown as { corso: { nome: string } | null; piedi: { fermo: boolean; pianta: THREE.Bone; piede: THREE.Bone; tacco: number }[]; corpo: THREE.Object3D }, dove = `ritardo ${ritardo}, istante ${k}`; let colpo = false, taglia = false, strada = 0, prima: THREE.Vector3 | null = null, t = 0, vuoto = 0, peggio = 0;
      s.p.evento = (n) => { if (n === 'colpo') colpo = true; else if (n === 'scia_inizio') taglia = true; else if (n === 'scia_fine') taglia = false; };
      s.v.dz = 1; s.passo(1.2 + k * 0.1); const lascia = () => { s.v.dz = 0; }, parte = () => s.p.mossa(nome, MOSSE[nome].durata); if (ritardo < 0) { lascia(); s.passo(-ritardo / 60); parte(); } else { parte(); s.passo(ritardo / 60); lascia(); }
      s.passo(0.6, () => { t += PASSO_MOTO; const o = s.p.puntaLama.getWorldPosition(new THREE.Vector3()).sub(q.corpo.getWorldPosition(new THREE.Vector3())); if (taglia && prima) strada += o.distanceTo(prima); prima = o; vuoto = q.piedi.some((f) => suolaBassa(f) < 0.03) ? 0 : vuoto + PASSO_MOTO; if (t > 0.05) peggio = Math.max(peggio, vuoto); if (t < 0.3) expect(q.corso?.nome, dove).toBe(nome); });
      if (process.env.VEDI) console.log(nome, dove, 'strada', strada.toFixed(2), 'vuoto', peggio.toFixed(2), 'striscia', Math.max(...s.stato.striscia).toFixed(3));
      if (nome !== 'colpito') { expect(colpo, dove).toBe(true); expect(strada, dove).toBeGreaterThan(1.2); } expect(peggio, `${dove}: senza appoggio`).toBeLessThan(0.15); expect(s.stato.vista, dove).toBeLessThan(0.3); }
  });
  /** quanto si resta senza nessun piede a terra, quanto striscia un piede e quando si pianta il primo piede nuovo */
  const guarda = (s: ReturnType<typeof scena>, suolo: (x: number, z: number) => number = () => 0) => {
    const q = s.p as unknown as { piedi: { fermo: boolean; pianta: THREE.Bone; piede: THREE.Bone; tacco: number }[] }, era = q.piedi.map((f) => f.fermo), r = { aria: 0, striscia: 0, primo: 0, sotto: 0, t: 0, ora: 0, passo: () => {
      r.t += PASSO_MOTO; const h = q.piedi.map((f) => { const a = new THREE.Vector3().setFromMatrixPosition(f.pianta.matrixWorld), b = new THREE.Vector3().setFromMatrixPosition(f.piede.matrixWorld), pa = a.y - suolo(a.x, a.z); r.sotto = Math.min(r.sotto, pa); return Math.min(pa, b.y - f.tacco - 0.007 - suolo(b.x, b.z)); });
      q.piedi.forEach((f, i) => { if (!r.primo && f.fermo && !era[i] && h[i] < 0.03) r.primo = r.t; if (!f.fermo) era[i] = false; }); r.ora = Math.min(...h) < 0.035 ? 0 : r.ora + PASSO_MOTO; r.aria = Math.max(r.aria, r.ora); r.striscia = Math.max(r.striscia, ...s.stato.striscia); } }; return r; };
  it('arresto: mai più di un decimo di secondo senza un piede a terra', () => { for (const all of [false, true]) for (const mol of [1, 0.25]) for (let k = 0; k < 6; k++) { const s = scena(); s.p.allerta = all; s.v.moltiplicatore = mol; s.v.dz = 1; s.passo(1.2 + k * (mol === 1 ? 0.112 : 0.168)); s.v.dz = 0; const r = guarda(s); s.passo(1, r.passo); expect(r.aria, `${all} ${mol} ${k}`).toBeLessThan(0.11); } });
  it('giro in corsa: il piede nuovo è a terra entro il quarto riquadro e non si resta per aria più che in una falcata', () => { for (const [dx, dz] of [[0, -1], [0.7, -0.7], [1, 0]]) for (let k = 0; k < 8; k++) { const s = scena(); s.v.dz = 1; s.passo(1.2 + k * 0.04); s.v.dx = dx; s.v.dz = dz; const r = guarda(s), dove = `${dx} ${dz} ${k}`; s.passo(0.6, r.passo); expect(r.primo, dove).toBeGreaterThan(0); expect(r.primo, dove).toBeLessThan(0.16); expect(r.aria, dove).toBeLessThan(0.175); expect(r.striscia, dove).toBeLessThan(0.02); } });
  it('giro da fermo: il primo passo tocca entro dieci riquadri a 60 al secondo', () => { for (const [dx, dz] of [[0, 1], [0, -1], [0.3, -1], [-0.3, -1], [1, 0], [-1, 0]]) { const s = scena(); s.passo(1); s.v.dx = dx; s.v.dz = dz; const r = guarda(s); s.passo(0.4, r.passo); expect(r.primo, `${dx} ${dz}`).toBeGreaterThan(0); expect(r.primo, `${dx} ${dz}`).toBeLessThan(0.175); expect(r.aria, `${dx} ${dz}`).toBeLessThan(0.12); } });
  it('discesa, giro di fianco in pendenza e curva stretta: i piedi poggiano, non strisciano e non entrano nel terreno', () => {
    const colle = (_x: number, z: number) => z * 0.3, curva = (s: ReturnType<typeof scena>, w: number, f: () => void) => { let a = 0; for (let i = 0; i < 120; i++) { a += w / 60; s.v.dx = Math.sin(a); s.v.dz = Math.cos(a); s.passo(1 / 60, f); } };
    for (const mol of [1, 0.25]) for (const [nome, suolo, fa] of [
      ['discesa', colle, (s, f) => { s.v.dz = -1; s.passo(1); s.passo(1.2, f); }], ['di traverso', colle, (s, f) => { s.v.dx = 1; s.passo(1); s.passo(1.2, f); }],
      ['dalla salita al fianco', colle, (s, f) => { s.v.dz = 1; s.passo(1.13); s.v.dz = 0; s.v.dx = 1; s.passo(1, f); }], ['dalla discesa al fianco', colle, (s, f) => { s.v.dz = -1; s.passo(1.13); s.v.dz = 0; s.v.dx = 1; s.passo(1, f); }],
      ['curva 3', () => 0, (s, f) => curva(s, 3, f)], ['curva 6', () => 0, (s, f) => curva(s, 6, f)], ['curva 5 sul colle', colle, (s, f) => curva(s, 5, f)],
    ] as [string, (x: number, z: number) => number, (s: ReturnType<typeof scena>, f: () => void) => void][]) { const s = scena(suolo); s.v.moltiplicatore = mol; const r = guarda(s, suolo), dove = `${nome} ${mol}`; if (/^curva/.test(nome)) { s.v.dz = 1; s.passo(1); } fa(s, r.passo); expect(r.aria, dove).toBeLessThan(mol === 1 ? 0.175 : 0.07); expect(r.striscia, dove).toBeLessThan(0.025); expect(r.sotto, dove).toBeGreaterThan(-0.015); }
  });
  const verso = (s: ReturnType<typeof scena>) => [osso(s, 'neck_01').sub(osso(s, 'pelvis')).normalize(), osso(s, 'hand_r').sub(osso(s, 'upperarm_r')).normalize(), s.p.puntaLama.getWorldPosition(new THREE.Vector3()).sub(osso(s, 'hand_r')).normalize()];
  it('partenza: busto, braccia e spada non scattano, la spada finisce per ultima e non passa fra le gambe', () => { for (const all of [false, true]) { const s = scena(); s.p.allerta = all; s.passo(1.2); s.v.dz = 1; let prima = verso(s); const resta: number[][] = [], q: THREE.Vector3[][] = []; s.passo(0.5, () => { const o = verso(s), g = o.map((v, i) => (v.angleTo(prima[i]) * 180) / Math.PI); expect(g[0], `busto ${all}`).toBeLessThan(6); expect(g[1], `braccio ${all}`).toBeLessThan(13); expect(g[2], `spada ${all}`).toBeLessThan(18); prima = o; resta.push(g); q.push(o);
      const p = s.p.puntaLama.getWorldPosition(new THREE.Vector3()), b = osso(s, 'pelvis'); if (p.y < 0.7 && Math.abs(p.z - b.z) < 0.35) expect(p.x - b.x, `punta ${all}`).toBeLessThan(-0.3); });
    const meta = (i: number) => { const tot = resta.slice(0, 15).reduce((a, g) => a + g[i], 0); let a = 0; return resta.findIndex((g) => (a += g[i]) > tot / 2); }; expect(meta(2), `ordine ${all}`).toBeGreaterThanOrEqual(meta(0)); } });
  it('colpito: si vede da dietro, anche mentre si attacca, e la mossa non si interrompe', () => {
    const busto = (s: ReturnType<typeof scena>) => { const d = osso(s, 'neck_01').sub(osso(s, 'spine_01')); return (Math.atan2(d.z, d.y) * 180) / Math.PI; };
    { const s = scena(); s.p.allerta = true; s.passo(1); const da = busto(s); s.p.colpitoDa({ x: 0, z: 9 }, true); let min = 99, dopo = 0, t = 0; s.passo(0.6, () => { t += PASSO_MOTO; min = Math.min(min, busto(s)); if (t < 0.25) dopo = busto(s); }); expect(min).toBeLessThan(-18); expect(dopo).toBeLessThan(-8); expect(busto(s)).toBeGreaterThan(da - 12); }
    for (const [z, segno] of [[9, -1], [-9, 1]]) { const a = scena(), b = scena(); for (const s of [a, b]) { s.p.allerta = true; s.passo(1); s.p.mossa('urlo_guerra', MOSSE.urlo_guerra.durata); s.passo(0.1); } b.p.colpitoDa({ x: 0, z }, false); let scarto = 0; for (let i = 0; i < 24; i++) { a.passo(1 / 60); b.passo(1 / 60); scarto = Math.max(scarto, segno * (busto(b) - busto(a))); } expect(scarto, `da ${z}`).toBeGreaterThan(9); expect((b.p as unknown as { corso: { nome: string } | null }).corso?.nome).toBe('urlo_guerra'); }
  });
});
