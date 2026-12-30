// IL LIBRO DELLE CREATURE: conta gli abbattuti di ogni specie e, quando una zona è completa, dà il suo titolo. Nessuna forza. Spento finché dati/creature.json non dice altro.
import { libroAcceso, MOSTRI, segniDi, soglieDi, zonaDelLibro } from '@vaelora/shared';
import type { Mondo, Sistema } from '../nucleo.ts';

export function creaLibro(m: Mondo): Sistema {
  /* arriva a chi ha diritto al bottino e ai compagni vicini, come per gli incarichi */
  m.quando('abbattuto', ({ chi, cosa }) => {
    if (!libroAcceso() || !cosa.m || !chi.g) return; const id = cosa.m.dato, z = zonaDelLibro(id), st = chi.g.stato; if (!z) return;
    const l = (st.creature ??= {}), prima = l[id] ?? 0; if (prima >= soglieDi(id).at(-1)!) return; /* pagina piena: non si conta più, il salvataggio resta piccolo */
    l[id] = prima + 1; m.sporca(chi, 'creature'); const segni = segniDi(id, prima + 1); if (segni === segniDi(id, prima)) return;
    m.manda({ t: 'annuncio', chiave: segni === 1 ? 'creature.segno1' : segni === 2 ? 'creature.segno2' : 'creature.segno3', valori: { mostro: MOSTRI.get(id)!.nome } }, { solo: chi.id });
    for (const [t, basta] of [[z.incontrati, 1], [z.studiati, 3]] as const) if (segni >= basta && !st.titoli?.includes(t) && z.pagine.every((k) => segniDi(k, l[k] ?? 0) >= basta)) { (st.titoli ??= []).push(t); m.sporca(chi, 'titoli'); m.manda({ t: 'annuncio', chiave: 'creature.titolo_vinto', valori: { titolo: 'titolo.' + t } }, { solo: chi.id }); }
  });
  return {};
}
