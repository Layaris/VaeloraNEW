// LE MISSIONI CON LE PERSONE (docs/10.2, docs/35.5): la storia (dati/missioni-storia.json) e gli incarichi del Borgo (dati/missioni-borgo.json), lette una volta sola qui e usate dalla simulazione e dalle finestre.
// Qui si decide anche se una missione si può fare in questa mappa: quello che dipende da qualcosa che non c'è ancora non si mostra, e nessuno resta bloccato.
import type { Classe, MappaSim, StatoGiocatore } from '@vaelora/protocol';
import borgo from '../../../dati/missioni-borgo.json' with { type: 'json' };
import luoghi from '../../../dati/cose-missioni.json' with { type: 'json' };
import storia from '../../../dati/missioni-storia.json' with { type: 'json' };
import { DATI, MOSTRI } from './dati.ts';
import type { PremioPezzo } from './missioni.ts';

/** fai: 'caccia' (cosa = livello della Caccia del Capitano consegnata), 'indossa', 'grado' (un pezzo portato a +quanti dal Fabbro; cosa = posto), 'via', 'parla' (cosa = la persona), 'pietra', 'prestito', 'sella', 'uccidi' (cosa = il mostro),
 *  'raccogli' (cosa per terra o qualcuno da raggiungere, nei punti di `luogo`), 'segui' (uguale, ma un punto dopo l'altro), 'trofeo' (cosa = quello che si stacca dai mostri di `mostri`), 'scorta' (un carro lungo i punti di `luogo`),
 *  'ombra' (duello con l'ombra di un maestro), 'cura' (dalla persona, una volta al giorno), 'incidi' (una Incisione riuscita), 'stadio' (cavalcatura propria), 'nome' (della cavalcatura), 'pesca',
 *  'attendi' (quanti = secondi da passare nel punto di `luogo`: fermi in ascolto, o a difenderlo da `agguato`), 'posa' (come 'raccogli', ma quello che si posa resta lì; con `entro`, tutto in quei secondi). '*' = qualunque */
export interface PassoStoria {
  fai: string; cosa: string; quanti: number; /** fino a questo grado il Fabbro riesce sempre */ sicuroFino?: number;
  /** l'id dei punti nella mappa (MappaSim.luoghi) */ luogo?: string;
  /** 'uccidi' e 'trofeo': vanno bene tutti questi mostri */ mostri?: string[];
  /** 'trofeo': probabilità alla prima uccisione; ogni uccisione a vuoto la alza della metà */ prob?: number;
  /** soldati del Borgo che arrivano quando comincia lo scontro */ aiuto?: number;
  /** la Pietra di chi comincia: con questa, i mostri dell'arrivo e della prima ondata sono tanti così (da, a) invece di quelli di sempre */ primaOndata?: { pietra: string; mostri: [number, number] };
  /** 'pietra': quanti compagni vicini servono, e nessuno deve cadere */ insieme?: number; illesi?: boolean;
  /** chi viene colpito, sale in sella o cade rifà il passo di prima */ fragile?: boolean;
  /** 'scorta': chi attacca il carro. 'ombra': di quale mostro ha la forma, per classe */ agguato?: string[]; /** 'attendi': chi si muove ricomincia */ fermo?: boolean; /** 'posa': secondi dalla prima all'ultima, poi si ricomincia */ entro?: number; ombre?: Record<Classe, string>;
}
export interface PremioStoria {
  /** quota del livello della missione */ esperienza?: number; aurei?: number; puntiAbilita?: number; oggetti?: { id: string; quanti: number }[]; /** più di uno: se ne sceglie uno alla consegna */ pezzi?: PremioPezzo[];
  /** un libro della propria Via */ libro?: boolean; /** id del titolo; 'via' = quello della propria Via */ titolo?: string; /** 'famiglio' = il primo famiglio */ dono?: 'famiglio';
}
export interface MissioneStoria {
  /** 'storia_1_1', 'borgo_gallina' */ id: string; /** 0 per gli incarichi */ atto: number; /** storia: da 1, di fila tra tutti gli atti (StatoGiocatore.storia dice l'ultimo finito). Incarichi: 0 */ numero: number; livello: number;
  /** la persona che la dà e quella a cui si torna */ da: string; a: string; passi: PassoStoria[]; premio: PremioStoria;
  /** solo incarichi: 'villaggio', 'saggio', 'speciale' */ gruppo?: string; /** da finire prima di questa */ dopo?: string; /** che cosa deve esserci nel gioco: 'persona:stalliere', 'famigli', 'cripta' */ serve?: string[];
  /** quello che chi la dà mette in mano subito, una volta sola */ subito?: { oggetti?: { id: string; quanti: number }[]; canna?: boolean };
  /** i passi si fanno in ordine */ fila?: boolean;
}
type Scritta = Omit<MissioneStoria, 'atto' | 'numero' | 'premio'> & { premio?: PremioStoria };
interface AttoDati { n: number; /** la storia di questo atto è stata letta e accettata: finché è false nessuno la vede giocando */ approvato?: boolean; missioni?: Scritta[] }
const ATTI = storia.atti as unknown as AttoDati[];
export const STORIA: readonly MissioneStoria[] = ATTI.flatMap((a) => (a.missioni ?? []).map((q) => ({ ...q, id: 'storia_' + q.id, atto: a.n, premio: q.premio ?? {} }))).map((q, i) => ({ ...q, numero: i + 1 }));
const delBorgo = (v: unknown): MissioneStoria[] => (v as Scritta[]).map((q) => ({ ...q, id: 'borgo_' + q.id, atto: 0, numero: 0, premio: q.premio ?? {} }));
const SUOI = delBorgo(borgo.incarichi), QUANTI = SUOI.length;
export const INCARICHI: readonly MissioneStoria[] = SUOI;
/** soldati, carro e ombra: i numeri di dati/missioni-borgo.json */ export const NUMERI_MISSIONI = borgo.numeri;
const SCRITTE = new Map([...STORIA, ...INCARICHI].map((q) => [q.id, q]));
/** gli incarichi nuovi, che aspettano il sì (docs/29, dal 140): fuori dall'elenco finché `nuovi.accesi` è false nei dati. Le prove li accendono con accendiIncarichiNuovi, che nel gioco non chiama nessuno: va chiamata prima di aprire un mondo */
export const INCARICHI_NUOVI: readonly MissioneStoria[] = delBorgo(borgo.nuovi.incarichi), NUMERI_NUOVI = borgo.nuovi.numeri;
export const incarichiNuovi = (): boolean => SUOI.length > QUANTI;
export function accendiIncarichiNuovi(si = true) { SUOI.length = QUANTI; for (const q of INCARICHI_NUOVI) if (si) { SUOI.push(q); SCRITTE.set(q.id, q); } else SCRITTE.delete(q.id); }
if (borgo.nuovi.accesi) accendiIncarichiNuovi();
export const missioneScritta = (id: string): MissioneStoria | undefined => SCRITTE.get(id);
/** dove stanno i suoi testi in content/testi */ export const testiMissione = (id: string): string => (id.startsWith('storia_') ? 'storia.' + id.slice(7) : 'incarico.' + id.slice(6));

/** Un atto non approvato resta spento: niente missioni, segni o linguette, e il server rifiuta. Le prove lo spengono e lo accendono con accendiStoria, che nel gioco non chiama nessuno */
const ACCESI = new Set(ATTI.filter((a) => a.approvato === true).map((a) => a.n));
export function accendiStoria(si = true) { ACCESI.clear(); if (si) for (const a of ATTI) if (a.missioni) ACCESI.add(a.n); }
export const storiaAccesa = (q?: { atto: number }): boolean => (q ? ACCESI.has(q.atto) || q.atto === 0 : ACCESI.size > 0);

// ------------------------------------------------------------------ dove si fanno
export interface Punto { x: number; z: number }
export type Apparizione = NonNullable<MappaSim['apparizioni']>[number];
export interface Cosa { /** scappa da chi si avvicina, metri dal suo punto */ gira?: number; /** resta anche dopo: è una porta, un cerchio */ resta?: boolean; /** prese tutte, si rimettono in piedi: i punti possono essere meno dei passi */ torna?: boolean; /** posata, al suo posto resta quest'altra */ poi?: string; /** si vede e basta: non si tocca */ guarda?: boolean; /** il modello che la disegna, se non è il suo nome */ corpo?: string }
/** la parte della mappa che serve per sapere che cosa si può fare qui */ export type Qui = Pick<MappaSim, 'id' | 'lato' | 'png' | 'branchi'> & Partial<Pick<MappaSim, 'acque' | 'luoghi' | 'apparizioni'>>;
const LUOGHI = luoghi.luoghi as Record<string, { lato: number; punti: NonNullable<MappaSim['luoghi']> } | undefined>, APPARIZIONI = luoghi.apparizioni as unknown as Record<string, { lato: number; mostri: Apparizione[] } | undefined>, PRONTI = new Set<string>(luoghi.pronti);
export const COSE = luoghi.cose as Record<string, Cosa | undefined>;
/** quel luogo nella mappa; se lei non ce l'ha, quello scritto accanto agli incarichi nuovi */
const luogoDi = (mappa: Pick<Qui, 'luoghi'> & Partial<Pick<Qui, 'id' | 'lato'>>, id: string) => { const v = (mappa.luoghi ?? []).filter((l) => l.id === id), d = v.length || !mappa.id ? undefined : LUOGHI[mappa.id]; return d && d.lato === mappa.lato ? d.punti.filter((l) => l.id === id) : v; };
/** i punti di un passo, nell'ordine della mappa. Con un punto solo e abbastanza largo le cose si mettono da sole attorno al centro */
export function puntiDi(mappa: Pick<Qui, 'luoghi'> & Partial<Pick<Qui, 'id' | 'lato'>>, p: Pick<PassoStoria, 'luogo' | 'quanti' | 'cosa'> & { fai?: string }): readonly Punto[] {
  const v = p.luogo ? luogoDi(mappa, p.luogo) : [], c = v[0]; if (!c || p.fai === 'attendi' || v.length !== 1 || p.quanti < 2 || c.raggio < 4 || COSE[p.cosa]?.torna) return v;
  return Array.from({ length: p.quanti }, (_, i) => ({ x: c.x + Math.sin((i / p.quanti) * Math.PI * 2) * 2, z: c.z + Math.cos((i / p.quanti) * Math.PI * 2) * 2 }));
}
/** i mostri che compaiono solo per chi ha la missione: appena la mappa ne ha un branco vero, non servono più */
export const apparizioniDi = (mappa: Qui): Apparizione[] => { const d = APPARIZIONI[mappa.id]; return (mappa.apparizioni ?? (d?.lato === mappa.lato ? d.mostri : [])).filter((c) => !mappa.branchi.some((b) => b.mostro === c.mostro)); };
/** i mostri che vanno bene per questo passo */ export const mostriDi = (p: PassoStoria): readonly string[] => p.mostri ?? (p.fai === 'uccidi' ? [p.cosa] : []);
/** chi sta dentro la Cripta si trova passando dalla sua porta */
const siTrova = (mappa: Qui, mostro: string) => mappa.branchi.some((b) => b.mostro === mostro) || apparizioniDi(mappa).some((c) => c.mostro === mostro) || (MOSTRI.get(mostro)?.zona === 'cripta' && !!mappa.luoghi?.some((l) => l.id === 'porta_cripta'));
/** la prova dello Stalliere per questo stadio si può fare qui: i mostri che chiede ci sono. Quella del Puledro chiede gli Arcieri Disertori, che stanno nella seconda mappa (docs/35, 14): finché non c'è, nessuno la comincia per niente */
export const provaCavallo = (mappa: Pick<Qui, 'branchi'>, stadio: number): boolean => { const p = (DATI.cavalcature.cavalcatura.stadi[stadio - 1] as { provaUccidi?: { mostro: string } } | undefined)?.provaUccidi; return !!p && mappa.branchi.some((b) => b.mostro === p.mostro); };
/** Dove si sale di livello: tra i mostri comuni del proprio livello, o di uno sotto, il branco più numeroso (in un branco da tre si passerebbe il tempo ad aspettare che tornino). Se a quel livello non ce n'è nessuno, come al 14, si guarda un livello più in basso alla volta: chi gioca non resta mai senza una strada */
export function dovCacciare(M: Pick<MappaSim, 'branchi'>, livello: number): string | undefined {
  const comuni = M.branchi.flatMap((b) => { const d = MOSTRI.get(b.mostro); return d && d.livello <= livello && (d.tipo === 'normale' || d.tipo === 'veloce') ? [{ b, d }] : []; }).sort((x, y) => y.b.quanti - x.b.quanti || y.d.livello - x.d.livello);
  for (let sotto = livello - 1; sotto >= 0; sotto--) { const k = comuni.find(({ d }) => d.livello >= sotto); if (k) return k.b.mostro; } return undefined;
}
const CON_LUOGO = new Set(['raccogli', 'segui', 'scorta', 'ombra', 'attendi', 'posa']);
/** in questa mappa si può fare tutta, dall'inizio alla fine. Se manca solo una persona le si parla dal diario, tranne quando è scritta in `serve` */
export function siPuoFare(q: MissioneStoria, mappa: Qui): boolean {
  if (q.serve?.some((s) => (s.startsWith('persona:') ? !mappa.png.some((p) => p.id === s.slice(8)) : !PRONTI.has(s)))) return false;
  return q.passi.every((p) => (p.fai === 'stadio' ? provaCavallo(mappa, +p.cosa) : CON_LUOGO.has(p.fai) ? puntiDi(mappa, p).length >= (p.fai === 'scorta' ? 2 : p.fai === 'ombra' || p.fai === 'attendi' || COSE[p.cosa]?.torna ? 1 : p.quanti) : p.fai === 'uccidi' || p.fai === 'trofeo' ? mostriDi(p).some((k) => siTrova(mappa, k)) : p.fai !== 'pesca' || !!mappa.acque?.length));
}

// ------------------------------------------------------------------ a che punto è chi gioca
type Io = Pick<StatoGiocatore, 'livello' | 'storia' | 'missioni' | 'incarichi'>;
/** già consegnata */ export const compiuta = (s: Io, q: MissioneStoria): boolean => (q.numero ? (s.storia ?? 0) >= q.numero : !!s.incarichi?.includes(q.id));
const presa = (s: Io, q: MissioneStoria) => s.missioni?.find((x) => x.id === q.id);
/** quella che viene prima è finita */ export const sbloccata = (s: Io, q: MissioneStoria): boolean => (q.numero ? q.numero === (s.storia ?? 0) + 1 : !q.dopo || compiuta(s, SCRITTE.get(q.dopo)!));
/** il passaggio a cui si è arrivati: quello in corso, o il prossimo da prendere; manca quando la storia scritta è finita, o quando il prossimo non si può fare in questa mappa */
export const storiaDi = (s: Io, mappa?: Qui | null): MissioneStoria | undefined => { const q = STORIA[s.storia ?? 0]; return q && storiaAccesa(q) && (!mappa || presa(s, q) || siPuoFare(q, mappa)) ? q : undefined; };
/** gli incarichi in corso o da prendere qui, dal livello più basso. Quelli per livelli più alti ci sono solo con `anche` */
export const incarichiDi = (s: Io, mappa: Qui, anche = 0): MissioneStoria[] => INCARICHI.filter((q) => !compiuta(s, q) && (presa(s, q) || (q.livello <= s.livello + anche && sbloccata(s, q) && siPuoFare(q, mappa))));

export interface Voce { chi: string; che: 'da' | 'parla' | 'a'; q: MissioneStoria }
/** il passo che si fa parlando con qualcuno ed è il suo momento */
const daDire = (q: MissioneStoria, passi: { fatti: number; giorno?: number }[], oggi?: number) => q.passi.find((p, i) => (p.fai === 'parla' || (p.fai === 'cura' && (oggi === undefined || passi[i]?.giorno !== oggi))) && (passi[i]?.fatti ?? 0) < p.quanti && (!q.fila || q.passi.slice(0, i).every((k, j) => (passi[j]?.fatti ?? 0) >= k.quanti)));
/** chi ha qualcosa da dire adesso per questa missione, e che cosa: 'da' = la missione nuova, 'parla' = è un passo da fare con lui, 'a' = si consegna. Niente = è in corso e non tocca a nessuno. oggi: il giorno italiano, per quello che si fa una volta al giorno */
export function voceDi(s: Io, q: MissioneStoria, oggi?: number): Voce | undefined {
  const m = presa(s, q); if (!m) return { chi: q.da, che: 'da', q }; if (m.pronta) return { chi: q.a, che: 'a', q };
  const p = daDire(q, m.passi, oggi); return p && { chi: p.cosa, che: 'parla', q };
}
export function vociStoria(s: Io, mappa?: Qui | null): Voce | undefined { const q = storiaDi(s, mappa); return q && voceDi(s, q); }
const PRIMA = { a: 0, parla: 1, da: 2 } as const;
/** tutto quello che le persone hanno da dire adesso a chi gioca, per la storia e per gli incarichi: prima quello che si consegna, poi chi aspetta di parlare, poi il nuovo; la storia viene prima degli incarichi */
export function voci(s: Io, mappa: Qui, oggi?: number): Voce[] {
  const st = vociStoria(s, mappa), v = [...(st ? [st] : []), ...incarichiDi(s, mappa).flatMap((q) => voceDi(s, q, oggi) ?? [])]; return v.map((x, i) => [x, i] as const).sort((a, b) => PRIMA[a[0].che] - PRIMA[b[0].che] || a[1] - b[1]).map(([x]) => x);
}
/** il Fabbro sta insegnando: questo tentativo è della missione e riesce sempre (docs/02.4, 10.2) */
export const fabbroInsegna = (s: Pick<StatoGiocatore, 'missioni'>, posto: string, grado: number): boolean => (s.missioni ?? []).some((m) => STORIA.find((q) => q.id === m.id && storiaAccesa(q))?.passi.some((p, i) => p.fai === 'grado' && (p.cosa === '*' || p.cosa === posto) && (p.sicuroFino ?? 0) >= grado && (m.passi[i]?.fatti ?? 0) < p.quanti));
