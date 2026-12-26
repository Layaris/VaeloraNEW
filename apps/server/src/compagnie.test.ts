// Le Compagnie con il server vero in memoria (banco-prova.ts): fondare, firme, inviti, gradi, chat tra canali, e i momenti in cui qualcosa si rompe a metà.
import { describe, expect, test } from 'vitest';
import type { Comando, Evento, StatoCompagnia } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import { accese, dentro, eroe, regno, respira, tra } from './banco-prova.ts';

const V1 = 'valle_lumeria/1', V2 = 'valle_lumeria/2', F = DATI.compagnie.fondazione, RICCO = 500_000, S1 = [0, 1, 0, 3, 1, 0], S2 = [1, 0, 5, 6, 0, 1];
type C = Extract<Comando, { t: 'compagnia' }>; type Linea = Awaited<ReturnType<typeof dentro>>;
let nOp = 0;
const tutte = () => accese.flatMap((s) => [...s.mondo.giocatori.values()]), di = (nome: string) => tutte().find((g) => g.nome === nome)!;
const fatti = (l: Linea) => l.eventi.filter((e): e is Extract<Evento, { t: 'compagnia' }> => e.t === 'compagnia'), ultimo = (l: Linea) => fatti(l).at(-1)!, mia = (l: Linea) => ultimo(l).mia as StatoCompagnia;
const detti = (l: Linea) => l.eventi.flatMap((e) => (e.t === 'annuncio' && e.chiave.startsWith('compagnia.detto.') ? [e.chiave.slice(16)] : [])), letti = (l: Linea) => l.eventi.flatMap((e) => (e.t === 'chat' && e.canale === 'compagnia' ? [e.da + ': ' + e.testo] : []));
const esito = (l: Linea, op?: string) => l.eventi.flatMap((e) => (e.t === 'esito' && (!op || e.op === op) ? [e] : [])).at(-1);
/** chiede e aspetta la risposta. Il tempo che salta sembra un server in affanno, e lì i pacchetti partono un giro sì e due no: per questo si aspetta di più */
async function fa(l: Linea, c: Omit<C, 't' | 'op'>, op = 'c' + ++nOp) { l.invia({ t: 'compagnia', op, ...c }); tra(2000); await respira(450); return esito(l, op)!; }
async function persona(r: ReturnType<typeof regno>, nome: string, z = V1, livello = 40) { const g = await r.ospite(nome), l = await dentro(r.zone.get(z) ?? r.zona(z), nome, g), e = di(nome); e.livello = e.g!.stato.livello = livello; e.g!.stato.aurei = RICCO; await respira(150); return Object.assign(l, { gettone: g }); }
const NOMI = ['Bruna', 'Cleto', 'Dalia', 'Ennio', 'Fulvia', 'Gisa', 'Ivo'];
const prepara = (l: Linea, nome = 'Lupi del Nord', sigla = 'LUPI') => fa(l, { azione: 'prepara', nome, sigla, testo: 'Sempre insieme', stendardo: S1 });
async function firmano(capo: Linea, chi: [string, Linea][]) { for (const [n, l] of chi) { expect(await fa(capo, { azione: 'firma', nome: n })).toMatchObject({ ok: true }); expect(await fa(l, { azione: 'accetta', id: ultimo(l).inviti.at(-1)!.id })).toMatchObject({ ok: true, motivo: 'compagnia.hai_firmato' }); } }
/** una Compagnia fatta: Alba comanda, gli altri quattro hanno firmato, metà nel secondo canale */
async function fondata(o: Parameters<typeof regno>[0] = {}) {
  const r = regno(o), alba = await persona(r, 'Alba'), soci: [string, Linea & { gettone: string }][] = []; for (const [i, n] of NOMI.slice(0, F.firme).entries()) soci.push([n, await persona(r, n, i % 2 ? V2 : V1, 12)]);
  expect(await prepara(alba)).toMatchObject({ ok: true }); await firmano(alba, soci); expect(await fa(alba, { azione: 'fonda' })).toMatchObject({ ok: true }); await respira(200); return { r, alba, soci, socio: Object.fromEntries(soci) as Record<string, Linea & { gettone: string }> };
}

describe('fondare', () => {
  test('servono livello, carta, quattro firme e Aurei; poi tutti sono dentro, anche nell’altro canale', async () => {
    const r = regno(), alba = await persona(r, 'Alba', V1, F.livello - 1), soci: [string, Linea][] = []; for (const [i, n] of NOMI.slice(0, 5).entries()) soci.push([n, await persona(r, n, i % 2 ? V2 : V1, 3)]);
    expect(await prepara(alba)).toMatchObject({ ok: false, motivo: 'compagnia.livello', dati: { n: F.livello } }); di('Alba').livello = F.livello;
    expect(await fa(alba, { azione: 'fonda' })).toMatchObject({ ok: false, motivo: 'compagnia.senza_carta' }); expect(await prepara(alba)).toMatchObject({ ok: true }); expect(await prepara(alba, 'Altri', 'ALTR')).toMatchObject({ motivo: 'compagnia.carta_gia' });
    await firmano(alba, soci.slice(0, 3)); expect(await fa(alba, { azione: 'fonda' })).toMatchObject({ ok: false, motivo: 'compagnia.poche_firme' }); expect(di('Alba').g!.stato.aurei).toBe(RICCO);
    await firmano(alba, soci.slice(3, 4)); expect(ultimo(alba).carta!.firme).toHaveLength(F.firme); expect(await fa(alba, { azione: 'firma', nome: 'Fulvia' })).toMatchObject({ motivo: 'compagnia.firme_piene' });
    di('Alba').g!.stato.aurei = F.costo - 1; expect(await fa(alba, { azione: 'fonda' })).toMatchObject({ ok: false, motivo: 'aurei' }); di('Alba').g!.stato.aurei = F.costo + 7;
    expect(await fa(alba, { azione: 'fonda' })).toMatchObject({ ok: true }); expect(di('Alba').g!.stato.aurei).toBe(7);
    expect(mia(alba)).toMatchObject({ nome: 'Lupi del Nord', sigla: 'LUPI', grado: 0, quanti: 5, massimo: 30, capo: 'Alba' }); expect(mia(soci[1]![1])).toMatchObject({ grado: 6, quanti: 5 }); expect(detti(soci[1]![1])).toContain('fondata');
    for (const n of ['Alba', 'Bruna', 'Cleto']) expect(di(n).compagnia).toMatchObject({ sigla: 'LUPI', stendardo: S1 }); expect(di('Fulvia').compagnia).toBeUndefined();
  });
  test('doppio clic: una Compagnia e un pagamento soli', async () => {
    const r = regno(), alba = await persona(r, 'Alba'), soci: [string, Linea][] = []; for (const n of NOMI.slice(0, 4)) soci.push([n, await persona(r, n)]); await prepara(alba); await firmano(alba, soci);
    alba.invia({ t: 'compagnia', op: 'x1', azione: 'fonda' }); alba.invia({ t: 'compagnia', op: 'x1', azione: 'fonda' }); alba.invia({ t: 'compagnia', op: 'x2', azione: 'fonda' }); await respira(500); expect(di('Alba').g!.stato.aurei).toBe(RICCO - F.costo); expect(mia(alba).quanti).toBe(5);
  });
  test('due che vogliono lo stesso nome insieme: uno solo; e contano come uguali maiuscole, accenti e spazi', async () => {
    const r = regno(), a = await persona(r, 'Alba'), b = await persona(r, 'Bruna', V2); a.invia({ t: 'compagnia', op: 'a', azione: 'prepara', nome: 'Città Alta', sigla: 'ALTA', stendardo: S1 }); b.invia({ t: 'compagnia', op: 'b', azione: 'prepara', nome: 'CITTA-ALTA', sigla: 'CITA', stendardo: S1 }); await respira(400);
    const e = [a, b].map((l) => esito(l)!); expect(e.filter((x) => x.ok)).toHaveLength(1); expect(e.find((x) => !x.ok)!.motivo).toBe('compagnia.nome_preso'); const perde = e[0]!.ok ? b : a, vince = perde === a ? b : a;
    expect(await prepara(perde, 'Nuova', e[0]!.ok ? 'alta' : 'cita')).toMatchObject({ motivo: 'compagnia.sigla_presa' }); expect(await fa(vince, { azione: 'strappa' })).toMatchObject({ ok: true }); expect(await prepara(perde, 'città alta', 'ALTA')).toMatchObject({ ok: true });
  });
  test('cinque domande di firma aperte: alla quarta firma le altre se ne vanno, la quinta non entra, e in Compagnia sono cinque', async () => {
    const r = regno(), alba = await persona(r, 'Alba'), soci: Linea[] = []; await prepara(alba); for (const [i, n] of NOMI.slice(0, 5).entries()) { soci.push(await persona(r, n, i % 2 ? V2 : V1)); expect(await fa(alba, { azione: 'firma', nome: n })).toMatchObject({ ok: true }); } const id = soci.map((l) => ultimo(l).inviti[0]!.id);
    for (const i of [0, 1, 2]) expect(await fa(soci[i]!, { azione: 'accetta', id: id[i] })).toMatchObject({ ok: true }); await Promise.all([3, 4].map((i) => soci[i]!.invia({ t: 'compagnia', op: 'q' + i, azione: 'accetta', id: id[i] }))); await respira(600); const e = [esito(soci[3]!, 'q3')!, esito(soci[4]!, 'q4')!]; expect(e.filter((x) => x.ok)).toHaveLength(1);
    expect(ultimo(alba).carta!.firme).toHaveLength(F.firme); for (const l of soci) expect(ultimo(l).inviti).toEqual([]); expect(await fa(alba, { azione: 'fonda' })).toMatchObject({ ok: true }); await respira(300); expect(mia(alba).quanti).toBe(5); expect(soci.filter((l) => ultimo(l).mia)).toHaveLength(4);
  });
  test('quaranta che accettano insieme: mai più di quattro firme, mai più di trenta membri', async () => {
    const { r, alba } = await fondata(), a = r.COMPAGNIE.getByName('tutto'), sql = (a as unknown as { sql(t: string, ...v: unknown[]): Record<string, number>[] }).sql.bind(a), chi = (n: string) => ({ nome: n, regno: 'solenne' as const, livello: 40, classe: 'ninja' as const }), id = mia(alba).id, tanti = Array.from({ length: 40 }, (_, i) => 'Finto' + 'abcdefghijklmnopqrstuvwxyzabcdefghijklmnop'[i] + (i > 25 ? 'x' : '')), chiave = (n: string) => n.toLowerCase();
    const apri = (genere: string, di: string) => tanti.map((n) => sql('INSERT INTO invito (chi, genere, di, da, scade) VALUES (?, ?, ?, ?, ?) RETURNING id', chiave(n), genere, di, 'Alba', Date.now() + 1e7)[0]!.id!), tutti = (ids: number[]) => Promise.all(tanti.map((n, i) => a.comando(chi(n), { t: 'compagnia', op: 'x', azione: 'accetta', id: ids[i] })));
    // per una carta
    await a.comando(chi('Zeno'), { t: 'compagnia', op: 'x', azione: 'prepara', nome: 'Orsi', sigla: 'ORSI', stendardo: S1 }); const f = await tutti(apri('firma', 'zeno')); expect(f.filter((x) => x.ok)).toHaveLength(F.firme); expect(sql("SELECT COUNT(*) AS n FROM firma WHERE carta = 'zeno'")[0]!.n).toBe(F.firme); expect(sql("SELECT COUNT(*) AS n FROM invito WHERE genere = 'firma'")[0]!.n).toBe(0);
    expect(await a.fonda(chi('Zeno'), 'f1')).toEqual({ ok: true }); const orsi = sql("SELECT id FROM compagnia WHERE sigla = 'ORSI'")[0]!.id!; expect(sql('SELECT COUNT(*) AS n FROM membro WHERE id = ?', orsi)[0]!.n).toBe(5);
    // per una Compagnia che ne ha già cinque: quattro dei quaranta sono degli Orsi, ne entrano venticinque
    const e = await tutti(apri('entra', String(id))); expect(e.filter((x) => x.ok)).toHaveLength(25); expect(e.filter((x) => x.motivo === 'compagnia.piena')).toHaveLength(11); expect(sql('SELECT COUNT(*) AS n FROM membro WHERE id = ?', id)[0]!.n).toBe(30);
    // e nemmeno accogliendo una richiesta
    sql('INSERT INTO richiesta VALUES (?, ?, ?, 40, ?, ?, ?)', 'ultimo', id, 'Ultimo', 'ninja', Date.now(), Date.now() + 1e7); expect(await fa(alba, { azione: 'accogli', nome: 'Ultimo' })).toMatchObject({ ok: false, motivo: 'compagnia.piena' });
  });
  test('la fondazione pagata si ricorda per sempre: niente rimborso dopo mesi, nemmeno a chi l’ha sciolta; un no vecchio si riguarda', async () => {
    const { r, alba } = await fondata(), a = r.COMPAGNIE.getByName('tutto'), sql = (a as unknown as { sql(t: string, ...v: unknown[]): Record<string, string>[] }).sql.bind(a), io = { nome: 'Alba', regno: 'solenne' as const, livello: 40, classe: 'guerriero' as const }, [q] = sql('SELECT id FROM fatta'); sql('INSERT INTO fatta VALUES (?, ?, ?)', 'vecchio', '{"ok":false,"motivo":"compagnia.poche_firme"}', Date.now());
    tra(90 * 86_400_000); await a.entra(io, false); expect(sql('SELECT id FROM fatta').map((x) => x.id)).toEqual([q!.id]); expect(await a.fonda(io, q!.id!)).toEqual({ ok: true }); await a.comando(io, { t: 'compagnia', op: 'x', azione: 'sciogli' }); tra(90 * 86_400_000); expect(await a.fonda(io, q!.id!)).toEqual({ ok: true }); expect((await a.entra(io, false)).mia).toBeNull(); void alba;
  });
  test('nomi brutti, riservati o fuori misura; parole coperte nel motto', async () => {
    const r = regno(), a = await persona(r, 'Alba'); for (const [n, s, m] of [['Ab', 'LUPI', 'compagnia.nome'], ['Lupi123', 'LUPI', 'compagnia.nome'], ['Un nome davvero lungo', 'LUPI', 'compagnia.nome'], ['Лупи', 'LUPI', 'compagnia.nome'], ['Lupi', 'LUP', 'compagnia.sigla'], ['Lupi', 'LÙPI', 'compagnia.sigla'], ['Lupi', '1234', 'compagnia.sigla'], ['Cazzoni', 'LUPI', 'nome_vietato'], ['Moderatore', 'LUPI', 'nome_riservato']] as const) expect(await prepara(a, n, s), n + s).toMatchObject({ ok: false, motivo: m });
    expect(await fa(a, { azione: 'prepara', nome: 'Lupi', sigla: 'LUPI', stendardo: [0, 1, 0, 3, 1, 3] })).toMatchObject({ ok: false }); expect(await fa(a, { azione: 'prepara', nome: "Lupi  dell'Alba", sigla: 'lupi', testo: 'che cazzo', stendardo: S1 })).toMatchObject({ ok: true }); expect(ultimo(a).carta).toMatchObject({ nome: "Lupi dell'Alba", sigla: 'LUPI', motto: 'che *****' });
  });
  test('la zona cade dopo aver preso gli Aurei: rientrando la Compagnia c’è, pagata una volta', async () => {
    let ferma = false; const r = regno({ rete: (che) => (ferma && che === 'compagnie.fonda:risposta' ? new Promise(() => {}) : undefined) }), alba = await persona(r, 'Alba'), soci: [string, Linea][] = []; for (const n of NOMI.slice(0, 4)) soci.push([n, await persona(r, n, V2)]); await prepara(alba); await firmano(alba, soci);
    ferma = true; alba.invia({ t: 'compagnia', op: 'k', azione: 'fonda' }); await respira(300); expect(di('Alba').g!.stato.aurei).toBe(RICCO - F.costo); expect(alba.eventi.some((e) => e.t === 'esito' && e.op === 'k')).toBe(false); ferma = false;
    const z = r.cade(V1); await respira(300); const l = await dentro(z, 'Alba', alba.gettone); await respira(400); expect(di('Alba').g!.stato.aurei).toBe(RICCO - F.costo); expect(mia(l)).toMatchObject({ sigla: 'LUPI', grado: 0, quanti: 5 });
  });
  test('l’archivio non risponde: gli Aurei restano in sospeso e poi o la Compagnia nasce o tornano', async () => {
    let guasto = false; const r = regno({ rete: (che) => { if (guasto && che === 'compagnie.fonda') throw new Error('giù'); } }), alba = await persona(r, 'Alba'), soci: [string, Linea][] = []; for (const n of NOMI.slice(0, 4)) soci.push([n, await persona(r, n)]); await prepara(alba); await firmano(alba, soci);
    guasto = true; alba.invia({ t: 'compagnia', op: 'k', azione: 'fonda' }); await respira(300); expect(di('Alba').g!.stato.aurei).toBe(RICCO - F.costo);
    // intanto uno di quelli che avevano firmato non è più libero: quando l'archivio torna la risposta è no
    const arch = r.COMPAGNIE.getByName('tutto') as unknown as { sql(t: string): unknown }; arch.sql("DELETE FROM firma WHERE nome = 'Bruna'"); guasto = false; r.zone.get(V1)!.compagnie.batte(); await respira(300);
    expect(di('Alba').g!.stato.aurei).toBe(RICCO); expect(esito(alba, 'k')).toMatchObject({ ok: false, motivo: 'compagnia.poche_firme' });
  });
  test('la carta scade: nome e firme tornano liberi', async () => {
    const r = regno(), a = await persona(r, 'Alba'), b = await persona(r, 'Bruna'); await prepara(a); await firmano(a, [['Bruna', b]]); tra(DATI.compagnie.semplice.cartaGiorni * 86_400_000 + 1000);
    expect(await prepara(b)).toMatchObject({ ok: true }); expect(await fa(a, { azione: 'fonda' })).toMatchObject({ motivo: 'compagnia.senza_carta' });
  });
});

describe('inviti e uscite', () => {
  test('invito in un altro canale, doppio, rifiutato, accettato due volte', async () => {
    const { r, alba } = await fondata(), f = await persona(r, 'Fulvia', V2), g = await persona(r, 'Gisa');
    expect(await fa(alba, { azione: 'invita', nome: 'fulvia' })).toMatchObject({ ok: true, motivo: 'compagnia.invitato' }); expect(ultimo(f)).toMatchObject({ nuovo: ultimo(f).inviti[0]!.id, inviti: [{ genere: 'entra', nome: 'Lupi del Nord', da: 'Alba', quanti: 5 }] });
    expect(await fa(alba, { azione: 'invita', nome: 'Fulvia' })).toMatchObject({ motivo: 'compagnia.gia_invitato' }); const id = ultimo(f).inviti[0]!.id; expect(await fa(g, { azione: 'accetta', id })).toMatchObject({ motivo: 'compagnia.invito_scaduto' });   // un invito vale solo per chi l'ha ricevuto
    await fa(f, { azione: 'rifiuta', id }); expect(detti(alba)).toContain('rifiutato'); expect(await fa(alba, { azione: 'invita', nome: 'Fulvia' })).toMatchObject({ motivo: 'sociale.rifiutato_da_poco' }); tra(21_000);
    expect(await fa(alba, { azione: 'invita', nome: 'Fulvia' })).toMatchObject({ ok: true }); const id2 = ultimo(f).inviti[0]!.id; expect(await fa(f, { azione: 'accetta', id: id2 })).toMatchObject({ ok: true, motivo: 'compagnia.sei_dentro' }); expect(await fa(f, { azione: 'accetta', id: id2 })).toMatchObject({ ok: false });
    expect(mia(f)).toMatchObject({ grado: 7, quanti: 6 }); expect(mia(alba).quanti).toBe(6); expect(di('Fulvia').compagnia!.sigla).toBe('LUPI'); expect(await fa(alba, { azione: 'invita', nome: 'Fulvia' })).toMatchObject({ motivo: 'compagnia.gia_dentro' }); expect(await fa(alba, { azione: 'invita', nome: 'Nessuno' })).toMatchObject({ motivo: 'compagnia.non_collegato' });
  });
  test('chi ha bloccato o non vuole inviti non ne riceve', async () => {
    const { r, alba } = await fondata(), f = await persona(r, 'Fulvia', V2), g = await persona(r, 'Gisa', V2); f.invia({ t: 'richieste', cosa: 'compagnia', da: 'nessuno' }); g.invia({ t: 'ignora', op: 'ig', nome: 'Alba', si: true }); await respira(200);
    for (const n of ['Fulvia', 'Gisa']) expect(await fa(alba, { azione: 'invita', nome: n })).toMatchObject({ ok: false, motivo: 'sociale.non_accetta' }); expect(ultimo(f).inviti).toEqual([]);
  });
  test('il Capitano non esce finché ci sono altri; passa il comando; l’ultimo che esce la scioglie e il nome torna libero', async () => {
    const { alba, soci, socio } = await fondata(); expect(await fa(alba, { azione: 'esci' })).toMatchObject({ ok: false, motivo: 'compagnia.passa_il_comando' });
    expect(await fa(socio.Bruna!, { azione: 'comando', nome: 'Bruna' })).toMatchObject({ motivo: 'compagnia.non_puoi' }); expect(await fa(alba, { azione: 'comando', nome: 'Cleto' })).toMatchObject({ ok: true }); expect(mia(socio.Cleto!).grado).toBe(0); expect(mia(alba)).toMatchObject({ grado: 1, capo: 'Cleto' });
    expect(await fa(alba, { azione: 'esci' })).toMatchObject({ ok: true }); expect(ultimo(alba).mia).toBeNull(); expect(di('Alba').compagnia).toBeUndefined(); for (const [n, l] of soci) if (n !== 'Cleto') await fa(l, { azione: 'esci' }); expect(mia(socio.Cleto!).quanti).toBe(1);
    expect(await fa(socio.Cleto!, { azione: 'esci' })).toMatchObject({ ok: true, motivo: 'compagnia.e_sciolta' }); expect(await prepara(alba)).toMatchObject({ ok: true });
  });
  test('sciogliere: tutti lo sanno, in ogni canale', async () => {
    const { alba, socio } = await fondata(); expect(await fa(socio.Cleto!, { azione: 'sciogli' })).toMatchObject({ motivo: 'compagnia.non_puoi' }); expect(await fa(alba, { azione: 'sciogli' })).toMatchObject({ ok: true }); for (const l of Object.values(socio)) { expect(ultimo(l).mia).toBeNull(); expect(detti(l)).toContain('sciolta'); } expect(di('Cleto').compagnia).toBeUndefined();
  });
  test('la Compagnia piena non accoglie nessuno', async () => {
    const { r, alba } = await fondata(), f = await persona(r, 'Fulvia'); await fa(alba, { azione: 'invita', nome: 'Fulvia' }); const arch = r.COMPAGNIE.getByName('tutto') as unknown as { sql(t: string, ...v: unknown[]): unknown }; for (let i = 5; i < 30; i++) arch.sql('INSERT INTO membro VALUES (?, 1, ?, 10, ?, 6, 0, 0)', 'finto' + i, 'Finto' + i, 'ninja');
    expect(await fa(f, { azione: 'accetta', id: ultimo(f).inviti[0]!.id })).toMatchObject({ ok: false, motivo: 'compagnia.piena' }); expect(di('Fulvia').compagnia).toBeUndefined();
  });
});

describe('gradi e permessi', () => {
  test('Capitano assente (docs/12): avviso a 45 giorni, a 60 il comando va al Vice più attivo; senza un Vice che gioca non cambia niente', async () => {
    const { r } = await fondata(), a = r.COMPAGNIE.getByName('tutto'), sql = (a as unknown as { sql(t: string, ...v: unknown[]): unknown }).sql.bind(a), entra = async (nome: string) => (await a.entra({ nome, regno: 'solenne', livello: 20, classe: 'ninja' }, false)).mia!, G = 86_400_000;
    for (const z of r.zone.keys()) r.cade(z); await respira(200); (a as unknown as { online(): unknown }).online = async () => []; const visto = (nome: string, giorni: number) => sql('UPDATE membro SET visto = ? WHERE nome = ?', Date.now() - giorni * G, nome);
    visto('Alba', 44.9); expect((await entra('Ennio')).assenza).toBeUndefined(); visto('Alba', 45.5); expect((await entra('Ennio')).assenza).toEqual({ giorni: 45 });
    visto('Alba', 70); expect(await entra('Ennio')).toMatchObject({ capo: 'Alba', assenza: { giorni: 70 } });   // nessun Vice
    sql("UPDATE membro SET grado = 1 WHERE nome IN ('Bruna', 'Cleto')"); visto('Bruna', 65); visto('Cleto', 61); expect((await entra('Ennio')).capo).toBe('Alba');   // due Vice, ma non giocano più nemmeno loro
    visto('Alba', 50); visto('Bruna', 9); visto('Cleto', 3); expect((await entra('Ennio')).assenza).toEqual({ giorni: 50, a: 'Cleto', tra: 10 }); visto('Alba', 59.9); expect((await entra('Ennio')).capo).toBe('Alba');
    (a as unknown as { online(): unknown }).online = async () => [{ nome: 'Alba', zona: V1, livello: 40 }]; visto('Alba', 61); expect(await entra('Ennio')).toMatchObject({ capo: 'Alba' }); expect((await entra('Ennio')).assenza).toBeUndefined();   // collegata da sempre: non è assente
    (a as unknown as { online(): unknown }).online = async () => { throw new Error('giù'); }; visto('Alba', 61); expect((await entra('Ennio')).capo).toBe('Alba'); (a as unknown as { online(): unknown }).online = async () => [];   // non si sa chi c'è: si aspetta
    const dopo = await entra('Ennio'); expect(dopo.capo).toBe('Cleto'); expect(dopo.assenza).toBeUndefined(); expect((await entra('Cleto')).grado).toBe(0); expect((await entra('Alba')).grado).toBe(1); expect((await entra('Bruna')).grado).toBe(1);
  });
  test('ogni permesso lo decide il server', async () => {
    const { r, alba, socio } = await fondata(), { Bruna: b, Cleto: c, Dalia: d } = socio as Record<'Bruna' | 'Cleto' | 'Dalia', Linea>; await persona(r, 'Fulvia');
    for (const q of [{ azione: 'invita', nome: 'Fulvia' }, { azione: 'espelli', nome: 'Dalia' }, { azione: 'messaggio', testo: 'ciao' }, { azione: 'motto', testo: 'x' }, { azione: 'stendardo', stendardo: S2 }, { azione: 'grado', nome: 'Dalia', grado: 1 }, { azione: 'gradi', grado: 6, puo: ['espellere'] }, { azione: 'vetrina', vetrina: null }, { azione: 'accogli', nome: 'Fulvia' }] as Omit<C, 't' | 'op'>[]) expect(await fa(b, q), q.azione).toMatchObject({ ok: false, motivo: 'compagnia.non_puoi' });
    expect(await fa(alba, { azione: 'grado', nome: 'Bruna', grado: 1 })).toMatchObject({ ok: true }); expect(mia(b).grado).toBe(1); expect(await fa(b, { azione: 'espelli', nome: 'Alba' })).toMatchObject({ motivo: 'compagnia.grado_alto' }); await fa(alba, { azione: 'grado', nome: 'Cleto', grado: 1 }); expect(await fa(b, { azione: 'espelli', nome: 'Cleto' })).toMatchObject({ motivo: 'compagnia.grado_alto' });
    expect(await fa(b, { azione: 'messaggio', testo: 'Stasera alle nove, cazzo' })).toMatchObject({ ok: true }); expect(mia(d).messaggio).toMatchObject({ testo: 'Stasera alle nove, *****', da: 'Bruna' });
    expect(await fa(alba, { azione: 'grado', nome: 'Dalia', grado: 3 })).toMatchObject({ ok: false }); expect(await fa(alba, { azione: 'grado', nome: 'Dalia', grado: 0 })).toMatchObject({ ok: false }); expect(await fa(alba, { azione: 'gradi', grado: 3, puo: ['invitare'], testo: 'Moderatore' })).toMatchObject({ motivo: 'nome_riservato' });
    expect(await fa(alba, { azione: 'gradi', grado: 3, puo: ['invitare', 'invitare'], testo: 'Scout' })).toMatchObject({ ok: true }); await fa(alba, { azione: 'grado', nome: 'Dalia', grado: 3 }); expect(mia(d).gradi[3]).toEqual({ nome: 'Scout', puo: ['invitare'] }); expect(await fa(d, { azione: 'invita', nome: 'Fulvia' })).toMatchObject({ ok: true });
    await fa(alba, { azione: 'gradi', grado: 3, puo: [], testo: '' }); expect(mia(d)).toMatchObject({ grado: 6 }); expect(await fa(alba, { azione: 'gradi', grado: 0, puo: [] })).toMatchObject({ ok: false }); expect(await fa(alba, { azione: 'stendardo', stendardo: S2 })).toMatchObject({ ok: true }); expect(di('Cleto').compagnia!.stendardo).toEqual(S2); expect(c.eventi.length).toBeGreaterThan(0);
  });
  test('espulso mentre gioca in un altro canale: lo sa subito, perde chat e stemma; e non gli serve un invito vecchio', async () => {
    const { alba, socio } = await fondata(), c = socio.Cleto!; expect(await fa(alba, { azione: 'espelli', nome: 'Cleto' })).toMatchObject({ ok: true }); expect(ultimo(c).mia).toBeNull(); expect(detti(c)).toContain('sei_fuori'); expect(di('Cleto').compagnia).toBeUndefined();
    alba.invia({ t: 'chat', canale: 'compagnia', testo: 'solo noi' }); await respira(450); expect(letti(c)).toEqual([]); c.invia({ t: 'chat', canale: 'compagnia', testo: 'ci sono?' }); await respira(450); expect(letti(alba)).toEqual(['Alba: solo noi']); expect(esito(c, 'chat')).toMatchObject({ ok: false, motivo: 'compagnia.nessuna' });
  });
  test('espulso mentre è scollegato: rientrando non ha più niente', async () => {
    const { r, alba, socio } = await fondata(), c = socio.Cleto!; c.cade(4101 as number); tra(31_000); await respira(400); expect(di('Cleto')).toBeUndefined(); expect(await fa(alba, { azione: 'espelli', nome: 'Cleto' })).toMatchObject({ ok: true });
    const l = await dentro(r.zone.get(V2)!, 'Cleto', c.gettone); await respira(300); expect(ultimo(l).mia).toBeNull(); expect(di('Cleto').compagnia).toBeUndefined();
  });
});

describe('chat, elenco, vetrina', () => {
  test('la chat arriva in tutti i canali, una volta, coperta; mai a chi ha bloccato', async () => {
    const { r, alba, socio } = await fondata(); await persona(r, 'Fulvia'); socio.Ennio!.invia({ t: 'ignora', op: 'ig', nome: 'Alba', si: true }); await respira(100); alba.invia({ t: 'chat', canale: 'compagnia', testo: 'ciao cazzo' }); await respira(300);
    for (const l of [alba, socio.Bruna!, socio.Cleto!]) expect(letti(l)).toEqual(['Alba: ciao *****']); expect(letti(socio.Ennio!)).toEqual([]);
  });
  test('chi è in silenzio non scrive né in chat né nel messaggio del giorno', async () => { const { r, alba } = await fondata(); for (const z of r.zone.values()) z.silenzia([...(r.env.CONTO as { m: Map<string, unknown> }).m.keys()][0]!, Date.now() + 1e7); expect(await fa(alba, { azione: 'messaggio', testo: 'ciao' })).toMatchObject({ ok: false, motivo: 'compagnia.muto' }); expect(mia(alba).messaggio).toBeUndefined(); });
  test('l’elenco dice chi è collegato e dove, e quando se n’è andato chi non c’è', async () => {
    const { alba, socio } = await fondata(); socio.Cleto!.cade(); tra(31_000); await respira(400); const via = Date.now(); tra(3 * 3_600_000); for (const z of [1]) void z; const e = await fa(alba, { azione: 'stato' }), m = (e.dati as { membri: { nome: string; collegato: boolean; visto: number; canale?: number; grado: number }[] }).membri;
    expect(m.map((x) => x.nome)[0]).toBe('Alba'); expect(m).toHaveLength(5); const c = m.find((x) => x.nome === 'Cleto')!; expect(c.collegato).toBe(false); expect(Math.abs(c.visto - via / 1000)).toBeLessThan(5);
  });
  test('vetrina: si cerca, si chiede, si accoglie; tre richieste al massimo, e il livello conta', async () => {
    const { r, alba } = await fondata(), f = await persona(r, 'Fulvia', V2, 20), g = await persona(r, 'Gisa', V2, 5), v = { testo: 'Cerchiamo cazzo', stile: 'attiva', orario: 'sera', lingua: 'it', livello: 10 };
    expect((await fa(f, { azione: 'cerca' })).dati).toMatchObject({ righe: [] }); expect(await fa(f, { azione: 'chiedi', id: 1 })).toMatchObject({ motivo: 'compagnia.non_cerca' }); expect(await fa(alba, { azione: 'vetrina', vetrina: { ...v, stile: 'boh' } })).toMatchObject({ ok: false }); expect(await fa(alba, { azione: 'vetrina', vetrina: v })).toMatchObject({ ok: true });
    expect((await fa(f, { azione: 'cerca', testo: 'nord' })).dati).toMatchObject({ righe: [{ id: 1, sigla: 'LUPI', quanti: 5, vetrina: { testo: 'Cerchiamo *****' } }] }); expect((await fa(f, { azione: 'cerca', testo: 'gatti' })).dati).toMatchObject({ righe: [] }); expect(await fa(g, { azione: 'chiedi', id: 1 })).toMatchObject({ motivo: 'compagnia.livello_cercato' });
    expect(await fa(f, { azione: 'chiedi', id: 1 })).toMatchObject({ ok: true }); expect(await fa(f, { azione: 'chiedi', id: 1 })).toMatchObject({ motivo: 'compagnia.gia_chiesto' }); expect(mia(alba).richieste).toBe(1); expect((await fa(alba, { azione: 'stato' })).dati).toMatchObject({ richieste: [{ nome: 'Fulvia', livello: 20 }] });
    f.cade(); tra(31_000); await respira(400); expect(await fa(alba, { azione: 'accogli', nome: 'Fulvia' })).toMatchObject({ ok: true }); expect(await fa(alba, { azione: 'accogli', nome: 'Fulvia' })).toMatchObject({ motivo: 'compagnia.richiesta_scaduta' }); const l = await dentro(r.zone.get(V2)!, 'Fulvia', f.gettone); await respira(300); expect(mia(l)).toMatchObject({ grado: 7, quanti: 6 });
  });
});

describe('quando qualcosa si ferma', () => {
  test('tutto resta quando sono tutti scollegati; lo stemma c’è già all’ingresso', async () => {
    let muto = false; const { r, alba, soci } = await fondata({ rete: (che) => (muto && che === 'compagnie.entra' ? new Promise(() => {}) : undefined) }); for (const [, l] of soci) l.cade(); alba.cade(); tra(31_000); await respira(500); expect(tutte()).toHaveLength(0); tra(20 * 86_400_000);
    muto = true; const l = await dentro(r.zone.get(V1)!, 'Alba', alba.gettone); expect(fatti(l)).toHaveLength(0); expect(di('Alba').compagnia).toMatchObject({ sigla: 'LUPI' });   // l'archivio non ha ancora risposto
    muto = false; for (let i = 0; i < 8; i++) { tra(5000); await respira(450); } expect(mia(l)).toMatchObject({ grado: 0, quanti: 5 });
  });
  test('la zona cade: chi rientra ritrova la sua Compagnia e la chat', async () => {
    const { r, alba, socio } = await fondata(); await respira(100); const z = r.cade(V1); await respira(200); const l = await dentro(z, 'Alba', alba.gettone); await respira(300); expect(mia(l).sigla).toBe('LUPI'); tra(2000); l.invia({ t: 'chat', canale: 'compagnia', testo: 'eccomi' }); await respira(300); expect(letti(socio.Cleto!)).toContain('Alba: eccomi');
  });
  test('una notizia vecchia arrivata tardi non copre quella nuova', async () => { const { r, alba } = await fondata(), v = ultimo(alba), { t: _, ...vecchia } = v; r.zone.get(V1)!.compagnie.arriva([{ a: ['alba'], vista: { ...vecchia, n: vecchia.n - 1, mia: null } }]); await respira(200); expect(di('Alba').compagnia?.sigla).toBe('LUPI'); });
  test('il personaggio cancellato lascia il comando al più alto in grado; e chi nasce con il suo nome non eredita niente', async () => {
    const { r, alba, socio } = await fondata(), arch = r.COMPAGNIE.getByName('tutto'); expect(await arch.comanda('Alba')).toBe(true); await fa(alba, { azione: 'grado', nome: 'Ennio', grado: 1 }); await arch.cancellato('Alba', 'solenne'); await respira(450); expect(mia(socio.Ennio!)).toMatchObject({ grado: 0, quanti: 4 }); expect(await arch.comanda('Alba')).toBe(false);
    expect((await arch.entra({ nome: 'Bruna', regno: 'solenne', livello: 1, classe: 'ninja' }, true)).mia).toBeNull(); await respira(450); expect(mia(socio.Ennio!).quanti).toBe(3);
  });
  test('sussurri "solo da amici" e la propria Compagnia, anche da un altro canale', async () => {
    const { r, alba, socio } = await fondata(); const f = await persona(r, 'Fulvia', V2); alba.invia({ t: 'richieste', cosa: 'sussurri', da: 'amici' }); await respira(100); f.invia({ t: 'chat', canale: 'privato', a: 'Alba', testo: 'no' }); socio.Cleto!.invia({ t: 'chat', canale: 'privato', a: 'Alba', testo: 'si' }); await respira(300);
    expect(alba.eventi.flatMap((e) => (e.t === 'chat' && e.canale === 'privato' ? [e.testo] : []))).toEqual(['si']); expect(eroe('Alba', accese[0])).toBeDefined();
  });
});
