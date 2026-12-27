// Dalla valle alla Cripta e ritorno: la simulazione manda un 'benvenuto' con un'altra mappa, e qui cambia tutto quello che si vede e su cui si cammina.
// La valle non si butta: si spegne e si riaccende, così tornare è immediato. Un velo copre il tempo che serve a preparare l'altra parte.
import * as THREE from 'three';
import { caricaMappa, cripta as L, MAPPA_CRIPTA } from '@vaelora/mappe';
import type { Evento, MappaSim } from '@vaelora/protocol';
import type { Qualita } from '../grafica/qualita.ts';
import type { ScenaCripta } from './scena.ts';

type Mondo = { sole: THREE.DirectionalLight; puntiFuoco: THREE.Vector3[]; collisioniCamera(da: THREE.Vector3, a: THREE.Vector3): number; aggiorna(dt: number, t: number, c: THREE.Camera, g: { x: number; y: number; z: number }): void; libera(): void };
export interface Aiuti { scena: THREE.Scene; valle: () => Mondo; /** quello che appartiene alla valle oltre al suo mondo */ altri: THREE.Object3D[]; usa(m: Mondo): void; qualita: Qualita; ombre: number; raggioOmbre: number; prepara(): Promise<void>; renderer: THREE.WebGLRenderer; suona?(id: string, dove: { x: number; y: number; z: number }): void; /** dove si vede adesso una creatura */ dove?(id: number): { x: number; z: number } | null; /** il mondo è un altro: suoni e voglie di prima non valgono più */ cambiata(dentro: boolean): void }
/** il velo non lampeggia mai: resta almeno questi millisecondi */ const VELO_MS = 700;

/** La mappa su cui si cammina: un oggetto solo per tutti, che cambia contenuto. */
export function mappaViva(id: string): { mappa: MappaSim; diventa(id: string): void } {
  let vera = caricaMappa(id); const altezza = (x: number, z: number) => vera.altezza(x, z), mappa = { ...vera, altezza } as MappaSim;
  return { mappa, diventa(nuova) { vera = caricaMappa(nuova); for (const k of Object.keys(mappa)) delete (mappa as unknown as Record<string, unknown>)[k]; Object.assign(mappa, vera, { altezza }); } };
}
export function creaPassaggio(viva: ReturnType<typeof mappaViva>, a: Aiuti) {
  let dentro = false, sotto: ScenaCripta | null = null, velo: HTMLElement | null = null, volta = 0, giu = false, ultimo: Extract<Evento, { t: 'cripta' }>['stato'], forziere: 'no' | 'chiuso' | 'aperto' = 'no'; const vuoto = { puntiFuoco: [], libera() {}, aggiorna() {}, collisioniCamera: (da: THREE.Vector3, b: THREE.Vector3) => da.distanceTo(b) };
  function cala(si: boolean) {
    if (!velo) { velo = document.createElement('div'); velo.className = 'velo-cripta'; velo.style.cssText = 'position:fixed;inset:0;z-index:40;display:grid;place-content:center;justify-items:center;gap:14px;background:radial-gradient(circle at 50% 45%,#1a2230,#07090d 62%);color:#f2d79a;font:600 24px Cinzel,serif;text-align:center;opacity:0;pointer-events:none;transition:opacity .35s'; document.body.append(velo); }
    const v = velo; if (si) { v.style.transition = 'none'; v.style.opacity = '1'; v.style.pointerEvents = 'auto'; void import('../interfaccia/dom.ts').then(({ t }) => { v.textContent = t(dentro ? 'cripta.attesa' : 'cripta.attesa_fuori'); }); } else { v.style.transition = 'opacity .5s'; v.style.opacity = '0'; v.style.pointerEvents = 'none'; }
  }
  const aggiorna = (subito: boolean) => { if (!sotto || !ultimo) return; sotto.porte(ultimo.aperte, subito); sotto.ossari(ultimo.gruppi ? ultimo.gruppi.map((g) => g.fatto) : [true, true, true]); sotto.scudo(ultimo.scudo ? ultimo.scudo.colpi / ultimo.scudo.su : 0); sotto.forziere(ultimo.fatta ? forziere === 'no' ? 'aperto' : forziere : 'no'); };
  async function cambia() {
    const questa = ++volta, da = performance.now(); cala(true); a.cambiata(dentro);
    for (const o of [a.scena.getObjectByName('mondo'), ...a.altri]) if (o) o.visible = !dentro; if (sotto) sotto.radice.visible = dentro;
    if (dentro) {
      a.usa({ ...vuoto, sole: a.valle().sole });
      try { if (!sotto) { const nata = await (await import('./scena.ts')).creaScenaCripta(a.scena, a); if (sotto) nata.libera(); else sotto = nata; } sotto.radice.visible = dentro; if (dentro && !giu) { giu = true; sotto.entra(); } sotto.capo(() => (ultimo?.capo !== undefined ? a.dove?.(ultimo.capo) ?? null : null)); if (questa !== volta) return; a.usa(sotto); aggiorna(true); } catch (e) { console.error('cripta', e); }
    } else { if (giu) { giu = false; sotto?.esci(); } a.usa(a.valle()); ultimo = undefined; forziere = 'no'; }
    await a.prepara().catch((e) => console.error('cripta', e)); await new Promise((f) => setTimeout(f, Math.max(60, VELO_MS - (performance.now() - da)))); if (questa === volta) cala(false);
  }
  return {
    get dentro() { return dentro; }, get scena() { return sotto; }, /** l'ultimo stato detto dal server: serve alle prove che si attaccano dopo l'ingresso */ get stato() { return ultimo; }, get velato() { return velo?.style.opacity === '1'; },
    /** da chiamare con ogni 'benvenuto', prima che il personaggio sia messo al suo posto */
    mappa(id: string) { if (viva.mappa.id === id) return; viva.diventa(id); dentro = id === MAPPA_CRIPTA; void cambia(); },
    evento(e: Evento) {
      if (e.t !== 'cripta' || !dentro) return; if (e.premio !== undefined) forziere = e.premio ? 'chiuso' : 'aperto';
      if (e.stato) { if (e.stato.aperte !== ultimo?.aperte) viva.mappa.ostacoli = L.ostacoliCripta(L.chiuse(e.stato.aperte)); const primo = !ultimo; ultimo = e.stato; aggiorna(primo); } else aggiorna(false);
    },
  };
}
