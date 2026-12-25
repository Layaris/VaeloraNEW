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
import type { Fattezze } from '@vaelora/protocol';

const DOVE = '/modelli/personaggi/', PRIMA_PESANTE = 20;
/** Tinta di una serie. Colori moltiplicati per il chiaro e scuro dipinto; quello che manca resta com'è. Il secondo colore, se c'è, vale per Umbrar. */
interface Tinta {
  oro?: [string, string?]; /** lamiere smaltate */ piastra?: [string, string?]; /** panni; senza, seguono i colori del regno */ stoffa?: [string, string?];
  /** quanto le lamiere sono metallo nudo, 0..1 */ metallo?: number; /** 1 = ruvidità dipinta */ ruvido?: number;
  /** verderame o brina che cresce nelle cavità dell'oro */ patina?: [string, number]; /** crepe che brillano sulle lamiere */ crepe?: [string, number];
  /** 0..1: quanto si schiariscono i solchi. Serve alle tinte chiare: lo scuro dipinto, sul pallido, sembrava una macchia */ alza?: number;
}
const TINTE: Record<number, Tinta> = {
  20: { oro: ['#a8763f'], piastra: ['#5b4a34'], metallo: 0.75, ruvido: 1.12, patina: ['#4f9c82', 0.75] },                                          // bronzo antico con verderame
  26: { oro: ['#8c4c2e'], piastra: ['#43302a'], stoffa: ['#5c2517'], metallo: 0.6, ruvido: 1.15, crepe: ['#ff5a14', 2.6] },                          // ferro arrugginito, rame e panno ruggine, poche crepe di brace
  32: { oro: ['#bd9355', '#a4aab8'], piastra: ['#c9c0ae', '#434857'], stoffa: ['#520d16', '#2f174e'], metallo: 0.1 },                                 // bianco, oro e cremisi; ardesia, viola e argento
  38: {},                                                                                                                                           // smalto del regno: la corazza come è nata
  45: { oro: ['#a9a596'], piastra: ['#a3a198'], stoffa: ['#b9b09c'], metallo: 0.35, ruvido: 1.2, patina: ['#d9dad4', 0.4], alza: 0.35 },
  52: { oro: ['#d2ab62'], piastra: ['#0f1019'], stoffa: ['#1d1833'], metallo: 0.3, ruvido: 0.34 },                                                     // vetro nero lucido e oro chiaro, panno viola notte
  60: { oro: ['#a7b6c4'], piastra: ['#6483a0'], stoffa: ['#b9c4ce'], metallo: 0.7, ruvido: 0.85, patina: ['#cfe4f2', 0.45], alza: 0.55 },
  68: { oro: ['#c46a3c'], piastra: ['#2c2a2b'], stoffa: ['#3a2622'], metallo: 0.35, ruvido: 1.1, crepe: ['#ff7a26', 2.0] },
  75: { oro: ['#7c5f38'], piastra: ['#4a3b28'], stoffa: ['#3f5230'], metallo: 0.1, ruvido: 1.15, patina: ['#5f7f34', 0.6], crepe: ['#5cff7a', 0.9] },
  82: { oro: ['#b08550'], piastra: ['#7a1618'], stoffa: ['#5a1518'], metallo: 0.1, ruvido: 0.7 },
  90: { oro: ['#b88c4c'], piastra: ['#dccfae'], stoffa: ['#cdbf9f'], metallo: 0.05, ruvido: 0.95, alza: 0.35 },
  95: { oro: ['#c29550'], piastra: ['#4b2a80'], stoffa: ['#3a2166'], metallo: 0.5, ruvido: 0.8 },
};
const SERIE = Object.keys(TINTE).map(Number).sort((a, b) => a - b);

/** dalla scheda (id del catalogo: armatura_20, corazza_…) all'aspetto: null = il corpo di sempre. In prova va bene anche la parola `pesante` */
export function aspettoDi(id: string | undefined): number | null {
  if (!id) return null; if (id === 'pesante') return 38; const v = CATALOGO.get(id); if (!v || v.posto !== 'armatura' || v.livello < PRIMA_PESANTE) return null;
  let s = SERIE[0]; for (const l of SERIE) if (l <= v.livello) s = l; return s;
}

// ------------------------------------------------------------------ tinte
const colori = (c?: [string, string?]) => { const a = new THREE.Color(c?.[0] ?? '#fff'), b = new THREE.Color(c?.[1] ?? c?.[0] ?? '#fff'); return [new THREE.Vector4(a.r, a.g, a.b, c ? 1 : 0), new THREE.Vector4(b.r, b.g, b.b, c ? 1 : 0)]; };
/** Il regno (regno.ts) mette al posto di questa parola la sua variabile: così la Capitale è bianca per Solenne e ardesia per Umbrar. */
export const POSTO_REGNO = '/*REGNO*/0.0';
const TINGI = `#include <map_fragment>
float tOro = 0., tLam = 0.; { vec3 q = diffuseColor.rgb; float m = texture2D(metalnessMap, vMetalnessMapUv).b, l = dot(q, vec3(.2126, .7152, .0722)), rb = q.r / max(q.b, 1e-4), caldo = smoothstep(1.45, 1.85, rb), freddo = 1. - smoothstep(1.3, 1.6, rb); float dove = ${POSTO_REGNO};
  tOro = caldo * smoothstep(.22, .38, m); tLam = freddo * smoothstep(.03, .09, m);
#ifdef USE_ALPHATEST
  // sui panni c'è solo oro, rosso della corda o stoffa: nessuna zona di nessuno, se no l'ombra bruna attorno al ricamo resta nera su una tinta chiara
  tOro = caldo * smoothstep(.06, .15, m); tLam = 0.; float rosso = smoothstep(.54, .44, q.g / max(q.r, 1e-4)) * smoothstep(1.15, 1.5, rb), tSto = (1. - tOro) * (1. - rosso);
#else
  float tSto = freddo - tLam;
#endif
#ifdef ORLI_ARGENTO
#ifdef USE_ALPHATEST
  tOro = 0.; tSto = freddo * (1. - smoothstep(.05, .14, m) * .7);
#else
  tOro = smoothstep(.56, .68, m); tLam = freddo * smoothstep(.06, .16, m) * (1. - tOro); tSto = freddo - tLam; tSto *= 1. - tOro; l *= mix(1., .62, tOro);
#endif
#endif
#ifdef FILI_CHIARI
  // Eclissario: falena, lune e filetti sono fili chiari su panno nero. Si riconoscono dal chiaro del colore, che è nitido; la mappa del metallo è a quadretti e li tagliava a scalini
  float filo = freddo * smoothstep(.09, .22, l) * (1. - smoothstep(.34, .50, m)); tLam = freddo * smoothstep(.34, .50, m) * (1. - tOro); tSto = max(freddo - tLam - filo, 0.) * (1. - tOro); tOro = max(tOro, filo);
#endif
#ifdef SETA_CHIARA
  // Sciamana: la seta avorio resta avorio, la serie colora il corallo (gonna, cintura, bordi) e gli ottoni
  float cor = smoothstep(.42, .30, q.g / max(q.r, 1e-4)) * smoothstep(1.8, 2.6, rb); tOro = smoothstep(.12, .20, m) * (1. - cor); tLam = 0.; tSto = cor; l *= mix(1., .34, cor);
#endif
  vec4 o = mix(vOro[0], vOro[1], dove), p = mix(vPia[0], vPia[1], dove), s = mix(vSto[0], vSto[1], dove);
  q = mix(q, o.rgb * mix(min(l / .26, 1.45), max(.62, min(l / .26, 1.45)), vAlza), tOro * o.a); q = mix(q, p.rgb * mix(min(pow(l / .050, .75), 1.3), max(.55, min(pow(l / .050, .75), 1.3)), vAlza), tLam * p.a); q = mix(q, s.rgb * mix(min(pow(l / .046, .70), 1.3), max(.66, min(pow(l / .046, .70), 1.3)), vAlza), tSto * s.a);
  float fondo = smoothstep(.20, .05, l) * tOro + .12 * smoothstep(.05, .02, l) * tLam; q = mix(q, vPat.rgb * (.35 + 2.2 * l), clamp(fondo * vPat.a, 0., 1.)); tOro *= 1. - fondo * vPat.a; diffuseColor.rgb = q; }`;
const CREPA = `vec2 gira2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float crepa(vec2 x) { vec2 n = floor(x), f = fract(x), g, r, mr; float md = 8.; vec2 mg; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { g = vec2(i, j); r = g + gira2(n + g) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } } md = 8.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { g = mg + vec2(i, j); r = g + gira2(n + g) - f; if (dot(mr - r, mr - r) > 1e-5) md = min(md, dot(.5 * (mr + r), normalize(r - mr))); } return md; }
`;
const tinti = new Map<string, THREE.MeshStandardMaterial>();
/** lo stesso programma per tutte le serie: cambiano solo i numeri. Le crepe, che costano, stanno in un programma loro */
export function tinge(m: THREE.MeshStandardMaterial, serie: number): THREE.MeshStandardMaterial {
  const argento = /^(ninja|eclissario)/.test(m.name); // sul Ninja e sull'Eclissario gli orli sono d'argento: non si riconoscono dal colore caldo ma dal metallo pieno, e la lacca sta sotto
  const fili = m.name.startsWith('eclissario'); const seta = m.name.startsWith('sciamana');
  const t = TINTE[serie]; if (!t || !Object.keys(t).length) return m; const k = m.uuid + serie; let n = tinti.get(k); if (n) return n;
  n = m.clone(); n.name = m.name; const prima = m.onBeforeCompile, chiave = m.customProgramCacheKey(), pat = new THREE.Color(t.patina?.[0] ?? '#000'), cre = new THREE.Color(t.crepe?.[0] ?? '#000');
  const u = { vOro: { value: colori(t.oro) }, vPia: { value: colori(t.piastra) }, vSto: { value: colori(t.stoffa) }, vPat: { value: new THREE.Vector4(pat.r, pat.g, pat.b, t.patina?.[1] ?? 0) }, vCre: { value: new THREE.Vector4(cre.r, cre.g, cre.b, t.crepe?.[1] ?? 0) }, vMat: { value: new THREE.Vector2(t.metallo ?? -1, t.ruvido ?? 1) }, vAlza: { value: t.alza ?? 0 } };
  n.onBeforeCompile = (s, r) => {
    prima.call(m, s, r); Object.assign(s.uniforms, u);
    s.fragmentShader = `${argento ? '#define ORLI_ARGENTO\n' + (fili ? '#define FILI_CHIARI\n' : '') : seta ? '#define SETA_CHIARA\n' : ''}uniform vec4 vOro[2]; uniform vec4 vPia[2]; uniform vec4 vSto[2]; uniform vec4 vPat; uniform vec4 vCre; uniform vec2 vMat; uniform float vAlza;\n${t.crepe ? CREPA : ''}` + s.fragmentShader.replace('#include <map_fragment>', TINGI)
      .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace(/(float ambientOcclusion = [^;]+;)/, '$1 ambientOcclusion = max(ambientOcclusion, .6 * vAlza);')) // sul pallido l'ombra dipinta non arriva al nero
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * mix(1., vMat.y, max(tLam, tOro)), .08, 1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vMat.x >= 0.) metalnessFactor = mix(metalnessFactor, vMat.x, tLam);')
      .replace('#include <emissivemap_fragment>', t.crepe ? `#include <emissivemap_fragment>
{ vec2 x = vMapUv * 17.; float d = crepa(x + .30 * sin(x.yx * 2.3) + .07 * sin(x.yx * 9.)), z = smoothstep(.05, .55, sin(x.x * .9 + 1.3) * sin(x.y * .8 + .4) + .45 * sin(x.x * .37 - x.y * .51)); // poche e grandi: una zolla è larga un palmo
  diffuseColor.rgb *= 1. - .75 * smoothstep(.10, .02, d) * tLam * z; totalEmissiveRadiance += vCre.rgb * vCre.a * z * tLam * (smoothstep(.030, .008, d) + .10 * smoothstep(.16, .02, d)); }` : '#include <emissivemap_fragment>');
  };
  n.customProgramCacheKey = () => chiave + 'tinta' + (t.crepe ? 1 : 0) + (fili ? 'e' : argento ? 'a' : seta ? 's' : ''); tinti.set(k, n); return n;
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
