// LA SALA D'ALLENAMENTO (docs/29, riga 25), sulla mappa vera: da spenta non c'è; da accesa si provano le Vie, si legge il danno, e non resta niente né addosso né nel salvataggio.
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { accendiAllenamento, ALLENAMENTO, cortileDi, creaMisura, curvaDi, DATI, daMigliorare, LIVELLO_ALLENAMENTO } from '@vaelora/shared';
import type { Classe, Evento } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import dati from '../../../../dati/allenamento.json' with { type: 'json' };
import type { Comando, Entita } from '../nucleo.ts';
import { type Banco, banco } from '../mondo/banco.ts';

const MAPPA = caricaMappa('valle_lumeria'), MAESTRO = MAPPA.png.find((p) => p.id === 'maestro_vie')!, VUOTA = { branchi: [], covi: [], comparse: [], pietre: [] };
beforeEach(() => accendiAllenamento()); afterEach(() => accendiAllenamento());
const nasce = (b: Banco, livello: number, classe: Classe = 'guerriero', nome = 'Prova') => { const e = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome, classe, corpo: 'm', regno: 'solenne' }))!; b.m.s.giocatore.esperienza(e, Array.from({ length: livello - 1 }, (_, i) => curvaDi(i + 1).expPerSalire).reduce((a, c) => a + c, 0)); e.x = MAESTRO.x + 1; e.z = MAESTRO.z; b.avanza(0.6); return e; };
const apri = (livello = 12, classe: Classe = 'guerriero') => { const b = banco({ ...MAPPA, ...VUOTA }, 5); return { b, e: nasce(b, livello, classe) }; };
let n = 0; const chiede = (b: Banco, e: Entita, azione: 'entra' | 'esci', via?: string) => { const op = 'al' + n++; b.sim.comando(e.id, { t: 'allenamento', op, azione, ...(via && { via }) } as Comando); return b.eventi.map((x) => x.ev).find((x) => x.t === 'esito' && x.op === op) as unknown as { ok: boolean; motivo?: string }; };
type Allenamento = Extract<Evento, { t: 'allenamento' }>; const detto = (b: Banco) => (b.tipo('allenamento') as unknown as Allenamento[]).at(-1)!;
const miei = (b: Banco, e: Entita) => b.mostri().filter((x) => x.finto === e.id), dentro = (b: Banco, e: Entita) => { const c = cortileDi(MAPPA)!.centro; e.x = c.x; e.z = c.z; b.avanza(0.2); };
/** tutto quello che potrebbe restare addosso */ const foto = (e: Entita) => JSON.parse(JSON.stringify({ ...e.g!.stato, vita: 0, mana: 0, x: 0, z: 0 }, (k, v) => (k === 'prontaA' ? 0 : v)));
const viaDi = (classe: string, i: number) => DATI.classi.classi.find((c) => c.id === classe)!.dottrine[i]!;
/** colpisce il manichino con tutto quello che ha in barra, per un po' */
function lavora(b: Banco, e: Entita, secondi: number) {
  let k = 100; const x = miei(b, e)[1]!; e.x = x.x - 1.6; e.z = x.z; const dir = Math.atan2(x.x - e.x, x.z - e.z);
  for (let t = 0; t < secondi; t += 0.25) { e.g!.stato.mana = e.g!.stato.manaMax; for (const id of e.g!.stato.barra) if (id) b.sim.comando(e.id, { t: 'abilita', n: k++, id, dir, bersaglio: x.id }); b.sim.comando(e.id, { t: 'attacca', n: k++, dir, bersaglio: x.id }); b.avanza(0.25); if (e.g && Math.hypot(e.x - x.x, e.z - x.z) > 2.2) { e.x = x.x - 1.6; e.z = x.z; } }
}

describe('spenta', () => {
  test('nei dati è accesa (Daniele, 30/12); da spenta il server rifiuta e non nasce niente', () => { expect(dati.accesa).toBe(true); accendiAllenamento(false); const { b, e } = apri(), prima = foto(e), quanti = b.m.entita.size; expect(cortileDi(MAPPA)).toBeUndefined(); expect(chiede(b, e, 'entra')).toMatchObject({ ok: false, motivo: 'allenamento.chiusa' }); b.avanza(1); expect(b.m.entita.size).toBe(quanti); expect(foto(e)).toEqual(prima); });
});
describe('entrare', () => {
  test('dal Maestro, dal livello della Via, in piedi', () => {
    const { b, e } = apri(LIVELLO_ALLENAMENTO); e.x += 40; b.avanza(0.1); expect(chiede(b, e, 'entra').motivo).toBe('lontano'); e.x -= 40; b.avanza(0.1); expect(chiede(b, e, 'entra', 'via_inventata').motivo).toBe('non_tua'); expect(chiede(b, e, 'entra', viaDi('sciamana', 0).id).motivo).toBe('non_tua'); expect(chiede(b, e, 'esci').motivo).toBe('allenamento.non_dentro'); expect(chiede(b, e, 'entra').ok).toBe(true); expect(miei(b, e)).toHaveLength(4);
    const g = nasce(b, LIVELLO_ALLENAMENTO - 1, 'guerriero', 'Piccolo'); expect(chiede(b, g, 'entra').motivo).toBe('livello');
  });
  test('il tempo parte nel cortile; chi non ci va perde la prova', () => {
    const { b, e } = apri(), via = viaDi('guerriero', 0).id; chiede(b, e, 'entra', via); expect(detto(b)).toMatchObject({ attivo: true, arrivato: false, via }); b.avanza(20); e.x = 11.5; e.z = -27.5; b.avanza(0.2); expect(detto(b), 'sfiorare il cortile non basta').toMatchObject({ arrivato: false }); e.x = MAESTRO.x; b.avanza(6); expect(detto(b).attivo).toBe(true); dentro(b, e); const d = detto(b); expect(d).toMatchObject({ attivo: true, arrivato: true }); if (d.attivo) expect(d.finoA - b.m.ora).toBeGreaterThan(ALLENAMENTO.secondi - 1);
    b.avanza(ALLENAMENTO.secondi - 2); expect(miei(b, e)).toHaveLength(4); b.avanza(3); expect(detto(b)).toEqual({ t: 'allenamento', attivo: false, perche: 'tempo' }); expect(miei(b, e)).toHaveLength(0);
    e.x = MAESTRO.x + 1; e.z = MAESTRO.z; b.avanza(0.2); chiede(b, e, 'entra', via); if (Math.hypot(e.x - 21.5, e.z + 25) > 11) { b.avanza(ALLENAMENTO.arrivo + 1); expect(detto(b)).toMatchObject({ attivo: false, perche: 'uscito' }); }
  });
});
describe('provare una Via', () => {
  for (const c of DATI.classi.classi) for (const i of [0, 1]) test(`${c.id}, ${viaDi(c.id, i).id}: tutte le abilità al livello 10, colpiscono, e poi torna tutto`, () => {
    const { b, e } = apri(12, c.id as Classe), prima = foto(e), via = viaDi(c.id, i), s = e.g!.stato, esp = s.esp, aurei = s.aurei; expect(chiede(b, e, 'entra', via.id).ok).toBe(true);
    expect(s.via).toBe(via.id); for (const a of via.abilita) expect(s.abilita.find((v) => v.id === a.id)?.livello, a.id).toBe(ALLENAMENTO.livello); expect(via.abilita.every((a) => s.barra.includes(a.id))).toBe(true);
    dentro(b, e); const mis = creaMisura(), ids = miei(b, e).map((x) => x.id); b.eventi.length = 0; lavora(b, e, 14); let suoi = 0; for (const { ev, ora } of b.eventi) if (ev.t === 'colpo') { if (mis.colpo(ev, e.id, ids, ora)) suoi += ev.danno; } const l = mis.leggi(b.m.ora);
    expect(l.danno).toBe(suoi); expect(l.media).toBeGreaterThan(0); expect(l.righe.filter((r) => r.id !== 'base').length, JSON.stringify(l.righe)).toBeGreaterThan(0); expect(l.righe.reduce((q, r) => q + r.quota, 0)).toBeCloseTo(1);
    expect(b.eventi.some((x) => x.ev.t === 'esperienza' || x.ev.t === 'caduto')).toBe(false); expect(s.esp).toBe(esp); expect(s.aurei).toBe(aurei); expect([...b.m.entita.values()].some((x) => x.tipo === 'bottino')).toBe(false);
    /* il salvataggio, in piena prova, porta le cose vere */ const salvato = b.sim.salva(e.id)!; expect(salvato.stato.via).toBe(prima.via); expect(salvato.stato.abilita.map((v) => [v.id, v.livello, v.grado])).toEqual(prima.abilita.map((v: { id: string; livello: number; grado: string | null }) => [v.id, v.livello, v.grado])); expect(salvato.stato.barra).toEqual(prima.barra); expect(s.via).toBe(via.id);
    expect(chiede(b, e, 'esci').ok).toBe(true); expect(miei(b, e)).toHaveLength(0); expect(foto(e)).toEqual(prima); expect(e.prova).toBeUndefined(); b.avanza(1); expect(foto(e)).toEqual(prima);
  });
  test('la propria Via tiene i livelli più alti che si hanno già', () => { const { b, e } = apri(40), via = viaDi('guerriero', 0); e.g!.stato.via = via.id; const id = via.abilita[0]!.id, v = e.g!.stato.abilita.find((x) => x.id === id); if (v) { v.livello = 17; } else e.g!.stato.abilita.push({ id, livello: 17, grado: null, prontaA: 0, ricarica: 1, mana: 1 }); chiede(b, e, 'entra', via.id); expect(e.g!.stato.abilita.find((x) => x.id === id)!.livello).toBe(17); });
});
describe('finisce', () => {
  const VIA = viaDi('guerriero', 1).id;
  test('uscendo dal cortile', () => { const { b, e } = apri(), prima = foto(e); chiede(b, e, 'entra', VIA); dentro(b, e); e.x += 30; b.avanza(ALLENAMENTO.fuori - 1); expect(detto(b).attivo).toBe(true); e.x -= 30; b.avanza(0.2); e.x += 30; b.avanza(ALLENAMENTO.fuori - 1); expect(detto(b).attivo).toBe(true); b.avanza(1.2); expect(detto(b)).toMatchObject({ attivo: false, perche: 'uscito' }); expect(foto(e)).toEqual(prima); });
  test('cadendo', () => { const { b, e } = apri(), prima = foto(e); b.immortali = false; chiede(b, e, 'entra', VIA); dentro(b, e); const l = b.m.aggiungi({ tipo: 'mostro', modello: 'lupo_grigio', nome: 'x', livello: 3, x: e.x - 1, z: e.z, dir: 0, raggio: 0.4, vita: 50, vitaMax: 50, difesa: 0, m: { dato: 'lupo_grigio', branco: 0, casa: { x: e.x, z: e.z }, danni: new Map(), minaccia: new Map(), moltEsp: 1, ia: {} } }); b.m.s.combattimento.infliggi(l, e, { coeff: 0, tipo: 'normale', fisso: 1e6 }); expect(e.morto).toBe(true); expect(e.g!.stato.via).toBe(prima.via); expect(miei(b, e)).toHaveLength(0); });
  test('scollegandosi: si ritrova tutto com\'era', () => { const { b, e } = apri(), prima = foto(e), quanti = b.m.entita.size; chiede(b, e, 'entra', VIA); dentro(b, e); const s = b.sim.esci(e.id)!; expect(s.stato.via).toBe(prima.via); expect(s.stato.barra).toEqual(prima.barra); expect(b.m.entita.size).toBe(quanti - 1); });
  test('prima di spendere un punto o scegliere la Via vera', () => { const { b, e } = apri(), scelta = viaDi('guerriero', 0); chiede(b, e, 'entra', VIA); b.sim.comando(e.id, { t: 'via', id: scelta.id, op: 'v1' } as Comando); expect(detto(b)).toMatchObject({ attivo: false }); expect(e.g!.stato.via).toBe(scelta.id); expect(e.g!.stato.abilita.filter((a) => a.livello >= ALLENAMENTO.livello && scelta.abilita.some((k) => k.id === a.id))).toHaveLength(0); });
  test('chi rientra a metà ritrova il pannello', () => { const { b, e } = apri(); chiede(b, e, 'entra', VIA); dentro(b, e); b.eventi.length = 0; b.sim.rientra(e.id); expect(detto(b)).toMatchObject({ attivo: true, arrivato: true, via: VIA }); });
});
describe('nessun altro', () => {
  test('non vede i manichini, non li colpisce; e chi prova non colpisce né aiuta nessuno', () => {
    const { b, e } = apri(), g = nasce(b, 12, 'guerriero', 'Altra'); chiede(b, e, 'entra', viaDi('guerriero', 0).id); dentro(b, e); g.x = e.x + 1; g.z = e.z; b.avanza(0.2); const x = miei(b, e)[0]!, C = b.m.s.combattimento;
    expect(x.visibileA).toEqual([e.id]); expect(C.nemici(g, x)).toBe(false); expect(C.nemici(x, e)).toBe(false); expect(C.nemici(e, g)).toBe(false); expect(C.nemici(e, x)).toBe(true); g.vita = 1; expect(C.cura(e, g, 50)).toBe(0); expect(C.effetto(g, { id: 'x', durata: 5, da: e })).toBe(false);
    const lupo = b.m.aggiungi({ tipo: 'mostro', modello: 'lupo_grigio', nome: 'x', livello: 3, x: e.x - 1, z: e.z, dir: 0, raggio: 0.4, vita: 50, vitaMax: 50, difesa: 0 }); expect(C.nemici(e, lupo)).toBe(false); b.m.togli(lupo.id, 'uscito');
  });
  test('un manichino non cade mai', () => { const { b, e } = apri(); chiede(b, e, 'entra'); dentro(b, e); const x = miei(b, e)[0]!; b.m.s.combattimento.infliggi(e, x, { coeff: 0, tipo: 'normale', fisso: 1e6 }); b.avanza(0.1); expect(x.morto).toBeFalsy(); expect(x.vita).toBe(x.vitaMax); });
});
describe('la misura', () => {
  const colpo = (danno: number, mossa?: string, altro = {}): Extract<Evento, { t: 'colpo' }> => ({ t: 'colpo', da: 1, a: 9, danno, critico: false, tipo: 'normale', vita: 1, ...(mossa && { mossa }), ...altro }) as Extract<Evento, { t: 'colpo' }>;
  test('media dal primo all\'ultimo colpo, adesso sugli ultimi secondi; gli altri non contano', () => { const m = creaMisura(10); m.colpo(colpo(100, 'base1'), 1, [9], 10); m.colpo(colpo(300, 'x', { critico: true }), 1, [9], 14); expect(m.colpo(colpo(999, 'x', { da: 2 }), 1, [9], 14)).toBe(false); expect(m.colpo(colpo(999, 'x', { a: 5 }), 1, [9], 14)).toBe(false); expect(m.leggi(14)).toMatchObject({ danno: 400, colpi: 2, critici: 0.5, secondi: 4, media: 100, adesso: 100, righe: [{ id: 'x', quota: 0.75, massimo: 300 }, { id: 'base' }] }); expect(m.leggi(40).adesso).toBe(0); expect(m.leggi(40).media).toBe(100); m.azzera(); expect(m.leggi(40)).toMatchObject({ danno: 0, media: 0, righe: [] }); });
  test('consiglia l\'abilità che fa crescere di più il danno', () => { const [p, s] = viaDi('guerriero', 0).abilita.map((a) => a.id), m = creaMisura(), v = (id: string, livello: number, grado: 'C' | null = null) => ({ id, livello, grado, prontaA: 0, ricarica: 1, mana: 1 }); m.colpo(colpo(100, p), 1, [9], 1); m.colpo(colpo(300, s), 1, [9], 2); const l = m.leggi(2); expect(daMigliorare(l, [v(p!, 3), v(s!, 3)]).map((x) => x.id)).toEqual([s, p]); expect(daMigliorare(l, [v(p!, 3), v(s!, 20, 'C')]).map((x) => x.id)).toEqual([p]); });
});
