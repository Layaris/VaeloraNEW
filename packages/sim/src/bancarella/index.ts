// BANCARELLE (docs/13.2): si apre a Porto Franco e nelle capitali, resta aperta 24 ore anche se il padrone se ne va, chi passa guarda e compra.
// La roba esce dalla borsa quando si apre e sta in stato.bancarella: non è mai in due posti. Ogni cambio si annuncia, perché il server lo salvi subito.
import type { StatoBancarella, Vendita } from '@vaelora/protocol';
import { DATI, oraItaliana } from '@vaelora/shared';
import type { Comando, Entita, IdEntita, Mondo, PezzoScambiato, SistemaBancarelle } from '../nucleo.ts';
import { copia, metti, origine } from '../oggetti/borsa.ts';
import { battezza, type Esito, no, privato, unaVolta, VICINO_AL_PNG } from '../oggetti/privato.ts';

const { bancarella: B, ampliamento, tassa: T } = DATI.commercio, DAL = DATI.regole.scambio.dalLivello, MERCANTE = DATI.eventi.giornalieri.find((e) => e.nome === 'Ora del Mercante')!;
/** m: due banchi non si montano uno sull'altro né addosso a una persona del villaggio (misura del modello) */ const SPAZIO = 3;
/** quante vendite si ricordano, e quante lettere sul cartello: misure tecniche */ const RICORDA = 20, SCRITTA = 32; const PREZZO_MASSIMO = 2 ** 40;
/** ogni quanti passi si guarda chi ha finito le sue ore */ const CONTROLLO = 20;
const chiave = (nome: string) => nome.trim().toLowerCase(), buono = (p: unknown): p is number => Number.isInteger(p) && (p as number) >= 1 && (p as number) <= PREZZO_MASSIMO;
type C = Extract<Comando, { t: 'bancarella' }>;
interface Banco { nome: string; id: IdEntita; st: StatoBancarella; /** chi la sta guardando */ guarda: Set<IdEntita> }

/** quanto si prende la tassa del mercato adesso, qui */
export function quotaTassa(mappa: string, adesso: number): number {
  const [h, min] = MERCANTE.ore[0]!.split(':').map(Number), da = h! * 3600 + min! * 60, ora = oraItaliana(adesso).secondi;
  return mappa === T.oraMercante.mappa && ora >= da && ora < da + MERCANTE.durata * 60 ? T.oraMercante.quota : T.quota;
}

export function creaBancarelle(m: Mondo, canale?: number): SistemaBancarelle {
  const banchi = new Map<string, Banco>(), perId = new Map<IdEntita, Banco>(), padrone = (b: Banco) => [...m.giocatori.values()].find((e) => chiave(e.nome) === chiave(b.nome));
  const suo = (e: Entita) => banchi.get(chiave(e.nome)), aperta = (st: StatoBancarella | undefined) => !!st && st.finoA > m.adesso();
  /** aperta, ma non in questo canale: da qui non si tocca */ const altrove = (e: Entita) => aperta(e.g!.stato.bancarella) && !suo(e);
  const vicino = (e: Entita, b: Banco) => Math.hypot(e.x - b.st.x, e.z - b.st.z) <= VICINO_AL_PNG;
  const mostra = (b: Banco, a: IdEntita[], chiusa = false) => { if (a.length) m.manda({ t: 'bancarella', id: b.id, di: b.nome, scritta: b.st.scritta, ...(!chiusa && { merce: b.st.merce.map((v) => ({ oggetto: copia(v.oggetto), prezzo: v.prezzo })) }) }, { a }); };
  function cambiata(b: Banco, vendita?: { a: Entita; cosa: PezzoScambiato; prezzo: number; tassa: number }) {
    const p = padrone(b); if (p) m.sporca(p, 'bancarella'); for (const id of b.guarda) { const e = m.giocatori.get(id); if (!e || !vicino(e, b)) b.guarda.delete(id); } mostra(b, [...b.guarda]);
    m.annuncia('bancarella', { nome: b.nome, ...(p && { padrone: p }), stato: b.st, ...(vendita && { vendita }) });
  }
  /** gli Aurei che aspettavano vanno al padrone appena c'è */
  function incassa(e: Entita, st: StatoBancarella, avvisa: boolean) { const n = st.incasso; if (!n || !m.s.giocatore.aurei(e, n)) return; st.incasso = 0; m.sporca(e, 'bancarella'); if (avvisa) m.manda({ t: 'annuncio', chiave: 'bancarella.mentre_non_ceri', valori: { n } }, { solo: e.id }); }
  function monta(nome: string, st: StatoBancarella): Banco {
    const x = m.aggiungi({ tipo: 'png', modello: `bancarella_${B.banchi[st.banco] ?? B.banchi[0]}_${st.colore}`, nome: st.scritta, livello: 0, x: st.x, z: st.z, dir: st.dir, regno: st.regno }), b: Banco = { nome, id: x.id, st, guarda: new Set() };
    banchi.set(chiave(nome), b); perId.set(x.id, b); return b;
  }
  function smonta(b: Banco) { b.st.finoA = 0; mostra(b, [...b.guarda], true); banchi.delete(chiave(b.nome)); perId.delete(b.id); m.togli(b.id, 'raccolto'); }
  /** quello che entra torna in borsa; il resto aspetta sulla bancarella chiusa */
  function restituisci(e: Entita, st: StatoBancarella) { const p = st.merce.length; st.merce = st.merce.filter((v) => !metti(e.g!.stato.borsa, v.oggetto)); if (st.merce.length !== p) m.sporca(e, 'borsa'); m.sporca(e, 'bancarella'); }

  /** toglie dalla borsa e prepara la riga; non cambia niente se qualcosa non va */
  function prepara(e: Entita, l: { casella: unknown; quanti?: unknown; prezzo: unknown }[]): Vendita[] | Esito {
    const b = e.g!.stato.borsa, visti = new Set<number>(), r: { i: number; quanti: number; prezzo: number }[] = [];
    for (const v of l) {
      if (typeof v !== 'object' || v === null) return no('non_valida'); const i = origine(b, v.casella as number), o = b[i], quanti = v.quanti ?? o?.quanti; if (!o || visti.has(i)) return no('vuota'); if (o.bloccato) return no('bloccato');
      if (!Number.isInteger(quanti) || (quanti as number) < 1 || (quanti as number) > o.quanti) return no('quanti'); if (!buono(v.prezzo)) return no('bancarella.prezzo_no'); visti.add(i); r.push({ i, quanti: quanti as number, prezzo: v.prezzo });
    }
    const p = privato(e), fatte = r.map(({ i, quanti, prezzo }) => { const o = b[i]!; if (p.rinnovo?.uid === o.uid) delete p.rinnovo; if (quanti === o.quanti) { b[i] = null; return { oggetto: o, prezzo }; } o.quanti -= quanti; return { oggetto: battezza(e, m.s.oggetti.crea(o.id, { quanti, rarita: o.rarita, livello: o.livello }), m.caso), prezzo }; });
    m.sporca(e, 'borsa'); return fatte;
  }
  function apri(e: Entita, c: C): Esito {
    const st = e.g!.stato, vecchia = st.bancarella, D = B.dove.find((d) => d.mappa === m.mappa.id) as { mappa: string; soloSicura?: boolean } | undefined;
    if (suo(e)) return no('bancarella.gia'); if (altrove(e)) return no('bancarella.altrove'); if (vecchia?.merce.length) return no('bancarella.da_riprendere');
    if (!D || (D.soloSicura && !m.mappa.sicure.some((z) => Math.hypot(e.x - z.x, e.z - z.z) <= z.raggio))) return no('bancarella.non_qui'); if (e.livello < DAL) return no('livello'); if (m.s.combattimento.inCombattimento(e)) return no('scambio.combattimento');
    const scritta = typeof c.scritta === 'string' ? c.scritta.trim().slice(0, SCRITTA) : '', banco = c.banco ?? 0, colore = c.colore ?? 0; if (!scritta) return no('bancarella.scritta_vuota'); if (!B.banchi[banco] || !B.colori[colore]) return no('non_valida');
    const posti = vecchia?.posti ?? B.oggetti; if (!Array.isArray(c.merce) || !c.merce.length) return no('bancarella.vuota'); if (c.merce.length > posti) return no('bancarella.piena');
    if (m.vicine(e.x, e.z, SPAZIO, 'png').length) return no('bancarella.troppo_vicino');
    const merce = prepara(e, c.merce); if (!Array.isArray(merce)) return merce;
    st.bancarella = { regno: st.regno, scritta, banco, colore, merce, posti, finoA: m.adesso() + B.ore * 3600, mappa: m.mappa.id, x: e.x, z: e.z, dir: e.dir, ...(canale !== undefined && { canale }), incasso: vecchia?.incasso ?? 0, vendite: [] };
    cambiata(monta(e.nome, st.bancarella)); return { ok: true };
  }
  function compra(e: Entita, c: C): Esito {
    const b = perId.get(c.chi!); if (!b) return no('bancarella.chiusa'); if (chiave(b.nome) === chiave(e.nome)) return no('non_valida'); if (!vicino(e, b)) return no('lontano'); if (b.st.regno !== e.regno && m.mappa.id !== T.oraMercante.mappa) return no('scambio.altro_regno');
    const i = b.st.merce.findIndex((v) => v.oggetto.uid === c.uid), v = b.st.merce[i]; if (!v) return no('bancarella.venduto'); if (v.prezzo !== c.prezzo) { mostra(b, [e.id]); return no('bancarella.prezzo_cambiato'); }
    const st = e.g!.stato; if (st.aurei < v.prezzo) return no('aurei'); const o = v.oggetto, cosa: PezzoScambiato = { uid: o.uid, id: o.id, quanti: o.quanti, piu: o.piu, rarita: o.rarita }; if (!metti(st.borsa, copia(o))) return no('borsa_piena');
    const tassa = Math.ceil(v.prezzo * quotaTassa(m.mappa.id, m.adesso())), netto = v.prezzo - tassa; m.s.giocatore.aurei(e, -v.prezzo); m.sporca(e, 'borsa'); b.st.merce.splice(i, 1); b.st.incasso += netto; b.st.vendite = [{ id: o.id, piu: o.piu, quanti: o.quanti, aurei: netto }, ...b.st.vendite].slice(0, RICORDA);
    const p = padrone(b); if (p) { incassa(p, b.st, false); m.manda({ t: 'esito', op: 'bancarella_venduto', ok: true, dati: { id: o.id, piu: o.piu, quanti: o.quanti, aurei: netto } }, { solo: p.id }); }
    cambiata(b, { a: e, cosa, prezzo: v.prezzo, tassa }); return { ok: true, dati: { id: o.id, piu: o.piu, quanti: o.quanti, aurei: v.prezzo } };
  }
  function fai(e: Entita, c: C): Esito {
    if (c.azione === 'apri') return apri(e, c); if (c.azione === 'compra') return compra(e, c);
    const st = e.g!.stato.bancarella, b = suo(e); if (altrove(e)) return no('bancarella.altrove'); if (!st) return no('bancarella.nessuna');
    switch (c.azione) {
      case 'chiudi': if (b) smonta(b); restituisci(e, st); m.annuncia('bancarella', { nome: e.nome, padrone: e, stato: st }); return { ok: true, dati: { restano: st.merce.length } };
      case 'togli': { const i = st.merce.findIndex((v) => v.oggetto.uid === c.uid); if (i < 0) return no('bancarella.venduto'); if (!metti(e.g!.stato.borsa, st.merce[i]!.oggetto)) return no('borsa_piena'); st.merce.splice(i, 1); m.sporca(e, 'borsa', 'bancarella'); break; }
      case 'metti': { if (!b) return no('bancarella.nessuna'); if (st.merce.length >= st.posti) return no('bancarella.piena'); const r = prepara(e, [{ casella: c.casella, quanti: c.quanti, prezzo: c.prezzo }]); if (!Array.isArray(r)) return r; st.merce.push(...r); break; }
      case 'prezzo': { const v = st.merce.find((k) => k.oggetto.uid === c.uid); if (!b || !v) return no('bancarella.venduto'); if (!buono(c.prezzo)) return no('bancarella.prezzo_no'); v.prezzo = c.prezzo; break; }
      case 'amplia': if (!ampliamento.aurei) return no('non_valida'); if (st.posti >= ampliamento.oggetti) return no('non_valida'); if (!m.s.giocatore.aurei(e, -ampliamento.aurei)) return no('aurei'); st.posti = ampliamento.oggetti; m.sporca(e, 'bancarella'); break;
      default: return no('non_valida');
    }
    if (b) cambiata(b); else m.annuncia('bancarella', { nome: e.nome, padrone: e, stato: st }); return { ok: true };
  }

  m.quando('entrato', ({ chi: e }) => {
    const st = e.g!.stato, b = suo(e); if (b) { st.bancarella = b.st; m.sporca(e, 'bancarella'); }                                    // quella viva vale più di quella salvata
    const s = st.bancarella; if (!s) return; if (!b && s.finoA && s.finoA <= m.adesso()) s.finoA = 0;
    if (!b && aperta(s) && s.mappa === m.mappa.id && (s.canale === undefined || s.canale === canale)) monta(e.nome, s);          // il canale era ripartito
    if (s.incasso && !altrove(e)) { incassa(e, s, true); m.annuncia('bancarella', { nome: e.nome, padrone: e, stato: s }); }
  });
  // chi esce porta via una copia: quella vera resta qui
  m.quando('uscito', ({ chi: e }) => { const b = suo(e); if (b) b.st = structuredClone(b.st); for (const k of banchi.values()) k.guarda.delete(e.id); });
  return {
    aperta(nome) { const b = banchi.get(chiave(nome)); return b ? { x: b.st.x, z: b.st.z } : null; },
    metti(nome, stato) {
      const b = banchi.get(chiave(nome)), e = [...m.giocatori.values()].find((g) => chiave(g.nome) === chiave(nome)), st = structuredClone(stato); if (b) return;
      if (e) { e.g!.stato.bancarella = st; m.sporca(e, 'bancarella'); if (!st.finoA) incassa(e, st, true); return; }
      if (aperta(st) && st.mappa === m.mappa.id && (st.canale === undefined || st.canale === canale)) monta(nome, st);
    },
    rientra(e) { for (const b of banchi.values()) b.guarda.delete(e.id); },
    comando(e, c) {
      if (c.t === 'interagisci') { const b = perId.get(c.id); if (!b) return false; if (e.morto || !vicino(e, b)) return true; b.guarda.add(e.id); mostra(b, [e.id]); return true; }
      if (c.t !== 'bancarella') return false; unaVolta(m, e, c.op, () => fai(e, c)); return true;
    },
    passo() {
      if (m.passo % CONTROLLO || !banchi.size) return; const ora = m.adesso();
      for (const b of [...banchi.values()]) if (b.st.finoA <= ora) { const p = padrone(b); smonta(b); if (p) { restituisci(p, b.st); m.manda({ t: 'annuncio', chiave: 'bancarella.finita' }, { solo: p.id }); } m.annuncia('bancarella', { nome: b.nome, ...(p && { padrone: p }), stato: b.st }); }
    },
  };
}
