// Parla con l'accesso del server (apps/server/src/accesso.ts). Il gettone resta su questo dispositivo e viaggia solo nell'intestazione, mai nell'indirizzo.
import type { Fattezze } from '@vaelora/protocol';
export interface PersonaggioConto { nome: string; classe: string; corpo: string; fattezze?: Fattezze; regno: string; livello: number; via: string | null; ultimo: boolean; /** dove si è fermato e quando; i conti vecchi possono non averlo */ mappa?: string | null; x?: number; z?: number; visto?: number | null; /** quello che ha addosso e il grado della Fama (-4..4); un server vecchio può non dirli */ aspetto?: { arma?: string; armatura?: string; piuArma: number; piuArmatura: number; tinta?: string }; coperto?: boolean; fama?: number; /** in attesa di essere cancellato: quando se ne va (millisecondi) */ cancellato?: number }
export interface VistaConto {
  ospite: boolean; scade: number | null; email: string; recupero: boolean; sospeso: boolean; mutoFino: number; personaggi: PersonaggioConto[];
  dispositivi: { id: string; nome: string; creata: number; usata: number; questo: boolean }[]; avvisi: { id: number; tipo: string; testo: string; quando: number }[]; bloccati: string[]; /** giorni per ripensarci; manca se cancellare un personaggio è spento */ cancellazione?: number;
}
export interface Canale { n: number; giocatori: number; affollato: boolean }
export type Esito<T = Record<string, never>> = ({ ok: true } & T) | { ok: false; motivo: string; tra?: number; rimasti?: number };
const GETTONE = 'vaelora.accesso', DISPOSITIVO = 'vaelora.dispositivo', ATTESA_MS = 12_000;
const leggi = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, scrivi = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* memoria vietata: vale finché la pagina è aperta */ } };

/** "Chrome su Windows": quello che serve a riconoscerlo nell'elenco, niente di più */
export function nomeDispositivo(ua = navigator.userAgent): string {
  const b = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const s = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : ''; return s ? `${b} / ${s}` : b;
}
/** @param rete l'indirizzo del gioco (ws://…/zona): l'accesso sta sullo stesso server */
export function creaServizio(rete: string) {
  const base = new URL(rete, location.href); base.protocol = base.protocol.replace('ws', 'http'); const radice = base.origin; let gettone = leggi(GETTONE), id = leggi(DISPOSITIVO);
  if (!id) { id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); scrivi(DISPOSITIVO, id); }
  const dispositivo = { id, nome: nomeDispositivo() }, tieni = (g: string | null) => { gettone = g; scrivi(GETTONE, g); };
  async function chiama<T>(che: string, corpo: object = {}, conGettone = false): Promise<Esito<T>> {
    try {
      const r = await fetch(`${radice}/accesso/${che}`, { method: 'POST', body: JSON.stringify(corpo), headers: conGettone && gettone ? { Authorization: 'Bearer ' + gettone } : {}, signal: AbortSignal.timeout(ATTESA_MS) }), d = await r.json();
      return r.ok ? { ...d, ok: d.ok ?? true } : { ...d, ok: false, motivo: d.motivo ?? 'riprova' };
    } catch { return { ok: false, motivo: 'senza_rete' }; }
  }
  const entrato = <T extends { gettone: string }>(r: Esito<T>) => { if (r.ok) tieni(r.gettone); return r; };
  return {
    get gettone() { return gettone; }, dimentica: () => tieni(null),
    /** con il personaggio già scelto il nome si prenota insieme al conto: una richiesta sola, e se è preso il conto non nasce */ ospite: async (nasce?: { nome: string; classe: string }) => entrato(await chiama<{ gettone: string }>('ospite', { dispositivo, ...nasce })), /** chi ha già un conto prenota il nome del personaggio nuovo */ nome: (nome: string, classe: string) => chiama('nome', { nome, classe }, true),
    /** il codice vale solo per lo scopo per cui si chiede */ codice: (email: string, scopo: 'entrare' | 'cancellare' = 'entrare') => chiama<{ /** solo in locale: l'e-mail non parte davvero */ prova?: string }>('codice', { email, scopo }, scopo === 'cancellare'),
    /** se si è già dentro come ospite, l'indirizzo si dà a quel conto */ entra: async (email: string, codice: string, collega: boolean) => entrato(await chiama<{ gettone: string; nuovo: boolean }>('entra', { email, codice, dispositivo }, collega)),
    recupero: async (codice: string) => entrato(await chiama<{ gettone: string; recupero: string }>('recupero', { codice, dispositivo })),
    conto: async (): Promise<Esito<{ conto: VistaConto }>> => { const r = await chiama<VistaConto>('conto', {}, true); if (r.ok) return { ok: true, conto: r }; if (r.motivo === 'gettone') tieni(null); return r; },
    nuovoRecupero: () => chiama<{ recupero: string }>('nuovo-recupero', {}, true), letti: () => chiama('letti', {}, true), cancella: (nome: string, email: string, codice: string) => chiama<{ scade: number }>('cancella', { nome, email, codice }, true), tieni: (nome: string) => chiama('tieni', { nome }, true), scollega: (quale?: string) => chiama('scollega', quale ? { id: quale } : {}, true),
    async esci() { const r = await chiama('esci', {}, true); tieni(null); return r; },
    async canali(mappa: string): Promise<Canale[] | null> { try { const r = await fetch(`${radice}/canali/${mappa}`, { signal: AbortSignal.timeout(ATTESA_MS) }); return r.ok ? ((await r.json()) as { canali: Canale[] }).canali : null; } catch { return null; } },
  };
}
export type Servizio = ReturnType<typeof creaServizio>;
