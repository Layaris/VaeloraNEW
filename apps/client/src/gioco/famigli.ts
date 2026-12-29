// I famigli di chi si vede: la simulazione dice solo che ce l'hai (SchedaEntita.famiglio), qui la bestiola nasce, segue, raccoglie, morde e saluta (docs/CONTRATTI.md).
// Il proprio c'è sempre; degli altri si disegnano i più vicini, perché una piazza piena non raddoppi il lavoro.
import * as THREE from 'three';
import type { AspettoFamiglio, Evento, IdEntita, SchedaEntita } from '@vaelora/protocol';
import { type Attorno, Indole, QUIETE } from './indole.ts';
import { DATI, CATALOGO } from '@vaelora/shared';
import type { Cibo } from '../personaggi/cibo-famiglio.ts';
import { BUIO } from '../personaggi/luce-famiglio.ts';
import { creaFamiglio, FAMIGLI_PRONTI, type Famiglio } from '../personaggi/famiglio.ts';

/** metri dalla camera: oltre non si vede; chi è già in scena resta qualche metro in più, così non va e viene */
const VISTA = 26, RESTA = 32, CONTROLLO = 0.25, MORSO = 2, /** s dopo un colpo dato o preso: prima non gioca */ LOTTA = 6;
interface Padrone { x: number; z: number; dir: number; si: boolean }
interface Voce { chiave: string; corpo: Famiglio | null; via: boolean; x: number; z: number; v: number; morso: number; aspetta?: () => void; f: AspettoFamiglio; /** solo se nei dati il carattere è acceso */ indole?: Indole; lotta: number }
export interface Mondo {
  attori: ReadonlyMap<IdEntita, { scheda: SchedaEntita; x: number; z: number; dir: number; azione: string; via: number; corpo: { radice: THREE.Object3D } | null }>;
  io(): { id: IdEntita; x: number; z: number; dir: number }; altezza(x: number, z: number): number; /** sposta fuori dagli ostacoli */ fuori?(p: { x: number; z: number }, raggio: number): void;
  /** oro che sale (nasce, cresce, si fonde) o fumo (fusione fallita) */ luce?(x: number, y: number, z: number, riuscito: boolean, quanto: number): void;
  /** che cosa succede attorno: lampi, notte, fuochi. Si chiede solo se qualcuno ha un carattere */ qui?(): Attorno;
  /** quanto è buio dove si è, 0..1: decide quanta luce fanno i rari */ buio?(): number;
  /** lo schermo è più alto che largo: le bestiole stanno vicine, dentro la visuale */ stretto?(): boolean;
  prepara?(o: THREE.Object3D): Promise<unknown>; crea?: typeof creaFamiglio;
}
/** che cosa gli si mette per terra: del tipo del suo piatto preferito, che è quello che gli somiglia di più */
const cibo = (specie: string): Cibo => { const t = CATALOGO.get((DATI.famigli.cibo.preferiti as Record<string, string>)[specie] ?? '')?.tipo; return t === 'erba' || t === 'piatto' ? t : 'pesce'; };
export class Famigli {
  /** quello del proprio eroe */ mio: AspettoFamiglio | undefined; private voci = new Map<IdEntita, Voce>(); private t = 0; private poi = 0; private crea: typeof creaFamiglio;
  constructor(private scena: THREE.Object3D, private mondo: Mondo, private quanti: number) { this.crea = mondo.crea ?? creaFamiglio; }
  /** il corpo del proprio, se si vede */ get suo(): Famiglio | null { const c = this.voci.get(this.mondo.io().id)?.corpo; return c && !c.nascosto && c.radice.visible ? c : null; }
  /** l'ultimo gesto che il proprio ha fatto da sé, una volta sola */ gesto(): string { const i = this.voci.get(this.mondo.io().id)?.indole, g = i?.gesto ?? ''; if (i) i.gesto = ''; return g; }
  /** quanti sono in scena adesso */ get vivi() { let n = 0; for (const v of this.voci.values()) if (v.corpo) n++; return n; }

  evento(e: Evento) {
    const io = this.mondo.io();
    if (e.t === 'benvenuto') { for (const id of [...this.voci.keys()]) this.togli(id); this.mio = undefined; }
    else if (e.t === 'appare' && e.e.id === io.id) { this.mio = e.e.famiglio; this.poi = 0; }
    else if (e.t === 'colpo' && e.mossa !== 'famiglio') { for (const id of [e.da, e.a]) { const v = this.voci.get(id); if (v) v.lotta = this.t; } }
    else if (e.t === 'colpo') { const v = this.voci.get(e.da), a = e.a === io.id ? io : this.mondo.attori.get(e.a); if (v?.corpo && a && this.t - v.morso >= MORSO) { v.morso = this.t; v.corpo.vai(a.x, a.z, 'attacca'); } }
    else if (e.t === 'famiglio') {
      if (e.fa === 'raccoglie') { if (e.x !== undefined && e.z !== undefined) this.voci.get(e.chi)?.corpo?.vai(e.x, e.z, 'raccoglie'); return; }
      if (e.fa === 'mangia' || e.fa === 'carezza') { const c = this.voci.get(e.chi)?.corpo, p = this.dove(e.chi); if (c && p && !c.nascosto) { if (e.fa === 'mangia') c.mangia(cibo(c.specie), e.gusto ? 2 : 1); else c.coccola(p); } return; }
      const p = this.dove(e.chi); if (!p) return; const ok = e.fa !== 'fallita', festa = () => { const q = this.voci.get(e.chi)?.corpo, r = q && !q.nascosto ? q.radice.position : p; this.mondo.luce?.(r.x, this.mondo.altezza(r.x, r.z), r.z, ok, e.fa === 'fuso' ? 4 : e.fa === 'cresce' ? 3 : 2); if (ok) q?.mossa('esulta'); };
      if (e.fa === 'cresce') { const v = this.voci.get(e.chi); if (v) v.aspetta = festa; else festa(); this.poi = 0; } else festa(); // quando cresce la luce copre il cambio di corpo
    }
  }
  private dove(id: IdEntita): Padrone | null {
    const io = this.mondo.io(); if (id === io.id) return { x: io.x, z: io.z, dir: io.dir, si: true };
    const a = this.mondo.attori.get(id); if (!a || a.via || !a.corpo) return null; const p = a.corpo.radice.position; return { x: p.x, z: p.z, dir: a.dir, si: a.corpo.radice.visible };
  }
  private togli(id: IdEntita) { const v = this.voci.get(id); if (!v) return; this.voci.delete(id); if (v.corpo) { this.scena.remove(v.corpo.radice); v.corpo.libera(); v.corpo = null; } }
  /** chi deve avere accanto il suo, adesso: il proprio e i più vicini alla camera */
  private scegli(camera: { x: number; z: number }) {
    const io = this.mondo.io(), v: { id: IdEntita; f: AspettoFamiglio; d: number }[] = []; if (this.mio && FAMIGLI_PRONTI.has(this.mio.specie)) v.push({ id: io.id, f: this.mio, d: -1 });
    for (const [id, a] of this.mondo.attori) { const f = a.scheda.famiglio; if (!f || a.via || !a.corpo || !FAMIGLI_PRONTI.has(f.specie)) continue; const d = Math.hypot(a.x - camera.x, a.z - camera.z), c = this.voci.has(id); if (d < (c ? RESTA : VISTA)) v.push({ id, f, d: c ? d * 0.8 : d }); }
    v.sort((a, b) => a.d - b.d); return v.slice(0, this.quanti);
  }
  private controlla(camera: { x: number; z: number }) {
    const scelti = this.scegli(camera), tieni = new Set(scelti.map((s) => s.id));
    for (const [id, v] of this.voci) { if (tieni.has(id) || v.via) continue; if (!v.corpo || !this.dove(id)?.si) { this.togli(id); continue; } v.via = true; v.corpo.via(() => { if (this.voci.get(id) === v && v.via) this.togli(id); }); }
    for (const { id, f } of scelti) {
      const chiave = f.specie + '_' + f.stadio, gia = this.voci.get(id); if (gia && !gia.via && gia.chiave === chiave) { gia.f = f; if (gia.corpo) gia.corpo.paura = !!f.paura; if (!(f.indole || f.fame) !== !gia.indole) gia.indole = f.indole || f.fame ? new Indole() : undefined; continue; }
      const p = this.dove(id); if (!p) continue; const cresce = gia?.aspetta, da = gia?.corpo?.radice.position.clone(); if (gia && !cresce) this.togli(id);
      const v: Voce = { chiave, corpo: null, via: false, x: p.x, z: p.z, v: 0, morso: -9, f, lotta: -99, ...((f.indole || f.fame) && { indole: new Indole() }) }; // finché il corpo nuovo non è pronto resta quello di prima
      const prima = cresce ? gia : undefined; this.voci.set(id, v);
      void this.crea(f.specie, f.stadio).then(async (c) => {
        await this.mondo.prepara?.(c.radice); if (prima?.corpo) { da?.copy(prima.corpo.radice.position); this.scena.remove(prima.corpo.radice); prima.corpo.libera(); prima.corpo = null; }
        const q = this.voci.get(id) === v ? this.dove(id) : null; if (!q) { c.libera(); if (this.voci.get(id) === v) this.voci.delete(id); return; }
        c.suolo = this.mondo.altezza; if (this.mondo.fuori) c.fuori = this.mondo.fuori; c.paura = !!f.paura; v.corpo = c; v.x = q.x; v.z = q.z; this.scena.add(c.radice); c.arriva(q, q.dir); if (cresce && da) { c.radice.position.copy(da); cresce(); }
      }).catch((e) => { console.error('famiglio', chiave, e); if (this.voci.get(id) === v) this.voci.delete(id); });
    }
  }
  /** dopo che ognuno è al suo posto; t: secondi di gioco */
  aggiorna(dt: number, t: number, camera: { x: number; z: number }) {
    this.t = t; if (t >= this.poi || this.poi - t > CONTROLLO) { this.poi = t + CONTROLLO; this.controlla(camera); }
    BUIO.value = this.mondo.buio?.() ?? 0; let qui: Attorno | undefined; const stretto = this.mondo.stretto?.() ?? false;
    for (const [id, v] of this.voci) {
      if (!v.corpo) continue; const p = this.dove(id); if (!p) { this.togli(id); continue; } v.corpo.occhio = camera; v.corpo.stretto = stretto;
      const passo = Math.hypot(p.x - v.x, p.z - v.z), va = dt > 0 ? Math.min(20, passo / dt) : 0; v.x = p.x; v.z = p.z; v.v += (va - v.v) * (1 - Math.exp(-dt * 12)); // la velocità vera di chi è disegnato, senza scatti
      const r = v.corpo.radice.position, d = Math.hypot(r.x - camera.x, r.z - camera.z); if (v.indole && !v.via) v.indole.passo(dt, v.corpo, v.f, p, v.v, (qui ??= this.mondo.qui?.() ?? QUIETE), t - v.lotta < LOTTA); if (v.via) v.corpo.aggiorna(dt, d); else v.corpo.accompagna(dt, p, p.dir, v.v, d);
    }
  }
}
