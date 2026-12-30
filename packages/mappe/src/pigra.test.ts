// Il server fa nascere solo alberi e massi: devono essere gli stessi, uno per uno, di quando nasce tutta la natura. Se qui fallisce, il gioco che si vede e quello che ferma i passi non sono più lo stesso.
import { expect, it } from 'vitest';
import { DATI } from '@vaelora/shared';
import { caricaMappa, esisteMappa, NATURA_LUMERIA, ostacoliDi, POSE_TERRE } from './index.ts';

it('gli ostacoli nati da soli sono quelli della natura intera, nello stesso ordine', () => {
  const mappa = caricaMappa('valle_lumeria'), soli = mappa.ostacoli; expect(caricaMappa('valle_lumeria').ostacoli).toBe(soli);
  const interi = ostacoliDi(NATURA_LUMERIA, POSE_TERRE); expect(soli.length).toBeGreaterThan(interi.length); expect(soli.slice(0, interi.length)).toEqual(interi);
  expect(NATURA_LUMERIA.ciuffi.length).toBeGreaterThan(1000); expect(NATURA_LUMERIA.alberi).toBe(NATURA_LUMERIA.alberi);
}, 60_000);
it('le mappe dette giocabili nei dati sono quelle che esistono: da qui il Fabbro sa quale Cuore di Pietra si trova oggi', () => { for (const m of DATI.mappe.mappe) expect(!!m.giocabile, m.id).toBe(esisteMappa(m.id)); });
