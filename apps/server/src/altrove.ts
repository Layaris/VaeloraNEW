// Chi gioca negli altri canali (docs/16.1): sussurri e amici da un canale all'altro. La simulazione conosce solo chi è nel suo canale; il resto si aggiunge qui.
import type { Comando, CosaMostrata, Evento } from '@vaelora/protocol';
import type { Entita, IdEntita, Simulazione } from '@vaelora/sim';
import type { EsitoSussurro, PortaPresenze, PortaZona, PostoBanco, RigaAltrove } from './ambiente.ts';

export const chiave = (nome = '') => nome.trim().toLowerCase();
/** ogni quanto una zona dice "ci sono ancora", e dopo quanto silenzio non le si crede più (è caduta) */ export const BATTE_OGNI_MS = 60_000, SCADE_MS = 150_000;

export interface OpzioniAltrove { nome: string; presenze(regno: string): PortaPresenze; zona(nome: string): PortaZona; /** le bancarelle aperte di queste persone, in tutti i canali */ banchi?(nomi: string[]): Promise<PostoBanco[]> }
/** La parte di una zona che parla con le altre. Se le altre non rispondono il gioco va avanti lo stesso: si vede solo chi è qui. */
export function creaAltrove(o: OpzioniAltrove, sim: () => Simulazione | null) {
  const qui = new Map<string, Entita>(), altrove = new Map<string, RigaAltrove>(), detto = new Map<string, string>(), /** bancarelle aperte in altri canali da amici che adesso non giocano */ banchi = new Map<string, PostoBanco>(); let vita = crypto.randomUUID() as string;
  const amici = (e: Entita) => (e.g!.stato.amici ?? []).map((a) => a.nome), haAmico = (e: Entita, nome: string) => amici(e).some((a) => chiave(a) === chiave(nome));
  const riga = (e: Entita): RigaAltrove => ({ nome: e.nome, zona: o.nome, livello: e.livello, classe: e.g!.stato.classe, ...(e.g!.stato.assente && { assente: true }) });
  const bancoDi = (e: Entita): PostoBanco | undefined => { const b = e.g!.stato.bancarella, fino = (b?.finoA ?? 0) * 1000; return b && fino > Date.now() ? { nome: e.nome, mappa: b.mappa, canale: b.canale ?? 1, fino } : undefined; };
  const segnaBanco = (nome: string, b: PostoBanco | undefined) => { if (b) banchi.set(chiave(nome), b); else banchi.delete(chiave(nome)); };
  /** chiede all'archivio delle bancarelle; vero = per qualcuno è cambiato qualcosa */
  async function guardaBanchi(nomi: string[]) {
    if (!o.banchi || !nomi.length) return []; const mia = vita, trovati = new Map((await o.banchi(nomi)).map((b) => [chiave(b.nome), b])), cambiati: string[] = []; if (vita !== mia) return [];
    for (const n of nomi) { const k = chiave(n), b = trovati.get(k); if (JSON.stringify(b) !== JSON.stringify(banchi.get(k))) { segnaBanco(k, b); cambiati.push(k); } } return cambiati;
  }
  const elenco = (e: Entita) => sim()?.mondo.s.sociale?.rientra(e);
  const errore = (e: unknown) => { console.error('altrove', e); };
  const togli = (e: Entita, nome: string) => sim()?.comando(e.id, { t: 'amico', azione: 'togli', nome });
  /** gli amici che stanno in altre zone, zona per zona */
  function perZona(e: Entita) { const m = new Map<string, string[]>(); for (const a of amici(e)) { const r = altrove.get(chiave(a)); if (r) m.set(r.zona, [...(m.get(r.zona) ?? []), a]); } return m; }

  return {
    qui: (nome: string) => qui.has(chiave(nome)),
    async entra(e: Entita) {
      qui.set(chiave(e.nome), e); altrove.delete(chiave(e.nome)); const io = riga(e); detto.set(chiave(e.nome), JSON.stringify(io));
      try {
        const trovati = await o.presenze(e.g!.stato.regno).segna(o.nome, vita, [io], amici(e)); if (qui.get(chiave(e.nome)) !== e) return;
        void guardaBanchi(amici(e).filter((a) => !qui.has(chiave(a)) && !trovati.some((r) => chiave(r.nome) === chiave(a)))).then((c) => { if (c.length && qui.get(chiave(e.nome)) === e) elenco(e); }).catch(errore); if (!trovati.length) return;
        for (const r of trovati) if (!qui.has(chiave(r.nome))) altrove.set(chiave(r.nome), r); elenco(e);
        await Promise.all([...perZona(e)].map(async ([z, l]) => { for (const n of await o.zona(z).amicoAltrove(io, true, l)) if (qui.get(chiave(e.nome)) === e) togli(e, n); }));
      } catch (x) { errore(x); }
    },
    /** da chiamare con il personaggio già fuori dal mondo */
    async esce(e: Entita) {
      if (qui.get(chiave(e.nome)) !== e) return; qui.delete(chiave(e.nome)); detto.delete(chiave(e.nome)); const banco = bancoDi(e), io: RigaAltrove = { ...riga(e), ...(banco && { banco }) };
      segnaBanco(e.nome, banco); if (banco) for (const x of qui.values()) if (haAmico(x, e.nome)) elenco(x);
      await Promise.all([o.presenze(e.g!.stato.regno).esce(o.nome, e.nome), ...[...perZona(e)].map(([z, l]) => o.zona(z).amicoAltrove(io, false, l))]).catch(errore);
    },
    /** la zona si è spenta: quella che si riaccende è un'altra */ spenta() { qui.clear(); altrove.clear(); detto.clear(); banchi.clear(); vita = crypto.randomUUID(); },
    /** una volta al minuto: livelli e assenze cambiati, amici usciti da zone cadute */
    async batte() {
      const regni = new Map<string, RigaAltrove[]>(), cercati = [...altrove.values()], mia = vita;
      for (const [k, e] of qui) { const l = regni.get(e.g!.stato.regno) ?? []; regni.set(e.g!.stato.regno, l); const r = riga(e), t = JSON.stringify(r); if (detto.get(k) !== t) { detto.set(k, t); l.push(r); } }
      try {
        const trovati = new Map((await Promise.all([...regni].map(([regno, l]) => o.presenze(regno).segna(o.nome, vita, l, cercati.map((r) => r.nome))))).flat().map((r) => [chiave(r.nome), r])); if (vita !== mia) return;
        const cambiati = new Set<string>(); for (const r of cercati) { const k = chiave(r.nome), n = trovati.get(k); if (altrove.get(k) !== r || JSON.stringify(n) === JSON.stringify(r)) continue; if (n) altrove.set(k, n); else altrove.delete(k); cambiati.add(k); }
        // una bancarella può finire o svuotarsi senza il padrone; e di chi è sparito con la sua zona non si sapeva
        if (banchi.size) { const cari = new Set([...qui.values()].flatMap((e) => amici(e).map(chiave))); for (const k of banchi.keys()) if (!cari.has(k)) banchi.delete(k); } for (const k of await guardaBanchi([...new Set([...banchi.keys(), ...[...cambiati].filter((k) => !altrove.has(k))])])) cambiati.add(k); if (vita !== mia) return;
        if (cambiati.size) for (const e of qui.values()) if (amici(e).some((a) => cambiati.has(chiave(a)))) elenco(e);
      } catch (x) { errore(x); }
    },
    /** un'altra zona dice che uno è entrato o uscito da lei. Risponde con i nomi di chi, qui, non lo ha più tra gli amici. */
    amicoAltrove(r: RigaAltrove, dentro: boolean, a: string[]): string[] {
      const k = chiave(r.nome), no: string[] = []; if (qui.has(k)) return no; if (dentro) altrove.set(k, r); else if (altrove.get(k)?.zona === r.zona) { altrove.delete(k); segnaBanco(k, r.banco); } else return no;
      for (const n of a) { const e = qui.get(chiave(n)); if (!e) continue; if (haAmico(e, r.nome)) elenco(e); else no.push(e.nome); } return no;
    },
    /** `da` ha tolto `a` dagli amici: se sta in un altro canale lo si toglie anche là */
    async tolto(da: Entita, a: string) { const r = altrove.get(chiave(a)); if (r && haAmico(da, a)) await o.zona(r.zona).amicoTolto(a, da.nome).catch(errore); },
    amicoTolto(a: string, da: string) { const e = qui.get(chiave(a)); if (e && haAmico(e, da)) togli(e, da); },
    /** le righe di chi è collegato in un altro canale */
    completa(ev: Extract<Evento, { t: 'amici' }>): Evento {
      if (!ev.amici?.some((a) => a.stato === 'scollegato' && (altrove.has(chiave(a.nome)) || banchi.has(chiave(a.nome))))) return ev;
      return { ...ev, amici: ev.amici.map((a) => { if (a.stato !== 'scollegato') return a; const r = altrove.get(chiave(a.nome)), b = banchi.get(chiave(a.nome)); if (!r) return b && b.fino > Date.now() ? { ...a, stato: 'bancarella', mappa: b.mappa, canale: b.canale } : a; const [mappa, canale] = r.zona.split('/'); return { nome: r.nome, ...(a.nota && { nota: a.nota }), stato: r.assente ? 'assente' : 'collegato', livello: r.livello, classe: r.classe, mappa, canale: +canale! }; }) };
    },
    async sussurra(e: Entita, a: string, testo: string, cosa?: Extract<Comando, { t: 'chat' }>['mostra']) {
      const m = sim()!.mondo, solo: { solo: IdEntita } = { solo: e.id }, no = (motivo: string) => m.manda({ t: 'esito', op: 'chat', ok: false, motivo }, solo); testo = testo.slice(0, 200);
      const m2 = cosa && cosa.cosa !== 'gruppo' ? m.s.sociale!.mostra(e, cosa).mostra : undefined, con = m2 && { mostra: m2 };   // un gruppo vale solo nel suo canale: di là il numero del capo sarebbe di un altro
      try {
        const z = await o.presenze(e.g!.stato.regno).dove(a), r: EsitoSussurro = !z || z === o.nome ? { ok: false, motivo: 'sociale.non_qui' } : await o.zona(z).sussurro(e.nome, a, testo, m2, e.compagnia?.id);
        if (m.giocatori.get(e.id) !== e) return; if (!r.ok) return no(r.motivo);
        m.manda({ t: 'chat', canale: 'privato', da: e.nome, a: r.nome, testo, ora: m.ora, ...con }, solo); if (r.assente) m.manda({ t: 'annuncio', chiave: 'sociale.e_assente', valori: { nome: r.nome } }, solo);
      } catch (x) { errore(x); if (m.giocatori.get(e.id) === e) no('riprova'); }
    },
    /** un sussurro che arriva da un altro canale: decide chi lo riceve, con le stesse regole di chi è qui */
    sussurro(da: string, a: string, testo: string, mostra?: CosaMostrata, compagnia?: number): EsitoSussurro {
      const b = qui.get(chiave(a)), s = sim(); if (!b || !s) return { ok: false, motivo: 'sociale.non_qui' }; if (!s.mondo.s.sociale!.accetta(b, { nome: da, ...(compagnia !== undefined && { compagnia: { id: compagnia } }) } as Entita, 'sussurri')) return { ok: false, motivo: 'sociale.non_accetta' };
      s.mondo.manda({ t: 'chat', canale: 'privato', da, a: b.nome, testo, ora: s.mondo.ora, ...(mostra && { mostra }) }, { solo: b.id }); return { ok: true, nome: b.nome, assente: !!b.g!.stato.assente };
    },
  };
}
