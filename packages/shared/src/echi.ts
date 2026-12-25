// I FRAMMENTI D'ECO nelle caselle degli oggetti (docs/06.6, dati/frammenti-eco.json). Niente scadenza, niente raccolta quotidiana, niente purezza a caso.
import type { Oggetto } from '@vaelora/protocol';
import { CATALOGO, fattoreDiLivello, voceCatalogo } from './catalogo.ts';
import { DATI } from './dati.ts';

const F = DATI.frammenti;
/** casella d'eco rotta da un inserimento fallito */ export const INCRINATA = 'incrinata';
/** frammenti uguali per farne uno del grado dopo */ export const PER_FONDERE = 3;
export interface Frammento { id: string; tipo: string; grado: number; /** 'critico %', 'vita'... gli stessi nomi delle Incisioni */ che: string; valore: number; dove: 'arma' | 'difesa' }
const tutti = new Map<string, Frammento>();
for (const dove of ['arma', 'difesa'] as const) for (const [k, valori] of Object.entries(F[dove])) {
  const [, nome, che] = /^(.*?) \((.*)\)$/.exec(k)!;
  valori.forEach((valore, i) => { const v = [...CATALOGO.values()].find((x) => x.nome === `${nome} ${F.gradi[i]}`)!; tutti.set(v.id, { id: v.id, tipo: v.tipo, grado: i + 1, che, valore, dove }); });
}
export const frammentoDi = (id: string): Frammento | undefined => tutti.get(id);
/** quello del grado dopo, se c'è */
export const frammentoDopo = (id: string): string | undefined => { const f = tutti.get(id), n = f && id.replace(/\d+$/, String(f.grado + 1)); return n && tutti.has(n) ? n : undefined; };
/** quali frammenti prende un pezzo: null = non ha caselle d'eco */
export const doveEco = (id: string): Frammento['dove'] | null => { const p = voceCatalogo(id).posto; return p === 'arma' || p === 'mano2' ? 'arma' : p === 'armatura' ? 'difesa' : null; };
/** Le caselle d'eco di un pezzo, piene, vuote ('') o incrinate. Sempre lunghe quanto dice il livello del pezzo. */
export function caselleEco(o: Pick<Oggetto, 'id' | 'livello' | 'echi'>): string[] {
  if (!doveEco(o.id)) return []; const n = o.livello >= 55 ? F.caselle.dal55 : o.livello >= 25 ? F.caselle.dal25 : F.caselle.finoAl24;
  return Array.from({ length: n }, (_, i) => o.echi?.[i] ?? '');
}
/** Perché un frammento non può andare in quella casella; null = può */
export function vietatoEco(o: Pick<Oggetto, 'id' | 'livello' | 'echi'>, quale: number, id: string): string | null {
  const f = frammentoDi(id), c = caselleEco(o); if (!f) return 'non_frammento'; if (!c.length) return 'senza_caselle'; if (c[quale] === undefined) return 'fuori';
  if (doveEco(o.id) !== f.dove) return f.dove === 'arma' ? 'solo_armi' : 'solo_armature'; if (c[quale] === INCRINATA) return 'casella_incrinata'; if (c[quale]) return 'casella_piena';
  return c.some((k) => frammentoDi(k)?.tipo === f.tipo) ? 'stesso_eco' : null;
}
/** dati/economia.json: "5.000 x fattore di livello", lo stesso fattore del Fabbro */
const RIPARA = Number(/^[\d.]+/.exec(DATI.economia.uscite.riparazioneCaselle)![0].replaceAll('.', ''));
export const prezzoRipara = (o: Pick<Oggetto, 'livello'>) => Math.round(RIPARA * fattoreDiLivello(o.livello));
/** null = il prezzo non è ancora scritto e non si estrae (docs/35) */
export const prezzoEstrai = (o: Pick<Oggetto, 'livello'>): number | null => { const n = F.estrazioneAurei as number | null; return n === null ? null : Math.round(n * fattoreDiLivello(o.livello)); };
