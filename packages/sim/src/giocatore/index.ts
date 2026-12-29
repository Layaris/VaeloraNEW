// GIOCATORE: nascita e salvataggio, statistiche, esperienza e livelli, caratteristiche, Via e abilità, rigenerazione, pozioni, sconfitta e ritorno.
import type { Classe, Comando, StatoAbilita, StatoGiocatore } from '@vaelora/protocol';
import { armiDi, attaccoConArma, attArma, bonusRicerche, CONTRO_FAMIGLIA, curvaDi, DATI, famiglieAccese, GUERRA, difesaConSet, difSet, gradoFama, manaMassimo, QUOTE_SET, vitaMassima } from '@vaelora/shared';
import type { Entita, Mondo, Salvataggio, SistemaGiocatore } from '../nucleo.ts';
import { distanza } from '../combattimento/geometria.ts';
import { ABILITA, abilitaDi } from '../combattimento/interprete.ts';
import { abilitaUsata, haVariante, VARIANTI, variantePronta } from '../combattimento/varianti.ts';
import { separa } from '../oggetti/borsa.ts';
import { type Esito, no, unaVolta, vicinoA } from '../oggetti/privato.ts';
import { type ArmaInUso, type Bonus, BONUS_ZERO, EPS, type Lavoro, lavoro, nuovoLavoro } from '../combattimento/lavoro.ts';
import { creaComodi } from './comodi.ts';

const R = DATI.regole, RC = R.combattimento, RA = R.abilita, RIPOSO = R.esperienza.riposo, TETTI = DATI.incisioni.tettiPersonaggio;
/** le Incisioni 'forte contro una famiglia %:bestie' addosso, per famiglia; niente se le famiglie sono spente */
const controFamiglie = (inc: Record<string, number>): Record<string, number> | null => { if (!famiglieAccese()) return null; let r: Record<string, number> | null = null; for (const k in inc) if (k.startsWith(CONTRO_FAMIGLIA + ':')) (r ??= {})[k.slice(CONTRO_FAMIGLIA.length + 1)] = inc[k]! / 100; return r; };
// Numeri di docs/02 e docs/03 che non stanno (ancora) in dati/.
const CRITICO_BASE = 0.05, CRITICO_PER_DESTREZZA = 0.002;      // docs/02.3 e strumenti/bilanciamento.mjs
const TETTO_POTENZIAMENTI = 0.75;                              // docs/03.4
const DEBOLEZZA = { sec: 20, danno: -0.2 };                    // docs/02.5
const RITORNO = { attesaQui: 5, vitaQui: 0.3, vitaVillaggio: 1, protetto: 3 };
const LANTERNE = [0.25, 0.5, 0.75], CASELLE_BORSA = 180, CASELLE_BARRA = 6;
const OGNI_QUANTO_RIGENERA = 0.25;
const RAGGIO_ECO = 2.5;
/** id che nessuno ha: chi ha dato l'effetto, dopo un rientro, non si conosce più */ const ALTRUI = 0;
const VIA_GRATIS_FINO = 30, OPERAZIONI = 20;
/** "2.000 x livello dal 31": lo stesso prezzo dell'azzeramento (per la Via i documenti dicono solo "un costo in Aurei") */ const COSTO_CAMBIO = Number(DATI.economia.uscite.azzeramentoCaratteristiche.match(/^([\d.]+) x livello/)![1].replaceAll('.', ''));
/** oltre ai potenziamenti, questi effetti restano anche uscendo dal gioco */ const DURATURI = /^(debolezza$|piatto$|tonico_|infuso_)/;
/** "22% della vita tipica del livello in 3 s": i valori delle pozioni si leggono dai dati */
const pozione = (nome: string) => { const p = DATI.oggetti.consumabili.find((c) => c.nome === nome)!, m = p.effetto.match(/^(\d+)% .* in (\d+) s$/)!; return { quota: Number(m[1]) / 100, sec: Number(m[2]), ricarica: p.ricarica! }; };
const POZIONI = { vita: pozione('Pozione Rossa'), mana: pozione('Pozione Blu') };
const classeDi = (c: Classe) => DATI.classi.classi.find((x) => x.id === c)!;
const nomeTipo = (t: string) => t.replaceAll(' ', '_');

/** Aurei per cambiare Via: gratis fino al 30, poi quanto l'azzeramento delle caratteristiche (dati/economia.json) */
export const costoCambioVia = (livello: number): number => (livello > VIA_GRATIS_FINO ? COSTO_CAMBIO * livello : 0);

/** Chi cambia Via, varianti e caratteristiche (docs/07.4). */ const MAESTRO = ['maestro_vie'];

export function creaGiocatore(m: Mondo): SistemaGiocatore {
  /** dove il Maestro delle Vie c'è, si va da lui; sulle mappe che non l'hanno ancora si può ovunque */
  const lontanoDalMaestro = (e: Entita) => m.mappa.png.some((p) => MAESTRO.includes(p.id)) && !vicinoA(m, e, MAESTRO);
  const dillo = (e: Entita, op: string, ok: boolean, motivo?: string) => { m.manda({ t: 'esito', op, ok, ...(motivo && { motivo }) }, { solo: e.id }); return true; };

  function armaDi(st: StatoGiocatore, tipo?: string): ArmaInUso {
    const c = classeDi(st.classe), mie = armiDi(c.id), a = mie.find((x) => nomeTipo(x.tipo) === tipo) ?? mie[0]!;
    const via = c.dottrine.find((d) => d.id === st.via) as { attaccoBase?: { att: number; colpiAlSecondo: number; portata: number } } | undefined, b = via?.attaccoBase;
    return { tipo: nomeTipo(a.tipo), att: b?.att ?? a.att, colpiAlSecondo: b?.colpiAlSecondo ?? a.colpiAlSecondo, portata: b?.portata ?? a.portata, scudo: a.scudo, colpo: b ? undefined : a.colpo, abilita: a.abilita, abilitaDi: a.abilitaDi };
  }

  // ---------------------------------------------------------------- statistiche
  function ricalcola(e: Entita) {
    const st = e.g!.stato, l = lavoro(e), c = classeDi(st.classe), lv = st.livello, o = m.s.oggetti.bonus?.(e), inc = { ...o?.incisioni };
    for (const [k, v] of Object.entries(bonusRicerche(st.ricerche?.fatte ?? 0))) inc[k] = (inc[k] ?? 0) + v;
    const i = (k: string) => { const v = inc[k] ?? 0, t = (TETTI as Record<string, number>)[k]; return (t === undefined ? v : Math.min(v, t)) / 100; };
    // potenziamenti: i propri si sommano, di quelli dei compagni vale il più alto, dei peggioramenti il peggiore
    const miei: Record<string, number> = {}, altrui: Record<string, number> = {}, peggio: Record<string, number> = {};
    for (const f of e.effetti) for (const [k, v] of Object.entries(f.stat ?? {})) {
      if (f.da === undefined || f.da === e.id) miei[k] = (miei[k] ?? 0) + v;
      else if (v < 0) peggio[k] = Math.min(peggio[k] ?? 0, v); else altrui[k] = Math.max(altrui[k] ?? 0, v);
    }
    const p = (k: string) => Math.min(TETTO_POTENZIAMENTI, (miei[k] ?? 0) + (altrui[k] ?? 0)) + (peggio[k] ?? 0);
    l.arma = armaDi(st, o?.arma?.tipo);
    // senza il sistema degli oggetti si combatte con l'arma e il corredo comuni del proprio livello
    const arma = (o ? o.attArma : attArma(lv)) * l.arma.att, set = o ? o.difesa : difSet(lv) * (l.arma.scudo ? 1 : 1 - QUOTE_SET.scudo);
    e.attacco = attaccoConArma({ classe: st.classe, lv, stat: st.caratteristiche, arma, bonus: i('attacco %') }) * (1 + p('attacco'));
    e.difesa = difesaConSet({ lv, stat: st.caratteristiche, set, bonus: i('difesa %') }) * Math.max(0, 1 + p('difesa'));
    e.vitaMax = Math.round(vitaMassima({ lv, stat: st.caratteristiche, moltClasse: c.vita, fissi: inc['vita'] ?? 0, bonus: i('vita %') + p('vita') }));
    e.critico = Math.min(0.95, CRITICO_BASE + ((c as { bonusCritico?: number }).bonusCritico ?? 0) + CRITICO_PER_DESTREZZA * st.caratteristiche.des + i('critico %') + p('critico'));
    // in sella la corsa è quella della cavalcatura: valgono solo i peggioramenti
    const corsa = Math.min(TETTI['corsa %'] / 100, i('corsa %') + p('corsa')); e.velocita = (e.sella ? DATI.cavalcature.cavalcatura.stadi[e.sella - 1]!.velocita : RC.velocitaCorsa) * Math.max(0.2, 1 + (e.sella ? Math.min(0, p('corsa')) : corsa));
    e.livello = lv;
    const b: Bonus = {
      velocitaAttacco: Math.min(TETTI["velocità d'attacco %"] / 100, i("velocità d'attacco %") + p('velocitaAttacco')), furtoVita: Math.min(TETTI['furto vita %'] / 100, i('furto vita %') + p('furtoVita')),
      riflesso: i('riflesso %') + p('riflesso'), vitaAlSecondo: p('vitaAlSecondo'), perforazione: i('perforazione %'), dannoCritico: i('danno critico %'), dannoAbilita: i('danno abilità %'), velocitaAbilita: i('velocità abilità %'),
      schivata: i('schivata %'), blocco: i('blocco %'), menoDaGiocatori: i('danni da giocatori -%'), resistenzaControlli: i('resistenza ai controlli %'), menoRallentamenti: i('durata rallentamenti -%'),
      rigeneraVita: i('rigenerazione vita %'), rigeneraMana: i('rigenerazione mana %') + p('rigeneraMana'), durataPotenziamenti: p('durataPotenziamenti'), pozioni: i('effetto pozioni %'),
      controMostri: i('contro i mostri %'), controGiocatori: i('contro i giocatori %'), menoRicarica: i('ricarica abilità -%'), controFamiglia: controFamiglie(inc),
    };
    l.b = b; e.vita = Math.min(e.vita, e.vitaMax);
    const manaMax = Math.round(manaMassimo({ lv, stat: st.caratteristiche, moltClasse: c.mana, fissi: inc['mana'] ?? 0 }));
    const nuovo = { livello: lv, vita: Math.ceil(e.vita), vitaMax: e.vitaMax, manaMax, mana: Math.min(st.mana, manaMax), attacco: Math.round(e.attacco), difesa: Math.round(e.difesa), critico: Math.round(e.critico * 1000) / 1000, velocita: Math.round(e.velocita * 100) / 100 };
    for (const [k, v] of Object.entries(nuovo) as [keyof typeof nuovo, number][]) if (st[k] !== v) { st[k] = v; m.sporca(e, k); }
    for (const a of st.abilita) { const costo = Math.ceil(ABILITA.get(a.id)!.mana * manaMax); if (a.mana !== costo) { a.mana = costo; m.sporca(e, 'abilita'); } }   // punti di mana, non quota
  }
  const riempi = (e: Entita) => { const st = e.g!.stato; e.vita = e.vitaMax; st.vita = Math.ceil(e.vita); st.mana = st.manaMax; m.sporca(e, 'vita', 'mana'); };

  // ---------------------------------------------------------------- nascita e salvataggio
  function statoNuovo(c: Extract<Comando, { t: 'entra' }>): StatoGiocatore {
    return {
      nome: c.nome.trim().slice(0, 16) || 'Viandante', classe: c.classe, corpo: c.corpo, ...(c.fattezze && { fattezze: { ...c.fattezze } }), regno: c.regno, via: null, livello: 1, esp: 0, espPerSalire: curvaDi(1).expPerSalire,
      vita: 1, vitaMax: 1, mana: 0, manaMax: 0, attacco: 0, difesa: 0, critico: 0, velocita: 0, caratteristiche: { ...classeDi(c.classe).base }, puntiCaratteristica: 0, puntiAbilita: 0, aurei: 0,
      borsa: Array.from({ length: CASELLE_BORSA }, () => null), indossato: {}, pozioni: { vita: 0, mana: 0 }, barra: Array.from({ length: CASELLE_BARRA }, () => null), abilita: [],
      schivate: { cariche: RC.schivata.cariche, massimo: RC.schivata.cariche, prossimaA: 0 }, catena: { uccisioni: 0, bonus: 0, scadeA: 0 },
    };
  }
  function crea(c: Extract<Comando, { t: 'entra' }>, salvato?: Salvataggio): Entita {
    const st = salvato ? structuredClone(salvato.stato) : statoNuovo(c), x = (salvato ? structuredClone(salvato.extra) : {}) as Partial<Extra>, dove = salvato ?? m.mappa.nascita, l: Lavoro = nuovoLavoro(armaDi(st));
    if (!salvato) st.regno = c.regno; else separa(st.borsa);
    st.schivate = { cariche: st.schivate.massimo, massimo: st.schivate.massimo, prossimaA: 0 };
    // i tempi salvati sono "quanto manca": si rimettono sull'orologio di adesso
    for (const a of st.abilita) { a.prontaA = m.ora + (x.ricariche?.[a.id] ?? 0); const max = abilitaUsata(a).extra.cariche, q = max ? x.cariche?.[a.id] : undefined; if (q && q.usate > 0) { l.cariche[a.id] = { usate: q.usate, prossima: m.ora + q.manca }; a.cariche = Math.max(0, max! - q.usate); } else if (a.cariche !== undefined) a.cariche = max; }
    st.catena.scadeA = x.catena ? m.ora + x.catena : 0;
    l.lanterne = x.lanterne ?? 0; l.libri = x.libri ?? {}; l.operazioni = x.operazioni ?? []; if (x.eco) l.eco = { x: x.eco.x, z: x.eco.z, persa: x.eco.persa, finoA: m.ora + x.eco.manca, ...(x.eco.adesso && { adesso: true }) };
    if (x.pozioni) { l.pozione.vita.prontaA = m.ora + x.pozioni.vita; l.pozione.mana.prontaA = m.ora + x.pozioni.mana; }
    const e = m.aggiungi({
      tipo: 'giocatore', modello: st.classe, nome: st.nome, livello: st.livello, x: dove.x, z: dove.z, dir: salvato ? (x.dir ?? 0) : m.mappa.nascita.dir, regno: st.regno, corpo: st.corpo, fattezze: st.fattezze, vita: Math.max(1, st.vita), fama: gradoFama(st.fama ?? 0), libera: st.modo === 'libera',
      g: { stato: st, sporco: new Set(), n: 0, bersaglio: null, invulnerabileFinoA: 0, combattimento: l, oggetti: (x.oggetti as Record<string, any>) ?? {}, gruppo: {} },
    });
    for (const f of x.effetti ?? []) e.effetti.push({ id: f.id, finoA: m.ora + f.manca, da: f.altrui ? ALTRUI : e.id, valore: f.valore, stat: f.stat, dati: f.dati && { ...f.dati, ...(f.dati.pronto && { pronto: m.ora + f.dati.pronto }) }, prossimoTick: undefined });
    // riposo: +5% di livello ogni 8 ore passate fuori dal gioco, fino al 30%, se si è usciti in un villaggio (docs/02.6)
    if (x.riposaDa !== undefined) { const ore = Math.max(0, m.adesso() - x.riposaDa) / 3600; st.riposo = Math.max(st.riposo ?? 0, Math.min(RIPOSO.massimo, (st.riposo ?? 0) + (ore / 8) * RIPOSO.ricaricaOgni8Ore)); }
    const morto = salvato && st.vita <= 0;
    imparaBase(e); if (!salvato) m.s.oggetti.corredo?.(e);
    ricalcola(e);
    if (!salvato) riempi(e);
    if (morto) { e.vita = 0; st.vita = 0; e.morto = true; e.azione = 'morto'; l.cadutoA = m.ora; }
    return e;
  }
  interface Extra { oggetti: unknown; dir: number; lanterne: number; libri: Record<string, number>; operazioni?: [string, string][]; /** ora vera dell'uscita, se è stata in un villaggio */ riposaDa?: number; ricariche: Record<string, number>; /** varianti con più cariche: quante sono via e fra quanto torna la prossima */ cariche?: Record<string, { usate: number; manca: number }>; pozioni: { vita: number; mana: number }; catena: number; eco: { x: number; z: number; persa: number; manca: number; adesso?: true } | null; effetti: { id: string; manca: number; valore?: number; stat?: Record<string, number>; dati?: Record<string, number>; /** dato da un compagno: non si somma a un altro uguale (docs/03.4) */ altrui?: true }[] }
  function salva(e: Entita): Salvataggio {
    const st = structuredClone(e.g!.stato), l = lavoro(e), manca = (t: number) => Math.max(0, t - m.ora);
    const extra: Extra = {
      oggetti: structuredClone(e.g!.oggetti), dir: e.dir, lanterne: l.lanterne, libri: { ...l.libri }, ...(m.mappa.sicure.some((z) => distanza(e, z) <= z.raggio) && { riposaDa: m.adesso() }), operazioni: l.operazioni.map((x) => [...x] as [string, string]), ricariche: Object.fromEntries(st.abilita.filter((a) => a.prontaA > m.ora).map((a) => [a.id, manca(a.prontaA)])),
      ...(Object.keys(l.cariche).length && { cariche: Object.fromEntries(Object.entries(l.cariche).map(([id, q]) => [id, { usate: q.usate, manca: manca(q.prossima) }])) }),
      pozioni: { vita: manca(l.pozione.vita.prontaA), mana: manca(l.pozione.mana.prontaA) }, catena: manca(st.catena.scadeA), eco: l.eco && l.eco.finoA > m.ora ? { x: l.eco.x, z: l.eco.z, persa: l.eco.persa, manca: manca(l.eco.finoA), ...(l.eco.adesso && { adesso: true as const }) } : null,
      effetti: e.effetti.filter((f) => ABILITA.has(f.id) || DURATURI.test(f.id)).map((f) => ({ id: f.id, manca: manca(f.finoA), valore: f.valore, stat: f.stat, dati: f.dati && { ...f.dati, ...(f.dati.pronto !== undefined && { pronto: manca(f.dati.pronto) }) }, ...(f.da !== undefined && f.da !== e.id && { altrui: true as const }) })),
    };
    return { versione: 1, stato: st, x: e.x, z: e.z, extra: extra as unknown as Record<string, unknown> };
  }

  // ---------------------------------------------------------------- esperienza e livelli
  function accendiLanterne(e: Entita, fino: number) {
    const st = e.g!.stato, l = lavoro(e); if (fino <= l.lanterne) return;
    st.puntiCaratteristica += fino - l.lanterne; l.lanterne = fino; m.sporca(e, 'puntiCaratteristica');
  }
  function esperienza(e: Entita, quanta: number, dettaglio?: { base: number; bonusGruppo: number; affiatamento: number; catena: number }) {
    const st = e.g!.stato, l = lavoro(e); quanta = Math.round(quanta); if (!(quanta > 0) || st.livello >= R.livelloMassimo) return;
    // il riposo vale solo per l'esperienza dei mostri (quella col dettaglio) e si consuma di quanto regala
    const riposo = dettaglio && st.riposo ? Math.min(Math.round(quanta * RIPOSO.bonus), Math.ceil(st.riposo * st.espPerSalire)) : 0;
    if (riposo > 0) { quanta += riposo; st.riposo = Math.max(0, st.riposo! - riposo / st.espPerSalire); m.sporca(e, 'riposo'); }
    m.manda({ t: 'esperienza', quanta, ...(riposo > 0 && { riposo }), base: dettaglio?.base ?? quanta, bonusGruppo: dettaglio?.bonusGruppo ?? 0, affiatamento: dettaglio?.affiatamento ?? 0, catena: dettaglio?.catena ?? 0 }, { solo: e.id });
    st.esp += quanta; m.sporca(e, 'esp'); m.annuncia('esperienza', { chi: e, quanta });
    while (st.livello < R.livelloMassimo && st.esp >= st.espPerSalire) {
      accendiLanterne(e, LANTERNE.length); l.lanterne = 0;
      st.esp -= st.espPerSalire; st.livello++; st.espPerSalire = curvaDi(st.livello).expPerSalire;
      if (st.livello === RA.livelloDottrina) st.puntiAbilita += RA.puntiAlLivello5; else if (st.livello > RA.livelloDottrina) st.puntiAbilita += RA.puntiPerLivello;
      m.sporca(e, 'livello', 'espPerSalire', 'puntiAbilita');
      imparaBase(e); ricalcola(e); if (!e.morto) riempi(e);
      m.manda({ t: 'livello', chi: e.id, livello: st.livello }, { vicino: e }); m.annuncia('livello', { chi: e });
    }
    if (st.livello >= R.livelloMassimo) { st.esp = 0; return; }
    accendiLanterne(e, LANTERNE.filter((q) => st.esp >= q * st.espPerSalire).length);
  }

  // ---------------------------------------------------------------- Via, abilità, caratteristiche
  const voce = (id: string, livello: number): StatoAbilita => { const a = ABILITA.get(id)!; return { id, livello, grado: null, prontaA: 0, ricarica: a.ricarica, mana: a.mana }; };
  function inBarra(st: StatoGiocatore, id: string) { if (!st.barra.includes(id)) { const i = st.barra.indexOf(null); if (i >= 0) st.barra[i] = id; } }
  /** L'abilità di base arriva da sola e cresce col personaggio fino al 10, senza spendere punti. */
  function imparaBase(e: Entita) {
    const st = e.g!.stato, a = abilitaDi(st.classe, null)[0]; if (st.livello < a.livelloMinimo) return;
    const lv = Math.min(RA.livelloMassimoConPunti, st.livello - a.livelloMinimo + 1), v = st.abilita.find((x) => x.id === a.id);
    if (v) { if (v.livello !== lv) { v.livello = lv; m.sporca(e, 'abilita'); } } else { st.abilita.unshift(voce(a.id, lv)); inBarra(st, a.id); m.sporca(e, 'abilita', 'barra'); }
    promuovi(e);
  }
  function promuovi(e: Entita) {
    const st = e.g!.stato;
    for (const v of st.abilita) if (ABILITA.get(v.id)?.via && !v.grado && v.livello >= RA.livelloMassimoConPunti && st.livello >= RA.gradi.C.livelloMinimo) { v.grado = 'C'; m.sporca(e, 'abilita'); }
  }
  /** Chi paga manda una chiave: ripetuta, ridà la stessa risposta e non paga due volte. */
  function scegliVia(e: Entita, id: string, op?: string): boolean {
    const l = lavoro(e), chiave = typeof op === 'string' && op.length > 0 && op.length <= 64 ? op : null, fatta = chiave && l.operazioni.find((x) => x[0] === chiave);
    if (fatta) return dillo(e, chiave, !fatta[1], fatta[1] || undefined);
    const motivo = cambiaVia(e, id, chiave !== null); if (chiave) { l.operazioni.push([chiave, motivo]); if (l.operazioni.length > OPERAZIONI) l.operazioni.shift(); }
    return dillo(e, chiave ?? 'via', !motivo, motivo || undefined);
  }
  /** '' = fatto, altrimenti il motivo del no */
  function cambiaVia(e: Entita, id: string, conChiave: boolean): string {
    const st = e.g!.stato, l = lavoro(e), vie = classeDi(st.classe).dottrine.map((d) => d.id);
    if (!vie.includes(id)) return 'non_tua'; if (st.livello < RA.livelloDottrina) return 'livello';
    if (st.via === id) return 'gia_scelta'; if (lontanoDalMaestro(e)) return 'lontano'; if (m.s.combattimento.inCombattimento(e)) return 'in_combattimento';
    // dopo il 30 si paga; la missione breve di docs/03.2 è ancora da scrivere
    const costo = st.via ? costoCambioVia(st.livello) : 0;
    if (costo) { if (!conChiave) return 'op_mancante'; if (st.aurei < costo) return 'aurei'; st.aurei -= costo; m.sporca(e, 'aurei'); }
    const prima = st.abilita.filter((a) => ABILITA.get(a.id)?.via), nuove = abilitaDi(st.classe, id).filter((a) => a.via);
    // livelli, gradi e libri passano all'abilità corrispondente dell'altra Via: la prima con la prima, la seconda con la seconda
    const messe = nuove.map((a, i): StatoAbilita => (prima[i] ? { ...prima[i], variante: undefined, cariche: undefined, id: a.id, ricarica: a.ricarica, mana: a.mana } : voce(a.id, 0)));
    const sposta = (r: Record<string, unknown> | undefined, da: string, a: string) => { if (r && r[da] !== undefined) { r[a] = r[da]; delete r[da]; } };
    nuove.forEach((a, i) => { const p = prima[i]; if (!p) return; sposta(l.libri, p.id, a.id); sposta(e.g!.oggetti.letture, p.id, a.id); sposta(e.g!.oggetti.ricordi, p.id, a.id); st.barra = st.barra.map((x) => (x === p.id ? a.id : x)); });
    for (const p of prima) m.s.combattimento.togliEffetto(e, p.id);
    st.via = id; st.abilita = [...st.abilita.filter((a) => !ABILITA.get(a.id)?.via), ...messe]; m.sporca(e, 'via', 'abilita', 'barra'); m.s.missioni?.fatto(e, 'via', id); ricalcola(e);
    return '';
  }
  /** Dal grado B, gratis (docs/03.5). Ripetere la stessa scelta non cambia niente: la chiave serve solo a riconoscere la risposta. */
  function variante(e: Entita, op: string, id: string, quale: number): boolean {
    const v = e.g!.stato.abilita.find((a) => a.id === id), no = (motivo: string) => dillo(e, typeof op === 'string' && op.length <= 64 ? op : 'variante', false, motivo);
    if (e.morto) return no('morto'); if (!v || !VARIANTI.has(id)) return no('non_tua'); if (quale !== 0 && quale !== 1) return no('non_valida'); if (!haVariante(v)) return no('grado'); if (lontanoDalMaestro(e)) return no('lontano');
    if (!variantePronta(id, quale)) return no('non_ancora'); if (m.s.combattimento.inCombattimento(e)) return no('in_combattimento');
    if (v.variante === quale) return dillo(e, op, true);
    const via = lavoro(e).cariche[id]; if (via) { v.prontaA = Math.max(v.prontaA, via.prossima); delete lavoro(e).cariche[id]; }   // cambiare non fa saltare la ricarica
    v.variante = quale; const a = abilitaUsata(v); v.ricarica = a.ricarica; v.cariche = a.extra.cariche; m.sporca(e, 'abilita'); return dillo(e, op, true);
  }
  function impara(e: Entita, id: string): boolean {
    const st = e.g!.stato, v = st.abilita.find((a) => a.id === id), a = ABILITA.get(id);
    if (!v || !a?.via) return dillo(e, 'impara', false, 'non_tua'); if (st.puntiAbilita < 1) return dillo(e, 'impara', false, 'senza_punti'); if (v.livello >= RA.livelloMassimoConPunti) return dillo(e, 'impara', false, 'massimo');
    st.puntiAbilita--; v.livello++; if (v.livello === 1) inBarra(st, id); promuovi(e); m.sporca(e, 'abilita', 'puntiAbilita', 'barra');
    return dillo(e, 'impara', true);
  }
  /** Sposta un'abilità in una casella della barra; se era già altrove le due si scambiano. */
  function sistemaBarra(e: Entita, casella: number, id: string | null): boolean {
    const st = e.g!.stato; if (!Number.isInteger(casella) || casella < 0 || casella >= CASELLE_BARRA || (id !== null && !st.abilita.some((a) => a.id === id && a.livello > 0))) return dillo(e, 'barra', false, 'non_valida');
    const da = id === null ? -1 : st.barra.indexOf(id); if (da >= 0) st.barra[da] = st.barra[casella]; st.barra[casella] = id; m.sporca(e, 'barra'); return true;
  }
  function caratteristica(e: Entita, quale: 'vit' | 'int' | 'for' | 'des'): boolean {
    const st = e.g!.stato; if (!(quale in st.caratteristiche) || !Object.hasOwn(st.caratteristiche, quale)) return dillo(e, 'caratteristica', false, 'sconosciuta');
    if (st.puntiCaratteristica < 1) return dillo(e, 'caratteristica', false, 'senza_punti'); if (st.caratteristiche[quale] >= R.caratteristiche.massimoPerCaratteristica) return dillo(e, 'caratteristica', false, 'massimo');
    st.puntiCaratteristica--; st.caratteristiche[quale]++; m.sporca(e, 'puntiCaratteristica', 'caratteristiche'); ricalcola(e);
    return dillo(e, 'caratteristica', true);
  }

  // ---------------------------------------------------------------- pozioni
  function bevi(e: Entita, tipo: 'vita' | 'mana'): boolean {
    if (tipo !== 'vita' && tipo !== 'mana') return true;      // 'constructor' e simili passerebbero da POZIONI[tipo]
    const st = e.g!.stato, l = lavoro(e), P = POZIONI[tipo], s = l.pozione[tipo]; if (e.morto) return true;
    if (m.s.combattimento.inDuello(e)) return dillo(e, 'pozione', false, 'duello.niente_pozioni');                 // docs/06.10
    if (st.pozioni[tipo] < 1) return dillo(e, 'pozione', false, 'finite'); if (s.prontaA > m.ora + EPS) return dillo(e, 'pozione', false, 'in_ricarica');
    const c = classeDi(st.classe), tipica = tipo === 'vita' ? curvaDi(st.livello).giocatoreTipico.vita : manaMassimo({ lv: st.livello, stat: c.base, moltClasse: c.mana });
    st.pozioni[tipo]--; s.prontaA = m.ora + P.ricarica; s.finoA = m.ora + P.sec; s.alSecondo = (tipica * P.quota * (1 + l.b.pozioni)) / P.sec; m.sporca(e, 'pozioni');
    return dillo(e, 'pozione', true);
  }

  const comodi = creaComodi(m, bevi, (e, tipo) => e.g!.stato.pozioni[tipo] > 0 && lavoro(e).pozione[tipo].prontaA <= m.ora + EPS);

  // ---------------------------------------------------------------- sconfitta e ritorno
  m.quando('morte', ({ chi, da }) => {
    if (!chi.g) return;
    const st = chi.g.stato, l = lavoro(chi), M = R.esperienza.morteDaMostri; l.cadutoA = m.ora; l.pozione.vita.finoA = l.pozione.mana.finoA = 0;
    if (da?.g || (chi.squadra !== undefined && !GUERRA.proposte.perdeEsperienza) || st.livello < M.dalLivello || st.livello >= R.livelloMassimo) return;
    const persa = Math.min(st.esp, Math.round(st.espPerSalire * M.perdita)); if (persa <= 0) return;
    if (st.lacrima) { st.lacrima = false; m.sporca(chi, 'lacrima'); return m.manda({ t: 'annuncio', chiave: 'lacrima.usata' }, { solo: chi.id }); }   // docs/06.7: alla prossima morte non perdi esperienza
    st.esp -= persa; m.sporca(chi, 'esp');
    l.eco = { x: chi.x, z: chi.z, persa, finoA: m.ora + M.minutiPerRecuperare * 60, adesso: true };
    m.manda({ t: 'annuncio', chiave: 'eco_lasciata', valori: { persa, x: Math.round(chi.x), z: Math.round(chi.z), minuti: M.minutiPerRecuperare } }, { solo: chi.id });
  });
  function rialzati(e: Entita, dove: 'qui' | 'villaggio'): boolean {
    if (!e.morto) return true;
    if (dove === 'qui' && m.ora - lavoro(e).cadutoA < RITORNO.attesaQui) return dillo(e, 'rialzati', false, 'attendi');
    if (dove !== 'qui') { e.x = m.mappa.nascita.x; e.z = m.mappa.nascita.z; e.dir = m.mappa.nascita.dir; }
    inPiedi(e, dove === 'qui' ? RITORNO.vitaQui : RITORNO.vitaVillaggio); return true;
  }
  function inPiedi(e: Entita, quota: number) {
    if (!e.morto) return; const l = lavoro(e); if (l.eco) delete l.eco.adesso;
    e.morto = false; e.azione = 'fermo'; e.azioneFinoA = 0; e.ultimoScontro = -999; l.ultimoPvp = -999;
    e.vita = e.vitaMax * quota; e.g!.stato.vita = Math.ceil(e.vita); m.sporca(e, 'vita');
    e.g!.invulnerabileFinoA = m.ora + RITORNO.protetto; m.s.combattimento.effetto(e, { id: 'debolezza', durata: DEBOLEZZA.sec, stat: { dannoInflitto: DEBOLEZZA.danno }, da: e });
    m.manda({ t: 'rialzato', chi: e.id, x: e.x, z: e.z }, { vicino: e }); m.manda({ t: 'correggi', n: e.g!.n, x: e.x, z: e.z }, { solo: e.id });
  }

  // ---------------------------------------------------------------- vita che torna
  function rigenera(e: Entita, dt: number) {
    const st = e.g!.stato, l = lavoro(e), q = m.s.combattimento.inCombattimento(e) ? RC.rigenerazioneInCombattimento : RC.rigenerazioneFuoriCombattimento;
    const sorso = (s: Lavoro['pozione']['vita']) => s.alSecondo * Math.max(0, Math.min(dt, s.finoA - (m.ora - dt)));
    const vita = Math.min(e.vitaMax, e.vita + e.vitaMax * dt * (q.vita * (1 + l.b.rigeneraVita) + l.b.vitaAlSecondo) + sorso(l.pozione.vita));
    const mana = Math.min(st.manaMax, st.mana + st.manaMax * dt * q.mana * (1 + l.b.rigeneraMana) + sorso(l.pozione.mana));
    if (vita !== e.vita) { e.vita = vita; const v = Math.ceil(vita); if (v !== st.vita) { st.vita = v; m.sporca(e, 'vita'); } }
    if (mana !== st.mana) { st.mana = mana; m.sporca(e, 'mana'); }
    if (l.eco) {
      if (m.ora > l.eco.finoA) l.eco = null;
      else if (distanza(e, l.eco) <= RAGGIO_ECO) { const torna = Math.round(l.eco.persa * R.esperienza.morteDaMostri.recupero); l.eco = null; esperienza(e, torna); m.manda({ t: 'annuncio', chiave: 'eco_ritrovata', valori: { torna } }, { solo: e.id }); }
    }
  }

  /** Tornano i punti messi nelle abilità della Via, allo stesso prezzo. Chi ha già letto libri per un'abilità non li perde: quella resta com'è. */
  function azzeraAbilita(e: Entita): Esito {
    const st = e.g!.stato, l = lavoro(e), costo = costoCambioVia(st.livello), sue = st.abilita.filter((v) => ABILITA.get(v.id)?.via && v.livello > 0 && (!v.grado || (v.grado === 'C' && !l.libri[v.id] && !e.g!.oggetti.letture?.[v.id]))), punti = sue.reduce((n, v) => n + v.livello, 0);
    if (lontanoDalMaestro(e)) return no('lontano'); if (m.s.combattimento.inCombattimento(e)) return no('in_combattimento'); if (!punti) return no('niente_da_azzerare'); if (st.aurei < costo) return no('aurei');
    st.aurei -= costo; for (const v of sue) { v.livello = 0; v.grado = null; st.barra = st.barra.map((x) => (x === v.id ? null : x)); m.s.combattimento.togliEffetto(e, v.id); }
    st.puntiAbilita += punti; m.sporca(e, 'aurei', 'abilita', 'puntiAbilita', 'barra'); ricalcola(e); return { ok: true, dati: { punti, costo } };
  }
  /** Tutti i punti tornano da dare; costa come scritto in dati/economia.json (docs/02.3) */
  function azzera(e: Entita): Esito {
    const st = e.g!.stato, base: Record<string, number> = classeDi(st.classe).base, chiavi = ['vit', 'int', 'for', 'des'] as const, dati = chiavi.reduce((n, k) => n + st.caratteristiche[k] - base[k]!, 0), costo = costoCambioVia(st.livello);
    if (lontanoDalMaestro(e)) return no('lontano'); if (m.s.combattimento.inCombattimento(e)) return no('in_combattimento'); if (dati <= 0) return no('niente_da_azzerare'); if (st.aurei < costo) return no('aurei');
    st.aurei -= costo; for (const k of chiavi) st.caratteristiche[k] = base[k]!; st.puntiCaratteristica += dati; m.sporca(e, 'aurei', 'caratteristiche', 'puntiCaratteristica'); ricalcola(e);
    return { ok: true, dati: { punti: dati, costo } };
  }

  return {
    crea, ricalcola, esperienza, salva, imparaBase, inPiedi: (e) => inPiedi(e, RITORNO.vitaQui),
    aurei(e, quanti) { const st = e.g!.stato; quanti = Math.round(quanti); if (!Number.isFinite(quanti) || st.aurei + quanti < 0) return false; st.aurei += quanti; m.sporca(e, 'aurei'); return true; },
    comando(e, c) {
      switch (c.t) {
        case 'caratteristica': return caratteristica(e, c.quale);
        case 'azzera': unaVolta(m, e, c.op, () => azzera(e)); return true;
        case 'azzera_abilita': unaVolta(m, e, c.op, () => azzeraAbilita(e)); return true;
        case 'impara': return impara(e, c.abilita);
        case 'via': return scegliVia(e, c.id, 'op' in c ? c.op : undefined);
        case 'variante': return variante(e, c.op, c.abilita, c.quale);
        case 'barra': return sistemaBarra(e, c.casella, c.id);
        case 'pozione': return bevi(e, c.tipo);
        case 'veloce': return comodi.veloce(e, c.casella, c.id) || dillo(e, 'veloce', false, 'non_valida');
        case 'autopozioni': return comodi.soglie(e, c.vita, c.mana) || dillo(e, 'autopozioni', false, 'non_valida');
        case 'rialzati': return rialzati(e, c.dove);
        default: return false;
      }
    },
    passo(dt) {
      for (const e of m.giocatori.values()) { if (e.morto) continue; const l = lavoro(e); l.rigenera += dt; if (l.rigenera + EPS >= OGNI_QUANTO_RIGENERA) { rigenera(e, l.rigenera); l.rigenera = 0; comodi.passo(e); } }
    },
  };
}
export { BONUS_ZERO };
