// Musica originale, scritta come partitura e suonata dal vivo con i nostri strumenti.
// Ogni brano ha 4 strati sullo stesso orologio (base, melodia, ritmo, pericolo): si aprono e si chiudono senza fermare niente.
import { creaCaso, type Caso } from '@vaelora/shared';

export type Strato = 'base' | 'melodia' | 'ritmo' | 'pericolo';
export const STRATI: Strato[] = ['base', 'melodia', 'ritmo', 'pericolo'];
/** t in battiti dall'inizio della battuta; semi = semitoni dal La 440; dur in battiti */
export interface Nota { t: number; strato: Strato; con: string; semi?: number; dur: number; vol: number; lato?: number }
export interface Brano { bpm: number; battute: number; battuta(n: number, giro: number): Nota[] }

// Scala pentatonica di Re (Re Mi Fa# La Si): grado 0 = Re4. Il tema di Vaelora sono 8 note: La Re Mi Si · La Fa# Mi La.
const SCALA = [0, 2, 4, 7, 9];
const semi = (g: number) => -7 + SCALA[((g % 5) + 5) % 5] + 12 * Math.floor(g / 5);
type Frase = [grado: number, durata: number][];
const TEMA_A: Frase = [[3, 1], [5, 0.5], [6, 0.5], [4, 2], [3, 1], [2, 0.5], [1, 0.5], [3, 2]];
const TEMA_B: Frase = [[3, 1], [5, 0.5], [6, 0.5], [7, 2], [6, 1], [5, 0.5], [4, 0.5], [5, 2]];
const PONTE_A: Frase = [[7, 1.5], [6, 0.5], [5, 1], [4, 1], [6, 1.5], [5, 0.5], [3, 2]];
const PONTE_B: Frase = [[4, 1], [5, 1], [3, 0.5], [2, 0.5], [1, 1], [2, 1], [3, 0.5], [1, 0.5], [0, 2]];
const VALLE_A: Frase = [[4, 2], [5, 1], [6, 1], [4, 3], [-9, 1], [3, 1.5], [2, 0.5], [1, 2], [-1, 4]];
const VALLE_B: Frase = [[6, 2], [7, 1], [6, 1], [5, 1.5], [4, 0.5], [3, 2], [4, 1], [2, 1], [1, 1], [2, 1], [-1, 4]];

/** gradi degli accordi, dal basso */
const ACC = { re: [0, 3, 5, 7], si: [-1, 2, 4, 5], mi: [1, 4, 6, 8], la: [-2, 1, 3, 6], fa: [2, 4, 7, 9] } as const;
type Acc = keyof typeof ACC;
const BASSO: Record<Acc, number> = { re: -10, si: -11, mi: -9, la: -12, fa: -8 };

/** mette una frase lunga più battute dentro la battuta giusta */
function voce(frase: Frase, dalla: number, con: string, vol: number, lato: number, strato: Strato = 'melodia', ottava = 0): Nota[] {
  const r: Nota[] = []; let t = 0;
  for (const [g, d] of frase) { if (g > -9 && t >= dalla * 4 && t < dalla * 4 + 4) r.push({ t: t - dalla * 4, strato, con, semi: semi(g) + ottava * 12, dur: d, vol, lato }); t += d; }
  return r;
}
const caso = (n: number, giro: number, sale: number): Caso => creaCaso(giro * 7919 + n * 104729 + sale);

function ritmo(n: number, c: Caso, forte: number): Nota[] {
  const r: Nota[] = [], p = (t: number, con: string, vol: number, lato = 0) => r.push({ t, strato: 'ritmo', con, dur: 1, vol: vol * forte * c.tra(0.88, 1.08), lato });
  p(0, 'tamburone', 0.95); p(1.5, 'tamburone', 0.55); p(2.5, 'tamburone', 0.8); if (n % 4 === 3) { p(3, 'tamburone', 0.6); p(3.5, 'tamburone', 0.75); }
  for (const t of [0.75, 1, 1.75, 2, 3, 3.25]) p(t, 'tamburo', t % 1 ? 0.35 : 0.55, 0.25);
  if (n % 2) for (const t of [3.5, 3.625, 3.75, 3.875]) p(t, 'tamburo', 0.3 + (t - 3.5), 0.25);
  for (let t = 0; t < 4; t += 0.5) p(t, 'bordo', t % 1 ? 0.24 : 0.13, -0.35);
  return r;
}
function pericolo(n: number, acc: Acc): Nota[] {
  const r: Nota[] = [], b = semi(BASSO[acc]);
  for (let t = 0; t < 4; t += 0.5) r.push({ t, strato: 'pericolo', con: 'liuto', semi: b + (t === 1.5 || t === 3.5 ? 3 : t === 2.5 ? 12 : 0), dur: 0.45, vol: t % 1 ? 0.42 : 0.62, lato: 0.1 });
  if (n % 2 === 0) { r.push({ t: 0, strato: 'pericolo', con: 'voci', semi: b + 12, dur: 7.5, vol: 0.55 }); r.push({ t: 0, strato: 'pericolo', con: 'archi', semi: b + 19, dur: 7.5, vol: 0.3 }); }
  if (n % 8 === 0) r.push({ t: 0, strato: 'pericolo', con: 'gong', dur: 4, vol: 0.45 });
  return r;
}

const BORGO: Acc[] = ['re', 'si', 'mi', 'la', 're', 'si', 'mi', 're', 'si', 'mi', 'la', 're', 'mi', 'si', 'la', 're'];
const borgo: Brano = {
  bpm: 92, battute: 16,
  battuta(n, giro) {
    const c = caso(n, giro, 11), acc = BORGO[n], a = ACC[acc], r: Nota[] = [], cetra = giro % 2 === 0;
    r.push({ t: 0, strato: 'base', con: 'liuto', semi: semi(BASSO[acc]), dur: 2.4, vol: 0.62 }, { t: 2, strato: 'base', con: 'liuto', semi: semi(BASSO[acc] + (acc === 'mi' ? 3 : 5)), dur: 1.8, vol: 0.4 });
    const giri = [[0, 1, 2, 3, 2, 1], [0, 2, 1, 3, 1, 2], [0, 1, 3, 2, 1, 2]], g = c.scegli(giri), dove = [0, 0.5, 1, 1.5, 2.5, 3];
    dove.forEach((t, i) => r.push({ t: t + c.tra(0, 0.02), strato: 'base', con: 'cetra', semi: semi(a[g[i]] - 0), dur: 1.6, vol: (i ? 0.26 : 0.34) * c.tra(0.85, 1.1), lato: -0.3 }));
    if (n % 2 === 0) for (const k of [0, 1]) r.push({ t: 0, strato: 'base', con: 'archi', semi: semi(a[k] - 5 * (k ? 0 : 1)), dur: 7.6, vol: 0.17, lato: 0.35 - k * 0.6 });
    // tamburi leggeri del villaggio: stanno nella base, il ritmo di battaglia è un altro strato
    if (n >= 4) { r.push({ t: 0, strato: 'base', con: 'tamburo', dur: 1, vol: 0.17, lato: 0.2 }, { t: 2.5, strato: 'base', con: 'tamburo', dur: 1, vol: 0.12, lato: 0.2 }); for (const t of [1, 3]) r.push({ t, strato: 'base', con: 'sonagli', dur: 1, vol: 0.055, lato: -0.4 }); if (c.prova(0.4)) r.push({ t: 3.5, strato: 'base', con: 'bordo', dur: 1, vol: 0.08, lato: 0.3 }); }
    if (n === 0) r.push({ t: 0, strato: 'base', con: 'campana', semi: -7, dur: 4, vol: 0.12 });
    const q = n >> 2, frase = [TEMA_A, TEMA_B, PONTE_A, PONTE_B][q];
    if (n % 4 < 2) r.push(...voce(frase, n % 4, 'flauto', 0.34, 0.12)); // il flauto chiede
    else if (q > 1) r.push(...voce(q % 2 ? TEMA_B : TEMA_A, n % 4 - 2, 'erhu', 0.27, -0.18), ...voce(q % 2 ? TEMA_B : TEMA_A, n % 4 - 2, 'arpa', 0.14, 0.3, 'melodia', 1)); // il violino a due corde risponde cantando, l'arpa lo segue un'ottava sopra
    else if (cetra) r.push(...voce(q % 2 ? TEMA_B : TEMA_A, n % 4 - 2, 'cetra', 0.4, -0.12)); // la cetra risponde
    else r.push(...voce(TEMA_A, n % 4 - 2, 'erhu', 0.25, -0.12));
    if (n % 4 === 3 || n === 0) [0, 1, 2, 3].forEach((k, i) => r.push({ t: (n === 0 ? 0 : 2.5) + i * 0.25, strato: 'base', con: 'arpa', semi: semi(a[k] + 5), dur: 2.5, vol: 0.13 + i * 0.015, lato: 0.4 - i * 0.2 })); // l'arpa apre e chiude le frasi
    r.push(...ritmo(n, c, 0.7), ...pericolo(n, acc));
    return r;
  },
};
const VALLE: Acc[] = ['si', 'si', 'mi', 'si', 're', 'la', 'mi', 'si', 'si', 'fa', 'mi', 'la'];
const valle: Brano = {
  bpm: 76, battute: 12,
  battuta(n, giro) {
    const c = caso(n, giro, 23), acc = VALLE[n], a = ACC[acc], r: Nota[] = [];
    r.push({ t: 0, strato: 'base', con: 'archi', semi: semi(BASSO[acc] + 5), dur: 4.6, vol: 0.27, lato: -0.25 }, { t: 0, strato: 'base', con: 'archi', semi: semi(a[1]), dur: 4.6, vol: 0.17, lato: 0.3 });
    if (n % 2 === 0) r.push({ t: 0, strato: 'base', con: 'liuto', semi: semi(BASSO[acc]), dur: 3.5, vol: 0.42 });
    for (let i = 0; i < 4; i++) if (c.prova(0.62)) r.push({ t: c.scegli([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]), strato: 'base', con: 'cetra', semi: semi(a[c.intero(0, 3)] + (c.prova(0.25) ? 5 : 0)), dur: 2.2, vol: c.tra(0.13, 0.26), lato: c.tra(-0.5, 0.5) });
    if (n % 6 === 5) r.push({ t: 2, strato: 'base', con: 'campana', semi: -10, dur: 4, vol: 0.08, lato: 0.4 });
    if (n < 4) r.push(...voce(VALLE_A, n, 'flauto', 0.33, 0.1)); else if (n >= 6 && n < 10) r.push(...voce(VALLE_B, n - 6, giro % 2 ? 'flauto' : 'erhu', giro % 2 ? 0.33 : 0.27, 0.1));
    if (n === 5 || n === 11) a.forEach((k, i) => r.push({ t: 1 + i * 0.5, strato: 'base', con: 'arpa', semi: semi(k + 5), dur: 3, vol: 0.13, lato: 0.45 - i * 0.25 }));
    r.push(...ritmo(n, c, 0.9), ...pericolo(n, acc));
    return r;
  },
};
// La notte: le stesse armonie, metà delle note, un'ottava sotto. Il tema torna a pezzi, dal flauto basso di bambù, come qualcuno che lo ricorda da lontano (docs/23.2).
const NOTTE: Acc[] = ['si', 'si', 'mi', 'mi', 're', 'la', 'si', 'si'];
const RICORDO: Frase = [[3, 2], [5, 1], [6, 1], [4, 4], [-9, 3], [2, 0.5], [1, 0.5], [3, 4]], RICORDO_B: Frase = [[4, 3], [3, 1], [1, 4], [-9, 2], [2, 1], [1, 1], [-1, 4]];
const notte: Brano = {
  bpm: 58, battute: 8,
  battuta(n, giro) {
    const c = caso(n, giro, 37), acc = NOTTE[n], a = ACC[acc], r: Nota[] = [];
    if (n % 2 === 0) r.push({ t: 0, strato: 'base', con: 'archi', semi: semi(BASSO[acc]), dur: 7.4, vol: 0.27, lato: -0.2 }, { t: 0.5, strato: 'base', con: 'archi', semi: semi(a[0] - 5), dur: 6.6, vol: 0.13, lato: 0.3 });
    if (c.prova(0.75)) r.push({ t: c.scegli([1, 1.5, 2, 3]), strato: 'base', con: 'cetra', semi: semi(a[c.intero(1, 3)]), dur: 3, vol: c.tra(0.12, 0.2), lato: c.tra(-0.5, 0.5) });
    if (n % 4 === 2) [0, 1, 2].forEach((k, i) => r.push({ t: 2 + i * 0.66, strato: 'base', con: 'arpa', semi: semi(a[k]), dur: 3, vol: 0.12, lato: 0.4 - i * 0.3 }));
    if (n === 0 || n === 5) r.push({ t: 0, strato: 'base', con: 'campana', semi: n ? -10 : -7, dur: 5, vol: 0.06, lato: 0.45 });
    if (n < 4) r.push(...voce(RICORDO, n, 'bambu', 0.3, 0.08, 'melodia', -1)); else if (giro % 2) r.push(...voce(RICORDO_B, n - 4, 'erhu', 0.17, -0.15));
    r.push(...ritmo(n, c, 0.8), ...pericolo(n, acc)); return r;
  },
};

// La Cripta: niente scala felice. Un bordone, un semitono che non si risolve, quattro monaci che respirano, una campana lontana, un tamburo che batte come un passo.
// Suoni in semitoni dal La 440: Re -7, Mi bemolle -6, Sol -2, La 0, Si bemolle 1.
const PASSO_CRIPTA = [-19, -19, -18, -19, -24, -23, -19, -18], CANTO: Frase = [[-7, 3], [-6, 1], [-7, 4], [-99, 2], [-2, 1], [-6, 1], [-7, 4]], CANTO_B: Frase = [[0, 2], [1, 2], [0, 1.5], [-2, 0.5], [-6, 4], [-99, 2], [-7, 4]];
const canto = (f: Frase, dalla: number, con: string, vol: number, lato: number, su = 0): Nota[] => { const r: Nota[] = []; let t = 0; for (const [s, d] of f) { if (s > -99 && t >= dalla * 4 && t < dalla * 4 + 4) r.push({ t: t - dalla * 4, strato: 'melodia', con, semi: s + su, dur: d, vol, lato }); t += d; } return r; };
const cripta: Brano = {
  bpm: 54, battute: 8,
  battuta(n, giro) {
    const c = caso(n, giro, 53), b = PASSO_CRIPTA[n], r: Nota[] = [{ t: 0, strato: 'base', con: 'archi', semi: b - 12, dur: 4.4, vol: 0.34, lato: -0.1 }];
    if (n % 2 === 0) r.push({ t: 0, strato: 'base', con: 'voci', semi: b, dur: 6.8, vol: 0.30, lato: 0.15 }, { t: 1, strato: 'base', con: 'archi', semi: b + 7, dur: 5.6, vol: 0.09, lato: 0.4 });
    if (n === 0 || n === 5) r.push({ t: n ? 2 : 0, strato: 'base', con: 'campana', semi: n ? -6 : -7, dur: 5, vol: 0.13, lato: n ? 0.5 : -0.4 });
    r.push({ t: 0, strato: 'base', con: 'tamburone', dur: 1, vol: 0.2 }); if (n % 4 === 3) r.push({ t: 2.5, strato: 'base', con: 'tamburone', dur: 1, vol: 0.13 });
    if (c.prova(0.4)) r.push({ t: c.scegli([1.5, 2, 3]), strato: 'base', con: 'cetra', semi: c.scegli([-7, -6, -2, 0]), dur: 3, vol: 0.13, lato: c.tra(-0.6, 0.6) });
    if (giro % 2 === 0 ? n < 4 : n >= 4) r.push(...canto(giro % 2 ? CANTO_B : CANTO, n % 4, giro % 2 ? 'erhu' : 'bambu', giro % 2 ? 0.17 : 0.27, 0.1));
    r.push(...ritmo(n, c, 0.95));
    for (let t = 0; t < 4; t += 0.5) r.push({ t, strato: 'pericolo', con: 'archi', semi: b + (t === 1.5 || t === 3.5 ? 1 : 0), dur: 0.35, vol: t % 1 ? 0.24 : 0.34, lato: -0.2 });
    if (n % 2 === 0) r.push({ t: 0, strato: 'pericolo', con: 'voci', semi: b + 5, dur: 7, vol: 0.42 }); if (n % 4 === 0) r.push({ t: 0, strato: 'pericolo', con: 'gong', dur: 4, vol: 0.4 });
    return r;
  },
};
// Le quattro terre lontane della Valle: uno strumento simbolo per ognuna (docs/23.2). Stessa casa, il Re, così le frasi dei momenti importanti ci stanno sempre sopra.
// Cedrombra: il flauto basso di bambù fra i cedri neri, legni che battono lontano, un accordo che non decide se è triste.
const CEDRI: Acc[] = ['si', 'si', 'fa', 'fa', 'si', 'si', 'mi', 'mi', 'la', 'la', 'fa', 'si'];
const OMBRA: Frase = [[4, 1.5], [5, 0.5], [2, 2], [-9, 2], [1, 1], [2, 1], [-1, 4], [-9, 4]], OMBRA_B: Frase = [[2, 1], [4, 1], [7, 2], [6, 0.5], [5, 0.5], [4, 3], [-9, 1], [2, 1], [1, 2], [-1, 4]];
const cedri: Brano = {
  bpm: 62, battute: 12,
  battuta(n, giro) {
    const c = caso(n, giro, 61), acc = CEDRI[n], a = ACC[acc], r: Nota[] = [];
    if (n % 2 === 0) r.push({ t: 0, strato: 'base', con: 'archi', semi: semi(BASSO[acc]), dur: 7.8, vol: 0.30, lato: -0.2 }, { t: 1, strato: 'base', con: 'archi', semi: semi(a[1] - 5), dur: 6, vol: 0.13, lato: 0.35 });
    for (const t of c.prova(0.5) ? [0.5, 0.75] : [2.5, 2.66, 3.25]) r.push({ t, strato: 'base', con: 'bordo', dur: 1, vol: c.tra(0.05, 0.10), lato: c.tra(-0.7, 0.7) });
    if (c.prova(0.7)) r.push({ t: c.scegli([1, 2, 3]), strato: 'base', con: 'cetra', semi: semi(a[c.intero(0, 2)] - 5), dur: 3, vol: c.tra(0.13, 0.22), lato: c.tra(-0.5, 0.5) });
    if (n === 7) r.push({ t: 1, strato: 'base', con: 'campana', semi: -10, dur: 5, vol: 0.07, lato: 0.5 });
    if (n < 4) r.push(...voce(OMBRA, n, 'bambu', 0.32, 0.1, 'melodia', -1)); else if (n >= 6 && n < 10) r.push(...voce(OMBRA_B, n - 6, giro % 2 ? 'erhu' : 'bambu', giro % 2 ? 0.18 : 0.32, -0.1, 'melodia', giro % 2 ? 0 : -1));
    r.push(...ritmo(n, c, 0.9), ...pericolo(n, acc)); return r;
  },
};
// I Tumuli: il violino a due corde piange, le voci respirano sotto terra, il tamburo grande è un cuore lento.
const TOMBE = [-19, -19, -21, -21, -14, -14, -21, -19]; // La, Sol, Re bassi: scala di Re minore
const PIANTO: Frase = [[0, 1.5], [3, 0.5], [2, 2], [-2, 1], [0, 1], [-4, 2], [-7, 3], [-99, 1], [-5, 1], [-4, 1], [-7, 2]], PIANTO_B: Frase = [[5, 2], [3, 1], [2, 1], [0, 2.5], [-2, 0.5], [-4, 1], [-2, 2], [0, 1], [-99, 1], [-4, 1], [-5, 1], [-7, 3]];
const tumuli: Brano = {
  bpm: 56, battute: 8,
  battuta(n, giro) {
    const c = caso(n, giro, 71), b = TOMBE[n], r: Nota[] = [{ t: 0, strato: 'base', con: 'tamburone', dur: 1, vol: 0.24 }, { t: 0.5, strato: 'base', con: 'tamburone', dur: 1, vol: 0.12 }];
    if (n % 2 === 0) r.push({ t: 0, strato: 'base', con: 'voci', semi: b, dur: 7.2, vol: 0.32, lato: 0.1 }, { t: 0, strato: 'base', con: 'archi', semi: b - 12 < -36 ? b : b - 12, dur: 7.6, vol: 0.26, lato: -0.2 }, { t: 1, strato: 'base', con: 'archi', semi: b + 7, dur: 5.8, vol: 0.10, lato: 0.4 });
    if (n === 0 || n === 4) r.push({ t: 2, strato: 'base', con: 'campana', semi: n ? -5 : -7, dur: 5, vol: 0.12, lato: n ? 0.5 : -0.5 });
    if (c.prova(0.35)) r.push({ t: c.scegli([1.5, 2.5, 3]), strato: 'base', con: 'cetra', semi: c.scegli([-7, -4, 0, 5]), dur: 3, vol: 0.13, lato: c.tra(-0.6, 0.6) });
    if (n < 4) r.push(...canto(PIANTO, n, 'erhu', 0.22, 0.1)); else if (giro % 2) r.push(...canto(PIANTO_B, n - 4, 'erhu', 0.22, 0.1)); else if (n < 7) r.push(...canto(PIANTO, n - 4, 'bambu', 0.26, -0.2, -12));
    r.push(...ritmo(n, c, 0.95)); for (let t = 0; t < 4; t += 0.5) r.push({ t, strato: 'pericolo', con: 'liuto', semi: b + (t === 1.5 ? 3 : t === 3.5 ? 1 : 0), dur: 0.4, vol: t % 1 ? 0.42 : 0.6, lato: 0.1 });
    if (n % 2 === 0) r.push({ t: 0, strato: 'pericolo', con: 'voci', semi: b + 7, dur: 7, vol: 0.4 }); if (n % 4 === 0) r.push({ t: 0, strato: 'pericolo', con: 'gong', dur: 4, vol: 0.42 }); return r;
  },
};
// La Gola delle Braci: tamburi e gong sotto la roccia, il liuto batte tre-tre-due e non si ferma, la melodia è corta e ostinata.
const BRACI = [-19, -19, -18, -19, -19, -19, -16, -18], FERRO: Frase = [[-7, 1.5], [-6, 0.5], [-7, 2], [-4, 1.5], [-6, 0.5], [-7, 2], [-99, 8]], FERRO_B: Frase = [[-99, 8], [0, 1.5], [1, 0.5], [0, 1], [-2, 1], [-4, 1.5], [-6, 0.5], [-7, 2]];
const braci: Brano = {
  bpm: 82, battute: 8,
  battuta(n, giro) {
    const c = caso(n, giro, 83), b = BRACI[n], r: Nota[] = [];
    [0, 1.5, 3].forEach((t, i) => r.push({ t, strato: 'base', con: 'liuto', semi: b, dur: 1.1, vol: i ? 0.38 : 0.55, lato: 0.1 })); if (n % 2) r.push({ t: 3.5, strato: 'base', con: 'liuto', semi: b + 7, dur: 0.6, vol: 0.28, lato: 0.1 });
    r.push({ t: 0, strato: 'base', con: 'tamburone', dur: 1, vol: 0.38 }, { t: 1.5, strato: 'base', con: 'tamburone', dur: 1, vol: 0.2 }); if (n % 4 === 3) r.push({ t: 3, strato: 'base', con: 'tamburone', dur: 1, vol: 0.3 });
    if (n % 2 === 0) r.push({ t: 0, strato: 'base', con: 'archi', semi: b, dur: 7.6, vol: 0.27, lato: -0.25 }, { t: 0, strato: 'base', con: 'voci', semi: b, dur: 7, vol: 0.2, lato: 0.25 }); if (n === 0) r.push({ t: 0, strato: 'base', con: 'gong', dur: 6, vol: 0.2 });
    if (c.prova(0.5)) r.push({ t: c.scegli([1, 2, 2.5]), strato: 'base', con: 'bordo', dur: 1, vol: 0.09, lato: c.tra(-0.6, 0.6) });
    r.push(...canto(giro % 2 ? FERRO_B : FERRO, n % 4, giro % 2 ? 'erhu' : 'bambu', giro % 2 ? 0.2 : 0.3, -0.1)); if (n % 4 === 2) r.push(...[0, 0.25, 0.5].map((t): Nota => ({ t: 3 + t, strato: 'melodia', con: 'cetra', semi: -7 + t * 4, dur: 1.5, vol: 0.22, lato: 0.4 })));
    r.push(...ritmo(n, c, 1)); for (let t = 0; t < 4; t += 0.5) r.push({ t, strato: 'pericolo', con: 'archi', semi: b + (t === 1.5 || t === 3 ? 1 : 0), dur: 0.35, vol: t % 1 ? 0.24 : 0.36, lato: -0.2 });
    if (n % 2 === 0) r.push({ t: 0, strato: 'pericolo', con: 'voci', semi: b + 5, dur: 6.8, vol: 0.42 }); if (n % 4 === 0) r.push({ t: 0, strato: 'pericolo', con: 'gong', dur: 4, vol: 0.45 }); return r;
  },
};
// Il Lago: l'arpa fa le onde, il flauto parla poco. È il posto dove si pesca, deve far venire voglia di restare.
const LAGO: Acc[] = ['re', 're', 'si', 'si', 'mi', 'mi', 'la', 'la'], ONDA: Frase = [[7, 3], [6, 1], [5, 2], [3, 2], [-9, 1], [4, 1], [5, 2], [3, 4]], ONDA_B: Frase = [[3, 2], [5, 2], [6, 3], [4, 1], [5, 1], [3, 1], [1, 2], [0, 4]];
const lago: Brano = {
  bpm: 68, battute: 8,
  battuta(n, giro) {
    const c = caso(n, giro, 97), acc = LAGO[n], a = ACC[acc], r: Nota[] = [];
    [0, 1, 2, 3, 2, 1].forEach((k, i) => r.push({ t: i * 0.5 + c.tra(0, 0.03), strato: 'base', con: 'arpa', semi: semi(a[k]), dur: 2.4, vol: (i ? 0.17 : 0.24) * c.tra(0.85, 1.1), lato: -0.4 + i * 0.16 }));
    if (n % 2 === 0) r.push({ t: 0, strato: 'base', con: 'archi', semi: semi(BASSO[acc]), dur: 7.6, vol: 0.22, lato: -0.2 }, { t: 0, strato: 'base', con: 'archi', semi: semi(a[1]), dur: 7.2, vol: 0.13, lato: 0.3 }, { t: 0, strato: 'base', con: 'liuto', semi: semi(BASSO[acc]), dur: 3.5, vol: 0.3 });
    if (n === 4) r.push({ t: 0, strato: 'base', con: 'campana', semi: -7, dur: 5, vol: 0.06, lato: 0.45 }); if (c.prova(0.4)) r.push({ t: c.scegli([1.5, 3, 3.5]), strato: 'base', con: 'cetra', semi: semi(a[c.intero(1, 3)] + 5), dur: 2.5, vol: 0.12, lato: c.tra(-0.5, 0.5) });
    if (giro % 3 !== 2 ? n < 4 : n >= 4) r.push(...voce(giro % 2 ? ONDA_B : ONDA, n % 4, giro % 3 === 2 ? 'erhu' : 'flauto', giro % 3 === 2 ? 0.18 : 0.29, 0.1)); r.push(...ritmo(n, c, 0.8), ...pericolo(n, acc)); return r;
  },
};
// Le Tre Torri: marcia di guerra in Re minore. Il tamburo grande cammina già nella base, il violino a due corde chiama, le voci rispondono; nella lotta si aggiungono i tamburi della battaglia.
// Fondamentali in semitoni dal La 440: Re -19, Si bemolle -23, Do -21, Fa -16, Sol -26, La -24.
const FRONTE = [-19, -19, -23, -21, -19, -16, -21, -19, -23, -21, -19, -24, -26, -23, -21, -19], TERZA = [3, 3, 4, 4, 3, 4, 4, 3, 4, 4, 3, 3, 3, 4, 4, 3];
const CHIAMATA: Frase = [[-7, 1.5], [0, 0.5], [-2, 1], [-4, 1], [-5, 0.5], [-4, 0.5], [-7, 3], [-4, 1.5], [-2, 0.5], [1, 1], [0, 1], [3, 1.5], [1, 0.5], [-2, 2]], RISPOSTA: Frase = [[5, 1.5], [3, 0.5], [0, 1], [-2, 1], [-4, 1], [0, 1], [-4, 2], [-5, 1], [-2, 1], [-5, 0.5], [-4, 0.5], [-5, 1], [-7, 4]], ASSALTO: Frase = [[5, 1], [5, 0.5], [6, 0.5], [8, 2], [7, 1], [5, 0.5], [3, 0.5], [7, 2], [5, 1.5], [3, 0.5], [0, 1], [5, 1], [3, 1], [0, 1], [-2, 1], [0, 1]];
const torri: Brano = {
  bpm: 104, battute: 16,
  battuta(n, giro) {
    const c = caso(n, giro, 97), b = FRONTE[n], q = n >> 2, r: Nota[] = [], base = (t: number, con: string, vol: number, lato = 0) => r.push({ t, strato: 'base', con, dur: 1, vol: vol * c.tra(0.9, 1.08), lato });
    base(0, 'tamburone', 0.42); base(1.5, 'tamburone', 0.20); base(2, 'tamburone', 0.32); if (n % 4 === 3) for (const t of [3, 3.25, 3.5, 3.75]) base(t, 'tamburo', 0.12 + (t - 3) * 0.2, 0.25); else base(3.5, 'tamburo', 0.16, 0.25);
    for (const t of [1, 3]) base(t, 'bordo', 0.13, -0.35); if (n === 0) base(0, 'gong', 0.26);
    for (let t = 0; t < 4; t += 0.5) if (t !== 3.5 || n % 2) r.push({ t, strato: 'base', con: 'liuto', semi: b + (t === 1.5 ? 7 : t === 2.5 ? 12 : t === 3.5 ? 7 : 0), dur: 0.45, vol: (t % 1 ? 0.22 : 0.36) * c.tra(0.9, 1.08), lato: 0.12 }); // il liuto trotta
    r.push({ t: 0, strato: 'base', con: 'archi', semi: b, dur: 4.3, vol: 0.26, lato: -0.2 }, { t: 0, strato: 'base', con: 'archi', semi: b + 12 + TERZA[n], dur: 4.2, vol: 0.12, lato: 0.35 });
    if (q !== 2) r.push({ t: 0, strato: 'base', con: 'archi', semi: b + 7, dur: 4.2, vol: 0.13, lato: 0.1 }); // nell'assalto la quinta la tengono le voci
    if (q === 0) r.push(...canto(CHIAMATA, n, 'erhu', 0.27, 0.1)); else if (q === 1) r.push(...canto(RISPOSTA, n - 4, giro % 2 ? 'flauto' : 'cetra', giro % 2 ? 0.32 : 0.40, -0.15), ...canto(RISPOSTA, n - 4, 'arpa', 0.12, 0.35, 12));
    else if (q === 2) r.push(...canto(ASSALTO, n - 8, 'erhu', 0.27, 0.12), ...canto(ASSALTO, n - 8, 'flauto', 0.20, -0.2)); else { r.push(...canto(CHIAMATA, n - 12, 'bambu', 0.26, 0, -12)); if (n % 2 === 0) r.push({ t: 0, strato: 'melodia', con: 'voci', semi: b + 7 > -14 ? b : b + 7, dur: 7.4, vol: 0.30, lato: 0.15 }); }
    if (q === 2 && n % 2 === 0) r.push({ t: 0, strato: 'base', con: 'voci', semi: b, dur: 7.4, vol: 0.34, lato: 0.1 });
    r.push(...ritmo(n, c, 1)); for (let t = 0; t < 4; t += 0.25) r.push({ t, strato: 'pericolo', con: t % 0.5 ? 'bordo' : 'liuto', ...(t % 0.5 ? {} : { semi: b + (t === 1.5 || t === 3.5 ? 1 : t === 2.5 ? 12 : 0) }), dur: 0.3, vol: t % 0.5 ? 0.13 : t % 1 ? 0.40 : 0.6, lato: t % 0.5 ? -0.3 : 0.1 });
    if (n % 2 === 0) r.push({ t: 0, strato: 'pericolo', con: 'voci', semi: b + 12 > -14 ? b : b + 12, dur: 7.2, vol: 0.5 }); if (n % 8 === 0) r.push({ t: 0, strato: 'pericolo', con: 'gong', dur: 4, vol: 0.45 });
    return r;
  },
};

export const BRANI: Record<string, Brano> = { borgo, valle, notte, cripta, cedri, tumuli, braci, lago, torri };

// Le frasi dei momenti da ricordare (docs/23.2): sempre le stesse, da 2 a 5 secondi, fatte con pezzi del tema. t e dur in battiti.
export interface FraseBreve { bpm: number; /** secondi in cui la musica sotto si fa da parte */ sec: number; note: Nota[] }
const f = (t: number, con: string, grado: number | null, dur: number, vol: number, lato = 0, ottava = 0): Nota => ({ t, strato: 'melodia', con, ...(grado === null ? {} : { semi: semi(grado) + 12 * ottava }), dur, vol, lato });
const insiemeDi = (con: string[], linea: [t: number, grado: number, dur: number][], vol: number[], lato: number[], ottava: number[]): Nota[] => con.flatMap((c, i) => linea.map(([t, g, d]) => f(t, c, g, d, vol[i], lato[i], ottava[i])));
const accordo = (t: number, gradi: number[], dur: number, vol: number, ottava = 0): Nota[] => gradi.map((g, i) => f(t, 'archi', g, dur, vol, (i % 2 ? 0.4 : -0.4), ottava));
const rulla = (da: number, a: number, passo: number, con: string, v0: number, v1: number): Nota[] => { const r: Nota[] = []; for (let t = da; t < a - 1e-6; t += passo) r.push(f(t, con, null, 1, v0 + (v1 - v0) * (t - da) / (a - da), 0.15)); return r; };
export const FRASI: Record<string, FraseBreve> = {
  // La Re Mi Si, e poi non si ferma: arriva al Re alto. È il tema che finalmente sale fino in cima
  livello: { bpm: 104, sec: 3.6, note: [
    ...insiemeDi(['flauto', 'erhu', 'cetra'], [[0, 3, 0.5], [0.5, 5, 0.25], [0.75, 6, 0.25], [1, 9, 1], [2, 8, 0.5], [2.5, 10, 2.6]], [0.42, 0.20, 0.42], [0.1, -0.25, -0.3], [0, 0, 0]),
    ...accordo(0, [-5, -2, 0], 1, 0.22), ...accordo(1, [-6, -1, 1], 1.4, 0.24), ...accordo(2.5, [-10, -5, 0, 2, 3], 2.6, 0.27),
    ...[0, 2, 3, 5, 7, 8, 10].map((g, i) => f(2.5 + i * 0.09, 'arpa', g, 2.5, 0.24, -0.5 + i * 0.15)), f(2.5, 'liuto', -10, 2.5, 0.7), f(2.5, 'campana', 0, 3, 0.16, 0.3),
    f(0, 'tamburone', null, 1, 0.55), f(1, 'tamburone', null, 1, 0.5), ...rulla(1.75, 2.5, 0.125, 'tamburo', 0.18, 0.5), f(2.5, 'tamburone', null, 1, 0.95)] },
  // Il +9: prima il rullo e il gong, poi le otto note intere, larghe, con le voci sotto. La più lunga e la più grande
  piu9: { bpm: 96, sec: 5.6, note: [
    f(0, 'gong', null, 6, 0.5), f(0, 'tamburone', null, 1, 1), ...rulla(0.25, 1, 0.125, 'tamburo', 0.2, 0.55),
    ...insiemeDi(['flauto', 'erhu', 'cetra'], [[1, 3, 0.5], [1.5, 5, 0.25], [1.75, 6, 0.25], [2, 9, 1], [3, 8, 0.5], [3.5, 7, 0.25], [3.75, 6, 0.25], [4, 8, 0.5], [4.5, 10, 3.6]], [0.45, 0.26, 0.45], [0.1, -0.25, -0.3], [0, 0, 0]),
    ...accordo(1, [-5, -2, 0], 1, 0.26), ...accordo(2, [-6, -1, 1, 4], 1, 0.28), ...accordo(3, [-7, -2, 1, 3], 1.5, 0.3), ...accordo(4.5, [-10, -5, 0, 2, 3, 5], 3.6, 0.34),
    f(1, 'voci', -5, 1, 0.3), f(2, 'voci', -6, 1, 0.34), f(3, 'voci', -7, 1.5, 0.38), f(4.5, 'voci', -5, 3.4, 0.5), f(4.5, 'liuto', -10, 3, 0.8), f(4.5, 'campana', 0, 4, 0.2, 0.3), f(4.5, 'campana', 3, 4, 0.12, -0.3),
    ...[0, 2, 3, 5, 7, 8, 10, 12].map((g, i) => f(4.5 + i * 0.08, 'arpa', g, 3, 0.26, -0.5 + i * 0.13)), f(2, 'tamburone', null, 1, 0.6), f(3, 'tamburone', null, 1, 0.7), ...rulla(3.75, 4.5, 0.125, 'tamburo', 0.25, 0.7), f(4.5, 'tamburone', null, 1, 1), f(4.5, 'gong', null, 6, 0.42)] },
  // La Pietra si rompe: due colpi, poi l'ombra (Si minore) che si apre in luce (Re maggiore)
  pietra: { bpm: 88, sec: 4.4, note: [
    f(0, 'tamburone', null, 1, 0.9), f(0.5, 'tamburone', null, 1, 0.7), ...insiemeDi(['erhu', 'cetra'], [[1, 4, 0.5], [1.5, 5, 0.5], [2, 6, 0.75], [2.75, 5, 0.25], [3, 7, 2.6]], [0.34, 0.38], [0.1, -0.3], [0, 0]),
    ...accordo(0.5, [-6, -4, -3], 1.5, 0.26), ...accordo(2, [-7, -4, -2], 1, 0.26), ...accordo(3, [-10, -5, -3, 0], 2.6, 0.3), f(0.5, 'voci', -6, 1.5, 0.34), f(2, 'voci', -7, 1, 0.34), f(3, 'voci', -5, 2.4, 0.4), f(3, 'liuto', -10, 2.6, 0.7), f(3, 'tamburone', null, 1, 0.8), f(3, 'campana', 0, 3, 0.16, 0.35)] },
  // Un oggetto raro: l'arpa sale di corsa e il flauto dice solo tre note
  raro: { bpm: 112, sec: 2.6, note: [
    ...[0, 2, 3, 5, 6, 8, 10, 12].map((g, i) => f(i * 0.11, 'arpa', g, 2.4, 0.2 + i * 0.02, -0.5 + i * 0.14)), ...insiemeDi(['flauto', 'cetra'], [[0.9, 8, 0.4], [1.3, 9, 0.4], [1.7, 10, 1.9]], [0.36, 0.34], [0.1, -0.2], [0, 0]), ...accordo(0.9, [-5, -2, 0, 2], 2.4, 0.18), f(1.7, 'campana', 0, 2.5, 0.12, 0.3)] },
};
