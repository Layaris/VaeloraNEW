// Segnali a terra: pericolo che si riempie (colore riservato, docs/04.6), anello del bersaglio, luce del bottino.
import * as THREE from 'three';
import type { FormaPericolo, Rarita } from '@vaelora/protocol';
import { copre, FUSIONE } from './fusione.ts';

const TERRA = 'varying vec2 vP; void main(){ vP=uv; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vec4 q=projectionMatrix*vec4(mv.xyz*(1.-.25/length(mv.xyz)),1.); gl_Position.z=q.z/q.w*gl_Position.w; }';
/** il pericolo si deve leggere anche dove il terreno è mosso (Gola), ma senza coprire i piedi di chi ci sta sopra: le gobbe le segue la maglia (`adagia` con `gobbe`), qui basta un soffio che cresce con la distanza */
const TERRA_PERICOLO = TERRA.replace('.25/length(mv.xyz)', 'min(.60,.06+.014*length(mv.xyz))/length(mv.xyz)');
const N = 20;
/** un segnale si vede solo negli ultimi istanti prima del colpo: le onde larghe di una Pietra corrono fuori una dopo l'altra, invece di coprire tutto il prato insieme */
export const MOSTRA = 1.2; const SPEGNE = 0.18; /** dopo il colpo la terra resta spaccata e annerita per un attimo, con la brace che muore: prima tornava intatta in un fotogramma */ export const RESTA = 1.3;
/** quanto è larga una zolla, in metri, e quanto spazio in più serve alla maglia per disegnare intera quella sul bordo */
const ZOLLA = 0.62, ORLO = 0.6;
const RARITA: Record<Rarita, [number, number, number, number]> = { comune: [0.55, 0.52, 0.45, 0.7], fine: [0.1, 0.55, 1.4, 1.5], raro: [0.62, 0.16, 1.5, 2.6], leggendario: [1.6, 0.5, 0.05, 4.2] };

export class Segnali {
  private sole?: THREE.DirectionalLight;
  private pericoli: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; id: number; da: number; durata: number; libero: boolean; x: number; z: number; r: number; nuovo: boolean; /** si riempie (1) o resta solo il bordo (0) */ pieno: number; /** chi l'ha annunciato è ancora in piedi? */ vale?: () => boolean; /** da quando si spegne */ spento: number }[] = [];
  private anello: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private tempo = { value: 0 };
  private fasci = new Map<number, THREE.Mesh>(); private geoFascio = new THREE.CylinderGeometry(0.05, 0.16, 1, 12, 1, true).translate(0, 0.5, 0); private matFascio = new Map<Rarita, THREE.ShaderMaterial>();
  constructor(private scena: THREE.Object3D, private altezza: (x: number, z: number) => number, /** bassa qualità: meno conti per punto */ private leggero = false) {
    // vP = metri locali: x di lato, y in avanti. forma: 0 cerchio, 1 anello, 2 cono, 3 linea
    const frag = `#define ZOLLE ${(1 / ZOLLA).toFixed(3)}${leggero ? '\n#define LEGGERO' : ''}
varying vec2 vP; uniform vec4 forma; uniform float p; uniform float tempo; uniform float resta; uniform float pieno1; uniform vec3 colore; uniform vec2 luce; uniform float dopo;
float h(vec2 q){ q=fract(q*vec2(.1031,.1130)); q+=dot(q,q.yx+33.33); return fract((q.x+q.y)*q.x*37.); }
float n(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
vec2 h2(vec2 q){ vec3 k=fract(vec3(q.xyx)*vec3(.1031,.1030,.0973)); k+=dot(k,k.yzx+33.33); return fract((k.xx+k.yz)*k.zy); }
/** x: metri dentro il bordo (negativo fuori); y: 0 dove il colpo nasce, 1 all'orlo */
vec2 zona(vec2 q){ float r=length(q), d, u; if(forma.x<.5){ d=forma.y-r; u=r/forma.y; } else if(forma.x<1.5){ d=min(forma.y-r,r-forma.z); u=(r-forma.z)/(forma.y-forma.z); }
 else if(forma.x<2.5){ float a=abs(atan(q.x,q.y)); d=min(forma.y-r,(forma.z*.5-a)*r); if(a>forma.z*.5) d=-min(9.,(a-forma.z*.5)*r); u=r/forma.y; } else { d=min(forma.z*.5-abs(q.x),min(q.y,forma.y-q.y)); u=q.y/forma.y; } return vec2(d,u); }
void main(){ // non è un disegno: è la terra che si rompe in zolle, grandi e piccole. La zona vera è sempre coperta tutta: le zolle del bordo sporgono solo in fuori, di 37 cm al massimo, così nessuno si crede al sicuro dove non lo è
 vec2 q=vP+(vec2(n(vP*2.1),n(vP*2.1+31.))-.5)*.24;
 #ifndef LEGGERO
 q+=(vec2(n(vP*6.7+3.),n(vP*6.7+53.))-.5)*.12+(vec2(n(vP*17.),n(vP*17.+9.))-.5)*.04;
 #endif
 vec2 g=q*ZOLLE, f=floor(g), c1, c2; float d1=9., d2=9.;
 for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 k=f+vec2(float(i),float(j)), c=k+.10+.80*h2(k+7.); float e=length(c-g)-.34*h(k+2.); if(e<d1){ d2=d1; c2=c1; d1=e; c1=c; } else if(e<d2){ d2=e; c2=c; } }
 float caso=h(c1*1.7+3.); vec2 z=zona(vP); float punto=fwidth(z.x), b=z.x+.02+.21*h(c1*2.3+1.)*h(c1*2.3+1.)+.09*n(vP*3.7+5.)+.05*n(vP*11.), dentro=smoothstep(-punto*.6,punto*.6,b), vivi=n(q*2.3+17.), grana=n(vP*13.)*.6+n(vP*31.)*.4;
 if(b<-.26) discard;
 float fuga=(d2-d1)/ZOLLE*.5, af=fwidth(fuga)*.8+.003, u=clamp(zona(c1/ZOLLE).y,0.,1.), pieni=smoothstep(p+.06,p-.06,u+(caso-.5)*.12), vicino=smoothstep(.50,.0,p-u)*pieni, viva=.35+.65*smoothstep(.25,.75,n(q*3.+vec2(tempo*.8,-tempo*.6)));
 // la zolla: ha uno spessore. Lo spigolo dalla parte del sole è chiaro, quello opposto in ombra; in più ognuna pende a modo suo
 vec2 rel=(g-c1)/ZOLLE, giu=normalize(h2(c1+19.)-.5+1e-4); float smusso=1.-smoothstep(.0,.085,fuga), pende=dot(rel,giu)*3.6*(.5+.5*caso)+dot(normalize(rel+1e-4),luce)*smusso*(.25+.90*pieni);
 float cotta=exp(-max(0.,b)*2.1); vec3 suolo=mix(vec3(.118,.080,.047),vec3(.058,.037,.023),max(pieni,cotta*.75))*(.70+.60*caso)*(.50+.85*grana)*clamp(1.+pende,.22,2.1);
 float a=dentro*(.10+.50*cotta*(.55+.45*grana)+.62*pieni+.16*grana*n(q*1.1+63.))*mix(.6,1.,pieno1); a=min(a,.94); /* dove il colpo non è ancora arrivato si vede l'erba, solo un poco bruciata: il piatto di fango coperto tutto dal primo istante era un coperchio (29/12) */
 float largo=mix(.004,.011,pieni)+(.012+.030*(1.-u))*n(q*4.+9.)*n(q*11.)*(.4+.6*pieni), taglio=(1.-smoothstep(largo,largo+af+.006,fuga))*dentro, rotta=max(pieni,smoothstep(.40,.68,n(q*1.5+41.))*.8), solco=(1.-smoothstep(largo,largo+.05,fuga))*rotta; taglio*=rotta; // prima che arrivi la brace le crepe sono poche e interrotte: tutte insieme sembravano un selciato
 vec3 col=suolo*mix(1.,.35,solco*.8);
 // in fondo alle fughe: nero dove è ancora freddo, brace dove il colpo sta arrivando, più calda al centro
 float muore=exp(-dopo*7.); float acceso=pieni*(.16+.84*vicino*vicino)*pieno1*muore; col=mix(col,vec3(.010,.005,.003),taglio); a=max(a,taglio*.74*mix(.7,1.,pieno1));
 // il bordo: una spaccatura larga e irregolare, accesa tutta dal primo istante. Mai più sottile di tre punti dello schermo, anche dal lato lontano
 float lb=max(.012+.11*vivi*vivi*vivi,punto*(.5+1.7*vivi)), riva=dentro*(1.-smoothstep(lb,lb+max(.012,punto),b)), cb=(.28+.72*smoothstep(.30,.66,vivi))*(.72+.28*p)*muore;
 float brace=max(taglio*acceso,riva*cb), caldo=max(acceso*taglio,riva*cb); col=mix(col,vec3(.012,.005,.003),riva); a=max(a,riva*mix(.45,.92,muore));
 col=mix(col,mix(vec3(.46,.060,.008),vec3(1.40,.50,.10),viva*viva*(.30+.70*caldo)),brace*(.60+.40*viva)); a=max(a,brace*.96);
 // il calore illumina la terra accanto, dentro e fuori; fuori resta una fascia di terra bruciacchiata che svanisce
 float bagliore=max(exp(-max(0.,fuga-largo)*24.)*acceso*acceso*dentro,exp(-abs(b)*13.)*cb*.75)*(.25+.30*viva); col+=colore*bagliore*.34*(1.-brace);
 float cenere=(1.-dentro)*smoothstep(-.25,-.01,b)*(.18+.62*smoothstep(.35,.7,grana)); if(dentro<.5) col=mix(vec3(.045,.028,.018),col,dentro*2.)+colore*bagliore*.16; a=max(a,max(cenere*.62,bagliore*.45));
 a*=smoothstep(0.,.08,p)*resta*(1.-smoothstep(.25,1.,dopo+(grana-.5)*.5*step(.001,dopo))); if(a<.01) discard; gl_FragColor=vec4(col,min(a,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${copre(0.96)} }`;
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, N, N), new THREE.ShaderMaterial({ vertexShader: TERRA_PERICOLO, fragmentShader: frag, uniforms: { forma: { value: new THREE.Vector4() }, p: { value: 0 }, resta: { value: 1 }, pieno1: { value: 1 }, luce: { value: new THREE.Vector2(0.6, 0.8) }, dopo: { value: 0 }, tempo: this.tempo, colore: { value: new THREE.Color(1.5, 0.16, 0.03) } }, ...FUSIONE }));
      mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 20; scena.add(mesh); this.pericoli.push({ mesh, id: -1, da: 0, durata: 1, libero: true, x: 0, z: 0, r: 1, pieno: 1, nuovo: true, spento: 0 });
    }
    this.anello = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 12, 12), new THREE.ShaderMaterial({ vertexShader: TERRA, uniforms: { tempo: this.tempo, colore: { value: new THREE.Color(1.3, 0.16, 0.06) } }, ...FUSIONE,
      fragmentShader: `varying vec2 vP; uniform float tempo; uniform vec3 colore; void main(){ float r=length(vP), a=atan(vP.y,vP.x)+tempo*.8; float filo=smoothstep(.045,.0,abs(r-.86)); float s=abs(fract(a/6.2832*4.)-.5); float punte=smoothstep(.10,.06,s+max(0.,(r-.70))*.35)*step(.68,r)*step(r,1.); float al=(filo*.8+punte*.8)*step(r,1.); if(al<.01) discard; gl_FragColor=vec4(colore,al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      ${copre(0.8)} }` }));
    this.anello.visible = false; this.anello.renderOrder = 7; scena.add(this.anello);
  }
  private adagia(mesh: THREE.Mesh<THREE.PlaneGeometry>, x: number, z: number, dir: number, x0: number, x1: number, y0: number, y1: number, scala = 1, gobbe = false) {
    const a = mesh.geometry.attributes.position as THREE.BufferAttribute, uv = mesh.geometry.attributes.uv as THREE.BufferAttribute, c = Math.cos(dir), s = Math.sin(dir), l = Math.round(Math.sqrt(a.count)), mx = ((x1 - x0) / (l - 1)) * scala * 0.5, mz = ((y1 - y0) / (l - 1)) * scala * 0.5;
    for (let i = 0; i < a.count; i++) { const lx = x0 + ((i % l) / (l - 1)) * (x1 - x0), lz = y0 + (Math.floor(i / l) / (l - 1)) * (y1 - y0); const wx = x + lx * scala * c + lz * scala * s, wz = z - lx * scala * s + lz * scala * c; let h = this.altezza(wx, wz); if (gobbe) for (const [u, v] of [[mx, mz], [-mx, mz], [mx, -mz], [-mx, -mz]]) h = Math.max(h, this.altezza(wx + u * c + v * s, wz - u * s + v * c)); a.setXYZ(i, wx, h + 0.05, wz); uv.setXY(i, lx, lz); }
    a.needsUpdate = uv.needsUpdate = true;
  }
  /** vale: falso quando chi l'ha annunciato è caduto o stordito. Il colpo non arriva più, e il segnale si spegne subito */
  pericolo(id: number, f: FormaPericolo, x: number, z: number, dir: number, durata: number, vale?: () => boolean) {
    const p = this.pericoli.find((q) => q.libero) ?? this.pericoli.reduce((a, b) => (b.da + b.durata < a.da + a.durata ? b : a)), v = p.mesh.material.uniforms.forma.value as THREE.Vector4;
    if (f.tipo === 'cerchio') v.set(0, f.raggio, 0, 0); else if (f.tipo === 'anello') v.set(1, f.raggio, f.interno, 0); else if (f.tipo === 'cono') v.set(2, f.raggio, f.angolo, 0); else v.set(3, f.lunghezza, f.larghezza, 0);
    if (f.tipo === 'linea') this.adagia(p.mesh, x, z, dir, -f.larghezza / 2 - ORLO, f.larghezza / 2 + ORLO, -ORLO, f.lunghezza + ORLO, 1, true); else this.adagia(p.mesh, x, z, dir, -f.raggio - ORLO, f.raggio + ORLO, -f.raggio - ORLO, f.raggio + ORLO, 1, true);
    { const s = (this.sole ??= this.scena.getObjectByProperty('isDirectionalLight', true) as THREE.DirectionalLight | undefined), lx = s ? s.position.x - s.target.position.x : 0.6, lz = s ? s.position.z - s.target.position.z : 0.8, l = Math.hypot(lx, lz) || 1, c = Math.cos(dir), n = Math.sin(dir); (p.mesh.material.uniforms.luce.value as THREE.Vector2).set((lx * c - lz * n) / l, (lx * n + lz * c) / l); } // da che parte viene il sole, visto dalla zona
    const tardi = Math.max(0, durata - MOSTRA); p.id = id; p.nuovo = true; p.x = x; p.z = z; p.r = f.tipo === 'linea' ? 0 : f.raggio; p.da = this.tempo.value + tardi; p.durata = durata - tardi; p.vale = vale; p.spento = 0; p.libero = false; p.mesh.visible = false; p.mesh.material.uniforms.resta.value = 1; p.mesh.material.uniforms.dopo.value = 0;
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
  /** tra: secondi prima che tocchi terra; il fascio cresce solo allora */ bottino(id: number, x: number, z: number, r: Rarita, tra = 0) {
    let m = this.matFascio.get(r); const [a, b, c, alto] = RARITA[r];
    if (!m) { m = new THREE.ShaderMaterial({ ...FUSIONE, side: THREE.DoubleSide, uniforms: { tempo: this.tempo, colore: { value: new THREE.Color(a, b, c) } }, vertexShader: 'varying vec2 vUv; varying float vPiatto; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vPiatto=abs(dot(normalize((normalMatrix*normal).xz),normalize(mv.xz))); gl_Position=projectionMatrix*mv; }', fragmentShader: `varying vec2 vUv; varying float vPiatto; uniform float tempo; uniform vec3 colore; void main(){ float a=pow(1.-vUv.y,1.6)*(.62+.2*sin(tempo*3.+vUv.y*9.))*smoothstep(.05,1.,vPiatto)*smoothstep(0.,.03,vUv.y); gl_FragColor=vec4(colore,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      ${copre(0.6)} }` }); this.matFascio.set(r, m); }
    const f = new THREE.Mesh(this.geoFascio, m); f.position.set(x, this.altezza(x, z), z); f.scale.set(1 + alto * 0.15, alto, 1 + alto * 0.15); f.renderOrder = 9; if (tra > 0) { f.userData.alto = f.scale.y; f.scale.y = 0.001; this.cresce.push({ f, da: this.tempo.value + tra }); } this.scena.add(f); this.fasci.set(id, f);
  }
  via(id: number) { const f = this.fasci.get(id); if (f) { this.scena.remove(f); this.fasci.delete(id); } }
  private cresce: { f: THREE.Mesh; da: number }[] = [];
  /** dove più zone si sovrappongono si riempie solo quella che colpisce per prima; delle altre resta il filo del bordo. Così l'occhio sa da quale scappare adesso */
  private spartisci(dt: number) { const v = this.pericoli.filter((p) => !p.libero && p.mesh.visible && p.da + p.durata > this.tempo.value).sort((a, b) => a.da + a.durata - b.da - b.durata); v.forEach((p, i) => { const sotto = p.r > 0 && v.slice(0, i).some((q) => q.r > 0 && q.pieno && Math.hypot(p.x - q.x, p.z - q.z) < (p.r + q.r) * 0.75), u = p.mesh.material.uniforms.pieno1; p.pieno = sotto ? 0 : 1; u.value = p.nuovo ? p.pieno : u.value + Math.sign(p.pieno - u.value) * Math.min(Math.abs(p.pieno - u.value), dt / 0.15); p.nuovo = false; }); }
  aggiorna(t: number) { const dt = Math.max(0, t - this.tempo.value); this.tempo.value = t; if (this.cresce.length) this.cresce = this.cresce.filter(({ f, da }) => { const k = Math.min(1, Math.max(0.0001, (t - da) / 0.35)); f.scale.y = f.userData.alto * k * (2 - k); return k < 1; }); if (this.meta?.visible) { const p = (t - this.metaDa) / 0.6; this.meta.material.uniforms.p.value = Math.min(1, Math.max(0, p)); if (p >= 1) this.meta.visible = false; } for (const p of this.pericoli) { if (p.libero) continue; const e = (t - p.da) / p.durata; if (!p.spento && e < 1 && p.vale && !p.vale()) p.spento = t; const resta = p.spento ? 1 - (t - p.spento) / SPEGNE : 1; p.mesh.visible = e >= 0; p.mesh.material.uniforms.p.value = Math.min(1, Math.max(0, e)); p.mesh.material.uniforms.resta.value = Math.max(0, resta); const passato = t - p.da - p.durata, quanto = this.leggero || p.r > 6 ? RESTA * 0.45 : RESTA; /* le zone grandi e i telefoni lenti: meno */ p.mesh.material.uniforms.dopo.value = Math.max(0, Math.min(1, passato / quanto)); p.mesh.renderOrder = passato > 0 ? 19 : 20; /* i segni freddi sotto agli avvisi nuovi */ if (passato > quanto || resta <= 0 || (p.spento && e < 0)) { p.libero = true; p.mesh.visible = false; } } this.spartisci(dt); }
}
