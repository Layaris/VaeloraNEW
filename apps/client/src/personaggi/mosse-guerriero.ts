// Generato da art/sorgenti/personaggi/guerriero/finisci.mjs: durate in secondi, eventi in frazione della mossa.
export type NomeEvento = 'passo' | 'scia_inizio' | 'scia_fine' | 'colpo';
export const MOSSE: Record<string, { durata: number; ciclo: boolean; eventi: [number, NomeEvento][] }> = {
  fermo: {"durata":4,"ciclo":true,"eventi":[]},
  guardia: {"durata":2,"ciclo":true,"eventi":[]},
  cammina: {"durata":1,"ciclo":true,"eventi":[[0.02,"passo"],[0.52,"passo"]]},
  corre: {"durata":0.7,"ciclo":true,"eventi":[[0.03,"passo"],[0.53,"passo"]]},
  attacco1: {"durata":0.45,"ciclo":false,"eventi":[[0.24,"scia_inizio"],[0.4,"colpo"],[0.58,"scia_fine"]]},
  attacco2: {"durata":0.45,"ciclo":false,"eventi":[[0.22,"scia_inizio"],[0.4,"colpo"],[0.58,"scia_fine"]]},
  attacco3: {"durata":0.6,"ciclo":false,"eventi":[[0.26,"scia_inizio"],[0.42,"colpo"],[0.62,"scia_fine"]]},
  attacco4: {"durata":0.55,"ciclo":false,"eventi":[[0.24,"scia_inizio"],[0.4,"colpo"],[0.56,"scia_fine"]]},
  attacco5: {"durata":0.8,"ciclo":false,"eventi":[[0.3,"scia_inizio"],[0.45,"colpo"],[0.62,"scia_fine"]]},
  schivata: {"durata":0.34,"ciclo":false,"eventi":[[0.05,"passo"],[0.7,"passo"]]},
  colpito: {"durata":0.35,"ciclo":false,"eventi":[]},
  morte: {"durata":1.4,"ciclo":false,"eventi":[]},
  salto: {"durata":0.9,"ciclo":false,"eventi":[[0.24,"passo"],[0.8,"passo"]]},
  ruota_tempesta: {"durata":1.15,"ciclo":false,"eventi":[[0.18,"scia_inizio"],[0.27,"colpo"],[0.54,"colpo"],[0.81,"colpo"],[0.9,"scia_fine"]]},
  carica_leone: {"durata":0.75,"ciclo":false,"eventi":[[0.28,"passo"],[0.46,"passo"],[0.62,"scia_inizio"],[0.72,"colpo"],[0.86,"scia_fine"]]},
  fendente_sole: {"durata":1.1,"ciclo":false,"eventi":[[0.36,"scia_inizio"],[0.47,"colpo"],[0.62,"scia_fine"]]},
  furia: {"durata":0.9,"ciclo":false,"eventi":[]},
  saluto: {"durata":1.6,"ciclo":false,"eventi":[]},
};
