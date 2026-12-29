// Le lettere del Messo (docs/41): l'archivio. Sta dentro la Piazza, sullo stesso SQLite e con le stesse pratiche: quello che esce da una borsa entra in una lettera nella stessa scrittura, e ne esce una volta sola.
// Una lettera senza niente dentro se ne va dopo i giorni scritti nei dati; una con Aurei o cose resta finché chi l'ha ricevuta non le prende.
import type { LetteraArrivata, Oggetto } from '@vaelora/protocol';
import { affrancatura, convertiTesto, PREZZO_MASSIMO, servizioAcceso, VILLAGGIO } from '@vaelora/shared';
import { chiave } from './altrove.ts';
import type { ChiPiazza, DettoPiazza, EsitoPratica, Pratica } from './ambiente.ts';

const V = VILLAGGIO.posta, GIORNO_MS = 86_400_000;
type Lettera = { n: number; chi: string; da: string; da_nome: string; regno: string; quando: number; testo: string; aurei: number; cosa: string; letta: number };
const no = (motivo: string, dati?: unknown): EsitoPratica => ({ ok: false, motivo, ...(dati !== undefined && { dati }) });

export function creaPosta(o: { sql<R>(testo: string, ...v: (string | number)[]): R[]; adesso(): number }) {
  const { sql } = o; let pronto = false;
  /** la tabella nasce con la prima lettera: con il Messo spento il database resta com'è */ function pronta() { if (pronto) return; pronto = true; sql('CREATE TABLE IF NOT EXISTS lettera (n INTEGER PRIMARY KEY AUTOINCREMENT, chi TEXT NOT NULL, da TEXT NOT NULL, da_nome TEXT NOT NULL, regno TEXT NOT NULL, quando INTEGER NOT NULL, testo TEXT NOT NULL, aurei INTEGER NOT NULL, cosa TEXT NOT NULL, letta INTEGER NOT NULL DEFAULT 0)'); sql('CREATE INDEX IF NOT EXISTS lettera_chi ON lettera (chi)'); }
  const nata = () => pronto || sql("SELECT 1 FROM sqlite_master WHERE name = 'lettera'").length > 0, quante = (dove: string, ...v: (string | number)[]) => sql<{ n: number }>('SELECT COUNT(*) AS n FROM lettera WHERE ' + dove, ...v)[0]!.n;
  /** le lettere vuote e vecchie se ne vanno quando qualcuno apre la cassetta */ const pulisci = (io: string) => sql("DELETE FROM lettera WHERE chi = ? AND aurei = 0 AND cosa = '' AND quando < ?", io, o.adesso() - V.giorni * GIORNO_MS);
  return {
    fai(c: ChiPiazza, q: Pratica, g: DettoPiazza[]): EsitoPratica | null {
      const io = chiave(c.nome), r = q.fa; if (r.azione !== 'scrivi' && r.azione !== 'prendi' && r.azione !== 'butta') return null; pronta();
      if (r.azione === 'scrivi') {
        const a = chiave(r.a), x = q.oggetto, manda = r.aurei; if (!servizioAcceso('posta') || a === io || !(Number.isInteger(manda) && manda >= 0 && manda <= PREZZO_MASSIMO) || (q.aurei ?? 0) !== manda + affrancatura(manda, !!x) || (!r.testo && !manda && !x)) return no('non_valida');
        pulisci(a); if (quante('chi = ?', a) >= V.cassetta) return no('posta.piena', { nome: r.a }); if (quante('chi = ? AND da = ? AND letta = 0', a, io) >= V.nonLette) return no('posta.aspetta', { nome: r.a });
        const { bloccato: _, ...y } = x ?? ({} as Oggetto); sql('INSERT INTO lettera (chi, da, da_nome, regno, quando, testo, aurei, cosa) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', a, io, c.nome, c.regno, Math.floor(o.adesso()), r.testo, manda, x ? JSON.stringify(y) : '');
        g.push({ a, regno: c.regno, n: 0, che: 'lettera', id: c.nome, piu: 0, quanti: 1, aurei: manda }); return { ok: true, dati: { aurei: -(q.aurei ?? 0), nome: r.a } };
      }
      const [l] = sql<Lettera>('SELECT * FROM lettera WHERE n = ? AND chi = ?', r.n, io); if (!l) return no('posta.sparita'); const piena = !!l.aurei || !!l.cosa;
      if (r.azione === 'butta') { if (piena) return no('posta.ha_cose'); sql('DELETE FROM lettera WHERE n = ?', l.n); return { ok: true }; }
      if (!piena) return no('aste.niente_da_ritirare'); sql("UPDATE lettera SET aurei = 0, cosa = '', letta = 1 WHERE n = ?", l.n); return { ok: true, aurei: l.aurei, ...(l.cosa && { oggetti: [JSON.parse(convertiTesto(l.cosa)) as Oggetto] }), dati: { ...(l.aurei && { aurei: l.aurei }), presa: true } };
    },
    /** la cassetta aperta: dalla più nuova. Da adesso sono lette */
    leggi(nome: string): LetteraArrivata[] { if (!nata()) return []; pronta(); const io = chiave(nome); pulisci(io); const l = sql<Lettera>('SELECT * FROM lettera WHERE chi = ? ORDER BY n DESC', io); if (l.some((x) => !x.letta)) sql('UPDATE lettera SET letta = 1 WHERE chi = ? AND letta = 0', io);
      return l.map((x) => ({ n: x.n, da: x.da_nome, testo: x.testo, fa: Math.max(0, Math.round((o.adesso() - x.quando) / 1000)), ...(x.aurei && { aurei: x.aurei }), ...(x.cosa && { cosa: JSON.parse(convertiTesto(x.cosa)) as Oggetto }), ...(!x.letta && { nuova: true }) })); },
    nuove(nome: string): number { return nata() ? quante('chi = ? AND letta = 0', chiave(nome)) : 0; },
    /** ha Aurei o cose in una lettera? Il suo nome non può passare a un altro */ impegni(nome: string) { return nata() && quante("chi = ? AND (aurei > 0 OR cosa <> '')", chiave(nome)) > 0; },
    dimentica(nome: string) { if (nata()) sql('DELETE FROM lettera WHERE chi = ?', chiave(nome)); },
    rinomina(prima: string, dopo: string) { if (nata()) { sql('UPDATE lettera SET chi = ? WHERE chi = ?', chiave(dopo), chiave(prima)); sql('UPDATE lettera SET da = ?, da_nome = ? WHERE da = ?', chiave(dopo), dopo, chiave(prima)); } },
  };
}
