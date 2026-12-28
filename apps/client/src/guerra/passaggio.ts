// Dalla valle al campo delle Tre Torri e ritorno, accanto al passaggio della Cripta (../cripta/passaggio.ts) che resta com'è: chi chiede vede un passaggio solo.
import type * as THREE from 'three';
import { MAPPA_TORRI, torri as L } from '@vaelora/mappe';
import type { Evento, SchedaEntita, StatoGuerra } from '@vaelora/protocol';
import { type Aiuti, creaPassaggio, type mappaViva } from '../cripta/passaggio.ts';
import type { Marciatore, Portatore, ScenaGuerra } from './scena.ts';
import type { Presenza } from '../gioco/altri.ts';
import { type Contorno, creaContorno } from './contorno.ts';
import { avversario, diventaMia } from './squadra.ts';
import { creaPassaggioSala } from '../sala/passaggio.ts';
import type { Stendardi } from './stendardi.ts';

/** il velo non lampeggia mai: resta almeno questi millisecondi */ const VELO_MS = 700;
interface Attore { scheda: SchedaEntita; azione: string; corpo: unknown; x: number; y: number; z: number; fx: number; fz: number; /** nascosto dalla sua abilità: il Passo d'Ombra */ sparito?: boolean }

/** Degli altri il regista tiene una Presenza (gioco/altri.ts): la fiaccola la regge il corpo vero che c'è dietro, quando c'è e si vede. Una figura della folla ha solo la fiamma sopra la testa. */
function mano(corpo: unknown): Portatore | undefined { const c = corpo as (Partial<Portatore> & { vero?: { corpo?: Portatore } | null; cede?: number; attesa?: number }) | null; if (!c) return undefined; if (c.fiaccola) return c as Portatore; return c.vero && !c.cede && (c.attesa ?? -1) < 0 ? c.vero.corpo : undefined; }

/** oltre questi metri il contorno di chi si sta colpendo non serve */ const VICINO = 20;
/** quanto si vedono le magie degli altri nella mischia di sedici persone: fuori vale il numero di `effetti` (docs/CONTRATTI.md) */ const MAGIE_ALTRUI = 0;
export function creaPassaggi(viva: ReturnType<typeof mappaViva>, a: Aiuti & { camera?: THREE.PerspectiveCamera; /** solo il numero, da mettere in guerra e da ridare all'uscita */ effetti?: () => { altrui: number } }) {
  const cripta = creaPassaggio(viva, a), sala = creaPassaggioSala(viva, a), vuoto = { puntiFuoco: [], libera() {}, aggiorna() {}, collisioniCamera: (da: THREE.Vector3, b: THREE.Vector3) => da.distanceTo(b) };
  let dentro = false, campo: ScenaGuerra | null = null, spegni: (() => void) | null = null, stato: StatoGuerra | null = null, velo: HTMLElement | null = null, volta = 0; const chi: Marciatore[] = []; let porta = new Set<Portatore>(), contorno: Contorno | null = null, altruiFuori: number | null = null, /** guerra tra Compagnie: i due stendardi da rubare */ insegne: Stendardi | null = null, chiesti = false, segnatoA = 0;
  const viaInsegne = () => { insegne?.libera(); insegne = null; chiesti = false; }, conStendardi = () => { const q = stato?.sfida; if (!q?.stendardi || chiesti || !campo) return; chiesti = true; void import('./stendardi.ts').then((m) => { if (dentro && chiesti && !insegne && campo) insegne = m.creaStendardi(campo.radice, q.nomi); }).catch((e) => console.error('stendardi', e)); };
  function cala(si: boolean) {
    if (!velo) { velo = document.createElement('div'); velo.className = 'velo-guerra'; velo.style.cssText = 'position:fixed;inset:0;z-index:40;display:grid;place-content:center;padding:24px;background:radial-gradient(circle at 50% 45%,#2c2a1c,#0b0a07 62%);color:#f2d79a;font:600 24px Cinzel,serif;text-align:center;opacity:0;pointer-events:none'; document.body.append(velo); }
    const v = velo; v.style.transition = si ? 'none' : 'opacity .5s'; v.style.opacity = si ? '1' : '0'; v.style.pointerEvents = si ? 'auto' : 'none'; if (si) void import('../interfaccia/dom.ts').then(({ t }) => { v.textContent = t(dentro ? 'guerra.attesa_velo' : 'cripta.attesa_fuori'); });
  }
  async function cambia() {
    const questa = ++volta, da = performance.now(); cala(true); a.cambiata(dentro); for (const o of [a.scena.getObjectByName('mondo'), ...a.altri]) if (o) o.visible = !dentro; if (campo) campo.radice.visible = dentro; spegni?.(); spegni = null;
    if (dentro) {
      a.usa({ ...vuoto, sole: a.valle().sole });
      try { if (!campo) { const nata = await (await import('./scena.ts')).creaScenaGuerra(a.scena, a); if (campo) nata.libera(); else campo = nata; } campo.radice.visible = dentro; if (questa !== volta) return; a.usa(campo); spegni = campo.accendi(); if (stato) { campo.stato(stato); conStendardi(); } } catch (e) { console.error('guerra', e); }
    } else a.usa(a.valle());
    await a.prepara().catch((e) => console.error('guerra', e)); await new Promise((f) => setTimeout(f, Math.max(60, VELO_MS - (performance.now() - da)))); if (questa === volta) cala(false);
  }
  return {
    /** fuori dalla valle, dovunque si sia */ get dentro() { return dentro || cripta.dentro || sala.dentro; }, /** nella sala della Compagnia */ get sala() { return sala.dentro; }, get scenaSala() { return sala.scena; }, get insegne() { return insegne; }, /** è una guerra tra Compagnie */ get sfida() { return !!stato?.sfida; }, /** nel campo delle Tre Torri */ get guerra() { return dentro; }, get scena() { return cripta.scena; }, /** la Cripta com’è adesso: serve alle prove */ get stato() { return cripta.stato; }, get campo() { return campo; }, get contorno() { return contorno; }, get velato() { return cripta.velato || sala.velato || velo?.style.opacity === '1'; },
    mappa(id: string) {
      if (viva.mappa.id === id) return; if (!dentro && !cripta.dentro && sala.mappa(id)) return; if (id !== MAPPA_TORRI && !dentro) return cripta.mappa(id);
      stato = null; viaInsegne(); diventaMia(null); viva.diventa(id === MAPPA_TORRI ? id : 'valle_lumeria'); dentro = id === MAPPA_TORRI; { const q = a.effetti?.(); if (q && dentro && altruiFuori === null) { altruiFuori = q.altrui; q.altrui = Math.min(q.altrui, MAGIE_ALTRUI); } else if (q && !dentro && altruiFuori !== null) { q.altrui = altruiFuori; altruiFuori = null; } } void cambia(); if (!dentro && !sala.mappa(id)) cripta.mappa(id);
    },
    evento(e: Evento) {
      if (sala.evento(e)) return; if (e.t !== 'guerra') return cripta.evento(e); if (!dentro) return; if (e.tua !== undefined) diventaMia(e.tua);
      if (e.stato) { if (stato?.fase !== e.stato.fase) viva.mappa.ostacoli = L.ostacoliCampo(e.stato.fase === 'attesa'); stato = e.stato; campo?.stato(stato); if (stato.sfida) { conStendardi(); if (velo?.style.opacity === '1') void import('../interfaccia/dom.ts').then(({ t }) => { velo!.textContent = t('guerra.c.velo'); }); } }
    },
    /** a ogni fotogramma: il segno della squadra sotto i piedi di chi si vede */
    segna(p: { io: number; regista: { attori: Map<number, unknown>; bersaglio?: number | null } } | null, io: { x: number; y: number; z: number }, mia: number | null, eroe?: Portatore & { radice?: THREE.Object3D }) {
      if (sala.dentro) { if (p) sala.colori((p.regista.attori as Map<number, Attore>).get(p.io)?.scheda.compagnia?.stendardo); return; }
      const ora = new Set<Portatore>(); if (dentro && stato && p) for (const f of stato.fiaccole) if (f.chi != null) { const c = f.chi === p.io ? eroe : mano((p.regista.attori as Map<number, Attore>).get(f.chi)?.corpo); if (c) { ora.add(c); c.fiaccola(true); } } for (const c of porta) if (!ora.has(c)) c.fiaccola(false); porta = ora;
      { const b = dentro && p && mia !== null && p.regista.bersaglio != null ? (p.regista.attori as Map<number, Attore>).get(p.regista.bersaglio) : undefined, si = !!b?.corpo && 'figura' in (b.corpo as object) && b.scheda.tipo === 'giocatore' && !!avversario(b.scheda) && b.azione !== 'morto' && !b.sparito && Math.hypot(b.fx - io.x, b.fz - io.z) < VICINO; if (si && a.camera) contorno ??= creaContorno(a.scena as THREE.Scene, a.camera, a.qualita === 'bassa' ? 256 : 384, a.qualita === 'bassa' || a.qualita === 'media'); contorno?.segui(si ? (b!.corpo as Presenza) : null); }
      if (!dentro || !campo || !p) return; chi.length = 0; if (mia !== null) chi.push({ x: io.x, y: io.y, z: io.z, squadra: mia as 0 | 1, id: p.io, corpo: eroe });
      for (const [id, q] of p.regista.attori as Map<number, Attore>) if (id !== p.io && q.scheda.squadra !== undefined && q.azione !== 'morto' && /* chi è nell'ombra non lascia il segno a terra: nome e barra spariscono già con il corpo */ !q.sparito) chi.push({ x: q.corpo ? q.fx : q.x, y: q.y, z: q.corpo ? q.fz : q.z, squadra: q.scheda.squadra, id, corpo: mano(q.corpo) }); campo.gente(chi, p.io);
      if (insegne && stato?.sfida?.stendardi) { const ora1 = performance.now(), A = p.regista.attori as Map<number, Attore>; insegne.segna(stato.sfida.stendardi, (id) => { if (id === p.io) return { x: io.x, y: io.y, z: io.z, dir: eroe?.radice?.rotation.y ?? 0 }; const q = A.get(id); return q ? { x: q.corpo ? q.fx : q.x, y: q.y, z: q.corpo ? q.fz : q.z, dir: (q.corpo as { radice?: THREE.Object3D } | null)?.radice?.rotation.y ?? 0 } : null; }, Math.min(0.1, (ora1 - segnatoA) / 1000)); segnatoA = ora1; }
    },
  };
}
