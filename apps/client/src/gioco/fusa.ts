// Un mostro in un disegno solo. Il corpo e i pezzi che la specie porta davvero diventano una maglia unica per ogni livello di dettaglio, fatta una volta per specie e condivisa da tutto il branco.
// I pezzi hanno trame diverse: ogni vertice sa di quale materiale è, e un materiale solo legge fino a tre serie di trame. I modelli non si toccano: si leggono com'erano.
import { ARMI } from './arma-a-terra.ts';
import * as THREE from 'three';
import { CHI_GIOCA, DIRADA } from './dirada.ts';
import { ORECCHIE, orecchie } from './orecchie.ts';

export interface Tinta { modello: string; colore: string; scala: number; /** 0-1: quanto si spegne il colore della trama prima della tinta */ grigio?: number; /** quanto si schiarisce */ chiaro?: number; /** quali animazioni usare per attacca1 e attacca2: gli arcieri tirano, il Morso di Brace balza */ attacchi?: string[]; ossa?: Record<string, number>; luce?: string; opacita?: number; accessori?: string[] }
type Std = THREE.MeshStandardMaterial;
export interface Pezzo { nome: string; maglia: THREE.Mesh; mat: Std }
/** Un gruppo di pezzi pronto da disegnare: `vero` è il materiale di partenza quando il gruppo resta com'era (gli occhi che brillano, trasparenti). */
export interface Gruppo { geometria: THREE.BufferGeometry; mat: THREE.Material; acceso: THREE.Material; /** caduta: il pelo si spegne, o la pancia chiara girata al sole sembra di gesso */ spento?: THREE.Material; nomi: string[] }
export interface Fusa { livelli: Gruppo[][]; ombra: THREE.BufferGeometry | null; /** le ossa del modello e, in coda, i nodi animati a cui sono appesi pezzi rigidi */ ossa: string[]; inversi: THREE.Matrix4[]; /** lo scheletro senza maglie, da copiare per ogni bestia */ sagoma: THREE.Object3D }

const BANCHI = 3, POSTI = 10;
/** Il nome che conta è quello del gruppo `acc_...` più vicino, anche se la maglia dentro si chiama in un altro modo: se no il pezzo resta addosso a tutti. */
export const nomePezzo = (m: THREE.Object3D) => { for (let o: THREE.Object3D | null = m; o; o = o.parent) if (o.name.startsWith('acc_')) return o.name; return m.name; };
const brilla = (m: Std) => m.name === 'bagliore', intatto = (m: Std) => brilla(m) || m.name === 'occhi';
/** i pezzi che questa specie porta davvero */
export function pezziDi(scena: THREE.Object3D, t?: Tinta): Pezzo[] {
  const v: Pezzo[] = []; scena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const nome = nomePezzo(m), mat = m.material as Std; if (nome.startsWith('acc_') && !t?.accessori?.includes(nome)) return; if (mat.name === 'pelo' && (t?.opacita ?? 1) < 1) return; /* le strisce trasparenti si bucano a vicenda: il fantasma resta liscio */ v.push({ nome, maglia: m, mat }); }); return v;
}

interface Rif { ossa: string[]; inversi: THREE.Matrix4[]; animati: Set<string> }
/** Dove sta un pezzo rispetto allo scheletro comune: la sua matrice, e a quali ossa vanno i suoi pesi. */
function posto(p: Pezzo, rif: Rif): { q: THREE.Matrix4; osso: (k: number) => number } {
  const s = p.maglia as THREE.SkinnedMesh;
  if (s.isSkinnedMesh) {
    const B = s.skeleton.bones, V = s.skeleton.boneInverses, noto = B.findIndex((b) => rif.ossa.includes(b.name)); if (noto < 0) throw new Error('nessun osso in comune in ' + p.nome); const q = rif.inversi[rif.ossa.indexOf(B[noto].name)].clone().invert().multiply(V[noto]).multiply(s.bindMatrix), torna = q.clone().invert();
    // un accessorio può avere ossa sue che il corpo non ha (le frecce piantate, la campana, il telo): si aggiungono in coda, nello stesso riposo
    const nomi = B.map((b, i) => { const k = rif.ossa.indexOf(b.name); return k >= 0 ? k : (rif.inversi.push(V[i].clone().multiply(s.bindMatrix).multiply(torna)), rif.ossa.push(b.name) - 1); }); return { q, osso: (i) => nomi[i] };
  }
  // un pezzo rigido segue l'osso (o il nodo animato) a cui è appeso
  /* un'arma ha un posto suo: chi muore la lascia cadere */ let a: THREE.Object3D | null = ARMI.test(p.maglia.name) ? p.maglia : p.maglia.parent; while (a && !(a as THREE.Bone).isBone && !rif.animati.has(a.name) && !ARMI.test(a.name)) a = a.parent; const nome = a?.name ?? rif.ossa[0]; let k = rif.ossa.indexOf(nome); if (k < 0) { k = rif.ossa.push(nome) - 1; rif.inversi.push(new THREE.Matrix4()); }
  const base = a ?? p.maglia; return { q: rif.inversi[k].clone().invert().multiply(base.matrixWorld.clone().invert()).multiply(p.maglia.matrixWorld), osso: () => k };
}

/** Unisce i pezzi. `numero` dice il materiale di ogni pezzo; i pezzi a due facce si raddoppiano al rovescio, così la maglia intera può scartare i retri. */
function unisci(pezzi: Pezzo[], rif: Rif, numero: (m: Std) => number, soloForma = false): THREE.BufferGeometry {
  let nv = 0, ni = 0; const doppi = pezzi.map((p) => !soloForma && p.mat.side === THREE.DoubleSide); pezzi.forEach((p, i) => { const g = p.maglia.geometry, k = doppi[i] ? 2 : 1; nv += g.attributes.position.count * k; ni += (g.index?.count ?? g.attributes.position.count) * k; });
  const pos = new Float32Array(nv * 3), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), forma = soloForma ? 0 : nv, nor = new Int16Array(forma * 4), uv = new Float32Array(forma * 2), col = new Uint8Array(forma * 4).fill(255), pz = new Uint8Array(forma * 4), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let a = 0, b = 0;
  pezzi.forEach((p, i) => {
    const g = p.maglia.geometry, A = g.attributes, n = A.position.count, { q, osso } = posto(p, rif), pelle = (p.maglia as THREE.SkinnedMesh).isSkinnedMesh; nm.getNormalMatrix(q);
    for (const verso of doppi[i] ? [1, -1] : [1]) {
      for (let j = 0; j < n; j++) {
        const d = a + j; v.fromBufferAttribute(A.position, j).applyMatrix4(q).toArray(pos, d * 3);
        if (pelle) { let somma = 0, forte = 0; for (let c = 0; c < 4; c++) { const w = Math.round(A.skinWeight.getComponent(j, c) * 255); si[d * 4 + c] = w ? osso(A.skinIndex.getComponent(j, c)) : 0; sw[d * 4 + c] = w; somma += w; if (w > sw[d * 4 + forte]) forte = c; } sw[d * 4 + forte] += 255 - somma; } else { si[d * 4] = osso(0); sw[d * 4] = 255; }
        if (soloForma) continue; v.fromBufferAttribute(A.normal, j).applyMatrix3(nm).normalize().multiplyScalar(verso * 32767); nor[d * 4] = v.x; nor[d * 4 + 1] = v.y; nor[d * 4 + 2] = v.z;
        if (A.uv) { uv[d * 2] = A.uv.getX(j); uv[d * 2 + 1] = A.uv.getY(j); } if (A.color) for (let c = 0; c < A.color.itemSize; c++) col[d * 4 + c] = Math.round(A.color.getComponent(j, c) * 255); pz[d * 4] = numero(p.mat);
      }
      const s = g.index, m = s?.count ?? n; for (let j = 0; j < m; j += 3) { const x = s ? s.getX(j) : j, y = s ? s.getX(j + 1) : j + 1, z = s ? s.getX(j + 2) : j + 2; ix[b++] = a + x; ix[b++] = a + (verso > 0 ? y : z); ix[b++] = a + (verso > 0 ? z : y); } a += n;
    }
  });
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); o.setIndex(new THREE.BufferAttribute(ix, 1));
  if (!soloForma) { o.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); o.setAttribute('pezzo', new THREE.BufferAttribute(pz, 4)); } return o;
}

let bianca: THREE.DataTexture | null = null, piatta: THREE.DataTexture | null = null;
const punto = (r: number, g: number, b: number) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
/** le tre immagini di un materiale: due materiali con le stesse immagini stanno nello stesso banco */
const banco = (m: Std) => [m.map, m.normalMap, m.roughnessMap] as const, chiave = (m: Std) => banco(m).map((t) => t ? t.source.uuid + t.wrapS + t.wrapT : '').join('|');

/** Un materiale solo per più materiali di partenza. Il colpo che fa sbiancare il corpo è lo stesso programma con un numero diverso: non se ne prepara un altro a gioco avviato. */
/** sottoterra il fuoco tinge ossa e pietra dello stesso arancio: con 1 il filo diventa freddo e largo, e il chiaro delle ossa resta chiaro */
export const AL_CHIUSO = { value: 0 };
/** quanta di quella luce prende ogni modello: il Re è grande, ha un mantello e sta tra i bracieri, con la luce degli scheletri piccoli sembrava di vetro */ const STACCO: Record<string, number> = { re_scheletro: 0.22 };
/** chi porta stoffa addosso: i panni dei predoni erano tinte unite e lisce, sembravano gomma. Macchie, liso e trama li fa la scheda video, le immagini restano leggere */ const PANNO: Record<string, number> = { predone: 1, predone_b: 1, predona: 1, bruto: 0.8, bruto_b: 0.8, gobbo: 1, scheletro: 0.5 };
function materialeUnico(tutti: Std[], banchi: Std[], t: Tinta | undefined, sgrana: boolean): [THREE.Material, THREE.Material, THREE.Material] {
  bianca ??= punto(255, 255, 255); piatta ??= punto(128, 128, 255); const V = () => Array.from({ length: POSTI }, () => new THREE.Vector4()), A = V(), B = V(), C = V(), D = V(), c = new THREE.Color();
  tutti.forEach((m, i) => { const suo = !t || intatto(m); c.copy(m.color); if (!suo) c.set(t.colore); A[i].set(c.r, c.g, c.b, sgrana && m.transparent ? -1 : m.alphaTest); const k = m.map || m.normalMap || m.roughnessMap ? banchi.findIndex((b) => chiave(b) === chiave(m)) : -1; B[i].set(m.roughness, m.metalness, k, m.normalScale.y);
    if (!suo && t.luce) c.set(t.luce); else c.copy(m.emissive); c.multiplyScalar(m.emissiveIntensity); C[i].set(c.r, c.g, c.b, intatto(m) ? 0 : 1); D[i].set(suo ? 0 : t.grigio ?? 0, suo ? 1 : t.chiaro ?? 1, m.name === 'pelo' ? 0.35 : 1.5, m.name === 'occhi' && !m.userData.variante && !PANNO[t?.modello ?? ''] ? -1 : STACCO[t?.modello ?? ''] ?? 1); });
  const serie = Array.from({ length: BANCHI }, (_, i) => (banchi[i] ? banco(banchi[i]) : [null, null, null])), fai = (lampo: number) => {
    const m = new THREE.MeshStandardMaterial({ name: 'fusa', map: serie[0][0] ?? bianca, normalMap: serie[0][1] ?? piatta, vertexColors: true, roughness: 1, metalness: 1 }) as Std & { immagini?: THREE.Texture[] }; if ((t?.opacita ?? 1) < 1) { m.transparent = true; m.opacity = t!.opacita!; } m.immagini = serie.flat().filter((x): x is THREE.Texture => !!x);
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uA: { value: A }, uB: { value: B }, uC: { value: C }, uD: { value: D }, uPanno: { value: PANNO[t?.modello ?? ''] ?? 0 }, uLampo: { value: lampo }, uVia: { value: 0 }, uChiuso: AL_CHIUSO, uGioca: CHI_GIOCA, orm0: { value: serie[0][2] ?? bianca }, col1: { value: serie[1][0] ?? bianca }, nor1: { value: serie[1][1] ?? piatta }, orm1: { value: serie[1][2] ?? bianca }, col2: { value: serie[2][0] ?? bianca }, nor2: { value: serie[2][1] ?? piatta }, orm2: { value: serie[2][2] ?? bianca } });
      /* ognuno del branco ha un tono suo, più chiaro o più scuro, più caldo o più freddo: lo decide la sua taglia (creatura.ts), così il materiale resta uno per tutti */ s.vertexShader = 'attribute vec4 pezzo; varying float vPezzo; varying vec3 vOre; varying vec2 vTono;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPezzo = pezzo.x; vOre = pezzo.yzw / 255.; { float st = length(modelMatrix[0].xyz); vTono = vec2(sin(st * 610.), sin(st * 1370.)); }'); const q = (a: string, b: string) => { if (!s.fragmentShader.includes(a)) throw new Error('manca ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
      q('#include <common>', `#include <common>
varying float vPezzo; varying vec3 vOre; varying vec2 vTono; uniform vec4 uA[${POSTI}], uB[${POSTI}], uC[${POSTI}], uD[${POSTI}]; uniform float uPanno, uLampo, uChiuso, uVia; float rumV(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)), dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); } uniform sampler2D orm0, col1, nor1, orm1, col2, nor2, orm2;
${DIRADA}`);
      q('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\ndirada(-vViewPosition);');
      q('#include <map_fragment>', `int pz = int(vPezzo + .5); vec4 pA = uA[pz], pB = uB[pz], pC = uC[pz], pD = uD[pz], tc = vec4(1.); vec3 orm = vec3(1.), nt = vec3(0., 0., 1.);
if (pB.z > 1.5) { tc = texture2D(col2, vMapUv); orm = texture2D(orm2, vMapUv).rgb; nt = texture2D(nor2, vMapUv).xyz * 2. - 1.; }
else if (pB.z > .5) { tc = texture2D(col1, vMapUv); orm = texture2D(orm1, vMapUv).rgb; nt = texture2D(nor1, vMapUv).xyz * 2. - 1.; }
else if (pB.z > -.5) { tc = texture2D(map, vMapUv); orm = texture2D(orm0, vMapUv).rgb; nt = texture2D(normalMap, vMapUv).xyz * 2. - 1.; }`);
      q('#include <color_fragment>', `tc *= vColor; diffuseColor.rgb *= mix(tc.rgb, vec3(dot(tc.rgb, vec3(.35, .5, .15))), pD.x) * pD.y * pA.rgb * (1. + .15 * vTono.x) * vec3(1. + .06 * vTono.y, 1., 1. - .07 * vTono.y); if (uPanno > 0. && pB.z > -.5) { float so_ = tc.r + tc.g + tc.b, pelle_ = smoothstep(.17, .08, distance(tc.rgb / max(so_, 1e-3), vec3(.52, .285, .195))) * step(.22, so_), st_ = uPanno * (1. - pelle_) * (1. - orm.b);
  float a_ = rumV(vMapUv * 13.), b_ = rumV(vMapUv * 41. + 7.), d_ = rumV(vMapUv * 137. + 3.), sp_ = smoothstep(.50, .78, a_ * .6 + b_ * .4), px_ = length(fwidth(vMapUv)) * 700.; vec2 tr_ = fract(vMapUv * 700.) - .5; float tela_ = mix(1., .78 + .44 * (step(.5, fract(dot(floor(vMapUv * 700.), vec2(.5)))) > .5 ? 1. - 3.2 * tr_.x * tr_.x : 1. - 3.2 * tr_.y * tr_.y) * .8, smoothstep(.9, .35, px_));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .55, .15))) * vec3(1.06, 1., .88), .22 * st_); diffuseColor.rgb *= mix(1., (.66 + .34 * smoothstep(.45, .95, orm.r)) * (.80 + .40 * b_) * (.86 + .28 * d_) * tela_, st_); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .35 + vec3(.040, .030, .019), sp_ * .62 * st_); }
${ORECCHIE} if (uLampo < -.5) { float lu = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb *= mix(vec3(.74, .70, .66), vec3(.40, .37, .34), smoothstep(.10, .42, lu)); }
if (tc.a < (pA.w < 0. ? fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) : pA.w)) discard;
float orloVia = 0.; if (uVia > 0.) { float n = rumV(vMapUv * 38.) * .45 + rumV(vMapUv * 110.) * .30 + rumV(vMapUv * 290.) * .25, s = uVia * 1.1 - .05; if (n < s) discard; float acceso = smoothstep(0., .2, uVia); diffuseColor.rgb *= 1. - .82 * smoothstep(.22, .03, n - s) * acceso; /* prima si annerisce, poi un filo di brace sul bordo */ orloVia = smoothstep(.034, 0., n - s) * acceso; }`);
      q('#include <roughnessmap_fragment>', 'float roughnessFactor = pB.x * orm.g;'); q('#include <metalnessmap_fragment>', 'float metalnessFactor = pB.y * orm.b;');
      q('#include <normal_fragment_maps>', 'nt.y *= pB.w; normal = normalize(tbn * nt);');
      // spento: la luce propria del pezzo e un filo di cielo sul contorno, che lo stacca dal fondo. Colpito: si accende solo il contorno, dentro si vedono ancora pelo e muscoli
      q('#include <emissivemap_fragment>', `{ float orlo = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), l = length(vViewPosition);
totalEmissiveRadiance = uLampo > .5 ? vec3(1., .62, .28) * pD.z * (.003 + pow(orlo, 6. + 1.7 * max(0., l - 4.)) * min(1., 25. / (l * l))) : pC.rgb + pC.w * vec3(.50, .60, .74) * (.09 * pow(orlo, 2.8)) * /* un morto non deve staccarsi dal prato: col filo di cielo una zampa scura pareva grigia e ogni piega aveva un bordo chiaro (31/12, revisore) */ (uLampo < -.5 ? .15 : 1.); { float via = smoothstep(8., 22., length(vViewPosition)); /* da lontano il contorno azzurro coprirebbe tutto il corpo: resta appena un filo, color osso */ totalEmissiveRadiance += pC.w * max(0., pD.w) * max(0., uChiuso) * (sqrt(dot(diffuseColor.rgb, vec3(.35, .5, .15))) * mix(vec3(.54, .52, .48), vec3(.60, .54, .46), via) * .17 + mix(vec3(.46, .56, .70) * .26, vec3(.40, .42, .44) * .20, via) * pow(orlo, 3.)); } totalEmissiveRadiance += orloVia * vec3(.62, .20, .05); if (pD.w < 0.) { /* gli occhi delle bestie di notte: due punti di luna, piccoli e mai rossi */ float no = max(0., ambientLightColor.b - 1.5 * ambientLightColor.r), ir = dot(diffuseColor.rgb, vec3(.35, .5, .15)); totalEmissiveRadiance += no * vec3(.62, .66, .38) * smoothstep(.02, .22, ir); } }`);
      q('#include <aomap_fragment>', `{ reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion(orm.r, material.diffuseContribution); float so = computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir)), orm.r, material.roughness); reflectedLight.indirectSpecular *= computeMultiBounceOcclusion(so, material.specularColorBlended); }`);
    }; m.customProgramCacheKey = () => 'fusa'; return m; };
  return [fai(0), fai(1), fai(-1)];
}

/** Il corpo che si dissolve: lo stesso programma e le stesse immagini, con la sua quantità. Chi ha finito la restituisce e la usa il prossimo: durante la lotta non nasce niente. */
const liberi = new Map<THREE.Material, Svanito[]>();
export interface Svanito { mat: THREE.Material; via: { value: number }; di: THREE.Material }
export function svanito(m: THREE.Material): Svanito {
  const pronto = liberi.get(m)?.pop(); if (pronto) return pronto; const mat = (m as Std).clone() as Std & { immagini?: THREE.Texture[] }, via = { value: 0 }; mat.immagini = (m as typeof mat).immagini;
  mat.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); s.uniforms.uVia = via; }; mat.customProgramCacheKey = () => m.customProgramCacheKey(); return { mat, via, di: m };
}
export function restituisci(s: Svanito) { s.via.value = 0; const v = liberi.get(s.di); if (v) v.push(s); else liberi.set(s.di, [s]); }

/** `resta`: il pezzo tiene il suo materiale e il suo disegno (gli occhi trasparenti, solo da vicino). `veste` prepara i materiali di quelli. */
export function fondi(scene: (THREE.Object3D | null)[], clip: THREE.AnimationClip[], t: Tinta | undefined, veste: (m: Std) => [THREE.Material, THREE.Material]): Fusa {
  const prima = scene[0]!; for (const s of scene) s?.updateMatrixWorld(true); let corpo: THREE.SkinnedMesh | null = null; prima.traverse((o) => { if (!corpo && (o as THREE.SkinnedMesh).isSkinnedMesh) corpo = o as THREE.SkinnedMesh; }); if (!corpo) throw new Error('modello senza ossa'); const sk = (corpo as THREE.SkinnedMesh).skeleton;
  const rif: Rif = { ossa: sk.bones.map((b) => b.name), inversi: sk.boneInverses.map((m) => m.clone()), animati: new Set(clip.flatMap((c) => c.tracks.map((k) => k.name.replace(/\.[^.]+$/, '')))) }, elastico = (p: Pezzo) => !!p.maglia.geometry.morphAttributes.position; let ultimi: Pezzo[] = [];
  const livelli = scene.map((s, l): Gruppo[] => {
    if (!s) return []; const tutti = pezziDi(s, t).filter((p) => (l ? true : !elastico(p))); ultimi = tutti; const sparsi = tutti.filter((p) => p.mat.transparent && l < 2), uniti = tutti.filter((p) => !sparsi.includes(p)), g: Gruppo[] = [];
    // di norma basta un gruppo; chi avesse più di tre serie di trame ne fa un altro
    for (let resto = uniti; resto.length;) { const banchi: Std[] = [], mat: Std[] = [], dentro: Pezzo[] = [], fuori: Pezzo[] = []; for (const p of resto) { const nudo = !p.mat.map && !p.mat.normalMap && !p.mat.roughnessMap, c = nudo || banchi.some((b) => chiave(b) === chiave(p.mat)); if (!mat.includes(p.mat)) { if (mat.length >= POSTI || (!c && banchi.length >= BANCHI)) { fuori.push(p); continue; } if (!c) banchi.push(p.mat); mat.push(p.mat); } dentro.push(p); }
      const [m, acceso, spento] = materialeUnico(mat, banchi, t, true); g.push({ geometria: orecchie(unisci(dentro, rif, (q) => mat.indexOf(q)), rif.ossa, rif.inversi, mat.findIndex((q) => q.name === 'corpo'), l), mat: m, acceso, spento, nomi: dentro.map((p) => p.nome) }); resto = fuori; }
    for (const q of new Set(sparsi.map((p) => p.mat))) { const suoi = sparsi.filter((p) => p.mat === q), [m, acceso] = veste(q); g.push({ geometria: unisci(suoi, rif, () => 0), mat: m, acceso, nomi: suoi.map((p) => p.nome) }); } return g;
  });
  // l'ombra la fa il livello più leggero che c'è: da vicino costa un diciottesimo e a terra è uguale
  const pieni = ultimi.filter((p) => p.mat.name !== 'pelo'), ombra = scene.slice(1).some(Boolean) && pieni.length ? unisci(pieni, rif, () => 0, true) : null;
  return { livelli, ombra, ossa: rif.ossa, inversi: rif.inversi, sagoma: prima };
}
