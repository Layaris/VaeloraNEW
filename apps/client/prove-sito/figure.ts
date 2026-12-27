// Le figure piccole della guida: il ritratto di ogni creatura (dal suo modello vero, sfondo trasparente) e il segno di ogni abilità, quello che si vede nel gioco. Le scatta tools/wiki/figure.mjs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Creatura } from '../src/gioco/creatura.ts';
import { preparaCaricatore } from '../src/grafica/carica.ts';
import { iconaOggetto } from '../src/interfaccia/icone-oggetti.ts';
import { formaDi } from '../src/interfaccia/oggetti-ui.ts';
import { voceCatalogo } from '@vaelora/shared';
import { iconaAbilita } from '../src/interfaccia/icone-abilita.ts';

const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(480, 480); r.setPixelRatio(1); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.setClearColor(0, 0); document.body.append(r.domElement); preparaCaricatore(r, 8);
const scena = new THREE.Scene(); scena.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.05).texture; scena.environmentIntensity = 0.42;
const luce = (c: number, i: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scena.add(l); }; luce(0xffd9ae, 3.1, 2.4, 3.2, 3); luce(0x9db8ee, 3.4, -3, 2.6, -2.8); luce(0xffb46b, 0.7, -2.5, 0.3, 2);
const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 60);
const png = (c: HTMLCanvasElement) => c.toDataURL('image/png');
async function mostro(id: string, base: string, giro = 0.62) {
  const c = await Creatura.crea(id, base, 0); scena.add(c.radice); c.stato('fermo', 0); c.aggiorna(1.1, 1); c.radice.updateMatrixWorld(true);
  const testa = new THREE.Vector3(), t = c.radice.getObjectByName('testa'), q = new THREE.Box3(), v = new THREE.Vector3(); c.radice.traverse((o) => { if ((o as THREE.Bone).isBone) q.expandByPoint(o.getWorldPosition(v)); }); if (t) t.getWorldPosition(testa); else q.getCenter(testa);
  const mezzo = q.getCenter(new THREE.Vector3()), lato = q.getSize(new THREE.Vector3()), quattro = lato.z > lato.y * 0.95, punto = testa.clone().lerp(mezzo, quattro ? 0.3 : 0.22), largo = quattro ? Math.max(lato.y * 1.05, lato.z * 0.62) : lato.y * 0.62; // le bestie dal muso al petto, chi sta in piedi dalla testa alla vita
  const d = largo / 2 / Math.tan((camera.fov * Math.PI) / 360) * 1.18; camera.position.set(punto.x + Math.sin(giro) * d, punto.y + d * 0.1, punto.z + Math.cos(giro) * d); camera.lookAt(punto); r.render(scena, camera); const u = png(r.domElement); scena.remove(c.radice); c.libera(); return u;
}
Object.assign(window, { MOSTRO: mostro, ARTE: async (id: string) => { iconaAbilita(id, 192); await new Promise((f) => setTimeout(f, 60)); return png(iconaAbilita(id, 192) as HTMLCanvasElement); }, /** gli echi: nel gioco si colorano al momento */ OGGETTO: async (id: string) => { const q = () => iconaOggetto(formaDi(voceCatalogo(id)), 1, 0, 128) as HTMLCanvasElement; q(); await new Promise((f) => setTimeout(f, 350)); return png(q()); }, PRONTE: true });
