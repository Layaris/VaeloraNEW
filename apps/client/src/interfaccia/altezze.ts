// Quanto sono alti i corpi, in metri dai piedi: serve a mettere nomi, barre e numeri appena sopra la testa.
// lupo, volpe, cinghiale, orso, scheletro e re_scheletro sono misurati sui modelli veri, fermi in piedi; gli altri sono stime da rimisurare quando il modello arriva.
import { COSE, MOSTRI } from '@vaelora/shared';
import type { SchedaEntita } from '@vaelora/protocol';

const BASI: Record<string, number> = {
  lupo: 0.98, volpe: 0.5, cinghiale: 1.02, orso: 1.45, scheletro: 1.76,
  umano: 1.8, iena: 0.95, re_scheletro: 1.92, mantide: 1.7, fantoccio: 1.9, grifone: 2, toro: 2.4, segugio: 1, arpia: 1.8, cornuto: 2, ogre: 2.7, rapace: 1.5, gigante: 4, scorpione: 1.1, serpente: 1, ragno: 1.4, golem: 2.6, yeti: 2.6,
  spettro: 1.9, cavaliere: 2, cervo: 1.8, lucertola: 0.9, scarabeo: 1.1, demone: 2.2, driade: 1.8, albero: 3.4, corvo: 0.9, fungo: 1.3, tigre: 1.15, scimmia: 1.3, drago_serpente: 2, automa: 2.4, drago: 4.5,
};
const FISSI: Record<string, number> = { giocatore: 2, png: 2.05, pietra: 3.45, bottino: 0.6 }, MARGINE = 0.15;
/** quanto ogni specie è ingrandita: la stessa tabella che usa chi disegna i corpi */ let scale: Record<string, { scala?: number }> = {}, chieste = false;
export function leggiScale() { if (chieste) return; chieste = true; fetch('/modelli/mostri/tinte.json').then((r) => r.json()).then((v) => { scale = v; }).catch(() => { chieste = false; }); }

/** le cose delle missioni, misurate sui modelli; chi non c'è ha ancora la gemma d'oro sospesa della parte A */ const ALTE: Record<string, number> = { manichino: 1.86, bastone: 1.49, manichino_orto: 1.86, manichino_vestito: 1.86, indizio_lanterna: 0.54, traccia_cinghiale: 0.31, biglietto_misure: 0.63, biglietto_registro: 0.63, biglietto_paga: 0.63, carro: 1.7, cassa: 0.67, ceppo: 0.62, gallina_nera: 0.6, indizio: 0.54, resina: 0.69, traccia: 0.31, biglietto: 0.63 }, GEMMA = 1.4;
/** dove sta la scritta di chi è in piedi */
export function sopraTesta(e: Pick<SchedaEntita, 'tipo' | 'modello'>): number {
  if (e.tipo === 'png' && (COSE[e.modello] || ALTE[e.modello])) return (ALTE[e.modello] ?? GEMMA) + MARGINE; // il nome sta appena sopra la cosa, il suo segno sopra il nome (segni-cose.ts)
  if (e.tipo !== 'mostro') return (FISSI[e.tipo] ?? 1.85) + MARGINE; if (e.modello === 'manichino_prova') return 1.86 + MARGINE; const base = MOSTRI.get(e.modello)?.modelloBase ?? '';
  return (BASI[base] ?? 1.6) * (scale[e.modello]?.scala ?? 1) + MARGINE;
}
/** chi cade resta lì, lungo per terra: i suoi numeri scendono con lui */ export const aTerra = (alto: number) => alto * 0.45 + 0.1;
