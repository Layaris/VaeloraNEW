// La pagina di tools/ritratti-famigli.mjs: un famiglio vero, con la sua luce, inquadrato sul muso.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { caricaModello, preparaCaricatore } from '../apps/client/src/grafica/carica.ts';
import { Famiglio } from '../apps/client/src/personaggi/famiglio.ts';

const LATO = 640, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(LATO, LATO, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; document.body.append(r.domElement); preparaCaricatore(r, 8);
const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.42;
const luce = (c: number, f: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, f); l.position.set(x, y, z); s.add(l); return l; };
luce(0xfff0d8, 3.1, -2.2, 3.2, 3.4); luce(0xa8c4ff, 0.7, 3.4, 0.8, 2); luce(0xffd29a, 3.2, 2.4, 2.6, -3.2);   // luce del mattino, ombra fredda, filo caldo dietro
interface Come { /** gradi: di quanto è girato di tre quarti */ giro?: number; alza?: number; /** quanta aria attorno al muso */ aria?: number; giu?: number; /** secondi della posa ferma */ ora?: number; /** chi è nero ha bisogno di più luce */ chiaro?: number }
(window as unknown as { fai: unknown }).fai = async (specie: string, stadio: number, come: Come = {}) => {
  const g = await caricaModello(`/modelli/famigli/${specie}_${stadio}.glb`), f = new Famiglio(g.scene, g.animations, specie, stadio); s.add(f.radice);
  const p = f as unknown as { mix: THREE.AnimationMixer; nodi: Map<string, THREE.Object3D>; maglie: THREE.SkinnedMesh[]; suona(n: string, k: number): void; lume: { punti: THREE.Points } | null }; p.mix.setTime(come.ora ?? 0.35); f.aggiorna(0.001, 1); if (p.lume) p.lume.punti.visible = false; /* l'aura è luce che si somma: su uno sfondo trasparente sarebbe una macchia nera */ f.radice.rotation.set(0, 0, 0); f.radice.position.set(0, 0, 0); f.radice.updateMatrixWorld(true);
  // il riquadro del muso: i punti che seguono l'osso della testa e quelli attaccati a lui
  const testa = p.nodi.get('testa')!, sue = new Set<string>(); testa.traverse((n) => sue.add(n.name)); const cassa = new THREE.Box3(), v = new THREE.Vector3();
  for (const m of p.maglie) { const a = m.geometry.getAttribute('position'), si = m.geometry.getAttribute('skinIndex'), sw = m.geometry.getAttribute('skinWeight'), ossa = m.skeleton.bones; m.skeleton.update(); for (let i = 0; i < a.count; i += 3) { let q = 0; for (let k = 0; k < 4; k++) if (sue.has(ossa[si.getComponent(i, k)]?.name ?? '')) q += sw.getComponent(i, k); if (q < 0.6) continue; m.getVertexPosition(i, v); cassa.expandByPoint(v.applyMatrix4(m.matrixWorld)); } }
  const c = cassa.getCenter(new THREE.Vector3()), d = cassa.getSize(new THREE.Vector3()), largo = Math.max(d.x * 1.02, d.y, d.z * 0.8) * (come.aria ?? 1.22), k = new THREE.PerspectiveCamera(24, 1, 0.01, 20), giro = ((come.giro ?? 26) * Math.PI) / 180, alza = ((come.alza ?? 9) * Math.PI) / 180, lontano = largo / 2 / Math.tan((12 * Math.PI) / 180);
  c.y -= largo * (come.giu ?? 0.06); k.position.set(c.x + Math.sin(giro) * Math.cos(alza) * lontano, c.y + Math.sin(alza) * lontano, c.z + Math.cos(giro) * Math.cos(alza) * lontano); k.lookAt(c); k.updateMatrixWorld(true); r.setClearColor(0, 0);
  for (let i = 0; i < 40; i++) f.aggiorna(0.03, 1); f.radice.rotation.set(0, 0, 0); f.radice.position.set(0, 0, 0); p.mix.setTime(come.ora ?? 0.35); r.toneMappingExposure = 1.12 * (come.chiaro ?? 1); r.render(s, k); await new Promise((q) => setTimeout(q, 50)); r.render(s, k); const url = r.domElement.toDataURL('image/png'); s.remove(f.radice); return url;
};
