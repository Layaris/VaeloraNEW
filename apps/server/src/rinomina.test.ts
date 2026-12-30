// Cambiare nome e cancellare un personaggio visti dagli altri: Compagnia, amici, ignorati, nomi riservati, e la macchina che cade a metà (docs/29, 183 e 184). La cancellazione è accesa dal 30/12/2026, il cambio di nome no: sarà un oggetto del negozio. Ogni prova parte da spenti e accende quello che le serve.
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Comando, Evento, StatoCompagnia } from '@vaelora/protocol';
import { accendiPiazza, accendiVillaggio, DATI } from '@vaelora/shared';
import { CHIUSURA } from '@vaelora/sim/src/codifica/index.ts';
import { accese, cosa, dai, dentro, linea, regno, respira, tra } from './banco-prova.ts';
import { impronta } from './impronte.ts';

const R = DATI.regole.cambioNome, CANCELLA = DATI.regole.cancellazione, GIORNO = 86_400_000, V1 = 'valle_lumeria/1', V2 = 'valle_lumeria/2';
beforeEach(() => { CANCELLA.approvato = false; }); afterEach(() => { accendiVillaggio(); R.approvato = false; CANCELLA.approvato = true; });
/** in qualunque zona giochi */ const eroe = (nome: string) => accese.flatMap((s) => [...s.mondo.giocatori.values()]).find((g) => g.nome === nome)!;
type Linea = Awaited<ReturnType<typeof dentro>>; type Sql = { sql(t: string, ...v: unknown[]): Record<string, any>[] };
const esce = async (l: Linea) => { l.cade(CHIUSURA.esco); await respira(300); }, amici = (l: Linea) => l.eventi.flatMap((e) => (e.t === 'amici' ? [e] : [])).at(-1) as Extract<Evento, { t: 'amici' }> | undefined;
/** Aria con roba e Aurei, uscita dal gioco */
async function conAria(o: Parameters<typeof regno>[0] = {}) {
  const r = regno(o), z = r.zona(), g = await r.ospite('aria'), l = await dentro(z, 'Aria', g); dai('Aria', 'di-Aria'); eroe('Aria').g!.stato.aurei = 500; await esce(l);
  return { r, z, g, cambia: (nuovo: string, nome = 'Aria', chi = g) => r.chiama('rinomina', { nome, nuovo }, chi), conto: () => r.chiama('conto', {}, g), nomi: async () => (await r.chiama('conto', {}, g)).personaggi.map((p: any) => p.nome).sort().join() as string, sveglia: () => r.conto(g).alarm(), quando: () => (r.conto(g) as unknown as { ctx: { storage: { getAlarm(): Promise<number | null> } } }).ctx.storage.getAlarm() };
}
/** guasta una chiamata a un oggetto vero: finché `rotto`, non risponde */
function rompi(oggetto: object, metodo: string) { const o = oggetto as Record<string, (...x: unknown[]) => unknown>, vero = o[metodo]!.bind(o), s = { rotto: true, volte: 0 }; o[metodo] = async (...x: unknown[]) => { s.volte++; if (s.rotto) throw new Error('non risponde'); return vero(...x); }; return s; }

describe('cambiare nome', () => {
  test('spento: il server risponde come se non ci fosse, il conto non ne parla e nessuno viene svegliato', async () => {
    expect(R.approvato).toBe(false); const d = await conAria(), p = d.r.env.PRESENZE as { m: Map<string, unknown> }; expect(await d.cambia('Alba')).toMatchObject({ stato: 404, motivo: 'niente_qui' }); expect(await d.r.conto(d.g).rinomina(await impronta(d.g.slice(22)), 'Aria', 'Alba')).toMatchObject({ ok: false });
    const c = await d.conto(); expect(c.cambioNome).toBeUndefined(); expect(c.personaggi[0].rinominaFino).toBeUndefined(); const l = await dentro(d.z, 'Aria', d.g); await esce(l); expect([...p.m.keys()]).not.toContain('nomi'); expect(await d.quando()).toBeNull(); expect((d.r.conto(d.g) as unknown as Sql).sql('SELECT 1 FROM nascita')).toEqual([]);
  }, 30_000);
  test('cambia tutto insieme: entra col nome nuovo, con le sue cose, e il registro torna', async () => {
    R.approvato = true; const d = await conAria(), prima = await d.conto(); expect(prima.cambioNome).toEqual({ volte: R.volte, giorni: R.entroGiorni }); expect(prima.personaggi[0].rinominaFino).toBeGreaterThan(Date.now());
    const f = await d.cambia('Alba'); expect(f).toMatchObject({ stato: 200, ok: true, nome: 'Alba' }); expect(f.riservatoFino - Date.now()).toBe(R.riservatoGiorni * GIORNO); expect(await d.nomi()).toBe('Alba'); expect(await d.r.conto(d.g).controlla()).toEqual([]);
    const l = await dentro(d.z, 'Alba', d.g); expect(l.chiuso).toBeNull(); const st = eroe('Alba').g!.stato; expect(st.aurei).toBe(500); expect(st.borsa.some((x) => x?.uid === 'di-Aria')).toBe(true); expect(await d.r.conto(d.g).controlla()).toEqual([]); await esce(l);
    expect(await d.cambia('Alma', 'Alba')).toMatchObject({ motivo: 'nome_gia_cambiato' }); expect((await d.conto()).personaggi[0].rinominaFino).toBeUndefined(); expect(await d.quando()).toBeNull();
  }, 30_000);
  test('solo nei primi giorni, e non mentre gioca', async () => {
    R.approvato = true; const d = await conAria(), l = await dentro(d.z, 'Aria', d.g); expect(await d.cambia('Alba')).toMatchObject({ motivo: 'in_gioco' }); await esce(l); tra(R.entroGiorni * GIORNO); expect(await d.cambia('Alba')).toMatchObject({ motivo: 'nome_tardi' }); expect((await d.conto()).personaggi[0].rinominaFino).toBeUndefined(); expect(await d.nomi()).toBe('Aria');
  }, 30_000);
  test('passa gli stessi controlli di chi nasce, e un no non costa niente', async () => {
    R.approvato = true; const d = await conAria(), b = await dentro(d.z, 'Bice', await d.r.ospite()); void b;
    for (const [n, m] of [['Cazzone', 'nome_vietato'], ['GM Paolo', 'nome_riservato'], ['X', 'nome'], ['Un nome lungo davvero troppo', 'nome'], ['aria', 'nome_uguale'], ['bice', 'nome_preso']] as const) expect(await d.cambia(n), n).toMatchObject({ stato: 400, motivo: m });
    expect(await d.cambia('Alba', 'Bice')).toMatchObject({ motivo: 'richiesta' }); expect((await d.r.chiama('rinomina', { nome: 'Aria', nuovo: 'Alba' })).stato).toBe(401); expect(await d.nomi()).toBe('Aria'); expect((await d.cambia('Alba')).ok).toBe(true);
  }, 30_000);
  test('con la bancarella, compere o incasso da ritirare prima si chiude', async () => {
    R.approvato = true; const d = await conAria(), q = d.r.conto(d.g) as unknown as Sql, s = JSON.parse(q.sql('SELECT scheda FROM personaggio')[0]!.scheda), metti = (x: object) => q.sql('UPDATE personaggio SET scheda = ?', JSON.stringify({ ...s, ...x }));
    for (const x of [{ banco: { zona: V1, id: 'b' } }, { compere: [{ id: 'c' }] }, { salvato: { ...s.salvato, stato: { ...s.salvato.stato, bancarella: { merce: [], incasso: 5 } } } }]) { metti(x); expect((await d.cambia('Alba')).motivo).toBe('bancarella'); } metti({ fondazione: { id: 'x' } }); expect((await d.cambia('Alba')).motivo).toBe('in_gioco'); metti({}); expect((await d.cambia('Alba')).ok).toBe(true);
  }, 30_000);
  test('il nome vecchio resta riservato per i suoi giorni, anche per lui, poi è di chi lo prende', async () => {
    R.approvato = true; const d = await conAria(), altro = await d.r.ospite('altro'); await d.cambia('Alba'); expect((await dentro(d.z, 'Aria', altro)).chiuso?.motivo).toBe('nome_preso'); expect((await dentro(d.z, 'Aria', d.g)).chiuso?.motivo).toBe('nome_preso');
    tra(R.riservatoGiorni * GIORNO - 1000); expect((await dentro(d.z, 'Aria', await d.r.ospite('dopo'))).chiuso?.motivo).toBe('nome_preso'); tra(2000); const l = await dentro(d.z, 'Aria', await d.r.ospite('ancora')); expect(l.chiuso).toBeNull();
  }, 30_000);
  test('due che vogliono lo stesso nome insieme: uno solo, e l’altro resta com’era', async () => {
    R.approvato = true; const d = await conAria(), g2 = await d.r.ospite('due'); await esce(await dentro(d.z, 'Bice', g2)); const e = await Promise.all([d.cambia('Alba'), d.cambia('Alba', 'Bice', g2)]); expect(e.filter((x) => x.ok)).toHaveLength(1); expect(e.find((x) => !x.ok)!.motivo).toBe('nome_preso'); expect(`${await d.nomi()},${(await d.r.chiama('conto', {}, g2)).personaggi[0].nome}`.split(',').filter((n) => n === 'Alba')).toHaveLength(1);
  }, 30_000);
  test('la macchina cade dopo aver preso il nome nuovo: la sveglia lo libera e il personaggio è com’era', async () => {
    R.approvato = true; const d = await conAria(), q = d.r.conto(d.g) as unknown as Sql & { io(): string }; q.sql("INSERT INTO rinomina VALUES ('ninja/aria', 'ninja/alba')"); expect(await d.r.INDICE.getByName('nome/alba').prendi(q.io() + 'ninja/alba')).toBe(true);
    await d.sveglia(); expect(await d.r.INDICE.getByName('nome/alba').chi()).toBeNull(); expect(await d.nomi()).toBe('Aria'); expect(await d.quando()).toBeNull(); expect((await d.cambia('Alba')).ok).toBe(true);
  }, 30_000);
  test('se la Compagnia non risponde il nome è già cambiato, e la sveglia riprova finché arriva', async () => {
    R.approvato = true; const d = await conAria(), g = rompi(d.r.COMPAGNIE.getByName('tutto'), 'rinominato'); expect((await d.cambia('Alba')).ok).toBe(true); expect(await d.nomi()).toBe('Alba'); const q = await d.quando(); expect(q).toBeGreaterThan(Date.now());
    await expect(d.sveglia()).rejects.toThrow(); expect(await d.quando()).toBeGreaterThan(q!); g.rotto = false; await d.sveglia(); expect(g.volte).toBeGreaterThan(2); expect(await d.quando()).toBeNull(); expect((d.r.conto(d.g) as unknown as Sql).sql('SELECT 1 FROM da_dire')).toEqual([]);
  }, 30_000);
  test('gli amici lo ritrovano col nome nuovo: chi gioca subito, in tutti i canali, e chi era fuori quando rientra', async () => {
    R.approvato = true; const d = await conAria(), gb = await d.r.ospite('b'), gc = await d.r.ospite('c'), gd = await d.r.ospite('d'), z2 = d.r.zona(V2);
    const a = await dentro(d.z, 'Aria', d.g), b = await dentro(d.z, 'Bice', gb), c = await dentro(d.z, 'Cora', gc), i = await dentro(d.z, 'Dora', gd); for (const n of ['Bice', 'Cora']) eroe(n).g!.stato.amici = [{ nome: 'Aria' }] as never; eroe('Aria').g!.stato.amici = [{ nome: 'Bice' }] as never;
    i.invia({ t: 'ignora', op: 'i1', nome: 'Aria', si: true }); await respira(300); await esce(c); await esce(b); const b2 = linea(z2); void b2.entra('Bice', gb); await respira(4000);   /* il cambio di canale dura tre secondi */ await esce(a); tra(31_000); await respira(600);
    expect((await d.cambia('Alba')).ok).toBe(true); await respira(300); expect(eroe('Bice').g!.stato.amici!.map((x) => x.nome)).toEqual(['Alba']); expect(amici(b2)).toBeTruthy();
    await dentro(d.z, 'Cora', gc); expect(eroe('Cora').g!.stato.amici!.map((x) => x.nome)).toEqual(['Alba']);
    expect((await d.r.chiama('conto', {}, gd)).bloccati).toEqual(['alba']);                                      // cambiare nome non serve a farsi leggere da chi lo ignora
  }, 60_000);
  test('chi è stato segnalato e poi cambia nome si trova ancora col nome di allora', async () => {
    R.approvato = true; const d = await conAria(); await d.cambia('Alba'); expect(await d.r.INDICE.getByName('nome/aria').verso()).toBe('Alba'); expect(await d.r.INDICE.getByName('nome/alba').chi()).toBe((d.r.conto(d.g) as unknown as { io(): string }).io() + 'ninja/alba');
  }, 30_000);
});

describe('Compagnia', () => {
  const S = [0, 1, 0, 3, 1, 0]; let n = 0; const mia = (l: Linea) => l.eventi.flatMap((e) => (e.t === 'compagnia' ? [e] : [])).at(-1)!, fa = async (l: Linea, c: object) => { l.invia({ t: 'compagnia', op: 'q' + ++n, ...c } as Comando); tra(2000); await respira(450); };
  async function conCompagnia() {
    const r = regno(), z = r.zona(), g: Record<string, string> = {}, l: Record<string, Linea> = {}; for (const x of ['Alba', 'Bruna', 'Cleto', 'Dalia', 'Ennio']) { g[x] = await r.ospite(x); l[x] = await dentro(z, x, g[x]!); const e = eroe(x); e.livello = e.g!.stato.livello = 40; e.g!.stato.aurei = 500_000; }
    await fa(l.Alba!, { azione: 'prepara', nome: 'Lupi del Nord', sigla: 'LUPI', testo: 'x', stendardo: S }); for (const x of ['Bruna', 'Cleto', 'Dalia', 'Ennio']) { await fa(l.Alba!, { azione: 'firma', nome: x }); await fa(l[x]!, { azione: 'accetta', id: mia(l[x]!).inviti.at(-1)!.id }); } await fa(l.Alba!, { azione: 'fonda' }); await respira(200); expect((mia(l.Bruna!).mia as StatoCompagnia).quanti).toBe(5); return { r, z, g, l };
  }
  const membri = (r: ReturnType<typeof regno>) => (r.COMPAGNIE.getByName('tutto') as unknown as Sql).sql('SELECT nome, grado FROM membro ORDER BY nome').map((m) => `${m.nome}:${m.grado}`).join(' ');
  test('il capo cambia nome e resta capo; i compagni lo leggono subito; dirlo due volte non cambia niente', async () => {
    R.approvato = true; const d = await conCompagnia(); await esce(d.l.Alba!); expect((await d.r.chiama('rinomina', { nome: 'Alba', nuovo: 'Zoe' }, d.g.Alba)).ok).toBe(true); await respira(300); expect(membri(d.r)).toBe('Bruna:6 Cleto:6 Dalia:6 Ennio:6 Zoe:0'); expect((mia(d.l.Bruna!).mia as StatoCompagnia).capo).toBe('Zoe');
    await d.r.COMPAGNIE.getByName('tutto').rinominato('altra', 'Alba', 'Zeno', 'solenne'); expect(membri(d.r)).toContain('Zoe:0'); const z = await dentro(d.z, 'Zoe', d.g.Alba!); await respira(300); expect((mia(z).mia as StatoCompagnia)).toMatchObject({ grado: 0, sigla: 'LUPI' });
  }, 60_000);
  test('cancellato: il giorno giusto la sveglia lo toglie da Compagnia e amici anche se il padrone non torna più; prima si può tenere', async () => {
    CANCELLA.approvato = true; const d = await conCompagnia(), conto = d.r.conto(d.g.Bruna!), q = conto as unknown as Sql & { ctx: { storage: { getAlarm(): Promise<number | null> } } }, sveglia = () => q.ctx.storage.getAlarm(), chiedi = async () => (await conto.cancella(await impronta(d.g.Bruna!.slice(22)), 'Bruna')) as { ok: true; scade: number };
    eroe('Cleto').g!.stato.amici = [{ nome: 'Bruna' }, { nome: 'Dalia' }] as never; await esce(d.l.Bruna!); const f = await chiedi(); expect(await sveglia()).toBe(f.scade); expect(await conto.tieni(await impronta(d.g.Bruna!.slice(22)), 'Bruna')).toBe(true); expect(await sveglia()).toBeNull(); expect(membri(d.r)).toContain('Bruna');
    const di = await chiedi(); tra(di.scade - Date.now() - 1000); await conto.alarm(); expect(membri(d.r)).toContain('Bruna'); expect(await sveglia()).toBe(di.scade); tra(1000); await respira(400); const g = rompi(d.r.COMPAGNIE.getByName('tutto'), 'cancellato'); await expect(conto.alarm()).rejects.toThrow(); expect(await sveglia()).toBeGreaterThan(Date.now());
    g.rotto = false; await conto.alarm(); await respira(300); expect(membri(d.r)).not.toContain('Bruna'); expect(membri(d.r)).toContain('Alba:0'); expect(await sveglia()).toBeNull(); expect(await conto.controlla()).toEqual([]); expect(eroe('Cleto').g!.stato.amici!.map((a) => a.nome)).toEqual(['Dalia']);
  }, 60_000);
  test('chi rinasce con quel nome non eredita gli amici né il posto di quello cancellato', async () => {
    CANCELLA.approvato = true; const d = await conCompagnia(), conto = d.r.conto(d.g.Bruna!); await esce(d.l.Bruna!); const f = (await conto.cancella(await impronta(d.g.Bruna!.slice(22)), 'Bruna')) as { scade: number }; tra(f.scade - Date.now()); await conto.alarm(); const nomi = (d.r.env.PRESENZE as { getByName(n: string): { nomi(l: string[]): Promise<unknown[]> } }).getByName('nomi'); expect(await nomi.nomi(['Bruna'])).toEqual([['Bruna', null]]);
    const l = await dentro(d.z, 'Bruna', d.g.Bruna!); await respira(300); expect(l.chiuso).toBeNull(); expect(await nomi.nomi(['Bruna'])).toEqual([]); expect(mia(l)?.mia ?? null).toBeNull(); expect(membri(d.r)).not.toContain('Bruna');
  }, 60_000);
});

describe('ordini e aste', () => {
  afterEach(() => accendiPiazza(false)); type M = { pratica(c: object, q: object, a: boolean): Promise<{ ok: boolean; motivo?: string }>; cassa(n: string): Promise<{ aurei: number; cose: unknown[] }>; impegni(n: string): Promise<boolean> } & Sql;
  const mercato = (r: ReturnType<typeof regno>) => r.MERCATO.getByName('tutto') as unknown as M, io = (nome: string) => ({ nome, regno: 'solenne', conto: nome, qui: 'valle_lumeria' }); let n = 0; const fa = (m: M, nome: string, che: object, x: object = {}) => m.pratica(io(nome), { id: 'x' + ++n, n, op: 'x', fa: che, ...x }, false);
  /** un'asta sua, un'offerta sua, un ordine suo e Aurei da ritirare */
  async function impegnata() { accendiPiazza(); const d = await conAria(), m = mercato(d.r); expect(await fa(m, 'Aria', { azione: 'metti', partenza: 100, prezzo: 100 }, { oggetto: cosa('spada_10') })).toMatchObject({ ok: true }); expect(await fa(m, 'Aria', { azione: 'ordina', cosa: 'zanna_di_lupo', quanti: 3, prezzo: 10 }, { aurei: 30 })).toMatchObject({ ok: true }); m.sql("INSERT INTO cassa (chi, k, quanti, cosa) SELECT 'aria', '', 700, ''"); return { ...d, m }; }
  test('con ordini, aste o cassa da ritirare il nome non cambia: prima si chiude tutto, e chi prende quel nome non eredita niente', async () => {
    R.approvato = true; const d = await impegnata(); for (const t of ['asta', 'ordine', 'cassa']) { expect(await d.cambia('Alba')).toMatchObject({ motivo: 'bancarella' }); d.m.sql('DELETE FROM ' + t); } expect(await d.r.INDICE.getByName('nome/alba').chi()).toBeNull();
    d.m.sql("INSERT INTO asta (chi, nome, conto, regno, mappa, oggetto, tipo, livello, piu, cosa, partenza, subito, fino, di) SELECT 'boro', 'Boro', 'b', 'solenne', 'valle_lumeria', 'spada_10', 'spada', 10, 0, '{}', 1, 0, ?, 'aria'", Date.now() + 9e6); expect(await d.cambia('Alba')).toMatchObject({ motivo: 'bancarella' }); d.m.sql('DELETE FROM asta'); expect((await d.cambia('Alba')).ok).toBe(true);
  }, 30_000);
  test('avvisi e resti seguono il nome nuovo: se il mercato non risponde ci pensa la sveglia, e ripeterlo non raddoppia', async () => {
    R.approvato = true; accendiPiazza(); const d = await conAria(), m = mercato(d.r); await m.impegni('Aria'); m.sql("INSERT INTO novita (chi, quando, che, di, id, piu, quanti, aurei) VALUES ('aria', 1, 'venduta', 1, 'spada_10', 0, 1, 5)"); const g = rompi(m, 'rinomina'); expect((await d.cambia('Alba')).ok).toBe(true); expect(g.volte).toBeGreaterThan(0);
    m.sql("INSERT INTO cassa VALUES ('aria', '', 700, ''), ('alba', '', 50, '')"); m.sql("INSERT INTO offerente VALUES ('aria', 7), ('alba', 7)"); await expect(d.sveglia()).rejects.toThrow(); g.rotto = false; await d.sveglia(); await (m as unknown as { rinomina(a: string, b: string): Promise<void> }).rinomina('Aria', 'Alba');
    expect((await m.cassa('Alba')).aurei).toBe(750); expect(await m.impegni('Aria')).toBe(false); expect(m.sql('SELECT chi FROM novita')).toEqual([{ chi: 'alba' }]); expect(m.sql('SELECT chi, asta FROM offerente')).toEqual([{ chi: 'alba', asta: 7 }]); expect(await d.quando()).toBeNull();
  }, 30_000);
  test('cancellato: chi nasce poi con il suo nome non legge i suoi avvisi', async () => {
    CANCELLA.approvato = true; accendiPiazza(); const d = await conAria(), m = mercato(d.r); await m.impegni('Aria'); m.sql("INSERT INTO novita (chi, quando, che, di, id, piu, quanti, aurei) VALUES ('aria', 1, 'venduta', 1, 'spada_10', 0, 1, 5)"); const f = (await d.r.conto(d.g).cancella(await impronta(d.g.slice(22)), 'Aria')) as { scade: number }; tra(f.scade - Date.now()); await d.sveglia(); expect(m.sql('SELECT chi FROM novita')).toEqual([]);
  }, 30_000);
  test('con il mercato spento cambiare nome non gli crea niente', async () => { accendiPiazza(false);
    accendiVillaggio(false, ['posta']);   // la posta usa lo stesso archivio ed è accesa dal 30/12/2026: qui il mercato da solo
    R.approvato = CANCELLA.approvato = true; const d = await conAria(); expect((await d.cambia('Alba')).ok).toBe(true); expect(await d.r.conto(d.g).ostacolo(await impronta(d.g.slice(22)), 'Alba')).toBeNull(); expect(mercato(d.r).sql("SELECT name FROM sqlite_master WHERE type = 'table'").map((x) => x.name).sort()).toEqual(['banco', 'merce', 'vendita']);
  }, 30_000);
  test('con ordini, aste o cassa non ci si cancella: prima si ritira tutto', async () => {
    CANCELLA.approvato = true; const d = await impegnata(), segno = await impronta(d.g.slice(22)); for (const t of ['asta', 'ordine', 'cassa']) { expect(await d.r.conto(d.g).ostacolo(segno, 'Aria')).toBe('bancarella'); d.m.sql('DELETE FROM ' + t); } expect(await d.r.conto(d.g).ostacolo(segno, 'Aria')).toBeNull();
  }, 30_000);
});

test('si cancella mentre sta entrando: o gioca o è in attesa di sparire, mai tutti e due', async () => {
  CANCELLA.approvato = true; const d = await conAria(), c = d.r.conto(d.g), segno = await impronta(d.g.slice(22)), arch = d.r.COMPAGNIE.getByName('tutto') as unknown as Record<string, (n: string) => Promise<unknown>>, vero = arch.comanda!.bind(arch); let apri = () => {}; arch.comanda = async (n) => { await new Promise<void>((f) => (apri = f)); return vero(n); };
  const l = linea(d.z), k = c.cancella(segno, 'Aria'); await respira(50); void l.entra('Aria', d.g); await respira(300); apri(); await k; await respira(400); const q = c as unknown as Sql; expect([q.sql('SELECT 1 FROM proprietario').length, q.sql('SELECT 1 FROM cancellato').length]).not.toEqual([1, 1]);
}, 30_000);
