// LA STRADA attorno agli ostacoli: linea diretta se è libera, altrimenti ricerca su una griglia da 1 m. Funzione pura della mappa: stesso
// ingresso, stessa strada. La usano i mostri e può usarla il cammino automatico del giocatore.
import type { MappaSim, Ostacolo, Vec2 } from '@vaelora/protocol';

const CELLA = 8, CAMPIONE = 0.35, SALITA = Math.tan((50 * Math.PI) / 180), ARIA = 0.12;
/** la salita massima di chi cammina da solo, con un margine su quella che ferma l'eroe (1,25), e ogni quanti metri la si guarda */ const DOLCE = 1.1, PASSETTO = 0.1; /* un passo a 60 al secondo: un gradino di 19 cm ferma l'eroe anche se la salita attorno è dolce */
/** metri: sotto questa differenza tra due celle vicine un gradino non c'è di sicuro */ const GRADINO = 0.1;
/** metri: chi guarda i pendii tira il filo al massimo così lontano, perché ogni tratto dritto si riguarda passo per passo */ const FILO = 24;
/** celle esaminate al massimo in una ricerca: circa 25 m attorno */ export const NODI = 1500;
/** i corpi si dividono in taglie: la griglia si calcola una volta per taglia */ const TAGLIE = [0.55, 0.9, 1.7];
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]] as const, OBLIQUO = Math.SQRT2;

export interface OpzioniStrada { /** raggio del corpo */ raggio?: number; /** i mostri non entrano nelle zone sicure */ evitaSicure?: boolean; nodi?: number; /** guarda i pendii anche nei tratti dritti: serve a chi cammina da solo, perché l'eroe su un terrapieno troppo ripido si ferma */ pendii?: boolean }
export interface Strada { /** punti da raggiungere in ordine, l'ultimo è l'arrivo (o il punto più vicino) */ punti: Vec2[]; /** falso se l'arrivo non si raggiunge */ completa: boolean; /** celle esaminate */ costo: number }

export function creaPercorsi(mappa: MappaSim) {
  const N = Math.ceil(mappa.lato), meta = mappa.lato / 2;
  let griglia = new Map<number, Ostacolo[]>(), contati = -1;
  /** 0 = da calcolare, 1 = libera, 2 = chiusa; una tavola per taglia, con e senza zone sicure */
  let tavole = new Map<number, Uint8Array>();
  let g: Float32Array | null = null, padre: Int32Array, visto: Int32Array, alto: Float32Array, giro = 0;
  const chiave = (cx: number, cz: number) => (cx + 4096) * 8192 + cz + 4096;

  function prepara() {
    if (contati === mappa.ostacoli.length) return;
    contati = mappa.ostacoli.length; griglia = new Map(); tavole = new Map();
    for (const o of mappa.ostacoli) {
      const r = (o.f === 'cerchio' ? o.r : Math.hypot(o.mx, o.mz)) + 2;
      for (let cx = Math.floor((o.x - r) / CELLA); cx <= Math.floor((o.x + r) / CELLA); cx++) for (let cz = Math.floor((o.z - r) / CELLA); cz <= Math.floor((o.z + r) / CELLA); cz++) { const k = chiave(cx, cz), l = griglia.get(k); if (l) l.push(o); else griglia.set(k, [o]); }
    }
  }
  function libero(x: number, z: number, raggio: number): boolean {
    if (Math.max(Math.abs(x), Math.abs(z)) > meta - 1 - raggio) return false;
    const l = griglia.get(chiave(Math.floor(x / CELLA), Math.floor(z / CELLA))); if (!l) return true;
    for (const o of l) {
      const dx = x - o.x, dz = z - o.z;
      if (o.f === 'cerchio') { if (dx * dx + dz * dz < (o.r + raggio) ** 2) return false; continue; }
      const c = Math.cos(o.giro), s = Math.sin(o.giro), lx = Math.abs(dx * c - dz * s) - o.mx, lz = Math.abs(dx * s + dz * c) - o.mz;
      if (lx < raggio && lz < raggio && Math.hypot(Math.max(0, lx), Math.max(0, lz)) < raggio) return false;
    }
    return true;
  }
  const sicuro = (x: number, z: number, raggio: number) => mappa.sicure.some((s) => Math.hypot(x - s.x, z - s.z) < s.raggio + raggio);
  /** si può andare dritti da un punto all'altro? */
  function aperta(da: Vec2, a: Vec2, raggio = 0.45, evitaSicure = false): boolean {
    prepara(); if (!griglia.size && !evitaSicure) return true;
    const dx = a.x - da.x, dz = a.z - da.z, n = Math.ceil(Math.hypot(dx, dz) / CAMPIONE);
    for (let i = 1; i <= n; i++) { const x = da.x + (dx * i) / n, z = da.z + (dz * i) / n; if (!libero(x, z, raggio - 0.02) || (evitaSicure && sicuro(x, z, raggio - 0.02))) return false; }
    return true;
  }

  /** ... e senza salite troppo ripide? */
  function piana(da: Vec2, a: Vec2): boolean {
    const dx = a.x - da.x, dz = a.z - da.z, l = Math.hypot(dx, dz), n = Math.ceil(l / PASSETTO); let h = mappa.altezza(da.x, da.z);
    for (let i = 1; i <= n; i++) { const q = mappa.altezza(da.x + (dx * i) / n, da.z + (dz * i) / n); if ((q - h) / (l / n) > DOLCE) return false; h = q; }
    return true;
  }

  function percorso(da: Vec2, a: Vec2, opz: OpzioniStrada = {}): Strada {
    const raggio = opz.raggio ?? 0.45, evita = opz.evitaSicure ?? false, tetto = opz.nodi ?? NODI, salita = opz.pendii ? DOLCE : SALITA, dritta = (p: Vec2, q: Vec2) => aperta(p, q, raggio, evita) && (!opz.pendii || piana(p, q));
    if (dritta(da, a)) return { punti: [{ x: a.x, z: a.z }], completa: true, costo: 0 };
    const t = Math.max(0, TAGLIE.findIndex((r) => r >= raggio)), taglia = TAGLIE[t]!, kt = t * 2 + (evita ? 1 : 0);
    let chiuse = tavole.get(kt); if (!chiuse) tavole.set(kt, (chiuse = new Uint8Array(N * N)));
    if (!g) { g = new Float32Array(N * N); padre = new Int32Array(N * N); visto = new Int32Array(N * N); alto = new Float32Array(N * N); }
    const G = g, C = chiuse, mio = ++giro;   // visto = 2·giro se in lista, 2·giro+1 se chiuso
    const px = (i: number) => (i % N) + 0.5 - meta, pz = (i: number) => Math.floor(i / N) + 0.5 - meta;
    const ok = (i: number) => { if (!C[i]) C[i] = libero(px(i), pz(i), taglia + ARIA) && !(evita && sicuro(px(i), pz(i), taglia)) ? 1 : 2; return C[i] === 1; };
    const quota = (i: number) => { const h = alto[i]!; return h || (alto[i] = mappa.altezza(px(i), pz(i)) || 1e-6); };   // 0 = da calcolare
    /** la cella libera più vicina al punto, entro 3 m */
    const cella = (p: Vec2) => {
      const cx = Math.floor(p.x + meta), cz = Math.floor(p.z + meta); let meglio = -1, dm = Infinity;
      for (let r = 0; r <= 3 && meglio < 0; r++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
        if (Math.max(Math.abs(j), Math.abs(k)) !== r) continue;
        const x = cx + k, z = cz + j; if (x < 0 || z < 0 || x >= N || z >= N) continue;
        const i = z * N + x, d = (px(i) - p.x) ** 2 + (pz(i) - p.z) ** 2; if (d < dm && ok(i)) { dm = d; meglio = i; }
      }
      return meglio;
    };
    const inizio = cella(da), fine = cella(a); if (inizio < 0) return { punti: [], completa: false, costo: 0 };
    /* chi va lontano si accontenta di una strada un filo più lunga, trovata guardando molte meno celle */ const fretta = opz.pendii ? 1.4 : 1;
    const mx = fine < 0 ? a.x : px(fine), mz = fine < 0 ? a.z : pz(fine);
    const stima = (i: number) => { const x = Math.abs(px(i) - mx), z = Math.abs(pz(i) - mz); return x > z ? x + 0.4142 * z : z + 0.4142 * x; };
    // mucchio ordinato per costo stimato; a pari merito vince chi è entrato prima
    const mucchio: { f: number; n: number; i: number }[] = []; let entrati = 0;
    const prima = (p: { f: number; n: number }, q: { f: number; n: number }) => p.f < q.f || (p.f === q.f && p.n < q.n);
    const metti = (i: number, f: number) => { let k = mucchio.length; const e = { f, n: entrati++, i }; mucchio.push(e); while (k > 0) { const p = (k - 1) >> 1; if (!prima(e, mucchio[p]!)) break; mucchio[k] = mucchio[p]!; k = p; } mucchio[k] = e; };
    const togli = () => {
      const cima = mucchio[0]!, e = mucchio.pop()!; if (!mucchio.length) return cima;
      let k = 0; for (;;) { let f = 2 * k + 1; if (f >= mucchio.length) break; if (f + 1 < mucchio.length && prima(mucchio[f + 1]!, mucchio[f]!)) f++; if (!prima(mucchio[f]!, e)) break; mucchio[k] = mucchio[f]!; k = f; }
      mucchio[k] = e; return cima;
    };
    G[inizio] = 0; padre[inizio] = -1; visto[inizio] = mio * 2; metti(inizio, stima(inizio));
    let costo = 0, arrivo = -1, vicino = inizio, dv = stima(inizio);
    while (mucchio.length && costo < tetto) {
      const { i } = togli(); if (visto[i] === mio * 2 + 1) continue;
      visto[i] = mio * 2 + 1; costo++;
      if (i === fine) { arrivo = i; break; }
      const h = stima(i); if (h < dv) { dv = h; vicino = i; }
      const x = i % N, z = Math.floor(i / N);
      for (const [ax, az] of DIR) {
        const nx = x + ax, nz = z + az; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const j = nz * N + nx; if (visto[j] === mio * 2 + 1 || !ok(j)) continue;
        const storto = ax !== 0 && az !== 0; if (storto && (!ok(z * N + nx) || !ok(nz * N + x))) continue;   // niente spigoli tagliati
        const lungo = storto ? OBLIQUO : 1; if ((quota(j) - quota(i)) / lungo > salita) continue;
        const c = G[i]! + lungo; if (visto[j] === mio * 2 && c >= G[j]!) continue;
        if (opz.pendii && quota(j) - quota(i) > GRADINO && !piana({ x: px(i), z: pz(i) }, { x: px(j), z: pz(j) })) continue;   // per ultimo: guardare il terreno costa
        G[j] = c; padre[j] = i; visto[j] = mio * 2; metti(j, c + stima(j) * fretta);
      }
    }
    const celle: Vec2[] = []; for (let i = arrivo >= 0 ? arrivo : vicino; i >= 0; i = padre[i]!) celle.push({ x: px(i), z: pz(i) });
    celle.reverse(); if (arrivo >= 0 && dritta(celle[celle.length - 1]!, a)) celle.push({ x: a.x, z: a.z });
    // tira il filo: tiene solo i punti dove serve girare
    const punti: Vec2[] = []; let qui: Vec2 = da;
    for (let i = 0; i < celle.length; ) { let j = i; while (j + 1 < celle.length && (!opz.pendii || Math.hypot(celle[j + 1]!.x - qui.x, celle[j + 1]!.z - qui.z) < FILO) && dritta(qui, celle[j + 1]!)) j++; qui = celle[j]!; punti.push(qui); i = j + 1; }
    return { punti, completa: arrivo >= 0, costo };
  }
  return { aperta, percorso };
}
export type Percorsi = ReturnType<typeof creaPercorsi>;
