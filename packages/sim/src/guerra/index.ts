// LE TRE TORRI, guerra di prova tra due squadre dello stesso regno (docs/11.4, dati/guerra.json). Come la Cripta: nella valle questo sistema fa l'iscrizione e le squadre,
// nel campo (una simulazione a parte) fa la battaglia. Tutto quello che deve sopravvivere sta nel biglietto (biglietto.ts). Nessuno perde oggetti né Fama, e il regno non conta: conta la squadra.
import { istanza, MAPPA_SALA, MAPPA_TORRI, torri as L } from '@vaelora/mappe';
import type { ClassificaGuerra, FattoGuerra, InvitoGuerra, RigaGuerra, Squadra, StatoGuerra } from '@vaelora/protocol';
import { aureiDiCaccia, curvaDi, DATI, EVENTO_GUERRA, GUERRA, oraItaliana } from '@vaelora/shared';
import type { Entita, GuerraPartita, Mondo, Salvataggio, SistemaGuerra } from '../nucleo.ts';
import { mostraFama } from '../oggetti/protezioni.ts';
import { dist } from '../mostri/comune.ts';
import { mente } from '../mostri/index.ts';
import { type Esito, no, privato, unaVolta } from '../oggetti/privato.ts';
import { type BigliettoGuerra, bigliettoGuerra, type ContiGuerra, type FotoGuerra, fuoriDalCampo, guerraAperta, zonaGuerra } from './biglietto.ts';
import { dividi, faiSquadre } from './squadre.ts';
import { creaSala } from './sala.ts';
import { creaSfida } from './sfida.ts';
import { avanza, type Torre } from './torre.ts';
import { tornaDallaVisita } from './visita.ts';
export * from './biglietto.ts';

const R = GUERRA.regole, P = GUERRA.proposte, LIVELLO = DATI.regole.pvp.livelloMinimo, DURATA = EVENTO_GUERRA.durata * 60, INTERO = R.massimoPerSquadra * 2;
/** le ore del calendario, in secondi dalla mezzanotte italiana */ const ORE = EVENTO_GUERRA.ore.map((o) => { const [h, k] = o.split(':').map(Number) as [number, number]; return h * 3600 + k * 60; });
export const DUE: readonly Squadra[] = [0, 1];
const altra = (s: Squadra): Squadra => (s ? 0 : 1);

export function creaGuerra(m: Mondo, canale?: number): SistemaGuerra { return m.mappa.sfida ? creaSfida(m) : m.mappa.id === MAPPA_SALA ? creaSala(m) : m.mappa.id === MAPPA_TORRI ? creaCampo(m) : creaIscrizione(m, canale); }
const vaiA = (m: Mondo, e: Entita, verso: string) => m.annuncia('passa', { chi: e, verso });

// ------------------------------------------------------------------ nella valle: chi partecipa
function creaIscrizione(m: Mondo, canale?: number): SistemaGuerra {
  /** le guerre partite da qui, e quanti ci sono andati */ let mie: GuerraPartita[] = [], fatte = 0, detto = -1, /** quanti iscritti sanno già gli altri: chi si iscrive lo sa subito, tutti ogni tre secondi */ sanno = -1, prova: { attesa: number; inizio: number } | null = null, fase: InvitoGuerra['fase'] = 'niente', chiuso = 0;
  /** iscritti che alla chiusura stavano combattendo o erano a terra: partono appena possono, se la guerra non è già avviata */ const aspettati = new Set<number>(), ANCORA = 60;
  /** dentro la Cripta non si parte per la guerra: si tornerebbe nella valle con le misure della Cripta. Prima si esce */ const dentro = istanza(m.mappa.id);
  const minimo = () => (prova ? 1 : P.minimoGiocatori), chiude = (i: number) => i - (prova ? prova.attesa : P.chiudeSecondi);
  /** la guerra di adesso: quando comincia (orologio vero). Da soli non c'è: gli avversari sono persone */
  function quando(): { inizio: number; fase: InvitoGuerra['fase'] } | null {
    const adesso = m.adesso(); if (prova) return { inizio: prova.inizio, fase: adesso < chiude(prova.inizio) ? 'aperta' : adesso < prova.inizio + DURATA ? 'chiusa' : 'niente' };
    if (canale === undefined) return null; const { secondi } = oraItaliana(adesso);
    for (const o of ORE) { const inizio = Math.round(adesso - secondi + o); if (adesso >= inizio - P.iscrizioneMinuti * 60 && adesso < inizio + DURATA) return { inizio, fase: adesso < chiude(inizio) ? 'aperta' : 'chiusa' }; }
    return null;
  }
  const prossima = () => { if (canale === undefined) return undefined; const { secondi } = oraItaliana(m.adesso()); return Math.round(Math.min(...ORE.map((o) => { const q = o - P.iscrizioneMinuti * 60 - secondi; return q > 0 ? q : q + 86400; }))); };
  const impedito = (e: Entita): string | undefined => (e.livello < LIVELLO ? 'livello' : e.morto ? 'morto' : m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e) ? 'in_combattimento' : undefined);
  const iscritti = (inizio: number) => [...m.giocatori.values()].filter((e) => privato(e).iscritto === inizio);
  const posto = (inizio: number) => (m.adesso() < inizio + P.ritardoMinuti * 60 ? mie.filter((g) => g.inizio === inizio && g.quanti < INTERO).sort((a, b) => a.quanti - b.quanti)[0] : undefined);
  function invito(e: Entita): InvitoGuerra {
    const q = quando(), b = privato(e).guerra, mia = !dentro && guerraAperta(b, m.adesso()), aOra = (v: number) => m.ora + (v - m.adesso());
    if (!q && !mia) return { fase: 'niente', ...(prossima() !== undefined && { prossima: prossima() }), iscritti: 0, minimo: minimo(), iscritto: false, puo: false, ...(e.livello < LIVELLO && { motivo: 'livello' }) };
    const inizio = q?.inizio ?? b!.inizio, f = q?.fase ?? 'chiusa', entra = mia || (f === 'chiusa' && !!posto(inizio)), motivo = impedito(e) ?? (f === 'chiusa' && !entra ? 'guerra.chiusa' : undefined);
    return { fase: f, inizio: aOra(inizio), chiude: aOra(chiude(inizio)), iscritti: detto < 0 ? 0 : detto, minimo: minimo(), iscritto: privato(e).iscritto === inizio, puo: !motivo || (f === 'aperta' && motivo !== 'livello'), ...(motivo && { motivo }), ...(entra && { entra }) };
  }
  const dillo = (e: Entita) => m.manda({ t: 'guerra', invito: invito(e) }, { solo: e.id });
  /** scritte subito insieme ai biglietti: la valle può spegnersi (sono andati tutti in guerra) o cadere, e chi è in ritardo deve trovarle ancora */ const scrivi = (chi: Entita[]) => m.annuncia('guerre_partite', { chi, guerre: mie.map((g) => ({ ...g })) });
  const biglietto = (e: Entita, id: string, inizio: number, squadra?: Squadra): BigliettoGuerra => ({ id, inizio, fino: inizio + DURATA + P.classificaSecondi, ...(squadra !== undefined && { squadra }), da: { x: e.x, z: e.z, ...(canale !== undefined && { canale }) } });

  function parti(inizio: number) {
    const chi = iscritti(inizio); for (const e of chi) privato(e).iscritto = undefined; if (chi.length < minimo()) { for (const e of chi) m.manda({ t: 'annuncio', chiave: 'guerra.annullata', valori: { n: minimo() } }, { solo: e.id }); return; }
    const voci = chi.map((e) => { const g = m.s.gruppo.stato(e); return { id: e.id, livello: e.livello, classe: e.g!.stato.classe, ...(g && { gruppo: g.capo }) }; });
    for (const guerra of dividi(voci, INTERO)) {
      // unico per sempre: il secondo, il canale, il numero d'ordine (come la Cripta)
      const id = `${Math.floor(m.adesso())}${String(canale ?? 0).padStart(3, '0')}${String(fatte++ % 100).padStart(2, '0')}`; mie.push({ id, inizio, quanti: guerra.length }); const squadre = faiSquadre(guerra);
      const capo = (e: Entita) => +(m.s.gruppo.stato(e)?.capo === e.id), gente = guerra.map((v) => m.giocatori.get(v.id)!).sort((a, b) => capo(a) - capo(b) || a.id - b.id);   // i capi escono per ultimi: di là i gruppi si ritrovano con loro
      for (const e of gente) privato(e).guerra = biglietto(e, id, inizio, squadre.get(e.id));
      scrivi(gente); for (const e of gente) if (!impedito(e)) vaiA(m, e, zonaGuerra(privato(e).guerra!)); else { aspettati.add(e.id); m.manda({ t: 'annuncio', chiave: 'guerra.ti_aspettano' }, { solo: e.id }); dillo(e); }
    }
  }
  function entra(e: Entita): Esito {
    if (dentro) return no('cripta.non_qui'); const p = privato(e), b = p.guerra, q = impedito(e); if (q) return no(q); aspettati.delete(e.id);
    if (guerraAperta(b, m.adesso())) { b!.da = { x: e.x, z: e.z, ...(canale !== undefined && { canale }) }; vaiA(m, e, zonaGuerra(b!)); return { ok: true }; }
    const w = quando(), g = w?.fase === 'chiusa' ? posto(w.inizio) : undefined; if (!g) return no('guerra.chiusa'); g.quanti++; p.iscritto = undefined; p.guerra = biglietto(e, g.id, g.inizio); scrivi([e]); vaiA(m, e, zonaGuerra(p.guerra)); return { ok: true };
  }
  function iscrivi(e: Entita, si: boolean): Esito {
    const q = quando(); if (q?.fase !== 'aperta') return no('guerra.chiusa'); if (e.livello < LIVELLO) return no('livello'); privato(e).iscritto = si ? q.inizio : undefined; detto = iscritti(q.inizio).length; dillo(e); return { ok: true };
  }
  m.quando('entrato', ({ chi }) => { const p = privato(chi), b = p.guerra; if (b && !guerraAperta(b, m.adesso())) delete p.guerra; if (p.iscritto !== undefined && p.iscritto !== quando()?.inizio) delete p.iscritto; if ((quando() && chi.livello >= LIVELLO) || p.guerra) m.dopo(1, () => { if (m.giocatori.get(chi.id) === chi) dillo(chi); }); });
  return {
    ferma: false,
    /** la guerra di quell'ora è già partita: non se ne fa una seconda con chi è rimasto */ riprendi(l) { mie = l.filter((g) => m.adesso() < g.inizio + DURATA); for (const g of mie) chiuso = Math.max(chiuso, g.inizio); },
    arriva(s: Salvataggio) {
      s = tornaDallaVisita(s); const b = bigliettoGuerra(s); if (!b?.dentro) return s; const r = structuredClone(s), q = bigliettoGuerra(r)!, eco = (r.extra.eco ?? null) as { x: number; z: number } | null;
      r.x = q.da.x; r.z = q.da.z; q.dentro = false; if (eco) { eco.x = q.da.x; eco.z = q.da.z; } else if (q.eco) r.extra.eco = q.eco; delete q.eco; return r;   // la foto resta nel biglietto: se il campo si svuota e si spegne, chi torna lo ritrova com'era
    },
    rientra(e) { if (quando() || privato(e).guerra) dillo(e); },
    prova(o) { prova = { attesa: o.attesa, inizio: m.adesso() + o.iscrizione + o.attesa }; fase = 'niente'; },
    comando(e, c) {
      if (c.t !== 'guerra') return false; if (c.azione === 'guarda') { dillo(e); return true; }
      unaVolta(m, e, c.op, () => (c.azione === 'partecipa' ? iscrivi(e, true) : c.azione === 'ritira' ? iscrivi(e, false) : c.azione === 'entra' ? entra(e) : no('guerra.non_qui')), true); return true;
    },
    passo() {
      if (m.passo % 20) return; const q = quando(), ora = q?.fase ?? 'niente';
      for (const id of aspettati) { const e = m.giocatori.get(id), b = e && privato(e).guerra; if (!b || !guerraAperta(b, m.adesso()) || m.adesso() > b.inizio + ANCORA) aspettati.delete(id); else if (!impedito(e)) { aspettati.delete(id); entra(e); } }
      if (ora === 'aperta') { const n = iscritti(q!.inizio).length, nuovo = fase !== 'aperta'; if (nuovo) mie = mie.filter((g) => g.inizio === q!.inizio); if (nuovo || (n !== sanno && m.passo % 60 === 0)) { detto = sanno = n; for (const e of m.giocatori.values()) if (nuovo ? e.livello >= LIVELLO : privato(e).iscritto === q!.inizio) dillo(e); } }
      // anche se il canale si è riacceso proprio in quel minuto: chi era iscritto ha ancora il suo segno
      if (ora === 'chiusa' && chiuso !== q!.inizio && (fase === 'aperta' || (m.adesso() < q!.inizio && iscritti(q!.inizio).length))) { chiuso = q!.inizio; parti(q!.inizio); }
      if (ora !== fase) { const prima = fase; fase = ora; if (ora !== 'aperta' && prima === 'aperta') { for (const e of m.giocatori.values()) if (e.livello >= LIVELLO) dillo(e); } if (ora === 'niente') { if (mie.length) { mie = []; scrivi([]); } detto = -1; prova = null; } }
    },
  };
}

// ------------------------------------------------------------------ nel campo
const VUOTI = (): ContiGuerra => ({ battuti: 0, cadute: 0, torri: 0, cerchio: 0, fiaccole: 0, pietre: 0, cure: 0 }), V = P.contributo;
/** con i premi accesi il tempo nel cerchio ha un massimo: stare fermi non deve valere più che combattere (docs/29, 79) */ const dalCerchio = (n: number) => (GUERRA.premi.approvato ? Math.min(GUERRA.premi.cerchioMassimo, n * V.nelCerchio) : n * V.nelCerchio);
export const contributo = (c: ContiGuerra) => Math.round(c.battuti * V.battuto + c.torri * V.torre + dalCerchio(c.cerchio) + c.fiaccole * V.fiaccola + c.pietre * V.pietra + c.cure * V.cura);
/** quanto è più forte la squadra con meno gente: cresce fino al massimo, che si raggiunge con il 30% in meno */
export function aiutoPer(presenti: readonly [number, number]): { squadra: Squadra; quanto: number } | null {
  const [a, b] = presenti; if (a === b || !a || !b) return null; const meno = 1 - Math.min(a, b) / Math.max(a, b), quanto = Math.round(R.aiuto.massimo * Math.min(1, meno / R.aiuto.menoPresenti) * 100) / 100; return quanto ? { squadra: a < b ? 0 : 1, quanto } : null;
}
/** misure tecniche: metri attorno alla torre dove i Razziatori si fermano; metri da cui partono */ const ATTORNO = 5, DA_LONTANO = 22, /** ogni quanti passi si guardano torri e stato: mezzo secondo, un secondo */ MEZZO = 10, UNO = 20, SEMPRE = 1e6;

function creaCampo(m: Mondo): SistemaGuerra {
  let pronta = false, fase: StatoGuerra['fase'] = 'attesa', inizio = 0, fino = 0, chiudono = 0, dettoStato = '', prossimoPunto = 0;
  const punti: [number, number] = [0, 0], torri: Torre[] = L.TORRI.map(() => ({ di: null, v: 0 })), quanti: [number, number][] = L.TORRI.map(() => [0, 0]), /** Razziatori in ogni cerchio */ briganti = L.TORRI.map(() => 0), rientro: [number, number] = [0, 0], aTerra = new Map<number, number>();
  const fiaccole: { da: number; chi: number | null }[] = [{ da: 0, chi: null }, { da: 0, chi: null }];
  let pietra: { e: Entita; torre: number; danni: Map<number, number> } | null = null, prossimaPietra = P.pietra.primaSecondi, prossimiRazziatori = P.razziatori.primaSecondi, razziatori: { e: Entita; torre: number; finoA: number }[] = [], /** orologio vero di quando questo campo si è acceso */ acceso = 0, /** la foto da cui si è ripartiti */ base: FotoGuerra | null = null; const /** sta uscendo da a terra */ esconoATerra = new WeakSet<Entita>();
  const tutti = () => [...m.giocatori.values()], di = (s: Squadra) => tutti().filter((e) => e.squadra === s), biglietto = (e: Entita) => privato(e).guerra!, conti = (e: Entita) => (biglietto(e).conti ??= VUOTI());
  const presenti = (): [number, number] => { let a = 0, b = 0; for (const e of m.giocatori.values()) if (e.squadra === 0) a++; else b++; return [a, b]; };
  const avanti = (): Squadra | null => (punti[0] === punti[1] ? null : punti[0] > punti[1] ? 0 : 1);
  const aOra = (vera: number) => m.ora + (vera - m.adesso()), dal = () => m.adesso() - inizio;
  const nelCerchio = (e: Entita, i: number, r: number = P.raggioTorre) => dist(e, L.TORRI[i]!) <= r;
  const livelloMedio = () => { const l = tutti(); return Math.max(LIVELLO, Math.round(l.reduce((n, e) => n + e.livello, 0) / Math.max(1, l.length))); };
  const fatto = (f: FattoGuerra) => m.manda({ t: 'guerra', fatto: f }, 'tutti');
  function porte(chiuso: boolean) { const o = m.mappa.ostacoli; o.length = 0; o.push(...L.ostacoliCampo(chiuso)); }
  /** un posto nel proprio campo: in file, così nessuno nasce dentro a un altro */
  const casa = (s: Squadra, i: number) => { const b = L.BASI[s], k = i % 40, r = 2 + Math.floor(k / 10) * 2.1, a = (k % 10) / 10 * Math.PI * 2 + Math.floor(k / 10) * 0.3; return { x: b.x + Math.sin(a) * r, z: b.z + Math.cos(a) * r, dir: b.dir }; };

  const stato = (): StatoGuerra => {
    const aiuto = fase === 'battaglia' ? aiutoPer(presenti()) : null, r = razziatori[0]; return {
      fase, inizio: due(aOra(inizio)), fine: due(aOra(fino)), chiude: due(aOra(chiudono)), punti: [...punti], torri: torri.map((t, i) => ({ di: t.di, v: due(t.v), n: [...quanti[i]!] as [number, number] })), presenti: presenti(), rientro: [due(rientro[0]), due(rientro[1])],
      fiaccole: fiaccole.map((f) => ({ accesa: fase === 'battaglia' && f.chi === null && f.da <= m.ora, ...(f.chi !== null && { chi: f.chi }) })), ...(pietra && { pietra: { id: pietra.e.id, torre: pietra.torre, x: pietra.e.x, z: pietra.e.z } }), ...(aiuto && { aiuto }), ...(r && { razziatori: r.torre }),
    };
  };
  const due = (n: number) => Math.round(n * 100) / 100;

  // ---------------------------------------------------------------- squadre
  function rinforza() {
    const a = fase === 'battaglia' ? aiutoPer(presenti()) : null;
    for (const e of m.giocatori.values()) { const vuole = a && a.squadra === e.squadra ? a.quanto : 0, ha = e.effetti.find((f) => f.id === 'aiuto_squadra'); if ((ha?.valore ?? 0) === vuole || e.morto) continue; if (ha) m.s.combattimento.togliEffetto(e, 'aiuto_squadra'); if (vuole) m.s.combattimento.effetto(e, { id: 'aiuto_squadra', durata: SEMPRE, valore: vuole, stat: { vita: vuole, difesa: vuole }, da: e }); }
  }
  /** nel campo degli altri non si entra */
  function confini() { for (const e of m.giocatori.values()) { const b = L.BASI[altra(e.squadra!)], dx = e.x - b.x, dz = e.z - b.z; if (dx * dx + dz * dz > (b.raggio + 0.4) ** 2) continue; e.x = b.x + Math.sin(b.dir) * (b.raggio + 1.5); e.z = b.z + Math.cos(b.dir) * (b.raggio + 1.5); m.spostato(e); m.manda({ t: 'correggi', n: e.g!.n, x: e.x, z: e.z }, { solo: e.id }); m.manda({ t: 'annuncio', chiave: 'guerra.campo_altrui' }, { solo: e.id }); } }

  // ---------------------------------------------------------------- rientro: tutti insieme, a ondate
  const attesa = (s: Squadra) => R.rientroSecondi + (avanti() === s ? P.rientroInVantaggio : 0);
  /** l'ondata con cui si rialza chi è a terra da `quando` */ const ondata = (s: Squadra, quando: number) => (rientro[s] - quando < P.aiutoATerra.minimo ? rientro[s] + attesa(s) : rientro[s]);
  function rialza(s: Squadra, anchePresto = false) {
    let i = 0; for (const [id, quando] of aTerra) { const e = m.giocatori.get(id); if (!e?.morto) { aTerra.delete(id); continue; } if (e.squadra !== s || (!anchePresto && m.ora - quando < P.aiutoATerra.minimo)) continue; aTerra.delete(id); delete biglietto(e).rialza; Object.assign(m.mappa.nascita, casa(s, i++)); m.s.giocatore.comando!(e, { t: 'rialzati', dove: 'villaggio' }); m.spostato(e); }
  }

  // ---------------------------------------------------------------- torri, fiaccole, pietra, razziatori
  function conquista() {
    for (const q of quanti) q[0] = q[1] = 0; const su = L.TORRI.map(() => [] as Entita[]);
    for (const e of m.giocatori.values()) { if (e.morto || e.sella) continue; for (let i = 0; i < torri.length; i++) if (nelCerchio(e, i)) { quanti[i]![e.squadra!]++; su[i]!.push(e); } }
    for (const [i, t] of torri.entries()) {
      const loro = razziatori.filter((r) => r.torre === i && !r.e.morto && nelCerchio(r.e, i)).length, prima = t.di; briganti[i] = loro; const f = avanza(t, quanti[i]![0], quanti[i]![1], loro, MEZZO * 0.05); if (!f) continue;
      if (f === 'presa') for (const e of su[i]!) if (e.squadra === t.di) conti(e).torri++; fatto({ cosa: f, torre: i, squadra: (f === 'presa' ? t.di : prima)! });
    }
  }
  /** nel cerchio si conquista, o si difende da qualcuno: una torre già tutta nostra e tranquilla non chiede niente a nessuno */
  const serve = (s: Squadra, i: number) => { const t = torri[i]!; return t.di !== s || Math.abs(t.v) < 1 || quanti[i]![altra(s)] > 0 || briganti[i]! > 0; };
  function segna() { for (const t of torri) if (t.di !== null) punti[t.di] += R.puntiTorre; for (const e of m.giocatori.values()) if (!e.morto && !e.sella && torri.some((_, i) => nelCerchio(e, i) && (!GUERRA.premi.approvato || serve(e.squadra!, i)))) conti(e).cerchio++; }
  function posa(s: Squadra) { const f = fiaccole[s]!, e = f.chi === null ? undefined : m.giocatori.get(f.chi); f.chi = null; if (e) m.s.combattimento.togliEffetto(e, 'fiaccola'); }
  function prendi(e: Entita): Esito {
    const s = e.squadra!, f = fiaccole[s]!; if (fase !== 'battaglia' || f.chi !== null || f.da > m.ora) return no('guerra.spenta'); if (e.morto) return no('morto'); if (e.sella) return no('guerra.a_piedi'); if (dist(e, L.BASI[s].fiaccola) > P.fiaccola.raggio) return no('lontano');
    f.chi = e.id; f.da = m.ora + P.fiaccola.ogniSecondi; m.s.combattimento.effetto(e, { id: 'fiaccola', durata: SEMPRE, da: e }); return { ok: true };
  }
  function porta() {
    for (const s of DUE) { const f = fiaccole[s]!; if (f.chi === null) continue; const e = m.giocatori.get(f.chi); if (!e || e.morto || e.sella) { posa(s); continue; }
      const i = L.TORRI.findIndex((_, k) => nelCerchio(e, k, P.raggioTorre / 2)); if (i < 0) continue; posa(s); punti[s] += R.puntiFiaccola; conti(e).fiaccole++; fatto({ cosa: 'fiaccola', squadra: s, torre: i, nome: e.nome }); }
  }
  function cadePietra() {
    const torre = m.caso.intero(0, torri.length - 1), dove = m.caso.scegli([...L.POSTI_PIETRA[torre]!]), livello = livelloMedio(), id = m.nuovoId(), k = Math.min(P.pietra.massimoGiocatori, Math.max(1, Math.round(m.giocatori.size / 6))), vita = Math.round(curvaDi(livello).vitaPietra * P.pietra.vita * (1 + P.pietra.perGiocatore * (k - 1)));
    const dice = (f: 'annuncio' | 'cade' | 'impatto', tra?: number) => m.manda({ t: 'pietra', fase: f, id, x: dove.x, z: dove.z, livello, modello: 'corrotta', ...(tra && { tra }) }, 'tutti'); fatto({ cosa: 'arriva_pietra', torre }); dice('annuncio', 6); m.dopo(3, () => { if (fase === 'battaglia') dice('cade', 3); });
    m.dopo(6, () => { if (fase !== 'battaglia') return; const c = curvaDi(livello).mostro, e = m.aggiungi({ id, tipo: 'pietra', modello: 'corrotta', nome: 'Pietra Corrotta', livello, x: dove.x, z: dove.z, raggio: 1.6, vita, vitaMax: vita, attacco: c.attacco, difesa: c.difesa, ostile: true, p: { dato: 'confine', danni: new Map(), ondata: 0, lavoro: {} } }); dice('impatto'); pietra = { e, torre, danni: new Map() }; const q = pietra; m.dopo(P.pietra.restaSecondi, () => { if (pietra === q) { pietra = null; m.togli(e.id, 'uscito'); } }); });
  }
  /** docs/11.4: attaccano sempre le torri di chi è in vantaggio */
  function arrivano() {
    const s = avanti(), sue = torri.flatMap((t, i) => (t.di === s && s !== null ? [i] : [])); if (!sue.length) return; const i = m.caso.scegli(sue), t = L.TORRI[i]!, covo = [...L.COVI].sort((a, b) => dist(a, t) - dist(b, t))[0]!, a0 = Math.atan2(covo.x - t.x, covo.z - t.z), n = Math.min(P.razziatori.massimo, Math.max(P.razziatori.minimo, Math.round(di(s!).length * P.razziatori.quota))), livello = livelloMedio();
    for (let k = 0; k < n; k++) { const a = a0 + (k / n - 0.5) * 1.4, r = Math.min(DA_LONTANO, dist(covo, t)) + (k % 2) * 1.5, e = m.s.mostri.crea(P.razziatori.chi, t.x + Math.sin(a) * r, t.z + Math.cos(a) * r, { livello, branco: 1 }), q = mente(e), b = (k / n) * Math.PI * 2; q.premiato = q.evocato = true; e.m!.casa = { x: t.x + Math.sin(b) * ATTORNO, z: t.z + Math.cos(b) * ATTORNO }; q.stato = 'ritorno'; q.finoA = m.ora + 30; razziatori.push({ e, torre: i, finoA: m.ora + P.razziatori.restanoSecondi }); }
    fatto({ cosa: 'razziatori', torre: i });
  }
  function sfoltisci(via = false) { razziatori = razziatori.filter((r) => { if (r.e.morto || !m.entita.has(r.e.id)) return false; if (!via && m.ora < r.finoA) return true; m.togli(r.e.id, 'uscito'); return false; }); }

  // ---------------------------------------------------------------- inizio e fine
  function comincia() { fase = 'battaglia'; porte(false); for (const s of DUE) { rientro[s] = m.ora + R.rientroSecondi; fiaccole[s]!.da = m.ora; } prossimoPunto = Math.floor(dal() / R.ogniSecondi) + 1; fatto({ cosa: 'comincia' }); }
  const riga = (e: Entita): RigaGuerra => { const c = conti(e); return { nome: e.nome, livello: e.livello, classe: e.g!.stato.classe, squadra: e.squadra!, battuti: c.battuti, cadute: c.cadute, torri: c.torri, fiaccole: c.fiaccole, pietre: Math.round(c.pietre * 10) / 10, punti: contributo(c) }; };
  /** docs/11.4: premio per chi ha vinto, per chi ha perso e per il pari. Niente a chi non ha fatto quasi niente. Una volta sola: la linea caduta non lo ridà */
  function premia(e: Entita, vince: Squadra | null): { fama: number; aurei: number } | undefined {
    const Q = GUERRA.premi; if (!Q.approvato || contributo(conti(e)) < Q.contributoMinimo) return undefined; const q = vince === null ? Q.pari : vince === e.squadra ? Q.vince : Q.perde, st = e.g!.stato, prima = st.fama ?? 0, ora = Math.min(DATI.regole.fama.limite, prima + q.fama), aurei = aureiDiCaccia(q.aureiMinutiDiCaccia, e.livello);
    if (ora !== prima) { st.fama = ora; mostraFama(e); m.sporca(e, 'fama'); } m.s.giocatore.aurei(e, aurei); return { fama: ora - prima, aurei };
  }
  function finita() {
    fase = 'fine'; sistema.ferma = true; sfoltisci(true); if (pietra) { m.togli(pietra.e.id, 'uscito'); pietra = null; } for (const s of DUE) { posa(s); rialza(s, true); } rinforza();
    const righe = tutti().map(riga).sort((a, b) => b.punti - a.punti || b.battuti - a.battuti || (a.nome < b.nome ? -1 : 1)), prime = DUE.flatMap((s) => righe.filter((r) => r.squadra === s).slice(0, P.inClassifica)).sort((a, b) => b.punti - a.punti);
    const base: Omit<ClassificaGuerra, 'mia' | 'posto'> = { punti: [...punti], torri: DUE.map((s) => torri.filter((t) => t.di === s).length) as [number, number], vince: avanti(), righe: prime, su: righe.length }; fatto({ cosa: 'finita' });
    for (const e of tutti()) { const gia = biglietto(e).finita, premio = gia ? undefined : premia(e, base.vince); biglietto(e).finita = true; const i = righe.findIndex((r) => r.nome === e.nome); m.manda({ t: 'guerra', classifica: { ...base, mia: righe[i]!, posto: i + 1, ...(premio && { premio }) } }, { solo: e.id }); }
  }
  function fuori(e: Entita) { if (e.morto) { if (fase === 'battaglia') esconoATerra.add(e); m.s.giocatore.inPiedi(e); } m.s.combattimento.togliEffetto(e, 'fiaccola'); m.s.combattimento.togliEffetto(e, 'aiuto_squadra'); vaiA(m, e, fuoriDalCampo(biglietto(e))); }
  /** Se il campo si era spento, si riparte dalla foto più recente fatta PRIMA che si riaccendesse. Una foto fatta da questo campo non serve a niente: qui i punti si sanno già.
   *  Chi arriva dopo con una foto di prima, ma più nuova, aggiunge solo quello che mancava: i punti fatti nel frattempo restano, e le torri già toccate non cambiano. */
  function riprendi(f: FotoGuerra | undefined) {
    if (!f || f.a >= acceso || (base && f.a <= base.a)) return; const b = base; base = structuredClone(f); for (const s of DUE) punti[s] += Math.max(0, f.punti[s] - (b?.punti[s] ?? 0));
    f.torri.forEach((t, i) => { const T = torri[i], era = b?.torri[i] ?? { di: null, v: 0 }; if (T && T.di === era.di && T.v === era.v) { T.di = t.di; T.v = t.v; } });
  }

  m.quando('danno', ({ da, a, danno }) => { if (pietra?.e === a && da.g) pietra.danni.set(da.id, (pietra.danni.get(da.id) ?? 0) + danno); });
  m.quando('cura', ({ da, a, quanta }) => { if (da !== a && da.g && a.g && da.squadra === a.squadra && fase === 'battaglia') conti(da).cure += quanta / a.vitaMax; });
  m.quando('morte', ({ chi, da }) => {
    if (chi.g) { conti(chi).cadute++; aTerra.set(chi.id, m.ora); biglietto(chi).rialza = m.adesso() + ondata(chi.squadra!, m.ora) - m.ora; if (fiaccole[chi.squadra!]!.chi === chi.id) posa(chi.squadra!); if (da?.g && da.squadra !== chi.squadra) conti(da).battuti++; return; }
    if (pietra?.e !== chi) return; const q = pietra; pietra = null; const per: [number, number] = [0, 0]; let tot = 0; for (const [id, d] of q.danni) { const g = m.giocatori.get(id); if (g) { per[g.squadra!] += d; tot += d; } } const s: Squadra = per[1] > per[0] ? 1 : 0;
    punti[s] += R.puntiPietra; for (const [id, d] of q.danni) { const g = m.giocatori.get(id); if (g?.squadra === s && tot) conti(g).pietre += Math.round((d / per[s]) * 100) / 100; } m.manda({ t: 'pietra', fase: 'rotta', id: chi.id, x: chi.x, z: chi.z, livello: chi.livello }, 'tutti'); fatto({ cosa: 'pietra', squadra: s, torre: q.torre }); m.dopo(0.5, () => m.togli(chi.id, 'morto'));
  });
  m.quando('esce', ({ chi }) => { const b = biglietto(chi); if (b && fase === 'battaglia') b.foto = foto(); if (fiaccole[chi.squadra!]?.chi === chi.id) posa(chi.squadra!); m.s.combattimento.togliEffetto(chi, 'aiuto_squadra'); aTerra.delete(chi.id); if (!chi.morto && !esconoATerra.has(chi)) delete biglietto(chi)?.rialza; });
  m.quando('entrato', ({ chi }) => { const b = privato(chi).guerra; if (!b) return; chi.squadra = b.squadra; 
    // prima chi è a terra: il campo può essersi appena riacceso a battaglia iniziata, e allora è ancora in attesa anche se si combatte già
    if (chi.morto) { aTerra.set(chi.id, m.ora); b.rialza = m.adesso() + (fase === 'attesa' ? R.rientroSecondi : ondata(b.squadra!, m.ora) - m.ora); } else if (fase === 'attesa' && m.adesso() < inizio) { chi.vita = chi.vitaMax; chi.g!.stato.vita = Math.ceil(chi.vita); m.sporca(chi, 'vita'); }
    saluta(chi); });
  const foto = (): FotoGuerra => ({ a: m.adesso(), punti: [...punti], torri: torri.map((x) => ({ di: x.di, v: due(x.v) })) });
  const saluta = (e: Entita) => m.manda({ t: 'guerra', tua: e.squadra!, stato: stato() }, { solo: e.id });

  const sistema: SistemaGuerra = {
    ferma: true,
    arriva(s: Salvataggio) {
      const r = structuredClone(s), b = bigliettoGuerra(r); if (!b) return r;
      if (!pronta) { pronta = true; inizio = b.inizio; fino = inizio + DURATA; chiudono = b.fino; acceso = m.adesso(); } riprendi(b.foto);
      // chi era caduto non salta l'attesa uscendo e rientrando: torna a terra e si rialza con l'ondata. Prima dell'inizio e dopo la fine si è sempre in piedi
      const siCombatte = fase !== 'fine' && m.adesso() >= inizio && m.adesso() < fino; if (!siCombatte) r.stato.vita = Math.max(1, r.stato.vita); else if ((b.rialza ?? 0) > m.adesso()) r.stato.vita = 0; else if (r.stato.vita <= 0) r.stato.vita = r.stato.vitaMax; /* la sua ondata è passata mentre non c'era */ delete b.rialza;
      const p = presenti(); b.squadra ??= p[0] <= p[1] ? 0 : 1; if (!b.dentro) { b.eco = r.extra.eco ?? undefined; r.extra.eco = null; } b.dentro = true;
      const q = casa(b.squadra, p[b.squadra]); r.x = q.x; r.z = q.z; r.extra.dir = q.dir; return r;
    },
    rientra: saluta,
    comando(e, c) {
      const nega = (motivo: string) => { m.manda({ t: 'esito', op: 'op' in c && typeof c.op === 'string' ? c.op : c.t, ok: false, motivo }, { solo: e.id }); return true; };
      switch (c.t) {
        case 'rialzati': return e.morto ? nega('guerra.rientro') : false;   // si torna in piedi con l'ondata della propria squadra, o se un compagno ti rialza
        case 'duello': case 'bancarella': case 'segnalibro': return nega('guerra.non_qui');
        case 'gruppo': return c.azione === 'richiamo' || c.azione === 'vieni' ? nega('guerra.non_qui') : false;
        case 'usa': return e.g!.stato.borsa[c.casella]?.id === 'pergamena_del_ritorno' ? nega('guerra.non_qui') : false;
        case 'guerra': if (c.azione === 'guarda') { saluta(e); return true; } unaVolta(m, e, c.op, () => (c.azione === 'esci' ? (m.dopo(0.05, () => { if (m.giocatori.get(e.id) === e) fuori(e); }), { ok: true }) : c.azione === 'fiaccola' ? prendi(e) : no('guerra.non_qui')), true); return true;
      }
      return false;
    },
    passo() {
      if (!pronta || !m.giocatori.size) return; const t = dal();
      if (fase === 'attesa' && t >= 0 && m.adesso() < fino) { sistema.ferma = false; comincia(); }
      if (fase !== 'fine' && m.adesso() >= fino) finita();
      if (fase === 'battaglia') {
        confini(); porta();
        if (m.passo % MEZZO === 0) conquista();
        while (dal() >= prossimoPunto * R.ogniSecondi && prossimoPunto * R.ogniSecondi <= DURATA) { prossimoPunto++; segna(); }
        for (const s of DUE) if (m.ora >= rientro[s]) { rialza(s); rientro[s] = m.ora + attesa(s); }
        if (t >= prossimaPietra) { while (prossimaPietra <= t) prossimaPietra += P.pietra.ogniSecondi; if (!pietra) cadePietra(); }
        if (t >= prossimiRazziatori) { while (prossimiRazziatori <= t) prossimiRazziatori += P.razziatori.ogniSecondi; arrivano(); }
      }
      if (m.passo % UNO) return; sfoltisci(); rinforza();
      if (fase === 'battaglia' && m.passo % (UNO * 5) === 0) { const f = foto(); for (const e of m.giocatori.values()) biglietto(e).foto = f; }
      const s = stato(), chiave = JSON.stringify(s); if (chiave !== dettoStato) { dettoStato = chiave; m.manda({ t: 'guerra', stato: s }, 'tutti'); }
      if (m.adesso() >= chiudono) { const capo = (e: Entita) => +(m.s.gruppo.stato(e)?.capo === e.id); for (const e of tutti().sort((a, b) => capo(a) - capo(b) || a.id - b.id)) fuori(e); }
    },
  };
  return sistema;
}
