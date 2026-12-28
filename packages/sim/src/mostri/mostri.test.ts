import { describe, expect, it } from 'vitest';
import { curvaDi, MOSTRI, TIPI_MOSTRO } from '@vaelora/shared';
import { banco } from '../mondo/banco.ts';
import { dist } from './comune.ts';
import { GUINZAGLIO, mente, SONNO } from './index.ts';

const branco = (mostro: string, quanti: number, x = 0, z = 0, raggio = 6) => ({ branchi: [{ mostro, x, z, raggio, quanti }] });

describe('mostri', () => {
  it('statistiche = curva del livello per moltiplicatori del tipo', () => {
    const { m } = banco();
    for (const d of MOSTRI.values()) {
      if (d.tipo === 'boss_dungeon') continue;
      const e = m.s.mostri.crea(d.id, 0, 0), c = curvaDi(d.livello).mostro, t = TIPI_MOSTRO[d.tipo]!;
      expect(e.vitaMax).toBe(Math.round(c.vita * Number(t.vita))); expect(e.attacco).toBeCloseTo(c.attacco * t.attacco); expect(e.difesa).toBe(c.difesa);
    }
  });

  it('il branco vede, insegue, attacca; oltre 40 m torna a casa e recupera la vita', () => {
    const b = banco(branco('lupo_grigio', 4)), g = b.giocatore(0, 9);
    for (let k = 0; k < 40 && !b.mostri().some((e) => mente(e).stato === 'insegue'); k++) b.avanza(0.5);   // vedono solo davanti: serve che uno si giri
    expect(b.mostri().every((e) => mente(e).stato === 'insegue')).toBe(true); b.avanza(4);
    expect(b.tipo('mossa').length).toBeGreaterThan(0);
    expect(b.tipo('colpo').some((c) => c.a === g.id && c.danno > 0)).toBe(true);
    const lupo = b.mostri()[0]!; b.m.s.combattimento.infliggi(g, lupo, { coeff: 0, tipo: 'normale', fisso: 20 });
    expect(lupo.vita).toBeLessThan(lupo.vitaMax);
    let massimo = 0;
    b.avanza(20, () => { g.z += 5.2 * 0.05; for (const e of b.mostri()) massimo = Math.max(massimo, dist(e, e.m!.casa)); });
    expect(massimo).toBeLessThan(GUINZAGLIO + 2);
    b.avanza(12);
    for (const e of b.mostri()) { expect(dist(e, e.m!.casa)).toBeLessThan(12); expect(e.vita).toBe(e.vitaMax); expect(e.m!.danni.size).toBe(0); }
  });

  it('chi insegue gira attorno ai caduti: non cammina sopra un corpo a terra e arriva lo stesso', () => {
    for (const largo of [0, 1.2]) {
      const b = banco(), g = b.giocatore(0, 0, 10), corri = b.m.s.mostri.crea('lupo_grigio', 0, 14), steso = [b.m.s.mostri.crea('lupo_grigio', largo, 7), ...(largo ? [b.m.s.mostri.crea('orso_bruno', -largo, 7)] : [])];
      b.avanza(0.6); corri.dir = Math.PI; b.m.s.combattimento.infliggi(g, corri, { coeff: 0, tipo: 'normale', fisso: 1 }); for (const c of steso) b.m.s.combattimento.infliggi(g, c, { coeff: 0, tipo: 'normale', fisso: 1e6 });
      let sotto = Infinity; b.avanza(2.8, () => { for (const c of steso) if (b.m.entita.has(c.id)) sotto = Math.min(sotto, dist(corri, c) / (corri.raggio + c.raggio)); });
      expect(steso.every((c) => c.morto)).toBe(true); expect(sotto).toBeGreaterThan(0.95); expect(dist(corri, g)).toBeLessThan(largo ? 6 : 3);
    }
    // con i caduti tutti attorno a chi gioca, chi arriva riesce comunque a colpirlo
    const b = banco(), g = b.giocatore(0, 0, 10), corri = b.m.s.mostri.crea('lupo_grigio', 0, 8), cerchio = [0, 1, 2, 3, 4].map((k) => b.m.s.mostri.crea('lupo_grigio', Math.sin(k * 1.25) * 1.4, Math.cos(k * 1.25) * 1.4)); b.avanza(0.6);
    for (const c of cerchio) b.m.s.combattimento.infliggi(g, c, { coeff: 0, tipo: 'normale', fisso: 1e6 }); b.m.s.combattimento.infliggi(g, corri, { coeff: 0, tipo: 'normale', fisso: 1 }); b.eventi.length = 0; b.avanza(2.9); expect(b.tipo('mossa').some((x) => x.chi === corri.id)).toBe(true);
  });

  it('mai più di 3 attaccanti insieme sullo stesso giocatore, e i corpi restano separati', () => {
    const b = banco(branco('volpe_famelica', 9, 0, 0, 5)), g = b.giocatore(0, 5);
    for (const e of b.mostri()) e.m!.minaccia.set(g.id, 1);
    let massimo = 0, vicini = Infinity, turni = 0; const hanno = new Set<number>();
    b.avanza(3, () => { for (const e of b.mostri()) if (mente(e).stato !== 'insegue') b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: 1 }); });
    b.avanza(25, () => {
      const att = b.mostri().filter((e) => e.azione === 'attacca'); massimo = Math.max(massimo, att.length); turni += att.length; att.forEach((e) => hanno.add(e.id));
      const l = b.mostri(); for (const p of l) for (const q of l) if (p.id < q.id) vicini = Math.min(vicini, dist(p, q));
    });
    expect(massimo).toBeLessThanOrEqual(3); expect(massimo).toBe(3); expect(turni).toBeGreaterThan(200);
    expect(hanno.size).toBeGreaterThanOrEqual(7);             // a turno, non sempre gli stessi
    expect(vicini).toBeGreaterThan(0.35);
  });

  it('dormono oltre 75 m da ogni giocatore e si svegliano quando arriva qualcuno', () => {
    const b = banco(branco('lupo_grigio', 4)), g = b.giocatore(0, SONNO + 15);
    b.avanza(3); expect(b.mostri().every((e) => mente(e).stato === 'dorme')).toBe(true);
    const prima = b.mostri().map((e) => [e.x, e.z]); b.avanza(20); expect(b.mostri().map((e) => [e.x, e.z])).toEqual(prima);
    g.z = 40; b.avanza(1); expect(b.mostri().every((e) => mente(e).stato !== 'dorme')).toBe(true);
    g.z = 200; b.avanza(1); expect(b.mostri().every((e) => mente(e).stato === 'dorme')).toBe(true);
  });

  it('muoiono, spariscono e ricompaiono dopo il tempo dei dati', () => {
    const b = banco(branco('volpe_famelica', 1)), g = b.giocatore(0, 8, 2), e = b.mostri()[0]!;
    b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: 9999 });
    expect(e.morto).toBe(true); expect(b.tipo('caduto').some((c) => c.chi === e.id)).toBe(true);
    b.avanza(4); expect(b.mostri().length).toBe(0);
    b.avanza(TIPI_MOSTRO.veloce!.ricomparsa - 2); expect(b.mostri().length).toBe(0);
    b.avanza(3); expect(b.mostri().length).toBe(1); expect(b.mostri()[0]!.id).not.toBe(e.id);
  });

  it('non entrano mai nella zona sicura e lasciano perdere chi ci si rifugia', () => {
    const b = banco({ sicure: [{ x: 0, z: 0, raggio: 20 }], ...branco('lupo_grigio', 4, 0, 34, 6) }), g = b.giocatore(0, 24);
    let minimo = Infinity; const guarda = () => { for (const e of b.mostri()) minimo = Math.min(minimo, Math.hypot(e.x, e.z)); };
    b.avanza(5, guarda); expect(b.mostri().some((e) => mente(e).stato === 'insegue')).toBe(true);
    g.z = 17; b.avanza(10, guarda);
    expect(minimo).toBeGreaterThanOrEqual(20); expect(b.mostri().every((e) => mente(e).bersaglio !== g.id)).toBe(true);
  });

  it('minaccia: attacca chi fa più danno, le cure contano la metà, la provocazione vince', () => {
    const b = banco(), e = b.m.s.mostri.crea('orso_bruno', 0, 0), t = b.giocatore(2.5, 0, 8, 'Uno'), d = b.giocatore(-2.5, 0, 8, 'Due'), c = b.giocatore(0, 3, 8, 'Tre');
    const colpo = (da: typeof t, q: number) => b.m.s.combattimento.infliggi(da, e, { coeff: 0, tipo: 'normale', fisso: q });
    b.avanza(0.6); colpo(t, 10); colpo(d, 30); b.avanza(3); expect(mente(e).bersaglio).toBe(d.id);
    b.m.s.combattimento.effetto(e, { id: 'provocazione', durata: 4, da: t }); b.avanza(3); expect(mente(e).bersaglio).toBe(t.id);
    b.avanza(3); expect(mente(e).bersaglio).toBe(d.id);
    b.m.annuncia('cura', { da: c, a: d, quanta: 100 }); expect(e.m!.minaccia.get(c.id)).toBe(50);
  });

  it('volpe rossa: pacifica, al primo colpo scappa 2 s poi torna', () => {
    const b = banco(branco('volpe_rossa', 1, 0, 0, 1)), g = b.giocatore(0, 3, 2), e = b.mostri()[0]!;
    b.avanza(5); expect(['riposo', 'giro']).toContain(mente(e).stato);
    const d0 = dist(e, g); b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: 5 }); b.avanza(1.8);
    expect(dist(e, g)).toBeGreaterThan(d0 + 4); b.avanza(5); expect(mente(e).stato).toBe('insegue'); expect(dist(e, g)).toBeLessThan(4);
  });

  it('cinghiale: carica annunciata da una linea 0,8 s prima, lo zannuto due volte', () => {
    for (const [id, volte] of [['cinghiale', 1], ['cinghiale_zannuto', 2]] as const) {
      const b = banco(), g = b.giocatore(0, 7, 5), e = b.m.s.mostri.crea(id, 0, 0, { bersaglio: g.id }); mente(e).prossimaSpeciale = 0;
      b.avanza(5); const linee = b.eventi.filter((x) => x.ev.t === 'pericolo');
      expect(linee.length).toBe(volte);
      const p = linee[0]!.ev as Extract<(typeof linee)[0]['ev'], { t: 'pericolo' }>; expect(p.forma.tipo).toBe('linea'); expect(p.durata).toBe(0.8);
      const colpo = b.eventi.find((x) => x.ev.t === 'colpo' && x.ev.a === g.id)!; expect(colpo.ora).toBeGreaterThan(linee[0]!.ora + 0.8);
    }
  });

  it('orso: cerchio di 2 m; chi esce in tempo non viene preso', () => {
    const b = banco(), g = b.giocatore(0, 2.5, 8), e = b.m.s.mostri.crea('orso_bruno', 0, 0, { bersaglio: g.id }); mente(e).prossimaSpeciale = 0;
    b.avanza(3, () => { if (b.tipo('pericolo').length) g.z = 9; });
    const p = b.tipo('pericolo')[0]!; expect(p.forma).toEqual({ tipo: 'cerchio', raggio: 2 }); expect(b.tipo('colpo').filter((c) => c.mossa === 'attacca2' && c.da === e.id).length).toBe(0);
  });

  it('lupo famelico: ulula una volta e chiama il branco vicino', () => {
    const b = banco({ branchi: [{ mostro: 'lupo_famelico', x: 0, z: 0, raggio: 3, quanti: 5 }, { mostro: 'lupo_grigio', x: 0, z: -24, raggio: 2, quanti: 4 }] }); b.giocatore(0, 9, 7);
    b.avanza(5); expect(b.tipo('mossa').some((x) => x.mossa === 'ululato')).toBe(true);
    expect(b.mostri().filter((e) => e.modello === 'lupo_grigio' && mente(e).stato === 'insegue').length).toBe(4);
  });

  it('scheletri: si rialza una volta al 25%, arciere a distanza, guardiano con lo scudo', () => {
    const b = banco(), g = b.giocatore(0, 3, 12), e = b.m.s.mostri.crea('ossuto_errante', 0, 0);
    const uccidi = () => b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: 9999 });
    uccidi(); b.avanza(1); expect(e.morto).toBe(true); expect(b.tipo('esperienza').length).toBe(0);
    b.avanza(1.5); expect(e.morto).toBe(false); expect(e.vita / e.vitaMax).toBeCloseTo(0.25, 1); expect(b.tipo('rialzato').length).toBe(1);
    uccidi(); expect(b.tipo('esperienza').length).toBe(1); b.avanza(4); expect(b.m.entita.has(e.id)).toBe(false);

    const a = b.m.s.mostri.crea('arciere_osso', 40, 0, { bersaglio: g.id }); g.x = 40; g.z = 9; b.avanza(8);
    expect(dist(a, g)).toBeGreaterThan(6); expect(dist(a, g)).toBeLessThan(14); expect(b.tipo('colpo').some((c) => c.da === a.id)).toBe(true);
    b.m.togli(a.id, 'uscito');

    const s = b.m.s.mostri.crea('guardiano_osso', 0, 0); s.dir = 0; g.x = 0; g.z = 2; const c = { coeff: 1, tipo: 'normale' as const, senzaCritico: true };
    const fronte = b.m.s.combattimento.infliggi(g, s, c); g.z = -2; const dietro = b.m.s.combattimento.infliggi(g, s, c);
    expect(fronte / dietro).toBeCloseTo(0.5, 1);
  });

  it('Lupo Alfa: balzo annunciato, al 60% e al 30% chiama 4 lupi', () => {
    const b = banco(), g = b.giocatore(0, 7, 15), e = b.m.s.mostri.crea('lupo_alfa', 0, 0, { bersaglio: g.id }); mente(e).prossimaSpeciale = 0;
    b.avanza(3); expect(b.tipo('pericolo').length).toBeGreaterThan(0); expect(b.mostri().length).toBe(1);
    e.vita = e.vitaMax * 0.59; b.avanza(4); expect(b.mostri().length).toBe(5);
    e.vita = e.vitaMax * 0.29; b.avanza(4); expect(b.mostri().length).toBe(9);
  });

  it('Vecchio Squarcio ruggisce a metà vita e rallenta, il Lupo Maledetto avvelena per 4 s', () => {
    const b = banco(), g = b.giocatore(0, 3, 10), e = b.m.s.mostri.crea('vecchio_squarcio', 0, 0, { bersaglio: g.id }), ha = (id: string) => b.tipo('effetto').filter((x) => x.su === g.id && x.id === id && x.attivo);
    b.avanza(3); expect(ha('rallentamento').length).toBe(0); e.vita = e.vitaMax * 0.49; b.avanza(4); expect(ha('rallentamento').length).toBe(1); b.m.togli(e.id, 'uscito');
    b.m.s.mostri.crea('lupo_maledetto', 0, 0, { bersaglio: g.id }); b.avanza(6); expect(ha('veleno')[0]!.durata).toBe(4); expect(b.tipo('colpo').some((c) => c.tipo === 'dot' && c.a === g.id)).toBe(true);
  });

  it('un mostro stordito interrompe la carica', () => {
    const b = banco(), g = b.giocatore(0, 8, 5), e = b.m.s.mostri.crea('cinghiale', 0, 0, { bersaglio: g.id }); mente(e).prossimaSpeciale = 0;
    for (let k = 0; k < 60 && !mente(e).corsa; k++) b.avanza(0.05); expect(mente(e).corsa).toBeTruthy();
    b.m.s.combattimento.effetto(e, { id: 'stordimento', durata: 1.5, da: g }); b.avanza(0.1); const z = e.z; expect(mente(e).corsa).toBeNull(); b.avanza(1); expect(Math.abs(e.z - z)).toBeLessThan(0.1);
  });

  it('stesso seme, stessa partita', () => {
    const gioca = (seme: number) => {
      const b = banco({ branchi: [{ mostro: 'lupo_famelico', x: 0, z: 0, raggio: 10, quanti: 7 }, { mostro: 'cinghiale', x: 15, z: 0, raggio: 10, quanti: 6 }] }, seme), g = b.giocatore(0, 12, 7);
      b.avanza(20, () => { const e = b.m.vicine(g.x, g.z, 3, 'mostro')[0]; if (e && b.m.passo % 10 === 0) b.m.s.combattimento.infliggi(g, e, { coeff: 1, tipo: 'normale' }); });
      return JSON.stringify([b.eventi.map((x) => x.ev), b.mostri().map((e) => [e.id, e.x, e.z, e.vita])]);
    };
    const a = gioca(3); expect(gioca(3)).toBe(a); expect(gioca(4)).not.toBe(a);
  });
});

describe('sorprese tra i branchi', () => {
  it('Dorato: scappa 20 s seminando Aurei e poi sparisce; preso, vale 30 mostri', () => {
    const b = banco(), g = b.giocatore(0, 5, 5); let e = b.m.s.mostri.crea('lupo_grigio', 0, 0, { sorpresa: 'dorato' });
    b.avanza(8); expect(mente(e).stato).toBe('scappa'); expect(dist(e, g)).toBeGreaterThan(15);
    expect([...b.m.entita.values()].filter((x) => x.tipo === 'bottino').length).toBeGreaterThan(3); b.avanza(14); expect(b.m.entita.has(e.id)).toBe(false);
    const normale = b.m.s.mostri.crea('lupo_grigio', 0, 0); e = b.m.s.mostri.crea('lupo_grigio', 0, 0, { sorpresa: 'dorato' }); expect(e.m!.moltEsp).toBe(normale.m!.moltEsp * 30);
  });
  it('Antico: forza da élite, una mossa in più', () => {
    const b = banco(), g = b.giocatore(0, 3, 5), n = b.m.s.mostri.crea('lupo_grigio', 80, 0), e = b.m.s.mostri.crea('lupo_grigio', 0, 0, { sorpresa: 'antico', bersaglio: g.id });
    expect(e.vitaMax).toBe(curvaDi(5).mostro.vita * Number(TIPI_MOSTRO.elite!.vita)); expect(e.vitaMax).toBeGreaterThan(n.vitaMax * 7); b.avanza(10); expect(b.tipo('pericolo').length).toBeGreaterThan(0);
  });
});

describe('sorprese, seconda parte', () => {
  it('Portatore: si vede che cosa porta, e cade proprio quello', () => {
    const b = banco(), g = b.giocatore(0, 5, 5), e = b.m.s.mostri.crea('lupo_grigio', 0, 0, { sorpresa: 'portatore' }), id = e.aspetto!.arma!; expect(e.rarita).toBe('fine');
    b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: 1e6 }); expect([...b.m.entita.values()].some((x) => x.b?.oggetto?.id === id && x.b.oggetto.rarita === 'fine' && x.b.di.includes(g.id))).toBe(true);
  });
  it('Smarrito: guida chi lo segue fino a un tesoro, si ferma se resta solo, attaccato scappa', () => {
    const b = banco(), g = b.giocatore(0, 5, 5), e = b.m.s.mostri.crea('volpe_rossa', 0, 0, { sorpresa: 'smarrito' }); expect(e.ostile).toBe(false);
    b.avanza(1.5); expect(mente(e).stato).toBe('guida'); g.x = 60; b.avanza(0.1); const fermo = [e.x, e.z]; b.avanza(2); expect(dist(e, { x: fermo[0]!, z: fermo[1]! })).toBeLessThan(0.3);
    b.avanza(25, () => { if (b.m.entita.has(e.id)) { g.x = e.x + 3; g.z = e.z; } }); expect(b.m.entita.has(e.id)).toBe(false); expect(b.tipo('annuncio').map((x) => x.chiave)).toEqual(['sorpresa.smarrito', 'sorpresa.tesoro']);
    const f = b.m.s.mostri.crea('volpe_rossa', g.x + 5, g.z, { sorpresa: 'smarrito' }); b.avanza(1); b.m.s.combattimento.infliggi(g, f, { coeff: 0, tipo: 'normale', fisso: 1 }); b.avanza(0.2); expect(mente(f).stato).toBe('scappa');
  });
  it('Antico: il forziere tira il bottino cinque volte', () => {
    const volte = (sorpresa?: 'antico') => { const b = banco(), g = b.giocatore(0, 5, 5), e = b.m.s.mostri.crea('lupo_grigio', 0, 0, sorpresa && { sorpresa }); let n = 0; const vero = b.m.s.oggetti.bottinoDi; b.m.s.oggetti.bottinoDi = (c, di) => { n++; vero(c, di); }; b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: 1e6 }); return n; };
    expect(volte()).toBe(1); expect(volte('antico')).toBe(5);
  });
  it('Lupo Nero: di notte corre il 20% in più', () => {
    const strada = (ora: number) => { const b = banco(); b.m.passo = ora * 20; b.sim.passo(); const g = b.giocatore(0, 30, 9), e = b.m.s.mostri.crea('lupo_nero', 0, 0, { bersaglio: g.id }); b.avanza(0.5); const z = e.z; b.avanza(2); return e.z - z; };
    expect(strada(80 * 60) / strada(10 * 60)).toBeCloseTo(1.2, 1);
  });
  it.each([['lupo_grigio', 0.55, 0.35], ['cinghiale', 0.45, 0.385], ['orso_bruno', 0.65, 0.56]] as const)('GR4: in mischia i corpi di %s non entrano uno nell\'altro né nel giocatore', (id, lungo, largo) => {
    const b = banco(branco(id, 6, 0, 0, 5)), g = b.giocatore(0, 3, 40); g.vita = g.vitaMax = 1e7;
    for (const e of b.mostri()) b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: 1 });
    b.avanza(4); const capi = (e: { x: number; z: number; dir: number }) => [-1, 1].map((k) => ({ x: e.x + Math.sin(e.dir) * lungo * k, z: e.z + Math.cos(e.dir) * lungo * k }));
    let casi = 0, brutti = 0, addosso = 0;
    b.avanza(20, () => { const l = b.mostri().filter((e) => !mente(e).corsa); for (const [i, e] of l.entries()) { casi++; if (capi(e).some((p) => dist(p, g) < largo + g.raggio - 0.05)) addosso++; if (l.some((f, j) => j > i && capi(e).some((p) => capi(f).some((q) => dist(p, q) < largo * 2 - 0.05)))) brutti++; } });
    expect(casi).toBeGreaterThan(1500); expect(brutti / casi).toBeLessThan(0.03); expect(addosso / casi).toBeLessThan(0.03);
  });

  it('le bestie mostrano una clip per il secondo morso e un\'altra per la mossa annunciata, con i secondi di sempre', () => {
    for (const id of ['lupo_grigio', 'volpe_famelica', 'cinghiale', 'orso_bruno', 'iena_cinerea']) {
      const b = banco(), g = b.giocatore(0, 0, 10), e = b.m.s.mostri.crea(id, 0, 2.2); let n = 0; b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: 1 });
      b.avanza(60, () => { g.vita = g.vitaMax; e.vita = e.vitaMax; if (++n % 200 === 0) { g.x = e.x; g.z = e.z - 8; } });   // ogni tanto si allontana: la carica vuole spazio
      const mosse = b.tipo('mossa').filter((x) => x.chi === e.id), morsi = mosse.filter((x) => x.mossa !== 'attacca2'); expect(new Set(morsi.map((x) => x.mossa))).toEqual(new Set(['attacca1', 'attacca3']));
      for (const x of morsi) { expect(x.durata).toBe(0.9); expect(x.impatti).toEqual([0.42]); }
      for (const x of mosse) if (x.mossa === 'attacca2') expect(x.impatti[0]).toBeGreaterThanOrEqual(0.8);
      expect(mosse.some((x) => x.mossa === 'attacca2')).toBe(id === 'cinghiale' || id === 'orso_bruno');
    }
  });
});
