// Prove d'insieme: tutti i sistemi veri, sulla mappa vera, mossi solo da comandi.
import { expect, test } from 'vitest';
import type { Evento } from '@vaelora/protocol';
import { CURVA, curvaDi, DATI, PIETRE } from '@vaelora/shared';
// @ts-expect-error formule originali in JavaScript: si confronta con quelle, non con la copia usata dal gioco
import * as F from '../../../../strumenti/formule.mjs';
import { mappaPiatta } from '../mondo/banco.ts';
import { creaImpronta, creaPartita, METE_VALLE, rotto } from './partita.ts';

const alLivello = (p: ReturnType<typeof creaPartita>, id: number, lv: number) => { const e = p.m.giocatori.get(id)!; while (e.livello < lv) p.m.s.giocatore.esperienza(e, e.g!.stato.espPerSalire - e.g!.stato.esp); };

function pietraInOtto(seme: number) {
  const eventi: { id: number; e: Evento; ora: number }[] = [], impronta = creaImpronta();
  const p = creaPartita({ seme, mappa: mappaPiatta({ nascita: { x: 0, z: 0, dir: 0 } }), perEvento: (id, e, ora) => { eventi.push({ id, e, ora }); impronta.metti(id + JSON.stringify(e)); } });
  const otto = Array.from({ length: 8 }, (_, i) => p.aggiungi({ nome: 'Finto' + i, classe: (['guerriero', 'ninja', 'eclissario', 'sciamana'] as const)[i % 4], pietre: true, meta: { x: 25, z: 0, raggio: 40 }, via: undefined }));
  p.avanza(0.5); for (const { id } of p.finti) alLivello(p, id, 5);
  for (const f of otto.slice(1)) { p.sim.comando(otto[0].io, { t: 'gruppo', azione: 'invita', chi: f.io }); p.avanza(0.3); }
  const pietra = p.m.s.pietre.faiCadere('branco', 25, 0);
  const finita = p.avanza(400, () => eventi.some((x) => x.e.t === 'pietra' && x.e.fase === 'rotta'));
  const durata = p.m.ora; p.avanza(1.5);
  return { p, otto, eventi, pietra, finita, durata, impronta: impronta.valore };
}

test('otto giocatori: gruppo, Pietra di livello 5 con le ondate, esperienza secondo la formula', () => {
  const { p, otto, eventi, pietra, finita } = pietraInOtto(11);
  for (const f of otto) expect(f.gruppo?.membri.length).toBe(8);
  expect(finita).toBe(true);
  const mie = eventi.filter((x) => x.id === otto[0].io).map((x) => x.e), fasi = mie.filter((e) => e.t === 'pietra').map((e) => (e as any).fase + ((e as any).ondata ?? ''));
  expect(fasi.slice(0, 4)).toEqual(['annuncio', 'cade', 'impatto', 'ondata0']);
  expect(fasi.filter((f) => f.startsWith('ondata'))).toEqual(['ondata0', ...DATI.pietre.ondate.soglieVita.map((_, i) => `ondata${i + 1}`)]);
  expect(p.m.entita.has(pietra)).toBe(false);
  // il premio: 50 mostri normali del livello della Pietra, col bonus di gruppo e la catena di ognuno
  const rotta = eventi.find((x) => x.e.t === 'pietra' && x.e.fase === 'rotta')!, lv = PIETRE.get('branco')!.livello;
  for (const f of otto) {
    const e = p.m.giocatori.get(f.io)!; expect(e).toBeDefined();
    const dopo = eventi.filter((x) => x.id === f.io && x.ora === rotta.ora).map((x) => x.e), i = dopo.findIndex((x) => x.t === 'pietra' && x.fase === 'rotta'), premio = dopo.slice(i).find((x) => x.t === 'esperienza') as Extract<Evento, { t: 'esperienza' }>;
    expect(premio, f.io + ' senza esperienza').toBeDefined();
    const livelli = otto.map((g) => { const prima = eventi.filter((x) => x.id === g.io && x.e.t === 'livello' && (x.e as any).chi === g.io && eventi.indexOf(x) < eventi.indexOf(rotta)); return prima.length ? (prima.at(-1)!.e as any).livello : 5; });
    const attesa = F.espGruppo({ mostroLv: lv, livelli, moltTipo: 50 * (1 + premio.catena), affiatamento: premio.affiatamento, expPerSalire: (l: number) => curvaDi(l).expPerSalire })[otto.indexOf(f)];
    expect(Math.abs(premio.quanta - attesa)).toBeLessThanOrEqual(1);
    expect(premio.bonusGruppo).toBe(DATI.gruppo.bonusEsperienza['8']);
  }
}, 60000);

test('stesso seme e stessi comandi: stessa partita, evento per evento', () => {
  const a = pietraInOtto(5), b = pietraInOtto(5), c = pietraInOtto(6);
  expect(a.eventi.length).toBeGreaterThan(5000); expect(b.impronta).toBe(a.impronta); expect(c.impronta).not.toBe(a.impronta);
}, 120000);

test('trenta minuti da solo nella Valle: niente errori, niente NaN, niente entità che si accumulano', () => {
  let guasto: string | null = null; const arrivo: Record<number, number> = {}, quante: number[] = [], effetti: number[] = [];
  const p = creaPartita({ seme: 3, perEvento: (_, e, ora) => { guasto ??= rotto(e, e.t); if (e.t === 'livello') arrivo[e.livello] ??= ora; } });
  const f = p.aggiungi({ nome: 'Solitario', mete: METE_VALLE, via: 'via_lama', sopra: 2 });
  for (let min = 1; min <= 30; min++) {
    p.avanza(60); for (const e of p.m.entita.values()) guasto ??= rotto({ ...e, g: e.g?.stato }, `${e.tipo}${e.id}`);
    quante.push(p.m.entita.size); effetti.push([...p.m.entita.values()].reduce((a, e) => a + e.effetti.length, 0));
  }
  console.log('minuti ai livelli', Object.entries(arrivo).map(([l, s]) => `${l}: ${(s / 60).toFixed(1)}`).join(', '), '| uccisi', f.visti.uccisi, 'sconfitte', f.visti.morti, 'raccolti', f.visti.raccolti, '| entità', Math.min(...quante), '-', Math.max(...quante), '| livello', f.stato!.livello, 'aurei', f.stato!.aurei);
  expect(guasto).toBe(null); expect(f.visti.uccisi).toBeGreaterThan(100);
  const media = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
  expect(media(quante.slice(20))).toBeLessThan(media(quante.slice(3, 13)) * 1.5 + 10); expect(Math.max(...effetti)).toBeLessThan(200);
  // tempo per il livello 5: la curva dice 'minutiDaSolo'; docs/25.4 vuole il 15% su molte ore, qui su un solo giocatore si accetta il 25%
  const previsti = (CURVA as unknown as { minutiDaSolo: number }[]).slice(0, 4).reduce((a, l) => a + l.minutiDaSolo, 0), minuti = (arrivo[5] ?? Infinity) / 60;
  console.log(`livello 5: curva ${previsti.toFixed(1)} minuti, bot ${minuti.toFixed(1)}`);
  expect(minuti).toBeGreaterThan(previsti * 0.75); expect(minuti).toBeLessThan(previsti * 1.25);
}, 120000);
