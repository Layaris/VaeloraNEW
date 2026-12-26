// Le Compagnie (docs/12): nomi, gradi, stendardo. Le stesse regole per chi scrive (client) e per chi decide (server).
import { DATI } from './dati.ts';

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
