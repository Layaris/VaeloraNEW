// Scia della lama: un nastro solo, filo acceso e corpo trasparente (lezione CO1).
import * as THREE from 'three';
import { copre, FUSIONE } from './fusione.ts';
import { Lampo } from './lampo.ts';
import { GLSL_VESTE, tingi, uniformiVeste, VESTI, vestiUniformi } from './grado.ts';
const N = 72, STORIA = 60, /** secondi per spegnersi a taglio finito: poco, o resta un filo lontano dalla lama già passata oltre */ SPEGNE = 0.055;
const cat = (a: number, b: number, c: number, d: number, t: number) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
/** larghezza massima del nastro, parte della sua lunghezza */
const LARGO = 0.34;
/** due armi corte: un arco largo e trasparente per lama, lungo quanto l'avambraccio più la lama (docs/39). `BRACCIO` = metri dietro l'elsa da cui parte il nastro; a taglio finito resta un attimo, nella posa ferma */
const SOTTILE = 1.6, OLTRE = 1.1, AMPIA = 3, BRACCIO = 0.5, RESTA = 0.17, DURA = 0.27, /** strada della punta, parte di quella di una sciabola, dopo cui il nastro è acceso */ PRESTO = 0.8;
/** colore dei colpi normali con due lame: verde acqua chiaro, coda blu notte (docs/37) */
const ACQUA = new THREE.Color(0.5, 1.5, 1.28), NOTTE = new THREE.Color(0.03, 0.30, 0.42);
/** profilo del nastro: 0 = testa sulla lama, 1 = coda. Zero ai due capi in ogni istante, il più largo nel mezzo */
const falce = (q: number) => { return Math.max(0, Math.sin(Math.PI * q ** 0.9)) ** 1.8; };
/** colpi normali con un'arma sola: il nastro nasce a punta dalla PUNTA della lama, si allarga poco dietro di lei e finisce a punta sulla sua strada. Largo già in testa finiva tagliato contro la lama, e pareva partire da mezzo ferro (31/12, revisore) */
const punge = (q: number) => { const s = Math.min(1, q / 0.3), g = Math.min(1, Math.max(0, (q - 0.3) / 0.7)); /* in fondo q supera 1 di un soffio per l'arrotondamento: senza il tetto la coda diventava «non un numero» */ return s * (2 - s) * (1 - g) ** 1.4; };
/** il punto da cui parte il nastro di una lama corta: più indietro dell'elsa, verso il gomito */
const gomito = (punta: THREE.Vector3, base: THREE.Vector3, su: THREE.Vector3) => su.copy(base).sub(punta).normalize().multiplyScalar(BRACCIO).add(base);
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
export class Scia {
  readonly mesh: THREE.Mesh; private punti: { a: THREE.Vector3; b: THREE.Vector3; t: number }[] = []; private pos: THREE.BufferAttribute; private eta: THREE.BufferAttribute;
  attiva = false; /** 1 in sella: la falce è più larga e resta un attimo di più, si legge anche al galoppo (docs/37) */ sella = 0; /** due lame in un giro intero: sotto 1 sono due nastri e non un ventaglio. Vale per una mossa sola */ stretta = 1; private ampia = { value: 0 }; private prima = false; private fine = -9; /** quanto si vede adesso, 0..1: dopo il taglio si spegne in un decimo restando sulla lama */ viva = 0; /** il taglio è finito ma la mossa no */ private chiusa = false; /** 0 = lama lenta, niente luce; 1 = taglio pieno */ private svelta = 0; durata = 0.24; /** quanto la luce esce oltre la punta */ lunga = 1.12; readonly forza = { value: 1 }; readonly coda = { value: new THREE.Color(1.0, 0.2, 0.02) }; readonly colore = { value: new THREE.Color(1.55, 0.7, 0.11) }; private fuoco = { value: 0 }; private tempo = { value: 0 }; private veste = uniformiVeste(); private uLunga = { value: 1.12 }; private uViva = { value: 1 }; private acciaio = { value: 0 }; private sola = { value: 0 }; /** il pugno: quello che passa davanti a lui verso chi guarda si fa sottile, così non copre gambe e piedi */ private davanti = { value: 1 }; /** 1 = due lame corte: il nastro è pieno anche nel mezzo */ private pieno = { value: 0 }; private perno = { value: new THREE.Vector3() }; /** testa, mezzo, coda sul filo, e il mezzo dal lato dell'elsa */ private capi = { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }; private filo: THREE.BufferAttribute;
  constructor(scena: THREE.Object3D) {
    const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute; this.eta = new THREE.BufferAttribute(new Float32Array(N * 4), 2).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute;
    const idx: number[] = []; for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', this.pos); g.setAttribute('uv', this.eta); this.filo = new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute; g.setAttribute('filo', this.filo); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { colore: this.colore, coda: this.coda, forza: this.forza, fuoco: this.fuoco, tempo: this.tempo, lunga: this.uLunga, viva: this.uViva, pieno: this.pieno, perno: this.perno, davanti: this.davanti, capi: this.capi, ampia: this.ampia, acciaio: this.acciaio, sola: this.sola, ...this.veste }, ...FUSIONE, side: THREE.DoubleSide,
      // visto di scorcio l'arco si accorcia ma la larghezza no, e la falce tornava un ventaglio: la larghezza segue la lunghezza che si vede sullo schermo
      // vista di spalle la lama copriva il primo pezzo del nastro, che pareva nascere da un quarto del ferro: la testa passa davanti alla lama e si vede partire dalla punta (31/12)
      // un taglio piatto all'altezza degli occhi sarebbe una riga: il lato dell'elsa si alza un poco e la falce resta larga da ogni parte
      vertexShader: 'attribute vec3 filo; uniform float ampia; uniform float sola; uniform vec3 capi[4]; varying vec2 vUv; varying vec3 vP; vec2 s(vec3 p){ vec4 v=viewMatrix*vec4(p,1.); return v.xy/max(.2,-v.z); } void main(){ vUv=uv; vec2 m=s(capi[1]); float k=min(1.,(.3+.12*ampia)*(distance(s(capi[0]),m)+distance(m,s(capi[2])))/max(1e-4,distance(m,s(capi[3])))); vP=mix(filo,position,k); vec3 n=cross(capi[0]-capi[1],capi[2]-capi[1]); float l=length(n); if(l>1e-4){ n*=sign(n.y)/l; vP+=n*distance(vP,filo)*.55*smoothstep(.45,.75,n.y)*(1.-smoothstep(.10,.50,abs(dot(n,normalize(cameraPosition-capi[1]))))); } vec4 q=viewMatrix*vec4(vP,1.); gl_Position=projectionMatrix*q; vec4 h=projectionMatrix*vec4(q.xy,q.z+.4*sola*smoothstep(.4,.0,uv.x),1.); gl_Position.z=h.z/h.w*gl_Position.w; }',
      fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform vec3 colore; uniform float fuoco; uniform float tempo; uniform float forza; uniform float lunga; uniform float viva; uniform float pieno; uniform vec3 coda; uniform vec3 perno; uniform float davanti; uniform float acciaio; uniform float sola; /* un'arma sola: il velo tocca la strada della punta */
       ${GLSL_VESTE}       float h(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
       void main(){ float e=vUv.x, y=vUv.y; float filo=smoothstep(.80,.93,y)*smoothstep(1.,.955,y); // e: 0 = lama, 1 = coda. y: 0 = elsa, 1 = punta
        float fili=smoothstep(.42,.86,n(vec2(e*2.2-tempo*3.,y*30.))*.65+n(vec2(e*5.-tempo*6.,y*62.))*.35); float r=n(vec2(e*7.-tempo*5.,y*5.)); float sfuma=pow(1.-e,1.35), strappo=smoothstep(0.,.28,1.-e-(1.-y)*.45-r*.22);
        filo=mix(filo,smoothstep(.62,.90,y)*smoothstep(1.,.965,y)*1.25,fuoco); float velo=pow(y,1.15)*mix(.40,.22,fuoco)+pieno*(1.-fuoco)*mix(.62,.68,step(.75,pieno))*smoothstep(.0,.42,y)*(1.-.75*e), testa=smoothstep(.16,.0,e)*pow(y,.8)*.55; float a=(filo*1.2+velo*(.35+.9*r)+fili*pow(y,1.1)*.8+testa)*sfuma*strappo*forza;
        vec3 c=mix(coda,colore,clamp(filo+testa*1.4+fili*.45-e*.55+pieno*.42*smoothstep(.1,.7,y),0.,1.)); a+=fuoco*smoothstep(.35,.8,r+y*.45-e*.6)*(1.-e)*.8; c=mix(c,colore*vec3(1.,.42,.16),fuoco*(1.-r)*.8); float lembo=smoothstep(.02,.34,y-.30*r)*smoothstep(1.02,.90,y+.10*n(vec2(e*13.-tempo*5.,3.))); { float lin=n(vec2(e*5.5-tempo*6.,y*9.-e*3.))*.6+n(vec2(e*13.-tempo*11.,y*20.))*.4; float buchi=smoothstep(.22+.50*e,.50+.42*e,lin+.16*filo); a*=mix(1.,lembo*mix(buchi,1.,smoothstep(.10,.0,e)*.5),fuoco); } c=mix(c,vec3(.085,.055,.24),smoothstep(.30,.92,e)*.82*(1.-filo*.7)); { float d=distance(cameraPosition,perno)-distance(cameraPosition,vP); a*=mix(1.,.10+.50*filo,smoothstep(.35,1.35,d)*davanti); } a*=viva*mix(.34+.66*smoothstep(.05,.32,abs(dot(normalize(cross(dFdx(vP),dFdy(vP))+vec3(1e-9)),normalize(cameraPosition-vP)))),1.,.45*pieno); /* di taglio diventa un filo, non una riga piena */ c=veste(c,min(a,1.)*(.35+.65*filo+.2*testa),e*7.+y*9.-tempo*6.); if(acciaio>.5){ /* la lama che passa, come la vede l'occhio: un velo grigio dietro la punta, un filo di luce davanti. Nessun colore, nessun filamento */ float coda=1.-e; float strisce=.72+.28*n(vec2(y*46.,3.)); a=mix(smoothstep(.0,.75,y)*smoothstep(1.,.70,y),smoothstep(.0,.92,y)*smoothstep(1.,.93,y),sola)*1.25*coda*coda*(.18+.12*coda)*strisce*viva*min(forza,1.2); /* il bordo svanisce: una riga chiara attorno sembrava una bolla di vetro */ c=mix(vec3(.50,.54,.60),vec3(1.08,1.10,1.14),smoothstep(.70,.92,y)*coda*coda*.6); } gl_FragColor=vec4(c,min(a,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
       ${copre(.85)} }` }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 11; scena.add(this.mesh);
  }
  /** colore e forza per la prossima mossa */
  tinta(colore: THREE.Color, coda: THREE.Color, forza = 1, durata = 0.24, lunga = 1.12, grado = 0) { this.stretta = 1; this.acciaio.value = 0; tingi(grado, colore, coda, this.colore.value, this.coda.value); vestiUniformi(this.veste, grado); this.forza.value = forza * (0.85 + 0.15 * VESTI[grado].forza); this.durata = durata; this.lunga = this.uLunga.value = lunga + grado * 0.05; }
  /** colpi normali: solo il ferro che corre, senza colore (Daniele, 27/12: "sembra una roba da fumetto") */
  /** `tonda`: una lama lunga che gira attorno al corpo. La scia resta mezzo decimo in più e si liscia una volta sola: sei punti lisciati tre volte diventavano la corda dell'arco, un bastone dritto (30/12, revisore) */ private tonda = false;
  ferro(forte: boolean, quanto = 1, tonda = false) { this.tonda = tonda; this.stretta = 1; this.acciaio.value = 1; this.forza.value = (forte ? 1.2 : 1) * quanto; this.durata = (forte ? 0.1 : 0.08) * (0.5 + 0.5 * quanto) * (tonda ? 1.5 : 1); this.lunga = this.uLunga.value = 1; }
  /** distanza in metri fra la testa del nastro e la lama: la prova automatica pretende che non si stacchi mai */
  distacco(punta: THREE.Vector3) { return this.mesh.visible ? this.punti[0].b.distanceTo(A.copy(punta).sub(this.punti[0].a).multiplyScalar(this.uLunga.value).add(this.punti[0].a)) : 0; }
  spegni() { if (this.lampo) this.lampo.mesh.visible = false; this.attiva = this.prima = this.chiusa = false; this.viva = 0; this.punti.length = 0; this.mesh.visible = false; }
  private fatta = new Float32Array(STORIA + 1);
  brucia(si: boolean) { this.fuoco.value = si ? 1 : 0; }
  private lisci = Array.from({ length: STORIA + 1 }, () => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), t: 0 }));
  /** passate leggere: gli spigoli tra una posa e l'altra diventano una curva, testa e coda restano al loro posto */
  private liscia() {
    const n = this.punti.length, L = this.lisci; for (let i = 0; i < n; i++) { L[i].a.copy(this.punti[i].a); L[i].b.copy(this.punti[i].b); L[i].t = this.punti[i].t; }
    const passate = this.tonda && this.acciaio.value ? 1 : Math.min(9, 3 + (n >> 3)); for (let k = 0; k < passate; k++) for (let i = 1; i < n - 1; i++) for (const q of ['a', 'b'] as const) { const l = q === 'b' ? L[i].b.distanceTo(L[i].a) : 0; L[i][q].multiplyScalar(0.5).addScaledVector(L[i - 1][q], 0.25).addScaledVector(L[i + 1][q], 0.25); if (l) L[i].b.sub(L[i].a).normalize().multiplyScalar(l).add(L[i].a); }
    return L.slice(0, n);
  }
  /** due armi corte: la seconda lama ha la sua scia, uguale di colore; tutte e due corte e sottili */
  coppia: { punta: THREE.Object3D; base: THREE.Object3D; taglia: (k: 'l' | 'r') => boolean } | null = null; private gemella: Scia | null = null; private pa = new THREE.Vector3(); private pb = new THREE.Vector3(); private fine2 = 1; private presto = 1; private spegne = SPEGNE; private pc = new THREE.Vector3();
  aggiorna(t: number, punta: THREE.Vector3, base: THREE.Vector3) {
    const L = this.coppia, g = this.gemella ??= L ? new Scia(this.mesh.parent!) : null; this.ampia.value = this.sella; if (!L) { const l = this.lunga; this.fine2 = this.presto = this.davanti.value = 1; this.spegne = SPEGNE; this.pieno.value = 0.35 * this.sella; this.lunga = this.uLunga.value = l + 0.22 * this.sella; if (g?.mesh.visible) g.spegni(); this.passo(t, punta, base); this.lunga = l; return; }
    const si = this.attiva, durata = this.durata, lunga = this.lunga; this.fine2 = g!.fine2 = SOTTILE * this.stretta; this.presto = g!.presto = PRESTO; this.spegne = g!.spegne = RESTA; this.pieno.value = g!.pieno.value = 0.3; /* piena sembrava un pezzo di vetro: ora è un velo di fili */ this.ampia.value = g!.ampia.value = AMPIA + this.sella; this.durata = g!.durata = Math.min(durata, DURA); this.lunga = this.uLunga.value = g!.lunga = g!.uLunga.value = Math.max(lunga, OLTRE); this.davanti.value = g!.davanti.value = 0.85; /* quello che passa davanti al corpo si fa velo: il Ninja si vede sempre */ g!.acciaio.value = this.acciaio.value; if (!this.fuoco.value) { this.colore.value.copy(ACQUA); this.coda.value.copy(NOTTE); }
    this.attiva = si && L.taglia('r'); this.passo(t, punta, gomito(punta, base, this.pc)); this.attiva = si; this.brilla(t, base, punta); this.durata = durata; this.lunga = lunga;
    for (const k of ['forza', 'fuoco'] as const) g![k].value = this[k].value; g!.colore.value.copy(this.colore.value); g!.coda.value.copy(this.coda.value); for (const k of Object.keys(this.veste) as (keyof typeof this.veste)[]) (g!.veste[k] as { value: unknown }).value = this.veste[k].value;
    g!.attiva = si && L.taglia('l'); L.punta.getWorldPosition(this.pa); L.base.getWorldPosition(this.pb); g!.passo(t, this.pa, gomito(this.pa, this.pb, this.pc)); g!.brilla(t, this.pb, this.pa);
  }
  private lampo: Lampo | null = null; private acceso = false;
  /** una volta per taglio, appena la lama è veloce: il lampo le corre sul filo */
  private brilla(t: number, base: THREE.Vector3, punta: THREE.Vector3) { const si = this.acciaio.value > 0 && this.attiva && this.uViva.value > 0.12; if (si && !this.acceso) (this.lampo ??= new Lampo(this.mesh.parent!)).accendi(t); if (!this.attiva || this.uViva.value <= 0) this.acceso = false; else if (si) this.acceso = true; this.lampo?.passo(t, base, punta); }
  /** La lama frena e scivola di lato: con un punto nuovo a ogni fotogramma il nastro faceva un gomito lungo il ferro e pareva partire da mezza lama. Invece si sposta con la punta, tutto insieme e sempre meno verso la coda: resta una curva sola (31/12) */
  private frena = false; private accosta(t: number, punta: THREE.Vector3, base: THREE.Vector3) {
    const u = this.punti; let tutta = 0; for (let i = 1; i < u.length; i++) tutta += u[i].b.distanceTo(u[i - 1].b); A.copy(punta).sub(base).multiplyScalar(this.lunga).add(base).sub(u[0].b); B.copy(base).sub(u[0].a); const prima = this.gia, eran = u.length; let s = 0;
    for (let i = 0; i < eran; i++) { prima[i] = s; if (i + 1 < eran) s += u[i + 1].b.distanceTo(u[i].b); } for (let i = 0; i < eran; i++) { const k = Math.max(0, 1 - prima[i] / (0.7 * tutta || 1)) ** 2; u[i].b.addScaledVector(A, k); u[i].a.addScaledVector(B, k); } u[0].t = t;
  }
  /** l'ultimo pezzo prima della lama è una curva sola che arriva sulla punta. Quando il taglio finisce in basso la punta scivola di lato lungo il ferro: il nastro la seguiva con un gomito schiacciato contro la lama e, di spalle, pareva nascere da un quarto del ferro (31/12) */
  private raddrizza(P: { a: THREE.Vector3; b: THREE.Vector3 }[], fatta: Float32Array, strada: number) {
    const u = P.length - 1, fin = Math.min(0.45 * strada, 1.5); let m = 1; while (m < u - 1 && fatta[m] < fin) m++; if (m < 2 || m >= u) return; const M = P[m].b, lungo = P[0].b.distanceTo(M); A.copy(P[m - 1].b).sub(P[m + 1].b).normalize().multiplyScalar(lungo); B.copy(P[0].b).sub(M).sub(A); const tutto = fatta[m];
    for (let i = 1; i < m; i++) { const v = 1 - fatta[i] / tutto; C.copy(M).addScaledVector(A, v).addScaledVector(B, v * v).sub(P[i].b); P[i].b.add(C); P[i].a.add(C); }
  }
  private gia = new Float32Array(STORIA + 1);
  private passo(t: number, punta: THREE.Vector3, base: THREE.Vector3) {
    this.tempo.value = t; this.perno.value.copy(base);
    if (this.attiva && !this.prima) this.punti.length = 0; if (this.prima && !this.attiva) this.fine = t; if (this.attiva !== this.prima) { this.chiusa = false; if (this.attiva) this.frena = false; if (this.attiva) this.svelta = 0; } this.prima = this.attiva; // un taglio nuovo non si attacca al precedente
    // la lama inverte il verso. All'inizio è la rincorsa: il taglio vero comincia qui. Dopo un taglio lungo è finita: il nastro si spegne dov'è, senza gomito
    if (this.attiva && this.punti.length > 1) { const u = this.punti; A.copy(punta).sub(base).multiplyScalar(this.lunga).add(base).sub(u[0].b); B.copy(u[0].b).sub(u[1].b); const passo = A.length(), tempo = t - u[0].t;
      if (passo > 0.03 && A.dot(B) < 0.15 * passo * B.length()) { let strada = 0; for (let i = 1; i < u.length; i++) strada += u[i].b.distanceTo(u[i - 1].b); if (strada > 1.1) { if (this.acciaio.value && !this.coppia && this.fine2 === 1 && passo < 6 * Math.max(tempo, 1e-3)) this.frena = true; else if (!this.chiusa) { this.chiusa = true; this.fine = t; } } else u.length = 1; }
      if (this.acciaio.value && !this.coppia && this.fine2 === 1 && !this.frena && passo > 1e-3 && passo < 7 * tempo && A.dot(B) < 0.8 * passo * B.length()) { let strada = 0; for (let i = 1; i < u.length; i++) strada += u[i].b.distanceTo(u[i - 1].b); this.frena = strada > 1.1; }
      if (tempo > 1e-4) { const v = Math.min(1, Math.max(0, (passo / tempo - 2.5) / 5)); this.svelta = Math.max(v, this.svelta - tempo * 12); } }
    this.viva = this.attiva && !this.chiusa ? 1 : Math.max(0, 1 - (t - this.fine) / (this.spegne * (1 + this.sella))); if (this.viva <= 0) { this.punti.length = 0; this.chiusa = false; this.svelta = 0; } { let strada = 0; for (let i = 1; i < this.punti.length; i++) strada += this.punti[i].b.distanceTo(this.punti[i - 1].b); this.uViva.value = this.viva ** 3 * this.svelta * Math.min(1, Math.max(0, (strada - 0.35 * this.presto ** 2) / (0.9 * this.presto ** 2))); } // un nastro ancora corto e largo è una bandiera: si accende quando è diventato una falce
    if (this.viva > 0 && !this.chiusa && this.frena && this.punti.length > 2) this.accosta(t, punta, base); else if (this.viva > 0 && !this.chiusa) { const riuso = this.punti.length >= STORIA ? this.punti.pop()! : { a: new THREE.Vector3(), b: new THREE.Vector3(), t: 0 }; riuso.a.copy(base); riuso.b.copy(punta).sub(base).multiplyScalar(this.lunga).add(base); riuso.t = t; this.punti.unshift(riuso); }
    while (this.punti.length && t - this.punti[this.punti.length - 1].t > this.durata) this.punti.pop();
    this.mesh.visible = this.punti.length > 1; if (!this.mesh.visible) return;
    // la lama fa archi larghi tra un fotogramma e l'altro: una curva passa per tutte le posizioni, così il nastro è tondo
    const ferro = this.acciaio.value > 0 && !this.coppia && this.fine2 === 1, P = this.liscia(), u = P.length - 1; let strada = 0; const fatta = this.fatta; fatta[0] = 0; for (let i = 1; i <= u; i++) fatta[i] = strada += P[i].b.distanceTo(P[i - 1].b); if (ferro && strada > 1.1) { this.raddrizza(P, fatta, strada); strada = 0; for (let i = 1; i <= u; i++) fatta[i] = strada += P[i].b.distanceTo(P[i - 1].b); } const pieno = Math.min(this.fine2 > 1 ? 0.97 : 1, Math.min(1, strada * (LARGO + 0.03 * this.sella - 0.16 * Math.exp(-strada / 1.4)) / Math.max(0.2, P[0].a.distanceTo(P[0].b))) * this.fine2) * (1 - 0.42 * this.fuoco.value) * (this.acciaio.value ? 0.5 : 1); // solo acciaio: una striscia lungo il filo, se no a terra è una mezzaluna disegnata (revisore, 30/12). Infuocata: più stretta, ma piena sul bordo che taglia // largo solo quanto è lungo: un arco appena nato è una falce piccola
    this.sola.value = ferro ? 1 : 0;
    for (let i = 0; i < N; i++) {
      const f = (i / (N - 1)) * u, k = Math.min(u - 1, Math.floor(f)), w = f - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(u, k + 2)];
      const e = Math.max(0, Math.min(1, (t - (b.t + (c.t - b.t) * w)) / this.durata));
      A.set(cat(a.a.x, b.a.x, c.a.x, d.a.x, w), cat(a.a.y, b.a.y, c.a.y, d.a.y, w), cat(a.a.z, b.a.z, c.a.z, d.a.z, w)); B.set(cat(a.b.x, b.b.x, c.b.x, d.b.x, w), cat(a.b.y, b.b.y, c.b.y, d.b.y, w), cat(a.b.z, b.b.z, c.b.z, d.b.z, w));
      const lung = b.a.distanceTo(b.b) * (1 - w) + c.a.distanceTo(c.b) * w; B.sub(A).normalize().multiplyScalar(lung).add(A); // la lama non si accorcia mai nel mezzo dell'arco
      const q = strada > 1e-4 ? (fatta[k] + (fatta[k + 1] - fatta[k]) * (u === 1 ? w * (0.5 + w * (1.5 - w)) : w)) / strada : i / (N - 1); C.copy(B).sub(A).multiplyScalar(1 / this.lunga).add(A); B.lerp(C, 1 - Math.min(1, q / 0.2)); A.lerp(B, 1 - (ferro ? Math.max(pieno * punge(q), (0.022 * (1 - q)) / Math.max(0.2, lung)) : pieno * falce(q))); // due punte: nasce sottile dalla punta della lama, si allarga, finisce sottile sulla sua strada
      this.pos.setXYZ(i * 2, A.x, A.y, A.z); this.pos.setXYZ(i * 2 + 1, B.x, B.y, B.z); this.filo.setXYZ(i * 2, B.x, B.y, B.z); this.filo.setXYZ(i * 2 + 1, B.x, B.y, B.z); { const z = this.capi.value; if (!i) z[0].copy(B); if (q <= 0.5) { z[1].copy(B); z[3].copy(A); } z[2].copy(B); }
      const ee = Math.min(1, Math.max(e * 0.72, 1 - (1 - q) / 0.12)); this.eta.setXY(i * 2, ee, 0); this.eta.setXY(i * 2 + 1, ee, 1); // si spegne appena in fondo: la coda si vede finire a punta, non tagliata a metà della larghezza
    }
    this.pos.needsUpdate = this.eta.needsUpdate = this.filo.needsUpdate = true;
  }
}
