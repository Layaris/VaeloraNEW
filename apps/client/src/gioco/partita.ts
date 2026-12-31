// La partita vera: tiene insieme simulazione (Worker, server o a passi per i video), regista, interfaccia e suoni.
// Il proprio personaggio si muove subito qui e manda intenzioni; la simulazione decide danni, bottino e, se serve, corregge.
import * as THREE from 'three';
import type { Comando, Evento, IdEntita, SchedaEntita, StatoGiocatore, Trasporto } from '@vaelora/protocol';
import type { Audio3D, Interfaccia, VistaMondo } from '../contratti.ts';
import type { Regista } from './regista.ts';
import type { Famigli } from './famigli.ts';
import { caricaMappa } from '@vaelora/mappe';

const FERMANO = new Set(['stordimento', 'caduta', 'barcollamento', 'blocco']);
export interface Io { x: number; y: number; z: number; dir: number }
export interface Bersaglio { id: IdEntita; dir: number; distanza: number; raggio: number; /** dal suo centro al muso, verso di noi */ muso: number; /** distanza dal posto vero, non da quello disegnato: con questa si decide il passo avanti, come fa la simulazione */ vera: number }

export class Partita {
  /** arma e armatura del proprio eroe, come le vede il server */ aspettoMio: SchedaEntita['aspetto'];
  io: IdEntita = -1; stato: StatoGiocatore | null = null; morto = false; combattimentoFino = -9; interfaccia: Interfaccia | null = null; audio: Audio3D | null = null; /** le bestiole di chi si vede */ famigli: Famigli | null = null;
  meta: { x: number; z: number } | null = null; private n = 0; private ultimo = { t: -9, dx: 0, dz: 0 }; private detto = { x: 1e9, z: 1e9 }; private t = 0; private lento = new Map<string, number>(); private nuovo = false; private p = new THREE.Vector3(); private mandato: IdEntita | null = null;
  constructor(readonly filo: Trasporto, readonly regista: Regista, private dove: Io, private aiuti: { /** ogni benvenuto dice in che mappa si è, prima di arriva */ mappa?(id: string): void; /** porte, ossari e forziere della Cripta */ cripta?(e: Evento): void; /** le Tre Torri */ guerra?(e: Evento): void; arriva(x: number, z: number, dir: number): void; intervallo(sec: number): void; effetto?(id: string, attivo: boolean): void; /** arma e armatura del proprio eroe, ogni volta che cambiano */ aspetto?(s: SchedaEntita): void; /** sale o scende dalla sella */ monta?(id: 'sale' | 'scende', durata: number): void; /** pesca, scavo, raccolta: null = ha smesso */ lavora?(fa: 'pesca' | 'scava' | 'coglie' | null, dati: { fase?: string; dove?: { x: number; y: number; z: number }; preso?: boolean }): void; gesto?(id: string, con?: { x: number; z: number }): void; cade(): void; siRialza(): void }) { filo.allaRicezione((e) => this.evento(e)); }

  invia(c: Comando) { this.filo.invia(c); }
  /** solo per le prove: un fatto come se arrivasse dalla simulazione */ riceve(e: Evento) { this.evento(e); }
  private evento(e: Evento) {
    if (e.t === 'benvenuto') { this.echi.length = 0; this.eco = -9; this.aiuti.mappa?.(e.mappa); this.meta = null; this.detto = { x: 1e9, z: 1e9 }; this.io = e.io; this.stato = structuredClone(e.stato); this.morto = e.stato.vita <= 0; this.nuovo = true; this.n = 0; this.lento.clear(); this.mandato = null; }
    else if (e.t === 'appare' && e.e.id === this.io) { this.aspettoMio = e.e.aspetto; this.aiuti.aspetto?.(e.e); if (this.nuovo) { this.nuovo = false; this.aiuti.arriva(e.e.x, e.e.z, e.e.dir); } }
    else if (e.t === 'eco') { this.echi.push(Math.max(0, this.t - e.ms / 1000)); if (this.echi.length > 8) this.echi.shift(); this.viaggio = Math.min(0.4, [...this.echi].sort((a, b) => a - b)[Math.min(1, this.echi.length - 1)]!); }
    else if (e.t === 'stato') { if (this.stato) Object.assign(this.stato, e.stato); }
    else if (e.t === 'mossa' && e.chi === this.io) { if (e.mossa.startsWith('base') || e.mossa === 'schegge_luce') { this.aiuti.intervallo(e.durata); if (this.chiesto >= 0) { if (!this.echi.length) this.viaggio = Math.min(this.t - this.chiesto, this.viaggio ? this.viaggio + 0.01 : 1, 0.25); this.chiesto = -1; } } else if (e.mossa === 'sale' || e.mossa === 'scende') this.aiuti.monta?.(e.mossa, e.durata); }
    else if (e.t === 'mestiere' && e.chi === this.io) { const a = e.dove === undefined ? undefined : this.regista.attori.get(e.dove); this.aiuti.lavora?.(e.fa, { fase: e.pesca?.fase, dove: a && { x: a.x, y: a.y, z: a.z }, preso: !!e.fine?.preso }); }
    else if (e.t === 'gesto' && (e.chi === this.io || e.con === this.io)) { const altro = e.chi === this.io ? e.con : e.chi, a = altro === undefined ? undefined : this.regista.attori.get(altro); this.aiuti.gesto?.(e.id, a && { x: a.x, z: a.z }); }
    else if (e.t === 'colpo' && (e.a === this.io || e.da === this.io)) { this.combattimentoFino = this.t + 5; if (e.a === this.io && this.stato) this.stato.vita = e.vita; }
    else if (e.t === 'effetto' && e.su === this.io) { this.aiuti.effetto?.(e.id, e.attivo); if (e.attivo) this.lento.set(e.id, this.t + e.durata); else this.lento.delete(e.id); }
    else if (e.t === 'caduto' && e.chi === this.io) { this.morto = true; this.meta = null; this.aiuti.cade(); }
    else if (e.t === 'rialzato' && e.chi === this.io) { this.morto = false; this.aiuti.arriva(e.x, e.z, this.dove.dir); this.aiuti.siRialza(); }
    if (e.t === 'cripta') this.aiuti.cripta?.(e); else if (e.t === 'guerra' || e.t === 'sala' || e.t === 'compagnia') this.aiuti.guerra?.(e);
    this.regista.evento(e); this.famigli?.evento(e);
    const chi = 'a' in e && typeof e.a === 'number' ? e.a : 'chi' in e && typeof e.chi === 'number' ? e.chi : 'su' in e ? e.su : undefined;
    this.audio?.evento(e, chi === undefined || chi === this.io ? undefined : this.regista.attori.get(chi)); this.interfaccia?.evento(e);
  }

  /** ora della simulazione, per sapere se un'abilità è pronta */ get ora() { return this.regista.ora(this.t); }
  /** 0 = fermo per un controllo, 1 = passo pieno; tiene conto della velocità del personaggio */
  passo(corsa: number) { if (this.morto) return 0; let k = (this.stato?.velocita || corsa) / corsa; for (const [id, fine] of this.lento) { if (fine < this.t) this.lento.delete(id); else if (FERMANO.has(id)) return 0; else if (id === 'rallentamento') k *= 0.65; } return k; }
  get puoAgire() { if (this.morto || !this.stato) return false; for (const [id, fine] of this.lento) if (fine > this.t && id !== 'blocco' && FERMANO.has(id)) return false; return true; }
  pronta(id: string) { const a = this.stato?.abilita.find((x) => x.id === id); return !!a && a.livello > 0 && a.prontaA <= this.ora + 0.25 && a.mana <= this.stato!.mana; }

  /** fermo: chi gioca non sta andando da nessuna parte, quindi ci si gira anche verso chi sta alle spalle */ mira(raggio: number, dir: number, fermo = false): Bersaglio | null {
    const r = this.regista, da = this.dove, lontano = (q: { x: number; z: number }) => Math.hypot(q.x - da.x, q.z - da.z); let b = r.bersaglio !== null ? r.attori.get(r.bersaglio) : undefined; if (b && (b.azione === 'morto' || !r.nemico(b) || lontano(b) > raggio + 3)) b = undefined;
    const a = b && lontano(b) <= raggio ? b : r.mira(da.x, da.z, dir, raggio, undefined, fermo ? Math.min(raggio, 3.2) : undefined) ?? b; // il bersaglio scelto, se ci si arriva; altrimenti chi è a tiro: mai un colpo al vuoto con un nemico accanto
    if (!a) return null; if (r.bersaglio !== a.scheda.id) this.scegli(a.scheda.id);
    return { id: a.scheda.id, dir: Math.atan2(a.x - this.dove.x, a.z - this.dove.z), distanza: Math.hypot(a.x - this.dove.x, a.z - this.dove.z), raggio: a.scheda.tipo === 'pietra' ? 1.6 : 0.5, muso: this.regista.muso(a.scheda.id, this.dove.x, this.dove.z), vera: this.regista.lontano(a.scheda.id, this.dove.x, this.dove.z, this.viaggio) };
  }
  scegli(id: IdEntita | null) { this.regista.bersaglio = id; if (id !== this.mandato) { this.mandato = id; this.invia({ t: 'bersaglio', id }); } }
  /** Tab: il prossimo nemico, dal più vicino */
  /** in combattimento: chi stiamo affrontando, se è vicino */
  get affronto() { const b = this.t < this.combattimentoFino && this.regista.bersaglio !== null ? this.regista.attori.get(this.regista.bersaglio) : undefined; return b && b.azione !== 'morto' && Math.hypot(b.x - this.dove.x, b.z - this.dove.z) < 8 ? b : null; }
  prossimo() { const v = [...this.regista.attori.values()].filter((a) => this.regista.nemico(a) && a.azione !== 'morto').map((a) => ({ id: a.scheda.id, d: Math.hypot(a.x - this.dove.x, a.z - this.dove.z) })).filter((a) => a.d < 30).sort((a, b) => a.d - b.d); if (v.length) this.scegli(v[(v.findIndex((a) => a.id === this.regista.bersaglio) + 1) % v.length].id); }
  /** quando è partito l'ultimo colpo e quanto ci mette la risposta: la distanza tra qui e il server, in secondi */ private chiesto = -1; viaggio = 0; /** andata e ritorno misurati davvero, con l'eco del server: gli ultimi otto, vale il secondo più svelto (il primo può essere falso: un fotogramma inceppato fa sembrare l'eco immediata, eco.test.ts). Prima si guardava solo quanto tardava la risposta a un colpo, che comprende l'attesa del colpo prima: 0,25 s invece di 0,14 */ private echi: number[] = []; private eco = -9;
  attacca(dir: number, b: Bersaglio | null) { if (this.chiesto < 0) this.chiesto = this.t; this.invia({ t: 'attacca', n: ++this.n, dir, ...(b && { bersaglio: b.id }) }); }
  abilita(id: string, dir: number, b: Bersaglio | null, carico?: boolean) { const a = b && this.regista.attori.get(b.id); this.invia({ t: 'abilita', n: ++this.n, id, dir, ...(b && a && { bersaglio: b.id, punto: { x: a.x, z: a.z } }), ...(carico && { carico }) } as Comando); }
  schiva(dir: number) { this.invia({ t: 'schiva', n: ++this.n, dir }); }
  private vicino(tipo: 'png' | 'bottino', raggio: number) { let m: IdEntita | null = null, d0 = raggio; for (const [id, a] of this.regista.attori) { if (a.scheda.tipo !== tipo) continue; const d = Math.hypot(a.x - this.dove.x, a.z - this.dove.z); if (d < d0) { d0 = d; m = id; } } return m; }
  raccogli() { const id = this.vicino('bottino', 6); if (id !== null) this.invia({ t: 'raccogli', id }); }
  interagisci() { const id = this.vicino('png', 5); if (id !== null) this.invia({ t: 'interagisci', id }); return id; }

  /** a ogni fotogramma: intenzioni di movimento (al massimo 10 al secondo e solo se cambiano), poi regista, interfaccia e suoni */
  aggiorna(dt: number, t: number, camera: THREE.PerspectiveCamera, muove: { dx: number; dz: number; salta: boolean; inScatto: boolean; /** comincia uno scatto: la simulazione deve sapere subito che non si cammina, o cammina da sola */ fermati?: boolean }, giro: number, luogo: { nome: string; suono: string }) {
    this.t = t; const u = this.ultimo, fermo = !muove.dx && !muove.dz, cambia = Math.hypot(muove.dx - u.dx, muove.dz - u.dz) > 0.035;
    if (this.stato && !this.morto && muove.fermati && fermo && (u.dx || u.dz)) { this.ultimo = { t, dx: 0, dz: 0 }; this.invia({ t: 'muovi', n: ++this.n, dx: 0, dz: 0, x: this.dove.x, z: this.dove.z }); }
    else if (this.stato && !this.morto && !muove.inScatto && (muove.salta || (t - u.t >= 0.1 && (cambia || (!fermo && t - u.t >= 0.4))))) { this.ultimo = { t, dx: muove.dx, dz: muove.dz }; this.invia({ t: 'muovi', n: ++this.n, dx: muove.dx, dz: muove.dz, x: this.dove.x, z: this.dove.z, ...(muove.salta && { salto: true }) }); }
    // passi avanti dei colpi: la simulazione li viene a sapere anche se i tasti di movimento sono fermi, così non corregge mai di colpo
    else if (this.stato && !this.morto && fermo && !muove.inScatto && t - u.t >= 0.25 && Math.hypot(this.dove.x - this.detto.x, this.dove.z - this.detto.z) > 0.12) { u.t = t; this.detto.x = this.dove.x; this.detto.z = this.dove.z; this.invia({ t: 'muovi', n: ++this.n, dx: 0, dz: 0, x: this.dove.x, z: this.dove.z }); }
    if (t < this.combattimentoFino && t - this.eco > 10) this.echi.length = 0; // si torna a combattere: intanto la rete può essere cambiata, gli echi di prima non dicono più niente
    if (this.stato && t - this.eco >= (this.echi.length < 4 ? 0.3 : 2) && (this.echi.length < 4 || t < this.combattimentoFino)) { this.eco = t; this.invia({ t: 'eco', ms: Math.round(t * 1000) }); } // solo appena entrati e mentre si combatte: chi sta fermo non sveglia il server
    this.regista.aggiorna(dt, t, camera.position); this.famigli?.aggiorna(dt, t, camera.position); this.audio?.ambiente(luogo.suono); this.audio?.aggiorna(dt, { x: this.dove.x, y: this.dove.y + 1.6, z: this.dove.z, dir: giro }, t < this.combattimentoFino);
    this.camera = camera; if (!this.interfaccia) return; const v = this.vista; v.io.x = this.dove.x; v.io.z = this.dove.z; v.io.dir = this.dove.dir; v.io.dirCamera = giro; v.bersaglio = this.regista.bersaglio; v.luogo = luogo.nome; v.lotta = t < this.combattimentoFino;
    this.interfaccia.aggiorna(dt, v);
  }
  private camera: THREE.PerspectiveCamera | null = null;
  private proietta(x: number, y: number, z: number) { const c = this.camera, p = this.p.set(x, y, z); if (!c) return null; const d = p.distanceTo(c.position); p.project(c); return p.z > 1 || Math.abs(p.x) > 1.1 || Math.abs(p.y) > 1.1 ? null : { x: (1 + p.x) * innerWidth / 2, y: (1 - p.y) * innerHeight / 2, distanza: d }; }
  private capo = new THREE.Vector3(); /** la cima della mia testa, dal corpo disegnato: in un affondo sta mezzo metro più avanti e più in basso di dove dice la mappa */ capoMio: ((v: THREE.Vector3) => boolean) | null = null; private capoPrima = new THREE.Vector3(); private capoOra = -1e9;
  /** segue piano, così il mio nome non balla a ogni colpo */ private miaCima() {
    const v = this.capo; if (!this.capoMio?.(v)) return null; v.set(v.x - this.dove.x, v.y + 0.24 - this.dove.y, v.z - this.dove.z); const ora = this.t, k = Math.abs(ora - this.capoOra) > 0.4 ? 1 : 1 - Math.exp((this.capoOra - ora) / 0.14); this.capoOra = ora; v.copy(this.capoPrima.lerp(v, k)); return this.proietta(v.x + this.dove.x, v.y + this.dove.y, v.z + this.dove.z); }
  /** la gente del Borgo qui attorno: posizione della testa nel mondo; la scrive main.ts */ gente: (() => { notte: number; pioggia: number; persone: { id: string; testa: THREE.Vector3; lontano: number }[] } | null) | null = null;
  private vista: VistaMondo = { corpiVeri: true, gente: () => { const g = this.gente?.(); if (!g) return null; const persone: { id: string; x: number; y: number; lontano: number }[] = []; for (const p of g.persone) { const q = this.proietta(p.testa.x, p.testa.y, p.testa.z); if (q) persone.push({ id: p.id, x: q.x, y: q.y, lontano: p.lontano }); } return { notte: g.notte, pioggia: g.pioggia, persone }; }, famiglio: () => { const c = this.famigli?.suo, r = c?.radice.position, q = c && this.proietta(r!.x, r!.y + c.cima + 0.16, r!.z); return q ? { ...q, gesto: this.famigli!.gesto() } : null; }, cima: (id, steso) => { if (id === this.io) return steso ? null : this.miaCima(); const c = this.regista.attori.get(id)?.corpo as { radice: THREE.Object3D; cima?(s: boolean, v: THREE.Vector3): boolean } | undefined; return c?.cima && c.radice.visible && c.cima(steso, this.capo) ? this.proietta(this.capo.x, this.capo.y, this.capo.z) : null; }, sulloSchermo: (id, alza) => { if (id === this.io) return this.proietta(this.dove.x, this.dove.y + alza, this.dove.z); const a = this.regista.attori.get(id); return a && a.corpo?.radice.visible !== false ? this.proietta(a.corpo ? a.fx : a.x, a.y + (a.scheda.tipo === 'mostro' && a.corpo ? a.corpo.altezza + 0.3 + Math.min(0, alza - 2) * 0.5 /* per chi è più alto di due metri la testa la dice già il corpo */ : alza), a.corpo ? a.fz : a.z) : null; }, io: { x: 0, z: 0, dir: 0, dirCamera: 0 }, bersaglio: null, luogo: '', canale: 'CH1' };
}

/** Simulazione nello stesso filo, mandata avanti a mano: serve ai video, dove il tempo va a passi fissi. */
export function creaTrasportoAPassi(mod: { creaSimulazione(o: { mappa: unknown; seme: number; inizio?: number }): any }, mappa: unknown, seme: number, prepara?: (sim: any, io: IdEntita) => void, /** chiamata a ogni zona accesa: torna che cosa fare prima di ogni passo */ prova?: (sim: any, io: IdEntita) => (() => void) | null): Trasporto & { avanza(dt: number): void; sim: any } {
  let sim: any, verso: string | null = null, chi: Comando | null = null; const accendi = (m: unknown, inizio: number) => { sim = mod.creaSimulazione({ mappa: m, seme, inizio }); sim.mondo.quando('passa', (f: { chi: { id: IdEntita }; verso: string }) => { if (f.chi.id === io) verso = f.verso; }); }; accendi(mappa, 1.8e9); const ascolti: ((e: Evento) => void)[] = []; let io: IdEntita | null = null, resto = 0, pensa: (() => void) | null = null;
  const consegna = () => { if (io !== null) for (let e of sim.ritira(io) as Evento[]) { if (e.t === 'appare' && e.e.id === io) e = { ...e, e: { ...e.e, livello: sim.mondo.giocatori.get(io).g.stato.livello } }; /* il livello di prova, anche sulla targa */ for (const f of ascolti) f(e); } };
  return {
    get sim() { return sim; }, invia(c) { if (c.t === 'entra') { chi = c; io = sim.entra(c) as IdEntita; prepara?.(sim, io); pensa = prova?.(sim, io) ?? null; sim.rientra(io); consegna(); } else if (io !== null) sim.comando(io, c); },
    allaRicezione(f) { ascolti.push(f); }, chiudi() {}, avanza(dt) { for (resto += dt; resto >= 0.05; resto -= 0.05) { pensa?.(); sim.passo(); consegna(); if (verso && io !== null) { const dove = verso.split('/')[0]!, adesso = sim.mondo.adesso(), s = sim.esci(io); verso = null; accendi(caricaMappa(dove), adesso); io = sim.entra(chi, s) as IdEntita; pensa = prova?.(sim, io) ?? null; consegna(); } } },
  };
}
