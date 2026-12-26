// Gli appuntamenti del mondo, letti da dati/eventi.json: orari italiani, anche per chi gioca da un altro fuso.
import dati from '../../../../dati/eventi.json';

export interface Appuntamento { nome: string; /** minuti da adesso; negativo se è già cominciato */ tra: number; ora: string; /** 0 = domenica */ giorno: number; /** 0 oggi, 1 domani… */ fra: number; durata: number; alterne: boolean; tuttoIlGiorno: boolean; /** false: il gioco non ce l'ha ancora, si mostra "in arrivo" */ aperto: boolean }
/** Gli appuntamenti e i capi che nel gioco ci sono davvero: quando se ne costruisce uno il suo nome va qui, e il calendario comincia a contare i minuti. */
export const APERTI = new Set<string>(['Tempesta di Pietre', 'Le Tre Torri']);
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], SETTIMANA = 10080;
const orologio = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), CORTI = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** giorno della settimana e minuti passati da mezzanotte, in ora italiana */
export function oraItaliana(d: Date): { giorno: number; minuti: number } { const p = Object.fromEntries(orologio.formatToParts(d).map((k) => [k.type, k.value])); return { giorno: CORTI.indexOf(p.weekday), minuti: Number(p.hour) * 60 + Number(p.minute) }; }

const VOCI = [
  ...dati.giornalieri.map((e) => ({ nome: e.nome, durata: e.durata, ore: e.ore, giorni: [0, 1, 2, 3, 4, 5, 6], alterne: false, tutto: false })),
  ...dati.settimanali.map((e) => { const ora = /\d\d:\d\d/.exec(e.quando)?.[0]; return { nome: e.nome, durata: e.durata, ore: [ora ?? '00:00'], giorni: GIORNI.flatMap((g, i) => (e.quando.includes(g) ? [i] : [])), alterne: e.quando.includes('ogni due settimane'), tutto: !ora }; }),
];
/** ogni evento una volta sola, con il prossimo inizio (o quello in corso), dal più vicino */
export function prossimi(adesso: Date): Appuntamento[] {
  const { giorno, minuti } = oraItaliana(adesso), qui = giorno * 1440 + minuti;
  return VOCI.map((v): Appuntamento => {
    let m: Appuntamento | null = null;
    for (const g of v.giorni) for (const ora of v.ore) { const [h, k] = ora.split(':').map(Number); let tra = (((g * 1440 + h * 60 + k - qui) % SETTIMANA) + SETTIMANA) % SETTIMANA; if (tra - SETTIMANA > -v.durata) tra -= SETTIMANA; if (!m || tra < m.tra) m = { nome: v.nome, tra, ora, giorno: g, fra: Math.max(0, Math.floor((minuti + tra) / 1440)), durata: v.durata, alterne: v.alterne, tuttoIlGiorno: v.tutto, aperto: APERTI.has(v.nome) }; }
    return m!;
  }).sort((a, b) => a.tra - b.tra);
}
/** i capi del mondo non hanno un'ora: nei dati c'è solo ogni quanto tornano */
export const CAPI = dati.bossMondiali.map((b) => ({ nome: b.nome, mappa: b.mappa, da: b.ogniOre[0], a: b.ogniOre[1], aperto: APERTI.has(b.nome) }));
