// Difetti cercati apposta leggendo i sistemi: ogni prova è un modo di imbrogliare o di perdere qualcosa.
import { expect, test } from 'vitest';
import type { Evento } from '@vaelora/protocol';
import { creaCaso, DATI, listino, PIETRE, prezzoVendita } from '@vaelora/shared';
import { mappaPiatta } from '../mondo/banco.ts';
import { creaSimulazione } from '../simulazione.ts';
import { creaPartita, rotto } from './partita.ts';

const PNG = ['fabbro', 'mercante_generale', 'custode', 'maestro_armi', 'mercante_stoffe'];
const mondo = (seme = 1) => creaSimulazione({ mappa: mappaPiatta({ png: PNG.map((id, i) => ({ id, x: i * 0.5, z: 1, dir: 0 })) }), seme });
const entra = (sim: ReturnType<typeof mondo>, nome: string, regno: 'solenne' | 'umbrar' = 'solenne', classe: 'guerriero' | 'ninja' = 'guerriero') => sim.entra({ t: 'entra', nome, classe, corpo: 'm', regno });
const avanza = (sim: ReturnType<typeof mondo>, s: number) => { for (let k = Math.round(s / 0.05); k > 0; k--) sim.passo(); };

test('comprare e rivendere, anche a pezzi, non fa guadagnare niente', () => {
  const sim = mondo(), id = entra(sim, 'Mercante'), e = sim.mondo.giocatori.get(id)!; e.livello = e.g!.stato.livello = 60; let op = 0;
  for (const negozio of PNG) for (const { voce, prezzo } of listino(negozio, 60)) {
    const o = sim.mondo.s.oggetti.crea(voce, { quanti: 200 }); let aPezzi = 0; for (let i = 0; i < 20; i++) aPezzi += prezzoVendita(o, 1);
    expect(aPezzi, voce).toBeLessThanOrEqual(prezzo * 20); op++;
  }
  expect(op).toBeGreaterThan(10);
});
test('premere più in fretta non fa colpire più spesso', () => {
  const conta = (ogni: number) => { const sim = mondo(3), id = entra(sim, 'Svelto'); let mosse = 0; for (let k = 0; k < 400; k++) { for (let j = 0; j < (ogni === 0 ? 5 : 1); j++) if (ogni === 0 || k % ogni === 0) { sim.comando(id, { t: 'attacca', n: k, dir: 0 }); } sim.passo(); mosse += sim.ritira(id).filter((x) => x.t === 'mossa').length; } return mosse; };
  expect(conta(0)).toBeLessThanOrEqual(Math.ceil(20 * DATI.classi.classi[0].armi[0].colpiAlSecondo) + 1); expect(conta(0)).toBeLessThanOrEqual(conta(2) + 2);
});
test('un client che bara sulla posizione non corre più del dieci per cento in più', () => {
  const corsa = (bara: boolean) => { const sim = mondo(4), id = entra(sim, 'Lepre'), e = sim.mondo.giocatori.get(id)!, x0 = e.x; for (let k = 0; k < 200; k++) { if (k % 2 === 0) sim.comando(id, { t: 'muovi', n: k + 1, dx: 1, dz: 0, x: e.x + (bara ? 1.1 : 0), z: e.z }); sim.passo(); } return e.x - x0; };
  expect(corsa(true) / corsa(false)).toBeLessThan(1.1);
});
test('la chat del regno non arriva all\'altro regno', () => {
  const sim = mondo(), a = entra(sim, 'Aria'), b = entra(sim, 'Notte', 'umbrar'), c = entra(sim, 'Bruno'); sim.mondo.giocatori.get(a)!.livello = 15; avanza(sim, 0.2); sim.ritira(b); sim.ritira(c);
  sim.comando(a, { t: 'chat', canale: 'regno', testo: 'attacchiamo a mezzanotte' });
  const chat = (l: Evento[]) => l.filter((x) => x.t === 'chat').length; expect(chat(sim.ritira(c))).toBe(1); expect(chat(sim.ritira(b))).toBe(0);
});
test('chi ha lo stesso nome non prende il posto nel gruppo di chi è caduto dalla linea', () => {
  const sim = mondo(), a = entra(sim, 'Aria'), b = entra(sim, 'Bruno'), c = entra(sim, 'Carlo');
  for (const x of [b, c]) { sim.comando(a, { t: 'gruppo', azione: 'invita', chi: x }); sim.comando(x, { t: 'gruppo', azione: 'accetta', chi: a }); } avanza(sim, 1.2);
  sim.esci(b); avanza(sim, 1.2); const falso = entra(sim, 'Bruno');   // un altro conto, personaggio nuovo, nessun salvataggio
  avanza(sim, 1.2); expect(sim.mondo.s.gruppo.membri(sim.mondo.giocatori.get(a)!).some((g) => g.id === falso)).toBe(false);
});
test('uscire mentre un colpo, una spinta o un\'abilità sono in volo non rompe niente', () => {
  const p = creaPartita({ seme: 31, mappa: mappaPiatta({ branchi: [{ mostro: 'lupo_grigio', x: 6, z: 0, raggio: 5, quanti: 8 }, { mostro: 'cinghiale', x: -6, z: 0, raggio: 5, quanti: 5 }] }) }), c = creaCaso(5);
  for (let k = 0; k < 150; k++) { const f = p.aggiungi({ nome: 'Fugace', classe: c.scegli(['guerriero', 'ninja', 'eclissario', 'sciamana'] as const) }); if (k % 10 === 0) p.m.s.pietre.faiCadere('branco', c.tra(-9, 9), c.tra(-9, 9)); p.avanza(c.tra(0.3, 4)); const { id } = p.finti.shift()!; p.sim.esci(id); expect(f.io).toBeGreaterThan(0); }
  p.avanza(5); expect([...p.m.entita.values()].filter((e) => e.tipo === 'giocatore').length).toBe(0);
}, 30000);
test('la Pietra non lascia in giro mostri evocati per sempre', () => {
  const p = creaPartita({ seme: 12, mappa: mappaPiatta() }); for (let i = 0; i < 4; i++) p.aggiungi({ nome: 'Lotta', pietre: true }); p.avanza(0.5); for (const { id } of p.finti) { const e = p.m.giocatori.get(id)!; while (e.livello < 7) p.m.s.giocatore.esperienza(e, e.g!.stato.espPerSalire); }
  const id = p.m.s.pietre.faiCadere('branco', 8, 8); p.avanza(12); expect(p.m.entita.has(id)).toBe(true); expect([...p.m.entita.values()].filter((e) => e.tipo === 'mostro').length).toBeGreaterThan(0); p.avanza(300, () => !p.m.entita.has(id)); for (const x of p.finti.splice(0)) p.sim.esci(x.id); p.avanza(200);
  expect([...p.m.entita.values()].filter((e) => e.tipo === 'mostro').length).toBe(0); expect([...p.m.entita.values()].filter((e) => e.tipo === 'bottino').length).toBe(0);
}, 30000);
test('ogni Pietra, con la sua legge: si rompe, non lascia niente in giro e regge chi se ne va a metà', () => {
  const guasti: string[] = [];
  for (const [k, dato] of [...PIETRE.values()].entries()) {
    const p = creaPartita({ seme: 40 + k, mappa: mappaPiatta() }); for (let i = 0; i < 4; i++) p.aggiungi({ nome: 'Lotta', pietre: true, classe: (['guerriero', 'ninja', 'eclissario', 'sciamana'] as const)[i] });
    p.avanza(0.5); const e = p.finti.map(({ id }) => p.m.giocatori.get(id)!); for (const g of e) while (g.livello < dato.livello) { const prima = g.livello; p.m.s.giocatore.esperienza(g, g.g!.stato.espPerSalire); if (g.livello === prima) break; }
    const id = p.m.s.pietre.faiCadere(dato.id, 8, 8); p.avanza(5.2); let passo = 0;
    const rotta = p.avanza(400, () => {
      const s = p.m.entita.get(id); if (!s || s.morto) return true;
      if (++passo === 600) { const { id: via } = p.finti.shift()!; p.sim.esci(via); }
      if (passo % 20 === 0) for (const { id: g } of p.finti) { const x = p.m.giocatori.get(g)!; if (!x.morto) p.m.s.combattimento.infliggi(x, s, { coeff: 0, tipo: 'normale', fisso: s.vitaMax * 0.004 }); }
    });
    if (!rotta) guasti.push(`${dato.id}: ancora in piedi dopo 400 s, vita ${(p.m.entita.get(id)?.vita ?? 0) / (p.m.entita.get(id)?.vitaMax ?? 1)}`);
    for (const x of p.m.entita.values()) { const r = rotto({ ...x, g: x.g?.stato, m: undefined, p: undefined, b: undefined }); if (r) guasti.push(`${dato.id}: numero rotto ${x.nome}${r}`); }
    for (const x of p.finti.splice(0)) p.sim.esci(x.id); p.avanza(320);
    const restano = [...p.m.entita.values()].map((x) => x.nome); if (restano.length) guasti.push(`${dato.id}: restano ${restano.join(', ')}`);
  }
  expect(guasti).toEqual([]);
}, 240000);
test('gli inviti ripetuti non tempestano chi li riceve', () => {
  const sim = mondo(), a = entra(sim, 'Aria'), b = entra(sim, 'Bruno'); avanza(sim, 0.2); sim.ritira(b);
  for (let k = 0; k < 100; k++) { sim.comando(a, { t: 'gruppo', azione: 'invita', chi: b }); avanza(sim, 0.05); }
  expect(sim.ritira(b).filter((x) => x.t === 'gruppo' && x.invito).length).toBeLessThanOrEqual(3);
});
