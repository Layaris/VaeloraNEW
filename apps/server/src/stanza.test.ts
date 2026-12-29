// Stanza e Conto veri, insieme, senza Cloudflare: due canali, un conto su SQLite in memoria, orologio finto. Qui si provano i casi cattivi.
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Comando, Evento } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Simulazione } from '@vaelora/sim';
import { CHIUSURA, creaDecodificatore, scriviComando } from '@vaelora/sim/src/codifica/index.ts';
import type { Ambiente, PortaConto, Scheda } from './ambiente.ts';
import { respira } from './attesa-prova.ts';

const accese: Simulazione[] = [];
vi.mock('cloudflare:workers', () => ({ DurableObject: class { constructor(public ctx: unknown, public env: unknown) {} } }));
vi.mock('@vaelora/sim', async (vero) => { const v = await vero<typeof import('@vaelora/sim')>(); return { ...v, creaSimulazione: (o: Parameters<typeof v.creaSimulazione>[0]) => { const s = v.creaSimulazione(o); accese.push(s); return s; } }; });
const { creaStanza } = await import('./stanza.ts'), { Conto } = await import('./conto.ts');
type Filo = import('./stanza.ts').Filo;
/** oggi si parte solo con Solenne: il codice dell'altro regno resta, e qui si prova con tutti e due */ const SOLO = [...DATI.regole.regni.aperti], conRegni = (l: string[]) => { DATI.regole.regni.aperti.splice(0, 9, ...l); };

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }); accese.length = 0; conRegni(['solenne', 'umbrar']); });
afterEach(() => { vi.useRealTimers(); });

/** due zone e tanti conti; `prima` si mette in mezzo alle chiamate al conto, per ritardarle o farle fallire */
function regno(prima: (cosa: 'prendi' | 'salva', zona: string, testo?: string) => Promise<void> | void = () => {}) {
  const conti = new Map<string, InstanceType<typeof Conto>>(), zone = new Map<string, ReturnType<typeof creaStanza>>(), scritti: string[] = [], nomi = new Map<string, string>();
  const conto = (id: string) => { let c = conti.get(id); if (!c) { const db = new DatabaseSync(':memory:'); const sql = { exec: (t: string, ...v: (string | number | null)[]) => { if (t.startsWith('CREATE')) { db.exec(t); return { toArray: () => [] }; } const righe = db.prepare(t).all(...v); return { toArray: () => righe }; } }; conti.set(id, (c = new Conto({ id: { name: id }, storage: { sql, transactionSync: <R>(f: () => R) => f() } } as never, { ZONA: { getByName: (n: string) => zone.get(n) }, INDICE: { getByName: (n: string) => ({ prendi: async (chi: string) => { if (!nomi.has(n)) nomi.set(n, chi); return nomi.get(n) === chi; } }) } } as unknown as Ambiente))); } return c; };
  const zona = (nome: string) => { const z = creaStanza({ nome, mappa: 'valle_lumeria', prova: true, seme: () => 5, conto: (id): PortaConto => ({ regnoDi: async () => 'solenne', vale: (i) => conto(id).vale(i), blocca: (n, si) => conto(id).blocca(n, si), async prendi(chi) { const r = await conto(id).prendi(chi); await prima('prendi', nome); return r; }, async salva(s, k, t, l, n, w) { await prima('salva', nome, t); scritti.push(t); return conto(id).salva(s, k, t, l, n, w); } }) }); zone.set(nome, z); return z; };
  return { zona, scritti, scheda: (chiave: string) => { for (const c of conti.values()) { const r = (c as unknown as { sql(t: string, k: string): { scheda: string }[] }).sql('SELECT scheda FROM personaggio WHERE chiave = ?', chiave)[0]; if (r) return JSON.parse(r.scheda) as Scheda; } return null; } };
}
/** un collegamento finto, con il suo decodificatore */
function linea(z: ReturnType<typeof creaStanza>, auto = false) {
  const eventi: Evento[] = [], leggi = creaDecodificatore(); let chiuso: { codice: number; motivo: string } | null = null;
  const filo: Filo = { manda: (b) => { eventi.push(...leggi(b.slice().buffer)); }, chiudi: (codice, motivo) => { chiuso ??= { codice, motivo }; } };
  z.aperta(filo, auto);
  return { eventi, filo, get chiuso() { return chiuso; }, invia: (c: Comando) => z.messaggio(filo, scriviComando(c).slice().buffer), cade: (codice = 1006) => z.chiusa(filo, codice), entra(nome = 'Aria', gettone = 'a', regno: 'solenne' | 'umbrar' = 'solenne') { return this.invia({ t: 'entra', nome, classe: 'ninja', corpo: 'f', regno, gettone: gettone.repeat(32) }); } };
}
const aurei = (s: Simulazione, nome = 'Aria') => [...s.mondo.giocatori.values()].find((g) => g.nome === nome)?.g!.stato.aurei;
const daiAurei = (s: Simulazione, n: number, nome = 'Aria') => { [...s.mondo.giocatori.values()].find((g) => g.nome === nome)!.g!.stato.aurei = n; };

test('un collegamento che entra con due conti non lascia un fantasma: tutti escono e la zona si spegne', async () => {
  const z = regno().zona('valle_lumeria/1'), a = linea(z); await a.entra('Aria', 'a'); await respira(200); await a.entra('Boro', 'b'); await respira(200);
  expect(z.rapporto().giocatori).toBe(2); a.cade(); await respira(40_000);
  expect(z.rapporto()).toMatchObject({ giocatori: 0, accesa: false, timer: false });
});

test('chi è nel mondo e chiede un ingresso che viene rifiutato non resta nel mondo per sempre', async () => {
  const r = regno(), z = r.zona('valle_lumeria/1'), b = linea(z); await b.entra('Boro', 'b', 'umbrar'); await respira(200); b.cade(CHIUSURA.esco); await respira(200);
  const a = linea(z); await a.entra('Aria', 'a'); await respira(200); await a.entra('Buio', 'b'); await respira();
  expect(a.chiuso).toEqual({ codice: CHIUSURA.rifiutato, motivo: 'altro_regno' }); a.cade(); await respira(40_000); expect(z.rapporto()).toMatchObject({ giocatori: 0, accesa: false });
});

test('due canali insieme: il personaggio sta in uno solo, anche se la prima risposta arriva tardi', async () => {
  let libera = () => {}; const attesa = new Promise<void>((f) => { libera = f; });
  const r = regno((cosa, zona) => (cosa === 'prendi' && zona.endsWith('/1') ? attesa : undefined)), z1 = r.zona('valle_lumeria/1'), z2 = r.zona('valle_lumeria/2'), a = linea(z1), b = linea(z2);
  void a.entra(); await respira(); await b.entra(); await respira(200); expect(z2.rapporto().giocatori).toBe(1);
  libera(); await respira(200); expect(z1.rapporto().giocatori).toBe(0); expect(a.chiuso?.codice).toBe(CHIUSURA.altrove); expect(z2.rapporto().giocatori).toBe(1);
});

test('cambio canale mentre il salvataggio di uscita non riesce: arriva la scheda nuova, non quella vecchia', async () => {
  let rotto = false; const r = regno((cosa, zona) => { if (rotto && cosa === 'salva' && zona.endsWith('/1')) throw new Error('rete'); }), z1 = r.zona('valle_lumeria/1'), z2 = r.zona('valle_lumeria/2'), a = linea(z1), muto = vi.spyOn(console, 'error').mockImplementation(() => {});
  await a.entra(); await respira(3000); daiAurei(accese[0], 777); rotto = true; a.cade(CHIUSURA.esco); await respira(100); expect(z1.rapporto().giocatori).toBe(0);
  await linea(z2).entra(); await respira(100); expect(aurei(accese[1])).toBe(777); await respira(10_000); expect(r.scheda('ninja/aria')!.salvato.stato.aurei).toBe(777); muto.mockRestore();
});

test('il conto non risponde per dieci secondi mentre si esce: la scheda si scrive appena torna, non si butta via', async () => {
  let rotto = false; const muto = vi.spyOn(console, 'error').mockImplementation(() => {}), r = regno((cosa) => { if (rotto && cosa === 'salva') throw new Error('rete'); }), z = r.zona('valle_lumeria/1'), a = linea(z);
  await a.entra(); await respira(3000); daiAurei(accese[0], 555); rotto = true; a.cade(CHIUSURA.esco); await respira(10_000); rotto = false; await respira(60_000);
  expect(r.scheda('ninja/aria')!.salvato.stato.aurei).toBe(555); expect(z.rapporto().accesa).toBe(false); muto.mockRestore();
});

test("un'operazione fatta un attimo prima di perdere la linea: la stessa chiave riceve la stessa risposta", async () => {
  const z = regno().zona('valle_lumeria/1'), a = linea(z); await a.entra(); await respira(3000);
  const c: Comando = { t: 'vendi', op: 'chiave-1', casella: 3, quanti: 1 }; a.invia(c); a.cade();
  const b = linea(z); await b.entra(); await respira(); b.invia(c); await respira(200);
  expect(b.eventi.filter((e) => e.t === 'esito' && e.op === 'chiave-1')).toHaveLength(1);
});

test('se un comando si rompe a metà la sua chiave non resta muta per sempre', async () => {
  const z = regno().zona('valle_lumeria/1'), a = linea(z), muto = vi.spyOn(console, 'error').mockImplementation(() => {}); await a.entra(); await respira(3000);
  const O = accese[0].mondo.s.oggetti, vero = O.comando; O.comando = () => { throw new Error('guasto'); };
  const c: Comando = { t: 'vendi', op: 'chiave-2', casella: 3, quanti: 1 }; a.invia(c); O.comando = vero; a.invia(c); await respira(200);
  expect(a.eventi.filter((e) => e.t === 'esito' && e.op === 'chiave-2')).toHaveLength(1); muto.mockRestore();
});

test('chi sta fermo al villaggio non scrive una riga al minuto', async () => {
  const r = regno(), z = r.zona('valle_lumeria/1'), a = linea(z); await a.entra(); await respira(70_000); const n = r.scritti.length;
  await respira(300_000); expect(z.rapporto().giocatori).toBe(1); expect(r.scritti.length - n).toBeLessThanOrEqual(1);
  a.cade(CHIUSURA.esco); await respira(); expect((r.scheda('ninja/aria')!.salvato.extra as { riposaDa: number }).riposaDa).toBeCloseTo(Date.now() / 1000, -1);
});

test('cinque personaggi per conto (docs/01.1): il sesto riceve un no chiaro, i primi continuano a entrare', async () => {
  const z = regno().zona('valle_lumeria/1'); for (const n of ['Uno', 'Due', 'Tre', 'Quattro', 'Cinque']) { const l = linea(z); await l.entra(n); await respira(3000); expect(l.chiuso).toBeNull(); l.cade(CHIUSURA.esco); await respira(200); }
  const sei = linea(z); await sei.entra('Sei'); await respira(100); expect(sei.chiuso).toEqual({ codice: CHIUSURA.rifiutato, motivo: 'troppi_personaggi' });
  const uno = linea(z); await uno.entra('Uno'); await respira(100); expect(uno.chiuso).toBeNull(); expect(z.rapporto().giocatori).toBe(1);
});

// ---- docs/21.8: cambio canale in 3 secondi, mai in combattimento, uno al minuto
const V1 = 'valle_lumeria/1', V2 = 'valle_lumeria/2', due = () => { const r = regno(); return { r, z1: r.zona(V1), z2: r.zona(V2) }; };
const eroe = (s: Simulazione, nome = 'Aria') => [...s.mondo.giocatori.values()].find((g) => g.nome === nome)!;
const lotta = (s: Simulazione, nome?: string) => { eroe(s, nome).ultimoScontro = s.mondo.ora; };

test('cambio canale: 3 secondi in cui si resta dove si era, poi si passa', async () => {
  const { z1, z2 } = due(), a = linea(z1); await a.entra(); await respira(2000); const b = linea(z2); void b.entra(); await respira(2500);
  expect(z1.rapporto().giocatori).toBe(1); expect(z2.rapporto().giocatori).toBe(0); expect(a.chiuso).toBeNull();
  await respira(1000); expect(z1.rapporto().giocatori).toBe(0); expect(z2.rapporto().giocatori).toBe(1); expect(a.chiuso?.codice).toBe(CHIUSURA.altrove);
});
test('uscire e rientrare subito in un altro canale non salta i 3 secondi', async () => {
  const { z1, z2 } = due(), a = linea(z1); await a.entra(); await respira(2000); a.cade(CHIUSURA.esco); await respira(300); void linea(z2).entra(); await respira(1500); expect(z2.rapporto().giocatori).toBe(0); await respira(1500); expect(z2.rapporto().giocatori).toBe(1);
});
test('in combattimento non si cambia canale, nemmeno staccando la linea o se il colpo arriva durante i 3 secondi', async () => {
  const { z1, z2 } = due(), a = linea(z1); await a.entra(); await respira(2000); lotta(accese[0]); const b = linea(z2); await b.entra(); await respira(100);
  expect(b.chiuso).toEqual({ codice: CHIUSURA.torna, motivo: `combattimento:${V1}` }); expect(a.chiuso).toBeNull(); expect(z1.rapporto().giocatori).toBe(1);
  await respira(20_000); const c = linea(z2); void c.entra(); await respira(1500); lotta(accese[0]); await respira(2000); expect(c.chiuso?.motivo).toBe(`combattimento:${V1}`); expect(z1.rapporto().giocatori).toBe(1);
  lotta(accese[0]); a.cade(CHIUSURA.esco); const d = linea(z2); await d.entra(); await respira(100); expect(d.chiuso?.motivo).toBe(`combattimento:${V1}`); const e = linea(z1); await e.entra(); await respira(100); expect(e.chiuso).toBeNull();
});
test('un cambio al minuto; tornare dove si era rimasti si può sempre', async () => {
  const { z1, z2 } = due(); await linea(z1).entra(); await respira(2000); const b = linea(z2); void b.entra(); await respira(4000); expect(z2.rapporto().giocatori).toBe(1);
  const c = linea(z1); await c.entra(); await respira(100); expect(c.chiuso).toEqual({ codice: CHIUSURA.torna, motivo: `presto:${V2}` }); b.cade(CHIUSURA.esco); await respira(200);
  const d = linea(z1); await d.entra(); await respira(100); expect(d.chiuso?.motivo).toBe(`presto:${V2}`); const e = linea(z2); await e.entra(); await respira(200); expect(e.chiuso).toBeNull(); expect(z2.rapporto().giocatori).toBe(1);
  await respira(60_000); void linea(z1).entra(); await respira(4000); expect(z1.rapporto().giocatori).toBe(1); expect(z2.rapporto().giocatori).toBe(0);
});
test('chi non ha scelto il canale torna in quello dove il suo personaggio è ancora: niente cambi per sbaglio', async () => {
  const { z1, z2 } = due(), a = linea(z2); await a.entra(); await respira(2000); a.cade(); await respira(100); const b = linea(z1, true); await b.entra(); await respira(100); expect(b.chiuso).toEqual({ codice: CHIUSURA.torna, motivo: `resta:${V2}` });
  const c = linea(z2); await c.entra(); await respira(100); expect(c.chiuso).toBeNull(); expect(z2.rapporto().giocatori).toBe(1); expect(z1.rapporto().giocatori).toBe(0);
});
test('in combattimento non si scambia nemmeno il personaggio', async () => {
  const z = regno().zona(V1), a = linea(z); await a.entra('Aria'); await respira(2000); lotta(accese[0]); const b = linea(z); await b.entra('Bice'); await respira(100);
  expect(b.chiuso?.motivo).toBe(`combattimento:${V1}`); expect(eroe(accese[0])).toBeTruthy(); await respira(20_000); const c = linea(z); await c.entra('Bice'); await respira(200); expect(c.chiuso).toBeNull(); expect(z.rapporto().giocatori).toBe(1);
});

// ---- collegamenti aperti senza entrare
test('chi apre il collegamento e non entra viene chiuso dopo un po’, e non tiene accesa la zona', async () => {
  const z = regno().zona(V1), muti = Array.from({ length: 5 }, () => linea(z)), a = linea(z); await a.entra(); await respira(25_000);
  for (const m of muti) expect(m.chiuso?.codice).toBe(CHIUSURA.riparti); expect(a.chiuso).toBeNull(); expect(z.rapporto()).toMatchObject({ linee: 1, giocatori: 1 });
});
test('i collegamenti muti non occupano posti e non crescono senza fine', async () => {
  const z = regno().zona(V1), muti = Array.from({ length: 1300 }, () => linea(z)); expect(z.occupati()).toBe(0); expect(z.rapporto().linee).toBeLessThanOrEqual(1000); expect(muti[0].chiuso).not.toBeNull(); expect(muti.at(-1)!.chiuso).toBeNull();
  for (const g of ['a', 'b', 'c']) { const l = linea(z); await l.entra('Aria' + g, g); await respira(); expect(l.chiuso).toBeNull(); } expect(z.occupati()).toBe(3);
});
test('nessun limite di giocatori: il centoventesimo entra come il primo', async () => {
  const z = regno().zona(V1), l = Array.from({ length: 120 }, () => linea(z)); for (let i = 0; i < l.length; i++) void l[i]!.invia({ t: 'entra', nome: 'Aria ' + i, classe: 'ninja', corpo: 'f', regno: 'solenne', gettone: String(i).padStart(32, 'x') });
  await respira(300); await respira(300); expect(l.filter((x) => x.chiuso)).toHaveLength(0); expect(z.rapporto().giocatori).toBe(120);
});
test('giri troppo lunghi: i pacchetti si diradano, il gioco va avanti allo stesso passo, e quando torna leggero si torna come prima', async () => {
  const z = regno().zona(V1), a = linea(z); await a.entra(); await respira(2000);
  let t = 0, peso = 0; const vero = vi.spyOn(performance, 'now').mockImplementation(() => (t += peso)); peso = 100;
  await respira(6000); expect(z.rapporto().carico.volte).toBe(3); const o = accese[0]!.mondo.passo; await respira(2000); expect(accese[0]!.mondo.passo - o).toBeGreaterThanOrEqual(39);
  peso = 0.1; await respira(20_000); expect(z.rapporto().carico.volte).toBe(1); vero.mockRestore();
});

test('un regno chiuso: niente personaggi nuovi, chi c\'era gioca ancora, e con un regno solo si parte in Pace', async () => {
  expect(SOLO).toEqual(['solenne']); const r = regno(), z = r.zona(V1), v = linea(z), chi = (nome: string) => [...accese[0]!.mondo.giocatori.values()].find((g) => g.nome === nome)!.g!.stato;
  await v.entra('Buio', 'd', 'umbrar'); await respira(200); expect(v.chiuso).toBeNull(); expect(chi('Buio').modo).toBeUndefined(); v.cade(CHIUSURA.esco); await respira(40_000); expect(z.rapporto().giocatori).toBe(0); accese.length = 0;
  conRegni(SOLO); const no = linea(z); await no.entra('Tenebra', 'e', 'umbrar'); await respira(200); expect(no.chiuso).toEqual({ codice: CHIUSURA.rifiutato, motivo: 'regno_chiuso' }); expect(r.scheda('ninja/tenebra')).toBeNull();
  const a = linea(z); await a.entra('Aria'); await respira(200); expect(a.chiuso).toBeNull(); expect(chi('Aria').modo).toBe('pace');
  const t = linea(z); await t.entra('Buio', 'd', 'umbrar'); await respira(200); expect(t.chiuso).toBeNull(); expect(chi('Buio').regno).toBe('umbrar');
});

test('tutti i personaggi di un conto sono dello stesso regno (docs/01.1)', async () => {
  const z = regno().zona(V1), a = linea(z); await a.entra('Aria'); await respira(2000); a.cade(CHIUSURA.esco); await respira(200);
  const b = linea(z); await b.entra('Buio', 'a', 'umbrar'); await respira(100); expect(b.chiuso).toEqual({ codice: CHIUSURA.rifiutato, motivo: 'altro_regno' }); expect(z.rapporto().giocatori).toBe(0);
  const c = linea(z); await c.entra('Bice'); await respira(200); expect(c.chiuso).toBeNull(); const d = linea(z); await d.entra('Buio', 'd', 'umbrar'); await respira(200); expect(d.chiuso).toBeNull();
});

test('se il timer resta indietro, il mondo lo fanno andare avanti i messaggi', async () => {
  const z = regno().zona('valle_lumeria/1'), a = linea(z); await a.entra(); await respira(1000); const ora = () => accese[0].mondo.ora, prima = ora();
  for (let i = 0; i < 10; i++) { vi.setSystemTime(Date.now() + 130); a.invia({ t: 'eco', ms: i }); }                              // il tempo passa, nessun timer scatta
  expect(ora() - prima).toBeGreaterThan(1.1); await respira(1000); expect(ora() - prima).toBeGreaterThan(2.1); expect(ora() - prima).toBeLessThan(2.5);
});

test('su Cloudflare l’orologio è fermo durante il calcolo: l’affanno si riconosce dal ritardo del timer', async () => {
  const fermo = vi.spyOn(performance, 'now').mockReturnValue(5), z = regno().zona('valle_lumeria/1'), a = linea(z); await a.entra(); await respira(3000); expect(z.rapporto().carico.volte).toBe(1);
  for (let i = 0; i < 60; i++) { vi.setSystemTime(Date.now() + 80); await vi.advanceTimersByTimeAsync(100); } expect(z.rapporto().carico.volte).toBeGreaterThan(1); await respira(20_000); expect(z.rapporto().carico.volte).toBe(1); fermo.mockRestore();
});
