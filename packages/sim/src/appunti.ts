// Conti già fatti su un'entità, per non rifarli a ogni colpo: nella folla ognuno porta decine di effetti (un veleno per ogni nemico) e prende decine di colpi al passo.
// Si rifanno solo quando cambia un effetto che conta. I valori che cambiano da soli (scudo, pronto, segna) non si copiano: si leggono sempre dall'effetto.
import { APPUNTI, type Effetto, type Entita } from './nucleo.ts';

/** numeri che un effetto si porta dietro e che infliggi guarda */
const CHIAVI = ['fermo', 'segna', 'affilato', 'colpoOgni', 'controlloOgni', 'veloMana', 'fame', 'schivate'] as const;
export const FERMANO = new Set(['stordimento', 'caduta', 'barcollamento']);
const PER_NOME = new Set(['segno_branco', 'scudo', 'velo', 'blocco', 'rallentamento', ...FERMANO]);

export interface Appunti {
  /** l'elenco e quanti erano: se qualcuno lo cambia da fuori ci se ne accorge */ lista: Effetto[] | null; n: number;
  /** effetti da guardare uno per uno, nel loro ordine */ speciali: Effetto[];
  // somme di quello che gli effetti dicono in `stat`
  dannoSubito: number; dannoInflitto: number; attacco: number; difesa: number; cure: number; cureRicevute: number; furtoMana: number; corsa: number;
  velo: boolean; fermato: boolean; /** c'è qualcosa da guardare in chi colpisce (affilato, fermo, segna, fame) */ mira: boolean; /** in chi subisce, prima della vita (scudo, velo di mana, guscio) */ mezzo: boolean; /** il segno del branco */ branco: boolean; /** schivate in più che si è dato da solo */ schivate: number;
  /** prima di quest'ora nessun effetto finisce e nessun veleno morde */ sveglia: number;
  /** dentro una zona sicura? Vale finché sta in quel punto */ px: number; pz: number; sicuro: boolean; /** o in un prato dei principianti */ prato: boolean;
}
const conta = (f: Effetto) => { if (f.stat || PER_NOME.has(f.id)) return true; const d = f.dati; if (d) for (const k of CHIAVI) if (d[k] !== undefined) return true; return false; };

export function appunti(e: Entita): Appunti {
  return (e[APPUNTI] ??= { lista: null, n: -1, speciali: [], dannoSubito: 0, dannoInflitto: 0, attacco: 0, difesa: 0, cure: 0, cureRicevute: 0, furtoMana: 0, corsa: 0, velo: false, fermato: false, mira: false, mezzo: false, branco: false, schivate: 0, sveglia: -1, px: NaN, pz: NaN, sicuro: false, prato: false } satisfies Appunti) as Appunti;
}
function rifai(a: Appunti, e: Entita): Appunti {
  const l = e.effetti; a.lista = l; a.n = l.length; a.speciali = []; a.velo = a.fermato = a.mira = a.mezzo = a.branco = false; a.schivate = 0; a.sveglia = Infinity;
  a.dannoSubito = a.dannoInflitto = a.attacco = a.difesa = a.cure = a.cureRicevute = a.furtoMana = a.corsa = 0;
  for (let i = 0; i < l.length; i++) {
    const f = l[i]!; if (f.finoA < a.sveglia) a.sveglia = f.finoA; if (f.prossimoTick !== undefined && f.prossimoTick < a.sveglia) a.sveglia = f.prossimoTick;
    if (!conta(f)) continue; a.speciali.push(f); if (f.id === 'velo') a.velo = true; else if (f.id === 'scudo') a.mezzo = true; else if (f.id === 'segno_branco') a.branco = true; else if (FERMANO.has(f.id)) a.fermato = true;
    const d = f.dati; if (d) { if (d.affilato !== undefined || d.fermo !== undefined || d.segna !== undefined || d.fame !== undefined) a.mira = true; if (d.colpoOgni !== undefined || d.veloMana !== undefined) a.mezzo = true; if (f.da === e.id) a.schivate += d.schivate ?? 0; }
    const s = f.stat; if (!s) continue;
    a.dannoSubito += s.dannoSubito ?? 0; a.dannoInflitto += s.dannoInflitto ?? 0; a.attacco += s.attacco ?? 0; a.difesa += s.difesa ?? 0; a.cure += s.cure ?? 0; a.cureRicevute += s.cureRicevute ?? 0; a.furtoMana += s.furtoMana ?? 0; a.corsa += s.corsa ?? 0;
  }
  return a;
}
/** i conti di adesso */
export function conti(e: Entita): Appunti { const a = (e[APPUNTI] as Appunti | undefined) ?? appunti(e); return a.lista === e.effetti && a.n === e.effetti.length ? a : rifai(a, e); }
/** dopo che qualche effetto è finito o ha morso: quando tocca al prossimo. Il resto dei conti, se vale, resta */
export function risveglia(e: Entita) { const a = appunti(e), l = e.effetti; if (a.lista !== l || a.n !== l.length) return; let t = Infinity; for (let i = 0; i < l.length; i++) { const f = l[i]!; if (f.finoA < t) t = f.finoA; if (f.prossimoTick !== undefined && f.prossimoTick < t) t = f.prossimoTick; } a.sveglia = t; }
/** è cambiato (o sta per sparire) questo effetto: se conta, i conti si rifanno la prossima volta; se no si tiene solo il numero */
export function cambiato(e: Entita, f: Effetto, quanti: -1 | 0 | 1) { const a = appunti(e); if (a.lista !== e.effetti || conta(f)) { a.n = -1; return; } if (a.n >= 0) a.n += quanti; const t = f.prossimoTick !== undefined && f.prossimoTick < f.finoA ? f.prossimoTick : f.finoA; if (quanti >= 0 && t < a.sveglia) a.sveglia = t; }
