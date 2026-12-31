// GLI INCARICHI NUOVI (docs/29, dal 140), sulla mappa vera: da spenti non c'è niente di diverso, da accesi ognuno si gioca dall'inizio alla fine, con i suoi modi di sbagliare.
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { accendiIncarichiNuovi, accendiStoria, COSE, curvaDi, INCARICHI, INCARICHI_NUOVI, incarichiDi, incarichiNuovi, missioneScritta, NUMERI_NUOVI, puntiDi, siPuoFare, testiMissione, voceDi, type MissioneStoria } from '@vaelora/shared';
import type { Classe } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import borgo from '../../../../dati/missioni-borgo.json' with { type: 'json' };
import en from '../../../../content/testi/en.json' with { type: 'json' };
import it from '../../../../content/testi/it.json' with { type: 'json' };
import type { Comando, Entita } from '../nucleo.ts';
import { type Banco, banco as bancoVero } from '../mondo/banco.ts';
import { mente } from '../mostri/index.ts';

const MAPPA = caricaMappa('valle_lumeria'), q = (id: string) => INCARICHI_NUOVI.find((x) => x.id === 'borgo_' + id)!;
beforeEach(() => { accendiStoria(); accendiIncarichiNuovi(); }); afterEach(() => accendiIncarichiNuovi());
/** la mappa vera senza branchi (restano le Sentinelle, che un incarico chiede) e senza Pietre: chi passa per caso è provato altrove, qui si guarda l'incarico */
const VUOTA = { branchi: MAPPA.branchi.filter((x) => x.mostro === 'sentinella_tumuli'), covi: [], comparse: [], pietre: [] };
const apri = (livello: number, classe: Classe = 'guerriero') => {
  const b = bancoVero({ ...MAPPA, ...VUOTA }, 5), e = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome: 'Prova', classe, corpo: 'm', regno: 'solenne' }))!; b.m.s.giocatore.esperienza(e, Array.from({ length: livello - 1 }, (_, i) => curvaDi(i + 1).expPerSalire).reduce((a, c) => a + c, 0)); expect(e.g!.stato.livello).toBe(livello); return { b, e };
};
let n = 0; const annunci = (b: Banco) => b.eventi.flatMap((x) => (x.ev.t === 'annuncio' ? [x.ev.chiave] : []));
const missione = (b: Banco, e: Entita, id: string, azione: string) => { const op = 'n' + n++; b.sim.comando(e.id, { t: 'missione', op, id, azione } as unknown as Comando); return b.eventi.map((x) => x.ev).find((x) => x.t === 'esito' && x.op === op) as unknown as { ok: boolean; motivo?: string; dati?: { esperienza: number; aurei: number } }; };
const va = (b: Banco, e: Entita, p: { x: number; z: number }, d = 0) => { e.x = p.x + d; e.z = p.z; e.vita = e.vitaMax; b.avanza(0.6); }, da = (b: Banco, e: Entita, chi: string) => va(b, e, MAPPA.png.find((p) => p.id === chi)!, 1);
const cosa = (b: Banco, id: string, e: Entita) => [...b.m.entita.values()].filter((x) => x.tipo === 'png' && x.nome === 'png.' + id && (!x.visibileA || x.visibileA.includes(e.id)));
const tocca = (b: Banco, e: Entita, x: Entita) => { va(b, e, x, 1); b.sim.comando(e.id, { t: 'interagisci', id: x.id } as Comando); b.avanza(0.6); };
const abbatti = (b: Banco, e: Entita, x: Entita) => b.m.s.combattimento.infliggi(e, x, { coeff: 0, tipo: 'normale', fisso: 1e9 });
const passo = (e: Entita, m: MissioneStoria, k: number) => e.g!.stato.missioni!.find((x) => x.id === m.id)!.passi[k]!;
const inizia = (id: string, classe?: Classe) => { const m = q(id), { b, e } = apri(m.livello, classe); da(b, e, m.da); expect(incarichiDi(e.g!.stato, MAPPA)).toContain(m); expect(missione(b, e, m.id, 'prendi'), id).toEqual(expect.objectContaining({ ok: true })); return { b, e, m }; };
function consegna(b: Banco, e: Entita, m: MissioneStoria) {
  const s = e.g!.stato; expect(s.missioni!.find((x) => x.id === m.id)!.pronta).toBe(true); expect(voceDi(s, m)).toMatchObject({ chi: m.a, che: 'a' }); da(b, e, m.a); const aurei = s.aurei, r = missione(b, e, m.id, 'consegna');
  expect(r).toMatchObject({ ok: true, dati: { esperienza: Math.round(curvaDi(m.livello).expPerSalire * m.premio.esperienza!), aurei: m.premio.aurei ?? 0 } }); expect(s.aurei - aurei).toBe(m.premio.aurei ?? 0); if (m.premio.titolo) expect(s.titoli).toContain(m.premio.titolo); for (const o of m.premio.oggetti ?? []) expect(s.borsa.some((x) => x?.id === o.id && x.quanti >= o.quanti)).toBe(true);
  expect(missione(b, e, m.id, 'prendi').motivo).toBe('missione.gia_fatta'); b.avanza(0.6); for (const x of b.m.entita.values()) if (x.tipo === 'png' && x.visibileA?.includes(e.id)) throw new Error('resta nel mondo: ' + x.nome);
}
const tutte = (b: Banco, e: Entita, m: MissioneStoria, k: number) => { const p = m.passi[k]!; for (const [i, punto] of puntiDi(MAPPA, p).entries()) { va(b, e, punto, 1.5); const v = cosa(b, p.cosa, e).filter((x) => Math.hypot(x.x - punto.x, x.z - punto.z) < 0.5); expect(v, `${p.cosa} ${i}`).toHaveLength(1); tocca(b, e, v[0]!); expect(passo(e, m, k).fatti).toBe(i + 1); } };
/** aspetta nel punto; chi arriva lo si abbatte */
function aspetta(b: Banco, e: Entita, m: MissioneStoria, k: number) { const p = m.passi[k]!; va(b, e, puntiDi(MAPPA, p)[0]!); let abbattuti = 0; for (let i = 0; i < p.quanti * 4 && passo(e, m, k).fatti < p.quanti; i++) { b.avanza(0.5); e.vita = e.vitaMax; for (const x of b.mostri()) if (!x.morto && mente(x).evocato) { abbatti(b, e, x); abbattuti++; } } expect(passo(e, m, k).fatti).toBe(p.quanti); return abbattuti; }

describe('spenti', () => {
  test('nei dati sono accesi (Daniele, 30/12); da spenti non ne resta traccia', () => {
    expect(borgo.nuovi.accesi).toBe(true); accendiIncarichiNuovi(false); expect(incarichiNuovi()).toBe(false); expect(INCARICHI.map((x) => x.id)).toEqual(borgo.incarichi.map((x) => 'borgo_' + x.id));
    for (const m of INCARICHI_NUOVI) { expect(missioneScritta(m.id)).toBeUndefined(); const { b, e } = apri(m.livello); da(b, e, m.da); expect(incarichiDi(e.g!.stato, MAPPA).some((x) => INCARICHI_NUOVI.includes(x))).toBe(false); expect(missione(b, e, m.id, 'prendi').motivo).toBe('missione.sconosciuta'); }
  });
  test('chi ne aveva uno in corso, quando si spengono non resta con niente in mano', () => {
    const { b, e, m } = inizia('impronte'), salvato = structuredClone(b.sim.salva(e.id)!); accendiIncarichiNuovi(false); const c = bancoVero({ ...MAPPA, ...VUOTA }, 5), id = c.sim.entra({ t: 'entra', nome: 'Prova', classe: 'guerriero', corpo: 'm', regno: 'solenne' }, salvato); expect(c.m.giocatori.get(id)!.g!.stato.missioni!.some((x) => x.id === m.id)).toBe(false);
  });
});

describe('scritti bene', () => {
  test('uno per ognuno dei livelli 8, 9, 10, 21, 23 e 26, tutti possibili nella mappa vera, con luoghi raggiungibili e fuori dalla piazza', () => {
    expect(INCARICHI_NUOVI.map((m) => m.livello)).toEqual([8, 9, 10, 21, 23, 26]); for (const m of INCARICHI_NUOVI) { expect(siPuoFare(m, MAPPA), m.id).toBe(true); for (const p of m.passi) for (const l of puntiDi(MAPPA, p)) expect(MAPPA.sicure!.some((z) => Math.hypot(l.x - z.x, l.z - z.z) < z.raggio), p.luogo).toBe(false); }
  });
  test('ogni parola c’è in tutte e due le lingue', () => {
    const cerca = (o: unknown, k: string) => k.split('.').reduce<any>((v, x) => v?.[x], o); for (const L of [it, en]) for (const m of INCARICHI_NUOVI) {
      const qui = testiMissione(m.id), servono = ['titolo', 'si', 'grazie', 'intanto', 'inizio.1', 'fine.1'].map((k) => `${qui}.${k}`); servono.push(`storia.parla.${m.da}`, `storia.torna.${m.a}`); if (m.premio.titolo) servono.push('titolo.' + m.premio.titolo); let trova = 0;
      for (const p of m.passi) {
        if (p.fai === 'parla') servono.push(`${qui}.mezzo.1`, `${qui}.mezzo_si`, 'storia.parla.' + p.cosa); if (p.fai === 'trofeo') servono.push('storia.trofeo.' + p.cosa); if (p.fai === 'scorta') servono.push('storia.scorta.' + p.cosa, 'png.' + p.cosa, ...NUMERI_NUOVI.messaggero.voci.map((_, i) => `${qui}.strada.${i + 1}`), ...['parte', 'agguato', 'perso'].map((k) => `missione.${p.cosa}_${k}`));
        if (p.fai === 'attendi') { servono.push('storia.attendi.' + p.cosa, `${qui}.${p.fermo ? 'ascolta' : 'veglia'}`, `${qui}.trova.${++trova}`); if (p.agguato) servono.push(...NUMERI_NUOVI.veglia.ondate.map((_, i) => `${qui}.ondata.${i + 1}`)); }
        if (['raccogli', 'segui', 'posa'].includes(p.fai)) { servono.push('storia.raccogli.' + p.cosa, 'azione.' + p.cosa, 'png.' + p.cosa); expect(COSE[p.cosa], p.cosa).toBeTruthy(); if (COSE[p.cosa]!.poi) servono.push('png.' + COSE[p.cosa]!.poi); for (let i = 0; i < p.quanti; i++) servono.push(`${qui}.trova.${++trova}`); if (p.entro) servono.push(`${qui}.spente`); }
      }
      for (const k of servono) expect(typeof cerca(L, k), k).toBe('string'); expect(cerca(L, `${qui}.trova.${trova + 1}`)).toBeUndefined();
    }
  });
});

describe('8, Le impronte sbagliate', () => {
  test('tre impronte una dopo l’altra, si aspetta senza muoversi, si raccoglie il foglio', () => {
    const { b, e, m } = inizia('impronte'), [p0, p1] = puntiDi(MAPPA, m.passi[0]!); va(b, e, p1!, 1); expect(cosa(b, 'traccia_cinghiale', e).map((x) => [x.x, x.z])).toEqual([[p0!.x, p0!.z]]); tutte(b, e, m, 0); expect(cosa(b, 'biglietto_misure', e)).toHaveLength(0);
    const siepe = puntiDi(MAPPA, m.passi[1]!)[0]!; va(b, e, siepe); b.avanza(6); expect(passo(e, m, 1).fatti).toBeGreaterThan(3); e.x += 1.5; b.avanza(0.55); expect(passo(e, m, 1).fatti).toBe(0); expect(annunci(b)).toContain('missione.attesa_mossa'); b.avanza(6); va(b, e, siepe, 9); expect(passo(e, m, 1).fatti).toBe(0); expect(annunci(b)).toContain('missione.attesa_persa');
    expect(aspetta(b, e, m, 1)).toBe(0); tutte(b, e, m, 2); consegna(b, e, m);
  });
});
describe('9, Quattro mantelli', () => {
  test('gli spaventapasseri restano vestiti, i lupi arrivano in due ondate e non lasciano niente', () => {
    const { b, e, m } = inizia('spaventapasseri'); tutte(b, e, m, 0); expect(cosa(b, 'manichino_vestito', e)).toHaveLength(3); expect(cosa(b, 'manichino_orto', e)).toHaveLength(0); const esp = e.g!.stato.esp, liv = e.g!.stato.livello; expect(aspetta(b, e, m, 1)).toBe(NUMERI_NUOVI.veglia.nemici * 2); expect([e.g!.stato.livello, e.g!.stato.esp]).toEqual([liv, esp]); expect([...b.m.entita.values()].some((x) => x.tipo === 'bottino')).toBe(false); consegna(b, e, m);
  });
  test('non finisce con un lupo ancora in piedi; chi se ne va o cade ricomincia', () => {
    const { b, e, m } = inizia('spaventapasseri'), p = m.passi[1]!, posto = puntiDi(MAPPA, p)[0]!, vivi = () => b.mostri().filter((x) => !x.morto && mente(x).evocato); tutte(b, e, m, 0); va(b, e, posto); for (let i = 0; i < p.quanti * 2 + 20; i++) { b.avanza(0.5); e.vita = e.vitaMax; e.x = posto.x; e.z = posto.z; } expect(vivi().length).toBeGreaterThanOrEqual(3); expect(passo(e, m, 1).fatti).toBe(p.quanti - 1);
    e.x = posto.x + 30; b.avanza(3); expect(passo(e, m, 1).fatti).toBe(p.quanti - 1); b.avanza(4); expect(passo(e, m, 1).fatti).toBe(0); expect(vivi()).toHaveLength(0); expect(annunci(b)).toContain('missione.veglia_persa');
    va(b, e, posto); b.avanza(8); const lupo = vivi()[0]!; b.m.s.combattimento.infliggi(lupo, e, { coeff: 0, tipo: 'normale', fisso: 1e9 }); b.avanza(1); expect(e.morto).toBeTruthy(); expect(passo(e, m, 1).fatti).toBe(0); expect(vivi()).toHaveLength(0);
  });
});
describe('10, La nota nell’incudine', () => {
  test('tre ascolti in tre posti, poi il Minatore; un colpo fa ricominciare', () => {
    const { b, e, m } = inizia('nota'); va(b, e, puntiDi(MAPPA, m.passi[0]!)[0]!); b.avanza(4); const v = b.m.s.mostri.crea('lupo_grigio', e.x + 1, e.z, { livello: 1 }); b.m.s.combattimento.infliggi(v, e, { coeff: 0, tipo: 'normale', fisso: 1 }); b.m.togli(v.id, 'uscito'); b.avanza(0.6); expect(passo(e, m, 0).fatti).toBe(0); expect(annunci(b)).toContain('missione.attesa_colpito');
    for (const k of [0, 1, 2]) aspetta(b, e, m, k); expect(voceDi(e.g!.stato, m)).toMatchObject({ chi: 'minatore', che: 'parla' }); expect(missione(b, e, m.id, 'parla').motivo).toBe('lontano'); da(b, e, 'minatore'); expect(missione(b, e, m.id, 'parla').ok).toBe(true); consegna(b, e, m);
  });
});
describe('21, La lanterna fredda', () => {
  test('tre lanterne in tempo, il cerchio si difende', () => { const { b, e, m } = inizia('lanterna', 'sciamana'); tutte(b, e, m, 0); expect(cosa(b, 'indizio_lanterna', e)).toHaveLength(3); expect(annunci(b)).toContain('missione.tempo'); expect(aspetta(b, e, m, 1)).toBe(NUMERI_NUOVI.veglia.nemici * 2); consegna(b, e, m); });
  test('chi ci mette troppo ricomincia da capo, e le lanterne spariscono', () => {
    const { b, e, m } = inizia('lanterna'), p = m.passi[0]!, posti = puntiDi(MAPPA, p); va(b, e, posti[0]!, 1); tocca(b, e, cosa(b, p.cosa, e).find((x) => Math.hypot(x.x - posti[0]!.x, x.z - posti[0]!.z) < 1)!); expect(passo(e, m, 0).fatti).toBe(1); b.avanza(p.entro! - 10); expect(annunci(b)).toContain('missione.tempo_poco'); expect(passo(e, m, 0).fatti).toBe(1); b.avanza(12); expect(passo(e, m, 0).fatti).toBe(0); expect(annunci(b)).toContain('incarico.lanterna.spente'); expect(cosa(b, 'indizio_lanterna', e)).toHaveLength(0); expect(cosa(b, p.cosa, e)).toHaveLength(3);
  });
  test('la lanterna fredda: chi la lascia a metà e la riprende ha di nuovo tutto il tempo', () => {
    const { b, e, m } = inizia('lanterna'), p = m.passi[0]!, posti = puntiDi(MAPPA, p);
    va(b, e, posti[0]!, 1); tocca(b, e, cosa(b, p.cosa, e).find((x) => Math.hypot(x.x - posti[0]!.x, x.z - posti[0]!.z) < 1)!); b.avanza(p.entro! - 5); expect(missione(b, e, m.id, 'lascia').ok).toBe(true); expect(missione(b, e, m.id, 'prendi').motivo).toBe('lontano');
    da(b, e, m.da); expect(missione(b, e, m.id, 'prendi').ok).toBe(true); /* e subito, prima di qualunque giro di guardia, la prima lanterna: il caso peggiore */ passo(e, m, 0).fatti = 1; b.eventi.length = 0; b.avanza(p.entro! - 5); expect(passo(e, m, 0).fatti).toBe(1); expect(annunci(b)).not.toContain('incarico.lanterna.spente'); b.avanza(8); expect(passo(e, m, 0).fatti).toBe(0);
  });
});
describe('23, Un conto da chiudere', () => {
  test('le borse dalle Sentinelle, il registro, la paga sulle lastre', () => { const { b, e, m } = inizia('conto', 'ninja'); for (let i = 0; i < 60 && passo(e, m, 0).fatti < 5; i++) { va(b, e, { x: 470, z: -372 }); const x = b.m.s.mostri.crea('sentinella_tumuli', e.x + 1, e.z); mente(x).rialzato = true; abbatti(b, e, x); } expect(passo(e, m, 0).fatti).toBe(5); tutte(b, e, m, 1); tutte(b, e, m, 2); expect(cosa(b, 'biglietto_paga', e)).toHaveLength(3); expect(MAPPA.branchi.some((x) => x.mostro === 'sentinella_tumuli')).toBe(true); for (const x of b.m.entita.values()) if (x.b) b.m.togli(x.id, 'uscito'); e.g!.stato.borsa.fill(null); consegna(b, e, m); });
});
describe('26, Cenere sulla strada', () => {
  test('il messaggero parla, viene assalito due volte, arriva; poi il Capitano', () => {
    const { b, e, m } = inizia('cenere', 'eclissario'), p = m.passi[0]!; va(b, e, puntiDi(MAPPA, p)[0]!); const c = () => cosa(b, 'messaggero', e)[0]; expect(c()?.modello).toBe('soldato_borgo'); let abbattuti = 0; for (let i = 0; i < 3000 && passo(e, m, 0).fatti < 1; i++) { const x = c(); if (!x) break; e.x = x.x + 2; e.z = x.z; e.vita = e.vitaMax; b.avanza(0.1); for (const k of b.mostri()) if (!k.morto && mente(k).evocato) { abbatti(b, e, k); abbattuti++; } }
    expect(passo(e, m, 0).fatti).toBe(1); expect(abbattuti).toBe(NUMERI_NUOVI.messaggero.nemici * 2); for (const k of ['incarico.cenere.strada.1', 'incarico.cenere.strada.2', 'incarico.cenere.strada.3', 'missione.messaggero_parte', 'missione.messaggero_agguato']) expect(annunci(b)).toContain(k); expect(annunci(b)).not.toContain('missione.agguato'); b.avanza(7); expect(c()).toBeUndefined(); da(b, e, 'capitano'); expect(missione(b, e, m.id, 'parla').ok).toBe(true); consegna(b, e, m);
  });
  test('lasciato solo, torna al riparo', () => { const { b, e, m } = inizia('cenere'); va(b, e, puntiDi(MAPPA, m.passi[0]!)[0]!); b.avanza(3); da(b, e, 'fabbro'); b.avanza(32); expect(annunci(b)).toContain('missione.messaggero_perso'); expect(passo(e, m, 0).fatti).toBe(0); });
});
