// Lo specchio della creazione: il proprio personaggio in 3D mentre si sceglie corpo, volto, capelli e carnagione. Si apre prima del gioco, quindi ha un disegnatore suo, piccolo, che sparisce quando si entra.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Fattezze } from '@vaelora/protocol';
import type { Corpi } from './corpi.ts';
import { Ritratti } from './ritratto.ts';

export interface Scelta { classe: string; corpo: 'm' | 'f'; fattezze: Fattezze }
export interface Specchio { mostra(s: Scelta): Promise<void>; /** da vicino o per intero */ viso(si: boolean): void; via(): void }
const DONNE = 1.57, UOMINI = 1.66;
/** quadro: dove si disegna. Se la scheda video non dà un secondo contesto non si vede niente, ma si sceglie lo stesso */
export async function creaSpecchio(quadro: HTMLElement, corpi: Corpi): Promise<Specchio | null> {
  let r: THREE.WebGLRenderer; try { r = new THREE.WebGLRenderer({ antialias: true, alpha: false }); } catch { return null; }
  r.setPixelRatio(1); r.setSize(900, 1300, false); r.outputColorSpace = THREE.SRGBColorSpace; const amb = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  const nuovo = (s: Scelta) => { const p = corpi.pronto(s.classe, s.corpo, s.fattezze) as any; if (p) p.occhi = s.corpo === 'f' ? DONNE : UOMINI; return p; }; let ultima = 0, vivo = true, fermo = 0;
  await corpi.carica(); const rit = new Ritratti(r, () => amb, () => nuovo({ classe: 'guerriero', corpo: 'm', fattezze: {} })), q = rit.specchio(quadro); let prima = performance.now();
  const gira = (ora: number) => { if (!vivo) return; fermo = requestAnimationFrame(gira); rit.aggiorna(Math.min(0.1, (ora - prima) / 1000)); prima = ora; }; fermo = requestAnimationFrame(gira);
  return {
    async mostra(s) { const n = ++ultima; await corpi.carica(s.classe, s.corpo); if (!vivo || n !== ultima) return; const p = nuovo(s); if (p) q.cambia(p); void corpi.daVicino(s.classe, s.corpo)?.catch((e) => console.error('specchio', e)); },
    viso: q.viso, via() { vivo = false; cancelAnimationFrame(fermo); q.via(); amb.dispose(); r.dispose(); r.forceContextLoss(); } };
}
