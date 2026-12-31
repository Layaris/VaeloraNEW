// L'armatura che si indossa si vede. Fino alla serie dei Predoni il vestito è quello di sempre, con la tinta della serie e i suoi pezzi cuciti sopra (art/sorgenti/personaggi/serie); dai Tumuli in su arriva la corazza pesante (art/sorgenti/personaggi/guerriero/pesante).
// I pezzi della serie sono un file piccolo per corpo e per serie, una maglia sola: stanno sopra il vestito dalla 1 alla 15, sopra la corazza pesante per i Tumuli e le Braci.
// Un modello per corpo, scaricato la prima volta che qualcuno la porta: testa, mani, calzoni e stivali usano i materiali di quel corpo, i pezzi nuovi i loro.
// La Guerriera porta la stessa corazza del Guerriero: il suo file ha solo la forma, le immagini sono quelle di lui, una volta sola. Il Ninja ne ha una sua, leggera e scura, e la divide con la Ninja allo stesso modo. Ogni serie cambia soltanto la tinta, nello shader.
import * as THREE from 'three';
import { CATALOGO } from '@vaelora/shared';
import { arricchisci, caricaModello, prestaImmagini } from '../grafica/carica.ts';
import { dopo } from '../grafica/dopo.ts';
import { legaOssa, unisciScheletri } from '../grafica/pigro.ts';
import { soloOmbra } from '../grafica/ombra.ts';
import { rifinisci } from './corredi.ts';
import { suMisura } from './opaco.ts';
import { rivesti } from './regno.ts';
import { comeIlViso } from './fattezze.ts';
import { haAbito, OSSIDIANA, segnaPanno, SERIE, tinge, tingeAbito, tingeGambe } from './tinte.ts';
export { POSTO_REGNO, tinge } from './tinte.ts';
import type { Fattezze } from '@vaelora/protocol';

const DOVE = '/modelli/personaggi/', DOVE_PEZZI = '/modelli/armature/', PRIMA_PESANTE = 20;
/** le serie che hanno pezzi loro */ export const CON_PEZZI: readonly number[] = [1, 5, 10, 15, 20, 26]; /** il nome nei file di un aspetto */ const nomeSerie = (s: number) => (s === OSSIDIANA ? '20_cripta' : String(s));
/** dalla scheda alla serie che si vede addosso, tutte quante: null = niente armatura, il vestito nudo */
export function serieDi(id: string | undefined): number | null {
  const p = aspettoDi(id); if (p !== null || !id) return p; const v = CATALOGO.get(id); if (!v || v.posto !== 'armatura') return null; let s: number | null = null; for (const l of CON_PEZZI) if (l <= v.livello) s = l; return s;
}
/** dalla scheda (id del catalogo: armatura_20, corazza_…) all'aspetto: null = il corpo di sempre. In prova va bene anche la parola `pesante` */
export function aspettoDi(id: string | undefined): number | null {
  if (!id) return null; if (id === 'pesante') return 38; if (id === 'corazza_20_cripta') return OSSIDIANA; const v = CATALOGO.get(id); if (!v || v.posto !== 'armatura' || v.livello < PRIMA_PESANTE) return null;
  let s = SERIE[0]; for (const l of SERIE) if (l <= v.livello) s = l; return s;
}

// ------------------------------------------------------------------ il modello, una volta sola per tutti
interface Capo { livelli: THREE.Object3D[]; /** materiali dei pezzi nuovi, per nome */ propri: Map<string, THREE.MeshStandardMaterial>; attende: Set<() => void>; /** scarica la forma fine, una volta sola */ fine(): void }
/** corpo → file; `immagini`: il corpo da cui prende le immagini, quando il suo file porta solo la forma */
const FILE: Record<string, { file: string; immagini?: string }> = { guerriero: { file: 'pesante' }, guerriera: { file: 'pesante_f', immagini: 'guerriero' }, ninja: { file: 'pesante_n' }, ninja_f: { file: 'pesante_nf', immagini: 'ninja' }, eclissario: { file: 'pesante_e' }, eclissario_f: { file: 'pesante_ef' }, sciamana: { file: 'pesante_s' }, sciamana_f: { file: 'pesante_sf' } };
/** questo corpo ha già la sua armatura pesante? Gli altri tengono il vestito di sempre */
export const haPesante = (corpo: string) => corpo in FILE;
const capi = new Map<string, Promise<Capo>>();
const maglieDi = (o: THREE.Object3D) => { const m: THREE.SkinnedMesh[] = []; o.traverse((q) => { if ((q as THREE.SkinnedMesh).isSkinnedMesh) m.push(q as THREE.SkinnedMesh); }); return m; };
/** Prima il medio e il lontano, che pesano poco; quello da vicino arriva subito dopo e prende il suo posto. Con `vicino` falso la forma fine non si scarica: la si chiede più tardi richiamando con `vicino` vero. */
export function caricaPesante(vicino = true, corpo = 'guerriero'): Promise<Capo> {
  let capo = capi.get(corpo);
  if (!capo) {
    const { file, immagini } = FILE[corpo];
    capo = Promise.all([caricaModello(`${immagini ? DOVE : DOVE.replace('/modelli/', '/modelli/leggeri/')}${file}_l1.glb`), caricaModello(`${DOVE}${file}_l2.glb`), immagini ? caricaPesante(vicino, immagini) : null]).then(([l1, l2, altro]) => {
      if (!altro) prestaImmagini(l1.scene, l2.scene); rifinisci(l1.scene); rifinisci(l2.scene); const propri = altro?.propri ?? new Map<string, THREE.MeshStandardMaterial>(); if (!altro) for (const m of maglieDi(l1.scene)) if (m.name.startsWith('pesante')) propri.set(m.name, m.material as THREE.MeshStandardMaterial);
      let chiesta = false; const c: Capo = { livelli: [l1.scene, l1.scene, l2.scene], propri, attende: new Set(), fine() { if (chiesta) return; chiesta = true; altro?.fine();
        caricaModello(`${DOVE}${file}_l0.glb`).then(async (l0) => { if (!altro) await arricchisci(l1.scene, l0.scene); c.livelli[0] = l0.scene; for (const f of c.attende) f(); c.attende.clear(); }).catch((e) => { chiesta = false; console.error('armatura', e); }); } };
      if (!altro) dopo(async () => { if (!chiesta) await arricchisci(l1.scene, (await caricaModello(`${DOVE}${file}_l1.glb`)).scene); }); /* sui telefoni il rilievo intero arriva a gioco avviato; dove c'è la forma fine le immagini arrivano con lei */
      return c;
    });
    capi.set(corpo, capo); capo.catch(() => { capi.delete(corpo); });
  }
  if (vicino) { const q = capo; dopo(async () => { (await q).fine(); }, true); } /* entrando si vede la forma media; quella fine, tre megabyte e mezzo, scende a gioco avviato */ return capo;
}

const kit = new Map<string, Promise<THREE.Object3D[]>>();
/** i pezzi di una serie per un corpo: vicino, medio e lontano nello stesso file */
export function caricaPezzi(corpo: string, serie: number): Promise<THREE.Object3D[]> {
  const k = `${corpo}_${nomeSerie(serie)}`; let p = kit.get(k); if (p) return p;
  p = caricaModello(`${DOVE_PEZZI}${k}.glb`).then((g) => { if (/^(sciamana|eclissario)/.test(corpo)) g.scene.userData.strati = [[-9, -9, 9, 9, 0.036]]; /* le gonne si disegnano un dito più avanti (opaco.ts): i pezzi cuciti sopra devono stare più avanti ancora */ rifinisci(g.scene); const m = maglieDi(g.scene); return ['serie', 'serie_l1', 'serie_l2'].map((n) => m.find((q) => q.name === n)!); }); kit.set(k, p); p.catch(() => { kit.delete(k); }); return p;
}

/** Quello che il guardaroba deve sapere di un corpo. Gli elenchi delle maglie sono quelli veri: cambiando armatura cambia il loro contenuto. */
export interface Manichino { /** quale corpo è */ chi: string; /** le fattezze scelte: volto e colori restano anche con l'armatura */ viso?: Fattezze; radice: THREE.Object3D; ossa: Map<string, THREE.Bone>; livelli: THREE.SkinnedMesh[][]; ombra: THREE.SkinnedMesh[]; /** i materiali del corpo, livello per livello */ corpo: () => THREE.Object3D[]; vicino: () => boolean; /** lo scambio delle maglie passa di qui: subito, o sotto la luce del passaggio */ passa: (scambia: () => void) => void; /** maglie nuove in scena: visibilità, bagliore, energia */ cambiato: () => void }
interface Muta { livelli: THREE.SkinnedMesh[][]; ombra: THREE.SkinnedMesh[] }
export class Guardaroba {
  private serie: number | null = null; private base: Muta; private pesante: Muta | null = null; private capo: Capo | null = null; private addosso: Muta; private dove: THREE.Object3D;
  /** i pezzi delle serie già provate */ private pezzi = new Map<number, Muta>(); /** com'era ogni maglia del vestito prima della tinta */ private tinti = false;
  constructor(private m: Manichino) { this.base = { livelli: m.livelli.map((l) => [...l]), ombra: [...m.ombra] }; this.addosso = this.unita(this.base, null); this.dove = m.livelli[0][0].parent!; }
  /** le maglie del corpo di sempre, anche quando sono nell'armadio */ get nude() { return this.base.livelli; }
  private tinta: string | undefined;
  /** la serie che si vede adesso, con i suoi pezzi già addosso */ vestita: number | null = null;
  /** Si può chiamare quando si vuole: scarica se serve, poi cambia a caldo. */
  indossa(id: string | undefined, tinta?: string) {
    const s = serieDi(id); if (s === this.serie && tinta === this.tinta) return; const solo = s !== null && s === this.serie && this.vestita === s; this.serie = s; this.tinta = tinta; if (solo) return this.m.passa(() => { if (this.serie === s) this.veste(s); }); // stesso pezzo, altra tintura: cambiano solo i materiali
    if (s === null) return this.m.passa(() => { if (this.serie === null) this.veste(null); });
    Promise.all([s >= PRIMA_PESANTE ? caricaPesante(this.m.vicino(), this.m.chi) : null, CON_PEZZI.includes(s) || s === OSSIDIANA ? caricaPezzi(this.m.chi, s).catch((e) => { console.error('pezzi', e); return null; }) : null]).then(([c, p]) => {
      if (this.serie !== s) return; if (c) { this.capo = c; this.pesante ??= this.cuci(c); } if (p && !this.pezzi.has(s)) this.pezzi.set(s, this.cuciPezzi(p)); this.m.passa(() => { if (this.serie === s) this.veste(s); }); }).catch((e) => { this.serie = this.vestita; console.error('armatura', e); });
  }
  private veste(s: number | null) { const pesa = s !== null && s >= PRIMA_PESANTE; if (pesa) this.tingi(s); else this.tingiAbito(s); this.vestita = s; this.metti(this.unita(pesa ? this.pesante! : this.base, s === null ? null : this.pezzi.get(s) ?? null)); }
  private unita(sotto: Muta, sopra: Muta | null): Muta { return { livelli: sotto.livelli.map((l, i) => [...l, ...(sopra?.livelli[i] ?? [])]), ombra: [...sotto.ombra, ...(sopra?.ombra ?? [])] }; }
  private lega(s: THREE.SkinnedMesh, n: THREE.SkinnedMesh) { n.position.copy(s.position); n.quaternion.copy(s.quaternion); n.scale.copy(s.scale); n.bind(new THREE.Skeleton(s.skeleton.bones.map((b) => this.m.ossa.get(b.name)!), s.skeleton.boneInverses), s.bindMatrix); n.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2.4); n.frustumCulled = true; return n; }
  private cuciPezzi(p: THREE.Object3D[]): Muta {
    const l = p as THREE.SkinnedMesh[], u = l[2], o = u.material as THREE.MeshStandardMaterial, n = new THREE.SkinnedMesh(u.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: o.side, shadowSide: THREE.DoubleSide })); soloOmbra(n); n.name = 'serie';
    return { livelli: l.map((s, i) => { const q = new THREE.SkinnedMesh(s.geometry, s.material); q.name = 'serie'; q.castShadow = false; q.receiveShadow = i < 2; return [this.lega(s, q)]; }), ombra: [this.lega(u, n)] };
  }
  private cuci(c: Capo): Muta {
    const livelli = c.livelli.map((l, i) => maglieDi(l).map((s) => { const n = new THREE.SkinnedMesh(this.forma(s, i), s.material); n.name = s.name; n.castShadow = false; n.receiveShadow = i < 2; return this.lega(s, n); }));
    const ombra = maglieDi(c.livelli[2]).map((s) => { const o = s.material as THREE.MeshStandardMaterial, nudo = this.nudo(2, o.name) ?? this.capo?.propri.get(s.name) ?? o, n = new THREE.SkinnedMesh(this.forma(s, 2), new THREE.MeshBasicMaterial({ map: (o.map ? o : nudo).map, alphaTest: o.alphaTest, colorWrite: false, depthWrite: false, side: o.side, shadowSide: THREE.DoubleSide })); soloOmbra(n); n.name = s.name; return this.lega(s, n); });
    if (c.livelli[0] === c.livelli[1]) c.attende.add(this.daVicino); return { livelli, ombra };
  }
  /** la testa sotto l'armatura è la stessa che si è scelta, capelli compresi */
  private forma(s: THREE.SkinnedMesh, livello: number) { return s.name.startsWith('pesante') ? s.geometry : comeIlViso(s, this.m.viso, this.m.chi, livello, true); }
  /** materiale del corpo per i pezzi che restano */
  private nudo(l: number, nome: string) { return maglieDi(this.m.corpo()[l]).map((q) => q.material as THREE.MeshStandardMaterial).find((q) => q.name === nome); }
  private tingi(s: number) { this.pesante!.livelli.forEach((l, i) => { for (const n of l) { const p = this.capo!.propri.get(n.name); const m = p ? tinge(p, s, 1, this.tinta) : this.nudo(i, (n.material as THREE.Material).name); if (!m) continue; segnaPanno(n.geometry, n.skeleton.bones, this.m.chi); n.material = suMisura(p ? tingeAbito(m, this.m.chi, s, haAbito(this.m.chi, s) ? this.tinta : undefined) : tingeGambe(tingeAbito(m, this.m.chi, s, this.tinta), n.geometry, n.skeleton.bones, s), n); } }); }
  /** il vestito di sempre prende la tinta della serie; null = com'è nato */
  private tingiAbito(s: number | null) { if (s === null && !this.tinti) return; this.tinti = s !== null; this.base.livelli.forEach((l, i) => { for (const n of l) { const p = this.nudo(i, (n.material as THREE.Material).name); if (!p) continue; if (s !== null) segnaPanno(n.geometry, n.skeleton.bones, this.m.chi); n.material = s === null ? p : tingeAbito(p, this.m.chi, s, this.tinta); } }); }
  /** il vestito di sotto ha preso la forma da vicino (index.ts) */ rifinito() { if (this.tinti) { this.tingiAbito(this.vestita !== null && this.vestita < PRIMA_PESANTE ? this.vestita : null); rivesti(this.m.radice); } }
  /** è arrivato il livello da vicino: stesse maglie, forma più fine */
  private daVicino = () => { if (!this.pesante || !this.capo) return; for (const s of maglieDi(this.capo.livelli[0])) { const n = this.pesante.livelli[0].find((q) => q.name === s.name); if (n) { n.geometry = this.forma(s, 0); this.lega(s, n); } } if (this.vestita !== null && this.vestita >= PRIMA_PESANTE) { this.tingi(this.vestita); this.sistema(); this.m.cambiato(); } };
  private metti(v: Muta) {
    for (const q of [...this.addosso.livelli.flat(), ...this.addosso.ombra]) q.removeFromParent(); this.addosso = v;
    for (const q of [...v.livelli.flat(), ...v.ombra]) this.dove.add(q); v.livelli.forEach((l, i) => this.m.livelli[i].splice(0, 99, ...l)); this.m.ombra.splice(0, 99, ...v.ombra); this.sistema(); this.m.cambiato();
  }
  private sistema() { unisciScheletri(this.m.radice); legaOssa(this.m.radice); rivesti(this.m.radice); }
  libera() { this.capo?.attende.delete(this.daVicino); const su = new Set(this.addosso.livelli.flat()); for (const v of [this.base, this.pesante, ...this.pezzi.values()]) if (v) for (const q of v.livelli.flat()) if (!su.has(q)) q.skeleton.dispose(); }
}
