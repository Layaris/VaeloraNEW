import type { Entita, Mondo } from '../nucleo.ts';
/** un caduto torna in piedi con una quota di vita */
export function rialza(m: Mondo, e: Entita, quota: number): void {
  if (m.entita.get(e.id) !== e) return;
  e.morto = false; e.vita = Math.max(1, Math.round(e.vitaMax * quota)); e.effetti = []; e.azione = 'fermo'; e.azioneFinoA = m.ora + 0.8;
  if (e.m) { e.m.ia.stato = 'insegue'; e.m.ia.bersaglio = null; }
  m.manda({ t: 'rialzato', chi: e.id, x: e.x, z: e.z }, { vicino: e });
}
