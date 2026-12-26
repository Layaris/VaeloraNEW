// L'arma di chi siede su un ceppo: le lame si piantano nella terra al suo fianco, l'arco sta ritto appoggiato al legno, ventaglio e campana appoggiati al legno con il manico in su. È una copia che si vede solo da seduti.
import * as THREE from 'three';

/** a destra di chi siede, metri: di fianco e avanti */ const POSTO = { x: -0.56, z: -0.04 };
/** dalla lama di destra a quella di sinistra */ const DI_LA = 0.90;
/** quanto affonda la punta, in parte della lama; quanto pende verso fuori, radianti */ const AFFONDA = 0.13, PENDE = 0.16;
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), scatola = new THREE.Box3(), pezzo = new THREE.Box3();

/** gli spigoli del ferro nel suo spazio, senza contare dove sta adesso */
function misura(o: THREE.Object3D) { o.updateMatrixWorld(true); const via = o.matrixWorld.clone().invert(); scatola.makeEmpty(); o.traverse((n) => { const g = (n as THREE.Mesh).geometry; if (!(n as THREE.Mesh).isMesh || !g) return; g.boundingBox ?? g.computeBoundingBox(); scatola.union(pezzo.copy(g.boundingBox!).applyMatrix4(m.multiplyMatrices(via, n.matrixWorld))); }); return scatola; }
/** gira `o` in modo che il suo asse `da` diventi `verso` */
const volta = (o: THREE.Object3D, da: THREE.Vector3, verso: THREE.Vector3) => o.quaternion.copy(q.setFromUnitVectors(da.normalize(), verso.normalize()));

/** la terra smossa dove la punta è entrata */
const ZOLLA = new THREE.IcosahedronGeometry(1, 1).scale(0.075, 0.030, 0.062), TERRA = new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 1, metalness: 0, flatShading: true });
/** un ferro posato: dov'è quando sta fermo (posto e verso dentro il suo gruppo) */ export interface Posato { o: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; zolla?: THREE.Object3D }
export function armaAccanto(ferro: THREE.Object3D, che: 'lama' | 'arco' | 'piatta', coppia: boolean): THREE.Group {
  const g = new THREE.Group(); g.name = 'arma_accanto'; g.position.set(coppia ? -DI_LA / 2 : POSTO.x, 0, coppia ? 0.05 : POSTO.z); g.userData.coppia = coppia; const posati: Posato[] = g.userData.posati = [];
  for (let k = 0; k < (coppia ? 2 : 1); k++) {
    const o = ferro.clone(); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); const s = misura(o), lati = s.getSize(new THREE.Vector3()), base = o.getObjectByName('base_lama'), punta = o.getObjectByName('punta_lama'), dove = new THREE.Group(); let zolla: THREE.Object3D | undefined;
    if (base && punta && che === 'lama' && a.setFromMatrixPosition(punta.matrixWorld).distanceTo(b.setFromMatrixPosition(base.matrixWorld)) > 0.16) {
      const lunga = a.distanceTo(b), p = a.clone(); volta(o, c.subVectors(a, b).clone(), new THREE.Vector3(k ? -PENDE : PENDE, -1, 0.05)); o.position.copy(p.applyQuaternion(o.quaternion)).negate(); /* due lame: una per lato, ognuna dalla parte della sua mano */ dove.position.set(k * DI_LA, -AFFONDA * lunga - (coppia ? 0.03 : 0), 0); dove.rotation.y = k ? -0.5 : 0.5; { const z = zolla = new THREE.Mesh(ZOLLA, TERRA); z.position.set(k * DI_LA, 0, 0); z.rotation.y = k * 2; g.add(z); }
    } else if (che === 'arco') {      // ritto sul puntale basso, la cima appoggiata verso chi siede
      const asse = lati.y >= lati.x && lati.y >= lati.z ? new THREE.Vector3(0, 1, 0) : lati.x >= lati.z ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), centro = s.getCenter(new THREE.Vector3()), mezza = Math.max(lati.x, lati.y, lati.z) / 2; g.position.x *= -1; /* l'arco sta dalla parte della sinistra, che lo impugna */ volta(o, asse, new THREE.Vector3(-0.20, 1, -0.10)); o.position.copy(centro.applyQuaternion(o.quaternion)).negate(); dove.position.set(0.02, mezza * 0.975, -0.02); dove.rotation.y = 0;
    } else {      // appoggiato al ceppo, il manico in su dove la mano lo trova: il manico è dalla parte dell'origine
      const asse = lati.y >= lati.x && lati.y >= lati.z ? new THREE.Vector3(0, 1, 0) : lati.x >= lati.z ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), centro = s.getCenter(new THREE.Vector3()), mezza = Math.max(lati.x, lati.y, lati.z) / 2, su = asse.multiplyScalar(centro.dot(asse) > 0 ? -1 : 1);
      volta(o, su.clone(), new THREE.Vector3(0.30, 1, -0.16)); o.position.copy(centro.applyQuaternion(o.quaternion)).negate(); dove.position.set(0.10, mezza * 0.94, -0.06);
    }
    posati.push({ o, p: o.position.clone(), q: o.quaternion.clone(), zolla });
    dove.add(o); g.add(dove);
  }
  g.traverse((n) => { n.castShadow = true; }); return g;
}
