// Le varianti dal grado B (docs/03.5): le frasi di dati/classi.json diventano un'abilità ritoccata. Una frase che non si sa ancora fare
// resta "non pronta" e non si può scegliere: mai una variante che promette una cosa e non la fa.
import type { StatoAbilita } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import { ABILITA, type Abilita } from './interprete.ts';

/** metri di "attira" quando la frase non li dice (gli stessi di chi respinge) e larghezza della Faglia: non sono nei dati */
const ATTIRA = 2, LARGHEZZA_FAGLIA = 2;
const N = '(\\d+(?:,\\d+)?)', n = (s: string) => Number(s.replace(',', '.')), q = (s: string) => n(s) / 100;
const bonus = (a: Abilita, stat: string, f: (v: number) => number) => { a.bonus = a.bonus.map((b) => (b.stat === stat ? { stat, valori: Object.fromEntries(Object.entries(b.valori).map(([k, v]) => [k, f(v)])) } : b)); };
const tutti = (a: Abilita, k: number) => { for (const b of a.bonus) bonus(a, b.stat, (v) => v * k); };
const aggiungi = (a: Abilita, stat: string, v: number) => { a.bonus = [...a.bonus, { stat, valori: { 1: v, C: v, B: v, A: v, S: v } }]; };
const raggio = (a: Abilita, r: number) => { if (a.forma && 'raggio' in a.forma) a.forma = { ...a.forma, raggio: r }; };
const REGOLE: [string, (a: Abilita, m: string[]) => void][] = [
  [`raggio ${N}(?: e|,) danno ([+-])${N}%`, (a, m) => { raggio(a, n(m[1])); a.coefficiente *= 1 + (m[2] === '+' ? 1 : -1) * q(m[3]); }],
  [`portata ${N} m, danno -${N}%`, (a, m) => { raggio(a, n(m[1])); a.coefficiente *= 1 - q(m[2]); }],
  [`colpisce anche una seconda fila fino a ${N} m, danno -${N}%`, (a, m) => { raggio(a, n(m[1])); a.coefficiente *= 1 - q(m[2]); }],
  [`ricarica -${N} s, danno -${N}%`, (a, m) => { a.ricarica -= n(m[1]); a.coefficiente *= 1 - q(m[2]); }],
  [`${N} m, cono ${N}°`, (a, m) => { a.forma = { tipo: 'cono', raggio: n(m[1]), angolo: (n(m[2]) * Math.PI) / 180 }; }],
  [`cono di ${N}°`, (a, m) => { if (a.forma?.tipo === 'cono') a.forma = { ...a.forma, angolo: (n(m[1]) * Math.PI) / 180 }; }],
  [`diventa una linea di ${N} m davanti a te`, (a, m) => { a.forma = { tipo: 'linea', lunghezza: n(m[1]), larghezza: LARGHEZZA_FAGLIA }; }],
  [`tutti i dardi su un bersaglio, danno -${N}%`, (a, m) => { if (a.forma?.tipo === 'ventaglio') a.forma = { tipo: 'bersaglio', gittata: a.forma.raggio }; a.coefficiente *= 1 - q(m[1]); }],
  [`i nemici colpiti perdono il ${N}% di difesa per ${N} s`, (a, m) => { a.effetti = [...a.effetti, { tipo: 'difesa', valore: -q(m[1]), sec: n(m[2]), prob: 1 }]; }],
  [`impediscono le abilità per ${N} s \\(PvP ${N} s\\)`, (a, m) => { a.effetti = [...a.effetti, { tipo: 'silenzio', sec: n(m[1]), prob: 1 }]; }],
  [`il bersaglio subisce \\+${N}% da tutti per ${N} s`, (a, m) => { a.effetti = [...a.effetti, { tipo: 'segno', valore: q(m[1]), sec: n(m[2]), prob: 1 }]; }],
  ['attira invece di respingere', (a) => { a.extra = { ...a.extra, respinge: false, attira: ATTIRA }; }],
  ['attira i nemici al centro', (a) => { a.extra = { ...a.extra, attira: a.forma && 'raggio' in a.forma ? a.forma.raggio : ATTIRA }; }],
  [`attira il primo colpito di ${N} m`, (a, m) => { a.extra = { ...a.extra, attiraPrimo: n(m[1]) }; }],
  ['recuperi il mana che bruci', (a) => { a.extra = { ...a.extra, beveMana: true }; }],
  [`recuperi il ${N}% della vita per ogni nemico colpito \\(massimo ${N}%\\)`, (a, m) => { a.extra = { ...a.extra, vitaPerColpito: { quota: q(m[1]), massimo: q(m[2]) } }; }],
  [`i compagni nell'area recuperano il ${N}% di vita`, (a, m) => { a.extra = { ...a.extra, curaIntorno: q(m[1]) }; }],
  ['ti sposti a corsa piena mentre la lanci|ti muovi mentre soffi', (a) => { a.extra = { ...a.extra, corsaPiena: true }; }],
  [`cura tutto il gruppo entro ${N} m con metà effetto`, (a, m) => { a.extra = { ...a.extra, curaGruppo: { metri: n(m[1]), quota: 0.5 } }; }],
  ['niente perdita di difesa, velocità ridotta di un terzo', (a) => { a.bonus = a.bonus.filter((b) => b.stat !== 'difesa'); tutti(a, 2 / 3); }],
  [`metà effetto (?:anche )?ai compagni entro ${N} m`, (a, m) => { a.su = { se: true, gruppo: n(m[1]), quota: 0.5 }; }],
  ['effetto pieno al gruppo, durata dimezzata', (a) => { if (a.su) a.su = { ...a.su, quota: 1 }; a.durata /= 2; }],
  [`\\+${N}% critico finché dura`, (a, m) => aggiungi(a, 'critico', q(m[1]))],
  [`riflette l'${N}% del danno in mischia`, (a, m) => aggiungi(a, 'riflesso', q(m[1]))],
  [`difesa ridotta di un quarto, corsa \\+${N}%`, (a, m) => { bonus(a, 'difesa', (v) => v * 0.75); aggiungi(a, 'corsa', q(m[1])); }],
  ['riflesso raddoppiato, difesa dimezzata', (a) => { bonus(a, 'riflesso', (v) => v * 2); bonus(a, 'difesa', (v) => v / 2); }],
  [`non agganciabile per ${N} s, bonus critico dimezzato`, (a, m) => { a.extra = { ...a.extra, velo: n(m[1]) }; bonus(a, 'critico', (v) => v / 2); }],
  [`costa il ${N}% e dura il doppio`, (a, m) => { a.extra = { ...a.extra, costoVita: q(m[1]) }; a.durata *= 2; }],
  ['non costa vita, bonus ridotto di un terzo', (a) => { a.extra = { ...a.extra, costoVita: 0 }; tutti(a, 2 / 3); }],
  [`rigenera lo ${N}% di vita al secondo`, (a, m) => aggiungi(a, 'vitaAlSecondo', q(m[1]))],
  [`metà attacco, \\+${N}% (critico|velocità d'attacco)`, (a, m) => { bonus(a, 'attacco', (v) => v / 2); aggiungi(a, m[2] === 'critico' ? 'critico' : 'velocitaAttacco', q(m[1])); }],
  ['toglie i rallentamenti quando la lanci', (a) => { a.extra = { ...a.extra, scioglie: true }; }],
];
function leggi(base: Abilita, frase: string): Abilita | null {
  const testo = frase.slice(frase.indexOf(': ') + 2);
  for (const [r, f] of REGOLE) { const m = testo.match(new RegExp(`^(?:${r})$`)); if (m) { const a = { ...base }; f(a, m); return a; } }
  return null;
}
/** per ogni abilità di Via le due varianti: null = non ancora pronta */
export const VARIANTI: ReadonlyMap<string, (Abilita | null)[]> = new Map(DATI.classi.classi.flatMap((c) => c.dottrine.flatMap((d) => d.abilita.map((a) => [a.id, (a.varianti as string[]).map((f) => leggi(ABILITA.get(a.id)!, f))] as [string, (Abilita | null)[]]))));
export const variantePronta = (id: string, quale: number): boolean => !!VARIANTI.get(id)?.[quale];
export const haVariante = (v: StatoAbilita): boolean => v.grado !== null && v.grado !== 'C';
/** L'abilità come la usa questo giocatore: con la variante scelta, se il grado la permette. */
export const abilitaUsata = (v: StatoAbilita): Abilita => (v.variante !== undefined && haVariante(v) ? VARIANTI.get(v.id)?.[v.variante] : null) ?? ABILITA.get(v.id)!;
