// Chi non si è mosso non costa niente. Three ricalcola a ogni fotogramma le matrici di tutte le ossa di tutti, anche di chi non si vede o ha la stessa posa di
// prima, e rimanda le ossa alla scheda video. Qui il corpo si ricalcola solo se è cambiato qualcosa; quello che si vede è identico.
import * as THREE from 'three';

interface Pigro { giro: number; mosso: boolean }
const pigri = new WeakMap<THREE.Object3D, Pigro>();

/**
 * Rende pigro un corpo con le sue ossa. Senza `spie` chi lo anima deve chiamare `posaNuova` ogni volta che tocca le ossa;
 * con `spie` (nomi di ossa che ogni animazione muove) si guardano quelle: serve per i corpi animati da codice che non conosce questa regola.
 */
export function rendiPigro(radice: THREE.Object3D, spie?: string[]) {
  if (pigri.has(radice)) return;
  const stato: Pigro = { giro: 1, mosso: true }, ultima = new THREE.Matrix4(), ossa = (spie ?? []).map((n) => radice.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o), viste = new Float64Array(ossa.length * 7).fill(NaN), pieno = radice.updateMatrixWorld;
  pigri.set(radice, stato);
  const spia = () => { // niente elenchi provvisori: si passa di qui a ogni fotogramma per ogni persona
    let cambia = false; for (let i = 0, k = 0; i < ossa.length; i++, k += 7) { const q = ossa[i].quaternion, p = ossa[i].position; if (viste[k] === q.x && viste[k + 1] === q.y && viste[k + 2] === q.z && viste[k + 3] === q.w && viste[k + 4] === p.x && viste[k + 5] === p.y && viste[k + 6] === p.z) continue;
      cambia = true; viste[k] = q.x; viste[k + 1] = q.y; viste[k + 2] = q.z; viste[k + 3] = q.w; viste[k + 4] = p.x; viste[k + 5] = p.y; viste[k + 6] = p.z; } return cambia; };
  radice.updateMatrixWorld = function (forza?: boolean) {
    if (forza) return pieno.call(this, true); // chi lo chiede a mano vuole il risultato adesso
    if (!this.visible) return; this.updateMatrix(); const spostato = !ultima.equals(this.matrix); if (spostato) ultima.copy(this.matrix); const posa = ossa.length > 0 && spia();
    if (!spostato && !posa && !stato.mosso) { this.matrixWorldNeedsUpdate = false; return; } stato.mosso = false; stato.giro++; pieno.call(this, true);
  };
  legaOssa(radice);
}
/** Le ossa vanno alla scheda video una volta per posa, non una volta per fotogramma. Si richiama quando il corpo riceve uno scheletro nuovo. */
export function legaOssa(radice: THREE.Object3D) {
  const stato = pigri.get(radice); if (!stato) return; stato.mosso = true;
  radice.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const s = m.skeleton as THREE.Skeleton & { fatto?: number }; if (s.fatto !== undefined) return; s.fatto = 0; const vero = s.update; s.update = function () { if (s.fatto === stato.giro) return; s.fatto = stato.giro; vero.call(this); }; });
}
/** le ossa hanno una posa nuova */
export function posaNuova(radice: THREE.Object3D) { const p = pigri.get(radice); if (p) p.mosso = true; }
/** le matrici del corpo sono già state ricalcolate adesso, dopo l'ultimo ritocco: il disegno non le rifà */
export function posaPronta(radice: THREE.Object3D) { const p = pigri.get(radice); if (p) { p.mosso = false; p.giro++; } }

/** Tutte le maglie che seguono le stesse ossa con gli stessi riposi usano un solo scheletro: una copia sola da calcolare e da spedire. */
export function unisciScheletri(radice: THREE.Object3D) {
  const tenuti: THREE.Skeleton[] = [], maglie: THREE.SkinnedMesh[] = []; radice.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) maglie.push(o as THREE.SkinnedMesh); });
  for (const m of maglie) {
    const s = m.skeleton, uguale = tenuti.find((t) => t === s || (t.bones.length === s.bones.length && t.bones.every((b, i) => b === s.bones[i] && t.boneInverses[i].elements.every((e, j) => e === s.boneInverses[i].elements[j]))));
    if (uguale) { if (uguale !== s) { m.skeleton = uguale; s.dispose(); } } else tenuti.push(s);
  }
}
