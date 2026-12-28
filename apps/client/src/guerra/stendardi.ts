// Ruba lo Stendardo, guerra tra Compagnie (docs/12.6): i due stendardi veri, con i disegni delle due Compagnie. Al loro posto stanno su un ceppo, a terra sono piegati, e chi ne porta uno ce l'ha sulla schiena.
// Provvisorio: in mano a chi lo porta lo metterà la parte A (docs/CONTRATTI.md). Si scarica solo quando serve.
import * as THREE from 'three';
import { torri as L } from '@vaelora/mappe';
import type { Squadra, Stendardo, StatoSfida } from '@vaelora/protocol';
import { disegnaStendardo } from '../interfaccia/stendardo.ts';
import { uniformi } from '../mondo/materiali.ts';
import { COLORE_SQUADRA } from './squadra.ts';

export interface Stendardi { segna(dove: NonNullable<StatoSfida['stendardi']>, chi: (id: number) => { x: number; y: number; z: number; dir: number } | null, dt: number): void; libera(): void }
export function creaStendardi(padre: THREE.Object3D, nomi: StatoSfida['nomi']): Stendardi {
  const palo = new THREE.CylinderGeometry(0.035, 0.05, 3.7, 7).translate(0, 1.85, 0), traversa = new THREE.CylinderGeometry(0.028, 0.028, 1.3, 6).rotateZ(Math.PI / 2).translate(0, 3.45, 0), pomo = new THREE.SphereGeometry(0.09, 10, 8).translate(0, 3.74, 0), tela = new THREE.PlaneGeometry(1.32, 1.6, 6, 8).translate(0, 2.62, 0.05), base = new THREE.CylinderGeometry(0.42, 0.55, 0.3, 9).translate(0, 0.15, 0), cerchio = new THREE.RingGeometry(1.75, 1.95, 48).rotateX(-Math.PI / 2);
  const legno = new THREE.MeshStandardMaterial({ color: 0x5b3a20, roughness: 0.85 }), sasso = new THREE.MeshStandardMaterial({ color: 0x8b8374, roughness: 0.95 }), oro = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.9, roughness: 0.35 });
  const uno = (s: Stendardo, i: Squadra) => {
    const t = new THREE.CanvasTexture(disegnaStendardo(s, 320)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const panno = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0x3a3a3a, side: THREE.DoubleSide, roughness: 0.9, alphaTest: 0.5 });
    panno.onBeforeCompile = (x) => { x.uniforms.uTempo = uniformi.uTempo; x.vertexShader = x.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTempo;').replace('#include <begin_vertex>', 'float giu=1.-uv.y; vec3 transformed=position; transformed.z+=(sin(uTempo*2.6-giu*3.4+position.x*2.)*.12+.06)*giu;'); }; panno.customProgramCacheKey = () => 'stendardo-sfida';
    const g = new THREE.Group(), ceppo = new THREE.Mesh(base, sasso), luce = new THREE.MeshBasicMaterial({ color: COLORE_SQUADRA[i], transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), giro = new THREE.Mesh(cerchio, luce); g.name = 'stendardo_' + i; for (const [q, m] of [[palo, legno], [traversa, legno], [pomo, oro], [tela, panno]] as const) { const k = new THREE.Mesh(q, m); k.castShadow = true; g.add(k); } padre.add(g, ceppo, giro); return { g, ceppo, giro, panno, luce, t, x: 0, z: 0, ruota: 0, piega: 0, fuori: 0, primo: true };
  }, due = [uno(nomi[0].stendardo, 0), uno(nomi[1].stendardo, 1)];
  return {
    segna(dove, chi, dt) {
      const k = 1 - Math.exp(-14 * dt); due.forEach((q, i) => {
        const s = dove[i as Squadra], c = s.chi === undefined ? null : chi(s.chi), h = L.altezzaCampo(s.x, s.z), /* in spalla sta a destra, più piccolo e inclinato in fuori: chi lo porta vede la strada, gli altri vedono lui */ x = c ? c.x - Math.sin(c.dir) * 0.22 - Math.cos(c.dir) * 0.2 : s.x, z = c ? c.z - Math.cos(c.dir) * 0.22 + Math.sin(c.dir) * 0.2 : s.z, y = c ? c.y + 0.8 : h + (s.casa ? 0.2 : -0.1), piega = c ? 0.16 : s.casa ? 0 : 0.62;
        q.ceppo.visible = s.casa; if (s.casa) q.ceppo.position.set(s.x, h - 0.04, s.z); q.giro.visible = !c; q.giro.position.set(s.x, h + 0.06, s.z); q.luce.opacity = 0.5 + 0.3 * Math.sin(uniformi.uTempo.value * 3); if (q.primo || c) { q.x = x; q.z = z; } else { q.x += (x - q.x) * k; q.z += (z - q.z) * k; } q.primo = false; const vuole = c ? c.dir : i ? -Math.PI / 2 : Math.PI / 2, d = Math.atan2(Math.sin(vuole - q.ruota), Math.cos(vuole - q.ruota)); q.ruota += d * k; q.piega += (piega - q.piega) * k; q.g.position.set(q.x, y, q.z); q.fuori += ((c ? 0.42 : 0) - q.fuori) * k; q.g.scale.setScalar(1 - q.fuori * 0.95); q.g.rotation.set(-q.piega, q.ruota, q.fuori, 'YXZ');
      });
    },
    libera() { for (const q of due) { padre.remove(q.g, q.ceppo, q.giro); q.t.dispose(); q.panno.dispose(); q.luce.dispose(); } for (const g of [palo, traversa, pomo, tela, base, cerchio]) g.dispose(); for (const m of [legno, sasso, oro]) m.dispose(); },
  };
}
