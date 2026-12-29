// Accesso (docs/01.1, 21.11): ospite, codice via e-mail, codice di recupero, dispositivi. Nessuna password. Ogni risposta è JSON.
// Il gettone viaggia nell'intestazione Authorization, mai nell'indirizzo; il server ne conserva solo l'impronta.
import { DATI } from '@vaelora/shared';
import { nomeNo } from '@vaelora/shared/src/parole.ts';
import { chiavePersonaggio } from '@vaelora/sim/src/codifica/index.ts';
import { DOVE, type Ambiente } from './ambiente.ts';
import { chiaveNome, type Conto, type Dispositivo } from './conto.ts';
import { impronta, improntaCon, leggiGettone, nuovoConto, nuovoRecupero, pulisciRecupero } from './impronte.ts';
import type { Freno, Posta, Scopo } from './indice.ts';

/** Quante richieste da un indirizzo di rete: [massimo, finestra in millisecondi]. Oltre si risponde "troppe_prove" senza guardare altro. */
export const FRENI = { ospite: [10, 3_600_000], codice: [10, 3_600_000], entra: [30, 600_000], recupero: [10, 3_600_000], conto: [240, 600_000], nome: [20, 3_600_000] } as const;
const CORPO_MASSIMO = 2048, EMAIL = /^[^\s@<>()",;:\\[\]]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/;
interface Spazio<P> { getByName(nome: string, opz?: { locationHint?: string }): P }
export interface AmbienteAccesso extends Ambiente { FRENO: Spazio<Freno>; POSTA: Spazio<Posta> }
const contoDi = (env: Ambiente, id: string) => env.CONTO.getByName(id, DOVE) as unknown as Conto;

class Rifiuto extends Error { constructor(readonly motivo: string, readonly stato = 400, readonly dati: Record<string, unknown> = {}) { super(motivo); } }
/** Un telefono in IPv6 ha miliardi di indirizzi: conta la rete (i primi 64 bit). */
export function rete(ip: string): string {
  if (!ip.includes(':')) return ip; const [a = '', b = ''] = ip.split('::'), sx = a.split(':').filter(Boolean), dx = b.split(':').filter(Boolean);
  const tutti = ip.includes('::') ? [...sx, ...new Array<string>(Math.max(0, 8 - sx.length - dx.length)).fill('0'), ...dx] : sx; return tutti.slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(':');
}
export const pulisciEmail = (v: unknown): string => { const e = typeof v === 'string' ? v.normalize('NFKC').trim().toLowerCase() : ''; if (e.length > 254 || !EMAIL.test(e)) throw new Rifiuto('email_non_valida'); return e; };
/** quello che si mostra: a•••@p•••.it. L'indirizzo intero non si conserva da nessuna parte */
export const maschera = (e: string) => { const [n = '', d = ''] = e.split('@'), p = d.lastIndexOf('.'); return `${n[0]}•••@${d[0]}•••${d.slice(p)}`; };
const testo = (v: unknown, max: number, forma: RegExp) => { if (typeof v !== 'string' || v.length > max || !forma.test(v)) throw new Rifiuto('richiesta'); return v; };
const dispositivo = (v: unknown): Dispositivo => { const d = (v ?? {}) as Record<string, unknown>; return { id: testo(d.id, 64, /^[\w-]{16,64}$/), nome: testo(d.nome, 60, /^[\p{L}\p{N} .,()'/-]{1,60}$/u) }; };

/** Il personaggio che sta per nascere: nome e classe. Le stesse regole di quando entra nel mondo (codifica/comandi.ts), lette prima: chi sbaglia lo sa mentre scrive il nome, non dopo aver caricato il mondo */
const nascente = (c: Record<string, unknown>) => { if (typeof c.nome !== 'string' || c.nome !== c.nome.trim() || !/^\p{L}[\p{L}\p{N} '-]{1,15}$/u.test(c.nome)) throw new Rifiuto('nome'); if (!DATI.classi.classi.some((x) => x.id === c.classe)) throw new Rifiuto('richiesta'); const no = nomeNo(c.nome); if (no) throw new Rifiuto(no); return { nome: c.nome, classe: c.classe as string }; };

/** Le e-mail vere hanno bisogno di un servizio che oggi non c'è: in locale il codice si scrive nel registro del server e torna nella risposta, così la schermata lo può mostrare come "invio di prova". */
/** La lettera dice sempre a che cosa serve il codice: chi non l'ha chiesto se ne accorge. Il server non sa in che lingua gioca: tutte e due. */
const SERVE: Record<Scopo, string> = { entrare: 'per entrare in Vaelora / to sign in to Vaelora', cancellare: 'per cancellare un personaggio / to delete a character' };
type Lettera = { a: string; tipo: 'codice'; codice: string; scopo: Scopo } | { a: string; tipo: 'dispositivo'; nome: string };
async function spedisci(env: Ambiente, l: Lettera): Promise<void> { if (env.PROVA !== '1') throw new Rifiuto('email_spente', 503); console.log('[posta di prova]', maschera(l.a), l.tipo, l.tipo === 'codice' ? `${l.codice} ${SERVE[l.scopo]}` : l.nome); }

export function origineAmmessa(r: Request, env: Ambiente): string | null {
  const o = r.headers.get('Origin'); if (!o) return null; if ((env.ORIGINI ?? '').split(',').includes(o)) return o;
  return env.PROVA === '1' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) ? o : null;
}
export function rispondi(r: Request, env: Ambiente, corpo: unknown, stato = 200): Response {
  const o = origineAmmessa(r, env);
  return new Response(stato === 204 ? null : JSON.stringify(corpo), { status: stato, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', ...(o && { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Max-Age': '600' }) } });
}

export async function accesso(r: Request, env: AmbienteAccesso, che: string): Promise<Response> {
  try {
    if (r.method === 'OPTIONS') return rispondi(r, env, null, 204);
    const daFuori = r.headers.get('Origin'); if (daFuori && daFuori !== new URL(r.url).origin && !origineAmmessa(r, env)) throw new Rifiuto('origine', 403);
    if (r.method !== 'POST') throw new Rifiuto('richiesta', 405);
    const grezzo = await r.text(); if (grezzo.length > CORPO_MASSIMO) throw new Rifiuto('richiesta', 413);
    let c: Record<string, unknown>; try { c = JSON.parse(grezzo || '{}'); } catch { throw new Rifiuto('richiesta'); } if (typeof c !== 'object' || c === null || Array.isArray(c)) throw new Rifiuto('richiesta');
    // In locale tutti arrivano dallo stesso indirizzo: solo lì una prova può dire da dove finge di venire.
    const ip = rete((env.PROVA === '1' && r.headers.get('X-Prova-Indirizzo')) || r.headers.get('CF-Connecting-IP') || 'sconosciuto');
    const frena = async (tipo: keyof typeof FRENI) => { const [massimo, finestra] = FRENI[tipo], tra = await env.FRENO.getByName('freno/' + ip, DOVE).tocca(tipo, massimo, finestra); if (tra) throw new Rifiuto('troppe_prove', 429, { tra: Math.ceil(tra / 1000) }); };
    const posta = async (email: string) => { if (!env.EMAIL_PEPE && env.PROVA !== '1') throw new Rifiuto('email_spente', 503); return env.POSTA.getByName('posta/' + (await improntaCon(env.EMAIL_PEPE || 'solo-in-locale', email)), DOVE); };
    /** di chi è questo gettone; lancia se non vale */
    const mio = async (g = r.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '') => { const l = leggiGettone(g); if (!l) throw new Rifiuto('gettone', 401); const segno = await impronta(l.segreto), conto = contoDi(env, l.conto); if (!(await conto.valido(segno))) throw new Rifiuto('gettone', 401); return { id: l.conto, segno, conto }; };
    const apri = async (id: string, d: Dispositivo, mask: string | null) => { const s = await contoDi(env, id).apri(d, mask); return { gettone: id + s.segreto, scade: s.scade, dispositivoNuovo: s.dispositivoNuovo }; };
    /** codice di recupero nuovo: quello di prima smette di valere */
    const recupero = async (id: string, segno: string) => {
      const codice = nuovoRecupero(), i = await impronta('recupero:' + pulisciRecupero(codice)); if (!(await env.INDICE.getByName('recupero/' + i, DOVE).prendi(id))) throw new Rifiuto('riprova', 503);
      const f = await contoDi(env, id).nuovoRecupero(segno, i); if (f.vecchio) await env.INDICE.getByName('recupero/' + f.vecchio, DOVE).lascia(id); return codice;
    };
    /** il nome è suo da adesso, con la stessa scritta che userà il conto quando il personaggio entra (conto.ts, vietato) */
    const tieniNome = async (id: string, p: { nome: string; classe: string }) => { if (!(await env.INDICE.getByName(chiaveNome(p.nome), DOVE).prendi(`${id}/${chiavePersonaggio(p)}`))) throw new Rifiuto('nome_preso', 409); };
    switch (che) {
      case 'ospite': {                                                                                  // con `nome` e `classe` il conto nasce solo se il nome è libero: chi guarda e basta non scrive niente
        const d = dispositivo(c.dispositivo), p = c.nome === undefined ? null : nascente(c); await frena('ospite'); const id = nuovoConto(); if (p) await tieniNome(id, p); return rispondi(r, env, await apri(id, d, null));
      }
      case 'nome': { const p = nascente(c); await frena('ospite'); const m = await mio(); await tieniNome(m.id, p); return rispondi(r, env, { ok: true }); }
      case 'codice': {                                                                                  // la risposta è la stessa per un indirizzo nuovo e per uno conosciuto: non si scopre chi gioca
        const scopo = (c.scopo ?? 'entrare') as Scopo; if (!Object.hasOwn(SERVE, scopo)) throw new Rifiuto('richiesta'); if (scopo === 'cancellare' && !DATI.regole.cancellazione.approvato) throw new Rifiuto('niente_qui', 404);
        const email = pulisciEmail(c.email); await frena('codice'); const p = await (await posta(email)).chiedi(scopo, scopo === 'cancellare' ? (await mio()).id : undefined); if ('diversa' in p) throw new Rifiuto('email_diversa'); if ('tra' in p) throw new Rifiuto('aspetta', 429, { tra: Math.ceil(p.tra / 1000) });
        await spedisci(env, { a: email, tipo: 'codice', codice: p.codice, scopo }); return rispondi(r, env, { ok: true, ...(env.PROVA === '1' && { prova: p.codice }) });
      }
      case 'entra': {                                                                                   // con il gettone di un conto di prova, l'indirizzo si dà a quel conto (docs/01.1)
        const email = pulisciEmail(c.email), codice = testo(c.codice, 6, /^\d{6}$/), d = dispositivo(c.dispositivo); await frena('entra');
        const prova = r.headers.has('Authorization') ? await mio() : null, v = await (await posta(email)).verifica(codice, prova?.id ?? nuovoConto(), !!prova); if (!v.ok) throw new Rifiuto(v.motivo, 400, v.rimasti === undefined ? {} : { rimasti: v.rimasti });
        const s = await apri(v.conto, d, maschera(email)); if (s.dispositivoNuovo) await spedisci(env, { a: email, tipo: 'dispositivo', nome: d.nome }); return rispondi(r, env, { ...s, nuovo: v.nuovo });
      }
      case 'recupero': {
        const codice = pulisciRecupero(testo(c.codice, 40, /^[\w\s-]+$/)), d = dispositivo(c.dispositivo); await frena('recupero'); const i = await impronta('recupero:' + codice), indice = env.INDICE.getByName('recupero/' + i, DOVE), id = await indice.chi();
        if (!id || !(await contoDi(env, id).recupera(i))) throw new Rifiuto('recupero_sbagliato'); await indice.lascia(id); const s = await apri(id, d, null); return rispondi(r, env, { ...s, recupero: await recupero(id, await impronta(s.gettone.slice(id.length))) });
      }
      case 'conto': { await frena('conto'); const m = await mio(); return rispondi(r, env, await m.conto.vista(m.segno)); }
      case 'nuovo-recupero': { await frena('conto'); const m = await mio(); return rispondi(r, env, { recupero: await recupero(m.id, m.segno) }); }
      case 'cancella': {                                                                                // un personaggio, dopo aver chiesto un codice all'indirizzo del conto (docs/01.1). Spenta = come se non ci fosse
        if (!DATI.regole.cancellazione.approvato) throw new Rifiuto('niente_qui', 404); const nome = testo(c.nome, 40, /^\p{L}[\p{L}\p{N} '-]*$/u), email = pulisciEmail(c.email), codice = testo(c.codice, 6, /^\d{6}$/); await frena('entra'); const m = await mio();
        const ferma = await m.conto.ostacolo(m.segno, nome); if (ferma) throw new Rifiuto(ferma);   // prima di consumare il codice
        const v = await (await posta(email)).conferma('cancellare', codice, m.id); if (!v.ok) throw new Rifiuto(v.motivo, 400, v.rimasti === undefined ? {} : { rimasti: v.rimasti }); const f = await m.conto.cancella(m.segno, nome); if (!f.ok) throw new Rifiuto(f.motivo); return rispondi(r, env, f);
      }
      case 'tieni': { if (!DATI.regole.cancellazione.approvato) throw new Rifiuto('niente_qui', 404); const nome = testo(c.nome, 40, /^\p{L}[\p{L}\p{N} '-]*$/u); await frena('conto'); const m = await mio(); return rispondi(r, env, { ok: await m.conto.tieni(m.segno, nome) }); }
      case 'rinomina': {                                                                                // docs/01.1: un nome nuovo nei primi giorni. Spenta = come se non ci fosse
        if (!DATI.regole.cambioNome.approvato) throw new Rifiuto('niente_qui', 404); const nome = testo(c.nome, 40, /^\p{L}[\p{L}\p{N} '-]*$/u), nuovo = testo(c.nuovo, 40, /^[^\p{C}]+$/u).trim(); await frena('nome'); const m = await mio(), f = await m.conto.rinomina(m.segno, nome, nuovo); if (!f.ok) throw new Rifiuto(f.motivo); return rispondi(r, env, f);
      }
      case 'letti': { await frena('conto'); const m = await mio(); return rispondi(r, env, { ok: await m.conto.letti(m.segno) }); }
      case 'scollega': { await frena('conto'); const m = await mio(); return rispondi(r, env, { ok: await m.conto.scollega(m.segno, c.id === undefined ? null : testo(c.id, 40, /^[\w-]+$/)) }); }
      case 'esci': { await frena('conto'); const m = await mio(); return rispondi(r, env, { ok: await m.conto.esci(m.segno) }); }
      default: throw new Rifiuto('niente_qui', 404);
    }
  } catch (e) { if (e instanceof Rifiuto) return rispondi(r, env, { motivo: e.motivo, ...e.dati }, e.stato); console.error('accesso', che, e); return rispondi(r, env, { motivo: 'riprova' }, 500); }
}
