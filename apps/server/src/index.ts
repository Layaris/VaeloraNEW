// Worker d'ingresso: smista e basta. Una richiesta per collegamento, nessuna durante il gioco.
import { caricaMappa } from '@vaelora/mappe';
import { DOVE, type Ambiente } from './ambiente.ts';
export { Zona } from './zona.ts';
export { Conto } from './conto.ts';

const conosciuta = (id: string) => { try { caricaMappa(id); return true; } catch { return false; } };

export default {
  async fetch(r: Request, env: Ambiente): Promise<Response> {
    const u = new URL(r.url), [, dove, mappa = 'valle_lumeria', canale] = u.pathname.split('/'), canali = Math.max(1, +env.CANALI || 1);
    if (r.method !== 'GET' || (dove !== 'zona' && dove !== 'stato')) return new Response('niente qui', { status: 404 });
    if (!conosciuta(mappa) || (canale !== undefined && !(/^\d{1,3}$/.test(canale) && +canale >= 1 && +canale <= canali))) return new Response('zona sconosciuta', { status: 404 });
    if (dove === 'stato') return env.PROVA === '1' ? Response.json(await env.ZONA.getByName(`${mappa}/${canale ?? 1}`, DOVE).rapporto()) : new Response('niente qui', { status: 404 });
    if (r.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('serve un WebSocket', { status: 426 });
    if (canale) return env.ZONA.getByName(`${mappa}/${+canale}`, DOVE).fetch(r);
    // Senza canale: il primo non affollato; se lo sono tutti, quello con meno gente. Nessuno resta fuori.
    const consigliati = +env.CONSIGLIATI_PER_CANALE || 1000; let meno = 1, quanti = Infinity;
    for (let i = 1; i <= canali; i++) { const q = await env.ZONA.getByName(`${mappa}/${i}`, DOVE).presenti(); if (q < quanti) { meno = i; quanti = q; } if (q < consigliati) break; }
    return env.ZONA.getByName(`${mappa}/${meno}`, DOVE).fetch(r);
  },
};
