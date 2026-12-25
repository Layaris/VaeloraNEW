// Le mosse del guerriero sono più di cento, e il miscelatore di three scorre a ogni fotogramma tutte quelle preparate. Qui ogni mossa si prepara la prima volta che serve.
/** Una mappa che costruisce ogni voce alla prima richiesta. `values()` dà solo quelle già costruite. */
export class Voci<V> extends Map<string, V> {
  private attese = new Map<string, () => V>(); private tracce = new Set<string>();
  /**
   * @param tracce nomi di ciò che la mossa muove: se qualcosa non lo muove nessuna delle precedenti la mossa si costruisce subito, così il riposo di ogni osso resta quello del modello
   * @param subito serve dal primo istante
   */
  affida(nome: string, tracce: string[], subito: boolean, fai: () => V) { let nuova = false; for (const t of tracce) if (!this.tracce.has(t)) { this.tracce.add(t); nuova = true; } if (nuova || subito) this.set(nome, fai()); else this.attese.set(nome, fai); }
  override get(nome: string): V | undefined { const v = super.get(nome); if (v !== undefined) return v; const fai = this.attese.get(nome); if (!fai) return undefined; this.attese.delete(nome); const fatta = fai(); this.set(nome, fatta); return fatta; }
  override has(nome: string) { return super.has(nome) || this.attese.has(nome); }
}
