// Il mondo visibile: Valle di Lumeria con il suo Borgo. Da fuori si usa solo creaMondo (contratto in docs/CONTRATTI.md).
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';
import { altezzaFuori, dalRuscello, ALBERO_GIGANTE, altezzaTerreno, varco, appoggio, BASI, baseOggetto, type Posato, DATI_LUMERIA, FORGIA, NATURA_LUMERIA, pesiSuolo, PINNACOLI, POSE, puntoDi } from '@vaelora/mappe';
import { caricaModello, caricaTexture } from '../grafica/carica.ts';
import { LIVELLI, type Qualita } from '../grafica/qualita.ts';
import { caricaStrati, DIR_SOLE, materialeFoglie, materialeMondo, ombraFoglie, uniformi } from './materiali.ts';
import { creaCielo, luceAmbiente } from './cielo.ts';
import { creaTerreno } from './terreno.ts';
import { creaErba } from './erba.ts';
import { creaFuochi } from './fuoco.ts';
import { creaAcqua } from './acqua.ts';

export interface Mondo {
  aggiorna(dt: number, tempo: number, camera: THREE.Camera, giocatore: { x: number; y: number; z: number }): void;
  sole: THREE.DirectionalLight;
  /** metri liberi tra il personaggio e la camera */
  collisioniCamera(da: THREE.Vector3, a: THREE.Vector3): number;
  puntiFuoco: THREE.Vector3[];
  libera(): void;
}

/** I pezzi di un modello per nome. Se il codice ne chiede uno che nel file non c'è, lo dice con nome e file invece di rompersi più avanti. */
class Pezzi extends Map<string, THREE.BufferGeometry> {
  constructor(readonly file: string) { super(); }
  prendi(nome: string): THREE.BufferGeometry {
    const g = this.get(nome); if (g) return g; const radice = nome.replace(/_l\d$/, '');
    throw new Error(`Mondo: nel file ${this.file} manca il pezzo "${nome}". Nomi simili presenti: ${[...this.keys()].filter((k) => k.startsWith(radice)).join(', ') || 'nessuno'}. Va rifatto con la sua ricetta in art/sorgenti.`);
  }
}
/** Toglie le trasformazioni di compressione: ogni pezzo diventa una geometria in metri, pronta da unire. */
function scomponi(radice: THREE.Object3D, file: string): Pezzi {
  const p = new Pezzi(file); radice.updateMatrixWorld(true);
  radice.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const s = m.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(), v = new THREE.Vector3(), pos = new Float32Array(n * 3), nor = new Int8Array(n * 4);
    const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes.position, i).applyMatrix4(m.matrixWorld).toArray(pos, i * 3); if (s.attributes.normal) { v.fromBufferAttribute(s.attributes.normal, i).applyMatrix3(nm).normalize(); nor[i * 4] = v.x * 127; nor[i * 4 + 1] = v.y * 127; nor[i * 4 + 2] = v.z * 127; } }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); const u = new Uint16Array(n * 2), c = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { u[i * 2] = s.attributes.uv.getX(i) * 65535; u[i * 2 + 1] = s.attributes.uv.getY(i) * 65535; const q = s.attributes.color; c[i * 4] = q.getX(i) * 255 + 0.5; c[i * 4 + 1] = q.getY(i) * 255 + 0.5; c[i * 4 + 2] = q.getZ(i) * 255 + 0.5; c[i * 4 + 3] = q.getW(i) * 255 + 0.5; }
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setIndex(s.index); g.computeBoundingSphere(); g.computeBoundingBox(); p.set(m.name || o.parent!.name, g); });
  return p;
}
/** Versione leggera di un pezzo, fatta mentre si carica: niente file in più da scaricare. Toglie i pezzetti e tiene la sagoma. */
function snella(g: THREE.BufferGeometry, quanto: number, errore: number): THREE.BufferGeometry {
  const ix = Uint32Array.from(g.index!.array), n = g.attributes.position.count; if (ix.length < 300) return g;
  const [nuovi] = MeshoptSimplifier.simplify(ix, g.attributes.position.array as Float32Array, 3, Math.round(ix.length * quanto / 3) * 3, errore, ['Prune']); if (nuovi.length < 36 || nuovi.length > ix.length * 0.92) return g;
  const posto = new Int32Array(n).fill(-1), usati: number[] = []; for (let i = 0; i < nuovi.length; i++) { const v = nuovi[i]; if (posto[v] < 0) { posto[v] = usati.length; usati.push(v); } nuovi[i] = posto[v]; }
  const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) { const a = g.attributes[k] as THREE.BufferAttribute, t = a.itemSize, d = new (a.array.constructor as Float32ArrayConstructor)(usati.length * t); for (let i = 0; i < usati.length; i++) for (let j = 0; j < t; j++) d[i * t + j] = a.array[usati[i] * t + j]; o.setAttribute(k, new THREE.BufferAttribute(d, t, a.normalized)); }
  o.setIndex(new THREE.BufferAttribute(nuovi, 1)); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return o;
}
/** Unisce copie spostate dei pezzi in una sola geometria. */
function unisci(voci: { g: THREE.BufferGeometry; m: THREE.Matrix4 }[]): THREE.BufferGeometry {
  let nv = 0, ni = 0; for (const { g } of voci) { nv += g.attributes.position.count; ni += g.index!.count; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), col = new Uint8Array(nv * 4), ix = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let a = 0, b = 0;
  for (const { g, m } of voci) { const n = g.attributes.position.count, p = g.attributes.position.array, q = g.attributes.normal.array; nm.getNormalMatrix(m);
    for (let i = 0; i < n; i++) { v.fromArray(p, i * 3).applyMatrix4(m).toArray(pos, (a + i) * 3); v.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2]).applyMatrix3(nm).normalize(); nor[(a + i) * 4] = v.x * 127; nor[(a + i) * 4 + 1] = v.y * 127; nor[(a + i) * 4 + 2] = v.z * 127; }
    uv.set(g.attributes.uv.array as Uint16Array, a * 2); col.set(g.attributes.color.array as Uint8Array, a * 4); const s = g.index!.array; for (let i = 0; i < s.length; i++) ix[b + i] = s[i] + a; a += n; b += s.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
const matrice = (x: number, y: number, z: number, giro: number, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro * Math.PI / 180), new THREE.Vector3(s, sy, s));
/** Posa sul terreno: la base segue il pendio e non resta mai sospesa (prova in packages/mappe). */
const posa = (a: Posato, giro: number, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(a.x, a.y, a.z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(a.nx, a.ny, a.nz)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro * Math.PI / 180)), new THREE.Vector3(s, sy, s));

/** Gruppo di copie con due dettagli scelti a ogni fotogramma; fuori campo non si disegna. */
class Bosco {
  private pieni: THREE.InstancedMesh[] = []; private radi: THREE.InstancedMesh[] = []; private minimi: THREE.InstancedMesh[] = []; private remoti: THREE.InstancedMesh[] = []; private ombre: THREE.InstancedMesh[] = []; private m: THREE.Matrix4[]; private c: THREE.Vector3[]; private r: number[]; private sfera = new THREE.Sphere();
  constructor(gruppo: THREE.Group, pose: THREE.Matrix4[], pieno: [THREE.BufferGeometry, THREE.Material, THREE.Material?][], rado: [THREE.BufferGeometry, THREE.Material, THREE.Material?][], minimo: [THREE.BufferGeometry, THREE.Material, THREE.Material?][] | null, private vicino: number, private medio: number, private lontano: number, private ombraFino: number, maxVicini = 60, nome = 'bosco', remoto: [THREE.BufferGeometry, THREE.Material, THREE.Material?][] | null = null) {
    this.m = pose; const g = new THREE.Sphere(); for (const [q] of pieno) if (!g.radius) g.copy(q.boundingSphere!); else g.union(q.boundingSphere!); this.c = pose.map((p) => g.center.clone().applyMatrix4(p)); this.r = pose.map((p) => g.radius * p.getMaxScaleOnAxis());
    const fai = (l: typeof pieno, n: number, ombra: boolean) => l.map(([ge, ma, om]) => { const i = new THREE.InstancedMesh(ge, ma, n); i.frustumCulled = false; i.castShadow = ombra; i.receiveShadow = true; if (om) i.customDepthMaterial = om; i.count = 0; i.matrixAutoUpdate = false; i.name = nome + (ombra ? '_o' : l === pieno ? '_0' : l === rado ? '_1' : l === minimo ? '_2' : '_3'); gruppo.add(i); return i; });
    this.pieni = fai(pieno, Math.min(pose.length, maxVicini), false); this.radi = fai(rado, pose.length, false); if (minimo) this.minimi = fai(minimo, pose.length, false); if (remoto) this.remoti = fai(remoto, pose.length, false);
    this.ombre = fai(rado, ombraFino ? Math.min(pose.length, 48) : 0, true); for (const o of this.ombre) { o.receiveShadow = false; o.onBeforeShadow = () => { o.count = o.userData.n; }; o.onAfterShadow = () => { o.count = 0; }; }
  }
  aggiorna(fr: THREE.Frustum, cam: THREE.Vector3, proietta: (c: THREE.Vector3, r: number) => boolean) {
    let a = 0, b = 0, w = 0, e = 0, l = 0; const max = this.vicino ? this.pieni[0].instanceMatrix.count : 0, mo = this.ombre[0].instanceMatrix.count;
    for (let i = 0; i < this.m.length; i++) { const d = Math.hypot(this.c[i].x - cam.x, this.c[i].z - cam.z) - this.r[i]; if (d > this.lontano) continue; this.sfera.center.copy(this.c[i]); this.sfera.radius = this.r[i];
      const base = Math.hypot(this.m[i].elements[12] - cam.x, this.m[i].elements[14] - cam.z); if (base < 3.5) continue; // lezione VE4: mai tronchi addosso alla camera
      if (d < this.ombraFino && w < mo && proietta(this.c[i], this.r[i])) { for (const o of this.ombre) o.setMatrixAt(w, this.m[i]); w++; }
      if (!fr.intersectsSphere(this.sfera)) continue;
      if (d < this.vicino && a < max) { for (const p of this.pieni) p.setMatrixAt(a, this.m[i]); a++; } else if (d > this.medio * 3.4 && this.remoti.length) { for (const p of this.remoti) p.setMatrixAt(l, this.m[i]); l++; } else if (d > this.medio && this.minimi.length) { for (const p of this.minimi) p.setMatrixAt(e, this.m[i]); e++; } else { for (const p of this.radi) p.setMatrixAt(b, this.m[i]); b++; } }
    for (const o of this.ombre) { o.userData.n = w; o.visible = w > 0; o.instanceMatrix.needsUpdate = true; }
    for (const p of this.pieni) { p.count = a; p.visible = a > 0; p.instanceMatrix.needsUpdate = true; } for (const p of this.remoti) { p.count = l; p.visible = l > 0; p.instanceMatrix.needsUpdate = true; } for (const p of this.minimi) { p.count = e; p.visible = e > 0; p.instanceMatrix.needsUpdate = true; } for (const p of this.radi) { p.count = b; p.visible = b > 0; p.instanceMatrix.needsUpdate = true; }
  }
}

/** Una scheda di foglie ogni due (o tre): per il verde lontano sui telefoni. Le schede hanno quattro vertici di fila. */
function unaSuDue(g: THREE.BufferGeometry, ogni = 2): THREE.BufferGeometry {
  const a = g.index!.array, o: number[] = []; for (let i = 0; i < a.length; i += 3) if ((Math.min(a[i], a[i + 1], a[i + 2]) >> 2) % ogni === 0) o.push(a[i], a[i + 1], a[i + 2]);
  const n = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) n.setAttribute(k, v); n.setIndex(o); return n;
}

export async function creaMondo(scena: THREE.Scene, opz: { qualita: Qualita; renderer: THREE.WebGLRenderer; avanzamento?: (f: number) => void }): Promise<Mondo> {
  const { qualita: q, renderer } = opz, livello = LIVELLI[q]; let fatti = 0; const avanza = <T>(p: Promise<T>) => p.then((v) => { opz.avanzamento?.(++fatti / 7); return v; });
  const filtro = Math.min(livello.anisotropia, renderer.capabilities.getMaxAnisotropy());
  const [, l0, l1, nat, foglie, nuvole] = await Promise.all([avanza(caricaStrati(filtro)), avanza(caricaModello('/modelli/edifici/borgo_l0.glb')), avanza(caricaModello('/modelli/edifici/borgo_l1.glb')), avanza(caricaModello('/modelli/natura/natura.glb')), avanza(caricaTexture('/texture/mondo/foglie_bc.ktx2', true, false)), avanza(caricaTexture(q === 'bassa' || q === 'media' ? '/texture/mondo/nuvole_piccole.webp' : '/texture/mondo/nuvole.webp', false, true))]);
  await MeshoptSimplifier.ready;
  const E0 = scomponi(l0.scene, 'borgo_l0.glb'), E1 = scomponi(l1.scene, 'borgo_l1.glb'), N = scomponi(nat.scene, 'natura.glb'); const radice = new THREE.Group(); radice.name = 'mondo'; scena.add(radice);
  const lievi = new Map<THREE.BufferGeometry, THREE.BufferGeometry>(), ombreE = new Map<THREE.BufferGeometry, THREE.BufferGeometry>(), una = (m: typeof lievi, g: THREE.BufferGeometry, k: number, e: number) => { let o = m.get(g); if (!o) m.set(g, o = snella(g, k, e)); return o; };
  const lieve = (g: THREE.BufferGeometry) => una(lievi, g, 0.35, 0.03), perOmbra = (g: THREE.BufferGeometry) => una(ombreE, g, 0.2, 0.06);
  const solido = materialeMondo(q), sottile = materialeMondo(q, true), fronda = materialeMondo(q), verde = materialeFoglie(q, foglie), ombraV = ombraFoglie(foglie);

  fronda.side = THREE.DoubleSide; // canne ed erba alta sono nastri: si vedono dai due lati, mai pannocchie senza gambo

  // --- cielo e luce
  const cielo = creaCielo(nuvole); radice.add(cielo); const amb = luceAmbiente(renderer, cielo); scena.environment = amb; scena.environmentIntensity = 1.45; scena.fog = null; scena.background = null;
  const sole = new THREE.DirectionalLight(new THREE.Color(1, 0.865, 0.69), 4.9); sole.castShadow = true; radice.add(sole, sole.target);
  // sotto gli alberi della valle il cielo schiarisce l'ombra (lupi e guerriero si devono leggere); nel Borgo ne resta un filo per aprire le ombre, e il sole è un poco più dorato. Il sole cala di quanto basta perché i prati in luce non cambino
  const chiarore = new THREE.AmbientLight(new THREE.Color(0.79, 0.81, 0.78), 0); radice.add(chiarore);

  // --- terreno ed erba
  const terreno = creaTerreno(q); radice.add(terreno.gruppo); terreno.aggiorna(0, 0, true); uniformi.uAlt.value = terreno.altezze; const erba = creaErba(q, terreno.pesi, terreno.altezze, DATI_LUMERIA.lato); if (erba) radice.add(erba.rete);

  // --- edifici: un disegno per gruppo, due dettagli
  const statici: { m: THREE.Mesh; c: THREE.Sphere; pieno: [number, number]; rado: [number, number]; lieve: [number, number]; piccolo: boolean; ombra: boolean }[] = []; const senzaOmbra = { bassa: /lontane|oltre|sottili|campi|podere|sud|arredi|banco/, media: /lontane|campi/, alta: null, ultra: null }[q]; const vista = { bassa: 70, media: 110, alta: 170, ultra: 260 }[q]; const gruppi = new Map<string, typeof POSE>(); const SOTTILI = /lanterna|stendardo|tettoia|bancarella|staccionata|paletto|cavalletto|rastrelliera|pozzo|carretto|tavolo/;
  for (const [i, p] of POSE.entries()) { const g = p.g === 'sud' && /casa|padiglione/.test(p.m) || p.m === 'casa_bassa' || p.g === 'lontane' || p.g === 'campi' ? p.g + '_' + i : SOTTILI.test(p.m) ? (p.z > 9 ? 'sottili_sud' : p.z > -16 ? 'sottili' : p.z > -55 ? 'sottili_nord' : 'sottili_' + p.g) : p.g; if (!gruppi.has(g)) gruppi.set(g, []); gruppi.get(g)!.push(p); }
  const ostacoliCamera: THREE.Box3[] = []; const giri: { inv: THREE.Matrix4; b: THREE.Box3 }[] = [];
  const fermo = (g: THREE.BufferGeometry, mat: THREE.Material, ombra = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = ombra; m.receiveShadow = true; m.matrixAutoUpdate = false; radice.add(m); return m; };
  for (const [nome, pp] of gruppi) {
    const v0: { g: THREE.BufferGeometry; m: THREE.Matrix4 }[] = [], vp: typeof v0 = [], v1: typeof v0 = [], vl: typeof v0 = [], vo: typeof v0 = [];
    for (const p of pp) { const ba = baseOggetto(p), m = ba ? posa(appoggio(p.x, p.z, ...ba), p.giro, p.s) : matrice(p.x, altezzaTerreno(p.x, p.z) + (p.y ?? 0) - 0.03, p.z, p.giro, p.s), g = E0.get(p.m) ?? N.get(p.m); if (!g) { console.warn('manca il modello', p.m); continue; } const k = E1.get(p.m) ?? N.get(p.m + '_l1'); if (k) { v1.push({ g: k, m }); vl.push({ g: lieve(k), m }); vo.push({ g: perOmbra(k), m }); if ((q !== 'bassa' || p.m === 'forgia') && (q === 'ultra' || p.g !== 'lontane' || p.m === 'casa_bassa')) v0.push({ g, m }); } else if (q !== 'bassa' || g.index!.count < 9000) { vp.push({ g, m }); const e = g.index!.count > 900 ? lieve(g) : g; vl.push({ g: e, m }); vo.push({ g: e, m }); }
      if (/casa|padiglione/.test(p.m)) { const b = g.boundingBox!.clone(); b.min.x += 1.2; b.max.x -= 1.2; b.min.z += 1.2; b.max.z -= 1.2; giri.push({ inv: m.clone().invert(), b }); } }
    // indici in fila: [case intere][arredi][case leggere][tutto snello][tutto per l'ombra]. Vicino i primi due tratti, a media distanza il secondo e il terzo, lontano il quarto, nelle ombre il quinto.
    const conta = (v: typeof v0) => v.reduce((a, b) => a + b.g.index!.count, 0), a = conta(v0), b = conta(vp), c = conta(v1), l = conta(vl), om = conta(vo), m = fermo(unisci([...v0, ...vp, ...v1, ...vl, ...vo]), nome.startsWith('sottili') ? sottile : solido), gg = m.geometry; m.name = nome;
    const s = { m, c: gg.boundingSphere!, pieno: (a && !(q === 'media' && /sottili/.test(nome)) ? [0, a + b] : [a, b + c]) as [number, number], rado: [a, b + c] as [number, number], lieve: [a + b + c, l] as [number, number], piccolo: /sottili|arredi|banco|rovina|ponte|podere|campi|oltre/.test(nome), ombra: !senzaOmbra?.test(nome) }; statici.push(s);
    m.onBeforeShadow = () => { gg.setDrawRange(a + b + c + l, om); }; m.onAfterShadow = () => { gg.setDrawRange(...(m.userData.ora as [number, number])); }; m.userData.ora = s.pieno;
  }

  // --- natura
  const A = NATURA_LUMERIA, coppia = (n: string, l = ''): [THREE.BufferGeometry, THREE.Material, THREE.Material?][] => [[N.prendi(n + '_legno' + l), solido], [N.prendi(n + '_foglie' + l), verde, ombraV]];
  const boschi: Bosco[] = []; const vicino = { bassa: 0, media: 16, alta: 40, ultra: 80 }[q], medio = { bassa: 9, media: 22, alta: 62, ultra: 130 }[q], lontano = { bassa: 150, media: 240, alta: 420, ultra: 600 }[q];
  for (const v of [0, 1] as const) { const n = v ? 'albero_b' : 'albero_a'; boschi.push(new Bosco(radice as THREE.Group, [...A.alberi, ...A.fondo].filter((a) => a.v === v).map((a) => posa(appoggio(a.x, a.z, ...BASI.albero(a.s)), a.giro, a.s)), coppia(n), coppia(n, '_l1'), coppia(n, '_l2'), vicino, medio, lontano, { bassa: 12, media: 24, alta: 32, ultra: 50 }[q], q === 'media' ? 5 : 60, n, coppia(n, '_l3'))); }
  // tre forme di cespuglio, scelte dal posto: il basso e largo sta di preferenza nel prato, l'arbusto sul bordo del bosco
  const forma = (a: { x: number; z: number }) => Math.floor((Math.abs(Math.sin(a.x * 12.9898 + a.z * 78.233)) * 437.5) % 3);
  for (const [k, f] of ['a', 'b', 'c'].entries()) { const ces = (l = ''): [THREE.BufferGeometry, THREE.Material, THREE.Material?][] => [[N.prendi(`cespuglio_${f}_foglie${l}`), verde, ombraV]], pose = A.cespugli.filter((a) => forma(a) === k).map((a) => posa(appoggio(a.x, a.z, ...BASI.cespuglio(a.s)), a.giro, a.s * [0.95, 0.9, 0.8][k]));
    boschi.push(new Bosco(radice as THREE.Group, pose, ces(), ces('_l1'), null, vicino * 0.9, 0, { bassa: 50, media: 90, alta: 170, ultra: 260 }[q], { bassa: 0, media: 0, alta: 32, ultra: 50 }[q], 24, 'cespuglio')); }
  for (const t of ['roccia_a', 'roccia_b', 'roccia_c'] as const) boschi.push(new Bosco(radice as THREE.Group, A.massi.filter((a) => a.m === t && a.s > 0.2).map((a) => posa(appoggio(a.x, a.z, ...BASI.masso(a.s)), a.giro, a.s, a.s * (a.s < 0.6 && dalRuscello(a.x, a.z) < 2.4 ? 1.3 : 0.9))), [[N.prendi(t), solido]], [[N.prendi(t + '_l1'), solido]], null, vicino * 0.8, 0, { bassa: 70, media: 130, alta: 210, ultra: 300 }[q], { bassa: 9, media: 24, alta: 34, ultra: 50 }[q], 30, t));
  { const c: [THREE.BufferGeometry, THREE.Material][] = [[N.prendi('sassolino'), solido]]; boschi.push(new Bosco(radice as THREE.Group, A.massi.filter((a) => a.s <= 0.2).map((a) => posa(appoggio(a.x, a.z, ...BASI.masso(a.s)), a.giro, a.s * 1.15)), c, c, null, 0, 0, { bassa: 16, media: 30, alta: 48, ultra: 80 }[q], 0, 1, 'sassolino')); }
  if (q !== 'bassa') { const c: [THREE.BufferGeometry, THREE.Material][] = [[N.prendi('canna'), fronda]]; boschi.push(new Bosco(radice as THREE.Group, A.canne.map((a) => posa(appoggio(a.x, a.z, ...BASI.canna(a.s)), a.giro, a.s)), c, c, null, 0, 0, { bassa: 0, media: 45, alta: 90, ultra: 140 }[q], 0, 1, 'canna')); }
  if (q !== 'bassa') { const c: [THREE.BufferGeometry, THREE.Material][] = [[N.prendi('felce'), verde]]; boschi.push(new Bosco(radice as THREE.Group, A.felci.map((a) => posa(appoggio(a.x, a.z, ...BASI.ciuffo(a.s)), a.giro, a.s)), c, c, null, 0, 0, { bassa: 0, media: 34, alta: 70, ultra: 110 }[q], 0, 1, 'felce')); }
  if (q !== 'bassa') { const c: [THREE.BufferGeometry, THREE.Material][] = [[q === 'media' ? mezza(N.prendi('ciuffo')) : N.prendi('ciuffo'), fronda]]; boschi.push(new Bosco(radice as THREE.Group, A.ciuffi.filter((a) => dalRuscello(a.x, a.z) < 4.6 || pesiSuolo(a.x, a.z)[0] > (Math.hypot(a.x, a.z) < 30 ? 0.30 : 0.55)).map((a) => posa(appoggio(a.x, a.z, ...BASI.ciuffo(a.s)), a.giro, a.s)), c, c, null, 0, 0, { bassa: 0, media: 38, alta: 62, ultra: 100 }[q], 0, 1, 'ciuffo')); }
  const acqua = creaAcqua(q); radice.add(acqua);
  const gig = q === 'bassa' ? '_l2' : q === 'media' ? '_l1' : '', mg = matrice(ALBERO_GIGANTE.x, altezzaTerreno(ALBERO_GIGANTE.x, ALBERO_GIGANTE.z) - 0.05, ALBERO_GIGANTE.z, ALBERO_GIGANTE.giro);
  // [si vede][fa ombra]: due tratti della stessa geometria, l'ombra usa sempre un albero più leggero
  const gigO = { bassa: '_l2', media: '_l2', alta: '_l1', ultra: '_l1' }[q], gigante = (n: string, mat: THREE.Material) => { const v = N.prendi(n + gig), o = N.prendi(n + gigO), m = fermo(unisci([{ g: v, m: mg }, { g: o, m: mg }]), mat), gg = m.geometry, a = v.index!.count, b = o.index!.count; gg.setDrawRange(0, a); m.onBeforeShadow = () => gg.setDrawRange(a, b); m.onAfterShadow = () => gg.setDrawRange(0, a); m.name = 'gigante'; return m; };
  const gigL = gigante('albero_gigante_legno', solido), gigF = gigante('albero_gigante_foglie', verde); gigF.customDepthMaterial = ombraV;

  // --- pinnacoli: sempre presenti a ogni qualità
  const settori = new Map<number, { r: { g: THREE.BufferGeometry; m: THREE.Matrix4 }[]; v: { g: THREE.BufferGeometry; m: THREE.Matrix4 }[] }>(); // a spicchi: pochi disegni e fuori campo non costano
  for (const p of PINNACOLI) {
    let terra = 20; for (let k = 0; k < 16; k++) { const rr = 40 * p.s * (k < 8 ? 1 : 0.6), x = p.x + Math.cos(k * 0.785) * rr, z = p.z + Math.sin(k * 0.785) * rr; if (Math.max(Math.abs(x), Math.abs(z)) < 256) terra = Math.min(terra, altezzaTerreno(x, z) - 1); } if (p.z < -290) terra = altezzaTerreno(-42, -254) - 9; const m = matrice(p.x, terra, p.z, p.giro, p.s, (p.sy ?? 1) * p.s), vic = Math.max(Math.abs(p.x), Math.abs(p.z)) < 130, scolpito = vic && (q === 'alta' || q === 'ultra'), dett = q === 'ultra' || q === 'alta' ? (p.pagoda ? '' : p.z > -350 ? '_l1' : '_l2') : q === 'media' ? (p.pagoda ? '_l1' : vic || p.z > -350 && p.z < 0 ? '_l2' : '_l3') : p.pagoda ? '_l2' : '_l3', g0 = N.prendi(scolpito ? 'parete_' + p.m : 'pinnacolo_' + p.m + dett), v = [{ g: q === 'bassa' && Math.hypot(p.x, p.z) > 200 ? lieve(g0) : g0, m }]; // i due dentro la valle si toccano con mano: versione scolpita
    if (p.pagoda) { const g = N.prendi('pinnacolo_' + p.m), cima = cimaDi(g).applyMatrix4(m); v.push({ g: q === 'bassa' ? lieve(E1.prendi('pagoda')) : E1.prendi('pagoda'), m: matrice(cima.x, cima.y - 0.8, cima.z, 20, 1.45, 1.25) }); }
    const k = Math.floor((Math.atan2(p.x, -p.z) + 0.52) / 1.0472), s = settori.get(k) ?? { r: [], v: [] }; settori.set(k, s); s.r.push(...v); const fo = N.prendi(scolpito ? 'parete_' + p.m + '_foglie' : 'pinnacolo_' + p.m + '_foglie' + (q === 'alta' || q === 'ultra' ? (p.z < -350 ? '_l1' : '') : q === 'media' && vic ? '' : q === 'media' && p.pagoda ? '_l1' : '_l2')); s.v.push({ g: q === 'bassa' ? unaSuDue(fo, Math.hypot(p.x, p.z) > 200 ? 3 : 2) : fo, m });
  }
  // oltre il varco la valle continua (terreno.ts disegna la piana): qui il suo bosco, fino alle guglie lontane
  {
    const s = settori.get(0) ?? { r: [], v: [] }; settori.set(0, s); let c = 9; const cas = () => (c = (c * 16807) % 2147483647) / 2147483647; const quanti = { bassa: 16, media: 34, alta: 80, ultra: 140 }[q];
    for (let k = 0; k < quanti; k++) { const z = -275 - cas() ** 1.4 * 210, x = 4 + (z + 130) * 0.37 + (cas() - 0.5) * (120 - z * 0.25), m = matrice(x, altezzaFuori(x, z) - 1.8, z, cas() * 360, 1.1 + cas() * 0.9), l = cas() > 0.5 ? 'albero_a' : 'albero_b', dt = q === 'bassa' || z < -335 ? '_l3' : q === 'media' || z < -305 ? '_l2' : '_l1'; s.r.push({ g: N.prendi(l + '_legno' + dt), m }); s.v.push({ g: N.prendi(l + '_foglie' + dt), m }); } }
  for (const s of settori.values()) { fermo(unisci(s.r), solido, false).name = 'pinnacolo'; fermo(unisci(s.v), verde, false).name = 'pinnacolo_verde'; }

  // --- fuoco vero nella forgia, luce calda che trema
  const focolare = puntoDi(FORGIA, 1.25, 1.75), fuoco = new THREE.Vector3(focolare.x, altezzaTerreno(focolare.x, focolare.z) + 1.28 * FORGIA.s, focolare.z), fuochi = creaFuochi([fuoco], q); radice.add(fuochi.gruppo);

  const fr = new THREE.Frustum(), pv = new THREE.Matrix4(), cam = new THREE.Vector3(), soglia = { bassa: 0, media: 3, alta: 26, ultra: 60 }[q], soglia2 = { bassa: 24, media: 34, alta: 80, ultra: 300 }[q]; const daL = new THREE.Vector3(), aL = new THREE.Vector3(), raggio = new THREE.Ray(), urto = new THREE.Vector3();
  const su = new THREE.Vector3(0, 1, 0), dx = new THREE.Vector3().crossVectors(su, DIR_SOLE).normalize(), dy = new THREE.Vector3().crossVectors(DIR_SOLE, dx).normalize(), cen = new THREE.Vector3();
  // un oggetto fa ombra solo se l'ombra cade dove si guarda: si segue la sua sfera lungo la luce
  const sfO = new THREE.Sphere(), proietta = (c: THREE.Vector3, r: number) => { sfO.radius = r; for (let k = 0; k < 4; k++) { sfO.center.copy(c).addScaledVector(DIR_SOLE, -r * 0.55 * k); if (fr.intersectsSphere(sfO)) return true; } return false; };
  return {
    sole, puntiFuoco: [fuoco],
    aggiorna(_dt, tempo, camera, g) {
      uniformi.uTempo.value = tempo; uniformi.uGiocatore.value.set(g.x, g.y, g.z); camera.updateMatrixWorld(); cam.setFromMatrixPosition(camera.matrixWorld); uniformi.uCam.value.copy(cam);
      const val = THREE.MathUtils.smoothstep(Math.hypot(g.x, g.z + 6), 36, 66); chiarore.intensity = 0.22 + 0.73 * val; sole.intensity = 4.9 * (1 - 0.09 * val); sole.color.setRGB(1, 0.85 + 0.015 * val, 0.62 + 0.07 * val);
      // sole agganciato ai texel dell'ombra: niente tremolio mentre si cammina
      const c = sole.shadow.camera, texel = (c.right - c.left) / sole.shadow.mapSize.x || 0.04, avanti = (c.right - c.left) * 0.26; camera.getWorldDirection(cen); cen.y = 0; cen.normalize().multiplyScalar(avanti); cen.x += g.x; cen.y = g.y; cen.z += g.z;
      const a = Math.round(cen.dot(dx) / texel) * texel - cen.dot(dx), b = Math.round(cen.dot(dy) / texel) * texel - cen.dot(dy); cen.addScaledVector(dx, a).addScaledVector(dy, b); sole.target.position.copy(cen); sole.position.copy(cen).addScaledVector(DIR_SOLE, 95); sole.updateMatrixWorld(); sole.target.updateMatrixWorld();
      pv.multiplyMatrices((camera as THREE.PerspectiveCamera).projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pv);
      terreno.aggiorna(g.x, g.z, false, fr); erba?.aggiorna(fr, g); for (const s of boschi) s.aggiorna(fr, cam, proietta);
      for (const s of statici) { const d = s.c.center.distanceTo(cam) - s.c.radius * 0.6; s.m.userData.ora = d > soglia2 ? s.lieve : d > soglia ? s.rado : s.pieno; s.m.geometry.setDrawRange(...(s.m.userData.ora as [number, number])); s.m.castShadow = s.ombra && proietta(s.c.center, s.c.radius); }
      for (const s of statici) if (s.piccolo) s.m.visible = s.c.center.distanceTo(cam) - s.c.radius < vista; const vicinoG = Math.hypot(cam.x - ALBERO_GIGANTE.x, cam.z - ALBERO_GIGANTE.z) > 4; gigL.visible = gigF.visible = vicinoG; fuochi.aggiorna(tempo, cam);
    },
    collisioniCamera(da, a) {
      const tot = da.distanceTo(a); let libera = tot;
      for (const o of giri) { daL.copy(da).applyMatrix4(o.inv); aL.copy(a).applyMatrix4(o.inv); if (o.b.containsPoint(daL)) continue; raggio.origin.copy(daL); raggio.direction.copy(aL).sub(daL).normalize(); if (raggio.intersectBox(o.b, urto)) libera = Math.min(libera, urto.distanceTo(daL) - 0.3); }
      for (let i = 1; i <= 6; i++) { const k = i / 6, x = da.x + (a.x - da.x) * k, z = da.z + (a.z - da.z) * k; if (da.y + (a.y - da.y) * k < altezzaTerreno(x, z) + 0.35) { libera = Math.min(libera, tot * (i - 1) / 6 + 0.1); break; } }
      return Math.max(1.2, libera);
    },
    libera() { radice.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); solido.dispose(); sottile.dispose(); fronda.dispose(); verde.dispose(); ombraV.dispose(); terreno.libera(); amb.dispose(); foglie.dispose(); nuvole.dispose(); uniformi.uCol.value?.dispose(); uniformi.uRil.value?.dispose(); scena.environment = null; scena.remove(radice); },
  };
}
/** Solo la prima metà dei fili: a media qualità il ciuffo resta un ciuffo e costa la metà. */
function mezza(g: THREE.BufferGeometry) { const o = g.clone(), n = g.index!.count; o.setIndex(new THREE.BufferAttribute(g.index!.array.slice(0, Math.floor(n / 6) * 3), 1)); return o; }
function cimaDi(g: THREE.BufferGeometry) { const p = g.attributes.position, c = new THREE.Vector3(0, -1e9, 0); for (let i = 0; i < p.count; i++) if (p.getY(i) > c.y) c.set(p.getX(i), p.getY(i), p.getZ(i)); return c; }
