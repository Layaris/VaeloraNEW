// Il cammino automatico gira attorno a case, palizzate e rocce. Il gioco sa solo andare dritto verso un punto (azione "vai"): qui si trova la strada
// e gli si dà una svolta alla volta. Prima "Portami lì" si fermava contro la palizzata già al ritorno dalla prima caccia.
import type { MappaSim, Vec2 } from '@vaelora/protocol';
import { creaPercorsi, type Percorsi, type Viaggio } from '@vaelora/sim/src/mondo/percorso.ts';
import type { AzioneGioco } from '../contratti.ts';

/** metri: quanto si passa vicino a una svolta; il gioco si ferma un metro prima di ogni meta, quindi la si mette un po' oltre; quanto deve essere vicino l'arrivo; un salto così lungo in un fotogramma è un viaggio */ const SVOLTA = 0.3, OLTRE = 1, ARRIVO = 1.2, SALTO = 12;
/** secondi fermo prima di cercare un'altra strada da dove si è, e quante volte provarci */ const FERMO = 1.6, VOLTE = 3;
/** millisecondi: quanto si cerca subito al tocco (quasi tutte le strade ci stanno), e quanto a ogni fotogramma se è lunga: il gioco non si ferma mai (un pezzo del fotogramma, mai meno del primo numero né più del secondo) */ const SUBITO = 14, A_PEZZI = [14, 60] as const; /** ... ma al tocco almeno questi blocchi di 64 celle, anche su un telefono lento: chi va vicino parte subito */ const BLOCCHI = 60;
/** il corpo dell'eroe con un po' d'aria, così non striscia sugli spigoli */ const LARGO = 0.55;
/** per uscire da un angolo stretto: il corpo vero dell'eroe (0,38 m; chi striscia contro un muro è proprio lì), passi di 35 cm, fino a 9 metri */ const STRETTO = 0.39, FITTO = 0.35, USCITA = 9; /** celle: da un posto chiuso se ne vedono meno di così */ const CHIUSO = 400; /** mentre nessuno chiede niente si guardano le strade lunghe, un filo per fotogramma: dopo, da ogni capo della mappa si parte subito. Secondi prima di cominciare, millisecondi per fotogramma, fotogramma oltre il quale si lascia perdere, metri tra una meta e l'altra */ const RODAGGIO = { dopo: 6, ms: 2, lento: 0.04, tra: 170 };
/** metri entro cui ci si parla, con un po' di margine (PORTATA_MANO in hud.ts è 4,2) */ const VOCE = 3.5;

export function creaStrada(manda: (a: AzioneGioco) => void, mappa: () => MappaSim | null, cerca: (m: MappaSim) => Percorsi = creaPercorsi) {
  let P: Percorsi | null = null, di: MappaSim | null = null, punti: Vec2[] = [], arrivo: Vec2 | null = null, io: Vec2 = { x: 0, z: 0 }, fermo = { x: 0, z: 0, t: 0 }, volte = 0, verso: Vec2 = { x: 0, z: 0 }, cercando: Viaggio | null = null, inMoto = false;
  const lontano = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.z - b.z);
  /** al prossimo punto: la meta di una svolta sta un metro oltre, così ci si passa sopra e non si taglia lo spigolo */ function vai() { const p = punti[0]!, d = lontano(io, p) || 1, k = punti.length > 1 ? OLTRE : 0; verso = { x: (p.x - io.x) / d, z: (p.z - io.z) / d }; manda({ a: 'vai', x: p.x + verso.x * k, z: p.z + verso.z * k }); }
  /** arrivato alla svolta, o già oltre */ const passata = (p: Vec2) => lontano(io, p) < SVOLTA || (lontano(io, p) < 2 && (io.x - p.x) * verso.x + (io.z - p.z) * verso.z > 0);
  const strada = (da: Vec2, a: Vec2, nodi: number) => P!.percorso(da, a, { nodi, raggio: LARGO, pendii: true });
  /** un posto da cui, sulla griglia larga, non si esce: dietro un banco, dentro la fucina. Costa poche celle saperlo; cercare una strada fin là dentro ne costerebbe decine di migliaia */ const chiuso = (p: Vec2, altrove: Vec2) => { const v = strada(p, altrove, CHIUSO); return !v.completa && v.costo < CHIUSO; };
  /** le strade ancora da guardare a vuoto, e quella che si sta guardando */ let mete: Vec2[] | null = null, prova: Viaggio | null = null, calma = 0;
  /** una mappa nuova: fogli nuovi */ const apre = (m: MappaSim) => { if (m !== di) { di = m; P = cerca(m); mete = null; prova = null; calma = 0; } };
  /** quello che si sa già (l'uscita da un angolo stretto) e dove si va: il resto lo trova la ricerca */ let testa: Vec2[] = [], fine: Vec2 = { x: 0, z: 0 };
  function trova(a: Vec2) {
    const m = mappa(); cercando = null; punti = []; if (!m) { punti = [a]; return vai(); } apre(m); fine = davanti(a); testa = chiuso(io, fine) ? esci(fine) ?? [] : [];
    cercando = P!.viaggio(testa.at(-1) ?? io, fine, { raggio: LARGO }); prosegui(SUBITO, BLOCCHI);
  }
  /** ancora un po' di ricerca; quando la strada c'è, si parte */
  function prosegui(ms: number, almeno = 0) { const t = performance.now(), v = cercando!.avanza(() => --almeno < 0 && performance.now() - t > ms); if (!v) return; cercando = null; punti = [...testa, ...v.punti]; if (!punti.length) punti = [fine]; fermo = { ...io, t: 0 }; vai(); }
  /** chi sta dietro un banco si raggiunge da davanti: il posto aperto più vicino, sempre a portata di voce */
  function davanti(a: Vec2): Vec2 {
    if (!chiuso(a, io)) return a; for (let r = 1; r <= VOCE; r += 0.5) for (let k = 0; k < 12; k++) { const g = (k / 12) * Math.PI * 2 + Math.atan2(io.x - a.x, io.z - a.z), p = { x: a.x + Math.sin(g) * r, z: a.z + Math.cos(g) * r }; if (P!.aperta(p, { x: p.x + 0.01, z: p.z }, LARGO + 0.1) && !chiuso(p, io)) return p; } return a;
  }
  /** da un angolo stretto la griglia larga non vede l'uscita: si cerca attorno a passi piccoli, con il corpo vero, il primo punto da cui una strada c'è */
  function esci(a: Vec2): Vec2[] | null {
    const n = Math.ceil(USCITA / FITTO), lato = 2 * n + 1, padre = new Int32Array(lato * lato).fill(-2), punto = (i: number): Vec2 => ({ x: io.x + ((i % lato) - n) * FITTO, z: io.z + (Math.floor(i / lato) - n) * FITTO }), fila = [n * lato + n], provate = new Set<string>(); padre[fila[0]!] = -1;
    for (let k = 0; k < fila.length; k++) {
      const i = fila[k]!, p = punto(i), cella = `${Math.floor(p.x)},${Math.floor(p.z)}`; // una prova per ogni metro
      if (k && !provate.has(cella) && P!.aperta(p, { x: p.x + 0.01, z: p.z }, LARGO + 0.1)) { provate.add(cella); if (!chiuso(p, a)) { const giro: Vec2[] = [], tese: Vec2[] = []; for (let j = i; j >= 0; j = padre[j]!) giro.unshift(punto(j)); let da: Vec2 = io; for (let j = 1; j < giro.length; ) { let q = j; while (q + 1 < giro.length && P!.aperta(da, giro[q + 1]!, STRETTO + 0.04)) q++; da = giro[q]!; tese.push(da); j = q + 1; } return tese.length ? tese : [p]; } }
      const x = i % lato, z = Math.floor(i / lato); for (const [ax, az] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) { const nx = x + ax, nz = z + az, j = nz * lato + nx; if (nx < 0 || nz < 0 || nx >= lato || nz >= lato || padre[j] !== -2 || !P!.aperta(p, punto(j), STRETTO)) continue; padre[j] = i; fila.push(j); }
    }
    return null;
  }
  function rodaggio(dt: number) {
    const m = mappa(); if (!m || dt > RODAGGIO.lento || (calma += dt) < RODAGGIO.dopo) return; apre(m);
    if (!mete) { mete = []; for (const b of m.branchi) if (mete.every((q) => lontano(q, b) > RODAGGIO.tra)) mete.push({ x: b.x, z: b.z }); }
    if (!prova) { const a = mete.pop(); if (!a) return; prova = P!.viaggio(m.nascita, a, { raggio: LARGO }); } const t = performance.now(); if (prova.avanza(() => performance.now() - t > RODAGGIO.ms)) prova = null;
  }
  const via = {
    /** sta portando qualcuno da qualche parte */ get attiva() { return arrivo !== null; },
    va(x: number, z: number) { arrivo = { x, z }; volte = 0; fermo = { ...io, t: 0 }; trova(arrivo); if (cercando && inMoto) manda({ a: 'vai', x: io.x, z: io.z }); /* mentre si cerca non si continua verso la meta di prima */ },
    /** chi gioca ha preso i comandi, o è successo altro: non si dà più nessuna svolta */ lascia() { arrivo = null; punti = []; cercando = null; },
    /** ... e l'eroe si ferma dov'è */ ferma() { if (!arrivo) return; via.lascia(); manda({ a: 'vai', x: io.x, z: io.z }); },
    /** a ogni fotogramma, con la posizione vera dell'eroe */ ogni(dt: number, qui: Vec2, lotta = false) {
      const saltato = lontano(io, qui) > SALTO; inMoto = !saltato && lontano(io, qui) > 0.001; io = { x: qui.x, z: qui.z }; if (!arrivo) { if (lotta) { calma = 0; return; } /* mentre si combatte non si guardano strade: erano 20 millisecondi in un fotogramma solo, e altri 2 in tutti quelli dopo */ return rodaggio(dt); } if (saltato) return via.lascia(); // cambio di posto: la strada di prima non vale più
      if (cercando) return prosegui(Math.min(A_PEZZI[1], Math.max(A_PEZZI[0], dt * 600)));
      if (punti.length > 1 && passata(punti[0]!)) { punti.shift(); vai(); } else if (punti.length === 1 && lontano(io, punti[0]!) < ARRIVO) return via.lascia();
      if (lontano(io, fermo) > 0.8) fermo = { ...io, t: 0 }; else if ((fermo.t += dt) > FERMO) { if (++volte > VOLTE) return via.lascia(); fermo = { ...io, t: 0 }; trova(arrivo); }
    },
  };
  return via;
}
