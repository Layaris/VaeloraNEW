// OGGETTI: borsa, bottino, Fabbro, negozi. Ogni operazione o riesce tutta o non parte: niente si duplica, niente si perde.
import { type Oggetto, type PostoEquip, PASSO } from '@vaelora/protocol';
import { DATI, listino, negozioEsiste, PILA, preventivo, prezzoVendita, statisticheOggetto, voceCatalogo } from '@vaelora/shared';
import type { BonusOggetti, Comando, Entita, IdEntita, Mondo, SistemaOggetti } from '../nucleo.ts';
import { scheda } from '../vista/index.ts';
import { type Borsa, conta, copia, leva, metti, ordina, origine, sposta } from './borsa.ts';
import { cadute, personale } from './bottino.ts';

// Misure tecniche (non stanno nei dati).
/** m dal personaggio al PNG */ const VICINO_AL_PNG = 6;
/** m per raccogliere con il comando */ const PORTATA_RACCOLTA = 3;
/** s in cui raccoglie solo chi ha il turno (docs/01.6) */ const RISERVA = 15;
/** s prima di sparire */ const SPARISCE = 90, SPARISCE_RARO = 300;
/** raccolta automatica ogni tanti passi */ const OGNI = Math.round(0.2 / PASSO);
/** operazioni ricordate per giocatore */ const MEMORIA = 100;
const POZIONI_INIZIALI = { vita: 20, mana: 10 };
/** docs/06.2 "Insieme": pezzi della stessa serie -> bonus in % */
const INSIEME: [number, string, number][] = [[3, 'vita %', 3], [5, 'attacco %', 3]];
const ANNUNCIO_DAL_GRADO = 7;
/** si raccolgono da soli (docs/30): il resto con un tasto */
const DA_SOLI = new Set(['materiale', 'pozione', 'aiuto']);

type Esito = { ok: boolean; motivo?: string; dati?: unknown };
interface Privato { op?: [string, Esito][]; turno?: number; sfortuna?: number }
const no = (motivo: string): Esito => ({ ok: false, motivo });

export function creaOggetti(m: Mondo): SistemaOggetti {
  const aTerra = new Set<Entita>();
  const privato = (e: Entita) => e.g!.oggetti as Privato;
  const borsa = (e: Entita): Borsa => e.g!.stato.borsa;
  let ultimo = 0;

  const s: SistemaOggetti = {
    crea(id, o = {}) {
      const v = voceCatalogo(id);
      // seme e passo tengono distinti gli oggetti di partenze diverse del server
      const uid = [m.seme, m.passo, ++ultimo, Math.floor(m.caso.numero() * 2 ** 32)].map((n) => n.toString(36)).join('-');
      return { uid, id, quanti: v.impila > 1 ? Math.max(1, o.quanti ?? 1) : 1, piu: v.posto ? o.piu ?? 0 : 0, rarita: o.rarita ?? 'comune', livello: v.posto ? v.livello : o.livello ?? v.livello, ...(o.incisioni?.length && { incisioni: o.incisioni }) };
    },
    dai(e, o) {
      const p = voceCatalogo(o.id).pozione, st = e.g!.stato;
      if (p) {
        if (st.pozioni[p] + o.quanti > PILA) return false;
        st.pozioni[p] += o.quanti; m.sporca(e, 'pozioni'); return true;
      }
      if (!metti(st.borsa, o)) return false;
      m.sporca(e, 'borsa'); return true;
    },
    corredo(e) {
      const st = e.g!.stato, classe = DATI.classi.classi.find((c) => c.id === st.classe)!, arma = classe.armi[0].tipo.replace(' ', '_');
      const corazza = DATI.oggetti.armature.find((a) => a.classe === st.classe)!.nome.toLowerCase().replace(' ', '_');
      for (const id of [`${arma}_1`, `${corazza}_1`, 'stivali_1']) { const o = s.crea(id); st.indossato[voceCatalogo(id).posto!] = o; }
      st.pozioni = { ...POZIONI_INIZIALI };
      m.sporca(e, 'borsa', 'indossato', 'pozioni'); vesti(e, false); m.s.giocatore.ricalcola(e);
    },
    bonus(e) {
      const r: BonusOggetti = { attArma: 0, difesa: 0, incisioni: {}, arma: null }, serie = new Map<number, number>(), ind = e.g!.stato.indossato;
      const piu = (k: string, v: number) => { r.incisioni[k] = (r.incisioni[k] ?? 0) + v; };
      for (const [posto, o] of Object.entries(ind) as [PostoEquip, Oggetto | undefined][]) {
        if (!o) continue;
        const v = voceCatalogo(o.id), st = statisticheOggetto(o);
        r.attArma += st.attArma; r.difesa += st.difesa;
        for (const i of o.incisioni ?? []) piu(i.tipo, i.valore);
        if (v.serie) serie.set(v.serie, (serie.get(v.serie) ?? 0) + 1);
        if (posto === 'arma') r.arma = { tipo: v.tipo, livello: o.livello, piu: o.piu };
      }
      for (const n of serie.values()) for (const [quanti, k, v] of INSIEME) if (n >= quanti) piu(k, v);
      return r;
    },
    lascia(x, z, cosa, di) { posa(x, z, cosa.map((c) => ({ ...c, di })), RISERVA); },
    bottinoDi(caduto, di) {
      const c = cadute(caduto, di, m.caso, s.crea, (e) => 1 + (s.bonus(e).incisioni['oggetti trovati %'] ?? 0) / 100);
      posa(caduto.x, caduto.z, c.map((k) => ({ oggetto: k.oggetto, di: [k.di.id] })), personale(caduto) ? SPARISCE_RARO : RISERVA);
    },
    passo() {
      if (!aTerra.size || m.passo % OGNI) return;
      for (const b of aTerra) if (m.ora >= b.b!.sparisceA) { aTerra.delete(b); m.togli(b.id, 'uscito'); }
      for (const e of m.giocatori.values()) {
        if (e.morto) continue;
        for (const b of m.vicine(e.x, e.z, DATI.regole.farming.raccoltaAutomaticaMetri, 'bottino')) {
          const o = b.b?.oggetto;
          if (!b.b || b.b.aMano || o && !DA_SOLI.has(voceCatalogo(o.id).categoria)) continue;
          const r = raccogli(e, b); if (r.ok) m.manda({ t: 'esito', op: 'raccogli', ...r }, { solo: e.id });
        }
      }
    },
    comando(e, c) {
      const f = (Object.hasOwn(COMANDI, c.t) ? COMANDI[c.t] : undefined) as ((e: Entita, c: Comando) => Esito) | undefined;
      if (!f) return false;
      const op = 'op' in c ? c.op : c.t;
      if ('op' in c) {
        if (typeof op !== 'string' || !op || op.length > 64) { m.manda({ t: 'esito', op: '', ok: false, motivo: 'op_mancante' }, { solo: e.id }); return true; }
        const p = privato(e), fatta = (p.op ??= []).find((x) => x[0] === op);
        const r = fatta ? fatta[1] : e.morto ? no('morto') : f(e, c);
        if (!fatta) { p.op.push([op, r]); if (p.op.length > MEMORIA) p.op.shift(); }
        m.manda({ t: 'esito', op, ...r }, { solo: e.id });
      } else m.manda({ t: 'esito', op, ...(e.morto ? no('morto') : f(e, c)) }, { solo: e.id });
      return true;
    },
  };

  /** posa ad arco attorno al punto, senza finire dentro un ostacolo */
  function posa(x: number, z: number, cosa: { oggetto?: Oggetto; aurei?: number; di: IdEntita[]; aMano?: boolean }[], riserva: number) {
    if (!cosa.length) return;
    const giro = m.caso.tra(0, Math.PI * 2), passo = Math.min(0.7, Math.PI * 2 / cosa.length);
    cosa.forEach((c, i) => {
      const a = giro + (i - (cosa.length - 1) / 2) * passo, r = 1.2 + (i % 2) * 0.6;
      let bx = x + Math.sin(a) * r, bz = z + Math.cos(a) * r; if (!libero(bx, bz)) { bx = x; bz = z; }
      const o = c.oggetto, v = o && voceCatalogo(o.id), raro = o?.rarita === 'raro' || o?.rarita === 'leggendario';
      aTerra.add(m.aggiungi({
        tipo: 'bottino', modello: o?.id ?? 'aurei', nome: v?.nome ?? DATI.regole.moneta, livello: o?.livello ?? 1, x: bx, z: bz, raggio: 0.3, ...(o && { rarita: o.rarita }),
        b: { ...(o && { oggetto: o }), ...(c.aurei && { aurei: c.aurei }), di: c.di, riservatoFinoA: m.ora + riserva, sparisceA: m.ora + (raro || riserva > RISERVA ? SPARISCE_RARO : SPARISCE), ...(c.aMano && { aMano: true }) },
      }));
    });
  }
  function libero(x: number, z: number) {
    const mezzo = m.mappa.lato / 2; if (Math.abs(x) > mezzo || Math.abs(z) > mezzo) return false;
    return !m.mappa.ostacoli.some((o) => {
      const dx = x - o.x, dz = z - o.z; if (o.f === 'cerchio') return dx * dx + dz * dz < o.r * o.r;
      const c = Math.cos(o.giro), n = Math.sin(o.giro);
      return Math.abs(dx * c - dz * n) < o.mx && Math.abs(dx * n + dz * c) < o.mz;
    });
  }
  function raccogli(e: Entita, b: Entita | undefined): Esito {
    if (!b?.b || !aTerra.has(b)) return no('sparito');
    if (Math.hypot(b.x - e.x, b.z - e.z) > PORTATA_RACCOLTA) return no('lontano');
    if (m.ora < b.b.riservatoFinoA && b.b.di.length && !b.b.di.includes(e.id)) return no('riservato');
    const { oggetto: o, aurei } = b.b;
    const dati = o ? { id: o.id, quanti: o.quanti, piu: o.piu, rarita: o.rarita } : { aurei };
    if (o && !s.dai(e, o)) return no('borsa_piena');
    if (aurei) m.s.giocatore.aurei(e, aurei);
    aTerra.delete(b); m.togli(b.id, 'raccolto');
    return { ok: true, dati };
  }

  /** aspetto visibile a tutti; `mostra` rimanda la scheda a chi è vicino */
  function vesti(e: Entita, mostra = true) {
    const { arma, armatura } = e.g!.stato.indossato, prima = JSON.stringify(e.aspetto);
    e.aspetto = { ...(arma && { arma: arma.id }), ...(armatura && { armatura: armatura.id }), piuArma: arma?.piu ?? 0, piuArmatura: armatura?.piu ?? 0 };
    if (mostra && JSON.stringify(e.aspetto) !== prima) m.manda({ t: 'appare', e: scheda(e) }, { vicino: e });
  }
  function cambiato(e: Entita) { m.sporca(e, 'borsa', 'indossato'); vesti(e); m.s.giocatore.ricalcola(e); }
  const vicinoA = (e: Entita, ids: string[]) => m.mappa.png.some((p) => ids.includes(p.id) && Math.hypot(p.x - e.x, p.z - e.z) <= VICINO_AL_PNG);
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
    blocca(e, c) {
      const o = borsa(e)[origine(borsa(e), c.casella)]; if (!o) return no('vuota');
      if (c.si) o.bloccato = true; else delete o.bloccato;
      m.sporca(e, 'borsa'); return { ok: true };
    },
    butta(e, c) {
      const b = borsa(e), i = origine(b, c.casella), o = b[i];
      if (!o) return no('vuota'); if (o.bloccato) return no('bloccato'); if (!interoTra(c.quanti, o.quanti)) return no('quanti');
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
      cambiato(e); return { ok: true };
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
      if (!v.pozione) for (let n = v.impila > 1 ? 1 : c.quanti; n > 0; n--) if (!metti(b, s.crea(c.voce, { quanti: c.quanti }))) return no('borsa_piena');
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
      o.quanti -= c.quanti; if (!o.quanti) b[i] = null;
      m.sporca(e, 'borsa'); return { ok: true, dati: { id: o.id, quanti: c.quanti, aurei } };
    },
    potenzia(e, c) {
      if (!vicinoA(e, ['fabbro'])) return no('lontano');
      const b = borsa(e), o = b[origine(b, c.casella)]; if (!o) return no('vuota');
      const p = preventivo(o, Array.isArray(c.aiuti) ? c.aiuti : []); if (!p.si) return no(p.motivo!);
      if (e.g!.stato.aurei < p.aurei) return no('aurei');
      for (const x of p.materiali) if (conta(b, x.id, x.livelloMinimo) < x.quanti) return { ok: false, motivo: 'materiali', dati: { id: x.id } };
      if (!m.s.giocatore.aurei(e, -p.aurei)) return no('aurei');
      for (const x of p.materiali) leva(b, x.id, x.quanti, x.livelloMinimo);
      const riuscito = m.caso.prova(p.riuscita);
      o.piu = riuscito ? p.a : p.seFallisce;
      if (riuscito) delete o.ardore; else o.ardore = (o.ardore ?? 0) + 1;
      m.sporca(e, 'borsa');
      if (riuscito && o.piu >= ANNUNCIO_DAL_GRADO) m.manda({ t: 'annuncio', chiave: 'annuncio.potenziato', valori: { nome: e.nome, oggetto: voceCatalogo(o.id).nome, grado: o.piu } }, 'tutti');
      return { ok: true, dati: { uid: o.uid, id: o.id, gradoPrima: p.da, gradoDopo: o.piu, riuscito, ardore: o.ardore ?? 0, aurei: -p.aurei } };
    },
  };

  m.quando('entrato', ({ chi }) => vesti(chi));
  return s;
}
