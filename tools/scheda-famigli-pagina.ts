// La pagina di tools/scheda-famigli.mjs: un famiglio vero, da vicino, in più pose e da più lati, con la luce del giorno.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { caricaModello, preparaCaricatore } from '../apps/client/src/grafica/carica.ts';
import { Famiglio } from '../apps/client/src/personaggi/famiglio.ts';
import { BUIO } from '../apps/client/src/personaggi/luce-famiglio.ts';

const LATO = 420, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; document.body.append(r.domElement); preparaCaricatore(r, 8);
const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(r), notte = location.search.includes('notte'); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = notte ? 0.12 : 0.5; s.background = new THREE.Color(notte ? '#1a2333' : '#8a9aa8'); BUIO.value = notte ? 1 : 0;
const sole = new THREE.DirectionalLight(notte ? 0x9db8ff : 0xffeccc, notte ? 0.7 : 3); sole.position.set(-2.2, 3.4, 2.2); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048); Object.assign(sole.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2 }); sole.shadow.normalBias = 0.01; s.add(sole);
const terra = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshStandardMaterial({ color: '#8d7a5c', roughness: 1 })); terra.rotation.x = -Math.PI / 2; terra.receiveShadow = true; s.add(terra);
(window as unknown as { fai: unknown }).fai = async (specie: string, stadio: number, pose: [string, number][], giri: number[], alza: number, solo?: string) => {
  const g = await caricaModello(`/modelli/famigli/${specie}_${stadio}.glb`), f = new Famiglio(g.scene, g.animations, specie, stadio); s.add(f.radice); r.setSize(LATO * giri.length, LATO * pose.length, false); r.setScissorTest(true);
  const p = f as unknown as { mix: THREE.AnimationMixer; clip: Map<string, THREE.AnimationAction>; terra: { passo(r: THREE.Object3D, distanza: number): void }; nodi: Map<string, THREE.Object3D> }, k = new THREE.PerspectiveCamera(22, 1, 0.01, 30), c = new THREE.Vector3();
  for (let giro = 0; giro < 2; giro++) for (let i = 0; i < pose.length; i++) {
    const [n, t] = pose[i]!; p.mix.stopAllAction(); const a = p.clip.get(n)!; a.reset(); a.play(); a.time = a.getClip().duration * t; p.mix.update(0); f.radice.rotation.set(0, 0, 0); f.radice.position.set(0, 0, 0); f.radice.updateMatrixWorld(true); p.terra.passo(f.radice, 3);
    for (let j = 0; j < giri.length; j++) { const u = (giri[j]! * Math.PI) / 180, e = (alza * Math.PI) / 180, h = f.altezza, d = Math.max(h, f.lungo) * 1.5 / 2 / Math.tan((11 * Math.PI) / 180) * (solo ? 0.5 : 1); if (solo) p.nodi.get(solo)!.getWorldPosition(c); else { p.nodi.get(n === 'vola' ? 'torace' : 'corpo')!.getWorldPosition(c); c.set(0, n === 'vola' ? c.y : h * 0.52, 0); }; k.position.set(c.x + Math.sin(u) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(u) * Math.cos(e) * d); k.lookAt(c); r.setViewport(j * LATO, (pose.length - 1 - i) * LATO, LATO, LATO); r.setScissor(j * LATO, (pose.length - 1 - i) * LATO, LATO, LATO); r.render(s, k); }
    await new Promise((q) => setTimeout(q, 20));
  }
  const url = r.domElement.toDataURL('image/png'); s.remove(f.radice); return url;
};
