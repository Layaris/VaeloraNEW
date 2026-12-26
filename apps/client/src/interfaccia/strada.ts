// Il cammino automatico gira attorno a case, palizzate e rocce. Il gioco sa solo andare dritto verso un punto (azione "vai"): qui si trova la strada
// e gli si dà una svolta alla volta. Prima "Portami lì" si fermava contro la palizzata già al ritorno dalla prima caccia.
import type { MappaSim, Vec2 } from '@vaelora/protocol';
import { creaPercorsi, type Percorsi } from '@vaelora/sim/src/mondo/percorso.ts';
import type { AzioneGioco } from '../contratti.ts';

/** metri: quanto si passa vicino a una svolta; il gioco si ferma un metro prima di ogni meta, quindi la si mette un po' oltre; quanto deve essere vicino l'arrivo; un salto così lungo in un fotogramma è un viaggio */ const SVOLTA = 0.3, OLTRE = 1, ARRIVO = 1.2, SALTO = 12;
/** secondi fermo prima di cercare un'altra strada da dove si è, e quante volte provarci */ const FERMO = 1.6, VOLTE = 3;
/** celle da guardare al massimo: basta per attraversare la valle */ const NODI = 60000;
/** il corpo dell'eroe con un po' d'aria, così non striscia sugli spigoli */ const LARGO = 0.55;

export function creaStrada(manda: (a: AzioneGioco) => void, mappa: () => MappaSim | null, cerca: (m: MappaSim) => Percorsi = creaPercorsi) {
  let P: Percorsi | null = null, di: MappaSim | null = null, punti: Vec2[] = [], arrivo: Vec2 | null = null, io: Vec2 = { x: 0, z: 0 }, fermo = { x: 0, z: 0, t: 0 }, volte = 0, verso: Vec2 = { x: 0, z: 0 };
  const lontano = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.z - b.z);
  /** al prossimo punto: la meta di una svolta sta un metro oltre, così ci si passa sopra e non si taglia lo spigolo */ function vai() { const p = punti[0]!, d = lontano(io, p) || 1, k = punti.length > 1 ? OLTRE : 0; verso = { x: (p.x - io.x) / d, z: (p.z - io.z) / d }; manda({ a: 'vai', x: p.x + verso.x * k, z: p.z + verso.z * k }); }
  /** arrivato alla svolta, o già oltre */ const passata = (p: Vec2) => lontano(io, p) < SVOLTA || (lontano(io, p) < 2 && (io.x - p.x) * verso.x + (io.z - p.z) * verso.z > 0);
  function trova(a: Vec2) { const m = mappa(); if (!m) { punti = [a]; return; } if (m !== di) { di = m; P = cerca(m); } const v = P!.percorso(io, a, { nodi: NODI, raggio: LARGO, pendii: true }).punti; punti = v.length ? v : [a]; }
  const via = {
    /** sta portando qualcuno da qualche parte */ get attiva() { return arrivo !== null; },
    va(x: number, z: number) { arrivo = { x, z }; volte = 0; fermo = { ...io, t: 0 }; trova(arrivo); vai(); },
    /** chi gioca ha preso i comandi, o è successo altro: non si dà più nessuna svolta */ lascia() { arrivo = null; punti = []; },
    /** ... e l'eroe si ferma dov'è */ ferma() { if (!arrivo) return; via.lascia(); manda({ a: 'vai', x: io.x, z: io.z }); },
    /** a ogni fotogramma, con la posizione vera dell'eroe */ ogni(dt: number, qui: Vec2) {
      const saltato = lontano(io, qui) > SALTO; io = { x: qui.x, z: qui.z }; if (!arrivo) return; if (saltato) return via.lascia(); // cambio di posto: la strada di prima non vale più
      if (punti.length > 1 && passata(punti[0]!)) { punti.shift(); vai(); } else if (punti.length === 1 && lontano(io, punti[0]!) < ARRIVO) return via.lascia();
      if (lontano(io, fermo) > 0.8) fermo = { ...io, t: 0 }; else if ((fermo.t += dt) > FERMO) { if (++volte > VOLTE) return via.lascia(); fermo = { ...io, t: 0 }; trova(arrivo); vai(); }
    },
  };
  return via;
}
