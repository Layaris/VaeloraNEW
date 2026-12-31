// Il mondo visibile: Valle di Lumeria con il suo Borgo. Da fuori si usa solo creaMondo (contratto in docs/CONTRATTI.md).
import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer';
import { pini, ripiani } from './pini.ts';
import { ALBERO_GIGANTE, altezzaFuori, altezzaTerreno, appoggio, baseOggetto, type Posato, FORGIA, LAGO, PINNACOLI, POSE, POSE_TERRE, puntoDi } from '@vaelora/mappe';
import { FINESTRA, PEZZO, svolgi, TIPI } from './calcoli.ts';
import { creaCantiere } from './cantiere.ts';
import { blocchi } from './blocchi.ts';
import { creaAria, creaTerre, DOPO, type Vesti } from './terre.ts';
import { caricaModello, caricaTexture } from '../grafica/carica.ts';
import { OMBRA_COPIE } from '../grafica/ombra.ts';
import { LIVELLI, type Qualita } from '../grafica/qualita.ts';
import { caricaStrati, rilieviFini, DIR_SOLE, materialeFoglie, materialeMondo, ombraFoglie, uniformi } from './materiali.ts';
import { creaCielo, luceAmbiente } from './cielo.ts';
import { creaLanterne } from './lanterne.ts';
import { creaPioggia } from './pioggia.ts';
import { creaAtmosfera, type Atmosfera } from './atmosfera.ts';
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
  /** che ora è e che tempo fa, adesso; sottoterra non c'è */ atmosfera?: Atmosfera;
  /** si risolve quando il mondo attorno all'eroe è tutto al suo posto (per scatti e prove) */
  pronto(): Promise<void>;
  libera(): void;
}

/** I pezzi di un modello per nome. Se il codice ne chiede uno che nel file non c'è, lo dice con nome e file invece di rompersi più avanti. */
export class Pezzi extends Map<string, THREE.BufferGeometry> {
  constructor(readonly file: string) { super(); }
  prendi(nome: string): THREE.BufferGeometry {
    const g = this.get(nome); if (g) return g; const radice = nome.replace(/_l\d$/, '');
    throw new Error(`Mondo: nel file ${this.file} manca il pezzo "${nome}". Nomi simili presenti: ${[...this.keys()].filter((k) => k.startsWith(radice)).join(', ') || 'nessuno'}. Va rifatto con la sua ricetta in art/sorgenti.`);
  }
}
/** Toglie le trasformazioni di compressione: ogni pezzo diventa una geometria in metri, pronta da unire. */
export function scomponi(radice: THREE.Object3D, file: string): Pezzi {
  const p = new Pezzi(file); for (const f of smonta(radice, p)) f(); return p;
}
/** Come `scomponi`, ma un pezzo per volta lasciando passare i fotogrammi: serve ai file scaricati mentre si gioca. */
async function scomponiPiano(radice: THREE.Object3D, file: string): Promise<Pezzi> {
  const p = new Pezzi(file); for (const f of smonta(radice, p)) { f(); await new Promise((r) => setTimeout(r, 6)); } return p;
}
function smonta(radice: THREE.Object3D, p: Pezzi): (() => void)[] {
  const fare: (() => void)[] = []; radice.updateMatrixWorld(true);
  radice.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) fare.push(() => { const s = m.geometry, n = s.attributes.position.count, g = new THREE.BufferGeometry(), v = new THREE.Vector3(), pos = new Float32Array(n * 3), nor = new Int8Array(n * 4);
    const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes.position, i).applyMatrix4(m.matrixWorld).toArray(pos, i * 3); if (s.attributes.normal) { v.fromBufferAttribute(s.attributes.normal, i).applyMatrix3(nm).normalize(); nor[i * 4] = v.x * 127; nor[i * 4 + 1] = v.y * 127; nor[i * 4 + 2] = v.z * 127; } }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); const u = new Uint16Array(n * 2), c = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { u[i * 2] = s.attributes.uv.getX(i) * 65535; u[i * 2 + 1] = s.attributes.uv.getY(i) * 65535; const q = s.attributes.color; c[i * 4] = q.getX(i) * 255 + 0.5; c[i * 4 + 1] = q.getY(i) * 255 + 0.5; c[i * 4 + 2] = q.getZ(i) * 255 + 0.5; c[i * 4 + 3] = q.getW(i) * 255 + 0.5; }
    g.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setIndex(s.index); g.computeBoundingSphere(); g.computeBoundingBox(); p.set(m.name || o.parent!.name, g); }); });
  return fare;
}
/** Versione leggera di un pezzo, fatta mentre si carica: niente file in più da scaricare. Toglie i pezzetti e tiene la sagoma. */
export function snella(g: THREE.BufferGeometry, quanto: number, errore: number, /** tiene anche i pezzetti staccati (i conci di un muro) */ tutti = false): THREE.BufferGeometry {
  const ix = Uint32Array.from(g.index!.array), n = g.attributes.position.count; if (ix.length < 300) return g;
  const [nuovi] = MeshoptSimplifier.simplify(ix, g.attributes.position.array as Float32Array, 3, Math.round(ix.length * quanto / 3) * 3, errore, tutti ? [] : ['Prune']); if (nuovi.length < 36 || nuovi.length > ix.length * 0.92) return g;
  const posto = new Int32Array(n).fill(-1), usati: number[] = []; for (let i = 0; i < nuovi.length; i++) { const v = nuovi[i]; if (posto[v] < 0) { posto[v] = usati.length; usati.push(v); } nuovi[i] = posto[v]; }
  const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color', 'lastra']) { const a = g.attributes[k] as THREE.BufferAttribute; if (!a) continue; const t = a.itemSize, d = new (a.array.constructor as Float32ArrayConstructor)(usati.length * t); for (let i = 0; i < usati.length; i++) for (let j = 0; j < t; j++) d[i * t + j] = a.array[usati[i] * t + j]; o.setAttribute(k, new THREE.BufferAttribute(d, t, a.normalized)); }
  o.setIndex(new THREE.BufferAttribute(nuovi, 1)); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return o;
}
/** Unisce copie spostate dei pezzi in una sola geometria. */
export function unisci(voci: { g: THREE.BufferGeometry; m: THREE.Matrix4 }[]): THREE.BufferGeometry {
  let nv = 0, ni = 0; for (const { g } of voci) { nv += g.attributes.position.count; ni += g.index!.count; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), col = new Uint8Array(nv * 4), ix = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let a = 0, b = 0;
  for (const { g, m } of voci) { const n = g.attributes.position.count, p = g.attributes.position.array, q = g.attributes.normal.array; nm.getNormalMatrix(m);
    for (let i = 0; i < n; i++) { v.fromArray(p, i * 3).applyMatrix4(m).toArray(pos, (a + i) * 3); v.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2]).applyMatrix3(nm).normalize(); nor[(a + i) * 4] = v.x * 127; nor[(a + i) * 4 + 1] = v.y * 127; nor[(a + i) * 4 + 2] = v.z * 127; }
    uv.set(g.attributes.uv.array as Uint16Array, a * 2); col.set(g.attributes.color.array as Uint8Array, a * 4); const s = g.index!.array; for (let i = 0; i < s.length; i++) ix[b + i] = s[i] + a; a += n; b += s.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
/** Foglie e legno di un albero in una maglia sola, per la sola ombra: un disegno invece di due. Il legno guarda un punto pieno dell'immagine delle foglie e ha il rosso a zero, così ombraFoglie() lo riconosce. */
function ombraUnica(foglie: THREE.BufferGeometry, legno: THREE.BufferGeometry): THREE.BufferGeometry {
  const w = legno.clone(), n = w.attributes.position.count, u = new Uint16Array(n * 2), c = new Uint8Array(n * 4), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { u[i * 2] = 0.6475 / 32 * 65535; u[i * 2 + 1] = 0.0332 / 32 * 65535; c[i * 4 + 3] = 255; }
  w.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); w.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); return unisci([{ g: foglie, m }, { g: w, m }]);
}
const matrice = (x: number, y: number, z: number, giro: number, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro * Math.PI / 180), new THREE.Vector3(s, sy, s));
/** Posa sul terreno: la base segue il pendio e non resta mai sospesa (prova in packages/mappe). */
const posa = (a: Posato, giro: number, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(a.x, a.y, a.z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(a.nx, a.ny, a.nz)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro * Math.PI / 180)), new THREE.Vector3(s, sy, s));

interface Quadro { x: number; z: number; r: number; m: Float32Array; c: Float32Array; sf: THREE.Sphere }
/** Tutte le copie di una pianta o di un sasso, a quadrati di 64 m che arrivano e se ne vanno. A ogni fotogramma si scelgono i dettagli e si manda alla scheda video solo quello che si vede. */
class Bosco {
  private pieni: THREE.InstancedMesh[]; private radi: THREE.InstancedMesh[]; private minimi: THREE.InstancedMesh[] = []; private remoti: THREE.InstancedMesh[] = []; private ombre: THREE.InstancedMesh[]; private quadri = new Map<number, Quadro>(); private sfera = new THREE.Sphere(); private g = new THREE.Sphere(); private cc = new THREE.Vector3(); private intero: boolean; private erboso: boolean; private stretta = 1; private pesi: number[];
  constructor(gruppo: THREE.Group, pieno: Vesti, rado: Vesti, minimo: Vesti | null, private vicino: number, private medio: number, readonly lontano: number, private ombraFino: number, maxVicini: number, nome: string, quanti: number, remoto: Vesti | null = null, /** triangoli che la specie può costare in tutto: se si passa, i dettagli si avvicinano all'eroe */ private tetto = Infinity, /** la maglia che fa ombra, se non è quella di mezzo */ ombrosa: Vesti | null = null) {
    const peso = (l: Vesti | null) => (l ?? []).reduce((a, [ge]) => a + ge.index!.count / 3, 0); this.pesi = [pieno, rado, minimo, remoto].map(peso); this.intero = nome.startsWith('balza'); this.erboso = nome === 'ciuffo' || nome === 'canna' || nome === 'felce';
    for (const [q] of pieno) if (!this.g.radius) this.g.copy(q.boundingSphere!); else this.g.union(q.boundingSphere!);
    const fai = (l: Vesti, n: number, ombra: boolean) => l.map(([ge, ma, om]) => { const i = new THREE.InstancedMesh(ge, ma, n); i.frustumCulled = false; i.castShadow = ombra; i.receiveShadow = true; if (om) i.customDepthMaterial = om; i.count = 0; i.visible = false; i.matrixAutoUpdate = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); i.name = nome + (ombra ? '_o' : l === pieno ? '_0' : l === rado ? '_1' : l === minimo ? '_2' : '_3'); gruppo.add(i); return i; });
    this.pieni = fai(pieno, vicino ? maxVicini : 1, false); this.radi = fai(rado, quanti, false); if (minimo) this.minimi = fai(minimo, quanti, false); if (remoto) this.remoti = fai(remoto, quanti, false);
    this.ombre = fai(ombrosa ?? (minimo && nome.startsWith('cedro') ? minimo : rado), ombraFino ? 48 : 1, true); for (const o of this.ombre) { o.receiveShadow = false; o.onBeforeShadow = () => { o.count = o.userData.n; }; o.onAfterShadow = () => { o.count = 0; }; }
  }
  metti(k: number, tx: number, tz: number, m: Float32Array) {
    const n = m.length / 16; if (!n) return; const c = new Float32Array(n * 4), v = this.cc, mt = new THREE.Matrix4(); let y0 = Infinity, y1 = -Infinity, rm = 0;
    for (let i = 0; i < n; i++) { mt.fromArray(m, i * 16); v.copy(this.g.center).applyMatrix4(mt); const r = this.g.radius * mt.getMaxScaleOnAxis(); c.set([v.x, v.y, v.z, r], i * 4); y0 = Math.min(y0, v.y - r); y1 = Math.max(y1, v.y + r); rm = Math.max(rm, r); }
    const x = (tx + 0.5) * PEZZO, z = (tz + 0.5) * PEZZO; this.quadri.set(k, { x, z, r: PEZZO * 0.708 + rm, m, c, sf: new THREE.Sphere(new THREE.Vector3(x, (y0 + y1) / 2, z), Math.hypot(PEZZO * 0.708 + rm, (y1 - y0) / 2)) });
  }
  togli(k: number) { this.quadri.delete(k); }
  aggiorna(fr: THREE.Frustum, cam: THREE.Vector3, proietta: (c: THREE.Vector3, r: number) => boolean) {
    let a = 0, b = 0, w = 0, e = 0, l = 0, costo = 0; const max = this.vicino ? this.pieni[0].instanceMatrix.count : 0, mo = this.ombraFino ? 48 : 0, tetto = this.radi[0].instanceMatrix.count, S = this.sfera;
    const copia = (su: THREE.InstancedMesh[], i: number, m: Float32Array, da: number, f = 1) => { for (const p of su) { const o = p.instanceMatrix.array, t = i * 16; for (let k = 0; k < 16; k++) o[t + k] = m[da + k]; if (f < 1) for (let k = 0; k < 11; k++) o[t + k] *= f; } };
    for (let prova = 0; prova < 8; prova++) { a = b = w = e = l = 0; const vicino = this.vicino * Math.max(0.5, this.stretta), medio = this.medio * Math.max(0.5, this.stretta), lontano = this.lontano * Math.min(1, 0.45 + 0.6 * this.stretta);
    for (const q of this.quadri.values()) {
      const dq = Math.hypot(q.x - cam.x, q.z - cam.z) - q.r; if (dq > lontano) continue; const visto = fr.intersectsSphere(q.sf), ombra = dq < this.ombraFino; if (!visto && !ombra) continue; const { m, c } = q;
      for (let i = 0, n = m.length / 16; i < n; i++) {
        const j = i * 4, k = i * 16, r = c[j + 3], dx = c[j] - cam.x, dz = c[j + 2] - cam.z, d = Math.sqrt(dx * dx + dz * dz) - r; if (d > lontano) continue;
        const bx = m[k + 12] - cam.x, bz = m[k + 14] - cam.z, vq = bx * bx + bz * bz; if (vq < (this.erboso ? 30 : 12.25) && !this.intero) continue; // lezione VE4: mai tronchi addosso alla camera
        const cala = this.erboso && vq < 110 ? (Math.sqrt(vq) - 5.4) / 5.1 : 1; // i ciuffi alti crescono piano allontanandosi: mai lame giganti in primo piano
        S.center.set(c[j], c[j + 1], c[j + 2]); S.radius = r;
        if (ombra && d < this.ombraFino && w < mo && proietta(S.center, r)) { copia(this.ombre, w, m, k); w++; }
        if (!visto || !fr.intersectsSphere(S)) continue;
        if (d < vicino && a < max) copia(this.pieni, a++, m, k, cala); else if (d > medio * 3.4 && this.remoti.length) { if (l < tetto) copia(this.remoti, l++, m, k); } else if (d > medio && this.minimi.length) { if (e < tetto) copia(this.minimi, e++, m, k); } else if (b < tetto) copia(this.radi, b++, m, k, cala);
      }
    }
    costo = a * this.pesi[0] + b * this.pesi[1] + e * this.pesi[2] + l * this.pesi[3]; if (costo <= this.tetto || this.stretta < 0.2) break; this.stretta *= 0.88; }
    if (this.stretta < 1 && costo < this.tetto * 0.6) this.stretta = Math.min(1, this.stretta * 1.02);
    const chiudi = (su: THREE.InstancedMesh[], n: number) => { for (const p of su) { p.count = n; p.visible = n > 0; if (n) { p.instanceMatrix.clearUpdateRanges(); p.instanceMatrix.addUpdateRange(0, n * 16); p.instanceMatrix.needsUpdate = true; } } };
    chiudi(this.pieni, a); chiudi(this.radi, b); chiudi(this.minimi, e); chiudi(this.remoti, l); chiudi(this.ombre, w); for (const o of this.ombre) o.userData.n = w;
  }
}

/** Una scheda di foglie ogni due (o tre): per il verde lontano sui telefoni. Le schede hanno quattro vertici di fila. */
function unaSuDue(g: THREE.BufferGeometry, ogni = 2): THREE.BufferGeometry {
  const a = g.index!.array, o: number[] = []; for (let i = 0; i < a.length; i += 3) if ((Math.min(a[i], a[i + 1], a[i + 2]) >> 2) % ogni === 0) o.push(a[i], a[i + 1], a[i + 2]);
  const n = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) n.setAttribute(k, v); n.setIndex(o); return n;
}

/** L'interno della Cripta: si scarica solo quando ci si entra. */
export const creaCripta = async (...a: Parameters<typeof import('./cripta.ts')['creaCripta']>) => (await import('./cripta.ts')).creaCripta(...a);

export async function creaMondo(scena: THREE.Scene, opz: { qualita: Qualita; renderer: THREE.WebGLRenderer; avanzamento?: (f: number) => void; /** dove nasce l'eroe: quel pezzo di mondo è pronto prima di cominciare */ da?: { x: number; z: number } }): Promise<Mondo> {
  const cantiere = creaCantiere(), nasce = opz.da && Number.isFinite(opz.da.x + opz.da.z) ? opz.da : { x: 0, z: 0 }; cantiere.centro(nasce.x, nasce.z);
  const { qualita: q, renderer } = opz, livello = LIVELLI[q]; let fatti = 0; const avanza = <T>(p: Promise<T>) => p.then((v) => { opz.avanzamento?.(++fatti / 7); return v; });
  const filtro = Math.min(livello.anisotropia, renderer.capabilities.getMaxAnisotropy());
  // il terreno si prepara in disparte mentre arrivano i modelli
  const terreno = creaTerreno(q, cantiere, renderer); terreno.servi(nasce.x, nasce.z); await MeshoptSimplifier.ready; const aria = creaAria(); aria.scatta(nasce.x, nasce.z, altezzaTerreno(nasce.x, nasce.z));
  const [, l0, l1, nat, foglie, nuvole] = await Promise.all([avanza(caricaStrati(filtro)), avanza(caricaModello('/modelli/edifici/borgo_l0.glb')), avanza(caricaModello('/modelli/edifici/borgo_l1.glb')), avanza(caricaModello('/modelli/natura/natura.glb')), avanza(caricaTexture('/texture/mondo/foglie_bc.ktx2', true, false)), avanza(caricaTexture(q === 'bassa' || q === 'media' ? '/texture/mondo/nuvole_piccole.webp' : '/texture/mondo/nuvole.webp', false, true))]);
  const E0 = scomponi(l0.scene, 'borgo_l0.glb'), E1 = scomponi(l1.scene, 'borgo_l1.glb'), N = scomponi(nat.scene, 'natura.glb'), B = blocchi(); const radice = new THREE.Group(); radice.name = 'mondo'; radice.matrixAutoUpdate = false; scena.add(radice); radice.add(terreno.gruppo); uniformi.uAlt.value = terreno.altezze;
  const lievi = new Map<THREE.BufferGeometry, THREE.BufferGeometry>(), ombreE = new Map<THREE.BufferGeometry, THREE.BufferGeometry>(), una = (m: typeof lievi, g: THREE.BufferGeometry, k: number, e: number) => { let o = m.get(g); if (!o) m.set(g, o = snella(g, k, e)); return o; };
  const lieve = (g: THREE.BufferGeometry) => (g.index!.count > 12000 ? una(lievi, g, 0.41, 0.012) : una(lievi, g, 0.31, 0.03)) /* case e tetti: con più tolleranza sparirebbero file di tegole e si vedrebbe il cielo attraverso */, perOmbra = (g: THREE.BufferGeometry) => una(ombreE, g, 0.2, 0.06);
  const solido = materialeMondo(q), sottile = materialeMondo(q, true), fronda = materialeMondo(q), verde = materialeFoglie(q, foglie), ombraV = ombraFoglie(foglie);
  // le copie hanno materiali propri, uguali: passando lo stesso materiale da una copia a un pezzo unico three ricontrolla tutto il programma a ogni cambio
  const solidoC = materialeMondo(q), verdeC = materialeFoglie(q, foglie), ombraVC = ombraFoglie(foglie), ombraC = OMBRA_COPIE;

  fronda.side = THREE.DoubleSide; // canne ed erba alta sono nastri: si vedono dai due lati, mai pannocchie senza gambo

  // --- cielo e luce
  const cielo = creaCielo(nuvole); radice.add(cielo); const amb = luceAmbiente(renderer, cielo); scena.environment = amb; scena.environmentIntensity = 1.45; scena.background = null; const atmosfera = creaAtmosfera(cielo, scena), cChiaro = new THREE.Color(0.79, 0.81, 0.78);
  const sole = new THREE.DirectionalLight(new THREE.Color(1, 0.865, 0.69), 4.9); sole.castShadow = true; radice.add(sole, sole.target);
  // sotto gli alberi della valle il cielo schiarisce l'ombra (lupi e guerriero si devono leggere); nel Borgo ne resta un filo per aprire le ombre, e il sole è un poco più dorato. Il sole cala di quanto basta perché i prati in luce non cambino
  const chiarore = new THREE.AmbientLight(new THREE.Color(0.79, 0.81, 0.78), 0); radice.add(chiarore);

  // --- terreno ed erba
  const erba = creaErba(q, terreno.pesi, terreno.altezze, FINESTRA); for (const e of erba) { radice.add(e.rete); terreno.ascolta(e.rileggi); }
  const lanterne = creaLanterne(q, altezzaTerreno), acquaAria = creaPioggia(q, terreno.altezze, FINESTRA, terreno.pesi); radice.add(lanterne.gruppo, acquaAria.gruppo);

  // --- edifici: un disegno per gruppo, due dettagli
  const statici: { m: THREE.Mesh; c: THREE.Sphere; pieno: [number, number]; rado: [number, number]; lieve: [number, number]; /** luogo nuovo: fin dove si vede, in parti di `vista` */ terre: number; piccolo: boolean; ombra: boolean }[] = []; const senzaOmbra = { bassa: /lontane|oltre|sottili|campi|podere|sud|arredi|banco/, media: /lontane|campi/, alta: null, ultra: null }[q]; const vista = { bassa: 70, media: 110, alta: 170, ultra: 260 }[q]; const gruppi = new Map<string, typeof POSE>(); const SOTTILI = /lanterna|stendardo|tettoia|bancarella|staccionata|paletto|cavalletto|rastrelliera|pozzo|carretto|tavolo/;
  /** pezzi grandi ma aperti sotto (tettoie, portale, banchi): si aprono a retino quando stanno tra la camera e l'eroe. Le case no: lì la camera si avvicina */ const APRE = /^(banco|forgia|portale|arredi|podere|ponte|rovina|oltre)$/;
  const TERRE = new Set(POSE_TERRE.map((p) => 'terre_' + p.g)); for (const p of POSE_TERRE) { if (p.m === 'cedro_nero') continue; const g = 'terre_' + p.g; if (!gruppi.has(g)) gruppi.set(g, []); gruppi.get(g)!.push(p); }
  // in alta le case dietro la piazza e gli oggetti di una stessa tana si disegnano insieme: con la folla i disegni contano più dei triangoli
  const insieme = q !== 'alta' && q !== 'ultra' ? () => null : (p: (typeof POSE)[number]) => (p.g === 'lontane' ? 'lontane' : p.g === 'campi' ? `campi_${Math.floor((p.z + 20) / 50)}` : SOTTILI.test(p.m) && p.z <= 9 ? (p.z > -16 ? 'banco' : p.z > -55 ? 'arredi' : p.g === 'podere' ? 'podere' : null) : p.g === 'ponte' ? 'oltre' : null); /* le cose sottili stanno con quelle del loro posto: stesso materiale, un disegno e un'ombra in meno per gruppo */
  for (const [i, p] of POSE.entries()) { const g = insieme(p) ?? (p.g === 'sud' && /casa|padiglione/.test(p.m) || p.m === 'casa_bassa' || p.g === 'lontane' || p.g === 'campi' ? p.g + '_' + i : SOTTILI.test(p.m) ? (p.z > 9 ? 'sottili_sud' : p.z > -16 ? 'sottili' : p.z > -55 ? 'sottili_nord' : 'sottili_' + p.g) : p.g); if (!gruppi.has(g)) gruppi.set(g, []); gruppi.get(g)!.push(p); }
  const ostacoliCamera: THREE.Box3[] = []; const giri: { inv: THREE.Matrix4; b: THREE.Box3 }[] = [];
  const fermo = (g: THREE.BufferGeometry, mat: THREE.Material, ombra = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = ombra; m.receiveShadow = true; m.matrixAutoUpdate = false; radice.add(m); return m; };
  let T: Pezzi | null = null; const grandi = new Set<string>(); // gruppi con un pezzo che arriva dopo (borgo_vicino.glb): intanto si vede la sua versione leggera
  const componi = (nome: string, pp: typeof POSE) => {
    const v0: { g: THREE.BufferGeometry; m: THREE.Matrix4 }[] = [], vp: typeof v0 = [], v1: typeof v0 = [], vl: typeof v0 = [], vo: typeof v0 = [];
    for (const p of pp) { if (p.m === 'falo' || p.m === 'cova') continue; /* il modello lo mette chi mette le cose del gioco, la fiamma terre.ts */ const ba = baseOggetto(p), m = ba ? posa(appoggio(p.x, p.z, ...ba), p.giro, p.s) : matrice(p.x, altezzaTerreno(p.x, p.z) + (p.y ?? 0) - 0.03, p.z, p.giro, p.s), g = E0.get(p.m) ?? (E1.has(p.m) && !N.has(p.m) ? (grandi.add(nome), E1.get(p.m)) : undefined) ?? N.get(p.m) ?? T?.get(p.m) ?? B.get(p.m); if (!g) { console.warn('manca il modello', p.m); continue; } const k = E1.get(p.m) ?? N.get(p.m + '_l1') ?? T?.get(p.m + '_l1'); if (k) { v1.push({ g: k, m }); vl.push({ g: lieve(k), m }); vo.push({ g: perOmbra(k), m }); if ((q !== 'bassa' || p.m === 'forgia') && (q === 'ultra' || p.g !== 'lontane' || p.m === 'casa_bassa')) v0.push({ g, m }); } else if (q !== 'bassa' || g.index!.count < 9000) { vp.push({ g, m }); const e = g.index!.count > 900 ? lieve(g) : g; vl.push({ g: e, m }); vo.push({ g: e, m }); }
      if (/casa|padiglione/.test(p.m) && !grandiFatti) { const b = g.boundingBox!.clone(); b.min.x += 1.2; b.max.x -= 1.2; b.min.z += 1.2; b.max.z -= 1.2; giri.push({ inv: m.clone().invert(), b }); } }
    if (!v0.length && !vp.length && !v1.length && !vl.length) return; // un gruppo che ha solo cose messe da altri: una maglia vuota costa comunque un disegno e la sua ombra
    // indici in fila: [case intere][arredi][case leggere][tutto snello][tutto per l'ombra]. Vicino i primi due tratti, a media distanza il secondo e il terzo, lontano il quarto, nelle ombre il quinto.
    const conta = (v: typeof v0) => v.reduce((a, b) => a + b.g.index!.count, 0), a = conta(v0), b = conta(vp), c = conta(v1), l = conta(vl), om = conta(vo), m = fermo(unisci([...v0, ...vp, ...v1, ...vl, ...vo]), nome.startsWith('sottili') || APRE.test(nome) || TERRE.has(nome) ? sottile : solido), gg = m.geometry; m.name = nome;
    const s = { m, c: gg.boundingSphere!, pieno: (a && !(q === 'media' && /sottili/.test(nome)) ? [0, a + b] : [a, b + c]) as [number, number], rado: [a, b + c] as [number, number], lieve: [a + b + c, l] as [number, number], terre: TERRE.has(nome) ? (/cedro|cerchio|cripta|bocca/.test(nome) ? 2.6 : 1.1) : 0, piccolo: /sottili|arredi|banco|rovina|ponte|podere|campi|oltre/.test(nome), ombra: TERRE.has(nome) ? q !== 'bassa' : !senzaOmbra?.test(nome) }; statici.push(s);
    m.onBeforeShadow = () => { gg.setDrawRange(a + b + c + l, om); }; m.onAfterShadow = () => { gg.setDrawRange(...(m.userData.ora as [number, number])); }; m.userData.ora = s.pieno;
  };
  let grandiFatti = false; for (const [nome, pp] of gruppi) if (!pp.some((p) => DOPO.test(p.m))) componi(nome, pp);

  // --- natura
  const coppia = (n: string, l = ''): Vesti => [[N.prendi(n + '_legno' + l), solidoC, ombraC], [N.prendi(n + '_foglie' + l), verdeC, ombraVC]];
  const boschi = new Map<number, Bosco>(), vicino = { bassa: 0, media: 16, alta: 35, ultra: 80 }[q], medio = { bassa: 7, media: 22, alta: 54, ultra: 130 }[q], lontano = { bassa: 130, media: 240, alta: 420, ultra: 600 }[q], per = <T>(v: Record<Qualita, T>) => v[q];
  for (const v of [0, 1] as const) { const n = TIPI[v]; boschi.set(v, new Bosco(radice as THREE.Group, coppia(n), coppia(n, '_l1'), coppia(n, '_l2'), vicino, medio, lontano, per({ bassa: 12, media: 24, alta: 32, ultra: 50 }), q === 'media' ? 5 : 60, n, per({ bassa: 400, media: 900, alta: 1800, ultra: 2600 }), coppia(n, '_l3'), per({ bassa: 30e3, media: 66e3, alta: 180e3, ultra: 9e5 }), [[ombraUnica(N.prendi(n + '_foglie_l1'), N.prendi(n + '_legno_l1')), verdeC, ombraVC]])); }
  for (const [k, f] of ['a', 'b', 'c'].entries()) { const ces = (l = ''): Vesti => [[N.prendi(`cespuglio_${f}_foglie${l}`), verdeC, ombraVC]]; boschi.set(2 + k, new Bosco(radice as THREE.Group, ces(), ces('_l1'), null, vicino * 0.65, 0, per({ bassa: 50, media: 90, alta: 170, ultra: 260 }), per({ bassa: 0, media: 0, alta: 32, ultra: 50 }), 24, 'cespuglio', 500)); }
  for (const [k, t] of ['roccia_a', 'roccia_b', 'roccia_c'].entries()) boschi.set(5 + k, new Bosco(radice as THREE.Group, [[N.prendi(t), solidoC, ombraC]], [[N.prendi(t + '_l1'), solidoC, ombraC]], null, vicino * 0.8, 0, per({ bassa: 70, media: 130, alta: 210, ultra: 300 }), per({ bassa: 9, media: 24, alta: 34, ultra: 50 }), 30, t, 1100));
  const minuti = (t: number, g: THREE.BufferGeometry, m: THREE.Material, fino: number, quanti: number) => { if (fino) boschi.set(t, new Bosco(radice as THREE.Group, [[g, m]], [[g, m]], null, 0, 0, fino, 0, 1, TIPI[t], quanti)); };
  minuti(8, N.prendi('sassolino'), solidoC, per({ bassa: 12, media: 30, alta: 48, ultra: 80 }), 900); minuti(9, N.prendi('canna'), fronda, per({ bassa: 0, media: 45, alta: 46, ultra: 140 }), 400); /* da 90 a 64: dalla piazza si pagava un disegno per venti canne che nessuno vede */ minuti(10, N.prendi('felce'), verdeC, per({ bassa: 0, media: 34, alta: 54, ultra: 110 }), 1200); minuti(11, q === 'media' ? mezza(N.prendi('ciuffo')) : N.prendi('ciuffo'), fronda, per({ bassa: 0, media: 38, alta: 46 /* più in là ci sono i ciuffi di mezzo di erba.ts */, ultra: 100 }), 4000);
  // piante e sassi arrivano a quadrati di 64 m, un po' prima di vedersi, e se ne vanno quando restano indietro
  const qui = new Map<number, 'arriva' | 'c\'è'>(), arrivati = new Map<number, [number, number, Float32Array[]]>(), quanto = Math.max(...[...boschi.values()].map((b) => b.lontano)) + 60, meta = 8; let seminato = '';
  const semina = (x: number, z: number, subito = false) => {
    const cx = Math.floor(x / PEZZO), cz = Math.floor(z / PEZZO), ora = `${cx},${cz}`; if (ora === seminato && !subito) return; seminato = ora; const l = Math.ceil(quanto / PEZZO) + 1;
    for (let i = cx - l; i <= cx + l; i++) for (let j = cz - l; j <= cz + l; j++) { if (i < -meta || j < -meta || i >= meta || j >= meta) continue; const d = Math.hypot((i + 0.5) * PEZZO - x, (j + 0.5) * PEZZO - z) - PEZZO * 0.71, k = (i + 64) * 128 + j + 64; if (d > quanto) continue; const s = qui.get(k), posa = (v: Float32Array[]) => { if (qui.get(k) !== 'arriva') return; qui.set(k, 'c\'è'); arrivati.set(k, [i, j, v]); for (const [t, b] of boschi) b.metti(k, i, j, v[t]); };
      if (subito && d < 30 && s !== 'c\'è') { qui.set(k, 'arriva'); posa(svolgi({ t: 'natura', tx: i, tz: j })); } else if (!s) { qui.set(k, 'arriva'); cantiere.chiedi({ t: 'natura', tx: i, tz: j }, 10, posa); } }
    for (const [k, s] of qui) { const i = Math.floor(k / 128) - 64, j = (k % 128) - 64; if (s === 'c\'è' && Math.hypot((i + 0.5) * PEZZO - x, (j + 0.5) * PEZZO - z) > quanto + 160) { qui.delete(k); arrivati.delete(k); for (const b of boschi.values()) b.togli(k); } }
  };
  semina(nasce.x, nasce.z);
  const terre = creaTerre({ q, radice, vicino, lontano, solido: solidoC, unico: solido, ombra: ombraC, altezza: altezzaTerreno,
    apri: async (file) => scomponiPiano((await caricaModello('/modelli/' + file)).scene, file),
    bosco: (t, ...a) => { const b = new Bosco(radice, ...a); for (const [k, [i, j, v]] of arrivati) b.metti(k, i, j, v[t]); boschi.set(t, b); },
    luoghi: (p) => { T = p; return [...gruppi].filter(([, pp]) => pp.some((o) => DOPO.test(o.m) && o.m !== 'falo')).map(([nome, pp]) => () => componi(nome, pp)); } });
  const acqua = creaAcqua(q), lago = acqua.children[0]; radice.add(acqua, lago); const orizzonte = { bassa: 240, media: 330, alta: 520, ultra: 700 }[q]; // oltre questa distanza la foschia copre il Borgo e le acque: non si disegnano
  const gig = q === 'bassa' ? '_l2' : q === 'media' ? '_l1' : '', mg = matrice(ALBERO_GIGANTE.x, altezzaTerreno(ALBERO_GIGANTE.x, ALBERO_GIGANTE.z) - 0.05, ALBERO_GIGANTE.z, ALBERO_GIGANTE.giro);
  // [si vede][fa ombra]: due tratti della stessa geometria, l'ombra usa sempre un albero più leggero
  const gigO = { bassa: '_l2', media: '_l2', alta: '_l1', ultra: '_l1' }[q], gigante = (n: string, mat: THREE.Material) => { const v = N.get(n + gig) ?? N.prendi(n + '_l1'), o = n.endsWith('foglie') ? ombraUnica(N.prendi(n + gigO), N.prendi('albero_gigante_legno' + gigO)) : N.prendi(n + gigO), m = fermo(unisci([{ g: v, m: mg }, { g: o, m: mg }]), mat), gg = m.geometry, a = v.index!.count, b = o.index!.count; gg.setDrawRange(0, a); if (n.endsWith('legno')) m.castShadow = false; /* la sua ombra sta con quella delle foglie: un disegno in meno */ m.onBeforeShadow = () => gg.setDrawRange(a, b); m.onAfterShadow = () => gg.setDrawRange(0, a); m.name = 'gigante'; return m; };
  let gigL = gigante('albero_gigante_legno', solido), gigF = gigante('albero_gigante_foglie', verde); gigF.customDepthMaterial = ombraV;

  // --- pinnacoli: sempre presenti a ogni qualità
  const settori = new Map<number, { r: { g: THREE.BufferGeometry; m: THREE.Matrix4 }[]; v: { g: THREE.BufferGeometry; m: THREE.Matrix4 }[] }>(); // a spicchi: pochi disegni e fuori campo non costano
  /** i due massi dentro la valle: da vicino la versione scolpita, oltre quaranta metri quella con le cenge e i ciuffi, che di lontano si legge meglio (e pesa un terzo) */ const valle: { m: THREE.Matrix4; n: string; x: number; z: number; r: number; b: ReturnType<typeof pini> }[] = [];
  // pini sulle creste: solo dove non si arriva, fusi nel pinnacolo (in bassa niente: lì i triangoli sono contati)
  const boschetti = new Map<number, ReturnType<typeof pini>>(), uno = new THREE.Matrix4(), quantiPini = per({ bassa: 0, media: 3, alta: 7, ultra: 9 });
  const raccogli = () => { settori.clear(); valle.length = 0; for (const p of PINNACOLI) {
    const N1 = (n: string) => N.get(n) ?? N.prendi(n.replace(/^parete_/, 'pinnacolo_').replace(/(_l1)?$/, '_l1'));
    let terra = 20; for (let k = 0; k < 16; k++) { const rr = 40 * p.s * (k < 8 ? 1 : 0.6), x = p.x + Math.cos(k * 0.785) * rr, z = p.z + Math.sin(k * 0.785) * rr; if (Math.max(Math.abs(x), Math.abs(z)) < 256) terra = Math.min(terra, altezzaTerreno(x, z) - 1); } if (p.oltre) { terra = 1e3; for (let k = 0; k < 16; k++) terra = Math.min(terra, altezzaFuori(p.x + Math.cos(k * 0.785) * 38 * p.s * (k < 8 ? 1 : 0.5), p.z + Math.sin(k * 0.785) * 38 * p.s * (k < 8 ? 1 : 0.5)) - 1); } else if (p.z < -290) terra = altezzaTerreno(-42, -254) - 9; const m = matrice(p.x, terra, p.z, p.giro, p.s, (p.sy ?? 1) * p.s), vic = Math.max(Math.abs(p.x), Math.abs(p.z)) < 130, scolpito = vic && (q === 'alta' || q === 'ultra'), primo = p.pagoda && p.z < 0 /* le due guglie davanti al portale: solo loro hanno la pietra più fitta */, dett = p.oltre ? (q === 'ultra' ? '_l1' : q === 'alta' ? '_l2' : '_l3') : q === 'ultra' || q === 'alta' ? (primo ? '' : p.z > -350 ? '_l1' : '_l2') : q === 'media' ? (primo ? '_l1' : vic || p.z > -350 && p.z < 0 ? '_l2' : '_l3') : primo ? '_l2' : '_l3', g0 = N1(scolpito ? 'parete_' + p.m : 'pinnacolo_' + p.m + dett), v = [{ g: q === 'bassa' && Math.hypot(p.x, p.z) > 200 ? lieve(g0) : g0, m }]; // i due dentro la valle si toccano con mano: versione scolpita
    const i = PINNACOLI.indexOf(p); let b = boschetti.get(i); if (!b) boschetti.set(i, b = pini(quantiPini ? ripiani(N.prendi('pinnacolo_' + p.m + '_l1'), m, quantiPini, i, !!p.pagoda) : [], i, N.prendi('albero_b_legno_l3'), N.prendi('albero_b_foglie_l3')));
    if (scolpito) { valle.push({ b, m, n: p.m, x: p.x, z: p.z, r: (p.m === 'c' ? 24 : 38) * p.s * 0.9 }); continue; }
    if (p.pagoda) { const g = N.prendi('pinnacolo_' + p.m + '_l1'), cima = cimaDi(g).applyMatrix4(m); v.push({ g: q === 'bassa' ? lieve(E1.prendi('pagoda')) : E1.prendi('pagoda'), m: matrice(cima.x, cima.y - 0.8, cima.z, 20, 1.45, 1.25) }); }
    const k = p.oltre ? 100 + Math.floor((p.x + 700) / 350) * 8 + Math.floor((p.z + 700) / 350) : Math.floor((Math.atan2(p.x, -p.z) + 0.52) / 1.0472), s = settori.get(k) ?? { r: [], v: [] }; settori.set(k, s); s.r.push(...v); { if (quantiPini) { s.r.push({ g: b.legno, m: uno }); s.v.push({ g: b.chioma, m: uno }); } } const fo = N1(scolpito ? 'parete_' + p.m + '_foglie' : 'pinnacolo_' + p.m + '_foglie' + (p.oltre ? '_l2' : q === 'alta' || q === 'ultra' ? (p.z < -350 ? '_l1' : '') : q === 'media' && vic ? '' : q === 'media' && primo ? '_l1' : '_l2')); s.v.push({ g: q === 'bassa' ? unaSuDue(fo, Math.hypot(p.x, p.z) > 200 ? 3 : 2) : fo, m });
  } };
  raccogli(); const pinnacoli = new Map<number, THREE.Mesh[]>();
  const sfondo: THREE.Mesh[] = []; for (const [k, s] of settori) { const a = fermo(unisci(s.r), solido, false), b = fermo(unisci(s.v), verde, false); a.name = 'pinnacolo'; b.name = 'pinnacolo_verde'; pinnacoli.set(k, [a, b]); if (k >= 100) sfondo.push(a, b); }
  type Massi = { x: number; z: number; r: number; vicino: THREE.Mesh[]; lontano: THREE.Mesh[]; f: { value: number }; g: { value: number } }; let massi: Massi[] = [];
  const creaMassi = () => { for (const s of massi) [...s.vicino, ...s.lontano].forEach(via); massi = valle.map((v, i) => { const { f, g } = massi[i] ?? { f: { value: 0 }, g: { value: -1 } }, vecchi = massi[i], pezzo = (n: string, mat: THREE.Material, pino: THREE.BufferGeometry) => { const o = fermo(unisci([{ g: N.get(n) ?? N.prendi(n.replace(/(_l1)?$/, '_l1')), m: v.m }, { g: pino, m: uno }]), mat, false); o.name = 'pinnacolo'; o.visible = false; return o; };
    const mv = vecchi?.vicino.map((o) => o.material as THREE.Material) ?? [materialeMondo(q, false, f), materialeFoglie(q, foglie, false, f)], ml = vecchi?.lontano.map((o) => o.material as THREE.Material) ?? [materialeMondo(q, false, g), materialeFoglie(q, foglie, false, g)];
    const c = N.get('parete_' + v.n) ? 'parete_' + v.n : 'pinnacolo_' + v.n + '_l1', cf = N.get('parete_' + v.n + '_foglie') ? 'parete_' + v.n + '_foglie' : 'pinnacolo_' + v.n + '_foglie';
    return { x: v.x, z: v.z, r: v.r, f, g, vicino: [pezzo(c, mv[0], v.b.legno), pezzo(cf, mv[1], v.b.chioma)], lontano: [pezzo('pinnacolo_' + v.n + '_l1', ml[0], v.b.legno), pezzo('pinnacolo_' + v.n + '_foglie', ml[1], v.b.chioma)] }; }); };
  creaMassi();

  // --- fuoco vero nella forgia, luce calda che trema
  const focolare = puntoDi(FORGIA, 1.25, 1.75), fuoco = new THREE.Vector3(focolare.x, altezzaTerreno(focolare.x, focolare.z) + 1.28 * FORGIA.s, focolare.z), fuochi = creaFuochi([fuoco], q); radice.add(fuochi.gruppo);

  const fr = new THREE.Frustum(), pv = new THREE.Matrix4(), cam = new THREE.Vector3(), soglia = { bassa: -2, media: -2, alta: 26, ultra: 60 }[q], soglia2 = { bassa: 21, media: 34, alta: 80, ultra: 300 }[q]; const daL = new THREE.Vector3(), aL = new THREE.Vector3(), raggio = new THREE.Ray(), urto = new THREE.Vector3();
  const su = new THREE.Vector3(0, 1, 0), dx = new THREE.Vector3().crossVectors(su, DIR_SOLE).normalize(), dy = new THREE.Vector3().crossVectors(DIR_SOLE, dx).normalize(), assi = () => { dx.crossVectors(su, DIR_SOLE).normalize(); dy.crossVectors(DIR_SOLE, dx).normalize(); }, cen = new THREE.Vector3();
  // un oggetto fa ombra solo se l'ombra cade dove si guarda: si segue la sua sfera lungo la luce
  const sfO = new THREE.Sphere(), proietta = (c: THREE.Vector3, r: number) => { sfO.radius = r; for (let k = 0; k < 4; k++) { sfO.center.copy(c).addScaledVector(DIR_SOLE, -r * 0.55 * k); if (fr.intersectsSphere(sfO)) return true; } return false; };
  await Promise.all([cantiere.vuoto(230), avanza(terre.serve(nasce.x, nasce.z, true))]); terreno.avvia(); let ultimo = { x: nasce.x, z: nasce.z };
  // --- il resto dei dettagli si scarica a gioco cominciato: case intere, guglie scolpite, rilievi grandi. Un pezzo per fotogramma, senza fermare nulla.
  const rifiniture: (() => void)[] = []; let vivo = true, fini: Promise<void> | null = null, primi = 0; const via = (m: THREE.Mesh) => { radice.remove(m); m.geometry.dispose(); };
  const rifinisci = () => (fini ??= (async () => {
    if (q === 'bassa') return; // telefoni: bastano le versioni leggere, sono 6 MB in meno da scaricare e da tenere in memoria
    const V = await scomponiPiano((await caricaModello('/modelli/edifici/borgo_vicino.glb')).scene, 'borgo_vicino.glb'); if (!vivo) return; for (const [k, g] of V) E0.set(k, g); grandiFatti = true;
    for (const nome of grandi) rifiniture.push(() => { const i = statici.findIndex((s) => s.m.name === nome); if (i < 0) return; const [s] = statici.splice(i, 1); componi(nome, gruppi.get(nome)!); statici.at(-1)!.m.visible = s.m.visible; via(s.m); });
    if (q !== 'media') { const M = await scomponiPiano((await caricaModello('/modelli/natura/natura_vicina.glb')).scene, 'natura_vicina.glb'); if (!vivo) return; for (const [k, g] of M) N.set(k, g);
      rifiniture.push(() => { via(gigL); gigL = gigante('albero_gigante_legno', solido); }, () => { via(gigF); gigF = gigante('albero_gigante_foglie', verde); gigF.customDepthMaterial = ombraV; }, raccogli);
      for (const k of pinnacoli.keys()) if (k < 100) rifiniture.push(() => { const s = settori.get(k)!; pinnacoli.get(k)!.forEach(via); const a = fermo(unisci(s.r), solido, false), b = fermo(unisci(s.v), verde, false); a.name = 'pinnacolo'; b.name = 'pinnacolo_verde'; pinnacoli.set(k, [a, b]); }); rifiniture.push(creaMassi); }
    await rilieviFini(filtro, () => vivo);
  })().catch((e) => { console.warn('dettagli del mondo', e); }));
  return {
    sole, atmosfera, puntiFuoco: [fuoco], pronto: async () => { await cantiere.vuoto(); await terre.serve(ultimo.x, ultimo.z, true); await rifinisci(); while (rifiniture.length) rifiniture.shift()!(); },
    aggiorna(_dt, tempo, camera, g) {
      if (Math.hypot(g.x - ultimo.x, g.z - ultimo.z) > 12) { const salto = Math.hypot(g.x - ultimo.x, g.z - ultimo.z) > 90; ultimo = { x: g.x, z: g.z }; cantiere.centro(g.x, g.z); terreno.servi(g.x, g.z, salto); semina(g.x, g.z, salto); if (salto) aria.scatta(g.x, g.z, g.y); void terre.serve(g.x, g.z); }
      if (primi < 90) { if (++primi === 90) void rifinisci(); } else if (primi++ % 3 === 0) rifiniture.shift()?.();
      terre.aggiorna(cam, tempo); aria.aggiorna(_dt, g.x, g.z, g.y); if (atmosfera.aggiorna(_dt, aria)) assi();
      uniformi.uTempo.value = tempo; uniformi.uGiocatore.value.set(g.x, g.y, g.z); camera.updateMatrixWorld(); cam.setFromMatrixPosition(camera.matrixWorld); uniformi.uCam.value.copy(cam);
      const val = THREE.MathUtils.smoothstep(Math.hypot(g.x, g.z + 6), 36, 66); chiarore.intensity = (0.22 + 0.73 * val) * (1 - 0.18 * aria.bosco); sole.intensity = 4.9 * (1 - 0.09 * val) * (1 - 0.22 * aria.bosco) * (1 - 0.10 * aria.brace) * (1 - 0.30 * aria.tumuli); sole.color.setRGB(1 - 0.12 * aria.tumuli, 0.85 + 0.015 * val - 0.07 * aria.brace + 0.01 * aria.tumuli, 0.62 + 0.07 * val - 0.12 * aria.brace + 0.20 * aria.tumuli);
      { const L = atmosfera.luci; sole.intensity *= L.sole; sole.color.lerp(L.coloreSole, L.quantoSole); scena.environmentIntensity = 1.45 * L.ambiente; chiarore.intensity *= L.chiarore; if (atmosfera.notte > 0) chiarore.intensity = Math.max(chiarore.intensity, (0.44 + 0.34 * val) * atmosfera.notte); chiarore.color.copy(cChiaro).lerp(L.coloreChiarore, L.quantoChiarore); lanterne.aggiorna(_dt, tempo, atmosfera.notte, g.x, g.z); acquaAria.aggiorna(atmosfera.cielo.pioggia, atmosfera.notte); } // ora e tempo
      // sole agganciato ai texel dell'ombra: niente tremolio mentre si cammina
      const c = sole.shadow.camera, texel = (c.right - c.left) / sole.shadow.mapSize.x || 0.04, avanti = (c.right - c.left) * 0.26; camera.getWorldDirection(cen); cen.y = 0; cen.normalize().multiplyScalar(avanti); cen.x += g.x; cen.y = g.y; cen.z += g.z;
      const a = Math.round(cen.dot(dx) / texel) * texel - cen.dot(dx), b = Math.round(cen.dot(dy) / texel) * texel - cen.dot(dy); cen.addScaledVector(dx, a).addScaledVector(dy, b); sole.target.position.copy(cen); sole.position.copy(cen).addScaledVector(DIR_SOLE, 95); sole.updateMatrixWorld(); sole.target.updateMatrixWorld();
      pv.multiplyMatrices((camera as THREE.PerspectiveCamera).projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pv);
      terreno.aggiorna(g.x, g.z, fr); for (const e of erba) e.aggiorna(fr, g); for (const s of boschi.values()) s.aggiorna(fr, cam, proietta);
      for (const s of statici) { const d = s.c.center.distanceTo(cam) - s.c.radius * 0.6; s.m.userData.ora = d > (q === 'bassa' && s.piccolo ? 0 : soglia2) ? s.lieve : d > soglia ? s.rado : s.pieno; s.m.geometry.setDrawRange(...(s.m.userData.ora as [number, number])); s.m.castShadow = s.ombra && proietta(s.c.center, s.c.radius); }
      for (const s of massi) { const k = 1 - THREE.MathUtils.smoothstep(Math.hypot(cam.x - s.x, cam.z - s.z) - s.r, 34, 44); s.f.value = k; s.g.value = -1 - k; for (const o of s.vicino) o.visible = k > 0; for (const o of s.lontano) o.visible = k < 1; }
      for (const m of sfondo) { const s = m.geometry.boundingSphere!; m.visible = s.center.distanceTo(cam) - s.radius < orizzonte; }
      acqua.visible = Math.hypot(cam.x, cam.z + 72) - 90 < orizzonte * 0.62; lago.visible = Math.hypot(cam.x - LAGO.x, cam.z - LAGO.z) - 80 < orizzonte * 0.62;
      for (const s of statici) if (!s.piccolo && !s.terre) s.m.visible = s.c.center.distanceTo(cam) - s.c.radius < orizzonte; else s.m.visible = s.c.center.distanceTo(cam) - s.c.radius < vista * (s.terre || 1); const vicinoG = Math.hypot(cam.x - ALBERO_GIGANTE.x, cam.z - ALBERO_GIGANTE.z) > 4; gigL.visible = gigF.visible = vicinoG && Math.hypot(cam.x, cam.z) < orizzonte + 30; fuochi.aggiorna(tempo, cam);
    },
    collisioniCamera(da, a) {
      const tot = da.distanceTo(a); let libera = tot;
      for (const o of giri) { daL.copy(da).applyMatrix4(o.inv); aL.copy(a).applyMatrix4(o.inv); if (o.b.containsPoint(daL)) continue; raggio.origin.copy(daL); raggio.direction.copy(aL).sub(daL).normalize(); if (raggio.intersectBox(o.b, urto)) libera = Math.min(libera, urto.distanceTo(daL) - 0.3); }
      return Math.max(1.2, libera); // la terra la guarda la camera da sé (gioco/camera.ts): ci passa sopra invece di avvicinarsi a gradini
    },
    libera() { vivo = false; rifiniture.length = 0; radice.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); for (const m of [solidoC, verdeC, ombraVC]) m.dispose(); solido.dispose(); sottile.dispose(); fronda.dispose(); verde.dispose(); ombraV.dispose(); terre.libera(); terreno.libera(); lanterne.libera(); acquaAria.libera(); cantiere.libera(); amb.dispose(); foglie.dispose(); nuvole.dispose(); uniformi.uCol.value?.dispose(); uniformi.uRil.value?.dispose(); scena.environment = null; scena.remove(radice); },
  };
}
/** Solo la prima metà dei fili: a media qualità il ciuffo resta un ciuffo e costa la metà. */
function mezza(g: THREE.BufferGeometry) { const o = g.clone(), n = g.index!.count; o.setIndex(new THREE.BufferAttribute(g.index!.array.slice(0, Math.floor(n / 6) * 3), 1)); return o; }
function cimaDi(g: THREE.BufferGeometry) { const p = g.attributes.position, c = new THREE.Vector3(0, -1e9, 0); for (let i = 0; i < p.count; i++) if (p.getY(i) > c.y) c.set(p.getX(i), p.getY(i), p.getZ(i)); return c; }
