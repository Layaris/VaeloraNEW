// CATALOGO: tutti gli oggetti nascono da dati/oggetti.json (tipo x serie). Lo usano simulazione, interfaccia e client.
//
// REGOLA DEGLI ID (stabili: finiscono nei salvataggi, non si cambiano mai)
//   equipaggiamento  <tipo>_<livello della serie>   spada_5, campana_20, corazza_10, giaco_oscuro_10, elmo_1, collana_15
//   rari di un dungeon <tipo>_<livello>_<dungeon>   pugnali_20_cripta (Zanne della Cripta): il tipo davanti, così corpo e icona si trovano da soli
//   pozioni          pozione_vita_<taglia>, pozione_mana_<taglia>   taglia = livello da cui si usa: 1, 20, 45, 70
//   libri            libro_<id abilità di classi.json>   libro_carica_leone; più trattato_di_comando
//   frammenti        frammento_<nome>_<grado>   frammento_eco_della_furia_1
//   uova             uovo_<specie di dati/famigli.json>   uovo_gufetto
//   tutto il resto   il nome in minuscolo   zanna_di_lupo, scheggia_mistica, cuore_di_pietra, tonico_del_vento, cera_del_sigillo
//   aiuti del Fabbro gli id dei dati   sigillo_fabbro, polvere_brace
// L'icona e il modello si scelgono da `tipo` e `serie` (il livello della serie).
//
// GRIGLIA: 4 pagine da 5 colonne x 9 righe in un solo vettore. casella = pagina * 45 + riga * 5 + colonna.
// L'oggetto sta nella casella in alto a sinistra; le altre che copre restano null.
import type { Classe, Oggetto, PostoEquip } from '@vaelora/protocol';
import { armiDi, curvaDi, DATI } from './dati.ts';
import { type DatoGioiello, MESTIERI, type Mestieri } from './mestieri.ts';
import { attArma, difSet, QUOTE_SET } from './formule.ts';
import { CONTRO_FAMIGLIA, famiglieAccese } from './famiglie.ts';

const D = DATI.oggetti, P = DATI.potenziamento;

/** prezzi e merce delle botteghe: dati/oggetti.json, "botteghe". Rivendendo al 20% ciò che cade si resta dentro il +50% di dati/economia.json. */
const B = D.botteghe, VALORE = B.valore;
/** Quanti stanno in una casella. "Portata massima 200 per tipo" (docs/06.7). */
export const PILA = B.pila;
export const QUOTA_VENDITA = B.quotaVendita, VENDITA_PER_GRADO = B.venditaPerGrado;
/** Ardore: i fallimenti di fila contano sempre, ma scaldano i tentativi da questo grado in su (docs/06.4). */
export const ARDORE_DAL_GRADO = 6;

export type Categoria = 'arma' | 'mano2' | 'armatura' | 'gioiello' | 'pozione' | 'consumabile' | 'pergamena' | 'materiale' | 'aiuto' | 'libro' | 'frammento' | 'uovo';
export interface VoceCatalogo {
  id: string;
  /** già in italiano, pronto da mostrare: "Spada del Borgo" */ nome: string;
  categoria: Categoria;
  /** spada, corazza, elmo, zanna_di_lupo... */ tipo: string;
  /** livello della serie, solo per l'equipaggiamento */ serie?: number;
  /** dove si indossa; assente = non si indossa */ posto?: PostoEquip;
  /** chi può indossarlo */ classi: readonly Classe[];
  /** livello minimo */ livello: number;
  /** [larghezza, altezza] in caselle */ ingombro: readonly [number, number];
  /** quanti in una pila (1 = non si impila) */ impila: number;
  /** Aurei, un pezzo comune a +0 */ prezzo: number;
  /** Aurei per un pezzo comune a +0 venduto a un PNG */ vendita: number;
  /** solo pozioni: finisce nel contatore stato.pozioni, non in borsa */ pozione?: 'vita' | 'mana';
  /** solo libri */ abilita?: string;
  /** quante volte vale quando si tira a caso un pezzo della serie (oggetti.json armi, peso) */ peso?: number;
  /** arma a due mani: toglie la mano secondaria (spadone, campana) */ dueMani?: boolean;
  /** frase dei dati su che cosa fa */ effetto?: string;
  /** pezzo con un nome suo che viene solo da un posto ('cripta'): non cade in giro, non si vende in bottega, non è il premio di una caccia */ solo?: string;
}

export const TUTTE: readonly Classe[] = DATI.classi.classi.map((c) => c.id as Classe);
export const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const mostri = (livello: number, quanti: number) => Math.max(1, Math.round(curvaDi(livello).mostro.aurei * quanti));
/** quanto si guadagna in tanti minuti di caccia al proprio livello, tolte le pozioni (dati/economia.json), alle centinaia */
export function aureiDiCaccia(minuti: number, livello: number): number {
  const l = DATI.economia.perLivello, i = l.findIndex((v) => v.livello >= livello), b = l[i < 0 ? l.length - 1 : i]!, a = i > 0 ? l[i - 1]! : { livello: 0, nettoOra: 0 }, ora = a.nettoOra + (b.nettoOra - a.nettoOra) * Math.min(1, (livello - a.livello) / (b.livello - a.livello)); return Math.max(100, Math.round((ora * minuti) / 6000) * 100);
}
/** Aurei che chiede il Gioielliere: il valore del gioiello (tanti minuti di caccia al livello di chi lo vuole, mai sotto il livello della miniera) meno quello dei minerali che si portano */
export const costoGioiello = (g: DatoGioiello, livello: number) => Math.max(0, aureiDiCaccia(g.minuti, Math.max(livello, MESTIERI.miniera!.dalLivello)) - Object.entries(g.materiali).reduce((s, [id, n]) => s + voceCatalogo(id).prezzo * n, 0));
export const PROTEZIONI = DATI.regole.protezioni, LACRIMA = "lacrima_dell_eco", ANELLO = 'anello_del_giuramento', SALE = 'sale_dell_espiazione';
/** caselle del Taschino Cucito */ export const TASCHINO = PROTEZIONI.taschino;
/** può restare a terra quando ti batte un giocatore? Mai le pozioni e le cose di missione (docs/11.6). Quello che si indossa e gli Aurei non stanno nella borsa; di oggetti legati per adesso non ce ne sono */
export const puoCadere = (id: string) => { const v = voceCatalogo(id); return !v.pozione && v.tipo !== 'ricerca'; };
/** "Mercante Generale 20.000 Aurei..." -> 20000 */
const prezzoScritto = (dove: string) => { const n = /([\d.]+) Aurei/.exec(dove); return n ? Number(n[1].replaceAll('.', '')) : undefined; };
const griglia = D.griglia as unknown as Record<string, [number, number]>;

type Bozza = Omit<VoceCatalogo, 'vendita' | 'classi' | 'ingombro' | 'impila'> & Partial<VoceCatalogo>;
function aggiungiVoce(m: Map<string, VoceCatalogo>, v: Bozza) {
  if (m.has(v.id)) throw new Error('id doppio nel catalogo: ' + v.id);
  m.set(v.id, { classi: TUTTE, ingombro: griglia.altro, impila: PILA, vendita: Math.max(1, Math.floor(v.prezzo * QUOTA_VENDITA)), ...v });
}
/** Pesci, esche, minerali, erbe e piatti: ci sono solo se il loro mestiere ha tutti i numeri (dati/mestieri.json). */
export function vociMestieri(d: Mestieri): Bozza[] {
  const g = d.miniera?.raffina.grezziPerUno ?? 1, v = (id: string, nome: string, tipo: string, prezzo: number, livello = 1) => ({ id, nome, categoria: 'materiale' as const, tipo, livello, prezzo });
  return [
    ...(d.pesca?.esche ?? []).map((x) => v(x.id, x.nome, 'esca', x.prezzo)), ...(d.pesca?.pesci ?? []).map((x) => v(x.id, x.nome, 'pesce', x.prezzo)),
    ...(d.miniera?.minerali ?? []).flatMap((x) => [v(x.id, x.nome, 'minerale', x.prezzo), v(x.id + '_lavorato', x.nome + ' lavorato', 'minerale_lavorato', x.prezzo * g)]),
    ...(d.erbe?.erbe ?? []).map((x) => v(x.id, x.nome, 'erba', x.prezzo)),
    // un piatto vale quanto quello che c'è dentro
    ...(d.cucina?.ricette ?? []).map((r) => ({ ...v(r.id, r.nome, 'piatto', r.ingredienti.reduce((s, k) => s + ([...d.pesca?.pesci ?? [], ...d.erbe?.erbe ?? []].find((x) => x.id === k)?.prezzo ?? 0), 0)), categoria: 'consumabile' as const, effetto: r.effetto })),
  ];
}
export const CATALOGO: ReadonlyMap<string, VoceCatalogo> = (() => {
  const m = new Map<string, VoceCatalogo>();
  const metti = (v: Bozza) => aggiungiVoce(m, v);
  // --- equipaggiamento: tipo x serie
  const conScudo = (c: string) => DATI.classi.classi.find((k) => k.id === c)!.armi.some((a) => a.scudo);
  // il Ninja non ha armi da scudo ma porta la faretra con tutte: per lui niente "due mani"
  const dueMani = (t: string) => DATI.classi.classi.some((c) => c.id !== 'ninja' && c.armi.some((a) => slug(a.tipo) === t && !a.scudo));
  const MANO2: Record<string, Classe[]> = { Scudo: ['guerriero'], Faretra: ['ninja'], Catalizzatore: TUTTE.filter((c) => c !== 'guerriero' && conScudo(c)) };
  const tipi: { nome: string; posto: PostoEquip; classi: readonly Classe[]; ingombro: [number, number]; categoria: Categoria; dueMani?: boolean; peso?: number }[] = [
    ...D.armi.map((a) => ({ nome: a.nome, posto: 'arma' as const, classi: TUTTE.filter((c) => a.classi.split(', ').includes(c) || armiDi(c).some((x) => slug(x.tipo) === a.tipo)), ingombro: griglia[a.tipo], categoria: 'arma' as const, dueMani: dueMani(a.tipo), peso: (a as { peso?: number }).peso })),
    ...D.armature.map((a) => ({ nome: a.nome, posto: 'armatura' as const, classi: [a.classe as Classe], ingombro: griglia.armatura, categoria: 'armatura' as const })),
    ...D.altri.map((nome) => MANO2[nome]
      ? { nome, posto: 'mano2' as const, classi: MANO2[nome], ingombro: griglia[slug(nome)] ?? griglia.altro, categoria: 'mano2' as const }
      : { nome, posto: slug(nome) as PostoEquip, classi: TUTTE, ingombro: griglia[slug(nome)] ?? griglia.altro, categoria: (['Elmo', 'Stivali', 'Bracciali', 'Cintura'].includes(nome) ? 'armatura' : 'gioiello') as Categoria }),
  ];
  for (const t of tipi) for (const s of D.serie) metti({
    id: `${slug(t.nome)}_${s.livello}`, nome: `${t.nome} ${s.nome}`, categoria: t.categoria, tipo: slug(t.nome), serie: s.livello, posto: t.posto, classi: t.classi,
    livello: s.livello, ingombro: t.ingombro, impila: 1, prezzo: mostri(s.livello, B.mostriPerPezzo * (B.peso as Record<string, number>)[t.posto]), ...(t.dueMani && { dueMani: true }), ...(t.peso && { peso: t.peso }),
  });
  // --- i rari della Cripta: il pezzo di quella serie, con nome e aspetto suoi
  const K = D.rariCriptaPezzi; for (const [nome, tipo] of Object.entries(K.tipi)) { const base = m.get(`${tipo}_${K.serie}`)!; metti({ ...base, id: `${tipo}_${K.serie}_cripta`, nome, solo: 'cripta' }); }
  // --- quello che apre un dungeon: sta nella borsa a parte
  for (const c of D.chiavi) metti({ id: slug(c.nome), nome: c.nome, categoria: 'materiale', tipo: 'chiave', livello: 1, prezzo: mostri(K.serie, VALORE.consumabile), effetto: c.effetto });
  // --- pozioni e consumabili
  for (const c of D.consumabili) {
    if ('taglie' in c && c.taglie) for (const g of c.taglie) {
      const [taglia, liv] = g.split(' '), tipo = c.nome.includes('Rossa') ? 'vita' : 'mana';
      metti({ id: `pozione_${tipo}_${liv}`, nome: `${c.nome} ${taglia}`, categoria: 'pozione', tipo: `pozione_${tipo}`, livello: +liv, prezzo: mostri(+liv + B.pozioneOltre, 1), pozione: tipo, effetto: c.effetto });
    } else metti({ id: slug(c.nome), nome: c.nome, categoria: 'consumabile', tipo: slug(c.nome), livello: 1, prezzo: slug(c.nome) === LACRIMA ? aureiDiCaccia(PROTEZIONI.lacrima.minuti, 15) : mostri(15, VALORE.consumabile), effetto: c.effetto });
  }
  for (const p of D.pergamene) metti({ id: slug(p.nome), nome: p.nome, categoria: 'pergamena', tipo: slug(p.nome), livello: 1, prezzo: prezzoScritto(p.dove) ?? mostri(15, VALORE.pergamena), effetto: p.effetto });
  // --- protezioni (docs/11.6): si indossano ma non hanno serie, quindi niente statistiche, Fabbro o Incisioni
  for (const p of D.protezioni) metti({ id: slug(p.nome), nome: p.nome, categoria: p.posto === 'anello' ? 'gioiello' : 'armatura', tipo: slug(p.nome), posto: p.posto as PostoEquip, livello: 1, impila: 1, prezzo: p.posto === 'anello' ? aureiDiCaccia(PROTEZIONI.anello.minuti, 15) : mostri(15, VALORE.consumabile), effetto: p.effetto });
  // --- potenziamento
  for (const s of D.serie) if (!m.has(slug(s.materialePotenziamento))) metti({ id: slug(s.materialePotenziamento), nome: s.materialePotenziamento, categoria: 'materiale', tipo: slug(s.materialePotenziamento), livello: 1, prezzo: mostri(s.livello, VALORE.materiale), effetto: P.materiali });
  metti({ id: 'scheggia_mistica', nome: 'Scheggia Mistica', categoria: 'materiale', tipo: 'scheggia_mistica', livello: 1, prezzo: mostri(15, VALORE.scheggia), effetto: P.schegge });
  metti({ id: 'cuore_di_pietra', nome: 'Cuore di Pietra', categoria: 'materiale', tipo: 'cuore_di_pietra', livello: 1, prezzo: mostri(15, VALORE.cuore), effetto: P.cuori });
  for (const id of ['sigillo_fabbro', 'polvere_brace']) { const a = P.aiuti.find((x) => x.id === id)!; metti({ id, nome: a.nome, categoria: 'aiuto', tipo: id, livello: 1, prezzo: mostri(15, VALORE.aiuto), effetto: a.effetto }); }
  metti({ id: 'pietra_del_ricordo', nome: 'Pietra del Ricordo', categoria: 'libro', tipo: 'pietra_del_ricordo', livello: DATI.regole.abilita.gradi.S.livelloMinimo, prezzo: mostri(75, VALORE.libro), effetto: DATI.regole.abilita.gradi.S.come });
  // --- quello che chiede il Saggio (dati/ricerche.json): vale quanto un materiale del livello di chi lo porta
  for (const r of DATI.ricerche.elenco) metti({ id: slug(r.oggetto), nome: r.oggetto, categoria: 'materiale', tipo: 'ricerca', livello: 1, prezzo: mostri(r.livello, VALORE.materiale) });
  // --- libri: uno per abilità
  for (const c of DATI.classi.classi) for (const d of c.dottrine) for (const a of d.abilita)
    metti({ id: 'libro_' + a.id, nome: 'Libro: ' + a.nome, categoria: 'libro', tipo: 'libro', classi: [c.id as Classe], livello: 1, prezzo: mostri(15, VALORE.libro), abilita: a.id });
  metti({ id: slug(DATI.gruppo.comando.libri), nome: DATI.gruppo.comando.libri, categoria: 'libro', tipo: 'libro', livello: DATI.gruppo.comando.livelloPersonaggio, prezzo: mostri(20, VALORE.libro) });
  // --- Frammenti d'Eco
  for (const dove of [DATI.frammenti.arma, DATI.frammenti.difesa]) for (const [k, valori] of Object.entries(dove)) {
    const [, nome, che] = /^(.*?) \((.*)\)$/.exec(k)!;
    valori.forEach((v, i) => metti({ id: `frammento_${slug(nome)}_${i + 1}`, nome: `${nome} ${DATI.frammenti.gradi[i]}`, categoria: 'frammento', tipo: 'frammento_' + slug(nome), livello: 1, prezzo: mostri(25, VALORE.frammento * 3 ** i), effetto: `${che} ${v}` }));
  }
  // --- uova di famiglio: si vede che cosa c'è dentro. Una per casella; dal Bottegaio valgono poco, tra giocatori quanto si vuole
  for (const f of DATI.famigli.specie) if (!('legato' in f)) metti({ id: 'uovo_' + f.id, nome: 'Uovo: ' + f.nome, categoria: 'uovo', tipo: 'uovo', livello: f.livello, impila: 1, prezzo: mostri(15, VALORE.consumabile) });
  for (const v of vociMestieri(MESTIERI)) metti(v);
  return m;
})();

/** Voce di un oggetto. Un id sconosciuto è un errore di programma o un salvataggio rotto: meglio saperlo. */
export function voceCatalogo(id: string): VoceCatalogo {
  const v = CATALOGO.get(id); if (!v) throw new Error('oggetto sconosciuto: ' + id);
  return v;
}

// ------------------------------------------------------------------ rarità, statistiche, prezzi
/** serie -> i suoi pezzi, ognuno tante volte quanto pesa: si tira a caso qui. La spada vale 2 perché serve a due classi, come la lama oscura prima di lei. */
export const PEZZI: ReadonlyMap<number, VoceCatalogo[]> = new Map(D.serie.map((s) => [s.livello, [...CATALOGO.values()].filter((v) => v.serie === s.livello && !v.solo).flatMap((v) => Array<VoceCatalogo>(v.peso ?? 1).fill(v))]));
/** i rari della Cripta di Lumeria */ export const RARI_CRIPTA: readonly string[] = [...CATALOGO.values()].filter((v) => v.solo === 'cripta').map((v) => v.id), SIGILLO_CRIPTA = slug(D.chiavi[0]!.nome);
export const RARITA = new Map(D.rarita.map((r) => [r.id, r]));
/** Statistiche base di un pezzo: valore del livello x grado x rarità. Gioielli, bracciali, cintura e faretra (con arco e pugnali non si para) danno solo le Incisioni. */
export function statisticheOggetto(o: Oggetto): { attArma: number; difesa: number } {
  const v = voceCatalogo(o.id), k = P.moltiplicatoreStatistiche[o.piu] * RARITA.get(o.rarita)!.base;
  const quota = v.posto === 'mano2' ? (v.tipo === 'faretra' ? 0 : QUOTE_SET.scudo) : (QUOTE_SET as Record<string, number>)[v.posto ?? ''] ?? 0;
  return { attArma: v.posto === 'arma' ? attArma(o.livello) * k : 0, difesa: quota * difSet(o.livello) * k };
}
/** Aurei che un PNG paga per tutta la pila: 20% del prezzo, +50% per ogni grado. */
export const prezzoVendita = (o: Oggetto, quanti = o.quanti): number =>
  Math.max(1, Math.floor(voceCatalogo(o.id).prezzo * RARITA.get(o.rarita)!.base * QUOTA_VENDITA * (1 + VENDITA_PER_GRADO * o.piu))) * quanti;
/** Id della pozione giusta per il livello (la taglia più grande che si può usare). */
export function pozioneDi(tipo: 'vita' | 'mana', livello: number): string {
  let r = ''; for (const v of CATALOGO.values()) if (v.pozione === tipo && v.livello <= livello) r = v.id;
  return r;
}

// ------------------------------------------------------------------ griglia della borsa
export const [COLONNE, RIGHE] = D.griglia.pagina as [number, number];
export const PAGINE = D.griglia.pagine;
export const PER_PAGINA = COLONNE * RIGHE;
export const CASELLE = PER_PAGINA * PAGINE;
/** Magazzino del custode: 3 pagine gratis (docs/06.3). Le funzioni qui sotto valgono anche per lui: guardano la lunghezza del vettore. */
export const CASELLE_MAGAZZINO = PER_PAGINA * 3;

/** Borsa a parte per materiali e cose delle missioni (docs/06.3: "non occupano spazio"). Sta in coda allo stesso vettore della borsa, dalla casella CASELLE in poi:
 *  chi conta, consuma, vende, scambia o salva la borsa la vede già. Lì ogni pila sta in una casella e non si sposta. Il magazzino non ce l'ha. */
export const nellaSacca = (id: string) => voceCatalogo(id).categoria === 'materiale';
/** Pile che la borsa a parte può tenere: misura tecnica, oltre 160 mila pezzi. I comandi accettano caselle fino a 999. */
export const PILE_SACCA = 800;
const pagineDi = (b: readonly unknown[]) => Math.min(b.length, CASELLE);

/** Le caselle coperte da un ingombro messo in `casella`. null = esce dalla pagina o dalla borsa. */
export function caselleCoperte(casella: number, [l, a]: readonly [number, number], totale = CASELLE): number[] | null {
  if (!Number.isInteger(casella) || casella < 0 || casella >= totale) return null;
  const c = casella % COLONNE, r = Math.floor((casella % PER_PAGINA) / COLONNE);
  if (c + l > COLONNE || r + a > RIGHE) return null;
  const f: number[] = []; for (let y = 0; y < a; y++) for (let x = 0; x < l; x++) f.push(casella + y * COLONNE + x);
  return f;
}
/** Per ogni casella, l'indice dell'oggetto che la copre (-1 = libera). `ignora`: indici da considerare vuoti. */
export function occupazione(borsa: readonly (Oggetto | null)[], ignora: readonly number[] = []): Int16Array {
  const r = new Int16Array(borsa.length).fill(-1);
  for (let i = 0; i < borsa.length; i++) { const o = borsa[i]; if (o && !ignora.includes(i)) for (const k of caselleCoperte(i, voceCatalogo(o.id).ingombro, pagineDi(borsa)) ?? [i]) r[k] = i; }
  return r;
}
/** true se un oggetto di quell'ingombro entra in `casella`. `ignora`: caselle di origine da considerare già vuote (quello che si sta spostando). */
export function cisiSta(borsa: readonly (Oggetto | null)[], casella: number, ingombro: readonly [number, number], ignora: readonly number[] = [], occ = occupazione(borsa, ignora)): boolean {
  const f = caselleCoperte(casella, ingombro, pagineDi(borsa));
  return !!f && f.every((k) => occ[k] < 0);
}
/** Prima casella in cui entra, -1 se non c'è posto. */
export function primaLibera(borsa: readonly (Oggetto | null)[], ingombro: readonly [number, number], ignora: readonly number[] = []): number {
  const occ = occupazione(borsa, ignora);
  for (let i = 0; i < pagineDi(borsa); i++) if (occ[i] < 0 && cisiSta(borsa, i, ingombro, ignora, occ)) return i;
  return -1;
}

// ------------------------------------------------------------------ Fabbro
export interface Preventivo {
  /** false = non si può (motivo) */ si: boolean; motivo?: 'non_potenziabile' | 'massimo' | 'bloccato' | 'aiuto_sconosciuto' | 'aiuto_inutile';
  da: number; a: number;
  /** 0..1, tutto compreso */ riuscita: number; riuscitaBase: number; bonusAiuti: number; bonusArdore: number; /** la forgia della sala di una Compagnia (docs/12.4) */ bonusForgia?: number;
  aurei: number;
  /** livelloMinimo: solo per il Cuore di Pietra, che deve venire da un livello pari o superiore all'oggetto (o dal più alto che si trova oggi: livelloCuore) */
  materiali: { id: string; quanti: number; livelloMinimo?: number }[];
  /** grado se va male: mai sotto -1, mai distruzione */ seFallisce: number;
  /** moltiplicatore delle statistiche prima e dopo */ statistiche: [number, number];
}
/**
 * Quanto costa e quanto riesce il prossimo grado. `aiuti`: 'sigillo_fabbro', 'polvere_brace' (al massimo uno per tipo).
 * `ardore`: fallimenti di fila su quell'oggetto (sta in oggetto.ardore).
 */
export function preventivo(o: Oggetto, aiuti: readonly string[] = [], ardore = o.ardore ?? 0, /** la forgia di una Compagnia, 0-1; non supera il tetto di sempre */ forgia = 0): Preventivo {
  const v = voceCatalogo(o.id), da = o.piu, passo = P.passi[da], molt = P.moltiplicatoreStatistiche;
  const no = (motivo: Preventivo['motivo']): Preventivo => ({ si: false, motivo, da, a: da, riuscita: 0, riuscitaBase: 0, bonusAiuti: 0, bonusArdore: 0, aurei: 0, materiali: [], seFallisce: da, statistiche: [molt[da], molt[da]] });
  if (!v.posto || !v.serie) return no('non_potenziabile');
  if (!passo) return no('massimo');
  if (o.bloccato) return no('bloccato');
  if (aiuti.some((a, i) => !AIUTI.has(a) || aiuti.indexOf(a) !== i)) return no('aiuto_sconosciuto');
  if (passo.riuscita >= 1 && aiuti.length || passo.riuscita >= TETTO && aiuti.includes('polvere_brace')) return no('aiuto_inutile');
  const bonusAiuti = aiuti.reduce((s, a) => s + AIUTI.get(a)!, 0);
  const bonusArdore = da >= ARDORE_DAL_GRADO ? Math.min(P.ardoreDellaForgia.massimo, ardore * P.ardoreDellaForgia.perFallimento) : 0;
  const fattore = fattoreDiLivello(o.livello);
  const materiali: Preventivo['materiali'] = [{ id: slug(D.serie.find((s) => s.livello === v.serie)!.materialePotenziamento), quanti: passo.materiali }];
  if (passo.schegge) materiali.push({ id: 'scheggia_mistica', quanti: passo.schegge });
  if (passo.cuori) materiali.push({ id: 'cuore_di_pietra', quanti: passo.cuori, livelloMinimo: livelloCuore(o.livello) });
  for (const a of aiuti) materiali.push({ id: a, quanti: 1 });
  return {
    si: true, da, a: da + 1, riuscitaBase: passo.riuscita, bonusAiuti, bonusArdore,
    riuscita: Math.max(passo.riuscita, Math.min(TETTO, passo.riuscita + bonusAiuti + bonusArdore + forgia)), ...(forgia > 0 && passo.riuscita < TETTO && { bonusForgia: forgia }),
    aurei: Math.round(passo.aurei * fattore), materiali,
    seFallisce: aiuti.includes('sigillo_fabbro') ? da : Math.max(0, da - 1), statistiche: [molt[da], molt[da + 1]],
  };
}
const APERTE = DATI.mappe.mappe.filter((m) => m.giocabile), /** ultimo livello delle mappe aperte; il Cuore di Pietra più alto che ci si trova, dalle Pietre o dai boss */ FIN_QUI = Math.max(...APERTE.map((m) => m.livelli[1]!)), CUORE_PIU_ALTO = Math.max(...APERTE.flatMap((m) => [...m.pietre, ...DATI.dungeon.dungeon.filter((d) => m.dungeon.includes(d.id)).flatMap((d) => d.boss.map((b) => +b.livello || 0))]));
/** da che livello deve venire il Cuore di Pietra per l'ultimo grado di un pezzo: dal suo in su. Un pezzo delle mappe aperte non aspetta un Cuore che non esiste ancora: basta il più alto che si trova, finché una mappa nuova non ne dà di più (Daniele, 30/12/2026: le Braci, livello 26, con il Cuore di 25) */
export const livelloCuore = (livello: number): number => (livello > FIN_QUI ? livello : Math.min(livello, CUORE_PIU_ALTO));
const quota = (testo: string) => { const n = /(\d+)%/.exec(testo); return n ? +n[1] / 100 : 0; };
/** il tetto è scritto a parole in potenziamento.json: "...oltre il 90%..." */
const TETTO = quota(P.tettoRiuscita);
/** aiuti che si usano da soli davanti al Fabbro, con il bonus letto dai dati ("+10% di riuscita") */
const AIUTI = new Map(P.aiuti.filter((a) => a.id === 'sigillo_fabbro' || a.id === 'polvere_brace').map((a) => [a.id, quota(a.effetto)]));

// ------------------------------------------------------------------ negozi
/** Le botteghe del Borgo vendono le serie comuni fino al livello massimo della mappa (dati/mappe.json). */
const LIVELLO_BOTTEGHE = DATI.mappe.mappe.find((m) => m.id === 'valle_lumeria')!.livelli[1];
/** lo stesso fattore del Fabbro: (livello / 15) al quadrato, mai sotto 1 */
export const fattoreDiLivello = (livello: number) => Math.max(1, (livello / 15) ** 2);
/** ogni bottega vende voci (id), posti dell'equipaggiamento, tipi o categorie. Il Rinnovo costa quanto dicono i dati ("Mercante Generale 20.000 Aurei x fattore di livello"). */
const NEGOZI = B.vende as Record<string, string[]>;
const vende = (negozio: string, v: VoceCatalogo) => { const l = NEGOZI[negozio]!; return !v.solo && (l.includes(v.id) || l.includes(v.posto ?? v.categoria) || l.includes(v.tipo)); };
export const negozioEsiste = (negozio: string) => Object.hasOwn(NEGOZI, negozio);
/** Che cosa vende un negozio, in ordine di catalogo. `voce` è quello che va nel comando 'compra'. Con `livello` (del giocatore) restano solo le pozioni della sua taglia: sono le uniche che può comprare. */
export function listino(negozio: string, livello?: number): { voce: string; prezzo: number }[] {
  if (!negozioEsiste(negozio)) return [];
  return [...CATALOGO.values()].filter((v) => vende(negozio, v) && v.livello <= (v.pozione ? Infinity : LIVELLO_BOTTEGHE) && (livello === undefined || !v.pozione || v.id === pozioneDi(v.pozione, livello)))
    .map((v) => ({ voce: v.id, prezzo: v.id === 'pergamena_del_rinnovo' ? Math.round(v.prezzo * fattoreDiLivello(livello ?? 1)) : v.id === LACRIMA ? aureiDiCaccia(PROTEZIONI.lacrima.minuti, Math.max(DATI.regole.esperienza.morteDaMostri.dalLivello, livello ?? 1)) : v.prezzo }));
}

/** categorie che vanno nella barra veloce (docs/17.8: tonici, piatti, pergamene); in più la sella */
export const VELOCI: ReadonlySet<string> = new Set(['consumabile', 'pergamena']), SELLA_VELOCE = 'sella';

// ---- Incisioni
const NOME_SLOT: Partial<Record<PostoEquip, string>> = { mano2: 'mano secondaria' };
/** Incisioni dei dati che non hanno ancora effetto: non escono finché non funzionano, perché un oggetto non prometta una cosa che non fa.
 *  È l'unico punto da toccare per riaccenderle. Chi le ha già le tiene. Che cosa manca: */
const NON_ANCORA = new Map([
  ['resistenza a un elemento %', 'i colpi non dicono di che elemento sono'],
  ['tasche in più', 'la borsa ha 180 caselle fisse, anche nella finestra: caselle in più vanno e vengono con la cintura, e quello che c\'è dentro non deve perdersi'],
]);
const POSSIBILI = new Map(Object.entries(DATI.incisioni.perSlot as Record<string, Record<string, number>>).map(([posto, l]) => [posto, Object.fromEntries(Object.entries(l).filter(([tipo]) => !NON_ANCORA.has(tipo)))])), /** con le famiglie dei mostri spente (famiglie.ts) */ SENZA_FAMIGLIE = new Map([...POSSIBILI].map(([posto, l]) => [posto, Object.fromEntries(Object.entries(l).filter(([tipo]) => tipo !== CONTRO_FAMIGLIA))]));
/** Le Incisioni che possono uscire su un pezzo, con il valore massimo al livello 99. */
export const incisioniDi = (posto: PostoEquip): Record<string, number> => (famiglieAccese() ? POSSIBILI : SENZA_FAMIGLIE).get(NOME_SLOT[posto] ?? posto) ?? {};
/** docs/06.5: ogni tanti Rinnovi sullo stesso oggetto una riga la sceglie chi rinnova, a valore medio. */
export const RINNOVI_PROTETTI = 30;
