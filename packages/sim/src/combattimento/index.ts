// COMBATTIMENTO: danno, cure, effetti, controlli, segnali a terra, chi è nemico di chi. Le mosse dei giocatori stanno in mosse.ts.
import type { Evento, FormaPericolo } from '@vaelora/protocol';
import { coeffPvp, danno, DATI, MOSTRI } from '@vaelora/shared';
import type { Colpo, Effetto, Entita, Mondo, SistemaCombattimento } from '../nucleo.ts';
import { creaTerreno, distanza, toccaForma, versoDa } from './geometria.ts';
import { ABILITA } from './interprete.ts';
import { EPS, lavoro } from './lavoro.ts';
import { creaDuelli } from './duello.ts';
import { creaFama } from './fama.ts';
import { creaMosse } from './mosse.ts';

const SELLA = DATI.cavalcature.cavalcatura.inSella;   // docs/14.1: in sella si è più forti solo contro i mostri
const R = DATI.regole.combattimento, PVP = DATI.regole.pvp;
// Tempi di docs/04.1 e 4.5 che non stanno (ancora) in dati/regole.json.
const SCONTRO = 6, SCONTRO_PVP = 10;
const LIMITE_MOSTRI: Record<string, number> = { stordimento: 1.5, blocco: 1.5, silenzio: 1.5, caduta: 0.8, barcollamento: 0.5 };
const LIMITE_PVP: Record<string, number> = { stordimento: 0.8, blocco: 1, silenzio: 0.6, barcollamento: 0.5 };
/** controlli che tolgono i comandi */ const FERMANO = new Set(['stordimento', 'caduta', 'barcollamento']);
const CONTROLLI = new Set([...FERMANO, 'blocco', 'silenzio', 'rallentamento']);
/** due controlli uguali più vicini di così contano come uno solo (colpi ad area che cadono in fila) */ const STESSO_CONTROLLO = 1;
/** secondi di controllo che un capo assorbe prima di restare scoperto */ const EQUILIBRIO = 6;
const SCOPERTO = { durata: 6, danno: 0.25 };
const PREMIO_SCHIVATA = { rallenta: 0.6, sec: 0.3, critico: 0.1, durata: 3, margine: 0.1 };
const PARATA = 0.5;             // un colpo parato toglie metà danno
const RIFLESSO_ENTRO = 6;       // il riflesso vale solo in mischia
const FURTO_MASSIMO = DATI.incisioni.tettiPersonaggio['furto vita %'] / 100;
const TICK = 1;                 // secondi tra due danni nel tempo
const ULTIMO_PERCENTO = 0.01;   // sotto questa vita veleno e fuoco non uccidono un giocatore

export function creaCombattimento(m: Mondo): SistemaCombattimento {
  const terreno = creaTerreno(m.mappa), fama = creaFama(m);
  /** per entità: resistenza ai controlli, inizio dell'ultimo blocco, equilibrio dei capi */
  const memoria = new Map<number, { resiste: Record<string, { n: number; ultimo: number }>; fermoDa: number; fermoFino: number; equilibrio: number }>();
  const ricordo = (e: Entita) => { let r = memoria.get(e.id); if (!r) memoria.set(e.id, (r = { resiste: {}, fermoDa: -99, fermoFino: -99, equilibrio: EQUILIBRIO })); return r; };

  const somma = (e: Entita, stat: string) => { let s = 0; const l = e.effetti; for (let i = 0; i < l.length; i++) { const q = l[i]!.stat; if (q) s += q[stat] ?? 0; } return s; };
  // per i giocatori ricalcola ha già messo tutto dentro attacco e difesa; per gli altri si sommano gli effetti qui
  const attaccoDi = (e: Entita) => (e.g ? e.attacco : e.attacco * Math.max(0.1, 1 + somma(e, 'attacco')));
  const difesaDi = (e: Entita) => (e.g ? e.difesa : e.difesa * Math.max(0, 1 + somma(e, 'difesa')));
  const ha = (e: Entita, id: string) => { const l = e.effetti; for (let i = 0; i < l.length; i++) if (l[i]!.id === id) return true; return false; };
  const immune = (e: Entita) => { const t = e.m && MOSTRI.get(e.m.dato)?.tipo; return t === 'capo' || t === 'boss_dungeon'; };
  const sicuro = (e: Entita) => { for (const s of m.mappa.sicure) if (distanza(e, s) <= s.raggio) return true; return false; };

  const duelli = creaDuelli(m, sicuro, (su, da) => { for (const f of su.effetti.filter((x) => x.da === da.id)) spegni(su, f); });

  function nemici(a: Entita, b: Entita): boolean {
    if (a === b || a.morto || b.morto) return false;
    const ga = a.tipo === 'giocatore', gb = b.tipo === 'giocatore';
    if (ga && gb) return !sicuro(a) && !sicuro(b) && (duelli.contro(a, b) || (!duelli.inDuello(a) && !duelli.inDuello(b) && fama.possoColpire(a, b)));
    if (ga) return (b.tipo === 'mostro' || b.tipo === 'pietra') && !sicuro(a);      // dal villaggio non si tira a chi non può rispondere
    return gb && (a.tipo === 'mostro' || a.tipo === 'pietra');
  }

  function muori(e: Entita, da?: Entita) {
    e.vita = 0; e.morto = true; e.azione = 'morto'; e.azioneFinoA = 0;
    for (const f of [...e.effetti]) spegni(e, f);
    m.manda({ t: 'caduto', chi: e.id, ...(da && { da: da.id }) }, { vicino: e });
    m.annuncia('morte', { chi: e, da });
  }
  function ferisci(e: Entita, quanto: number) { e.vita = Math.max(0, e.vita - quanto); if (e.g) { e.g.stato.vita = Math.ceil(e.vita); m.sporca(e, 'vita'); } }

  /** un effetto che para qualcosa "ogni tot secondi" (Guscio Fragile, Giada Dura): vero = ha parato adesso */
  function para(e: Entita, quale: 'colpoOgni' | 'controlloOgni'): boolean {
    const f = e.effetti.find((x) => x.dati?.[quale] && (x.dati.pronto ?? 0) <= m.ora + EPS); if (!f) return false;
    f.dati!.pronto = m.ora + f.dati![quale]; return true;
  }
  const stessoGruppo = (a: Entita, id: number | undefined) => id === a.id || (m.s.gruppo.membri?.(a) ?? []).some((x) => x.id === id);
  /** quello che gli effetti di chi colpisce e di chi subisce aggiungono al danno (varianti) */
  function ritocca(da: Entita, a: Entita): number {
    let k = 1; if (!da.g) return k;
    for (const f of da.effetti) if (f.dati?.fermo && m.ora - lavoro(da).fermoDa + EPS >= f.dati.fermoDa) k *= 1 + f.dati.fermo;
    const segna = da.effetti.find((f) => f.dati?.segna); if (segna) { effetto(a, { id: 'segno_branco', durata: segna.finoA - m.ora, valore: segna.dati!.segna, da }); segna.dati!.segna = 0; }
    for (const f of a.effetti) if (f.id === 'segno_branco' && stessoGruppo(da, f.da)) { k *= 1 + (f.valore ?? 0); break; }
    return k;
  }
  function infliggi(da: Entita, a: Entita, c: Colpo): number {
    if (!nemici(da, a) || a.vita <= 0) return 0;
    const pvp = !!(da.g && a.g), dot = c.tipo === 'dot', bd = da.g && lavoro(da).b, ba = a.g && lavoro(a).b;
    const dillo = (danno: number, critico: boolean, tipo: 'normale' | 'abilita' | 'dot' | 'mancato', intero = 0) =>
    {
      const ev: Extract<Evento, { t: 'colpo' }> = { t: 'colpo', da: da.id, a: a.id, danno, critico, tipo, vita: Math.ceil(a.vita) };
      if (c.mossa) ev.mossa = c.mossa; if (c.spinta && tipo !== 'mancato') ev.spinta = c.spinta; if (intero > danno) ev.pieno = intero; m.manda(ev, { vicino: a });
    };
    if (!dot && a.g && (a.g.invulnerabileFinoA > m.ora + EPS || (ba!.schivata > 0 && m.caso.prova(ba!.schivata)))) { dillo(0, false, 'mancato'); return 0; }
    let critico = false, d: number;
    const affilato = !dot && da.g ? da.effetti.find((f) => f.dati?.affilato) : undefined;
    if (c.fisso !== undefined) d = c.fisso;
    else {
      if (affilato) affilato.dati!.affilato = 0;
      critico = affilato ? true : c.critico ?? (!c.senzaCritico && m.caso.prova(da.critico + (c.critExtra ?? 0)));
      d = danno({ att: attaccoDi(da) * (a.m && (da.sella ?? 0) >= SELLA.attaccoDalloStadio ? 1 + SELLA.attacco : 1), dif: difesaDi(a) * (a.sella && da.m ? 1 + SELLA.difesa : 1) * Math.max(0, 1 - (c.perfora ?? 0) - (bd ? bd.perforazione : 0)), coeff: c.coeff, critico, bonus: c.bonus ?? 0, pvp, coeffPvp: coeffPvp(da.livello, PVP.coefficienteDanno) });
      if (critico && bd) d *= (R.critico + bd.dannoCritico + (c.critDanno ?? 0)) / R.critico;
      if (ba && ba.blocco > 0 && m.caso.prova(ba.blocco)) d *= 1 - PARATA;
    }
    d *= Math.max(0, 1 + somma(a, 'dannoSubito')) * Math.max(0, 1 + somma(da, 'dannoInflitto'));
    if (!dot) d *= ritocca(da, a);
    if (bd) d *= 1 + (a.m ? bd.controMostri : pvp ? bd.controGiocatori : 0);
    if (a.difende) d *= a.difende(da);
    if (pvp) {
      d *= 1 - ba!.menoDaGiocatori;
      const K = DATI.regole.regni;
      if (da.regno === 'umbrar') d *= K.umbrar.bonusControSolenne.danniInflittiPer;
      if (a.regno === 'solenne') d /= K.solenne.bonusControUmbrar.danniSubitiDivisiPer;
      d = Math.min(d, a.vitaMax * PVP.tettoColpoSingolo);
      lavoro(da).ultimoPvp = lavoro(a).ultimoPvp = m.ora;
    }
    if (d <= 0) { if (!dot) dillo(0, false, 'mancato'); return 0; }
    d = Math.max(1, Math.round(d));
    if (dot && a.g) d = Math.min(d, Math.floor(a.vita - a.vitaMax * ULTIMO_PERCENTO));
    if (d <= 0) return 0;
    if (a.g && a.effetti.length) {                                     // quello che si mette in mezzo prima della vita
      if (!dot && para(a, 'colpoOgni')) { a.ultimoScontro = da.ultimoScontro = m.ora; dillo(0, false, 'mancato'); return 0; }
      const velo = a.effetti.find((f) => f.dati?.veloMana), scudo = a.effetti.find((f) => f.id === 'scudo'), st = a.g.stato;
      if (velo) { const paga = Math.min(Math.floor(st.mana), Math.floor(d * velo.dati!.veloMana)); if (paga > 0) { st.mana -= paga; d -= paga; m.sporca(a, 'mana'); } }
      if (scudo) { const tolto = Math.min(d, scudo.valore ?? 0); d -= tolto; scudo.valore = (scudo.valore ?? 0) - tolto; if (scudo.valore <= 0) spegni(a, scudo); }
      if (d <= 0) { a.ultimoScontro = da.ultimoScontro = m.ora; dillo(0, false, 'mancato'); return 0; }
    }
    const intero = d; d = Math.min(d, Math.ceil(a.vita));
    ferisci(a, d); da.ultimoScontro = a.ultimoScontro = m.ora;
    if (c.spinta) spingi(da, a, c.spinta);
    dillo(d, critico, c.tipo, intero);
    if (!dot && a.azioneFinoA <= m.ora && (a.azione === 'fermo' || a.tipo === 'mostro') && a.vita > 0) { a.azione = 'colpito'; a.azioneFinoA = m.ora + 0.25; }
    m.annuncia('danno', { da, a, danno: d });
    if (bd && !dot) {
      const fame = da.effetti.find((f) => f.dati?.fame && da.vita < da.vitaMax * f.dati.fame), furto = Math.min(FURTO_MASSIMO, bd.furtoVita + (fame?.stat?.furtoVita ?? 0)); if (furto > 0) curaZitta(da, d * furto);
      // il mana è una riserva più piccola della vita: si ruba la stessa quota
      const diMana = somma(da, 'furtoMana'); if (diMana > 0) daiMana(da, d * diMana * da.g!.stato.manaMax / da.vitaMax);
    }
    if (a.vita <= 0) { if (!duelli.cade(a, da)) muori(a, da); }
    else if (ba && ba.riflesso > 0 && !dot && distanza(da, a) <= RIFLESSO_ENTRO) infliggi(a, da, { coeff: 0, tipo: 'dot', mossa: 'riflesso', fisso: d * ba.riflesso });
    return d;
  }
  function daiMana(e: Entita, mana: number) { const st = e.g!.stato, nuovo = Math.min(st.manaMax, st.mana + mana); if (nuovo !== st.mana) { st.mana = nuovo; m.sporca(e, 'mana'); } }
  function curaZitta(e: Entita, quanta: number): number {
    quanta *= Math.max(0, 1 + somma(e, 'cureRicevute')); const prima = e.vita; e.vita = Math.min(e.vitaMax, e.vita + quanta);
    if (e.g) { e.g.stato.vita = Math.ceil(e.vita); if (e.vita !== prima) m.sporca(e, 'vita'); }
    return e.vita - prima;
  }
  function cura(da: Entita, a: Entita, quanta: number): number {
    if (a.morto || quanta <= 0) return 0;
    quanta *= (1 + somma(da, 'cure')) * (da === a ? 1 : 1 + somma(a, 'cure'));
    const vera = Math.round(curaZitta(a, quanta)); if (vera <= 0) return 0;
    m.manda({ t: 'colpo', da: da.id, a: a.id, danno: vera, critico: false, tipo: 'cura', vita: Math.ceil(a.vita) }, { vicino: a });
    m.annuncia('cura', { da, a, quanta: vera });
    return vera;
  }
  /** metri > 0 allontana, < 0 attira (senza mai scavalcare chi tira) */
  function spingi(da: Entita, a: Entita, metri: number) {
    if (a.tipo === 'pietra' || immune(a)) return;
    const d = distanza(da, a), dir = d < 0.01 ? da.dir : versoDa(da, a), q = metri < 0 ? -Math.min(-metri, Math.max(0, d - da.raggio - a.raggio)) : metri;
    terreno.muovi(a, Math.sin(dir) * q, Math.cos(dir) * q, a.raggio);
  }

  // ---------------------------------------------------------------- effetti
  function spegni(su: Entita, f: Effetto) {
    const i = su.effetti.indexOf(f); if (i < 0) return;
    su.effetti.splice(i, 1);
    if (!ha(su, f.id)) m.manda({ t: 'effetto', su: su.id, id: f.id, durata: 0, attivo: false }, { vicino: su });
    if (f.stat && su.g) m.s.giocatore.ricalcola?.(su);
  }
  function effetto(su: Entita, ef: { id: string; durata: number; valore?: number; stat?: Record<string, number>; da?: Entita; dati?: Record<string, number>; grado?: 'C' | 'B' | 'A' | 'S' }): boolean {
    if (su.morto || ef.durata <= 0) return false;
    let { id, durata } = ef;
    if (CONTROLLI.has(id)) {
      if (para(su, 'controlloOgni')) return false;
      if (su.tipo === 'pietra') return false;
      const pvp = !!(su.g && ef.da?.g), r = ricordo(su);
      const tipo = su.m && MOSTRI.get(su.m.dato)?.tipo;
      if (id === 'caduta' && (pvp || tipo === 'elite')) { id = 'barcollamento'; durata = Math.min(durata, LIMITE_PVP.barcollamento); }
      if ((id === 'caduta' || id === 'barcollamento') && su.effetti.some((f) => { const g = ABILITA.get(f.id)?.extra.saldoDalGrado; return g && (f.dati?.grado ?? 0) >= ' CBAS'.indexOf(g); })) return false;
      durata = Math.min(durata, (pvp ? LIMITE_PVP : LIMITE_MOSTRI)[id] ?? Infinity);
      if (immune(su)) {
        if (ha(su, 'scoperto')) return false;
        r.equilibrio -= durata;
        if (r.equilibrio <= 0) { r.equilibrio = EQUILIBRIO; effetto(su, { id: 'scoperto', durata: SCOPERTO.durata, stat: { dannoSubito: SCOPERTO.danno }, da: ef.da }); }
        return false;
      }
      if (su.g) { const b = lavoro(su).b; durata *= 1 - b.resistenzaControlli; if (id === 'rallentamento') durata *= 1 - b.menoRallentamenti; }
      const q = (r.resiste[id] ??= { n: 0, ultimo: -99 });
      if (m.ora - q.ultimo > PVP.finestraResistenza) q.n = 0;
      if (q.n > 0 && m.ora - q.ultimo < STESSO_CONTROLLO) durata *= PVP.resistenzaRipetuta[Math.min(3, q.n - 1)];
      else { durata *= PVP.resistenzaRipetuta[Math.min(3, q.n)]; if (durata <= 0) return false; q.n++; q.ultimo = m.ora; }
      if (durata <= 0) return false;
      if (su.g && (FERMANO.has(id) || id === 'blocco')) {                // mai fermo più di 1,2 s di fila
        if (m.ora > r.fermoFino + STESSO_CONTROLLO) r.fermoDa = m.ora;
        durata = Math.min(durata, r.fermoDa + PVP.durataMassimaControllo - m.ora); if (durata <= EPS) return false;
        r.fermoFino = Math.max(r.fermoFino, m.ora + durata);
      }
      if (FERMANO.has(id)) {
        if (su.g) { const l = lavoro(su); if (l.mossa?.tipo !== 'schiva') { l.gettone++; l.mossa = null; l.spinta = null; } }
        su.azione = id === 'caduta' ? 'a_terra' : 'stordito'; su.azioneFinoA = Math.max(su.azioneFinoA, m.ora + durata);
      }
    }
    // stesso effetto dello stesso autore (o controllo di chiunque): si rinnova, non si somma e non si accorcia
    const gia = su.effetti.find((f) => f.id === id && (CONTROLLI.has(id) || f.da === ef.da?.id)), finoA = m.ora + durata;
    if (gia) {
      gia.finoA = Math.max(gia.finoA, finoA); gia.da = ef.da?.id;
      if (ef.valore !== undefined) gia.valore = Math.max(gia.valore ?? 0, ef.valore);
      gia.stat = ef.stat; gia.dati = ef.dati;
    } else su.effetti.push({ id, finoA, da: ef.da?.id, valore: ef.valore, stat: ef.stat, dati: ef.dati, ...(id === 'veleno' || id === 'bruciatura' ? { prossimoTick: m.ora + TICK } : {}) });
    m.manda({ t: 'effetto', su: su.id, id, durata, attivo: true, ...(ef.grado && { grado: ef.grado }) }, { vicino: su });
    if (ef.stat && su.g) m.s.giocatore.ricalcola?.(su);
    return true;
  }
  function passoEffetti(e: Entita) {
    for (const f of [...e.effetti]) {
      if (f.prossimoTick !== undefined && m.ora + EPS >= f.prossimoTick) {
        f.prossimoTick += TICK;
        const da = f.da === undefined ? undefined : m.entita.get(f.da);
        if (da && f.valore) infliggi(da, e, { coeff: 0, tipo: 'dot', mossa: f.id, fisso: f.valore * TICK });
        if (da?.g && !da.morto && f.dati?.mana) daiMana(da, da.g.stato.manaMax * f.dati.mana * TICK);
        if (e.morto) return;
      }
      if (m.ora + EPS >= f.finoA) spegni(e, f);
    }
  }

  function velocita(e: Entita): number {
    if (e.morto || e.tipo === 'pietra') return 0;
    let lento = 0;
    for (const f of e.effetti) { if (FERMANO.has(f.id) || f.id === 'blocco') return 0; if (f.id === 'rallentamento') lento = Math.max(lento, f.valore ?? 0); }
    return e.velocita * (1 - lento) * (e.g ? mosse.fattorePasso(e) : Math.max(0, 1 + somma(e, 'corsa')));
  }

  // ---------------------------------------------------------------- segnali a terra
  const portataDi = (f: FormaPericolo) => (f.tipo === 'linea' ? Math.hypot(f.lunghezza, f.larghezza) : f.raggio);
  function premiaSchivate(da: Entita, forma: FormaPericolo, x: number, z: number, dir: number) {
    for (const g of m.vicine(x, z, portataDi(forma) + 6, 'giocatore')) {
      const s = g.g && lavoro(g).schivata;
      if (!s || s.premiata || m.ora - s.ora > R.schivata.durata + PREMIO_SCHIVATA.margine || !nemici(da, g)) continue;
      if (!toccaForma(forma, x, z, dir, g) && !toccaForma(forma, x, z, dir, { x: s.x, z: s.z, raggio: g.raggio })) continue;
      s.premiata = true;
      effetto(g, { id: 'schivata_perfetta', durata: PREMIO_SCHIVATA.durata, stat: { critico: PREMIO_SCHIVATA.critico }, da: g });
      if (da.tipo !== 'pietra') effetto(da, { id: 'tempo_rubato', durata: PREMIO_SCHIVATA.sec, stat: { corsa: -PREMIO_SCHIVATA.rallenta }, da: g });
    }
  }
  function pericolo(da: Entita, forma: FormaPericolo, x: number, z: number, dir: number, durata: number, colpo: Colpo | ((presi: Entita[]) => void)) {
    m.manda({ t: 'pericolo', id: m.nuovoId(), chi: da.id, forma, x, z, dir, durata }, { vicino: { x, z } });
    m.dopo(durata, () => {
      if (da.morto || !m.entita.has(da.id) || !puoAgire(da)) return;           // chi viene abbattuto o stordito non finisce il colpo
      premiaSchivate(da, forma, x, z, dir);
      const presi = m.vicine(x, z, portataDi(forma) + 3).filter((e) => nemici(da, e) && toccaForma(forma, x, z, dir, e));
      if (typeof colpo === 'function') colpo(presi); else for (const e of presi) infliggi(da, e, colpo);
    });
  }
  const puoAgire = (e: Entita) => !e.morto && !e.effetti.some((f) => FERMANO.has(f.id));

  const sistema: SistemaCombattimento = {
    infliggi, cura, effetto, ha, velocita, puoAgire, nemici, pericolo,
    togliEffetto(su, id) { for (const f of su.effetti.filter((x) => x.id === id)) spegni(su, f); },
    sposta: (e, dx, dz) => terreno.muovi(e, dx, dz, e.raggio),
    nellaForma: (forma, x, z, dir, e) => toccaForma(forma, x, z, dir, e),
    inDuello: duelli.inDuello, rientra: duelli.rientra,
    inCombattimento: (e) => m.ora - e.ultimoScontro < SCONTRO || (!!e.g && m.ora - lavoro(e).ultimoPvp < SCONTRO_PVP),
    comando: (e, c) => fama.comando!(e, c) || duelli.comando!(e, c) || mosse.comando(e, c),
    passo(dt) {
      duelli.passo!(dt);
      for (const e of [...m.entita.values()]) if (e.effetti.length) passoEffetti(e);
      for (const g of m.giocatori.values()) mosse.passo(g, dt);
      if (m.passo % 1200 === 0) for (const id of memoria.keys()) if (!m.entita.has(id)) memoria.delete(id);
    },
  };
  const mosse = creaMosse(m, sistema, terreno);
  return sistema;
}
