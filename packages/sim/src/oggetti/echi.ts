// Il Fabbro e i Frammenti d'Eco (docs/06.6): metterli in un pezzo, riparare la casella incrinata, toglierli, fonderne tre.
import type { Comando } from '@vaelora/protocol';
import { caselleEco, DATI, frammentoDi, frammentoDopo, INCRINATA, PER_FONDERE, prezzoEstrai, prezzoRipara, vietatoEco } from '@vaelora/shared';
import type { Entita, Mondo } from '../nucleo.ts';
import { conta, copia, leva, metti, origine } from './borsa.ts';
import { battezza, type Esito, no, vicinoA } from './privato.ts';

export function creaEchi(m: Mondo) {
  return (e: Entita, c: Extract<Comando, { t: 'frammento' }>): Esito => {
    if (!vicinoA(m, e, ['fabbro'])) return no('lontano');
    const st = e.g!.stato, b = st.borsa, id = c.frammento ?? '';
    if (c.azione === 'fondi') {
      const dopo = frammentoDopo(id); if (!dopo) return no(frammentoDi(id) ? 'grado_massimo' : 'non_frammento');
      const n = b.map((o) => o && copia(o)); if (conta(n, id) < PER_FONDERE) return no('pochi_frammenti');       // si lavora su una copia: se non ci sta, non cambia niente
      leva(n, id, PER_FONDERE); if (!metti(n, battezza(e, m.s.oggetti.crea(dopo), m.caso))) return no('borsa_piena');
      st.borsa = n; m.sporca(e, 'borsa'); return { ok: true, dati: { azione: c.azione, id: dopo } };
    }
    const o = b[origine(b, c.casella ?? -1)], quale = c.quale ?? 0; if (!o) return no('vuota');
    const caselle = caselleEco(o), dentro = caselle[quale]; if (!caselle.length) return no('senza_caselle'); if (dentro === undefined) return no('fuori');
    const segna = (k: string) => { caselle[quale] = k; if (caselle.some(Boolean)) o.echi = caselle; else delete o.echi; m.sporca(e, 'borsa'); };
    if (c.azione === 'metti') {
      const perche = vietatoEco(o, quale, id); if (perche) return no(perche); if (!conta(b, id)) return no('pochi_frammenti');
      leva(b, id, 1); const riuscito = m.caso.prova(DATI.frammenti.riuscitaInserimento); segna(riuscito ? id : INCRINATA);
      return { ok: true, dati: { azione: c.azione, id, riuscito, uid: o.uid, quale } };
    }
    if (c.azione === 'ripara') {
      if (dentro !== INCRINATA) return no('non_incrinata'); const costo = prezzoRipara(o); if (!m.s.giocatore.aurei(e, -costo)) return no('aurei');
      segna(''); return { ok: true, dati: { azione: c.azione, aurei: -costo, uid: o.uid, quale } };
    }
    if (!frammentoDi(dentro)) return no('casella_vuota'); const costo = prezzoEstrai(o); if (costo === null) return no('estrazione_spenta'); if (st.aurei < costo) return no('aurei');
    const n = b.map((x) => x && copia(x)); if (!metti(n, battezza(e, m.s.oggetti.crea(dentro), m.caso))) return no('borsa_piena');
    m.s.giocatore.aurei(e, -costo); st.borsa = n; const mio = n.find((x) => x?.uid === o.uid)!, resto = caselle.map((k, i) => (i === quale ? '' : k)); if (resto.some(Boolean)) mio.echi = resto; else delete mio.echi;
    m.sporca(e, 'borsa'); return { ok: true, dati: { azione: c.azione, id: dentro, aurei: -costo, uid: o.uid, quale } };
  };
}
