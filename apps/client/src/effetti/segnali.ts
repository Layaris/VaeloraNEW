// Segnali a terra: pericolo che si riempie (colore riservato, docs/04.6), anello del bersaglio, luce del bottino.
import * as THREE from 'three';
import type { FormaPericolo, Rarita } from '@vaelora/protocol';
import { copre, FUSIONE } from './fusione.ts';

const TERRA = 'varying vec2 vP; void main(){ vP=uv; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vec4 q=projectionMatrix*vec4(mv.xyz*(1.-.25/length(mv.xyz)),1.); gl_Position.z=q.z/q.w*gl_Position.w; }';
const N = 20;
const RARITA: Record<Rarita, [number, number, number, number]> = { comune: [0.55, 0.52, 0.45, 0.7], fine: [0.1, 0.55, 1.4, 1.5], raro: [0.62, 0.16, 1.5, 2.6], leggendario: [1.6, 0.5, 0.05, 4.2] };

export class Segnali {
  private pericoli: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; id: number; da: number; durata: number; libero: boolean }[] = [];
  private anello: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private tempo = { value: 0 };
  private fasci = new Map<number, THREE.Mesh>(); private geoFascio = new THREE.CylinderGeometry(0.05, 0.16, 1, 12, 1, true).translate(0, 0.5, 0); private matFascio = new Map<Rarita, THREE.ShaderMaterial>();
  constructor(private scena: THREE.Object3D, private altezza: (x: number, z: number) => number) {
    // vP = metri locali: x di lato, y in avanti. forma: 0 cerchio, 1 anello, 2 cono, 3 linea
    const frag = `varying vec2 vP; uniform vec4 forma; uniform float p; uniform float tempo; uniform vec3 colore;
void main(){ vec2 q=vP; float r=length(q), d, pieno; 
 if(forma.x<.5){ d=forma.y-r; pieno=r/forma.y; } else if(forma.x<1.5){ d=min(forma.y-r,r-forma.z); pieno=(r-forma.z)/(forma.y-forma.z); }
 else if(forma.x<2.5){ float a=abs(atan(q.x,q.y)); d=min(forma.y-r,(forma.z*.5-a)*r); if(a>forma.z*.5) d=-1.; pieno=r/forma.y; } else { d=min(forma.z*.5-abs(q.x),min(q.y,forma.y-q.y)); pieno=q.y/forma.y; }
 if(d<0.) discard; float filo=smoothstep(.10,.03,d); float dentro=smoothstep(p+.02,p-.02,pieno); float fronte=smoothstep(.07,.0,abs(pieno-p)); float trama=.75+.25*sin((q.x+q.y)*9.-tempo*5.);
 float a=(filo*.95+.14+dentro*.30*trama+fronte*.45)*smoothstep(0.,.08,p); gl_FragColor=vec4(colore,min(a,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${copre(0.85)} }`;
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, N, N), new THREE.ShaderMaterial({ vertexShader: TERRA, fragmentShader: frag, uniforms: { forma: { value: new THREE.Vector4() }, p: { value: 0 }, tempo: this.tempo, colore: { value: new THREE.Color(1.5, 0.16, 0.03) } }, ...FUSIONE }));
      mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 20; scena.add(mesh); this.pericoli.push({ mesh, id: -1, da: 0, durata: 1, libero: true });
    }
    this.anello = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 12, 12), new THREE.ShaderMaterial({ vertexShader: TERRA, uniforms: { tempo: this.tempo, colore: { value: new THREE.Color(1.3, 0.16, 0.06) } }, ...FUSIONE,
      fragmentShader: `varying vec2 vP; uniform float tempo; uniform vec3 colore; void main(){ float r=length(vP), a=atan(vP.y,vP.x)+tempo*.8; float filo=smoothstep(.045,.0,abs(r-.86)); float s=abs(fract(a/6.2832*4.)-.5); float punte=smoothstep(.10,.06,s+max(0.,(r-.70))*.35)*step(.68,r)*step(r,1.); float al=(filo*.8+punte*.8)*step(r,1.); if(al<.01) discard; gl_FragColor=vec4(colore,al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      ${copre(0.8)} }` }));
    this.anello.visible = false; this.anello.renderOrder = 7; scena.add(this.anello);
  }
  private adagia(mesh: THREE.Mesh<THREE.PlaneGeometry>, x: number, z: number, dir: number, x0: number, x1: number, y0: number, y1: number, scala = 1) {
    const a = mesh.geometry.attributes.position as THREE.BufferAttribute, uv = mesh.geometry.attributes.uv as THREE.BufferAttribute, c = Math.cos(dir), s = Math.sin(dir), l = Math.round(Math.sqrt(a.count));
    for (let i = 0; i < a.count; i++) { const lx = x0 + ((i % l) / (l - 1)) * (x1 - x0), lz = y0 + (Math.floor(i / l) / (l - 1)) * (y1 - y0); const wx = x + lx * scala * c + lz * scala * s, wz = z - lx * scala * s + lz * scala * c; a.setXYZ(i, wx, this.altezza(wx, wz) + 0.05, wz); uv.setXY(i, lx, lz); }
    a.needsUpdate = uv.needsUpdate = true;
  }
  pericolo(id: number, f: FormaPericolo, x: number, z: number, dir: number, durata: number) {
    const p = this.pericoli.find((q) => q.libero) ?? this.pericoli[0], v = p.mesh.material.uniforms.forma.value as THREE.Vector4;
    if (f.tipo === 'cerchio') v.set(0, f.raggio, 0, 0); else if (f.tipo === 'anello') v.set(1, f.raggio, f.interno, 0); else if (f.tipo === 'cono') v.set(2, f.raggio, f.angolo, 0); else v.set(3, f.lunghezza, f.larghezza, 0);
    if (f.tipo === 'linea') this.adagia(p.mesh, x, z, dir, -f.larghezza / 2, f.larghezza / 2, 0, f.lunghezza); else this.adagia(p.mesh, x, z, dir, -f.raggio, f.raggio, -f.raggio, f.raggio);
    p.id = id; p.da = this.tempo.value; p.durata = durata; p.libero = false; p.mesh.visible = true;
  }
  /** il cerchio di luce di un duello: un filo a terra e una tenda bassa che sale e svanisce */
  private recinto: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | null = null; private recintoDi = '';
  duello(d: { x: number; z: number; raggio: number } | null) {
    if (!d) { if (this.recinto) this.recinto.visible = false; return; } const n = 96;
    const m = (this.recinto ??= (() => { const g = new THREE.BufferGeometry(), idx: number[] = [], uv: number[] = []; for (let i = 0; i <= n; i++) for (const v of [0, 1]) uv.push(i / n, v); for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((n + 1) * 6), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { tempo: this.tempo }, ...FUSIONE, side: THREE.DoubleSide, vertexShader: 'varying vec2 vP; void main(){ vP=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 vP; uniform float tempo; void main(){ float o=sin(vP.x*188.5+tempo*1.3)*.5+.5, s=sin(vP.x*75.4-tempo*2.1)*.5+.5; float alto=.35+.4*o*s; float a=smoothstep(.07,.0,vP.y)*.95+smoothstep(alto,0.,vP.y)*.30; if(a<.01) discard; gl_FragColor=vec4(mix(vec3(1.3,.82,.30),vec3(1.05,.95,.80),vP.y),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n${copre(0.6)} }` })); q.frustumCulled = false; q.renderOrder = 8; this.scena.add(q); return q; })());
    m.visible = true; const chi = `${d.x},${d.z},${d.raggio}`; if (chi === this.recintoDi) return; this.recintoDi = chi; const a = m.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= n; i++) { const w = (i / n) * Math.PI * 2, x = d.x + Math.sin(w) * d.raggio, z = d.z + Math.cos(w) * d.raggio, y = this.altezza(x, z) + 0.04; a.setXYZ(i * 2, x, y, z); a.setXYZ(i * 2 + 1, x, y + 0.9, z); } a.needsUpdate = true;
  }
  /** segno d'oro dove si è cliccato: si stringe e svanisce */
  private meta: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null = null; private metaDa = -9;
  passo(x: number, z: number) {
    const m = (this.meta ??= (() => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 6, 6), new THREE.ShaderMaterial({ vertexShader: TERRA, uniforms: { p: { value: 0 } }, ...FUSIONE,
      fragmentShader: `varying vec2 vP; uniform float p; void main(){ float r=length(vP), g=.92-.42*(1.-(1.-p)*(1.-p)); float filo=smoothstep(.07,.0,abs(r-g)); float cuore=smoothstep(.16,.0,r)*(1.-p); float al=(filo*.9+cuore)*(1.-p*p); if(al<.01) discard; gl_FragColor=vec4(1.25,.86,.34,al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      ${copre(0.7)} }` })); q.frustumCulled = false; q.renderOrder = 7; this.scena.add(q); return q; })());
    this.adagia(m, x, z, 0, -1, 1, -1, 1, 0.55); m.visible = true; this.metaDa = this.tempo.value;
  }
  private ultimo = { x: NaN, z: NaN, r: 0 };
  bersaglio(dove: { x: number; z: number; raggio: number; ostile: boolean; /** un giocatore nemico: rosso */ rosso?: boolean } | null) {
    this.anello.visible = !!dove; if (!dove) return;
    (this.anello.material.uniforms.colore.value as THREE.Color).setRGB(...((dove.ostile && dove.rosso ? [1.5, 0.12, 0.08] : dove.ostile ? [1.05, 0.9, 0.66] : [0.2, 1.0, 0.35]) as [number, number, number])); const u = this.ultimo; if (u.x === dove.x && u.z === dove.z && u.r === dove.raggio) return; u.x = dove.x; u.z = dove.z; u.r = dove.raggio; this.adagia(this.anello, dove.x, dove.z, 0, -1, 1, -1, 1, dove.raggio);
  }
  bottino(id: number, x: number, z: number, r: Rarita) {
    let m = this.matFascio.get(r); const [a, b, c, alto] = RARITA[r];
    if (!m) { m = new THREE.ShaderMaterial({ ...FUSIONE, side: THREE.DoubleSide, uniforms: { tempo: this.tempo, colore: { value: new THREE.Color(a, b, c) } }, vertexShader: 'varying vec2 vUv; varying float vPiatto; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vPiatto=abs(dot(normalize((normalMatrix*normal).xz),normalize(mv.xz))); gl_Position=projectionMatrix*mv; }', fragmentShader: `varying vec2 vUv; varying float vPiatto; uniform float tempo; uniform vec3 colore; void main(){ float a=pow(1.-vUv.y,1.6)*(.62+.2*sin(tempo*3.+vUv.y*9.))*smoothstep(.05,1.,vPiatto)*smoothstep(0.,.03,vUv.y); gl_FragColor=vec4(colore,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      ${copre(0.6)} }` }); this.matFascio.set(r, m); }
    const f = new THREE.Mesh(this.geoFascio, m); f.position.set(x, this.altezza(x, z), z); f.scale.set(1 + alto * 0.15, alto, 1 + alto * 0.15); f.renderOrder = 9; this.scena.add(f); this.fasci.set(id, f);
  }
  via(id: number) { const f = this.fasci.get(id); if (f) { this.scena.remove(f); this.fasci.delete(id); } }
  aggiorna(t: number) { this.tempo.value = t; if (this.meta?.visible) { const p = (t - this.metaDa) / 0.6; this.meta.material.uniforms.p.value = Math.min(1, Math.max(0, p)); if (p >= 1) this.meta.visible = false; } for (const p of this.pericoli) { if (p.libero) continue; const e = (t - p.da) / p.durata; p.mesh.material.uniforms.p.value = Math.min(1, e); if (e > 1.08) { p.libero = true; p.mesh.visible = false; } } }
}
