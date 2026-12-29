// Il suolo della carta visto dall'alto, riga per riga: solo conti, niente pagina. Lo usa il lavoratore in disparte (carta-lavoro.ts) o, se manca, la pagina stessa.
// I dati della mappa crescono (ruscello, edifici, boschi): si legge quello che c'è, con un ripiego per quello che manca.
import * as mappe from '@vaelora/mappe';

type Dove = { x: number; z: number; giro: number };
export interface Extra {
  pesiSuolo?(x: number, z: number): [number, number, number]; dalRuscello?(x: number, z: number): number; altezzaTerreno?(x: number, z: number): number;
  POSE?: (Dove & { m: string; s?: number })[]; PINNACOLI?: (Dove & { m: string; s: number })[]; NATURA_LUMERIA?: { alberi: { x: number; z: number; s: number }[]; fondo?: { x: number; z: number; s: number }[]; cespugli: { x: number; z: number; s: number }[]; massi: { x: number; z: number; s: number }[] };
  RUSCELLO?: { da: number; a: number }; ALBERO_GIGANTE?: { x: number; z: number }; FORGIA?: Dove; ROVINA?: Dove;
}
export const extraDi = (id: string): Extra => (id === 'valle_lumeria' ? (mappe as unknown as Extra) : {});
const { rumore, strada, distanzaDalBordo } = mappe, chiaro = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v), stringi = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const RAGGIO_PINNACOLO: Record<string, number> = { a: 30, b: 33, c: 22 };

/** torna una funzione che riempie una riga alla volta, dall'alto in basso (la luce ha bisogno della riga prima) */
export function suolo(id: string, n: number): (y: number, dati: Uint8ClampedArray, da: number) => void {
  if (id === mappe.MAPPA_CRIPTA) { // sottoterra: le stanze, più chiare verso il mezzo, e nero attorno
    const L = mappe.cripta, S = L.SALE_CRIPTA, m = 160 / n, piedi = L.PILASTRI_CRIPTA, orloDi = (r: (typeof S)[number], x: number, z: number) => ('tonda' in r ? r.tonda - Math.hypot(x - L.CENTRO_CUSTODE.x, z - L.CENTRO_CUSTODE.z) : Math.min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z));
    return (y, dati, da) => { const z = (y + 0.5) * m - 80; for (let i = 0; i < n; i++) { const x = (i + 0.5) * m - 80, orlo = Math.max(...S.map((r) => orloDi(r, x, z))), f = rumore(x * 0.6, z * 0.6), giunto = Math.min(Math.abs(x % 2), Math.abs(z % 2)) < 0.16 ? 0.88 : 1, piede = piedi.some(([a, b, r]) => Math.hypot(a - x, b - z) < r), k = orlo > 0 ? (piede ? 62 : (112 + f * 26) * giunto) : orlo > -0.9 ? 168 : 17, j = da + i * 4; dati[j] = k * 1.04; dati[j + 1] = k * 0.98; dati[j + 2] = k * 0.9; dati[j + 3] = 255; } };
  }
  if (id === mappe.MAPPA_SALA) { // la sala di una Compagnia: assi, lastre e muri; le stanze che mancano le copre chi disegna la mappa
    const L = mappe.sala, S = L.STANZE_SALA, m = 96 / n, arredi = [...Object.values(L.ARREDI_SALA), ...Object.values(L.ARREDI_STANZE).flat()] as (readonly number[])[];
    return (y, dati, da) => { const z = (y + 0.5) * m - 48; for (let i = 0; i < n; i++) { const x = (i + 0.5) * m - 48, r = S.find((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1), porta = !r && S.some((q) => 'porta' in q && Math.abs(z - q.porta) < 1.5 && (q.x0 > 0 ? x >= 10 && x <= 12 : x <= -10 && x >= -12)), muro = !r && !porta && S.some((q) => x > q.x0 - 1.1 && x < q.x1 + 1.1 && z > q.z0 - 1.1 && z < q.z1 + 1.1), f = rumore(x * 1.7, z * 1.7), c = [24, 17, 12];
      const colora = (a: number, b: number, d: number, k = 1) => { c[0] = a * k; c[1] = b * k; c[2] = d * k; }; if (muro) colora(196, 176, 142); else if (r || porta) { const pietra = !r || r.id === 'salone' || r.id === 'forgia' || r.id === 'trofei', giunto = pietra ? Math.min(Math.abs(x % 1.6), Math.abs(z % 1.6)) < 0.1 : Math.abs(x % 0.7) < 0.09; if (r?.id === 'addestramento') colora(138, 104, 66, 0.9 + f * 0.2); else if (pietra) colora(120, 110, 96, (giunto ? 0.8 : 1) * (0.9 + f * 0.2)); else colora(132, 92, 54, (giunto ? 0.78 : 1) * (0.9 + f * 0.2)); if (r?.id === 'salone' && Math.abs(x) < 1.6 && z < 13 && z > -11.5) colora(134, 52, 42, Math.abs(x) > 1.3 ? 1.35 : 1); if (arredi.some((a) => Math.abs(x - a[0]!) < a[2]! && Math.abs(z - a[1]!) < a[3]!)) colora(82, 54, 32); if (L.COLONNE_SALA.some((q) => Math.hypot(q.x - x, q.z - z) < 0.6)) colora(196, 176, 142); }
      const j = da + i * 4; dati[j] = c[0]!; dati[j + 1] = c[1]!; dati[j + 2] = c[2]!; dati[j + 3] = 255; } };
  }
  if (id === mappe.MAPPA_TORRI) { // il campo delle Tre Torri: prato, sentieri, ruscello, campi, e quello che ripara; fuori dal prato è bosco
    const T = mappe.torri, m = 256 / n, vicino = (d: number) => stringi(1.2 - d), tondi = [...T.ALBERI.map((a) => ({ ...a, r: 3.4 * a.s, k: [52, 70, 34] })), ...T.MASSI.map((a) => ({ ...a, k: [150, 142, 128] }))], muri = [...T.MURETTI.map((a) => ({ x: a.x, z: a.z, m: a.m, l: 0.7, g: (a.giro * Math.PI) / 180, k: [186, 176, 156] })), ...T.PALI.filter((a) => !a.porta).map((a) => ({ x: a.x, z: a.z, m: 1.8, l: 0.7, g: a.giro, k: [96, 66, 38] }))];
    return (y, dati, da) => { const z = (y + 0.5) * m - 128, qt = tondi.filter((a) => Math.abs(a.z - z) < a.r + 1), qm = muri.filter((a) => Math.abs(a.z - z) < a.m + 1); for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * m - 128, f = rumore(x * 0.19 + 3, z * 0.19) * 0.6 + rumore(x * 0.47, z * 0.47 + 9) * 0.4, fuori = stringi(T.oltreCampo(x, z) / 5), base = Math.min(...T.BASI.map((b) => Math.hypot(b.x - x, b.z - z) - b.raggio)), torre = Math.min(...T.TORRI.map((b) => Math.hypot(b.x - x, b.z - z))), c = [92 + f * 26, 104 + f * 22, 54 + f * 10], su = (q: number[], k: number) => { for (let j = 0; j < 3; j++) c[j]! += (q[j]! - c[j]!) * k; };
      su([170, 140, 98], Math.max(stringi((3.2 - T.dalSentiero(x, z) + f) / 1.6), stringi((1 - base) / 2) * 0.8, stringi((9 - torre) / 2.5) * 0.85)); if (torre > 6) su([84, 126, 132], stringi((4.4 - Math.abs(x - T.centroAcqua(z)) + f) / 1.2)); su([48, 60, 32], fuori * (0.8 + f * 0.2));
      for (const a of qt) su(a.k, vicino((Math.hypot(a.x - x, a.z - z) - a.r) * 1.4 + 1)); for (const a of qm) { const s = Math.sin(a.g), o = Math.cos(a.g), dx = x - a.x, dz = z - a.z; su(a.k, vicino(Math.max(Math.abs(dx * o - dz * s) - a.m, Math.abs(dx * s + dz * o) - a.l) * 1.6 + 1)); }
      const j = da + i * 4; dati[j] = c[0]!; dati[j + 1] = c[1]!; dati[j + 2] = c[2]!; dati[j + 3] = 255; } };
  }
  const mappa = mappe.caricaMappa(id), lato = mappa.lato, m = lato / n, lum = id === 'valle_lumeria', E = extraDi(id), alt = E.altezzaTerreno ?? mappa.altezza, centro = mappa.sicure[0] ?? { x: 0, z: 0, raggio: 40 }, cresta = (a: number, b: number) => 1 - 2 * Math.abs(rumore(a, b) - 0.5);
  const rocce = (E.PINNACOLI ?? []).map((p) => ({ x: p.x, z: p.z, r: (RAGGIO_PINNACOLO[p.m] ?? 28) * p.s })).filter((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) < lato / 2 + p.r); let sopra: Float32Array | null = null;
  return (y, dati, da) => {
    const h = new Float32Array(n), monte = new Float32Array(n), wz = (y + 0.5) * m - lato / 2, vicine = rocce.filter((p) => Math.abs(p.z - wz) < p.r);
    for (let i = 0; i < n; i++) {
      const wx = (i + 0.5) * m - lato / 2; h[i] = alt(wx, wz);
      // monti del bordo e pinnacoli: creste più nette del vero, per leggerli come montagne
      let su = stringi((54 - distanzaDalBordo(wx, wz, lato) + (rumore(wx * 0.05 + 3, wz * 0.05) - 0.5) * 26) / 40), alza = 0; for (const p of vicine) { const d = Math.hypot(wx - p.x, wz - p.z) / p.r + (rumore(wx * 0.16, wz * 0.16) - 0.5) * 0.4; if (d < 1) { const k = stringi((1 - d) * 2.6); su = Math.max(su, k); alza = Math.max(alza, k * 24 + (1 - d) * 10); } }
      monte[i] = su; if (su > 0) h[i] += alza + su * (cresta(wx * 0.042, wz * 0.042 + 5) ** 2 * 20 + cresta(wx * 0.11 + 7, wz * 0.11) * 6 + rumore(wx * 0.4, wz * 0.4) * 1.4);
    }
    for (let i = 0; i < n; i++) {
      const wx = (i + 0.5) * m - lato / 2, dx = (h[i] - (h[i - 1] ?? h[i])) / m, dz = (h[i] - (sopra ? sopra[i] : h[i])) / m, luce = Math.max(0.86 - 0.44 * monte[i], Math.min(1.12 + 0.2 * monte[i], 1 + (dx + dz) * (0.4 + 0.22 * monte[i]))), pend = Math.hypot(dx, dz);
      const macchia = rumore(wx * 0.055 + 40, wz * 0.055), fine = rumore(wx * 0.19 + 3, wz * 0.19) * 0.6 + rumore(wx * 0.47, wz * 0.47 + 9) * 0.4; let terra: number, lastre = 0, ombra = 1;
      if (E.pesiSuolo) { const [e, l, o] = E.pesiSuolo(wx, wz); terra = 1 - e; lastre = l; ombra = 0.55 + 0.45 * o; }
      else { const piazza = Math.max(0, 1 - Math.hypot(wx, wz + 8) / 34), via = lum ? Math.max(0, strada(wx, wz)) * stringi((13 - wz) / 12) : 0; terra = stringi(Math.max(piazza * 2.3 - fine * 0.9, via * 1.25 - fine * 0.55)); }
      const orlo = terra * (1 - terra) * 4, nuda = stringi((rumore(wx * 0.028 + 71, wz * 0.028) * 0.62 + fine * 0.5 - 0.5) * 3.4); let r = 60 + macchia * 34 + fine * 20, g = 68 + macchia * 20 + fine * 15, b = 34 + macchia * 14 + fine * 6; r += (112 - r) * nuda * 0.8; g += (92 - g) * nuda * 0.8; b += (62 - b) * nuda * 0.8;
      const folto = E.NATURA_LUMERIA ? 0 : stringi((macchia - 0.44) * 8) * stringi((rumore(wx * 0.11, wz * 0.11 + 7) - 0.36) * 6) * (1 - terra); r *= 1 - folto * 0.34; g *= 1 - folto * 0.28; b *= 1 - folto * 0.32;
      r += (150 + fine * 18 - r) * terra - orlo * 18; g += (121 + fine * 16 - g) * terra - orlo * 16; b += (84 + fine * 12 - b) * terra - orlo * 12; if (lastre) { const q = lastre * (0.75 + 0.25 * fine); r += (138 - r) * q; g += (130 - g) * q; b += (114 - b) * q; }
      const roccia = stringi(Math.max(0, pend * 1.4 * (1 - monte[i]) - 0.95 + monte[i] * 1.5)); r += (92 + monte[i] * 14 - r) * roccia; g += (84 + monte[i] * 12 - g) * roccia; b += (70 + monte[i] * 10 - b) * roccia;
      let k = luce * (0.9 + fine * 0.2) * ombra * (Math.hypot(wx - centro.x, wz - centro.z) < centro.raggio ? 1.04 : 0.96);
      if (E.dalRuscello) { const R = E.RUSCELLO, capo = R ? stringi((Math.min(wx - R.da, R.a - wx) + 4) / 34) : 1, d = E.dalRuscello(wx, wz) + (rumore(wx * 0.6, wz * 0.6) - 0.5) * 1.1 + (1 - capo) ** 1.5 * 2.7, a = stringi((3.1 - d) * 1.3) * stringi(capo * 2.6), riva = stringi((5 - d) / 1.6) * (1 - a) * stringi(capo * 1.6);
        // alle sorgenti e in fondo si assottiglia e si perde in un prato umido: niente capi tagliati di netto
        const umido = R && capo < 1 ? stringi((9 - E.dalRuscello(wx, wz)) / 9) * stringi((1 - capo) * 1.8) * (0.55 + 0.45 * fine) : 0; if (umido > 0) { r += (52 - r) * umido * 0.62; g += (74 - g) * umido * 0.5; b += (38 - b) * umido * 0.4; } if (riva > 0) { r += (146 - r) * riva * 0.55; g += (130 - g) * riva * 0.5; b += (98 - b) * riva * 0.45; } if (a > 0) { const f = stringi(1 - d / 3), lampo = Math.max(0, cresta(wx * 0.5, wz * 1.1) - 0.86) * 5; r += (66 - f * 34 + lampo * 80 - r) * a; g += (108 - f * 36 + lampo * 70 - g) * a; b += (100 - f * 26 + lampo * 62 - b) * a; k += (1.02 - k) * a; } }
      const j = da + i * 4; dati[j] = chiaro(r * k); dati[j + 1] = chiaro(g * k); dati[j + 2] = chiaro(b * k); dati[j + 3] = 255;
    }
    sopra = h;
  };
}
