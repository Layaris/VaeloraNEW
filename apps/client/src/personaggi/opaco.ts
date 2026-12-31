// Di che cosa è fatto un personaggio: pelle, occhi, capelli, panno, cuoio e metallo reagiscono alla luce ognuno a modo suo. Nessuna immagine in più: il materiale si riconosce da quello che è già dipinto
// (colore, ruvidità, metallo) e da dove sta sul corpo a riposo; la grana fine (trama, pori, graffi) si calcola qui, in metri veri, e svanisce da sola quando è più piccola di un punto dello schermo.
import * as THREE from 'three';
import { caricaTexture, filtroScelto } from '../grafica/carica.ts';

/** dove sta un punto sul corpo a riposo, in metri del Guerriero (testa a 1,701): la matrice che ci porta, e quanto c'è di testa (0 = ferro o pezzo senza testa, 1 = uomo, 1,25 = Guerriero, con il volto misurato e dipinto sulla tavola: gli bastano meno aiuti, 2 = donna) */
interface Metri { uMetri: { value: THREE.Matrix4 }; /** dal riposo ai numeri compressi di quella maglia, e l'osso con cui si è misurato: serve a chi porta lo stesso materiale su un'altra maglia */ uRif: { value: THREE.Matrix4; osso: string }; uTesta: { value: number }; /** strati di stoffa che stanno sopra gli altri: rettangolo nell'immagine, e di quanti metri si disegnano più vicini */ uStrati: { value: THREE.Vector4[] }; uSopra: { value: number[] }; /** le due ossa delle ginocchiere in questo scheletro, -1 se non ci sono */ uGin: { value: THREE.Vector2 }; /** 1 sull'armatura pesante: lì il metallo è oro vivo, non bronzo */ uOro: { value: number }; /** capelli a schede: dove stanno nell'immagine del corpo, i fili disegnati (una sola immagine per tutti) e se sono arrivati */ uFili?: { value: THREE.Vector4 }; tFili?: { value: THREE.Texture | null }; uFiliQui?: { value: number }; /** il volto, uguale per tutti: dove stanno occhi, naso, bocca e mento, il colore dell'iride, il centro dei globi e il loro posto nell'immagine (extras.volto, chiome/visi.mjs) */ uVolto?: { value: THREE.Vector4[] } }
const QUANTI = 6, NESSUNO = Array.from({ length: QUANTI }, () => new THREE.Vector4(2, 2, 2, 2)), PARI = NESSUNO.map(() => 0);
/** quello che c'è scritto nel file del corpo (art/sorgenti/personaggi/ritocchi.mjs) */
function strati(k: THREE.Object3D): number[][] { let o: THREE.Object3D | null = k; while (o) { const s = o.userData.strati as number[][] | undefined; if (s) return s; o = o.parent; } return []; }
const schede = (k: THREE.Object3D): number[] | undefined => { let o: THREE.Object3D | null = k; while (o) { const s = o.userData.fili as number[] | undefined; if (s) return s; o = o.parent; } return undefined; };
/** i fili dei capelli (art/sorgenti/personaggi/chiome/fili.py): R chiaro, G chi è, B quanto è alto nel mucchio, A dove c'è. Finché non arrivano, e sui telefoni piccoli, bastano quelli piccoli già nell'immagine del corpo */
const FILI_IMMAGINE = { value: null as THREE.Texture | null }, FILI_QUI = { value: 0 }; let chiesti = false;
function chiediFili() { if (chiesti) return; chiesti = true; caricaTexture('/modelli/personaggi/fili.ktx2', false, false).then((q) => { FILI_IMMAGINE.value = q; FILI_QUI.value = 1; }).catch((e) => console.warn('fili', e)); }
const segni = (k: THREE.Object3D): number[] | undefined => { let o: THREE.Object3D | null = k; while (o) { const s = o.userData.volto as number[] | undefined; if (s) return s; o = o.parent; } return undefined; };
const eroe = (k: THREE.Object3D): boolean => { let o: THREE.Object3D | null = k; while (o) { if (o.userData.viso === 3) return true; o = o.parent; } return false; };
const metri = new WeakMap<THREE.Material, Metri>(), ALTEZZA_TESTA = 1.701;
/** Va chiamata con il modello ancora a riposo. Si può rifare quando la stessa maglia prende una forma compressa in un altro modo. */
export function misura(m: THREE.Material, k: THREE.Mesh) {
  const u = metri.get(m); if (!u) return; const st = strati(k); if (st.length) { u.uStrati.value = NESSUNO.map((n, i) => (st[i] ? new THREE.Vector4(...st[i]) : n)); u.uSopra.value = NESSUNO.map((_, i) => st[i]?.[4] ?? 0); }
  const s = k as THREE.SkinnedMesh, o = s.isSkinnedMesh ? s.skeleton.bones.find((b) => b.name === 'head') ?? s.skeleton.bones[0] : null; if (o) u.uGin.value.set(s.skeleton.bones.findIndex((b) => b.name === 'ginocchio_l'), s.skeleton.bones.findIndex((b) => b.name === 'ginocchio_r')); if (!o) { k.updateWorldMatrix(true, false); u.uMetri.value.copy(k.matrixWorld); u.uTesta.value = 0; return; }
  u.uRif.value.copy(s.skeleton.boneInverses[s.skeleton.bones.indexOf(o)]).multiply(s.bindMatrix).invert(); u.uRif.osso = o.name; o.updateWorldMatrix(true, false); const testa = o.name === 'head', alta = o.matrixWorld.elements[13], g = testa ? ALTEZZA_TESTA / alta : 1;
  u.uMetri.value.makeScale(g, g, g).multiply(o.matrixWorld).multiply(s.skeleton.boneInverses[s.skeleton.bones.indexOf(o)]).multiply(s.bindMatrix); u.uTesta.value = testa ? (alta < 1.65 ? 2 : eroe(k) ? 1.25 : 1) : 0;
}

// Due gonne una sull'altra, correndo, si bucano a vicenda: una striscia rossa nella stoffa bianca. Lo strato di sopra si disegna un dito più vicino a chi guarda, e quello di sotto resta sotto.
const SOPRA = `#include <project_vertex>
{ float su = 0.; for (int i = 0; i < ${QUANTI}; i++) { vec4 q = uStrati[i]; if (vMapUv.x > q.x && vMapUv.x < q.z && vMapUv.y > q.y && vMapUv.y < q.w) su = uSopra[i]; }
#ifdef USE_SKINNING
  if (abs(skinIndex.x - uGin.x) < .5 || abs(skinIndex.x - uGin.y) < .5) su = .024 * skinWeight.x; // la ginocchiera: a gamba piegata i calzoni si gonfiano e ne coprirebbero la cornice
#endif
  if (su != 0.) { su *= smoothstep(-.1, .25, dot(normalize(transformedNormal), normalize(-mvPosition.xyz))); vec4 qui = projectionMatrix * vec4(mvPosition.xyz * (1. - su / max(.3, length(mvPosition.xyz))), 1.); gl_Position.z = qui.z / qui.w * gl_Position.w; } }`;
const DICHIARA = `#ifdef VOLTO
#define PORI .00017
#else
#define PORI .00030
#endif
float scaglia = 0.; uniform float uTesta, uOro; varying vec3 vMt; varying vec3 vNt;
float caso3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
#ifdef SENZA_GRANA
float nube(vec3 p) { return .5; } // telefoni piccoli: solo i materiali, niente grana
#else
float nube(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(caso3(i), caso3(i + vec3(1, 0, 0)), f.x), mix(caso3(i + vec3(0, 1, 0)), caso3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(caso3(i + vec3(0, 0, 1)), caso3(i + vec3(1, 0, 1)), f.x), mix(caso3(i + vec3(0, 1, 1)), caso3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
#endif
float bolla(vec2 p, vec2 r) { p /= r; return exp(-dot(p, p)); }
#ifdef VOLTO
vec3 pelleSua() { return mix(uVolto[5].rgb, vec3(.470, .235, .145), .30) * vec3(.770, .733, .692) * mix(1., 1.14, step(1.5, uTesta)); } // la carnagione di ognuno, misurata sulla sua immagine e scaldata: sotto il sole del gioco quella dipinta veniva rosa pallido
#endif
`;
// ---- capelli a schede: strisce strette con i fili disegnati uno per uno. Qui si legge il filo; il colore resta quello del corpo (o quello scelto), i fili fini lo fanno più chiaro o più scuro
const FILI_NOMI = `uniform vec4 uFili; float sFili = 0.; vec4 filo = vec4(.55, .5, .7, 1.); vec2 qFili = vec2(0.);
#ifndef SENZA_GRANA
uniform sampler2D tFili; uniform float uFiliQui;
#endif
`;
const FILI_MAPPA = `#include <map_fragment>
{ qFili = (vMapUv - uFili.xy) / (uFili.zw - uFili.xy); sFili = step(0., qFili.x) * step(qFili.x, 1.) * step(0., qFili.y) * step(qFili.y, 1.);
#ifndef SENZA_GRANA
  if (sFili > uFiliQui) diffuseColor.a *= step(.02, qFili.y) * step(qFili.y, .98); // l'immagine piccola perde dai bordi
  vec4 f = texture2D(tFili, qFili); if (sFili * uFiliQui > .5) { filo = f; float piccolo = max(0., log2(max(1e-4, length(vec2(dFdx(qFili.x), dFdy(qFili.x))) * 1024.))); diffuseColor.a = f.a * (1. + .35 * piccolo); }
#else
  if (sFili > .5) diffuseColor.a *= step(.02, qFili.y) * step(qFili.y, .98);
#endif
}`;
// ---- i volti degli altri sono sei, ognuno con la sua forma: le ombre, la barba e le labbra qui sopra stanno a quote fisse, quelle del volto di partenza. Il punto si riporta lì prima di guardarlo
const VOLTO_POSTI = `vMt = (uMetri * vec4(position, 1.)).xyz; vVero = vMt; if (uTesta > .5 && vMt.y > 1.55) { float d = step(1.5, uTesta), y = vMt.y, bc = mix(1.6795, 1.6838, d), nc = mix(1.6960, 1.6990, d), k; vec4 a = uVolto[0], b = uVolto[1]; k = smoothstep(.022, .010, abs(y - a.y)) * step(.02, vMt.z); y -= k * a.z * clamp(abs(vMt.x) - a.x, -.02, .02);
  vMt.y = y < b.y ? y + (1.638 - b.y) * clamp((y - 1.55) / (b.y - 1.55), 0., 1.) : y < b.x ? mix(1.638, bc, (y - b.y) / (b.x - b.y)) : y < a.w ? mix(bc, nc, (y - b.x) / (a.w - b.x)) : y < a.y ? mix(nc, 1.7445, (y - a.w) / (a.y - a.w)) : y + 1.7445 - a.y; vMt.x *= mix(1., .034 / a.x, k); } vNt = mat3(uMetri) * normal;`;
const VOLTO_IRIDE = `#ifdef VOLTO
  { vec4 q = uVolto[3]; bulbo = step(q.x, vMapUv.x) * step(vMapUv.x, q.z) * step(q.y, vMapUv.y) * step(vMapUv.y, q.w); if (bulbo > .5) { sOcchio = 1.; orlo = 0.; sPelle = 0.; sCapo = 0.; metalnessFactor = 0.; }
    else if (carne > .01) { normal = normalize(mix(normal, nonPerturbedNormal, .90 * carne * sPelle)); float apre = step(.05, vMt.z) * smoothstep(1.05, .85, length(vec2((ax - .034) / .0160, (vMt.y - 1.7445) / .0052))); c *= 1. - mix(.28, .82, smoothstep(1.7425, 1.7465, vMt.y)) * apre; // fra palpebra e occhio c'è ombra, non pelle chiara
      float narice = step(.09, vMt.z) * smoothstep(1.5, .6, length(vec2((ax - .0085) / .0080, (vMt.y - 1.6975) / .0050))); c = max(c, vec3(.120, .050, .034) * narice * smoothstep(1.35, 1.7, c.r / max(c.b, 1e-4))); metalnessFactor *= 1. - carne * sPelle; roughnessFactor = mix(roughnessFactor, max(roughnessFactor, .46), carne); } if (bulbo < .5) sOcchio = 0.; } // bagnato è solo il globo: sulle ciglia restava una scheggia bianca
#endif
`;
const VOLTO_OCCHIO = `#ifdef VOLTO
  if (bulbo > .5) { // l'iride si disegna qui, tonda e in mezzo all'occhio: dipinta era a quadretti e guardava verso il naso. Il bianco è in ombra sotto la palpebra e verso gli angoli, sfumato
    vec2 o = vec2(abs(vVero.x) - uVolto[2].x, vVero.y - uVolto[2].y) * 1e3; o.y -= .45; o *= mix(.93, .885, step(1.5, uTesta)); float q = length(o), an = atan(o.y, o.x), sf = max(.25, fwidth(q)), fib = nube(vec3(an * 7., q * .6, 2.)) * .6 + nube(vec3(an * 17., q * .3, 5.)) * .4, su = o.y - uVolto[2].z;
    vec3 tinta = vec3(uVolto[1].z, uVolto[1].w, uVolto[2].w); vec3 iri = tinta * .56 * mix(.50, 1.25, smoothstep(1.6, -5., o.y)) * (.70 + .75 * fib) * mix(1., .22, smoothstep(4.3, 6.0, q)); iri = mix(vec3(.004, .0035, .004), iri, smoothstep(2.35 - sf, 2.35 + sf, q));
    vec3 bia = vec3(.34, .295, .265) * mix(vec3(1.), vec3(.52, .40, .37), smoothstep(6.5, 15., q)); c = mix(iri, bia, smoothstep(5.9 - sf, 6.0 + sf * 1.2, q)) * mix(1., .20, smoothstep(-6.2, .8, su)); roughnessFactor = .14;
    vec2 l = vec2(vVero.x > 0. ? o.x + 1.7 : -o.x + 1.7, o.y - 1.9); totalEmissiveRadiance = vec3(.80, .80, .78) * smoothstep(.95 + sf * .4, .45, length(l * vec2(1., .85))); { vec2 m = vec2(vVero.x > 0. ? o.x - 2.0 : -o.x - 2.0, o.y + 2.6); totalEmissiveRadiance += vec3(.16, .17, .18) * smoothstep(1.5, .4, length(m * vec2(.55, 1.2))); } } // due luci: la finestra in alto e il suo riflesso basso, più debole
#endif
`;
// Qui si decide che cosa è ogni punto, poi gli si dà la sua grana. sPelle, sCapo, sPanno, sCuoio, sOcchio: quanto è di ognuno, da 0 a 1.
const MATERIA = `#include <normal_fragment_maps>
#ifdef VOLTO
float fronteNuda = 0., sViso = 0., sGola = 0., sBocca = 0.;
#endif
float sPelle, sCapo = 0., sPanno = 0., sCuoio = 0., sOcchio = 0., filoLuce = 1., neroCapo = 0., eroeCapo = step(1.1, uTesta) * step(uTesta, 1.4); vec3 filoCapo = vec3(0., 1., 0.);
#ifdef FILI
float buioFili = 1., spostaFili = 0.;
#endif
{
  vec3 c = diffuseColor.rgb;
#ifdef COLORI_SCELTI
  c /= tonoScelto; // la carnagione scelta (fattezze.ts) si toglie, si riconosce la pelle, e si rimette alla fine: quella scura non deve sembrare cuoio
#endif
#ifdef VOLTO
  float labbra = 0., labbroSu = 0., labbroGiu = 0., fessura = 0., angolo = 0., tondoGiu = 0., ciglia = 0., pelame = .5; vec3 bocca0 = c; float dipinto = step(5., uVolto[7].x), carne0 = step(.5, uTesta) * smoothstep(-.05, -.02, vMt.z), suFronte = .022 * smoothstep(.062, .044, abs(vMt.x)) * smoothstep(.05, .08, vMt.z), carne = carne0 * smoothstep(1.50, 1.53, vMt.y) * (1. - smoothstep(1.768 + suFronte, 1.782 + 1.3 * suFronte, vMt.y)); // 1 = viso, orecchie e collo
  float visoNuovo = 0.; if (uTesta > 1.1 && uTesta < 1.4 && carne > 0.) { // il Guerriero: solo il viso è nuovo. Colletto, nuca, basette e orecchie restano dipinti come prima, e lì valgono ancora le sue regole
    float ax0 = abs(vMt.x), rg = c.r / max(c.g, 1e-3), carnosa = smoothstep(1.12, 1.25, rg) * smoothstep(2.9, 2.4, rg) * smoothstep(.80, .65, c.b / max(c.r, 1e-3)), sopra = smoothstep(1.655, 1.668, vMt.y) * step(ax0, .075);
    visoNuovo = carne * max(sopra, carnosa * smoothstep(1.565, 1.625, vMt.y)) * smoothstep(.026, .070, vMt.z) * smoothstep(1.785, 1.772, vMt.y) * (1. - smoothstep(.056, .061, ax0) * smoothstep(1.728, 1.738, vMt.y) * smoothstep(.090, .078, vMt.z)); carne *= visoNuovo; carne0 *= visoNuovo; }
  if (carne > 0.) { const vec3 W = vec3(.2126, .7152, .0722); vec2 gx = dFdx(vMapUv) * 2048., gy = dFdy(vMapUv) * 2048.; float lod = max(0., .5 * log2(max(dot(gx, gx), dot(gy, gy)))); vec3 m1 = textureLod(map, vMapUv, max(1.7, lod + .5)).rgb, m2 = textureLod(map, vMapUv, max(3.6, lod + 1.5)).rgb; float a = dot(c, W), b = dot(m1, W), d = dot(m2, W), liscia = carne * (1. - dipinto * step(.08, vMt.z) * smoothstep(1.35, 1.10, length(vec2(vMt.x / .030, (vMt.y - 1.682) / .014)))); /* la bocca no: l'orlo delle labbra dipinte si mangiava a scalini */ c = mix(c, m1, liscia * smoothstep(.45, .15, max(abs(a - b), .6 * length(c - m1)) / max(b, .01))); c = mix(c, m2, liscia * max(.85 * smoothstep(.22, .08, max(abs(b - d), .8 * length(m1 / max(b, .01) - m2 / max(d, .01)) * d) / max(d, .01)), step(1.5 * d + .05, a)));
    if (dipinto > .5) c *= mix(vec3(1.), vec3(.80, .765, .725), carne); // chi nasce dalla testa del Guerriero o della Guerriera ha il viso dipinto a mano (teste/dipinto.py): ombre, labbra, narici e sopracciglia sono già lì, si abbassa solo la tinta per il sole del gioco
    bocca0 = c; sBocca = dipinto * carne * smoothstep(1.9, 2.5, c.r / max(c.g, 1e-4)) * step(vMt.y, 1.71) * step(.08, vMt.z) * step(abs(vMt.x), .035);
    if (visoNuovo > 0.) { vec3 pl = uVolto[5].rgb; float l0 = dot(pl, W); c = mix(c, pl * clamp(mix(dot(c, W) / l0, .92, .78), .80, 1.0) * (1. - .20 * bolla(vec2(abs(vMt.x) - .046, vMt.y - 1.6880), vec2(.013, .017))), visoNuovo); } // naso, guance e labbra dipinti per la testa di prima erano macchie: resta la pelle, con un quinto del suo chiaroscuro
    float lc = dot(c, W); vec4 q = uVolto[4], sk = uVolto[5]; float LARGA = mix(1.15, 1.08, step(1.5, uTesta)), lp = dot(sk.rgb, W);
    if (q.x > 0. && vVero.z > .08) { float a = abs(vVero.x) / (q.x * LARGA), e = vVero.y - uVolto[1].x - (q.w - .0011) * min(1., a * a) - .0008 * (1. - exp(-pow(vVero.x / .0040, 2.))) + .0005 * smoothstep(.45, .85, a), t = max(0., 1. - a * a), hs = q.y * pow(t, .8) * 1.10 * (1. - .38 * exp(-pow(vVero.x / .0036, 2.))), hg = 1.10 * q.z * pow(t, .62), lato = smoothstep(1.01, .90, a), mo = max(.0004, fwidth(e));
      labbroSu = smoothstep(-mo, mo, e) * smoothstep(hs + .0009, hs - .0011, e) * lato; labbroGiu = smoothstep(mo, -mo, e) * smoothstep(hg + .0009, hg - .0013, -e) * lato; fessura = exp(-pow(e / max(.00080, mo * .7), 2.)) * mix(1., .55, smoothstep(.35, .85, a)) * smoothstep(1.0, .72, a); tondoGiu = clamp(-e / max(hg, .0005), 0., 1.);
      angolo = carne * exp(-pow((abs(vVero.x) - q.x * LARGA) / .0034, 2.) - pow((e + .0008) / .0032, 2.)); float campo = carne * smoothstep(hs + .0095, hs + .0050, e) * smoothstep(hg + .0085, hg + .0045, -e) * smoothstep(1.45, 1.12, a) * (1. - visoNuovo); c = mix(c, sk.rgb * mix(.93, .84, smoothstep(hg - .001, hg + .003, -e) * smoothstep(hg + .0075, hg + .004, -e) * smoothstep(.8, .3, a)), campo); labbra = carne * max(labbroSu, labbroGiu); } // le labbra si disegnano qui, sulla forma di ogni volto (volti.mjs, TRATTI): riconosciute dal colore erano a chiazze
    { vec4 s = uVolto[6]; float x = abs(vVero.x), l = (x - uVolto[7].x) / (uVolto[7].y - uVolto[7].x), k = clamp(l, 0., 1.) * 3., y = dot(s, vec4(-(k - 1.) * (k - 2.) * (k - 3.) / 6., k * (k - 2.) * (k - 3.) * .5, -k * (k - 1.) * (k - 3.) * .5, k * (k - 1.) * (k - 2.) / 6.));
      float e = vVero.y - y, m = sk.w * mix(smoothstep(-.12, .30, l), .28, smoothstep(.45, 1.02, l)) + .0002, zona = carne0 * step(.05, vMt.z) * smoothstep(-.10, -.02, l) * smoothstep(1.10, 1.02, l); if (zona > 0. && abs(e) < .012) {
        c = mix(c, sk.rgb * .86, zona * smoothstep(.0095, .0060, abs(e)) * smoothstep(-.0052, -.0040, e) * smoothstep(.86, .62, lc / lp) * (uVolto[7].w < .01 ? smoothstep(1.0, .93, l) * (1. - step(1.5, uTesta) * step(.001, uVolto[4].x) * step(vVero.x, 0.) * smoothstep(.76, .82, l)) : 1.)); // via i resti di quelle dell'immagine, a quadretti; non dove passa la ciocca della Guerriera
        float pende = mix(.25, 2.1, smoothstep(-.05, .55, l)), u = (x - e * pende) * 1e3 + (vVero.x > 0. ? 0. : 71.), sf = smoothstep(.0009, .00025, fwidth(e)), pelo = mix(.5, .60 * nube(vec3(u * 1.15, e * 160., 3.)) + .40 * nube(vec3(u * 2.6, e * 260., 8.)), sf);
        ciglia = zona * smoothstep(1.38, .72, abs(e) / m + (.5 - pelo) * .95) * smoothstep(-.02, .15, l + (pelo - .5) * .14) * smoothstep(1.03, .80, l + (pelo - .5) * .12) * mix(.72, 1., smoothstep(0., .25, l)); pelame = pelo; } } } // la pelle si legge più larga: da vicino i quadretti della compressione sembravano tela
#endif
#ifdef VOLTO
  vec3 radice = c; // la radice dei capelli è già dipinta sulla pelle, pelo per pelo (chiome/tinte.py)
#endif
  float somma = c.r + c.g + c.b, lume = dot(c, vec3(.2126, .7152, .0722)), passo = length(fwidth(vMt)), ax = abs(vMt.x), testa = step(.5, uTesta), eroe = step(1.1, uTesta) * step(uTesta, 1.4), faccia = eroe * step(1.60, vMt.y) * step(vMt.y, 1.785) * step(.045, vMt.z) * step(ax, .082);
#ifdef VOLTO
  { float su = 1. - smoothstep(.05, .95, visoNuovo); eroe *= su; faccia *= su; } // il viso nuovo del Guerriero (teste/ricetta.py) si disegna come gli altri, con i suoi segni; sul corpo e sui capelli valgono ancora le sue regole
#endif
  if (!gl_FrontFacing) c += vec3(.024, .020, .021) * (1. - smoothstep(0., .02, lume));
#if defined( DOUBLE_SIDED ) && ! defined( USE_ALPHATEST )
#ifdef VOLTO
  if (vMt.y < 1.565 || length(vMt.xz - vec2(0., .02)) > .13) // la testa non ha fodera: sul contorno di guancia, orecchio e collo si vedeva una riga di puntini chiari
#endif
  if (!gl_FrontFacing) c = vec3(.50, .46, .40); // la fodera
#endif
#ifdef USE_METALNESSMAP
  if (uTesta < .5) metalnessFactor = max(metalnessFactor, smoothstep(.45, .75, texture2D(metalnessMap, vMetalnessMapUv, 3.).b)); // sulle armi i buchi neri in mezzo al metallo erano quadretti persi nella compressione
#endif
  metalnessFactor = smoothstep(.08, .58, metalnessFactor); if (testa > .5 && eroe < .5 && vMt.z > .09 && ax < .034 && abs(vMt.y - 1.682) < .018) metalnessFactor = 0.; /* sulle labbra niente metallo */ float nudo = 1. - metalnessFactor;
  // l'immagine compressa tiene pochi livelli per colore e sulla pelle liscia lasciava chiazze rosa e gialle: chi è già color pelle prende la tinta da qui, con il suo chiaro e scuro
  float boccaY = mix(mix(1.6795, 1.6838, step(1.5, uTesta)), 1.6740, eroe); // dove sta la bocca: misurata sulle reti, uomo, donna, Guerriero. Prima per gli altri stava 15 mm più giù e il mento veniva rosa come un labbro
  float collo = testa * smoothstep(1.50, 1.53, vMt.y) * step(ax, .092) * max(smoothstep(1.77, 1.75, vMt.y), smoothstep(.04, .07, vMt.z)); collo *= 1. - (1. - eroe) * step(.08, vMt.z) * smoothstep(1.25, .95, length(vec2(ax / .0265, (vMt.y - boccaY) / .0115))); // su viso e collo c'è poco altro: anche la pelle in ombra è pelle
#ifndef USE_ALPHATEST
#ifdef SENZA_GRANA
  const float SU_PELLE = 1.735;
  scaglia = eroe * smoothstep(.0, .015, vMt.z) * smoothstep(.075, .045, vMt.z) * smoothstep(.034, .048, ax) * step(ax, .072) * smoothstep(1.625, 1.645, vMt.y) * smoothstep(1.695, 1.675, vMt.y) * step(1.15, c.r / max(c.b, 1e-4)); // nel modello leggero la cucitura fra testa e collo prendeva una scaglia bruna dal pezzo vicino: era l'ombra dipinta, qui ha un fondo più chiaro
  if (lume < .175 * scaglia) { lume = .175 * scaglia; c = lume * vec3(1.83, .815, .476); somma = c.r + c.g + c.b; metalnessFactor *= 1. - scaglia; nudo = 1. - metalnessFactor; }
#else
  const float SU_PELLE = 1.655;
#endif
  if (eroe > .5 && vMt.z > .0 && ax < mix(.058, .082, step(1.655, vMt.y)) && vMt.y > 1.600 && vMt.y < SU_PELLE) { c = mix(c, lume * vec3(1.83, .815, .476), .90 * smoothstep(.02, .06, lume) * step(1.15, c.r / max(c.b, 1e-4)) * nudo); somma = c.r + c.g + c.b; } // compressa forte, su guancia e collo restavano macchie rosse: il chiaro e scuro resta, il colore è uno solo
#endif
  float nude = max(collo, .85 * eroe * step(.13, ax)); // sulle braccia i solchi più scuri viravano al viola: è pelle anche quella
  sPelle = (1. - smoothstep(mix(.030, .100, nude), mix(.070, .180, nude), distance(c / max(somma, 1e-4), vec3(.539, .284, .177)))) * smoothstep(mix(.06, .02, collo), mix(.16, .07, collo), somma) * nudo * step(1.35, c.r / max(c.b, 1e-4)) * smoothstep(.33, .39, c.g / max(c.r, 1e-4));
#ifdef VOLTO
  sPelle *= 1. - max(labbra, step(vMt.z, 0.) * step(1.68, vMt.y) * smoothstep(3.8, 5., c.r / max(c.b, 1e-4))); /* il nastro d'oro della Sciamana: metà in giù passava per pelle e diventava rosa */
#endif
  float mano = testa * (1. - eroe) * smoothstep(.165, .195, vMt.z) * step(.49, ax) * step(1., vMt.y); if (mano > 0.) { vec3 q = texture2D(map, vMapUv, 3.).rgb; // sulle mani ci sono solo guanto e pelle: niente trama di stoffa sulle dita
    sPelle = max(sPelle, mano * nudo * smoothstep(.10, .17, dot(q, vec3(.2126, .7152, .0722))) * smoothstep(.33, .42, q.g / max(q.r, 1e-4)) * smoothstep(1.15, 1.35, q.r / max(q.b, 1e-4))); }
  if (collo < .5 && sPelle > 0.) sPelle *= smoothstep(.09, .17, dot(texture2D(map, vMapUv, 4.).rgb, vec3(.2126, .7152, .0722))); // un filetto chiaro in mezzo al nero non è pelle
#ifdef USE_ALPHATEST
  sCapo = testa * max(smoothstep(1.575, 1.63, vMt.y), (1. - eroe) * step(.815, vMapUv.y) * step(1.12, vMt.y)) * mix(1., nudo, eroe); metalnessFactor *= 1. - sCapo * (1. - eroe); nudo = 1. - metalnessFactor; sPelle *= 1. - sCapo; /* le ciocche avevano un velo di metallo: un quinto passava per stoffa e l'argento sembrava una maglia */ // i fili castani non sono pelle; anche le ciocche sulla schiena sono capelli (il fondo dell'immagine è tutto loro): sotto le spalle prendevano la trama della stoffa
#ifdef FILI
  if (sFili > .5) { sCapo = 1.; sPelle = 0.; metalnessFactor = 0.; nudo = 1.; }
#endif
#else
  sCapo = testa * max(smoothstep(mix(1.768, 1.776, eroe), mix(1.786, 1.792, eroe), vMt.y), smoothstep(.055, .03, vMt.z) * smoothstep(1.665, 1.69, vMt.y)) * nudo * (1. - sPelle) * step(ax, .115);
  sPelle *= 1. - testa * (1. - eroe) * smoothstep(-.036, -.046, vMt.z) * smoothstep(1.50, 1.54, vMt.y); // dietro la nuca pendono i cordoni, non c'è pelle
  if (eroe < .5 && testa > .5 && vMt.y > 1.685 && ax > .056) c = mix(c, vec3(lume) * vec3(1.02, 1., .97), smoothstep(1., .92, c.r / max(c.b, 1e-4)) * smoothstep(.05, .10, lume)); // le basette d'argento dipinte sulla pelle erano viola
  if (eroe < .5 && sCapo > 0.) { vec3 nastro = texture2D(map, vMapUv, 2.).rgb; sCapo *= 1. - smoothstep(.10, .20, nastro.g) * smoothstep(1.10, 1.22, nastro.r / max(nastro.b, 1e-3)); } // il cordone chiaro della Sciamana non è capelli: in cima diventava grigio
  sCapo *= 1. - eroe * step(.066, ax) * step(vMt.y, 1.797) * step(.012, vMt.z) * step(vMt.z, .062) * smoothstep(.02, .05, lume); // la punta dell'orecchio è pelle
#endif
  float orecchio = eroe * smoothstep(.060, .067, ax) * step(ax, .115) * smoothstep(.006, .014, vMt.z) * smoothstep(.060, .052, vMt.z) * smoothstep(1.692, 1.704, vMt.y) * smoothstep(1.780, 1.772, vMt.y);
#ifdef USE_ALPHATEST
  orecchio = 0.;
#endif
  sPelle = max(sPelle, step(.4, orecchio)); sCapo *= 1. - step(.4, orecchio); // l'orecchio è tutto pelle: i suoi punti più scuri passavano per altro e facevano buchi
  float occhi = testa * step(.05, vMt.z) * smoothstep(1.25, .85, length(vec2((ax - .034) / .0185, (vMt.y - 1.7445) / .0090))); sOcchio = occhi * (1. - sPelle) * (1. - sCapo); float orlo = sOcchio * smoothstep(.0056, .0068, abs(vMt.y - 1.7440) + max(0., ax - .034) * .10); sOcchio -= orlo; // l'orlo della palpebra è ombra e ciglia, non occhio bagnato
  float viso = testa * step(1.60, vMt.y) * step(.045, vMt.z) * step(vMt.y, 1.775) * step(ax, .082) * (1. - sPelle) * (1. - sCapo) * nudo * smoothstep(.02, .06, lume) * step(1.25, c.r / max(c.g, 1e-4)) * max(step(1.722, vMt.y), smoothstep(1.3, .9, length(vec2(ax / .032, (vMt.y - boccaY) / mix(.0135, .018, eroe))))); // labbra e bordi delle palpebre: carne, non stoffa
#ifdef VOLTO
  viso = max(viso * step(1.71, vMt.y), labbra);
#endif
  vec3 largo = texture2D(map, vMapUv, 3.).rgb; float resto = nudo * (1. - sPelle) * (1. - sCapo) * (1. - occhi) * (1. - viso) * (1. - faccia), rb = (largo.r + .003) / (largo.b + .003), gr = (largo.g + .003) / (largo.r + .003); lume = max(lume, 1e-4);
#ifdef VOLTO
  resto *= 1. - max(labbra, smoothstep(1.615, 1.63, vMt.y) * step(-.05, vMt.z) * step(ax, .105) * smoothstep(.97, 1.03, c.r / max(c.g, 1e-4))); // sulla testa non c'è stoffa: labbra e radici prendevano la trama della tela
#endif
  sCuoio = resto * smoothstep(1.25, 1.7, rb) * smoothstep(.36, .50, gr) * smoothstep(.16, .09, dot(largo, vec3(.2126, .7152, .0722))); sCuoio = max(sCuoio, resto * eroe * step(.27, ax) * max(1. - uOro, step(.95, vMt.y)) * smoothstep(.10, .06, dot(largo, vec3(.2126, .7152, .0722)))); /* sugli avambracci del Guerriero non c'è stoffa: anche le cinghie rosse sono cuoio */ sCuoio = max(sCuoio, resto * mano * smoothstep(.13, .07, dot(largo, vec3(.2126, .7152, .0722)))); /* i guanti sono tutti cuoio: nell'immagine compressa metà dei quadretti passava per stoffa e il guanto sembrava a toppe */ sPanno = resto - sCuoio;
#ifdef USE_ALPHATEST
  if (eroe > .5) { sPanno = resto; sCuoio = 0.; metalnessFactor *= smoothstep(.16, .30, metalnessFactor); } // i teli del Guerriero sono sempre stoffa: dove la pittura è scura passavano per cuoio, e il liso lucido faceva chiazze bianche
#endif
  vec2 salto = vec2(0.); float pieghe = 0., vicino = smoothstep(.0017, .0008, passo);
#ifdef SENZA_GRANA
  vicino = 0.;
#endif
  // 1 = si vedono i fili
  // ---- pelle
  if (sPelle > .01) {
    float rosso = 0., barba = 0., unto = .35 * smoothstep(.45, .9, somma);
    if (testa > .5 && vMt.y > 1.595 && vMt.z > -.03) { float lui = step(uTesta, 1.5);
      rosso = mix(mix(.26, .14, lui), .34, eroe) * bolla(vec2(ax - .046, vMt.y - 1.699), vec2(.021, .016) * mix(1.25, 1., eroe)) + .42 * bolla(vec2(ax, vMt.y - 1.702), vec2(.0135, .012)) + mix(.26, .5, eroe) * smoothstep(mix(.077, .070, eroe), mix(.086, .080, eroe), ax) + .30 * bolla(vec2(ax - .034, vMt.y - 1.733), vec2(.020, .007)) + .18 * bolla(vec2(ax, vMt.y - 1.625), vec2(.016, .010));
      barba = lui * smoothstep(1.692, 1.672, vMt.y) * smoothstep(1.598, 1.618, vMt.y) * smoothstep(-.01, .03, vMt.z) * (1. - .75 * bolla(vec2(ax - .040, vMt.y - 1.690), vec2(.016, .014))); unto = max(unto, .9 * bolla(vec2(ax, vMt.y - 1.72), vec2(.011, .045)) + .6 * bolla(vec2(ax, vMt.y - 1.785), vec2(.045, .018)) + .5 * bolla(vec2(ax - .053, vMt.y - 1.716), vec2(.013, .010))); }
    else rosso = .20 * smoothstep(.62, .30, somma);
    float braccia = eroe * smoothstep(.12, .16, ax); // braccia del Guerriero: la tinta della tavola è più calda e tutta uguale, senza chiazze rosa
    rosso *= (1. - .70 * eroe) * (1. - braccia); barba *= 1. - .55 * eroe;
#ifdef VOLTO
    rosso *= mix(1., smoothstep(.056, .046, vMt.z), smoothstep(.070, .080, ax)); // le orecchie sono più rosa, le tempie no
    somma = mix(somma, .90, .72 * carne * smoothstep(.28, .55, somma)); // una carnagione sola: l'ombra dipinta resta, più leggera
    float tempia = carne * smoothstep(.040, .054, ax) * smoothstep(1.722, 1.738, vMt.y) * smoothstep(-.02, .01, vMt.z); somma = mix(somma, max(somma, .88), tempia * smoothstep(.20, .36, somma)); // alle tempie la pittura è più bruna e sotto il sole diventava arancione
#endif
#ifdef VOLTO
    rosso *= mix(1., .4, carne);
#endif
    float macchia = nube(vMt * 38.) * .6 + nube(vMt * 95.) * .4 - .5; vec3 tinta = mix(vec3(.588, .262, .153), vec3(.532, .285, .183), max(smoothstep(.12, .85, somma), .8 * braccia));
#ifdef VOLTO
    tinta = mix(tinta, vec3(.532, .285, .183), .8 * carne); // la fronte vicino ai capelli è dipinta più scura e veniva arancione
#endif
    tinta *= mix(vec3(.90, 1.10, 1.24), vec3(1.), eroe); /* il sole del gioco è già caldo: con la tinta piena gli altri volti venivano arancioni */ vec3 p = tinta * somma * .93; p *= mix(vec3(1.), mix(vec3(1.10, .80, .74), vec3(1.05, .85, .83), step(1.5, uTesta)), clamp(rosso * mix(1., .75, step(1.5, uTesta)) + macchia * mix(.10, .34, eroe) * (1. - braccia), 0., 1.)); p *= 1. + macchia * mix(.06, .10, eroe) * (1. - .7 * braccia); p *= mix(vec3(1.), mix(vec3(1.00, .915, .79), vec3(.97, .91, .82), smoothstep(.35, .85, somma)), braccia);
    { float sessoF = step(1.5, uTesta), sottoM = vMt.y - mix(1.690, 1.694, sessoF) + .575 * clamp(vMt.z, -.04, .04) + .325 * max(0., vMt.z - .04); /* la linea della mandibola, dal lobo al mento: la stessa di chiome/visi.mjs */ float gola = step(.5, uTesta) * (1. - eroe) * smoothstep(.0005, -.0055, sottoM) * smoothstep(1.50, 1.54, vMt.y) * step(ax, .10) * step(-.115, vMt.z) * smoothstep(.10, .20, dot(texture2D(map, vMapUv, 3.).rgb, vec3(1.)));
#ifdef VOLTO
    sGola = gola * smoothstep(1.555, 1.625, vMt.y);
#endif
    p = mix(p, tinta * 1.02 * mix(.62, .97, smoothstep(-.004, -.062, sottoM)) * (1. + macchia * .10), .9 * gola); } // sul collo l'ombra dipinta finiva a triangolo contro la mandibola: una tinta sola, un poco più scura salendo sotto il mento
#ifdef VOLTO
    { float fuori = smoothstep(.85, 1.45, length(vec2(ax / .0245, (vMt.y - boccaY + .001) / .0088))), giu = smoothstep(1.700, 1.662, vMt.y) * smoothstep(1.600, 1.640, vMt.y); barba *= 0.; p *= mix(vec3(1.), vec3(.86, .885, .92), step(uTesta, 1.5) * fuori * smoothstep(.0, .05, vMt.z) * max(giu, .7 * bolla(vec2(ax, vMt.y - 1.6885), vec2(.020, .006)))) * (1. - .13 * step(uTesta, 1.5) * fuori * giu * step(.60, nube(vMt * 1500.)) * vicino); } // chi si è rasato ieri: un'ombra fredda che sfuma, e da vicino la punta dei peli
    if (carne > .01) { float lui = step(uTesta, 1.5); vec2 g = vec2(ax - .060, vMt.y - 1.713), dg = vec2(-.022, -.031); float s = clamp(dot(g, dg) / dot(dg, dg), 0., 1.), inc = exp(-dot(g - dg * s, g - dg * s) / .000150); p *= 1. - carne * step(0., vMt.z) * (mix(.04, .05, lui) * inc + mix(.10, .16, lui) * bolla(vec2(ax - .0125, vMt.y - 1.7230), vec2(.0050, .0150)) + mix(.12, .18, lui) * bolla(vec2(ax - .036, vMt.y - 1.7555), vec2(.024, .0050))) * vec3(.82, 1., 1.05); { vec2 n = vec2(ax - mix(.0072, .0085, lui), vMt.y - 1.7030); float ala = exp(-pow((length(n) - mix(.0052, .0067, lui)) / .0015, 2.)) * smoothstep(.0, .005, n.x) * smoothstep(-.0075, -.0030, n.y) * smoothstep(.0085, .0040, n.y) * step(.06, vMt.z); p *= 1. - carne * .26 * ala * vec3(.80, 1., 1.05); } } // sotto lo zigomo, ai lati del naso e nella piega della palpebra c'è ombra anche con la luce piatta
#endif
#ifdef VOLTO
    p *= pelleSua() / vec3(.445, .238, .153);
    if (carne > .01) { vec3 g = normalize(vNt); float lui = step(uTesta, 1.5), su = smoothstep(-.25, .95, dot(g, vec3(0., .50, .866))), fianco = smoothstep(.45, .95, abs(g.x)); p *= mix(vec3(1.), mix(vec3(.80, .765, .745), vec3(1.05), su) * mix(vec3(1.), vec3(.95, .94, .935), fianco * mix(.6, 1., lui)), carne * mix(.72, 1., lui)); } // i piani del viso: ciò che guarda in giù o di fianco sta in ombra anche quando la luce del gioco è piatta. Li dà la forma vera, non la pittura
#endif
    if (barba > 0.) p *= mix(vec3(1.), vec3(.80, .84, .90) * (1. - .22 * step(.62, nube(vMt * 1500.)) * vicino), barba * mix(.95, .62, eroe));
    if (testa > .5 && vMt.z > -.03) { float lui = step(uTesta, 1.5), cavo = mix(.10, .30, lui) * bolla(vec2(ax - .055, vMt.y - 1.682), vec2(.014, .021)) + mix(.12, .34, lui) * bolla(vec2(ax - .0195, vMt.y - 1.7535), vec2(.0085, .0075)) + mix(.10, .22, lui) * bolla(vec2(ax - .040, vMt.y - 1.757), vec2(.021, .005)) + .30 * bolla(vec2(ax, vMt.y - boccaY + .0160), vec2(.0135, .0042)) + mix(.06, .16, lui) * smoothstep(.050, .078, ax) * smoothstep(1.70, 1.76, vMt.y)
#ifdef VOLTO
 * .35
#endif
    ; p *= 1. - cavo * (1. - eroe) * vec3(.91, 1., 1.02); } // la luce del gioco viene quasi sempre dall'alto: le cavità del viso si tengono anche quando è piatta
    if (eroe > .5) { // incavo sotto il sopracciglio, bruno caldo; e i giri dell'orecchio: conca e dietro stanno più in dentro del bordo, di lato la luce non li trova
      p *= mix(vec3(1.), vec3(.30, .21, .17), step(.05, vMt.z) * min(1., .95 * bolla(vec2(ax - .034, vMt.y - 1.7535), vec2(.023, .0058)) + .60 * bolla(vec2(ax - .0165, vMt.y - 1.7490), vec2(.0070, .0075))));
      p *= 1. - .30 * step(.05, vMt.z) * smoothstep(.0011, .0002, abs(ax - .0040 - .10 * (vMt.y - 1.752))) * smoothstep(1.7450, 1.7500, vMt.y) * smoothstep(1.7640, 1.7570, vMt.y); // due pieghe leggere fra le sopracciglia
      // i giri dell'orecchio stanno dove li ha la rete: il solco sotto il bordo, la conca a mezzaluna, il buco dietro il trago
      vec2 q = vec2(vMt.z - .0395, vMt.y - 1.7445); float giro = smoothstep(.20, .05, abs(length(q / vec2(.0148, .0152)) - 1.)) * smoothstep(-.35, .30, (q.y * .9 - q.x * .5) / .0155), conca = smoothstep(1.12, .50, length((q + vec2(-.0010, .0035)) / vec2(.0098, .0078))) * mix(.62, 1., smoothstep(-.006, .002, q.y)), buco = bolla(q - vec2(.0072, -.0098), vec2(.0030, .0060)), dietro = smoothstep(.022, .015, vMt.z + .25 * max(0., 1.735 - vMt.y));
      p = mix(p, vec3(.285, .136, .084) * (1. - .50 * giro) * (1. - .52 * conca) * (1. - .66 * buco) * (1. - .35 * dietro), .92 * orecchio); } // la pittura e il cotto facevano macchie, una sfumatura sola era una chiazza
    float poro = nube(vMt * 1050.) * .65 + nube(vMt * 420.) * .35;
#ifdef VOLTO
    if (dipinto > .5) { vec3 sk = uVolto[5].rgb; const vec3 W = vec3(.2126, .7152, .0722); c = mix(c, sk * dot(c, W) / dot(sk, W), smoothstep(.12, .06, distance(c / max(c.r + c.g + c.b, 1e-4), sk / (sk.r + sk.g + sk.b))) * mix(1., .6, smoothstep(1.625, 1.645, vMt.y) * (1. - sGola))); } // l'immagine compressa ha pochi toni: la stessa pelle usciva rosa in un pezzo e verde in quello accanto, e sul collo la giuntura era una riga dritta
    if (dipinto > .5) p = mix(p, c * mix(vec3(1.), vec3(.86, .875, .89), sGola), carne); // il collo ha la pelle del viso: solo un'ombra morbida e fredda
    // la pelle non è una plastica sola: naso e guance hanno i pori aperti, la fronte è liscia e un poco unta, la guancia bassa e il collo asciutti
    float zonaPori = carne * (.40 + .75 * bolla(vec2(ax, vMt.y - 1.706), vec2(.016, .017)) + .60 * bolla(vec2(ax - .030, vMt.y - 1.710), vec2(.020, .016)) + .25 * smoothstep(1.755, 1.770, vMt.y)), lucida = max(.85 * bolla(vec2(ax, vMt.y - 1.715), vec2(.0085, .032)), max(.55 * bolla(vec2(ax, vMt.y - 1.778), vec2(.034, .014)), max(.60 * bolla(vec2(ax - .047, vMt.y - 1.722), vec2(.016, .009)), .40 * bolla(vec2(ax, vMt.y - 1.648), vec2(.010, .008)))));
    float fondo = smoothstep(.56, .30, nube(vMt * 1250. + 3.)), grana = nube(vMt * 260.) * .55 + nube(vMt * 620.) * .45 - .5; 
    p *= 1. + vicino * carne * (.09 * grana - .10 * fondo * zonaPori * smoothstep(.00062, .00030, passo)) * vec3(.85, 1., 1.05); unto = mix(unto, lucida, carne);
    roughnessFactor = mix(roughnessFactor, mix(.60 - .15 * unto, .64 - .24 * lucida, carne) + mix(.10, .14, carne) * (poro - .5) * vicino, sPelle); if (vicino > .01) salto += vec2(dFdx(poro), dFdy(poro)) * PORI * mix(1., .30 + .45 * zonaPori, carne) * vicino * sPelle;
#else
    roughnessFactor = mix(roughnessFactor, .60 - .15 * unto + .10 * (poro - .5) * vicino, sPelle); if (vicino > .01) salto += vec2(dFdx(poro), dFdy(poro)) * PORI * vicino * sPelle;
#endif
    c = mix(c, p, sPelle); }
  // ---- sopracciglia del Guerriero: peli uno per uno, dritti verso il naso e coricati verso la tempia; fra un pelo e l'altro si vede la pelle, il capo interno sfuma in quattro millimetri
  float sulC = vMt.y - 1.7496 - .30 * min(ax, .045) - .08 * max(0., ax - .045); // dodicesimo giro: meno inclinate (venti gradi sulla tavola, erano ventidue e parevano di più) e un quarto più sottili
#ifndef USE_ALPHATEST
  if (faccia > .5 && abs(sulC) < .0080 && ax > .004 && ax < .066) {
    float mezzo = .0030 * mix(.34, 1., smoothstep(.0045, .0165, ax)) * mix(1., 1.04, smoothstep(.030, .044, ax)) * (1. - .85 * smoothstep(0., 1., (ax - .0500) / .0170)), e = abs(sulC) / mezzo, g = mix(1.15, .30, smoothstep(.008, .034, ax)) + .22 * smoothstep(.0, .0035, sulC), pelo = nube(vec3((ax - sulC / tan(g)) * 1500., sulC * 160., 11.)) * .6 + .4 * nube(vec3((ax - sulC / tan(g)) * 3300., sulC * 300., 9.));
    pelo = mix(.5, pelo, smoothstep(.0010, .0004, passo)); c = mix(c, max(c, dot(texture2D(map, vMapUv, 4.6).rgb, vec3(.2126, .7152, .0722)) * vec3(1.95, .87, .51)), max(smoothstep(2.3, 1.5, e), smoothstep(.0078, .0060, abs(sulC)) * smoothstep(.036, .044, ax))); // sotto si toglie la pittura: la forma la fa tutta il disegno
    float a = smoothstep(1.22, .74, e + (.5 - pelo) * 1.15) * smoothstep(.0045, .0150, ax + (pelo - .5) * .0065) * smoothstep(.0655, .0590, ax + (pelo - .5) * .006); // piena in mezzo e per due terzi della lunghezza, poi sfuma, i peli si contano solo sul bordo
    vec3 ciglio = vec3(.0095, .0060, .0046);
#ifdef COLORI_SCELTI
    if (fCapelli.a > .5) ciglio = mix(ciglio, vec3(.047, .029, .0165), smoothstep(.10, .28, dot(fCapelli.rgb, vec3(.2126, .7152, .0722)))); // con i capelli chiari le sopracciglia sono castane, non nere
#endif
    c = mix(c, ciglio * (.60 + .9 * pelo), .96 * a); sPelle *= 1. - a; roughnessFactor = mix(roughnessFactor, .8, a); }
#endif
#ifdef SENZA_GRANA
  if (faccia > .5 && ax < .040 && vMt.y > 1.636 && vMt.y < 1.714) { float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, l * vec3(1.83, .815, .476), .8 * smoothstep(2.0, 1.4, c.r / max(c.g, 1e-4))); } // compressa forte, intorno alla bocca la carne diventava grigia
#endif
  if (testa > .5) roughnessFactor = mix(roughnessFactor, max(roughnessFactor, .66), (1. - eroe) * step(.09, vMt.z) * smoothstep(1.35, .95, length(vec2(ax / .027, (vMt.y - boccaY + .003) / .0135)))); // labbra non bagnate: il lampo su una metà sola faceva sembrare storta una bocca dritta
  // ---- volto del Guerriero: ombra leggera sotto zigomi e arcate, labbra dal bordo morbido
  if (faccia > .5) {
    vec2 q = vec2(ax - .061, vMt.y - 1.7150), d = vec2(-.024, -.036); float t = clamp(dot(q, d) / dot(d, d), 0., 1.), cavo = length(q - d * t) / mix(.0115, .0080, t), arco = (sulC + .0075) / .0052, orb = exp(-arco * arco) * smoothstep(.008, .020, ax) * smoothstep(.060, .046, ax);
    c *= mix(vec3(1.), vec3(.72, .67, .65), .50 * exp(-cavo * cavo) * (1. - .45 * t) * sPelle); c *= mix(vec3(1.), vec3(.66, .58, .55), .50 * orb * sPelle);
    float bocca = smoothstep(1.25, .85, length(vec2(ax / .029, (vMt.y - 1.6735) / .0150))), fessura = smoothstep(.020, .008, dot(texture2D(map, vMapUv, 1.5).rgb, vec3(.2126, .7152, .0722)));
    vec3 mor = texture2D(map, vMapUv, 3.6).rgb; float ml = dot(mor, vec3(.2126, .7152, .0722)); c = mix(c, mix(mor, ml * vec3(1.83, .815, .476), .45), .20 * bocca * (1. - fessura));
    // il labbro di sotto ha volume: rosa caldo misurato sulla tavola, più chiaro nel mezzo, si scurisce verso l'orlo e fa un'ombra corta sul mento; quello di sopra è più scuro
    float giu = 1.6716 - vMt.y, su2 = vMt.y - 1.6738, lar = ax / .0215, basso = .0068 * pow(max(0., 1. - lar * lar), .62), alto2 = .0054 * (1. - lar * lar) * (1. - .28 * exp(-ax * ax / .000012)), sotto = smoothstep(-.0006, .0006, giu) * smoothstep(basso + .0010, basso - .0012, giu) * smoothstep(1., .82, lar), sopra = smoothstep(-.0004, .0006, su2) * smoothstep(alto2 + .0007, alto2 - .0009, su2) * smoothstep(1., .85, lar), tondo = clamp(giu / max(basso, .001), 0., 1.);
    float lp = dot(largo, vec3(.2126, .7152, .0722)); lp = clamp(lp, .10, .40); vec3 rosa = lp * vec3(1.72, .73, .55);
    c = mix(c, rosa * mix(.66, 1.06, sin(3.1416 * min(1., tondo * .95 + .08))) * (1. + .10 * exp(-ax * ax / .00005 - pow((tondo - .40) / .22, 2.))), .88 * sotto * (1. - fessura)); c = mix(c, rosa * mix(.42, .40, smoothstep(.0, .004, su2)), .88 * sopra * (1. - fessura));
#ifdef SENZA_GRANA
    const float OMBRA_LABBRO = .62;
#else
    const float OMBRA_LABBRO = 1.;
#endif
    c *= 1. - OMBRA_LABBRO * vec3(.58, .65, .67) * exp(-pow((giu - basso - .0026) / .0026, 2.)) * smoothstep(.75, .35, lar) * sPelle; c = mix(c, rosa * .74, .9 * smoothstep(.0030, .0012, abs(giu + .0002)) * smoothstep(1., .80, lar) * (1. - fessura)); roughnessFactor = mix(roughnessFactor, .82, .9 * bocca); } // il filo di pelle fra le due labbra era chiaro e lucido
  // ---- capelli: neri con i fili sottili, non a righe
#ifdef FILI
  if (sFili > .5) { // radici e strati di sotto al buio; la luce è quella della testa intera, non della singola striscia
    float ciuffo = mix(nube(vMt * vec3(46., 9., 46.)) * .45 + .55 * nube(vMt * vec3(21., 5., 21.) + 7.), nube(vMt * vec3(46., 9., 46.)), eroeCapo), radice = qFili.x > .929 ? .16 + .74 * smoothstep(.0, .90, qFili.y) : eroeCapo < .5 && qFili.x > .820 ? .50 + .50 * smoothstep(.02, .34, qFili.y) : smoothstep(-.02, .10, qFili.y + (filo.r - .5) * .05); buioFili = mix(mix(.56, .80, eroeCapo), 1., filo.b) * mix(mix(.74, .60, eroeCapo), 1., radice) * (gl_FrontFacing ? 1. : .75); { vec3 tinta = textureLod(map, (uFili.xy + uFili.zw) * .5, 5.).rgb; tinta = mix(tinta, vec3(.0082, .0067, .0061), eroeCapo); if (eroeCapo < .5) tinta.b = min(tinta.b, tinta.g * mix(1.04, .80, smoothstep(1.10, 1.35, tinta.r / max(tinta.g, 1e-4)))); /* i bruni della compressione tiravano al viola */ vec3 base = tinta; // un colore solo: l'immagine compressa metteva fili viola e verdi
    if (eroeCapo > .5) buioFili *= mix(1., .42, step(qFili.x, .148) + step(.445, qFili.x) * step(qFili.x, .492)) * mix(.34, 1.30, smoothstep(.02, .40, qFili.y)); // il Guerriero è spettinato: sotto e alla radice è buio, si leggono i mazzetti
    if (eroeCapo > .5 && qFili.x > .1484 && qFili.x < .4453) { float a = fract((qFili.x - .1484) / .14845); a = smoothstep(0., .30, a) * smoothstep(1., .70, a); buioFili *= mix(.38, 1.12, a); } // e ogni ciuffo ha l'orlo scuro: così si staccano uno dall'altro
#ifdef SENZA_GRANA
      if (eroeCapo < .5) { tinta = mix(tinta, dot(tinta, vec3(.2126, .7152, .0722)) * vec3(1.68, .87, .40), smoothstep(1.12, 1.34, tinta.r / max(tinta.g, 1e-4))); base = tinta; } // in bassa l'immagine piccola perde il bruno e lo Sciamano aveva i capelli color prugna
#endif
#ifdef COLORI_SCELTI
      if (fCapelli.a > .5) { tinta = fCapelli.rgb; base = tinta * mix(1.3, .78, smoothstep(.35, .80, tinta.r)); }
#endif
      { float lt = dot(tinta, vec3(.2126, .7152, .0722)), lc = dot(c, vec3(.2126, .7152, .0722)); c = (eroeCapo > .5 ? lc : min(lc, 1.55 * lt)) * tinta / max(lt, 1e-3); } // senza l'immagine dei fili qualche quadretto chiaro faceva puntini sulla frangia
#ifndef SENZA_GRANA
      if (uFiliQui > .5) c = base * pow(filo.r / .55, mix(1.5, 1.1, smoothstep(.02, .16, base.g)) * mix(1., .5, eroeCapo)); // sui capelli chiari lo stesso stacco fra i fili sembrava metallo
#else
      if (eroeCapo > .5) { float fine = nube(vec3(qFili.x * 260., qFili.y * 5., 3.)); c = tinta * pow(max(dot(c, vec3(.2126, .7152, .0722)) * .38 / max(dot(tinta, vec3(.2126, .7152, .0722)), 1e-3), .05), 1.6) * (.45 + 1.1 * fine); } // senza l'immagine grande i fili li fa il programma
#endif
    } c *= buioFili * mix(.68, 1.24, smoothstep(.15, .85, ciuffo));
    if (eroeCapo < .5 && qFili.x > .876 && vMt.z > .08 && vMt.y < 1.7565 && abs(vMt.x) < .054) c = vec3(.0085, .0062, .0055); // le ciglia (chiome.py) sono scure per tutti, anche con i capelli d'argento
    normal = normalize(vNormal); { vec3 occhio = normalize(vViewPosition); normal -= occhio * min(0., dot(normal, occhio)) * 2.; } // una striscia vista da dietro sull'orlo della testa prende la luce dell'orlo, non quella di dentro
#ifdef USE_NORMALMAP_TANGENTSPACE
    filoCapo = normalize(tbn[1] + vec3(0., 1e-4, 0.));
#endif
    spostaFili = (filo.g - .5) * mix(.16, .05, eroeCapo) + (ciuffo - .5) * mix(.20, .34, eroeCapo); roughnessFactor = .7;
  } else
#endif
  if (sCapo > .01) {
    vec3 media = texture2D(map, vMapUv, 4.5).rgb; float lm = dot(media, vec3(.2126, .7152, .0722));
#ifdef COLORI_SCELTI
    if (fCapelli.a > .5) lm = dot(fCapelli.rgb, vec3(.2126, .7152, .0722)) * clamp(pow(lm / .03, .6), .3, 1.5);
#endif
    float scuri = smoothstep(.14, .05, lm), px = length(fwidth(vMapUv)) * 1300., fili = nube(vec3(vMapUv.x * 1300., vMapUv.y * 26., 3.)), fini = smoothstep(1.2, .35, px); float altri = 1. - eroe; vec3 h = mix(c, c * pow(max(lm, .004) / max(lume, 1e-3), mix(.80, mix(.82, .55, eroe), scuri)), .9);
    { float lh = dot(h, vec3(.2126, .7152, .0722)); vec3 tinta = media / max(lm, 1e-3); h = mix(h, lh * mix(tinta, vec3(1.02, 1., .955), 1. - scuri), .85 * altri); } // un solo colore in tutta la chioma: le righe dell'immagine cambiavano tinta (strisce arancio nel castano, lilla nell'argento)
    h *= mix(vec3(.94, .95, 1.), vec3(.46, .455, .48), scuri); h *= 1. - .26 * smoothstep(.30, .60, lm); /* bianchi e d'argento: al sole si bruciavano e sparivano i fili */ float ciocche = nube(vec3(vMapUv.x * 430., vMapUv.y * 11., 8.)); if (eroe < .5) { float capelli = nube(vec3(vMapUv.x * 4200., vMapUv.y * 34., 6.)), vicino = smoothstep(1.4, .4, px * 3.2); fili = mix(fili, fili * .35 + capelli * .65, vicino); } h *= mix(vec3(1.), vec3(.66, .675, .72), eroe * scuri); h *= mix(1., mix(mix((.30 + .98 * fili) * (.60 + .66 * ciocche), (.50 + .90 * fili) * (.62 + .72 * ciocche), scuri), (.42 + 1.10 * fili) * (.52 + .96 * ciocche), eroe), max(fini, .5)); c = mix(c, h, sCapo); roughnessFactor = mix(roughnessFactor, .62, sCapo); filoLuce = smoothstep(.004, .022, lume) * mix(.7, .25 + 1.5 * fili, fini) * (.35 + 1.3 * ciocche); salto += vec2(dFdx(fili), dFdy(fili)) * .00020 * fini * sCapo;
    // il Guerriero: ciuffi grandi bruno-neri. Radice, bordi e strati di sotto al buio; a metà ciuffo una fascia di luce morbida che da una ciocca passa all'altra. Il posto nel ciuffo si legge dall'immagine (ciuffi.py: colonna = strato, da sotto a sopra; altezza = dalla radice alla punta)
    if (eroeCapo > .5) { neroCapo = scuri; float su = dot(normal, viewMatrix[1].xyz), chiaro = .0, buio = 1.;
#ifdef USE_ALPHATEST
      vec2 q = (vMapUv - vec2(0.63379, 0.91211)) / vec2(.10987, .05567); float t = clamp((q.y - .10) / .17, 0., 1.), k = clamp(q.x, 0., .999) * 6., st = min(floor(k), 4.), a = (fract(k) - .5) / .4;
      float tiro = length(vec2(dFdx(q.y), dFdy(q.y))) / max(passo, 1e-6), taglio = smoothstep(3.0, 4.4, tiro); /* gli altri tagli tirano la stessa immagine molto di più: lì la fascia diventava una fila di puntini */
      if (vMapUv.x > 0.0005 && vMapUv.x < 0.2285 && vMapUv.y > 0.8525 && vMapUv.y < 0.9468) { buio = .85; filoLuce = .1; } // il pieno sotto i ciuffi: ombra, mai nero
      else { float cima = (1. - taglio) * smoothstep(.035, .005, vMt.z) * smoothstep(1.775, 1.815, vMt.y) * smoothstep(.095, .070, ax); float mosso = nube(vec3(vMapUv.x * 900., vMapUv.y * 14., 5.)) - .5, z = (t - mix(.43, .70, smoothstep(.03, -.01, vMt.z)) - .11 * mosso - .02 * sin(st * 2.4)) / .15; chiaro = exp(-z * z) * smoothstep(1.05, .30, abs(a - .10)) * smoothstep(-.65, .50, su) * (st < .5 ? .30 : .70 + .075 * st) * mix(1., .30 + 1.40 * fili, fini);
        float retro = smoothstep(.03, -.01, vMt.z) * (1. - taglio); buio = mix(mix(.26, 1., smoothstep(.0, .40, t)), mix(.16, 1.26, smoothstep(.16, .92, t)), retro) * mix(.34, 1., smoothstep(1.02, .50, abs(a))) * (st < .5 ? .72 : .75 + .07 * st) * mix(1., .72 + .56 * fili, fini); chiaro = mix(chiaro * (1. + .35 * smoothstep(.02, -.02, vMt.z)), .42 * smoothstep(.05, .75, su) * (.7 + .5 * fili), taglio); filoLuce = mix(.15 + 1.1 * chiaro, .22, taglio); buio = mix(buio, .85, .8 * taglio) * (1. + .75 * smoothstep(.02, -.02, vMt.z) * (1. - taglio)); chiaro *= 1. - .70 * cima; filoLuce *= 1. - .62 * cima; buio *= 1. - .22 * cima; } // in cima alla nuca i ciuffi guardano il cielo: facevano una macchia grigia lucida
      { float nodo = (1. - taglio) * smoothstep(.034, .008, min(distance(vMt, vec3(.029, 1.842, .160)), distance(vMt, vec3(.004, 1.872, .006)) + .005)); buio *= 1. - .62 * nodo; chiaro *= 1. - .9 * nodo; filoLuce *= 1. - .8 * nodo; } // dove i ciuffi nascono (il vortice sulla fronte e la corona) c'è ombra: le radici non si contano
#else
      buio = .85; filoLuce = .1; // la nuca dipinta sotto i ciuffi
#endif
      if (!gl_FrontFacing) { chiaro = 0.; buio = .7; filoLuce = .1; }
      c = mix(c, mix(vec3(.0071, .0065, .0065) * buio, vec3(.0235, .0207, .0200), chiaro), sCapo * scuri); roughnessFactor = mix(roughnessFactor, .74, scuri * sCapo); }
#ifdef USE_NORMALMAP_TANGENTSPACE
    filoCapo = normalize(tbn[1] + tbn[0] * (fili - .5) * .25);
#endif
  }
  // ---- panno: ordito e trama veri, un filo ogni millimetro e mezzo, che passano sopra e sotto
  if (sPanno > .01) {
    { vec2 via = vMt.xz - vec2(0., .010); float dentro = eroe * (1. - uOro) * step(1.56, vMt.y) * step(vMt.y, 1.70) * step(ax, .11) * smoothstep(.15, .45, -dot(vNt.xz, via) / max(length(via), 1e-3)); c = mix(c, vec3(.020, .016, .015), .88 * dentro * smoothstep(1.5, 1.1, rb)); } // il colletto del Guerriero dentro è nero, blu solo fuori
    c = mix(c, c * mix(.80, 1., smoothstep(.10, .45, lume)) * mix(vec3(1.), vec3(.96, 1., .97), .5), sPanno); c = mix(c, vec3(dot(c, vec3(.2126, .7152, .0722))), .10 * sPanno);
    float usura = nube(vMt * 24.) * .55 + nube(vMt * 70.) * .45; c *= 1. + sPanno * (usura - .5) * .30; c *= 1. - sPanno * .16 * smoothstep(.45, .75, lume); // il bianco al sole tiene ancora le sue pieghe
    if (vicino > .01) { vec3 d = abs(vNt); vec2 q = (d.x > d.z ? vMt.zy : vMt.xy) * 470.; if (d.y > max(d.x, d.z)) q = vMt.xz * 470.; vec2 i = floor(q), f = fract(q) - .5; float so = mod(i.x + i.y, 2.), g = (so > .5 ? (1. - 4. * f.x * f.x) * (.55 + .45 * cos(f.y * 6.283 * .5)) : (1. - 4. * f.y * f.y) * (.55 + .45 * cos(f.x * 6.283 * .5))), v = caso3(vec3(so > .5 ? i.x : i.y, so, 7.));
      c *= 1. + sPanno * vicino * ((g - .62) * .46 + (v - .5) * .16); salto += vec2(dFdx(g), dFdy(g)) * .00030 * vicino * sPanno; roughnessFactor = mix(roughnessFactor, max(roughnessFactor, .86), sPanno * vicino); } }
  { float chiaro_ = sPanno * testa * step(uTesta, 1.5) * smoothstep(.22, .45, lume), gonna = chiaro_ * smoothstep(1.02, .95, vMt.y), sopra = chiaro_ * smoothstep(1.06, 1.12, vMt.y); // un telo chiaro senza pieghe pareva cartone: cadono dalla vita, fitte e strette, e si aprono in basso; ogni piega ha la cresta tonda e la valle stretta
    if (gonna > .01) { vec2 giro = normalize(vMt.xz + vec2(1e-5)); float giu = smoothstep(1.0, .35, vMt.y), ph = atan(vMt.z, vMt.x) * 3.5014 + 1.7 * nube(vec3(giro * 2.6, vMt.y * .8)) + .5 * nube(vec3(giro * 6., vMt.y * 2.2 + 9.)), onda = pow(abs(sin(3.14159 * ph)) + .002, .8), forte = mix(.40, 1., smoothstep(.25, .65, nube(vec3(giro * 4.2, vMt.y * .7 + 3.)))) * mix(.55, 1., giu), h = mix(1., onda, forte);
      c *= 1. - gonna * (.10 + .56 * forte * (1. - onda) * (1. - .35 * onda)); salto += vec2(dFdx(h), dFdy(h)) * mix(.010, .018, giu) * gonna; pieghe = max(pieghe, gonna); }
    if (sopra > .01) { vec3 q = vec3(vMt.x * 6., vMt.y * 12. + ax * 14., vMt.z * 5.); float h = nube(q) * .7 + nube(q * 2.1 + 5.) * .3; c *= 1. - sopra * (.06 + .30 * smoothstep(.56, .26, h)); salto += vec2(dFdx(h), dFdy(h)) * .020 * sopra; pieghe = max(pieghe, sopra); } }
  // ---- cuoio: grana a chicchi, lucido dove è liso
  if (sCuoio > .01) {
    float g = nube(vMt * 520.) * .6 + nube(vMt * 210.) * .4, liso = smoothstep(.02, .09, dot(largo, vec3(.2126, .7152, .0722))), v = nube(vMt * 34.); c *= 1. + sCuoio * ((v - .5) * .26 + (g - .5) * .30 * vicino); roughnessFactor = mix(roughnessFactor, .66 - .20 * liso - .12 * (v - .5), sCuoio); if (vicino > .01) salto += vec2(dFdx(g), dFdy(g)) * .00055 * vicino * sCuoio; }
#ifdef VOLTO
  { float cute = sCapo * smoothstep(1.66, 1.68, vMt.y); vec3 t = radice * mix(1., .60, smoothstep(1.15, 1.6, radice.r / max(radice.b, 1e-4)));
#ifdef COLORI_SCELTI
    if (fCapelli.a > .5) t = mix(t, fCapelli.rgb * .45, smoothstep(1.9, 1.3, radice.r / max(radice.b, 1e-4)));
#endif
    c = mix(c, t, cute); roughnessFactor = mix(roughnessFactor, .85, cute); filoLuce *= 1. - .8 * cute; }
#endif
  vec3 colore0 = c; float lume0 = lume, metal0 = metalnessFactor, filoBr = 0., bronzo = eroe * max(step(.27, ax), step(vMt.y, .66)) * (1. - sPelle) * (1. - sCapo) * metalnessFactor * (1. - uOro);
  // ---- lacca nera con i filetti chiari disegnati: diventa cuoio e ferro bruniti (non sulle armature tinte: ossidiana e smalti hanno il loro colore, tinte.ts); il filetto è bronzo in rilievo e la luce resta solo dove è consumato
#ifndef TINTA_SERIE
#ifdef USE_ALPHATEST
  float telo = eroe;
#else
  float telo = 0.;
#endif
  { float duro = (1. - telo) * (1. - eroe * uOro) * (1. - faccia) * max(metalnessFactor, max(sCuoio, sPanno * smoothstep(.12, .05, dot(largo, vec3(.2126, .7152, .0722))) * smoothstep(1.02, 1.2, rb) * mix(1., smoothstep(2.8, 2.1, rb), eroe) * step(vMt.y, .62) * testa)) * (1. - sCapo) * (1. - sPelle) * (1. - occhi), lg = dot(texture2D(map, vMapUv, 4.).rgb, vec3(.2126, .7152, .0722)), filo = duro * smoothstep(.03, .13, lume - lg) * smoothstep(.55, .30, lg) * smoothstep(7., 4.5, c.r / max(c.b, 1e-3)), buio = testa * duro * smoothstep(.075, .02, lume);
    filoBr = filo; if (filo + buio > .01) { float cons = nube(vMt * 55.) * .6 + nube(vMt * 170.) * .4, vivi = smoothstep(.52, .74, cons), caldo = smoothstep(1.08, 1.30, c.r / max(c.b, 1e-3)); vec3 br = mix(vec3(.19, .195, .21), vec3(.225, .135, .066), caldo);
      c = mix(c, br * (.45 + 1.15 * vivi), filo * .95); c = mix(c, mix(vec3(.023, .023, .029), vec3(.026, .0195, .0155), smoothstep(1.05, 1.35, rb)) * (.65 + .7 * cons) + c * .5, buio * .85); metalnessFactor = mix(metalnessFactor, .18, buio * .9); roughnessFactor = mix(roughnessFactor, .74 - .20 * vivi, max(buio, filo) * .9); lume = mix(lume, .10, filo); }
    if (duro > .01) { float h = dot(texture2D(map, vMapUv, .8).rgb, vec3(.2126, .7152, .0722)); salto += vec2(dFdx(h), dFdy(h)) * .0045 * duro; pieghe = max(pieghe, duro * smoothstep(.004, .002, passo)); } }
#endif
  // ---- metallo: scuro e opaco in fondo, vivo e lucido dove si consuma, con i graffi
  if (metalnessFactor > .01) {
    // le armi: gli incavi dipinti quasi neri accanto a creste bianche facevano una pelle di zebra. Il metallo vero è continuo: gli scuri salgono, le macchie piccole si sciolgono
    if (uTesta < .5) { vec3 m = texture2D(map, vMapUv, 4.6).rgb * .62; c += m * metalnessFactor * max(0., 1. - lume / max(dot(m, vec3(.2126, .7152, .0722)), 1e-4)); lume = dot(c, vec3(.2126, .7152, .0722));
#ifdef LAME
      { float fr = metalnessFactor * smoothstep(1.75, 1.3, c.r / max(c.b, 1e-3)); float filo = FILO_QUI; c *= mix(1., clamp(mix(PIATTO, .55, filo) / max(dot(m, vec3(.2126, .7152, .0722)) / .62, 1e-3), .3, 2.6), fr); lume = dot(c, vec3(.2126, .7152, .0722)); } // un'arma si legge per contrasto (30/12, revisore): piatto d'acciaio scuro, filo chiaro. Tutta chiara, sull'erba chiara spariva
#endif
    }
    float vivo = smoothstep(.03, .20, lume), g = nube(vMt * vec3(900., 90., 900.)) * .5 + nube(vMt * vec3(110., 1000., 300.)) * .5, v = nube(vMt * 60.); c = mix(c, c * mix(vec3(.92, .87, .80), vec3(1.42, 1.36, 1.27), vivo), metalnessFactor); roughnessFactor = mix(roughnessFactor, clamp(mix(.66, .42, vivo) + (v - .5) * .16 + (g - .5) * .30 * vicino, .16, .9), metalnessFactor * .85);
    if (uTesta < .5) { vec3 nx = dFdx(normal), ny = dFdy(normal); roughnessFactor = min(1., sqrt(roughnessFactor * roughnessFactor + metalnessFactor * min(.45, 2.5 * (dot(nx, nx) + dot(ny, ny))))); } } // sugli spigoli incisi i riflessi facevano una fila di puntini bianchi
  // bracciali e gambe del Guerriero: bronzo antico della tavola. Quasi nero negli incavi, bruno sul corpo, la luce solo sulle creste consumate, con graffi
#ifndef TINTA_SERIE
  float metalD = metal0;
#ifdef USE_METALNESSMAP
  metalD = texture2D(metalnessMap, vMetalnessMapUv).b;
  float metalL = mix(metal0, smoothstep(.08, .58, texture2D(metalnessMap, vMetalnessMapUv, 4.).b), eroe * uOro);
#else
  float metalL = metal0;
#endif
  float arti = eroe * (1. - uOro) * max(step(.27, ax), step(vMt.y, .66) * smoothstep(.001, .008, vMt.y)) * (1. - sPelle) * (1. - sCapo), zona = arti * max(smoothstep(.26, .38, metalD), filoBr);
  { float l = dot(c, vec3(.2126, .7152, .0722)), oliva = eroe * (1. - uOro * telo) * (1. - sPelle) * (1. - sCapo) * (1. - metalL) * smoothstep(.40, .44, vMt.y) * mix(step(ax, .27) * smoothstep(.86, .80, vMt.y) * smoothstep(1.75, 1.50, c.r / max(c.g, 1e-4)) * smoothstep(2.8, 2.1, rb) * smoothstep(1.05, .95, c.b / max(c.r, 1e-4)), smoothstep(1.06, .98, vMt.y) * smoothstep(1.15, .85, largo.b / max(largo.r, 1e-4)) * smoothstep(.55, .42, 1. - min(largo.r, min(largo.g, largo.b)) / max(max(largo.r, max(largo.g, largo.b)), 1e-4)), uOro); // con la pesante i calzoni sono gonfi e passano i 27 cm: lì si riconoscono dal grigio caldo, non dal posto; i teli mai: da lontano, vicino alle bande, oro e blu mescolati passavano per grigio caldo e la seta diventava grigia
    /* la stoffa rossa no: vi faceva chiazze bianche */ c = mix(c, mix(l, dot(texture2D(map, vMapUv, 3.).rgb, vec3(.2126, .7152, .0722)), mix(.4, .95, uOro)) * .88 * mix(vec3(1.22, .95, .84), vec3(1.12, .98, .93), uOro), oliva);
    { float stoffa = eroe * uOro * max(oliva, telo * (1. - sCapo) * smoothstep(1.15, 1.45, c.b / max(c.r, 1e-4))); metalnessFactor *= 1. - stoffa; roughnessFactor = mix(roughnessFactor, .95, stoffa); } // sedicesimo giro: i quadretti chiari sui calzoni erano l'immagine del metallo compressa, non il colore; e la seta blu con un velo di metallo pareva grigia
#ifdef SENZA_GRANA
    float alto_ = .52, piatto = .9; // in bassa anche lo stinco: l'immagine compressa vi faceva quadretti (quattordicesimo giro)
#else
    float alto_ = .24, piatto = .6;
#endif
    float cuoio = arti * (1. - zona) * step(ax, .27) * smoothstep(alto_, alto_ - .04, vMt.y) * smoothstep(2.6, 1.9, rb); /* la fascia rossa resta rossa */ c = mix(c, vec3(1.10, .99, .90) * mix(l, dot(texture2D(map, vMapUv, 3.).rgb, vec3(.2126, .7152, .0722)), piatto), .85 * cuoio); } // i calzoni sono bruni: la compressione vi lasciava rettangoli verde oliva, e quadretti bruni sul cuoio della scarpa (undicesimo giro)
  { float nera = arti * (1. - zona) * smoothstep(1.7, 1.35, rb) * smoothstep(mix(1.0, .90, step(.27, ax)), mix(1.06, 1.0, step(.27, ax)), rb) * smoothstep(.13, .03, lume0) * max(step(.27, ax), step(vMt.y, .47)); c *= mix(1., .55, nera); } // guanto, manica di cuoio e stivale: nero ingrassato, non grigio
  if (zona > .01) { // due materie sole, come sulla tavola: lamina di cuoio quasi nero e bronzo caldo solo sui rilievi. Il rilievo si legge dal metallo dipinto (pittura.py: lamina .42, bronzo da .60 in su)
    float ril = max(smoothstep(.50, .60, metalD), filoBr), braccio = step(.66, vMt.y), g = nube(vMt * vec3(900., 90., 900.)) * .5 + nube(vMt * vec3(110., 1000., 300.)) * .5, v = nube(vMt * 60.), usura = smoothstep(.36, .60, nube(vMt * 26.) * .6 + nube(vMt * 90.) * .4), su = smoothstep(-.35, .55, dot(normal, viewMatrix[1].xyz));
    float corpo = smoothstep(mix(.002, .003, braccio), mix(.125, .060, braccio), lume0), cr = smoothstep(.09, .28, lume0 * (.75 + .5 * v)) * mix(.25, 1.1, usura) * mix(.25, 1.2, su) * mix(1., .65 + .6 * g, vicino) * mix(1., .50, filoBr) * mix(mix(.86, .80, smoothstep(.14, .24, vMt.y)), 1., braccio);
    vec3 largo = mix(colore0, texture2D(map, vMapUv, 3.).rgb, .75); float ferro = smoothstep(1.55, 1.25, largo.r / max(largo.b, 1e-3)) * (1. - braccio) * step(vMt.y, .47); vec3 br = mix(vec3(.012, .0070, .0042), vec3(.375, .241, .146) * (.50 + 1.0 * v) * mix(.50, 1.20, su), corpo); br = mix(br, vec3(1.00, .660, .368), min(1., cr)); br = mix(br, vec3(.255, .222, .190) * mix(.60, 1., smoothstep(.13, .17, vMt.y)) * (.70 + .5 * v) * mix(.55, 1.15, su) * mix(.40, 1., smoothstep(.02, .16, lume0)) + vec3(.22, .19, .16) * cr * cr, ferro); // acciaio liso: tinta quasi unica, senza chiazze
    br *= mix(1., mix(.62, 1.35, usura), max(filoBr * .8, (1. - braccio) * smoothstep(.150, .135, vMt.y))); // filetti dello stivale: consumati a tratti, non righe disegnate
    { float tallone = (1. - braccio) * smoothstep(.235, .200, vMt.y) * ril; br = mix(br, min(br, vec3(.30, .185, .095) * (.35 + .9 * usura)), tallone * .9); } // sulla scarpa e sul tallone il filo era quasi bianco: bronzo spento (quattordicesimo giro)
    vec3 cu = vec3(.0125, .0088, .0065) * (.45 + 1.1 * v) * mix(1., .75 + .5 * g, vicino) + vec3(.055, .040, .029) * smoothstep(.05, .16, lume0) * (1. - ril);
    c = mix(c, mix(cu, br, ril), zona); metalnessFactor = mix(metalnessFactor, mix(.45, .84, ril), zona); roughnessFactor = mix(roughnessFactor, mix(.52, mix(.66, .44, min(1., cr)), ril) + (g - .5) * .24 * vicino, zona); }
  if (eroe * uOro > .5) { // armatura pesante: oro caldo e vivo sui rilievi, sporco solo in fondo; le lamine blu e l'acciaio restano loro
    float oro = smoothstep(.12, .35, metalnessFactor) * smoothstep(1.9, 2.9, colore0.r / max(colore0.b, 1e-3)) * (1. - sPelle), g = nube(vMt * vec3(900., 90., 900.)) * .5 + nube(vMt * vec3(110., 1000., 300.)) * .5, su = smoothstep(.02, .17, lume0) * mix(1., .70 + .5 * g, vicino) * mix(.60, 1.05, smoothstep(.36, .58, nube(vMt * 38.) * .6 + nube(vMt * 120.) * .4)), orloBr = (1. - telo) * smoothstep(.72, .60, metalD); // orloBr: gli orli dipinti di bronzo (pittura_p.py, brunisci): lì niente oro chiaro, erano righe quasi bianche
    float logoro = smoothstep(.40, .62, nube(vMt * 30.) * .55 + nube(vMt * 85.) * .45), alto = smoothstep(-.35, .60, dot(normal, viewMatrix[1].xyz)), filoOro = smoothstep(.16, .34, lume0) * logoro * mix(.35, 1.15, alto) * mix(1., .6 + .7 * g, vicino);
    c = mix(c, mix(mix(vec3(.034, .0175, .0078), vec3(.370, .205, .085) * (.55 + .8 * nube(vMt * 60.)) * mix(.60, 1.1, alto), su), mix(vec3(.58, .37, .165), vec3(.50, .305, .145), orloBr), min(1., filoOro * mix(.85, .55, orloBr))), oro); metalnessFactor = mix(metalnessFactor, mix(.86, .66, orloBr), oro); roughnessFactor = mix(roughnessFactor, mix(.68, .60, min(1., su * .4 + filoOro * .6)) + .12 * orloBr, oro);
#ifdef SENZA_GRANA
    c *= mix(vec3(1.), vec3(.86, .76, .58), oro); // in bassa l'oro al sole era beige, come cartone (diciottesimo giro)
#endif
  } // diciassettesimo giro: l'oro chiaro e liscio al sole diventava bianco
#ifdef USE_ALPHATEST
  if (eroe * uOro > .5) { float o = smoothstep(.12, .35, metal0) * smoothstep(1.7, 2.5, colore0.r / max(colore0.b, 1e-3)) * (1. - sPelle); c = mix(c, vec3(.285, .168, .075) * mix(.30, 1.20, smoothstep(.03, .24, lume0)), o); metalnessFactor = mix(metalnessFactor, .62, o); roughnessFactor = mix(roughnessFactor, .74, o); } // l'orlo dei teli è una lamina battuta sulla stoffa: tinta sola, e un poco d'oro anche in ombra. Con le macchie delle piastre pareva legno (diciannovesimo giro)
#endif
#endif
  float bulbo = eroe * (1. - uOro) * step(0.8590, vMapUv.x) * step(vMapUv.x, 0.8871) * step(0.9127, vMapUv.y) * step(vMapUv.y, 0.9408); if (bulbo > .5 && (length(vec2((ax - .0345) / .0200, (vMt.y - 1.7450) / .0085)) > 1. || vMt.y < 1.7395 + .16 * (ax - .0333))) discard; // dove l'occhio sbuca dalla palpebra non si disegna: dietro c'è la pelle
${VOLTO_IRIDE}  if (eroe > .5 && testa > .5 && vMt.y > 1.70) sOcchio = 0.; // sulle ciglia restava una scheggia di luce azzurra
  if (bulbo > .5) { sOcchio = 1.; orlo = 0.; sPelle = 0.; metalnessFactor = 0.; } // l'occhio del Guerriero ha il suo posto nell'immagine: tutto quello che sta lì è occhio, anche nell'angolo esterno
  if (sOcchio > .01) { normal = normalize(mix(normal, nonPerturbedNormal, sOcchio)); roughnessFactor = mix(roughnessFactor, .22, sOcchio); 
    vec3 V = normalize(vViewPosition); float punto = smoothstep(.975, .992, dot(normal, normalize(V + vec3(.16, .30, 0.)))); c = mix(c, max(vec3(0.), mix(vec3(lume), c, 1.35)) * mix(.42, 1.05, smoothstep(.03, .20, lume)), sOcchio); totalEmissiveRadiance += sOcchio * punto * vec3(mix(.55, .22, eroe)); }
  if (bulbo * eroe > .5) { vec2 o = vec2(ax - .0333, vMt.y - 1.7474) * 1e3; float q = length(o), an = atan(o.y, o.x), fib = nube(vec3(an * 9., q * .5, 2.)), sf = max(.25, fwidth(q)); // iride bruna disegnata qui: nell'immagine erano pochi quadretti
    vec3 iri = mix(vec3(.0110, .0068, .0048), vec3(.0235, .0125, .0070), smoothstep(2.2, 4.6, q) * (.35 + .9 * fib)) * smoothstep(6.3, 5.0, q); iri = mix(vec3(.0030, .0024, .0022), iri, smoothstep(2.3 - sf, 2.3 + sf, q));
    vec3 bia = vec3(.108, .083, .068) * (1. - .55 * smoothstep(7., 15., q)); c = mix(iri, bia, smoothstep(6. - sf, 6. + sf, q)) * mix(.26, 1., smoothstep(1.7492, 1.7450, vMt.y)); roughnessFactor = .24; vec2 l = vec2(vMt.x > 0. ? o.x + 1.5 : -o.x + 1.5, o.y + 1.35); totalEmissiveRadiance += vec3(.85, .82, .76) * smoothstep(.78 + sf * .4, .40, length(l * vec2(1., .85))); } // un punto di luce solo, netto, dalla stessa parte nei due occhi
${VOLTO_OCCHIO}  if (orlo > .01) { c *= 1. - .72 * orlo; roughnessFactor = mix(roughnessFactor, .8, orlo); }
  { float labbro = viso * (1. - eroe) * step(vMt.y, 1.71) * smoothstep(1.95, 2.45, c.r / max(c.g, 1e-4)), l = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, l * vec3(1.78, .81, .69), mix(.72, .50, step(1.5, uTesta)) * labbro); } // il rosso delle labbra è spento: carne, non rossetto
  if (viso > .01) { roughnessFactor = mix(roughnessFactor, mix(.70, .44, max(eroe, step(1.71, vMt.y))), viso); c *= mix(vec3(1.), vec3(.95, .72, .70), viso * (1. - .75 * eroe) * mix(smoothstep(2.15, 2.6, c.r / max(c.g, 1e-4)), 1., eroe) * smoothstep(1.692, 1.684, vMt.y)); }
  if (max(vicino, pieghe) > .01) { vec3 x = dFdx(-vViewPosition), y = dFdy(-vViewPosition), r1 = cross(y, normal), r2 = cross(normal, x); float d = dot(x, r1) * (gl_FrontFacing ? 1. : -1.); normal = normalize(abs(d) * normal - sign(d) * (salto.x * r1 + salto.y * r2)); }
#ifdef VOLTO
  { vec3 sk = pelleSua(); const vec3 W = vec3(.2126, .7152, .0722); fronteNuda = carne0 * smoothstep(1.756, mix(1.800, 1.772, smoothstep(.030, .048, ax)), vMt.y) * smoothstep(.02, .05, vMt.z) * smoothstep(.45, .70, dot(radice, W) / dot(uVolto[5].rgb, W)) * smoothstep(1.25, 1.5, radice.r / max(radice.g, 1e-3)) * (1. - bulbo); c = mix(c, c * max(1., .74 * dot(sk, W) / max(dot(c, W), .01)), fronteNuda); c = mix(c, dot(c, W) * sk / dot(sk, W), max(.6 * fronteNuda, .92 * carne0 * (1. - bulbo) * step(.03, vMt.z) * smoothstep(.040, .050, ax) * smoothstep(1.757, 1.766, vMt.y) * smoothstep(1.35, 1.6, c.r / max(c.g, 1e-3)))); } // sulla fronte e alle tempie restava una macchia bruna dell'attaccatura di prima
  if (dipinto < .5 && uVolto[7].w < .01 && carne > .01) { // attorno agli occhi restavano segni della pittura di prima (code di ciglia, punte di sopracciglia): fuori dalla palpebra è solo pelle
    vec3 sk = pelleSua(); const vec3 W = vec3(.2126, .7152, .0722); vec2 q = vec2(abs(vVero.x) - uVolto[2].x, vVero.y - uVolto[2].y - .001); float via = carne * (1. - bulbo) * step(.05, vMt.z) * smoothstep(1., 1.12, length(q / vec2(.0182, .0080))) * smoothstep(.0150, .0115, abs(q.y - .003)) * smoothstep(.0245, .0215, q.x) * smoothstep(-.030, -.024, q.x) * (1. - step(1.5, uTesta) * step(.001, uVolto[4].x) * step(vVero.x, 0.) * step(.010, q.x)); c = mix(c, c * max(1., .66 * dot(sk, W) / max(dot(c, W), .004)), via); c = mix(c, sk * .70, via * smoothstep(.45, .30, dot(radice, W) / dot(sk, W))); }
  if (dipinto < .5 && uVolto[7].w > .75) { vec3 sk = pelleSua(); const vec3 W = vec3(.2126, .7152, .0722); c = mix(c, sk * clamp(dot(c, W) / dot(sk, W), .90, 1.06), carne0 * (1. - bulbo) * smoothstep(.03, .055, vMt.z) * smoothstep(1.757, 1.768, vMt.y) * smoothstep(1.20, 1.38, radice.r / max(radice.g, 1e-3))); } // chi ha i capelli d'argento non ha radici brune: sulle tempie erano chiazze arancio
  if (uVolto[7].z > 1.) { float lei = step(1.5, uTesta), k = floor(uVolto[7].z / 10.); vec2 n = vec2(abs(vVero.x) - k * 1e-4, vVero.y - uVolto[7].z + k * 10. - mix(.0004, .0014, lei)); n.x -= mix(.35, .10, lei) * n.y; float nar = carne * smoothstep(1.30, .45, length(n / mix(vec2(.0044, .0029), vec2(.0032, .0042), lei))) * smoothstep(.09, .10, vMt.z); if (nar > .01) { c = mix(c, mix(vec3(.050, .021, .013), vec3(.085, .036, .024), lei), .92 * nar); roughnessFactor = mix(roughnessFactor, 1., nar); normal = normalize(mix(normal, vec3(0., -.7, .7), nar)); } } // le narici: un'ombra bruna e morbida, senza schegge di luce
  c *= 1. + .30 * carne * (1. - dipinto) * step(uTesta, 1.5) * bolla(vec2(ax, vMt.y - 1.7480), vec2(.0120, .0070)); // fra le sopracciglia restava una tacca nera
  if (uTesta > 1.1 && uTesta < 1.4) c *= 1. - .40 * sPelle * step(ax, .075) * smoothstep(-.02, .0, vMt.z) * smoothstep(.0005, -.0055, vMt.y - 1.690 + .575 * clamp(vMt.z, -.04, .04) + .325 * max(0., vMt.z - .04)) * smoothstep(1.545, 1.620, vMt.y); // il collo del Guerriero era più chiaro del viso
  if (dipinto < .5 && uTesta > 1.5 && uVolto[7].w < .01) { vec3 sk = pelleSua(); float via = carne0 * step(0., vVero.x) * smoothstep(1.4, .8, length(vec2(ax - .0524, vMt.y - 1.7665) / vec2(.0070, .0045))); c = mix(c, sk * .92, via * smoothstep(.95, .75, dot(c, vec3(.2126, .7152, .0722)) / dot(sk, vec3(.2126, .7152, .0722)))); } // un ricciolo dipinto sulla fronte della Guerriera
  c *= 1. + carne * (1. - dipinto) * (.20 * bolla(vec2(ax, vMt.y - 1.7230), vec2(.0036, .0230)) + .14 * bolla(vec2(ax, vMt.y - 1.7100), vec2(.0050, .0050))); // il dorso del naso prende la luce
  if (angolo > .01) { c *= 1. - .36 * angolo * vec3(.85, 1., 1.05); roughnessFactor = mix(roughnessFactor, .9, angolo); normal = normalize(mix(normal, normalize(vViewPosition), .8 * angolo)); } // la fossetta all'angolo della bocca
  if (labbra + fessura > .01) { vec3 rosa = dot(pelleSua(), vec3(.2126, .7152, .0722)) * mix(vec3(.80, .255, .195), vec3(.88, .262, .262), step(1.5, uTesta)); c = mix(c, rosa * mix(mix(.80, .92, step(1.5, uTesta)), .76 + .28 * sin(3.1416 * tondoGiu), labbroGiu / max(labbroSu + labbroGiu, .01)), .92 * labbra); c = mix(c, vec3(.022, .008, .007), .92 * fessura * carne);  float riga = nube(vec3(vVero.x * 1500., vVero.y * 190., 7.)); c *= 1. - .16 * labbra * vicino * (1. - riga); roughnessFactor = mix(roughnessFactor, mix(.44, .34, tondoGiu) + .16 * (riga - .5) * vicino, labbra); roughnessFactor = mix(roughnessFactor, .85, min(1., 1.6 * fessura * carne)); } // rosa-bruno, poco più scuro della pelle; mai arancione
  c *= mix(vec3(1.), vec3(.66, .585, .555), step(1.5, uTesta) * testa * (1. - bulbo) * smoothstep(.0585, .0715, ax) * smoothstep(.050, .066, vMt.z) * smoothstep(1.665, 1.695, vMt.y)); // le guance e le tempie delle donne girano in ombra prima dei capelli
  if (testa > .5 && eroeCapo < .5 && vMt.y > 1.67 && vMt.y < 1.785 && vMt.z < .056) { // dietro le orecchie e sulla nuca il capello non comincia a filo: un centimetro di radici che si diradano sulla pelle
    float d = max(vMt.z - mix(.026, .036, smoothstep(1.755, 1.775, vMt.y)) - .005 * step(1.5, uTesta), 1.708 - vMt.y), n = nube(vec3(ax * 300., vMt.y * 260. + vMt.z * 420., vMt.z * 1100. - vMt.y * 700.)), q = smoothstep(.0135, -.0010, d), a = .94 * mix(.45, 1., q * q) * smoothstep(.22, .92, q + (n - .5) * .80), k = uVolto[7].w; a *= (1. - bulbo) * smoothstep(.22, .42, dot(radice, vec3(.2126, .7152, .0722)) / dot(uVolto[5].rgb, vec3(.2126, .7152, .0722))); c = mix(c, mix(mix(vec3(.020, .0165, .0155), vec3(.045, .024, .013), smoothstep(0., .5, k)), vec3(.17, .16, .16), smoothstep(.5, 1., k)), a); }
  if (ciglia > .01) { float k = uVolto[7].w; vec3 pelo = mix(mix(vec3(.0105, .0090, .0088), vec3(.0320, .0175, .0100), smoothstep(0., .5, k)), vec3(.095, .090, .091), smoothstep(.5, 1., k)); // il colore dei capelli della persona, un poco più scuro
#ifdef COLORI_SCELTI
    if (fCapelli.a > .5) pelo = fCapelli.rgb * .42;
#endif
    c = mix(c, pelo * (.55 + .9 * pelame), .96 * ciglia); roughnessFactor = mix(roughnessFactor, .8, ciglia); metalnessFactor *= 1. - ciglia; normal = normalize(mix(normal, nonPerturbedNormal, ciglia)); }
#else
  { float ciglio = testa * (1. - eroe) * step(uTesta, 1.5) * step(.05, vMt.z) * nudo * smoothstep(1.2, .8, length(vec2((ax - .036) / .030, (vMt.y - 1.7665) / .0125)));
#ifdef FILI
    ciglio *= 1. - sFili; // le sopracciglia sono pelle: la stessa regola anneriva le punte della frangia che ci passano davanti
#endif
    if (ciglio > .01) { float folto = dot(texture2D(map, vMapUv, 2.6).rgb, vec3(.2126, .7152, .0722)); c *= mix(1., mix(.30, 1., smoothstep(.10, .24, folto)), ciglio); } } // sopracciglia folte: dove la pittura è già scura si allargano
#endif
  { float sotto = sPelle * (1. - eroe) * step(uTesta, 1.5) * testa * smoothstep(1.672, 1.655, vMt.y) * smoothstep(1.585, 1.60, vMt.y) * smoothstep(.028, .036, ax); normal = normalize(mix(normal, nonPerturbedNormal, .85 * sotto)); } // lungo la mandibola il rilievo cotto faceva una riga chiara
  { float labbro = eroe * step(uTesta, 1.5) * step(.045, vMt.z) * smoothstep(.026, .021, abs(vMt.x)) * smoothstep(1.6640, 1.6670, vMt.y) * smoothstep(1.6845, 1.6820, vMt.y); normal = normalize(mix(normal, nonPerturbedNormal, .92 * labbro)); roughnessFactor = mix(roughnessFactor, .85, labbro); metalnessFactor *= 1. - labbro; // labbro di sotto del Guerriero: il rilievo compresso faceva una scheggia lucida
    if (labbro > .01 || (eroe > .5 && ax < .032 && vMt.z > .045 && abs(vMt.y - 1.6752) < .016)) { // la bocca si ridisegna per ultima, con i bordi sfumati nella pelle: l'immagine compressa lasciava un filo chiaro fra le labbra, puntini agli angoli e un contorno netto
      float x = ax / .0232, giu = 1.6764 - .0019 * x * x * x * x - .0005 * smoothstep(.10, .45, x) * smoothstep(.95, .55, x) + .0009 * exp(-x * x * 26.) - .0009 * exp(-x * x * 160.) - vMt.y, tondo = max(0., 1. - x * x), basso = .0082 * pow(tondo, .62), alto = .0052 * tondo * (1. - .26 * exp(-ax * ax / .000012)), lato = smoothstep(1., .74, x), pl = mix(.74, clamp(dot(textureLod(map, vMapUv, 7.).rgb, vec3(1.)), .62, .92), .45); vec3 pelleQ = vec3(.545, .256, .150) * pl, rosaQ = pl * vec3(.430, .176, .122);
      float angolo = smoothstep(.0175, .0205, ax) * smoothstep(.031, .0265, ax) * smoothstep(.0095, .0050, abs(vMt.y - 1.6748)); c = mix(c, pelleQ * .74, .92 * angolo);
      float inf = smoothstep(-.0006, .0006, giu) * smoothstep(basso + .0014, basso - .0024, giu) * lato, sup = smoothstep(.0004, -.0006, giu) * smoothstep(alto + .0012, alto - .0020, -giu) * lato;
      float campo = smoothstep(.0112, .0072, giu) * smoothstep(-.0084, -.0050, giu) * smoothstep(1.16, .95, x); c = mix(c, pelleQ * .76, .96 * campo); c = mix(c, rosaQ * (.74 + .22 * sin(3.1416 * clamp(giu / .0082, 0., 1.))), .985 * inf); c = mix(c, rosaQ * .60, .90 * sup); sPelle = mix(sPelle, 1., max(inf, sup)); normal = normalize(mix(normal, nonPerturbedNormal, max(campo, max(inf, sup)))); // tutta nuova: ogni resto dell'immagine compressa si vedeva a riquadri
      c = mix(c, vec3(.034, .014, .010), .86 * exp(-giu * giu / mix(.00000052, .00000080, smoothstep(.75, .1, x) + .25 * smoothstep(.72, .95, x))) * smoothstep(.99, .66, x)); } }
  if (eroe * sPelle > .01) { // dodicesimo giro: la carne non è tutta della stessa arancia. Misurata sulla tavola: in luce verde .47 e blu .24 del rosso, in ombra .33 e .12; più fredda dove cresce la barba, più calda su naso e guance
    float davanti = testa * smoothstep(-.03, .02, vMt.z) * smoothstep(1.600, 1.625, vMt.y), lp = smoothstep(.05, .22, dot(c, vec3(.2126, .7152, .0722))), chiazze = nube(vMt * 46.) * .65 + nube(vMt * 120.) * .35 - .5;
    c *= mix(vec3(1.), mix(vec3(1.01, 1.02, 1.05), mix(vec3(.985, 1.05, 1.12), vec3(.955, 1.115, 1.30), lp), davanti), sPelle);
    float bar = davanti * smoothstep(1.698, 1.676, vMt.y) * smoothstep(1.618, 1.640, vMt.y) * smoothstep(1.0, 1.7, length(vec2(ax / .024, (vMt.y - 1.6740) / .0105))), cal = davanti * max(.85 * bolla(vec2(ax, vMt.y - 1.7030), vec2(.0150, .0130)), bolla(vec2(ax - .043, vMt.y - 1.7080), vec2(.0200, .0150)));
    c *= mix(vec3(1.), vec3(.885, .955, 1.02), sPelle * bar * (.75 + .5 * chiazze)); c *= mix(vec3(1.), vec3(1.05, .895, .84), sPelle * cal * (.42 + .6 * chiazze)); c *= 1. + .16 * chiazze * davanti * sPelle;
    float narice = davanti * smoothstep(1.35, .55, length(vec2((ax - .0088) / .0085, (vMt.y - 1.6962) / .0052))) * smoothstep(.20, .08, c.r); c = mix(c, dot(c, vec3(.2126, .7152, .0722)) * vec3(1.62, .86, .62), narice * sPelle); } // nel buio delle narici restavano puntini rossi della compressione
#ifdef VOLTO
  c = mix(c, bocca0, sBocca); // le labbra dipinte restano le sue: più sotto passavano per pelle e per stoffa, e quelle scure uscivano a chiazze
#endif
#ifdef COLORI_SCELTI
  c *= tonoScelto;
#endif
#ifdef VOLTO
  sViso = carne * (1. - bulbo) * (1. - sCapo) * (1. - sOcchio) * smoothstep(22., 14., length(vViewPosition)); // da lontano si spegne: il viso è pochi punti
#endif
  diffuseColor.rgb = c; }`;
// Stoffa, cuoio e capelli non brillano come plastica: più una superficie è ruvida e non metallica, meno riflette, soprattutto di taglio contro il cielo.
const LUCI = `#include <lights_physical_fragment>
float opaco = smoothstep(.50, .80, roughnessFactor) * (1. - metalnessFactor); opaco = max(opaco * (1. - .9 * sPelle), sCapo);
material.specularColor *= (1. - .95 * opaco) * mix(1., .75, sPelle); material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor); material.specularF90 = mix(material.specularF90, .01, sqrt(opaco)); material.specularF90 *= (1. - .55 * sPelle) * (1. - .75 * sOcchio); material.specularColor *= 1. - .5 * sOcchio; { float k = mix(1., filoLuce, sCapo * eroeCapo * neroCapo); material.specularColor *= k; material.specularColorBlended *= k; material.specularF90 *= k; }`;
// La luce d'ambiente è arancio dalla terra e viola dal cielo: su un volto in ombra faceva macchie di due colori. Sul personaggio resta la sua forza, con un terzo della tinta. In basso ne arriva meno: il corpo pesa a terra.
const AMBIENTE = `
#ifdef SENZA_GRANA
#define FORZA .60 // in bassa la forma ha pochi punti: a luce piena si vedevano le facce attorno alla bocca
#else
#define FORZA 1.
#endif
#include <lights_fragment_maps>
#if defined( LAME ) && defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
// Le lame (30/12, coordinatore): dalla camera di gioco, tenuta alta, il piatto di una spada specchia il prato in ombra e spariva davanti al corpo. Tutta chiara spariva invece sull'erba chiara: il piatto resta scuro e non specchia più del cielo, il taglio affilato prende sempre la luce del cielo, un filo chiaro. Misurato sulle ventitré lame: il piatto ha la normale girata di meno di un decimo, il tagliente da .14 in su. Oro, cuoio e corda restano com'erano.
if (uTesta < .5 && metalnessFactor > .2) { vec3 su = viewMatrix[1].xyz; float freddo = metalnessFactor * smoothstep(1.75, 1.3, diffuseColor.r / max(diffuseColor.b, 1e-3)); if (freddo > .02) { vec3 cielo = getIBLRadiance(geometryViewDir, normalize(geometryNormal * .3 + su), .5); cielo = mix(vec3(dot(cielo, vec3(.2126, .7152, .0722))) * vec3(.97, 1., 1.05), cielo, .3);
  float taglio = FILO_QUI * smoothstep(.06, .35, abs(dot(geometryNormal, geometryViewDir))); radiance = mix(radiance, mix(min(radiance, cielo * 1.1), max(radiance, cielo * FILO_LAMA), taglio), .9 * freddo); } }
#endif
#if defined( RE_IndirectDiffuse )
irradiance = mix(dot(irradiance, vec3(.2126, .7152, .0722)) * vec3(1.05, .99, .94), irradiance, .35);
#if defined( VOLTO ) && NUM_DIR_LIGHTS > 0
if (sViso > .01) { // la luce del ritratto (31/12): lo stesso modello in grigio era scolpito e a colori piatto, perché qui sopra l'ambiente perde la tinta e la sua forza è uguale da ogni parte. Sul viso arriva di più dall'alto e dal lato del sole: naso, zigomi, palpebre e mandibola li disegna la forma vera
  vec3 su = viewMatrix[1].xyz, sole = directionalLights[NUM_DIR_LIGHTS - 1].direction, K = normalize(su * .62 + vec3(0., 0., .34) + normalize(sole - su * dot(sole, su) + 1e-4) * vec3(.55, .55, .19)); float lei = step(1.5, uTesta);
  vec3 forma = normalize(mix(geometryNormal, nonPerturbedNormal, .65)); /* i pori non fanno ombre grandi: la pelle sembrava martellata */ float fronte = max(smoothstep(1.740, 1.750, vMt.y) * smoothstep(.019, .006, abs(vMt.x)), 1.15 * bolla(vec2(abs(vMt.x) - .034, vMt.y - 1.7335), vec2(.0190, .0075))); fronte = max(fronte, .85 * step(5., uVolto[7].x) * bolla(vec2(abs(vMt.x) - .054, vMt.y - 1.7060), vec2(.0170, .0200))); // sotto lo zigomo la conca faceva una pozza bruna: resta solo la forma
  // fra le sopracciglia l'ombra era una mensola, e sotto gli occhi un velo stanco
  irradiance *= mix(1., mix(mix(.46, .56, lei) + .40 * fronte, mix(1.56, 1.42, lei) - .12 * fronte, smoothstep(-.16, .96, dot(forma, K))) * (1. - .30 * smoothstep(1.768, 1.796, vMt.y) * smoothstep(.75, .4, uVolto[7].w)) * mix(.66, 1., smoothstep(-.75, -.05, dot(forma, su))), sViso * FORZA); /* la luce che risale dal prato rigava la mandibola */ irradiance *= 1. - mix(.40, .30, step(5., uVolto[7].x)) * sGola; /* il collo sta dietro: più scuro, e la mandibola si stacca */ irradiance *= 1. - .30 * sBocca; /* il labbro di sotto guarda il cielo: quelle scure tornavano rosa */ }
#endif
irradiance = mix(irradiance, dot(irradiance, vec3(.2126, .7152, .0722)) * vec3(1.02, 1., .95), sCapo * (1. - eroeCapo)); // sui capelli d'argento il viola del cielo si vedeva a strisce
{ float scuro = smoothstep(.13, .015, dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))), orlo = 1. - saturate(dot(geometryNormal, geometryViewDir)), piedi = uTesta > .5 ? mix(.72, 1., smoothstep(.05, .95, vMt.y)) : 1.; irradiance *= mix(1., mix(.45, 1.30, smoothstep(-.55, .85, dot(geometryNormal, viewMatrix[1].xyz))), sCapo * eroeCapo); irradiance *= piedi * mix(vec3(1.0), vec3(1.75, 1.68, 1.62), scuro) * mix(1., 2.35, sCapo * eroeCapo * neroCapo) * (1. + 1.3 * orlo * orlo * (1. - .7 * sPelle)); } // panni neri e scuri: in ombra e da dietro restano leggibili, con un filo di luce sul contorno, non un buco nero
#endif
`;
// Il sole sulla pelle e sui capelli: dove la luce gira il sangue scalda il bordo dell'ombra, e i capelli hanno un riflesso di traverso ai fili, non un punto tondo.
const SOLE = `#include <lights_fragment_end>
#ifdef VOLTO
#define CALDO (1. - .65 * sViso)
#else
#define CALDO 1.
#endif
#if NUM_DIR_LIGHTS > 0
#ifdef VOLTO
reflectedLight.directDiffuse *= mix(vec3(1.), vec3(.975, 1., 1.14), sViso); // il sole è giallo e la luce del ritratto no: sulla guancia il confine era una macchia gialla
#endif
{ float nl = dot(geometryNormal, directLight.direction), giro = (nl - .06) / .30; reflectedLight.directDiffuse += sPelle * CALDO * diffuseColor.rgb * directLight.color * mix(mix(vec3(.085, .022, .010), vec3(.048, .021, .012), step(.5, uTesta) * (1. - step(1.1, uTesta) * step(uTesta, 1.4))), vec3(.054, .022, .012), step(1.1, uTesta) * step(uTesta, 1.4) * smoothstep(.12, .16, abs(vMt.x))) * exp(-giro * giro);
  { float fronte = step(1.1, uTesta) * step(uTesta, 1.4) * sPelle * step(.045, vMt.z) * smoothstep(1.760, 1.782, vMt.y); // sotto la frangia la luce arriva smorzata: un raggio fra due ciocche faceva un triangolo chiaro
    if (fronte > .01) reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, BRDF_Lambert(diffuseColor.rgb) * directionalLights[NUM_DIR_LIGHTS - 1].color * saturate(nl) * mix(.62, .34, smoothstep(1.775, 1.800, vMt.y)), fronte); // l'ombra vera delle ciocche lì è a spigoli: al suo posto una penombra che scurisce verso l'attaccatura
  }
  { float gola = step(.5, uTesta) * (1. - step(1.1, uTesta) * step(uTesta, 1.4)) * sPelle * smoothstep(1.672, 1.640, vMt.y) * smoothstep(1.48, 1.54, vMt.y) * step(abs(vMt.x), .10); // sul collo l'ombra della mandibola cadeva a triangoli netti: lì la luce arriva sempre a metà, più scura sotto il mento
    if (gola > .01) reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, BRDF_Lambert(diffuseColor.rgb) * directionalLights[NUM_DIR_LIGHTS - 1].color * saturate(nl * .85 + .15) * mix(.62, .26, smoothstep(1.56, 1.655, vMt.y)), .82 * gola); }
  if (step(1.1, uTesta) * step(uTesta, 1.4) * uOro > .5) { float l = dot(reflectedLight.directSpecular, vec3(.2126, .7152, .0722)); reflectedLight.directSpecular *= mix(1., (min(l, .45) + .30 * log(1. + max(0., l - .45) / .30)) / max(l, 1e-4), smoothstep(.25, .45, metalnessFactor)); } // l'oro battuto al sole resta oro: il riflesso si piega invece di diventare un punto bianco (diciottesimo giro)
  reflectedLight.directDiffuse *= 1. - .60 * sCapo * eroeCapo * neroCapo;
#ifdef FILI
  if (sFili > .5) { reflectedLight.indirectSpecular *= mix(1., .22, eroeCapo); reflectedLight.directSpecular *= mix(1., .3, eroeCapo); /* sui capelli neri il cielo riflesso era una macchia grigia */ // due riflessi lungo il filo: il primo, una fascia sola e quasi bianca, spinto verso la radice, il secondo largo e del colore del capello, spinto verso la punta; ogni filo e ogni ciuffo li sposta un poco
    vec3 H = normalize(directLight.direction + geometryViewDir), T1 = normalize(filoCapo + geometryNormal * (-.10 + spostaFili)), T2 = normalize(filoCapo + geometryNormal * (.16 + spostaFili)); float a = dot(T1, H), b = dot(T2, H), luce = smoothstep(-.10, .60, nl) * buioFili, s1 = pow(sqrt(max(0., 1. - a * a)), 64.), s2 = pow(sqrt(max(0., 1. - b * b)), 22.);
    float chiara = smoothstep(.02, .26, dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))), piena = 1. - .80 * smoothstep(.40, .80, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))); // sul nero e sul bruno lo stesso lampo era gesso, sul biondo bruciava
    if (eroeCapo > .5) { float macchia = smoothstep(.35, .75, nube(vMt * vec3(30., 17., 30.) + 7.)); s1 = pow(s1, .7) * (.25 + 2.7 * macchia) * smoothstep(.15, .85, nl); s2 = pow(s2, .6) * (.5 + macchia); } // il Guerriero: riflesso largo e a chiazze, sulla pancia del ciuffo, non una riga per filo
    reflectedLight.directSpecular += directLight.color * luce * piena * (s1 * mix(diffuseColor.rgb, mix(vec3(1., .99, .97), vec3(1., .86, .77), eroeCapo), mix(.16, .55, chiara)) * mix(.13, .22, chiara) * mix(1., .30, eroeCapo) * mix(.45 + .9 * filo.r, 2.6 * filo.r * filo.r, eroeCapo) + s2 * diffuseColor.rgb * mix(.50, .34, chiara));
    reflectedLight.directDiffuse += .5 * diffuseColor.rgb * RECIPROCAL_PI * directLight.color * (saturate((nl + .35) / 1.35) - saturate(nl)); // la luce gira morbida attorno alla massa
    { vec3 d = reflectedLight.indirectDiffuse, w = vec3(.2126, .7152, .0722); reflectedLight.indirectDiffuse = mix(d, diffuseColor.rgb * dot(d, w) / max(dot(diffuseColor.rgb, w), 1e-4), .75); } // l'argento in ombra è grigio, non lilla
    float c1 = dot(T2, normalize(geometryViewDir + viewMatrix[1].xyz * 1.2)); float nuca = eroeCapo * smoothstep(.03, -.05, vMt.z) * (1. - .55 * smoothstep(1.83, 1.88, vMt.y)); reflectedLight.indirectSpecular += irradiance * mix(diffuseColor.rgb, vec3(.074, .059, .050), .7 * nuca) * pow(max(0., 1. - c1 * c1), mix(8., 3., nuca)) * mix(.05, .125 * (.45 + 1.1 * smoothstep(.3, .75, nube(vMt * vec3(30., 17., 30.) + 7.))), nuca) * buioFili; // dietro la testa del Guerriero sta quasi sempre in ombra: un riflesso largo e a chiazze del cielo, se no la nuca era una massa nera
  } else
#endif
  if (sCapo > .01) { vec3 H = normalize(directLight.direction + geometryViewDir); float a = dot(filoCapo, H), s = sqrt(max(0., 1. - a * a)), luce = smoothstep(-.15, .45, nl); reflectedLight.directSpecular += sCapo * directLight.color * luce * mix(1., filoLuce, eroeCapo) * (pow(s, 90.) * mix(vec3(.020, .021, .024), diffuseColor.rgb * .55, (1. - eroeCapo) * smoothstep(.05, .30, diffuseColor.g)) * (1. - .75 * eroeCapo) + pow(s, 14.) * diffuseColor.rgb * .30);
    reflectedLight.directSpecular += sCapo * eroeCapo * directLight.color * luce * filoLuce * pow(s, 22.) * mix(diffuseColor.rgb * .25, vec3(.0085, .0072, .0066), neroCapo);
    { float chiari = sCapo * (1. - eroeCapo) * max(smoothstep(.05, .30, diffuseColor.g), smoothstep(.012, .05, diffuseColor.g) * smoothstep(1.5, 1.2, diffuseColor.r / max(diffuseColor.b, 1e-3))); vec3 d = reflectedLight.directDiffuse; reflectedLight.directDiffuse = mix(d, vec3(dot(d, vec3(.2126, .7152, .0722))) * vec3(1.02, 1., .96), chiari); d = reflectedLight.indirectDiffuse; reflectedLight.indirectDiffuse = mix(d, vec3(dot(d, vec3(.2126, .7152, .0722))) * vec3(.99, 1., 1.04), chiari); /* l'argento in ombra è grigio, non lilla */ reflectedLight.indirectSpecular *= 1. - .6 * chiari; }
    float b = dot(filoCapo, normalize(geometryViewDir + vec3(viewMatrix[1].xyz) * 1.2)); reflectedLight.indirectSpecular += sCapo * irradiance * pow(max(0., 1. - b * b), 10.) * .004 * mix(1., .5 * filoLuce, eroeCapo);
    float filo = 1. - saturate(dot(geometryNormal, geometryViewDir)); reflectedLight.indirectSpecular += sCapo * eroeCapo * irradiance * (pow(max(0., 1. - b * b), 5.) * filoLuce * mix(vec3(.001), vec3(.00075, .00060, .00052), neroCapo) + filo * filo * filo * vec3(.0018, .0011, .0007)); } }
#endif
`;
// Sotto le falde e nel rovescio dei teli l'ombra dipinta arriva a zero: quando la stoffa si muove e quel punto si scopre, sembrava un buco nero nel vestito. L'ombra ha un fondo, più chiaro nel rovescio.
const OMBRA = `vec3 primaOmbra = reflectedLight.indirectDiffuse;
#include <aomap_fragment>
reflectedLight.indirectDiffuse = max(reflectedLight.indirectDiffuse, primaOmbra * (gl_FrontFacing ? .30 : .70));
#ifdef VOLTO
reflectedLight.indirectDiffuse = max(reflectedLight.indirectDiffuse, primaOmbra * .85 * fronteNuda); reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, primaOmbra * .94, sViso * step(5., uVolto[7].x)); /* l'ombra cotta è della testa di prima: sul viso nuovo erano macchie sulla guancia e spigoli sul collo */ reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, primaOmbra, step(.75, uVolto[7].w) * sViso * smoothstep(1.750, 1.768, vMt.y)); // l'ombra cotta era quella dei capelli di prima; chi ha la fronte scoperta (l'argento) la teneva a chiazze rosse
#ifndef FILI
if (uTesta > .5 && vMt.y > 1.74) reflectedLight.indirectDiffuse *= mix(vec3(1.), mix(vec3(.94, 1.06, 1.12), vec3(.95, 1.13, 1.28), step(1.5, uTesta)), smoothstep(1.744, 1.764, vMt.y) * smoothstep(.02, .05, vMt.z) * smoothstep(1.35, 1.7, diffuseColor.r / max(diffuseColor.b, 1e-3)) * (1. - .7 * sOcchio)); // in ombra la fronte restava più arancione delle guance: misurata, verde .42 contro .51 del rosso
#endif
#endif
`;

// ---- senza corpo (folla, mantello): solo le luci
const PELLE_SOLA = `{ vec3 c = diffuseColor.rgb; float somma = c.r + c.g + c.b; vec3 pelle = vec3(.539, .284, .177); float k = (1. - smoothstep(.030, .070, distance(c / max(somma, 1e-4), pelle))) * smoothstep(.06, .16, somma) * (1. - metalnessFactor); diffuseColor.rgb = mix(c, pelle * somma, .85 * k); }
if (!gl_FrontFacing) diffuseColor.rgb += vec3(.024, .020, .021) * (1. - smoothstep(0., .02, dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))));
const float sPelle = 0., sCapo = 0., sPanno = 0., sCuoio = 0., sOcchio = 0., filoLuce = 1., neroCapo = 0., eroeCapo = 0., uTesta = 0.; const vec3 vMt = vec3(0.), vNt = vec3(0., 1., 0.), filoCapo = vec3(0., 1., 0.);
`;
export function applica(x: THREE.WebGLProgramParametersWithUniforms, u: Metri | null) {
  if (!u) { x.fragmentShader = x.fragmentShader.replace('#include <lights_physical_fragment>', PELLE_SOLA + LUCI).replace('#include <lights_fragment_maps>', AMBIENTE).replace('#include <aomap_fragment>', OMBRA); return; }
  Object.assign(x.uniforms, u); x.vertexShader = 'uniform mat4 uMetri; uniform vec2 uGin; uniform vec4 uStrati[' + QUANTI + ']; uniform float uSopra[' + QUANTI + ']; varying vec3 vMt; varying vec3 vNt;\n' + x.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMt = (uMetri * vec4(position, 1.)).xyz; vNt = mat3(uMetri) * normal;').replace('#include <project_vertex>', SOPRA);
  x.fragmentShader = '#define LAME\n#define PIATTO .12\n#define FILO_QUI smoothstep(.105, .165, abs(vNt.x) / (abs(vNt.x) + abs(vNt.z) + 1e-5))\n#define FILO_LAMA 2.4\n' + (filtroScelto() > 2 ? '' : '#define SENZA_GRANA\n') + DICHIARA + x.fragmentShader.replace('#include <normal_fragment_maps>', MATERIA).replace('#include <lights_physical_fragment>', LUCI).replace('#include <lights_fragment_maps>', AMBIENTE).replace('#include <lights_fragment_end>', SOLE).replace('#include <aomap_fragment>', OMBRA + 'reflectedLight.indirectDiffuse = max(reflectedLight.indirectDiffuse, primaOmbra * .74 * scaglia);' + (u.uFili ? '\nif (sFili > .5) reflectedLight.indirectDiffuse = primaOmbra;' : ''));
  if (u.uVolto) { x.vertexShader = 'uniform vec4 uVolto[8]; uniform float uTesta; varying vec3 vVero;\n' + x.vertexShader.replace('vMt = (uMetri * vec4(position, 1.)).xyz; vNt = mat3(uMetri) * normal;', VOLTO_POSTI); x.fragmentShader = '#define VOLTO\nuniform vec4 uVolto[8]; varying vec3 vVero;\n' + x.fragmentShader; }
  if (u.uFili) x.fragmentShader = '#define FILI\n' + x.fragmentShader.replace('float scaglia = 0.;', FILI_NOMI + 'float scaglia = 0.;').replace('#include <map_fragment>', FILI_MAPPA);
}
const misurati = new WeakMap<THREE.Skeleton, Map<string, THREE.MeshStandardMaterial>>();
/** Lo stesso materiale su un'altra maglia, anche già in posa. Ogni file comprime le sue misure a modo suo: la testa sotto la corazza, con i metri del corpo di sempre, aveva la trama della tela sul viso. Il programma resta lo stesso, cambia solo un numero. */
export function suMisura(m: THREE.MeshStandardMaterial, k: THREE.SkinnedMesh): THREE.MeshStandardMaterial {
  let miei = misurati.get(k.skeleton); if (!miei) misurati.set(k.skeleton, (miei = new Map())); let n = miei.get(m.uuid); if (n) return n;
  n = m.clone(); n.name = m.name; const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey(); if (n.vertexColors && !k.geometry.getAttribute('color')) n.vertexColors = false; // il corpo degli Sciamani ha i colori per punto, la testa sotto la corazza no: il volto veniva nero
  n.onBeforeCompile = (x, r) => { prima.call(m, x, r); const u = x.uniforms as unknown as Metri, i = u.uRif ? k.skeleton.bones.findIndex((b) => b.name === u.uRif.osso) : -1; if (i >= 0) x.uniforms.uMetri = { value: new THREE.Matrix4().copy(u.uMetri.value).multiply(u.uRif.value).multiply(k.skeleton.boneInverses[i]).multiply(k.bindMatrix) }; };
  n.customProgramCacheKey = () => chiave; miei.set(m.uuid, n); return n;
}
/** @param k la maglia che lo porta, ancora a riposo: senza, niente grana (folla, mantello) */
export function opaco(m: THREE.MeshStandardMaterial, k?: THREE.Mesh) {
  if (k) { if (!metri.has(m)) metri.set(m, { uMetri: { value: new THREE.Matrix4() }, uRif: { value: new THREE.Matrix4(), osso: '' }, uTesta: { value: 0 }, uStrati: { value: NESSUNO }, uSopra: { value: PARI }, uGin: { value: new THREE.Vector2(-1, -1) }, uOro: { value: m.name.startsWith('pesante') ? 1 : 0 } }); const qui = m.alphaTest > 0 && !m.name.endsWith('pesante_stoffe') ? schede(k) : undefined /* i capelli stanno nell'immagine del corpo: cercati anche in quella dell'armatura, disegnavano fili neri sul telo che cade nello stesso posto */, d = metri.get(m)!; if (qui && !d.uFili) { d.uFili = { value: new THREE.Vector4(...qui) }; d.tFili = FILI_IMMAGINE; d.uFiliQui = FILI_QUI; if (filtroScelto() > 2) chiediFili(); m.alphaToCoverage = filtroScelto() >= 8; } const vv = !qui ? segni(k) : undefined; if (vv && !d.uVolto) d.uVolto = { value: [0, 4, 8, 12, 16, 20, 24, 28].map((i) => new THREE.Vector4(...vv.slice(i, i + 4))) }; misura(m, k); } const u = metri.get(m) ?? null;
  m.onBeforeCompile = (x) => applica(x, u);
  m.customProgramCacheKey = () => (u ? (u.uFili ? 'personaggio-fili' : u.uVolto ? 'personaggio-volto' : 'personaggio-2') : 'guerriero-opaco');
}
