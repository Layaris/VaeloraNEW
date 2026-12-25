// Banco dei colpi: un mostro preso a colpi ravvicinati, un foglio di fotogrammi senza caricare il mondo. window.foglio([[specie, corpo, da-dove in gradi, 'base'|'abilita'], ...], [tempi], passo)
import * as THREE from 'three';
import { preparaCaricatore } from '../src/grafica/carica.ts';
import { Creatura } from '../src/gioco/creatura.ts';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement); preparaCaricatore(r, 4);
const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
const w = window as unknown as { PRONTO: boolean; foglio(righe: [string, string, number, string][], colonne: number, da: number, passo: number, ritmo?: number, vista?: number): Promise<void> };
w.foglio = async (righe, colonne, da, passo, ritmo = 0.43, vista = 78) => {
  const L = innerWidth / colonne, H = innerHeight / righe.length; r.setScissorTest(true);
  for (const [i, [specie, corpo, gradi, tipo]] of righe.entries()) {
    const scena = new THREE.Scene(); scena.matrixAutoUpdate = false; /* come nel gioco: se no i corpi pigri non mandano le ossa (grafica/pigro.ts) */ scena.background = new THREE.Color('#a9b7bd'); scena.add(new THREE.HemisphereLight('#dfe9f2', '#7d6b4a', 1.7)); const sole = new THREE.DirectionalLight('#fff0d8', 3); sole.position.set(3, 6, 2); sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024); Object.assign(sole.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); scena.add(sole);
    const terra = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8b8a5c', roughness: 1 })); terra.receiveShadow = true; scena.add(terra, new THREE.GridHelper(20, 40, '#5d5b3c', '#76744c'));
    const c = await Creatura.crea(specie, corpo); scena.add(c.radice); const dir = (gradi * Math.PI) / 180 + Math.PI, h = Math.max(1, c.altezza), lungo = Math.max(h * 0.9, c.lungo); let t = 0, colpi = 0, ux = 0, uz = 0, u0 = -9, forza = 0, k = 0;
    const a = (vista * Math.PI) / 180, dist = lungo * (location.hash.includes('vicino') ? 2.5 : 3.7); cam.aspect = L / H; cam.position.set(Math.sin(a) * dist, h * 1.25, Math.cos(a) * dist); cam.lookAt(0, h * 0.5, 0); cam.updateProjectionMatrix();
    const dt = 1 / 60; while (k < colonne) {
      if (t >= 0.5 + colpi * ritmo && colpi < 40) { colpi++; const ch = tipo !== 'base' || colpi % 5 === 0 || colpi % 5 >= 3; c.colpito(ch, false, tipo !== 'base'); c.frusta(dir, colpi % 2 ? 0.8 : -0.8, tipo !== 'base' ? 1.5 : ch ? 1.1 : 0.75); u0 = t - 0.03; forza = ch ? 0.55 : 0.3; }
      const u = (t - u0) / 0.45, sp = u < 1 && u >= 0 ? forza * (u < 0.22 ? 1 - (1 - u / 0.22) ** 3 : (1 - (u - 0.22) / 0.78) ** 2) : 0, m = (c as { molle?: boolean }).molle, kk = m ? 1 - Math.exp(-30 * dt) : 1; ux += (Math.sin(dir) * sp - ux) * kk; uz += (Math.cos(dir) * sp - uz) * kk;
      c.radice.position.set(ux, 0, uz); c.radice.rotation.set(0, 0, 0); if (!m && sp > 0.005) c.radice.rotateOnWorldAxis(new THREE.Vector3(Math.cos(dir), 0, -Math.sin(dir)), Math.min(0.75, sp * 0.75)); if (location.hash === '#attacca' && Math.abs((t % 1.5) - 0.3) < dt / 2) c.mossa('attacca1', 1.0); c.stato('fermo', 0); c.aggiorna(dt, 5); t += dt;
      if (t >= da + k * passo) { r.setViewport(k * L, innerHeight - (i + 1) * H, L, H); r.setScissor(k * L, innerHeight - (i + 1) * H, L - 1, H - 1); r.render(scena, cam); k++; }
    }
  }
};
w.PRONTO = true;
