// OGGETTI: borsa, bottino, Fabbro, negozi. Ogni operazione o riesce tutta o non parte: niente si duplica, niente si perde.
import { type Oggetto, type PostoEquip, PASSO } from '@vaelora/protocol';
import { CASELLE, CASELLE_MAGAZZINO, CATALOGO, DATI, frammentoDi, listino, negozioEsiste, PILA, preventivo, prezzoVendita, primaLibera, statisticheOggetto, voceCatalogo } from '@vaelora/shared';
import type { BonusOggetti, Comando, Entita, IdEntita, Mondo, SistemaOggetti } from '../nucleo.ts';
import { vicini } from '../mondo/vicini.ts';
import { type Borsa, borsaVuota, conta, copia, leva, metti, ordina, origine, sposta } from './borsa.ts';
import { cadute, personale } from './bottino.ts';
import { creaDado, SECONDI } from './dado.ts';
import { creaEchi } from './echi.ts';
import { aiutoForgia } from '../guerra/sala.ts';
import { battezza, type Esito, no, PROVVISORIO, unaVolta, vicinoA as presso } from './privato.ts';
import { creaPreset } from './preset.ts';
import { mostraFama } from './protezioni.ts';
import { creaTaschino } from './taschino.ts';
import { creaTinture } from './tinture.ts';
import { creaScambio } from './scambio.ts';
import { creaUso } from './usa.ts';

// Misure tecniche (non stanno nei dati).
/** m per raccogliere con il comando */ const PORTATA_RACCOLTA = 3;
/** s in cui raccoglie solo chi ha il turno (docs/01.6) */ const RISERVA = 15;
/** altri s in cui raccoglie solo il gruppo, poi tutti */ const RISERVA_GRUPPO = 15;
/** oggetti venduti che si possono ricomprare (docs/06.3) */ const RIACQUISTO = 20;
/** s prima di sparire */ const SPARISCE = 90, SPARISCE_RARO = 300;
/** raccolta automatica ogni tanti passi */ const OGNI = Math.round(0.2 / PASSO);
/** cose buttate a mano che uno può avere a terra insieme: ogni pezzo pesa sul mondo di tutti */ const BUTTATI_MASSIMI = 40;
/** docs/03.3: 3 libri qualsiasi = 1 a scelta */ const SAGGIO = DATI.regole.abilita.saggio;
/** docs/06.4: "a +8 e +9 l'annuncio compare nella chat della mappa" */ const ANNUNCIO_DAL_GRADO = 8;
/** id che nessuno ha: finché si tira il dado non raccoglie nessuno */ const NESSUNO = 0;
/** si raccolgono da soli (docs/30): il resto con un tasto */
const DA_SOLI = new Set(['materiale', 'pozione', 'aiuto']);

interface Posa { oggetto?: Oggetto; aurei?: number; di: IdEntita[]; aMano?: boolean; gruppo?: IdEntita[]; dado?: boolean; perso?: boolean }

export function creaOggetti(m: Mondo): SistemaOggetti {
  const aTerra = new Set<Entita>();
  const borsa = (e: Entita): Borsa => e.g!.stato.borsa;
  let ultimo = 0;

  const s: SistemaOggetti = {
    crea(id, o = {}) {
      const v = voceCatalogo(id);
      const uid = PROVVISORIO + (++ultimo).toString(36);            // quello vero glielo dà il primo che lo riceve (battezza)
      return { uid, id, quanti: v.impila > 1 ? Math.max(1, o.quanti ?? 1) : 1, piu: v.posto ? o.piu ?? 0 : 0, rarita: o.rarita ?? 'comune', livello: v.posto ? v.livello : o.livello ?? v.livello, ...(o.incisioni?.length && { incisioni: o.incisioni }) };
    },
    dai(e, o) {
      const p = voceCatalogo(o.id).pozione, st = e.g!.stato;
      if (p) {
        if (st.pozioni[p] + o.quanti > PILA) return false;
        st.pozioni[p] += o.quanti; m.sporca(e, 'pozioni'); return true;
      }
      if (!metti(st.borsa, battezza(e, o, m.caso))) return false;
      m.sporca(e, 'borsa'); return true;
    },
    corredo(e) {
      const st = e.g!.stato, classe = DATI.classi.classi.find((c) => c.id === st.classe)!, arma = classe.armi[0].tipo.replace(' ', '_');
      const corazza = DATI.oggetti.armature.find((a) => a.classe === st.classe)!.nome.toLowerCase().replace(' ', '_');
      for (const id of [`${arma}_1`, `${corazza}_1`, 'stivali_1']) { const o = battezza(e, s.crea(id), m.caso); st.indossato[voceCatalogo(id).posto!] = o; }
      st.pozioni = { ...DATI.oggetti.corredoIniziale.pozioni };
      m.sporca(e, 'borsa', 'indossato', 'pozioni'); vesti(e); m.s.giocatore.ricalcola(e);
    },
    bonus(e) {
      const r: BonusOggetti = { attArma: 0, difesa: 0, incisioni: {}, arma: null }, serie = new Map<number, number>(), ind = e.g!.stato.indossato;
      const piu = (k: string, v: number) => { r.incisioni[k] = (r.incisioni[k] ?? 0) + v; };
      for (const [posto, o] of Object.entries(ind) as [PostoEquip, Oggetto | undefined][]) {
        if (!o) continue;
        const v = voceCatalogo(o.id), st = statisticheOggetto(o);
        r.attArma += st.attArma; r.difesa += st.difesa;
        for (const i of o.incisioni ?? []) piu(i.tipo, i.valore);
        for (const k of o.echi ?? []) { const f = frammentoDi(k); if (f) piu(f.che, f.valore); }
        if (v.serie) serie.set(v.serie, (serie.get(v.serie) ?? 0) + 1);
        if (posto === 'arma') r.arma = { tipo: v.tipo, livello: o.livello, piu: o.piu };
      }
      for (const n of serie.values()) for (const i of DATI.oggetti.insieme) if (n >= i.pezzi) piu(i.bonus, i.valore);   // docs/06.2: pezzi della stessa serie
      return r;
    },
    lascia(x, z, cosa, di, gruppo) { posa(x, z, cosa.map((c) => ({ ...c, di, ...(gruppo && { perso: true }), ...(gruppo && gruppo.length > 1 && { gruppo }) })), RISERVA); },
    bottinoDi(caduto, di, soloLibro) {
      const c = cadute(caduto, di, m.caso, s.crea, (e) => 1 + (s.bonus(e).incisioni['oggetti trovati %'] ?? 0) / 100, soloLibro);
      if (!soloLibro) c.push(...(m.s.famigli?.uova(caduto, di) ?? []));
      // in gruppo: prima chi ha il turno, poi il gruppo, poi tutti; i rari al dado. Boss: ognuno il suo, e lo vede solo lui.
      const mio = personale(caduto), gruppo = !mio && di.length > 1 ? di.map((e) => e.id) : undefined;
      posa(caduto.x, caduto.z, c.map((k) => ({ oggetto: k.oggetto, di: [k.di.id], ...(gruppo && { gruppo, dado: k.dado }) })), mio ? SPARISCE_RARO : RISERVA);
    },
    rientra(e) { dado.rientra(e); scambio.rientra(e); },
    prendi(e, b, metri) { if (!b.b || b.b.aMano || !puo(e, b)) return false; const r = raccogli(e, b, metri); if (r.ok) m.manda({ t: 'esito', op: 'raccogli', ...r }, { solo: e.id }); return r.ok; },
    passo() {
      scambio.passo(); if (!aTerra.size || m.passo % OGNI) return;
      dado.passo();
      for (const b of aTerra) {
        if (m.ora >= b.b!.sparisceA) { aTerra.delete(b); m.togli(b.id, 'uscito'); } else if (b.visibileA && m.ora >= (b.b!.tuttiA ?? b.b!.riservatoFinoA)) b.visibileA = undefined;
      }
      for (const e of m.giocatori.values()) {
        if (e.morto) continue;
        for (const b of m.vicine(e.x, e.z, DATI.regole.farming.raccoltaAutomaticaMetri, 'bottino')) {
          const o = b.b?.oggetto;
          if (!b.b || b.b.aMano || !puo(e, b) || o && !DA_SOLI.has(voceCatalogo(o.id).categoria)) continue;
          const r = raccogli(e, b); if (r.ok) m.manda({ t: 'esito', op: 'raccogli', ...r }, { solo: e.id });
        }
      }
    },
    comando(e, c) {
      if (c.t === 'scambio') { scambio.comando(e, c); return true; }
      const f = (Object.hasOwn(COMANDI, c.t) ? COMANDI[c.t] : undefined) as ((e: Entita, c: Comando) => Esito) | undefined;
      if (!f) return false;
      const op = 'op' in c ? c.op : c.t;
      if ('op' in c) {
        unaVolta(m, e, op, () => f(e, c), c.t === 'usa');
      } else m.manda({ t: 'esito', op, ...(e.morto ? no('morto') : f(e, c)) }, { solo: e.id });
      return true;
    },
  };

  /** posa ad arco attorno al punto, senza finire dentro un ostacolo */
  function posa(x: number, z: number, cosa: Posa[], riserva: number) {
    if (!cosa.length) return;
    const giro = m.caso.tra(0, Math.PI * 2), passo = Math.min(0.7, Math.PI * 2 / cosa.length);
    cosa.forEach((c, i) => {
      const a = giro + (i - (cosa.length - 1) / 2) * passo, r = 1.2 + (i % 2) * 0.6;
      let bx = x + Math.sin(a) * r, bz = z + Math.cos(a) * r; if (!libero(bx, bz)) { bx = x; bz = z; }
      const o = c.oggetto, v = o && voceCatalogo(o.id), raro = o?.rarita === 'raro' || o?.rarita === 'leggendario';
      const finoA = m.ora + (c.dado ? SECONDI + 1 : riserva), vede = c.aMano ? undefined : c.gruppo ?? (c.di.length ? c.di : undefined);
      const b = m.aggiungi({
        tipo: 'bottino', modello: o?.id ?? 'aurei', nome: v?.nome ?? DATI.regole.moneta, livello: o?.livello ?? 1, x: bx, z: bz, raggio: 0.3, ...(o && { rarita: o.rarita }), ...(vede && { visibileA: vede }),
        b: { ...(o && { oggetto: o }), ...(c.aurei && { aurei: c.aurei }), di: c.dado ? [NESSUNO] : c.di, riservatoFinoA: finoA, sparisceA: m.ora + (raro || c.dado || riserva > RISERVA ? SPARISCE_RARO : SPARISCE), ...(c.aMano && { aMano: true }), ...(c.perso && { perso: true }), ...(c.gruppo && { gruppo: c.gruppo, tuttiA: finoA + RISERVA_GRUPPO }) },
      });
      aTerra.add(b); if (c.dado) dado.apri(b, c.gruppo!);
    });
  }
  function libero(x: number, z: number) {
    const mezzo = m.mappa.lato / 2; if (Math.abs(x) > mezzo || Math.abs(z) > mezzo) return false;
    return !vicini(m.mappa.ostacoli, x, z).some((o) => {
      const dx = x - o.x, dz = z - o.z; if (o.f === 'cerchio') return dx * dx + dz * dz < o.r * o.r;
      const c = Math.cos(o.giro), n = Math.sin(o.giro);
      return Math.abs(dx * c - dz * n) < o.mx && Math.abs(dx * n + dz * c) < o.mz;
    });
  }
  function puo(e: Entita, { b }: Entita) {
    if (!b!.di.length || b!.di.includes(e.id)) return true; if (m.ora < b!.riservatoFinoA) return false;
    return !b!.gruppo || b!.gruppo.includes(e.id) || m.ora >= b!.tuttiA!;
  }
  const dado = creaDado(m, (b, chi) => {
    const x = b.b!, o = x.oggetto!;
    if (!chi) { x.riservatoFinoA = m.ora; x.tuttiA = m.ora + RISERVA_GRUPPO; return; }                   // hanno passato tutti: al primo del gruppo che lo prende
    const dati = { id: o.id, quanti: o.quanti, piu: o.piu, rarita: o.rarita };
    m.s.famigli?.avuto(chi, o.id);
    if (s.dai(chi, o)) { aTerra.delete(b); m.togli(b.id, 'raccolto'); m.manda({ t: 'esito', op: 'raccogli', ok: true, dati }, { solo: chi.id }); return; }
    x.di = [chi.id]; x.riservatoFinoA = x.sparisceA = x.tuttiA = m.ora + SPARISCE_RARO;                  // borsa piena: resta suo, a terra
  });
  const uso = creaUso(m), echi = creaEchi(m), scambio = creaScambio(m);
  function raccogli(e: Entita, b: Entita | undefined, portata = PORTATA_RACCOLTA): Esito {
    if (!b?.b || !aTerra.has(b)) return no('sparito');
    if (Math.hypot(b.x - e.x, b.z - e.z) > portata) return no('lontano');
    if (!puo(e, b)) return no('riservato');
    const { oggetto: o, aurei } = b.b;
    const dati = o ? { id: o.id, quanti: o.quanti, piu: o.piu, rarita: o.rarita } : { aurei };
    if (o && !s.dai(e, o)) return no('borsa_piena');
    if (aurei) m.s.giocatore.aurei(e, aurei);
    aTerra.delete(b); m.togli(b.id, 'raccolto');
    return { ok: true, dati };
  }

  /** aspetto visibile a tutti: la vista si accorge del cambio e rimanda la scheda a chi è vicino */
  function vesti(e: Entita) {
    const { arma, armatura } = e.g!.stato.indossato; mostraFama(e);   // il Mantello copre il titolo
    e.aspetto = { ...(arma && { arma: arma.id }), ...(armatura && { armatura: armatura.id }), piuArma: arma?.piu ?? 0, piuArmatura: armatura?.piu ?? 0, ...(armatura?.tinta && { tinta: armatura.tinta }) };
  }
  function cambiato(e: Entita) { m.sporca(e, 'borsa', 'indossato'); vesti(e); m.s.giocatore.ricalcola(e); }
  const tingi = creaTinture(m, cambiato), preset = creaPreset(m, cambiato), taschino = creaTaschino(m);
  const vicinoA = (e: Entita, ids: string[]) => presso(m, e, ids);
  const interoTra = (n: unknown, max: number): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= max;
  const botteghe = m.mappa.png.map((p) => p.id).filter(negozioEsiste);

  const COMANDI: { [K in Comando['t']]?: (e: Entita, c: Extract<Comando, { t: K }>) => Esito } = {
    raccogli: (e, c) => raccogli(e, m.entita.get(c.id)),
    sposta(e, c) {
      const r = sposta(borsa(e), c.da, c.a); if (r !== 'ok') return no(r);
      m.sporca(e, 'borsa'); return { ok: true };
    },
    ordina(e) {
      const n = ordina(borsa(e)); if (!n) return no('non_ci_sta');
      e.g!.stato.borsa = n; m.sporca(e, 'borsa'); return { ok: true };
    },
    dividi(e, c) {
      const b = borsa(e), i = origine(b, c.casella), o = b[i]; if (!o) return no('vuota'); if (o.bloccato) return no('bloccato'); if (i >= CASELLE) return no('non_si_divide');   // i materiali stanno nella borsa a parte, dove tornano sempre insieme
      if (!interoTra(c.quanti, o.quanti - 1)) return no('quanti'); const dove = primaLibera(b, voceCatalogo(o.id).ingombro); if (dove < 0) return no('borsa_piena');
      o.quanti -= c.quanti; b[dove] = battezza(e, s.crea(o.id, { quanti: c.quanti, rarita: o.rarita, livello: o.livello }), m.caso); m.sporca(e, 'borsa'); return { ok: true };
    },
    blocca(e, c) {
      const o = borsa(e)[origine(borsa(e), c.casella)]; if (!o) return no('vuota');
      if (c.si) o.bloccato = true; else delete o.bloccato;
      m.sporca(e, 'borsa'); return { ok: true };
    },
    butta(e, c) {
      const b = borsa(e), i = origine(b, c.casella), o = b[i];
      if (!o) return no('vuota'); if (o.bloccato) return no('bloccato'); if (!interoTra(c.quanti, o.quanti)) return no('quanti');
      let mie = 0; for (const t of aTerra) if (t.b!.aMano && t.b!.di[0] === e.id) mie++; if (mie >= BUTTATI_MASSIMI) return no('non_ci_sta');
      let via = o;
      if (c.quanti === o.quanti) b[i] = null; else { o.quanti -= c.quanti; via = s.crea(o.id, { quanti: c.quanti, rarita: o.rarita, livello: o.livello }); }
      posa(e.x, e.z, [{ oggetto: via, di: [e.id], aMano: true }], RISERVA);
      m.sporca(e, 'borsa'); return { ok: true };
    },
    indossa(e, c) {
      const st = e.g!.stato, i = origine(st.borsa, c.casella), o = st.borsa[i]; if (!o) return no('vuota');
      const v = voceCatalogo(o.id), posto = v.posto; if (!posto) return no('non_si_indossa');
      if (!v.classi.includes(st.classe)) return no('classe'); if (st.livello < v.livello) return no('livello');
      const arma = st.indossato.arma;
      if (posto === 'mano2' && arma && voceCatalogo(arma.id).dueMani) return no('due_mani');
      const b = st.borsa.slice(), tolti = [st.indossato[posto], v.dueMani ? st.indossato.mano2 : undefined].filter((x) => !!x);
      b[i] = null;
      for (const t of tolti) if (!metti(b, t, i)) return no('borsa_piena');
      st.borsa = b; if (v.dueMani) delete st.indossato.mano2; st.indossato[posto] = o;
      cambiato(e); m.s.missioni?.fatto(e, 'indossa', posto); return { ok: true };
    },
    togli(e, c) {
      const st = e.g!.stato, o = Object.hasOwn(st.indossato, c.posto) ? st.indossato[c.posto] : undefined; if (!o) return no('vuota');
      if (!metti(st.borsa, o)) return no('borsa_piena');
      delete st.indossato[c.posto]; cambiato(e); return { ok: true };
    },
    compra(e, c) {
      if (!negozioEsiste(c.negozio)) return no('negozio'); if (!vicinoA(e, [c.negozio])) return no('lontano');
      const st = e.g!.stato, voce = listino(c.negozio, st.livello).find((x) => x.voce === c.voce); if (!voce) return no('non_in_vendita');
      if (!interoTra(c.quanti, PILA)) return no('quanti');
      const v = voceCatalogo(c.voce), costo = voce.prezzo * c.quanti;
      if (st.aurei < costo) return no('aurei');
      if (v.pozione) { if (st.pozioni[v.pozione] + c.quanti > PILA) return no('borsa_piena'); }
      const b = st.borsa.map((o) => o && copia(o));
      if (!v.pozione) for (let n = v.impila > 1 ? 1 : c.quanti; n > 0; n--) if (!metti(b, battezza(e, s.crea(c.voce, { quanti: c.quanti }), m.caso))) return no('borsa_piena');
      if (!m.s.giocatore.aurei(e, -costo)) return no('aurei');
      if (v.pozione) { st.pozioni[v.pozione] += c.quanti; m.sporca(e, 'pozioni'); } else { st.borsa = b; m.sporca(e, 'borsa'); }
      return { ok: true, dati: { voce: c.voce, quanti: c.quanti, aurei: -costo } };
    },
    vendi(e, c) {
      if (!vicinoA(e, botteghe)) return no('lontano');
      const b = borsa(e), i = origine(b, c.casella), o = b[i];
      if (!o) return no('vuota'); if (o.bloccato) return no('bloccato'); if (!interoTra(c.quanti, o.quanti)) return no('quanti');
      const aurei = prezzoVendita(o, c.quanti);
      if (!m.s.giocatore.aurei(e, aurei)) return no('aurei');
      const st = e.g!.stato, via = c.quanti === o.quanti ? copia(o) : battezza(e, s.crea(o.id, { quanti: c.quanti, rarita: o.rarita, livello: o.livello }), m.caso);
      o.quanti -= c.quanti; if (!o.quanti) b[i] = null;
      st.venduti = [{ oggetto: via, aurei }, ...(st.venduti ?? [])].slice(0, RIACQUISTO);
      m.sporca(e, 'borsa', 'venduti'); return { ok: true, dati: { id: o.id, quanti: c.quanti, aurei } };
    },
    riacquista(e, c) {
      if (!vicinoA(e, botteghe)) return no('lontano');
      const st = e.g!.stato, v = st.venduti?.find((x) => x.oggetto.uid === c.uid); if (!v) return no('sparito');
      if (st.aurei < v.aurei) return no('aurei');
      const b = st.borsa.map((o) => o && copia(o)); if (!metti(b, copia(v.oggetto))) return no('borsa_piena');
      if (!m.s.giocatore.aurei(e, -v.aurei)) return no('aurei');
      st.borsa = b; st.venduti = st.venduti!.filter((x) => x !== v); m.sporca(e, 'borsa', 'venduti');
      return { ok: true, dati: { id: v.oggetto.id, quanti: v.oggetto.quanti, aurei: -v.aurei } };
    },
    magazzino(e, c) {
      if (!vicinoA(e, ['custode'])) return no('lontano');
      const st = e.g!.stato, mag = (st.magazzino ??= borsaVuota(CASELLE_MAGAZZINO));
      if (c.azione === 'sposta') { const r = sposta(mag, c.da, c.a ?? -1); if (r !== 'ok') return no(r); m.sporca(e, 'magazzino'); return { ok: true }; }
      const [da, a] = c.azione === 'deposita' ? [st.borsa, mag] : [mag, st.borsa], i = origine(da, c.da), o = da[i]; if (!o) return no('vuota');
      if (!metti(a, o, c.a)) return no(a === mag ? 'magazzino_pieno' : 'borsa_piena');
      da[i] = null; m.sporca(e, 'borsa', 'magazzino'); return { ok: true };
    },
    saggio(e, c) {
      if (!vicinoA(e, ['saggio'])) return no('lontano'); if (c.azione !== 'libri') return no('non_valida');
      const id = 'libro_' + c.abilita, voluto = CATALOGO.get(id); if (!voluto?.abilita) return no('sconosciuta');
      if (!Array.isArray(c.caselle) || c.caselle.length !== SAGGIO.libriDati) return no('pochi');
      const b = borsa(e).map((o) => o && copia(o));
      for (const k of c.caselle) {                                     // si lavora su una copia: se una casella non va, non cambia niente
        const i = origine(b, k), o = b[i]; if (!o || !voceCatalogo(o.id).abilita) return no('pochi'); if (o.bloccato) return no('bloccato');
        if (!--o.quanti) b[i] = null;
      }
      if (!metti(b, battezza(e, s.crea(id, { quanti: SAGGIO.libriRicevuti }), m.caso))) return no('borsa_piena');
      e.g!.stato.borsa = b; m.sporca(e, 'borsa'); return { ok: true, dati: { id } };
    },
    taschino: (e, c) => taschino(e, c),
    preset: (e, c) => preset(e, c.azione, c.quale),
    usa: (e, c) => uso.usa(e, c),
    rinnovo: (e, c) => uso.scegliRinnovo(e, c.nuove === true),
    frammento: (e, c) => echi(e, c), tingi: (e, c) => tingi(e, c),
    dado: (e, c) => dado.scegli(e, c.id, c.scelta),
    potenzia(e, c) {
      if (!vicinoA(e, ['fabbro'])) return no('lontano');
      const b = borsa(e), o = b[origine(b, c.casella)]; if (!o) return no('vuota');
      const p = preventivo(o, Array.isArray(c.aiuti) ? c.aiuti : [], undefined, aiutoForgia(m)); if (!p.si) return no(p.motivo!);
      if (e.g!.stato.aurei < p.aurei) return no('aurei');
      for (const x of p.materiali) if (conta(b, x.id, x.livelloMinimo) < x.quanti) return { ok: false, motivo: 'materiali', dati: { id: x.id } };
      if (!m.s.giocatore.aurei(e, -p.aurei)) return no('aurei');
      for (const x of p.materiali) leva(b, x.id, x.quanti, x.livelloMinimo);
      const riuscito = m.caso.prova(p.riuscita) || !!m.s.missioni?.fabbroSicuro(e, p.a, voceCatalogo(o.id).posto);
      o.piu = riuscito ? p.a : p.seFallisce; if (riuscito) { m.s.missioni?.fatto(e, 'potenzia', voceCatalogo(o.id).posto!, 1); m.s.missioni?.fatto(e, 'grado', voceCatalogo(o.id).posto!, o.piu); }
      if (riuscito) delete o.ardore; else o.ardore = (o.ardore ?? 0) + 1;
      m.sporca(e, 'borsa');
      if (riuscito && o.piu >= ANNUNCIO_DAL_GRADO) m.manda({ t: 'annuncio', chiave: 'annuncio.potenziato', valori: { nome: e.nome, oggetto: voceCatalogo(o.id).nome, grado: o.piu } }, 'tutti');
      return { ok: true, dati: { uid: o.uid, id: o.id, gradoPrima: p.da, gradoDopo: o.piu, riuscito, ardore: o.ardore ?? 0, aurei: -p.aurei } };
    },
  };

  m.quando('entrato', ({ chi }) => { vesti(chi); uso.rientra(chi); });
  return s;
}
