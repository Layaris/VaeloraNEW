// La Cripta di Lumeria: la porta, il Sigillo, le tre sale, le cadute, il forziere, i rientri. Tutto con la simulazione vera.
import { describe, expect, it } from 'vitest';
import { caricaMappa, cripta as LUOGO, MAPPA_CRIPTA } from '@vaelora/mappe';
import { type Evento, PASSO } from '@vaelora/protocol';
import { CRIPTA_DATI, curvaDi, NUMERI_CRIPTA as N, RARI_CRIPTA, SIGILLO_CRIPTA, voceCatalogo } from '@vaelora/shared';
import type { Entita, Salvataggio } from '../nucleo.ts';
import { mente } from '../mostri/index.ts';
import { conta } from '../oggetti/borsa.ts';
import { creaSimulazione, type Simulazione } from '../simulazione.ts';
import { bigliettoDi, fuoriDa, puoEntrare, scala } from './index.ts';
import { ADESSO, giocaCripta, salvatoPer } from './squadra.ts';

const PORTA = { x: 436, z: -421 };
interface Prova { sim: Simulazione; eventi: Evento[]; passa: { chi: Entita; verso: string }[]; vai(s: number, ogni?: () => void): void }
function apri(mappa: string, seme = 5, inizio = ADESSO, canale?: number): Prova {
  const valle = mappa !== MAPPA_CRIPTA, sim = creaSimulazione({ mappa: valle ? { ...caricaMappa(mappa), branchi: [], covi: [], apparizioni: [], pietre: [] } : caricaMappa(mappa), seme, inizio, ...(canale && { canale }) }), eventi: Evento[] = [], passa: Prova['passa'] = [], vero = sim.mondo.manda;
  sim.mondo.manda = (e, a) => { eventi.push(e); vero(e, a); }; sim.mondo.quando('passa', (p) => passa.push(p));
  return { sim, eventi, passa, vai(s, ogni) { for (let k = Math.round(s / PASSO); k > 0; k--) { sim.passo(); ogni?.(); } } };
}
const entra = (p: Prova, nome: string, s: Salvataggio, dove?: { x: number; z: number }) => { const e = p.sim.mondo.giocatori.get(p.sim.entra({ t: 'entra', nome, classe: s.stato.classe, corpo: 'm', regno: 'solenne' }, s))!; if (dove) { e.x = dove.x; e.z = dove.z; } return e; };
const senza = (s: Salvataggio) => { delete (s.extra.oggetti as any).cripta; return s; };
const nuovo = (nome: string, livello = 20, via = 'via_lama') => senza(salvatoPer(via, livello, nome));
const cmd = (p: Prova, e: Entita, azione: any, op: string, altro = {}) => p.sim.comando(e.id, { t: 'cripta', op, azione, ...altro }), esito = (p: Prova, op: string) => p.eventi.filter((e) => e.t === 'esito' && e.op === op).at(-1) as any;
const stato = (p: Prova) => (p.eventi.filter((e) => e.t === 'cripta' && e.stato).at(-1) as any).stato, dentro = (nome: string, o = {}, seme = 5) => { const p = apri(MAPPA_CRIPTA, seme), e = entra(p, nome, salvatoPer('via_lama', 20, nome, o)); return { p, e }; };
const mostri = (p: Prova, dato?: string) => [...p.sim.mondo.entita.values()].filter((e) => e.tipo === 'mostro' && !e.morto && (!dato || e.modello === dato));
const abbatti = (p: Prova, e: Entita, x: Entita) => { for (let k = 0; k < 30 && !x.morto; k++) p.sim.mondo.s.combattimento.infliggi(e, x, { coeff: 0, tipo: 'normale', fisso: 1e7 }); };
/** ripulisce una sala dopo l'altra fino a `sala` */
function fino(p: Prova, e: Entita, sala: number) { for (let k = 0; k < 400 && stato(p).sala < sala; k++) { for (const x of mostri(p)) abbatti(p, e, x); p.vai(0.5); } }

describe('la porta della Cripta', () => {
  it('senza Sigillo non si apre; il capo ne paga uno solo per tutti ed esce per ultimo', () => {
    const p = apri('valle_lumeria', 5, ADESSO, 3), a = entra(p, 'Aldo', nuovo('Aldo'), PORTA), b = entra(p, 'Bice', nuovo('Bice'), { x: PORTA.x + 3, z: PORTA.z }), m = p.sim.mondo;
    p.sim.comando(a.id, { t: 'gruppo', azione: 'invita', chi: b.id }); p.sim.comando(b.id, { t: 'gruppo', azione: 'accetta', chi: a.id }); cmd(p, a, 'guarda', 'g');
    const porta = (p.eventi.at(-1) as any).porta; expect(porta).toMatchObject({ capo: true, sigilli: 0, puo: false, motivo: 'cripta.sigillo' }); expect(porta.chi.map((x: any) => x.pronto)).toEqual([true, true]);
    cmd(p, a, 'apri', '1'); expect(esito(p, '1').motivo).toBe('cripta.sigillo'); expect(p.passa.length).toBe(0);
    m.s.oggetti.dai(a, m.s.oggetti.crea(SIGILLO_CRIPTA, { quanti: 2 })); m.s.oggetti.dai(b, m.s.oggetti.crea(SIGILLO_CRIPTA)); cmd(p, b, 'apri', '2'); expect(esito(p, '2').motivo).toBe('gruppo.non_capo');
    cmd(p, a, 'apri', '3'); cmd(p, a, 'apri', '3'); expect(esito(p, '3').ok).toBe(true); expect(conta(a.g!.stato.borsa, SIGILLO_CRIPTA)).toBe(1); expect(conta(b.g!.stato.borsa, SIGILLO_CRIPTA)).toBe(1);
    expect(p.passa.map((x) => x.chi.nome)).toEqual(['Bice', 'Aldo']); expect(new Set(p.passa.map((x) => x.verso)).size).toBe(1); expect(p.passa[0]!.verso).toMatch(/^cripta_lumeria\/\d{15}$/);
    const id = p.passa[0]!.verso.split('/')[1]!; for (const e of [b, a]) { const s = p.sim.esci(e.id)!; expect(puoEntrare(s, id, ADESSO)).toBe(true); expect(puoEntrare(s, '999', ADESSO)).toBe(false); expect(puoEntrare(s, id, ADESSO + 41 * 60)).toBe(false); expect(fuoriDa(bigliettoDi(s))).toBe('valle_lumeria/3'); }
  });
  it('livello, distanza e numero di persone', () => {
    const p = apri('valle_lumeria'), m = p.sim.mondo, g = ['Aldo', 'Bice', 'Carlo', 'Dina', 'Elio'].map((n, i) => entra(p, n, nuovo(n, i === 1 ? 17 : 20), { x: PORTA.x + i, z: PORTA.z })), a = g[0]!; m.s.oggetti.dai(a, m.s.oggetti.crea(SIGILLO_CRIPTA));
    for (const x of g.slice(1)) { p.sim.comando(a.id, { t: 'gruppo', azione: 'invita', chi: x.id }); p.sim.comando(x.id, { t: 'gruppo', azione: 'accetta', chi: a.id }); } cmd(p, a, 'apri', '1'); expect(esito(p, '1').motivo).toBe('cripta.troppi');
    p.sim.comando(g[4]!.id, { t: 'gruppo', azione: 'esci' }); g[2]!.x -= 60; cmd(p, a, 'apri', '2'); expect(esito(p, '2').ok).toBe(true); expect(p.passa.map((x) => x.chi.nome)).toEqual(['Dina', 'Aldo']);
    // chi era lontano ha il biglietto e può raggiungerli; chi non ha il livello no
    cmd(p, g[2]!, 'rientra', '3'); expect(esito(p, '3').motivo).toBe('lontano'); g[2]!.x = PORTA.x; cmd(p, g[2]!, 'rientra', '4'); expect(p.passa.at(-1)).toMatchObject({ chi: g[2], verso: p.passa[0]!.verso }); cmd(p, g[1]!, 'rientra', '5'); expect(esito(p, '5').motivo).toBe('cripta.chiusa');
  });
  it('fuori si riappare alla porta, con l\'Eco lasciato dentro ai propri piedi, e dopo dieci minuti non si rientra', () => {
    const { p, e } = dentro('Aldo'); e.g!.stato.esp = 5000; e.vita = 1; p.vai(1); const x = mostri(p)[0]!; p.sim.mondo.s.combattimento.infliggi(x, e, { coeff: 0, tipo: 'normale', fisso: 1e6 }); expect(e.morto).toBe(true); const s = p.sim.esci(e.id)!, b = bigliettoDi(s)!; expect(b.via).toBeGreaterThanOrEqual(ADESSO); expect(b.dentro).toBe(true);
    const v = apri('valle_lumeria', 5, ADESSO + 60), f = entra(v, 'Aldo', s); expect([f.x, f.z]).toEqual([436, -421]); expect((v.sim.salva(f.id)!.extra.eco as any)).toMatchObject({ x: 436, z: -421 }); expect(puoEntrare(v.sim.salva(f.id), '1', ADESSO + 60)).toBe(true); expect(puoEntrare(v.sim.salva(f.id), '1', b.via! + 601)).toBe(false);
  });
});

/** secondi perché un capo a sala vuota aspetti, torni a posto e guarisca */ const TORNA = N.proposte.attesaVuota + 5;
describe('le tre sale', () => {
  it('Ossari: tre gruppi da cinque a ondate; finiti tutti si apre la porta e arriva il Custode', () => {
    const { p, e } = dentro('Aldo'); expect(mostri(p).length).toBe(N.ossari.gruppi * N.ossari.schiera.length); expect(stato(p).gruppi.every((g: any) => g.ondate === N.ossari.ondate[0])).toBe(true); expect(p.sim.mondo.mappa.ostacoli.length).toBe(LUOGO.ostacoliCripta(LUOGO.chiuse(0)).length); expect(p.sim.salva(e.id)!.extra.oggetti).toMatchObject({ cripta: { sala: 0 } });
    fino(p, e, 1); expect(stato(p)).toMatchObject({ sala: 1, aperte: 1, scudo: { colpi: 10, su: 10 } }); expect(p.sim.mondo.mappa.ostacoli.length).toBe(LUOGO.ostacoliCripta(LUOGO.chiuse(1)).length); expect(mostri(p).map((x) => x.modello)).toEqual(['custode_cripta']); expect(bigliettoDi(p.sim.salva(e.id))!.sala).toBe(1);
  });
  it('Custode: dieci colpi rompono lo scudo, i veleni non contano, e poi si riforma', () => {
    const { p, e } = dentro('Aldo', { sala: 1 }), c = mostri(p)[0]!, C = p.sim.mondo.s.combattimento, colpo = (tipo: 'normale' | 'dot' = 'normale') => C.infliggi(e, c, { coeff: 0, tipo, fisso: 10 }); expect(c.vitaMax).toBe(Math.round(curvaDi(23).mostro.vita * 8 * N.custode.vita * scala(1)));
    colpo('dot'); for (let k = 0; k < 9; k++) expect(colpo()).toBe(0); p.vai(0.1); expect(stato(p).scudo.colpi).toBe(1); expect(colpo()).toBe(0); expect(colpo()).toBe(10); const visti = p.eventi.filter((x) => x.t === 'colpo' && x.a === c.id && x.da === e.id) as any[]; expect(visti.filter((x) => x.parato && x.tipo === 'mancato').length).toBe(10); expect(visti.at(-1).parato).toBeUndefined(); mente(c).stato = 'insegue'; c.m!.minaccia.set(e.id, 5);
    e.x = c.x; e.z = c.z + 4; let t = 0; p.vai(N.custode.riforma + 1, () => { e.vita = e.vitaMax; if (!t && c.effetti.some((f) => f.id === 'scudo_runico')) t = p.sim.mondo.ora; }); expect(t).toBeGreaterThan(N.custode.riforma - 0.1); expect(colpo()).toBe(0);
  });
  it('Re: colpo a terra di 5 metri con 1,15 s, tre servi al 66% e al 33%, furia sotto il 25%', () => {
    const { p, e } = dentro('Aldo', { sala: 2 }), re = mostri(p)[0]!; expect(re.modello).toBe('re_sepolto'); expect(re.vitaMax).toBe(Math.round(curvaDi(25).vitaBossPerGiocatore * 4 * scala(1))); e.x = 0; e.z = re.z + 3; const vivo = () => { e.vita = e.vitaMax; e.g!.stato.vita = e.vitaMax; };
    p.sim.mondo.s.combattimento.infliggi(e, re, { coeff: 0, tipo: 'normale', fisso: 1 }); p.vai(12, vivo); const c = p.eventi.find((x) => x.t === 'pericolo') as any; expect(c.forma).toEqual({ tipo: 'cerchio', raggio: 5 }); expect(c.durata).toBeCloseTo(1.15); expect(p.eventi.some((x) => x.t === 'mossa' && x.mossa === 'attacca2' && x.durata < 1.5)).toBe(false);
    const porta = (q: number) => { re.vita = re.vitaMax * q; p.vai(4, vivo); }; porta(0.7); expect(mostri(p, 'ossuto_cripta').length).toBe(0); porta(0.65); expect(mostri(p, 'ossuto_cripta').length).toBe(3); porta(0.32); expect(mostri(p, 'ossuto_cripta').length).toBe(6); expect(stato(p).furia).toBeUndefined();
    const prima = p.sim.mondo.s.combattimento.velocita(re); porta(0.24); expect(stato(p).furia).toBe(true); expect(re.effetti.find((f) => f.id === 'coraggio')?.stat).toEqual({ attacco: 0.25, corsa: 0.3 }); expect(p.sim.mondo.s.combattimento.velocita(re) / prima).toBeCloseTo(1.3, 2); expect(p.eventi.some((x) => x.t === 'mossa' && x.mossa === 'furia')).toBe(true);
  });
  it('il Re raggiunge chi si mette dietro i pilastri e i sarcofagi, e non torna indietro guarito', () => {
    for (const [x, z] of [[-14.4, -36], [14.4, -34], [-13.5, -39]] as const) { const { p, e } = dentro('Aldo', { sala: 2 }), re = mostri(p)[0]!; e.x = x; e.z = z; p.sim.mondo.s.combattimento.infliggi(e, re, { coeff: 0, tipo: 'normale', fisso: 5000 }); const vita = re.vita; let vicino = 99; p.vai(12, () => { e.vita = e.vitaMax; e.x = x; e.z = z; vicino = Math.min(vicino, Math.hypot(re.x - x, re.z - z)); }); expect(vicino, `${x} ${z}`).toBeLessThan(3.6); expect(re.vita).toBe(vita); }
  });
  // tutti e due i capi: [sala del biglietto, un punto della soglia fuori dalla sala]
  const SOGLIE = [[1, { x: 0, z: 9 }], [2, { x: 0, z: -18.8 }]] as const, sana = (...l: Entita[]) => { for (const x of l) x.vita = x.vitaMax; }, R = (sala: 1 | 2) => LUOGO.SALE[sala].stanza;
  it('il capo non esce dalla sua sala: se chi insegue esce, passa a un altro che è dentro e non guarisce', () => {
    for (const [sala, soglia] of SOGLIE) {
      const { p, e } = dentro('Aldo', { sala }), b = entra(p, 'Bice', salvatoPer('via_scudo', 20, 'Bice', { sala })), c = mostri(p)[0]!, q = R(sala); p.vai(1); delete c.difende; let A = { x: 0, z: c.z + 4 }; const B = { x: 5, z: c.z - 3 }; let fuori = 0;
      const tieni = () => { sana(e, b); Object.assign(e, A); Object.assign(b, B); if (c.z > q.z1 || c.z < q.z0) fuori++; }; tieni(); p.sim.mondo.s.combattimento.infliggi(e, c, { coeff: 0, tipo: 'normale', fisso: 300 }); p.vai(2, tieni); expect(mente(c).bersaglio).toBe(e.id);
      const vita = c.vita; A = { ...soglia }; let casa = 0; p.vai(12, () => { tieni(); if (mente(c).stato === 'ritorno') casa++; }); expect(mente(c).bersaglio, `sala ${sala}`).toBe(b.id); expect([casa, fuori, c.vita]).toEqual([0, 0, vita]);
      // scappa anche il secondo, molto più in là: adesso sì, torna a casa e guarisce
      Object.assign(B, { x: 0, z: 30 }); p.vai(TORNA, tieni); expect(c.vita).toBe(c.vitaMax); expect(Math.hypot(c.x - c.m!.casa.x, c.z - c.m!.casa.z)).toBeLessThan(7); expect(fuori).toBe(0);
    }
  });
  it('chi tira dalla soglia, con la sala vuota, non lo consuma: torna a casa e guarisce', () => {
    for (const [sala, soglia] of SOGLIE) { const { p, e } = dentro('Aldo', { sala }), c = mostri(p)[0]!, q = R(sala); p.vai(1); delete c.difende; let k = 0, minima = c.vitaMax; p.vai(40, () => { sana(e); Object.assign(e, soglia); if (k++ % 20 === 0) p.sim.mondo.s.combattimento.infliggi(e, c, { coeff: 0, tipo: 'normale', fisso: c.vitaMax * 0.05 }); minima = Math.min(minima, c.vita); expect(c.z).toBeLessThanOrEqual(q.z1); }); expect(minima / c.vitaMax, `sala ${sala}`).toBeGreaterThan(0.85); p.vai(3, () => Object.assign(e, soglia)); expect(c.vita).toBe(c.vitaMax); }
  });
  it('una schivata oltre la porta non annulla lo scontro, e un passo fuori il capo ci arriva ancora', () => {
    for (const [sala, soglia] of SOGLIE) { const { p, e } = dentro('Aldo', { sala }), c = mostri(p)[0]!, q = R(sala); p.vai(1); delete c.difende; let A: { x: number; z: number } = { x: 0, z: q.z1 - 1.5 }; const tieni = () => { sana(e); Object.assign(e, A); }; tieni(); p.sim.mondo.s.combattimento.infliggi(e, c, { coeff: 0, tipo: 'normale', fisso: 300 }); p.vai(5, tieni); const vita = c.vita; expect(vita).toBeLessThan(c.vitaMax);
      A = { ...soglia }; p.vai(2, tieni); expect(mente(c).stato).toBe('insegue'); A = { x: 0, z: q.z1 + 1.4 }; let presi = 0; p.vai(12, () => { if (e.vita < e.vitaMax) presi++; tieni(); }); expect(presi, `sala ${sala}`).toBeGreaterThan(0); expect(c.vita).toBe(vita); expect(c.z).toBeLessThanOrEqual(q.z1); A = { ...soglia }; p.vai(TORNA, tieni); expect(c.vita).toBe(c.vitaMax); }
  });
  it('chi esce un attimo vede quanto ha per rientrare, il colpo ancora in volo non annulla lo scontro, e se resta fuori gli si dice che il capo è guarito', () => {
    for (const [sala, soglia] of SOGLIE) { const { p, e } = dentro('Aldo', { sala }), c = mostri(p)[0]!, q = R(sala); p.vai(1); delete c.difende; let A: { x: number; z: number } = { x: 0, z: q.z1 - 1.5 }; const tieni = () => { sana(e); Object.assign(e, A); }, note = (k: string) => p.eventi.filter((x) => x.t === 'annuncio' && x.chiave === k).length; tieni(); p.sim.mondo.s.combattimento.infliggi(e, c, { coeff: 0, tipo: 'normale', fisso: 300 }); p.vai(2, tieni); const vita = c.vita; expect(stato(p).vuota).toBeUndefined();
      A = { ...soglia }; p.vai(1.5, tieni); expect(stato(p).vuota - p.sim.mondo.ora).toBeGreaterThan(1); p.sim.mondo.s.combattimento.infliggi(e, c, { coeff: 0, tipo: 'normale', fisso: 300 }); expect([mente(c).stato, c.vita], `sala ${sala}`).toEqual(['insegue', vita]);
      A = { x: 0, z: q.z1 - 1.5 }; p.vai(1, tieni); expect(stato(p).vuota).toBeUndefined(); expect([c.vita, note('cripta.guarito')]).toEqual([vita, 0]);
      A = { ...soglia }; p.vai(TORNA, tieni); expect(c.vita).toBe(c.vitaMax); expect(note('cripta.guarito')).toBe(1); expect(note('cripta.da_fuori')).toBe(0); p.sim.mondo.s.combattimento.infliggi(e, c, { coeff: 0, tipo: 'normale', fisso: 300 }); p.vai(1, tieni); expect(note('cripta.da_fuori')).toBe(1); expect(c.vita).toBe(c.vitaMax); }
  });
  it('a chi è a terra non si dice di rientrare: il conto della sala vuota è solo per chi è vivo fuori', () => {
    for (const [sala] of SOGLIE) { const { p, e } = dentro('Aldo', { sala }), c = mostri(p)[0]!, q = R(sala); p.vai(1); delete c.difende; Object.assign(e, { x: 0, z: q.z1 - 1.5 }); sana(e); p.sim.mondo.s.combattimento.infliggi(e, c, { coeff: 0, tipo: 'normale', fisso: 300 }); p.vai(0.5, () => sana(e)); expect(mente(c).stato).toBe('insegue');
      const da = p.eventi.length; p.sim.mondo.s.combattimento.infliggi(c, e, { coeff: 0, tipo: 'normale', fisso: 1e7 }); expect(e.morto).toBe(true); p.vai(5); expect(p.eventi.slice(da).filter((x) => x.t === 'cripta' && (x as any).stato?.vuota).length, `sala ${sala}`).toBe(0); }
  });
  it('la Cripta lunga è accesa (Daniele, 29/12): Custode dieci volte più forte, ondate 8/11/14/17, otto secondi a sala vuota', () => { expect(N.proposte.accese).toBe(true); expect([N.custode.vita, N.ossari.ondate, N.proposte.attesaVuota]).toEqual([10, [8, 11, 14, 17], 8]); });
  it('i servi spariscono a ogni ritorno a casa del Re, anche senza furia, e al nuovo scontro ne chiama solo tre', () => {
    const { p, e } = dentro('Aldo', { sala: 2 }), re = mostri(p)[0]!; p.vai(1); let A = { x: 0, z: re.z + 4 }; const tieni = () => { sana(e); Object.assign(e, A); };
    for (let giro = 0; giro < 2; giro++) { A = { x: 0, z: -34 }; tieni(); p.sim.mondo.s.combattimento.infliggi(e, re, { coeff: 0, tipo: 'normale', fisso: 1 }); p.vai(1, tieni); re.vita = re.vitaMax * 0.6; p.vai(6, tieni); expect(mostri(p, 'ossuto_cripta').length, `giro ${giro}`).toBe(3); expect(stato(p).furia).toBeUndefined(); A = { x: 0, z: -10 }; p.vai(10, tieni); expect(re.vita).toBe(re.vitaMax); expect(mostri(p).map((x) => x.modello)).toEqual(['re_sepolto']); }
  });
  it('i servi nascono sempre sul pavimento libero, ovunque sia il Re', () => {
    const { p, e } = dentro('Aldo', { sala: 2 }), re = mostri(p)[0]!, q = R(2), libero = (x: number, z: number) => Math.min(...p.sim.mondo.mappa.ostacoli.map((o) => (o.f === 'cerchio' ? Math.hypot(x - o.x, z - o.z) - o.r : Math.hypot(Math.max(0, Math.abs(x - o.x) - o.mx), Math.max(0, Math.abs(z - o.z) - o.mz))))); p.vai(1); let provati = 0;
    for (let x = q.x0 + 1; x < q.x1; x += 1.3) for (let z = q.z0 + 1; z < q.z1; z += 1.3) {
      if (libero(x, z) < 0.6) continue; provati++; re.x = x; re.z = z; mente(re).stato = 'insegue'; p.sim.mondo.s.cripta!.soglia(re, 0, e); const s = mostri(p, 'ossuto_cripta'); expect(s.length).toBe(3);
      for (const n of s) { expect(libero(n.x, n.z), `Re ${x} ${z}, servo ${n.x} ${n.z}`).toBeGreaterThan(n.raggio); expect(n.x > q.x0 && n.x < q.x1 && n.z > q.z0 && n.z < q.z1).toBe(true); expect(Math.hypot(n.x - x, n.z - z)).toBeGreaterThan(1.9); } for (const n of s) p.sim.mondo.togli(n.id, 'uscito');
    } expect(provati).toBeGreaterThan(200);
  });
  it('la vita dei capi segue i presenti: cresce se arriva qualcuno, non cala a scontro cominciato', () => {
    const { p, e } = dentro('Aldo', { sala: 2 }), re = mostri(p)[0]!, uno = re.vitaMax; re.vita = uno / 2; e.ultimoScontro = p.sim.mondo.ora; const b = entra(p, 'Bice', salvatoPer('via_scudo', 20, 'Bice', { sala: 2 })); p.vai(1.1, () => { e.ultimoScontro = p.sim.mondo.ora; }); expect(re.vitaMax / uno).toBeCloseTo(scala(2) / scala(1), 3); expect(re.vita / re.vitaMax).toBeCloseTo(0.5, 2);
    p.sim.esci(b.id); p.vai(1.1, () => { e.ultimoScontro = p.sim.mondo.ora; }); expect(re.vitaMax / uno).toBeCloseTo(scala(2) / scala(1), 3); e.ultimoScontro = -999; p.vai(1.1, () => { e.ultimoScontro = -999; }); expect(re.vitaMax).toBe(uno);
  });
  it('caduti tutti si riparte dalla sala, non dal principio; uno solo aspetta che gli altri smettano di combattere', () => {
    const { p, e } = dentro('Aldo', { sala: 1 }), b = entra(p, 'Bice', salvatoPer('via_scudo', 20, 'Bice', { sala: 1 })), c = mostri(p)[0]!, cade = (x: Entita) => p.sim.mondo.s.combattimento.infliggi(c, x, { coeff: 0, tipo: 'normale', fisso: 1e6 }); p.vai(1); for (const x of [e, b]) x.g!.invulnerabileFinoA = 0;
    cade(e); b.ultimoScontro = p.sim.mondo.ora; p.sim.comando(e.id, { t: 'rialzati', dove: 'qui' }); expect(esito(p, 'rialzati').motivo).toBe('cripta.combattono'); expect(e.morto).toBe(true); b.ultimoScontro = -999; p.sim.comando(e.id, { t: 'rialzati', dove: 'qui' }); expect(e.morto).toBe(false); expect([e.x, e.z]).toEqual([0, LUOGO.SALE[1].inizio.z]);
    e.g!.invulnerabileFinoA = 0; cade(e); cade(b); p.vai(2); expect(stato(p).ricomincia).toBeGreaterThan(0); p.vai(N.caduti); expect(e.morto || b.morto).toBe(false); expect(stato(p)).toMatchObject({ sala: 1, scudo: { colpi: 10 } }); expect(mostri(p)[0]).not.toBe(c); expect(mostri(p).length).toBe(1);
  });
});

describe('il forziere e i rientri', () => {
  const vince = (o = {}, seme = 5) => { const r = dentro('Aldo', { sala: 2, ...o }, seme); abbatti(r.p, r.e, mostri(r.p)[0]!); r.p.vai(1); return r; };
  it('tre rari della Cripta, prima quelli della propria classe; se ne prende uno, una volta sola, anche da un salvataggio', () => {
    const { p, e } = vince(), f = (p.eventi.filter((x) => x.t === 'cripta' && x.premio).at(-1) as any).premio.scelte; expect(stato(p).fatta).toBe(true); expect(f.length).toBe(3); expect(N.forziere.piu).toBe(3); for (const o of f) { expect([o.rarita, o.piu]).toEqual(['raro', N.forziere.piu]); /* già a +3, come le armi delle cacce (Daniele, 30/12/2026) */ expect(RARI_CRIPTA).toContain(o.id); expect(voceCatalogo(o.id).classi).toContain('guerriero'); }
    cmd(p, e, 'premio', 'p1', { scelta: 0 }); expect(esito(p, 'p1').motivo).toBe('cripta.lontano_forziere'); const salvato = p.sim.salva(e.id)!; e.x = LUOGO.FORZIERE.x; e.z = LUOGO.FORZIERE.z + 2; cmd(p, e, 'premio', 'p2', { scelta: 1 }); expect(esito(p, 'p2').ok).toBe(true); expect(esito(p, 'p2').dati.presi[0].id).toBe(f[1].id); expect(e.g!.stato.borsa.some((o) => o?.uid === f[1].uid)).toBe(true);
    cmd(p, e, 'premio', 'p3', { scelta: 0 }); expect(esito(p, 'p3').motivo).toBe('cripta.niente_forziere');
    // il server si ferma prima del salvataggio: si torna al forziere chiuso, con gli stessi pezzi e il Re che non ricompare
    const q = apri(MAPPA_CRIPTA, 9), g = entra(q, 'Aldo', salvato); q.vai(1); expect(mostri(q).length).toBe(0); g.x = LUOGO.FORZIERE.x; g.z = LUOGO.FORZIERE.z; cmd(q, g, 'premio', 'p4', { scelta: 1 }); expect(esito(q, 'p4').dati.presi[0].id).toBe(f[1].id); expect(q.eventi.filter((x) => x.t === 'cripta' && x.premio === null).length).toBe(1);
    // chi ha già preso e rientra non ne trova un altro
    const z = apri(MAPPA_CRIPTA, 11), h = entra(z, 'Aldo', q.sim.salva(g.id)!); z.vai(1); h.x = 0; h.z = LUOGO.FORZIERE.z; cmd(z, h, 'premio', 'p5', { scelta: 0 }); expect(esito(z, 'p5').motivo).toBe('cripta.niente_forziere');
  });
  describe('il forziere è di chi era nella sala durante lo scontro con il Re (Daniele, 30/12/2026)', () => {
    const forzieri = (e: Entita) => ((e.g!.oggetti as any).forzieri ?? []).length, bice = () => salvatoPer('via_scudo', 20, 'Bice', { sala: 2 }), detto = (p: Prova) => p.eventi.filter((x) => x.t === 'annuncio' && x.chiave === 'cripta.senza_forziere').length;
    /** Aldo combatte il Re per un po' da vicino; Bice sta dove dice `dove` */
    const lotta = (dove?: { x: number; z: number }) => { const { p, e } = dentro('Aldo', { sala: 2 }), re = mostri(p)[0]!, b = dove && entra(p, 'Bice', bice()), A = { x: 0, z: re.z + 4 }, tieni = () => { for (const x of b ? [e, b] : [e]) x.vita = x.vitaMax; Object.assign(e, A); if (b && p.sim.mondo.giocatori.has(b.id)) Object.assign(b, dove); }; tieni(); p.sim.mondo.s.combattimento.infliggi(e, re, { coeff: 0, tipo: 'normale', fisso: 300 }); p.vai(3, tieni); return { p, e, re, b: b!, A, tieni }; };
    it('chi è rimasto sulla soglia non lo apre, chi era dentro sì, anche senza colpire e anche a terra', () => {
      const s = lotta({ x: 0, z: -18 }); abbatti(s.p, s.e, s.re); s.p.vai(1); expect([forzieri(s.e), forzieri(s.b), detto(s.p)]).toEqual([1, 0, 1]);
      const d = lotta({ x: 6, z: -30 }); d.b.g!.invulnerabileFinoA = 0; d.p.sim.mondo.s.combattimento.infliggi(d.re, d.b, { coeff: 0, tipo: 'normale', fisso: 1e7 }); expect(d.b.morto).toBe(true); abbatti(d.p, d.e, d.re); d.p.vai(1); expect([forzieri(d.e), forzieri(d.b), detto(d.p)]).toEqual([1, 1, 0]);
    });
    it('chi arriva o rientra a Re già battuto non lo trova; chi era caduto dalla linea in quello scontro sì, anche se la zona si è riaccesa', () => {
      const s = lotta({ x: 6, z: -30 }), b = s.p.sim.esci(s.b.id)!; s.p.vai(3, s.tieni); abbatti(s.p, s.e, s.re); s.p.vai(1); const dopo = entra(s.p, 'Ciro', salvatoPer('via_arco', 20, 'Ciro', { sala: 2 })), torna = entra(s.p, 'Bice', structuredClone(b)); s.p.vai(1); expect([forzieri(s.e), forzieri(dopo), forzieri(torna), detto(s.p)]).toEqual([1, 0, 1, 1]);
      expect(forzieri(entra(s.p, 'Bice', s.p.sim.esci(torna.id)!))).toBe(1);   // uno solo, anche se esce e rientra
      const z = apri(MAPPA_CRIPTA, 9); entra(z, 'Aldo', s.p.sim.salva(s.e.id)!); const g = entra(z, 'Bice', structuredClone(b)), c = entra(z, 'Ciro', s.p.sim.salva(dopo.id)!); z.vai(1); expect([mostri(z).length, forzieri(g), forzieri(c)]).toEqual([0, 1, 0]);
    });
    it('se il Re guarisce si ricomincia: chi era caduto dalla linea nello scontro perso non conta per quello vinto', () => {
      const s = lotta({ x: 6, z: -30 }), b = s.p.sim.esci(s.b.id)!; s.A.z = -10; s.p.vai(TORNA, s.tieni); expect(s.re.vita).toBe(s.re.vitaMax); s.A.z = s.re.z + 4; s.tieni(); s.p.sim.mondo.s.combattimento.infliggi(s.e, s.re, { coeff: 0, tipo: 'normale', fisso: 300 }); s.p.vai(3, s.tieni); abbatti(s.p, s.e, s.re); s.p.vai(1); const torna = entra(s.p, 'Bice', b); s.p.vai(1); expect([forzieri(s.e), forzieri(torna)]).toEqual([1, 0]);
    });
  });
  it('a borsa piena il forziere aspetta, e si può prendere anche dopo, dalla porta', () => {
    const { p, e } = vince(); e.x = 0; e.z = LUOGO.FORZIERE.z; const st = e.g!.stato; for (let i = 0; i < 180; i++) st.borsa[i] ??= p.sim.mondo.s.oggetti.crea('pergamena_del_ritorno', { quanti: 200 }); cmd(p, e, 'premio', 'p1', { scelta: 0 }); expect(esito(p, 'p1').motivo).toBe('borsa_piena'); expect(st.borsa.some((o) => o && RARI_CRIPTA.includes(o.id))).toBe(false);
    st.borsa.fill(null, 0, 180); cmd(p, e, 'esci', 'x'); expect(p.passa.at(-1)!.verso).toBe('valle_lumeria/1'); const v = apri('valle_lumeria', 5, ADESSO + 9e4), f = entra(v, 'Aldo', p.sim.esci(e.id)!); expect(v.eventi.filter((x) => x.t === 'cripta').length).toBe(0); v.sim.rientra(f.id); expect(v.eventi.some((x) => x.t === 'cripta' && x.premio)).toBe(true); cmd(v, f, 'premio', 'p2', { scelta: 0 }); expect(esito(v, 'p2').ok).toBe(true);
  });
  it('un secondo raro nel 35% dei casi e un Cuore di Pietra nel 20%', () => {
    let due = 0, cuori = 0; const n = 160; for (let k = 0; k < n; k++) { const { p, e } = vince({}, k + 1), f = (e.g!.oggetti as any).forzieri[0]; for (const o of f.altri) expect(o.piu).toBe(o.rarita === 'raro' ? N.forziere.piu : 0); due += +f.altri.some((o: any) => o.rarita === 'raro'); cuori += +f.altri.some((o: any) => o.id === 'cuore_di_pietra'); for (const o of f.altri) expect(f.scelte.map((s: any) => s.id)).not.toContain(o.id); void p; } expect(due / n).toBeGreaterThan(0.23); expect(due / n).toBeLessThan(0.47); expect(cuori / n).toBeGreaterThan(0.1); expect(cuori / n).toBeLessThan(0.3);
  });
  it('a 40 minuti sono tutti fuori, anche chi era a terra', () => { const p = apri(MAPPA_CRIPTA, 5, ADESSO + CRIPTA_DATI.limiteMinuti * 60 - 3), e = entra(p, 'Aldo', salvatoPer('via_lama', 20, 'Aldo')); p.vai(2); expect(p.passa.length).toBe(0); p.vai(2); expect(p.passa[0]).toMatchObject({ chi: e, verso: 'valle_lumeria/1' }); });
  it('chi rientra trova la sala a cui era arrivato il gruppo', () => { const { p, e } = dentro('Aldo'); const b = entra(p, 'Bice', salvatoPer('via_scudo', 20, 'Bice')), s = p.sim.esci(b.id)!; fino(p, e, 1); const c = entra(p, 'Bice', s); expect(LUOGO.salaDi(c.z)).toBe(1); expect(bigliettoDi(p.sim.salva(c.id))!.sala).toBe(1); });
  it('la zona si riaccende: vale il biglietto più avanti, chiunque rientri per primo', () => {
    const indietro = () => salvatoPer('via_scudo', 20, 'Bice', { sala: 0 }), avanti = (o = {}) => salvatoPer('via_lama', 20, 'Aldo', { sala: 2, ...o }), re = (p: Prova) => expect(mostri(p).map((x) => x.modello)).toEqual(['re_sepolto']);
    // prima quello rimasto agli Ossari, che ha già cominciato a combattere; poi uno che era al Re
    const p = apri(MAPPA_CRIPTA, 5), b = entra(p, 'Bice', indietro()); p.vai(2); expect(stato(p).sala).toBe(0); expect(mostri(p).length).toBeGreaterThan(3); abbatti(p, b, mostri(p)[0]!);
    const a = entra(p, 'Aldo', avanti()); p.vai(1); expect(stato(p)).toMatchObject({ sala: 2, aperte: 2 }); expect(stato(p).gruppi).toBeUndefined(); re(p); expect(LUOGO.salaDi(a.z)).toBe(2); expect(p.sim.mondo.mappa.ostacoli.length).toBe(LUOGO.ostacoliCripta(LUOGO.chiuse(2)).length);
    for (const e of [a, b]) expect(bigliettoDi(p.sim.salva(e.id))!.sala).toBe(2);
    // un terzo rimasto indietro non riporta indietro nessuno, e lo scontro continua
    const vita = mostri(p)[0]!.id, c = entra(p, 'Ciro', salvatoPer('via_arco', 20, 'Ciro', { sala: 1 })); p.vai(1); expect(stato(p).sala).toBe(2); expect(mostri(p)[0]!.id).toBe(vita); expect(bigliettoDi(p.sim.salva(c.id))!.sala).toBe(2);
    // all'incontrario è lo stesso
    const q = apri(MAPPA_CRIPTA, 5); entra(q, 'Aldo', avanti()); entra(q, 'Bice', indietro()); q.vai(1); expect(stato(q).sala).toBe(2); re(q);
    // arrivati insieme, prima ancora del primo passo; e il Re già battuto non ricompare
    const z = apri(MAPPA_CRIPTA, 5); entra(z, 'Bice', indietro()); entra(z, 'Aldo', avanti({ extra: { fatta: true, avuto: true } })); z.vai(1); expect(stato(z)).toMatchObject({ sala: 2, fatta: true }); expect(mostri(z).length).toBe(0);
  });
  it('un segnalibro messo in un\'altra Cripta non fa saltare le porte', () => {
    const { p, e } = (() => { const p = apri(MAPPA_CRIPTA), s = salvatoPer('via_lama', 20, 'Aldo', {}); s.stato.segnalibri = { [MAPPA_CRIPTA]: [{ x: 0, z: -25, nome: 'Trono' }] }; return { p, e: entra(p, 'Aldo', s) }; })(), z = e.z;
    p.sim.comando(e.id, { t: 'segnalibro', op: 's', azione: 'vai', quale: 0 }); p.vai(9); expect(esito(p, 's')).toMatchObject({ ok: false, motivo: 'cripta.non_qui' }); expect(Math.abs(e.z - z)).toBeLessThan(1);
  });
  it('ogni Via la finisce da sola al livello 20, senza che nessuna resti ferma in un angolo', () => {
    for (const via of ['via_lama', 'via_scudo', 'via_pugnale', 'via_arco', 'via_lama_oscura', 'via_eclissi', 'via_fulmine', 'via_fenice']) { const r = giocaCripta({ vie: [via], livello: 20, seme: 3 }); expect(r.finita, via).toBe(true); expect(r.minuti, via).toBeLessThan(16); }
  }, 60_000);
  it('una squadra finta la finisce: il Re dura quanto dice docs/09 per due e per quattro', () => {
    const due = giocaCripta({ vie: ['via_scudo', 'via_fenice'], livello: 20, seme: 1 }), quattro = giocaCripta({ vie: ['via_scudo', 'via_arco', 'via_eclissi', 'via_fulmine'], livello: 20, seme: 1 }); for (const r of [due, quattro]) { expect(r.finita).toBe(true); expect(r.re).toBeGreaterThan(110); expect(r.re).toBeLessThan(260); }
  }, 60_000);
});
it('aprire una Cripta nuova non cancella quella ancora aperta di un compagno lontano', () => {
  const p = apri('valle_lumeria', 5, ADESSO, 1), s = salvatoPer('via_lama', 20, 'Bice'), sua = { id: '179999990000101', fino: ADESSO + 1500, sala: 2, da: { x: 436, z: -421, canale: 1 } }; (s.extra.oggetti as any).cripta = sua;
  const a = entra(p, 'Aldo', nuovo('Aldo'), PORTA), b = entra(p, 'Bice', s, { x: 0, z: 0 }), ogg = p.sim.mondo.s.oggetti; ogg.dai(a, ogg.crea(SIGILLO_CRIPTA, { quanti: 1 }));
  p.sim.comando(a.id, { t: 'gruppo', azione: 'invita', chi: b.id }); p.sim.comando(b.id, { t: 'gruppo', azione: 'accetta', chi: a.id }); p.vai(1); b.x = 0; b.z = 0; cmd(p, a, 'apri', 'x');
  expect(p.passa.map((x) => x.chi.nome)).toEqual(['Aldo']); expect(bigliettoDi(p.sim.salva(b.id))).toMatchObject({ id: sua.id, sala: 2 });
});
