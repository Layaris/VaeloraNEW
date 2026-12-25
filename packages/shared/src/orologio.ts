// L'OROLOGIO DEL GIOCO: gli eventi hanno orari in ora italiana (dati/eventi.json) e il giorno comincia a mezzanotte in Italia.
// Si calcola a mano, senza chiedere al computer dove si trova: deve dare lo stesso risultato ovunque.
const GIORNO = 86400;
/** l'una di notte (ora di Greenwich) dell'ultima domenica del mese: è quando in Europa cambia l'ora */
const cambio = (anno: number, mese: number) => { const ultimo = Date.UTC(anno, mese + 1, 0) / 1000; return ultimo - new Date(ultimo * 1000).getUTCDay() * GIORNO + 3600; };
export interface OraItaliana { /** giorni interi dal 1970: cambia a mezzanotte */ giorno: number; /** 0 domenica, 6 sabato */ settimana: number; /** secondi dalla mezzanotte */ secondi: number }
/** `adesso`: secondi dell'orologio vero */
export function oraItaliana(adesso: number): OraItaliana {
  const anno = new Date(adesso * 1000).getUTCFullYear(), estate = adesso >= cambio(anno, 2) && adesso < cambio(anno, 9), qui = adesso + (estate ? 7200 : 3600), giorno = Math.floor(qui / GIORNO);
  return { giorno, settimana: (((giorno + 4) % 7) + 7) % 7, secondi: qui - giorno * GIORNO };
}
