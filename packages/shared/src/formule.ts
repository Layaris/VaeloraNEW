// Formule di gioco di Vaelora: strumenti/formule.mjs in TypeScript, stessi risultati (lo controlla formule.test.ts).
import type { Classe } from '@vaelora/protocol';
import { DATI } from './dati.ts';

export type Statistiche = { vit: number; int: number; for: number; des: number };
export type Grado = 'C' | 'B' | 'A' | 'S';

export const LIVELLO_MASSIMO = 100;
/** Moltiplicatore delle statistiche base dell'oggetto, da +0 a +9 */
export const MOLT_PIU = [1, 1.05, 1.10, 1.16, 1.23, 1.31, 1.40, 1.52, 1.66, 1.85];

// Valori base di un oggetto comune del livello indicato, a +0
export const attArma = (l: number): number => 14 + 1.9 * l + 0.022 * l * l;
export const difSet = (l: number): number => 12 + 1.5 * l + 0.012 * l * l;
export const QUOTE_SET = { armatura: 0.45, scudo: 0.22, elmo: 0.19, stivali: 0.14 };

export const PESI_ATT: Record<Classe, { for: number; des: number; int: number }> = {
  guerriero: { for: 1.6, des: 0.6, int: 0 },
  ninja: { for: 1.1, des: 1.1, int: 0 },
  eclissario: { for: 1.1, des: 0, int: 1.1 },
  sciamana: { for: 0.4, des: 0, int: 1.8 },
};

/** Attacco sapendo già quanto dà l'arma indossata (grado, rarità e tipo compresi). */
export function attaccoConArma({ classe, lv, stat, arma, bonus = 0 }: { classe: Classe; lv: number; stat: Statistiche; arma: number; bonus?: number }): number {
  const w = PESI_ATT[classe];
  const base = arma + 2 * lv + w.for * stat.for + w.des * stat.des + w.int * stat.int;
  return base * (1 + bonus);
}
export function attacco({ classe, lv, stat, armaLv, piu = 0, bonus = 0 }: { classe: Classe; lv: number; stat: Statistiche; armaLv: number; piu?: number; bonus?: number }): number {
  return attaccoConArma({ classe, lv, stat, arma: attArma(armaLv) * moltPiu(piu), bonus });
}

/** Difesa sapendo già quanto danno i pezzi indossati. */
export function difesaConSet({ lv, stat, set, bonus = 0 }: { lv: number; stat: Statistiche; set: number; bonus?: number }): number {
  return (set + lv + 0.8 * stat.vit) * (1 + bonus);
}
export function difesa({ lv, stat, setLv, piu = 0, bonus = 0 }: { lv: number; stat: Statistiche; setLv: number; piu?: number; bonus?: number }): number {
  return difesaConSet({ lv, stat, set: difSet(setLv) * moltPiu(piu), bonus });
}

export function vitaMassima({ lv, stat, moltClasse, fissi = 0, bonus = 0 }: { lv: number; stat: Statistiche; moltClasse: number; fissi?: number; bonus?: number }): number {
  return ((300 + 42 * lv + 0.25 * lv * lv + stat.vit * (8 + 0.14 * lv)) * moltClasse + fissi) * (1 + bonus);
}
export function manaMassimo({ lv, stat, moltClasse, fissi = 0 }: { lv: number; stat: Statistiche; moltClasse: number; fissi?: number }): number {
  return (120 + 11 * lv + stat.int * (5 + 0.06 * lv)) * moltClasse + fissi;
}

/** Danno di un colpo: mai zero, mai "muro". coeff = 1 per l'attacco base, altrimenti il coefficiente dell'abilità. */
export function danno({ att, dif, coeff = 1, critico = false, bonus = 0, pvp = false, coeffPvp = 1 }: { att: number; dif: number; coeff?: number; critico?: boolean; bonus?: number; pvp?: boolean; coeffPvp?: number }): number {
  let d = att * coeff * (att / (att + dif));
  if (critico) d *= 1.8;
  d *= 1 + bonus;
  if (pvp) d *= coeffPvp;
  return Math.max(1, d);
}

/** Potenza di un'abilità: livello 1..10, poi gradi C, B, A, S con i libri letti (0..10) */
export function potenzaAbilita(livello: number, grado: Grado | null = null, libri = 0): number {
  if (!grado) return 1 + 0.04 * (livello - 1);
  if (grado === 'C') return 1.50 + 0.025 * libri;
  if (grado === 'B') return 1.75 + 0.035 * libri;
  if (grado === 'A') return 2.10 + 0.040 * libri;
  return 2.50;
}

/** p può essere frazionario (valore medio) */
export function moltPiu(p: number): number {
  const a = Math.floor(p), b = Math.min(9, a + 1), t = p - a;
  return MOLT_PIU[a] * (1 - t) + MOLT_PIU[b] * t;
}

/** Esperienza di un mostro normale del livello l */
export const espMostro = (l: number): number => Math.round(10 * (1 + 0.55 * (l - 1)) * Math.pow(1.035, l - 1));
/** Aurei medi lasciati da un mostro normale (già mediati sulla probabilità) */
export const aureiMostro = (l: number): number => 2 + 0.9 * Math.pow(l, 1.42);

export const ESP_RELATIVA: readonly (readonly [number, number])[] = [[10, 1.20], [5, 1.10], [3, 1.06], [1, 1.02], [-1, 1.0], [-3, 0.95], [-5, 0.88], [-7, 0.78], [-8, 0.70], [-9, 0.60],
  [-10, 0.48], [-11, 0.36], [-12, 0.25], [-13, 0.15], [-14, 0.08], [-15, 0.03]];
/** Quanto vale l'esperienza in base alla differenza (livello mostro - livello giocatore) */
export function espRelativa(diff: number): number {
  for (const [d, m] of ESP_RELATIVA) if (diff >= d) return m;
  return 0;
}
/** Massimo di esperienza che un'uccisione può dare, come quota del livello */
/** quanta parte del livello può dare al massimo una sola uccisione (dati/regole.json, esperienza.tettoPerUccisione) */
export const TETTI_UCCISIONE: [number, number][] = [[5, 0.20], [10, 0.10], [20, 0.05], [30, 0.03], [50, 0.02], [100, 0.01]];
export const tettoUccisione = (lv: number): number => (TETTI_UCCISIONE.find(([fino]) => lv <= fino) ?? TETTI_UCCISIONE.at(-1)!)[1];

/** indice = giocatori vicini e attivi */
export const BONUS_GRUPPO = [0, 0, 0.20, 0.40, 0.55, 0.70, 0.85, 1.00, 1.15];
/** livelli = membri vicini e attivi; restituisce l'esperienza di ciascuno, nello stesso ordine. Senza expPerSalire il tetto non si applica. */
export function espGruppo({ mostroLv, livelli, modo = 'equa', affiatamento = 0, moltTipo = 1, expPerSalire = null }: { mostroLv: number; livelli: number[]; modo?: 'equa' | 'livello'; affiatamento?: number; moltTipo?: number; expPerSalire?: ((livello: number) => number) | null }): number[] {
  const n = livelli.length, somma = livelli.reduce((a, b) => a + b, 0);
  const max = Math.max(...livelli), min = Math.min(...livelli);
  if (n > 8) throw new Error('massimo 8 giocatori');
  if (n > 1 && max - min > 20) throw new Error('più di 20 livelli di differenza: l\'esperienza non si condivide');
  return livelli.map((lv) => {
    const lvUtile = Math.min(mostroLv, lv + 10);                       // antitraino
    const quota = n === 1 ? 1 : modo === 'equa' ? 1 / n : lv / somma;
    let e = espMostro(lvUtile) * moltTipo * (1 + BONUS_GRUPPO[n]) * (1 + affiatamento) * quota * espRelativa(mostroLv - lv);
    if (expPerSalire && lv < LIVELLO_MASSIMO) e = Math.min(e, expPerSalire(lv) * tettoUccisione(lv));
    return Math.round(e);
  });
}

/** Coefficiente dei danni tra giocatori: usa il livello di chi attacca (valori da regole.pvp.coefficienteDanno). */
export const coeffPvp = (lv: number, c: { al15: number; perLivello: number }): number => c.al15 - c.perLivello * Math.max(0, lv - 15);

/** Quanto pesa il danno di una Via contro un altro giocatore, secondo il livello di chi colpisce (regole.pvp.vie). Con un'arma diversa dalla solita vale la riga di fattoriArma, se c'è. Senza Via, o fuori elenco, 1. */
export function fattoreVia(via: string | null | undefined, lv: number, arma = ''): number {
  const { livelli, fattori, fattoriArma } = DATI.regole.pvp.vie, f = via ? (fattoriArma as Record<string, Record<string, number[]>>)[via]?.[arma] ?? (fattori as Record<string, number[]>)[via] : undefined; if (!f) return 1;
  let i = 0; while (i < livelli.length - 1 && lv > livelli[i + 1]!) i++;
  if (i === livelli.length - 1) return f[i]!;
  const t = Math.min(1, Math.max(0, (lv - livelli[i]!) / (livelli[i + 1]! - livelli[i]!))); return f[i]! + (f[i + 1]! - f[i]!) * t;
}

/** titolo della Fama: da -4 a 4 (docs/11.6) */
export const gradoFama = (fama: number): number => Math.sign(fama) * DATI.regole.fama.soglie.filter((s) => Math.abs(fama) >= s).length;
