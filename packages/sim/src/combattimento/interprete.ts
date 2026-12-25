// Legge le abilità di dati/classi.json: le frasi diventano numeri qui e in nessun altro posto. Se una frase non si capisce, errore subito.
import { DATI, type Grado } from '@vaelora/shared';
import type { Classe } from '@vaelora/protocol';

export type Forma =
  | { tipo: 'cono'; angolo: number; raggio: number } | { tipo: 'ventaglio'; angolo: number; raggio: number }
  | { tipo: 'cerchio'; raggio: number } | { tipo: 'linea'; lunghezza: number; larghezza: number }
  | { tipo: 'proiettile'; gittata: number; scoppio: number } | { tipo: 'bersaglio'; gittata: number }
  | { tipo: 'area'; raggio: number; gittata: number } | { tipo: 'salto'; raggio: number; gittata: number }
  | { tipo: 'catena'; nemici: number; gittata: number };
export type EffettoAbilita =
  | { tipo: 'rallentamento' | 'attacco' | 'difesa' | 'segno'; valore: number; sec: number; prob: number }
  | { tipo: 'caduta' | 'stordimento' | 'provocazione' | 'bruciatura' | 'silenzio'; sec: number; prob: number }
  | { tipo: 'spinta'; metri: number } | { tipo: 'togli'; quanti: number; prob: number };
export type Spostamento = { tipo: 'scatto' | 'passo' | 'salto'; metri: number } | { tipo: 'dietro' };
export type Destinazione = { se: true; gruppo: number; /** quota per i compagni */ quota: number; compagno?: number };
export interface Abilita {
  id: string; classe: Classe; via: string | null; tipo: 'attacco' | 'potenziamento' | 'cura'; livelloMinimo: number;
  forma: Forma | null; coefficiente: number; colpi: number; ricarica: number; /** quota del mana massimo */ mana: number;
  effetti: EffettoAbilita[]; spostamento: Spostamento | null;
  durata: number; bonus: { stat: string; valori: Record<string, number> }[]; su: Destinazione | null; cura: Record<string, number> | null;
  /** particolarità scritte nella descrizione */ extra: Particolari;
}
export interface Particolari {
  attira?: number; respinge?: boolean; controFermi?: number; critAlleSpalle?: number; ignoraDifesa?: number; bruciaMana?: number; caloSalto?: number;
  quotaBruciatura?: number; secondiArea?: number; dotColpiBase?: { quota: number; sec: number }; costoVita?: number; portata?: number; velo?: number; saldoDalGrado?: Grado; menoCuraPvp?: number; pulisce?: boolean;
  // solo nelle varianti
  attiraPrimo?: number; beveMana?: boolean; vitaPerColpito?: { quota: number; massimo: number }; curaIntorno?: number; corsaPiena?: boolean; curaGruppo?: { metri: number; quota: number }; scioglie?: boolean;
  /** durata dei colpi moltiplicata */ allunga?: number; /** durata dei colpi, se quella di base non c'è */ dura?: number; cariche?: number; critDanno?: number;
  /** l'area resta a terra */ resta?: { sec: number; striscia?: boolean }; /** la stessa forma si ripete dopo un po' */ ripeti?: { dopo: number; quota: number; indietro?: boolean };
  /** secondi per tornare dov'era */ ritorno?: number; carica?: { sec: number; danno: number }; saltoIndietro?: number; /** l'area segue il bersaglio, m/s */ segue?: number; /** lo scoppio arriva dopo, senza tenere fermo chi lancia */ ritardo?: number;
  /** il globo attraversa tutti, m/s */ attraversa?: number; cerca?: boolean; tornaAlPrimo?: boolean; rimbalzi?: number; curaPerSalto?: number;
  /** scudo ai compagni, in quota di vita: di chi lancia o di chi lo riceve */ scudo?: { quota: number; diChi: 'lancia' | 'riceve' }; manaDaiBruciati?: number; manaDalFurto?: boolean;
  veloAffilato?: boolean; velenoSomma?: number; velenoMenoCure?: number; curaLunga?: { subito: number; resto: number; sec: number }; daSolo?: number;
  /** numeri che l'effetto si porta dietro (li legge il combattimento) */ dati?: Record<string, number>;
}

const N = '(\\d+(?:,\\d+)?)';
const num = (s: string) => Number(s.replace(',', '.'));
const rad = (s: string) => (num(s) * Math.PI) / 180;
const LETTURE: [RegExp, (m: string[]) => Forma][] = [
  [new RegExp(`^cono ${N}°, ${N} m$`), (m) => ({ tipo: 'cono', angolo: rad(m[1]), raggio: num(m[2]) })],
  [new RegExp(`^ventaglio ${N}°, ${N} m$`), (m) => ({ tipo: 'ventaglio', angolo: rad(m[1]), raggio: num(m[2]) })],
  [new RegExp(`^cerchio attorno a sé, raggio ${N}$`), (m) => ({ tipo: 'cerchio', raggio: num(m[1]) })],
  [new RegExp(`^linea ${N} m, larga ${N}$`), (m) => ({ tipo: 'linea', lunghezza: num(m[1]), larghezza: num(m[2]) })],
  [new RegExp(`^proiettile ${N} m$`), (m) => ({ tipo: 'proiettile', gittata: num(m[1]), scoppio: 0 })],
  [new RegExp(`^proiettile ${N} m, scoppio raggio ${N}$`), (m) => ({ tipo: 'proiettile', gittata: num(m[1]), scoppio: num(m[2]) })],
  [new RegExp(`^bersaglio entro ${N} m$`), (m) => ({ tipo: 'bersaglio', gittata: num(m[1]) })],
  [new RegExp(`^area raggio ${N} fino a ${N} m$`), (m) => ({ tipo: 'area', raggio: num(m[1]), gittata: num(m[2]) })],
  [new RegExp(`^salto fino a ${N} m, area raggio ${N}$`), (m) => ({ tipo: 'salto', gittata: num(m[1]), raggio: num(m[2]) })],
  [new RegExp(`^catena fino a ${N} nemici, ${N} m$`), (m) => ({ tipo: 'catena', nemici: num(m[1]), gittata: num(m[2]) })],
];
export function leggiForma(testo: string): Forma {
  for (const [r, f] of LETTURE) { const m = testo.match(r); if (m) return f(m); }
  throw new Error('forma sconosciuta: ' + testo);
}
export function leggiEffetto(e: { tipo: string; sec?: number; prob?: number }): EffettoAbilita {
  const prob = e.prob ?? 1, sec = e.sec ?? 0; let m;
  if ((m = e.tipo.match(/^rallentamento (\d+)%$/))) return { tipo: 'rallentamento', valore: num(m[1]) / 100, sec, prob };
  if ((m = e.tipo.match(/^(attacco|difesa) -(\d+)%$/))) return { tipo: m[1] as 'attacco' | 'difesa', valore: -num(m[2]) / 100, sec, prob };
  if ((m = e.tipo.match(new RegExp(`^spinta ${N} m$`)))) return { tipo: 'spinta', metri: num(m[1]) };
  if ((m = e.tipo.match(/^toglie (\d+) potenziamento$/))) return { tipo: 'togli', quanti: num(m[1]), prob };
  if (e.tipo === 'caduta' || e.tipo === 'stordimento' || e.tipo === 'provocazione' || e.tipo === 'bruciatura') return { tipo: e.tipo, sec, prob };
  throw new Error('effetto sconosciuto: ' + e.tipo);
}
export function leggiSpostamento(t: string): Spostamento {
  let m;
  if ((m = t.match(new RegExp(`^scatto ${N} m$`)))) return { tipo: 'scatto', metri: num(m[1]) };
  if ((m = t.match(new RegExp(`^passo avanti ${N} m$`)))) return { tipo: 'passo', metri: num(m[1]) };
  if ((m = t.match(new RegExp(`^salto ${N} m$`)))) return { tipo: 'salto', metri: num(m[1]) };
  if (t === 'riappare dietro il bersaglio') return { tipo: 'dietro' };
  throw new Error('spostamento sconosciuto: ' + t);
}
export function leggiSu(t: string): Destinazione {
  let m;
  if (t === 'sé') return { se: true, gruppo: 0, quota: 0 };
  if ((m = t.match(new RegExp(`^sé, e metà effetto al gruppo entro ${N} m$`)))) return { se: true, gruppo: num(m[1]), quota: 0.5 };
  if ((m = t.match(new RegExp(`^sé e gruppo entro ${N} m$`)))) return { se: true, gruppo: num(m[1]), quota: 1 };
  if ((m = t.match(new RegExp(`^sé o compagno entro ${N} m$`)))) return { se: true, gruppo: 0, quota: 0, compagno: num(m[1]) };
  throw new Error('bersaglio sconosciuto: ' + t);
}
/** Numeri che i dati dicono solo a parole, nella descrizione. */
export function leggiParticolari(t: string): Particolari {
  const p: Particolari = {}; let m;
  if (/attira i nemici di un metro/.test(t)) p.attira = 1;
  if (/resping/.test(t)) p.respinge = true;
  if ((m = t.match(/\+(\d+)% contro chi è a terra, stordito o rallentato/))) p.controFermi = num(m[1]) / 100;
  if ((m = t.match(/da dietro il critico sale del (\d+)%/))) p.critAlleSpalle = num(m[1]) / 100;
  if ((m = t.match(/ignora il (\d+)% della difesa/))) p.ignoraDifesa = num(m[1]) / 100;
  if ((m = t.match(/brucia il (\d+)% del mana/))) p.bruciaMana = num(m[1]) / 100;
  if ((m = t.match(/\(-(\d+)% a ogni salto\)/))) p.caloSalto = num(m[1]) / 100;
  if (/Metà del danno subito, l'altra metà come bruciatura/.test(t)) p.quotaBruciatura = 0.5;
  if ((m = t.match(/(?:cade per|fulmini in) (\d+) secondi/))) p.secondiArea = num(m[1]);
  if ((m = t.match(/(\d+)% dell'attacco al secondo per (\d+) secondi/))) p.dotColpiBase = { quota: num(m[1]) / 100, sec: num(m[2]) };
  if ((m = t.match(/Paga il (\d+)% della vita/))) p.costoVita = num(m[1]) / 100;
  if ((m = t.match(/portata \+(\d+) m/))) p.portata = num(m[1]);
  if ((m = t.match(/primi (\d+) secondi i nemici non possono agganciarti/))) p.velo = num(m[1]);
  if ((m = t.match(/Dal grado ([CBAS]) non si può essere gettati a terra/))) p.saldoDalGrado = m[1] as Grado;
  if ((m = t.match(/In PvP cura il (\d+)% in meno/))) p.menoCuraPvp = num(m[1]) / 100;
  if (/toglie un effetto negativo/.test(t)) p.pulisce = true;
  return p;
}

function leggi(a: any, classe: Classe, via: string | null, livelloMinimo: number): Abilita {
  return {
    id: a.id, classe, via, tipo: a.tipo ?? 'attacco', livelloMinimo, forma: a.forma ? leggiForma(a.forma) : null, coefficiente: a.coefficiente ?? 0, colpi: a.colpi ?? 1,
    ricarica: a.ricarica, mana: a.mana / 100, effetti: (a.effetti ?? []).map(leggiEffetto), spostamento: a.spostamento ? leggiSpostamento(a.spostamento) : null,
    durata: a.durata ?? 0, bonus: a.bonus ?? [], su: a.bersaglio ? leggiSu(a.bersaglio) : null, cura: a.cura ?? null, extra: leggiParticolari(a.descrizione ?? ''),
  };
}
export const ABILITA: ReadonlyMap<string, Abilita> = new Map(DATI.classi.classi.flatMap((c) => [
  leggi(c.arteBase, c.id as Classe, null, c.arteBase.livello),
  ...c.dottrine.flatMap((d) => d.abilita.map((a) => leggi(a, c.id as Classe, d.id, DATI.regole.abilita.livelloDottrina))),
]).map((a) => [a.id, a]));
/** Abilità della classe: quella di base, più le cinque della Via scelta. */
export const abilitaDi = (classe: Classe, via: string | null): Abilita[] => [...ABILITA.values()].filter((a) => a.classe === classe && (a.via === null || a.via === via));

/** Valore di un bonus: dal livello 1 sale verso il grado C, poi ogni grado ha il suo. */
export function valoreDi(v: Record<string, number>, livello: number, grado: Grado | null): number {
  if (grado) return v[grado];
  return v['1'] + (v['C'] - v['1']) * (Math.max(1, livello) - 1) / DATI.regole.abilita.livelloMassimoConPunti;
}
