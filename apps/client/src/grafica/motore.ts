// Unico posto che conosce il renderer. Fuori da qui nessuno sa come si disegna (docs/20.3).
import * as THREE from 'three';
import { LIVELLI, type Livello, type Qualita } from './qualita.ts';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

/** Bagliore leggero: scende in 4 passi e risale. Costa poco perché lavora su immagini piccole. */
const FRAG_GIU = `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float soglia;
vec4 q(vec2 d){ vec3 c=max(texture2D(t,vUv+px*d).rgb,0.); float w=soglia>0.?1./(1.+max(c.r,max(c.g,c.b))):1.; return vec4(c*w,w); } // un pixel solo che brilla pesa poco: niente globi bianchi dal nulla
void main(){ vec4 s=q(vec2(-1.,-1.))+q(vec2(1.,-1.))+q(vec2(-1.,1.))+q(vec2(1.,1.)); vec3 c=min(s.rgb/s.w,vec3(8.));
 if(soglia>0.){ float l=max(c.r,max(c.g,c.b)); c*=max(0.,l-soglia)/max(l,1e-4); } gl_FragColor=vec4(c,1.); }`;
const FRAG_SU = `varying vec2 vUv; uniform sampler2D t; uniform sampler2D base; uniform vec2 px;
void main(){ vec3 c=texture2D(t,vUv).rgb*4.; for(int i=0;i<4;i++){ float a=float(i)*1.5708; vec2 d=vec2(cos(a),sin(a))*px; c+=texture2D(t,vUv+d).rgb*2.+texture2D(t,vUv+d.yx*vec2(1.,-1.)+d).rgb; }
 gl_FragColor=vec4(c/16.+texture2D(base,vUv).rgb,1.); }`;
const FRAG_FINE = `varying vec2 vUv; uniform sampler2D t; uniform sampler2D b; uniform float forza; uniform float esposizione; uniform float vignetta; uniform vec2 px; uniform float nitido;
vec3 aces(vec3 x){ const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
 x=A*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(B*x,0.,1.); }
void main(){ vec3 c=texture2D(t,vUv).rgb;
 if(nitido>0.){ vec3 m=(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb)*.25; c=max(vec3(0.),c+clamp((c-m)*nitido,-.12,.12)); }
 c+=texture2D(b,vUv).rgb*forza; c=aces(c*esposizione/.6);
 float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.08); c+=vec3(.006,.002,-.006)*(1.-l)*l*4.;
 vec2 q=vUv-.5; c*=1.-vignetta*smoothstep(.25,.95,dot(q,q)*2.2);
 c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }`;

export class Motore {
  readonly renderer: THREE.WebGLRenderer;
  readonly scena = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1600);
  livello: Livello;
  scala = 1;
  esposizione = 1;
  private bersaglio: THREE.WebGLRenderTarget | null = null;
  private giu: THREE.WebGLRenderTarget[] = [];
  private su: THREE.WebGLRenderTarget[] = [];
  private quadro = new THREE.Mesh(new THREE.BufferGeometry());
  private camQ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mGiu: THREE.ShaderMaterial; private mSu: THREE.ShaderMaterial; private mFine: THREE.ShaderMaterial;
  private tempi: number[] = []; private pazienza = 1; private attesa = 0; private salita = false;
  /** false negli scatti: la risoluzione non deve cambiare da sola */
  adattiva = true;

  constructor(readonly tela: HTMLCanvasElement, readonly qualita: Qualita) {
    this.livello = LIVELLI[qualita];
    this.renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: !this.livello.bagliore, powerPreference: 'high-performance', stencil: false });
    const r = this.renderer;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false; r.debug.checkShaderErrors = import.meta.env.DEV; // il controllo ferma tutto finché la scheda non ha finito: serve solo a noi
    this.scena.matrixAutoUpdate = false; // la scena non si sposta: se si dichiara mossa, tutto quello che contiene si ricalcola
    // Senza catena finale i colori li chiude il renderer
    r.toneMapping = this.livello.bagliore ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    // un triangolo solo al posto di un quadrato: meno pixel disegnati due volte
    const g = this.quadro.geometry;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quadro.frustumCulled = false;
    const m = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    this.mGiu = m(FRAG_GIU, { t: { value: null }, px: { value: new THREE.Vector2() }, soglia: { value: 0 } });
    this.mSu = m(FRAG_SU, { t: { value: null }, base: { value: null }, px: { value: new THREE.Vector2() } });
    this.mFine = m(FRAG_FINE, { t: { value: null }, b: { value: null }, forza: { value: 0.55 }, esposizione: { value: 1 }, vignetta: { value: 0.22 }, px: { value: new THREE.Vector2() }, nitido: { value: 0.35 } });
    this.misura();
    addEventListener('resize', () => this.misura());
  }

  misura() {
    const w = this.tela.clientWidth || innerWidth, h = this.tela.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.livello.pixelMax) * this.scala);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (!this.livello.bagliore) return;
    const d = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    for (const b of [this.bersaglio, ...this.giu, ...this.su]) b?.dispose();
    const o = { type: THREE.HalfFloatType, depthBuffer: false } as const;
    this.bersaglio = new THREE.WebGLRenderTarget(d.x, d.y, { type: THREE.HalfFloatType, samples: this.livello.campioni });
    this.giu = []; this.su = [];
    for (let i = 0, x = d.x >> 1, y = d.y >> 1; i < 5; i++, x >>= 1, y >>= 1) {
      this.giu.push(new THREE.WebGLRenderTarget(Math.max(2, x), Math.max(2, y), o));
      if (i < 4) this.su.push(new THREE.WebGLRenderTarget(Math.max(2, x), Math.max(2, y), o));
    }
  }

  private spedite = new WeakSet<THREE.Texture>();
  /** Programmi e texture di un oggetto pronti prima di disegnarlo, senza fermare il gioco. Il programma dipende da dove si disegna: si prepara per il quadro giusto, non per lo schermo. */
  async prepara(cosa: THREE.Object3D = this.scena, /** solo per una scena diversa dal mondo: la scelta dei personaggi */ scena = this.scena, camera = this.camera) {
    const r = this.renderer, prima = r.getRenderTarget(); r.setRenderTarget(this.bersaglio); const pronto = r.compileAsync(cosa, camera, scena); r.setRenderTarget(prima); await pronto; if (cosa === this.scena) return;
    const nuove = new Set<THREE.Texture>(); cosa.traverse((o) => { const m = (o as THREE.Mesh).material as (THREE.MeshStandardMaterial & { /** trame lette da un materiale nostro (gioco/fusa.ts) */ immagini?: THREE.Texture[] }) | undefined; for (const t of [m?.map, m?.normalMap, m?.roughnessMap, m?.metalnessMap, m?.aoMap, m?.emissiveMap, ...(m?.immagini ?? [])]) if (t && !this.spedite.has(t)) nuove.add(t); });
    for (const t of nuove) { this.spedite.add(t); r.initTexture(t); await new Promise((f) => setTimeout(f, 8)); } // una alla volta: ognuna nel suo fotogramma
  }

  private passo(mat: THREE.ShaderMaterial, dove: THREE.WebGLRenderTarget | null) {
    this.quadro.material = mat; this.renderer.setRenderTarget(dove); this.renderer.render(this.quadro, this.camQ);
  }

  disegna(scena = this.scena, camera = this.camera) {
    const r = this.renderer; r.info.reset();
    if (!this.bersaglio) { r.toneMappingExposure = this.esposizione; r.setRenderTarget(null); r.render(scena, camera); return; }
    r.setRenderTarget(this.bersaglio); r.render(scena, camera);
    r.shadowMap.autoUpdate = false;
    let da = this.bersaglio;
    this.giu.forEach((g, i) => {
      const u = this.mGiu.uniforms; u.t.value = da.texture; u.px.value.set(0.5 / g.width, 0.5 / g.height); u.soglia.value = i ? 0 : 1.05; this.passo(this.mGiu, g); da = g;
    });
    for (let i = 3; i >= 0; i--) {
      const u = this.mSu.uniforms; u.t.value = da.texture; u.base.value = this.giu[i].texture; u.px.value.set(1 / da.width, 1 / da.height); this.passo(this.mSu, this.su[i]); da = this.su[i];
    }
    const u = this.mFine.uniforms; u.t.value = this.bersaglio.texture; u.b.value = da.texture; u.esposizione.value = this.esposizione; u.px.value.set(1 / this.bersaglio.width, 1 / this.bersaglio.height);
    this.passo(this.mFine, null);
    r.shadowMap.autoUpdate = true;
  }

  /** Risoluzione dinamica (docs/20.19): ogni mezzo secondo guarda la media e si aggiusta. */
  bilancia(ms: number, obiettivo = 16.7) {
    if (!this.adattiva) return;
    this.tempi.push(ms); if (this.tempi.length < 30) return;
    this.tempi.sort((a, b) => a - b); const mediana = this.tempi[15]; this.tempi.length = 0;
    // ogni cambio rifà tutte le immagini di lavoro e si sente: se dopo una salita si è dovuti scendere, la prossima salita aspetta il doppio (fino a mezzo minuto)
    const prima = this.scala; this.attesa--;
    if (mediana > obiettivo * 1.12) { this.scala = Math.max(this.livello.scalaMin, this.scala - 0.08); if (this.salita) this.pazienza = Math.min(64, this.pazienza * 2); this.salita = false; this.attesa = this.pazienza; }
    else if (mediana < obiettivo * 1.03 && this.scala < 1 && this.attesa <= 0) { this.scala = Math.min(1, this.scala + 0.04); this.salita = true; this.attesa = 1; }
    if (Math.abs(prima - this.scala) > 0.001) this.misura();
  }
}
