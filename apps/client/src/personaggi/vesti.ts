// L'armatura che si indossa si vede. Fino alla serie dei Predoni il corpo è quello di sempre; dai Tumuli in su arriva la corazza pesante (art/sorgenti/personaggi/guerriero/pesante).
// Un modello per corpo, scaricato la prima volta che qualcuno la porta: testa, mani, calzoni e stivali usano i materiali di quel corpo, i pezzi nuovi i loro.
// La Guerriera porta la stessa corazza del Guerriero: il suo file ha solo la forma, le immagini sono quelle di lui, una volta sola. Il Ninja ne ha una sua, leggera e scura, e la divide con la Ninja allo stesso modo. Ogni serie cambia soltanto la tinta, nello shader.
import * as THREE from 'three';
import { CATALOGO } from '@vaelora/shared';
import { arricchisci, caricaModello, prestaImmagini } from '../grafica/carica.ts';
import { legaOssa, unisciScheletri } from '../grafica/pigro.ts';
import { soloOmbra } from '../grafica/ombra.ts';
import { rifinisci } from './corredi.ts';
import { rivesti } from './regno.ts';
import { comeIlViso } from './fattezze.ts';
import { SERIE, tinge } from './tinte.ts';
export { POSTO_REGNO, tinge } from './tinte.ts';
import type { Fattezze } from '@vaelora/protocol';

const DOVE = '/modelli/personaggi/', PRIMA_PESANTE = 20;
/** dalla scheda (id del catalogo: armatura_20, corazza_…) all'aspetto: null = il corpo di sempre. In prova va bene anche la parola `pesante` */
export function aspettoDi(id: string | undefined): number | null {
  if (!id) return null; if (id === 'pesante') return 38; const v = CATALOGO.get(id); if (!v || v.posto !== 'armatura' || v.livello < PRIMA_PESANTE) return null;
  let s = SERIE[0]; for (const l of SERIE) if (l <= v.livello) s = l; return s;
}

// ------------------------------------------------------------------ il modello, una volta sola per tutti
interface Capo { livelli: THREE.Object3D[]; /** materiali dei pezzi nuovi, per nome */ propri: Map<string, THREE.MeshStandardMaterial>; attende: Set<() => void> }
/** corpo → file; `immagini`: il corpo da cui prende le immagini, quando il suo file porta solo la forma */
const FILE: Record<string, { file: string; immagini?: string }> = { guerriero: { file: 'pesante' }, guerriera: { file: 'pesante_f', immagini: 'guerriero' }, ninja: { file: 'pesante_n' }, ninja_f: { file: 'pesante_nf', immagini: 'ninja' }, eclissario: { file: 'pesante_e' }, eclissario_f: { file: 'pesante_ef' }, sciamana: { file: 'pesante_s' }, sciamana_f: { file: 'pesante_sf' } };
/** questo corpo ha già la sua armatura pesante? Gli altri tengono il vestito di sempre */
export const haPesante = (corpo: string) => corpo in FILE;
const capi = new Map<string, Promise<Capo>>();
const maglieDi = (o: THREE.Object3D) => { const m: THREE.SkinnedMesh[] = []; o.traverse((q) => { if ((q as THREE.SkinnedMesh).isSkinnedMesh) m.push(q as THREE.SkinnedMesh); }); return m; };
/** Prima il medio e il lontano, che pesano poco; quello da vicino arriva subito dopo e prende il suo posto. */
export function caricaPesante(vicino = true, corpo = 'guerriero'): Promise<Capo> {
  let capo = capi.get(corpo);
  if (!capo) {
    const { file, immagini } = FILE[corpo];
    capo = Promise.all([caricaModello(`${DOVE}${file}_l1.glb`), caricaModello(`${DOVE}${file}_l2.glb`), immagini ? caricaPesante(vicino, immagini) : null]).then(([l1, l2, altro]) => {
      if (!altro) prestaImmagini(l1.scene, l2.scene); rifinisci(l1.scene); rifinisci(l2.scene); const propri = altro?.propri ?? new Map<string, THREE.MeshStandardMaterial>(); if (!altro) for (const m of maglieDi(l1.scene)) if (m.name.startsWith('pesante')) propri.set(m.name, m.material as THREE.MeshStandardMaterial);
      const c: Capo = { livelli: [l1.scene, l1.scene, l2.scene], propri, attende: new Set() };
      if (vicino) caricaModello(`${DOVE}${file}_l0.glb`).then(async (l0) => { if (!altro) await arricchisci(l1.scene, l0.scene); c.livelli[0] = l0.scene; for (const f of c.attende) f(); c.attende.clear(); }).catch((e) => console.error('armatura', e));
      return c;
    });
    capi.set(corpo, capo); capo.catch(() => { capi.delete(corpo); });
  }
  return capo;
}

/** Quello che il guardaroba deve sapere di un corpo. Gli elenchi delle maglie sono quelli veri: cambiando armatura cambia il loro contenuto. */
export interface Manichino { /** quale corpo è */ chi: string; /** le fattezze scelte: volto e colori restano anche con l'armatura */ viso?: Fattezze; radice: THREE.Object3D; ossa: Map<string, THREE.Bone>; livelli: THREE.SkinnedMesh[][]; ombra: THREE.SkinnedMesh[]; /** i materiali del corpo, livello per livello */ corpo: () => THREE.Object3D[]; vicino: () => boolean; /** lo scambio delle maglie passa di qui: subito, o sotto la luce del passaggio */ passa: (scambia: () => void) => void; /** maglie nuove in scena: visibilità, bagliore, energia */ cambiato: () => void }
interface Muta { livelli: THREE.SkinnedMesh[][]; ombra: THREE.SkinnedMesh[] }
export class Guardaroba {
  private serie: number | null = null; private base: Muta; private pesante: Muta | null = null; private capo: Capo | null = null; private addosso: Muta; private dove: THREE.Object3D;
  constructor(private m: Manichino) { this.base = this.addosso = { livelli: m.livelli.map((l) => [...l]), ombra: [...m.ombra] }; this.dove = m.livelli[0][0].parent!; }
  /** le maglie del corpo di sempre, anche quando sono nell'armadio */ get nude() { return this.base.livelli; }
  /** Si può chiamare quando si vuole: scarica se serve, poi cambia a caldo. */
  indossa(id: string | undefined) {
    const s = aspettoDi(id); if (s === this.serie) return; this.serie = s; if (s === null) return this.m.passa(() => { if (this.serie === null) this.metti(this.base); });
    caricaPesante(this.m.vicino(), this.m.chi).then((c) => { if (this.serie !== s) return; this.capo = c; this.pesante ??= this.cuci(c); this.m.passa(() => { if (this.serie !== s) return; this.tingi(s); this.metti(this.pesante!, true); }); }).catch((e) => { this.serie = null; console.error('armatura', e); });
  }
  private lega(s: THREE.SkinnedMesh, n: THREE.SkinnedMesh) { n.position.copy(s.position); n.quaternion.copy(s.quaternion); n.scale.copy(s.scale); n.bind(new THREE.Skeleton(s.skeleton.bones.map((b) => this.m.ossa.get(b.name)!), s.skeleton.boneInverses), s.bindMatrix); n.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2.4); n.frustumCulled = true; return n; }
  private cuci(c: Capo): Muta {
    const livelli = c.livelli.map((l, i) => maglieDi(l).map((s) => { const n = new THREE.SkinnedMesh(this.forma(s, i), s.material); n.name = s.name; n.castShadow = false; n.receiveShadow = i < 2; return this.lega(s, n); }));
    const ombra = maglieDi(c.livelli[2]).map((s) => { const o = s.material as THREE.MeshStandardMaterial, nudo = this.nudo(2, o.name) ?? this.capo?.propri.get(s.name) ?? o, n = new THREE.SkinnedMesh(this.forma(s, 2), new THREE.MeshBasicMaterial({ map: (o.map ? o : nudo).map, alphaTest: o.alphaTest, colorWrite: false, depthWrite: false, side: o.side, shadowSide: THREE.DoubleSide })); soloOmbra(n); n.name = s.name; return this.lega(s, n); });
    if (c.livelli[0] === c.livelli[1]) c.attende.add(this.daVicino); return { livelli, ombra };
  }
  /** la testa sotto l'armatura è la stessa che si è scelta, capelli compresi */
  private forma(s: THREE.SkinnedMesh, livello: number) { return s.name.startsWith('pesante') ? s.geometry : comeIlViso(s, this.m.viso, this.m.chi, livello, true); }
  /** materiale del corpo per i pezzi che restano */
  private nudo(l: number, nome: string) { return maglieDi(this.m.corpo()[l]).map((q) => q.material as THREE.MeshStandardMaterial).find((q) => q.name === nome); }
  private tingi(s: number) { this.pesante!.livelli.forEach((l, i) => { for (const n of l) { const p = this.capo!.propri.get(n.name); n.material = p ? tinge(p, s) : this.nudo(i, (n.material as THREE.Material).name) ?? n.material; } }); }
  /** è arrivato il livello da vicino: stesse maglie, forma più fine */
  private daVicino = () => { if (!this.pesante || !this.capo) return; for (const s of maglieDi(this.capo.livelli[0])) { const n = this.pesante.livelli[0].find((q) => q.name === s.name); if (n) { n.geometry = this.forma(s, 0); this.lega(s, n); } } if (this.addosso === this.pesante) { this.sistema(); this.m.cambiato(); } };
  private metti(v: Muta, tinta = false) {
    if (v === this.addosso && !tinta) return; for (const q of [...this.addosso.livelli.flat(), ...this.addosso.ombra]) q.removeFromParent(); this.addosso = v;
    for (const q of [...v.livelli.flat(), ...v.ombra]) this.dove.add(q); v.livelli.forEach((l, i) => this.m.livelli[i].splice(0, 99, ...l)); this.m.ombra.splice(0, 99, ...v.ombra); this.sistema(); this.m.cambiato();
  }
  private sistema() { unisciScheletri(this.m.radice); legaOssa(this.m.radice); rivesti(this.m.radice); }
  libera() { this.capo?.attende.delete(this.daVicino); for (const v of [this.base, this.pesante]) if (v && v !== this.addosso) for (const q of v.livelli.flat()) q.skeleton.dispose(); }
}
