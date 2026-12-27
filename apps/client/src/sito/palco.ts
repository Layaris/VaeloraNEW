// Il palco di chi nasce: la figura vera, intera o da vicino, davanti al portale all'alba. Il fondale è una fotografia del nostro borgo presa da un punto preciso; la camera qui sta nello stesso punto,
// quindi piedi, ombra e prospettiva tornano. Lo disegna il disegnatore del gioco (uno solo) finché non si entra.
import * as THREE from 'three';
import type { Fattezze } from '@vaelora/protocol';
import type { Corpi } from '../gioco/corpi.ts';
import type { Motore } from '../grafica/motore.ts';
import { posaPronta } from '../grafica/pigro.ts';
import immagini from './immagini.json';

export interface Nato { classe: string; corpo: 'm' | 'f'; regno: 'solenne' | 'umbrar'; fattezze?: Fattezze }
export interface Palco {
  /** chi si vede, con che arma ('mano' = nessuna); gesto: fa vedere una mossa appena arriva */ mostra(p: Nato, arma: string, gesto?: boolean): Promise<void>; mossa(): void; /** il viso, o tutta la figura */ vicino(si: boolean): void; gira(d: number): void;
  /** la parte dello schermo senza pannelli, in pixel */ quadro(r: { x: number; y: number; w: number; h: number }): void; riposa(si: boolean): void; libera(tieni?: { classe: string; corpo: string }): void;
}
interface Corpo { radice: THREE.Object3D; stato(a: 'fermo', v: number): void; aggiorna(dt: number, d: number): void; mossa(id: string, durata: number, k?: number): void; sa?(id: string): boolean; libera?(): void; impugna?(id?: string): void; indossa?(id?: string): void; suolo?: (x: number, z: number) => number; vicino?: number; ossa?: Map<string, THREE.Bone> }
/** da dove è stata presa la fotografia (tools/sito/foto.mjs), metri e gradi */
export const PRESA = { da: [5.2, 1.25, 5.4], a: [5.6, 1.62, -26], largo: { foto: 'palco', campo: 34, forma: 16 / 9 }, dritto: { foto: 'palco-dritto', campo: 46, forma: 0.5 } } as const;
/** le mosse che si fanno vedere: una per classe, più il primo colpo se non c'è, e quanto durano */ const MOSTRA: Record<string, [string, number][]> = { guerriero: [['ruota_tempesta', 1.5], ['attacco3', 1.1]], ninja: [['lame_gemelle', 1.1], ['attacco3', 0.9]], eclissario: [['lama_vorace', 1.3], ['attacco3', 1]], sciamana: [['alito_fuoco', 1.4], ['attacco2', 1.1]] };
const GRADO = Math.PI / 180, molla = (x: number, v: number, m: number, l: number, dt: number): [number, number] => { const d = x - m, e = Math.exp(-l * dt), q = (v + d * l) * dt; return [m + (d + q) * e, (v - q * l) * e]; };

export async function creaPalco(o: { motore: Motore; corpi: Corpi; manuale?: boolean }): Promise<Palco & { passo(dt: number, disegna?: boolean): void; scena: THREE.Scene; camera: THREE.PerspectiveCamera }> {
  const { motore, corpi } = o, r = motore.renderer, scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80), sobrio = matchMedia('(prefers-reduced-motion: reduce)').matches, finale = motore.livello.bagliore;
  const vecchia = r.shadowMap.autoUpdate; let vivo = true, fermo = false, chi: Corpo | null = null, classe = 'guerriero', giro = 0.32, voglio = 0.32, da = false, area = { x: 0, y: 0, w: innerWidth, h: innerHeight }, t = 0, turno = 0, arrivo = 0, primo = true, gesto = -1;

  // ------------------------------------------------ il fondale: la fotografia passa per la stessa catena di colore del gioco, al contrario, così esce com'è
  const foto: Partial<Record<'largo' | 'dritto', THREE.Texture>> = {}, tipo = () => (innerWidth / innerHeight > 0.8 ? 'largo' : 'dritto') as 'largo' | 'dritto';
  const prendi = async (k: 'largo' | 'dritto') => { if (foto[k]) return; const q = (immagini as Record<string, { file: { via: string; w: number }[]; riserva: string }>)[PRESA[k].foto]!, vuole = Math.max(innerWidth, innerHeight * PRESA[k].forma) * Math.min(2, devicePixelRatio), via = (q.file.find((f) => f.w >= vuole * 0.8) ?? q.file.at(-1)!).via, im = new Image(); im.src = via; try { await im.decode(); } catch { im.src = q.riserva; await im.decode(); } const x = new THREE.Texture(im); x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = 4; x.needsUpdate = true; foto[k] = x; };
  await prendi(tipo());
  const uni = { foto: { value: null as THREE.Texture | null }, fin: { value: new THREE.Vector4(0, 0, 1, 1) }, sfuoca: { value: 0 }, espo: { value: 1 }, t: { value: 0 }, quieto: { value: sobrio ? 0 : 1 } };
  const fondale = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), new THREE.ShaderMaterial({ uniforms: uni, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 q; void main(){ q=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: /* glsl */`varying vec2 q; uniform sampler2D foto; uniform vec4 fin; uniform float sfuoca, espo, t, quieto;
float cas(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float rum(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(cas(i),cas(i+vec2(1.,0.)),f.x),mix(cas(i+vec2(0.,1.)),cas(i+vec2(1.,1.)),f.x),f.y); }
void main(){ vec2 u=fin.xy+q*fin.zw; vec3 c; if(sfuoca<.02) c=texture2D(foto,u).rgb; else { c=vec3(0.); float w=0., g=cas(gl_FragCoord.xy)*6.283; vec2 px=sfuoca*fin.w*vec2(.5625,1.)*.03; for(int i=0;i<18;i++){ float a=float(i)*2.39996+g*.25, k=sqrt((float(i)+.5)/18.); vec3 s=texture2D(foto,u+vec2(cos(a),sin(a))*k*px,sfuoca*2.6).rgb; float p=.6+dot(s,s); c+=s*p; w+=p; } c/=w; } // le lanterne fuori fuoco restano accese
 float b=smoothstep(.28,.44,u.y)*smoothstep(.72,.5,u.y), n=rum(vec2(u.x*3.2-t*.035,u.y*9.+t*.012))*.6+rum(vec2(u.x*7.-t*.06,u.y*17.))*.4; c=mix(c,vec3(.52,.57,.69),smoothstep(.35,.95,n)*b*.30*quieto);
 ${finale ? `vec3 l=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c)); float g2=dot(l,vec3(.2126,.7152,.0722)); l=clamp(mix(vec3(g2),l,.926),0.,.96); // dentro la catena: il contrario della curva del gioco (grafica/motore.ts)
 const mat3 B=mat3(.64304,.05927,.00596,.31119,.93144,.06393,.04578,.00929,.93012); const mat3 A=mat3(1.76474,-.14703,-.03634,-.67578,1.16025,-.16244,-.08896,-.01322,1.19877);
 l=max(B*l,0.); vec3 a=.983729*l-1., d=.4329510*l-.0245786, e=.238081*l+.000090537; l=(-d-sqrt(max(d*d-4.*a*e,0.)))/(2.*a); c=max(A*l,0.)*.6/espo;` : ''} gl_FragColor=vec4(c,1.); }` }));
  fondale.frustumCulled = false; fondale.renderOrder = -100; scena.add(fondale);

  // ------------------------------------------------ le luci: la lanterna a sinistra, la nebbia chiara tutto attorno, un taglio freddo dietro
  const cielo = new THREE.Scene(); cielo.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 c=mix(vec3(.30,.36,.50),vec3(.42,.50,.68),smoothstep(-.05,.9,d.y)); c=mix(vec3(.055,.043,.035),c,smoothstep(-.18,.10,d.y)); float a=max(0.,dot(d,normalize(vec3(-.75,.28,.60)))), b=max(0.,dot(d,normalize(vec3(.70,.35,-.62)))); c+=vec3(5.2,3.0,1.35)*pow(a,26.)+vec3(1.1,1.5,2.3)*pow(b,12.); gl_FragColor=vec4(c,1.); }' })));
  const gen = new THREE.PMREMGenerator(r), ambiente = gen.fromScene(cielo, 0.02); gen.dispose(); scena.environment = ambiente.texture; scena.environmentIntensity = 1.05;
  const luce = (c: number, f: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, f); l.position.set(x, y, z); scena.add(l, l.target); return l; };
  const chiave = luce(0xffd3a6, 2.7, -2.4, 3.1, 3.6), taglio = luce(0xa9c4ff, 4.2, 2.7, 3.0, -3.3), lanterna = luce(0xff9a4a, 2.2, -3.4, 1.8, -2.6); const poste = [chiave, taglio, lanterna].map((l) => l.position.clone());
  chiave.castShadow = true; chiave.shadow.mapSize.set(1536, 1536); Object.assign(chiave.shadow.camera, { left: -1.7, right: 1.7, top: 2.3, bottom: -1.2, near: 0.5, far: 12 }); chiave.shadow.camera.updateProjectionMatrix(); chiave.shadow.bias = -0.0004; chiave.shadow.normalBias = 0.012; chiave.shadow.radius = 3;
  const terra = new THREE.Mesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42, color: 0x05060a, depthWrite: false })); terra.receiveShadow = true; terra.renderOrder = -50; const macchia = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ float r=length(v); gl_FragColor=vec4(.004,.005,.008,.72*pow(max(0.,1.-r),1.7)); }' })); macchia.position.y = 0.004; macchia.renderOrder = -49; const posto = new THREE.Group(); posto.add(terra, macchia); scena.add(posto);

  // ------------------------------------------------ dove si guarda. La fotografia intera è il quadro grande; lo schermo ne mostra una finestra, e la camera pure: così tornano sempre insieme
  /** finestra (x, y dall'alto, altezza), in parti dell'altezza della fotografia */ const fin = { p: [0, 0, 1], v: [0, 0, 0] }; let dove = { x: 0, z: 0 }; const v = new THREE.Vector3();
  const prova = new THREE.PerspectiveCamera(), sulla = (k: 'largo' | 'dritto', x: number, y: number, z: number) => { const q = PRESA[k]; prova.fov = q.campo; prova.aspect = q.forma; prova.position.set(...(q.campo ? PRESA.da : PRESA.da)); prova.lookAt(...PRESA.a); prova.updateProjectionMatrix(); prova.updateMatrixWorld(true); v.set(x, y, z).project(prova); return { x: (v.x + 1) / 2 * q.forma, y: (1 - v.y) / 2 }; };
  const [cx, cy, cz] = PRESA.da, verso = Math.atan2(PRESA.a[0] - cx, -(PRESA.a[2] - cz));
  function meta(): number[] {
    const k = tipo(), q = PRESA[k], W = innerWidth, H = innerHeight, forma = W / H, stretto = area.h < H * 0.8, tan = Math.tan(q.campo / 2 * GRADO), oriz = sulla(k, cx + Math.sin(verso) * 60, cy, cz - Math.cos(verso) * 60).y;
    const alto = 2.2, basso = stretto ? 0.36 : -0.16, su = area.y + Math.min(76, area.h * 0.1), giu = area.y + area.h - (stretto ? 0 : area.h * 0.03), s = (giu - su) / (alto - basso), hp = (su + (alto - cy) * s) / H; // pixel per metro, e dove cade l'orizzonte sullo schermo
    const h = Math.min(1, oriz / hp, (1 - oriz) / Math.max(0.05, 1 - hp), q.forma / forma), d = H / (h * 2 * tan * s), y0 = oriz - hp * h, w = h * forma;
    // la finestra sta dentro la fotografia: la figura si sposta di lato finché cade in mezzo alla parte libera
    const mezzo = (area.x + area.w / 2) / W, x0 = Math.min(q.forma - w, Math.max(0, q.forma / 2 - mezzo * w)), xf = x0 + mezzo * w, lato = (xf - q.forma / 2) * 2 * tan * d; dove = { x: cx + Math.sin(verso) * d + Math.cos(verso) * lato, z: cz - Math.cos(verso) * d + Math.sin(verso) * lato };
    if (!da) return [x0, y0, h];
    const occhi = (chi?.ossa?.get('head') ? v.setFromMatrixPosition(chi.ossa.get('head')!.matrixWorld).y : 1.6) + 0.04, viso = sulla(k, dove.x, occhi, dove.z), vuole = area.h / 0.66, hv = H / (vuole * 2 * tan * d), wv = hv * forma; return [Math.min(q.forma - wv, Math.max(0, viso.x - mezzo * wv)), Math.min(1 - hv, Math.max(0, viso.y - (area.y + area.h * 0.47) / H * hv)), hv];
  }
  function inquadra(dt: number) {
    const k = tipo(); if (!foto[k]) { void prendi(k); return; } const m = meta(), l = primo || sobrio ? 1e5 : 4.2; primo = false; for (let i = 0; i < 3; i++) if (l > 1e4) { fin.p[i] = m[i]!; fin.v[i] = 0; } else [fin.p[i], fin.v[i]] = molla(fin.p[i]!, fin.v[i]!, m[i]!, l, dt) as [number, number];
    const q = PRESA[k], f = innerWidth / innerHeight, K = 4096, onda = sobrio ? 0 : 1, h = fin.p[2]!, w = h * f, x = Math.min(q.forma - w, Math.max(0, fin.p[0]! + onda * 0.0022 * h * Math.sin(t * 0.31))), y = Math.min(1 - h, Math.max(0, fin.p[1]! + onda * 0.0016 * h * Math.sin(t * 0.23 + 1)));
    camera.position.set(cx, cy, cz); camera.lookAt(...PRESA.a); camera.fov = q.campo; camera.aspect = q.forma; camera.setViewOffset(q.forma * K, K, x * K, y * K, w * K, h * K); camera.updateMatrixWorld(true);
    uni.foto.value = foto[k]!; uni.fin.value.set(x / q.forma, 1 - y - h, w / q.forma, h); uni.sfuoca.value = 0.16 + 0.84 * THREE.MathUtils.smoothstep(1 - h / Math.max(0.01, m[2]! > 0.5 ? 1 : 0.7), 0.1, 0.65); uni.espo.value = motore.esposizione; uni.t.value = t;
  }
  function passo(dt: number, disegna = true) {
    t += dt; inquadra(dt); arrivo = Math.min(1, arrivo + dt / 0.5); giro += (voglio - giro) * (1 - Math.exp(-11 * dt));
    if (chi) { const p = chi.radice; p.position.set(dove.x, 0, dove.z); p.rotation.y = giro + Math.atan2(cx - dove.x, cz - dove.z) - 0; if (gesto > 0 && (gesto -= dt) <= 0) fai(); chi.stato('fermo', 0); chi.aggiorna(dt, da ? 1.5 : 3); p.updateMatrixWorld(true); posaPronta(p); }
    posto.position.set(dove.x, 0, dove.z); [chiave, taglio, lanterna].forEach((l, i) => { l.position.copy(poste[i]!).add(posto.position); l.target.position.set(dove.x, 0.9, dove.z); l.target.updateMatrixWorld(); });
    if (disegna) motore.disegna(scena, camera);
  }
  const fai = () => { gesto = -1; if (!chi) return; const [m] = (MOSTRA[classe] ?? MOSTRA.guerriero!).filter(([n]) => chi!.sa?.(n) ?? true); if (m) chi.mossa(m[0], m[1], 0); };
  let ultima = performance.now(), volta = 0; const gira = (ora: number) => { if (!vivo) return; volta = requestAnimationFrame(gira); const ms = ora - ultima; ultima = ora; if (fermo || document.hidden) return; passo(Math.min(0.05, ms / 1000)); };
  await motore.prepara(scena, scena, camera).catch((e) => console.error('palco', e)); inquadra(0); if (!o.manuale) volta = requestAnimationFrame(gira);
  const via = (c: Corpo | null, tieni = false) => { if (!c) return; scena.remove(c.radice); void tieni; c.libera?.(); };
  return {
    async mostra(p, arma, conGesto) {
      const n = ++turno; await corpi.carica(p.classe, p.corpo); if (!vivo || n !== turno) return; const c = corpi.pronto(p.classe, p.corpo, p.fattezze) as Corpo | null; if (!c) return; c.suolo = () => 0; c.vicino = 0; c.impugna?.(arma === 'mano' ? arma : `${arma}_38`);
      for (let k = 0; k < 10; k++) { c.stato('fermo', 0); c.aggiorna(1 / 20, 3); } await motore.prepara(c.radice, scena, camera).catch((e) => console.error('palco', e)); if (!vivo || n !== turno) return c.libera?.(); const cambia = classe !== p.classe || !chi; via(chi); chi = c; classe = p.classe; scena.add(c.radice); if (cambia) { arrivo = 0; voglio = Math.round(voglio / 6.2832) * 6.2832 + 0.32; } gesto = conGesto && cambia ? 0.7 : -1;
      void corpi.daVicino(p.classe, p.corpo)?.catch((e) => console.error('palco', e));
    },
    mossa: fai, vicino(si) { da = si; if (si) voglio = Math.round(voglio / 6.2832) * 6.2832 + 0.22; }, gira(d) { voglio += d; }, quadro(q) { if (q.w > 40 && q.h > 40) area = q; }, riposa(si) { fermo = si; ultima = performance.now(); },
    libera(tieni) {
      if (!vivo) return; vivo = false; cancelAnimationFrame(volta); void tieni; via(chi); chi = null; for (const x of Object.values(foto)) x?.dispose(); ambiente.dispose(); chiave.shadow.map?.dispose(); for (const m of [fondale, terra, macchia]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } scena.environment = null; scena.clear(); r.shadowMap.autoUpdate = vecchia; r.renderLists.dispose();
    }, passo, scena, camera,
  };
}
