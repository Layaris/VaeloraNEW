// In arrivo: collegamento al server. Stessa forma del trasporto locale.
import type { Trasporto } from '@vaelora/protocol';
export function creaTrasportoRete(_url: string): Trasporto { throw new Error('trasporto di rete non ancora pronto: usa creaTrasportoLocale'); }
