// I FAMIGLI (docs/14.2, dati/famigli.json): specie, stadi, che cosa rende ognuno, preventivo della fusione. Gli stessi conti per chi decide e per chi mostra.
import type { Famiglio, NidoFamigli, Rarita } from '@vaelora/protocol';
import { CATALOGO } from './catalogo.ts';
import { CURVA, DATI } from './dati.ts';

const D = DATI.famigli, F = D.fusione;
export type Utilita = keyof typeof D.utilita;
export type FonteUovo = 'saggio' | 'pietra' | 'nome' | 'covo' | 'capo' | 'pesca' | 'nido' | 'dungeon' | 'raid';
export interface SpecieFamiglio { id: string; nome: string; /** di dati/famigli.json, "rarita": non è quella degli oggetti */ rarita: string; livello: number; utilita: Partial<Record<Utilita, number>>; /** non si vende e non si fonde */ legato?: boolean; fonte: { che: FonteUovo; dalLivello?: number; /** pesca: conta come raro il pesce che vuole una canna almeno di questo grado */ canna?: number; uno?: number; /** quel posto del gioco non c'è ancora */ spenta?: boolean } }
export const SPECIE = new Map((D.specie as unknown as SpecieFamiglio[]).map((s) => [s.id, s]));
export const UTILITA = Object.keys(D.utilita) as Utilita[];
export const RARITA_FAMIGLI = new Map(D.rarita.map((r) => [r.id, r]));
const VELOCI = UTILITA.filter((u) => (D.utilita[u] as { velocita?: boolean }).velocita);

export const uovoDi = (specie: string) => 'uovo_' + specie;
/** la specie dentro a un uovo; undefined = non è un uovo */
export const specieUovo = (id: string): SpecieFamiglio | undefined => (id.startsWith('uovo_') ? SPECIE.get(id.slice(5)) : undefined);
/** la rarità che l'uovo ha come oggetto: gli oggetti non hanno "prezioso" */
export const raritaUovo = (s: SpecieFamiglio): Rarita => RARITA_FAMIGLI.get(s.rarita)!.oggetto as Rarita;

/** 1 Cucciolo, 2 Giovane, 3 Adulto */
export type StadioFamiglio = 1 | 2 | 3;
export const stadioDi = (ore: number): StadioFamiglio => (ore >= D.stadi[2]!.ore ? 3 : ore >= D.stadi[1]!.ore ? 2 : 1);
/** quanta parte manca allo stadio dopo, 0..1; null = è Adulto */
export function crescitaDi(ore: number): number | null { const s = stadioDi(ore); if (s === 3) return null; const da = D.stadi[s - 1]!.ore, a = D.stadi[s]!.ore; return (ore - da) / (a - da); }
/** Esperienza che un'ora di caccia dà a questo livello: la parte dei mostri, dalla curva */
export function esperienzaOra(livello: number): number { const c = CURVA[Math.min(CURVA.length - 2, Math.max(0, Math.round(livello) - 1))]!; return (c.expPerSalire * D.crescita.quotaMostri * 60) / c.minutiDaSolo; }

/** le utilità che porta, senza stadio né tetti */
export function utilitaDi(f: Pick<Famiglio, 'specie' | 'da'>): Partial<Record<Utilita, number>> {
  const r: Partial<Record<Utilita, number>> = {}; for (const s of f.da) for (const [u, v] of Object.entries(SPECIE.get(s)?.utilita ?? {}) as [Utilita, number][]) r[u] = Math.max(r[u] ?? 0, v);
  return r;
}
export const quanteUtilita = (f: Pick<Famiglio, 'specie' | 'da'>) => Object.keys(utilitaDi(f)).length;
/** quanto rende ogni utilità allo stadio in cui è, con l'80% dei fusi e i tetti. Quelle senza percentuale (raccolta, segnalazione) valgono 0 e ci sono lo stesso */
export function resaDi(f: Pick<Famiglio, 'specie' | 'da' | 'ore'>): Partial<Record<Utilita, number>> {
  const r = utilitaDi(f), k = D.stadi[stadioDi(f.ore) - 1]!.forza * (f.da.length > 1 ? F.forza : 1); let veloci = 0;
  for (const u of Object.keys(r) as Utilita[]) r[u] = Math.min(u === 'aurei' ? D.tetti.aurei : D.tetti.utilita, r[u]! * k);
  for (const u of VELOCI) veloci += r[u] ?? 0;
  if (veloci > D.tetti.velocita) for (const u of VELOCI) if (r[u] !== undefined) r[u]! *= D.tetti.velocita / veloci;
  return r;
}

/** Aurei netti di un'ora di caccia, tra un livello e l'altro della tabella di dati/economia.json */
export function aureiOra(livello: number): number {
  const t = DATI.economia.perLivello; if (livello <= t[0]!.livello) return t[0]!.nettoOra;
  for (let i = 1; i < t.length; i++) { const a = t[i - 1]!, b = t[i]!; if (livello <= b.livello) return a.nettoOra + ((b.nettoOra - a.nettoOra) * (livello - a.livello)) / (b.livello - a.livello); }
  return t.at(-1)!.nettoOra;
}
export interface PreventivoFusione { /** assente = si può */ motivo?: string; /** quante utilità avrà */ utilita: number; riuscita: number; /** dopo i fallimenti di fila riesce di sicuro */ sicura: boolean; aurei: number }
/** falliti: quanti di fila per le fusioni a 2 e a 3 utilità */
export function preventivoFusione(a: Famiglio | undefined, b: Famiglio | undefined, livello: number, falliti: readonly number[] = [], attivo?: string): PreventivoFusione {
  const v = (motivo?: string, utilita = 0): PreventivoFusione => { const k = String(Math.min(F.massimo, Math.max(2, utilita))) as '2' | '3', sicura = (falliti[Number(k) - 2] ?? 0) >= F.fallimentiDiFila; return { ...(motivo && { motivo }), utilita, sicura, riuscita: sicura ? 1 : F.riuscita[k], aurei: Math.round((aureiOra(livello) * F.ore[k]) / 1000) * 1000 }; };
  if (!a || !b || a.uid === b.uid) return v('famiglio.due'); const ua = Object.keys(utilitaDi(a)), ub = Object.keys(utilitaDi(b)), n = ua.length + ub.length;
  if (livello < F.dalLivello) return v('livello', n); if ([a, b].some((f) => f.da.some((s) => SPECIE.get(s)?.legato))) return v('famiglio.legato', n);
  if ([a, b].some((f) => f.uid === attivo)) return v('famiglio.attivo', n); if (a.bloccato || b.bloccato) return v('famiglio.bloccato', n);
  if ([a, b].some((f) => stadioDi(f.ore) < F.stadioMinimo)) return v('famiglio.cucciolo', n); if (ua.some((u) => ub.includes(u))) return v('famiglio.doppione', n);
  return v(n > F.massimo ? 'famiglio.troppe' : undefined, n);
}

// ---------------------------------------------------------------- cibo, carattere, nido (docs/29, 180-182): ognuno col suo interruttore nei dati, `approvato`
const CIBO = D.cibo, CAR = D.carattere, NIDO = D.nido;
export const conCibo = (): boolean => CIBO.approvato, conCarattere = (): boolean => CAR.approvato, conNido = (): boolean => NIDO.approvato;
/** quanta pancia riempie un oggetto a questa specie, 0 = non si mangia. preferito: è il suo cibo del cuore */
export function saziaDi(specie: string, idOggetto: string): { vale: number; preferito: boolean } {
  const tipo = CATALOGO.get(idOggetto)?.tipo ?? '', preferito = (CIBO.preferiti as Record<string, string>)[specie] === idOggetto, v = (CIBO.vale as Record<string, number>)[tipo] ?? 0;
  return { vale: Math.min(1, v * (preferito ? CIBO.preferitoPer : 1)), preferito: preferito && v > 0 };
}
/** da 0 (vuota) a 1 (piena). Chi non ha mai avuto fame è pieno. adesso: orologio vero, in secondi: a riposo torna su da solo, fino a metà */
export function panciaDi(f: Pick<Famiglio, 'pancia' | 'visto'>, adesso?: number): number {
  const p = f.pancia ?? 1, R = CIBO.riposo; if (adesso === undefined || f.visto === undefined || p >= R.finoA) return p;
  return Math.min(R.finoA, p + Math.max(0, adesso - f.visto) / 3600 / R.oreVere * R.finoA);
}
export interface Indole { id: string; nome: string; ritmo: number; sonno: number }
export const INDOLI = new Map<string, Indole>(CAR.indoli.map((x) => [x.id, x])), ABITUDINI = new Map<string, { id: string; nome: string }>(CAR.abitudini.map((x) => [x.id, x]));
/** L'indole e le due abitudini vengono dal suo nome proprio, che non cambia mai: niente da salvare, e chi c'era già ha avuto sempre le sue. Chi nasce da una fusione tiene quelle di chi gli dà l'aspetto (`anima`) */
export function carattereDi(f: Pick<Famiglio, 'uid' | 'anima'>): { indole: string; abitudini: [string, string] } {
  let h = 2166136261; for (const c of f.anima ?? f.uid) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h = (h ^ (h >>> 16)) >>> 0;
  const I = CAR.indoli, A = CAR.abitudini, indole = I[h % I.length]!.id; h = Math.floor(h / I.length); const a = h % A.length; h = Math.floor(h / A.length); const b = (a + 1 + (h % (A.length - 1))) % A.length; return { indole, abitudini: [A[a]!.id, A[b]!.id] };
}
/** secondi veri di cova di questa specie */ export const covaDi = (specie: string): number => (NIDO.ore as Record<string, number>)[SPECIE.get(specie)?.rarita ?? '']! * 3600;
/** a che punto è l'uovo nel nido: fatta 0-1, manca in secondi veri; scalda = secondi prima della prossima carezza all'uovo, null = non ne servono più */
export function covata(n: NidoFamigli, adesso: number): { fatta: number; manca: number; scalda: number | null } {
  const S = NIDO.scalda, tutto = covaDi(n.specie), manca = Math.max(0, n.fino - adesso); return { fatta: tutto > 0 ? Math.min(1, Math.max(0, 1 - manca / tutto)) : 1, manca, scalda: manca <= 0 || n.scaldato >= S.volte ? null : !n.scaldato ? 0 : Math.max(0, n.scaldatoA + S.minuti * 60 - adesso) };
}
