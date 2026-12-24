// Generato da art/sorgenti/personaggi/guerriero/mosse.mjs. Durate in secondi, eventi in frazione della durata.
// coda: secondi di rientro oltre la durata, che ogni comando può interrompere. strada: metri in avanti, un valore ogni 1/60 s (coda compresa).
// appoggi: intervalli in secondi in cui il piede sinistro (l) e destro (r) sono fermi a terra. vel: velocità per cui è disegnato il ciclo, m/s.
export type NomeEvento = 'passo' | 'scia_inizio' | 'scia_fine' | 'colpo';
export interface DatiMossa { durata: number; ciclo: boolean; eventi: [number, NomeEvento][]; coda?: number; strada?: number[]; appoggi?: Record<'l' | 'r', [number, number][]>; vel?: number }
export const MOSSE: Record<string, DatiMossa> = {
  fermo: {"durata":4,"ciclo":true,"eventi":[]},
  guardia: {"durata":2,"ciclo":true,"eventi":[]},
  cammina: {"durata":1,"ciclo":true,"eventi":[[0.02,"passo"],[0.52,"passo"]],"vel":1.55},
  corre: {"durata":0.7,"ciclo":true,"eventi":[[0.03,"passo"],[0.53,"passo"]],"vel":6.2},
  attacco1: {"durata":0.45,"ciclo":false,"eventi":[[0.26,"scia_inizio"],[0.4,"colpo"],[0.54,"scia_fine"]],"coda":0.35,"strada":[0,0.051,0.103,0.154,0.204,0.252,0.3,0.342,0.377,0.406,0.431,0.455,0.477,0.497,0.519,0.538,0.556,0.573,0.592,0.612,0.632,0.651,0.668,0.682,0.693,0.699,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7,0.7],"appoggi":{"l":[[0.233,0.35],[0.6,0.8]],"r":[[0.242,0.542],[0.767,0.8]]}},
  attacco2: {"durata":0.45,"ciclo":false,"eventi":[[0.25,"scia_inizio"],[0.4,"colpo"],[0.53,"scia_fine"]],"coda":0.35,"strada":[0,0,0,0,0,0,0,0,0,0,0,0,0,0.003,0.013,0.029,0.049,0.074,0.1,0.128,0.155,0.181,0.205,0.225,0.24,0.248,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25,0.25],"appoggi":{"l":[[0,0.058],[0.233,0.308],[0.617,0.8]],"r":[[0,0.033],[0.233,0.558]]}},
  attacco3: {"durata":0.6,"ciclo":false,"eventi":[[0.32,"scia_inizio"],[0.42,"colpo"],[0.53,"scia_fine"]],"coda":0.35,"strada":[0,0,0,0,0.001,0.004,0.014,0.04,0.089,0.163,0.259,0.374,0.499,0.625,0.738,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8],"appoggi":{"l":[[0,0.108],[0.308,0.483],[0.733,0.95]],"r":[[0.258,0.675]]}},
  attacco4: {"durata":0.55,"ciclo":false,"eventi":[[0.26,"scia_inizio"],[0.4,"colpo"],[0.53,"scia_fine"]],"coda":0.35,"strada":[0,0,0.001,0.002,0.004,0.008,0.02,0.045,0.086,0.144,0.211,0.278,0.337,0.379,0.403,0.411,0.412,0.413,0.415,0.418,0.42,0.424,0.427,0.43,0.434,0.437,0.44,0.443,0.446,0.448,0.449,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45,0.45],"appoggi":{"l":[[0.283,0.442],[0.7,0.9]],"r":[[0,0.1],[0.283,0.642]]}},
  attacco5: {"durata":0.8,"ciclo":false,"eventi":[[0.36,"scia_inizio"],[0.45,"colpo"],[0.56,"scia_fine"]],"coda":0.35,"strada":[0,0.004,0.012,0.032,0.066,0.119,0.194,0.296,0.422,0.558,0.679,0.753,0.763,0.763,0.763,0.763,0.763,0.763,0.763,0.763,0.763,0.763,0.763,0.763,0.764,0.765,0.766,0.768,0.769,0.771,0.773,0.776,0.778,0.78,0.782,0.785,0.787,0.789,0.791,0.793,0.795,0.796,0.798,0.799,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8,0.8],"appoggi":{"l":[[0,0.033],[0.35,0.9]],"r":[[0,0.033],[0.958,1.15]]}},
  schivata: {"durata":0.34,"ciclo":false,"eventi":[[0.05,"passo"],[0.7,"passo"]],"coda":0.26,"appoggi":{"l":[[0.083,0.267],[0.433,0.6]],"r":[[0.117,0.2],[0.35,0.6]]}},
  colpito: {"durata":0.35,"ciclo":false,"eventi":[],"coda":0.25,"appoggi":{"l":[[0,0.6]],"r":[[0.158,0.292],[0.475,0.6]]}},
  morte: {"durata":1.4,"ciclo":false,"eventi":[],"coda":0,"appoggi":{"l":[[0,0.033],[0.05,0.55],[1.075,1.4]],"r":[[0,0.575],[1.192,1.4]]}},
  salto: {"durata":0.9,"ciclo":false,"eventi":[[0.02,"passo"],[0.73,"passo"]],"coda":0.32,"appoggi":{"l":[[0.65,1.217]],"r":[[0,0.042],[0.658,1.217]]}},
  ruota_tempesta: {"durata":1.15,"ciclo":false,"eventi":[[0.18,"scia_inizio"],[0.27,"colpo"],[0.54,"colpo"],[0.81,"colpo"],[0.9,"scia_fine"]],"coda":0.35,"appoggi":{"l":[[0,0.108],[0.258,1.05],[1.267,1.5]],"r":[[0,0.142],[0.342,1.033],[1.242,1.5]]}},
  carica_leone: {"durata":0.75,"ciclo":false,"eventi":[[0.28,"passo"],[0.46,"passo"],[0.62,"scia_inizio"],[0.72,"colpo"],[0.86,"scia_fine"]],"coda":0.38,"appoggi":{"l":[[0,0.1],[0.525,0.783],[0.975,1.133]],"r":[[0,0.083],[0.533,0.708],[0.9,1.133]]}},
  fendente_sole: {"durata":1.1,"ciclo":false,"eventi":[[0.36,"scia_inizio"],[0.47,"colpo"],[0.62,"scia_fine"]],"coda":0.35,"appoggi":{"l":[[0,0.408],[0.517,1.008],[1.325,1.45]],"r":[[0,0.992],[1.242,1.45]]}},
  furia: {"durata":0.9,"ciclo":false,"eventi":[],"coda":0.32,"appoggi":{"l":[[0,0.192],[0.367,0.808],[1.083,1.217]],"r":[[0,0.042],[0.192,0.717],[0.967,1.217]]}},
  saluto: {"durata":1.6,"ciclo":false,"eventi":[],"coda":0,"appoggi":{"l":[[0,1.6]],"r":[[0,1.6]]}},
};
