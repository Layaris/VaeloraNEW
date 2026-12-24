// Quello che ogni pezzo dell'interfaccia riceve.
import type { Comando } from '@vaelora/protocol';
import type { AzioneGioco } from '../contratti.ts';
import type { Archivio } from './archivio.ts';
import type { Impostazioni } from './impostazioni.ts';
export type Esito = { ok: boolean; motivo?: string; dati?: unknown };
export interface Contesto {
  radice: HTMLElement; arch: Archivio; imp: Impostazioni; tocco: boolean;
  invia(c: Comando): void; azione(a: AzioneGioco): void;
  apri(id: string, dati?: string): void; chiudi(id?: string): void; aperta(id?: string): boolean;
  avviso(testo: string, tipo?: 'buono' | 'cattivo' | 'normale'): void;
  /** manda un comando con la sua op e chiama f quando torna l'esito */ operazione(crea: (op: string) => Comando, f?: (e: Esito) => void): void;
  /** applica e salva le preferenze */ applica(): void;
  /** pixel per unità */ u: number;
}
