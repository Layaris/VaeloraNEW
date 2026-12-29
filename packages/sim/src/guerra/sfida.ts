// LA GUERRA TRA DUE COMPAGNIE (docs/12.5): quattro modi sullo stesso campo delle Tre Torri. Il sistema delle Tre Torri (index.ts) non c'entra e non cambia: qui si riusano la mappa, le squadre, la torre di mezzo e i conti.
// Campo Aperto: ogni avversario battuto vale il suo livello diviso 10. Arena a Punti: il primo che arriva a tanti battuti. Ruba lo Stendardo: si porta il loro al proprio posto. Assedio del Focolare: una attacca la torre di mezzo, poi si scambiano, e vince chi ci mette meno.
// Nessuno perde esperienza, oggetti o Fama. Quello che deve sopravvivere a una zona che cade sta nel biglietto (visita.ts).
import { torri as L } from '@vaelora/mappe';
import type { ClassificaGuerra, FattoGuerra, RigaGuerra, Squadra, StatoGuerra, StatoSfida } from '@vaelora/protocol';
import { DATI, GUERRA, MODI_GUERRA } from '@vaelora/shared';
import { dist } from '../mostri/comune.ts';
import type { Entita, Mondo, Salvataggio, SistemaGuerra } from '../nucleo.ts';
import { no, unaVolta } from '../oggetti/privato.ts';
import type { ContiGuerra } from './biglietto.ts';
import { avanza, type Torre } from './torre.ts';
import { entraIn, type FotoSfida, fuoriDallaVisita, visita, visitaDi, type Visita } from './visita.ts';

const G = DATI.compagnie.seconda.guerre, V = GUERRA.proposte.contributo, RAGGIO_TORRE = GUERRA.proposte.raggioTorre, DUE: readonly Squadra[] = [0, 1], altra = (s: Squadra): Squadra => (s ? 0 : 1);
/** dove sta lo stendardo di ogni squadra: davanti alla sua porta, fuori dal cerchio dove gli altri non entrano */ export const POSTI_STENDARDO = [{ x: -62, z: 0 }, { x: 62, z: 0 }] as const;
/** la torre di mezzo fa da Focolare */ const FOCOLARE = 2;
/** misure tecniche: secondi. Una squadra senza nessuno perde dopo VUOTA; tra un turno e l'altro dell'assedio; nell'Arena ci si rialza subito, ma si deve vedere di essere caduti */ const VUOTA = 60, CAMBIO = 30, SUBITO = 1, MEZZO = 10, UNO = 20, SEMPRE = 1e6;
/** secondi di battaglia al massimo */ export const durataSfida = (modo: string, misura: number) => (modo === 'campo' ? misura * 60 : modo === 'assedio' ? misura * 120 + CAMBIO : MODI_GUERRA.find((m) => m.id === modo)!.minuti! * 60);
const VUOTI = (): ContiGuerra => ({ battuti: 0, cadute: 0, torri: 0, cerchio: 0, fiaccole: 0, pietre: 0, cure: 0 }), due = (n: number) => Math.round(n * 100) / 100;
export const meriti = (c: ContiGuerra) => Math.round(c.battuti * V.battuto + c.torri * V.torre + c.cerchio * V.nelCerchio + c.fiaccole * V.fiaccola + c.cure * V.cura);
interface Stendardo { x: number; z: number; chi: number | null; casa: boolean; /** ora del mondo in cui torna a casa da solo */ torna: number }

export function creaSfida(m: Mondo): SistemaGuerra {
  let pronta: NonNullable<Visita['sfida']> | null = null, id = '', fino = 0, fase: StatoGuerra['fase'] = 'attesa', fineA = 0, dettoStato = '', /** è arrivato o uscito qualcuno: i presenti si dicono subito, non al secondo dopo */ cambiati = false, acceso = 0, base: FotoSfida | null = null, limite = 0; const punti: [number, number] = [0, 0], rientro: [number, number] = [0, 0], aTerra = new Map<number, number>(), vuotaDa: [number, number] = [0, 0];
  const stendardi: [Stendardo, Stendardo] = [{ ...POSTI_STENDARDO[0], chi: null, casa: true, torna: 0 }, { ...POSTI_STENDARDO[1], chi: null, casa: true, torna: 0 }], esconoATerra = new WeakSet<Entita>(), torre: Torre = { di: null, v: 0 }, nelCerchio: [number, number] = [0, 0];
  /** assedio. dal, fino: secondi dal via. meglio: quanto ci si è avvicinati, 0-1 */ const as = { turno: 0 as 0 | 1, dal: 0, pausa: false, presi: [null, null] as [number | null, number | null], meglio: [0, 0] as [number, number] };
  const tutti = () => [...m.giocatori.values()], S = (e: Entita) => visita(e)!.sfida!, conti = (e: Entita) => (S(e).conti ??= VUOTI()), dal = () => m.adesso() - pronta!.inizio, aOra = (vera: number) => m.ora + (vera - m.adesso()), regola = () => MODI_GUERRA.find((x) => x.id === pronta!.modo)!;
  const presenti = (): [number, number] => { let a = 0, b = 0; for (const e of m.giocatori.values()) if (e.squadra === 0) a++; else b++; return [a, b]; }, fatto = (f: FattoGuerra) => m.manda({ t: 'guerra', fatto: f }, 'tutti');
  const casa = (s: Squadra, i: number) => { const b = L.BASI[s], k = i % 40, r = 2 + Math.floor(k / 10) * 2.1, a = (k % 10) / 10 * Math.PI * 2 + Math.floor(k / 10) * 0.3; return { x: b.x + Math.sin(a) * r, z: b.z + Math.cos(a) * r, dir: b.dir }; }, porte = (chiuso: boolean) => { const o = m.mappa.ostacoli; o.length = 0; o.push(...L.ostacoliCampo(chiuso)); };
  /** nell'assedio: chi attacca in questo turno. Comincia chi ha sfidato */ const attacca = (): Squadra => as.turno;
  const verso = (s: Squadra) => (s ? -1 : 1), /** il turno finisce qui: chi attacca per secondo ha al massimo il tempo che ha messo il primo */ fineTurno = () => as.dal + (as.turno === 1 && as.presi[0] !== null ? as.presi[0] : pronta!.misura * 60);
  const manca = () => pronta!.inizio + limite;
  const stato = (): StatoGuerra => {
    const q = pronta!, vuote = L.TORRI.map((_, i) => (q.modo === 'assedio' && i === FOCOLARE ? { di: torre.di, v: due(torre.v), n: [...nelCerchio] as [number, number] } : { di: null, v: 0, n: [0, 0] as [number, number] }));
    return { fase, inizio: due(aOra(q.inizio)), fine: due(aOra(manca())), chiude: due(aOra(fineA || manca() + G.fineSecondi)), punti: [due(punti[0]), due(punti[1])], torri: vuote, presenti: presenti(), rientro: [due(rientro[0]), due(rientro[1])], fiaccole: [{ accesa: false }, { accesa: false }],
      sfida: { modo: q.modo, misura: q.misura, nomi: q.nomi, ...(q.modo === 'stendardo' && { stendardi: stendardi.map((s) => ({ x: due(s.x), z: due(s.z), casa: s.casa, ...(s.chi !== null && { chi: s.chi }) })) as NonNullable<StatoSfida['stendardi']> }), ...(q.modo === 'assedio' && { assedio: { turno: as.turno, attacca: attacca(), pausa: as.pausa, fine: due(aOra(q.inizio + (as.pausa ? as.dal : fineTurno()))), presi: [...as.presi] as [number | null, number | null], meglio: [Math.round(as.meglio[0] * 100), Math.round(as.meglio[1] * 100)] as [number, number] } }) } };
  };
  function confini() { for (const e of m.giocatori.values()) { const b = L.BASI[altra(e.squadra!)], dx = e.x - b.x, dz = e.z - b.z; if (dx * dx + dz * dz > (b.raggio + 0.4) ** 2) continue; sposta(e, b.x + Math.sin(b.dir) * (b.raggio + 1.5), b.z + Math.cos(b.dir) * (b.raggio + 1.5)); m.manda({ t: 'annuncio', chiave: 'guerra.campo_altrui' }, { solo: e.id }); } }
  function sposta(e: Entita, x: number, z: number) { e.x = x; e.z = z; m.spostato(e); m.manda({ t: 'correggi', n: e.g!.n, x, z }, { solo: e.id }); }

  // ---------------------------------------------------------------- rialzarsi
  const attesa = () => (pronta!.modo === 'arena' ? SUBITO : G.rientroSecondi), aTerraAlmeno = () => (pronta!.modo === 'arena' ? SUBITO : GUERRA.proposte.aiutoATerra.minimo);
  function rialza(s: Squadra, anchePresto = false) { let i = 0; for (const [n, quando] of aTerra) { const e = m.giocatori.get(n); if (!e?.morto) { aTerra.delete(n); continue; } if (e.squadra !== s || (!anchePresto && m.ora - quando < aTerraAlmeno())) continue; aTerra.delete(n); delete S(e).rialza; Object.assign(m.mappa.nascita, casa(s, i++)); m.s.giocatore.comando!(e, { t: 'rialzati', dove: 'villaggio' }); m.spostato(e); } }

  // ---------------------------------------------------------------- stendardi
  function lascia(s: Squadra, aCasa: boolean) { const q = stendardi[s], e = q.chi === null ? undefined : m.giocatori.get(q.chi); q.chi = null; if (e) { m.s.combattimento.togliEffetto(e, 'stendardo'); m.s.giocatore.ricalcola(e); } if (aCasa) Object.assign(q, POSTI_STENDARDO[s], { casa: true }); else { if (e) { q.x = e.x; q.z = e.z; } q.casa = false; q.torna = m.ora + regola().tornaSecondi!; } }
  function ruba() {
    const R = regola(); for (const s of DUE) {
      const q = stendardi[s], e = q.chi === null ? undefined : m.giocatori.get(q.chi);
      if (q.chi !== null) {
        if (!e || e.morto) { lascia(s, false); continue; } if (e.sella) e.sella = undefined; q.x = e.x; q.z = e.z; if (e.velocita > R.velocita!) { e.velocita = R.velocita!; e.g!.stato.velocita = R.velocita!; m.sporca(e, 'velocita'); }
        const mio = e.squadra!; if (stendardi[mio].casa && dist(e, POSTI_STENDARDO[mio]) <= R.raggio!) { lascia(s, true); punti[mio]++; conti(e).fiaccole++; fatto({ cosa: 'stendardo', squadra: mio, nome: e.nome, come: 'portato' }); if (punti[mio] >= pronta!.misura) return finita(); } continue;
      }
      if (!q.casa && m.ora >= q.torna) { lascia(s, true); fatto({ cosa: 'stendardo', squadra: s, come: 'tornato' }); continue; }
      let chi: Entita | null = null, d = R.raggio!; for (const g of m.giocatori.values()) { if (g.morto || g.sella || (g.squadra === s && q.casa)) continue; const k = dist(g, q); if (k <= d) { d = k; chi = g; } } if (!chi) continue;
      if (chi.squadra === s) { lascia(s, true); fatto({ cosa: 'stendardo', squadra: s, nome: chi.nome, come: 'tornato' }); } else { q.chi = chi.id; q.casa = false; m.s.combattimento.effetto(chi, { id: 'stendardo', durata: SEMPRE, da: chi }); fatto({ cosa: 'stendardo', squadra: altra(s), nome: chi.nome, come: 'preso' }); }
    }
  }

  // ---------------------------------------------------------------- assedio
  function comincia_turno() { torre.di = altra(attacca()); torre.v = verso(torre.di); as.pausa = false; porte(false); sistema.ferma = false; for (const s of DUE) rientro[s] = m.ora + attesa(); fatto({ cosa: 'turno', squadra: attacca() }); }
  function chiudiTurno() {
    if (as.turno === 1) return finita(); as.turno = 1; as.dal = dal() + CAMBIO; as.pausa = true; sistema.ferma = true; porte(true); for (const s of DUE) { rialza(s, true); let i = 0; for (const e of m.giocatori.values()) if (e.squadra === s) { const c = casa(s, i++); sposta(e, c.x, c.z); e.vita = e.vitaMax; e.g!.stato.vita = Math.ceil(e.vita); m.sporca(e, 'vita'); } } fatto({ cosa: 'cambio' });
  }
  function assedia() {
    if (as.pausa) { if (dal() >= as.dal) comincia_turno(); return; } nelCerchio[0] = nelCerchio[1] = 0; const su: Entita[] = []; for (const e of m.giocatori.values()) if (!e.morto && !e.sella && dist(e, L.TORRI[FOCOLARE]!) <= RAGGIO_TORRE) { nelCerchio[e.squadra!]++; su.push(e); if (m.passo % (UNO * 5) === 0) conti(e).cerchio++; }
    const s = attacca(), f = avanza(torre, nelCerchio[0], nelCerchio[1], 0, MEZZO * 0.05), vicino = (1 + torre.v * verso(s)) / 2; as.meglio[s] = Math.max(as.meglio[s], vicino); punti[s] = Math.round(as.meglio[s] * 100);
    if (f === 'presa' && torre.di === s) { as.presi[s] = due(dal() - as.dal); as.meglio[s] = 1; punti[s] = 100; for (const e of su) if (e.squadra === s) conti(e).torri++; fatto({ cosa: 'presa', torre: FOCOLARE, squadra: s }); chiudiTurno(); } else if (dal() >= fineTurno()) chiudiTurno();
  }
  const vinceAssedio = (): Squadra | null => { const [a, b] = as.presi; if (a !== null || b !== null) return a === null ? 1 : b === null ? 0 : a === b ? null : a < b ? 0 : 1; const [x, y] = as.meglio.map((v) => Math.round(v * 100)) as [number, number]; return x === y ? null : x > y ? 0 : 1; };

  // ---------------------------------------------------------------- inizio e fine
  function comincia() { fase = 'battaglia'; for (const s of DUE) { rientro[s] = m.ora + attesa(); vuotaDa[s] = m.ora; } if (pronta!.modo === 'assedio' && !base?.assedio) comincia_turno(); else { sistema.ferma = as.pausa; porte(as.pausa); } fatto({ cosa: 'comincia' }); }
  const riga = (e: Entita): RigaGuerra => { const c = conti(e); return { nome: e.nome, livello: e.livello, classe: e.g!.stato.classe, squadra: e.squadra!, battuti: c.battuti, cadute: c.cadute, torri: c.torri, fiaccole: c.fiaccole, pietre: 0, punti: meriti(c) }; };
  function finita(perAbbandono?: Squadra) {
    if (fase === 'fine') return; const modo = pronta!.modo; fase = 'fine'; sistema.ferma = true; fineA = m.adesso() + G.fineSecondi; if (modo === 'stendardo') for (const s of DUE) lascia(s, true); for (const s of DUE) rialza(s, true);
    const vince = perAbbandono !== undefined ? perAbbandono : modo === 'assedio' ? vinceAssedio() : punti[0] === punti[1] ? null : punti[0] > punti[1] ? 0 : 1, righe = tutti().map(riga).sort((a, b) => b.punti - a.punti || b.battuti - a.battuti || (a.nome < b.nome ? -1 : 1)), p: [number, number] = [Math.round(punti[0] * 10) / 10, Math.round(punti[1] * 10) / 10];
    const prime = DUE.flatMap((s) => righe.filter((r) => r.squadra === s).slice(0, GUERRA.proposte.inClassifica)).sort((a, b) => b.punti - a.punti), c: Omit<ClassificaGuerra, 'mia' | 'posto'> = { punti: p, torri: [0, 0], vince, righe: prime, su: righe.length, sfida: { modo, nomi: pronta!.nomi, ...(perAbbandono !== undefined && { abbandono: true }) } }; fatto({ cosa: 'finita' });
    for (const e of tutti()) { S(e).finita = true; const i = righe.findIndex((r) => r.nome === e.nome); m.manda({ t: 'guerra', classifica: { ...c, mia: righe[i]!, posto: i + 1 } }, { solo: e.id }); } m.annuncia('sfida_finita', { chi: tutti(), fine: { id, vince, punti: p, righe } });
  }
  function fuori(e: Entita) { if (e.morto) { if (fase === 'battaglia') esconoATerra.add(e); m.s.giocatore.inPiedi(e); } m.annuncia('passa', { chi: e, verso: fuoriDallaVisita(visita(e)) }); }
  function foto(): FotoSfida { return { a: m.adesso(), punti: [...punti], ...(pronta!.modo === 'assedio' && { assedio: { turno: as.turno, dal: as.dal, v: due(torre.v), presi: [...as.presi], meglio: [...as.meglio] } }) }; }
  function riprendi(f: FotoSfida | undefined) {   // solo una foto fatta prima che questo campo si accendesse
    if (!f || f.a >= acceso || (base && f.a <= base.a)) return; const b = base; base = structuredClone(f); if (f.assedio) { if (b && fase === 'battaglia') return; Object.assign(as, { turno: f.assedio.turno, dal: f.assedio.dal, presi: [...f.assedio.presi], meglio: [...f.assedio.meglio], pausa: dal() < f.assedio.dal }); torre.v = f.assedio.v; torre.di = Math.abs(torre.v) < 1e-9 || torre.v * verso(altra(as.turno)) <= 0 ? null : altra(as.turno); punti[0] = f.punti[0]; punti[1] = f.punti[1]; } else for (const s of DUE) punti[s] += Math.max(0, f.punti[s] - (b?.punti[s] ?? 0));
  }

  m.quando('cura', ({ da, a, quanta }) => { if (da !== a && da.g && a.g && da.squadra === a.squadra && fase === 'battaglia') conti(da).cure += quanta / a.vitaMax; });
  m.quando('morte', ({ chi, da }) => {
    if (!chi.g || fase !== 'battaglia') return; conti(chi).cadute++; aTerra.set(chi.id, m.ora); S(chi).rialza = m.adesso() + Math.max(rientro[chi.squadra!] - m.ora, aTerraAlmeno()); for (const s of DUE) if (stendardi[s].chi === chi.id) { lascia(s, false); fatto({ cosa: 'stendardo', squadra: altra(s), nome: chi.nome, come: 'caduto' }); }
    if (!da?.g || da.squadra === chi.squadra) return; conti(da).battuti++; const s = da.squadra!; if (pronta!.modo === 'campo') punti[s] = Math.round((punti[s] + chi.livello / 10) * 10) / 10; else if (pronta!.modo === 'arena') { punti[s]++; if (punti[s] >= pronta!.misura) m.dopo(0.05, () => finita()); }
  });
  m.quando('esce', ({ chi }) => { const q = visita(chi)?.sfida; if (!q) return; cambiati = true; if (fase === 'battaglia') q.foto = foto(); for (const s of DUE) if (stendardi[s].chi === chi.id) lascia(s, false); aTerra.delete(chi.id); if (!chi.morto && !esconoATerra.has(chi)) delete q.rialza; });
  m.quando('entrato', ({ chi }) => { const q = visita(chi)?.sfida; if (!q) return; cambiati = true; chi.squadra = q.squadra; if (chi.morto) { aTerra.set(chi.id, m.ora); q.rialza = m.adesso() + attesa(); } else if (fase === 'attesa' && m.adesso() < q.inizio) { chi.vita = chi.vitaMax; chi.g!.stato.vita = Math.ceil(chi.vita); m.sporca(chi, 'vita'); } saluta(chi); });
  const saluta = (e: Entita) => m.manda({ t: 'guerra', tua: e.squadra!, stato: stato() }, { solo: e.id });

  const sistema: SistemaGuerra = {
    ferma: true,
    arriva(s: Salvataggio) {
      const r = structuredClone(s), v = visitaDi(r), q = v?.sfida; if (!v || !q) return r; if (!pronta) { pronta = q; id = v.id; fino = v.fino; acceso = m.adesso(); limite = durataSfida(q.modo, q.misura); } riprendi(q.foto);
      const siCombatte = fase !== 'fine' && m.adesso() >= q.inizio && m.adesso() < manca(); if (!siCombatte) r.stato.vita = Math.max(1, r.stato.vita); else if ((q.rialza ?? 0) > m.adesso()) r.stato.vita = 0; else if (r.stato.vita <= 0) r.stato.vita = r.stato.vitaMax; delete q.rialza; return entraIn(r, casa(q.squadra, presenti()[q.squadra]));
    },
    rientra: saluta,
    comando(e, c) {
      const nega = (motivo: string) => { m.manda({ t: 'esito', op: 'op' in c && typeof c.op === 'string' ? c.op : c.t, ok: false, motivo }, { solo: e.id }); return true; };
      switch (c.t) {
        case 'rialzati': return e.morto ? nega('guerra.rientro') : false; case 'duello': case 'bancarella': case 'segnalibro': return nega('guerra.non_qui'); case 'gruppo': return c.azione === 'richiamo' || c.azione === 'vieni' ? nega('guerra.non_qui') : false;
        case 'usa': return e.g!.stato.borsa[c.casella]?.id === 'pergamena_del_ritorno' ? nega('guerra.non_qui') : false; case 'sella': return stendardi.some((s) => s.chi === e.id) ? nega('compagnia.niente_sella') : false;
        case 'guerra': if (c.azione === 'guarda') { saluta(e); return true; } unaVolta(m, e, c.op, () => (c.azione === 'esci' ? (m.dopo(0.05, () => { if (m.giocatori.get(e.id) === e) fuori(e); }), { ok: true }) : no('guerra.non_qui')), true); return true;
      } return false;
    },
    passo() {
      if (!pronta || !m.giocatori.size) return; if (fase === 'attesa' && dal() >= 0 && m.adesso() < manca()) comincia();
      if (fase === 'battaglia') {
        confini(); if (pronta.modo === 'stendardo') ruba(); if (fase === 'battaglia' && pronta.modo === 'assedio' && m.passo % MEZZO === 0) assedia(); for (const s of DUE) if (fase === 'battaglia' && m.ora >= rientro[s]) { rialza(s); rientro[s] = m.ora + attesa(); }
      }
      if (fase !== 'fine' && m.adesso() >= manca()) finita();
      if (m.passo % UNO && !cambiati) return; if (fase === 'battaglia' && m.passo % UNO === 0) { const p = presenti(); for (const s of DUE) if (p[s]) vuotaDa[s] = m.ora; else if (m.ora - vuotaDa[s] >= VUOTA) { finita(altra(s)); break; } if (m.passo % (UNO * 5) === 0) { const f = foto(); for (const e of m.giocatori.values()) S(e).foto = f; } }
      cambiati = false; const s = stato(), chiave = JSON.stringify(s); if (chiave !== dettoStato) { dettoStato = chiave; m.manda({ t: 'guerra', stato: s }, 'tutti'); } if ((fase === 'fine' && m.adesso() >= fineA) || m.adesso() >= fino) for (const e of tutti()) fuori(e);
    },
  };
  return sistema;
}
