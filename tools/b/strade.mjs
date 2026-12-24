// Dove andare nella Valle durante le prove nel browser: la posizione degli abitanti viene dalla mappa e la strada gira attorno alle case, così le prove non si rompono quando il Borgo cambia.
import { caricaMappa } from '../../packages/mappe/src/index.ts';
import { creaPercorsi } from '../../packages/sim/src/mondo/percorso.ts';

const mappa = caricaMappa('valle_lumeria'), percorsi = creaPercorsi(mappa);
/** il punto davanti a un abitante, a portata di voce */
export function davanti(id, d = 1.6) { const q = mappa.png.find((y) => y.id === id); if (!q) throw new Error('nella mappa non c\'è ' + id); return { x: q.x + Math.sin(q.dir) * d, z: q.z + Math.cos(q.dir) * d }; }
/** il prossimo punto da raggiungere per andare da `da` ad `a` senza sbattere */
export function passoVerso(da, a) { const v = percorsi.percorso(da, a, { nodi: 60000, raggio: 0.55 }); return v.punti.find((q) => Math.hypot(q.x - da.x, q.z - da.z) > 0.6) ?? a; }
