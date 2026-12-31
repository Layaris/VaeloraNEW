// Quello che ogni pezzo dell'interfaccia riceve.
import type { Comando, IdEntita, StatoGiocatore } from '@vaelora/protocol';
import type { AzioneGioco, ReteGioco } from '../contratti.ts';
import type { Archivio } from './archivio.ts';
import type { Impostazioni } from './impostazioni.ts';
export type Esito = { ok: boolean; motivo?: string; dati?: unknown };
/** un altro giocatore: id solo se si vede */ export interface Persona { id?: IdEntita; nome: string }
export interface Contesto {
  radice: HTMLElement; arch: Archivio; imp: Impostazioni; tocco: boolean;
  invia(c: Comando): void; azione(a: AzioneGioco): void;
  apri(id: string, dati?: string): void; chiudi(id?: string): void; aperta(id?: string): boolean;
  /** toglie gli avvisi di un tipo che non valgono più, con il conto alla rovescia acceso */ scorda(tipo: string): void;
  avviso(testo: string, tipo?: 'buono' | 'cattivo' | 'normale' | /** della battaglia: quando finisce se ne va anche lui */ `${'buono' | 'cattivo' | 'normale'} di-guerra` | /** dove si sta andando: se ne va appena si apre un dialogo */ 'strada'): void;
  /** manda un comando con la sua op e chiama f quando torna l'esito */ operazione(crea: (op: string) => Comando, f?: (e: Esito) => void): void;
  /** applica e salva le preferenze */ applica(): void;
  /** disegna il viso vero di chi gioca sopra il medaglione, appena può: prima resta l'emblema della classe */ viso?(tela: HTMLCanvasElement): void;
  /** modello 3D del personaggio dentro la sua finestra, se il mondo lo offre */ figura?(quadro: HTMLElement, stato: StatoGiocatore): ((() => void) & { /** prova una tintura addosso, senza comprarla */ tinge?(id?: string): void }) | void;
  /** la persona del villaggio con questo id che si vede sullo schermo: dove stanno testa e piedi, e se è a portata di mano */ persona(modello: string): { x: number; su: number; giu: number; vicina: boolean } | null;
  /** la mappa in cui si è non è di nessun regno (docs/11.1) */ neutrale(): boolean;
  /** quel punto è in una zona sicura: lì nessuno può colpire nessuno */ sicuro(x: number, z: number): boolean;
  /** quel punto è in un prato dei principianti: lì tra giocatori solo duelli */ prato(x: number, z: number): boolean;
  /** dove sta una persona nella mappa in cui si è: null se questa mappa non ce l'ha */ dove(modello: string): { x: number; z: number; vicina: boolean } | null;
  /** cammina da solo fino a lei */ vaiDa(modello: string): void;
  /** apre in quel punto dello schermo il menu su un altro giocatore (docs/17.8) */ menu(p: Persona, x: number, y: number): void;
  /** il giocatore che si vede in quel punto dello schermo, mai se stessi */ giocatoreSotto(x: number, y: number): Persona | null;
  /** apre la chat già pronta a scrivere solo a lui */ sussurra(nome: string): void;
  /** c'è solo quando si gioca in rete: canali e conto */ rete?: ReteGioco;
  /** il tasto che mostra tutti i nomi è premuto (docs/17.8): vale finché lo si tiene, non cambia le preferenze */ nomiTutti: boolean;
  /** che cosa si può fare in quel punto senza che ci sia nessuno: la porta della Cripta, il suo forziere, la sua uscita */ punto?(x: number, z: number): { testo: string; fai(): void } | null;
  /** pixel per unità */ u: number;
}
