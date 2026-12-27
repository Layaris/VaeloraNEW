// La seconda parte delle Compagnie (docs/12): livelli, tesoreria, deposito, permessi, registro, sala. Server vero in memoria, con le zone che cadono e le risposte che si perdono.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Comando, DepositoCompagnia, Evento, Oggetto, RegistroCompagnia, StatoCompagnia } from '@vaelora/protocol';
import { curvaDi, DATI, livelloCompagnia, membriMassimi, missioniDellaSettimana, puntiDaAurei, puntiDaEsperienza, puntiPerLivello, STANZE, type PezzoCompagnie } from '@vaelora/shared';
import { privato } from '@vaelora/sim/src/oggetti/privato.ts';
import type { Passaggio, Scheda } from './ambiente.ts';
import { accese, cosa, dentro, eroe, regno, respira, tra } from './banco-prova.ts';

const V1 = 'valle_lumeria/1', V2 = 'valle_lumeria/2', F = DATI.compagnie.fondazione, RICCO = 5_000_000, D2 = DATI.compagnie.seconda, S1 = [0, 1, 0, 3, 1, 0], SOCI = ['Bruna', 'Cleto', 'Dalia', 'Ennio'];
type C = Extract<Comando, { t: 'compagnia' }>; type Linea = Awaited<ReturnType<typeof dentro>> & { gettone: string }; type R = ReturnType<typeof regno>;
const accendi = (...l: PezzoCompagnie[]) => { for (const k of l) (D2.accese as Record<string, boolean>)[k] = true; };
const spegni = () => { for (const k of Object.keys(D2.accese)) (D2.accese as Record<string, boolean>)[k] = false; };
beforeEach(() => { spegni(); vi.spyOn(console, 'error').mockImplementation(() => {}); }); afterEach(spegni);
let nOp = 0;
const di = (nome: string) => accese.flatMap((s) => [...s.mondo.giocatori.values()]).find((g) => g.nome === nome)!, st = (nome: string) => di(nome).g!.stato;
const ultimo = (l: Linea) => l.eventi.filter((e): e is Extract<Evento, { t: 'compagnia' }> => e.t === 'compagnia').at(-1)!, mia = (l: Linea) => ultimo(l).mia as StatoCompagnia, due = (l: Linea) => mia(l).seconda!;
const detti = (l: Linea) => l.eventi.flatMap((e) => (e.t === 'annuncio' && e.chiave.startsWith('compagnia.detto.') ? [e.chiave.slice(16)] : [])), esito = (l: Linea, op: string) => l.eventi.flatMap((e) => (e.t === 'esito' && e.op === op ? [e] : [])).at(-1);
const chiede = (l: Linea, c: Omit<C, 't' | 'op'>, op = 'c' + ++nOp) => { l.invia({ t: 'compagnia', op, ...c }); return op; };
async function fa(l: Linea, c: Omit<C, 't' | 'op'>, op = 'c' + ++nOp) { chiede(l, c, op); tra(2000); await respira(450); return esito(l, op)!; }
async function persona(r: R, nome: string, z = V1, livello = 40): Promise<Linea> { const g = await r.ospite(nome), l = await dentro(r.zone.get(z) ?? r.zona(z), nome, g), e = di(nome); e.livello = e.g!.stato.livello = livello; e.g!.stato.espPerSalire = curvaDi(livello).expPerSalire; e.g!.stato.aurei = RICCO; await respira(150); return Object.assign(l, { gettone: g }); }
const archivio = (r: R) => r.COMPAGNIE.getByName('tutto') as InstanceType<typeof import('./compagnie.ts').Compagnie>, sql = <T = Record<string, number>>(r: R, t: string, ...v: unknown[]) => (archivio(r) as unknown as { sql(t: string, ...v: unknown[]): T[] }).sql(t, ...v);
/** Alba comanda, quattro soci in due canali */
async function fondata(o: Parameters<typeof regno>[0] = {}) {
  const r = regno(o), alba = await persona(r, 'Alba'), socio: Record<string, Linea> = {}; await fa(alba, { azione: 'prepara', nome: 'Lupi del Nord', sigla: 'LUPI', testo: '', stendardo: S1 });
  for (const [i, n] of SOCI.entries()) { const l = (socio[n] = await persona(r, n, i % 2 ? V2 : V1)); await fa(alba, { azione: 'firma', nome: n }); await fa(l, { azione: 'accetta', id: ultimo(l).inviti.at(-1)!.id }); }
  expect(await fa(alba, { azione: 'fonda' })).toMatchObject({ ok: true }); await respira(200); return { r, alba, socio, id: mia(alba).id };
}
const cresce = (r: R, id: number, livello: number) => sql(r, 'UPDATE seconda SET punti = ? WHERE id = ?', puntiPerLivello(livello), id);
const roba = (nome: string, o: Oggetto) => { const b = st(nome).borsa, i = b.findIndex((x) => !x); b[i] = o; return i; }, borsa = (nome: string) => st(nome).borsa.filter((x): x is Oggetto => !!x), nelDeposito = (r: R, id: number) => sql<{ caselle: string }>(r, 'SELECT caselle FROM deposito WHERE id = ?', id).flatMap((x) => (JSON.parse(x.caselle) as (Oggetto | null)[]).filter((y): y is Oggetto => !!y));
/** dove sta ogni cosa con quel nome: addosso a chi gioca, nel deposito, in viaggio nelle schede scritte */
const dove = (r: R, id: number, uid: string) => [...accese.flatMap((s) => [...s.mondo.giocatori.values()]).flatMap((g) => g.g!.stato.borsa.filter((o) => o?.uid === uid).map(() => g.nome)), ...nelDeposito(r, id).filter((o) => o.uid === uid).map(() => 'deposito')];
const chi = (nome: string, livello = 40) => ({ nome, regno: 'solenne' as const, livello, classe: 'ninja' as const });
/** la valle nasce lontano dal villaggio? Il deposito si apre solo in un posto tranquillo */
const alBorgo = (...nomi: string[]) => { for (const n of nomi) { const e = di(n), s = accese.find((x) => x.mondo.giocatori.get(e.id) === e)!, z = s.mondo.mappa.sicure[0]!; e.x = z.x; e.z = z.z; } };

describe('spenta', () => {
  test('nessuna tabella, nessun campo in più, trenta membri, ogni azione nuova riceve un no, e la scheda non cambia', async () => {
    const { r, alba } = await fondata(); const e = ultimo(alba); expect(Object.keys(e.mia!)).not.toContain('seconda'); expect(e.mia!.massimo).toBe(30); alBorgo('Alba'); const i = roba('Alba', cosa()), prima = JSON.stringify([st('Alba').aurei, st('Alba').borsa, st('Alba').esp]);
    for (const c of [{ azione: 'dona_esp', quanti: 1 }, { azione: 'dona_aurei', quanti: 5 }, { azione: 'deposito' }, { azione: 'metti', casella: i }, { azione: 'prendi', uid: 'x', quanti: 1 }, { azione: 'tesoro', quanti: 1 }, { azione: 'registro' }, { azione: 'gradi2', grado: 2, puo2: [], limite: 1 }, { azione: 'costruisci', stanza: 'salone' }, { azione: 'sala' }, { azione: 'sfida', nome: 'Orsi', modo: 'campo', misura: 10 }, { azione: 'campo' }, { azione: 'diario' }] as Omit<C, 't' | 'op'>[]) expect(await fa(alba, c), c.azione).toMatchObject({ ok: false, motivo: 'compagnia.spenta' });
    expect(JSON.stringify([st('Alba').aurei, st('Alba').borsa, st('Alba').esp])).toBe(prima); accese[0]!.mondo.s.giocatore.esperienza(di('Alba'), 5000); expect(privato(di('Alba')).dono).toBeUndefined();
    expect(sql<{ name: string }>(r, "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite%' ORDER BY name").map((x) => x.name)).toEqual(['carta', 'compagnia', 'fatta', 'firma', 'invito', 'membro', 'richiesta']);
    expect(await fa(alba, { azione: 'sciogli' })).toMatchObject({ ok: true });
  });
});

describe('livelli', () => {
  test('i numeri: 19 gradini in salita, membri come in docs/12, le missioni sono la parte più grossa', () => {
    const P = D2.livelli.puntiPerSalire; expect(P).toHaveLength(DATI.compagnie.livelloMassimo - 1); for (let i = 1; i < P.length; i++) expect(P[i]).toBeGreaterThan(P[i - 1]!);
    expect(livelloCompagnia(0)).toEqual({ livello: 1, punti: 0, perSalire: P[0] }); expect(livelloCompagnia(P[0]!)).toMatchObject({ livello: 2, punti: 0 }); expect(livelloCompagnia(1e9)).toEqual({ livello: 20, punti: 0, perSalire: 0 }); for (let l = 1; l <= 20; l++) expect(livelloCompagnia(puntiPerLivello(l)).livello).toBe(l);
    expect([1, 5, 10, 15, 20].map(membriMassimi)).toEqual([30, 40, 55, 70, 80]);
    // dodici che giocano due ore al giorno, tutti donano tutto quello che possono di esperienza e un terzo degli Aurei che danno punti
    const settimana = 12 * 7 * (120 * 0.1 + 20 / 3), missioni = D2.livelli.missioni.aSettimana * D2.livelli.missioni.punti; expect(missioni).toBeGreaterThan(settimana); const anni = puntiPerLivello(20) / (settimana + missioni) / 52; expect(anni).toBeGreaterThan(0.5); expect(anni).toBeLessThan(1.5);
    // stesso tempo di gioco, stessi punti
    for (const l of [10, 40, 80]) { const v = curvaDi(l); expect(puntiDaEsperienza((v.expPerSalire / v.minutiDaSolo) * 10, l)).toBeCloseTo(10); } expect(puntiDaAurei(50_000, 0)).toBe(20); expect(puntiDaAurei(50_000, 15_000)).toBe(5); expect(puntiDaAurei(10, 90_000)).toBe(0);
    const tre = missioniDellaSettimana(7, 2); expect(new Set(tre.map((m) => m.id)).size).toBe(3); expect(missioniDellaSettimana(8, 2).map((m) => m.id)).not.toEqual(tre.map((m) => m.id)); expect(missioniDellaSettimana(7, 500)[0]!.su).toBe(tre[0]!.su * 6);
  });
  test('si dona al massimo il 10% dell’esperienza di oggi; il giorno dopo si ricomincia', async () => {
    accendi('livelli'); const { alba } = await fondata(), G = accese[0]!.mondo.s.giocatore; expect(await fa(alba, { azione: 'dona_esp', quanti: 1 })).toMatchObject({ motivo: 'compagnia.dono_finito' });
    st('Alba').esp = 1000; G.esperienza(di('Alba'), 50_000); await fa(alba, { azione: 'stato' }); expect(due(alba).dono!.esp).toBe(5000); expect(await fa(alba, { azione: 'dona_esp', quanti: 5001 })).toMatchObject({ motivo: 'compagnia.dono_troppo' });
    expect(await fa(alba, { azione: 'dona_esp', quanti: 3000 })).toMatchObject({ ok: true }); expect(st('Alba').esp).toBe(48_000); expect(due(alba).dono!.esp).toBe(2000); expect(due(alba).livelli!.punti).toBe(Math.floor(puntiDaEsperienza(3000, 40)));
    expect(await fa(alba, { azione: 'dona_esp', quanti: 2001 })).toMatchObject({ ok: false }); tra(86_400_000); await respira(300); expect(await fa(alba, { azione: 'dona_esp', quanti: 1 })).toMatchObject({ motivo: 'compagnia.dono_finito' });
  });
  test('gli Aurei vanno nella tesoreria e danno punti fino al massimo del giorno; al livello 5 entrano in quaranta', async () => {
    accendi('livelli'); const { r, alba, socio, id } = await fondata(); alBorgo('Alba', 'Bruna'); expect(await fa(alba, { azione: 'dona_aurei', quanti: 15_000 })).toMatchObject({ ok: true, dati: { punti: 15 } }); expect(await fa(alba, { azione: 'dona_aurei', quanti: 15_000 })).toMatchObject({ ok: true, dati: { punti: 5 } }); expect(await fa(alba, { azione: 'dona_aurei', quanti: 100 })).toMatchObject({ dati: { punti: 0 } });
    expect(st('Alba').aurei).toBe(RICCO - F.costo - 30_100); expect(due(alba)).toMatchObject({ tesoro: 30_100, livelli: { livello: 1, punti: 20 }, dono: { aurei: 0 } }); expect(due(socio.Cleto!).tesoro).toBe(30_100); expect(await fa(alba, { azione: 'dona_aurei', quanti: RICCO * 2 })).toMatchObject({ motivo: 'aurei' });
    sql(r, 'UPDATE seconda SET punti = ? WHERE id = ?', puntiPerLivello(5) - 1, id); expect(await fa(socio.Bruna!, { azione: 'dona_aurei', quanti: 1000 })).toMatchObject({ ok: true }); expect(mia(alba)).toMatchObject({ massimo: 40, seconda: { livelli: { livello: 5 } } }); expect(detti(alba)).toContain('livello'); expect(detti(socio.Ennio!)).toContain('livello');
  });
  test('missioni della settimana: una caccia di gruppo conta una volta, il premio arriva una volta, il lunedì si ricomincia', async () => {
    accendi('livelli'); const { r, alba, socio, id } = await fondata(), a = archivio(r); await fa(alba, { azione: 'stato' }); const M = due(alba).livelli!.missioni; expect(M).toHaveLength(3);
    const m = accese[0]!.mondo, mostro = m.s.mostri.crea('lupo_grigio', 0, 0), quanti = () => due(alba).livelli!.missioni; for (const n of ['Alba', 'Bruna']) m.annuncia('abbattuto', { chi: di(n), cosa: mostro }); m.annuncia('esperienza', { chi: di('Alba'), quanta: 10 });
    tra(61_000); await respira(6000); await fa(alba, { azione: 'stato' }); const di2 = (k: string) => quanti().find((x) => x.id === k)?.fatti; if (di2('mostri') !== undefined) expect(di2('mostri')).toBe(1); if (di2('giornate') !== undefined) expect(di2('giornate')).toBe(1);
    const tanti = { mostri: 1e5, pietre: 1e4, elite: 1e4, chi: ['alba', 'bruna', 'estranea'] }; await a.conta([[id, tanti]]); await a.conta([[id, tanti]]); await fa(alba, { azione: 'stato' }); const fatte = quanti().filter((x) => x.fatti >= x.su).length; expect(fatte).toBeGreaterThanOrEqual(2); expect(sql(r, 'SELECT punti FROM seconda WHERE id = ?', id)[0]!.punti).toBe(fatte * D2.livelli.missioni.punti); expect(detti(socio.Cleto!).filter((x) => x === 'missione')).toHaveLength(fatte);
    if (di2('giornate') !== undefined) expect(di2('giornate')).toBe(2); expect(due(alba).livelli!.finoA * 1000 - Date.now()).toBeGreaterThan(0); expect(due(alba).livelli!.finoA * 1000 - Date.now()).toBeLessThanOrEqual(7 * 86_400_000 + 3_600_000);
    tra(7 * 86_400_000); const n = (await a.comando(chi('Alba'), { t: 'compagnia', op: 'x', azione: 'stato' })).vista!.mia!.seconda!.livelli!; expect(n.missioni.every((x) => x.fatti === 0)).toBe(true); await a.conta([[999, tanti]]);   // una Compagnia che non c’è più: niente
  });
});

describe('deposito', () => {
  const pronta = async (o: Parameters<typeof regno>[0] = {}) => { accendi('livelli', 'deposito'); const x = await fondata(o); await fa(x.alba, { azione: 'stato' }); cresce(x.r, x.id, 4); alBorgo('Alba', ...SOCI); return x; };
  test('si apre al livello 4 e solo al sicuro; si mette, si vede dall’altro canale, si prende; tutto finisce nel registro', async () => {
    const { r, alba, socio, id } = await pronta(); cresce(r, id, 3); const s = cosa(), i = roba('Alba', s); expect(await fa(alba, { azione: 'metti', casella: i })).toMatchObject({ motivo: 'compagnia.deposito_livello' }); expect(dove(r, id, s.uid)).toEqual(['Alba']); cresce(r, id, 4);
    const via = di('Alba'); via.x += 900; expect(await fa(alba, { azione: 'metti', casella: st('Alba').borsa.findIndex((o) => o?.uid === s.uid) })).toMatchObject({ motivo: 'compagnia.non_qui' }); alBorgo('Alba');
    expect(await fa(alba, { azione: 'metti', casella: st('Alba').borsa.findIndex((o) => o?.uid === s.uid) })).toMatchObject({ ok: true }); expect(dove(r, id, s.uid)).toEqual(['deposito']); const d = (await fa(socio.Cleto!, { azione: 'deposito' })).dati as DepositoCompagnia; expect(d.caselle).toHaveLength(180); expect(d.caselle.filter(Boolean)).toHaveLength(1); expect(d.prese).toBe(3);
    expect(await fa(socio.Cleto!, { azione: 'prendi', uid: s.uid, quanti: 1 })).toMatchObject({ ok: true, dati: { oggetto: { uid: s.uid } } }); expect(dove(r, id, s.uid)).toEqual(['Cleto']); expect(due(socio.Cleto!).deposito!.prese).toBe(2);
    const g = (await fa(alba, { azione: 'registro' })).dati as RegistroCompagnia; expect(g.righe.map((x) => [x.chi, x.che, x.oggetto?.uid])).toEqual([['Cleto', 'prendi', s.uid], ['Alba', 'metti', s.uid]]); expect(sql(r, 'SELECT COUNT(*) AS n FROM passato')[0]!.n).toBe(0);
  });
  test('due che prendono la stessa cosa insieme, da due canali: uno solo; e un doppio clic non prende due volte', async () => {
    const { r, alba, socio, id } = await pronta(); const s = cosa(); await fa(alba, { azione: 'metti', casella: roba('Alba', s) }); const a = chiede(socio.Bruna!, { azione: 'prendi', uid: s.uid, quanti: 1 }), b = chiede(socio.Cleto!, { azione: 'prendi', uid: s.uid, quanti: 1 }), c = chiede(alba, { azione: 'prendi', uid: s.uid, quanti: 1 }); chiede(alba, { azione: 'prendi', uid: s.uid, quanti: 1 }, c); await respira(900); tra(2000); await respira(300);
    expect([esito(socio.Bruna!, a)!, esito(socio.Cleto!, b)!, esito(alba, c)!].filter((x) => x.ok)).toHaveLength(1); expect(dove(r, id, s.uid)).toHaveLength(1);
    const pila = cosa('scheggia_mistica', { quanti: 50, livello: 1 }); await fa(alba, { azione: 'metti', casella: roba('Alba', pila) }); const u = nelDeposito(r, id).find((o) => o.id === 'scheggia_mistica')!.uid, x = chiede(alba, { azione: 'prendi', uid: u, quanti: 20 }, 'doppio'); chiede(alba, { azione: 'prendi', uid: u, quanti: 20 }, 'doppio'); await respira(900); expect(esito(alba, x)).toMatchObject({ ok: true });
    const mie = borsa('Alba').filter((o) => o.id === 'scheggia_mistica').reduce((n, o) => n + o.quanti, 0), loro = nelDeposito(r, id).filter((o) => o.id === 'scheggia_mistica').reduce((n, o) => n + o.quanti, 0); expect([mie, loro]).toEqual([20, 30]); expect(new Set([...borsa('Alba'), ...nelDeposito(r, id)].map((o) => o.uid)).size).toBe(borsa('Alba').length + nelDeposito(r, id).length);
  });
  test('si mette una parte di una pila, il lucchetto resta suo, numeri storti e caselle vuote: no', async () => {
    const { r, alba, id } = await pronta(); const p = cosa('scheggia_mistica', { quanti: 50, livello: 1 }), i = roba('Alba', p), si = roba('Alba', cosa('spada_5', { bloccato: true })); expect(await fa(alba, { azione: 'metti', casella: i, quanti: 51 })).toMatchObject({ motivo: 'non_valida' }); expect(await fa(alba, { azione: 'metti', casella: si })).toMatchObject({ motivo: 'bloccato' }); expect(await fa(alba, { azione: 'metti', casella: 179 })).toMatchObject({ motivo: 'vuota' });
    expect(await fa(alba, { azione: 'metti', casella: i, quanti: 20 })).toMatchObject({ ok: true }); expect(nelDeposito(r, id)[0]!.quanti).toBe(20); expect(borsa('Alba').find((o) => o.uid === p.uid)!.quanti).toBe(30); expect(nelDeposito(r, id)[0]!.uid).not.toBe(p.uid); expect(await fa(alba, { azione: 'prendi', uid: nelDeposito(r, id)[0]!.uid, quanti: 21 })).toMatchObject({ motivo: 'compagnia.deposito_cambiato' });
  });
  test('permessi: chi non può, il limite del giorno, il cambio di grado e chi viene cacciato valgono subito', async () => {
    const { r, alba, socio, id } = await pronta(), B = socio.Bruna!, l: Oggetto[] = []; for (let i = 0; i < 6; i++) { const s = cosa(); l.push(s); expect(await fa(alba, { azione: 'metti', casella: roba('Alba', s) })).toMatchObject({ ok: true }); }
    for (const i of [0, 1, 2]) expect(await fa(B, { azione: 'prendi', uid: l[i]!.uid, quanti: 1 })).toMatchObject({ ok: true }); expect(await fa(B, { azione: 'prendi', uid: l[3]!.uid, quanti: 1 })).toMatchObject({ motivo: 'compagnia.deposito_limite' });
    expect(await fa(B, { azione: 'gradi2', grado: 6, puo2: ['vedere', 'prendere'], limite: 0 })).toMatchObject({ motivo: 'compagnia.non_puoi' }); expect(await fa(alba, { azione: 'gradi2', grado: 6, puo2: ['vedere', 'prendere'], limite: 4 })).toMatchObject({ ok: true }); expect(await fa(B, { azione: 'prendi', uid: l[3]!.uid, quanti: 1 })).toMatchObject({ ok: true });
    expect(await fa(alba, { azione: 'grado', nome: 'Bruna', grado: 7 })).toMatchObject({ ok: true }); expect(await fa(B, { azione: 'prendi', uid: l[4]!.uid, quanti: 1 })).toMatchObject({ motivo: 'compagnia.non_puoi' }); await fa(alba, { azione: 'gradi2', grado: 7, puo2: [], limite: 1 }); expect(await fa(B, { azione: 'deposito' })).toMatchObject({ motivo: 'compagnia.non_puoi' });
    const suo = cosa(), i = roba('Bruna', suo); expect(await fa(B, { azione: 'metti', casella: i })).toMatchObject({ ok: false }); expect(dove(r, id, suo.uid)).toEqual(['Bruna']); expect(await fa(alba, { azione: 'espelli', nome: 'Bruna' })).toMatchObject({ ok: true }); expect(await fa(B, { azione: 'prendi', uid: l[4]!.uid, quanti: 1 })).toMatchObject({ motivo: 'compagnia.nessuna' }); expect(await fa(B, { azione: 'deposito' })).toMatchObject({ motivo: 'compagnia.nessuna' });
  });
  test('cacciato proprio mentre sta mettendo: la cosa torna a lui, e non entra nella Compagnia nuova', async () => {
    let ferma: (() => void) | null = null, blocca = false; const { r, alba, socio, id } = await pronta({ rete: (che) => (blocca && che === 'compagnie.passa' ? new Promise<void>((f) => { ferma = f; }) : undefined) }), s = cosa(), B = socio.Bruna!; blocca = true; const op = chiede(B, { azione: 'metti', casella: roba('Bruna', s) }); await respira(300); expect(borsa('Bruna').some((o) => o.uid === s.uid)).toBe(false); blocca = false; await fa(alba, { azione: 'espelli', nome: 'Bruna' }); ferma!(); await respira(500);
    expect(esito(B, op)).toMatchObject({ ok: false, motivo: 'compagnia.nessuna' }); expect(dove(r, id, s.uid)).toEqual(['Bruna']);
  });
  /** in ogni punto in cui si può rompere: prima di chiedere, e quando la risposta si perde */
  for (const quando of ['compagnie.passa', 'compagnie.passa:risposta']) for (const che of ['metti', 'prendi', 'aurei', 'tesoro'] as const) test(`la zona cade a metà (${quando}, ${che}): niente si perde e niente si raddoppia`, async () => {
    let rompi = false; const mai = new Promise<void>(() => {}), { r, alba, id } = await pronta({ rete: (c) => (rompi && c === quando ? mai : undefined) }), s = cosa(); if (che === 'prendi') await fa(alba, { azione: 'metti', casella: roba('Alba', s) }); if (che === 'tesoro') await fa(alba, { azione: 'dona_aurei', quanti: 1000 });
    const soldi = () => st('Alba').aurei + sql(r, 'SELECT tesoro FROM seconda WHERE id = ?', id)[0]!.tesoro!, prima = soldi(); rompi = true; chiede(alba, che === 'metti' ? { azione: 'metti', casella: roba('Alba', s) } : che === 'prendi' ? { azione: 'prendi', uid: s.uid, quanti: 1 } : che === 'aurei' ? { azione: 'dona_aurei', quanti: 700 } : { azione: 'tesoro', quanti: 600 }); await respira(400); rompi = false;
    r.cade(V1); await respira(500); const l = await dentro(r.zone.get(V1)!, 'Alba', alba.gettone); tra(2000); await respira(900); expect(l.eventi.length).toBeGreaterThan(0);
    if (che === 'metti' || che === 'prendi') expect(dove(r, id, s.uid)).toEqual([che === 'metti' ? 'deposito' : 'Alba']); else { expect(soldi()).toBe(prima); expect(sql(r, 'SELECT tesoro FROM seconda WHERE id = ?', id)[0]!.tesoro).toBe(che === 'aurei' ? 700 : 400); } expect(sql(r, 'SELECT COUNT(*) AS n FROM passato')[0]!.n).toBe(0);
    const schede = (r.env.CONTO as { m: Map<string, { sql(t: string): { scheda: string }[] }> }).m; tra(60_000); await respira(500); for (const c of schede.values()) for (const x of c.sql('SELECT scheda FROM personaggio')) expect((JSON.parse(x.scheda) as Scheda).passaggi).toBeUndefined();
  });
  test('cambia canale con una cosa in viaggio: la conclude il canale nuovo', async () => {
    let rompi = false; const mai = new Promise<void>(() => {}), { r, alba, id } = await pronta({ rete: (c, z) => (rompi && z === V1 && c === 'compagnie.passa:risposta' ? mai : undefined) }), s = cosa(); await fa(alba, { azione: 'metti', casella: roba('Alba', s) }); rompi = true; chiede(alba, { azione: 'prendi', uid: s.uid, quanti: 1 }); await respira(400); expect(dove(r, id, s.uid)).toEqual([]);
    tra(70_000); await respira(200); const l = await dentro(r.zone.get(V2)!, 'Alba', alba.gettone); tra(2000); await respira(900); expect(l.chiuso).toBeNull(); expect(dove(r, id, s.uid)).toEqual(['Alba']); expect(eroe('Alba', accese.at(-1)!)).toBeDefined();
  });
  test('borsa piena: quello che ha preso è suo, scritto, e arriva appena c’è posto', async () => {
    const { r, alba, id } = await pronta(), s = cosa(); await fa(alba, { azione: 'metti', casella: roba('Alba', s) }); const b = st('Alba').borsa; for (let i = 0; i < 180; i++) b[i] ??= cosa('scheggia_mistica', { quanti: 1, livello: 1 }); expect(await fa(alba, { azione: 'prendi', uid: s.uid, quanti: 1 })).toMatchObject({ ok: true, dati: { attende: true } }); expect(dove(r, id, s.uid)).toEqual([]);
    for (let i = 0; i < 180; i++) b[i] = null; for (let i = 0; i < 6; i++) { tra(6000); await respira(300); } expect(dove(r, id, s.uid)).toEqual(['Alba']); expect(alba.eventi.some((e) => e.t === 'annuncio' && e.chiave === 'compagnia.arrivata')).toBe(true);
  });
  test('deposito pieno: torna indietro. Con dentro roba o Aurei la Compagnia non si scioglie', async () => {
    const { r, alba, id } = await pronta(), piena = Array.from({ length: 45 }, () => cosa('scheggia_mistica', { quanti: 1, livello: 99 })); for (let p = 0; p < 4; p++) sql(r, 'INSERT OR REPLACE INTO deposito VALUES (?, ?, ?)', id, p, JSON.stringify(piena.map((o) => ({ ...o, uid: o.uid + p })))); const s = cosa(); expect(await fa(alba, { azione: 'metti', casella: roba('Alba', s) })).toMatchObject({ motivo: 'compagnia.deposito_pieno' }); expect(dove(r, id, s.uid)).toEqual(['Alba']);
    expect(await fa(alba, { azione: 'sciogli' })).toMatchObject({ motivo: 'compagnia.roba_dentro' }); sql(r, 'DELETE FROM deposito'); await fa(alba, { azione: 'dona_aurei', quanti: 10 }); expect(await fa(alba, { azione: 'sciogli' })).toMatchObject({ motivo: 'compagnia.tesoro_dentro' }); expect(await fa(alba, { azione: 'tesoro', quanti: 11 })).toMatchObject({ motivo: 'compagnia.tesoro_poco' }); expect(await fa(alba, { azione: 'tesoro', quanti: 10 })).toMatchObject({ ok: true }); expect(await fa(alba, { azione: 'sciogli' })).toMatchObject({ ok: true }); expect(sql(r, 'SELECT COUNT(*) AS n FROM seconda')[0]!.n).toBe(0);
  });
  test('ottanta membri, duemila movimenti a caso con risposte perse e ripetute: i conti tornano e il registro li racconta tutti (docs/12.7)', async () => {
    const { r, id } = await pronta(), a = archivio(r), nomi = Array.from({ length: 75 }, (_, i) => 'Membro' + String.fromCharCode(97 + Math.floor(i / 26), 97 + (i % 26))); cresce(r, id, 20); for (const n of nomi) sql(r, 'INSERT INTO membro VALUES (?, ?, ?, 40, ?, 6, ?, ?)', n.toLowerCase(), id, n, 'ninja', Date.now(), Date.now()); sql(r, 'UPDATE seconda SET gradi = ?', JSON.stringify(Array.from({ length: 8 }, () => ({ puo: ['vedere', 'prendere', 'tesoro'], limite: 0 })))); expect(sql(r, 'SELECT COUNT(*) AS n FROM membro WHERE id = ?', id)[0]!.n).toBe(80);
    let seme = 7; const caso = (n: number) => ((seme = (seme * 1103515245 + 12345) % 2147483648) >>> 8) % n; const mani = new Map(nomi.map((n) => [n, { roba: [cosa(), cosa()] as Oggetto[], aurei: 10_000 }])), tutte = [...mani.values()].flatMap((m) => m.roba.map((o) => o.uid)), totale = 75 * 10_000; let riusciti = 0; const dentroOra = () => nelDeposito(r, id), tesoro = () => sql(r, 'SELECT tesoro FROM seconda WHERE id = ?', id)[0]!.tesoro!;
    for (let giro = 0; giro < 200; giro++) await Promise.all(Array.from({ length: 10 }, async (_, j) => {
      const nome = nomi[(giro * 10 + j * 7 + caso(75)) % 75]!, m = mani.get(nome)!, base = { id: `p${giro}-${j}`, op: 'x', compagnia: id, livello: 40 }, che = caso(4), l = dentroOra(); let p: Passaggio | null = null;
      if (che === 0 && m.roba.length) { const o = m.roba.pop()!; p = { ...base, che: 'metti', quanti: 1, oggetto: o }; } else if (che === 1 && l.length) p = { ...base, che: 'prendi', quanti: 1, uid: l[caso(l.length)]!.uid }; else if (che === 2 && m.aurei >= 500) { m.aurei -= 500; p = { ...base, che: 'dona_aurei', quanti: 500 }; } else if (che === 3) p = { ...base, che: 'tesoro', quanti: 300 }; if (!p) return;
      const e = await a.passa(chi(nome), p), ancora = caso(3) ? e : await a.passa(chi(nome), structuredClone(p)); expect({ ...ancora, vista: 0 }).toEqual({ ...e, vista: 0 }); if (e.ok) riusciti++; if (caso(2)) await a.chiuso([p.id]);
      if (p.che === 'metti' && !e.ok) m.roba.push(p.oggetto!); if (p.che === 'prendi' && e.ok) m.roba.push((e.dati as { oggetto: Oggetto }).oggetto); if (p.che === 'dona_aurei' && !e.ok) m.aurei += 500; if (p.che === 'tesoro' && e.ok) m.aurei += 300;
    }));
    const ora = [...[...mani.values()].flatMap((m) => m.roba.map((o) => o.uid)), ...dentroOra().map((o) => o.uid)]; expect([...ora].sort()).toEqual([...tutte].sort()); expect([...mani.values()].reduce((n, m) => n + m.aurei, 0) + tesoro()).toBe(totale); expect(tesoro()).toBeGreaterThanOrEqual(0); expect(riusciti).toBeGreaterThan(800);
    const reg = sql<{ che: string; aurei: number | null }>(r, 'SELECT che, aurei FROM registro WHERE id = ?', id); expect(reg).toHaveLength(riusciti); expect(reg.reduce((n, x) => n + (x.che === 'dona' ? x.aurei! : x.che === 'tesoro' ? -x.aurei! : 0), 0)).toBe(tesoro()); expect(reg.filter((x) => x.che === 'metti').length - reg.filter((x) => x.che === 'prendi').length).toBe(dentroOra().length);
  });
});

describe('sala: costruire', () => {
  test('serve il livello, il salone per primo, gli Aurei della tesoreria e il permesso; il magazzino apre il deposito', async () => {
    accendi('livelli', 'deposito', 'sala'); const { r, alba, socio, id } = await fondata(); await fa(alba, { azione: 'stato' }); alBorgo('Alba'); const salone = STANZE.find((s) => s.id === 'salone')!, mag = STANZE.find((s) => s.id === 'magazzino')!; expect(salone).toMatchObject({ livello: DATI.compagnie.sala.livello, costo: DATI.compagnie.sala.costo });
    expect(await fa(alba, { azione: 'costruisci', stanza: 'salone' })).toMatchObject({ motivo: 'compagnia.stanza_livello', dati: { n: 3 } }); cresce(r, id, 4); expect(await fa(alba, { azione: 'costruisci', stanza: 'salone' })).toMatchObject({ motivo: 'compagnia.tesoro_poco' }); expect(await fa(alba, { azione: 'sala' })).toMatchObject({ motivo: 'compagnia.senza_sala' });
    await fa(alba, { azione: 'dona_aurei', quanti: salone.costo + mag.costo }); expect(await fa(alba, { azione: 'costruisci', stanza: 'magazzino' })).toMatchObject({ motivo: 'compagnia.prima_il_salone' }); expect(await fa(socio.Bruna!, { azione: 'costruisci', stanza: 'salone' })).toMatchObject({ motivo: 'compagnia.non_puoi' }); expect(await fa(alba, { azione: 'deposito' })).toMatchObject({ motivo: 'compagnia.deposito_stanza' });
    const [x, y] = [chiede(alba, { azione: 'costruisci', stanza: 'salone' }), chiede(alba, { azione: 'costruisci', stanza: 'salone' })]; await respira(800); expect([esito(alba, x), esito(alba, y)].filter((e) => e?.ok)).toHaveLength(1); expect(due(alba).tesoro).toBe(mag.costo); expect(await fa(alba, { azione: 'costruisci', stanza: 'altare' })).toMatchObject({ motivo: 'non_valida' }); expect(await fa(alba, { azione: 'costruisci', stanza: 'magazzino' })).toMatchObject({ ok: true }); expect(await fa(alba, { azione: 'deposito' })).toMatchObject({ ok: true }); expect(due(alba)).toMatchObject({ tesoro: 0, sala: { stanze: ['salone', 'magazzino'] }, deposito: { aperto: true } }); expect(detti(socio.Dalia!)).toContain('costruita');
  });
});
