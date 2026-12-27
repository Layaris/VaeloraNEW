// Le bancarelle viste dal server (docs/13.2, docs/CONTRATTI.md). Non sa niente di Cloudflare: si prova da sola, come stanza.ts.
//
// Chi tiene che cosa. Finché una bancarella è aperta la verità (roba e Aurei messi da parte) sta nella zona dove è stata aperta, in una riga sua.
// La scheda del padrone dice solo "ce l'ho là" (scheda.banco); la copia che ha nel salvataggio serve a guardarla, mai a prendere.
// Quando chiude: se il padrone è qui, tutto passa nella sua scheda e la riga sparisce nella stessa scrittura. Se è altrove la riga resta, chiusa,
// finché la zona dove gioca non l'ha messa nella sua scheda e lo dice. In ogni momento c'è un posto solo che vale, anche se si ferma tutto a metà.
import type { Oggetto, StatoBancarella } from '@vaelora/protocol';
import { convertiTesto, DATI } from '@vaelora/shared';
import type { Entita, FattiInterni, IdEntita, Simulazione } from '@vaelora/sim';
import { cedi, inCitta, puoComprare } from '@vaelora/sim/src/bancarella/index.ts';
import { copia, metti } from '@vaelora/sim/src/oggetti/borsa.ts';
import { chiave } from './altrove.ts';
import type { Banco, Compera, Esito, EsitoOrdine, Notizia, Ordine, PortaMercato, PortaPresenze, PortaZona, Ricerca, Scheda, VenditaFatta } from './ambiente.ts';

/** Un foglio da scrivere insieme alle schede. banco: una bancarella. compera: com'è finito un ordine da lontano. notizia: da dire al mercato. guerra: le guerre partite da qui. testo null = si toglie */
export interface Foglio { genere: 'banco' | 'compera' | 'notizia' | 'guerra'; chiave: string; testo: string | null }
/** quello che la zona sa di chi gioca, per la bancarella e le compere */
export interface Cliente {
  id: IdEntita; /** da scrivere subito, insieme agli altri legati */ legato: boolean;
  /** dove sta la sua bancarella. aspetta: quella zona non ha ancora risposto, da qui non si tocca niente */ banco?: { zona: string; id: string; numero: number; aspetta?: boolean };
  compere: Compera[]; comprando?: boolean;
}
export interface OpzioniBancarelle<P extends Cliente> {
  nome: string; adesso(): number; sim(): Simulazione | null; fogli(genere: Foglio['genere']): { chiave: string; testo: string }[]; foglio(genere: Foglio['genere'], chiave: string): string | null;
  mercato?(): PortaMercato; presenze?(regno: string): PortaPresenze; zona?(nome: string): PortaZona;
  /** chi è nel mondo di questa zona */ persone(): Iterable<P>; persona(id: IdEntita): P | undefined; /** è ancora qui */ qui(p: P): boolean;
  /** scrive adesso, in un colpo solo, le schede legate e i fogli */ scrivi(): void; ragione(p: P, che: string): void; esito(p: P, e: Esito, ricorda?: boolean): void;
}
const NOTIZIE_INSIEME = 200, errore = (e: unknown) => { console.error('bancarelle', e); };

export function creaBancarelle<P extends Cliente>(o: OpzioniBancarelle<P>) {
  const banchi = new Map<string, Banco>(), notizie = new Map<string, string>(), sporchi = new Map<string, Foglio>(), daDire = new Set<string>();
  let spedendo = false, commissione = 0;
  for (const f of o.fogli('banco')) banchi.set(f.chiave, JSON.parse(convertiTesto(f.testo)) as Banco); for (const f of o.fogli('notizia')) notizie.set(f.chiave, convertiTesto(f.testo)); if (notizie.size) void spedisci();
  const segna = (genere: Foglio['genere'], k: string, testo: string | null) => { sporchi.set(`${genere}/${k}`, { genere, chiave: k, testo }); };
  const annota = (k: string, n: Notizia) => { const t = JSON.stringify(n); notizie.set(k, t); segna('notizia', k, t); };
  /** cresce sempre, anche se la bancarella dopo si apre in un'altra zona */ const numeroDopo = (b?: Banco) => Math.max((b?.numero ?? 0) + 1, Math.floor(o.adesso()));
  const persona = (nome: string): P | undefined => { const s = o.sim(); if (s) for (const g of s.mondo.giocatori.values()) if (chiave(g.nome) === chiave(nome)) return o.persona(g.id); return undefined; };
  const entita = (p: P): Entita | undefined => (o.qui(p) ? o.sim()?.mondo.giocatori.get(p.id) : undefined);
  const montata = (nome: string) => !!o.sim()?.mondo.s.bancarelle?.aperta(nome), scaduta = (b: Banco) => b.stato.finoA * 1000 <= o.adesso();

  function tieni(b: Banco) { const k = chiave(b.nome); banchi.set(k, b); segna('banco', k, JSON.stringify(b)); annota('banco:' + k, { banco: { nome: b.nome, zona: o.nome, numero: b.numero, stato: b.stato.finoA ? b.stato : null } }); }
  function dimentica(b: Banco) { const k = chiave(b.nome); banchi.delete(k); segna('banco', k, null); annota('banco:' + k, { banco: { nome: b.nome, zona: o.nome, numero: numeroDopo(b), stato: null } }); }
  /** le 24 ore sono finite mentre qui era tutto spento */
  function chiudiScaduta(b: Banco): Banco { if (!b.stato.finoA || montata(b.nome) || !scaduta(b)) return b; const c: Banco = { ...b, numero: numeroDopo(b), stato: { ...b.stato, finoA: 0 } }; tieni(c); return c; }
  function venduta(da: string, a: string, v: { uid: string; id: string; piu: number; quanti: number }, prezzo: number, tassa: number) {
    const r: VenditaFatta = { id: crypto.randomUUID(), quando: Math.floor(o.adesso()), zona: o.nome, da, a, uid: v.uid, oggetto: v.id, piu: v.piu, quanti: v.quanti, prezzo, tassa, commissione }; annota('vendita:' + r.id, { vendita: r });
  }

  /** la simulazione dice che una bancarella è cambiata */
  function fatto(f: FattiInterni['bancarella']) {
    const k = chiave(f.nome), b0 = banchi.get(k), p = f.padrone && o.persona(f.padrone.id); if (f.padrone && !p) return;     // sta entrando in questo momento: ci pensa `entrato`
    if (f.stato.finoA) { const b: Banco = { nome: f.nome, id: b0?.stato.finoA ? b0.id : crypto.randomUUID(), numero: numeroDopo(b0), stato: structuredClone(f.stato) }; tieni(b); if (p) p.banco = { zona: o.nome, id: b.id, numero: b.numero }; }
    else if (p) { if (b0) dimentica(b0); p.banco = undefined; }                                                             // chiusa col padrone qui: da adesso vale la sua scheda
    else if (b0) tieni({ ...b0, numero: numeroDopo(b0), stato: structuredClone(f.stato) });
    if (p) { p.legato = true; o.ragione(p, 'bancarella'); } else daDire.add(k); if (!f.vendita) return;
    const { a, nome, cosa, prezzo, tassa } = f.vendita, c = a && o.persona(a.id); venduta(f.nome, nome, cosa, prezzo, tassa); if (c) { c.legato = true; o.ragione(c, 'bancarella:' + f.nome); } if (p) o.ragione(p, 'venduto:' + nome);
  }

  // ---- il padrone va e viene
  const vuota = (s: StatoBancarella | undefined): StatoBancarella | undefined => s && { ...s, finoA: 0, merce: [], incasso: 0 };
  /** Prima che entri, se la sua bancarella è in un'altra zona: la scheda prende lo stato di adesso. Da qui in poi si decide in `accogli`. */
  async function chiedi(nome: string, scheda: Scheda | null): Promise<Banco | null | 'aspetta' | undefined> {
    const b = scheda?.banco; if (!b || b.zona === o.nome) return undefined; try { return await o.zona!(b.zona).banco(nome, b.id); } catch (e) { errore(e); return 'aspetta'; }
  }
  /** A mondo acceso e subito prima di entrare: mette nella scheda la bancarella giusta. Ridà quello che la zona deve ricordare di chi entra. */
  function accogli(nome: string, scheda: Scheda | null, r: Awaited<ReturnType<typeof chiedi>>): Pick<Cliente, 'banco' | 'legato'> & { preso?: { zona: string; id: string } } {
    const st = scheda?.salvato.stato, dove = scheda?.banco, mio = banchi.get(chiave(nome)); if (!st) return { legato: false };
    if (mio && (!dove || dove.zona === o.nome)) {
      const b = chiudiScaduta(mio); if (dove?.id !== b.id) console.error('bancarella senza padrone', o.nome, nome);
      if (b.stato.finoA) { st.bancarella = structuredClone(b.stato); return { banco: { zona: o.nome, id: b.id, numero: b.numero }, legato: false }; }
      dimentica(b); if (dove?.id === b.id) st.bancarella = structuredClone(b.stato); return { legato: true };
    }
    if (!dove) { if (st.bancarella?.finoA) st.bancarella = { ...st.bancarella, finoA: 0 }; return { legato: false }; }
    if (r === 'aspetta') { delete st.bancarella; return { banco: { ...dove, numero: 0, aspetta: true }, legato: false }; }
    if (!r) { st.bancarella = vuota(st.bancarella); return { legato: true }; }                                              // già consegnata: quello che c'era non è più là
    if (!r.stato.finoA) { st.bancarella = r.stato; return { legato: true, preso: dove }; }
    if (scaduta(r)) { delete st.bancarella; return { banco: { ...dove, numero: r.numero, aspetta: true }, legato: false }; }   // sta chiudendo adesso
    st.bancarella = r.stato; return { banco: { ...dove, numero: r.numero }, legato: false };
  }
  const preso = (nome: string, b: { zona: string; id: string }) => { void o.zona?.(b.zona).bancoPreso(nome, b.id).catch(errore); };
  /** notizie della bancarella che uno di qui ha in un'altra zona */
  function arriva(b: Banco) {
    const p = persona(b.nome), s = o.sim(), mia = p?.banco; if (!s || !p || !mia || mia.id !== b.id || mia.zona === o.nome || b.numero < mia.numero) return;
    if (b.stato.finoA) { if (scaduta(b)) { mia.aspetta = true; return; } p.banco = { zona: mia.zona, id: mia.id, numero: b.numero }; s.bancarella(b.nome, b.stato); return; }
    p.banco = undefined; s.bancarella(b.nome, b.stato); p.legato = true; o.ragione(p, 'bancarella'); o.scrivi(); preso(b.nome, mia);
  }
  async function avvisa(b: Banco) { if (persona(b.nome) || !o.presenze || !o.zona) return; try { const z = await o.presenze(b.stato.regno).dove(b.nome); if (z && z !== o.nome) await o.zona(z).bancoAltrove(b); } catch (e) { errore(e); } }

  // ---- quello che si dice al mercato: resta scritto qui finché non l'ha ricevuto
  async function spedisci() {
    if (spedendo || !o.mercato || !notizie.size) return; spedendo = true; const l = [...notizie].slice(0, NOTIZIE_INSIEME); let bene = false;
    try { await o.mercato().riceve(l.map(([, t]) => JSON.parse(t) as Notizia)); bene = true; for (const [k, t] of l) if (notizie.get(k) === t) { notizie.delete(k); segna('notizia', k, null); } o.scrivi(); } catch (e) { errore(e); } finally { spedendo = false; }
    if (bene && notizie.size) void spedisci();
  }

  // ---- comprare da lontano (docs/13.2)
  /** La zona della bancarella: toglie la roba, mette da parte gli Aurei e ricorda com'è finita, tutto in una scrittura. Lo stesso ordine due volte ha la stessa risposta. */
  function ordine(q: Ordine): EsitoOrdine {
    const no = (motivo: string): EsitoOrdine => ({ ok: false, motivo }), gia = sporchi.get('compera/' + q.id)?.testo ?? o.foglio('compera', q.id); if (gia) return JSON.parse(convertiTesto(gia)) as EsitoOrdine;
    const ricorda = (r: EsitoOrdine) => { segna('compera', q.id, JSON.stringify(r)); o.scrivi(); return r; }; if (q.annulla) return ricorda(no('mercato.annullata'));
    const b = banchi.get(chiave(q.di)); if (!b?.stato.finoA || (!montata(b.nome) && scaduta(b))) return no('bancarella.chiusa'); if (chiave(q.a) === chiave(b.nome)) return no('non_valida'); if (!puoComprare(b.stato, q.regno, q.qui)) return no('scambio.altro_regno');
    if (montata(b.nome)) { commissione = q.commissione; try { const r = o.sim()!.mondo.s.bancarelle!.daLontano(b.nome, q.uid, q.prezzo, q.a); return r.ok ? ricorda({ ok: true, oggetto: r.oggetto }) : r; } finally { commissione = 0; } }
    const c: Banco = { ...b, numero: numeroDopo(b), stato: structuredClone(b.stato) }, r = cedi(c.stato, q.uid, q.prezzo, o.adesso() / 1000); if (!r.ok) return r;     // qui non c'è nessuno: basta la riga, il mondo resta spento
    tieni(c); commissione = q.commissione; venduta(c.nome, q.a, r.oggetto, r.prezzo, r.tassa); commissione = 0; daDire.add(chiave(c.nome)); return ricorda({ ok: true, oggetto: r.oggetto });
  }
  const chiusa = (x: Compera) => { if (x.zona === o.nome) segna('compera', x.id, null); else void o.zona?.(x.zona).ordineChiuso(x.id).catch(errore); };
  /** Chi compra: gli Aurei sono già usciti e scritti. annulla: non si sa com'è andata, quindi o è già fatta o non si fa più. */
  async function concludi(p: P, x: Compera, annulla: boolean) {
    let e = entita(p), attesa = false; if (!e || p.comprando) return; p.comprando = true;
    const fatta = (y: Oggetto, attende = false) => o.esito(p, { t: 'esito', op: x.op, ok: true, dati: { id: y.id, piu: y.piu, quanti: y.quanti, aurei: x.costo, ...(attende && { attende }) } });
    try {
      if (!x.oggetto) {
        const q: Ordine = { id: x.id, di: x.di, uid: x.uid, prezzo: x.prezzo, commissione: x.costo - x.prezzo, a: e.nome, regno: e.regno!, qui: o.sim()!.mondo.mappa.id, ...(annulla && { annulla }) }, r = x.zona === o.nome ? ordine(q) : await o.zona!(x.zona).ordine(q);
        e = entita(p); if (!e || !p.compere.includes(x)) return;
        if (!r.ok) { p.compere = p.compere.filter((y) => y !== x); o.sim()!.mondo.s.giocatore.aurei(e, x.costo); p.legato = true; o.ragione(p, 'mercato, indietro:' + x.di); o.scrivi(); return o.esito(p, { t: 'esito', op: x.op, ok: false, motivo: r.motivo }); }
        x.oggetto = r.oggetto; if (!metti(structuredClone(e.g!.stato.borsa), copia(x.oggetto))) { p.legato = true; o.scrivi(); chiusa(x); return fatta(x.oggetto, true); }
      } else attesa = true;
      if (!metti(e.g!.stato.borsa, copia(x.oggetto))) return;                                                               // l'oggetto è già suo e scritto: arriva appena c'è posto
      p.compere = p.compere.filter((y) => y !== x); o.sim()!.mondo.sporca(e, 'borsa'); p.legato = true; o.ragione(p, 'mercato:' + x.di); o.scrivi();
      if (attesa) o.sim()!.mondo.manda({ t: 'annuncio', chiave: 'mercato.arrivata' }, { solo: p.id }); else { chiusa(x); fatta(x.oggetto); }
    } catch (y) { errore(y); } finally { p.comprando = false; }
  }
  async function compra(p: P, c: Ricerca) {
    const no = (motivo: string) => o.esito(p, { t: 'esito', op: c.op, ok: false, motivo }); let e = entita(p), t: Awaited<ReturnType<PortaMercato['trova']>>;
    if (!c.di || !c.uid || !c.prezzo || !e || chiave(c.di) === chiave(e.nome)) return no('non_valida'); if (p.comprando || p.compere.length) return no('mercato.aspetta'); p.comprando = true;
    try { t = await o.mercato!().trova(c.di, c.uid); } catch (x) { errore(x); return no('riprova'); } finally { p.comprando = false; }
    e = entita(p); if (!e) return; const st = e.g!.stato, s = o.sim()!; if (e.morto) return no('morto'); if (!t) return no('bancarella.venduto'); if (t.prezzo !== c.prezzo) return no('bancarella.prezzo_cambiato');
    const costo = t.prezzo + Math.ceil(t.prezzo * DATI.commercio.mercato.commissione); if (st.aurei < costo) return no('aurei'); if (!metti(structuredClone(st.borsa), copia(t.oggetto))) return no('borsa_piena');
    const x: Compera = { id: crypto.randomUUID(), op: c.op, zona: t.zona, di: c.di, uid: c.uid, prezzo: t.prezzo, costo }; s.mondo.s.giocatore.aurei(e, -costo); p.compere.push(x); p.legato = true; o.ragione(p, 'mercato, pagato:' + x.di); o.scrivi();
    await concludi(p, x, false);
  }
  async function cerca(p: P, c: Ricerca) {
    const e = entita(p); if (!e) return; try { const dati = await o.mercato!().cerca(c, e.regno!, o.sim()!.mondo.mappa.id); if (o.qui(p)) o.esito(p, { t: 'esito', op: c.op, ok: true, dati }, false); } catch (x) { errore(x); if (o.qui(p)) o.esito(p, { t: 'esito', op: c.op, ok: false, motivo: 'riprova' }, false); }
  }

  return {
    fatto, chiedi, accogli, arriva, ordine, segna,
    /** quante sono aperte qui */ aperte: () => [...banchi.values()].filter((b) => b.stato.finoA && (montata(b.nome) || !scaduta(b))).length,
    /** il mondo si è acceso: ogni bancarella torna al suo posto */
    monta(s: Simulazione) { for (const b of [...banchi.values()]) if (chiudiScaduta(b).stato.finoA) s.bancarella(b.nome, b.stato); },
    /** appena entrato. `r` è quello che ha ridato accogli */
    entrato(p: P, nome: string, r: { preso?: { zona: string; id: string } }) {
      const e = entita(p)!, st = e.g!.stato.bancarella; if (p.banco?.zona === o.nome && st) { const b = banchi.get(chiave(nome)); if (b && JSON.stringify(b.stato) !== JSON.stringify(st)) { fatto({ nome, padrone: e, stato: st }); } }   // gli Aurei che aspettavano sono appena passati a lui
      if (sporchi.size || p.legato) { p.legato = true; o.scrivi(); } if (r.preso) preso(nome, r.preso); for (const x of p.compere) { void concludi(p, x, true); break; }
    },
    banco(nome: string, id: string): Banco | null { const b = banchi.get(chiave(nome)); if (!b || b.id !== id) return null; const c = chiudiScaduta(b); if (c !== b) o.scrivi(); return c; },
    preso(nome: string, id: string) { const b = banchi.get(chiave(nome)); if (b?.id === id && !b.stato.finoA) { dimentica(b); o.scrivi(); } },
    ordineChiuso(id: string) { segna('compera', id, null); o.scrivi(); },
    zitto(p: P, op: string) { o.esito(p, { t: 'esito', op, ok: false, motivo: 'bancarella.muto' }, false); },
    /** comandi del mercato e della propria bancarella quando è altrove. true = ci ha pensato lui */
    comando(p: P, c: Parameters<Simulazione['comando']>[1]): boolean {
      if (c.t === 'bancarella') { if (c.azione === 'compra' || !p.banco || p.banco.zona === o.nome) return false; o.esito(p, { t: 'esito', op: c.op, ok: false, motivo: 'bancarella.altrove' }); return true; }
      if (c.t !== 'mercato') return false; const e = entita(p), s = o.sim(); if (!e || !s) return true;
      if (!o.mercato || !inCitta(s.mondo, e)) o.esito(p, { t: 'esito', op: c.op, ok: false, motivo: 'mercato.non_qui' }); else void (c.azione === 'compra' ? compra(p, c) : cerca(p, c)); return true;
    },
    /** ogni pochi secondi: quello che era rimasto a metà */
    batte() {
      void spedisci();
      for (const p of o.persone()) {
        if (p.compere.length) void concludi(p, p.compere[0]!, true); const mia = p.banco, e = entita(p); if (!mia || mia.zona === o.nome || !e || !o.zona) continue; const fino = e.g!.stato.bancarella?.finoA ?? 0;
        if (mia.aspetta || fino * 1000 <= o.adesso()) void o.zona(mia.zona).banco(e.nome, mia.id).then((b) => { if (b) arriva(b); else if (p.banco === mia && entita(p)) { p.banco = undefined; const v = vuota(e.g!.stato.bancarella); if (v) o.sim()!.bancarella(e.nome, v); } }).catch(errore);
      }
    },
    /** i fogli da scrivere adesso; se la scrittura fallisce si ridanno con `rimetti` */
    raccogli(): Foglio[] { const l = [...sporchi.values()]; sporchi.clear(); return l; },
    rimetti(l: Foglio[]) { for (const f of l) if (!sporchi.has(`${f.genere}/${f.chiave}`)) sporchi.set(`${f.genere}/${f.chiave}`, f); },
    sporche: () => sporchi.size > 0,
    /** scritto: adesso lo si può dire agli altri */
    scritti() { for (const k of daDire) { const b = banchi.get(k); if (b) void avvisa(b); } daDire.clear(); void spedisci(); },
  };
}
