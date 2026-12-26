// Il filtro delle parole, uno solo per tutti i testi dei giocatori (docs/16.4) e per i nomi (docs/01.1). Lo usa il server: il client non lo carica.
// Le parole stanno in dati/parole-offensive.json e dati/nomi-riservati.json. Qui c'è solo come si leggono: maiuscole, accenti, cifre al posto delle lettere,
// lettere ripetute, spazi e punti in mezzo, lettere di altri alfabeti che sembrano le nostre.
import parole from '../../../dati/parole-offensive.json' with { type: 'json' };
import riservati from '../../../dati/nomi-riservati.json' with { type: 'json' };
import { DATI, MOSTRI } from './dati.ts';

/** dove può stare una parola: ovunque, all'inizio di una parola, da sola, divisa in più parole */
type Modo = 'dentro' | 'inizio' | 'intera' | 'frase';
interface Fine { modo: Modo; /** frase: dopo quante lettere finisce ogni parola */ tagli: number[] }
interface Nodo { n: number; figli: (Nodo | undefined)[]; fine?: Fine[] }
/** una lettera del testo: codice 0-25, oppure I_O_L */
interface Lettere { quante: number; codice: Uint8Array; vera: Uint8Array; grande: Uint8Array; /** dove comincia e finisce nel testo */ da: Uint16Array; a: Uint16Array; /** che cosa c'è prima di questa lettera: SEGUE se è la stessa parola */ prima: Uint8Array }

const I_O_L = 26, SEGUE = 0, SPAZI = 1, SEGNI = 2, MISTO = 3, A = 97;
/** più lunghe di così non si leggono: i testi dei giocatori sono di 200 */ const MASSIMO = 512;
/** oltre le lettere vere che servono: "a55" e "x2" non sono parole */ const VERE_MINIME = 2;
/** la stessa lettera di fila: di più non aiuta a capire */ const RIPETE = 3;
/** quante lettere possono avanzare dopo una parola spezzata con gli spazi: "caz zone" */ const AVANZO = 3;
let nodi = 0; const nodo = (): Nodo => ({ n: nodi++, figli: [] });

// ---- dal testo alle lettere
const LETTERA = /\p{L}|\p{N}/u, SEGNO_MUTO = /\p{M}|\p{Default_Ignorable_Code_Point}|\u00ad/u, simili = new Map<string, number>();
for (const [l, segni] of Object.entries(parole.simili)) for (const s of segni) simili.set(s, l.charCodeAt(0) - A);
for (const s of parole.iOppureL) simili.set(s, I_O_L);
/** come si legge un segno. lettere: i codici (una legatura ne ha due). forse: vale solo in mezzo a due lettere, come il punto esclamativo */
interface Segno { lettere: number[]; tipo: 'lettera' | 'cifra' | 'forse' | 'muto' | 'spazio' | 'segno'; grande: boolean }
const conosciuti = new Map<number, Segno>(), CONOSCIUTI_MASSIMI = 4096;
function leggi(cp: number): Segno {
  let s = conosciuti.get(cp); if (s) return s; const c = String.fromCodePoint(cp), lettere: number[] = [];
  // lettere dentro a un quadrato o a un cerchio pieno, e le bandiere: non hanno una forma semplice in Unicode
  const base = cp >= 0x1f150 && cp <= 0x1f169 ? 0x1f150 : cp >= 0x1f170 && cp <= 0x1f189 ? 0x1f170 : cp >= 0x1f1e6 && cp <= 0x1f1ff ? 0x1f1e6 : 0;
  if (base) lettere.push(cp - base);
  else for (const x of simili.has(c) ? c : c.normalize('NFKD')) { const p = x.toLowerCase(), k = p.charCodeAt(0) - A, v = simili.get(x) ?? simili.get(p) ?? (p.length === 1 && k >= 0 && k < 26 ? k : -1); if (v >= 0) lettere.push(v); }
  const cifra = /\p{N}/u.test(c) && !/\p{L}/u.test(c.normalize('NFKD'));
  const tipo: Segno['tipo'] = SEGNO_MUTO.test(c) ? 'muto' : /\s/u.test(c) ? 'spazio' : !lettere.length ? 'segno' : cifra ? 'cifra' : base || LETTERA.test(c) || LETTERA.test(c.normalize('NFKD')) ? 'lettera' : c === '@' || c === '$' ? 'cifra' : 'forse';
  s = { lettere: tipo === 'muto' ? [] : lettere, tipo, grande: c !== c.toLowerCase() }; if (conosciuti.size < CONOSCIUTI_MASSIMI) conosciuti.set(cp, s); return s;
}
const L: Lettere = { quante: 0, codice: new Uint8Array(MASSIMO), vera: new Uint8Array(MASSIMO), grande: new Uint8Array(MASSIMO), da: new Uint16Array(MASSIMO), a: new Uint16Array(MASSIMO), prima: new Uint8Array(MASSIMO) };
const parla = (s: Segno | null) => s?.tipo === 'lettera' || s?.tipo === 'cifra';
/** riempie L. unisci: tutte le lettere in una parola sola (per i nomi riservati) */
function scomponi(testo: string, unisci = false): Lettere {
  let n = 0, inizio = 0, spazio = false, segno = false; const dopo = (i: number) => { for (; i < testo.length;) { const cp = testo.codePointAt(i)!, s = leggi(cp); if (s.tipo !== 'muto') return s; i += cp > 0xffff ? 2 : 1; } return null; }; let ultimo: Segno | null = null;
  for (let i = 0; i < testo.length && n < MASSIMO;) {
    const cp = testo.codePointAt(i)!, largo = cp > 0xffff ? 2 : 1, s = leggi(cp), da = i; i += largo; if (s.tipo === 'muto') { if (n) L.a[n - 1] = i; continue; }
    const vale = parla(s) || (s.tipo === 'forse' && parla(ultimo) && parla(dopo(i))); ultimo = s;
    if (!vale) { if (s.tipo === 'spazio' || s.tipo === 'segno' && (testo[da] === "'" || testo[da] === '’')) spazio = true; else segno = true; continue; }
    for (const [k, codice] of s.lettere.entries()) {
      if (n >= MASSIMO) break; const nuova = k === 0 && (spazio || segno) && n > 0 && !unisci;
      if (!nuova && n - inizio >= RIPETE && L.codice[n - 1] === codice && L.codice[n - 2] === codice && L.codice[n - 3] === codice) { L.a[n - 1] = i; continue; } if (nuova) inizio = n;   // cazzzzzzzo: dalla quarta in poi non serve
      L.codice[n] = codice; L.vera[n] = s.tipo === 'lettera' ? 1 : 0; L.grande[n] = s.grande ? 1 : 0; L.da[n] = da; L.a[n] = i; L.prima[n] = nuova ? (spazio && segno ? MISTO : spazio ? SPAZI : SEGNI) : SEGUE; spazio = segno = false; n++;
    }
  }
  L.quante = n; return L;
}

// ---- l'albero delle parole
function metti(radice: Nodo, voce: string, modo: Modo) {
  const pezzi = voce.toLowerCase().split(/[\s'-]+/).filter(Boolean), tagli: number[] = []; let q = radice, n = 0;
  for (const p of pezzi) { for (const c of p.normalize('NFD').replace(/\p{M}/gu, '')) { const k = c.charCodeAt(0) - A; if (k < 0 || k > 25) throw new Error('parola non valida nei dati: ' + voce); q = q.figli[k] ??= nodo(); n++; } tagli.push(n); }
  if (n < 2) throw new Error('parola troppo corta nei dati: ' + voce); (q.fine ??= []).push({ modo: modo === 'intera' && pezzi.length > 1 ? 'frase' : modo, tagli });
}
const albero = (l: [readonly string[], Modo][]) => { const r = nodo(); for (const [voci, modo] of l) for (const v of voci) metti(r, v, modo); return r; };
const pezziComuni = new Set<string>(parole.pezzi);

/** da qui comincia una parola: anche "GMPaolo" e "xXculoXx" si leggono, e una cifra attaccata non nasconde niente */
const X = 23, cornice = (i: number, passo: 1 | -1) => { let k = i; while (k >= 0 && k < L.quante && L.codice[k] === X && (passo > 0 ? k === i || L.prima[k] === SEGUE : k === i || L.prima[k + 1] === SEGUE)) k += passo; return k !== i && (k < 0 || k >= L.quante || (passo > 0 ? L.prima[k] !== SEGUE : L.prima[k + 1] !== SEGUE)); };
const comincia = (i: number) => i === 0 || L.prima[i] !== SEGUE || !L.vera[i - 1] || cornice(i - 1, -1) || (!!L.grande[i] && (!L.grande[i - 1] || (i + 1 < L.quante && L.prima[i + 1] === SEGUE && !!L.vera[i + 1] && !L.grande[i + 1])));
const finisce = (i: number) => i >= L.quante || comincia(i) || !L.vera[i] || cornice(i, 1);
const solaLettera = (i: number) => i >= 0 && i < L.quante && (i === 0 || L.prima[i] !== SEGUE) && (i + 1 >= L.quante || L.prima[i + 1] !== SEGUE);
/** la parola che contiene la lettera i, per intero */
const inizioDi = (i: number) => { while (i > 0 && L.prima[i] === SEGUE) i--; return i; }, fineDi = (i: number) => { while (i < L.quante && (L.prima[i] === SEGUE)) i++; return i; };
const scritta = (da: number, a: number) => { let s = ''; for (let i = da; i < a; i++) s += L.codice[i] === I_O_L ? 'i' : String.fromCharCode(A + L.codice[i]!); return s; };

/** Le lettere da `da` ad `a` (esclusa) sono una parola dell'albero. passaggi: a che profondità si è entrati in una parola nuova */
function buona(f: Fine, da: number, a: number, passaggi: number[]): boolean {
  let vere = 0; for (let i = da; i < a; i++) vere += L.vera[i]!; if (vere < VERE_MINIME) return false;
  if (!passaggi.length) return f.modo === 'dentro' || (comincia(da) && (f.modo === 'inizio' || finisce(a)));
  // la parola passa sopra a spazi o punti: deve cominciare dove comincia una parola
  if (da > 0 && L.prima[da] === SEGUE) return false; const fine = fineDi(a); if (f.modo !== 'dentro' && f.modo !== 'inizio' && fine !== a) return false;
  let sole = true, spazi = false, misto = false; for (let i = da; i < a; i++) { if (i > da && L.prima[i] === SEGUE) sole = false; if (i > da && L.prima[i] !== SEGUE) { if (L.prima[i] === MISTO) misto = true; if (L.prima[i] !== SEGNI) spazi = true; } }
  if (fine !== a) sole = false;
  if (sole) return a - da >= 3 && !solaLettera(da - 1) && (f.modo === 'dentro' || f.modo === 'inizio' || !solaLettera(a));      // c a z z o
  if (misto) return false;                                                                                                     // "mio dio, cane": due frasi diverse
  if (f.modo === 'frase' && passaggi.length === f.tagli.length - 1 && passaggi.every((p, i) => p === f.tagli[i])) return true;   // porco dio
  if (!spazi) return true;                                                                                                     // ca.zzo
  if (fine - a > AVANZO) return false;
  for (let i = da; i < fine;) { let j = i + 1; while (j < fine && L.prima[j] === SEGUE) j++; if (pezziComuni.has(scritta(i, j)) || !L.vera.subarray(i, j).includes(1)) return false; i = j; } return true;   // caz zo, ma non "it's hit" né "51 UTC"
}
/** Cerca da ogni lettera. trovata: da, a (in lettere). Ferma la ricerca se ridà true */
function cerca(radice: Nodo, trovata: (da: number, a: number) => boolean): boolean {
  const passaggi: number[] = [], /** posti già guardati dopo una lettera ripetuta: senza, "kkkkkkk" costerebbe quanto tutti i modi di dividerla */ gia = new Set<number>(); let da = 0;
  const vai = (q: Nodo, i: number, profondo: number, ultimo: number): boolean => {
    if (profondo < i - da) { const k = q.n * (MASSIMO + 1) + i; if (gia.has(k)) return false; gia.add(k); }
    if (q.fine) for (const f of q.fine) if (buona(f, da, i, passaggi) && trovata(da, i)) return true;
    if (i >= L.quante) return false; const nuova = i > da && L.prima[i] !== SEGUE, c = L.codice[i]!; if (nuova) passaggi.push(profondo);
    const prova = (k: number) => { const f = q.figli[k]; return !!f && vai(f, i + 1, profondo + 1, k); };
    const r = (c === I_O_L ? prova(8) || prova(11) : prova(c)) || (i > da && (c === ultimo || (c === I_O_L && (ultimo === 8 || ultimo === 11))) && vai(q, i + 1, profondo, ultimo));      // la stessa lettera un'altra volta: cazzzo
    if (nuova) passaggi.pop(); return r;
  };
  for (; da < L.quante; da++) { if (gia.size) gia.clear(); if (vai(radice, da, 0, -1)) return true; } return false;
}

// ---- gli alberi si fanno al primo uso: aprire il file non costa niente
let pronti: { chat: Nodo; nomi: Nodo; innocue: Nodo; personale: Nodo; interi: Nodo; innocui: Nodo } | undefined;
function alberi() {
  if (pronti) return pronti; const stelle = (l: readonly string[]): [string[], Modo][] => [[l.filter((x) => x.endsWith('*')).map((x) => x.slice(0, -1)), 'inizio'], [l.filter((x) => !x.endsWith('*')), 'intera']];
  const base: [readonly string[], Modo][] = [[parole.dentro, 'dentro'], [parole.inizio, 'inizio'], [parole.intere, 'intera'], [parole.frasi, 'frase']], N = parole.soloNomi;
  const propri = [...MOSTRI.values()].filter((m) => m.tipo === 'elite' || m.tipo === 'capo' || m.tipo === 'boss_dungeon').flatMap((m) => [m.nome, m.nome.split(',')[0]!]), regni = [...Object.keys(DATI.regole.regni).filter((r) => typeof (DATI.regole.regni as Record<string, unknown>)[r] === 'object' && r !== 'aperti')];
  /** un nome intero si confronta senza spazi: "ReSepolto" è il Re Sepolto */
  const uniti = [...new Set([...propri, ...regni, ...riservati.interi])].map((n) => n.replace(/[^\p{L}]/gu, ''));
  return (pronti = { chat: albero(base), nomi: albero([...base, [N.dentro, 'dentro'], [N.inizio, 'inizio'], [N.intere, 'intera']]), innocue: albero(stelle(parole.innocue)), personale: albero([[riservati.personaleDentro, 'dentro'], [riservati.personale, 'intera']]), interi: albero([[[...uniti, ...uniti.flatMap((n) => riservati.articoli.map((a) => a + n))], 'intera']]), innocui: albero(stelle(riservati.innocui)) });
}
/** le parti cattive che non stanno dentro a una parola buona, in lettere */
function cattive(radice: Nodo, buone: Nodo, unaBasta: boolean): [number, number][] {
  const l: [number, number][] = []; let ok: [number, number][] | undefined;
  cerca(radice, (da, a) => { if (!ok) { ok = []; cerca(buone, (x, y) => { ok!.push([x, y]); return false; }); } if (ok.some(([x, y]) => x <= da && y >= a)) return false; l.push([da, a]); return unaBasta; }); return l;
}

/** Il testo con le parole offensive coperte da asterischi. Se non c'è niente da coprire ridà lo stesso testo. */
export function copri(testo: string): string {
  scomponi(testo); const { chat, innocue } = alberi(), l = cattive(chat, innocue, false); if (!l.length) return testo;
  const via = new Uint8Array(testo.length); for (const [da, a] of l) { let f = fineDi(a); if (solaLettera(a - 1)) while (solaLettera(f)) f++; for (let i = L.da[inizioDi(da)]!, fine = L.a[f - 1]!; i < fine; i++) via[i] = 1; }   // c a z z a t e: fino in fondo
  let r = ''; for (let i = 0; i < testo.length;) { const cp = testo.codePointAt(i)!, c = String.fromCodePoint(cp); r += !via[i] || /\s/.test(c) ? c : SEGNO_MUTO.test(c) ? '' : '*'; i += c.length; } return r;
}
/** Il nome di una cosa di un giocatore (famiglio, cavallo) o suo: contiene una parola offensiva. */
export function offende(nome: string): boolean { scomponi(nome); const { nomi, innocue } = alberi(); return cattive(nomi, innocue, true).length > 0; }
/** Il nome appartiene al gioco o a chi lo gestisce. */
export function riservato(nome: string): boolean {
  const { personale, interi, innocui } = alberi(); scomponi(nome); if (cattive(personale, innocui, true).length) return true;
  scomponi(nome, true); return [interi, personale].some((r) => cerca(r, (da, a) => da === 0 && a === L.quante));
}
/** Perché un personaggio nuovo non può chiamarsi così; null = può. È anche la chiave del testo: rete.chiusa.<motivo> */
export const nomeNo = (nome: string): 'nome_vietato' | 'nome_riservato' | null => (offende(nome) ? 'nome_vietato' : riservato(nome) ? 'nome_riservato' : null);
