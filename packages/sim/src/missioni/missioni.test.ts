import { afterEach, describe, expect, it } from 'vitest';
import { curvaDi, DATI, leggiPremio, voceCatalogo } from '@vaelora/shared';
import type { Classe } from '@vaelora/protocol';
import type { Comando, Entita } from '../nucleo.ts';
import { banco, type Banco, mappaPiatta } from '../mondo/banco.ts';
import { mente } from '../mostri/index.ts';
import { creaSimulazione } from '../simulazione.ts';
import { incaricoDi, MISSIONI } from './index.ts';

let n = 0;
const manda = (b: Banco, e: Entita, c: Record<string, unknown>, op = 'm' + ++n) => { b.sim.comando(e.id, { op, ...c } as unknown as Comando); return b.tipo('esito').filter((x) => x.op === op).at(-1)!; };
const missione = (b: Banco, e: Entita, id: string, azione: string, altro = {}) => manda(b, e, { t: 'missione', id, azione, ...altro });
const uccidi = (b: Banco, da: Entita, dato: string, quanti = 1) => { for (let k = 0; k < quanti; k++) { const x = b.m.s.mostri.crea(dato, da.x + 1, da.z); mente(x).rialzato = true; b.m.s.combattimento.infliggi(da, x, { coeff: 0, tipo: 'normale', fisso: 1e9 }); } for (const x of b.m.entita.values()) if (x.b) b.m.togli(x.id, 'uscito'); };
const livella = (b: Banco, e: Entita, l: number) => { e.livello = l; e.g!.stato.livello = l; e.g!.stato.espPerSalire = curvaDi(l).expPerSalire; e.g!.stato.esp = 0; b.m.s.giocatore.ricalcola(e); };
const svuota = (e: Entita) => e.g!.stato.borsa.fill(null);

describe('Cacce del Capitano', () => {
  it('novanta cacce, una per livello, e tutti i premi scritti nei dati si capiscono', () => {
    expect([...MISSIONI.values()].filter((q) => q.tipo === 'caccia').length).toBe(90);
    expect(leggiPremio('arma del Borgo +3', 5)).toEqual([{ posto: 'arma', serie: 5, piu: 3 }]); expect(leggiPremio('mano secondaria del Viandante +2', 4)).toEqual([{ posto: 'mano2', serie: 1, piu: 2 }]);
    expect(leggiPremio('scrigno del livello (arma o armatura a scelta, +3)', 25)).toEqual([{ posto: 'arma', serie: 20, piu: 3 }, { posto: 'armatura', serie: 20, piu: 3 }]); expect(() => leggiPremio('una cosa strana', 3)).toThrow();
  });
  for (const classe of ['guerriero', 'ninja', 'eclissario', 'sciamana'] as Classe[]) it(`${classe}: tutte e novanta dall'inizio alla fine, con esperienza, Aurei e il pezzo giusto`, () => {
    const b = banco({}, 3), e = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome: 'Prova', classe, corpo: 'm', regno: 'solenne' }))!;
    for (const c of DATI.cacce.cacce) {
      livella(b, e, c.livello); svuota(e); const id = 'caccia_' + c.livello, st = e.g!.stato; expect(missione(b, e, id, 'prendi').ok, id).toBe(true);
      const s = st.missioni!.find((x) => x.id === id)!; expect(s.pronta).toBe(false); expect(missione(b, e, id, 'consegna').motivo).toBe('missione.non_finita');
      for (const t of c.bersagli) uccidi(b, e, t.mostro, t.quanti); expect(s.passi.map((p) => p.fatti)).toEqual(c.bersagli.map((t) => t.quanti)); expect(s.pronta).toBe(true);
      livella(b, e, c.livello); svuota(e); const aurei = st.aurei, scelta = s.scelte ? { scelta: 'armatura' } : {}; if (s.scelte) expect(missione(b, e, id, 'consegna').motivo).toBe('missione.scelta');
      const r = missione(b, e, id, 'consegna', scelta), d = r.dati as { esperienza: number; aurei: number; oggetto?: { id: string; piu: number } }; expect(r.ok, id).toBe(true);
      expect(d.esperienza).toBe(Math.round(curvaDi(c.livello).expPerSalire * 0.15)); expect(st.esp).toBe(d.esperienza); expect(st.aurei - aurei).toBe(c.aurei); expect(st.cacciaFatta).toBe(c.livello); expect(st.missioni).toEqual([]);
      const pezzi = st.borsa.filter((o) => o); if (c.oggetto === 'Sigillo della Cripta') expect(pezzi.map((o) => [o!.id, o!.quanti])).toEqual([['sigillo_della_cripta', 1]]);
      else if (d.oggetto) { expect(pezzi.length).toBe(1); const v = voceCatalogo(pezzi[0]!.id); expect(v.classi).toContain(classe); expect(v.livello).toBeLessThanOrEqual(c.livello); expect(c.oggetto).toContain('+' + pezzi[0]!.piu); } else { expect(pezzi.length).toBe(0); expect(c.oggetto).toBe('pozioni e materiali'); }
    }
  }, 60000);
  it('in ordine, al livello giusto, una volta sola; la stessa chiave non paga due volte', () => {
    const b = banco(), e = b.giocatore(0, 0, 1), st = e.g!.stato;
    expect(missione(b, e, 'caccia_2', 'prendi').motivo).toBe('livello'); livella(b, e, 5); expect(missione(b, e, 'caccia_2', 'prendi').motivo).toBe('missione.ordine'); expect(missione(b, e, 'caccia_999', 'prendi').motivo).toBe('missione.sconosciuta'); expect(missione(b, e, 'caccia_1', 'consegna').motivo).toBe('missione.non_presa');
    uccidi(b, e, 'volpe_rossa', 3); missione(b, e, 'caccia_1', 'prendi'); expect(missione(b, e, 'caccia_1', 'prendi').motivo).toBe('missione.gia_presa'); expect(st.missioni![0]!.passi[0]!.fatti).toBe(0);   // quelle di prima non contano
    uccidi(b, e, 'lupo_grigio', 2); expect(st.missioni![0]!.passi[0]!.fatti).toBe(0); uccidi(b, e, 'volpe_rossa', 9); expect(st.missioni![0]!.passi[0]!.fatti).toBe(7);
    const aurei = st.aurei; expect(manda(b, e, { t: 'missione', id: 'caccia_1', azione: 'consegna' }, 'pago').ok).toBe(true); expect(manda(b, e, { t: 'missione', id: 'caccia_1', azione: 'consegna' }, 'pago').ok).toBe(true); expect(st.aurei - aurei).toBe(150);
    expect(missione(b, e, 'caccia_1', 'prendi').motivo).toBe('missione.gia_fatta'); expect(missione(b, e, 'caccia_2', 'prendi').ok).toBe(true); expect(missione(b, e, 'caccia_2', 'lascia').ok).toBe(true); expect(st.missioni).toEqual([]); expect(missione(b, e, 'caccia_2', 'prendi').ok).toBe(true);
  });
  it('lo scheletro che si rialza conta una volta, quando cade davvero', () => {
    const b = banco(), e = b.giocatore(0, 0, 12), st = e.g!.stato; st.cacciaFatta = 11; missione(b, e, 'caccia_12', 'prendi'); const x = b.m.s.mostri.crea('ossuto_errante', 1, 0), colpo = () => b.m.s.combattimento.infliggi(e, x, { coeff: 0, tipo: 'normale', fisso: 1e9 }), fatti = () => st.missioni![0]!.passi[0]!.fatti;
    colpo(); expect(fatti()).toBe(0); b.avanza(2.2); expect(x.morto).toBe(false); colpo(); expect(fatti()).toBe(1); b.avanza(3); expect(fatti()).toBe(1);
  });
  it('borsa piena: la missione resta pronta e non si perde niente', () => {
    const b = banco(), e = b.giocatore(0, 0, 2), st = e.g!.stato; st.cacciaFatta = 1; missione(b, e, 'caccia_2', 'prendi'); uccidi(b, e, 'volpe_famelica', 7); uccidi(b, e, 'volpe_rossa', 4);
    for (let i = 0; i < st.borsa.length; i++) st.borsa[i] = b.m.s.oggetti.crea('polvere_brace', { quanti: 200 }); const aurei = st.aurei, esp = st.esp;
    expect(missione(b, e, 'caccia_2', 'consegna').motivo).toBe('borsa_piena'); expect([st.aurei, st.esp, st.missioni![0]!.pronta]).toEqual([aurei, esp, true]); svuota(e); expect(missione(b, e, 'caccia_2', 'consegna').ok).toBe(true); expect(st.borsa.filter((o) => o).map((o) => [o!.id, o!.piu])).toEqual([['corazza_1', 2]]);
  });
  it('in gruppo l\'uccisione conta per tutti i vicini, non per chi è lontano né per gli estranei', () => {
    const b = banco(), l = ['A', 'B', 'C', 'D'].map((x, i) => b.giocatore(i, 0, 1, x)), [a, c, lontano, estraneo] = l as [Entita, Entita, Entita, Entita];
    for (const e of [c, lontano]) { b.sim.comando(a.id, { t: 'gruppo', azione: 'invita', chi: e.id }); b.sim.comando(e.id, { t: 'gruppo', azione: 'accetta', chi: a.id }); } for (const e of l) missione(b, e, 'caccia_1', 'prendi'); lontano.x = 400; b.avanza(0.1);
    uccidi(b, a, 'volpe_rossa', 2); expect(l.map((e) => e.g!.stato.missioni![0]!.passi[0]!.fatti)).toEqual([2, 2, 0, 0]); void estraneo;
  });
  it('esce e rientra: i passi restano; una missione che i dati non hanno più sparisce', () => {
    const b = banco(), e = b.giocatore(0, 0, 1); missione(b, e, 'caccia_1', 'prendi'); uccidi(b, e, 'volpe_rossa', 4); const s = JSON.parse(JSON.stringify(b.sim.esci(e.id)!)); s.stato.missioni.push({ id: 'vecchia', tipo: 'storia', livello: 1, passi: [], pronta: true });
    const sim = creaSimulazione({ mappa: mappaPiatta(), seme: 2 }), id = sim.entra({ t: 'entra', nome: 'Prova', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, s); expect(sim.mondo.giocatori.get(id)!.g!.stato.missioni!.map((x) => [x.id, x.passi[0]?.fatti])).toEqual([['caccia_1', 4]]);
  });
});

describe('il motore regge anche altri tipi (missioni finte, solo qui)', () => {
  afterEach(() => { for (const k of ['prova_fabbro', 'prova_dopo']) MISSIONI.delete(k); });
  it('una missione di storia con il Fabbro: fino a +3 riesce sempre, dopo e senza missione no; poi si apre la seguente', () => {
    MISSIONI.set('prova_fabbro', { id: 'prova_fabbro', tipo: 'storia', livello: 1, passi: [{ fai: 'potenzia', cosa: 'arma', quanti: 3, sicuroFino: 3 }], premio: { esperienza: 0, aurei: 0, pezzi: [] } });
    MISSIONI.set('prova_dopo', { id: 'prova_dopo', tipo: 'storia', livello: 1, dopo: 'prova_fabbro', passi: [{ fai: 'pietra', cosa: 'branco', quanti: 1 }], premio: { esperienza: 0, aurei: 0, pezzi: [] } });
    const falliti = (con: boolean) => { let f = 0; for (let seme = 1; seme <= 60; seme++) { const b = banco({ png: [{ id: 'fabbro', x: 0, z: 0, dir: 0 }] }, seme), e = b.giocatore(1, 0, 5), st = e.g!.stato; b.m.s.giocatore.aurei(e, 1e6); svuota(e); b.m.s.oggetti.dai(e, b.m.s.oggetti.crea('spada_1')); b.m.s.oggetti.dai(e, b.m.s.oggetti.crea('zanna_di_lupo', { quanti: 100 }));
      if (con) missione(b, e, 'prova_fabbro', 'prendi'); for (let k = 0; k < 3; k++) if (!(manda(b, e, { t: 'potenzia', casella: st.borsa.findIndex((o) => o?.id === 'spada_1'), aiuti: [] }).dati as { riuscito: boolean }).riuscito) f++;
      if (con) { expect(st.missioni![0]!.pronta).toBe(true); expect(missione(b, e, 'prova_dopo', 'prendi').motivo).toBe('missione.ordine'); expect(missione(b, e, 'prova_fabbro', 'consegna').ok).toBe(true); expect(missione(b, e, 'prova_fabbro', 'prendi').motivo).toBe('missione.gia_fatta'); expect(missione(b, e, 'prova_dopo', 'prendi').ok).toBe(true); } } return f; };
    expect(falliti(true)).toBe(0); expect(falliti(false)).toBeGreaterThan(0);
  });
  it('la bacheca del Borgo: tre al giorno, fino a nove insieme, in tutto il 5% del livello; con l\'elenco vuoto è spenta', () => {
    expect(DATI.regole.bacheca.incarichi).toEqual([]); const spenta = banco(); expect(spenta.giocatore(0, 0, 8).g!.stato.bacheca).toBeUndefined();
    const q = incaricoDi({ id: 'orsi', fai: 'uccidi', cosa: 'orso_bruno', quanti: 2, da: 5, a: 10 }); MISSIONI.set(q.id, q);
    try {
      const b = banco(), e = b.giocatore(0, 0, 8), st = e.g!.stato; livella(b, e, 8); let ora = 86400 * 20000 + 43200; b.m.adesso = () => ora; delete st.bacheca; b.avanza(10.1); expect(st.bacheca!.restano).toBe(3);
      for (let k = 0; k < 3; k++) { expect(missione(b, e, q.id, 'prendi').ok).toBe(true); expect(st.missioni![0]).toMatchObject({ tipo: 'bacheca', livello: 8 }); for (let j = 0; j < 2; j++) b.m.s.missioni!.fatto(e, 'uccidi', 'orso_bruno'); expect(missione(b, e, q.id, 'consegna').dati).toMatchObject({ esperienza: Math.round((curvaDi(8).expPerSalire * 0.05) / 3) }); }
      expect(missione(b, e, q.id, 'prendi').motivo).toBe('missione.domani'); ora += 86400; b.avanza(10.1); expect(st.bacheca!.restano).toBe(3); ora += 86400 * 9; b.avanza(10.1); expect(st.bacheca!.restano).toBe(9); livella(b, e, 11); expect(missione(b, e, q.id, 'prendi').motivo).toBe('missione.troppo_alto');
    } finally { MISSIONI.delete(q.id); }
  });
  it('una sola missione vera rende sicuro il Fabbro: quella in cui lui insegna, fino a +3', () => { expect([...MISSIONI.values()].filter((q) => q.passi.some((p) => p.sicuroFino)).map((q) => [q.id, q.passi[0]!.sicuroFino])).toEqual([['storia_1_2', 3]]); });
});

describe('il Saggio: tre libri qualsiasi per uno a scelta', () => {
  const banca = () => { const b = banco({ png: [{ id: 'saggio', x: 0, z: 0, dir: 0 }] }), e = b.giocatore(1, 0, 20); svuota(e); return { b, e, dai: (id: string, quanti = 1) => { b.m.s.oggetti.dai(e, b.m.s.oggetti.crea(id, { quanti })); return e.g!.stato.borsa.findIndex((o) => o?.id === id); }, libri: () => Object.fromEntries(e.g!.stato.borsa.flatMap((o) => (o ? [[o.id, o.quanti]] : []))) }; };
  it('dalla stessa pila o da pile diverse, di qualunque classe', () => {
    const { b, e, dai, libri } = banca(), a = dai('libro_passo_ombra', 4), c = dai('libro_ruota_tempesta', 1);
    expect(manda(b, e, { t: 'saggio', azione: 'libri', caselle: [a, a, c], abilita: 'freccia_perforante' })).toMatchObject({ ok: true, dati: { id: 'libro_freccia_perforante' } }); expect(libri()).toEqual({ libro_passo_ombra: 2, libro_freccia_perforante: 1 });
  });
  it('se qualcosa non va non cambia niente', () => {
    const { b, e, dai, libri } = banca(), a = dai('libro_passo_ombra', 2), c = dai('scheggia_mistica', 9), prima = libri(), t = (x: object) => manda(b, e, { t: 'saggio', azione: 'libri', abilita: 'freccia_perforante', caselle: [a, a, c], ...x }).motivo;
    expect(t({})).toBe('pochi'); expect(t({ caselle: [a, a] })).toBe('pochi'); expect(t({ caselle: [a, a, a] })).toBe('pochi'); expect(t({ caselle: [a, a, -1] })).toBe('pochi'); expect(t({ abilita: 'inventata' })).toBe('sconosciuta'); dai('libro_ruota_tempesta', 5); const d = e.g!.stato.borsa.findIndex((o) => o?.id === 'libro_ruota_tempesta'); e.g!.stato.borsa[d]!.bloccato = true; expect(t({ caselle: [a, a, d] })).toBe('bloccato'); e.x = 50; expect(t({ caselle: [d, d, d] })).toBe('lontano'); expect(libri()).toEqual({ ...prima, libro_ruota_tempesta: 5 });
  });
});
