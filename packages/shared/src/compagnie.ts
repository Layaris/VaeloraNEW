// Le Compagnie (docs/12): nomi, gradi, stendardo. Le stesse regole per chi scrive (client) e per chi decide (server).
import { curvaDi, DATI } from './dati.ts';

const C = DATI.compagnie, S = C.semplice, B = C.stendardo;
export type Permesso = 'invitare' | 'espellere' | 'annunci';
export const PERMESSI: readonly Permesso[] = ['invitare', 'espellere', 'annunci'];
/** i gradi dal più alto al più basso: nei salvataggi c'è il posto. 0 = Capitano */ export const GRADI = S.gradi as readonly { id: string; libero?: boolean; puo: string[] }[];
/** quanto può essere grande: per ora tutte sono di livello 1 (i livelli arrivano dopo) */ export const membriMassimi = (livello = 1) => C.membri.filter((r) => r.livello <= livello).at(-1)!.max;
/** quello che un grado può fare; il Capitano può tutto */ export const puo = (gradi: readonly { puo: readonly string[] }[], grado: number, che: Permesso) => grado === 0 || !!gradi[grado]?.puo.includes(che);

/** lettere che NFKD non riduce da sola a quelle semplici */ const FUSE: Record<string, string> = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i', ħ: 'h', ŧ: 't' };
/** Due nomi con la stessa chiave sono lo stesso nome: contano solo le lettere, senza accenti, maiuscole, spazi, trattini e apostrofi. */
export const chiaveCompagnia = (nome: string) => nome.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[ßæœøłđðþıħŧ]/g, (c) => FUSE[c]!).replace(/[^a-z0-9]/g, '');
/** Il nome pulito (spazi doppi tolti), o null se non va: lettere latine, anche accentate, con spazi, apostrofi e trattini in mezzo. */
export function nomeCompagnia(nome: unknown): string | null {
  if (typeof nome !== 'string' || nome.length > 60) return null; const n = nome.normalize('NFC').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
  return n.length >= S.nome.min && n.length <= S.nome.max && /^\p{Script=Latin}+(?:[ '-]\p{Script=Latin}+)*$/u.test(n) && chiaveCompagnia(n).length >= S.nome.min ? n : null;
}
/** La sigla: quattro lettere semplici o cifre, sempre maiuscole, e almeno una è una lettera. */
export function siglaCompagnia(sigla: unknown): string | null { if (typeof sigla !== 'string') return null; const s = sigla.trim().toUpperCase(); return s.length === S.sigla && /^[A-Z0-9]+$/.test(s) && /[A-Z]/.test(s) ? s : null; }
/** Il nome di uno dei tre gradi liberi. */
export function etichettaGrado(nome: unknown): string | null { if (typeof nome !== 'string' || nome.length > 60) return null; const n = nome.normalize('NFC').replace(/\s+/g, ' ').trim(); return n.length >= S.etichetta.min && n.length <= S.etichetta.max && /^\p{Script=Latin}+(?:[ '-]\p{Script=Latin}+)*$/u.test(n) ? n : null; }

/** quante scelte ci sono per ogni parte: sagoma, campo, simbolo, colore del campo, colore del disegno, colore del simbolo */
export const PARTI_STENDARDO: readonly number[] = [B.sagome.length, B.campi.length, B.simboli.length, B.colori.length, B.colori.length, B.colori.length];
/** Uno stendardo che esiste e si legge: il simbolo non ha il colore del campo su cui sta. */
export const stendardoBuono = (s: unknown): s is number[] => Array.isArray(s) && s.length === PARTI_STENDARDO.length && s.every((n, i) => Number.isInteger(n) && n >= 0 && n < PARTI_STENDARDO[i]!) && s[5] !== s[3];

// ------------------------------------------------------------------ la seconda parte: livelli, deposito, guerre, sala (dati/compagnie.json, blocco `seconda`)
const D2 = C.seconda, L2 = D2.livelli, MISSIONI = L2.missioni;
export type PezzoCompagnie = 'livelli' | 'deposito' | 'guerre' | 'sala';
/** acceso? Lo guarda solo il server: chi gioca lo sa da quello che riceve */ export const accesa = (che: PezzoCompagnie): boolean => (D2.accese as Record<PezzoCompagnie, boolean>)[che];
export const qualcosaAccesa = () => accesa('livelli') || accesa('deposito') || accesa('guerre') || accesa('sala');
export type Permesso2 = 'vedere' | 'prendere' | 'tesoro' | 'guerre' | 'costruire';
/** vedere: il deposito, e metterci cose. prendere: dal deposito, fino al limite del giorno. tesoro: prendere gli Aurei. guerre: sfidare e accettare. costruire: la sala */
export const PERMESSI2: readonly Permesso2[] = ['vedere', 'prendere', 'tesoro', 'guerre', 'costruire'];
/** limite: quante volte al giorno si può prendere dal deposito; 0 = quante si vuole */ export interface Grado2 { puo: Permesso2[]; limite: number }
export const GRADI2 = D2.gradi as readonly Grado2[];
export const puo2 = (gradi: readonly Grado2[], grado: number, che: Permesso2) => grado === 0 || !!gradi[grado]?.puo.includes(che);

/** Livello di una Compagnia con tutti i punti fatti da quando è nata: quanti ne ha in questo livello e quanti ne servono per il prossimo (0 = è al massimo). */
export function livelloCompagnia(punti: number): { livello: number; punti: number; perSalire: number } {
  let livello = 1; for (const p of L2.puntiPerSalire) { if (livello >= C.livelloMassimo) break; if (punti < p) return { livello, punti: Math.floor(punti), perSalire: p }; punti -= p; livello++; } return { livello, punti: 0, perSalire: 0 };
}
/** tutti i punti che servono per arrivare a un livello */ export const puntiPerLivello = (livello: number) => L2.puntiPerSalire.slice(0, livello - 1).reduce((a, b) => a + b, 0);
/** L'esperienza donata vale i minuti di caccia che è costata: così un livello 20 e un livello 60 che giocano lo stesso tempo contano uguale. */
export const puntiDaEsperienza = (esp: number, livello: number) => { const v = curvaDi(livello); return (esp / (v.expPerSalire / v.minutiDaSolo)) * L2.puntiPerMinutoDiCaccia; };
/** quanta esperienza si può ancora donare oggi */ export const espDonabile = (guadagnata: number, donata: number) => Math.max(0, Math.floor(guadagnata * L2.espMassimaDelGiorno) - donata);
/** solo i primi Aurei del giorno danno punti; gli altri vanno nella tesoreria e basta */ export const puntiDaAurei = (aurei: number, giaOggi: number) => Math.max(0, Math.min(aurei, L2.aureiConPuntiAlGiorno - giaOggi)) / L2.aureiPerPunto;

export type MissioneCompagnia = 'mostri' | 'pietre' | 'elite' | 'giornate';
/** Le tre missioni di una settimana: girano da sole, uguali per tutti. `membri`: quanti hanno giocato negli ultimi giorni quando la settimana comincia. */
export function missioniDellaSettimana(settimana: number, membri: number): { id: MissioneCompagnia; su: number; punti: number }[] {
  const E = MISSIONI.elenco, n = Math.max(MISSIONI.membriMinimi, Math.min(MISSIONI.membriMassimi, membri)); return Array.from({ length: MISSIONI.aSettimana }, (_, i) => E[(settimana + i) % E.length]!).map((m) => ({ id: m.id as MissioneCompagnia, su: m.aTesta * n, punti: MISSIONI.punti }));
}
/** giorno italiano -> settimana, da lunedì (il giorno 0, 1 gennaio 1970, era un giovedì) */ export const settimanaDi = (giorno: number) => Math.floor((giorno + 3) / 7);

export type ModoGuerra = 'campo' | 'arena' | 'stendardo' | 'assedio';
export interface RegolaGuerra { id: ModoGuerra; misure: number[]; minuti?: number; velocita?: number; raggio?: number; tornaSecondi?: number }
export const MODI_GUERRA = D2.guerre.modi as readonly RegolaGuerra[];
/** Punti in classifica dopo una guerra: chi batte uno più forte prende di più, e quelli presi da uno li perde l'altro. esito: 1 vince il primo, 0 il secondo, 0,5 pari */
export function dopoGuerra(a: number, b: number, esito: number): [number, number] { const atteso = 1 / (1 + 10 ** ((b - a) / 400)), d = Math.round(D2.guerre.punteggio.passo * (esito - atteso)); return [a + d, b - d]; }
export type StanzaSala = 'salone' | 'magazzino' | 'addestramento' | 'trofei' | 'forgia' | 'giardino' | 'stalla' | 'altare';
export const STANZE = D2.sala.stanze as readonly { id: StanzaSala; livello: number; costo: number; potenziamento?: number; /** non si costruisce ancora */ manca?: boolean }[];
