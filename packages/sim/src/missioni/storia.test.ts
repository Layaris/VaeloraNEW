// La storia, Atto 1 (docs/10.2): dall'inizio alla fine con tutte le persone, e senza quelle che la mappa non ha ancora.
import { beforeEach, expect, test } from 'vitest';
import { accendiStoria, DATI, STORIA as TUTTA, storiaAccesa, storiaDi, vociStoria, fabbroInsegna, curvaDi, INCARICHI, MOSTRI } from '@vaelora/shared';
import type { Classe } from '@vaelora/protocol';
import type { Comando, Entita } from '../nucleo.ts';
import { type Banco, banco } from '../mondo/banco.ts';
import { mente } from '../mostri/index.ts';
import { fantoccio } from '../combattimento/banco.ts';
import DATI_STORIA from '../../../../dati/missioni-storia.json' with { type: 'json' };
import testi from '../../../../content/testi/it.json' with { type: 'json' };

beforeEach(() => accendiStoria());
/** qui si prova l'Atto 1; il resto è in tutte.test.ts */ const STORIA = TUTTA.filter((q) => q.atto === 1);
/** il Lupo Alfa vive in fondo alla mappa */ const TANA = [{ mostro: 'lupo_alfa', x: -450, z: -450, raggio: 4, quanti: 1 }];
const POSTI: Record<string, [number, number]> = { capitano: [0, 0], fabbro: [40, 0], maestro_vie: [80, 0], saggio: [120, 0], stalliere: [160, 0] }, PNG = Object.entries(POSTI).map(([id, [x, z]]) => ({ id, x, z, dir: 0 })); let n = 0;
const manda = (b: Banco, e: Entita, c: object) => { const op = 's' + ++n; b.sim.comando(e.id, { op, ...c } as Comando); return b.tipo('esito').filter((x) => x.op === op).at(-1) as { ok: boolean; motivo?: string; dati?: any }; };
const missione = (b: Banco, e: Entita, id: string, azione: string) => manda(b, e, { t: 'missione', id, azione });
const livella = (b: Banco, e: Entita, l: number) => { e.livello = l; e.g!.stato.livello = l; e.g!.stato.espPerSalire = curvaDi(l).expPerSalire; b.m.s.giocatore.ricalcola(e); };
const uccidi = (b: Banco, e: Entita, dato: string, quanti = 1) => { for (let k = 0; k < quanti; k++) { const x = b.m.s.mostri.crea(dato, e.x + 1, e.z); mente(x).rialzato = true; b.m.s.combattimento.infliggi(e, x, { coeff: 0, tipo: 'normale', fisso: 1e9 }); } };
const VIA: Record<string, string> = Object.fromEntries(DATI.classi.classi.map((c) => [c.id, c.dottrine[0]!.id]));

/** gioca un passaggio come farebbe una persona: va da chi serve (se c'è), ascolta, fa i passi, torna */
function gioca(b: Banco, e: Entita, conPersone: boolean): string[] {
  const st = e.g!.stato, q = storiaDi(st)!, m = () => st.missioni!.find((x) => x.id === q.id)!, va = (chi: string) => { if (conPersone) [e.x, e.z] = POSTI[chi]!; else e.x = e.z = 300; }, fatto: string[] = [];
  livella(b, e, Math.max(st.livello, q.livello)); st.esp = 0; expect(vociStoria(st)).toMatchObject({ chi: q.da, che: 'da' });
  if (conPersone) { e.x = 500; expect(missione(b, e, q.id, 'prendi').motivo).toBe('lontano'); } va(q.da); expect(missione(b, e, q.id, 'prendi').ok, q.id).toBe(true); expect(missione(b, e, q.id, 'consegna').motivo).toBe('missione.non_finita');
  q.passi.forEach((p, k) => {
    fatto.push(p.fai); expect(m().passi[k]!.fatti, q.id + ' ' + p.fai).toBeLessThan(p.quanti);
    if (p.fai === 'caccia') { expect(missione(b, e, 'caccia_' + p.cosa, 'prendi').ok).toBe(true); for (const t of DATI.cacce.cacce[+p.cosa - 1]!.bersagli) uccidi(b, e, t.mostro, t.quanti); expect(missione(b, e, 'caccia_' + p.cosa, 'consegna').ok).toBe(true); }
    else if (p.fai === 'indossa') { b.sim.comando(e.id, { t: 'togli', posto: 'stivali' } as Comando); manda(b, e, { t: 'indossa', casella: st.borsa.findIndex((o) => o?.id === 'stivali_1') }); }
    else if (p.fai === 'grado') { va('fabbro'); b.m.s.giocatore.aurei(e, 1e5); b.m.s.oggetti.dai(e, b.m.s.oggetti.crea('zanna_di_lupo', { quanti: 50 })); b.sim.comando(e.id, { t: 'togli', posto: 'arma' } as Comando); for (let g = 1; g <= 3; g++) { expect(fabbroInsegna(st, 'arma', g)).toBe(true); expect(fabbroInsegna(st, 'elmo', g)).toBe(false); expect(manda(b, e, { t: 'potenzia', casella: st.borsa.findIndex((o) => o?.uid.length && /_1$/.test(o.id) && o.id !== 'stivali_1'), aiuti: [] }).dati).toMatchObject({ riuscito: true, gradoDopo: g }); expect(m().passi[k]!.fatti).toBe(g); } expect(fabbroInsegna(st, 'arma', 3)).toBe(false); }
    else if (p.fai === 'via') { va('maestro_vie'); b.avanza(12); b.sim.comando(e.id, { t: 'via', id: VIA[st.classe]! }); }
    else if (p.fai === 'parla') { expect(vociStoria(st)).toMatchObject({ chi: p.cosa, che: 'parla' }); if (conPersone) expect(missione(b, e, q.id, 'parla').motivo).toBe('lontano'); va(p.cosa); expect(missione(b, e, q.id, 'parla').ok).toBe(true); expect(missione(b, e, q.id, 'parla').motivo).toBe('missione.gia_fatta'); }
    else if (p.fai === 'pietra') b.m.annuncia('abbattuto', { chi: e, cosa: { tipo: 'pietra', livello: 5, p: { dato: 'branco' } } as unknown as Entita });
    else if (p.fai === 'prestito') { va('stalliere'); expect(manda(b, e, { t: 'stalliere', fai: 'prestito' }).ok).toBe(true); }
    else if (p.fai === 'sella') { b.sim.comando(e.id, { t: 'sella' }); b.avanza(0.8); }
    else if (p.fai === 'uccidi') { expect(MOSTRI.has(p.cosa)).toBe(true); b.m.annuncia('abbattuto', { chi: e, cosa: fantoccio(b as never, 9, 9, { dato: p.cosa }) }); }
    else throw new Error('passo che la prova non sa fare: ' + p.fai);
    expect(m().passi[k]!.fatti, q.id + ' ' + p.fai).toBe(p.quanti);
  });
  expect(m().pronta).toBe(true); expect(vociStoria(st)).toMatchObject({ chi: q.a, che: 'a' }); if (conPersone) { e.x = 500; expect(missione(b, e, q.id, 'consegna').motivo).toBe('lontano'); }
  const punti = st.puntiAbilita, esp = st.esp; va(q.a); const r = missione(b, e, q.id, 'consegna'); const paga = Math.round(curvaDi(q.livello).expPerSalire * (q.numero === 6 ? 0.2 : 0.1)); expect(r).toMatchObject({ ok: true, dati: { esperienza: paga, aurei: 0 } }); expect(st.esp).toBe(esp + paga); expect(st.puntiAbilita - punti).toBe(q.premio.puntiAbilita ?? 0); expect(st.storia).toBe(q.numero); expect(missione(b, e, q.id, 'prendi').motivo).toBe('missione.gia_fatta');
  return fatto;
}

for (const classe of ['guerriero', 'ninja', 'eclissario', 'sciamana'] as Classe[]) for (const persone of [true, false]) test(`Atto 1 dall'inizio alla fine: ${classe}, ${persone ? 'con tutte le persone nel Borgo' : 'quando la mappa non le ha ancora'}`, () => {
  const b = banco({ png: persone ? PNG : PNG.filter((p) => p.id === 'fabbro'), branchi: TANA }, 5), e = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome: 'Prova', classe, corpo: 'm', regno: 'solenne' }))!;
  const fatti: string[] = []; for (const q of STORIA) { expect(storiaDi(e.g!.stato)!.id).toBe(q.id); fatti.push(...gioca(b, e, persone || q.da === 'fabbro')); }
  expect(fatti).toEqual(['caccia', 'indossa', 'grado', 'via', 'parla', 'pietra', 'prestito', 'sella', 'uccidi']); expect(storiaDi(e.g!.stato)!.id).toBe('storia_2_1'); expect(storiaDi(e.g!.stato, b.m.mappa)).toBeUndefined(); expect(e.g!.stato.storia).toBe(6); expect(missione(b, e, 'storia_2_1', 'prendi').motivo).toBe('missione.sconosciuta'); // i predoni qui non ci sono ancora: l'atto 2 aspetta
});
test('in ordine e al livello giusto; chi ha già fatto un passo non lo rifà', () => {
  const b = banco({ branchi: TANA }), e = b.giocatore(0, 0, 1), st = e.g!.stato; expect(missione(b, e, 'storia_1_2', 'prendi').motivo).toBe('missione.ordine'); st.storia = 2; expect(missione(b, e, 'storia_1_3', 'prendi').motivo).toBe('livello');
  livella(b, e, 12); b.sim.comando(e.id, { t: 'via', id: VIA.guerriero! }); expect(missione(b, e, 'storia_1_3', 'prendi').ok).toBe(true); expect(st.missioni![0]!.pronta).toBe(true); expect(missione(b, e, 'storia_1_3', 'consegna').ok).toBe(true);
  st.storia = 0; st.cacciaFatta = 7; missione(b, e, 'storia_1_1', 'prendi'); expect(st.missioni!.map((x) => x.passi.map((p) => p.fatti))).toEqual([[1, 0]]);
});
test('senza Stalliere il prestito arriva solo a chi è alla prova di equitazione', () => {
  const b = banco(), e = b.giocatore(0, 0, 10), st = e.g!.stato, presta = () => manda(b, e, { t: 'stalliere', fai: 'prestito' }); expect(presta().motivo).toBe('lontano'); st.storia = 4; missione(b, e, 'storia_1_5', 'prendi'); expect(manda(b, e, { t: 'stalliere', fai: 'prova' }).motivo).toBe('lontano'); expect(presta().ok).toBe(true); expect(st.cavalcatura!.prestito).toBeGreaterThan(0);
});
test('il Fabbro che insegna: il grado conta quello raggiunto, e un\'arma già a +3 si porta a +4', () => {
  const b = banco({ png: PNG }), e = b.giocatore(40, 0, 6), st = e.g!.stato; st.storia = 1; missione(b, e, 'storia_1_2', 'prendi'); b.m.s.missioni!.fatto(e, 'grado', 'elmo', 5); expect(st.missioni![0]!.passi[0]!.fatti).toBe(0); b.m.s.missioni!.fatto(e, 'grado', 'arma', 2); b.m.s.missioni!.fatto(e, 'grado', 'arma', 1); expect(st.missioni![0]!.passi[0]!.fatti).toBe(2); b.m.s.missioni!.fatto(e, 'grado', 'arma', 4); expect(st.missioni![0]).toMatchObject({ pronta: true, passi: [{ fatti: 3 }] });
});
test('i passaggi giocabili sono quelli scritti nei documenti, uno per riga, e ognuno ha i suoi testi: 2-4 battute per volta', async () => {
  const atto = (await import('../../../../dati/missioni-storia.json', { with: { type: 'json' } })).default.atti[0]!; expect(STORIA.filter((q) => q.atto === 1).length).toBe(atto.passaggi.length); expect(TUTTA.length).toBe(12); expect(INCARICHI.length).toBe(22);
  const T = testi as unknown as Record<string, Record<string, any>>; for (const q of [...TUTTA, ...INCARICHI]) { const x = q.numero ? T.storia![q.id.slice(7)] : T.incarico![q.id.slice(6)]; expect(x, q.id).toBeTruthy(); for (const quale of ['inizio', ...(q.passi.some((p) => p.fai === 'parla' || p.fai === 'cura') ? ['mezzo'] : []), 'fine']) { const r = Object.values(x[quale]) as string[]; expect(r.length, q.id + quale).toBeGreaterThanOrEqual(2); expect(r.length).toBeLessThanOrEqual(4); for (const s of r) expect(s.length, s).toBeLessThanOrEqual(95); } expect(x.titolo && x.si && x.grazie && x.intanto).toBeTruthy(); }
});
test('spenta, nessuno la vede: niente missione, niente voci, niente aiuto del Fabbro. Oggi i primi due atti sono approvati', () => {
  accendiStoria(false); expect(storiaAccesa()).toBe(false); expect((DATI_STORIA.atti as { approvato?: boolean }[]).map((a) => !!a.approvato)).toEqual([true, true, false, false, false, false, false, false]);
  const b = banco({ png: PNG }), e = b.giocatore(0, 0, 6), st = e.g!.stato; e.x = e.z = 0; expect(storiaDi(st)).toBeUndefined(); expect(vociStoria(st)).toBeUndefined();
  for (const q of STORIA) for (const a of ['prendi', 'parla', 'consegna']) expect(missione(b, e, q.id, a)).toMatchObject({ ok: false, motivo: 'missione.sconosciuta' });
  expect(st.missioni ?? []).toEqual([]); expect(fabbroInsegna({ missioni: [{ id: 'storia_1_2', passi: [{ cosa: 'arma', fatti: 0, quanti: 3 }] }] } as never, 'arma', 1)).toBe(false);
});
