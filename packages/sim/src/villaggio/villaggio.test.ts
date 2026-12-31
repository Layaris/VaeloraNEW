// I servizi del Borgo (docs/41), accesi il 30/12/2026: si provano come sono nei dati veri. Si pagano una volta sola, dal livello giusto e vicino alla persona giusta; e se un giorno se ne spegne uno, non prende un Aureo.
import { readFileSync } from 'node:fs';
import { afterEach, expect, test } from 'vitest';
import type { Comando } from '@vaelora/protocol';
import { caricaMappa, zonaDi } from '@vaelora/mappe';
import { accendiVillaggio, CASELLE_MAGAZZINO, CATALOGO, FERMATE, PER_PAGINA, prezzoPagina, prezzoServizio, TITOLI_IN_VENDITA, VILLAGGIO as V } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { type Banco, banco } from '../mondo/banco.ts';
import { creaPercorsi } from '../mondo/percorso.ts';
import { stelleDi } from './index.ts';

let n = 0; const PNG = { png: [{ id: 'carrettiere', x: 2, z: 0, dir: 0 }, { id: 'veggente', x: -2, z: 0, dir: 0 }, { id: 'custode', x: 0, z: 2, dir: 0 }, { id: 'mercante_generale', x: 1, z: 1, dir: 0 }, { id: 'araldo', x: -1, z: 1, dir: 0 }] };
const fai = (b: Banco, e: Entita, c: object, op = 'v' + ++n) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'villaggio', op, ...c } as Comando); return b.tipo('esito').at(-1) as { ok: boolean; motivo?: string; dati?: any }; };
/** in tasca abbastanza di tutto quello che chiede l'Araldo */ const mettiCose = (b: Banco, e: Entita) => { void b; [...new Set(TITOLI_IN_VENDITA.flatMap((v) => v.cose.map((c) => c.id)))].forEach((id, i) => { e.g!.stato.borsa[190 + i] = { uid: 'c' + i, id, quanti: 500, piu: 0, rarita: 'comune', livello: 1, incisioni: [] } as never; }); };
const mondo = (livello = 26, aurei = 1e7) => { const b = banco(PNG as never), e = b.giocatore(0, 0, livello); e.g!.stato.aurei = aurei; return { b, e, st: e.g!.stato }; };
afterEach(() => accendiVillaggio());

const TUTTI = [{ fai: 'carro', luogo: 'lago' }, { fai: 'stelle' }, { fai: 'pagina' }, { fai: 'fuochi', luogo: 'fiore' }, { fai: 'titolo', luogo: 'mano_larga' }];
test('nei dati sono tutti accesi, con i prezzi decisi; uno spento non prende un Aureo', () => {
  expect([V.carro, V.stelle, V.pagine, V.fuochi, V.posta, V.titoli].map((x) => x.acceso)).toEqual([true, true, true, true, true, true]); expect([10, 26].map((l) => prezzoServizio('carro', l))).toEqual([2000, 5000]); expect(V.pagine.prezzi).toEqual([50000, 200000, 800000, 3000000]); expect([V.posta.lettera, V.posta.conCosa, V.posta.quota]).toEqual([50, 500, 0.01]);
  accendiVillaggio(false); const { b, e, st } = mondo(); for (const c of TUTTI) expect(fai(b, e, c).motivo).toBe('niente_qui'); expect(st.aurei).toBe(1e7); expect(st.magazzino?.length ?? CASELLE_MAGAZZINO).toBe(CASELLE_MAGAZZINO); expect(st.titoli).toBeUndefined();
});
test('senza un soldo non si compra niente, e non si va mai sotto zero', () => {
  const { b, e, st } = mondo(26, 49); mettiCose(b, e); for (const c of TUTTI) expect(fai(b, e, c).motivo, c.fai).toBe('aurei'); expect(st.aurei).toBe(49); expect(st.titoli).toBeUndefined();
});
test('il carro: si paga alla partenza, chi scende non perde niente', () => {
  const { b, e, st } = mondo(), f = FERMATE.find((x) => x.id === 'miniera')!, costo = prezzoServizio('carro', 26); expect(costo).toBe(5000);
  expect(fai(b, e, { fai: 'carro', luogo: 'miniera' }).ok).toBe(true); expect(st.aurei).toBe(1e7); b.avanza(1); e.x += 1.5; b.avanza(3); expect(st.aurei).toBe(1e7); expect(e.x).toBeLessThan(5);
  expect(fai(b, e, { fai: 'carro', luogo: 'miniera' }).ok).toBe(true); b.avanza(V.carro.attesa + 0.2); expect([e.x, e.z]).toEqual([f.x, f.z]); expect(st.aurei).toBe(1e7 - costo);
  expect(fai(b, e, { fai: 'carro', luogo: 'lago' }).motivo).toBe('lontano');
});
test('il carro dice di no: livello, posto che non c’è, tasche vuote, in mezzo a uno scontro', () => {
  const { b, e, st } = mondo(10); expect(fai(b, e, { fai: 'carro', luogo: 'braci' }).motivo).toBe('livello'); expect(fai(b, e, { fai: 'carro', luogo: 'luna' }).motivo).toBe('sconosciuta'); expect(fai(b, e, { fai: 'carro' }).motivo).toBe('sconosciuta');
  st.aurei = 1999; expect(fai(b, e, { fai: 'carro', luogo: 'lago' }).motivo).toBe('aurei'); const p = mondo(9); expect(fai(p.b, p.e, { fai: 'carro', luogo: 'lago' }).motivo).toBe('livello');
});
test('le stelle: una lettura ogni otto ore, per un’ora, sei volte su dieci bene', () => {
  const { b, e, st } = mondo(); expect(stelleDi(b.m, e)).toBe(0); const r = fai(b, e, { fai: 'stelle' }, 'uguale'); expect(r.ok).toBe(true); expect(st.aurei).toBe(1e7 - 5000); expect(fai(b, e, { fai: 'stelle' }, 'uguale')).toMatchObject({ ok: true }); expect(st.aurei).toBe(1e7 - 5000);
  expect(stelleDi(b.m, e)).toBeCloseTo(0.1 * r.dati.segno); expect(fai(b, e, { fai: 'stelle' })).toMatchObject({ ok: false, motivo: 'stelle.presto', dati: { n: 480 } }); st.stelle!.fino = b.m.adesso() - 1; expect(stelleDi(b.m, e)).toBe(0);
  let bene = 0; for (let i = 0; i < 2000; i++) { delete st.stelle; st.aurei = 1e6; if (fai(b, e, { fai: 'stelle' }).dati.segno > 0) bene++; } expect(bene / 2000).toBeGreaterThan(0.56); expect(bene / 2000).toBeLessThan(0.64);
});
test('le pagine del magazzino: quattro, sempre più care, poi basta', () => {
  const { b, e, st } = mondo(15, 5e6); let spesi = 0; for (const p of V.pagine.prezzi) { expect(prezzoPagina(st.magazzino?.length ?? CASELLE_MAGAZZINO)).toBe(p); expect(fai(b, e, { fai: 'pagina' }).ok).toBe(true); spesi += p; } expect(st.aurei).toBe(5e6 - spesi); expect(st.magazzino!.length).toBe(CASELLE_MAGAZZINO + 4 * PER_PAGINA);
  expect(fai(b, e, { fai: 'pagina' }).motivo).toBe('massimo'); expect(fai(mondo(14).b, mondo(14).e, { fai: 'pagina' })).toBeDefined(); const p = mondo(14); expect(fai(p.b, p.e, { fai: 'pagina' }).motivo).toBe('livello');
});
test('i fuochi d’artificio: si pagano, li vede chi è vicino, e tra uno e l’altro si aspetta', () => {
  const { b, e, st } = mondo(1, 2000), altro = b.giocatore(6, 0, 5), visti = () => b.eventi.filter(({ ev }) => ev.t === 'effetto' && ev.id.startsWith('fuochi_')).map(({ ev }) => (ev as { id: string; su: number }));
  expect(fai(b, e, { fai: 'fuochi', luogo: 'salice' })).toMatchObject({ ok: true, dati: { aurei: -1500 } }); expect(st.aurei).toBe(500); expect(visti()).toMatchObject([{ id: 'fuochi_salice', su: e.id }]); expect(altro.g!.stato.aurei).toBeGreaterThanOrEqual(0);
  expect(fai(b, e, { fai: 'fuochi', luogo: 'fiore' }).motivo).toBe('attendi'); b.avanza(V.fuochi.attesa + 0.1); expect(fai(b, e, { fai: 'fuochi', luogo: 'luna' }).motivo).toBe('sconosciuta'); expect(fai(b, e, { fai: 'fuochi', luogo: 'fiore' }).ok).toBe(true); expect(st.aurei).toBe(0);
  b.avanza(V.fuochi.attesa + 0.1); expect(fai(b, e, { fai: 'fuochi', luogo: 'fiore' }).motivo).toBe('aurei'); e.x += 40; expect(fai(b, e, { fai: 'fuochi', luogo: 'fiore' }).motivo).toBe('lontano');
});
test('un titolo dall’Araldo: Aurei e materiali una volta sola, si porta subito, si toglie, si salva, e non dà forza', () => {
  const { b, e, st } = mondo(26, 1e6), v = TITOLI_IN_VENDITA.find((x) => x.id === 'voce_della_piazza')!; expect(fai(b, e, { fai: 'titolo', luogo: v.id })).toMatchObject({ ok: false, motivo: 'materiali' }); expect(st.aurei).toBe(1e6); mettiCose(b, e); const quanti = (id: string) => st.borsa.reduce((n, o) => n + (o?.id === id ? o.quanti : 0), 0), prima = v.cose.map((c) => quanti(c.id)), forza = JSON.stringify([st.attacco, st.difesa, st.vitaMax, st.critico]);
  expect(fai(b, e, { fai: 'titolo', luogo: v.id }, 'due')).toMatchObject({ ok: true, dati: { aurei: -v.aurei } }); expect(fai(b, e, { fai: 'titolo', luogo: v.id }, 'due').ok).toBe(true); expect(st.aurei).toBe(1e6 - v.aurei); expect(v.cose.map((c) => quanti(c.id))).toEqual(v.cose.map((c, i) => prima[i]! - c.quanti));
  expect([st.titolo, e.titolo, st.titoli]).toEqual([v.id, v.id, [v.id]]); expect(JSON.stringify([st.attacco, st.difesa, st.vitaMax, st.critico])).toBe(forza); expect(fai(b, e, { fai: 'titolo', luogo: v.id }).motivo).toBe('stessa'); expect(fai(b, e, { fai: 'titolo', luogo: 'segugio' }).motivo, 'un titolo che si guadagna non si compra').toBe('sconosciuta'); expect(fai(b, e, { fai: 'titolo' }).motivo).toBe('sconosciuta');
  const p = mondo(14); mettiCose(p.b, p.e); expect(fai(p.b, p.e, { fai: 'titolo', luogo: v.id }).motivo).toBe('livello'); e.x += 30; expect(fai(b, e, { fai: 'titolo', luogo: 'mano_larga' }).motivo).toBe('lontano');
});
test('ogni titolo in vendita ha il suo nome in italiano e in inglese, un prezzo dentro la forchetta e ingredienti che esistono', () => {
  const [it, en] = ['it', 'en'].map((l) => (JSON.parse(readFileSync(`content/testi/${l}.json`, 'utf8')) as { titolo: Record<string, string> }).titolo); expect(new Set(TITOLI_IN_VENDITA.map((v) => v.id)).size).toBe(TITOLI_IN_VENDITA.length);
  for (const v of TITOLI_IN_VENDITA) { expect(it![v.id] && en![v.id], v.id).toBeTruthy(); expect(v.aurei, v.id).toBeGreaterThanOrEqual(40000); expect(v.aurei, v.id).toBeLessThanOrEqual(300000); expect(v.cose.length, v.id).toBeGreaterThan(0); for (const c of v.cose) expect(CATALOGO.has(c.id), c.id).toBe(true); }
});
test('le fermate: si arriva in un posto libero e piano, nella zona giusta, lontano da ogni branco, e a piedi si torna al Borgo', () => {
  const mappa = caricaMappa('valle_lumeria'), strade = creaPercorsi(mappa), male: string[] = [];
  for (const f of FERMATE) {
    if (mappa.ostacoli.some((o) => o.f === 'cerchio' && Math.hypot(o.x - f.x, o.z - f.z) < o.r + 0.6)) male.push(f.id + ': dentro qualcosa'); for (let g = 0; g < 8; g++) if (Math.abs(mappa.altezza(f.x + 3 * Math.cos(g * Math.PI / 4), f.z + 3 * Math.sin(g * Math.PI / 4)) - mappa.altezza(f.x, f.z)) > 0.5) { male.push(f.id + ': su un pendio'); break; } if (zonaDi(f.x, f.z).livelli[0] > f.livello) male.push(`${f.id}: zona da ${zonaDi(f.x, f.z).livelli[0]}`);
    for (const b of mappa.branchi) if (Math.hypot(b.x - f.x, b.z - f.z) < b.raggio + 12) male.push(`${f.id}: vicino a ${b.mostro}`); if (!strade.viaggio(f, { x: 0, z: -30 })) male.push(f.id + ': senza strada'); 
  } expect(male).toEqual([]);
}, 60000);

test('posta da soli: aprire la finestra non è un errore, spedire dice perché non si può e non costa niente', () => {
  const { b, e, st } = mondo(), prima = st.aurei; const l = fai(b, e, { t: 'posta', azione: 'leggi' } as never); expect(l).toMatchObject({ ok: true, dati: { sola: true } }); expect(l.motivo).toBeUndefined();
  expect(fai(b, e, { t: 'posta', azione: 'scrivi', a: 'Boro', testo: 'ciao', aurei: 10 } as never)).toMatchObject({ ok: false, motivo: 'posta.da_soli' }); expect(st.aurei).toBe(prima);
});
