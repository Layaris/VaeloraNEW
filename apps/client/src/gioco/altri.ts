// Un altro giocatore visto da noi: stesso modello del nostro, mosse col nome della simulazione.
import { Frustum, Group, Matrix4, Sphere, Vector3, type BufferGeometry, type Material, type Mesh, type Object3D, type PerspectiveCamera } from 'three';
import type { Azione, SchedaEntita } from '@vaelora/protocol';
import type { Bagliore, Potenziamenti } from '../effetti/potenziamento.ts';
import type { Corpo } from './creatura.ts';
import { vestiRegno } from '../personaggi/regno.ts';
import { gesto as nomeMossa } from './azioni.ts';
import { posaNuova, posaPronta } from '../grafica/pigro.ts';
import { fattezzeBuone } from '../personaggi/fattezze.ts';
import { ADDOSSO, Figura, FOLLA, PESANTE, ripartisci, VICINI, type Corso, type Folla } from '../personaggi/folla.ts';
import type { Personaggio } from '../personaggi/index.ts';
import { haPesante, serieDi } from '../personaggi/vesti.ts';

type Lavoro = 'pesca' | 'scava' | 'coglie'; type DatiLavoro = { fase?: never; dove?: never; preso?: boolean };
export class AltroGiocatore implements Corpo {
  readonly altezza = 1.85; private forte = false; private pesante = false; private vuole = { vel: 0, dir: 0 };
  constructor(private p: { sguardo?: { x: number; y: number; z: number } | null; readonly conArco?: boolean; sa?(nome: string): boolean; impugna?(id: string | undefined): unknown; daCapo?(): void; indossa?(id: string | undefined, tinta?: string): void; copri?(si: boolean): void; intento?: { vel: number; dir: number } | null; colpitoDa?(da: { x: number; z: number } | null, forte?: boolean, pesante?: boolean): void; puntaLama?: Object3D; baseLama?: Object3D; evento?: (n: 'passo' | 'scia_inizio' | 'scia_fine' | 'colpo') => void; radice: Corpo['radice']; stato(a: Azione, v: number): void; mossa(id: string, durata: number): void; aggiorna(dt: number, distanza: number): void; libera?(): void; lavora?(fa: Lavoro | null, dati?: DatiLavoro): void; gesto?(id: string, con?: { x: number; z: number }): void; canta?(id: string, acceso: boolean, con?: { x: number; z: number }): void; cavalca?(stadio: number): void; alzati?(): void; fatto?: (f: never, x: number, y: number, z: number, forza: number) => void }, private regno: 'solenne' | 'umbrar' = 'solenne') { vestiRegno(p.radice, regno); p.evento = (n) => { if (n === 'scia_inizio') this.taglia = true; else if (n === 'scia_fine') this.taglia = false; }; }
  /** quello che la folla legge e scrive per passare da figura a corpo senza salti (vedi Comparse) */ get corpo() { return this.p as unknown as Personaggio; }
  /** un corpo già fatto passa a un altro giocatore */ passa(regno: 'solenne' | 'umbrar') { this.daCapo(); this.contro = null; this.p.sguardo = null; this.regno = regno; this.taglia = false; vestiRegno(this.p.radice, regno); if (this.bagliore) this.bagliore.regno = regno; }
  /** adesso si può colpire: un filo di luce del suo regno sul contorno */ nemico(si: boolean) { vestiRegno(this.p.radice, this.regno, si); if (this.bagliore?.acceso) this.bagliore.vesti(true); }
  /** la lama sta tagliando: la scia nasce dalla sua lama vera, come la nostra */ taglia = false;
  lama(punta: Vector3, base: Vector3) { if (!this.p.puntaLama || !this.p.baseLama) return false; this.p.radice.updateMatrixWorld(true); posaPronta(this.p.radice); this.p.puntaLama.getWorldPosition(punta); this.p.baseLama.getWorldPosition(base); return true; }
  get radice() { return this.p.radice; }
  /** mestieri, gesti e cavalcatura: li sa fare il corpo */ lavora(fa: Lavoro | null, dati?: DatiLavoro) { this.p.lavora?.(fa, dati); } gesto(id: string, con?: { x: number; z: number }) { this.p.gesto?.(id, con); } /** dove sta davvero il petto: chi è a terra è caduto di lato */ steso() { const o = (this.costole ??= this.p.radice.getObjectByName('spine_03') ?? this.p.radice); return o.getWorldPosition(this.pettoVero); } private costole: Object3D | null = null; private pettoVero = new Vector3(); /** fermo cinque secondi: torna, rialza, chiama */ canta(id: string, acceso: boolean, con?: { x: number; z: number }) { this.p.canta?.(id, acceso, con); } /** il Mantello del Viandante */ copri(si: boolean) { this.p.copri?.(si); } scheda(s: Pick<SchedaEntita, 'sella' | 'seduto' | 'coperto'>) { this.copri(!!s.coperto); this.p.cavalca?.(s.sella ?? 0); if (!s.seduto) this.p.alzati?.(); }
  /** scintille del piccone, schizzi, polvere: dove il lavoro tocca davvero */ mestieri(f: (cosa: string, x: number, y: number, z: number, forza: number) => void) { this.p.fatto = f as never; return this; }
  /** il bagliore di arma e armatura da +7 a +9 */ private bagliore: Bagliore | null = null; private officina: Potenziamenti | null = null;
  luccica(o: Potenziamenti, prova = false) { this.officina = o; this.bagliore = o.per(this.p, this.regno); if (prova) { this.bagliore.imposta({ arma: 'prova', piuArma: 9, piuArmatura: 9 }); this.bagliore.vesti(true); } return this; }
  daCapo() { this.p.daCapo?.(); }
  /** dove sta un osso del corpo disegnato, nel mondo */ osso(nome: 'head' | 'spine_03', v: Vector3) { const o = this.trovate[nome] ??= this.p.radice.getObjectByName(nome); if (!o) return false; v.setFromMatrixPosition(o.matrixWorld); return true; } private trovate: Partial<Record<string, Object3D>> = {};
  aspetto(a: SchedaEntita['aspetto']) { this.p.impugna?.(a ? a.arma ?? 'mano' : undefined); this.p.indossa?.(a?.armatura, a?.tinta); this.bagliore?.imposta(a); }
  stato(a: Azione, v: number) {
    // le mosse arrivano già come evento: qui conta solo se sta andando da qualche parte, così parte, frena e gira come il nostro
    const inMossa = a === 'attacca' || a === 'abilita' || a === 'schiva' || a === 'colpito'; this.vuole.vel = v > 0.3 && a !== 'schiva' ? v : 0; this.vuole.dir = this.p.radice.rotation.y; this.p.intento = a === 'morto' || a === 'a_terra' || a === 'schiva' ? null : this.vuole;
    this.p.stato(inMossa ? (v > 3 ? 'corre' : v > 0.3 ? 'cammina' : 'fermo') : a, v);
  }
  /** la caduta è una sua mossa: nessuno deve rovesciarlo da fuori */ readonly sa = (clip: string) => clip === 'caduto';
  /** con l'arco e coi pugnali le abilità hanno pose loro */ mossa(id: string, durata: number) { this.p.mossa(this.p.sa?.(id) ? id : nomeMossa(id), durata); }
  colpito(forte = false, _cade?: boolean, pesante = false) { this.forte = forte; this.pesante = pesante; if (!this.p.colpitoDa) this.p.mossa('colpito', 0.35); }
  /** da che parte arriva il colpo: chi attacca sta dalla parte opposta alla spinta */
  frusta(dir: number) { const q = this.p.radice.position; this.p.colpitoDa?.({ x: q.x - Math.sin(dir), z: q.z - Math.cos(dir) }, this.forte, this.pesante); }
  /** con chi si batte: come il nostro eroe, tiene la testa su di lui. Lo si sa solo dai colpi, quindi vale per qualche secondo dopo l'ultimo */ fissa(chi: Parameters<NonNullable<Corpo['fissa']>>[0]) { this.contro = chi; this.fresco = 3.5; } private contro: Parameters<NonNullable<Corpo['fissa']>>[0] | null = null; private fresco = 0; private punto = { x: 0, y: 0, z: 0 };
  aggiorna(dt: number, distanza: number) {
    const c = this.contro; if (c) { const q = this.p.radice.position; this.fresco -= dt; if (this.fresco <= 0 || Math.hypot(c.x - q.x, c.z - q.z) > 14) { this.contro = null; this.p.sguardo = null; } else { this.punto.x = c.x; this.punto.y = c.y + (c.corpo?.altezza ?? 1.6) * 0.7; this.punto.z = c.z; this.p.sguardo = this.punto; } }
    this.p.aggiorna(dt, distanza);
  }
  libera() { if (this.bagliore) this.officina?.togli(this.bagliore); this.p.libera?.(); }
}

// ------------------------------------------------------------------ la folla (docs/36)
/** I campi del corpo vero che servono per riprendere una posa. Sono privati in personaggi/index.ts: se cambiano nome lo dice la prova in altri.test.ts. */
export interface DentroCorpo { corso: (Corso & { k: number; libera: number }) | null; fase: number; t: number; guardia: number; velMorbida: number; muove: number; corsa: number; corsaSu: number; pesi: Record<'fermo' | 'guardia' | 'cammina' | 'corre', number>; taglio: number; accumulo: number; inerzia: { pronta: boolean }; livelli: { visible: boolean; castShadow: boolean }[][]; ombra: Object3D[]; massa: { pronta: boolean } }
/** ossa e mosse della sciabola, prese da un corpo già fatto */ export const manichino = (p: Personaggio) => p.manichino();
const dentro = (a: AltroGiocatore) => a.corpo as unknown as DentroCorpo;

/** Quello che il regista vede di un altro giocatore: dietro c'è un corpo vero o una figura della folla, e si passa dall'uno all'altra senza che si noti. */
export class Presenza implements Corpo {
  readonly radice = new Group(); readonly altezza = 1.85; readonly figura: Figura; vero: AltroGiocatore | null = null; /** il corpo vero resta ancora un attimo sotto la figura che compare */ cede = 0; /** il corpo vero aspetta sotto la figura finché non è vestito e i suoi materiali non sono pronti: secondi passati, -1 se si vede già */ attesa = -1; peso = 0; private ostile = false; private forte = false; private nomi = 0; /** quando arrivano le figure si sa finalmente quali ci sono */ rivedi() { if (this.nomi !== this.c.folla.nomi.length) { this.vesti(); this.c.folla.mosse?.chiedi(this.figura.corredo); } }
  constructor(private c: Comparse, public chi: SchedaEntita) { this.figura = new Figura(() => c.folla.mosse); this.vesti(); c.entra(this); }
  private vesti() { this.figura.vesti(this.chi, this.c.folla.nomi); this.nomi = this.c.folla.nomi.length; }
  aspetto(a: SchedaEntita['aspetto']) { this.chi = { ...this.chi, aspetto: a }; this.vesti(); this.vero?.aspetto(a); }
  nemico(si: boolean) { this.ostile = si; this.figura.nemico = si ? 1 : 0; this.vero?.nemico(si); }
  stato(a: Azione, v: number) { this.figura.stato(a, v); this.vero?.stato(a, v); }
  readonly sa = (clip: string) => clip === 'caduto';
  mossa(id: string, durata: number) { this.figura.mossa(this.figura.sa(id) ? id : nomeMossa(id), durata); this.vero?.mossa(id, durata); }
  colpito(forte = false, cade?: boolean, pesante = false) { this.forte = forte; if (this.vero) this.vero.colpito(forte, cade, pesante); else this.figura.colpito(forte); }
  frusta(dir: number) { if (this.vero) this.vero.frusta(dir); }
  fissa(chi: Parameters<NonNullable<Corpo['fissa']>>[0]) { this.vero?.fissa(chi); }
  get taglia() { return !!this.vero?.taglia; } lama(punta: Vector3, base: Vector3) { return !!this.vero && !this.cede && this.vero.lama(punta, base); }
  /** la scia di chi ha due lame: il regista la legge da qui */ get p() { return this.vero?.corpo; }
  /** la radice è già al suo posto: la seguono figura e corpo */
  aggiorna(dt: number, distanza: number) {
    const f = this.figura, r = this.radice; r.updateMatrix(); f.matrice.copy(r.matrix); f.distanza = distanza; f.aggiorna(dt); this.c.vista(this);
    if (this.vero) { const q = this.vero.radice; q.position.copy(r.position); q.quaternion.copy(r.quaternion); q.scale.copy(r.scale); this.vero.aggiorna(dt, distanza); f.fase = dentro(this.vero).fase; /* stesso passo mentre si danno il cambio */ }
  }
  private lavoro: { fa: Lavoro; dati?: DatiLavoro } | null = null; /** da quando fa una cosa che solo il corpo vero sa fare: in sella, seduto, al lavoro */ daQuando = -1;
  /** ha avuto in mano attrezzi o una sella: non torna nella riserva */ usato = false; get speciale() { return !!this.chi.sella || !!this.chi.seduto || !!this.lavoro; }
  private segna(era: boolean) { if (this.speciale !== era) { this.daQuando = this.speciale ? 0 : -1; this.c.presto(); } }
  scheda(s: SchedaEntita) { const era = this.speciale; this.chi = s; this.vero?.scheda(s); if (this.vero && this.speciale) this.usato = true; this.segna(era); }
  lavora(fa: Lavoro | null, dati?: DatiLavoro) { const era = this.speciale; this.lavoro = fa ? { fa, dati } : null; this.vero?.lavora(fa, dati); if (this.vero && fa) this.usato = true; this.segna(era); }
  canta(id: string, acceso: boolean, con?: { x: number; z: number }) { this.vero?.canta(id, acceso, con); }
  steso() { return this.vero?.steso() ?? null; }
  /** la cima della testa di quello che si vede, corpo o figura; per chi è a terra il punto sopra il petto. Segue piano, così un nome non balla a ogni colpo */
  cima(steso: boolean, v: Vector3): boolean {
    const osso = steso ? 'spine_03' : 'head', r = this.radice.position, vera = !!this.vero && !this.cede && this.attesa < 0; if (vera ? !this.vero!.osso(osso, v) : !this.c.folla.mosse?.osso(osso, this.figura, v)) return false; if (!vera) v.applyMatrix4(this.figura.matrice);
    v.sub(r); v.y += steso ? 0.35 : 0.24; const ora = performance.now(), k = ora - this.cimaOra > 400 ? 1 : 1 - Math.exp((this.cimaOra - ora) / 90); this.cimaOra = ora; v.copy(this.cimaPrima.lerp(v, k)).add(r); return Number.isFinite(v.x + v.y + v.z);
  }
  private cimaOra = -1e9; private cimaPrima = new Vector3();
  gesto(id: string, con?: { x: number; z: number }) { if (this.vero) this.vero.gesto(id, con); else if (id === 'saluto') this.figura.mossa(id, 0); }
  /** passa a un corpo vero: stessa mossa, stesso istante */
  incarna(a: AltroGiocatore) {
    a.passa(this.chi.regno ?? 'solenne'); a.aspetto(this.chi.aspetto); a.copri(!!this.chi.coperto); a.nemico(this.ostile); this.vero = a; const f = this.figura, d = dentro(a), v = f.base === 'corre' ? 1 : 0, va = f.base === 'corre' || f.base === 'cammina' ? 1 : 0; a.stato(f.azione, f.vel); d.corso = null; const q = a.radice; q.position.copy(this.radice.position); q.quaternion.copy(this.radice.quaternion); q.scale.copy(this.radice.scale);
    if (f.corso) { a.corpo.mossa(f.corso.nome, f.corso.durata); const c = dentro(a).corso; if (c) c.t = f.corso.t; } d.fase = f.fase; d.t = f.t; d.guardia = f.guardia; d.velMorbida = v ? 5.6 : va ? 1.5 : 0; d.muove = va; d.corsa = d.corsaSu = v; d.pesi = { fermo: f.base === 'fermo' ? 1 : 0, guardia: f.base === 'guardia' ? 1 : 0, cammina: f.base === 'cammina' ? 1 : 0, corre: v }; d.taglio = 0; d.accumulo = 0; d.inerzia.pronta = false; d.massa.pronta = false; q.visible = true; posaNuova(q); a.corpo.aggiorna(0, Math.min(f.distanza, 14.9)); /* si mette in posa subito, senza far passare tempo */ f.meta = 0; this.cede = 0; if (this.speciale) { a.scheda(this.chi); if (this.lavoro) a.lavora(this.lavoro.fa, this.lavoro.dati); this.usato = true; }
  }
  /** torna figura: quella prende la posa del corpo, che resta sotto finché i puntini non si sono chiusi */
  svanisce() { if (!this.vero || this.cede) return; const d = dentro(this.vero), f = this.figura, c = d.corso; f.corso = c && !/^(arresto|ferma)_/.test(c.nome) ? { nome: c.nome.replace(/^(attacco\d)[cfv]$/, '$1'), t: c.t, durata: c.durata, scala: c.scala, fine: c.fine, soloSopra: c.soloSopra } : null; f.fase = d.fase; f.t = d.t; f.guardia = d.guardia; f.meta = 1; this.cede = 1e-6; }
  libera() { this.c.esce(this); }
}

/** triangoli di un corpo snello con la sua arma, finché non lo si conta davvero */ const CORPO = 6500;
/** Decide chi ha un corpo vero e quanto è ricca la figura degli altri. Ogni quarto di secondo rifà i conti; per fotogramma cambia al massimo uno. */
export class Comparse {
  private tutti = new Set<Presenza>(); private riserva: { a: AltroGiocatore; chi: string }[] = []; private chi = new WeakMap<AltroGiocatore, string>(); private fatti = 0; private prossima = 0; private ora = 0; private visti = new Set<Presenza>(); private tronco = new Frustum(); private pv = new Matrix4(); private palla = new Sphere(new Vector3(), 1.3); private limiti; private voluti = new Set<Presenza>(); private seguenti: Presenza[] = []; private pesi = new WeakMap<AltroGiocatore, number[]>();
  constructor(readonly folla: Folla, private o: { scena: Object3D; camera: PerspectiveCamera; /** un corpo vero per questa persona, o null se il suo modello deve ancora arrivare */ crea: (s: SchedaEntita) => AltroGiocatore | null; /** più è alto, più conta: bersaglio, chi mi colpisce, compagni */ conta: (id: number) => number; /** il proprio corpo: in mezzo alla folla anche la sua ombra è leggera */ eroe?: () => Personaggio; /** prepara programmi e immagini senza fermare il gioco */ prepara?: (o: Object3D) => Promise<unknown>; /** numero e triangoli dell'ultimo fotogramma: se la scena attorno è già pesante la folla si stringe */ disegnati?: () => [quadro: number, triangoli: number] }) { this.limiti = FOLLA[folla.qualita]; o.scena.add(folla.radice); }
  entra(p: Presenza) { this.tutti.add(p); this.folla.entra(p.figura); this.prossima = 0; }
  esce(p: Presenza) { this.tutti.delete(p); this.visti.delete(p); this.voluti.delete(p); if (p.vero) { const f = p.figura; p.svanisce(); if (f.velo < 0.5) f.velo = 1; this.rende(p); } p.radice.removeFromParent(); this.folla.esce(p.figura); this.prossima = 0; }
  /** qualcosa è cambiato: i conti si rifanno subito */ presto() { this.prossima = 0; }
  vista(p: Presenza) { this.visti.add(p); }
  private rende(p: Presenza) { const a = p.vero; if (!a) return; p.vero = null; p.cede = 0; p.attesa = -1; a.radice.visible = false; if (p.usato) { p.usato = false; a.libera(); a.radice.removeFromParent(); this.fatti--; return; } a.daCapo?.(); a.aspetto(undefined); a.copri(false); a.taglia = false; this.riserva.push({ a, chi: this.chi.get(a)! }); }
  /** Un corpo dalla riserva, della stessa classe; se non c'è se ne fa uno, mai più di quanti ne servono: al posto di uno di un'altra classe che non usa nessuno. */
  private prende(s: SchedaEntita) {
    const chi = `${s.modello}|${s.corpo ?? 'm'}|${Object.values(fattezzeBuone(s.fattezze))}`, i = this.riserva.findIndex((q) => q.chi === chi); if (i >= 0) return this.riserva.splice(i, 1)[0].a;
    if (this.fatti >= this.tanti && !this.riserva.length) return null; const n = this.o.crea(s); if (!n) return null; const via = this.fatti >= this.tanti ? this.riserva.shift() : undefined; if (via) via.a.libera(); else this.fatti++;
    this.chi.set(n, chi); n.radice.visible = false; n.radice.name = 'folla_vero'; this.o.scena.add(n.radice); return n;
  }
  private get tanti() { return Math.max(this.limiti.pochi, this.limiti.veri + 1 + this.limiti.speciali); }
  get veri() { let n = 0; for (const p of this.tutti) if (p.vero) n++; return n; }

  aggiorna(dt: number, t: number) {
    if (this.tutti.size > this.limiti.pochi || this.tutti.size > 0 && t > 5) void this.serve?.();
    for (const p of this.tutti) p.rivedi(); for (const p of this.tutti) p.figura.vista = this.visti.has(p) && p.radice.visible; this.visti.clear();
    if (t >= this.prossima || t < this.prossima - 1) { this.prossima = t + 0.25; this.ora = t; this.scegli(); }
    for (const p of this.tutti) if (p.cede && p.figura.velo >= 1) this.rende(p); else if (p.vero) { if (p.attesa >= 0) this.svela(p, dt); p.vero.radice.visible = p.radice.visible && p.attesa < 0; }
    // un cambio solo ogni pochi fotogrammi
    const p = t < this.cambio && t > this.cambio - 1 ? undefined : this.seguenti.shift(); if (p) this.cambio = t + 0.09; if (p && this.tutti.has(p)) { if (this.voluti.has(p)) { if (p.vero && p.cede) { p.cede = 0; p.figura.meta = p.attesa < 0 ? 0 : 1; } else if (!p.vero) { const a = this.prende(p.chi); if (a) { p.incarna(a); this.misura(p, this.o.conta(p.chi.id)); this.nostri += CORPO; if (this.o.prepara) { p.attesa = 0; p.figura.meta = 1; this.svela(p, 0); a.radice.visible = p.radice.visible && p.attesa < 0; } } } } else if (this.folla.sa(p.figura)) p.svanisce(); }
    this.folla.aggiorna(dt, t);
  }
  private preparati = new WeakSet<Material>(); private inArrivo = new WeakMap<Presenza, Promise<unknown>>();
  /** Il corpo prende il posto della figura solo quando ha addosso la sua armatura e la sua arma e la scheda video conosce i suoi materiali: niente scatto, e nessuno che si riveste davanti agli occhi. */
  private svela(p: Presenza, dt: number) {
    const c = p.vero!.corpo, serie = serieDi(p.chi.aspetto?.armatura); p.attesa += dt; const k = c['corredo']; /* la stessa chiave di personaggi/index.ts: con le armi per serie è "sciabola/spada_1", non più solo "sciabola". Confrontando il solo nome ogni corpo aspettava i sei secondi di riserva */ let vestito = (k.aspetto ? `${k.nome}/${k.aspetto}` : k.nome) === c['voluto']; const maglie: Mesh[] = [], nuove: Mesh[] = [];
    for (const figlio of p.vero!.radice.children) figlio.traverseVisible((o) => { const m = o as Mesh; if (!m.isMesh) return; maglie.push(m); if (!this.preparati.has(m.material as Material)) nuove.push(m); }); if (serie !== null && haPesante(c['modello'].id) && c['armadio']?.vestita !== serie) vestito = false;
    const basta = p.attesa > (this.folla.sa(p.figura) ? 6 : 1.5); if (!basta && (!vestito || this.inArrivo.has(p))) return;
    if (!basta && nuove.length) { const w = Promise.all(nuove.map((m) => this.o.prepara!(m))).then(() => { for (const m of nuove) this.preparati.add(m.material as Material); }, () => { p.attesa = 99; }).finally(() => this.inArrivo.delete(p)); this.inArrivo.set(p, w); return; }
    p.attesa = -1; posaNuova(p.vero!.radice); if (!p.cede) p.figura.meta = 0;
  }
  private cambio = 0; /** le figure si scaricano la prima volta che c'è qualcuno attorno */ serve?: () => void;
  private scegli() {
    const l = this.limiti, cam = this.o.camera; this.tronco.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const pochi = this.tutti.size <= l.pochi;
    const fila = [...this.tutti].filter((p) => p.radice.visible || (!!p.vero && p.figura.distanza < 40)).map((p) => { const conta = this.o.conta(p.chi.id), d = p.figura.distanza; p.figura.tieni = conta >= 2; p.peso = conta * 1000 - d - (this.tronco.intersectsSphere(this.radiceDi(p)) ? 0 : 7) + (this.voluti.has(p) ? 2.5 : 0); return { p, d, conta }; }).sort((a, b) => b.p.peso - a.p.peso);
    // In sella, seduto, al lavoro: solo il corpo vero lo mostra. Chi ce l'ha lo tiene finché dura; chi non ce l'ha lo prende solo appena comincia o se nessuno lo guarda: mai un cavallo che appare o sparisce davanti agli occhi
    const ora = this.ora, folla = !pochi && this.folla.pronta, [quadro, tutto] = this.o.disegnati?.() ?? [0, 0]; if (quadro !== this.quadro) { this.quadro = quadro; const n = Math.max(0, tutto - this.nostri); this.altro += (n - this.altro) * (n > this.altro ? 1 : 0.4); } // sale subito, scende piano: niente altalena
    // due conti separati: le figure, e i corpi veri dei più vicini, che diminuiscono da soli quando il quadro è già pesante
    const perCorpi = folla ? Math.max(0, Math.min(l.corpi, l.tetto - this.altro - l.minimo)) : 1e9; let spesa = 0;
    this.voluti.clear(); let n = 0, s = 0; for (const { p } of fila) if (p.daQuando === 0) p.daQuando = ora;
    if (folla) for (const giro of [0, 1]) for (const { p, conta } of fila) if (p.speciale && !this.voluti.has(p) && conta < 3) { const tiene = !!p.vero && !p.cede; if (giro ? s < l.speciali && (ora - p.daQuando < 1.2 || !this.tronco.intersectsSphere(this.radiceDi(p))) : tiene) { this.voluti.add(p); s++; spesa += this.pesoDi(p, pochi); /* anche chi è in sella o seduto sta nel conto: prima la piazza sforava di un corpo */ } }
    for (const { p, conta, d } of fila) { if (this.voluti.has(p) || (folla && p.speciale && conta < 3)) continue; const quanti = folla ? l.veri + (conta >= 3 ? 1 : 0) : l.pochi; if (n >= quanti) break; const suo = !!p.vero && !p.cede, pieno = this.pesoDi(p, pochi), costo = pieno * (suo ? 0.85 : 1), addosso = conta < 2 && this.folla.pronta && this.dallaCamera(p) < (suo ? ADDOSSO : ADDOSSO + 0.3);
      if (!addosso && (pochi || conta > 0 || (d < (suo ? VICINI + 1.5 : VICINI) && spesa + costo <= perCorpi && (suo || this.tronco.intersectsSphere(this.radiceDi(p)))))) { this.voluti.add(p); n++; spesa += pieno; /* lo sconto serve solo a non cambiare idea, il conto è quello vero */ } }
    const spazio = folla ? Math.max(l.minimo, Math.min(l.triangoli, l.scena - this.altro - spesa)) : l.triangoli;
    // chi è fuori dal quadro restituisce il corpo subito, tanto nessuno lo vede cambiare: chi arriva davanti non deve aspettare
    if (folla) for (const p of this.tutti) if (p.vero && !this.voluti.has(p) && !this.tronco.intersectsSphere(this.radiceDi(p))) { p.svanisce(); p.figura.velo = 1; this.rende(p); }
    // un cambio per volta, uno che entra e uno che esce, i più vicini per primi. Chi non ha ancora le mosse della sua figura non si mette in fila: davanti a tutti la fermava, e chi era a tre metri restava una sagoma
    const cambia = fila.filter(({ p }) => this.voluti.has(p) !== (!!p.vero && !p.cede)), entrano = cambia.filter(({ p }) => this.voluti.has(p)), escono = cambia.filter(({ p }) => !this.voluti.has(p) && this.folla.sa(p.figura)).reverse(), liberi = this.riserva.length + this.tanti - this.fatti;
    let addosso = 0; if (folla) for (const p of this.tutti) if (p.vero) addosso += this.pesoDi(p, pochi); /* se il quadro è pieno prima si esce e poi si entra: due corpi insieme per lo stesso posto facevano sforare la piazza */
    this.seguenti = []; for (let i = 0, a = liberi > 0 && addosso + CORPO <= perCorpi ? 0 : 1; entrano.length || escono.length; i++, a ^= 1) { const q = (a ? escono.shift() ?? entrano.shift() : entrano.shift() ?? escono.shift())!; this.seguenti.push(q.p); }
    { const e = this.o.eroe?.(); if (e && (this.folla.qualita === 'media' || this.folla.qualita === 'alta')) { const n = this.tutti.size, avanza = l.tetto - this.altro - l.minimo; if (n > l.pochi + 4 && (this.folla.qualita === 'media' || avanza < 2 * CORPO)) e.vicino = 1; else if (pochi || (this.folla.qualita === 'alta' && avanza > 12 * CORPO)) e.vicino = 0; }
      if (e && this.folla.qualita === 'bassa' && this.folla.pronta) this.snellisci(e.radice, !pochi); /* tanta gente: in media, e in alta solo se il quadro è già pieno, anche il proprio corpo usa la copia di mezzo, e con quello che avanza cinque vicini hanno il loro */ if (e?.ossa && this.folla.pronta) this.folla.ombraLeggera(e.radice, e.ossa, pochi ? null : (e['armadio']?.['serie'] != null && PESANTE[e['modello'].id]) || e['modello'].id, e['corredo'].aspetto ?? e['corredo'].nome, e['corredo'].nome); }
    // il bilancio: prima i corpi veri, poi le figure che la camera vede
    let resta = spazio, corpi = 0; for (const { p, conta } of fila) if (p.vero) { this.misura(p, conta); corpi += this.triangoli(p.vero, !pochi); }
    let ombre = pochi ? 0 : l.ombre; const viste: Presenza[] = []; for (const { p } of [...fila].sort((a, b) => a.d - b.d)) { const f = p.figura, e = this.radiceDi(p); f.ombra = (p.vero ? folla && !p.speciale : ombre-- > 0 && f.distanza < 34) && this.folla.pronta; if (this.tronco.intersectsSphere(e)) { if (!p.vero || p.cede) viste.push(p); } else { f.livello = f.distanza < 14 ? 2 : 3; /* girandosi di colpo chi è vicino ha già una forma */ if (!p.vero && l.ombre) resta -= this.folla.costo(f)[f.livello] / 2; /* fuori dal quadro conta solo la sua ombra */ if (f.ombra && !p.vero && f.distanza > 14) f.ombra = false; } }
    ripartisci(viste.map((p) => ({ d: p.figura.distanza, costo: this.folla.costo(p.figura), prima: p.figura.livello })), resta).forEach((v, i) => { viste[i].figura.livello = v; resta -= this.folla.costo(viste[i].figura)[v]; }); this.nostri = corpi + spazio - resta;
  }
  /** quale copia del corpo usare: in mezzo alla folla quella leggera, senza la sua ombra */ private misura(p: Presenza, conta: number) { const pochi = this.tutti.size <= this.limiti.pochi, bassa = this.folla.qualita === 'bassa'; p.vero!.corpo.vicino = pochi ? (bassa ? 1 : 0) : conta >= 3 && !bassa ? 1 : 2; this.leggera(p, !pochi && this.folla.pronta && !p.speciale); }
  /** triangoli nostri nell'ultimo conto, e quelli di tutto il resto */ private nostri = 0; private altro = 0; private quadro = 0; /** metri fra la camera e il punto più vicino di una persona in piedi */ private dallaCamera(p: Presenza) { const c = this.o.camera.position, r = p.radice.position; return Math.hypot(c.x - r.x, c.z - r.z, c.y - Math.max(r.y, Math.min(r.y + 1.8, c.y))); }
  private radiceDi(p: Presenza) { this.palla.center.copy(p.radice.position); this.palla.center.y += 0.95; return this.palla; }
  /** in mezzo alla folla l'ombra di un corpo vero la fa la sua figura, che costa un quarantesimo */
  private leggera(p: Presenza, si: boolean) { p.vero!.radice.traverse((o) => { const m = o as Mesh & { userData: { ombraVera?: boolean } }; if (!m.isMesh) return; m.userData.ombraVera ??= m.castShadow; m.castShadow = si ? false : m.userData.ombraVera; }); this.snellisci(p.vero!.radice, si); }
  /** le stesse maglie con meno triangoli, o di nuovo quelle intere */
  private snellisci(radice: Object3D, si: boolean) { radice.traverse((o) => { const m = o as Mesh & { userData: { intera?: BufferGeometry } }; if (!m.isMesh) return; const intera = m.userData.intera; if (si) { const g = this.folla.snella(m.geometry); if (g !== m.geometry) { m.userData.intera = m.geometry; m.geometry = g; } } else if (intera) { if (m.geometry === this.folla.snella(intera)) m.geometry = intera; m.userData.intera = undefined; } }); }
  /** quello che si disegna davvero, adesso: maglie visibili, più l'ombra */
  private pesoDi(p: Presenza, pochi: boolean) { return p.vero ? this.triangoli(p.vero, !pochi) : CORPO; }
  private triangoli(a: AltroGiocatore, senzaOmbra: boolean) { let n = 0; if (!a.radice.visible) return CORPO; /* aspetta sotto la sua figura: il posto è già suo */ a.radice.traverseVisible((o) => { const m = o as Mesh; if (!m.isMesh) return; const t = (m.geometry.index?.count ?? 0) / 3; if (m.castShadow) n += t; if (!(m.material as Material).colorWrite) return; n += t; }); return n + (senzaOmbra ? 270 : 0); }
}
