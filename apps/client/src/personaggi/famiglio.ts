// I famigli: un modello per specie e stadio, con le dodici animazioni già dentro. Qui si suonano le mosse, si cambia il dettaglio con la distanza e si segue il padrone.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import type { Azione } from '@vaelora/protocol';
import type { Corpo } from '../gioco/creatura.ts';
import { caricaModello } from '../grafica/carica.ts';
import { type Cibo, CiboATerra } from './cibo-famiglio.ts';
import { LUCI, vestiLuce } from './luce-famiglio.ts';
import { Terra } from './terra-famiglio.ts';

/** Fin dove arriva ogni livello di dettaglio, in metri dalla camera. */
const LIVELLI = [6, 15], CICLI = new Set(['fermo', 'cammina', 'corre', 'vola', 'mangia', 'dorme', 'paura']), limita = THREE.MathUtils.clamp;
/** Quanto sono più grandi dei file: così si leggono dalla visuale di gioco. */
const TAGLIA = 1.3, SFUMA = 0.18, SONNO = 45, LONTANO = 14, TROPPO_VELOCE = 7.2; const META = { x: 0, z: 0 };
interface Dati { velocita?: Record<string, number>; alto?: number; lungo?: number; /** metri davanti a sé dove sta il muso quando si china a mangiare (art/sorgenti/animali/gesti.py) */ cibo?: number }
/** verso un punto, da un altro */ const verso = (da: { x: number; z: number }, a: { x: number; z: number }) => Math.atan2(a.x - da.x, a.z - da.z);
/** su uno schermo stretto: quanto sta di fianco al padrone e quanto più in là, in metri, visto dalla camera */ const FIANCO = 0.78, OLTRE = 0.42;

export class Famiglio implements Corpo {
  readonly radice = new THREE.Group(); readonly altezza: number; readonly lungo: number; /** quota del terreno: chi lo mette in scena la dà, così resta coi piedi a terra */ suolo?: (x: number, z: number) => number; /** lo spinge fuori da sassi, tronchi e muri, come fa l'eroe: senza, li attraversava */ fuori?: (p: { x: number; z: number }, raggio: number) => void; private bloccato = 0; private urta = false;
  /** Dal momento in cui è nascosto (padrone troppo veloce o lontano) non si disegna. */ nascosto = false;
  private mix: THREE.AnimationMixer; private clip = new Map<string, THREE.AnimationAction>(); private ora: THREE.AnimationAction | null = null; private nome = ''; private una = ''; private resta = 0; private livello = 0; private resto = 0; private ferma = 0; private prossima = 5; private velVista = 0;
  private maglie: THREE.SkinnedMesh[] = []; private dati: Dati = {}; private veloce: string; private poi: (() => void) | null = null; private meta: { x: number; z: number; fa: string; durata: number; guarda?: { x: number; z: number } } | null = null; private lato = 1; private spavento = false; private gira = 0; private casa = Math.random() * 0.6 - 0.3; private piatto: { c: CiboATerra; da: number; dura: number } | null = null; private guarda: number | null = null; private terra: Terra; private nodi = new Map<string, THREE.Object3D>();
  /** da dove lo si guarda: serve a mettersi di profilo quando mangia o si fa accarezzare */ occhio: { x: number; z: number } | null = null; /** schermo stretto (telefono dritto): sta vicino al padrone, dentro la visuale */ stretto = false;
  constructor(modello: THREE.Object3D, moti: THREE.AnimationClip[], readonly specie: string, readonly stadio: number) {
    const c = clone(modello); c.scale.multiplyScalar(TAGLIA); this.radice.name = 'famiglio'; this.radice.add(c); c.traverse((n) => { if (n.userData.velocita) this.dati = n.userData as Dati; this.nodi.set(n.name, n); const m = n as THREE.SkinnedMesh; if (m.isSkinnedMesh) this.maglie.push(m); });
    this.altezza = (this.dati.alto ?? 0.4) * TAGLIA; this.lungo = (this.dati.lungo ?? 0.25) * TAGLIA; this.mix = new THREE.AnimationMixer(c); this.veloce = moti.some((m) => m.name === 'vola') ? 'vola' : 'corre';
    for (const m of moti) { const a = this.mix.clipAction(m); if (!CICLI.has(m.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } this.clip.set(m.name, a); }
    for (const m of this.maglie) {
      vestiLuce(m, specie); const g = m.geometry, liv = (g.userData.livelli ?? m.userData.livelli) as [number, number][] | undefined; m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, this.altezza * 0.7, 0), this.altezza * 2.2 + 0.4); if (!liv) continue;
      const usa = (x: THREE.BufferGeometry, l: number) => { const [da, n] = liv[Math.min(l, liv.length - 1)]; x.setDrawRange(da, n); }; m.onBeforeRender = (_r, _s, _c, x) => usa(x, this.livello); m.onBeforeShadow = (_r, _o, _c, _q, x) => usa(x, Math.max(1, this.livello));
    }
    this.terra = new Terra(this.nodi, this.altezza, LUCI[specie]); this.radice.add(this.terra.maglia);
    this.suona('fermo', 0); this.mix.update(0.01); this.terra.misura(this.radice); this.mix.update(Math.random() * 2);
  }
  /** secondi fermo prima di addormentarsi: chi è pigro o ha la pancia vuota ci mette meno */ sonno = SONNO;
  readonly sa = (id: string) => this.clip.has(id);
  /** passa a un'altra mossa sfumando; ritmo: 1 = come disegnata */
  private suona(nome: string, sfuma = SFUMA) {
    const a = this.clip.get(nome); if (!a) return; if (this.ora === a && CICLI.has(nome)) return; const prima = this.ora; a.reset(); a.timeScale = 1; a.play(); if (prima && prima !== a && sfuma > 0) a.crossFadeFrom(prima, sfuma, false); else if (prima && prima !== a) prima.stop(); this.ora = a; this.nome = nome;
  }
  /** Una delle dodici, una volta sola (quelle che girano in tondo durano `durata`, altrimenti due secondi). Finita, torna da sé a quello che faceva. */
  mossa(id: string, durata = 0) { const a = this.clip.get(id); if (!a) return; this.meta = null; if (id !== 'mangia') this.sparecchia(); this.una = id; this.resta = CICLI.has(id) ? durata || 2 : a.getClip().duration; this.suona(id, id === 'arriva' ? 0 : SFUMA * 0.6); this.ferma = 0; }
  stato(a: Azione, v: number) { this.velVista = a === 'corre' ? Math.max(v, 1) : a === 'cammina' ? Math.max(v, 0.15) : v; }
  /** la cima della testa adesso, in metri da terra: ritto sulle zampe dietro è più alto */ get cima() { return this.altezza * (this.una === 'carezza' ? 1.42 : this.nome === 'dorme' ? 0.75 : 1); }
  /** Gli si mette davanti da mangiare: si gira di profilo, china il muso e lo finisce a morsi. giri: quante volte ripete la mossa (di gusto, due). */
  mangia(tipo: Cibo, giri = 1) {
    const a = this.clip.get('mangia'), q = this.radice.position; if (!a || this.nascosto) return; this.sparecchia(); const dura = a.getClip().duration * giri, s = this.scena(q); this.mossa('mangia', dura); this.guarda = s;
    const c = new CiboATerra(tipo, limita(this.altezza * 2.1, 0.62, 1.05)), d = (this.dati.cibo ?? this.lungo / TAGLIA) * TAGLIA + (tipo === 'piatto' ? 0.02 : 0); c.radice.position.set(q.x + Math.sin(s) * d, 0, q.z + Math.cos(s) * d); c.radice.position.y = this.suolo?.(c.radice.position.x, c.radice.position.z) ?? q.y; c.radice.rotation.y = s; this.radice.parent?.add(c.radice); this.piatto = { c, da: 0, dura };
  }
  private sparecchia() { this.piatto?.c.libera(); this.piatto = null; this.guarda = null; }
  /** Va dal padrone, si alza verso la sua mano e strofina la testa. Davanti a lui, un poco a sinistra: ai fianchi pendono le lame e gli passavano attraverso. */
  coccola(p: { x: number; z: number; dir?: number }) {
    if (this.nascosto) return; this.sparecchia(); const o = this.occhio, q = this.radice.position, w = o ? verso(p, o) : verso(p, q) + 1.2, lato = Math.sin(verso(p, q) - w) < 0 ? -1 : 1, g = p.dir === undefined ? w + lato * 1.25 : p.dir + 0.3, d = this.lungo * 0.62 + (p.dir === undefined ? 0.24 : 0.3); this.una = ''; this.meta = { x: p.x + Math.sin(g) * d, z: p.z + Math.cos(g) * d, fa: 'carezza', durata: 0, guarda: p };
  }
  /** di profilo per chi guarda, un poco girato verso di lui: così si vede il muso */
  private scena(q: { x: number; z: number }) { const o = this.occhio; if (!o) return this.gira; const w = verso(q, o), a = w + 1.05, b = w - 1.05; return Math.cos(a - this.gira) > Math.cos(b - this.gira) ? a : b; }
  colpito() { this.mossa('paura', 0.7); }
  aggiorna(dt: number, distanza: number) {
    dt = Math.min(dt, 0.1); this.livello = distanza < LIVELLI[0] ? 0 : distanza < LIVELLI[1] ? 1 : 2; this.radice.visible = !this.nascosto && distanza < 60; if (this.nascosto) return;
    if (this.piatto) { this.piatto.da += dt; this.piatto.c.morso(this.piatto.da / (this.piatto.dura * 0.88)); }
    if (this.una && (this.resta -= dt) <= 0) { const p = this.poi; this.una = ''; this.sparecchia(); this.poi = null; p?.(); if (this.nascosto) return; }
    if (!this.una) {
      const v = this.velVista / TAGLIA, V = this.dati.velocita ?? {}, cam = V.cammina ?? 0.3, cor = V[this.veloce] ?? 1.5;
      if (v > 0.05) { const svelto = v > cam * 2.4 || (this.nome === this.veloce && v > cam * 1.8); this.suona(svelto ? this.veloce : 'cammina'); this.ora!.timeScale = limita(v / (svelto ? cor : cam), 0.6, svelto ? 2.1 : 2.6); this.ferma = 0; }
      else if (this.spavento) this.suona('paura');
      else { this.ferma += dt; if (this.ferma > this.sonno) this.suona('dorme', 0.5); else { this.suona('fermo', 0.25); if ((this.prossima -= dt) < 0) { this.prossima = 6 + Math.random() * 8; const f = this.ferma; this.mossa('fermo2'); this.ferma = f; } } }
    }
    this.resto += dt; if (this.resto < (distanza < 14 ? 0 : distanza < 28 ? 0.033 : 0.08)) return; this.mix.update(this.resto); this.resto = 0; this.terra.passo(this.radice, distanza, this.suolo);
  }

  /** Si nasconde dietro il padrone finché dura. */
  set paura(si: boolean) { this.spavento = si; } get paura() { return this.spavento; }
  /** Corre fin lì, fa la sua mossa ('raccoglie', 'attacca', o una qualunque delle dodici) e poi torna dal padrone. durata: solo per quelle che girano in tondo */
  vai(x: number, z: number, fa: string, durata = 0) { if (!this.nascosto) this.meta = { x, z, fa, durata }; }
  /** non sta facendo niente: si può chiedergli un gesto */ get libero() { return !this.nascosto && !this.una && !this.meta && !this.spavento; }
  /** smette quello che faceva e torna dal padrone, se era una mossa che gira in tondo (un sonnellino) o una passeggiata */
  lascia() { this.meta = null; if (this.una && (CICLI.has(this.una) || this.una === 'carezza')) this.resta = 0; }
  /** Compare accanto al padrone. */
  arriva(p: { x: number; z: number }, dir: number) { const [x, z] = this.posto(p, dir), q = this.radice.position; q.set(x, 0, z); this.sgombra(q); this.bloccato = 0; this.gira = this.radice.rotation.y = dir; this.nascosto = false; this.poggia(1); this.poi = null; this.mossa('arriva'); }
  /** Saluta e sparisce; alla fine chiama `fatto`. */
  via(fatto?: () => void) { if (this.nascosto) { fatto?.(); return; } if (this.una === 'via') return; this.mossa('via'); this.poi = () => { this.nascosto = true; this.radice.visible = false; fatto?.(); }; }
  private posto(p: { x: number; z: number }, dir: number): [number, number] {
    if (this.stretto && this.occhio && !this.spavento) { const w = verso(this.occhio, p), s = this.lato, x = Math.cos(w) * s, z = -Math.sin(w) * s, o = OLTRE + this.casa * 0.3; return [p.x + x * FIANCO + Math.sin(w) * o, p.z + z * FIANCO + Math.cos(w) * o]; } // di fianco e un passo più in là: dentro lo schermo, lontano dai comandi in basso
    const d = this.spavento ? 0.75 : 1.35 + this.altezza * 0.5, a = dir + (this.spavento ? Math.PI : this.lato * (2.05 + this.casa)); return [p.x + Math.sin(a) * d, p.z + Math.cos(a) * d];
  }
  /** su uno schermo stretto anche i giochi restano nella visuale: quanto si allontana di lato non supera il posto suo */
  private entro(p: { x: number; z: number }, x: number, z: number): [number, number] { if (!this.stretto || !this.occhio) return [x, z]; const w = verso(this.occhio, p), l = (x - p.x) * Math.cos(w) - (z - p.z) * Math.sin(w), f = (x - p.x) * Math.sin(w) + (z - p.z) * Math.cos(w), l2 = limita(l, -FIANCO * 1.15, FIANCO * 1.15), f2 = Math.max(-0.1, f); return [p.x + l2 * Math.cos(w) + f2 * Math.sin(w), p.z - l2 * Math.sin(w) + f2 * Math.cos(w)]; }
  private sgombra(p: { x: number; z: number }) { const x = p.x, z = p.z; this.fuori?.(p, limita(this.lungo * 0.4, 0.15, 0.4)); this.urta = p.x !== x || p.z !== z; }
  private poggia(k: number) { const p = this.radice.position; if (this.suolo) p.y += (this.suolo(p.x, p.z) - p.y) * k; }
  /**
   * Un passo accanto al padrone, da chiamare a ogni fotogramma al posto di `stato` e `aggiorna`. p: dov'è, dir: dove guarda, v: quanto va veloce, distanza: dalla camera.
   * Se il padrone corre via a cavallo il famiglio sparisce da solo e ricompare quando rallenta.
   */
  accompagna(dt: number, p: { x: number; z: number }, dir: number, v: number, distanza: number) {
    dt = Math.min(dt, 0.1); const r = this.radice, q = r.position;
    if (this.nascosto) { if (v < TROPPO_VELOCE * 0.6 && !this.poi) this.arriva(p, dir); this.aggiorna(dt, distanza); return; }
    const lontano = Math.hypot(p.x - q.x, p.z - q.z); if ((v > TROPPO_VELOCE && lontano > 5) || lontano > LONTANO) { if (lontano > LONTANO * 2) this.nascosto = true; else this.via(); }
    const piu = this.meta, m = META; [m.x, m.z] = piu ? (/^(raccoglie|attacca|carezza)$/.test(piu.fa) ? [piu.x, piu.z] : this.entro(p, piu.x, piu.z)) : this.posto(p, dir); this.sgombra(m); const dx = m.x - q.x, dz = m.z - q.z, d = Math.hypot(dx, dz), vicino = piu ? (piu.fa === 'attacca' ? this.lungo + 0.55 : piu.fa === 'carezza' ? 0.06 : this.lungo + 0.05) : this.velVista > 0 ? 0.12 : this.stretto ? 0.3 : 0.75;
    let va = 0; if ((!this.una || this.una === 'fermo2') && d > vicino) { // rincorre in fretta se resta indietro, trotterella se è vicino
      const cam = (this.dati.velocita?.cammina ?? 0.3) * TAGLIA, cor = (this.dati.velocita?.[this.veloce] ?? 1.5) * TAGLIA; va = piu ? cor * 2 : d < 0.9 && v < 0.5 ? cam * 1.5 : limita(v * 0.9 + (d - 0.3) * 1.8, cam * 1.5, Math.max(9, v * 1.8)); va = Math.min(va, d / Math.max(dt, 1e-3)); if (this.una) this.una = '';
      const via = Math.atan2(dx, dz); this.volta(via, dt, 11); const k = Math.max(0.15, Math.cos(via - this.gira)); const x0 = q.x, z0 = q.z, l = va * k * dt; q.x += (dx / d) * l; q.z += (dz / d) * l; this.sgombra(q);
      if (this.urta && d > 1.2) { // un ostacolo davanti e il padrone lontano: gli gira attorno, e se non basta (un muro lungo) saluta e ricompare accanto a lui
        this.bloccato += dt; if (this.bloccato > 0.25 && ((q.x - x0) * dx + (q.z - z0) * dz) / d < l * 0.15) { const s = l * this.lato * 0.8; q.x += (dz / d) * s; q.z -= (dx / d) * s; this.sgombra(q); }
        if (this.bloccato > 2) { this.bloccato = 0; this.meta = null; this.via(); }
      } else this.bloccato = Math.max(0, this.bloccato - dt);
    } else if (piu && !this.una) { this.meta = null; if (!piu.guarda) this.gira = r.rotation.y = d > 0.02 ? Math.atan2(dx, dz) : this.gira; this.mossa(piu.fa, piu.durata); if (piu.guarda) this.guarda = verso(q, piu.guarda); else if (piu.fa === 'dorme') this.guarda = this.scena(q); }
    else if (this.una && this.guarda !== null) this.volta(this.guarda, dt, 9);
    else if (!this.una && !this.spavento && this.ferma > 0.3 && this.ferma < 1.6) this.volta(Math.atan2(p.x - q.x, p.z - q.z) - this.lato * 0.35, dt, 4); // fermo, si gira verso chi ama
    if (v > 1 && Math.random() < dt * 0.05) this.lato = -this.lato; this.poggia(1 - Math.exp(-dt * 18)); this.velVista = va; this.aggiorna(dt, distanza);
  }
  private volta(a: number, dt: number, k: number) { const d = Math.atan2(Math.sin(a - this.gira), Math.cos(a - this.gira)); this.gira += d * (1 - Math.exp(-dt * k)); this.radice.rotation.y = this.gira; }
  libera() { this.sparecchia(); this.terra.libera(); this.mix.stopAllAction(); for (const m of this.maglie) m.skeleton.dispose(); }
}
/** I famigli che hanno già il modello; gli altri non si mostrano. */
export const FAMIGLI_PRONTI = new Set(['riccio', 'gufetto', 'volpe', 'lupacchiotto', 'lince', 'leoncino', 'tartaruga', 'gazza', 'lucertola', 'draghetto']);
/** Il famiglio pronto da mettere in scena, stadio 1-3. Fronte +Z, piedi a y = 0. Il file si scarica solo la prima volta che ne serve uno. */
export async function creaFamiglio(specie: string, stadio = 1): Promise<Famiglio> {
  const s = limita(Math.round(stadio), 1, 3), g = await caricaModello(`/modelli/famigli/${specie}_${s}.glb`); return new Famiglio(g.scene, g.animations, specie, s);
}
