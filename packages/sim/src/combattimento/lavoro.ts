// Lo spazio di lavoro del combattimento dentro e.g.combattimento: tutto quello che serve tra un passo e l'altro e non è nel contratto.
import type { Comando, Vec2 } from '@vaelora/protocol';
import type { Entita } from '../nucleo.ts';

/** Somme già pronte di oggetti ed effetti (le scrive ricalcola). Quote: 0.1 = +10%. */
export interface Bonus {
  velocitaAttacco: number; furtoVita: number; riflesso: number; vitaAlSecondo: number; perforazione: number; dannoCritico: number; dannoAbilita: number; velocitaAbilita: number;
  schivata: number; blocco: number; menoDaGiocatori: number; resistenzaControlli: number; menoRallentamenti: number; rigeneraVita: number; rigeneraMana: number; pozioni: number; /** ruolo Eco del gruppo */ durataPotenziamenti: number;
  /** Frammenti d'Eco (docs/06.6) */ controMostri: number; controGiocatori: number; /** Incisioni contro una famiglia di mostri: famiglia → quota (spente in dati/famiglie.json) */ controFamiglia: Record<string, number> | null; menoRicarica: number;
}
export const BONUS_ZERO: Bonus = { velocitaAttacco: 0, furtoVita: 0, riflesso: 0, vitaAlSecondo: 0, perforazione: 0, dannoCritico: 0, dannoAbilita: 0, velocitaAbilita: 0, schivata: 0, blocco: 0, menoDaGiocatori: 0, resistenzaControlli: 0, menoRallentamenti: 0, rigeneraVita: 0, rigeneraMana: 0, pozioni: 0, durataPotenziamenti: 0, controMostri: 0, controGiocatori: 0, controFamiglia: null, menoRicarica: 0 };
/** per quanto si moltiplica la ricarica di un'abilità */
export const ricaricaDi = (b: Bonus) => (1 - b.menoRicarica) / (1 + b.velocitaAbilita);
export interface ArmaInUso { tipo: string; att: number; colpiAlSecondo: number; portata: number; scudo: boolean; /** quanto pesano il colpo normale e le abilità con quest'arma (dati/classi.json) */ colpo?: number; abilita?: number; abilitaDi?: string }
export interface Mossa { gettone: number; tipo: 'base' | 'abilita' | 'schiva'; /** da quando si può interrompere */ libera: number; /** da quando si torna a correre a passo pieno */ passoPieno: number; fine: number }
export type Premuto = Extract<Comando, { t: 'attacca' | 'abilita' | 'schiva' }>;

export interface Lavoro {
  b: Bonus; arma: ArmaInUso;
  dx: number; dz: number; /** metri di scarto col client ancora accettabili */ credito: number;
  mossa: Mossa | null; gettone: number; memoria: { c: Premuto; ora: number } | null;
  combo: number; ultimaBase: number; prossimaBase: number;
  /** movimento forzato: scatti, schivata, passo avanti */ spinta: { vx: number; vz: number; inizio: number; fine: number } | null;
  schivata: { x: number; z: number; ora: number; premiata: boolean } | null;
  ultimoPvp: number; libri: Record<string, number>; /** ultime operazioni pagate: chiave e motivo del no ('' = riuscita) */ operazioni: [string, string][];
  /** varianti: abilità con due cariche (quante sono via e quando torna la prossima), posto a cui tornare, da quando si sta fermi */ cariche: Record<string, { usate: number; prossima: number }>; ritorno: { x: number; z: number; finoA: number } | null; fermoDa: number;
  /** lanterne già accese in questo livello (0..3) */ lanterne: number;
  eco: { x: number; z: number; persa: number; finoA: number; /** della caduta di adesso: finché si è a terra la Lacrima la annulla */ adesso?: boolean } | null;
  /** quante volte un compagno mi ha rialzato in questo scontro (docs/02.5) */ rialzi: number;
  cadutoA: number; rigenera: number; pozione: { vita: Sorso; mana: Sorso };
}
export interface Sorso { alSecondo: number; finoA: number; prontaA: number }

export const nuovoLavoro = (arma: ArmaInUso): Lavoro => ({
  b: { ...BONUS_ZERO }, arma, dx: 0, dz: 0, credito: 0, mossa: null, gettone: 0, memoria: null, combo: 0, ultimaBase: -99, prossimaBase: 0, spinta: null, schivata: null,
  ultimoPvp: -999, libri: {}, operazioni: [], cariche: {}, ritorno: null, fermoDa: 0, lanterne: 0, eco: null, rialzi: 0, cadutoA: 0, rigenera: 0, pozione: { vita: { alSecondo: 0, finoA: 0, prontaA: 0 }, mana: { alSecondo: 0, finoA: 0, prontaA: 0 } },
});
export const lavoro = (e: Entita): Lavoro => e.g!.combattimento as Lavoro;
/** I tempi sono multipli di 0,05 scritti in virgola mobile: si confrontano con questo margine. */
export const EPS = 1e-6;
export type { Vec2 };
