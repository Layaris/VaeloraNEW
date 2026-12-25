import { describe, expect, it } from 'vitest';
import { curvaDi, DATI, PIETRE } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco } from '../mondo/banco.ts';
import { dist } from '../mostri/comune.ts';
import { mente } from '../mostri/index.ts';
import { ANNUNCIO, CADUTA } from './index.ts';
import { LEGGI } from './leggi.ts';

const colpisci = (b: Banco, da: Entita, e: Entita, fisso: number) => b.m.s.combattimento.infliggi(da, e, { coeff: 0, tipo: 'normale', fisso });
function prova(id: string, x = 8, compagni = 0, speciale?: 'oro' | 'muta') {
  const b = banco(), lv = PIETRE.get(id)!.livello, g = b.giocatore(x, 0, lv, 'Uno'), altri = Array.from({ length: compagni }, (_, i) => b.giocatore(x, 2 + i, lv, 'C' + i)), n = b.m.s.pietre.faiCadere(id, 0, 0, speciale);
  b.avanza(ANNUNCIO + CADUTA + 0.05); const p = b.m.entita.get(n)!; for (const e of b.mostri()) b.m.togli(e.id, 'uscito'); b.eventi.length = 0;
  const vita = (q: number) => { p.vita = p.vitaMax * q; }, ha = (e: Entita, ef: string) => b.m.s.combattimento.ha(e, ef);
  return { b, g, altri, p, vita, ha, colpi: (m: string) => b.tipo('colpo').filter((c) => c.mossa === m && c.danno > 0) };
}

describe('leggi delle pietre dal 30 in su', () => {
  it('ogni pietra dei dati ha la sua legge', () => { for (const id of PIETRE.keys()) expect(LEGGI[id], id).toBeTruthy(); });

  it('ferro: guscio al 70% e al 35%, 25 colpi lo rompono; se no si apre dopo 10 s ed escono mostri', () => {
    const { b, g, p, vita, ha } = prova('ferro'); vita(0.89); b.avanza(0.1); vita(0.69); b.avanza(0.1); expect(ha(p, 'guscio')).toBe(true); const v = p.vita;
    for (let k = 0; k < 24; k++) { expect(colpisci(b, g, p, 100)).toBe(0); b.avanza(0.1); } expect(ha(p, 'guscio')).toBe(true); expect(p.vita).toBe(v);
    colpisci(b, g, p, 100); b.avanza(0.1); expect(ha(p, 'guscio')).toBe(false); expect(colpisci(b, g, p, 100)).toBe(100);
    vita(0.34); b.avanza(0.1); expect(ha(p, 'guscio')).toBe(true); const n = b.mostri().length; b.avanza(10.2); expect(ha(p, 'guscio')).toBe(false); expect(b.mostri().length).toBeGreaterThan(n);
  });
  it('tuono: il fulmine fa più male a chi sta vicino ai compagni', () => {
    const medio = (vicini: boolean) => { const t = prova('tuono', 8, 2); if (!vicini) { t.altri[0]!.z = 12; t.altri[1]!.z = -12; } t.p.critico = 0; t.b.avanza(5.5); const c = t.colpi('fulmine').filter((x) => x.a === t.g.id); expect(c.length).toBeGreaterThan(0); return c[0]!.danno; };
    expect(medio(true)).toBeGreaterThan(medio(false) * 1.8);
  });
  it('confine: sotto il 50% tutta la mappa lo sa, una volta sola', () => {
    const { b, vita } = prova('confine'); b.avanza(1); expect(b.tipo('annuncio').length).toBe(0); vita(0.49); b.avanza(2);
    const a = b.eventi.filter((x) => x.ev.t === 'annuncio' && x.ev.chiave === 'pietra.confine'); expect(a.length).toBe(1); expect(a[0]!.a).toBe('tutti');
  });
  it('sale: rallenta sempre di più chi resta vicino, uscendo passa', () => {
    const { b, g } = prova('sale', 15); const piena = g.velocita; g.x = 5; b.avanza(2); const poco = g.velocita; g.x = 5; b.avanza(3); expect(poco).toBeLessThan(piena); expect(g.velocita).toBeLessThan(poco); g.x = 15; g.z = 0; b.avanza(3); expect(g.velocita).toBe(piena);
  });
  it('veleno: le pozze vanno verso chi ha più vita', () => {
    const { b, g, altri, ha } = prova('veleno', 14, 1); b.immortali = false; altri[0]!.x = -14; altri[0]!.z = 0; altri[0]!.vita *= 0.5; b.avanza(12); expect(ha(g, 'veleno')).toBe(true); expect(ha(altri[0]!, 'veleno')).toBe(false);
  });
  it('brina: il cono gira e prima o poi prende chi sta fermo', () => {
    const { b, g, colpi } = prova('brina'); b.avanza(15); const dir = b.tipo('pericolo').filter((x) => x.forma.tipo === 'cono').map((x) => x.dir); expect(new Set(dir.map((d) => d.toFixed(2))).size).toBeGreaterThan(8);
    const n = colpi('soffio').filter((c) => c.a === g.id).length; expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(6);
  });
  it('tormenta: spinge fuori, ma non chi usa un\'abilità', () => {
    const { b, g, altri, p } = prova('tormenta', 6, 1); const prima = dist(altri[0]!, p); b.avanza(8.5, () => { altri[0]!.azione = 'abilita'; }); expect(dist(g, p)).toBeGreaterThan(11); expect(dist(altri[0]!, p)).toBeCloseTo(prima, 0);
  });
  it('magma: instabile al 25%, dopo 20 s esplode, fa male e i premi si dimezzano', () => {
    const { b, g, p, vita, ha, colpi } = prova('magma'); colpisci(b, g, p, 10); vita(0.24); b.avanza(1); expect(ha(p, 'instabile')).toBe(true); expect(p.morto).toBe(false);
    b.avanza(20); expect(p.morto).toBe(true); expect(colpi('esplosione').some((c) => c.a === g.id)).toBe(true); expect(p.p!.lavoro.meta).toBe(true); expect(b.tipo('esperienza').length).toBeGreaterThan(0);
  });
  it('cenere: chi è vicino sta nella nube, chi si allontana ne esce', () => { const { b, g, ha } = prova('cenere'); b.avanza(2); expect(ha(g, 'nube')).toBe(true); g.x = 40; b.avanza(2); expect(ha(g, 'nube')).toBe(false); });
  it('sussurri: tre abilità di fila costano un quarto del mana', () => {
    const { b, g } = prova('sussurri'), st = g.g!.stato, usa = (n: number) => { for (let k = 0; k < n; k++) { g.azione = 'abilita'; g.azioneFinoA = b.m.ora + 0.4; b.avanza(0.5); g.azione = 'fermo'; g.azioneFinoA = 0; b.avanza(0.3); } };
    st.mana = st.manaMax; usa(2); expect(st.mana).toBe(st.manaMax); usa(1); expect(st.mana).toBeLessThan(st.manaMax * 0.8);
  });
  it('radici: un compagno libera, da soli la schivata, altrimenti dopo 6 s fa male', () => {
    const preso = (cosa: 'niente' | 'schiva' | 'aiuto') => { const t = prova('radici', 8, 1), [c] = t.altri; c!.z = 15; for (let k = 0; k < 400 && !t.ha(t.g, 'radici') && !t.ha(c!, 'radici'); k++) t.b.avanza(0.05); const v = t.ha(t.g, 'radici') ? t.g : c!, o = v === t.g ? c! : t.g; if (cosa === 'aiuto') { o.x = v.x; o.z = v.z + 1.5; } if (cosa === 'schiva') t.b.sim.comando(v.id, { t: 'schiva', n: 1, dir: 0 }); t.b.avanza(1.3); const libero = !t.ha(v, 'radici'); t.b.avanza(5.2); return { libero, male: t.colpi('radici').length }; };
    expect(preso('niente')).toEqual({ libero: false, male: 1 }); expect(preso('aiuto')).toEqual({ libero: true, male: 0 }); expect(preso('schiva')).toEqual({ libero: true, male: 0 });
  });
  it('cremisi: tutti i mostri sul giocatore segnato', () => {
    const t = prova('cremisi', 8, 1), { b } = t; t.vita(0.87); b.avanza(0.2); t.vita(0.6); b.avanza(0.2); expect(b.mostri().length).toBeGreaterThan(3);
    for (let k = 0; k < 200 && ![t.g, t.altri[0]!].some((x) => t.ha(x, 'segnato')); k++) b.avanza(0.1); const s = t.ha(t.g, 'segnato') ? t.g : t.altri[0]!; b.avanza(1.5); expect(b.mostri().filter((e) => !e.morto).every((e) => mente(e).bersaglio === s.id)).toBe(true);
  });
  it('luna rossa: 10 s si colpisce, 5 s no', () => { const { b, g, p } = prova('luna_rossa'); b.avanza(1); expect(colpisci(b, g, p, 50)).toBe(50); b.avanza(9.5); expect(colpisci(b, g, p, 50)).toBe(0); b.avanza(5); expect(colpisci(b, g, p, 50)).toBe(50); });
  it('eclisse: il sole punisce chi sta lontano, la luna chi sta vicino', () => {
    const { b, g, colpi } = prova('eclisse', 14); b.avanza(20, () => { g.x = 14; g.z = 0; }); expect(colpi('sole').some((c) => c.a === g.id)).toBe(true); expect(colpi('luna').some((c) => c.a === g.id)).toBe(false);
    const v = prova('eclisse', 5); v.b.avanza(20, () => { v.g.x = 5; v.g.z = 0; }); expect(v.colpi('luna').some((c) => c.a === v.g.id)).toBe(true); expect(v.colpi('sole').some((c) => c.a === v.g.id)).toBe(false);
  });
});

describe('pietre speciali', () => {
  it('d\'Oro: solo Aurei e un libro, e il ladro che scappa ne ha altrettanti', () => {
    const { b, g, p } = prova('branco', 8, 0, 'oro'); expect(p.nome).toBe("Pietra d'Oro"); colpisci(b, g, p, 1e7); const presi = g.g!.stato.aurei; expect(presi).toBeGreaterThan(500); expect(b.tipo('esperienza').length).toBe(0);
    { const terra = [...b.m.entita.values()].filter((e) => e.tipo === 'bottino'); expect(terra.length).toBe(1); expect(terra[0]!.b!.oggetto!.id.startsWith('libro_')).toBe(true); } b.avanza(1); const ladro = b.mostri().find((e) => mente(e).sorpresa === 'ladro')!; const d = dist(ladro, g); b.avanza(3); expect(mente(ladro).stato).toBe('scappa'); expect(dist(ladro, g)).toBeGreaterThan(d);
    colpisci(b, g, ladro, 1e7); expect(g.g!.stato.aurei).toBeGreaterThan(presi * 1.5);
  });
  it('Muta: vita doppia, nessuna ondata, due libri in più di quello che lascia ogni Pietra', () => {
    const { b, g, p } = prova('osso', 8, 0, 'muta'); expect(p.vitaMax).toBe(curvaDi(15).vitaPietra * 2); for (let k = 0; k < 20; k++) { colpisci(b, g, p, p.vitaMax / 20 - 1); b.avanza(0.1); } expect(b.mostri().length).toBe(0); colpisci(b, g, p, 1e6);
    expect([...b.m.entita.values()].filter((e) => e.b?.oggetto?.id.startsWith('libro_')).length).toBe(3);
  });
  it('Magma esplosa, d\'Oro, Muta e normale: il libro c\'è sempre', () => {
    for (let seme = 1; seme <= 12; seme++) for (const speciale of ['magma', 'oro', 'muta', undefined] as const) {
      const b = banco({}, seme), g = b.giocatore(8, 0, 65), n = b.m.s.pietre.faiCadere('magma', 0, 0, speciale === 'magma' ? undefined : speciale); b.avanza(5.1); const p = b.m.entita.get(n)!; if (speciale === 'magma') p.p!.lavoro.meta = true;
      colpisci(b, g, p, 1e9); expect([...b.m.entita.values()].filter((e) => e.b?.oggetto?.id.startsWith('libro_')).length, `${speciale} ${seme}`).toBe(speciale === 'muta' ? 3 : 1);
    }
  });
});

describe('premi e distanza di livello', () => {
  it('Aurei interi fino a 10 livelli di differenza, metà fino a 15, niente oltre', () => {
    const media = (livello: number) => { let s = 0; for (let k = 0; k < 12; k++) { const b = banco({}, k + 1), g = b.giocatore(8, 0, livello), n = b.m.s.pietre.faiCadere('ferro', 0, 0); b.avanza(5.1); const p = b.m.entita.get(n)!; const prima = g.g!.stato.aurei; colpisci(b, g, p, 1e8); s += g.g!.stato.aurei - prima; } return s / 12; };
    const pieno = media(30); expect(media(40) / pieno).toBeCloseTo(1, 1); expect(media(43) / pieno).toBeCloseTo(0.5, 1); expect(media(46)).toBe(0); expect(DATI.pietre.differenzaLivello).toContain('metà fino a 15');
  });
});
