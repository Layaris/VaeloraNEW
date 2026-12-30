// LA CRIPTA DI LUMERIA (docs/09, dati/dungeon.json): lo stesso sistema fa la porta nella valle e le tre sale dentro.
// Ogni gruppo ha la sua Cripta, che è una simulazione a parte. Tutto quello che deve sopravvivere sta nel biglietto (biglietto.ts).
import { cripta as LUOGO, MAPPA_CRIPTA } from '@vaelora/mappe';
import type { Oggetto, PortaCripta, StatoCripta } from '@vaelora/protocol';
import { CRIPTA_DATI, curvaDi, MOSTRI, NUMERI_CRIPTA as N, RARI_CRIPTA, SIGILLO_CRIPTA, TIPI_MOSTRO, voceCatalogo } from '@vaelora/shared';
import type { Entita, Mondo, Salvataggio, SistemaCripta } from '../nucleo.ts';
import { aria, dist } from '../mostri/comune.ts';
import { attesaDi, mente } from '../mostri/index.ts';
import { conta, leva } from '../oggetti/borsa.ts';
import { tiraIncisioni } from '../oggetti/bottino.ts';
import { battezza, type Esito, no, privato, unaVolta } from '../oggetti/privato.ts';
import { type Biglietto, bigliettoDi, fuoriDa, restaDi, zonaDellaCripta } from './biglietto.ts';
export * from './biglietto.ts';

const [, MASSIMO] = CRIPTA_DATI.giocatori as [number, number], LIVELLO = CRIPTA_DATI.livello;
/** docs/09.1: vita x (0,35 + 0,65 x presenti / previsti) */
export const scala = (presenti: number) => 0.35 + (0.65 * Math.min(MASSIMO, Math.max(1, presenti))) / N.previsti;
/** misure tecniche: metri dal forziere per aprirlo; metri tra i mostri di un gruppo; metri del cerchio dei servi */
const PRESSO_FORZIERE = 7, LARGO = 2.3, /** metri: tra i pilastri e i sarcofagi del Trono il Re ci passa, ma la griglia delle strade non lo sa */ SOTTILE = 0.55, ATTORNO = 7, /** metri liberi attorno a dove nasce un servo; metri tra un servo e l'altro */ POSTO = 0.6, TRA_SERVI = 1.4;

export function creaCripta(m: Mondo, canale?: number): SistemaCripta {
  return m.mappa.id === MAPPA_CRIPTA ? creaDentro(m) : creaPorta(m, canale);
}
const vaiA = (m: Mondo, e: Entita, verso: string) => m.annuncia('passa', { chi: e, verso });
/** prende un pezzo dal forziere: tutto o niente, se la borsa è piena il forziere resta lì */
function premio(m: Mondo, e: Entita, scelta: number | undefined): Esito {
  const mio = privato(e), f = mio.forzieri?.[0], st = e.g!.stato; if (!f) return no('cripta.niente_forziere'); const o = f.scelte[scelta ?? -1]; if (!o) return no('missione.scelta');
  const prima = structuredClone(st.borsa), dati = [o, ...f.altri]; for (const x of dati) if (!m.s.oggetti.dai(e, { ...x })) { st.borsa = prima; m.sporca(e, 'borsa'); return no('borsa_piena'); }
  mio.forzieri!.shift(); if (!mio.forzieri!.length) delete mio.forzieri; mostraForziere(m, e);
  return { ok: true, dati: { presi: dati.map((x) => ({ id: x.id, quanti: x.quanti, piu: x.piu, rarita: x.rarita })) } };
}
function mostraForziere(m: Mondo, e: Entita) { const f = privato(e).forzieri?.[0]; m.manda({ t: 'cripta', premio: f ? { scelte: f.scelte } : null }, { solo: e.id }); }

// ------------------------------------------------------------------ fuori: la porta nella Piana dei Tumuli
function creaPorta(m: Mondo, canale?: number): SistemaCripta {
  const porta = m.mappa.luoghi?.find((l) => l.id === 'porta_cripta'); let aperte = 0;
  const vicino = (e: Entita) => !!porta && dist(e, porta) <= N.vicini;
  const impedito = (e: Entita): string | undefined => (e.livello < LIVELLO ? 'livello' : e.morto ? 'morto' : m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e) ? 'in_combattimento' : !vicino(e) ? 'lontano' : undefined);
  function guarda(e: Entita): PortaCripta {
    const chi = m.s.gruppo.membri(e), g = m.s.gruppo.stato(e), capo = !g || g.capo === e.id, sigilli = conta(e.g!.stato.borsa, SIGILLO_CRIPTA), b = privato(e).cripta, resta = b && !b.fatta ? restaDi(b, m.adesso()) : 0;
    const motivo = !capo ? 'gruppo.non_capo' : chi.length > MASSIMO ? 'cripta.troppi' : impedito(e) ?? (sigilli < 1 ? 'cripta.sigillo' : undefined);
    return { capo, sigilli, puo: !motivo, ...(motivo && { motivo }), ...(resta && { rientro: { sala: b!.sala, resta } }), chi: chi.map((x) => { const q = impedito(x); return { nome: x.nome, livello: x.livello, classe: x.g!.stato.classe, pronto: !q, ...(q && { motivo: q }) }; }) };
  }
  function apri(e: Entita): Esito {
    if (!porta) return no('cripta.non_qui'); const p = guarda(e); if (!p.puo) return no(p.motivo!);
    leva(e.g!.stato.borsa, SIGILLO_CRIPTA, 1); m.sporca(e, 'borsa');
    // unico per sempre: il secondo, il canale, il numero d'ordine. Da soli il canale non c'è e vale zero
    const id = `${Math.floor(m.adesso())}${String(canale ?? 0).padStart(3, '0')}${String(aperte++ % 100).padStart(2, '0')}`, fino = Math.floor(m.adesso()) + CRIPTA_DATI.limiteMinuti * 60;
    // chi non parte adesso e ha ancora aperta una Cripta sua se la tiene: non gliela si cancella da lontano
    const sua = (x: Entita) => { const b = privato(x).cripta; return !!impedito(x) && !!b && !b.fatta && restaDi(b, m.adesso()) > 0; };
    const membri = m.s.gruppo.membri(e).filter((x) => x.livello >= LIVELLO && !sua(x)).sort((a, b) => +(a === e) - +(b === e));   // il capo esce per ultimo: di là il gruppo si ritrova con lui a capo
    for (const x of membri) privato(x).cripta = { id, fino, sala: 0, da: { x: x === e || vicino(x) ? x.x : porta.x, z: x === e || vicino(x) ? x.z : porta.z, ...(canale !== undefined && { canale }) } };
    for (const x of membri) if (!impedito(x)) vaiA(m, x, zonaDellaCripta(privato(x).cripta!)); else m.manda({ t: 'annuncio', chiave: 'cripta.ti_aspettano' }, { solo: x.id });
    return { ok: true };
  }
  function rientra(e: Entita): Esito {
    const b = privato(e).cripta; if (!porta || !b || b.fatta || !restaDi(b, m.adesso())) return no('cripta.chiusa'); const q = impedito(e); if (q) return no(q);
    b.da = { ...b.da, x: e.x, z: e.z, ...(canale !== undefined && { canale }) }; vaiA(m, e, zonaDellaCripta(b)); return { ok: true };
  }
  return {
    arriva(s) {
      const b = bigliettoDi(s); if (!b?.dentro) return s; const r = structuredClone(s), q = bigliettoDi(r)!, eco = (r.extra.eco ?? null) as { x: number; z: number } | null;
      r.x = q.da.x; r.z = q.da.z; q.dentro = false; if (eco) { eco.x = q.da.x; eco.z = q.da.z; } else if (q.eco) r.extra.eco = q.eco; delete q.eco;   // l'Eco lasciato dentro si riprende alla porta
      return r;
    },
    soglia() {}, rientra(e) { if (privato(e).forzieri?.length) mostraForziere(m, e); },
    comando(e, c) {
      if (c.t !== 'cripta') return false;
      if (c.azione === 'guarda') { if (vicino(e)) m.manda({ t: 'cripta', porta: guarda(e) }, { solo: e.id }); return true; }
      unaVolta(m, e, c.op, () => (c.azione === 'apri' ? apri(e) : c.azione === 'rientra' ? rientra(e) : c.azione === 'premio' ? (vicino(e) ? premio(m, e, c.scelta) : no('lontano')) : no('cripta.non_qui'))); return true;
    },
  };
}

// ------------------------------------------------------------------ dentro
interface Gruppo { x: number; z: number; ondata: number; ondate: number; vivi: Entita[]; fatto: boolean; prossimaA: number }
function creaDentro(m: Mondo): SistemaCripta {
  const { SALE, FORZIERE, ostacoliCripta, chiuse } = LUOGO;
  let sala = 0, aperte = 0, fino = 0, fatta = false, accesa = false, pronta = false, gruppi: Gruppo[] = [], capo: Entita | null = null, colpi = 0, riforma = 0, furia = false, ricomincia = 0, cambiato = true, presenti = 1, vuota = 0, lottava = false, /** quando è cominciato lo scontro con il Re in corso; quello in cui è caduto */ scontro = 0, vinto = 0;
  const tutti = () => [...m.giocatori.values()], combattono = () => tutti().some((g) => !g.morto && m.s.combattimento.inCombattimento(g));
  const aOra = (vera: number) => m.ora + (vera - m.adesso());
  const stato = (): StatoCripta => ({
    sala, aperte, finoA: aOra(fino), ...(fatta && { fatta }), ...(sala === 0 && { gruppi: gruppi.map((g) => ({ fatto: g.fatto, restano: g.vivi.length, ondata: g.ondata, ondate: g.ondate })) }),
    ...(capo && { capo: capo.id }), ...(sala === 1 && capo && { scudo: { colpi, su: N.custode.colpi, ...(!colpi && { riforma }) } }), ...(furia && { furia }), ...(vuota && { vuota }), ...(ricomincia && { ricomincia }),
  });
  function porte() { const o = m.mappa.ostacoli; o.length = 0; o.push(...ostacoliCripta(chiuse(aperte))); }
  const inizio = (i: number) => { const p = SALE[Math.min(sala, 2)]!.inizio, l = (i % 4) - 1.5; return { x: p.x + l * 1.1, z: p.z, dir: Math.PI }; };

  // ---------------------------------------------------------------- chi c'è nella sala
  const mostri = () => m.elenco.filter((e) => e.tipo === 'mostro');
  function sgombra() { for (const e of [...mostri()]) m.togli(e.id, 'uscito'); gruppi = []; capo = null; colpi = 0; riforma = 0; furia = false; vuota = 0; lottava = false; scontro = 0; }
  function ondata(g: Gruppo, contro?: Entita) {
    g.ondata++; cambiato = true; const S = N.ossari.schiera;
    g.vivi = S.map((dato, i) => { const a = (i / S.length) * Math.PI * 2 + g.ondata, tiratore = MOSTRI.get(dato)!.tipo === 'tiratore', r = tiratore ? 0.5 : LARGO; return m.s.mostri.crea(dato, g.x + Math.sin(a) * r, g.z + Math.cos(a) * r, { branco: gruppi.indexOf(g) + 1, ...(contro && { bersaglio: contro.id }) }); });
  }
  const quanteOndate = () => N.ossari.ondate[Math.min(N.ossari.ondate.length, Math.max(1, presenti)) - 1]!;
  /** la vita del Re: dps tipico x previsti x durata (curva-livelli.json); il Custode ha quella della sua scheda */
  const vitaPiena = (dato: string) => (dato === N.re.chi ? curvaDi(MOSTRI.get(dato)!.livello).vitaBossPerGiocatore * N.previsti * N.re.vita : dato === N.custode.chi ? curvaDi(MOSTRI.get(dato)!.livello).mostro.vita * Number(TIPI_MOSTRO.elite!.vita) * N.custode.vita : 0);
  function popola() {
    sgombra(); cambiato = true; if (fatta) return; presenti = Math.max(1, m.giocatori.size);
    if (sala === 0) { gruppi = SALE[0].gruppi.map((p) => ({ ...p, ondata: 0, ondate: quanteOndate(), vivi: [], fatto: false, prossimaA: 0 })); for (const g of gruppi) ondata(g); return; }
    const chi = sala === 1 ? N.custode.chi : N.re.chi, p = SALE[sala as 1 | 2].capo; capo = m.s.mostri.crea(chi, p.x, p.z); capo.dir = 0; mente(capo).stato = 'riposo'; mente(capo).stanza = SALE[sala as 1 | 2].stanza; if (N.proposte.accese) mente(capo).attesa = N.proposte.attesaVuota; if (sala === 2) mente(capo).sottile = SOTTILE; vita(scala(presenti)); capo.vita = capo.vitaMax;
    if (sala === 1) { alza(); capo.difende = (da, tipo) => { if (!colpi) return 1; if (da.g && tipo !== 'dot') { colpi--; cambiato = true; if (!colpi) rotto(); } return 0; }; }
  }
  function vita(nuova: number) { const c = capo!, q = c.vita / c.vitaMax; c.vitaMax = Math.round(vitaPiena(c.m!.dato) * nuova); c.vita = Math.max(1, Math.round(c.vitaMax * q)); }
  function alza() { colpi = N.custode.colpi; riforma = 0; cambiato = true; m.s.combattimento.effetto(capo!, { id: 'scudo_runico', durata: CRIPTA_DATI.limiteMinuti * 60, da: capo! }); }
  /** dove nasce un servo: sul cerchio attorno al Re, dalla parte giusta; se lì c'è un pilastro, un braciere o un muro si gira poco alla volta, poi si stringe il cerchio */
  function postoServo(e: Entita, a: number, presi: { x: number; z: number }[]) {
    const R = SALE[2].stanza;
    for (let r = ATTORNO; r >= 2; r--) for (let k = 0; k < 24; k++) {
      const g = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 12), q = { x: e.x + Math.sin(g) * r, z: e.z + Math.cos(g) * r };
      if (q.x > R.x0 && q.x < R.x1 && q.z > R.z0 && q.z < R.z1 && aria(m, q.x, q.z) > POSTO && presi.every((p) => dist(p, q) > TRA_SERVI)) return q;
    }
    return { x: e.x, z: e.z };
  }
  function rotto() { const c = capo!; riforma = m.ora + N.custode.riforma; m.s.combattimento.togliEffetto(c, 'scudo_runico'); m.manda({ t: 'annuncio', chiave: 'cripta.scudo_rotto' }, 'tutti'); }

  // ---------------------------------------------------------------- avanti
  function segna() { for (const g of tutti()) { const b = privato(g).cripta; if (b) { b.sala = sala; if (fatta) { b.fatta = true; b.vinto = vinto; } } } }
  function avanti() { sala++; aperte = sala; porte(); Object.assign(m.mappa.nascita, SALE[sala]!.inizio); popola(); segna(); m.manda({ t: 'annuncio', chiave: sala === 1 ? 'cripta.sigillo_rotto' : 'cripta.trono' }, 'tutti'); }
  /** il forziere è di chi era nella sala mentre si combatteva il Re, anche se poi è caduto dalla linea (Daniele, 30/12/2026): lo dice il suo biglietto. Vale solo lo scontro vinto: se il Re guarisce si ricomincia */
  function combatteRe() { const R = SALE[2].stanza; scontro ||= m.adesso(); for (const g of tutti()) { const b = privato(g).cripta; if (b && ((g.x > R.x0 && g.x < R.x1 && g.z > R.z0 && g.z < R.z1) || capo!.m!.danni.has(g.id))) b.re = scontro; } }
  function forziere(e: Entita) {
    const mio = privato(e), b = mio.cripta; if (!b || b.avuto) return; if (!vinto || b.re !== vinto) return m.manda({ t: 'annuncio', chiave: 'cripta.senza_forziere' }, { solo: e.id }); b.avuto = true; const classe = e.g!.stato.classe, suoi = RARI_CRIPTA.filter((id) => voceCatalogo(id).classi.includes(classe)), altri = RARI_CRIPTA.filter((id) => !suoi.includes(id));
    const mescola = (l: string[]) => { const v = [...l], r: string[] = []; while (v.length) r.push(v.splice(m.caso.intero(0, v.length - 1), 1)[0]!); return r; };
    const crea = (id: string): Oggetto => battezza(e, m.s.oggetti.crea(id, { piu: N.forziere.piu, rarita: 'raro', incisioni: tiraIncisioni(id, 'raro', voceCatalogo(id).serie!, m.caso) }), m.caso);
    const scelte = [...mescola(suoi), ...mescola(altri)].slice(0, N.forziere.scelte).map(crea), extra: Oggetto[] = [];   // prima quelli che la sua classe può portare
    if (m.caso.prova(N.forziere.secondo)) extra.push(crea(m.caso.scegli(RARI_CRIPTA.filter((id) => !scelte.some((o) => o.id === id)))));   // mai uguale a uno dei tre fra cui si sceglie
    if (m.caso.prova(N.forziere.cuore)) extra.push(battezza(e, m.s.oggetti.crea('cuore_di_pietra', { livello: MOSTRI.get(N.re.chi)!.livello }), m.caso));
    (mio.forzieri ??= []).push({ scelte, altri: extra }); mostraForziere(m, e);
  }
  function finita() { fatta = true; cambiato = true; for (const x of mostri()) if (!x.morto && x !== capo) m.togli(x.id, 'uscito'); capo = null; furia = false; segna(); for (const g of tutti()) forziere(g); m.manda({ t: 'annuncio', chiave: 'cripta.finita' }, 'tutti'); }
  function fuori(e: Entita) { if (e.morto) m.s.giocatore.inPiedi(e); vaiA(m, e, fuoriDa(privato(e).cripta)); }

  m.quando('morte', ({ chi }) => {
    if (chi.tipo !== 'mostro') return; cambiato = true;
    if (chi === capo) { if (sala === 2) { combatteRe(); vinto = scontro; } if (sala === 1) m.dopo(1.5, () => { if (capo === chi) avanti(); }); else m.dopo(0.05, () => { if (!fatta) finita(); }); return; }
    const g = gruppi.find((x) => x.vivi.includes(chi)); if (!g) return; g.vivi = g.vivi.filter((x) => x !== chi); if (g.vivi.length) return;
    g.ondate = Math.max(g.ondata, quanteOndate()); if (g.ondata < g.ondate) { g.prossimaA = m.ora + N.ossari.pausa; return; }
    g.fatto = true; m.manda({ t: 'annuncio', chiave: 'cripta.ossario', valori: { n: gruppi.filter((x) => x.fatto).length, su: gruppi.length } }, 'tutti');
    if (gruppi.every((x) => x.fatto)) m.dopo(1.5, () => { if (sala === 0 && gruppi.length && gruppi.every((x) => x.fatto)) avanti(); });
  });
  m.quando('esce', ({ chi }) => { const b = privato(chi).cripta; if (b) b.via = Math.floor(m.adesso()); });
  m.quando('entrato', ({ chi }) => { const b = privato(chi).cripta; if (!b) return; delete b.via; if (!pronta) { pronta = true; popola(); } b.sala = sala; if (fatta) { b.fatta = true; if (!b.avuto) forziere(chi); } cambiato = true; m.manda({ t: 'cripta', stato: stato() }, { solo: chi.id }); if (privato(chi).forzieri?.length) mostraForziere(m, chi); });

  return {
    arriva(s: Salvataggio) {
      const r = structuredClone(s), b: Biglietto | undefined = bigliettoDi(r); if (!b) return r;
      // vale sempre il biglietto più avanti, mai indietro: chi era rimasto agli Ossari e rientra per primo non fa perdere le sale agli altri
      const sua = b.fatta ? 2 : Math.min(2, Math.max(0, b.sala)), oltre = sua > sala || (!!b.fatta && !fatta);
      if (!accesa || oltre) { if (!accesa) fino = b.fino; accesa = true; sala = Math.max(sala, sua); aperte = sala; fatta ||= !!b.fatta; vinto ||= b.vinto ?? 0; porte(); Object.assign(m.mappa.nascita, SALE[sala]!.inizio); }
      if (pronta && oltre) { popola(); segna(); if (!fatta) m.manda({ t: 'annuncio', chiave: sala === 1 ? 'cripta.sigillo_rotto' : 'cripta.trono' }, 'tutti'); }
      if (!b.dentro) { b.eco = r.extra.eco ?? undefined; r.extra.eco = null; } b.dentro = true; Object.assign(r, inizio(m.giocatori.size)); delete (r as { dir?: number }).dir; r.extra.dir = Math.PI; return r;
    },
    rientra(e) { m.manda({ t: 'cripta', stato: stato() }, { solo: e.id }); if (privato(e).forzieri?.length) mostraForziere(m, e); },
    soglia(e, quale, b) {
      if (mente(e).stato === 'ritorno') return;   // è tornato a casa mentre stava per chiamarli
      if (quale < N.re.servi.sotto.length) {
        const presi: { x: number; z: number }[] = [];
        for (let i = 0; i < N.re.servi.quanti; i++) { const dove = postoServo(e, (i / N.re.servi.quanti) * Math.PI * 2, presi); presi.push(dove); m.s.mostri.crea(N.re.servi.chi, dove.x, dove.z, { bersaglio: b.id }).m!.ia.evocato = true; }
        m.manda({ t: 'annuncio', chiave: 'cripta.servi' }, 'tutti'); return;
      }
      furia = true; cambiato = true; mente(e).svelto = 1 + N.re.furia.velocita; m.s.combattimento.effetto(e, { id: 'coraggio', durata: CRIPTA_DATI.limiteMinuti * 60, stat: { attacco: N.re.furia.danno, corsa: N.re.furia.velocita }, da: e }); m.manda({ t: 'annuncio', chiave: 'cripta.furia' }, 'tutti');
    },
    comando(e, c) {
      if (c.t === 'rialzati' && e.morto) {   // docs/09: all'inizio della sala, quando nessuno del gruppo combatte più. Un compagno può sempre rialzarlo prima
        if (combattono() || ricomincia) { m.manda({ t: 'esito', op: 'rialzati', ok: false, motivo: 'cripta.combattono' }, { solo: e.id }); return true; }
        return m.s.giocatore.comando!(e, { t: 'rialzati', dove: 'villaggio' });
      }
      if (c.t === 'segnalibro') { m.manda({ t: 'esito', op: c.op, ok: false, motivo: 'cripta.non_qui' }, { solo: e.id }); return true; }   // ogni Cripta è nuova: un posto segnato in un'altra porterebbe oltre le porte chiuse
      if (c.t !== 'cripta') return false; if (c.azione === 'guarda') return true;
      unaVolta(m, e, c.op, () => (c.azione === 'premio' ? (dist(e, FORZIERE) <= PRESSO_FORZIERE ? premio(m, e, c.scelta) : no('cripta.lontano_forziere')) : c.azione !== 'esci' ? no('cripta.non_qui') : !e.morto && !fatta && m.s.combattimento.inCombattimento(e) ? no('in_combattimento') : (fuori(e), { ok: true })), true);
      return true;
    },
    passo() {
      if (!pronta) return;
      if (m.passo % 20 === 0) {
        if (m.adesso() >= fino) { for (const g of tutti()) { m.manda({ t: 'annuncio', chiave: 'cripta.tempo' }, { solo: g.id }); fuori(g); } return; }
        // chi arriva dopo rende il capo più forte anche a scontro cominciato; chi se ne va lo alleggerisce solo a scontro finito
        const n = Math.max(1, m.giocatori.size), libero = !combattono(); if (n > presenti || (n < presenti && libero)) { presenti = n; if (capo && !capo.morto) vita(scala(n)); for (const g of gruppi) if (!g.fatto) g.ondate = Math.max(g.ondata, quanteOndate()); cambiato = true; }
        const vivi = tutti(); if (vivi.length && !ricomincia && !fatta && vivi.every((g) => g.morto)) { ricomincia = m.ora + N.caduti; cambiato = true; }
      }
      if (ricomincia && m.ora >= ricomincia) { ricomincia = 0; popola(); for (const g of tutti()) if (g.morto) m.s.giocatore.comando!(g, { t: 'rialzati', dove: 'villaggio' }); m.manda({ t: 'annuncio', chiave: 'cripta.da_capo' }, 'tutti'); }
      for (const g of gruppi) if (g.prossimaA && m.ora >= g.prossimaA) { g.prossimaA = 0; const contro = tutti().filter((x) => !x.morto && dist(x, g) < 25).sort((a, b) => dist(a, g) - dist(b, g))[0]; ondata(g, contro); }
      if (capo && !capo.morto) {
        const ia = mente(capo), lotta = ia.stato === 'insegue' || ia.stato === 'fugge';
        // la sala è rimasta vuota: chi è uscito vede quanto ha per rientrare; se non ce la fa, gli si dice perché il capo è di nuovo intero
        const v = ia.stato === 'insegue' && ia.vuotaDa !== undefined && tutti().some((g) => !g.morto) /* a chi è a terra non si dice di rientrare */ ? ia.vuotaDa + attesaDi(ia) : 0; if (v !== vuota) { vuota = v; cambiato = true; }
        if (lottava && ia.stato === 'ritorno' && !ricomincia && tutti().some((g) => !g.morto)) m.manda({ t: 'annuncio', chiave: 'cripta.guarito' }, 'tutti'); lottava = lotta;
        if (sala === 1 && !colpi && (m.ora >= riforma || !lotta)) alza();
        if (sala === 2) { if (lotta) combatteRe(); else scontro = 0; }
        if (sala === 2 && !lotta) { if (furia) { furia = false; delete ia.svelto; cambiato = true; } for (const x of mostri()) if (x !== capo) m.togli(x.id, 'uscito'); }   // a ogni ritorno a casa i servi spariscono: al prossimo scontro li richiama lui
      }
      if (cambiato && m.passo % 2 === 0) { cambiato = false; m.manda({ t: 'cripta', stato: stato() }, 'tutti'); }
    },
  };
}
