// LE MOSSE DEI GIOCATORI: movimento verificato, attacco base a sequenza, schivata, abilità, memoria dei tasti, annullamenti.
// Nomi delle mosse mandate al client: 'base1'..'base5', 'schivata', oppure l'id dell'abilità in dati/classi.json.
import { abilitaUsata } from './varianti.ts';
import { creaReazioni, REAZIONI } from './reazioni.ts';
import { PASSO, type Comando, type Vec2 } from '@vaelora/protocol';
import { DATI, potenzaAbilita } from '@vaelora/shared';
import type { Colpo, Entita, Mondo, SistemaCombattimento } from '../nucleo.ts';
import { distanza, scartoAngolo, type Terreno, toccaForma, versoDa } from './geometria.ts';
import { type Abilita, ABILITA, valoreDi } from './interprete.ts';
import { EPS, type Lavoro, lavoro, type Mossa, type Premuto } from './lavoro.ts';

const R = DATI.regole.combattimento;
const SCHIVATA = R.schivata;
// ---- sequenza base: 3 colpi, il quarto dal 30 e il quinto dal 50 (i numeri stanno nelle frasi di regole.json)
const COMBO = [...R.combo, ...Object.values(R.comboExtra).map((t) => Number(t.match(/x(\d+\.\d+)/)![1]))];
const LIVELLI_COMBO = Object.keys(R.comboExtra).map((k) => Number(k.replace('livello', '')));
export const colpiInSequenza = (livello: number): number => R.combo.length + LIVELLI_COMBO.filter((l) => livello >= l).length;

// ---- costanti tecniche (sensazione dei comandi, non equilibrio)
/** quota dell'intervallo dopo cui il colpo arriva */ const IMPATTO = 0.4;
/** pausa oltre l'intervallo dopo cui la sequenza riparte */ const PAUSA_COMBO = 0.7;
const CONO_ARMA: Record<string, number> = { spada: 100, spadone: 120, pugnali: 90, lama_oscura: 100 };
/** il terzo colpo fa barcollare i mostri */ const BARCOLLA = 0.3, CADE = 0.8;
const PIENI = 5, OLTRE = 0.5;                       // docs/04.2: fino a 5 bersagli a danno pieno, oltre metà
const LONTANO = 5;                                  // un'arma con portata maggiore tira, non fende
const SCHEGGE = 1.2;                                // chi sta così vicino al bersaglio di un tiro lo prende anche lui
const VELOCITA_TIRO = 28;
const MIRA = Math.PI / 3, PASSO_AVANTI = 1.4, VELOCITA_PASSO = 9;
const TOLLERANZA = 1.2, CREDITO = 0.6, CREDITO_AL_SECONDO = 0.5, TOLLERANZA_SCATTO = 2.5;
const RESPINTA = 2;                                 // "respinge" senza un numero nei dati
const SALTO_CATENA = 7, VELOCITA_SCATTO = 26, DURATA_SALTO = 0.4;
const RECUPERO = 0.15;                              // dopo l'ultimo impatto di un'abilità, prima del colpo base
const BRUCIATURA_LEGGERA = 0.1;                     // quota del danno che continua come fuoco, se i dati non la dicono
const DARDI_AGLI_ALTRI = 0.6;                       // ventaglio: chi non è al centro prende 3 dardi su 5
const VENTAGLIO_CENTRO = 8 * Math.PI / 180;
/** preparazione e durata dei colpi, in secondi: gli stessi tempi di strumenti/duelli.mjs */
const TEMPI: Record<string, { t: number; dura?: number }> = {
  ruota_tempesta: { t: .3, dura: .9 }, carica_leone: { t: .25 }, fendente_sole: { t: .45 }, urlo_guerra: { t: .3 }, pestone_sismico: { t: .4 }, affondo_ruggente: { t: .35, dura: .4 },
  lame_gemelle: { t: .25, dura: .5 }, passo_ombra: { t: .2 }, pioggia_lame: { t: .3, dura: .8 }, dardo_perforante: { t: .35 }, raffica: { t: .3, dura: .25 }, cielo_dardi: { t: .45 },
  artiglio_spettrale: { t: .3 }, balzo_infernale: { t: .3 }, esplosione_ombra: { t: .35 }, globo_vuoto: { t: .25 }, fuoco_vuoto: { t: .35 }, spiriti_vendicativi: { t: .3 },
  alito_fuoco: { t: .25, dura: .8 }, furia_brace: { t: .3 }, fenice_nascente: { t: .45 }, saetta_errante: { t: .25 }, tempesta: { t: .4 }, lancia_luce: { t: .3 },
  colpo_spaccaguardia: { t: .3 }, lama_volante: { t: .25 }, morso_ombra: { t: .3 }, scintilla_sacra: { t: .25 },
};
const TEMPO_POTENZIAMENTO = 0.35;

interface Lancio { a: Abilita; dir: number; da: Vec2; punto: Vec2; bersaglio: Entita | null; coeff: number; n: number; livello: number; grado: 'C' | 'B' | 'A' | 'S' | null; /** quota di vita già ripresa e primo nemico toccato (varianti) */ ripresa: number; primo: number | null }

export function creaMosse(m: Mondo, s: SistemaCombattimento, terreno: Terreno) {
  const giro = (rad: number) => (rad * Math.PI) / 180;
  const nemiciVicini = (e: Entita, x: number, z: number, r: number) => m.vicine(x, z, r + 4).filter((b) => s.nemici(e, b) && distanza({ x, z }, b) <= r + b.raggio);
  const reazioni = creaReazioni(m);
  const nascosto = (b: Entita) => s.ha(b, 'velo');

  /** Aiuto alla mira: il bersaglio scelto se è a tiro, altrimenti il nemico più vicino a dove si guarda, entro 60 gradi. */
  function mira(e: Entita, dir: number, portata: number, scelto?: number): Entita | null {
    const b = scelto === undefined ? undefined : m.entita.get(scelto);
    if (b && s.nemici(e, b) && !nascosto(b) && distanza(e, b) <= portata + b.raggio) return b;
    let meglio: Entita | null = null, voto = Infinity;
    for (const n of nemiciVicini(e, e.x, e.z, portata)) {
      if (nascosto(n)) continue;
      const a = Math.abs(scartoAngolo(versoDa(e, n), dir)); if (a > MIRA) continue;
      const v = a / MIRA + distanza(e, n) / portata; if (v < voto) { voto = v; meglio = n; }
    }
    return meglio;
  }
  function inizia(e: Entita, l: Lavoro, tipo: Mossa['tipo'], azione: Entita['azione'], libera: number, passoPieno: number, fine: number): number {
    l.gettone++; l.mossa = { gettone: l.gettone, tipo, libera: m.ora + libera, passoPieno: m.ora + passoPieno, fine: m.ora + fine };
    e.azione = azione; e.azioneFinoA = m.ora + fine;
    return l.gettone;
  }
  /** Fra t secondi, se nel frattempo la mossa non è stata annullata o fermata. */
  const poi = (e: Entita, l: Lavoro, gettone: number, t: number, f: () => void) => m.dopo(t, () => { if (l.gettone === gettone && !e.morto && m.entita.has(e.id)) f(); });
  const spinta = (l: Lavoro, dir: number, metri: number, velocita: number, tra = 0) => { const t0 = m.ora + tra; l.spinta = { vx: Math.sin(dir) * velocita, vz: Math.cos(dir) * velocita, inizio: t0, fine: t0 + metri / velocita }; };

  // ---------------------------------------------------------------- attacco base
  function attaccoBase(e: Entita, l: Lavoro, c: Extract<Comando, { t: 'attacca' }>): boolean {
    if (m.ora + EPS < l.prossimaBase) return false;
    const arma = l.arma, tiro = arma.portata > LONTANO, intervallo = 1 / (arma.colpiAlSecondo * (1 + l.b.velocitaAttacco));
    let portata = arma.portata; for (const f of e.effetti) portata += ABILITA.get(f.id)?.extra.portata ?? 0;
    // il passo della simulazione non deve rubare tempo: il colpo dopo si conta da quando doveva partire questo
    const inizio = m.ora - l.prossimaBase < PASSO + EPS ? l.prossimaBase : m.ora;
    if (m.ora - l.ultimaBase > intervallo + PAUSA_COMBO) l.combo = 0;
    const colpo = l.combo % colpiInSequenza(e.livello); l.combo = colpo + 1; l.ultimaBase = m.ora; l.prossimaBase = inizio + intervallo;
    const b = mira(e, c.dir, portata + (tiro ? 0 : PASSO_AVANTI), c.bersaglio); e.dir = b ? versoDa(e, b) : c.dir;
    const t = intervallo * IMPATTO, volo = tiro && b ? distanza(e, b) / VELOCITA_TIRO : 0;
    e.g!.invulnerabileFinoA = 0;                                       // chi attacca rinuncia alla protezione del ritorno
    const g = inizia(e, l, 'base', 'attacca', t, t, intervallo), nome = `base${colpo + 1}`;
    if (!tiro && b) { const manca = distanza(e, b) - b.raggio - portata * 0.7; if (manca > 0.05) { const metri = Math.min(PASSO_AVANTI, manca); spinta(l, e.dir, metri, Math.max(VELOCITA_PASSO, metri / t)); } }
    m.manda({ t: 'mossa', chi: e.id, mossa: nome, dir: e.dir, durata: intervallo, impatti: [t + volo], ...(b && { bersaglio: b.id }) }, { vicino: e });
    poi(e, l, g, t, () => {
      const colpisci = (x: Entita, k: number) => {
        const fatto = s.infliggi(e, x, { coeff: COMBO[colpo] * (k < PIENI ? 1 : OLTRE), tipo: 'normale', mossa: nome });
        if (!fatto || x.morto) return;
        if (colpo === 4 && x.m) s.effetto(x, { id: 'caduta', durata: CADE, da: e });
        else if (colpo === 2 && x.m) s.effetto(x, { id: 'barcollamento', durata: BARCOLLA, da: e });
        for (const f of e.effetti) { const d = ABILITA.get(f.id)?.extra.dotColpiBase; if (d) s.effetto(x, { id: 'veleno', durata: d.sec, valore: e.attacco * d.quota, da: e }); }
      };
      if (tiro) {
        if (b) m.dopo(volo, () => { if (!m.entita.has(b.id) || e.morto) return; const altri = nemiciVicini(e, b.x, b.z, SCHEGGE).filter((x) => x !== b); [b, ...altri].forEach(colpisci); });
        return;
      }
      const cono = { tipo: 'cono' as const, raggio: portata, angolo: giro(CONO_ARMA[arma.tipo] ?? 100) };
      nemiciVicini(e, e.x, e.z, portata).filter((x) => toccaForma(cono, e.x, e.z, e.dir, x))
        .sort((p, q) => (p === b ? -1 : q === b ? 1 : distanza(e, p) - distanza(e, q) || p.id - q.id)).forEach(colpisci);
    });
    return true;
  }

  // ---------------------------------------------------------------- schivata
  function schiva(e: Entita, l: Lavoro, dir: number): boolean {
    const st = e.g!.stato.schivate; if (st.cariche <= 0) return false;
    if (st.cariche === st.massimo) st.prossimaA = m.ora + SCHIVATA.ricarica;
    st.cariche--; m.sporca(e, 'schivate');
    if (s.ha(e, 'blocco')) s.togliEffetto(e, 'blocco');
    e.dir = dir; e.g!.invulnerabileFinoA = Math.max(e.g!.invulnerabileFinoA, m.ora + SCHIVATA.invulnerabile);
    l.schivata = { x: e.x, z: e.z, ora: m.ora, premiata: false };
    inizia(e, l, 'schiva', 'schiva', SCHIVATA.durata, SCHIVATA.durata, SCHIVATA.durata); spinta(l, dir, SCHIVATA.velocita * SCHIVATA.durata, SCHIVATA.velocita);
    m.manda({ t: 'mossa', chi: e.id, mossa: 'schivata', dir, durata: SCHIVATA.durata, impatti: [] }, { vicino: e });
    return true;
  }

  // ---------------------------------------------------------------- abilità
  const rifiuta = (e: Entita, motivo: string) => { m.manda({ t: 'esito', op: 'abilita', ok: false, motivo }, { solo: e.id }); return true; };
  /** vero = comando consumato (lanciata o rifiutata), falso = riprova tra poco */
  function abilita(e: Entita, l: Lavoro, c: Extract<Comando, { t: 'abilita' }>): boolean {
    const st = e.g!.stato, v = st.abilita.find((x) => x.id === c.id), a = v && abilitaUsata(v);
    if (!a || v.livello < 1) return rifiuta(e, 'non_imparata');
    if (v.prontaA > m.ora + EPS) return v.prontaA - m.ora > R.memoriaTasti ? rifiuta(e, 'in_ricarica') : false;
    const costo = v.mana; if (st.mana < costo) return rifiuta(e, 'poco_mana');
    if (s.ha(e, 'silenzio')) return rifiuta(e, 'silenzio');
    const gitt = gittataDi(a), b = a.tipo === 'attacco' ? mira(e, c.dir, gitt, c.bersaglio) : null;
    if (a.forma?.tipo === 'bersaglio' && !b) return rifiuta(e, 'nessun_bersaglio');
    st.mana -= costo; v.prontaA = m.ora + a.ricarica / (1 + l.b.velocitaAbilita); m.sporca(e, 'mana', 'abilita');
    e.dir = b && a.forma?.tipo !== 'area' ? versoDa(e, b) : c.dir;
    // il punto scelto: dentro la gittata; se manca, sul bersaglio o davanti
    let punto: Vec2 = c.punto && Number.isFinite(c.punto.x + c.punto.z) ? { x: c.punto.x, z: c.punto.z } : b ? { x: b.x, z: b.z } : { x: e.x + Math.sin(c.dir) * gitt * 0.6, z: e.z + Math.cos(c.dir) * gitt * 0.6 };
    const lontano = distanza(e, punto); if (lontano > gitt) punto = { x: e.x + (punto.x - e.x) * gitt / lontano, z: e.z + (punto.z - e.z) * gitt / lontano };
    if ((a.forma?.tipo === 'area' || a.forma?.tipo === 'salto') && lontano > 0.1) e.dir = versoDa(e, punto);
    const T = TEMPI[a.id] ?? { t: TEMPO_POTENZIAMENTO }, colpi = a.extra.quotaBruciatura ? 1 : a.colpi, area = a.extra.secondiArea ?? 0, dura = area || T.dura || 0;
    const volo = a.forma?.tipo === 'proiettile' ? (b ? distanza(e, b) : a.forma.gittata) / VELOCITA_TIRO : a.forma?.tipo === 'salto' ? DURATA_SALTO : 0;
    const impatti = Array.from({ length: colpi }, (_, i) => T.t + volo + (dura * i) / colpi), ultimo = area ? T.t : T.t + (dura * (colpi - 1)) / colpi + (a.forma?.tipo === 'salto' ? DURATA_SALTO : a.spostamento?.tipo === 'scatto' && a.forma?.tipo === 'linea' ? a.forma.lunghezza / VELOCITA_SCATTO : 0);
    const L: Lancio = { a, dir: e.dir, da: { x: e.x, z: e.z }, punto, bersaglio: b, n: colpi, livello: v.livello, grado: v.grado, ripresa: 0, primo: null, coeff: a.coefficiente * potenzaAbilita(v.livello, v.grado, l.libri[a.id] ?? 0) * (1 + l.b.dannoAbilita) };
    e.g!.invulnerabileFinoA = 0;
    const g = inizia(e, l, 'abilita', 'abilita', T.t, a.extra.corsaPiena ? 0 : ultimo, ultimo + RECUPERO);
    l.prossimaBase = Math.max(l.prossimaBase, m.ora + ultimo + RECUPERO);
    m.manda({ t: 'mossa', chi: e.id, mossa: a.id, dir: e.dir, durata: Math.max(ultimo, impatti[colpi - 1]) + RECUPERO, impatti: a.tipo === 'attacco' ? impatti : [T.t], ...(a.forma?.tipo === 'area' || a.forma?.tipo === 'salto' ? { punto } : {}), ...(b && { bersaglio: b.id }) }, { vicino: e });
    if (a.tipo !== 'attacco') { poi(e, l, g, T.t, () => (a.tipo === 'cura' ? curaCon(e, L, c.bersaglio) : potenzia(e, L))); return true; }
    if (a.spostamento?.tipo === 'passo') { const metri = b ? Math.min(a.spostamento.metri, Math.max(0, distanza(e, b) - b.raggio - 1)) : a.spostamento.metri; if (metri > 0.05) spinta(l, e.dir, metri, a.spostamento.metri / T.t); }
    if (area) {                                                         // una volta partita, l'area va avanti da sola
      poi(e, l, g, T.t, () => { for (let i = 0; i < colpi; i++) m.dopo((dura * i) / colpi, () => { if (!e.morto && m.entita.has(e.id)) impatto(e, l, L, i); }); });
    } else for (let i = 0; i < colpi; i++) poi(e, l, g, T.t + (dura * i) / colpi, () => impatto(e, l, L, i));
    return true;
  }
  const gittataDi = (a: Abilita): number => {
    const f = a.forma, passo = a.spostamento?.tipo === 'passo' ? a.spostamento.metri : 0; if (!f) return 0;
    return f.tipo === 'linea' ? f.lunghezza : f.tipo === 'cono' || f.tipo === 'ventaglio' || f.tipo === 'cerchio' ? f.raggio + passo : f.gittata;
  };

  function impatto(e: Entita, l: Lavoro, L: Lancio, i: number) {
    const { a } = L, f = a.forma!;
    const dai = (x: Entita, k = 1) => colpisci(e, L, x, i, k);
    const inForma = (forma: Parameters<typeof toccaForma>[0], da: Vec2, r: number) => nemiciVicini(e, da.x, da.z, r).filter((x) => toccaForma(forma, da.x, da.z, L.dir, x));
    switch (f.tipo) {
      case 'cono': for (const x of inForma(f, e, f.raggio)) dai(x); break;
      case 'cerchio': for (const x of nemiciVicini(e, e.x, e.z, f.raggio)) dai(x); if (a.extra.curaIntorno && i === L.n - 1) for (const x of compagni(e, f.raggio)) s.cura(e, x, x.vitaMax * a.extra.curaIntorno); break;
      case 'area': for (const x of nemiciVicini(e, L.punto.x, L.punto.z, f.raggio)) dai(x); break;
      case 'ventaglio': {                                               // il più centrale prende tutti i dardi, gli altri tre su cinque
        const presi = inForma({ tipo: 'cono', raggio: f.raggio, angolo: f.angolo }, e, f.raggio);
        const centro = presi.filter((x) => Math.abs(scartoAngolo(versoDa(e, x), L.dir)) <= VENTAGLIO_CENTRO).sort((p, q) => distanza(e, p) - distanza(e, q))[0];
        for (const x of presi) if (x === centro || i < Math.round(L.n * DARDI_AGLI_ALTRI)) dai(x);
        break;
      }
      case 'linea': {
        const da = { x: e.x, z: e.z }, scatto = a.spostamento?.tipo === 'scatto', v = scatto ? VELOCITA_SCATTO : VELOCITA_TIRO, presi = new Set<number>();
        // lo scatto si ferma addosso all'ultimo che ha davanti, guardando dov'è adesso (chi scappa viene inseguito fino in fondo ai metri dello scatto)
        if (scatto) spinta(l, L.dir, f.lunghezza, v);
        // la linea avanza: ognuno viene preso quando arriva a lui
        const passi = Math.ceil(f.lunghezza / v / PASSO), g = l.gettone;
        for (let p = 0; p <= passi; p++) m.dopo(p * PASSO, () => {
          if (e.morto || !m.entita.has(e.id) || (scatto && l.gettone !== g)) return;
          const fin = scatto ? Math.min(f.lunghezza, distanza(da, e) + 1.4) : Math.min(f.lunghezza, v * PASSO * (p + 1));
          const davanti = scatto && l.spinta ? inForma(f, da, f.lunghezza) : [];
          if (davanti.length && Math.max(...davanti.map((x) => (x.x - e.x) * Math.sin(L.dir) + (x.z - e.z) * Math.cos(L.dir) - x.raggio - e.raggio)) <= v * PASSO * 0.5 + 0.3) { l.spinta = null; if (l.mossa?.gettone === g) l.mossa.libera = l.mossa.passoPieno = m.ora, l.mossa.fine = l.prossimaBase = m.ora + RECUPERO; }
          for (const x of inForma({ tipo: 'linea', lunghezza: fin, larghezza: f.larghezza }, da, f.lunghezza)) if (!presi.has(x.id)) { presi.add(x.id); dai(x); }
        });
        break;
      }
      case 'proiettile': {
        const x = primoSulla(e, L.dir, f.gittata), d = x ? distanza(e, x) : f.gittata, fine = { x: e.x + Math.sin(L.dir) * d, z: e.z + Math.cos(L.dir) * d };
        m.dopo(d / VELOCITA_TIRO, () => {
          if (e.morto || !m.entita.has(e.id)) return;
          const c = x && !x.morto ? x : fine;
          if (f.scoppio) for (const y of nemiciVicini(e, c.x, c.z, f.scoppio)) dai(y); else if (x) dai(x);
        });
        break;
      }
      case 'bersaglio': {
        const b = L.bersaglio; if (!b || b.morto || !m.entita.has(b.id) || distanza(e, b) > f.gittata + 4) break;
        if (a.spostamento?.tipo === 'dietro') {
          const r = b.raggio + e.raggio + 0.3; e.x = b.x - Math.sin(b.dir) * r; e.z = b.z - Math.cos(b.dir) * r; terreno.libera(e, e.raggio); e.dir = L.dir = versoDa(e, b); l.credito = CREDITO;
          m.manda({ t: 'correggi', n: e.g!.n, x: e.x, z: e.z }, { solo: e.id });
        }
        dai(b); break;
      }
      case 'salto': {
        const d = distanza(e, L.punto); if (d > 0.05) spinta(l, versoDa(e, L.punto), d, d / DURATA_SALTO);
        poi(e, l, l.gettone, DURATA_SALTO, () => { for (const x of nemiciVicini(e, e.x, e.z, f.raggio)) dai(x); });
        break;
      }
      case 'catena': {
        const presi = new Set<number>(); let x = L.bersaglio && !L.bersaglio.morto && m.entita.has(L.bersaglio.id) ? L.bersaglio : null, k = 1;
        for (let j = 0; j < f.nemici && x; j++) {
          presi.add(x.id); const qui: Entita = x; dai(x, k); k *= 1 - (a.extra.caloSalto ?? 0);
          x = nemiciVicini(e, qui.x, qui.z, SALTO_CATENA).filter((y) => !presi.has(y.id)).sort((p, q) => distanza(qui, p) - distanza(qui, q) || p.id - q.id)[0] ?? null;
        }
        break;
      }
    }
  }
  function primoSulla(e: Entita, dir: number, gittata: number): Entita | null {
    return nemiciVicini(e, e.x, e.z, gittata).filter((x) => toccaForma({ tipo: 'linea', lunghezza: gittata, larghezza: 0.6 }, e.x, e.z, dir, x)).sort((p, q) => distanza(e, p) - distanza(e, q) || p.id - q.id)[0] ?? null;
  }
  const aTerra = (x: Entita) => ['caduta', 'stordimento', 'rallentamento', 'barcollamento'].some((id) => s.ha(x, id));

  function colpisci(e: Entita, L: Lancio, x: Entita, i: number, molt: number) {
    const { a } = L, X = a.extra, ultimo = i === L.n - 1, colpo: Colpo = { coeff: (L.coeff * molt * (1 - (X.quotaBruciatura ?? 0))) / L.n, tipo: 'abilita', mossa: a.id };
    if (X.controFermi && aTerra(x)) colpo.bonus = X.controFermi;
    if (X.ignoraDifesa) colpo.perfora = X.ignoraDifesa;
    if (X.critAlleSpalle) colpo.critExtra = X.critAlleSpalle;
    // reazioni tra classi: qui quelle che rendono più forte questo colpo
    if (a.id === 'passo_ombra' && s.ha(x, 'provocazione') && reazioni.pronta(e, x, 'urlo_guerra')) colpo.critico = true;
    if (a.id === 'dardo_perforante' && s.ha(x, 'segno') && reazioni.pronta(e, x, 'lancia_luce')) colpo.bonus = (colpo.bonus ?? 0) + REAZIONI.segno;
    const accesi = a.id === 'cielo_dardi' && s.ha(x, 'bruciatura') && reazioni.pronta(e, x, 'alito_fuoco'); if (accesi) colpo.bonus = (colpo.bonus ?? 0) + REAZIONI.dardi;
    const gelato = a.id === 'fendente_sole' && s.ha(x, 'gelo');
    const sp = a.effetti.find((f) => f.tipo === 'spinta');
    if (ultimo) { if (sp?.tipo === 'spinta') colpo.spinta = sp.metri; else if (X.respinge && a.forma?.tipo === 'cerchio') colpo.spinta = RESPINTA; else if (X.attira) colpo.spinta = -X.attira; }
    L.primo ??= x.id; if (X.attiraPrimo && L.primo === x.id) colpo.spinta = -X.attiraPrimo;
    const cx = x.x, cz = x.z, fatto = s.infliggi(e, x, colpo); if (!fatto) return;
    // ... e qui quelle che colpiscono anche gli altri
    const intorno = (r: number, coeff: number, mossa: string, chi: (y: Entita) => boolean) => { for (const y of nemiciVicini(e, cx, cz, r)) if (chi(y)) s.infliggi(e, y, { coeff: coeff * potenzaAbilita(L.livello, L.grado, 0), tipo: 'abilita', mossa }); };
    if (a.id === 'tempesta' && reazioni.pronta(e, x, 'pestone_sismico')) intorno(REAZIONI.salto.metri, REAZIONI.salto.coeff, 'reazione_salto', (y) => y !== x && s.ha(y, 'rallentamento') && reazioni.pronta(e, y, 'pestone_sismico'));
    if (a.id === 'fenice_nascente' && reazioni.pronta(e, x, 'fuoco_vuoto')) { reazioni.consuma(x, 'fuoco_vuoto'); s.togliEffetto(x, 'bruciatura'); intorno(REAZIONI.scoppio.raggio, REAZIONI.scoppio.coeff, 'reazione_scoppio', () => true); }
    if (gelato) intorno(REAZIONI.schegge.raggio, REAZIONI.schegge.coeff, 'reazione_schegge', (y) => y !== x);
    if (accesi && !x.morto) { const f = x.effetti.find((y) => y.id === 'bruciatura'); if (f) f.finoA = Math.max(f.finoA, m.ora + 4); }
    if (x.morto) return;
    reazioni.prepara(e, x, a.id, Math.max(0, ...a.effetti.map((f) => ('sec' in f && f.tipo !== 'stordimento' ? f.sec : 0))));
    if (X.bruciaMana && x.g) { const st = x.g.stato, via = Math.min(st.mana, st.manaMax * X.bruciaMana); st.mana -= via; m.sporca(x, 'mana'); if (X.beveMana) { const io = e.g!.stato; io.mana = Math.min(io.manaMax, io.mana + via); m.sporca(e, 'mana'); } }
    if (X.vitaPerColpito && ultimo && L.ripresa + EPS < X.vitaPerColpito.massimo) { L.ripresa += X.vitaPerColpito.quota; s.cura(e, e, e.vitaMax * X.vitaPerColpito.quota); }
    for (const f of a.effetti) {
      if (f.tipo === 'spinta' || (f.prob < 1 && !m.caso.prova(f.prob))) continue;
      if (f.tipo === 'togli') { const b = x.effetti.find((y) => ABILITA.get(y.id)?.tipo === 'potenziamento'); if (b) s.togliEffetto(x, b.id); }
      else if (f.tipo === 'rallentamento') s.effetto(x, { id: 'rallentamento', durata: f.sec, valore: f.valore, da: e });
      else if (f.tipo === 'segno') s.effetto(x, { id: 'segno', durata: f.sec, valore: f.valore, stat: { dannoSubito: f.valore }, da: e });
      else if (f.tipo === 'attacco' || f.tipo === 'difesa') s.effetto(x, { id: f.tipo + '_giu', durata: f.sec, valore: -f.valore, stat: { [f.tipo]: f.valore }, da: e });
      else if (f.tipo === 'bruciatura') { if (ultimo) s.effetto(x, { id: 'bruciatura', durata: f.sec, valore: (X.quotaBruciatura ? fatto * X.quotaBruciatura / (1 - X.quotaBruciatura) : fatto * L.n * BRUCIATURA_LEGGERA) / f.sec, da: e }); }
      else if (f.tipo === 'provocazione') { if (x.m) s.effetto(x, { id: 'provocazione', durata: f.sec, da: e }); }
      else s.effetto(x, { id: f.tipo, durata: f.sec, da: e });
    }
  }

  const compagni = (e: Entita, raggio: number) => (m.s.gruppo.membri?.(e) ?? [e]).filter((x) => x !== e && !x.morto && m.entita.has(x.id) && distanza(e, x) <= raggio);
  function potenzia(e: Entita, L: Lancio) {
    const { a } = L, bonus = (quota: number) => Object.fromEntries(a.bonus.map((b) => [b.stat, valoreDi(b.valori, L.livello, L.grado) * quota]));
    if (a.extra.costoVita) { e.vita = Math.max(1, e.vita - e.vitaMax * a.extra.costoVita); e.g!.stato.vita = Math.ceil(e.vita); m.sporca(e, 'vita'); }
    const durata = a.durata * (1 + lavoro(e).b.durataPotenziamenti), dati = { grado: L.grado ? ' CBAS'.indexOf(L.grado) : 0 };
    s.effetto(e, { id: a.id, durata, stat: bonus(1), dati, da: e });
    if (a.extra.velo) s.effetto(e, { id: 'velo', durata: a.extra.velo, da: e });
    if (a.extra.scioglie) for (const x of [e, ...compagni(e, a.su?.gruppo ?? 0)]) s.togliEffetto(x, 'rallentamento');
    if (a.su?.gruppo) for (const x of compagni(e, a.su.gruppo)) s.effetto(x, { id: a.id, durata, stat: bonus(a.su.quota), dati, da: e });
  }
  function curaCon(e: Entita, L: Lancio, scelto?: number) {
    const { a } = L, r = a.su?.compagno ?? 0, amici = [e, ...compagni(e, r)];
    const a1 = amici.find((x) => x.id === scelto) ?? amici.reduce((p, q) => (q.vita / q.vitaMax < p.vita / p.vitaMax ? q : p));
    const G = a.extra.curaGruppo; for (const x of G ? [e, ...compagni(e, G.metri)] : [a1]) riprendi(e, L, x, G?.quota ?? 1);
  }
  function riprendi(e: Entita, L: Lancio, a1: Entita, quota: number) {
    const { a } = L, pvp = m.ora - lavoro(a1).ultimoPvp < 10 ? 1 - (a.extra.menoCuraPvp ?? 0) : 1;
    s.cura(e, a1, a1.vitaMax * valoreDi(a.cura!, L.livello, L.grado) * quota * pvp);
    if (a.extra.pulisce) { const brutto = a1.effetti.find((f) => ['veleno', 'bruciatura', 'rallentamento', 'stordimento', 'blocco', 'silenzio', 'difesa_giu', 'attacco_giu'].includes(f.id)); if (brutto) s.togliEffetto(a1, brutto.id); }
  }

  // ---------------------------------------------------------------- comandi e memoria dei tasti
  /** vero = il comando è stato usato (o buttato): si toglie dalla memoria */
  function prova(e: Entita, l: Lavoro, c: Premuto): boolean {
    if (e.morto) return true;
    if (!s.puoAgire(e)) return false;
    const occupato = !!l.mossa && m.ora + EPS < l.mossa.libera;
    if (occupato) return false;
    if (c.t === 'schiva') return schiva(e, l, c.dir);
    if (c.t === 'abilita') return abilita(e, l, c);
    return attaccoBase(e, l, c);
  }
  function muovi(e: Entita, l: Lavoro, c: Extract<Comando, { t: 'muovi' }>) {
    const g = e.g!, stop = c.dx === 0 && c.dz === 0; if (![c.n, c.dx, c.dz, c.x, c.z].every(Number.isFinite) || c.n < g.n || (c.n === g.n && !stop)) return;   // lo stop vale anche ripetuto: lo manda il server a chi perde la linea
    g.n = c.n;
    const lung = Math.hypot(c.dx, c.dz), k = lung > 1 ? 1 / lung : 1; l.dx = lung < 0.05 ? 0 : c.dx * k; l.dz = lung < 0.05 ? 0 : c.dz * k;
    if (e.morto) return;                                                 // la direzione si ricorda: chi si rialza col tasto premuto riparte
    // Il client dice dov'è: se lo scarto è piccolo gli si va incontro spendendo credito (così non si guadagna velocità), se è grande si corregge.
    const scarto = Math.hypot(c.x - e.x, c.z - e.z); if (scarto < 0.01) return;
    if (scarto > (l.spinta || (l.schivata && m.ora - l.schivata.ora < 0.6) ? TOLLERANZA_SCATTO : TOLLERANZA)) { m.manda({ t: 'correggi', n: c.n, x: e.x, z: e.z }, { solo: e.id }); return; }
    if (s.velocita(e) <= 0) return;
    const passo = Math.min(scarto, l.credito); l.credito -= passo;
    if (passo > 1e-3) terreno.muovi(e, ((c.x - e.x) / scarto) * passo, ((c.z - e.z) / scarto) * passo, e.raggio);
  }

  return {
    comando(e: Entita, c: Comando): boolean {
      if (c.t === 'muovi') { muovi(e, lavoro(e), c); return true; }
      if (c.t === 'bersaglio') { e.g!.bersaglio = c.id !== null && m.entita.has(c.id) ? c.id : null; return true; }
      if (c.t !== 'attacca' && c.t !== 'abilita' && c.t !== 'schiva') return false;
      const l = lavoro(e); if (!Number.isFinite(c.dir)) return true;
      c = { ...c, dir: Math.atan2(Math.sin(c.dir), Math.cos(c.dir)) };
      if (prova(e, l, c)) { l.memoria = null; return true; }
      // chi tiene premuto l'attacco non cancella un'abilità o una schivata in attesa
      if (!(c.t === 'attacca' && l.memoria && l.memoria.c.t !== 'attacca')) l.memoria = { c, ora: m.ora };
      return true;
    },
    passo(e: Entita, dt: number) {
      const l = lavoro(e), st = e.g!.stato.schivate;
      if (st.cariche < st.massimo && m.ora + EPS >= st.prossimaA) { st.cariche++; st.prossimaA = st.cariche < st.massimo ? st.prossimaA + SCHIVATA.ricarica : 0; m.sporca(e, 'schivate'); }
      if (e.morto) { l.spinta = null; l.mossa = null; l.memoria = null; return; }
      l.credito = Math.min(CREDITO, l.credito + CREDITO_AL_SECONDO * dt);
      if (l.mossa && m.ora + EPS >= l.mossa.fine) l.mossa = null;
      if (l.memoria) { if (m.ora - l.memoria.ora > R.memoriaTasti + EPS) l.memoria = null; else if (prova(e, l, l.memoria.c)) l.memoria = null; }
      // spostamento: prima quello forzato, poi quello voluto
      const sp = l.spinta, corre = l.dx !== 0 || l.dz !== 0; let mosso = false;
      if (sp) {
        const da = Math.max(sp.inizio, m.ora - dt), a = Math.min(sp.fine, m.ora);
        if (a > da) terreno.muovi(e, sp.vx * (a - da), sp.vz * (a - da), e.raggio);
        if (m.ora + EPS >= sp.fine) l.spinta = null;
      } else if (corre) {
        const v = s.velocita(e);
        if (v > 0) { mosso = true; terreno.muovi(e, l.dx * v * dt, l.dz * v * dt, e.raggio); if (!l.mossa || m.ora + EPS >= l.mossa.passoPieno) e.dir = Math.atan2(l.dx, l.dz); }
      }
      // animazione: dopo l'impatto chi corre annulla il resto del colpo
      if (m.ora + EPS >= e.azioneFinoA || (mosso && l.mossa && m.ora + EPS >= l.mossa.passoPieno)) { e.azione = !mosso ? 'fermo' : Math.hypot(l.dx, l.dz) > 0.5 ? 'corre' : 'cammina'; e.azioneFinoA = 0; }
    },
    /** quanto si va piano mentre si prepara un colpo */
    fattorePasso(e: Entita): number { const x = lavoro(e).mossa; return x && m.ora + EPS < x.passoPieno ? R.movimentoDuranteAbilita : 1; },
  };
}
