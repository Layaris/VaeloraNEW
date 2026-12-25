// I corpi dei giocatori, uno per classe e per sesso: si scaricano una volta sola, quando qualcuno li porta.
import type { Fattezze } from '@vaelora/protocol';

interface Modulo { CORPI: readonly string[]; caricaPersonaggio(id: string, vicino: boolean): Promise<unknown>; Personaggio: new (modello: never) => unknown; conFattezze?(modello: never, f?: Fattezze): unknown }
const DONNA: Record<string, string> = { guerriero: 'guerriera', ninja: 'ninja_f', eclissario: 'eclissario_f', sciamana: 'sciamana_f' };

/** quale modello porta questa persona: il suo se c'è, poi quello della classe, poi il Guerriero */
export function corpoDi(classe: string | undefined, corpo: string | undefined, pronti: readonly string[]): string {
  return [corpo === 'f' ? DONNA[classe ?? ''] : undefined, classe, corpo === 'f' ? 'guerriera' : undefined].find((x) => !!x && pronti.includes(x)) ?? 'guerriero';
}
export class Corpi {
  private modelli = new Map<string, unknown>();
  constructor(private modulo: Modulo | null | undefined, private vicino: boolean) {}
  private id(classe?: string, corpo?: string) { return corpoDi(classe, corpo, this.modulo?.CORPI ?? []); }
  /** non fallisce mai: se un corpo non arriva resta quello che c'è */
  async carica(classe?: string, corpo?: string) {
    const id = this.id(classe, corpo); if (!this.modulo || this.modelli.has(id)) return;
    try { this.modelli.set(id, await this.modulo.caricaPersonaggio(id, this.vicino)); } catch (e) { console.error('personaggio', id, e); if (id !== 'guerriero') await this.carica(); }
  }
  /** la classe ha già un corpo tutto suo, o porta quello del Guerriero? */ suo(classe: string, corpo: string) { const id = this.id(classe, corpo); return id === classe || id === DONNA[classe]; }
  /** allo specchio serve la forma più fine, senza aspettare di essere in gioco */ daVicino(classe?: string, corpo?: string) { return (this.modelli.get(this.id(classe, corpo)) as { subito?(): Promise<void> } | undefined)?.subito?.(); }
  /** è già qui? */ ha(classe?: string, corpo?: string) { return this.modelli.has(this.id(classe, corpo)); }
  /** una persona nuova con quel corpo, o null se non è arrivato nessun modello */
  pronto(classe?: string, corpo?: string, f?: Fattezze): unknown { const m = this.modelli.get(this.id(classe, corpo)) ?? this.modelli.get('guerriero') ?? [...this.modelli.values()][0]; return m && this.modulo ? new this.modulo.Personaggio((f && this.modulo.conFattezze ? this.modulo.conFattezze(m as never, f) : m) as never) : null; }
}
