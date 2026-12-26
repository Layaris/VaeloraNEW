// Quello che riempie le sale della Cripta: guardiani, sarcofagi, trono, ossa, urne, candele, ragnatele. Le sculture sono tredici pezzi soli (sculture_cripta.glb), copiati al loro posto mentre si carica:
// si scarica poco e ogni sala si disegna in un colpo. Dove stanno lo scrive la ricetta (cripta-posti.json, da art/sorgenti/edifici/ricetta_cripta.py): qui non si cambia a mano.
import * as THREE from 'three';
import type { Qualita } from '../grafica/qualita.ts';
import { snella, unisci, type Pezzi } from './index.ts';
import { GLSL_RUMORE, uniformi } from './materiali.ts';
import posti from './cripta-posti.json';

export type NomeSala = 'scala' | 'ossari' | 'passaggi' | 'custode' | 'trono';
/** candele che rischiarano anche la pietra: [sala, x, y, z] */
export const LUCI_CANDELE = posti.luci as [NomeSala, number, number, number][];
/** quanto resta di ogni scultura: [nella sala dove sta la camera, vista dalla sala accanto] */
/** le sale lunghe si tagliano a fette */
export const FETTE: Partial<Record<NomeSala, number>> = { ossari: 2, trono: 2 };
const PARTI: Record<Qualita, [number, number]> = { bassa: [0.20, 0.07], media: [0.68, 0.20], alta: [1, 0.45], ultra: [1, 1] };

/** Taglia una sala in fette lungo z (stessi vertici, indici diversi): quella dietro la camera non si disegna. */
export function aFette(g: THREE.BufferGeometry, n: number): THREE.BufferGeometry[] {
  g.computeBoundingBox(); const b = g.boundingBox!, p = g.attributes.position, ix = g.index!, d = (b.max.z - b.min.z) / n + 1e-3, liste: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), e = ix.getX(i + 1), c = ix.getX(i + 2); liste[Math.floor(((p.getZ(a) + p.getZ(e) + p.getZ(c)) / 3 - b.min.z) / d)].push(a, e, c); }
  return liste.filter((l) => l.length).map((l) => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(l); const s = new THREE.Box3(), v = new THREE.Vector3(); for (const i of l) s.expandByPoint(v.fromBufferAttribute(p as THREE.BufferAttribute, i)); o.boundingBox = s; o.boundingSphere = s.getBoundingSphere(new THREE.Sphere()); return o; });
}

export function creaArredi(q: Qualita, pezzi: Pezzi, pietra: THREE.Material) {
  const fatti = new Map<string, THREE.BufferGeometry>(), sale = new Map<NomeSala, THREE.Mesh[][]>(), gruppo = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const pezzo = (nome: string, k: number) => { const c = nome + k; let g = fatti.get(c); if (!g) { const o = pezzi.prendi(nome); fatti.set(c, g = k >= 1 ? o : snella(o, k, k < 0.1 ? 0.15 : k < 0.3 ? 0.07 : 0.02)); } return g; };
  for (const nome of new Set(posti.pezzi.map((p) => p[1] as NomeSala))) {
    const reti = PARTI[q].map((parte, lontano) => {
      const g = unisci(posti.pezzi.filter((p) => p[1] === nome).map((p) => { const [cosa, , x, y, z, giro, s, ix, iz] = p as [string, string, number, number, number, number, number, number, number]; E.set(THREE.MathUtils.degToRad(ix), THREE.MathUtils.degToRad(giro), THREE.MathUtils.degToRad(iz), 'YXZ'); return { g: pezzo(cosa, parte), m: M.clone().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E).clone(), new THREE.Vector3(s, s, s)) }; }));
      return aFette(g, !lontano && FETTE[nome] || 1).map((f) => { const m = new THREE.Mesh(f, pietra); m.name = 'arredi_' + nome; m.matrixAutoUpdate = false; m.receiveShadow = true; m.visible = false; gruppo.add(m); return m; });
    }); sale.set(nome, reti);
  }
  const tele = creaTele(posti.tele as unknown as Tela[]); gruppo.add(tele.rete);
  return {
    gruppo, tele: tele.rete, /** 0 = non si vede, 1 = dalla sala accanto, 2 = la camera è qui */
    mostra(nome: NomeSala, come: 0 | 1 | 2) { const r = sale.get(nome); if (r) { for (const m of r[0]) m.visible = come === 2; for (const m of r[1]) m.visible = come === 1; } },
    libera() { for (const r of sale.values()) for (const m of r.flat()) m.geometry.dispose(); for (const g of fatti.values()) g.dispose(); tele.libera(); },
  };
}

/** Ragnatele: fili a raggiera e archi che cedono, disegnati dal materiale su un triangolo teso nell'angolo. Un disegno solo per tutta la Cripta. */
type Tela = [string, ...number[]];
function creaTele(tele: Tela[]) {
  const p: number[] = [], u: number[] = [], ix: number[] = [], N = 6;
  tele.forEach(([, ...n], k) => { const o = new THREE.Vector3(n[0], n[1], n[2]), a = new THREE.Vector3(n[3], n[4], n[5]), b = new THREE.Vector3(n[6], n[7], n[8]), base = p.length / 3, v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let j = 0; j <= 3; j++) for (let i = 0; i <= N; i++) { const f = i / N, r = j / 3; v.lerpVectors(a, b, f); w.lerpVectors(o, v, r * (1 - 0.30 * Math.sin(f * Math.PI))); w.y -= 0.06 * r * Math.sin(f * Math.PI); p.push(w.x, w.y, w.z); u.push(f, r, k); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) { const q = base + j * (N + 1) + i; ix.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('tela', new THREE.Float32BufferAttribute(u, 3)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uCam: uniformi.uCam }, vertexShader: 'attribute vec3 tela; varying vec3 t; varying vec3 vP; void main(){ t=tela; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 t; varying vec3 vP; uniform vec3 uCam; ${GLSL_RUMORE}
float filo(float d,float w){ float f=fwidth(d); return smoothstep(w+f,w*.3,d)*min(1.,w*1.6/max(f,1e-5)); }
void main(){ float n=6.+floor(cas(vec2(t.z,3.))*4.), a=t.x*n+.35*(rum(vec2(t.x*5.,t.z*7.))-.5), da=abs(fract(a+.5)-.5)/n*t.y, r=t.y+.05*abs(sin(a*3.14159))*t.y+.02*(rum(vec2(t.x*9.,t.z))-.5), k=r*11., dr=abs(fract(k+.5)-.5)/11.; float strappo=smoothstep(.70,.60,rum(vec2(t.x*4.+t.z*3.,t.y*3.))), al=max(filo(da,.0032),filo(dr,.0030)*step(.12,t.y)*step(r,.985)*strappo)*.60+.045*rum(vP.xy*3.+vP.z*2.)*strappo; al*=smoothstep(26.,7.,distance(vP,uCam))*(.55+.45*rum(vP.xz*2.+vP.y)); gl_FragColor=vec4(vec3(.20,.215,.235),al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const rete = new THREE.Mesh(g, m); rete.renderOrder = 15; rete.name = 'ragnatele'; return { rete, libera() { g.dispose(); m.dispose(); } };
}
