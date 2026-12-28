// Worker d'ingresso: smista e basta. Una richiesta per collegamento, nessuna durante il gioco.
import { esisteMappa, istanza, MAPPA_SALA } from '@vaelora/mappe';
import { accesso, rispondi, type AmbienteAccesso } from './accesso.ts';
import { durataIstanza } from '@vaelora/sim/src/istanze.ts';
import { DOVE, type PortaZona } from './ambiente.ts';
import { chiaveNome, SANZIONI, type Conto, type Sanzione } from './conto.ts';
import type { Moderazione } from './moderazione.ts';
export { Zona } from './zona.ts';
export { Conto } from './conto.ts';
export { Freno, Indice, Posta, Presenze } from './indice.ts';
export { Compagnie } from './compagnie.ts';
export { Mercato } from './mercato.ts';
export { Moderazione } from './moderazione.ts';

/** docs/21.8: un canale nuovo si apre quando gli altri sono pieni all'80% di quanto si consiglia */ const APRE_AL = 0.8;
/** l'elenco dei canali vale per qualche secondo: chi apre la finestra non sveglia tutte le zone ogni volta */ const ELENCO_MS = 3000;
const elenchi = new Map<string, { quando: number; canali: { n: number; giocatori: number; affollato: boolean }[] }>();

async function canali(env: AmbienteAccesso, mappa: string) {
  const gia = elenchi.get(mappa), ora = Date.now(); if (gia && ora - gia.quando < ELENCO_MS) return gia.canali;
  const quanti = Math.max(1, +env.CANALI || 1), pieno = (+env.CONSIGLIATI_PER_CANALE || 1000) * APRE_AL;
  const tutti = await Promise.all(Array.from({ length: quanti }, async (_, i) => { const giocatori = await env.ZONA.getByName(`${mappa}/${i + 1}`, DOVE).presenti(); return { n: i + 1, giocatori, affollato: giocatori >= pieno }; }));
  // aperti: quelli con qualcuno, più il primo vuoto quando gli altri sono tutti affollati
  let lista = tutti.filter((c) => c.giocatori > 0); if (lista.every((c) => c.affollato)) { const vuoto = tutti.find((c) => !c.giocatori); if (vuoto) lista = [...lista, vuoto].sort((a, b) => a.n - b.n); }
  elenchi.set(mappa, { quando: ora, canali: lista }); return lista;
}
/** Solo in locale, al posto del Banco di regia che verrà (docs/21.11): leggere le segnalazioni e scrivere la decisione di una persona. */
/** il personaggio con questo nome. Chi è stato segnalato e poi ha cambiato nome si trova ancora, col nome di allora */
async function contoCheHa(env: AmbienteAccesso, nome: string): Promise<string | null> { for (let i = 0; i < 5; i++) { const q = env.INDICE.getByName(chiaveNome(nome), DOVE), chi = await q.chi(); if (chi) return chi; const verso = await q.verso(); if (!verso) return null; nome = verso; } return null; }
async function moderazione(r: Request, env: AmbienteAccesso): Promise<Response> {
  const m = env.MODERAZIONE.getByName('tutto', DOVE) as unknown as Moderazione; if (r.method === 'GET') return Response.json(await m.elenco(new URL(r.url).searchParams.has('tutte')));
  const c = (await r.json()) as { id?: number; nome?: string; decisione?: string; motivo?: string }, chi = await contoCheHa(env, String(c.nome ?? '')); if (!chi) return Response.json({ ok: false, motivo: 'sconosciuto' }, { status: 404 });
  const conto = env.CONTO.getByName(chi.split('/')[0]!, DOVE) as unknown as Conto; if (c.decisione === 'perdona') await conto.perdona(); else if (SANZIONI.includes(c.decisione as Sanzione)) await conto.sanziona(c.decisione as Sanzione, String(c.motivo ?? '')); else if (c.decisione !== 'niente') return Response.json({ ok: false, motivo: 'decisione' }, { status: 400 });
  if (typeof c.id === 'number') await m.decidi(c.id, String(c.decisione)); return Response.json({ ok: true });
}

/** Il numero di una Cripta o di una guerra comincia con il secondo in cui si è aperta (packages/sim/src/cripta e guerra): fuori dalla sua durata la zona non si crea nemmeno, così nessuno ne accende a caso. */
const zonaValida = (mappa: string, canale: string | undefined, quanti: number) => { if (!istanza(mappa)) return canale === undefined || (/^\d{1,3}$/.test(canale) && +canale >= 1 && +canale <= quanti); if (mappa === MAPPA_SALA) return /^[1-9]\d{0,8}$/.test(canale ?? ''); /* una per Compagnia, per sempre: chi può entrare lo dice il biglietto */ const eta = canale && /^\d{15}$/.test(canale) ? Date.now() / 1000 - +canale.slice(0, 10) : NaN; return eta > -60 && eta < durataIstanza(mappa); };

export default {
  async fetch(r: Request, env: AmbienteAccesso): Promise<Response> {
    const u = new URL(r.url), [, dove, mappa = 'valle_lumeria', canale] = u.pathname.split('/'), quanti = Math.max(1, +env.CANALI || 1), niente = () => new Response('niente qui', { status: 404 });
    if (dove === 'accesso') return accesso(r, env, mappa);
    if (dove === 'stato' && mappa === 'moderazione') return env.PROVA === '1' ? moderazione(r, env) : niente();
    if (r.method !== 'GET' || (dove !== 'zona' && dove !== 'stato' && dove !== 'canali')) return niente();
    if (!esisteMappa(mappa) || !zonaValida(mappa, canale, quanti) || (dove === 'canali' && istanza(mappa))) return new Response('zona sconosciuta', { status: 404 });
    if (dove === 'canali') return rispondi(r, env, { mappa, canali: await canali(env, mappa) });
    if (dove === 'stato') return env.PROVA === '1' ? Response.json(await env.ZONA.getByName(`${mappa}/${canale ?? 1}`, DOVE).rapporto()) : niente();
    if (r.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
    const zona = (n: number | string): PortaZona => env.ZONA.getByName(`${mappa}/${n}`, DOVE); if (canale) return zona(istanza(mappa) ? canale : +canale).fetch(r);
    // Senza canale: il primo non affollato; se lo sono tutti, quello con meno gente. Nessuno resta fuori.
    const pieno = (+env.CONSIGLIATI_PER_CANALE || 1000) * APRE_AL; let meno = 1, minimo = Infinity;
    for (let i = 1; i <= quanti; i++) { const q = await zona(i).presenti(); if (q < minimo) { meno = i; minimo = q; } if (q < pieno) break; }
    return zona(meno).fetch(r);
  },
};
