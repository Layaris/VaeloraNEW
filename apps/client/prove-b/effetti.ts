// Banco degli effetti: le abilità su un prato vuoto con figure semplici, per vederle in fretta senza caricare il mondo.
// window.foglio([['globo_vuoto', 2, [0.3, 0.5, 0.7]], ...], notte) disegna una riga per abilità e una colonna per istante.
import * as THREE from 'three';
import { Effetti, type Autore, type Mira } from '../src/effetti/abilita.ts';
const L = 480, A = 300, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.toneMapping = THREE.ACESFilmicToneMapping; r.autoClear = false; document.body.append(r.domElement);
const scena = new THREE.Scene(), notteOra = false, cam = new THREE.PerspectiveCamera(50, L / A, 0.1, 200), sole = new THREE.DirectionalLight(0xfff0d8, 3), cielo = new THREE.HemisphereLight(0xbcd0e8, 0x6a5a3c, 1.4); sole.position.set(4, 8, 3); scena.add(sole, cielo);
const suolo = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xa08a5c, roughness: 1 })), fondo = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 9, 48, 1, true).translate(0, 4.5, 0), new THREE.MeshStandardMaterial({ color: 0x4d6434, roughness: 1, side: THREE.BackSide, emissive: 0x3c5230, emissiveIntensity: notteOra ? 0 : 1 })); scena.add(suolo, fondo);
const figura = (c: number, alto = 1.75) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }); const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, alto - 0.95, 6, 14).translate(0, alto * 0.45, 0), m), testa = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12).translate(0, alto - 0.13, 0), m); g.add(corpo, testa); scena.add(g); return g; };
const eroe = figura(0x6a5870), nemici = [[0, 0], [1.5, 1.2], [-1.6, 1.6], [0.4, 3.2]].map(([x, z]) => { const f = figura(0xa39a8c, 1.6); f.userData.p = [x, z]; return f; });
const attendi = (window as any), dir = 0.35, LONTANE = /globo|spiriti|schegge|freccia|raffica|volante|alito|saetta|lancia/, MEDIE = /fuoco_vuoto|cielo|tempesta|fenice/;
attendi.foglio = (righe: [string, number, number[]][], notte = false) => {
  const col = Math.max(...righe.map((q) => q[2].length)); r.setSize(L * col, A * righe.length); sole.intensity = notte ? 0.25 : 3; cielo.intensity = notte ? 0.35 : 1.4; const aria = new THREE.Color(notte ? 0x0c1424 : 0x9fb8cc); r.setScissorTest(true);
  righe.forEach(([id, grado, quando], riga) => {
    const e = new Effetti(scena, () => 0, 1400, { scuoti() {}, ferma() {} }, 2), d = LONTANE.test(id) ? 5.2 : MEDIE.test(id) ? 4.2 : 2, pos = new THREE.Vector3(-Math.sin(dir) * d * 0.5, 0, -Math.cos(dir) * d * 0.5), petto = new THREE.Vector3(), s = Math.sin(dir), c = Math.cos(dir); eroe.position.copy(pos); eroe.visible = true;
    const mire: Mira[] = nemici.map((f) => { const [l, a] = f.userData.p; f.position.set(pos.x + s * (d + a) + c * l, 0, pos.z + c * (d + a) - s * l); return { x: f.position.x, y: 0, z: f.position.z, alto: 1.6 }; });
    const a: Autore = { pos, dir, petto: () => petto.copy(pos).setY(1.22), mio: true, grado: () => grado, corpo: (v) => { eroe.visible = v; }, mira: (R) => mire.find((m) => Math.hypot(m.x - pos.x, m.z - pos.z) <= R) ?? null, tutti: (R) => mire.filter((m) => Math.hypot(m.x - pos.x, m.z - pos.z) <= R) };
    const giro = 1.0, dist = d > 3 ? 7.4 : 5.6; cam.position.set(-Math.sin(giro) * dist, 2.5, -Math.cos(giro) * dist); cam.lookAt(0, 1.15, 0); cam.updateMatrixWorld(); const punta = new THREE.Vector3(pos.x + s * 0.9, 1.4, pos.z + c * 0.9), base = new THREE.Vector3(pos.x + s * 0.3, 1.1, pos.z + c * 0.3); (e as any).occhio?.copy?.(cam.position);
    (e as any).destra?.set?.(1, 0, 0).applyQuaternion(cam.quaternion); let t = 0; const passo = () => { t += 1 / 60; e.aggiorna(t, punta, base); }; for (let i = 0; i < 4; i++) passo(); const via = t; if (id === 'schegge') { (e.eclissario as any).schegge(a); } else e.mossa(id, a, 0.6);
    quando.forEach((q, i) => { while (t - via < q) passo(); r.setViewport(L * i, A * (righe.length - 1 - riga), L, A); r.setScissor(L * i, A * (righe.length - 1 - riga), L, A); r.setClearColor(aria); r.clear(); r.render(scena, cam); });
    const tieni = new Set<THREE.Object3D>([sole, cielo, suolo, fondo, eroe, ...nemici]); for (const o of [...scena.children]) if (!tieni.has(o)) scena.remove(o);
  }); return righe.length;
}; attendi.PRONTO = true;
