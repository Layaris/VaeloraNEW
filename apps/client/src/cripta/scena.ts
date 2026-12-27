// LA CRIPTA DI CHI GIOCA: l'interno è quello di mondo/cripta.ts (modello, bracieri, lama di luce, sigilli, camera). Qui c'è solo quello che le regole aggiungono:
// le fiamme dei tre ossari, il forziere che si apre, la luce che segue il capo, lo scudo runico addosso al Custode, e il cambio tra la luce della valle e quella di sotto.
import * as THREE from 'three';
import { altezzaCripta as H, cripta as L } from '@vaelora/mappe';
import type { Qualita } from '../grafica/qualita.ts';
import { creaCripta } from '../mondo/cripta.ts';
import type { Mondo } from '../mondo/index.ts';
import { GLSL_RUMORE, uniformi } from '../mondo/materiali.ts';
import { forziere as forme } from './forziere.ts';
import { Impasto, materiale, type V3 } from './impasto.ts';

export interface ScenaCripta extends Mondo {
  radice: THREE.Object3D;
  /** si scende: le luci scritte nei materiali diventano quelle di sotto */ entra(): void; /** si risale: tornano quelle della valle, com'erano */ esci(): void;
  /** quanti sigilli sono aperti. subito = senza vederli scendere */ porte(aperte: number, subito?: boolean): void;
  /** quali dei tre ossari sono spezzati: la loro fiamma si spegne */ ossari(fatti: boolean[]): void;
  /** il forziere c'è dopo il Re; aperto = già preso */ forziere(c: 'no' | 'chiuso' | 'aperto'): void;
  /** dov'è il capo della sala: una luce lo segue e lo stacca dal buio */ capo(dove: (() => { x: number; z: number } | null) | null): void;
  /** lo scudo runico addosso al Custode: quanto ne resta, da 1 (intero) a 0 (rotto) */ scudo(quanto: number): void;
}
/** il verde degli ossari ancora vivi */ const OSSARIO: V3 = [0.22, 0.95, 0.5];
const FINE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** tutte le fiamme in un disegno solo: foglietti girati verso chi guarda. misura 0 = spenta */
function fiamme(voci: { x: number; y: number; z: number; s: number; c: V3 }[]) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const dove = new THREE.InstancedBufferAttribute(new Float32Array(voci.flatMap((v) => [v.x, v.y, v.z, v.s])), 4); dove.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('dove', dove); g.setAttribute('tinta', new THREE.InstancedBufferAttribute(new Float32Array(voci.flatMap((v) => v.c)), 3)); g.instanceCount = voci.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo },
    vertexShader: 'attribute vec4 dove; attribute vec3 tinta; varying vec2 u; varying vec3 c; varying float f; void main(){ u=position.xy; c=tinta; f=dove.x*3.7+dove.z*5.1; vec3 d=normalize(cameraPosition-dove.xyz), s=normalize(vec3(d.z,0.,-d.x)); vec3 p=dove.xyz+(s*position.x*.95+vec3(0.,(position.y-.28)*1.9,0.))*dove.w+d*.12; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: `varying vec2 u; varying vec3 c; varying float f; uniform float uTempo; ${GLSL_RUMORE}
void main(){ vec2 p=vec2(u.x,(u.y-.28)*1.9); float al=exp(-dot(p*vec2(1.5,1.2)-vec2(0.,.2),p*vec2(1.5,1.2)-vec2(0.,.2))*2.6)*.20*smoothstep(1.,.55,abs(u.x))*smoothstep(0.,.22,u.y)*smoothstep(1.,.7,u.y);
 float t=uTempo*1.9; vec2 q=vec2(p.x*2.6,p.y*1.05); q.x+=(rum(vec2(q.y*2.3+f,t*.9))-.5)*.7*max(q.y,0.); float n=rum(vec2(q.x*2.6+f,q.y*2.6-t*1.5))*.6+rum(vec2(q.x*6.-f,q.y*5.5-t*2.6))*.4;
 float alt=(1.-pow(min(abs(q.x)/.82,1.),2.))*.98; float x=(alt-q.y)*1.9+(n-.5)*1.7*smoothstep(0.,.35,q.y+.1); x*=step(0.,q.y+.04)*smoothstep(1.,.8,abs(q.x)); float a=smoothstep(.05,.5,x);
 vec3 k=mix(c*.55,c*1.5,smoothstep(.1,.8,x)); k=mix(k,mix(c,vec3(1.),.62)*1.9,smoothstep(.85,1.7,x)); gl_FragColor=vec4(k*a+c*al,1.);${FINE}}` });
  const r = new THREE.Mesh(g, m); r.frustumCulled = false; r.renderOrder = 20; r.name = 'fiamme_cripta'; return { r, dove };
}
/** una lama di luce che scende: due foglietti incrociati */
function lama(x: number, y: number, z: number, raggio: number, alto: number, c: V3, forza: number) {
  const g = new THREE.CylinderGeometry(raggio * 0.55, raggio, alto, 20, 1, true).translate(0, alto / 2, 0), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTempo: uniformi.uTempo, c: { value: new THREE.Vector3(...c) }, forza: { value: forza } },
    vertexShader: 'varying vec2 u; varying vec3 n; varying vec3 v; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec2 u; varying vec3 n; varying vec3 v; uniform vec3 c; uniform float forza; uniform float uTempo; ${GLSL_RUMORE}\nvoid main(){ float b=pow(abs(dot(normalize(n),normalize(v))),2.2), h=smoothstep(0.,.12,u.y)*pow(u.y,.7)*smoothstep(1.,.86,u.y); float d=.6+.6*rum(vec2(u.x*18.,u.y*3.-uTempo*.12)); gl_FragColor=vec4(c*b*h*d*forza,1.);${FINE}}` });
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = 18; o.name = 'lama_di_luce'; Object.assign(o.userData, { forza, raggio }); return o;
}
/** un alone tondo che guarda sempre chi gioca */
let tonda: THREE.Texture | null = null;
function alone(x: number, y: number, z: number, misura: number, c: V3, forza: number) {
  if (!tonda) { const k = document.createElement('canvas'); k.width = k.height = 128; const d = k.getContext('2d')!, g = d.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, a] of [[0, 1], [0.18, 0.62], [0.42, 0.24], [0.7, 0.06], [1, 0]] as const) g.addColorStop(p, `rgba(255,255,255,${a})`); d.fillStyle = g; d.fillRect(0, 0, 128, 128); tonda = new THREE.CanvasTexture(k); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tonda, color: new THREE.Color(...c).multiplyScalar(forza), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.set(x, y, z); s.scale.setScalar(misura); s.renderOrder = 17; s.name = 'alone'; return s;
}
/** Lo scudo: un uovo di luce azzurra con anelli di segni che girano. Si vede dal bordo, così il Custode dentro resta leggibile; a ogni colpo lampeggia e perde pezzi. */
const MEZZO = 1.46, LARGO = 1.22, ALTO = 1.7;
function bolla() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTempo: uniformi.uTempo, quanto: { value: 0 }, vivo: { value: 0 }, lampo: { value: 0 } },
    vertexShader: 'varying vec3 p; varying vec3 n; varying vec3 v; void main(){ p=position; n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec3 p; varying vec3 n; varying vec3 v; uniform float uTempo,quanto,vivo,lampo; ${GLSL_RUMORE}
void main(){ float fronte=abs(dot(normalize(n),normalize(v))), sfuma=smoothstep(.02,.62,fronte), bordo=pow(1.-fronte,1.6)*sfuma*1.05, a=atan(p.x,p.z)/6.28318, y=p.y; float fascia=0., k=0.;
 for(int i=0;i<3;i++){ float f=float(i), c=-.52+f*.5, u=(a+uTempo*(.030+.012*f)*(i==1?-1.:1.)+f*.13)*(14.-2.*f), d=abs(y-c); float cella=floor(u), r=fract(u)-.5; fascia+=exp(-abs(d-.115)*95.)*.55;
  if(cas(vec2(cella,f+3.))>.22){ float s=min(abs(r+.18*(cas(vec2(cella,f))-.5)),abs(abs(y-c)-.05*cas(vec2(cella,f+7.)))+max(0.,abs(r)-.24)*2.); k+=exp(-s*30.)*smoothstep(.105,.085,d); } }
 float buco=smoothstep(quanto*1.12+.02,quanto*1.12-.10,rum(vec2(a*9.,y*3.4))*.9+.05), acqua=.6+.4*rum(vec2(a*14.+uTempo*.25,y*4.-uTempo*.5)); float luce=(bordo*1.35*acqua+(fascia+k*1.1)*(.42+.58*bordo)*sfuma)*buco+lampo*(.30*sfuma+bordo);
 gl_FragColor=vec4(mix(vec3(.12,.46,1.),vec3(.70,.92,1.),clamp(luce*.55,0.,1.))*luce*vivo*smoothstep(-1.,-.82,y),1.);${FINE}}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 24), m); o.scale.set(LARGO, ALTO, LARGO); o.renderOrder = 18; o.visible = false; o.name = 'scudo_runico'; return { o, m };
}

type Valore = { copy(v: unknown): unknown; clone(): unknown };
const siCopia = (v: unknown): v is Valore => v instanceof THREE.Color || v instanceof THREE.Vector3 || v instanceof THREE.Vector4;
/** la luce di un posto: valori scritti nei materiali del mondo, foschia, riflessi. Valle e Cripta usano gli stessi materiali, quindi passando dall'una all'altra si scambiano */
function fotografa(scena: THREE.Scene) {
  const v = Object.entries(uniformi).filter(([k]) => !['uTempo', 'uGiocatore', 'uCam', /* le stesse trame per tutti e due i posti: quelle grandi possono arrivare mentre si è di sotto */ 'uCol', 'uRil'].includes(k)).map(([k, u]) => [k, siCopia(u.value) ? (u.value as Valore).clone() : u.value] as const), { background, fog, environment, environmentIntensity } = scena;
  return () => { for (const [k, q] of v) { const u = uniformi[k as keyof typeof uniformi] as { value: unknown }; if (siCopia(u.value)) u.value.copy(q); else u.value = q; } Object.assign(scena, { background, fog, environment, environmentIntensity }); };
}

export async function creaScenaCripta(scena: THREE.Scene, opz: { qualita: Qualita; ombre: number; raggioOmbre: number; renderer: THREE.WebGLRenderer; suona?(id: string, dove: { x: number; y: number; z: number }): void }): Promise<ScenaCripta> {
  const q = opz.qualita, prima = fotografa(scena), { uCol, uRil } = uniformi, trame = [uCol.value, uRil.value];
  const base = await creaCripta(scena, { qualita: q, renderer: opz.renderer, chiuse: L.chiuse(0) }), radice = scena.getObjectByName('cripta')!;
  // le trame del mondo ci sono già: quelle appena rilette non servono due volte. Se intanto sono arrivate quelle grandi si tengono loro
  const largo = (t: unknown) => (t as { image?: { width?: number } } | null)?.image?.width ?? 0;
  for (const [k, u] of [uCol, uRil].entries()) if (trame[k] && u.value !== trame[k] && !(largo(u.value) > largo(trame[k]))) { u.value?.dispose(); u.value = trame[k]!; }
  uniformi.uVelo.value = 0; uniformi.uDensita.value = 0.0066; const sotto = fotografa(scena); prima(); let valle = prima;
  { const s = base.sole.shadow, R = opz.raggioOmbre; s.mapSize.set(opz.ombre, opz.ombre); Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 220 }); s.camera.updateProjectionMatrix(); s.bias = -0.00012; s.normalBias = 0.02; }
  base.sigilli.avvisa = (x, y, z) => opz.suona?.('sigillo_apre', { x, y, z });

  // ---------------------------------------------------------------- le fiamme degli ossari: due loculi l'uno, sotto e sopra
  const posti = L.SALE[0].ossari, voci = posti.flatMap((o) => [1.0, 2.44].map((y) => ({ x: o.x, y, z: o.z, s: y < 2 ? 0.62 : 0.5, c: OSSARIO }))), fuoco = fiamme(voci), aloni = posti.map((o) => alone(o.x - Math.sign(o.x) * 0.5, 1.9, o.z, 5.4, OSSARIO, 0.5)); radice.add(fuoco.r, ...aloni);
  // ---------------------------------------------------------------- il forziere: cassa, coperchio che si alza, oro acceso
  const pietra = materiale(q), cassa = new THREE.Group(), giu = new Impasto(), su = new Impasto(), F = L.FORZIERE, yf = H(F.x, F.z); forme(giu, su); const luceF = (_x: number, y: number, _z: number, n: V3): V3 => { const k = 0.62 + 0.38 * n[2] + 0.42 * n[1] + 0.18 * y; return [k * 0.62, k * 0.5, k * 0.42]; };
  const corpo = new THREE.Mesh(giu.chiudi(luceF), pietra), coperchio = new THREE.Group(), tappo = new THREE.Mesh(su.chiudi(luceF), pietra); coperchio.position.set(0, 0.79, -0.525); coperchio.add(tappo);
  const bagliore = lama(0, 0.5, 0, 1, 4.2, [0.95, 0.68, 0.4], 0.17); corpo.castShadow = tappo.castShadow = q !== 'bassa'; cassa.add(corpo, coperchio, bagliore); cassa.scale.setScalar(1.12); cassa.rotation.y = -0.42; /* di lato al trono e girato verso chi arriva */ cassa.position.set(F.x, yf, F.z); cassa.visible = false; radice.add(cassa); let alzato = 0, vuoleAlzato = 0;
  // ---------------------------------------------------------------- il capo: una luce fredda dietro e in alto, una calda dalla parte di chi guarda. Il numero di luci non cambia mai, così niente si ricompila
  const luci = Array.from({ length: q === 'bassa' ? 1 : 2 }, () => { const l = new THREE.PointLight(0xffffff, 0, 13, 1.6); radice.add(l); return l; }); let seguito: (() => { x: number; z: number } | null) | null = null;
  const { o: uovo, m: scudo } = bolla(); radice.add(uovo); let resta = 0, lampo = 0; const cam = new THREE.Vector3();

  return {
    radice, sole: base.sole, puntiFuoco: base.puntiFuoco, pronto: async () => {},
    entra() { valle = fotografa(scena); sotto(); }, esci() { valle(); },
    porte(n, subito) { L.PORTE_CRIPTA.forEach((p, i) => { if (i < n) base.sigilli.apri(p.id, subito); else base.sigilli.chiudi(p.id); }); },
    ossari(fatti) { const a = fuoco.dove; voci.forEach((v, i) => a.setW(i, fatti[i >> 1] ? 0 : v.s)); a.needsUpdate = true; fatti.forEach((f, i) => { aloni[i]!.visible = !f; }); },
    capo(d) { seguito = d; },
    scudo(quanto) { if (quanto < resta) lampo = quanto > 0 ? 0.55 : 1; resta = quanto; },
    forziere(c) { if (c === 'no') alzato = 0; cassa.visible = c !== 'no'; vuoleAlzato = c === 'aperto' ? 1 : 0; bagliore.visible = c === 'chiuso'; },
    aggiorna(dt, tempo, camera, g) {
      base.aggiorna(dt, tempo, camera, g); cam.setFromMatrixPosition(camera.matrixWorld); alzato += (vuoleAlzato - alzato) * (1 - Math.exp(-5 * dt)); coperchio.rotation.x = -1.9 * alzato;
      if (cassa.visible) { const k = Math.hypot(cam.x - F.x, cam.z - F.z), m = bagliore.material as THREE.ShaderMaterial; m.uniforms.forza!.value = bagliore.userData.forza * THREE.MathUtils.smoothstep(k, bagliore.userData.raggio * 1.1, bagliore.userData.raggio * 2.3); } // chi guarda da dentro la luce non deve vedere bianco
      const c = seguito?.() ?? null, sala = L.salaDi(g.z), suo = c && sala > 0 && L.salaDi(c.z) === sala ? c : null; fuoco.r.visible = cam.z > 0;
      luci.forEach((l, i) => { const voglio = suo ? (i ? 11 : 46) : 0; l.intensity += (voglio - l.intensity) * (1 - Math.exp(-4 * dt)); if (!suo) return; const y = H(suo.x, suo.z), dx = cam.x - suo.x, dz = cam.z - suo.z, d = Math.hypot(dx, dz) || 1; l.position.set(suo.x + (dx / d) * (i ? 3.4 : -2.3), y + (i ? 3.1 : 4.3), suo.z + (dz / d) * (i ? 3.4 : -2.3)); if (i) l.color.setRGB(1, 0.86, 0.74); else if (sala === 2) l.color.setRGB(0.72, 0.5, 1); else l.color.setRGB(0.42, 0.7, 1); });
      const u = scudo.uniforms; lampo = Math.max(0, lampo - dt * 2.6); u.lampo!.value = lampo; u.quanto!.value += ((resta > 0 ? 0.4 + 0.6 * resta : 0.12) - u.quanto!.value) * (1 - Math.exp(-9 * dt)); u.vivo!.value += ((resta > 0 && suo && sala === 1 ? 1 : 0) - u.vivo!.value) * (1 - Math.exp(-(resta > 0 ? 3.5 : 7) * dt)); uovo.visible = !!c && u.vivo!.value > 0.01; if (c) uovo.position.set(c.x, H(c.x, c.z) + MEZZO, c.z);
    },
    collisioniCamera: (da, a) => base.collisioniCamera(da, a),
    libera() { for (const m of [fuoco.r, corpo, tappo, bagliore, uovo]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } base.sole.shadow.map?.dispose(); valle(); const { uCol: c, uRil: r } = uniformi, t = [c.value, r.value]; c.value = r.value = null; base.libera(); c.value = t[0]!; r.value = t[1]!; valle(); },
  };
}
