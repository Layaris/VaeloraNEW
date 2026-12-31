import { describe, expect, it } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import { curvaDi, DATI, MOSTRI, PIETRE } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco } from '../mondo/banco.ts';
import { dist } from '../mostri/comune.ts';
import { mente } from '../mostri/index.ts';
import { ANNUNCIO, CADUTA } from './index.ts';

const colpisci = (b: Banco, da: Entita, e: Entita, fisso: number) => b.m.s.combattimento.infliggi(da, e, { coeff: 0, tipo: 'normale', fisso });
const fasi = (b: Banco) => b.tipo('pietra').map((x) => (x.fase === 'ondata' ? 'ondata' + x.ondata : x.fase));
function cade(b: Banco, id: string, x = 0, z = 0) { const n = b.m.s.pietre.faiCadere(id, x, z); b.avanza(ANNUNCIO + CADUTA + 0.05); return b.m.entita.get(n)!; }
const suoi = (b: Banco, p: Entita) => b.mostri().filter((e) => e.m!.pietra === p.id && !e.morto);

describe('Pietre Mistiche', () => {
  it('dall\'annuncio alla rottura: fasi in ordine, 7 ondate più quella d\'arrivo, premi una volta sola', () => {
    const b = banco(), g = b.giocatore(0, 1, 5), p = cade(b, 'branco');
    expect(p.tipo).toBe('pietra'); expect(p.vitaMax).toBe(curvaDi(5).vitaPietra);
    const t = b.eventi.filter((x) => x.ev.t === 'pietra').map((x) => x.ora); expect(t[2]! - t[1]!).toBeCloseTo(3); 
    b.avanza(0.5); expect(dist(g, p)).toBeGreaterThan(5); expect(b.tipo('colpo').length).toBe(0);           // spinto, senza danno
    const nati = [suoi(b, p).length]; let durata = 0;
    while (!p.morto) { colpisci(b, g, p, Math.ceil(p.vitaMax / 60)); b.avanza(0.5); durata++; nati.push(suoi(b, p).length); expect(durata).toBeLessThan(200); }
    expect(fasi(b)).toEqual(['annuncio', 'cade', 'impatto', ...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => 'ondata' + n), 'rotta']);
    expect(nati[0]).toBeGreaterThanOrEqual(2); expect(Math.max(...nati)).toBeGreaterThan(20); expect(Math.max(...nati)).toBeLessThanOrEqual(30);
    expect(b.tipo('esperienza').length).toBe(1); expect(b.tipo('esperienza')[0]!.quanta).toBe(Math.round(curvaDi(5).expPerSalire * 0.2));
    b.avanza(1); expect(b.m.entita.has(p.id)).toBe(false);
  });

  it('annuncio e caduta dicono quale Pietra è: chi guarda la vede cadere con il suo aspetto', () => {
    for (const id of PIETRE.keys()) { const b = banco(); b.giocatore(0, 1, 5); cade(b, id); expect(b.tipo('pietra').filter((x) => x.fase === 'annuncio' || x.fase === 'cade').map((x) => x.modello)).toEqual([id, id]); }
  });

  it('la vita cresce del 35% per ogni giocatore in più e la proporzione resta', () => {
    const b = banco(), l = Array.from({ length: 4 }, (_, i) => b.giocatore(8 + i, 0, 10, 'P' + i)), p = cade(b, 'zanna'), base = p.vitaMax;
    colpisci(b, l[0]!, p, base * 0.05); const q = p.vita / p.vitaMax;
    colpisci(b, l[1]!, p, 1); expect(p.vitaMax).toBe(Math.round(base * 1.35)); expect(p.vita / p.vitaMax).toBeCloseTo(q, 2);
    colpisci(b, l[2]!, p, 1); colpisci(b, l[3]!, p, 1); colpisci(b, l[3]!, p, 1); expect(p.vitaMax).toBe(Math.round(base * 2.05)); expect(p.vita / p.vitaMax).toBeCloseTo(q, 2);
  });

  it('legge del Branco: al 50% arriva il capobranco e dà coraggio finché vive', () => {
    const b = banco(), g = b.giocatore(8, 0, 5), p = cade(b, 'branco'); b.avanza(1);
    p.vita = p.vitaMax * 0.49; b.avanza(1);
    const capo = suoi(b, p).find((e) => mente(e).capobranco)!; expect(capo).toBeTruthy();
    const altri = () => suoi(b, p).filter((e) => e !== capo); expect(altri().every((e) => b.m.s.combattimento.ha(e, 'coraggio'))).toBe(true);
    colpisci(b, g, capo, 1e6); b.avanza(0.5); expect(altri().length).toBeGreaterThan(0); expect(altri().some((e) => b.m.s.combattimento.ha(e, 'coraggio'))).toBe(false);
  });

  it('legge della Zanna: chi sta fermo più di 4 s viene caricato, chi si muove no', () => {
    const cariche = (muovi: boolean) => {
      const b = banco(), g = b.giocatore(9, 0, 10), p = cade(b, 'zanna'); for (const e of suoi(b, p)) b.m.togli(e.id, 'uscito'); b.eventi.length = 0;
      b.avanza(5.6, () => { if (muovi) g.z = Math.sin(b.m.ora * 2) * 3; }); return b.tipo('pericolo').filter((x) => x.forma.tipo === 'linea').length;
    };
    expect(cariche(true)).toBe(0); expect(cariche(false)).toBeGreaterThan(0);
  });

  it('legge d\'Osso: gli scheletri si rialzano solo se la pietra non viene colpita per 5 s, e non danno due volte esperienza', () => {
    const prova = (colpita: boolean) => {
      const b = banco(), g = b.giocatore(8, 0, 15), p = cade(b, 'osso'); b.avanza(4.5, () => { if (colpita && b.m.passo % 20 === 0) colpisci(b, g, p, 1); });
      const e = suoi(b, p)[0]!; colpisci(b, g, e, 1e6); b.avanza(2.5, () => { if (colpita && b.m.passo % 20 === 0) colpisci(b, g, p, 1); });
      const su = !e.morto; if (su) colpisci(b, g, e, 1e6); return { su, esp: b.tipo('esperienza').length };
    };
    expect(prova(true)).toEqual({ su: false, esp: 1 }); expect(prova(false)).toEqual({ su: true, esp: 1 });
  });

  it('leggi di 20 e 25: l\'anello che si allarga e le chiazze sotto i piedi', () => {
    const segni = (id: string) => { const b = banco(); b.giocatore(8, 0, 20); cade(b, id); b.avanza(9); return b.tipo('pericolo').map((x) => x.forma); };
    const anelli = segni('crepuscolo').filter((f) => f.tipo === 'anello'); expect(anelli.length).toBe(5); expect(anelli.map((f) => f.raggio)).toEqual([...anelli.map((f) => f.raggio)].sort((a, b) => a - b));
    expect(segni('brace').filter((f) => f.tipo === 'cerchio').length).toBeGreaterThanOrEqual(1);
  });

  it('esperienza anche a chi aiuta oltre il 15%, bottino solo a chi ha fatto di più', () => {
    const b = banco(), a = b.giocatore(8, 0, 15, 'A'), c = b.giocatore(9, 0, 15, 'C'), p = cade(b, 'osso'), visti: number[][] = [], vero = b.m.s.oggetti.bottinoDi;
    b.m.s.oggetti.bottinoDi = (x, di) => { if (x === p) visti.push(di.map((e) => e.id)); vero(x, di); };
    colpisci(b, a, p, p.vitaMax * 0.2); colpisci(b, c, p, 1e7);
    expect(visti).toEqual([[c.id]]); expect(b.tipo('esperienza').length).toBe(2);
  });

  it('cadute automatiche: mai due nello stesso punto, mai a meno di 70 m, ricomparsa in 4-8 minuti', () => {
    const punti = [{ x: 0, z: 0 }, { x: 80, z: 0 }, { x: 160, z: 0 }, { x: 240, z: 0 }, { x: 250, z: 5 }];
    const b = banco({ pietre: punti, branchi: [{ mostro: 'lupo_grigio', x: -300, z: 0, raggio: 5, quanti: 1 }] }), g = b.giocatore(0, 40, 10);
    b.avanza(100); const vive = () => [...b.m.entita.values()].filter((e) => e.tipo === 'pietra' && !e.morto);
    expect(vive().length).toBe(4); for (const p of vive()) for (const q of vive()) if (p !== q) expect(dist(p, q)).toBeGreaterThanOrEqual(DATI.pietre.comparsa.distanzaTraPietre);
    expect(vive().every((p) => PIETRE.has(p.modello))).toBe(true);
    colpisci(b, g, vive()[0]!, 1e7); expect(vive().length).toBe(3); b.avanza(4 * 60 - 2); expect(vive().length).toBe(3); b.avanza(4 * 60 + 10); expect(vive().length).toBe(4);
  });
});

it('le pietre cadute da sole non superano di oltre 3 livelli i mostri del posto (sotto, la più bassa)', () => {
  const cadute = (mostro: string) => { const l = new Set<number>(); for (let seme = 1; seme <= 25; seme++) { const b = banco({ branchi: [{ mostro, x: 200, z: 0, raggio: 5, quanti: 1 }], pietre: [{ x: 200, z: 20 }, { x: 200, z: 160 }] }, seme); b.avanza(400); for (const e of b.eventi) if (e.ev.t === 'pietra' && e.ev.fase === 'annuncio') l.add(e.ev.livello); } return [...l].sort((x, y) => x - y); };
  expect(MOSTRI.get('cinghiale')!.livello).toBe(3); expect(cadute('cinghiale')).toEqual([5]);
  const orso = MOSTRI.get('orso_bruno')!.livello, viste = cadute('orso_bruno'); expect(viste.length).toBeGreaterThan(0); for (const x of viste) expect(x).toBeLessThanOrEqual(Math.max(5, orso + 3));
}, 30000);

/** i livelli delle Pietre cadute da sole vicino a questi branchi (il punto è in 200, 20) */
const attorno = (branchi: [string, number][]) => { const l = new Set<number>(); for (let seme = 1; seme <= 12; seme++) { const b = banco({ branchi: branchi.map(([mostro, d]) => ({ mostro, x: 200 + d, z: 20, raggio: 5, quanti: 1 })), pietre: [{ x: 200, z: 20 }] }, seme); b.avanza(100); for (const e of b.eventi) if (e.ev.t === 'pietra' && e.ev.fase === 'annuncio') l.add(e.ev.livello); } return [...l].sort((x, y) => x - y); };
it('il livello viene dal branco più debole entro 40 metri, non dal più vicino; più in là, o senza nessuno attorno, vale il più vicino (Daniele, 30/12/2026)', () => {
  const V = DATI.pietre.comparsa.livelloDalBrancoEntro; expect(V).toBe(40); expect([MOSTRI.get('lupo_famelico')!.livello, MOSTRI.get('volpe_famelica')!.livello]).toEqual([7, 2]);
  expect(attorno([['lupo_famelico', 20]])).toContain(10); expect(attorno([['lupo_famelico', 20], ['volpe_famelica', -V + 1]])).toEqual([5]); expect(attorno([['lupo_famelico', 20], ['volpe_famelica', -V - 1]])).toContain(10); expect(attorno([['orso_bruno', V + 5], ['volpe_famelica', -V - 15]])).toEqual([10]);
}, 30000);
it('nella valle: accanto alle volpi si trovano solo Pietre di livello 5, e nelle zone alte nessuna cala', () => {
  const B = caricaMappa('valle_lumeria'), V = DATI.pietre.comparsa.livelloDalBrancoEntro, L = (x: { mostro: string }) => MOSTRI.get(x.mostro)!.livello;
  for (const p of B.pietre) { const l = B.branchi.map((b) => ({ d: Math.hypot(b.x - p.x, b.z - p.z), l: L(b) })).sort((a, b) => a.d - b.d), debole = Math.min(l[0]!.l, ...l.filter((x) => x.d <= V).map((x) => x.l)); if (l[0]!.l > 7) expect(debole, `${p.x} ${p.z}`).toBe(l[0]!.l); }
  const b = banco({ branchi: B.branchi, pietre: [{ x: -50, z: -120 }] }, 3); b.avanza(100); expect(b.eventi.flatMap((e) => (e.ev.t === 'pietra' && e.ev.fase === 'annuncio' ? [e.ev.livello] : []))).toEqual([5]);
}, 30000);
