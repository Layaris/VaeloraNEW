// IL CAMPO DELLE TRE TORRI, provvisorio: prato, ruscello, torri, palizzate e ripari ai posti di packages/mappe/src/torri.ts, con i materiali e i modelli che ci sono già.
// L'arte definitiva è della parte A: basta che tenga la stessa interfaccia (Mondo) e le funzioni in più qui sotto.
import * as THREE from 'three';
import { torri as L } from '@vaelora/mappe';
import type { Squadra, StatoGuerra } from '@vaelora/protocol';
import { GUERRA } from '@vaelora/shared';
import { caricaModello, caricaTexture } from '../grafica/carica.ts';
import type { Qualita } from '../grafica/qualita.ts';
import type { Mondo } from '../mondo/index.ts';
import { creaErba } from '../mondo/erba.ts';
import { DIR_SOLE, GLSL_RUMORE, materialeFoglie, materialeMondo, materialeTerreno, ombraFoglie, STRATI, uniformi } from '../mondo/materiali.ts';
import { cerchioTorre, fiamme, segniAiPiedi } from './segni.ts';
import { COLORE_SQUADRA, segnoSquadra } from './squadra.ts';

/** il corpo di chi porta la fiaccola: gliela si mette in mano e si chiede dove arde */ export interface Portatore { fiaccola(si: boolean): void; puntaFiaccola(dove: THREE.Vector3): boolean }
export interface Marciatore { x: number; y: number; z: number; squadra: Squadra; id: number; corpo?: Portatore | undefined }
export interface ScenaGuerra extends Mondo {
  radice: THREE.Group;
  /** torri, fiaccole e porte come dice il server */ stato(s: StatoGuerra): void;
  /** chi si vede adesso: il segno sotto i piedi e la fiaccola accesa. io: il mio id */ gente(chi: Marciatore[], io: number): void;
  /** si entra: quote e luce del campo al posto di quelle della valle. Torna la funzione che rimette tutto com'era */ accendi(): () => void;
}
const S = (n: (typeof STRATI)[number]) => STRATI.indexOf(n), H = L.altezzaCampo, FINESTRA = 512, rad = Math.PI / 180, TRE = L.TORRI, MASSIMO = 170;
const liscio = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const { dalSentiero } = L;
/** erba, lastre, ombra di contatto; e ghiaia, ombra di chioma */
function suolo(x: number, z: number): [number, number, number, number, number] {
  let terra = 1 - liscio(0.9, 3.4, dalSentiero(x, z)), lastre = 0, buio = 1, chioma = 0; for (const t of TRE) { const d = Math.hypot(t.x - x, t.z - z); terra = Math.max(terra, 1 - liscio(4.5, 9.5, d)); lastre = Math.max(lastre, 1 - liscio(3.6, 5.6, d)); buio = Math.min(buio, 0.45 + 0.55 * liscio(1.8, 3.6, d)); }
  for (const b of L.BASI) terra = Math.max(terra, 0.85 * (1 - liscio(9, 14.5, Math.hypot(b.x - x, b.z - z)))); for (const m of L.MASSI) { const d = Math.hypot(m.x - x, m.z - z); if (d < m.r + 2) { terra = Math.max(terra, 0.6 * (1 - liscio(m.r * 0.8, m.r + 1.2, d))); buio = Math.min(buio, 0.5 + 0.5 * liscio(m.r * 0.7, m.r + 0.9, d)); } }
  for (const a of L.ALBERI) { const d = Math.hypot(a.x - x, a.z - z); if (d < 5) chioma = Math.max(chioma, 0.7 * (1 - liscio(1.5, 4.8, d))); } const a = Math.abs(x - L.centroAcqua(z)), letto = (1 - liscio(3.4, 5.6, a)) * liscio(6, 9, Math.hypot(x, z)); return [1 - Math.max(terra, letto), lastre, buio, letto, chioma];
}

// ------------------------------------------------------------------ pezzi fermi, uniti in un disegno solo
class Mucchio {
  private p: number[] = []; private n: number[] = []; private u: number[] = []; private c: number[] = []; private ix: number[] = [];
  get pieno() { return this.ix.length > 0; }
  forma(g: THREE.BufferGeometry, m: THREE.Matrix4, strato: number, tinta: number, scala = 0.5) {
    const base = this.p.length / 3, p = g.attributes.position!, n = g.attributes.normal!, v = new THREE.Vector3(), w = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), piedi = m.elements[13]!;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); w.fromBufferAttribute(n, i); const a = Math.abs(w.x), b = Math.abs(w.y), c = Math.abs(w.z), [s, t] = b > a && b > c ? [v.x, v.z] : a > c ? [v.z, -v.y] : [v.x, -v.y]; v.applyMatrix4(m); w.applyMatrix3(nm).normalize(); this.p.push(v.x, v.y, v.z); this.n.push(w.x, w.y, w.z); this.u.push((s * scala + m.elements[12]! * 0.31) / 32, (t * scala + m.elements[14]! * 0.17) / 32); this.c.push(0.55 + 0.45 * liscio(0, 0.9, v.y - piedi), tinta, 0, strato / 255); }
    const ix = g.index; for (let i = 0, q = ix ? ix.count : p.count; i < q; i++) this.ix.push(base + (ix ? ix.getX(i) : i));
  }
  scatola(x: number, y: number, z: number, w: number, h: number, d: number, giro: number, strato: number, tinta: number) { this.forma(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), new THREE.Matrix4().makeRotationY(giro).setPosition(x, y, z), strato, tinta); }
  modello(g: THREE.BufferGeometry, m: THREE.Matrix4) {
    const base = this.p.length / 3, p = g.attributes.position!, n = g.attributes.normal!, u = g.attributes.uv!, c = g.attributes.color!, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.u.push(u.getX(i), u.getY(i)); this.c.push(c.getX(i), c.getY(i), c.getZ(i), c.getW(i)); } const ix = g.index!; for (let i = 0; i < ix.count; i++) this.ix.push(base + ix.getX(i));
  }
  chiudi() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.ix); g.computeBoundingSphere(); return g; }
}
/** geometrie dei modelli del mondo per nome, in metri */
async function pezzi(file: string, nomi: string[]): Promise<Map<string, THREE.BufferGeometry>> {
  const { scene } = await caricaModello(file), m = new Map<string, THREE.BufferGeometry>(); scene.updateMatrixWorld(true);
  scene.traverse((o) => { const k = o as THREE.Mesh; if (!k.isMesh) return; const n = [k.name, k.parent?.name ?? ''].find((s) => nomi.includes(s)); if (!n || m.has(n)) return; const g = new THREE.BufferGeometry(), a = k.geometry.attributes, q = a.position!.count, pos = new Float32Array(q * 3), nor = new Float32Array(q * 3), uv = new Float32Array(q * 2), col = new Float32Array(q * 4), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(k.matrixWorld);
    for (let i = 0; i < q; i++) { v.fromBufferAttribute(a.position!, i).applyMatrix4(k.matrixWorld).toArray(pos, i * 3); v.fromBufferAttribute(a.normal!, i).applyMatrix3(nm).normalize().toArray(nor, i * 3); uv[i * 2] = a.uv!.getX(i); uv[i * 2 + 1] = a.uv!.getY(i); col.set([a.color!.getX(i), a.color!.getY(i), a.color!.getZ(i), a.color!.getW(i)], i * 4); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.setIndex(k.geometry.index); g.computeBoundingBox(); m.set(n, g); });
  for (const n of nomi) if (!m.has(n)) console.warn('Tre Torri: manca il pezzo', n); return m;
}
const posa = (x: number, y: number, z: number, giro = 0, s = 1, sy = s) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro), new THREE.Vector3(s, sy, s));

const PEZZI_TORRI = ['torre_alba', 'torre_vespro', 'torre_guado', 'muro_a', 'muro_b', 'padiglione_falchi', 'padiglione_orsi', 'pilone', 'braciere_campo', 'cavallo_frisia', 'lance', 'scudi', 'frecce', 'carro_rotto', 'canne'];
/** i pezzi che hanno anche la forma leggera, nome_l1 (art/sorgenti/edifici/leggeri.mjs): in bassa tutti, in media solo questi secondi, le torri e i padiglioni restano interi */
const LEGGERI = ['torre_alba', 'torre_vespro', 'torre_guado', 'padiglione_falchi', 'padiglione_orsi', 'braciere_campo', 'muro_a', 'muro_b', 'pilone', 'carro_rotto', 'cavallo_frisia', 'canne'], INTERI_IN_MEDIA = 6;
/** le tre torri, nell'ordine di TORRI. lato: dal centro al muro dove pende il drappo; alta: fin dove la camera la sente; asta: da dove esce il palo dello stendardo; fuochi: [x, y, z, misura] nel verso della torre */
const VESTI = [
  { pezzo: 'torre_alba', giro: 0, lato: 1.72, alta: 11.8, asta: [-0.95, 10.6, -0.95], fuochi: [[0, 8.1, 0, 1.1]] },
  { pezzo: 'torre_vespro', giro: 0.7, lato: 1.84, alta: 8, asta: [-1.35, 7.5, -1.35], fuochi: [[0, 8.6, 0, 1.45]] },
  { pezzo: 'torre_guado', giro: 1.5, lato: 2.08, alta: 11, asta: [-0.8, 9.2, -0.8], fuochi: [[2.82, 5.9, 0, 0.85], [-2.82, 5.9, 0, 0.85]] },
] as const;
/** quello che la battaglia ha lasciato: non ferma nessuno, quindi solo cose basse o addosso a ripari e bordi; i carri invece fermano (CARRI in packages/mappe/src/torri.ts). Ogni pezzo ha il gemello dall'altra parte */
const RESTI: readonly (readonly [string, number, number, number, number])[] = [
  ['carro_rotto', L.CARRI[0]!.x, L.CARRI[0]!.z, 0.5, 1], ['carro_rotto', L.CARRI[1]!.x, L.CARRI[1]!.z, 2.1, 1], ['cavallo_frisia', -46.5, -40, 0.4, 1], ['cavallo_frisia', -92, 40, 1.2, 1], ['cavallo_frisia', -94, -42, 1.8, 1], ['cavallo_frisia', -60, 58, 0.2, 1], ['cavallo_frisia', -22, -61.5, 0, 1], ['cavallo_frisia', -56, 61, -0.3, 1],
  ['lance', -41.2, 6.4, 0.6, 1], ['lance', -28.5, -21, 2.4, 1], ['lance', -20.6, 23.4, 1, 1], ['lance', -68, -31, 3.1, 1], ['lance', -37, 41.5, 4.2, 1.05], ['lance', -47.5, 32, 5.2, 0.95],
  ['scudi', -38.6, 5.2, 0.2, 1], ['scudi', -25, -15.6, 1.9, 1], ['scudi', -40.5, 38, 3.3, 1], ['scudi', -16.6, 11, 5, 1], ['frecce', -39, -1, 0, 1], ['frecce', -30, 31, 1.2, 1], ['frecce', -27, 40, 2.2, 1], ['frecce', -14.5, 10, 0.8, 1], ['frecce', -53.5, -11, 2.9, 1], ['frecce', -8, -13, 4, 1],
];

/** lo stendardo: tela del colore della squadra con la sua forma in mezzo; grigia e con il rombo se la torre è di nessuno */
function tela(s: Squadra | null): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 128; c.height = 192; const x = c.getContext('2d')!; x.fillStyle = s === null ? '#8c8573' : COLORE_SQUADRA[s]; x.fillRect(0, 0, 128, 192); x.fillStyle = '#00000038'; for (let i = 0; i < 192; i += 5) x.fillRect(0, i, 128, 1.4); x.fillStyle = '#1a140e'; x.fillRect(0, 0, 128, 11); x.fillRect(0, 181, 128, 11); x.fillStyle = '#f6efdc'; x.beginPath(); x.arc(64, 92, 45, 0, 7); x.fill(); segnoSquadra(x, s, 64, 94, 25);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** appesa: tenuta in alto invece che di lato, si muove solo in fondo */
function stoffa(mappa: THREE.Texture, appesa = false) {
  const m = new THREE.MeshStandardMaterial({ map: mappa, side: THREE.DoubleSide, roughness: 0.92, metalness: 0, emissiveMap: mappa, color: new THREE.Color(0.62, 0.62, 0.62), emissive: new THREE.Color(0.07, 0.07, 0.07) });
  m.onBeforeCompile = (s) => { s.uniforms.uTempo = uniformi.uTempo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTempo;').replace('#include <begin_vertex>', 'vec3 transformed=position; { ' + (appesa ? 'float k=1.-uv.y; transformed+=normal*(.06+sin(uTempo*1.7-k*3.+position.x*2.)*.07)*k; }' : 'float k=uv.x; transformed+=normal*(sin(uTempo*2.3-k*4.6+position.y*.7)*.24+sin(uTempo*3.9-k*8.+position.x)*.09)*k; }')); }; m.customProgramCacheKey = () => 'stoffa-guerra' + appesa; return m;
}
/** il foglio che sventola, attaccato al palo dal suo lato sinistro */
const drappo = (w: number, h: number) => new THREE.PlaneGeometry(w, h, 8, 4).translate(w / 2, -h / 2, 0);

/** quattro teli attorno alla torre, da poco sopra terra a poco sopra la testa, più larghi che si può senza girare l'angolo */
function quattroDrappi(muro: number): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = []; for (let k = 0; k < 4; k++) { const g = new THREE.PlaneGeometry(1.7, 2.55, 3, 5).translate(0, 2.35, muro + 0.2).rotateY((k * Math.PI) / 2), base = p.length / 3; p.push(...g.attributes.position!.array); n.push(...g.attributes.normal!.array); u.push(...g.attributes.uv!.array); for (const i of g.index!.array) ix.push(base + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeBoundingSphere(); return g;
}

export async function creaScenaGuerra(scena: THREE.Scene, opz: { qualita: Qualita; ombre: number; raggioOmbre: number }): Promise<ScenaGuerra> {
  const q = opz.qualita, basso = q === 'bassa', ricco = q === 'alta' || q === 'ultra', radice = new THREE.Group(); radice.name = 'campo_tre_torri'; radice.matrixAutoUpdate = false;
  const DET = ricco ? '' : '_l1', FONDO = basso ? '_l3' : '_l2', /* gli alberi del campo, che fanno anche ombra */ VICINI = basso ? '_l2' : DET, alberi = ['albero_a', 'albero_b'].flatMap((a) => ['_foglie', '_legno'].flatMap((b) => [a + b + VICINI, a + b + FONDO]));
  const lievi = new Set(ricco ? [] : LEGGERI.slice(basso ? 0 : INTERI_IN_MEDIA)), [N, T, G, B, foglie] = await Promise.all([pezzi('/modelli/natura/natura.glb', [...alberi, 'roccia_a', 'roccia_b', 'roccia_c', 'roccia_a_l1', 'roccia_c_l1', 'cespuglio_a_foglie' + DET, 'cespuglio_b_foglie' + DET, 'cespuglio_c_foglie' + DET]), pezzi('/modelli/edifici/terre.glb', ['tenda', 'sacco']), pezzi('/modelli/edifici/torri.glb', PEZZI_TORRI.map((n) => (lievi.has(n) ? n + '_l1' : n))).then((m) => new Map([...m].map(([n, g]) => [n.replace(/_l1$/, ''), g]))), pezzi('/modelli/edifici/borgo_l0.glb', ['casse', 'rastrelliera', 'rovina_blocchi']), caricaTexture('/texture/mondo/foglie_bc.ktx2', true, false)]);

  // ---------------------------------------------------------------- carte del suolo, come nella valle: quote e che cosa c'è per terra
  const NP = ricco ? 1024 : 512, NH = 512, pesi = new Uint8Array(NP * NP * 4), pesi2 = new Uint8Array(NH * NH * 4), quote = new Uint16Array(NH * NH);
  for (let j = 0; j < NP; j++) for (let i = 0; i < NP; i++) { const x = ((i + 0.5) / NP - 0.5) * FINESTRA, z = ((j + 0.5) / NP - 0.5) * FINESTRA, k = (j * NP + i) * 4, w = L.oltreCampo(x, z) < 30 ? suolo(x, z) : [1, 0, 1]; pesi[k] = w[0]! * 255; pesi[k + 1] = w[1]! * 255; pesi[k + 2] = w[2]! * 255; pesi[k + 3] = 255; }
  for (let j = 0; j < NH; j++) for (let i = 0; i < NH; i++) { const x = ((i + 0.5) / NH - 0.5) * FINESTRA, z = ((j + 0.5) / NH - 0.5) * FINESTRA, k = j * NH + i, vicino = L.oltreCampo(x, z) < 90; quote[k] = THREE.DataUtils.toHalfFloat(vicino ? H(x, z) : 20); if (L.oltreCampo(x, z) < 30) { const w = suolo(x, z); pesi2[k * 4] = w[3] * 255; pesi2[k * 4 + 1] = w[4] * 255; } }
  const carta = (d: Uint8Array | Uint16Array, l: number, mezza: boolean) => { const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, l, l, mezza ? THREE.RedFormat : THREE.RGBAFormat, mezza ? THREE.HalfFloatType : THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mezza ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.generateMipmaps = !mezza; t.needsUpdate = true; return t; };
  const cPesi = carta(pesi, NP, false), cPesi2 = carta(pesi2, NH, false), cQuote = carta(quote, NH, true), secco = new THREE.DataTexture(new Uint16Array([THREE.DataUtils.toHalfFloat(-200)]), 1, 1, THREE.RedFormat, THREE.HalfFloatType); secco.needsUpdate = true;

  // ---------------------------------------------------------------- terreno: fitto nel prato, largo sulle colline attorno. A quadri, così si disegna solo quello che si vede
  const passi = (m: number, fitto: number) => { const v: number[] = []; for (let a = -m - 90; a < -m - 6; a += 9) v.push(a); const n = Math.round((2 * m + 12) / fitto); for (let i = 0; i <= n; i++) v.push(-m - 6 + (i / n) * (2 * m + 12)); for (let a = m + 15; a <= m + 96; a += 9) v.push(a); return v; };
  const px = passi(L.CAMPO.mx, basso ? 2.4 : 1.4), pz = passi(L.CAMPO.mz, basso ? 2.4 : 1.4), mTerra = materialeTerreno(q, cPesi, FINESTRA, cPesi2, secco), QUADRO = 32, terra = new THREE.Group(); terra.name = 'terreno'; radice.add(terra);
  for (let j0 = 0; j0 < pz.length - 1; j0 += QUADRO) for (let i0 = 0; i0 < px.length - 1; i0 += QUADRO) {
    const ni = Math.min(QUADRO, px.length - 1 - i0) + 1, nj = Math.min(QUADRO, pz.length - 1 - j0) + 1, p: number[] = [], n: number[] = [], w: number[] = [], ix: number[] = [], e = 0.8;
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const x = px[i0 + i]!, z = pz[j0 + j]!, a = H(x + e, z) - H(x - e, z), b = H(x, z + e) - H(x, z - e), l = Math.hypot(a, 2 * e, b); p.push(x, H(x, z), z); n.push(-a / l, (2 * e) / l, -b / l); w.push(204, 0, L.oltreCampo(x, z) > 14 ? 120 : 0, 255); if (i < ni - 1 && j < nj - 1) { const o = j * ni + i; ix.push(o, o + ni, o + 1, o + 1, o + ni, o + ni + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('pes', new THREE.BufferAttribute(new Uint8Array(w), 4, true)); g.setIndex(ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mTerra); m.receiveShadow = true; m.matrixAutoUpdate = false; terra.add(m);
  }
  const erba = creaErba(q, cPesi, cQuote, FINESTRA); if (erba) radice.add(erba.rete);
  // il ruscello: un nastro al suo pelo, più scuro dove è fondo
  { const p: number[] = [], f: number[] = [], ix: number[] = [], M = L.CAMPO.mz + 18, n = 110, R = [-6, -3.6, 0, 3.6, 6]; for (let i = 0; i <= n; i++) { const z = -M + (i / n) * 2 * M; for (const [k, r] of R.entries()) { const x = L.centroAcqua(z) + r; p.push(x, L.PELO_ACQUA, z); f.push(L.PELO_ACQUA - H(x, z)); if (i < n && k < R.length - 1) { const o = i * R.length + k; ix.push(o, o + R.length, o + 1, o + 1, o + R.length, o + R.length + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('fondo', new THREE.Float32BufferAttribute(f, 1)); g.setIndex(ix); const m = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.12, metalness: 0, depthWrite: false, envMapIntensity: 0.42, color: new THREE.Color(0.030, 0.105, 0.095) });
    m.onBeforeCompile = (s) => { s.uniforms.uTempo = uniformi.uTempo; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fondo; varying float vF; varying vec3 vQ;').replace('#include <begin_vertex>', 'vec3 transformed=position; vF=fondo; vQ=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTempo; varying float vF; varying vec3 vQ;' + GLSL_RUMORE).replace('#include <color_fragment>', 'diffuseColor.a=smoothstep(-.02,.26,vF)*.86; { float t=uTempo; vec2 q=vec2(vQ.x-sin(vQ.z*.055)*7.,vQ.z); /* la corrente segue il letto */ diffuseColor.rgb=mix(vec3(.105,.120,.070),diffuseColor.rgb,smoothstep(.02,.42,vF)); float fili=rum(vec2(q.x*3.2,q.y*.42-t*1.15))*.6+rum(vec2(q.x*7.,q.y*1.1-t*2.1))*.4, riva=smoothstep(.17,.01,vF)*smoothstep(.34,.62,rum(q*2.6+vec2(0.,-t*.7))+.22*sin(t*1.4+q.y*1.7)*.4), sch=max(riva*.6,smoothstep(.72,.86,fili)*.26*smoothstep(.05,.3,vF)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.68,.66),sch); diffuseColor.a=max(diffuseColor.a,sch*.9*smoothstep(-.01,.03,vF)); }').replace('#include <normal_fragment_maps>', '{ vec2 p=vQ.xz; float t=uTempo; vec2 o=(vec2(rum(p*1.1+vec2(t*.5,t*.9)),rum(p*1.1+vec2(31.-t*.4,t*.8)))+.6*vec2(rum(p*2.9+vec2(-t*.7,t*1.3)),rum(p*2.9+vec2(17.+t*.6,t*1.2)))-.8)*.13/(1.+length(vViewPosition)*.045); normal=normalize(normal+(viewMatrix*vec4(o.x,0.,o.y,0.)).xyz); }'); };
    m.customProgramCacheKey = () => 'acqua-guerra'; const r = new THREE.Mesh(g, m); r.renderOrder = 2; r.name = 'ruscello'; radice.add(r); }

  // ---------------------------------------------------------------- torri, palizzate, massi, muretti
  const solido = materialeMondo(q), /* le cose ferme stanno in quindici mucchi, cinque strisce per tre: chi non si vede non si disegna, neanche in ombra */ mucchi = Array.from({ length: 15 }, () => new Mucchio()), in_ = (x: number, z: number) => mucchi[(x < -58 ? 0 : x < -20 ? 1 : x < 20 ? 2 : x < 58 ? 3 : 4) + (z < -18 ? 0 : z < 18 ? 5 : 10)]!, LEGNO = S('legno'), ASSI = S('assi'), PIETRA = S('pietra'), piede = (x: number, z: number, r: number) => { let h = H(x, z); for (let k = 0; k < 6; k++) h = Math.min(h, H(x + Math.sin(k) * r, z + Math.cos(k) * r)); return h; };
  const nelVerso = (i: number, x: number, z: number) => { const g = VESTI[i]!.giro, t = TRE[i]!; return { x: t.x + x * Math.cos(g) + z * Math.sin(g), z: t.z - x * Math.sin(g) + z * Math.cos(g) }; }, base = TRE.map((t) => H(t.x, t.z) - 0.05);
  for (const [i, t] of TRE.entries()) { const v = VESTI[i]!, g = G.get(v.pezzo); if (g) in_(t.x, t.z).modello(g, posa(t.x, base[i]!, t.z, v.giro)); // la traversa da cui pende ogni drappo, appoggiata al muro
    for (let q = 0; q < 4; q++) { const g = v.giro + (q * Math.PI) / 2; in_(t.x, t.z).scatola(t.x + Math.sin(g) * (v.lato - 0.08), H(t.x, t.z) + 3.6, t.z + Math.cos(g) * (v.lato - 0.08), 2.0, 0.11, 0.6, g, ASSI, 0.4); } }
  /* senza i tappi, che non si vedono mai: sono novecento pali */ const giri = basso ? 5 : 7, palo = new THREE.CylinderGeometry(0.17, 0.19, 1, giri, 1, true), punta = new THREE.ConeGeometry(0.17, 0.42, giri, 1, true), porte = new Mucchio();
  for (const [k, p] of L.PALI.entries()) { const dove = p.porta ? porte : in_(p.x, p.z), c = Math.cos(p.giro), s = Math.sin(p.giro); for (let i = 0; i < 9; i++) { const l = -1.56 + i * 0.39, x = p.x + c * l, z = p.z - s * l, h = p.porta ? 2.5 : 2.55 + 0.22 * Math.sin(k * 3.1 + i * 2.3), y = H(x, z) - 0.25; dove.forma(palo, new THREE.Matrix4().compose(new THREE.Vector3(x, y + h / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)), LEGNO, 0.34 + 0.1 * ((i * 7 + k) % 3)); dove.forma(punta, posa(x, y + h + 0.2, z), LEGNO, 0.5); } for (const y of [0.75, 1.75]) dove.scatola(p.x - s * 0.2, H(p.x, p.z) + y, p.z - c * 0.2, 3.44, 0.17, 0.1, p.giro, ASSI, p.porta ? 0.6 : 0.36); }
  for (const [i, m] of L.MASSI.entries()) { const g = N.get(['roccia_a', 'roccia_b', 'roccia_c'][i % 3]!); if (g) { const b = g.boundingBox!, r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2; in_(m.x, m.z).modello(g, posa(m.x, piede(m.x, m.z, m.r) - 0.1, m.z, i * 1.7, (m.r * 1.06) / r)); } }
  for (const [i, m] of L.MURETTI.entries()) { const g = m.giro * rad, a = m.m > 3, muro = G.get(a ? 'muro_a' : 'muro_b'); if (muro) in_(m.x, m.z).modello(muro, posa(m.x, piede(m.x, m.z, m.m * 0.8), m.z, g + (i % 4 > 1 ? Math.PI : 0), m.m / (a ? 3.4 : 2.7), 1)); const bl = B.get('rovina_blocchi'); if (bl) { const e = i % 2 ? 1 : -1, x = m.x + Math.cos(g) * (m.m + 0.5) * e, z = m.z - Math.sin(g) * (m.m + 0.5) * e; in_(x, z).modello(bl, posa(x, H(x, z) - 0.12, z, i * 1.3, 0.55)); } }
  for (const [n, x, z, g, k] of RESTI) for (const v of [1, -1]) { const p = G.get(n); if (p) in_(x * v, z * v).modello(p, posa(x * v, H(x * v, z * v) - 0.02, z * v, g + (v < 0 ? Math.PI : 0), k)); }
  // il ruscello: canne a ciuffi sulle rive e sassi che affiorano. Uguali dalle due parti
  { const canne: THREE.Matrix4[] = []; let c = 7; const a = () => (c = (c * 16807) % 2147483647) / 2147483647, quante = basso ? 20 : 54; for (let i = 0; i < quante; i++) { const gruppo = Math.floor(i / 6), z = 11 + gruppo * 6.6 + a() * 4.2, lato = gruppo % 3 === 1 ? -1 : 1, x = L.centroAcqua(z) + lato * (3.5 + a() * 1.1), g = a() * 6.3, k = 0.85 + a() * 0.5; for (const v of [1, -1]) canne.push(posa(x * v, Math.max(H(x * v, z * v), L.PELO_ACQUA - 0.25), z * v, g, k)); const s = N.get(i % 4 ? 'roccia_a_l1' : 'roccia_c_l1'); if (s && i % 2 === 0) { const zz = 9 + a() * 62, xx = L.centroAcqua(zz) + (a() - 0.5) * 7.4, b = s.boundingBox!, kk = (0.22 + a() * 0.42) / ((b.max.x - b.min.x) / 2); for (const v of [1, -1]) in_(xx * v, zz * v).modello(s, posa(xx * v, Math.max(H(xx * v, zz * v), L.PELO_ACQUA - 0.3) - 0.05, zz * v, a() * 6.3, kk)); } }
    const g = G.get('canne'); if (g) { const r = new THREE.InstancedMesh(g, solido, canne.length); canne.forEach((m, i) => r.setMatrixAt(i, m)); r.castShadow = false; r.receiveShadow = true; r.name = 'canne'; r.computeBoundingSphere(); r.matrixAutoUpdate = false; radice.add(r); } }
  // nei campi: tende, casse, rastrelliere e il braciere della fiaccola
  const aste: { x: number; y: number; z: number; giro: number; s: Squadra }[] = [];
  for (const [s, b] of L.BASI.entries()) { const v = s ? -1 : 1, qui = (dx: number, dz: number) => ({ x: b.x + dx * v, z: b.z + dz * v }), metti = (g: THREE.BufferGeometry | undefined, dx: number, dz: number, giro: number, k = 1) => { const p = qui(dx, dz); if (g) in_(p.x, p.z).modello(g, posa(p.x, H(p.x, p.z) - 0.04, p.z, giro + (s ? Math.PI : 0), k)); };
    metti(G.get(s ? 'padiglione_orsi' : 'padiglione_falchi'), -8.6, 0.4, 0.9, 1.1); metti(T.get('tenda'), -6.6, -7.6, 0.5, 1); metti(T.get('tenda'), -7.4, 7.6, 2.5, 1);
    { const chiusi = L.PALI.filter((p) => p.squadra === s && !p.porta), porta = L.PALI.filter((p) => p.squadra === s && p.porta).sort((a, b) => a.z - b.z); for (const p of [porta[0]!, porta.at(-1)!]) { const v = chiusi.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a)), x = (p.x + v.x) / 2, z = (p.z + v.z) / 2, g = G.get('pilone'); if (g) in_(x, z).modello(g, posa(x, piede(x, z, 0.4), z, Math.atan2(-(b.z - z), b.x + Math.sin(b.dir) * 10 - x))); } } // i due piloni dell'ingresso
    metti(B.get('casse'), -2.9, 9.7, 0.6); metti(B.get('rastrelliera'), 1, 10.3, 3); metti(B.get('rastrelliera'), 3.4, -10, 0); metti(T.get('sacco'), -1.4, 10.2, 2, 1.2);
    const f = b.fiaccola, y = H(f.x, f.z); { const g = G.get('braciere_campo'); if (g) in_(f.x, f.z).modello(g, posa(f.x, y - 0.02, f.z, s ? 2.6 : 0.4)); }
    for (const [dx, dz] of [[12.4, 7.2], [12.4, -7.2], [-10.8, 4.4]] as const) { const p = qui(dx, dz); aste.push({ x: p.x, y: H(p.x, p.z), z: p.z, giro: s ? -0.5 : 0.35, s: s as Squadra }); } }
  const aste3 = TRE.map((_, i) => { const a = VESTI[i]!.asta; return { ...nelVerso(i, a[0], a[2]), y: base[i]! + a[1] }; }), asta = new THREE.CylinderGeometry(0.075, 0.1, 1, 7, 1), pianta = (x: number, y: number, z: number, h: number) => in_(x, z).forma(asta, new THREE.Matrix4().compose(new THREE.Vector3(x, y + h / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, h, 1)), LEGNO, 0.26);
  for (const a of aste) pianta(a.x, a.y - 0.2, a.z, 6.4); for (const a of aste3) pianta(a.x, a.y, a.z, 6.4);
  const fermi = mucchi.filter((k) => k.pieno).map((k) => new THREE.Mesh(k.chiudi(), solido)), chiuse = new THREE.Mesh(porte.chiudi(), solido); for (const m of [...fermi, chiuse]) { m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; radice.add(m); } for (const m of fermi) m.name = 'campo_fermo'; chiuse.name = 'porte_campi';

  // stendardi: quelli dei campi non cambiano mai, quelli delle torri dicono di chi sono
  const tele = [tela(0), tela(1), tela(null)], panni = tele.map((q) => stoffa(q)), grande = drappo(3.1, 4.2), piccolo = drappo(1.7, 2.6); for (const a of aste) { const m = new THREE.Mesh(piccolo, panni[a.s]); m.position.set(a.x, a.y + 6, a.z); m.rotation.y = a.giro; m.castShadow = !basso; radice.add(m); }
  const bandiere = TRE.map((_, i) => { const m = new THREE.Mesh(grande, panni[2]); { const a = aste3[i]!; m.position.set(a.x, a.y + 6.25, a.z); } m.rotation.y = 0.35; m.castShadow = !basso; radice.add(m); return m; });
  // e un drappo per lato appeso al muro, all'altezza degli occhi: di chi è la torre si legge anche stando sotto
  const appesi = tele.map((q) => stoffa(q, true)), drappi = TRE.map((t, i) => { const M = new THREE.Mesh(quattroDrappi(VESTI[i]!.lato), appesi[2]); M.position.set(t.x, H(t.x, t.z), t.z); M.rotation.y = VESTI[i]!.giro; radice.add(M); return M; });

  // ---------------------------------------------------------------- alberi: quelli del campo interi, sulle colline attorno la versione lontana
  const verde = materialeFoglie(q, foglie), ombraV = ombraFoglie(foglie), copie = (g: THREE.BufferGeometry | undefined, mat: THREE.Material, mm: THREE.Matrix4[], ombra: boolean) => { if (!g || !mm.length) return; const r = new THREE.InstancedMesh(g, mat, mm.length); mm.forEach((m, i) => r.setMatrixAt(i, m)); r.castShadow = ombra; r.receiveShadow = true; if (mat === verde) r.customDepthMaterial = ombraV; r.computeBoundingSphere(); r.matrixAutoUpdate = false; radice.add(r); };
  let seme = 41; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647, dentro = [[], []] as THREE.Matrix4[][], attorno = [[], []] as THREE.Matrix4[][], cesp = [[], [], []] as THREE.Matrix4[][]; for (const [i, a] of L.ALBERI.entries()) dentro[i % 4 < 2 ? 0 : 1]!.push(posa(a.x, H(a.x, a.z) - 0.15, a.z, i * 2.3, a.s * 0.95));
  for (let i = 0; i < 900 && attorno[0]!.length + attorno[1]!.length < (basso ? 90 : 210); i++) { const x = (caso() * 2 - 1) * (L.CAMPO.mx + 46), z = (caso() * 2 - 1) * (L.CAMPO.mz + 46), o = L.oltreCampo(x, z); if (o < 9) continue; attorno[i % 2]!.push(posa(x, H(x, z) - 0.3, z, caso() * 6.28, 0.85 + caso() * 0.5)); }
  for (let i = 0; i < 700 && cesp.reduce((n, c) => n + c.length, 0) < (basso ? 40 : 130); i++) { const x = (caso() * 2 - 1) * (L.CAMPO.mx + 5), z = (caso() * 2 - 1) * (L.CAMPO.mz + 5), o = L.oltreCampo(x, z), vicino = L.ALBERI.some((a) => Math.hypot(a.x - x, a.z - z) < 4) || L.MASSI.some((a) => Math.hypot(a.x - x, a.z - z) < a.r + 1.6); if (o === 0 && Math.max(Math.abs(x) - L.CAMPO.mx, Math.abs(z) - L.CAMPO.mz) < -5 && !vicino) continue; if (TRE.some((t) => Math.hypot(t.x - x, t.z - z) < 11) || L.BASI.some((b) => Math.hypot(b.x - x, b.z - z) < 16) || dalSentiero(x, z) < 3 || Math.abs(x - L.centroAcqua(z)) < 5) continue; cesp[i % 3]!.push(posa(x, H(x, z) - 0.06, z, caso() * 6.28, 0.75 + caso() * 0.6)); }
  for (const [i, k] of ['albero_a', 'albero_b'].entries()) { copie(N.get(k + '_legno' + VICINI), solido, dentro[i]!, true); copie(N.get(k + '_foglie' + VICINI), verde, dentro[i]!, true); copie(N.get(k + '_legno' + FONDO), solido, attorno[i]!, false); copie(N.get(k + '_foglie' + FONDO), verde, attorno[i]!, false); } for (const [i, k] of ['cespuglio_a', 'cespuglio_b', 'cespuglio_c'].entries()) copie(N.get(k + '_foglie' + DET), verde, cesp[i]!, false);

  // ---------------------------------------------------------------- quello che si muove
  const piedi = segniAiPiedi(MASSIMO), bracieri = VESTI.flatMap((v, i) => v.fuochi.map((f) => ({ i, ...nelVerso(i, f[0], f[2]), y: base[i]! + f[1], m: f[3] }))), fuochi = fiamme(4 + bracieri.length), cerchi = TRE.map((t) => cerchioTorre(t.x, t.z, GUERRA.proposte.raggioTorre, H)); radice.add(piedi.rete, fuochi.rete, ...cerchi.map((c) => c.rete)); let adesso: StatoGuerra | null = null; const v = TRE.map(() => 0);
  // il cielo è quello della valle, con la stessa luce
  const cielo = scena.getObjectByName('cielo')?.clone(); if (cielo) radice.add(cielo);
  const sole = new THREE.DirectionalLight(new THREE.Color(1, 0.87, 0.68), 4.7); sole.castShadow = true; const R = opz.raggioOmbre; sole.shadow.mapSize.set(opz.ombre, opz.ombre); Object.assign(sole.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 220 }); sole.shadow.camera.updateProjectionMatrix(); sole.shadow.bias = -0.00012; sole.shadow.normalBias = 0.02; radice.add(sole, sole.target, new THREE.AmbientLight(new THREE.Color(0.79, 0.81, 0.78), 0.7));
  const brace = new THREE.Vector3(), cam = new THREE.Vector3(), cen = new THREE.Vector3(), fr = new THREE.Frustum(), pv = new THREE.Matrix4(), dx = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), DIR_SOLE).normalize(), dy = new THREE.Vector3().crossVectors(DIR_SOLE, dx).normalize(), ripari = [...TRE.map((t, i) => ({ x: t.x, z: t.z, r: L.RAGGIO_TORRE + 0.35, h: VESTI[i]!.alta })), ...L.MASSI.map((m) => ({ x: m.x, z: m.z, r: m.r * 0.95, h: m.r * 0.9 }))];
  scena.add(radice);

  return {
    radice, sole, puntiFuoco: [], pronto: async () => {},
    accendi() { const quoteValle = uniformi.uAlt.value, bruma = uniformi.uBruma.value.w, velo = uniformi.uVelo.value; uniformi.uAlt.value = cQuote; uniformi.uBruma.value.w = 0; uniformi.uVelo.value = 0; return () => { uniformi.uAlt.value = quoteValle; uniformi.uBruma.value.w = bruma; uniformi.uVelo.value = velo; }; },
    stato(s) { adesso = s; chiuse.visible = s.fase === 'attesa'; for (const [k, f] of bracieri.entries()) { const di = s.torri[f.i]?.di ?? null; fuochi.metti(4 + k, f.x, f.y, f.z, di === null ? 0 : f.m); fuochi.colora(4 + k, di); } s.torri.forEach((t, i) => { bandiere[i]!.material = panni[t.di ?? 2]!; drappi[i]!.material = appesi[t.di ?? 2]!; }); for (const [i, b] of L.BASI.entries()) fuochi.metti(i, b.fiaccola.x, H(b.fiaccola.x, b.fiaccola.z) + 1.25, b.fiaccola.z, s.fiaccole[i]?.accesa ? 1 : 0); },
    gente(chi, io) { piedi.ricomincia(); fuochi.metti(2, 0, -50, 0, 0); fuochi.metti(3, 0, -50, 0, 0); for (const g of chi) { piedi.metti(g.x, H(g.x, g.z), g.z, g.squadra, g.id === io); const i = adesso?.fiaccole.findIndex((f) => f.chi === g.id) ?? -1; if (i >= 0) { if (g.corpo?.puntaFiaccola?.(brace)) fuochi.metti(2 + i, brace.x, brace.y - 0.02, brace.z, 0.36); else fuochi.metti(2 + i, g.x, H(g.x, g.z) + 2.1, g.z, 0.36); } } piedi.chiudi(); },
    aggiorna(dt, tempo, camera, g) {
      uniformi.uTempo.value = tempo; uniformi.uGiocatore.value.set(g.x, g.y, g.z); uniformi.uPiano.value = g.y; camera.updateMatrixWorld(); cam.setFromMatrixPosition(camera.matrixWorld); uniformi.uCam.value.copy(cam);
      if (adesso) for (const [i, t] of adesso.torri.entries()) { v[i]! += (t.v - v[i]!) * (1 - Math.exp(-4 * dt)); cerchi[i]!.mostra(Math.abs(v[i]!) < 0.004 ? 0 : v[i]!, t.n[0] > 0 && t.n[1] > 0); }
      // l'ombra segue chi gioca a passi di un puntino: mentre si cammina non trema
      const c = sole.shadow.camera, texel = (c.right - c.left) / sole.shadow.mapSize.x, avanti = (c.right - c.left) * 0.26; camera.getWorldDirection(cen); cen.y = 0; cen.normalize().multiplyScalar(avanti); cen.x += g.x; cen.y = g.y; cen.z += g.z; const a = Math.round(cen.dot(dx) / texel) * texel - cen.dot(dx), b = Math.round(cen.dot(dy) / texel) * texel - cen.dot(dy); cen.addScaledVector(dx, a).addScaledVector(dy, b); sole.target.position.copy(cen); sole.position.copy(cen).addScaledVector(DIR_SOLE, 95); sole.updateMatrixWorld(); sole.target.updateMatrixWorld();
      pv.multiplyMatrices((camera as THREE.PerspectiveCamera).projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pv); erba?.aggiorna(fr, g);
    },
    collisioniCamera(da, a) {
      const tot = da.distanceTo(a), n = Math.ceil(tot / 0.3); for (let i = 1; i <= n; i++) { const k = i / n, x = da.x + (a.x - da.x) * k, y = da.y + (a.y - da.y) * k, z = da.z + (a.z - da.z) * k; if (y < H(x, z) + 0.35 || ripari.some((r) => y < H(r.x, r.z) + r.h && Math.hypot(r.x - x, r.z - z) < r.r) || L.BASI.some((b) => y < 3 && Math.abs(Math.hypot(b.x - x, b.z - z) - b.raggio) < 0.45)) return Math.max(1.2, (tot * (i - 1)) / n); } return tot;
    },
    libera() { radice.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.name !== 'cielo') m.geometry.dispose(); }); for (const m of [mTerra, solido, verde, ombraV, ...panni, ...appesi]) m.dispose(); for (const t of [cPesi, cPesi2, cQuote, secco, foglie, ...tele]) t.dispose(); sole.shadow.map?.dispose(); scena.remove(radice); },
  };
}
