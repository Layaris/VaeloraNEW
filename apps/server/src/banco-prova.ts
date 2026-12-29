// Tutto il server in memoria, per le prove: gli oggetti veri su SQLite, senza Cloudflare e senza il Worker davanti. Lo usano accesso.test.ts e bancarelle.test.ts.
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, vi } from 'vitest';
import type { Comando, CosaMostrata, Evento, MappaSim, Oggetto } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import type { Simulazione } from '@vaelora/sim';
import { creaDecodificatore, scriviComando } from '@vaelora/sim/src/codifica/index.ts';
import type { Banco, PortaConto, PortaCompagnie, PortaMercato, PortaPresenze, PortaZona, RigaAltrove, Scheda, Segnalazione } from './ambiente.ts';
import type { Foglio } from './bancarelle.ts';
import type { Diario, Filo, Scritta } from './stanza.ts';
import { attesaVera, respira } from './attesa-prova.ts';

export const accese: Simulazione[] = [], canali = new WeakMap<Simulazione, string>();
vi.mock('cloudflare:workers', () => ({ DurableObject: class { constructor(public ctx: unknown, public env: unknown) {} } }));
vi.mock('@vaelora/sim', async (vero) => { const v = await vero<typeof import('@vaelora/sim')>(); return { ...v, creaSimulazione: (o: Parameters<typeof v.creaSimulazione>[0]) => { const s = v.creaSimulazione(o); accese.push(s); canali.set(s, `${o.mappa.id}/${o.canale}`); return s; } }; });
export const { creaStanza } = await import('./stanza.ts'), { Conto } = await import('./conto.ts'), { Indice, Freno, Posta, Presenze } = await import('./indice.ts'), { Mercato } = await import('./mercato.ts'), { Compagnie } = await import('./compagnie.ts'), { accesso, FRENI, maschera, rete } = await import('./accesso.ts');

/** gli ostacoli della valle nascono una volta sola per processo, alla prima zona che si accende: qui prima delle prove, così il tempo non finisce nella prima */ caricaMappa('valle_lumeria');
beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] }); accese.length = 0; vi.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
export { attesaVera, respira };
export const GIORNO = 86_400_000, tra = (ms: number) => vi.setSystemTime(Date.now() + ms), V1 = 'valle_lumeria/1';

/** un oggetto SQLite come quello di Cloudflare: o tutto o niente dentro a transactionSync */
function contesto(nome: string, sveglia: () => Promise<void> | void) {
  const db = new DatabaseSync(':memory:'); let dentro = 0, quando: number | null = null;
  const sql = { exec: (t: string, ...v: (string | number | null)[]) => { const l = db.prepare(t).all(...v); return { toArray: () => l }; } };
  let orologio: ReturnType<typeof setTimeout> | undefined; const setAlarm = async (t: number) => { clearTimeout(orologio); quando = t; orologio = setTimeout(() => { quando = null; void Promise.resolve(sveglia()).catch(() => {}); }, Math.min(2 ** 31 - 1, Math.max(0, t - Date.now()))); };
  return { id: { name: nome }, waitUntil: (p: Promise<unknown>) => { void p; }, storage: { setAlarm, sql, transactionSync: <R>(f: () => R): R => { const s = 'p' + dentro++; db.exec('SAVEPOINT ' + s); try { const r = f(); db.exec('RELEASE ' + s); return r; } catch (e) { db.exec(`ROLLBACK TO ${s}; RELEASE ${s}`); throw e; } finally { dentro--; } }, getAlarm: async () => quando, deleteAlarm: async () => { clearTimeout(orologio); quando = null; } } };
}
/** tutto il server, senza il Worker davanti. `guasta` si mette in mezzo ai salvataggi */
export function regno(o: { prova?: boolean; guasta?: (chiave: string, lascia: boolean) => Promise<void> | void; /** si mette in mezzo alle chiamate tra zone e verso il mercato */ rete?: (che: string, zona: string) => Promise<void> | void; /** la valle si chiama come vogliono i dati del commercio: Porto Franco non c'è ancora */ mappe?: boolean; /** una piazza vuota al posto della valle: per le prove con migliaia di operazioni */ vuota?: boolean } = {}) {
  const spazio = <T>(C: new (c: never, e: never) => T) => { const m = new Map<string, T>(); return { m, getByName: (n: string) => { let x = m.get(n); if (!x) { const y: { x?: { alarm?(): Promise<void> } } = {}; m.set(n, (x = new C(contesto(n, () => y.x?.alarm?.()) as never, env as never))); y.x = x as never; } return x; } }; };
  const zone = new Map<string, ReturnType<typeof creaStanza>>(), segnalazioni: Segnalazione[] = [], diari = new Map<string, Scritta[]>(), fogli = new Map<string, Map<string, Foglio>>(); const env: Record<string, unknown> = { PROVA: '1', ZONA: { getByName: (n: string) => zone.get(n) ?? zona(n) } };
  const CONTO = (env.CONTO = spazio(Conto)), INDICE = (env.INDICE = spazio(Indice)); const PRESENZE = (env.PRESENZE = spazio(Presenze)); env.FRENO = spazio(Freno); const MERCATO = (env.MERCATO = spazio(Mercato)); env.POSTA = spazio(Posta); const COMPAGNIE = (env.COMPAGNIE = spazio(Compagnie));
  const vite = new Map<string, { viva: boolean }>(), sveglie = new Map<string, ReturnType<typeof setTimeout>>(), mai = new Promise<never>(() => {});
  /** la macchina della zona si ferma di colpo: da qui in poi non scrive e non parla più. Quella nuova riparte da quello che era scritto */
  const cade = (nome = V1) => { vite.get(nome)!.viva = false; accese.splice(0, accese.length, ...accese.filter((s) => canali.get(s) !== nome)); return zona(nome); };
  /** la piattaforma toglie la zona dalla memoria: non c'è più niente che gira, finché qualcuno non la chiama o non suona la sua sveglia */
  const dorme = (nome = V1) => { vite.get(nome)!.viva = false; accese.splice(0, accese.length, ...accese.filter((s) => canali.get(s) !== nome)); zone.delete(nome); };
  function zona(nome = V1) {
    const io = { viva: true }; vite.set(nome, io);
    const righe = diari.get(nome) ?? []; diari.set(nome, righe); const carte = fogli.get(nome) ?? new Map<string, Foglio>(); fogli.set(nome, carte); const diario: Diario = { leggi: () => [...righe], fogli: (g) => [...carte.values()].filter((f) => f.genere === g) as { chiave: string; testo: string }[], foglio: (g, k) => carte.get(g + '/' + k)?.testo ?? null, scrivi: (l, nuovi = []) => { if (!io.viva) return; righe.push(...structuredClone(l)); for (const f of nuovi) if (f.testo === null) carte.delete(f.genere + '/' + f.chiave); else carte.set(f.genere + '/' + f.chiave, f); }, togli: (s, n) => { for (let i = righe.length - 1; i >= 0; i--) if (righe[i]!.sessione === s && righe[i]!.numero <= n) righe.splice(i, 1); } };
    const conto = (id: string): PortaConto => { const c = CONTO.getByName(id); return { prendi: (x) => c.prendi(x), vale: (i) => c.vale(i), blocca: (n, si) => c.blocca(n, si), regnoDi: (k) => c.regnoDi(k), async salva(s, k, t, l, n, w) { if (!io.viva) return true; await o.guasta?.(k, l); return c.salva(s, k, t, l, n, w); } }; };
    const z = creaStanza({ nome, mappa: nome.split('/')[0]!, ...(o.vuota && { carica: (id: string): MappaSim => ({ id, lato: 256, altezza: () => 0, ostacoli: [], sicure: [{ x: 0, z: 0, raggio: 60 }], branchi: [], pietre: [], nascita: { x: 0, z: 0, dir: 0 }, png: [] }) as unknown as MappaSim }), ...(o.mappe && { carica: (id: string): MappaSim => ({ ...caricaMappa('valle_lumeria'), id }) }), prova: !!o.prova, seme: () => 5, conto, diario, sveglia: (q: number | null) => { if (!io.viva) return; clearTimeout(sveglie.get(nome)); sveglie.delete(nome); if (q !== null) sveglie.set(nome, setTimeout(() => { sveglie.delete(nome); void (zone.get(nome) ?? zona(nome)).svegliata(); }, Math.max(0, q - Date.now()))); }, altrove: { nome, presenze: (g) => { const morta = async () => { throw new Error('zona caduta'); }; return io.viva ? PRESENZE.getByName(g) : ({ segna: morta, esce: morta, dove: morta, trova: morta } as unknown as PortaPresenze); }, zona: (n) => { const v = env.ZONA as { getByName(n: string): ReturnType<typeof creaStanza> }, a = () => v.getByName(n).altrove!; return { amicoAltrove: async (r: RigaAltrove, d: boolean, l: string[]) => a().amicoAltrove(r, d, l), amicoTolto: async (x: string, da: string) => a().amicoTolto(x, da), sussurro: async (da: string, x: string, t: string, m?: CosaMostrata, q?: number) => a().sussurro(da, x, t, m, q),
      ...(Object.fromEntries((['banco', 'bancoAltrove', 'bancoPreso', 'ordine', 'ordineChiuso'] as const).map((che) => [che, async (...x: unknown[]) => { await o.rete?.(che, n); if (!io.viva) return mai; const b = v.getByName(n).banchi, r = await ({ banco: b.banco, bancoAltrove: b.arriva, bancoPreso: b.preso, ordine: b.ordine, ordineChiuso: b.ordineChiuso } as Record<string, (...y: any[]) => unknown>)[che]!(...x); await o.rete?.(che + ':risposta', n); return io.viva ? structuredClone(r) : mai; }]))) } as unknown as PortaZona; } },
      compagnie: () => { const m = COMPAGNIE.getByName('tutto') as unknown as PortaCompagnie, passa = <T>(che: string, f: () => Promise<T>) => (async () => { await o.rete?.('compagnie.' + che, nome); if (!io.viva) return mai; const r = await f(); await o.rete?.('compagnie.' + che + ':risposta', nome); return io.viva ? structuredClone(r) : mai; })(); return { entra: (c, n) => passa('entra', () => m.entra(c, n)), esce: (n, l) => passa('esce', () => m.esce(n, l)), comando: (c, x) => passa('comando', () => m.comando(c, structuredClone(x))), fonda: (c, i) => passa('fonda', () => m.fonda(c, i)), parla: (n, g, t, x) => passa('parla', () => m.parla(n, g, t, x)), comanda: (n) => m.comanda(n), trattiene: (n) => m.trattiene(n), inPartenza: (n, si) => m.inPartenza(n, si), cancellato: (n, g) => m.cancellato(n, g), passa: (c, x) => passa('passa', () => m.passa(c, structuredClone(x))), chiuso: (l) => passa('chiuso', () => m.chiuso([...l])), conta: (l, d) => passa('conta', () => m.conta(structuredClone(l), d)), guerraFinita: (z, e) => passa('guerraFinita', () => m.guerraFinita(z, structuredClone(e))), rinominato: (i, a, b, g) => m.rinominato(i, a, b, g) }; },
      mercato: () => { const m = MERCATO.getByName('tutto') as PortaMercato; return { riceve: async (l) => { if (!io.viva) return; await o.rete?.('riceve', nome); return m.riceve(l); }, cerca: (c, g, q) => m.cerca(c, g, q), piazza: (c, q) => m.piazza(c, structuredClone(q)), cassa: (n) => m.cassa(n), saluta: (n) => m.saluta(n), lettere: (n) => m.lettere(n), impegni: (n) => m.impegni(n), rinomina: (a, b) => m.rinomina(a, b), dimentica: (n) => m.dimentica(n), pratica: async (c, q, a) => { await o.rete?.('pratica', nome); if (!io.viva) return mai; const r = await m.pratica(c, structuredClone(q), a); await o.rete?.('pratica:risposta', nome); return io.viva ? structuredClone(r) : mai; }, trova: (d, u) => m.trova(d, u), aperte: (l) => m.aperte(l) }; }, segnala: async (s) => { segnalazioni.push(s); } }); zone.set(nome, z); return z;
  }
  const chiama = async (che: string, corpo: unknown = {}, gettone?: string, ip = '10.0.0.1', altro: Record<string, string> = {}) => { const r = await accesso(new Request('http://gioco.it/accesso/' + che, { method: 'POST', body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo), headers: { 'X-Prova-Indirizzo': ip, ...(gettone && { Authorization: 'Bearer ' + gettone }), ...altro } }), env as never, che); return { stato: r.status, ...((await r.json()) as Record<string, any>) } as { stato: number } & Record<string, any>; };
  const d = (n = 'telefono') => ({ id: n.padEnd(16, '0'), nome: n }), conto = (g: string) => CONTO.getByName(g.slice(0, 22)) as InstanceType<typeof Conto>;
  return { env, zona, cade, dorme, sveglie, zone, chiama, d, conto, segnalazioni, diari, fogli, MERCATO, COMPAGNIE, INDICE, async ospite(n?: string) { return (await chiama('ospite', { dispositivo: d(n) }, undefined, '10.1.' + Math.floor(Math.random() * 250) + '.' + Math.floor(Math.random() * 250))).gettone as string; } };
}
export function linea(z: ReturnType<typeof creaStanza>) {
  const eventi: Evento[] = [], leggi = creaDecodificatore(); let chiuso: { codice: number; motivo: string } | null = null;
  const filo: Filo = { manda: (b) => { eventi.push(...leggi(b.slice().buffer)); }, chiudi: (codice, motivo) => { chiuso ??= { codice, motivo }; } }; z.aperta(filo);
  const invia = (c: Comando) => z.messaggio(filo, scriviComando(c).slice().buffer);
  return { eventi, get chiuso() { return chiuso; }, invia, /** byte o testo così come sono */ grezzo: (b: ArrayBuffer | string) => z.messaggio(filo, b), cade: (codice = 1006) => z.chiusa(filo, codice), entra: (nome: string, gettone: string) => invia({ t: 'entra', nome, classe: 'ninja', corpo: 'f', regno: 'solenne', gettone }) };
}
export const eroe = (nome: string, s = accese.at(-1)!) => [...s.mondo.giocatori.values()].find((g) => g.nome === nome)!;
export const dentro = async (z: ReturnType<typeof creaStanza>, nome: string, g: string) => { const l = linea(z); await l.entra(nome, g); await respira(200); return l; };
/** mette in borsa una cosa e ridà la casella */
export const dai = (nome: string, uid: string) => { const b = eroe(nome).g!.stato.borsa, i = b.findIndex((x) => !x); b[i] = { uid, id: 'scheggia_mistica', quanti: 1, piu: 0, rarita: 'comune', livello: 1 }; return i; };
let cose = 0; export const cosa = (id = 'spada_5', altro: Partial<Oggetto> = {}): Oggetto => ({ uid: `cosa-${++cose}`, id, quanti: 1, piu: 0, rarita: 'comune', livello: 5, ...altro });

/** Quello che è scritto davvero, nei conti e nelle zone: dove sta ogni oggetto e quanti Aurei ci sono in tutto. Una riga di bancarella vale solo se la scheda del padrone la indica. */
export function scritto(r: ReturnType<typeof regno>) {
  const dove = new Map<string, string[]>(); let soldi = 0; const metti = (o: Oggetto | null | undefined, d: string) => { if (o) dove.set(o.uid, [...(dove.get(o.uid) ?? []), d]); }, conclusa = (id: string) => [...r.fogli.values()].map((f) => f.get('compera/' + id)?.testo).find(Boolean);
  for (const c of (r.env.CONTO as { m: Map<string, unknown> }).m.values()) for (const { scheda } of (c as { sql(t: string): { scheda: string }[] }).sql('SELECT scheda FROM personaggio')) {
    const s = JSON.parse(scheda) as Scheda, st = s.salvato.stato; let b = st.bancarella; if (s.banco) b = (JSON.parse(r.fogli.get(s.banco.zona)?.get('banco/' + st.nome.toLowerCase())?.testo ?? 'null') as Banco | null)?.stato;
    soldi += st.aurei + (b?.incasso ?? 0); for (const o of [...st.borsa, ...(st.taschino ?? [])]) metti(o, st.nome); for (const v of b?.merce ?? []) metti(v.oggetto, 'banco di ' + st.nome);
    for (const x of s.compere ?? []) { const f = x.oggetto ? null : JSON.parse(conclusa(x.id) ?? 'null'); if (x.oggetto) metti(x.oggetto, 'in arrivo a ' + st.nome); else if (f?.ok) metti(f.oggetto, 'in arrivo a ' + st.nome); else soldi += x.costo; }
  }
  const vendite = (r.MERCATO.getByName('tutto') as unknown as { sql(t: string): { tassa: number; commissione: number; uid: string; da: string; a: string; prezzo: number }[] }).sql('SELECT * FROM vendita ORDER BY quando');
  return { dove, soldi, vendite, usciti: vendite.reduce((s, v) => s + v.tassa + v.commissione, 0) };
}
