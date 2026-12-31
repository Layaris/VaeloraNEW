// Il morso delle bestie, senza alzarsi in piedi. Nei modelli lo slancio portava petto e muso quasi in verticale e li ributtava giù in un decimo di secondo: da dietro sembrava che ogni lupo colpito saltasse sulle zampe dietro (30/12).
// Qui la schiena sale di meno e con più calma, il collo la segue, e le zampe si riappoggiano di conseguenza. Si calcola una volta per modello mentre si carica: durata e istante del morso non cambiano.
import * as THREE from 'three';
import { arto, giraNelMondo, posto } from './reazione.ts';

const SCHIENA = ['bacino', 'lombi', 'dorso', 'torace', 'collo1', 'collo2', 'testa'], DIETRO = [['femore_s', 'tibia_s', 'piede_s'], ['femore_d', 'tibia_d', 'piede_d']], DAVANTI = [['omero_s', 'avambraccio_s', 'mano_s'], ['omero_d', 'avambraccio_d', 'mano_d']];
/** secondi su cui si distende il gesto; gradi sopra il riposo oltre cui schiena e collo cedono sempre meno, e quanto possono fare ancora; di quanto si alzano le zampe davanti rispetto a prima */
export const MORSO = { calma: 0.05, schiena: [5, 9], collo: [6, 14], zampe: 0.45 } as const;
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), gradi = 180 / Math.PI;
/** sale liscia fino a `libero`, poi si avvicina al massimo senza superarlo mai */
const cede = (x: number, [libero, resto]: readonly [number, number]) => (x <= libero ? x : libero + resto * Math.tanh((x - libero) / resto));

/** `figura`: una copia del modello, che si può muovere; guarda verso z */
export function morde(clip: THREE.AnimationClip, figura: THREE.Object3D): THREE.AnimationClip {
  const o = (n: string) => figura.getObjectByName(n), schiena = SCHIENA.map(o), zampe = [...DIETRO, ...DAVANTI].map((g) => g.map(o)); if (schiena.some((x) => !x) || zampe.some((g) => g.some((x) => !x))) return clip;
  const [bacino, lombi, , torace, collo, , testa] = schiena as THREE.Object3D[], T = clip.tracks.find((t) => t.name === 'torace.quaternion')?.times; if (!T || T.length < 8) return clip;
  const mixer = new THREE.AnimationMixer(figura); mixer.clipAction(clip).play(); const pendenza = (a: THREE.Object3D, b: THREE.Object3D) => { posto(b, v).sub(posto(a, w)); return Math.asin(v.y / v.length()) * gradi; };
  const posa = [...T].map((t) => { mixer.setTime(Math.min(t, clip.duration - 1e-4)); figura.updateMatrixWorld(true); return { q: schiena.map((x) => x!.quaternion.clone()), z: zampe.map(([, , g]) => ({ p: posto(g!, new THREE.Vector3()), q: g!.getWorldQuaternion(new THREE.Quaternion()) })) }; });
  /* chi colpisce già da basso (la zampata dell'orso, la iena) resta com'è */ const alza = (i: number) => { mixer.setTime(Math.min(T[i]!, clip.duration - 1e-4)); figura.updateMatrixWorld(true); return pendenza(bacino!, torace!); }, prima = alza(0); if (Math.max(...[...T].map((_, i) => alza(i))) - prima < 10) { mixer.stopAllAction(); mixer.uncacheRoot(figura); return clip; }
  const tocca = [...schiena, ...zampe.flat()] as THREE.Object3D[], nuovi = tocca.map(() => new Float32Array(T.length * 4)); let s0 = 0, c0 = 0;
  T.forEach((t, i) => {
    mixer.setTime(Math.min(t, clip.duration - 1e-4));
    schiena.forEach((x, k) => { const m = posa[i]!.q[k]!, a = [0, 0, 0, 0]; T.forEach((u, j) => { const d = (u - t) / MORSO.calma, p = Math.exp(-d * d / 2) * Math.min(1, t / 0.1, (clip.duration - t) / 0.1) + (i === j ? 1 - Math.min(1, t / 0.1, (clip.duration - t) / 0.1) : 0); if (p < 1e-3) return; const r = posa[j]!.q[k]!, g = r.dot(m) < 0 ? -p : p; a[0]! += r.x * g; a[1]! += r.y * g; a[2]! += r.z * g; a[3]! += r.w * g; }); x!.quaternion.set(a[0]!, a[1]!, a[2]!, a[3]!).normalize(); });
    figura.updateMatrixWorld(true); if (!i) { s0 = pendenza(bacino!, torace!); c0 = pendenza(torace!, testa!); }
    const giu = (osso: THREE.Object3D, a: THREE.Object3D, b: THREE.Object3D, riposo: number, m: readonly [number, number]) => { for (let n = 0; n < 3; n++) { const x = pendenza(a, b) - riposo, meno = x - cede(x, m); if (meno < 0.05) return; giraNelMondo(osso, q.setFromAxisAngle(X, (meno / gradi) * (n ? 1 : 1.2))); figura.updateMatrixWorld(true); } };
    giu(lombi!, bacino!, torace!, s0, MORSO.schiena); giu(collo!, torace!, testa!, c0, MORSO.collo);
    zampe.forEach(([su, mezzo, piede], k) => { const z = posa[i]!.z[k]!, y0 = posa[0]!.z[k]!.p.y; v.copy(z.p); if (k > 1 && v.y > y0) v.y = y0 + (v.y - y0) * MORSO.zampe; arto(su!, mezzo!, piede!, new THREE.Vector3().copy(v), z.q, 0); });
    tocca.forEach((x, k) => { const n = nuovi[k]!, r = x.quaternion; const segno = i && r.x * n[i * 4 - 4]! + r.y * n[i * 4 - 3]! + r.z * n[i * 4 - 2]! + r.w * n[i * 4 - 1]! < 0 ? -1 : 1; n.set([r.x * segno, r.y * segno, r.z * segno, r.w * segno], i * 4); });
  });
  mixer.stopAllAction(); mixer.uncacheRoot(figura); const nomi = new Map(tocca.map((x, k) => [x.name + '.quaternion', nuovi[k]!]));
  return new THREE.AnimationClip(clip.name, clip.duration, [...clip.tracks.filter((t) => !nomi.has(t.name)), ...[...nomi].map(([n, x]) => new THREE.QuaternionKeyframeTrack(n, T as never, x as never))]);
}
