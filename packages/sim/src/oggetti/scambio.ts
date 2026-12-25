// SCAMBIO DIRETTO (docs/13.2): due giocatori vicini, una finestra a due. Le cose restano nella borsa di chi le offre fino all'ultimo istante:
// chi si scollega, cade, si allontana o viene colpito non perde niente. Alla seconda conferma passa tutto in un colpo solo, o non passa niente.
import type { Oggetto, StatoScambio } from '@vaelora/protocol';
import { DATI, primaLibera, voceCatalogo } from '@vaelora/shared';
import type { Comando, Entita, IdEntita, Mondo } from '../nucleo.ts';
import { DOPO_RIFIUTO, INVITO_VALIDO } from '../gruppo/index.ts';
import { type Borsa, copia, metti, origine } from './borsa.ts';
import { battezza, no, privato, VICINO_AL_PNG } from './privato.ts';

const { dalLivello, caselle: CASELLE, bloccoSecondi: BLOCCO } = DATI.regole.scambio;
/** "Porto Franco è l'unico posto dove i due regni commerciano" (docs/13.2) */ const PORTO_FRANCO = 'porto_franco';
/** ogni tanti passi si guarda se le cose offerte ci sono ancora (alla fine si guarda sempre) */ const RIVEDI = 5;
/** m: la stessa vicinanza che serve per parlare con le persone del villaggio */ const VICINI = VICINO_AL_PNG;

interface Lato { e: Entita; offerte: (Oggetto | null)[]; aurei: number; pronto: boolean; conferma: boolean; /** rari e leggendari tolti durante lo scambio: l'altro li vede evidenziati */ tolti: Oggetto[] }
interface Scambio { lati: [Lato, Lato]; versione: number; /** prima non si conferma */ liberoA: number }
type C = Extract<Comando, { t: 'scambio' }>;

/** com'è fatto un oggetto, a parte quanti sono: se cambia mentre è offerto (Fabbro, Incisioni) non è più quello che l'altro ha visto */
const impronta = (o: Oggetto) => { const { quanti: _, ...r } = copia(o); return JSON.stringify(r); };
const prezioso = (o: Oggetto) => o.rarita === 'raro' || o.rarita === 'leggendario';
const area = (o: Oggetto) => { const [l, a] = voceCatalogo(o.id).ingombro; return a * 100 + l; };

export function creaScambio(m: Mondo) {
  const aperti = new Set<Scambio>(), di = new Map<IdEntita, Scambio>();
  const inviti = new Map<IdEntita, { da: IdEntita; scade: number }[]>(), rifiuti = new Map<string, number>();
  const di2 = (s: Scambio, e: Entita): [Lato, Lato] => (s.lati[0].e === e ? [s.lati[0], s.lati[1]] : [s.lati[1], s.lati[0]]);
  const borsa = (l: Lato): Borsa => l.e.g!.stato.borsa;

  const foto = (l: Lato): StatoScambio['io'] => ({ caselle: l.offerte.map((o) => o && copia(o)), aurei: l.aurei, pronto: l.pronto, conferma: l.conferma });
  function racconta(s: Scambio) {
    for (const l of s.lati) {
      const [io, tu] = di2(s, l.e);
      m.manda({ t: 'scambio', scambio: { versione: s.versione, con: { id: tu.e.id, nome: tu.e.nome, livello: tu.e.livello }, io: foto(io), altro: foto(tu), attesa: Math.max(0, Math.round((s.liberoA - m.ora) * 100) / 100), tolti: tu.tolti.map(copia) } }, { solo: l.e.id });
    }
  }
  /** ogni modifica annulla le conferme di tutti e due e fa ripartire i secondi di blocco */
  function cambiato(s: Scambio) { s.versione++; s.liberoA = m.ora + BLOCCO; for (const l of s.lati) l.pronto = l.conferma = false; racconta(s); }
  function chiudi(s: Scambio, motivo?: string) {
    aperti.delete(s);
    for (const l of s.lati) { di.delete(l.e.id); m.manda({ t: 'scambio', scambio: null, fine: motivo ? 'annullato' : 'fatto', ...(motivo && { motivo }) }, { solo: l.e.id }); }
  }
  /** null = può andare avanti */
  function impedimento(a: Entita, b: Entita): string | null {
    if (a.morto || b.morto) return 'scambio.caduto';
    if (Math.hypot(a.x - b.x, a.z - b.z) > VICINI) return 'scambio.lontani';
    return m.s.combattimento.inCombattimento(a) || m.s.combattimento.inCombattimento(b) ? 'scambio.combattimento' : null;
  }
  const trova = (b: Borsa, o: Oggetto) => b.findIndex((x) => !!x && x.uid === o.uid && !x.bloccato && x.quanti >= o.quanti && impronta(x) === impronta(o));
  /** toglie dall'offerta quello che intanto non c'è più o è cambiato. true = era tutto a posto */
  function rivedi(s: Scambio): boolean {
    let intero = true;
    for (const l of s.lati) {
      l.offerte.forEach((o, i) => { if (o && trova(borsa(l), o) < 0) { ritira(l, i); intero = false; } });
      if (l.aurei > l.e.g!.stato.aurei) { l.aurei = 0; intero = false; }
    }
    return intero;
  }
  function ritira(l: Lato, i: number) { const o = l.offerte[i]!; l.offerte[i] = null; if (prezioso(o)) l.tolti = [...l.tolti.filter((x) => x.uid !== o.uid), o]; }

  function apri(a: Entita, b: Entita) {
    const lato = (e: Entita): Lato => ({ e, offerte: new Array(CASELLE).fill(null), aurei: 0, pronto: false, conferma: false, tolti: [] });
    const s: Scambio = { lati: [lato(a), lato(b)], versione: 1, liberoA: m.ora }; aperti.add(s); di.set(a.id, s); di.set(b.id, s); racconta(s);
  }
  /** Le due borse nuove si preparano da parte: si toccano quelle vere solo quando entra tutto. */
  function concludi(s: Scambio) {
    const [a, b] = s.lati; if (!rivedi(s)) { cambiato(s); return no('scambio.cambiato'); }
    const nuove = new Map(s.lati.map((l) => [l, borsa(l).map((o) => o && copia(o))]));
    const prendi = (l: Lato) => l.offerte.filter((o) => !!o).sort((x, y) => area(y) - area(x)).map((o) => {
      const n = nuove.get(l)!, i = trova(n, o), x = n[i]!; if (x.quanti === o.quanti) { n[i] = null; return x; }
      x.quanti -= o.quanti; return m.s.oggetti.crea(o.id, { quanti: o.quanti, rarita: o.rarita, livello: o.livello });
    });
    const daA = prendi(a), daB = prendi(b), elenco = (l: Oggetto[]) => l.map((o) => ({ uid: o.uid, id: o.id, quanti: o.quanti, piu: o.piu, rarita: o.rarita }));
    const passa = [[b, daA], [a, daB]] as const;
    for (const [chi, cose] of passa) for (const o of cose) if (!metti(nuove.get(chi)!, battezza(chi.e, o, m.caso))) {
      for (const l of s.lati) l.conferma = l.pronto = false; racconta(s);
      for (const l of s.lati) m.manda({ t: 'esito', op: 'scambio', ok: false, motivo: l === chi ? 'borsa_piena' : 'scambio.borsa_altrui' }, { solo: l.e.id });
      return null;
    }
    for (const l of s.lati) { l.e.g!.stato.borsa = nuove.get(l)!; m.sporca(l.e, 'borsa'); const p = privato(l.e); if (p.rinnovo && l.offerte.some((o) => o?.uid === p.rinnovo!.uid)) delete p.rinnovo; }
    if (a.aurei !== b.aurei) { m.s.giocatore.aurei(a.e, b.aurei - a.aurei); m.s.giocatore.aurei(b.e, a.aurei - b.aurei); }
    const dA = elenco(daA), dB = elenco(daB);
    chiudi(s); m.annuncia('scambio', { da: a.e, a: b.e, aureiDa: a.aurei, aureiA: b.aurei, daDa: dA, daA: dB });
    // l'esito con un nome suo dice al server di salvare subito tutti e due
    m.manda({ t: 'esito', op: 'scambio_fatto', ok: true, dati: { dati: dA, ricevuti: dB, aurei: b.aurei - a.aurei } }, { solo: a.e.id });
    m.manda({ t: 'esito', op: 'scambio_fatto', ok: true, dati: { dati: dB, ricevuti: dA, aurei: a.aurei - b.aurei } }, { solo: b.e.id });
    return null;
  }

  function chiedi(e: Entita, chi: IdEntita | undefined) {
    const b = chi === undefined ? undefined : m.giocatori.get(chi); if (!b || b === e) return no('scambio.nessuno');
    if (di.has(e.id)) return no('scambio.gia'); if (di.has(b.id)) return no('scambio.occupato');
    if (e.livello < dalLivello) return no('livello'); if (b.livello < dalLivello) return no('scambio.livello_altro');
    if (b.regno !== e.regno && m.mappa.id !== PORTO_FRANCO) return no('scambio.altro_regno');
    if (m.s.sociale?.accetta(b, e, 'scambio') === false) return no('sociale.non_accetta'); const x = impedimento(e, b); if (x) return no(x);
    if (inviti.get(e.id)?.some((i) => i.da === b.id && i.scade > m.ora)) return accetta(e, b.id);           // si erano cercati tutti e due
    if (inviti.get(b.id)?.some((i) => i.da === e.id && i.scade > m.ora)) return no('scambio.gia_chiesto'); if ((rifiuti.get(e.id + '>' + b.id) ?? 0) > m.ora) return no('scambio.rifiutato_da_poco');
    inviti.set(b.id, [...(inviti.get(b.id) ?? []).filter((i) => i.scade > m.ora), { da: e.id, scade: m.ora + INVITO_VALIDO }]);
    m.manda({ t: 'scambio', scambio: null, invito: { da: e.id, nome: e.nome } }, { solo: b.id }); return { ok: true, motivo: 'scambio.chiesto' };
  }
  function accetta(e: Entita, da: IdEntita | undefined) {
    const l = inviti.get(e.id) ?? [], i = da === undefined ? l.at(-1) : l.find((x) => x.da === da), a = i && m.giocatori.get(i.da); if (!i || !a || i.scade <= m.ora) return no('scambio.scaduto');
    if (di.has(e.id)) return no('scambio.gia'); if (di.has(a.id)) return no('scambio.occupato'); const x = impedimento(a, e); if (x) return no(x);
    inviti.set(e.id, l.filter((k) => k !== i)); apri(a, e); return { ok: true };
  }
  function comando(e: Entita, c: C): { ok: boolean; motivo?: string } | null {
    if (c.azione === 'chiedi') return chiedi(e, c.chi); if (c.azione === 'accetta') return accetta(e, c.chi);
    if (c.azione === 'rifiuta') {
      const l = inviti.get(e.id) ?? [], via = c.chi === undefined ? l : l.filter((i) => i.da === c.chi); inviti.set(e.id, l.filter((i) => !via.includes(i)));
      for (const i of via) { rifiuti.set(i.da + '>' + e.id, m.ora + DOPO_RIFIUTO); m.manda({ t: 'esito', op: 'scambio', ok: false, motivo: 'scambio.rifiutato' }, { solo: i.da }); } return { ok: true };
    }
    const s = di.get(e.id); if (!s) return no('scambio.nessuno'); const [io, tu] = di2(s, e);
    switch (c.azione) {
      case 'annulla': chiudi(s, 'scambio.annullato'); return { ok: true };
      case 'metti': {
        const b = borsa(io), o = b[origine(b, c.casella ?? -1)], quanti = c.quanti ?? o?.quanti ?? 0; if (!o) return no('vuota'); if (o.bloccato) return no('bloccato');
        if (!Number.isInteger(quanti) || quanti < 1 || quanti > o.quanti) return no('quanti'); if (io.offerte.some((x) => x?.uid === o.uid)) return no('scambio.gia_messo');
        const i = io.offerte.indexOf(null); if (i < 0) return no('scambio.pieno');
        io.offerte[i] = { ...copia(o), quanti }; io.tolti = io.tolti.filter((x) => x.uid !== o.uid); cambiato(s); return { ok: true };
      }
      case 'togli': { const i = io.offerte.findIndex((x) => x && x.uid === c.uid); if (i < 0) return no('vuota'); ritira(io, i); cambiato(s); return { ok: true }; }
      case 'aurei': {
        if (!Number.isSafeInteger(c.aurei) || c.aurei! < 0) return no('quanti'); if (c.aurei! > e.g!.stato.aurei) return no('aurei');
        if (c.aurei !== io.aurei) { io.aurei = c.aurei!; cambiato(s); } return { ok: true };
      }
    }
    // da qui: pronto e conferma. Valgono solo per quello che si è visto davvero
    if (c.versione !== s.versione) return no('scambio.cambiato'); if (m.ora < s.liberoA) return no('scambio.aspetta');
    if (c.azione === 'pronto') { if (!io.pronto) { io.pronto = true; racconta(s); } return { ok: true }; }
    if (c.azione !== 'conferma') return no('non_valida'); if (!io.pronto || !tu.pronto) return no('scambio.non_pronti');
    io.conferma = true; if (tu.conferma) return concludi(s); racconta(s); return { ok: true };
  }

  m.quando('uscito', ({ chi }) => { inviti.delete(chi.id); const s = di.get(chi.id); if (s) chiudi(s, 'scambio.uscito'); });
  return {
    /** la linea è caduta e tornata: la finestra si riapre com'era */ rientra(e: Entita) { const s = di.get(e.id); if (s) racconta(s); },
    comando(e: Entita, c: C) { const r = e.morto ? no('morto') : comando(e, c); if (r) m.manda({ t: 'esito', op: 'scambio', ...r }, { solo: e.id }); },
    passo() { for (const s of aperti) { const x = impedimento(s.lati[0].e, s.lati[1].e); if (x) chiudi(s, x); else if (m.passo % RIVEDI === 0 && !rivedi(s)) cambiato(s); } },
  };
}
