// Le Compagnie viste da una zona: chiede all'archivio (compagnie.ts), porta le notizie a chi gioca qui, e prende gli Aurei della fondazione. Non sa niente di Cloudflare.
import type { Comando, Evento } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import { copri } from '@vaelora/shared/src/parole.ts';
import type { Entita, IdEntita, Simulazione } from '@vaelora/sim';
import { chiave } from './altrove.ts';
import type { ChiCompagnia, Esito, EsitoCompagnia, Fondazione, NotiziaCompagnia, PortaCompagnie, VistaCompagnia } from './ambiente.ts';

/** quello che la zona ricorda di chi gioca */
export interface Socio { id: IdEntita; legato: boolean; mutoFino: number; /** gli Aurei sono usciti e la Compagnia non si sa ancora se c'è */ fondazione?: Fondazione; fondando?: boolean; /** l'ultimo stato mandato, e se l'archivio ha già risposto */ compagnia?: VistaCompagnia; chiedeA?: number }
export interface OpzioniCompagnie<P extends Socio> { archivio?(): PortaCompagnie; adesso(): number; sim(): Simulazione | null; persone(): Iterable<P>; qui(p: P): boolean; /** scrive adesso le schede legate */ scrivi(): void; ragione(p: P, che: string): void; esito(p: P, e: Esito, ricorda?: boolean): void }
const F = DATI.compagnie.fondazione, errore = (e: unknown) => { console.error('compagnie', e); }, /** se l'archivio non risponde si richiede, ma piano */ RICHIEDI_MS = 30_000;
/** le azioni che scrivono parole per gli altri: chi è in silenzio non le fa */ const PAROLE = new Set(['prepara', 'messaggio', 'motto', 'vetrina', 'gradi']);

export function creaCompagnieZona<P extends Socio>(o: OpzioniCompagnie<P>) {
  const entita = (p: P): Entita | undefined => (o.qui(p) ? o.sim()?.mondo.giocatori.get(p.id) : undefined), chi = (e: Entita): ChiCompagnia => ({ nome: e.nome, regno: e.regno!, livello: e.livello, classe: e.g!.stato.classe });
  const manda = (e: Entita, ev: Evento) => o.sim()?.mondo.manda(ev, { solo: e.id });
  /** lo stato più nuovo vince: due notizie possono arrivare in disordine */
  function prendi(p: P, v: VistaCompagnia) {
    const e = entita(p); if (!e || (p.compagnia && p.compagnia.n >= v.n)) return; p.compagnia = v; const m = v.mia, prima = JSON.stringify(e.compagnia ?? null);
    o.sim()!.compagnia(e.id, m && { id: m.id, sigla: m.sigla, stendardo: m.stendardo }); if (prima !== JSON.stringify(e.compagnia ?? null)) p.legato = true; manda(e, { t: 'compagnia', ...v });
  }
  async function chiedi(p: P, nato = false) { const e = entita(p); if (!e || !o.archivio) return; p.chiedeA = o.adesso(); try { prendi(p, await o.archivio().entra(chi(e), nato)); } catch (x) { errore(x); } }

  /** Gli Aurei sono già usciti e scritti con questo id. O la Compagnia nasce, o tornano indietro; se l'archivio non risponde si richiede con lo stesso id. */
  async function concludi(p: P) {
    let e = entita(p); const f = p.fondazione; if (!e || !f || p.fondando || !o.archivio) return; p.fondando = true;
    try {
      const r = await o.archivio().fonda(chi(e), f.id); e = entita(p); if (!e || p.fondazione !== f) return; p.fondazione = undefined; p.legato = true;
      if (r.ok) o.ragione(p, 'fonda compagnia'); else { o.sim()!.mondo.s.giocatore.aurei(e, f.costo); o.ragione(p, 'compagnia, indietro'); } o.scrivi(); o.esito(p, { t: 'esito', op: f.op, ok: r.ok, ...(!r.ok && { motivo: r.motivo }) }); void chiedi(p);
    } catch (x) { errore(x); } finally { p.fondando = false; }
  }
  async function esegui(p: P, c: Extract<Comando, { t: 'compagnia' }>) {
    const e = entita(p)!, risponde = (r: EsitoCompagnia, ricorda = true) => o.esito(p, { t: 'esito', op: c.op, ok: r.ok, ...(r.motivo && { motivo: r.motivo }), ...(r.dati !== undefined && { dati: r.dati }) }, ricorda), fonda = c.azione === 'prepara' || c.azione === 'fonda';
    if (PAROLE.has(c.azione) && p.mutoFino > o.adesso()) return risponde({ ok: false, motivo: 'compagnia.muto' }); if (fonda && e.livello < F.livello) return risponde({ ok: false, motivo: 'compagnia.livello', dati: { n: F.livello } });
    if (c.azione === 'fonda' && (p.fondazione || e.g!.stato.aurei < F.costo)) return risponde({ ok: false, motivo: p.fondazione ? 'riprova' : 'aurei' });
    if (c.azione !== 'cerca' && c.testo) c.testo = copri(c.testo); if (c.vetrina) c.vetrina.testo = copri(c.vetrina.testo);
    try {
      const { vista, ...r } = await o.archivio!().comando(chi(e), c); if (!o.qui(p)) return; if (vista) prendi(p, vista); if (c.azione !== 'fonda' || !r.ok) return risponde(r, c.azione !== 'stato' && c.azione !== 'cerca');
      const ora = entita(p); if (!ora || p.fondazione || ora.g!.stato.aurei < F.costo) return risponde({ ok: false, motivo: p.fondazione ? 'riprova' : 'aurei' });
      o.sim()!.mondo.s.giocatore.aurei(ora, -F.costo); p.fondazione = { id: crypto.randomUUID(), op: c.op, costo: F.costo }; p.legato = true; o.ragione(p, 'fondazione'); o.scrivi(); await concludi(p);
    } catch (x) { errore(x); risponde({ ok: false, motivo: 'riprova' }, false); }
  }
  return {
    /** dopo che le altre zone sanno che è qui: una notizia di adesso lo trova */ entrato: (p: P, nato: boolean) => { void chiedi(p, nato).then(() => concludi(p)); },
    /** con il personaggio già fuori dal mondo */ uscito(e: Entita) { if (e.compagnia && o.archivio) void o.archivio().esce(e.nome, e.livello).catch(errore); },
    /** il client è ripartito da capo */ rientra(p: P) { const e = entita(p); if (e && p.compagnia) manda(e, { t: 'compagnia', ...p.compagnia }); },
    /** true = ci pensa lei */
    comando(p: P, c: Comando): boolean {
      if (!o.archivio) return false; if (c.t === 'compagnia') { void esegui(p, c); return true; } if (c.t !== 'chat' || c.canale !== 'compagnia') return false;
      const e = entita(p); if (!e || !c.testo.trim()) return true; const s = o.sim()!.mondo.s.sociale!, m = c.mostra && c.mostra.cosa !== 'gruppo' ? s.mostra(e, c.mostra).mostra : undefined, no = (motivo: string) => { const x = entita(p); if (x) manda(x, { t: 'esito', op: 'chat', ok: false, motivo }); };
      if (!e.compagnia && p.compagnia) no('compagnia.nessuna'); else void o.archivio().parla(e.nome, e.regno!, c.testo.slice(0, 200), m).then((r) => { if (!r.ok) no(r.motivo ?? 'riprova'); }).catch((x) => { errore(x); no('riprova'); }); return true;
    },
    arriva(l: NotiziaCompagnia[]) {
      const s = o.sim(); if (!s) return; const qui = new Map<string, P>(); for (const p of o.persone()) { const e = entita(p); if (e) qui.set(chiave(e.nome), p); }
      for (const n of l) for (const k of n.a) {
        const p = qui.get(k), e = p && entita(p); if (!p || !e) continue; if (n.vista) prendi(p, n.vista); if (n.detto) manda(e, { t: 'annuncio', ...n.detto });
        if (n.chat) manda(e, { t: 'chat', canale: 'compagnia', da: n.chat.da, testo: n.chat.testo, ora: s.mondo.ora, ...(n.chat.mostra && { mostra: n.chat.mostra }) });
      }
      if ([...qui.values()].some((p) => p.legato)) o.scrivi();
    },
    /** questa persona, che gioca qui, vuole inviti da `da`? */
    accetta(a: string, da: string): boolean { const s = o.sim(); if (s) for (const g of s.mondo.giocatori.values()) if (chiave(g.nome) === a) return s.mondo.s.sociale!.accetta(g, { nome: da } as Entita, 'compagnia'); return false; },
    /** ogni pochi secondi: le fondazioni rimaste a metà, e chi non ha ancora avuto risposta */
    batte() { for (const p of o.persone()) if (p.fondazione) void concludi(p); else if (!p.compagnia && o.archivio && p.chiedeA !== undefined && o.adesso() - p.chiedeA > RICHIEDI_MS) void chiedi(p); },
  };
}
