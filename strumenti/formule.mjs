// Formule di gioco di Vaelora. Una sola copia: la usano il server, il client (solo per mostrare i numeri) e il simulatore.
// Quando il progetto parte, questo file diventa packages/shared/src/formule.ts.

export const LIVELLO_MASSIMO = 100;

// Moltiplicatore delle statistiche base dell'oggetto, da +0 a +9
export const MOLT_PIU = [1, 1.05, 1.10, 1.16, 1.23, 1.31, 1.40, 1.52, 1.66, 1.85];

// Valori base di un oggetto comune del livello indicato, a +0
export const attArma = (l) => 14 + 1.9 * l + 0.022 * l * l;            // arma a una mano
export const difSet = (l) => 12 + 1.5 * l + 0.012 * l * l;             // somma di armatura, elmo, scudo, stivali
export const QUOTE_SET = { armatura: 0.45, scudo: 0.22, elmo: 0.19, stivali: 0.14 };

// Attacco: ogni classe usa due caratteristiche
export const PESI_ATT = {
  guerriero: { for: 1.6, des: 0.6, int: 0 },
  ninja: { for: 1.1, des: 1.1, int: 0 },
  eclissario: { for: 1.1, des: 0, int: 1.1 },
  sciamana: { for: 0.4, des: 0, int: 1.8 },
};

export function attacco({ classe, lv, stat, armaLv, piu = 0, bonus = 0 }) {
  const w = PESI_ATT[classe];
  const base = attArma(armaLv) * moltPiu(piu) + 2 * lv + w.for * stat.for + w.des * stat.des + w.int * stat.int;
  return base * (1 + bonus);
}

export function difesa({ lv, stat, setLv, piu = 0, bonus = 0 }) {
  return (difSet(setLv) * moltPiu(piu) + lv + 0.8 * stat.vit) * (1 + bonus);
}

export function vitaMassima({ lv, stat, moltClasse, fissi = 0, bonus = 0 }) {
  return ((300 + 42 * lv + 0.25 * lv * lv + stat.vit * (8 + 0.14 * lv)) * moltClasse + fissi) * (1 + bonus);
}

export function manaMassimo({ lv, stat, moltClasse, fissi = 0 }) {
  return (120 + 11 * lv + stat.int * (5 + 0.06 * lv)) * moltClasse + fissi;
}

// Danno di un colpo: mai zero, mai "muro". coeff = 1 per l'attacco base, altrimenti il coefficiente dell'abilità.
export function danno({ att, dif, coeff = 1, critico = false, bonus = 0, pvp = false, coeffPvp = 1 }) {
  let d = att * coeff * (att / (att + dif));
  if (critico) d *= 1.8;
  d *= 1 + bonus;
  if (pvp) d *= coeffPvp;
  return Math.max(1, d);
}

// Potenza di un'abilità: livello 1..10, poi gradi C, B, A, S con i libri letti (0..10)
export function potenzaAbilita(livello, grado = null, libri = 0) {
  if (!grado) return 1 + 0.04 * (livello - 1);
  if (grado === 'C') return 1.50 + 0.025 * libri;   // 10 libri -> B
  if (grado === 'B') return 1.75 + 0.035 * libri;   // 10 libri -> A
  if (grado === 'A') return 2.10 + 0.040 * libri;   // 10 Pietre del Ricordo -> S
  return 2.50;
}

// piu può essere frazionario nel simulatore (valore medio)
export function moltPiu(p) {
  const a = Math.floor(p), b = Math.min(9, a + 1), t = p - a;
  return MOLT_PIU[a] * (1 - t) + MOLT_PIU[b] * t;
}

// Esperienza di un mostro normale del livello l
export const espMostro = (l) => Math.round(10 * (1 + 0.55 * (l - 1)) * Math.pow(1.035, l - 1));

// Aurei medi lasciati da un mostro normale (già mediati sulla probabilità)
export const aureiMostro = (l) => 2 + 0.9 * Math.pow(l, 1.42);

// Quanto vale l'esperienza in base alla differenza (livello mostro - livello giocatore)
export function espRelativa(diff) {
  const t = [[10, 1.20], [5, 1.10], [3, 1.06], [1, 1.02], [-1, 1.0], [-3, 0.95], [-5, 0.88], [-7, 0.78], [-8, 0.70], [-9, 0.60],
    [-10, 0.48], [-11, 0.36], [-12, 0.25], [-13, 0.15], [-14, 0.08], [-15, 0.03]];
  for (const [d, m] of t) if (diff >= d) return m;
  return 0;
}

// Massimo di esperienza che un'uccisione può dare, come quota del livello
/** quanta parte del livello può dare al massimo una sola uccisione (dati/regole.json, esperienza.tettoPerUccisione) */
export const TETTI_UCCISIONE = [[5, 0.20], [10, 0.10], [20, 0.05], [30, 0.03], [50, 0.02], [100, 0.01]];
export const tettoUccisione = (lv) => (TETTI_UCCISIONE.find(([fino]) => lv <= fino) ?? TETTI_UCCISIONE.at(-1))[1];

// ---------------------------------------------------------------- esperienza condivisa (vedi docs/01)
export const BONUS_GRUPPO = [0, 0, 0.20, 0.40, 0.55, 0.70, 0.85, 1.00, 1.15];   // indice = giocatori vicini e attivi

// livelli = livelli dei membri vicini e attivi; restituisce l'esperienza di ciascuno, nello stesso ordine.
// expPerSalire(livello) serve per il tetto; se manca, il tetto non si applica.
export function espGruppo({ mostroLv, livelli, modo = 'equa', affiatamento = 0, moltTipo = 1, expPerSalire = null }) {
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
