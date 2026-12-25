// Libri, Pergamene, tonici, magazzino e nomi unici, con i sistemi veri.
import { describe, expect, it } from 'vitest';
import type { Comando, Evento, Oggetto } from '@vaelora/protocol';
import { DATI, voceCatalogo } from '@vaelora/shared';
import { mappaPiatta } from '../combattimento/banco.ts';
import { lavoro } from '../combattimento/lavoro.ts';
import type { Entita, Salvataggio } from '../nucleo.ts';
import { creaSimulazione } from '../simulazione.ts';

const PNG = ['fabbro', 'mercante_generale', 'custode'].map((id, i) => ({ id, x: 20 + i, z: 0, dir: 0 }));
let n = 0;   // op sempre nuove, anche tra una partita e l'altra: le vecchie sono nel salvataggio
type Esito = Extract<Evento, { t: 'esito' }>;
function gioco(seme = 3, inizio?: number) {
  const sim = creaSimulazione({ mappa: mappaPiatta({ png: PNG }), seme, ...(inizio !== undefined && { inizio }) }), m = sim.mondo;
  const entra = (nome: string, salvato?: Salvataggio, classe: 'guerriero' | 'ninja' = 'guerriero') => m.giocatori.get(sim.entra({ t: 'entra', nome, classe, corpo: 'm', regno: 'solenne' }, salvato))!;
  const dai = (e: Entita, id: string, o = {}) => { const x = m.s.oggetti.crea(id, o); expect(m.s.oggetti.dai(e, x)).toBe(true); return x; };
  const dove = (e: Entita, id: string) => e.g!.stato.borsa.findIndex((o) => o?.id === id);
  const fai = (e: Entita, c: any): Esito => { const op = 'op' in c ? c.op : c.t; sim.comando(e.id, c as Comando); return sim.ritira(e.id).filter((x): x is Esito => x.t === 'esito' && x.op === op).at(-1)!; };
  const usa = (e: Entita, id: string, altro = {}) => fai(e, { t: 'usa', op: 'u' + ++n, casella: dove(e, id), ...altro });
  const passa = (s: number) => { for (let i = 0; i < s * 20; i++) sim.passo(); };
  const livello = (e: Entita, l: number) => { e.g!.stato.livello = l; m.s.giocatore.ricalcola(e); };
  return { sim, m, entra, dai, dove, fai, usa, passa, livello };
}
const RUOTA = 'ruota_tempesta';

describe('libri e gradi', () => {
  it('C -> B -> A con 10 letture riuscite l’uno, 8 ore d’attesa vera, Incenso, livello minimo; il libro negato non si consuma', () => {
    const g = gioco(3, 1e6), e = g.entra('Alba'), st = e.g!.stato; g.livello(e, 20); g.sim.comando(e.id, { t: 'via', id: 'via_lama' });
    g.m.caso.prova = () => true;
    const v = () => st.abilita.find((a) => a.id === RUOTA)!; g.dai(e, 'libro_' + RUOTA, { quanti: 30 }); g.dai(e, 'incenso_della_mente_lucida', { quanti: 30 });
    const libri = () => st.borsa[g.dove(e, 'libro_' + RUOTA)]?.quanti ?? 0;
    expect(g.usa(e, 'libro_' + RUOTA).motivo).toBe('non_tua');                             // livello 0: mai imparata
    v().livello = 5; expect(g.usa(e, 'libro_' + RUOTA).motivo).toBe('grado'); v().livello = 10; v().grado = 'C';
    expect(g.usa(e, 'libro_' + RUOTA).dati).toEqual({ abilita: RUOTA, riuscito: true, libri: 1, grado: 'C' }); expect(lavoro(e).libri[RUOTA]).toBe(1);
    expect(v().leggiA! - g.m.ora).toBeCloseTo(DATI.regole.abilita.lettura.attesaOrePerAbilita * 3600);
    expect(g.usa(e, 'libro_' + RUOTA).motivo).toBe('attesa'); expect(libri()).toBe(29);
    const leggi = () => { g.usa(e, 'incenso_della_mente_lucida'); return g.usa(e, 'libro_' + RUOTA); };
    for (let i = 2; i <= 9; i++) expect(leggi().dati).toMatchObject({ libri: i, grado: 'C' });
    expect(leggi().motivo).toBe('livello'); g.livello(e, 25); expect(g.usa(e, 'libro_' + RUOTA).dati).toEqual({ abilita: RUOTA, riuscito: true, libri: 0, grado: 'B' });
    g.livello(e, 45); for (let i = 0; i < 10; i++) expect(leggi().ok).toBe(true); expect(v().grado).toBe('A'); expect(libri()).toBe(10);
    expect(leggi().motivo).toBe('massimo');
  });
  it('una lettura può fallire: il libro e l’attesa vanno, i passi e il grado restano; riesce 7 volte su 10 verso B e 5 verso A', () => {
    const g = gioco(3, 1e6), e = g.entra('Alba'), st = e.g!.stato; g.livello(e, 45); g.sim.comando(e.id, { t: 'via', id: 'via_lama' }); const v = st.abilita.find((a) => a.id === RUOTA)!, id = 'libro_' + RUOTA; v.livello = 10;
    const vero = g.m.caso.prova.bind(g.m.caso), libri = () => st.borsa[g.dove(e, id)]?.quanti ?? 0, chieste: number[] = [];
    for (const [grado, su10] of [['C', 7], ['B', 5]] as const) {
      v.grado = grado; lavoro(e).libri[RUOTA] = 4; g.dai(e, id, { quanti: 1 }); const prima = libri(); g.m.caso.prova = (p) => { chieste.push(p); return false; }; delete e.g!.oggetti.letture;
      expect(g.usa(e, id).dati).toEqual({ abilita: RUOTA, riuscito: false, libri: 4, grado }); expect(chieste.pop()).toBe(su10 / 10); expect(libri()).toBe(prima - 1); expect(v.leggiA! - g.m.ora).toBeCloseTo(8 * 3600); expect(v.grado).toBe(grado);
      g.m.caso.prova = vero; let si = 0; for (let i = 0; i < 1500; i++) { delete e.g!.oggetti.letture; lavoro(e).libri[RUOTA] = 4; if (libri() < 1) g.dai(e, id, { quanti: 50 }); if ((g.usa(e, id).dati as { riuscito: boolean }).riuscito) si++; }
      expect(Math.abs(si / 1500 - su10 / 10)).toBeLessThan(0.04);
    }
  });
  it('chi è vicino vede se la lettura è riuscita o fallita, e verso quale grado; non resta tra gli effetti accesi', () => {
    const g = gioco(3, 1e6), e = g.entra('Alba'), vicino = g.entra('Brio'); g.livello(e, 45); g.sim.comando(e.id, { t: 'via', id: 'via_lama' }); const v = e.g!.stato.abilita.find((a) => a.id === RUOTA)!; v.livello = 10; vicino.x = e.x + 5; vicino.z = e.z; for (let i = 0; i < 4; i++) g.sim.passo();
    for (const [grado, poi, riuscito] of [['C', 'B', false], ['C', 'B', true], ['B', 'A', false]] as const) {
      v.grado = grado; delete e.g!.oggetti.letture; g.dai(e, 'libro_' + RUOTA); g.m.caso.prova = () => riuscito; g.sim.ritira(vicino.id); expect(g.usa(e, 'libro_' + RUOTA).ok).toBe(true); g.sim.passo(); g.sim.passo();
      expect(g.sim.ritira(vicino.id).filter((x) => x.t === 'effetto' && x.id === 'lettura')).toEqual([{ t: 'effetto', su: e.id, id: 'lettura', durata: 0, attivo: false, grado: poi, riuscito }]);
    }
  });
  it('l’attesa vale anche da scollegati e regge un orologio ripartito da zero', () => {
    const a = gioco(3, 1e6), e = a.entra('Alba'); a.livello(e, 20); a.sim.comando(e.id, { t: 'via', id: 'via_lama' });
    a.m.caso.prova = () => true;
    const v = e.g!.stato.abilita.find((x) => x.id === RUOTA)!; v.livello = 10; v.grado = 'C'; a.dai(e, 'libro_' + RUOTA, { quanti: 5 }); expect(a.usa(e, 'libro_' + RUOTA).ok).toBe(true);
    const s = JSON.parse(JSON.stringify(a.sim.esci(e.id)));
    const presto = gioco(4, 1e6 + 7 * 3600), p = presto.entra('Alba', structuredClone(s)); expect(presto.usa(p, 'libro_' + RUOTA).motivo).toBe('attesa'); expect(p.g!.stato.abilita.find((x) => x.id === RUOTA)!.leggiA!).toBeCloseTo(3600, -1);
    const dopo = gioco(4, 1e6 + 8.1 * 3600), d = dopo.entra('Alba', structuredClone(s)); dopo.m.caso.prova = () => true; expect(dopo.usa(d, 'libro_' + RUOTA).dati).toMatchObject({ libri: 2 });
    const zero = gioco(4), z = zero.entra('Alba', structuredClone(s)); expect(z.g!.stato.abilita.find((x) => x.id === RUOTA)!.leggiA!).toBeLessThanOrEqual(8 * 3600 + 1);
  });
  it('Pietra del Ricordo: Fama, mai tre fallimenti di fila, 10 riuscite = grado S', () => {
    const g = gioco(), e = g.entra('Alba'), st = e.g!.stato; g.livello(e, 80); g.sim.comando(e.id, { t: 'via', id: 'via_lama' });
    // dopo il livello 30 cambiare Via costa, ma la prima scelta è libera
    const v = st.abilita.find((x) => x.id === RUOTA)!; v.livello = 10; v.grado = 'A'; g.dai(e, 'pietra_del_ricordo', { quanti: 100 });
    expect(g.usa(e, 'pietra_del_ricordo', { abilita: RUOTA }).motivo).toBe('fama'); st.fama = 1e5; let fila = 0, usate = 0;
    while (v.grado === 'A') { const d = g.usa(e, 'pietra_del_ricordo', { abilita: RUOTA }).dati as any; usate++; fila = d.riuscito ? 0 : fila + 1; expect(fila).toBeLessThanOrEqual(2); }
    expect(v.grado).toBe('S'); expect(st.fama).toBe(1e5 - usate * 300); expect(usate).toBeGreaterThanOrEqual(10); expect(usate).toBeLessThanOrEqual(30);
  });
});

describe('pergamene', () => {
  it('Incisione: 60% di riuscita, mai doppie, mai oltre il massimo, si perde solo la pergamena', () => {
    const g = gioco(), e = g.entra('Alba'); let ok = 0; const N = 3000, spada = g.dai(e, 'spada_20', { rarita: 'fine' }); const su = g.dove(e, 'spada_20');
    for (let i = 0; i < N; i++) { delete spada.incisioni; g.dai(e, 'pergamena_dell_incisione'); const d = g.usa(e, 'pergamena_dell_incisione', { su }).dati as any; if (d.riuscito) { ok++; expect(spada.incisioni).toHaveLength(1); } else expect(spada.incisioni).toBeUndefined(); expect(g.dove(e, 'pergamena_dell_incisione')).toBe(-1); }
    expect(Math.abs(ok / N - 0.6)).toBeLessThan(0.03);
    g.dai(e, 'pergamena_dell_incisione', { quanti: 60 }); for (let i = 0; i < 60; i++) g.usa(e, 'pergamena_dell_incisione', { su });
    expect(spada.incisioni).toHaveLength(3); expect(new Set(spada.incisioni!.map((x) => x.tipo.split(':')[0])).size).toBe(3);
    expect(g.usa(e, 'pergamena_dell_incisione', { su }).motivo).toBe('piena'); expect(g.usa(e, 'pergamena_dell_incisione').motivo).toBe('bersaglio');
  });
  it('Rinnovo: si vede e si sceglie; la Cera tiene ferme le righe; la scelta regge l’uscita', () => {
    const g = gioco(), e = g.entra('Alba'), prima = [{ tipo: 'attacco %', valore: 1 }, { tipo: 'critico %', valore: 1 }, { tipo: 'furto vita %', valore: 1 }];
    const spada = g.dai(e, 'spada_20', { rarita: 'raro', incisioni: structuredClone(prima) }), su = g.dove(e, 'spada_20'); g.dai(e, 'pergamena_del_rinnovo', { quanti: 10 }); g.dai(e, 'cera_del_sigillo', { quanti: 5 });
    const d = g.usa(e, 'pergamena_del_rinnovo', { su }).dati as any; expect(d.vecchie).toEqual(prima); expect(d.nuove).toHaveLength(3); expect(spada.incisioni).toEqual(prima);
    g.fai(e, { t: 'rinnovo', op: 'r1', nuove: false }); expect(spada.incisioni).toEqual(prima); expect(g.fai(e, { t: 'rinnovo', op: 'r2', nuove: true }).motivo).toBe('nessun_rinnovo');
    const c = g.usa(e, 'pergamena_del_rinnovo', { su, cere: [0, 2] }).dati as any; expect(c.nuove[0]).toEqual(prima[0]); expect(c.nuove[2]).toEqual(prima[2]); expect(new Set(c.nuove.map((x: any) => x.tipo.split(':')[0])).size).toBe(3);
    expect(e.g!.stato.borsa[g.dove(e, 'cera_del_sigillo')]!.quanti).toBe(1);                                                          // 1 + 3 cere
    expect(g.usa(e, 'pergamena_del_rinnovo', { su, cere: [0, 1] }).motivo).toBe('cere'); expect(g.usa(e, 'pergamena_del_rinnovo', { su, cere: [0, 0] }).motivo).toBe('cere');
    const g2 = gioco(9), e2 = g2.entra('Alba', JSON.parse(JSON.stringify(g.sim.esci(e.id)))); expect(g2.fai(e2, { t: 'rinnovo', op: 'r3', nuove: true }).ok).toBe(true); expect(e2.g!.stato.borsa[su]!.incisioni).toEqual(c.nuove);
  });
  it('Ritorno: 5 s fermi e fuori dal combattimento, poi villaggio; se ti muovi non si consuma', () => {
    const g = gioco(), e = g.entra('Alba'); g.dai(e, 'pergamena_del_ritorno', { quanti: 2 }); e.x = 60; e.z = 60; g.passa(0.1);
    expect(g.usa(e, 'pergamena_del_ritorno').ok).toBe(true); expect(g.usa(e, 'pergamena_del_ritorno').motivo).toBe('gia_attivo'); g.passa(2); e.x = 63; g.passa(4); expect(e.x).toBeCloseTo(63); expect(e.g!.stato.borsa[g.dove(e, 'pergamena_del_ritorno')]!.quanti).toBe(2);
    g.usa(e, 'pergamena_del_ritorno'); g.passa(5.1); expect(Math.hypot(e.x - g.m.mappa.nascita.x, e.z - g.m.mappa.nascita.z)).toBeLessThan(0.5); expect(e.g!.stato.borsa[g.dove(e, 'pergamena_del_ritorno')]!.quanti).toBe(1);
  });
  it('tonici: effetto vero sulle statistiche, uno per tipo, 15 minuti; ciò che non si usa non si consuma', () => {
    const g = gioco(), e = g.entra('Alba'), corsa = e.velocita, attacco = e.attacco; for (const id of ['tonico_del_cervo', 'tonico_del_vento', 'infuso_di_brace', 'zanna_di_lupo']) g.dai(e, id);
    g.usa(e, 'tonico_del_cervo'); expect(e.velocita).toBeCloseTo(corsa * 1.1); g.usa(e, 'infuso_di_brace'); expect(e.attacco).toBeCloseTo(attacco * 1.06);
    g.usa(e, 'tonico_del_vento'); expect(e.velocita).toBeCloseTo(corsa); expect(lavoro(e).b.velocitaAttacco).toBeCloseTo(0.08); expect(e.effetti.find((f) => f.id === 'tonico_del_vento')!.finoA - g.m.ora).toBeCloseTo(900);
    expect(g.usa(e, 'zanna_di_lupo').motivo).toBe('non_usabile'); expect(g.dove(e, 'zanna_di_lupo')).toBeGreaterThanOrEqual(0); expect(g.dove(e, 'tonico_del_cervo')).toBe(-1);
    const g2 = gioco(8), e2 = g2.entra('Alba', JSON.parse(JSON.stringify(g.sim.esci(e.id)))); expect(e2.effetti.map((f) => f.id)).toEqual(expect.arrayContaining(['tonico_del_vento', 'infuso_di_brace']));
  });
});

it('nomi degli oggetti sempre diversi, anche ripartendo mille volte con lo stesso seme', () => {
  const visti = new Set<string>(); let quanti = 0, salvato: Salvataggio | undefined;
  const segna = (o: Oggetto | null | undefined) => { if (o) { quanti++; expect(o.uid).not.toMatch(/^_/); expect(visti.has(o.uid), o.uid).toBe(false); visti.add(o.uid); } };
  for (let giro = 0; giro < 1000; giro++) {
    const g = gioco(1), e = g.entra('Alba', salvato); if (!giro) Object.values(e.g!.stato.indossato).forEach(segna);
    for (let i = 0; i < 5; i++) { const o = g.dai(e, 'collana_1'); segna(o); e.g!.stato.borsa[g.dove(e, 'collana_1')] = null; }
    salvato = JSON.parse(JSON.stringify(g.sim.esci(e.id)));
  }
  const g = gioco(1); for (let k = 0; k < 200; k++) Object.values(g.entra('Eroe ' + String.fromCharCode(97 + (k % 26), 97 + Math.floor(k / 26))).g!.stato.indossato).forEach(segna);
  expect(visti.size).toBe(quanti);
}, 20000);

it('riacquisto e magazzino: stesso oggetto, stesso prezzo, resta dopo l’uscita', () => {
  const g = gioco(), e = g.entra('Alba'), st = e.g!.stato; e.x = 20; e.z = 0; const spada = g.dai(e, 'spada_5', { piu: 4, rarita: 'raro', incisioni: [{ tipo: 'attacco %', valore: 2 }] }), foto = structuredClone(spada);
  const v = g.fai(e, { t: 'vendi', op: 'v', casella: g.dove(e, 'spada_5'), quanti: 1 }).dati as any; expect(st.aurei).toBe(v.aurei); expect(st.venduti![0].oggetto).toEqual(foto);
  expect(g.fai(e, { t: 'riacquista', op: 'r', uid: foto.uid }).ok).toBe(true); expect(st.aurei).toBe(0); expect(st.borsa[g.dove(e, 'spada_5')]).toEqual(foto); expect(st.venduti).toEqual([]); expect(g.fai(e, { t: 'riacquista', op: 'r2', uid: foto.uid }).motivo).toBe('sparito');
  expect(g.fai(e, { t: 'magazzino', op: 'm', azione: 'deposita', da: g.dove(e, 'spada_5'), a: 47 }).ok).toBe(true); expect(st.magazzino![47]).toEqual(foto); expect(g.dove(e, 'spada_5')).toBe(-1);
  e.x = 60; expect(g.fai(e, { t: 'magazzino', op: 'm2', azione: 'preleva', da: 47 }).motivo).toBe('lontano');
  const g2 = gioco(6), e2 = g2.entra('Alba', JSON.parse(JSON.stringify(g.sim.esci(e.id)))); e2.x = 20; e2.z = 0; expect(g2.fai(e2, { t: 'magazzino', op: 'm3', azione: 'preleva', da: 47 }).ok).toBe(true); expect(e2.g!.stato.borsa[g2.dove(e2, 'spada_5')]).toEqual(foto);
  for (let i = 0; i < 25; i++) { g2.dai(e2, 'elmo_1'); g2.fai(e2, { t: 'vendi', op: 'q' + i, casella: g2.dove(e2, 'elmo_1'), quanti: 1 }); } expect(e2.g!.stato.venduti).toHaveLength(20);
  // le Pergamene del Mercante Generale: il Rinnovo costa 20.000 x fattore di livello
  e2.g!.stato.aurei = 1e6; g2.livello(e2, 30); expect((g2.fai(e2, { t: 'compra', op: 'p', negozio: 'mercante_generale', voce: 'pergamena_del_rinnovo', quanti: 2 }).dati as any).aurei).toBe(-160000);
  expect((g2.fai(e2, { t: 'compra', op: 'p2', negozio: 'mercante_generale', voce: 'pergamena_del_ritorno', quanti: 1 }).dati as any).aurei).toBe(-voceCatalogo('pergamena_del_ritorno').prezzo);
});
