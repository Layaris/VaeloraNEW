// Sequenza dei colpi, memoria dei tasti, interruzioni (docs/04.2, 04.3). Solo tempi e priorità: il danno lo decide la simulazione.
export interface Mossa { id: string; durata: number; /** frazione dopo cui si può interrompere */ libera: number; velocita: number; spinta?: number; impatti: number[] }
export const COLPI: Mossa[] = [
  { id: 'attacco1', durata: 0.45, libera: 0.62, velocita: 0.3, spinta: 0.5, impatti: [0.4] }, { id: 'attacco2', durata: 0.45, libera: 0.62, velocita: 0.3, spinta: 0.5, impatti: [0.4] },
  { id: 'attacco3', durata: 0.6, libera: 0.66, velocita: 0.2, spinta: 0.9, impatti: [0.42] }, { id: 'attacco4', durata: 0.55, libera: 0.62, velocita: 0.25, spinta: 0.6, impatti: [0.4] },
  { id: 'attacco5', durata: 0.8, libera: 0.7, velocita: 0.1, spinta: 1, impatti: [0.45] },
];
/** durate scelte perché l'impatto che si vede cada nell'istante in cui la simulazione conta il danno (packages/sim, mosse.ts) */
export const ABILITA: Record<string, Mossa> = {
  ruota_tempesta: { id: 'ruota_tempesta', durata: 1.12, libera: 0.86, velocita: 0.35, impatti: [0.27, 0.54, 0.81] },
  carica_leone: { id: 'carica_leone', durata: 0.78, libera: 0.85, velocita: 0, spinta: 9, impatti: [0.72] },
  fendente_sole: { id: 'fendente_sole', durata: 1.15, libera: 0.78, velocita: 0, impatti: [0.522] },
  furia_guerriera: { id: 'furia', durata: 1.4, libera: 0.72, velocita: 0.1, impatti: [] },
  colpo_spaccaguardia: { id: 'colpo_spaccaguardia', durata: 0.95, libera: 0.66, velocita: 0.1, impatti: [0.316] },
  urlo_guerra: { id: 'urlo_guerra', durata: 1, libera: 0.62, velocita: 0.1, impatti: [0.305] },
  pestone_sismico: { id: 'pestone_sismico', durata: 0.95, libera: 0.74, velocita: 0.1, impatti: [0.421] },
  affondo_ruggente: { id: 'affondo_ruggente', durata: 1, libera: 0.86, velocita: 0, spinta: 3, impatti: [0.35, 0.7] },
  pelle_bronzo: { id: 'pelle_bronzo', durata: 1, libera: 0.8, velocita: 0.1, impatti: [] },
  spirito_indomito: { id: 'spirito_indomito', durata: 1.4, libera: 0.88, velocita: 0.1, impatti: [] },
  lama_ardente: { id: 'lama_ardente', durata: 1.1, libera: 0.7, velocita: 0.1, impatti: [] },
  // Ninja: i tempi sono quelli della simulazione (effetti/ninja.ts, TEMPI_NINJA). Coi pugnali e con l'arco il corpo usa la mossa che porta lo stesso nome dell'abilità (pugnali.py, arco.py); id è il ripiego per le altre armi
  lame_gemelle: { id: 'attacco5', durata: 0.8, libera: 0.9, velocita: 0.2, impatti: [0.313, 0.438, 0.563, 0.688, 0.813] },
  passo_ombra: { id: 'attacco3', durata: 0.35, libera: 1, velocita: 0, impatti: [0.66] },
  pioggia_lame: { id: 'attacco4', durata: 1.15, libera: 0.92, velocita: 0.35, impatti: [0.26, 0.35, 0.435, 0.52, 0.61, 0.695, 0.78, 0.87] },
  lama_volante: { id: 'attacco1', durata: 0.4, libera: 0.9, velocita: 0.35, impatti: [0.9] },
  freccia_perforante: { id: 'attacco2', durata: 0.55, libera: 0.9, velocita: 0.1, impatti: [0.8] },
  raffica: { id: 'attacco2', durata: 0.65, libera: 0.9, velocita: 0.2, impatti: [0.7] },
  cielo_frecce: { id: 'attacco3', durata: 0.6, libera: 0.9, velocita: 0.1, impatti: [] },
  velo_notte: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.4, impatti: [] }, veleno_lunare: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.4, impatti: [] },
  // Eclissario: tempi della simulazione (effetti/eclissario.ts). Il corpo usa la mossa con lo stesso nome (eclissario.py); id è il ripiego
  morso_ombra: { id: 'attacco2', durata: 0.55, libera: 0.9, velocita: 0.2, impatti: [0.55] }, artiglio_spettrale: { id: 'attacco4', durata: 0.6, libera: 0.9, velocita: 0.2, impatti: [0.5] },
  balzo_infernale: { id: 'attacco5', durata: 0.7, libera: 0.9, velocita: 0, impatti: [0.5] }, esplosione_ombra: { id: 'urlo_guerra', durata: 0.7, libera: 0.9, velocita: 0.1, impatti: [0.5] },
  globo_vuoto: { id: 'attacco1', durata: 0.5, libera: 0.9, velocita: 0.2, impatti: [0.5] }, fuoco_vuoto: { id: 'urlo_guerra', durata: 0.7, libera: 0.9, velocita: 0.1, impatti: [0.5] }, spiriti_vendicativi: { id: 'attacco3', durata: 0.6, libera: 0.9, velocita: 0.2, impatti: [0.5] },
  lama_vorace: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.4, impatti: [] }, guscio_ombra: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.4, impatti: [] }, velo_cinereo: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.4, impatti: [] }, patto_sangue: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.4, impatti: [] },
  // Sciamana: tempi della simulazione (effetti/sciamana.ts). Come sopra, le mosse sono in ventaglio.py
  alito_fuoco: { id: 'urlo_guerra', durata: 1.0, libera: 0.9, velocita: 0.1, impatti: [0.25] }, furia_brace: { id: 'urlo_guerra', durata: 0.6, libera: 0.9, velocita: 0.1, impatti: [0.5] }, fenice_nascente: { id: 'attacco5', durata: 0.8, libera: 0.9, velocita: 0.1, impatti: [0.56] }, 
  saetta_errante: { id: 'attacco1', durata: 0.5, libera: 0.9, velocita: 0.1, impatti: [0.5] }, tempesta: { id: 'urlo_guerra', durata: 0.8, libera: 0.9, velocita: 0.1, impatti: [0.5] }, lancia_luce: { id: 'attacco3', durata: 0.6, libera: 0.9, velocita: 0.1, impatti: [0.5] }, scintilla_sacra: { id: 'attacco1', durata: 0.5, libera: 0.9, velocita: 0.1, impatti: [0.5] }, 
  scudo_giada: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.1, impatti: [] }, ardore_fenice: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.1, impatti: [] }, fonte_vita: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.1, impatti: [] }, ali_seta: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.1, impatti: [] },
  occhio_falco: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.4, impatti: [] }, respiro_vento: { id: 'guardia', durata: 0.5, libera: 0.9, velocita: 0.4, impatti: [] },
};
export const MEMORIA = 0.45;

/** la mossa del corpo per un nome della simulazione */
export const gesto = (id: string) => id === 'schegge_luce' ? 'attacco1' : ABILITA[id]?.id ?? id.replace(/^base/, 'attacco');

export class Azioni {
  ora: Mossa | null = null; nome = ''; private da = 0; private combo = 0; private ultimo = -9; private memoria: { nome: string; t: number } | null = null; tenuto = false; colpiCombo = 3; /** secondi tra un colpo base e l'altro decisi dalla simulazione; 0 = quelli di prova */ intervallo = 0; private fatti = 0; /** quando è finita la mossa di prima: quella dopo comincia lì, non al fotogramma dopo, o ogni colpo in fila perderebbe un pezzo di tempo */ private finita = -9; private visto = -9;
  constructor(private parte: (nome: string, m: Mossa, combo: number) => void, private impatto: (nome: string, m: Mossa, quale: number) => void) {}
  chiedi(nome: string, t: number) { this.memoria = { nome, t }; }
  interrompi() { this.ora = null; }
  avanzamento(t: number) { return this.ora ? (t - this.da) / this.ora.durata : 1; }
  aggiorna(t: number) {
    this.prossima(t); this.visto = t;
  }
  private prossima(t: number) {
    if (this.ora) {
      const e = this.avanzamento(t);
      while (this.ora && this.fatti < this.ora.impatti.length && e >= this.ora.impatti[this.fatti]) this.impatto(this.nome, this.ora, this.fatti++);
      if (this.ora && e >= 1) { this.finita = this.da + this.ora.durata; this.ora = null; }
    }
    if (!this.memoria && this.tenuto && (!this.ora || this.nome !== 'attacco' || this.avanzamento(t) >= this.ora.libera)) this.memoria = { nome: 'attacco', t };
    if (this.memoria && t - this.memoria.t > MEMORIA) this.memoria = null;
    if (this.memoria && (!this.ora || this.avanzamento(t) >= this.ora.libera)) {
      const nome = this.memoria.nome; this.memoria = null;
      if (nome === 'attacco') { this.combo = t - this.ultimo < 1.1 ? (this.combo + 1) % this.colpiCombo : 0; this.ora = this.intervallo ? { ...COLPI[this.combo], durata: this.intervallo, libera: 1, impatti: [0.4], spinta: undefined, velocita: 0.35 } : COLPI[this.combo]; this.ultimo = t + this.ora.durata; }
      else this.ora = ABILITA[nome] ?? { ...ABILITA.furia_guerriera, id: 'fendente_sole' };
      this.nome = nome; this.da = this.finita > this.visto && this.finita <= t ? this.finita : t; this.fatti = 0; this.parte(nome, this.ora, this.combo + 1);
    }
  }
}
