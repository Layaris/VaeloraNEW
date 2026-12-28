// I PREMI DELLE CACCE (docs/10.4, dati/missioni-caccia.json): lette una volta sola qui, usate dalla simulazione per dare e dalla finestra per mostrare.
import type { Classe, PostoEquip, Rarita } from '@vaelora/protocol';
import { CATALOGO, slug, voceCatalogo } from './catalogo.ts';
import { DATI } from './dati.ts';

/** un pezzo del corredo: la variante la decide la classe di chi lo riceve */
export interface PremioPezzo { posto: PostoEquip; serie: number; piu: number; /** assente = comune */ rarita?: Rarita }

const POSTI: Record<string, PostoEquip> = { 'arma': 'arma', 'armatura': 'armatura', 'elmo': 'elmo', 'mano secondaria': 'mano2', 'stivali': 'stivali', 'bracciali': 'bracciali' };
/** Oggetti senza quantità scritta: la caccia dà esperienza e Aurei (docs/29, domanda 23). */
const SENZA_OGGETTO = new Set(['pozioni e materiali']);
/** oggetti con un nome solo, uno per volta */ const INTERI = new Map(DATI.oggetti.chiavi.map((c) => [c.nome, slug(c.nome)]));
const SERIE = DATI.oggetti.serie, serieDi = (livello: number) => SERIE.filter((s) => s.livello <= livello).at(-1)!.livello;
/** "arma del Borgo +3", "scrigno del livello (arma o armatura a scelta, +3)" */
export function leggiPremio(testo: string, livello: number): PremioPezzo[] {
  if (SENZA_OGGETTO.has(testo) || INTERI.has(testo)) return [];
  let x = /^scrigno del livello \((.+) o (.+) a scelta, \+(\d)\)$/.exec(testo); if (x) return [x[1]!, x[2]!].map((p) => ({ posto: posto(p), serie: serieDi(livello), piu: +x![3]! }));
  x = /^(.+?) ((?:del|di|dei|delle|della) .+) \+(\d)$/.exec(testo); const s = x && SERIE.find((k) => k.nome === x![2]);
  if (!x || !s) throw new Error('premio di caccia non capito: ' + testo); return [{ posto: posto(x[1]!), serie: s.livello, piu: +x[3]! }];
  function posto(p: string) { const q = POSTI[p]; if (!q) throw new Error('premio di caccia non capito: ' + testo); return q; }
}
const PREMI = new Map(DATI.cacce.cacce.map((c) => [c.livello, leggiPremio(c.oggetto, c.livello)]));
/** I pezzi della caccia di quel livello: nessuno, uno, o più di uno (se ne sceglie uno alla consegna). */
export const premioCaccia = (livello: number): PremioPezzo[] => PREMI.get(livello) ?? [];
/** Gli oggetti che la caccia di quel livello dà a chiunque, oltre ai pezzi: il Sigillo della Cripta (19 e 22). */
export const oggettiCaccia = (livello: number): { id: string; quanti: number }[] => { const id = INTERI.get(DATI.cacce.cacce.find((c) => c.livello === livello)?.oggetto ?? ''); return id ? [{ id, quanti: 1 }] : []; };

/** L'oggetto giusto per la classe. Dove una classe ne ha due (spada o spadone, pugnali o arco) vale il tipo dell'arma in mano, altrimenti quello con cui si comincia. */
export function pezzoPer(classe: Classe, inMano: string | undefined, p: PremioPezzo): string {
  const suoi = [...CATALOGO.values()].filter((v) => v.posto === p.posto && v.serie === p.serie && !v.solo && v.classi.includes(classe));
  const tipo = p.posto === 'arma' && inMano ? voceCatalogo(inMano).tipo : DATI.classi.classi.find((c) => c.id === classe)!.armi[0]!.tipo.replace(' ', '_');
  return (suoi.find((v) => v.tipo === tipo) ?? suoi[0]!).id;
}
