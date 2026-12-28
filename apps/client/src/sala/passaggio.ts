// Dalla valle alla sala della Compagnia e ritorno, accanto agli altri due passaggi (../cripta/passaggio.ts, ../guerra/passaggio.ts): chi chiede vede un passaggio solo.
import * as THREE from 'three';
import { MAPPA_SALA, sala as L } from '@vaelora/mappe';
import type { Evento, Stendardo } from '@vaelora/protocol';
import type { Aiuti, mappaViva } from '../cripta/passaggio.ts';
import type { ScenaSala } from './scena.ts';

/** il velo non lampeggia mai: resta almeno questi millisecondi */ const VELO_MS = 700;
interface Manichino { scheda: { nome: string }; x: number; z: number; corpo: { radice: THREE.Object3D } | null; urto?: { da: number } }
export function creaPassaggioSala(viva: ReturnType<typeof mappaViva>, a: Aiuti) {
  const vuoto = { puntiFuoco: [], libera() {}, aggiorna() {}, collisioniCamera: (da: THREE.Vector3, b: THREE.Vector3) => da.distanceTo(b) };
  let dentro = false, scena: ScenaSala | null = null, spegni: (() => void) | null = null, stanze: string[] = ['salone'], /** i colori della mia Compagnia */ casa: Stendardo | null = null, velo: HTMLElement | null = null, volta = 0; const colpi = new Map<number, number>();
  function cala(si: boolean) {
    if (!velo) { velo = document.createElement('div'); velo.className = 'velo-sala'; velo.style.cssText = 'position:fixed;inset:0;z-index:40;display:grid;place-content:center;padding:24px;background:radial-gradient(circle at 50% 45%,#33200f,#0c0805 62%);color:#f2d79a;font:600 24px Cinzel,serif;text-align:center;opacity:0;pointer-events:none'; document.body.append(velo); }
    const v = velo; v.style.transition = si ? 'none' : 'opacity .5s'; v.style.opacity = si ? '1' : '0'; v.style.pointerEvents = si ? 'auto' : 'none'; if (si) void import('../interfaccia/dom.ts').then(({ t }) => { v.textContent = t(dentro ? 'compagnia.velo_sala' : 'cripta.attesa_fuori'); });
  }
  async function cambia() {
    const questa = ++volta, da = performance.now(); cala(true); a.cambiata(dentro); for (const o of [a.scena.getObjectByName('mondo'), ...a.altri]) if (o) o.visible = !dentro; if (scena) scena.radice.visible = dentro; spegni?.(); spegni = null;
    if (dentro) {
      a.usa({ ...vuoto, sole: a.valle().sole });
      try { if (!scena) { const nata = await (await import('./scena.ts')).creaScenaSala(a.scena, a); if (scena) nata.libera(); else scena = nata; } scena.radice.visible = dentro; if (questa !== volta) return; scena.stanze(stanze); if (casa) scena.stendardo(casa); a.usa(scena); spegni = scena.accendi(); } catch (e) { console.error('sala', e); }
    } else a.usa(a.valle());
    await a.prepara().catch((e) => console.error('sala', e)); await new Promise((f) => setTimeout(f, Math.max(60, VELO_MS - (performance.now() - da)))); if (questa === volta) cala(false);
  }
  return {
    get dentro() { return dentro; }, get scena() { return scena; }, get velato() { return velo?.style.opacity === '1'; },
    /** vero: ci ha pensato la sala. Chi va dalla sala in un altro posto chiuso passa un attimo dalla valle */
    mappa(id: string): boolean { if (viva.mappa.id === id) return dentro; if (id === MAPPA_SALA) { stanze = ['salone']; viva.diventa(id); dentro = true; void cambia(); return true; } if (!dentro) return false; dentro = false; viva.diventa('valle_lumeria'); void cambia(); return id === 'valle_lumeria'; },
    evento(e: Evento): boolean { if (e.t === 'compagnia') { if (e.mia) { casa = e.mia.stendardo; scena?.stendardo(casa); } return true; } if (e.t !== 'sala') return false; if (dentro) { stanze = e.stanze; viva.mappa.ostacoli = L.ostacoliSala(stanze); scena?.stanze(stanze); } return true; },
    /** i manichini li disegna la sala: il corpo che ci mette il regista si nasconde, e quando arriva un colpo dondola il nostro */
    manichini(attori: Map<number, unknown>, io: { x: number; z: number }) { for (const [id, q] of attori as Map<number, Manichino>) { if (q.scheda.nome !== 'compagnia.manichino') continue; if (q.corpo) q.corpo.radice.visible = false; const t = q.urto?.da ?? -9, prima = colpi.get(id); if (prima !== undefined && t > prima) scena?.colpito(q.x, q.z, io.x, io.z); colpi.set(id, t); } },
  };
}
