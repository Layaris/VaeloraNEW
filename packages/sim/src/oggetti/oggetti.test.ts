import { beforeEach, describe, expect, it } from 'vitest';
import type { Classe, Comando, Evento, MappaSim, Oggetto, StatoGiocatore } from '@vaelora/protocol';
import { CASELLE, CASELLE_MAGAZZINO, caselleCoperte, CATALOGO, creaCaso, DATI, incisioniDi, listino, livelloCuore, MOSTRI, nellaSacca, PEZZI, PILE_SACCA, preventivo, prezzoVendita, voceCatalogo } from '@vaelora/shared';
import type { Entita, Mondo } from '../nucleo.ts';
import { creaOggetti } from './index.ts';
import { borsaVuota, origine } from './borsa.ts';
import { scaglioneDi, tiraIncisioni } from './bottino.ts';

const MAPPA: MappaSim = { id: 'prova', lato: 512, altezza: () => 0, ostacoli: [], sicure: [], branchi: [], pietre: [], nascita: { x: 0, z: 0, dir: 0 },
  png: ['fabbro', 'mercante_generale', 'mercante_stoffe', 'maestro_armi', 'custode'].map((id, i) => ({ id, x: i, z: 0, dir: 0 })) };

let m: Mondo, inviati: Evento[], ricalcoli: number;
/** mondo piccolo, senza gli altri sistemi: qui si provano solo gli oggetti (l'insieme è in insieme.test.ts) */
function mondo(seme = 7) {
  inviati = []; ricalcoli = 0; let id = 0; const entita = new Map<number, Entita>(), giocatori = new Map<number, Entita>();
  m = {
    adesso: () => m.ora, ora: 0, passo: 0, seme, mappa: MAPPA, caso: creaCaso(seme), entita, giocatori, nuovoId: () => ++id,
    aggiungi(p: Partial<Entita>) { const e = { dir: 0, morto: false, effetti: [], azione: 'fermo', ...p, id: ++id } as Entita; entita.set(e.id, e); if (e.tipo === 'giocatore') giocatori.set(e.id, e); return e; },
    togli(k: number) { entita.delete(k); giocatori.delete(k); },
    vicine: (x: number, z: number, r: number, tipo?: string) => [...entita.values()].filter((e) => (!tipo || e.tipo === tipo) && Math.hypot(e.x - x, e.z - z) <= r),
    manda: (e: Evento) => { inviati.push(e); }, sporca(e: Entita, ...campi: (keyof StatoGiocatore)[]) { for (const c of campi) e.g!.sporco.add(c); }, quando() {}, annuncia() {}, dopo() {}, s: {},
  } as unknown as Mondo;
  m.s.oggetti = creaOggetti(m);
  m.s.giocatore = { aurei: (e: Entita, n: number) => { const st = e.g!.stato; if (st.aurei + n < 0) return false; st.aurei += n; return true; }, ricalcola: () => { ricalcoli++; } } as any;
}
function eroe(classe: Classe = 'guerriero', livello = 20, x = 1): Entita {
  const stato = { classe, livello, aurei: 0, borsa: borsaVuota(), indossato: {}, pozioni: { vita: 0, mana: 0 } } as unknown as StatoGiocatore;
  return m.aggiungi({ tipo: 'giocatore', modello: classe, nome: 'Prova', livello, x, z: 0, vita: 100, vitaMax: 100, g: { stato, sporco: new Set(), n: 0, bersaglio: null, invulnerabileFinoA: 0, combattimento: {}, oggetti: {}, gruppo: {} } });
}
const fai = (e: Entita, c: Comando) => { m.s.oggetti.comando!(e, c); return inviati.at(-1) as Extract<Evento, { t: 'esito' }>; };
const ultimoEsito = () => inviati.filter((x) => x.t === 'esito').at(-1) as Extract<Evento, { t: 'esito' }>;
const crea = (id: string, o = {}) => m.s.oggetti.crea(id, o);
const dai = (e: Entita, id: string, o = {}) => { const x = crea(id, o); expect(m.s.oggetti.dai(e, x)).toBe(true); return x; };
const dove = (e: Entita, uid: string) => e.g!.stato.borsa.findIndex((o) => o?.uid === uid);
const inTerra = () => [...m.entita.values()].filter((e) => e.b);

function senzaSovrapposizioni(e: Entita, b = e.g!.stato.borsa, caselle = CASELLE) {
  const prese = new Set<number>(), conSacca = caselle === CASELLE; if (conSacca ? b.length < caselle || b.length > caselle + PILE_SACCA : b.length !== caselle) throw new Error('borsa di ' + b.length);
  b.forEach((o, i) => {
    if (!o) return; const v = voceCatalogo(o.id), f = conSacca && i >= caselle ? [i] : caselleCoperte(i, v.ingombro, caselle);
    if (conSacca && nellaSacca(o.id) !== i >= caselle) throw new Error(`${o.id} nella casella ${i}`);            // i materiali solo in coda, tutto il resto solo nelle pagine
    if (!Number.isInteger(o.quanti) || o.quanti < 1 || o.quanti > v.impila || !f) throw new Error(`oggetto storto in ${i}: ${JSON.stringify(o)}`);
    for (const k of f) { if (prese.has(k)) throw new Error(`due oggetti nella casella ${k}`); prese.add(k); }
  });
}
beforeEach(() => mondo());

describe('catalogo', () => {
  it('un pezzo a caso: venti possibilità per serie, e ogni classe trova le sue armi (la spada vale due: serve a tre classi)', () => {
    for (const s of DATI.oggetti.serie) { const p = PEZZI.get(s.livello)!, di = (c: string) => p.filter((v) => v.posto === 'arma' && v.classi.includes(c as Classe)).length;
      expect(p.length).toBe(20); expect([di('guerriero'), di('ninja'), di('eclissario'), di('sciamana')]).toEqual([3, 4, 2, 2]); }
  });
  it('ha un oggetto per ogni tipo e serie, con prezzo e nome', () => {
    const { armi, armature, altri, serie } = DATI.oggetti;
    expect([...CATALOGO.values()].filter((v) => v.serie && !v.solo).length).toBe((armi.length + armature.length + altri.length) * serie.length);
    expect([...CATALOGO.values()].filter((v) => v.solo).length).toBe(Object.keys(DATI.oggetti.rariCriptaPezzi.tipi).length);   // i pezzi della Cripta sono in più, uno per ciascuno
    for (const v of CATALOGO.values()) { expect(v.prezzo).toBeGreaterThan(0); expect(v.nome).toBeTruthy(); expect(v.ingombro.length).toBe(2); expect(v.classi.length).toBeGreaterThan(0); }
    expect(voceCatalogo('spada_5')).toMatchObject({ nome: 'Spada del Borgo', posto: 'arma', ingombro: [1, 3], livello: 5 });
    expect(() => voceCatalogo('inventato')).toThrow();
  });
  it('comprare, potenziare e rivendere non fa guadagnare Aurei', () => {
    // i PNG vendono solo pezzi comuni: con quelli non deve esistere un giro che crea Aurei
    for (const v of CATALOGO.values()) if (v.serie) for (let piu = 0; piu < 9; piu++) {
      const o: Oggetto = { uid: '', id: v.id, quanti: 1, piu, rarita: 'comune', livello: v.livello };
      const p = preventivo(o), ora = prezzoVendita(o), dopo = prezzoVendita({ ...o, piu: piu + 1 });
      if (!piu) expect(ora).toBeLessThan(v.prezzo / 3); expect((dopo - ora) * p.riuscita).toBeLessThan(p.aurei);
    }
  });
});

describe('borsa', () => {
  it('oggetti di più caselle: sposta, scambia, unisce, rifiuta', () => {
    const e = eroe(), b = () => e.g!.stato.borsa, spada = dai(e, 'spada_1'), corazza = dai(e, 'corazza_1');
    expect(dove(e, spada.uid)).toBe(0); expect(dove(e, corazza.uid)).toBe(1);
    expect(fai(e, { t: 'sposta', da: 0, a: 44 }).motivo).toBe('fuori');          // sotto il bordo della pagina
    expect(fai(e, { t: 'sposta', da: 1, a: 4 }).motivo).toBe('fuori');           // oltre il bordo destro
    expect(fai(e, { t: 'sposta', da: 5, a: 45 }).ok).toBe(true);                 // si tocca una casella coperta, va a pagina 2
    expect(dove(e, spada.uid)).toBe(45);
    dai(e, 'polvere_brace', { quanti: 150 }); const altre = crea('polvere_brace', { quanti: 120 }); b()[100] = altre;
    const prima = b().findIndex((o) => o?.id === 'polvere_brace');
    fai(e, { t: 'sposta', da: 100, a: prima }); expect(b()[prima]!.quanti).toBe(200); expect(b()[100]!.quanti).toBe(70);
    const elmo = dai(e, 'elmo_1'); const i = dove(e, elmo.uid);
    expect(fai(e, { t: 'sposta', da: i, a: 100 }).ok).toBe(true); expect(b()[100]!.uid).toBe(elmo.uid); expect(b()[i]!.quanti).toBe(70);
    senzaSovrapposizioni(e);
    expect(fai(e, { t: 'sposta', da: -1, a: 3 }).motivo).toBe('vuota'); expect(fai(e, { t: 'sposta', da: 1.5, a: 3 }).motivo).toBe('vuota');
  });
  it('indossa con requisiti, spadone toglie lo scudo, aspetto e ricalcolo', () => {
    const e = eroe('guerriero', 10), st = e.g!.stato;
    const s1 = dai(e, 'spada_1'), scudo = dai(e, 'scudo_1'), spadone = dai(e, 'spadone_10', { piu: 3 }), alta = dai(e, 'spada_15'), pug = dai(e, 'pugnali_1');
    expect(fai(e, { t: 'indossa', casella: dove(e, alta.uid) }).motivo).toBe('livello');
    expect(fai(e, { t: 'indossa', casella: dove(e, pug.uid) }).motivo).toBe('classe');
    fai(e, { t: 'indossa', casella: dove(e, s1.uid) }); fai(e, { t: 'indossa', casella: dove(e, scudo.uid) });
    const dif = m.s.oggetti.bonus(e).difesa; expect(dif).toBeGreaterThan(0); expect(st.indossato.mano2?.uid).toBe(scudo.uid);
    const n = ricalcoli; fai(e, { t: 'indossa', casella: dove(e, spadone.uid) });
    expect(ricalcoli).toBe(n + 1); expect(st.indossato.arma?.uid).toBe(spadone.uid); expect(st.indossato.mano2).toBeUndefined();
    expect(dove(e, scudo.uid)).toBeGreaterThanOrEqual(0); expect(dove(e, s1.uid)).toBeGreaterThanOrEqual(0);
    expect(e.aspetto).toMatchObject({ arma: 'spadone_10', piuArma: 3 }); expect(m.s.oggetti.bonus(e).arma).toEqual({ tipo: 'spadone', livello: 10, piu: 3 });
    expect(fai(e, { t: 'indossa', casella: dove(e, scudo.uid) }).motivo).toBe('due_mani');
    expect(fai(e, { t: 'togli', posto: 'arma' }).ok).toBe(true); expect(m.s.oggetti.bonus(e).attArma).toBe(0); senzaSovrapposizioni(e);
  });
  it('borsa piena: togliere, indossare lo spadone, comprare e raccogliere non partono e non perdono niente', () => {
    const e = eroe(), st = e.g!.stato; st.aurei = 1e6;
    for (const id of ['spada_1', 'scudo_1']) fai(e, { t: 'indossa', casella: dove(e, dai(e, id).uid) });
    const spadone = dai(e, 'spadone_1'); while (m.s.oggetti.dai(e, crea('collana_1')));
    const foto = JSON.stringify([st.borsa, st.indossato, st.aurei]);
    expect(fai(e, { t: 'togli', posto: 'arma' }).motivo).toBe('borsa_piena');
    expect(fai(e, { t: 'indossa', casella: dove(e, spadone.uid) }).motivo).toBe('borsa_piena');   // escono spada E scudo, c'è posto per una sola
    expect(fai(e, { t: 'compra', op: 'a', negozio: 'mercante_generale', voce: 'collana_1', quanti: 1 }).motivo).toBe('borsa_piena');
    m.s.oggetti.lascia(e.x, e.z, [{ oggetto: crea('spada_1') }], [e.id]); const t = inTerra()[0];
    expect(fai(e, { t: 'raccogli', id: t.id }).motivo).toBe('borsa_piena'); expect(inTerra().length).toBe(1);
    expect(JSON.stringify([st.borsa, st.indossato, st.aurei])).toBe(foto);
  });
  it('insieme: 3 e 5 pezzi della stessa serie, Incisioni sommate', () => {
    const e = eroe(); for (const id of ['spada_1', 'corazza_1', 'elmo_1']) fai(e, { t: 'indossa', casella: dove(e, dai(e, id, { incisioni: [{ tipo: 'vita', valore: 10 }] }).uid) });
    expect(m.s.oggetti.bonus(e).incisioni).toEqual({ vita: 30, 'vita %': 3 });
    for (const id of ['stivali_1', 'cintura_1']) fai(e, { t: 'indossa', casella: dove(e, dai(e, id).uid) });
    expect(m.s.oggetti.bonus(e).incisioni).toEqual({ vita: 30, 'vita %': 3, 'attacco %': 3 });
  });
  it('corredo per ogni classe, tutto della classe giusta', () => {
    for (const c of ['guerriero', 'ninja', 'eclissario', 'sciamana'] as const) { const e = eroe(c, 1); m.s.oggetti.corredo(e); const ind = Object.values(e.g!.stato.indossato); expect(ind.length).toBe(3); for (const o of ind) expect(voceCatalogo(o.id).classi).toContain(c); expect(m.s.oggetti.bonus(e).attArma).toBeGreaterThan(0); }
  });

  it('5.000 operazioni a caso: nessun oggetto creato o perso, nessuna sovrapposizione, Aurei mai negativi', () => {
    const e = eroe('guerriero', 20), st = e.g!.stato, caso = creaCaso(99), voci = ['spada_1', 'spadone_5', 'corazza_10', 'scudo_1', 'elmo_5', 'zanna_di_lupo', 'fibbia_di_ferro_nero', 'scheggia_mistica', 'collana_1', 'libro_carica_leone'];
    st.aurei = 5000;
    // libro mastro tenuto a parte: per ogni id, quanti devono esistere nel mondo (borsa + indosso + a terra)
    const attesi = new Map<string, number>(), piu = (id: string, n: number) => attesi.set(id, (attesi.get(id) ?? 0) + n);
    let aurei = st.aurei, riuscite = 0; const esiti: Record<string, number> = {};
    const conta = () => { const r = new Map<string, number>(); for (const o of [...st.borsa, ...(st.magazzino ?? []), ...Object.values(st.indossato), ...inTerra().map((b) => b.b!.oggetto ?? null)]) if (o) r.set(o.id, (r.get(o.id) ?? 0) + o.quanti); return r; };
    for (let n = 0; n < 5000; n++) {
      const pieni = st.borsa.flatMap((o, i) => (o ? [i] : [])), i = pieni.length && caso.prova(0.95) ? caso.scegli(pieni) : caso.intero(-2, 200), o = st.borsa[origine(st.borsa, i)], op = 'op' + n;   // anche toccando una casella coperta
      const quanti = caso.intero(0, o ? o.quanti + 1 : 3); let c: Comando;
      switch (caso.intero(0, 13)) {
        case 0: { const id = caso.scegli(voci), x = crea(id, { quanti: caso.intero(1, 40), piu: caso.intero(0, 8) }), q = x.quanti; if (m.s.oggetti.dai(e, x)) piu(id, q); continue; }
        case 1: case 2: case 3: c = { t: 'sposta', da: i, a: caso.intero(-1, 180) }; break;
        case 4: c = { t: 'butta', casella: i, quanti }; break;
        case 5: { const t = inTerra(); c = { t: 'raccogli', id: t.length ? caso.scegli(t).id : 1 }; break; }
        case 6: c = { t: 'indossa', casella: i }; break;
        case 7: c = { t: 'togli', posto: caso.scegli(['arma', 'mano2', 'elmo', 'armatura', 'collana'] as const) }; break;
        case 8: { const negozio = caso.scegli(['maestro_armi', 'mercante_stoffe', 'mercante_generale']); c = { t: 'compra', op, negozio, voce: caso.scegli(listino(negozio)).voce, quanti: caso.intero(0, 3) }; break; }
        case 9: c = { t: 'vendi', op, casella: i, quanti }; break;
        case 10: c = { t: 'potenzia', op, casella: i, aiuti: [] }; break;
        case 11: { const v = st.venduti ?? []; c = { t: 'riacquista', op, uid: v.length ? caso.scegli(v).oggetto.uid : 'x' }; break; }
        case 12: { const azione = caso.scegli(['deposita', 'preleva', 'sposta'] as const), mag = (st.magazzino ?? []).flatMap((x, k) => (x ? [k] : [])); c = { t: 'magazzino', op, azione, da: azione === 'deposita' ? i : mag.length ? caso.scegli(mag) : 0, ...(caso.prova(0.5) && { a: caso.intero(-1, 140) }) }; break; }
        default: c = caso.prova(0.3) ? { t: 'ordina' } : { t: 'blocca', casella: i, si: caso.prova(0.2) };
      }
      const prev = c.t === 'potenzia' && o ? preventivo(o) : null, idPrima = o?.id;
      const r = fai(e, c);
      if (r.ok) {
        riuscite++; esiti[c.t] = (esiti[c.t] ?? 0) + 1; const d = r.dati as any;
        if (c.t === 'compra') { if (!voceCatalogo(c.voce).pozione) piu(c.voce, c.quanti); aurei += d.aurei; }
        if (c.t === 'vendi') { piu(idPrima!, -c.quanti); aurei += d.aurei; }
        if (c.t === 'riacquista') { piu(d.id, d.quanti); aurei += d.aurei; }
        if (c.t === 'potenzia') { for (const x of prev!.materiali) piu(x.id, -x.quanti); aurei += d.aurei; }
      }
      expect(st.aurei).toBe(aurei); expect(st.aurei).toBeGreaterThanOrEqual(0);
      const ora = conta(); for (const id of new Set([...attesi.keys(), ...ora.keys()])) if ((ora.get(id) ?? 0) !== (attesi.get(id) ?? 0)) throw new Error(`${id}: ${ora.get(id)} invece di ${attesi.get(id)} dopo ${n} ${c.t}`);
      senzaSovrapposizioni(e); if (st.magazzino) senzaSovrapposizioni(e, st.magazzino, CASELLE_MAGAZZINO);
      const uid = [...st.borsa, ...(st.magazzino ?? []), ...(st.venduti ?? []).map((x) => x.oggetto), ...Object.values(st.indossato)].flatMap((x) => (x ? [x.uid] : [])); expect(new Set(uid).size).toBe(uid.length);
    }
    expect(riuscite).toBeGreaterThan(1500); for (const t of ['sposta', 'butta', 'raccogli', 'indossa', 'togli', 'compra', 'vendi', 'potenzia', 'ordina', 'blocca', 'riacquista', 'magazzino']) expect(esiti[t] ?? 0, t).toBeGreaterThan(5);
  }, 20000);
});

describe('Fabbro', () => {
  const potenzia = (e: Entita, op: string, uid: string, aiuti: string[] = []) => fai(e, { t: 'potenzia', op, casella: dove(e, uid), aiuti });
  it('100.000 tentativi: riuscite entro 1% dai dati, mai sotto -1, mai distrutto', () => {
    const e = eroe(), st = e.g!.stato, o = dai(e, 'spada_1'), passi = DATI.potenziamento.passi;
    const n = passi.map(() => 0), ok = passi.map(() => 0);
    dai(e, 'zanna_di_lupo', { quanti: 200 }); dai(e, 'scheggia_mistica', { quanti: 200 }); dai(e, 'cuore_di_pietra', { quanti: 200, livello: 5 });
    const pile = st.borsa.filter((x) => x && x.id !== 'spada_1') as Oggetto[], ogni = Math.ceil(100000 / 9);
    for (let i = 0; i < 100000; i++) {
      st.aurei = 1e6; for (const p of pile) p.quanti = 200;
      const g = Math.min(8, Math.floor(i / ogni)); o.piu = g; delete o.ardore; inviati.length = 0;
      const r = potenzia(e, 'x' + i, o.uid), d = r?.t === 'esito' ? r.dati as any : (ultimoEsito().dati as any);
      n[g]++; if (d.riuscito) ok[g]++; if (o.piu !== (d.riuscito ? g + 1 : Math.max(0, g - 1))) throw new Error('grado sbagliato');
    }
    expect(dove(e, o.uid)).toBeGreaterThanOrEqual(0);
    passi.forEach((p, g) => expect(Math.abs(ok[g] / n[g] - p.riuscita), `+${g}`).toBeLessThan(0.01));
  }, 20000);
  it('arrivare a +9 con l’Ardore costa quanto dice docs/06 (68 tentativi in media)', () => {
    const caso = creaCaso(5); let tot = 0; const prove = 4000;
    for (let i = 0; i < prove; i++) { const o: Oggetto = { uid: '', id: 'spada_15', quanti: 1, piu: 0, rarita: 'comune', livello: 15 }; let a = 0; while (o.piu < 9) { const p = preventivo(o, [], a); tot++; if (caso.prova(p.riuscita)) { o.piu = p.a; a = 0; } else { o.piu = p.seFallisce; a++; } } }
    expect(tot / prove).toBeGreaterThan(62); expect(tot / prove).toBeLessThan(74);
  });
  it('costi, livello, aiuti, tetto, Cuore del livello giusto', () => {
    const o = (piu: number, id = 'spada_5'): Oggetto => ({ uid: '', id, quanti: 1, piu, rarita: 'comune', livello: voceCatalogo(id).livello });
    expect(preventivo(o(0)).aurei).toBe(300); expect(preventivo(o(8, 'spada_60')).aurei).toBe(75000 * 16); /* i passi decisi da Daniele il 30/12/2026 (docs/41): fino al +3 come prima */ expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => preventivo(o(k)).aurei)).toEqual([300, 600, 1000, 3000, 7000, 15000, 30000, 45000, 75000]);
    expect(preventivo(o(4), ['polvere_brace']).riuscita).toBeCloseTo(0.8); expect(preventivo(o(3), ['polvere_brace'], 5).riuscita).toBeCloseTo(0.9);
    expect(preventivo(o(6), ['polvere_brace'], 99).riuscita).toBeCloseTo(0.7); expect(preventivo(o(5), [], 5).bonusArdore).toBe(0);
    expect(preventivo(o(2), ['polvere_brace']).motivo).toBe('aiuto_inutile'); expect(preventivo(o(5), ['polvere_brace', 'polvere_brace']).motivo).toBe('aiuto_sconosciuto');
    expect(preventivo(o(9)).motivo).toBe('massimo'); expect(preventivo({ ...o(1), bloccato: true }).motivo).toBe('bloccato'); expect(preventivo(o(0, 'zanna_di_lupo')).motivo).toBe('non_potenziabile');
    const e = eroe(), s = dai(e, 'spada_10', { piu: 8 }); e.g!.stato.aurei = 1e6; dai(e, 'zanna_di_lupo', { quanti: 50 }); dai(e, 'scheggia_mistica', { quanti: 50 }); dai(e, 'cuore_di_pietra', { livello: 5 });
    const r = potenzia(e, 'c1', s.uid); expect(r.motivo).toBe('materiali'); expect(r.dati).toEqual({ id: 'cuore_di_pietra' }); expect(e.g!.stato.aurei).toBe(1e6);
    dai(e, 'cuore_di_pietra', { livello: 10 }); expect(potenzia(e, 'c2', s.uid).t).toBeTruthy(); expect(ultimoEsito().ok).toBe(true); expect(e.g!.stato.borsa.filter((x) => x?.id === 'cuore_di_pietra').map((x) => x!.livello)).toEqual([5]);
  });
  it('Braci a +9 (Daniele, 30/12/2026): basta il Cuore di 25, il più alto che si trova oggi; sotto no, e i pezzi delle terre chiuse vogliono sempre il loro livello', () => {
    expect([1, 20, 25, 26, 27, 32, 60].map(livelloCuore)).toEqual([1, 20, 25, 25, 27, 32, 60]); const cuore = (id: string) => preventivo({ uid: '', id, quanti: 1, piu: 8, rarita: 'comune', livello: voceCatalogo(id).livello }).materiali.find((x) => x.id === 'cuore_di_pietra')!.livelloMinimo; expect([cuore('spada_20'), cuore('spada_26'), cuore('spada_32')]).toEqual([20, 25, 32]);
    const e = eroe('guerriero', 26), s = dai(e, 'spada_26', { piu: 8 }), st = e.g!.stato; st.aurei = 1e7; for (const m of preventivo(s).materiali) if (!m.livelloMinimo) dai(e, m.id, { quanti: 50 }); dai(e, 'cuore_di_pietra', { livello: 20 }); const prima = st.aurei; expect(potenzia(e, 'b1', s.uid)).toMatchObject({ motivo: 'materiali', dati: { id: 'cuore_di_pietra' } }); expect(st.aurei).toBe(prima);
    dai(e, 'cuore_di_pietra', { livello: 25 }); potenzia(e, 'b2', s.uid); expect(ultimoEsito().ok).toBe(true); expect(st.borsa.filter((x) => x?.id === 'cuore_di_pietra').map((x) => x!.livello)).toEqual([20]);
  });
  it('la mappa lo viene a sapere solo a +8 e +9 (docs/06.4)', () => {
    const e = eroe(), st = e.g!.stato, o = dai(e, 'spada_1', { piu: 7 }); let detto = 0;
    for (let i = 0; i < 40 && !detto; i++) { o.piu = 7; st.aurei = 1e6; for (const [id, q] of [['zanna_di_lupo', 20], ['scheggia_mistica', 20]] as const) dai(e, id, { quanti: q }); inviati.length = 0; potenzia(e, 'a' + i, o.uid); const si = inviati.some((x) => x.t === 'annuncio'); expect(si).toBe(o.piu === 8); if (si) detto++; }
    expect(detto).toBe(1);
  });
  it('Sigillo: se fallisce non scende e si consuma; a +7 nessun annuncio; Ardore sale e si azzera', () => {
    const e = eroe(), st = e.g!.stato, o = dai(e, 'spada_1', { piu: 6 }); let falliti = 0, riusciti = 0;
    for (let i = 0; i < 60; i++) {
      o.piu = 6; st.aurei = 1e6; for (const [id, q] of [['zanna_di_lupo', 4], ['scheggia_mistica', 1], ['sigillo_fabbro', 1]] as const) dai(e, id, { quanti: q });
      const prima = o.ardore ?? 0; inviati.length = 0; potenzia(e, 's' + i, o.uid, ['sigillo_fabbro']); const d = ultimoEsito().dati as any;
      expect(st.borsa.filter(Boolean).length).toBe(1);
      if (d.riuscito) { riusciti++; expect(o.piu).toBe(7); expect(d.ardore).toBe(0); expect(inviati.some((x) => x.t === 'annuncio')).toBe(false); } else { falliti++; expect(o.piu).toBe(6); expect(d.ardore).toBe(prima + 1); }
    }
    expect(falliti).toBeGreaterThan(5); expect(riusciti).toBeGreaterThan(5);
  });
  it('stessa op: stesso esito, una volta sola; resta nel salvataggio privato', () => {
    const e = eroe(), st = e.g!.stato; st.aurei = 1000; const o = dai(e, 'spada_1'); dai(e, 'zanna_di_lupo', { quanti: 10 });
    const r1 = potenzia(e, 'unica', o.uid), foto = JSON.stringify(st), r2 = potenzia(e, 'unica', o.uid);
    expect(r2).toEqual(r1); expect(JSON.stringify(st)).toBe(foto); expect(o.piu).toBe(1);
    e.g!.oggetti = JSON.parse(JSON.stringify(e.g!.oggetti)); expect(potenzia(e, 'unica', o.uid)).toEqual(r1); expect(o.piu).toBe(1);
    const v = { t: 'compra', op: 'c', negozio: 'mercante_generale', voce: 'pozione_vita_20', quanti: 2 } as const; fai(e, v); const a = st.aurei; fai(e, v); expect(st.aurei).toBe(a); expect(st.pozioni.vita).toBe(2);
    expect(fai(e, { ...v, op: '' }).ok).toBe(false); expect(st.pozioni.vita).toBe(2);
  });
});

describe('negozi', () => {
  it('distanza, listino, Aurei, taglia della pozione, oggetto bloccato', () => {
    const lontano = eroe('guerriero', 20, 60); lontano.g!.stato.aurei = 1e5; const s0 = dai(lontano, 'spada_1');
    expect(fai(lontano, { t: 'compra', op: '1', negozio: 'maestro_armi', voce: 'spada_1', quanti: 1 }).motivo).toBe('lontano');
    expect(fai(lontano, { t: 'vendi', op: '2', casella: dove(lontano, s0.uid), quanti: 1 }).motivo).toBe('lontano');
    expect(fai(lontano, { t: 'potenzia', op: '3', casella: dove(lontano, s0.uid), aiuti: [] }).motivo).toBe('lontano');
    const e = eroe(), st = e.g!.stato, compra = (op: string, negozio: string, voce: string, quanti = 1) => fai(e, { t: 'compra', op, negozio, voce, quanti });
    expect(compra('a', 'maestro_armi', 'spada_1').motivo).toBe('aurei'); expect(st.aurei).toBe(0);
    st.aurei = 1e6;
    expect(compra('b', 'maestro_armi', 'corazza_1').motivo).toBe('non_in_vendita'); expect(compra('c', 'maestro_armi', 'spada_32').motivo).toBe('non_in_vendita');
    expect(compra('d', 'mercante_generale', 'pozione_vita_1').motivo).toBe('non_in_vendita'); expect(compra('e', 'constructor', 'spada_1').motivo).toBe('negozio');
    expect(compra('f', 'maestro_armi', 'spada_1', -3).motivo).toBe('quanti'); expect(compra('g', 'maestro_armi', 'spada_1', 0.5).motivo).toBe('quanti');
    expect(compra('h', 'mercante_generale', 'pozione_mana_20', 200).ok).toBe(true); expect(compra('i', 'mercante_generale', 'pozione_mana_20').motivo).toBe('borsa_piena');
    expect(compra('l', 'maestro_armi', 'spada_20').ok).toBe(true); expect(st.aurei).toBe(1e6 - 200 * voceCatalogo('pozione_mana_20').prezzo - voceCatalogo('spada_20').prezzo);
    const i = st.borsa.findIndex((o) => o?.id === 'spada_20'), prima = st.aurei; st.borsa[i]!.piu = 2;
    fai(e, { t: 'blocca', casella: i, si: true });
    expect(fai(e, { t: 'vendi', op: 'm', casella: i, quanti: 1 }).motivo).toBe('bloccato'); expect(fai(e, { t: 'butta', casella: i, quanti: 1 }).motivo).toBe('bloccato'); expect(fai(e, { t: 'potenzia', op: 'n', casella: i, aiuti: [] }).motivo).toBe('bloccato');
    fai(e, { t: 'blocca', casella: i, si: false }); fai(e, { t: 'vendi', op: 'o', casella: i, quanti: 1 });
    expect(st.aurei - prima).toBe(Math.floor(voceCatalogo('spada_20').prezzo * 0.2 * 2)); expect(st.borsa.every((o) => !o)).toBe(true);
  });
  it('tutto quello che si compra ha un livello che il Borgo serve', () => { for (const n of ['mercante_generale', 'mercante_stoffe', 'maestro_armi']) { const l = listino(n); expect(l.length).toBeGreaterThan(20); for (const x of l) { const v = voceCatalogo(x.voce); if (!v.pozione) expect(v.livello).toBeLessThanOrEqual(26); } } });
});

describe('bottino', () => {
  const C = DATI.oggetti.cadute, R = DATI.pietre.ricompense;
  const raccolta = () => { const r = inTerra().map((b) => b.b!); for (const b of inTerra()) m.togli(b.id, 'uscito'); inviati.length = 0; return r; };
  const categoria = (o: Oggetto) => { const v = voceCatalogo(o.id); return v.posto && !v.serie ? v.id : v.posto ? o.rarita : v.categoria === 'libro' && !v.abilita ? 'trattato' : v.id === 'cuore_di_pietra' || v.id === 'scheggia_mistica' ? v.id : v.categoria; };
  const misura = (dato: string, livello: number, volte: number, di: Entita[], tipo: 'mostro' | 'pietra' = 'mostro') => {
    const r: Record<string, number> = {};
    const c = { tipo, modello: dato, livello, x: 50, z: 50, ...(tipo === 'mostro' && { m: { dato } }) } as unknown as Entita;
    for (let i = 0; i < volte; i++) { m.s.oggetti.bottinoDi(c, di); for (const b of raccolta()) { const k = categoria(b.oggetto!); r[k] = (r[k] ?? 0) + b.oggetto!.quanti; } }
    return r;
  };
  /** entro il 5% della tabella; per gli eventi rari, dove il caso pesa di più, entro 4 scarti tipici */
  const vicino = (avuti = 0, attesi: number, nome: string) => expect(Math.abs(avuti - attesi), `${nome}: ${avuti} contro ${attesi}`).toBeLessThan(Math.max(attesi * 0.05, 4 * Math.sqrt(attesi)));
  it('100.000 mostri normali di livello 25+: tabella dei dati', () => {
    const dato = [...MOSTRI.values()].find((x) => x.tipo === 'normale' && x.livello >= 25)!, N = 100000, r = misura(dato.id, dato.livello, N, [eroe('guerriero', dato.livello)]);
    vicino(r.materiale, C.materialeZona * N, 'materiale'); vicino(r.pozione, C.pozione * N, 'pozione'); vicino(r.comune, C.equipaggiamentoComune * N, 'comune'); vicino(r.fine, C.equipaggiamentoFine * N, 'fine');
    vicino(r.raro, C.equipaggiamentoRaro * N, 'raro'); vicino(r.libro, C.libroAbilitaDal15 * N, 'libro'); vicino(r.pergamena, C.pergamenaIncisioneDal15 * N, 'pergamena'); vicino(r.frammento, C.frammentoEcoDal25 * N, 'frammento');
  }, 20000);
  it('élite x10, livello lontano dimezza e poi azzera, niente libri sotto il 15', () => {
    const N = 10000, r = misura('vecchio_squarcio', 10, N, [eroe('ninja', 10)]);
    expect(r.materiale).toBe(N); vicino(r.pozione, C.pozione * 10 * N, 'pozione'); vicino(r.comune, C.equipaggiamentoComune * 10 * N, 'comune'); expect(r.libro).toBeUndefined(); vicino(r.anello_del_giuramento, C.anelloElite * N, 'anello');
    vicino(misura('vecchio_squarcio', 10, N, [eroe('ninja', 23)]).materiale, N / 2, 'metà'); expect(misura('vecchio_squarcio', 10, 1000, [eroe('ninja', 40)])).toEqual({});
  });
  it('più la Pietra è alta, migliore è il bottino: 3.000 Pietre per scaglione', () => {
    const N = 3000, attesi = [[5, 0.02, 0.04, 2, 0, 0], [20, 0.02, 0.04, 2, 0, 0], [25, 0.04, 0.06, 3, 1, 0], [40, 0.04, 0.06, 3, 1, 0], [45, 0.06, 0.09, 4, 2, 0], [65, 0.06, 0.09, 4, 2, 0], [70, 0.08, 0.12, 5.5, 3, 0.02], [95, 0.08, 0.12, 5.5, 3, 0.02]] as const;
    for (const [L, raro, cuore, schegge, grado, ricordo] of attesi) {
      const c = { tipo: 'pietra', modello: 'brace', livello: L, x: 50, z: 50 } as unknown as Entita, di = [eroe('guerriero', L)], r = { raro: 0, cuore: 0, schegge: 0, ricordo: 0, libri: 0, frammenti: 0 };
      for (let i = 0; i < N; i++) { m.s.oggetti.bottinoDi(c, di); for (const { oggetto } of raccolta()) { const o = oggetto!, v = voceCatalogo(o.id);
        if (o.rarita === 'raro') r.raro++; if (o.id === 'cuore_di_pietra') r.cuore++; if (o.id === 'scheggia_mistica') r.schegge += o.quanti; if (o.id === 'pietra_del_ricordo') r.ricordo++; if (v.abilita) r.libri++; if (v.categoria === 'frammento') { r.frammenti++; expect(o.id.endsWith('_' + grado)).toBe(true); } } }
      expect(r.libri).toBe(N); vicino(r.raro, raro * N, L + ' rari'); vicino(r.cuore, cuore * N, L + ' cuori'); vicino(r.schegge, schegge * N, L + ' schegge'); if (ricordo) vicino(r.ricordo, ricordo * N, L + ' ricordi'); else expect(r.ricordo).toBe(0); if (grado) vicino(r.frammenti, 0.3 * N, L + ' frammenti'); else expect(r.frammenti).toBe(0);
    }
  }, 60000);
  it('1.000 Pietre di livello 25', () => {
    const N = 1000, Q = scaglioneDi(25), r = misura('brace', 25, N, [eroe('guerriero', 25)], 'pietra');
    vicino(r.scheggia_mistica, (Q.schegge[0]! + Q.schegge[1]!) / 2 * N, 'schegge'); vicino(r.comune + r.fine, (R.equipaggiamento[0] + R.equipaggiamento[1]) / 2 * N, 'equipaggiamento');
    vicino(r.libro, R.libroAbilita * N, 'libri'); vicino(r.frammento, R.frammentoEcoDalLivello25 * N, 'frammenti'); vicino(r.cuore_di_pietra, Q.cuoreDiPietra * N, 'cuori'); vicino(r.raro, Q.raro * N, 'raro'); vicino(r.trattato, R.trattatoComando * N, 'trattati'); vicino(r.consumabile, R.lacrimaDellEco * N, 'lacrime'); expect(r.anello_del_giuramento).toBeUndefined();
  });
  it('1.000 Pietre di ogni livello: mai una senza il suo libro, di una classe a caso tra tutte e quattro, non legato', () => {
    for (const p of DATI.pietre.pietre) for (const distanza of [0, 13]) {
      const c = { tipo: 'pietra', modello: p.id, livello: p.livello, x: 50, z: 50 } as unknown as Entita, di = [eroe('ninja', Math.min(99, p.livello + distanza))], conto: Record<string, number> = {};
      for (let i = 0; i < 1000; i++) { m.s.oggetti.bottinoDi(c, di, i % 2 === 0); const l = raccolta().filter((b) => voceCatalogo(b.oggetto!.id).abilita); expect(l.length, `${p.id} ${i}`).toBe(1); expect(l[0].oggetto!.bloccato).toBeUndefined(); const k = voceCatalogo(l[0].oggetto!.id).classi.join(); conto[k] = (conto[k] ?? 0) + 1; }
      expect(Object.keys(conto).length).toBe(4); for (const n of Object.values(conto)) expect(Math.abs(n - 250)).toBeLessThan(70);
    }
  }, 60000);
  it('a turno nel gruppo; boss: bottino personale', () => {
    const g = [eroe('guerriero', 10), eroe('ninja', 10), eroe('eclissario', 10)], presi = new Map(g.map((e) => [e.id, 0]));
    const c = { tipo: 'mostro', modello: 'x', livello: 10, x: 0, z: 90, m: { dato: 'vecchio_squarcio' } } as unknown as Entita;
    for (let i = 0; i < 300; i++) { m.s.oggetti.bottinoDi(c, g); for (const b of raccolta()) if (b.oggetto!.rarita !== 'raro') presi.set(b.di[0], presi.get(b.di[0])! + 1); }
    const v = [...presi.values()]; expect(Math.max(...v) - Math.min(...v)).toBeLessThanOrEqual(1);
    m.s.oggetti.bottinoDi({ ...c, livello: 15, m: { dato: 'lupo_alfa' } } as unknown as Entita, g); for (const e of g) expect(inTerra().some((b) => b.b!.di[0] === e.id && b.b!.oggetto!.id === 'fibbia_di_ferro_nero')).toBe(true);
  });
  it('riserva di 15 s, portata, raccolta automatica entro 2 m, scomparsa', () => {
    const a = eroe('guerriero', 5, 100), b = eroe('ninja', 5, 100), avanza = (s: number) => { const fine = m.ora + s; while (m.ora < fine) { m.passo++; m.ora = m.passo * 0.05; m.s.oggetti.passo!(0.05); } };
    m.s.oggetti.lascia(100, 0, [{ oggetto: crea('spada_1') }], [a.id]); const t = inTerra()[0];
    expect(fai(b, { t: 'raccogli', id: t.id }).motivo).toBe('riservato'); avanza(14.9); expect(fai(b, { t: 'raccogli', id: t.id }).motivo).toBe('riservato'); avanza(0.2); expect(fai(b, { t: 'raccogli', id: t.id }).ok).toBe(true);
    expect(fai(a, { t: 'raccogli', id: t.id }).motivo).toBe('sparito');
    m.s.oggetti.lascia(130, 0, [{ oggetto: crea('spada_1') }], []); expect(fai(a, { t: 'raccogli', id: inTerra()[0].id }).motivo).toBe('lontano'); avanza(89); expect(inTerra().length).toBe(1); avanza(1.5); expect(inTerra().length).toBe(0);
    m.s.oggetti.lascia(100, 0, [{ oggetto: crea('zanna_di_lupo') }, { aurei: 50 }, { oggetto: crea('elmo_1') }], [a.id]); avanza(0.4);
    expect(a.g!.stato.aurei).toBe(50); expect(a.g!.stato.borsa.filter(Boolean).map((o) => o!.id)).toEqual(['zanna_di_lupo']); expect(inTerra().map((x) => x.modello)).toEqual(['elmo_1']);
  });
  it('Incisioni: numero e valore secondo la rarità, mai doppie', () => {
    const caso = creaCaso(3); let con = 0;
    for (let i = 0; i < 4000; i++) {
      if (tiraIncisioni('spada_20', 'comune', 20, caso).length) con++;
      const r = tiraIncisioni('spada_20', 'raro', 20, caso); expect(r.length).toBeGreaterThanOrEqual(2); expect(r.length).toBeLessThanOrEqual(3);
      const basi = r.map((x) => x.tipo.split(':')[0]); expect(new Set(basi).size).toBe(r.length);
      for (const [k, x] of basi.map((b, j) => [b, r[j]] as const)) { const max = incisioniDi('arma')[k] * (0.25 + 0.75 * 20 / 99); expect(x.valore).toBeGreaterThanOrEqual(max * 0.45 - 0.06); expect(x.valore).toBeLessThanOrEqual(max + 0.06); }
    }
    expect(con / 4000).toBeCloseTo(0.35, 1);
  });
});
