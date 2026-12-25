// I modelli dei mestieri nel motore vero, con il lettore del gioco: una casella per modello. Parametri: ?lato=420&giro=0.5&lontano=1 (le versioni leggere di vene ed erbe)
import * as THREE from 'three';
import { caricaModello, preparaCaricatore } from '../src/grafica/carica.ts';

const NOMI = ['vena_rame', 'vena_argento', 'vena_ferro_nero', 'falo', 'erba_salvia_del_borgo', 'erba_menta_di_fiume', 'erba_radice_di_giada', 'erba_fior_di_brace', 'erba_muschio_lunare', 'piccone', 'canna', 'galleggiante'];
/** vene ed erbe le mette nel mondo gioco/cose.ts: stanno con le altre cose */ const NEL_MONDO = /^(vena|erba)/;
const par = new URLSearchParams(location.search), L = +(par.get('lato') ?? 420), giro = +(par.get('giro') ?? 0.5), COL = 4, RIG = 3;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(L * COL, L * RIG); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setScissorTest(true); document.body.append(r.domElement); preparaCaricatore(r, 8);
const c = document.createElement('canvas'); c.width = 256; c.height = 128; { const g = c.getContext('2d')!, s = g.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, '#8fadc9'); s.addColorStop(0.48, '#d6dde2'); s.addColorStop(0.52, '#6d6a48'); s.addColorStop(1, '#3a3d2a'); g.fillStyle = s; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff6df'; g.beginPath(); g.arc(70, 30, 9, 0, 7); g.fill(); }
const cielo = new THREE.CanvasTexture(c); cielo.mapping = THREE.EquirectangularReflectionMapping; cielo.colorSpace = THREE.SRGBColorSpace; const riflessi = new THREE.PMREMGenerator(r).fromEquirectangular(cielo).texture;
const dati: Record<string, unknown> = {};
for (const [i, nome] of NOMI.entries()) {
  const o = (await caricaModello(NEL_MONDO.test(nome) ? `/modelli/cose/${nome}${par.has('lontano') ? '_lontano' : ''}.glb` : `/modelli/mestieri/${nome}.glb`)).scene, terra = /^(vena|erba|falo)/.test(nome), B = new THREE.Box3().setFromObject(o), m = B.getSize(new THREE.Vector3()); let tri = 0, mancano = 0; const nodi: string[] = [];
  o.traverse((x) => { if (x.name) nodi.push(x.name); const k = x as THREE.Mesh; if (!k.isMesh) return; k.castShadow = k.receiveShadow = true; tri += (k.geometry.index?.count ?? 0) / 3; const q = k.material as THREE.MeshStandardMaterial; if (!q.map || !q.normalMap || !q.roughnessMap || !q.metalnessMap || !q.aoMap) mancano++; });
  dati[nome] = { alto: +m.y.toFixed(2), largo: +Math.max(m.x, m.z).toFixed(2), sotto: +B.min.y.toFixed(2), tri, nodi, mancano };
  const scena = new THREE.Scene(); scena.background = new THREE.Color(terra ? '#9fb2c4' : '#59626c'); scena.environment = riflessi; scena.environmentIntensity = 0.75; const sole = new THREE.DirectionalLight('#ffe9c8', 3.2); sole.position.set(2.6, 4, 2.4); sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024); Object.assign(sole.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 0.5, far: 10 }); sole.shadow.normalBias = 0.01; scena.add(sole, o);
  if (terra) { const t = new THREE.Mesh(new THREE.CircleGeometry(30, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5d6a34', roughness: 1 })); t.receiveShadow = true; scena.add(t); }
  const cam = new THREE.PerspectiveCamera(28, 1, 0.02, 60), centro = B.getCenter(new THREE.Vector3()); if (terra) centro.y = B.max.y * 0.45; let d = Math.max(m.x, m.z, m.y) * (terra ? 2.75 : 2.3), a = giro;
  if (nome === 'canna') { centro.y = 0.32; d = 2.3; a = 0.3; o.rotation.z = -0.45; }                    // da vicino: impugnatura e mulinello
  cam.position.set(centro.x + Math.sin(a) * d, centro.y + d * (terra ? 0.42 : 0.12), centro.z + Math.cos(a) * d); cam.lookAt(centro); const x = (i % COL) * L, y = (RIG - 1 - Math.floor(i / COL)) * L; r.setViewport(x, y, L, L); r.setScissor(x, y, L, L); r.render(scena, cam);
}
Object.assign(window, { DATI: dati, PRONTO: true });
