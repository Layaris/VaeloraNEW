// Prima di cominciare si disegna una volta, dietro la schermata di caricamento, tutto quello che può comparire: i mostri della zona (anche mentre sono colpiti),
// altri guerrieri (dello stesso regno, nemici, con il bagliore), una Pietra Mistica, i fasci e i fagotti del bottino, i punti di pesca, il segno d'oro del clic. Così nessun programma della scheda video nasce in battaglia (docs/20.20).
import type * as THREE from 'three';
import mostri from '../../../../dati/mostri.json';
import type { Motore } from '../grafica/motore.ts';
import { dopo } from '../grafica/dopo.ts';
import type { Effetti } from '../effetti/abilita.ts';
import { PietraMistica } from '../effetti/pietra.ts';
import type { Segnali } from '../effetti/segnali.ts';
import type { SchedaEntita } from '@vaelora/protocol';
import type { Cose } from './cose.ts';
import { Creatura, type Corpo } from './creatura.ts';

const RARITA = ['comune', 'fine', 'raro', 'leggendario'] as const;
/** Entro quanti metri un branco si scarica prima di entrare. Se non ce n'è nessuno (nel Borgo) il più vicino arriva a gioco avviato e basta per i programmi: sono gli stessi per tutte le bestie. Gli altri si preparano quando compaiono (Regista), senza fermare il gioco. */
export const ZONA = 60;

export async function provini(motore: Motore, effetti: Effetti, { segnali, cose }: { segnali: Segnali | null; cose: Cose }, dove: THREE.Vector3, altezza: (x: number, z: number) => number, branchi: { x: number; z: number; mostro: string }[], altri: () => Corpo[]) {
  const { scena } = motore, lontano = (b: { x: number; z: number }) => Math.hypot(b.x - dove.x, b.z - dove.z), specie = new Set(branchi.filter((b) => lontano(b) < ZONA).map((b) => b.mostro)), base = new Map(mostri.mostri.map((m) => [m.id, m.modelloBase]));
  const bestie = (await Promise.all([...specie].map((s) => Creatura.crea(s, base.get(s) ?? s).catch(() => null)))).filter((c): c is Creatura => !!c), corpi: THREE.Object3D[] = bestie.map((c) => c.radice);
  const guerrieri = altri(); for (const [i, g] of guerrieri.entries()) { g.nemico?.(i > 0); corpi.push(g.radice); }
  const pietra = new PietraMistica(scena, effetti, altezza, dove.x, dove.z); pietra.radice.traverse((o) => { o.visible = true; }); corpi.push(pietra.radice);
  RARITA.forEach((r, i) => segnali?.bottino(-1 - i, dove.x, dove.z, r)); segnali?.passo(dove.x, dove.z);
  const finte = [['bottino', 'provino'], ['png', 'acqua_provino'], ['png', 'provino']].map(([tipo, modello], i) => ({ id: -1 - i, tipo, modello, nome: '', livello: 1, x: dove.x, z: dove.z, dir: 0, vita: 1, vitaMax: 1 }) as SchedaEntita); for (const s of finte) cose.nasce(s, null);
  for (const c of corpi) { if (c !== pietra.radice) c.position.copy(dove); c.traverse((o) => { o.frustumCulled = false; }); scena.add(c); }
  for (const acceso of [false, true]) { for (const b of bestie) b.provino(acceso); await motore.prepara(); motore.disegna(); }
  for (const c of corpi) scena.remove(c); for (const b of bestie) b.libera(); for (const g of guerrieri) g.libera(); RARITA.forEach((_, i) => segnali?.via(-1 - i)); for (const s of finte) cose.via(s.id); segnali?.aggiorna(1e9); // il segno d'oro si spegne
  if (bestie.length) return; const b = [...branchi].sort((x, y) => lontano(x) - lontano(y))[0]; if (b) dopo(async () => {
    const c = await Creatura.crea(b.mostro, base.get(b.mostro) ?? b.mostro); c.radice.position.set(dove.x, -80, dove.z); c.radice.traverse((o) => { o.frustumCulled = false; });
    for (const acceso of [false, true]) { c.provino(acceso); await motore.prepara(c.radice); } scena.add(c.radice); await new Promise((r) => setTimeout(r, 60)); scena.remove(c.radice); c.libera(); // un fotogramma sotto terra: così nascono anche i programmi dell'ombra
  });
}
