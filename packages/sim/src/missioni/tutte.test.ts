// TUTTE le missioni della prima mappa (docs/35.5), giocate davvero nella simulazione dal livello 1 al 26, su una mappa finta che ha tutte le persone, i luoghi e i branchi che servono.
import { beforeEach, describe, expect, test } from 'vitest';
import { accendiIncarichiNuovi, accendiStoria, apparizioniDi, curvaDi, DATI, dovCacciare, INCARICHI, incarichiDi, missioneScritta, MOSTRI, mostriDi, puntiDi, siPuoFare, STORIA, storiaDi, voceCatalogo, voceDi, voci, type MissioneStoria, type PassoStoria } from '@vaelora/shared';
import type { Classe, MappaSim } from '@vaelora/protocol';
import { caricaMappa } from '@vaelora/mappe';
import type { Comando, Entita } from '../nucleo.ts';
import { type Banco, banco as bancoVero } from '../mondo/banco.ts';
import { mente } from '../mostri/index.ts';
import proposte from '../../../../dati/proposte/luoghi-missioni.json' with { type: 'json' };

/* i sei incarichi nuovi vogliono i luoghi della mappa vera: si giocano tutti in nuovi.test.ts */ accendiIncarichiNuovi(false);
beforeEach(() => accendiStoria());
const CHI = ['capitano', 'fabbro', 'maestro_vie', 'saggio', 'stalliere', 'mercante_generale', 'mercante_stoffe', 'maestro_armi', 'custode', 'pescatore', 'guardia_lontana'];
const TUTTE = [...STORIA, ...INCARICHI], SERVONO = [...new Set([...TUTTE.flatMap((q) => q.passi.flatMap(mostriDi)), 'disertore_arciere'])] /* lui: la prova dello Stalliere */.filter((k) => MOSTRI.has(k) && k !== 'custode_cripta');
/** una mappa finta: persone in fila a sud, luoghi al centro, un branco solo di ogni mostro lungo il bordo */
export const mappaFinta = (): Partial<MappaSim> => ({
  png: CHI.map((id, i) => ({ id, x: -200 + i * 40, z: 200, dir: 0 })), luoghi: proposte.luoghi, sicure: [{ x: 0, z: 200, raggio: 230 }].map((s) => ({ ...s, raggio: 60 })), acque: [{ x: 300, z: 300, ambiente: 'lago' }], pietre: [{ x: 300, z: 0 }],
  branchi: SERVONO.map((mostro, i) => ({ mostro, x: -470 + (i % 30) * 31, z: i < 30 ? -470 : -420, raggio: 2, quanti: 1 })),
});
/** il banco tiene solo le risposte e gli annunci: le fotografie di ventisei livelli non stanno in memoria */
const banco = (mappa: Partial<MappaSim>, seme = 7) => { const b = bancoVero(mappa, seme), push = Array.prototype.push; b.eventi.push = (...x) => push.apply(b.eventi, x.filter((k) => k.ev.t === 'esito' || k.ev.t === 'annuncio')); return b; };
let n = 0; const manda = (b: Banco, e: Entita, c: object) => { const op = 't' + ++n; b.sim.comando(e.id, { op, ...c } as unknown as Comando); return b.tipo('esito').filter((x) => x.op === op).at(-1) as { ok: boolean; motivo?: string; dati?: any }; };
const missione = (b: Banco, e: Entita, id: string, azione: string, altro = {}) => manda(b, e, { t: 'missione', id, azione, ...altro });
const livella = (b: Banco, e: Entita, l: number) => { e.livello = l; e.g!.stato.livello = l; e.g!.stato.esp = 0; e.g!.stato.espPerSalire = curvaDi(l).expPerSalire; b.m.s.giocatore.ricalcola(e); e.vita = e.vitaMax; };
const va = (b: Banco, e: Entita, p: { x: number; z: number }) => { e.x = p.x + 1; e.z = p.z; b.avanza(0.6); }, da = (b: Banco, e: Entita, chi: string) => va(b, e, b.m.mappa.png.find((p) => p.id === chi)!);
const abbatti = (b: Banco, e: Entita, dato: string, livello?: number) => { const x = b.m.s.mostri.crea(dato, e.x + 1, e.z, livello ? { livello } : undefined); mente(x).rialzato = true; b.m.s.combattimento.infliggi(e, x, { coeff: 0, tipo: 'normale', fisso: 1e9 }); return x; };
const cose = (b: Banco, modello: string, e: Entita) => [...b.m.entita.values()].filter((x) => x.tipo === 'png' && x.modello === modello && (!x.visibileA || x.visibileA.includes(e.id)));
const VIA: Record<string, string> = Object.fromEntries(DATI.classi.classi.map((c) => [c.id, c.dottrine[0]!.id])); let giorno = 0;

/** fa un passo come lo farebbe una persona, con i comandi veri; dove serve un nemico lo si abbatte in un colpo */
function fai(b: Banco, e: Entita, q: MissioneStoria, k: number, compagni: Entita[]) {
  const st = e.g!.stato, p = q.passi[k]!, v = () => st.missioni!.find((x) => x.id === q.id)!.passi[k]!; let giri = 0;
  while (v().fatti < p.quanti) {
    if (++giri > 400) throw new Error(`${q.id}: il passo ${p.fai} ${p.cosa} non finisce (${v().fatti}/${p.quanti})`); const prima = v().fatti;
    switch (p.fai) {
      case 'caccia': if (!st.missioni!.some((x) => x.id === 'caccia_' + p.cosa)) expect(missione(b, e, 'caccia_' + p.cosa, 'prendi').ok).toBe(true); for (const t of DATI.cacce.cacce[+p.cosa - 1]!.bersagli) for (let i = 0; i < t.quanti; i++) abbatti(b, e, t.mostro); da(b, e, 'capitano'); expect(missione(b, e, 'caccia_' + p.cosa, 'consegna').ok).toBe(true); break;
      case 'indossa': b.sim.comando(e.id, { t: 'togli', posto: 'stivali' } as Comando); manda(b, e, { t: 'indossa', casella: st.borsa.findIndex((o) => o?.id === 'stivali_1') }); break;
      case 'grado': { da(b, e, 'fabbro'); b.m.s.giocatore.aurei(e, 1e5); b.m.s.oggetti.dai(e, b.m.s.oggetti.crea('zanna_di_lupo', { quanti: 50 })); const suo = st.indossato.arma!.id; b.sim.comando(e.id, { t: 'togli', posto: 'arma' } as Comando); const c = st.borsa.findIndex((o) => o?.id === suo); for (let g = 0; g < 3; g++) expect(manda(b, e, { t: 'potenzia', casella: c, aiuti: [] }).dati.riuscito).toBe(true); manda(b, e, { t: 'indossa', casella: c }); break; }
      case 'via': da(b, e, 'maestro_vie'); b.avanza(12); b.sim.comando(e.id, { t: 'via', id: VIA[st.classe]! }); break;
      case 'parla': expect(voceDi(st, q)).toMatchObject({ chi: p.cosa, che: 'parla' }); da(b, e, p.cosa); expect(missione(b, e, q.id, 'parla').ok).toBe(true); break;
      case 'cura': { da(b, e, p.cosa); expect(missione(b, e, q.id, 'parla').ok).toBe(true); if (v().fatti < p.quanti) { expect(missione(b, e, q.id, 'parla').motivo).toBe('missione.torna_domani'); giorno++; } break; }
      case 'pietra': { va(b, e, { x: 300, z: 0 }); for (const c of compagni) { c.x = e.x; c.z = e.z; } b.avanza(0.2); b.m.annuncia('abbattuto', { chi: e, cosa: { tipo: 'pietra', livello: 5, x: 300, z: 0, p: { dato: 'branco', lavoro: {} } } as unknown as Entita }); break; }
      case 'prestito': da(b, e, 'stalliere'); expect(manda(b, e, { t: 'stalliere', fai: 'prestito' }).ok).toBe(true); break;
      case 'sella': b.sim.comando(e.id, { t: 'sella' }); b.avanza(0.8); break;
      case 'stadio': da(b, e, 'stalliere'); expect(manda(b, e, { t: 'stalliere', fai: 'prova' }).ok).toBe(true); va(b, e, { x: 200, z: -100 }); for (let i = st.cavalcatura!.prova!.quanti; i > 0; i--) abbatti(b, e, st.cavalcatura!.prova!.cosa); b.m.s.giocatore.aurei(e, 1e6); da(b, e, 'stalliere'); expect(manda(b, e, { t: 'stalliere', fai: 'compra' }).ok).toBe(true); break;
      case 'nome': da(b, e, 'stalliere'); expect(manda(b, e, { t: 'stalliere', fai: 'nome', nome: 'Fulmine' }).ok).toBe(true); break;
      case 'uccidi': case 'trofeo': va(b, e, { x: 200, z: -100 }); abbatti(b, e, mostriDi(p)[giri % mostriDi(p).length]!); break;
      case 'raccogli': case 'segui': {
        for (const punto of puntiDi(b.m.mappa, p)) { if (v().fatti >= p.quanti) break; va(b, e, punto); const c = cose(b, p.cosa, e).sort((x, y) => Math.hypot(x.x - e.x, x.z - e.z) - Math.hypot(y.x - e.x, y.z - e.z))[0]; if (!c) continue; e.x = c.x; e.z = c.z + 1; b.sim.comando(e.id, { t: 'interagisci', id: c.id } as Comando); } break; }
      case 'scorta': { va(b, e, puntiDi(b.m.mappa, p)[0]!); const c = () => cose(b, p.cosa, e)[0]; expect(c()).toBeTruthy(); let agguati = 0; for (let i = 0; i < 4000 && v().fatti < p.quanti; i++) { const x = c(); if (!x) break; e.x = x.x + 2; e.z = x.z; b.avanza(0.1); for (const l of b.mostri()) if (!l.morto && Math.hypot(l.x - e.x, l.z - e.z) < 40 && l.livello === e.livello) { agguati++; b.m.s.combattimento.infliggi(e, l, { coeff: 0, tipo: 'normale', fisso: 1e9 }); } } expect(agguati).toBeGreaterThanOrEqual(6); break; }
      case 'ombra': { va(b, e, puntiDi(b.m.mappa, p)[0]!); const c = cose(b, p.cosa, e)[0]!; b.sim.comando(e.id, { t: 'interagisci', id: c.id } as Comando); const x = b.mostri().find((m) => m.nome === 'Ombra del Maestro')!; expect(x.visibileA).toEqual([e.id]); expect(x.livello).toBe(e.livello); b.m.s.combattimento.infliggi(e, x, { coeff: 0, tipo: 'normale', fisso: 1e9 }); break; }
      case 'incidi': { let o = st.borsa.findIndex((x) => x?.id === 'elmo_1'); if (o < 0) { b.m.s.oggetti.dai(e, b.m.s.oggetti.crea('elmo_1', { rarita: 'fine' })); o = st.borsa.findIndex((x) => x?.id === 'elmo_1'); } const perg = st.borsa.findIndex((x) => x?.id === 'pergamena_dell_incisione'); expect(perg).toBeGreaterThanOrEqual(0); expect(manda(b, e, { t: 'usa', casella: perg, su: o })).toMatchObject({ ok: true }); break; }
      case 'pesca': b.m.s.missioni!.fatto(e, 'pesca', 'trota'); break; // la pesca vera è provata in mestieri/giro.test.ts
      default: throw new Error('passo che la prova non sa fare: ' + p.fai);
    }
    if (p.fai !== 'trofeo') expect(v().fatti, `${q.id} ${p.fai}`).toBeGreaterThan(prima); for (const x of b.m.entita.values()) if (x.b) b.m.togli(x.id, 'uscito'); if (p.fai !== 'indossa' && p.fai !== 'incidi') pulisci(st.borsa);
  }
}
const pulisci = (borsa: (null | { id: string })[]) => borsa.forEach((o, i) => { if (o && !/^(stivali_1|pergamena_dell)/.test(o.id)) borsa[i] = null; });

function gioca(b: Banco, e: Entita, q: MissioneStoria, compagni: Entita[]) {
  const st = e.g!.stato; e.x = 0; e.z = -300; expect(missione(b, e, q.id, 'prendi').motivo, q.id).toBe('lontano'); da(b, e, q.da); expect(voci(st, b.m.mappa).some((v) => v.chi === q.da && v.che === 'da' && v.q === q)).toBe(true); expect(missione(b, e, q.id, 'prendi'), q.id).toMatchObject({ ok: true });
  const s = st.missioni!.find((x) => x.id === q.id)!; q.passi.forEach((_, k) => fai(b, e, q, k, compagni)); expect(s.pronta, q.id).toBe(true); expect(voceDi(st, q)).toMatchObject({ chi: q.a, che: 'a' }); if (e.sella) { b.sim.comando(e.id, { t: 'sella' }); b.avanza(1); }
  da(b, e, q.a); pulisci(st.borsa); const scelta = s.scelte ? { scelta: s.scelte[0] } : {}; if (s.scelte) expect(missione(b, e, q.id, 'consegna').motivo).toBe('missione.scelta'); const punti = st.puntiAbilita, r = missione(b, e, q.id, 'consegna', scelta);
  expect(r, q.id).toMatchObject({ ok: true, dati: { esperienza: Math.round(curvaDi(q.livello).expPerSalire * (q.premio.esperienza ?? 0)), aurei: q.premio.aurei ?? 0 } }); expect(st.puntiAbilita - punti).toBe(q.premio.puntiAbilita ?? 0);
  expect(missione(b, e, q.id, 'prendi').motivo).toBe('missione.gia_fatta'); return r.dati as { esperienza: number; titolo?: string; oggetti?: { id: string; quanti: number; rarita: string }[] };
}

describe('dal livello 1 al 26', () => {
  for (const classe of DATI.classi.classi.map((c) => c.id) as Classe[]) test(`${classe}: ogni missione si prende, si fa e si consegna`, () => {
    const b = banco(mappaFinta(), 11), entra = (nome: string, c: Classe) => b.m.giocatori.get(b.sim.entra({ t: 'entra', nome, classe: c, corpo: 'm', regno: 'solenne' }))!, e = entra('Prova', classe), compagni = ['A', 'B', 'C', 'D'].map((x) => entra(x, 'guerriero')), st = e.g!.stato; giorno = 0; const vero = b.m.adesso; b.m.adesso = () => vero() + giorno * 86400;
    for (const c of compagni) { b.sim.comando(e.id, { t: 'gruppo', azione: 'invita', chi: c.id } as Comando); b.sim.comando(c.id, { t: 'gruppo', azione: 'accetta', chi: e.id } as Comando); c.x = 400; c.z = 400; }
    const fatte: string[] = [], nuove: Record<number, string[]> = {};
    for (let l = 1; l <= 26; l++) {
      livella(b, e, l); if (st.cacciaFatta !== l && l > 1) { da(b, e, 'capitano'); expect(missione(b, e, 'caccia_' + l, 'prendi').ok, 'caccia ' + l).toBe(true); for (const t of DATI.cacce.cacce[l - 1]!.bersagli) for (let i = 0; i < t.quanti; i++) abbatti(b, e, t.mostro); for (const x of b.m.entita.values()) if (x.b) b.m.togli(x.id, 'uscito'); da(b, e, 'capitano'); pulisci(st.borsa); const s = st.missioni!.find((x) => x.id === 'caccia_' + l)!; expect(missione(b, e, 'caccia_' + l, 'consegna', s.scelte ? { scelta: s.scelte[0] } : {}).ok).toBe(true); }
      for (;;) { livella(b, e, l); const q = [storiaDi(st, b.m.mappa), ...incarichiDi(st, b.m.mappa)].find((x) => x && x.livello <= l); if (!q) break; const d = gioca(b, e, q, compagni); fatte.push(q.id); (nuove[l] ??= []).push(q.id);
        if (q.premio.libro) expect(voceCatalogo(d.oggetti![0]!.id).abilita).toBeTruthy(); if (q.premio.titolo) expect(st.titoli).toContain(q.premio.titolo === 'via' ? VIA[classe] : q.premio.titolo); if (q.premio.pezzi?.[0]?.rarita) expect(d.oggetti![0]!.rarita).toBe(q.premio.pezzi[0].rarita); if (q.premio.dono) expect(b.m.s.famigli).toBeTruthy(); }
    }
    expect(st.cacciaFatta).toBe(26); expect(fatte.sort()).toEqual(TUTTE.map((q) => q.id).sort());
    expect(manda(b, e, { t: 'titolo', id: 'segugio' }).ok).toBe(true); expect(e.titolo).toBe('segugio'); expect(manda(b, e, { t: 'titolo', id: 'inventato' }).motivo).toBe('missione.titolo'); expect(manda(b, e, { t: 'titolo', id: null }).ok).toBe(true); expect(e.titolo).toBeUndefined();
    // chi finisce tutto subito resta senza un incarico NUOVO solo a questi livelli (docs/29): tutti gli altri ne aprono almeno uno
    const vuoti = Array.from({ length: 26 }, (_, i) => i + 1).filter((l) => !nuove[l]); expect(vuoti).toEqual([8, 21, 23, 26]);
  }, 120_000);
  test('a ogni livello c\'è almeno un incarico aperto oltre alla caccia, per chi ne tiene in sospeso quelli dei due livelli prima', () => {
    const l = TUTTE.map((q) => q.livello); for (let k = 1; k <= 26; k++) expect(l.some((x) => x <= k && x >= k - 2), 'livello ' + k).toBe(true);
  });
  test('l\'esperienza di tutte le missioni accorcia la strada di poche ore su circa 1.180', () => {
    const ore = (v: { livello: number; quota: number }[]) => v.reduce((s, x) => s + (curvaDi(x.livello).minutiDaSolo / 60) * x.quota, 0), finoA = (l: number) => Array.from({ length: l - 1 }, (_, i) => curvaDi(i + 1).minutiDaSolo / 60).reduce((a, x) => a + x, 0), strada = finoA(100);
    const nuove = ore(TUTTE.map((q) => ({ livello: q.livello, quota: q.premio.esperienza ?? 0 }))), cacce = ore(DATI.cacce.cacce.filter((c) => c.livello <= 26).map((c) => ({ livello: c.livello, quota: 0.15 }))), fino26 = finoA(27);
    console.log({ strada, fino26, missioni: +nuove.toFixed(2), cacce: +cacce.toFixed(2), quota: +(nuove / strada * 100).toFixed(2) + '%', quota26: +(nuove / fino26 * 100).toFixed(1) + '%' }); expect(strada).toBeGreaterThan(1150); expect(nuove / strada).toBeLessThan(0.005);
    for (let k = 1; k <= 26; k++) expect(TUTTE.filter((q) => q.livello === k).reduce((s, q) => s + (q.premio.esperienza ?? 0), 0), 'livello ' + k).toBeLessThanOrEqual(0.45); // mai mezzo livello di soli incarichi
  });
});

describe('quello che non c\'è ancora non si mostra', () => {
  const mappa = (p: Partial<MappaSim>) => ({ ...banco({ ...mappaFinta(), ...p }).m.mappa });
  test('senza un luogo, un mostro o una persona la missione aspetta; con loro si apre da sola', () => {
    const tutto = mappa({}); for (const q of TUTTE) expect(siPuoFare(q, tutto), q.id).toBe(true); expect(siPuoFare(missioneScritta('borgo_cripta')!, mappa({ luoghi: [] }))).toBe(false);
    for (const [id, luogo] of TUTTE.flatMap((q) => q.passi.filter((p) => p.luogo).map((p) => [q.id, p.luogo!] as const))) expect(siPuoFare(missioneScritta(id)!, mappa({ luoghi: proposte.luoghi.filter((l) => l.id !== luogo) })), id).toBe(false);
    const senza = mappa({ png: tutto.png.filter((p) => !['stalliere', 'pescatore', 'guardia_lontana'].includes(p.id)) }); expect(TUTTE.filter((q) => !siPuoFare(q, senza)).map((q) => q.id)).toEqual(['borgo_lettera', 'borgo_lenza', 'borgo_cavallo']);
    expect(siPuoFare(missioneScritta('borgo_frecce')!, mappa({ branchi: [] }))).toBe(false);
  });
  // il primo cavallo chiede venti Arcieri Disertori, che nella valle non ci sono: la missione si prendeva e non finiva mai
  test('la prova del cavallo aspetta la mappa dei suoi mostri: nella valle né la missione né la prova cominciano', () => {
    const vera = caricaMappa('valle_lumeria'), q = missioneScritta('borgo_cavallo')!; expect(siPuoFare(q, vera)).toBe(false); expect(siPuoFare(q, { ...vera, branchi: [...vera.branchi, { mostro: 'disertore_arciere', x: 0, z: 0, raggio: 5, quanti: 5 }] })).toBe(true);
    const b = bancoVero({ png: [{ id: 'stalliere', x: 0, z: 0, dir: 0 }], branchi: [{ mostro: 'volpe_rossa', x: 300, z: 300, raggio: 2, quanti: 1 }] }), e = b.giocatore(1, 0, 25); expect(manda(b, e, { t: 'stalliere', fai: 'prova' })).toMatchObject({ ok: false, motivo: 'non_ancora' }); expect(e.g!.stato.cavalcatura?.prova).toBeUndefined();
  }, 30000);   // la valle si carica qui: a macchina carica passa i 5 s
  test('dove salire di livello: a ogni livello da 1 a 30 il gioco sa indicare un branco (al 14 non c\'è nessun mostro comune del 13 o del 14)', () => {
    const vera = caricaMappa('valle_lumeria'); for (let l = 1; l <= 30; l++) { const k = dovCacciare(vera, l); expect(k, 'livello ' + l).toBeTruthy(); expect(MOSTRI.get(k!)!.livello).toBeLessThanOrEqual(l); } expect(dovCacciare(vera, 14)).toBe('ossuto_errante'); expect(dovCacciare(vera, 9)).toBe('lupo_nero'); expect(dovCacciare({ branchi: [] }, 5)).toBeUndefined();
  });
  test('nella valle vera di oggi: l\'Atto 1 si fa tutto, e chi manca non blocca nessuno', () => {
    const vera = caricaMappa('valle_lumeria'), st = { livello: 26, storia: 0 } as never; for (const q of STORIA.filter((x) => x.atto === 1)) expect(siPuoFare(q, vera), q.id).toBe(true); expect(voci(st, vera).length).toBeGreaterThan(2);
    console.log('oggi si vedono:', TUTTE.filter((q) => siPuoFare(q, vera)).map((q) => q.id).join(' '), '| aspettano:', TUTTE.filter((q) => !siPuoFare(q, vera)).map((q) => q.id).join(' '), '| apparizioni:', apparizioniDi(vera).map((c) => c.mostro).join(' '));
  });
  test('con un punto solo e largo gli indizi si mettono attorno; i manichini si rialzano', () => {
    const p = { fai: 'segui', cosa: 'indizio', quanti: 3, luogo: 'tumulo_aperto' } as PassoStoria; expect(puntiDi({ luoghi: [{ id: 'tumulo_aperto', x: 5, z: 5, raggio: 5 }] }, p).length).toBe(3); expect(puntiDi({ luoghi: [{ id: 'manichini', x: 5, z: 5, raggio: 5 }] }, { cosa: 'manichino', quanti: 10, luogo: 'manichini' }).length).toBe(1); expect(puntiDi({}, p)).toEqual([]);
  });
});

describe('le regole di ogni missione', () => {
  const pronto = (id: string, livello: number) => { const b = banco(mappaFinta(), 3), e = b.giocatore(0, 0, livello), st = e.g!.stato; const q = missioneScritta(id)!; if (q.numero) st.storia = q.numero - 1; if (q.dopo) st.storia = missioneScritta(q.dopo)!.numero; da(b, e, q.da); expect(missione(b, e, id, 'prendi')).toMatchObject({ ok: true }); return { b, e, st, q, passo: (k = 0) => st.missioni!.find((x) => x.id === id)!.passi[k]! }; };
  const tocca = (b: Banco, e: Entita, cosa: string) => { const c = cose(b, cosa, e)[0]!; e.x = c.x + 1; e.z = c.z; b.sim.comando(e.id, { t: 'interagisci', id: c.id } as Comando); };
  test('la cassa: un colpo, la sella o la morte la rompono, e si torna a prenderla', () => {
    const { b, e, passo } = pronto('borgo_cassa', 5); va(b, e, puntiDi(b.m.mappa, missioneScritta('borgo_cassa')!.passi[0]!)[0]!); tocca(b, e, 'cassa'); expect(passo().fatti).toBe(1); b.avanza(0.6); expect(cose(b, 'cassa', e)).toEqual([]);
    const x = b.m.s.mostri.crea('lupo_grigio', e.x + 1, e.z); b.m.s.combattimento.infliggi(x, e, { coeff: 1, tipo: 'normale', sempre: true } as never); expect(passo().fatti).toBe(0); expect(b.tipo('annuncio').some((a) => a.chiave === 'missione.rotta')).toBe(true); b.avanza(0.6); expect(cose(b, 'cassa', e).length).toBe(1);
  });
  test('un trofeo non scende mai sotto il 10% e arriva sempre: ogni uccisione a vuoto alza la probabilità', () => {
    const { b, e, passo } = pronto('borgo_ossa', 13); let colpi = 0; while (passo(1).fatti < 3) { abbatti(b, e, 'ossuto_errante'); colpi++; expect(colpi).toBeLessThan(40); } expect(passo(1).vuoti ?? 0).toBe(0);
  });
  test('le galline scappano ma non escono dal loro cortile, e le vede solo chi le cerca', () => {
    const { b, e } = pronto('borgo_gallina', 2), punto = puntiDi(b.m.mappa, missioneScritta('borgo_gallina')!.passi[0]!)[0]!; va(b, e, punto); const g = cose(b, 'gallina_nera', e).sort((x, y) => Math.hypot(x.x - punto.x, x.z - punto.z) - Math.hypot(y.x - punto.x, y.z - punto.z))[0]!; expect(g.visibileA).toEqual([e.id]);
    let mosse = 0, px = g.x; for (let i = 0; i < 200; i++) { e.x = g.x + 2; e.z = g.z; b.avanza(0.1); if (g.x !== px) mosse++; px = g.x; expect(Math.hypot(g.x - punto.x, g.z - punto.z)).toBeLessThan(8.3); } expect(mosse).toBeGreaterThan(20);
  });
  test('la Pietra del Borgo: in meno di cinque, o con qualcuno caduto lì vicino, non vale', () => {
    const { b, e, passo } = pronto('borgo_pietra', 12); const rompi = (lavoro: object) => b.m.annuncia('abbattuto', { chi: e, cosa: { tipo: 'pietra', livello: 5, x: e.x, z: e.z, p: { dato: 'branco', lavoro } } as unknown as Entita });
    /* con una Caccia aperta, che è il caso di tutti, le condizioni valgono lo stesso */ e.g!.stato.missioni!.push({ id: 'caccia_13', tipo: 'caccia', livello: 13, passi: DATI.cacce.cacce[12]!.bersagli.map((x) => ({ cosa: x.mostro, fatti: 0, quanti: x.quanti })), pronta: false });
    rompi({}); expect(passo().fatti).toBe(0); expect(b.tipo('annuncio').at(-1)).toMatchObject({ chiave: 'missione.pochi' });
    for (const x of ['A', 'B', 'C', 'D']) { const c = b.giocatore(e.x, e.z, 12, x); b.sim.comando(e.id, { t: 'gruppo', azione: 'invita', chi: c.id } as Comando); b.sim.comando(c.id, { t: 'gruppo', azione: 'accetta', chi: e.id } as Comando); } b.avanza(0.1); rompi({ mortiVicini: true }); expect(passo().fatti).toBe(0); expect(b.tipo('annuncio').at(-1)).toMatchObject({ chiave: 'missione.caduto' }); rompi({}); expect(passo().fatti).toBe(1);
  });
  test('il carro torna indietro se resta solo, e riparte; l\'ombra svanisce se ci si allontana, e si può risfidare', () => {
    const s = pronto('borgo_strada', 15), via = puntiDi(s.b.m.mappa, s.q.passi[0]!); va(s.b, s.e, via[0]!); expect(cose(s.b, 'carro', s.e).length).toBe(1); s.e.x = 400; s.b.avanza(35); expect(cose(s.b, 'carro', s.e)).toEqual([]); expect(s.b.tipo('annuncio').some((a) => a.chiave === 'missione.carro_perso')).toBe(true); va(s.b, s.e, via[0]!); expect(cose(s.b, 'carro', s.e).length).toBe(1);
    const o = pronto('borgo_ombra', 20), c = puntiDi(o.b.m.mappa, o.q.passi[0]!)[0]!, ombra = () => o.b.mostri().find((m) => m.nome === 'Ombra del Maestro'); va(o.b, o.e, c); tocca(o.b, o.e, 'cerchio_ombra'); expect(ombra()).toBeTruthy(); o.e.x = c.x + 100; o.b.avanza(1); expect(ombra()).toBeUndefined(); va(o.b, o.e, c); tocca(o.b, o.e, 'cerchio_ombra'); expect(ombra()).toBeTruthy();
    const altro = o.b.giocatore(o.e.x, o.e.z, 90, 'Amico'), vita = ombra()!.vita; o.b.m.s.combattimento.infliggi(altro, ombra()!, { coeff: 5, tipo: 'normale' }); expect(ombra()!.vita).toBe(vita); // il duello è suo: nessuno può aiutare
  });
  test.each(['guerriero', 'ninja', 'eclissario', 'sciamana'] as const)('la prova della Via sulla mappa vera, dentro il Borgo: combattono solo %s e la sua Ombra, e solo nel cerchio', (classe) => {
    const M = caricaMappa('valle_lumeria'), luogo = M.luoghi!.find((l) => l.id === 'prova_via')!, chi = M.png.find((p) => p.id === 'maestro_vie')!; expect(M.sicure.some((s) => Math.hypot(luogo.x - s.x, luogo.z - s.z) < s.raggio)).toBe(true);
    const b = bancoVero(M, 5), e = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome: 'Prova', classe, corpo: 'm', regno: 'solenne' }))!, altro = b.giocatore(luogo.x + 2, luogo.z, 20, 'Curioso'); livella(b, e, 20); e.g!.stato.storia = 40; va(b, e, chi); expect(missione(b, e, 'borgo_ombra', 'prendi')).toMatchObject({ ok: true }); va(b, e, luogo); const cerchio = cose(b, 'cerchio_ombra', e)[0]!; b.sim.comando(e.id, { t: 'interagisci', id: cerchio.id } as Comando);
    const ombra = b.mostri().find((x) => x.nome === 'Ombra del Maestro')!; expect(ombra.m!.dato).toBe(missioneScritta('borgo_ombra')!.passi[0]!.ombre![classe]); const dentro = () => Math.hypot(ombra.x - luogo.x, ombra.z - luogo.z) <= luogo.raggio;
    b.eventi.length = 0; for (let k = 0; k < 40; k++) { b.avanza(0.5); e.vita = e.vitaMax; expect(dentro()).toBe(true); } const colpi = b.tipo('colpo'); expect(colpi.some((c) => c.da === ombra.id && c.a === e.id && c.danno > 0)).toBe(true); expect(colpi.some((c) => c.a === altro.id)).toBe(false);   // colpisce lui e nessun altro
    const f = b.m.s.combattimento.infliggi, uno = { coeff: 1, tipo: 'normale', senzaCritico: true } as const, vita = ombra.vita; expect(f(altro, ombra, uno)).toBe(0); expect(ombra.vita).toBe(vita); expect(f(e, ombra, uno)).toBeGreaterThan(0); expect(f(e, altro, uno)).toBe(0);
    const lupo = b.m.s.mostri.crea('lupo_grigio', e.x + 1, e.z); expect(f(e, lupo, uno)).toBe(0); b.m.togli(lupo.id, 'uscito');   // il resto del Borgo resta sicuro
    f(e, ombra, { coeff: 0, tipo: 'normale', fisso: 1e9 }); expect(e.sfida).toBeUndefined(); expect(e.g!.stato.missioni!.find((x) => x.id === 'borgo_ombra')!.passi[0]!.fatti).toBe(1);
  });
  test('dentro il Borgo chi esce dal cerchio perde la prova, e la può rifare', () => {
    const M = caricaMappa('valle_lumeria'), luogo = M.luoghi!.find((l) => l.id === 'prova_via')!, b = bancoVero(M, 5), chi = M.png.find((p) => p.id === 'maestro_vie')!, e = b.giocatore(chi.x, chi.z, 20), ombra = () => b.mostri().find((x) => x.nome === 'Ombra del Maestro'); e.g!.stato.storia = 40; va(b, e, chi); missione(b, e, 'borgo_ombra', 'prendi');
    for (let k = 0; k < 2; k++) { va(b, e, luogo); b.sim.comando(e.id, { t: 'interagisci', id: cose(b, 'cerchio_ombra', e)[0]!.id } as Comando); expect(ombra()).toBeTruthy(); expect(e.sfida).toBeTruthy(); e.x = luogo.x + luogo.raggio + 5; b.avanza(1); expect(ombra()).toBeUndefined(); expect(e.sfida).toBeUndefined(); expect(b.tipo('annuncio').at(-1)).toMatchObject({ chiave: 'missione.ombra_persa' }); }
  });
  test('i soldati arrivano al primo colpo, uno scontro per volta, e se ne vanno alla fine; niente bottino per loro', () => {
    const { b, e, passo } = pronto('storia_1_6', 13); va(b, e, { x: 250, z: -150 }); const lupo = b.m.s.mostri.crea('lupo_alfa', e.x + 3, e.z); b.m.s.combattimento.infliggi(e, lupo, { coeff: 1, tipo: 'normale', sempre: true } as never); const soldati = () => cose(b, 'soldato_borgo', e); expect(soldati().length).toBe(2); const vita = lupo.vita; b.avanza(6); expect(lupo.vita).toBeLessThan(vita); expect(soldati().length).toBe(2);
    b.m.s.combattimento.infliggi(e, lupo, { coeff: 0, tipo: 'normale', fisso: 1e9 }); expect(passo().fatti).toBe(1); b.avanza(4); expect(soldati()).toEqual([]);
  });
  test('se il Lupo Alfa della mappa è già caduto non si aspettano tre ore: ne torna uno per chi ha la missione, che conta e non lascia niente', () => {
    const { b, e, passo } = pronto('storia_1_6', 13), tana = b.m.mappa.branchi.find((x) => x.mostro === 'lupo_alfa')!, lupi = () => b.mostri().filter((x) => x.m!.dato === 'lupo_alfa' && !x.morto); va(b, e, { x: tana.x + 60, z: tana.z }); expect(lupi().length).toBe(1);
    b.m.togli(lupi()[0]!.id, 'uscito'); b.avanza(1.5); expect(lupi().length).toBe(1); const lupo = lupi()[0]!; expect(mente(lupo).soloMissione).toBe(true);
    const esp = e.g!.stato.esp, soldi = e.g!.stato.aurei; b.m.s.combattimento.infliggi(e, lupo, { coeff: 0, tipo: 'normale', fisso: 1e9 }); expect(passo().fatti).toBe(1); expect([e.g!.stato.esp, e.g!.stato.aurei]).toEqual([esp, soldi]); expect([...b.m.entita.values()].some((x) => x.b)).toBe(false);
    b.avanza(90); expect(lupi().length).toBe(0); // finita la missione non ne tornano altri
  });
  test('nella valle il Lupo Alfa lascia il suo bottino quando torna con i suoi tempi; richiamato prima per una missione, no; e anche quello della mappa', () => {
    const { b, e } = (() => { const b = banco({ ...mappaFinta(), branchi: [], apparizioni: [{ mostro: 'lupo_alfa', x: 250, z: -150, raggio: 4, quanti: 1, ricompare: 60 }] }, 3); return { b, e: b.giocatore(0, 0, 13) }; })(), st = e.g!.stato, lupi = () => b.mostri().filter((x) => x.m!.dato === 'lupo_alfa' && !x.morto);
    const batti = () => { st.storia = 5; st.missioni = [{ id: 'storia_1_6', tipo: 'storia', livello: 13, pronta: false, passi: [{ cosa: 'lupo_alfa', quanti: 1, fatti: 0 }] }]; va(b, e, { x: 280, z: -150 }); b.avanza(1); const l = lupi()[0]!, prima = st.esp + st.livello * 1e9; expect(l).toBeTruthy(); b.m.s.combattimento.infliggi(e, l, { coeff: 0, tipo: 'normale', fisso: 1e9 }); expect(st.missioni![0]!.passi[0]!.fatti).toBe(1); return st.esp + st.livello * 1e9 > prima; };
    expect(batti()).toBe(true); expect([...b.m.entita.values()].some((x) => x.b)).toBe(true); b.avanza(90); expect(batti()).toBe(false); // un minuto dopo: conta, ma non lascia niente
    for (let k = 0; k < 11; k++) { st.missioni = []; e.x = -400; b.avanza(1000); } expect(batti()).toBe(true); // dopo le sue tre ore torna intero
    const { b: c, e: g } = pronto('storia_1_6', 13), tana = c.m.mappa.branchi.find((x) => x.mostro === 'lupo_alfa')!; va(c, g, { x: tana.x + 30, z: tana.z }); const l = c.mostri().find((x) => x.m!.dato === 'lupo_alfa')!, esp = g.g!.stato.esp; expect(mente(l).soloMissione).toBeUndefined(); c.m.s.combattimento.infliggi(g, l, { coeff: 0, tipo: 'normale', fisso: 1e9 }); expect(g.g!.stato.esp + (g.g!.stato.livello - 13) * 1e9).toBeGreaterThan(esp);
  }, 60_000);
});
