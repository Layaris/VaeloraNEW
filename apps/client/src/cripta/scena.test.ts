// Le trame del mondo servono sia alla valle sia alla Cripta: quelle grandi possono arrivare mentre si è di sotto, o mentre la Cripta si prepara.
import { expect, it, vi } from 'vitest';
import * as THREE from 'three';
const finta = vi.hoisted(() => ({ intanto: () => {} }));
vi.mock('../mondo/cripta.ts', async () => { const T = await import('three'), { uniformi } = await import('../mondo/materiali.ts'); return { creaCripta: async (scena: THREE.Scene) => { const g = new T.Group(); g.name = 'cripta'; scena.add(g); (uniformi as any).uRil.value = trama(1); finta.intanto(); return { sole: new T.DirectionalLight(), puntiFuoco: [], sigilli: { apri() {}, chiudi() {} }, aggiorna() {}, collisioniCamera: () => 1, libera() {} }; } }; });
const trama = (lato: number) => new THREE.DataArrayTexture(new Uint8Array(lato * lato * 4), lato, lato, 1);
async function prepara(intanto = () => {}) {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) });
  const u = (await import('../mondo/materiali.ts')).uniformi as any, { creaScenaCripta } = await import('./scena.ts'); finta.intanto = intanto; u.uRil.value = trama(1); u.uCol.value = trama(1);
  return { u, crea: () => creaScenaCripta(new THREE.Scene(), { qualita: 'alta', ombre: 512, raggioOmbre: 20, renderer: {} as THREE.WebGLRenderer }) };
}
it('i rilievi grandi arrivati mentre si è nella Cripta restano anche quando si esce', async () => {
  const { u, crea } = await prepara(), prima = u.uRil.value, s = await crea(), grandi = trama(4); expect(u.uRil.value).toBe(prima);
  s.entra(); u.uRil.value = grandi; s.esci(); expect(u.uRil.value).toBe(grandi); s.entra(); expect(u.uRil.value).toBe(grandi);
});
it('se arrivano mentre la Cripta si prepara si tengono loro', async () => {
  const grandi = trama(4); let u: any; const p = await prepara(() => { u.uRil.value = grandi; }); u = p.u; await p.crea(); expect(u.uRil.value).toBe(grandi);
});
