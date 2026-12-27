// LA STRADA attorno agli ostacoli: linea diretta se è libera, altrimenti ricerca su una griglia da 1 m. Funzione pura della mappa: stesso
// ingresso, stessa strada. La usano i mostri e può usarla il cammino automatico del giocatore.
import type { MappaSim, Ostacolo, Vec2 } from '@vaelora/protocol';

const CELLA = 8, CAMPIONE = 0.35, SALITA = Math.tan((50 * Math.PI) / 180), ARIA = 0.12;
/** la salita massima di chi cammina da solo, con un margine su quella che ferma l'eroe (1,25), e ogni quanti metri la si guarda */ const DOLCE = 1.1, PASSETTO = 0.1; /* un passo a 60 al secondo: un gradino di 19 cm ferma l'eroe anche se la salita attorno è dolce */
/** metri: il passo svelto, e quanto può cambiare la salita da un passo all'altro prima di guardarci da vicino */ const QUARTO = 0.25, BRUSCO = 0.04;
/** metri: sotto questa differenza tra due celle vicine un gradino non c'è di sicuro */ const GRADINO = 0.1;
/** metri: chi guarda i pendii tira il filo al massimo così lontano, perché ogni tratto dritto si riguarda passo per passo */ const FILO = 24;
/** celle esaminate al massimo in una ricerca: circa 25 m attorno */ export const NODI = 1500;
/** i corpi si dividono in taglie: la griglia si calcola una volta per taglia */ const TAGLIE = [0.55, 0.9, 1.7];
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]] as const, OBLIQUO = Math.SQRT2;

export interface OpzioniStrada { /** raggio del corpo */ raggio?: number; /** i mostri non entrano nelle zone sicure */ evitaSicure?: boolean; nodi?: number; /** guarda i pendii anche nei tratti dritti: serve a chi cammina da solo, perché l'eroe su un terrapieno troppo ripido si ferma */ pendii?: boolean }
export interface Strada { /** punti da raggiungere in ordine, l'ultimo è l'arrivo (o il punto più vicino) */ punti: Vec2[]; /** falso se l'arrivo non si raggiunge */ completa: boolean; /** celle esaminate */ costo: number }

/** quanto si punta dritti alla meta: la strada viene al massimo di qualche passo più lunga, e si guarda la metà delle celle. Chi va vicino invece prende la più corta */ const FRETTA = 2.5, CALMA = 1.4, VICINO = 150;
/** celle guardate al massimo per un viaggio lungo, e quante ancora quando si è capito che l'arrivo è chiuso tutt'attorno */ const NODI_VIAGGIO = 250000, NODI_CHIUSO = 20000;
export interface Viaggio { /** continua a cercare finché `basta` non dice di sì; torna la strada quando c'è, altrimenti null: si riprende al prossimo fotogramma */ avanza(basta?: () => boolean): Strada | null }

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

  /** come `piana`, ma svelta: su un pendio liscio si guarda ogni 25 cm; dove la salita cambia di colpo (può esserci un gradino) si riguarda passo per passo */
  function pianaSvelta(da: Vec2, a: Vec2, h0?: number, h1?: number): boolean {
    const dx = a.x - da.x, dz = a.z - da.z, l = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(l / QUARTO)), k = l / n; let h = h0 ?? mappa.altezza(da.x, da.z), prima = NaN;
    for (let i = 1; i <= n; i++) {
      const q = i === n && h1 !== undefined ? h1 : mappa.altezza(da.x + (dx * i) / n, da.z + (dz * i) / n), su = q - h; if (su / k > DOLCE) return false;
      if (Math.abs(su - prima) > BRUSCO && !piana({ x: da.x + (dx * (i - 2)) / n, z: da.z + (dz * (i - 2)) / n }, { x: da.x + (dx * i) / n, z: da.z + (dz * i) / n })) return false; h = q; prima = su;
    }
    return true;
  }

  function percorso(da: Vec2, a: Vec2, opz: OpzioniStrada = {}): Strada {
    const raggio = opz.raggio ?? 0.45, evita = opz.evitaSicure ?? false, tetto = opz.nodi ?? NODI, salita = opz.pendii ? DOLCE : SALITA, dritta = (p: Vec2, q: Vec2) => aperta(p, q, raggio, evita) && (!opz.pendii || piana(p, q));
    if (dritta(da, a)) return { punti: [{ x: a.x, z: a.z }], completa: true, costo: 0 };
    const t = Math.max(0, TAGLIE.findIndex((r) => r >= raggio)), taglia = TAGLIE[t]!, kt = t * 2 + (evita ? 1 : 0);
    let chiuse = tavole.get(kt); if (!chiuse) tavole.set(kt, (chiuse = new Uint8Array(N * N)));
    if (!g) { g = new Float32Array(N * N); padre = new Int32Array(N * N); visto = new Int32Array(N * N); alto = new Float32Array(N * N); }
    const G = g, C = chiuse, mio = ++giro;   // visto = 4·giro se in lista, 4·giro+1 se chiuso: la stessa numerazione di viaggio, che usa gli stessi fogli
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
    G[inizio] = 0; padre[inizio] = -1; visto[inizio] = mio * 4; metti(inizio, stima(inizio));
    let costo = 0, arrivo = -1, vicino = inizio, dv = stima(inizio);
    while (mucchio.length && costo < tetto) {
      const { i } = togli(); if (visto[i] === mio * 4 + 1) continue;
      visto[i] = mio * 4 + 1; costo++;
      if (i === fine) { arrivo = i; break; }
      const h = stima(i); if (h < dv) { dv = h; vicino = i; }
      const x = i % N, z = Math.floor(i / N);
      for (const [ax, az] of DIR) {
        const nx = x + ax, nz = z + az; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const j = nz * N + nx; if (visto[j] === mio * 4 + 1 || !ok(j)) continue;
        const storto = ax !== 0 && az !== 0; if (storto && (!ok(z * N + nx) || !ok(nz * N + x))) continue;   // niente spigoli tagliati
        const lungo = storto ? OBLIQUO : 1; if ((quota(j) - quota(i)) / lungo > salita) continue;
        const c = G[i]! + lungo; if (visto[j] === mio * 4 && c >= G[j]!) continue;
        if (opz.pendii && quota(j) - quota(i) > GRADINO && !piana({ x: px(i), z: pz(i) }, { x: px(j), z: pz(j) })) continue;   // per ultimo: guardare il terreno costa
        G[j] = c; padre[j] = i; visto[j] = mio * 4; metti(j, c + stima(j) * fretta);
      }
    }
    const celle: Vec2[] = []; for (let i = arrivo >= 0 ? arrivo : vicino; i >= 0; i = padre[i]!) celle.push({ x: px(i), z: pz(i) });
    celle.reverse(); if (arrivo >= 0 && dritta(celle[celle.length - 1]!, a)) celle.push({ x: a.x, z: a.z });
    // tira il filo: tiene solo i punti dove serve girare
    const punti: Vec2[] = []; let qui: Vec2 = da;
    for (let i = 0; i < celle.length; ) { let j = i; while (j + 1 < celle.length && (!opz.pendii || Math.hypot(celle[j + 1]!.x - qui.x, celle[j + 1]!.z - qui.z) < FILO) && dritta(qui, celle[j + 1]!)) j++; qui = celle[j]!; punti.push(qui); i = j + 1; }
    return { punti, completa: arrivo >= 0, costo };
  }

  /** da una cella a quella accanto, passo per passo: 1 = si passa, 2 = troppo ripido, 0 = mai guardato. Una scala non cambia: la si guarda una volta sola */ let gradini: Uint8Array | null = null;
  /** LA STRADA LUNGA di chi cammina da solo, da un capo all'altro della mappa. Si cerca da tutte e due le parti finché le due macchie si toccano: chi sta su un'altura con un solo sentiero
   *  si trova così anche da lontano, mentre partendo solo da sotto si guardava mezza valle senza arrivarci. E si cerca a pezzi, un po' per fotogramma, perché il gioco non si fermi. */
  function viaggio(da: Vec2, a: Vec2, opz: { raggio?: number; nodi?: number } = {}): Viaggio {
    const raggio = opz.raggio ?? 0.55, tetto = opz.nodi ?? NODI_VIAGGIO, dritta = (p: Vec2, q: Vec2) => aperta(p, q, raggio) && pianaSvelta(p, q); let esito: Strada | null = null; const peso = Math.hypot(a.x - da.x, a.z - da.z) < VICINO ? CALMA : FRETTA;
    if (Math.hypot(a.x - da.x, a.z - da.z) < 4 * FILO && dritta(da, a)) esito = { punti: [{ x: a.x, z: a.z }], completa: true, costo: 0 }; else prepara();
    const t = Math.max(0, TAGLIE.findIndex((r) => r >= raggio)), taglia = TAGLIE[t]!, kt = t * 2; let C = tavole.get(kt)!; if (!C) tavole.set(kt, (C = new Uint8Array(N * N)));
    if (!g) { g = new Float32Array(N * N); padre = new Int32Array(N * N); visto = new Int32Array(N * N); alto = new Float32Array(N * N); } gradini ??= new Uint8Array(N * N * 2);
    const G = g, S = gradini, px = (i: number) => (i % N) + 0.5 - meta, pz = (i: number) => Math.floor(i / N) + 0.5 - meta, punto = (i: number): Vec2 => ({ x: px(i), z: pz(i) });
    const ok = (i: number) => { if (!C[i]) C[i] = libero(px(i), pz(i), taglia + ARIA) ? 1 : 2; return C[i] === 1; }, quota = (i: number) => alto[i] || (alto[i] = mappa.altezza(px(i), pz(i)) || 1e-6);
    /** si sale da i a j? d = la direzione da i a j. Due bit per direzione, otto direzioni: due byte per cella */
    const sale = (i: number, j: number, d: number) => { const k = i * 2 + (d >> 2), b = (d & 3) * 2, v = (S[k]! >> b) & 3; if (v) return v === 1; const su = quota(j) - quota(i), si = su / (d > 3 ? OBLIQUO : 1) <= DOLCE && (su <= GRADINO || pianaSvelta(punto(i), punto(j), quota(i), quota(j))); S[k]! |= (si ? 1 : 2) << b; return si; };
    const cella = (p: Vec2) => { const cx = Math.floor(p.x + meta), cz = Math.floor(p.z + meta); let meglio = -1, dm = Infinity; for (let r = 0; r <= 3 && meglio < 0; r++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) { const x = cx + k, z = cz + j; if (Math.max(Math.abs(j), Math.abs(k)) !== r || x < 0 || z < 0 || x >= N || z >= N) continue; const i = z * N + x, d = (px(i) - p.x) ** 2 + (pz(i) - p.z) ** 2; if (d < dm && ok(i)) { dm = d; meglio = i; } } return meglio; };
    /** le due macchie: 0 parte da dove si è, 1 dall'arrivo. visto = 4·giro + 2·macchia, +1 se la cella è chiusa */
    const mucchi: { f: number; n: number; i: number }[][] = [[], []], capi = esito ? [-1, -1] : [cella(da), cella(a)]; let mio = 0, entrati = 0, costo = 0, vicino = capi[0]!, dv = Infinity, limite = tetto, giunta: [number, number] | null = null, celle: Vec2[] | null = null, tese: Vec2[] = [], qui: Vec2 = da, k0 = 0;
    const stima = (i: number, m: number) => { const q = m ? da : a, x = Math.abs(px(i) - q.x), z = Math.abs(pz(i) - q.z); return x > z ? x + 0.4142 * z : z + 0.4142 * x; }, prima = (p: { f: number; n: number }, q: { f: number; n: number }) => p.f < q.f || (p.f === q.f && p.n < q.n);
    const metti = (h: { f: number; n: number; i: number }[], i: number, f: number) => { let k = h.length; const e = { f, n: entrati++, i }; h.push(e); while (k > 0) { const p = (k - 1) >> 1; if (!prima(e, h[p]!)) break; h[k] = h[p]!; k = p; } h[k] = e; };
    const togli = (h: { f: number; n: number; i: number }[]) => { const cima = h[0]!, e = h.pop()!; if (!h.length) return cima; let k = 0; for (;;) { let f = 2 * k + 1; if (f >= h.length) break; if (f + 1 < h.length && prima(h[f + 1]!, h[f]!)) f++; if (!prima(h[f]!, e)) break; h[k] = h[f]!; k = f; } h[k] = e; return cima; };
    function inizia() { mio = ++giro; entrati = costo = 0; giunta = celle = null; tese = []; qui = da; k0 = 0; mucchi[0] = []; mucchi[1] = []; for (const m of [1, 0]) { const i = capi[m]!; if (i < 0) continue; if (m === 0 && visto[i]! >> 2 === mio) { giunta = [i, i]; padre[i] = -1; continue; } G[i] = 0; padre[i] = -1; visto[i] = mio * 4 + m * 2; metti(mucchi[m]!, i, stima(i, m)); } }
    /** apre una cella della macchia m; true se le due macchie si sono toccate */
    function apre(m: number): boolean {
      const { i } = togli(mucchi[m]!), chiusa = mio * 4 + m * 2 + 1; if (visto[i] === chiusa) return false; visto[i] = chiusa; costo++; if (!m) { const h = stima(i, 0); if (h < dv) { dv = h; vicino = i; } }
      const x = i % N, z = Math.floor(i / N);
      for (let d = 0; d < 8; d++) {
        const [ax, az] = DIR[d]!, nx = x + ax, nz = z + az; if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue; const j = nz * N + nx; if (visto[j] === chiusa || !ok(j)) continue; if (d > 3 && (!ok(z * N + nx) || !ok(nz * N + x))) continue;
        const c = G[i]! + (d > 3 ? OBLIQUO : 1), mia = visto[j]! >> 1 === mio * 2 + m; if (mia && c >= G[j]!) continue; if (!(m ? sale(j, i, d ^ 2) : sale(i, j, d))) continue; // dalla parte dell'arrivo si guarda al contrario: chi cammina va da j a i
        if (!mia && visto[j]! >> 2 === mio) { giunta = m ? [j, i] : [i, j]; return true; } G[j] = c; padre[j] = i; visto[j] = mio * 4 + m * 2; metti(mucchi[m]!, j, c + stima(j, m) * peso);
      }
      return false;
    }
    function raccogli() { celle = []; const v = giunta?.[0] ?? vicino; for (let i = v; i >= 0; i = padre[i]!) celle.push(punto(i)); celle.reverse(); if (giunta && giunta[1] !== giunta[0]) for (let i = giunta[1]; i >= 0; i = padre[i]!) celle.push(punto(i)); if (giunta && dritta(celle.at(-1)!, a)) celle.push({ x: a.x, z: a.z }); }
    if (!esito) inizia();
    return { avanza(basta = () => false) {
      if (esito) return esito; if (capi[0]! < 0) return (esito = { punti: [], completa: false, costo: 0 }); if (mio !== giro) inizia(); // un'altra ricerca ha usato gli stessi fogli: si ricomincia
      for (let n = 0; !celle; n++) {
        if (giunta || !mucchi[0]!.length || costo >= limite) { raccogli(); break; } if (n && n % 64 === 0 && basta()) return null;
        if (!apre(0) && mucchi[1]!.length && !apre(1) && !mucchi[1]!.length) limite = Math.min(limite, costo + NODI_CHIUSO); if (capi[1]! < 0) limite = Math.min(limite, NODI_CHIUSO);
      }
      // tira il filo: da ogni punto al più lontano che si raggiunge dritto, provando prima lontano
      const tutte = celle!; while (k0 < tutte.length) { let j = k0; for (let l = Math.min(tutte.length - 1 - k0, Math.floor(FILO)); l > 0; l = Math.floor(l * 0.7)) if (dritta(qui, tutte[k0 + l]!)) { j = k0 + l; break; } qui = tutte[j]!; tese.push(qui); k0 = j + 1; if (k0 < tutte.length && basta()) return null; }
      return (esito = { punti: tese, completa: !!giunta, costo });
    } };
  }
  return { aperta, percorso, viaggio };
}
export type Percorsi = ReturnType<typeof creaPercorsi>;
