// LE COMPAGNIE viste dal mondo (docs/12): chi ne porta il segno e chi non si può colpire. Tutto il resto lo tiene il server (apps/server/src/compagnie.ts):
// una Compagnia vale in tutti i canali, resta quando non c'è nessuno, e una simulazione conosce solo chi è qui.
import type { SegnoCompagnia } from '@vaelora/protocol';
import { stendardoBuono } from '@vaelora/shared';
import type { Entita, Mondo, Sistema } from '../nucleo.ts';

/** docs/11.1: non si colpisce mai la propria Compagnia, nemmeno in Libera (restano i duelli) */
export const stessaCompagnia = (a: Pick<Entita, 'compagnia'>, b: Pick<Entita, 'compagnia'>) => !!a.compagnia && a.compagnia.id === b.compagnia?.id;
/** il segno com'era nel salvataggio */
export function segnoSalvato(v: unknown): SegnoCompagnia | undefined { const s = v as SegnoCompagnia | undefined; return s && typeof s.id === 'number' && typeof s.sigla === 'string' && stendardoBuono(s.stendardo) ? { id: s.id, sigla: s.sigla, stendardo: s.stendardo } : undefined; }
/** Un comando che arriva fin qui non è passato dal server: si gioca da soli, e una Compagnia ha bisogno di altri. */
export function creaCompagnia(m: Mondo): Sistema {
  return { comando(e, c) { if (c.t !== 'compagnia') return false; m.manda({ t: 'esito', op: c.op, ok: false, motivo: 'compagnia.da_soli' }, { solo: e.id }); return true; } };
}
