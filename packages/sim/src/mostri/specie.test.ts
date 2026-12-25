// Le 33 specie della prima mappa approvate il 25/12/2026 (docs/35, punto 4): ognuna fa davvero quello che dice la sua scheda.
import { describe, expect, it } from 'vitest';
import { MOSTRI } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { banco, type Banco } from '../mondo/banco.ts';
import { dist } from './comune.ts';
import { mente } from './index.ts';
import { indoleDi } from './indole.ts';

const nuove = [...MOSTRI.values()].filter((d) => d.daPosare);
const contro = (id: string, d = 4, livello = 20) => { const b = banco(), g = b.giocatore(0, d, livello), e = b.m.s.mostri.crea(id, 0, 0, { bersaglio: g.id }); mente(e).prossimaSpeciale = 0; return { b, g, e }; };
const tocca = (b: Banco, g: Entita, e: Entita, quanto = 1) => b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: quanto });
const ha = (b: Banco, su: Entita, id: string) => b.tipo('effetto').filter((x) => x.su === su.id && x.id === id && x.attivo);

describe('le 33 specie nuove', () => {
  it('ci sono tutte, ognuna con un comportamento scritto, e nove sono élite', () => {
    expect(nuove.length).toBe(33); expect(nuove.filter((d) => d.tipo === 'elite').length).toBe(9);
    const firme = nuove.map((d) => { const { raggio: _r, corsa: _c, lungo: _l, ...i } = indoleDi(d); return d.modelloBase + JSON.stringify(i); }); expect(new Set(firme).size).toBe(33);   // nessuna è la copia di un'altra
  });
  it.each(nuove.map((d) => d.id))('%s combatte per 25 secondi e fa danno', (id) => {
    const { b, g, e } = contro(id); if (!indoleDi(MOSTRI.get(id)!).vista) tocca(b, g, e); b.avanza(25); expect(b.tipo('colpo').some((c) => c.a === g.id && c.danno > 0)).toBe(true);
  });
  it('Volpe Nerofumo: al primo colpo rallenta con la cenere e scappa', () => {
    const b = banco(), g = b.giocatore(0, 2, 5), e = b.m.s.mostri.crea('volpe_nerofumo', 0, 0); b.avanza(0.6); tocca(b, g, e); expect(ha(b, g, 'rallentamento').length).toBe(1); const d = dist(e, g); b.avanza(1.2); expect(dist(e, g)).toBeGreaterThan(d + 3); tocca(b, g, e); expect(ha(b, g, 'rallentamento').length).toBe(1);
  });
  it('Volpe d\'Argento: dopo il morso salta via e poi torna', () => {
    const { b, g, e } = contro('volpe_argento', 2); let via = 0, vicino = 0; b.avanza(12, () => { if (mente(e).stato === 'fugge') via = Math.max(via, dist(e, g)); else if (via > 3) vicino = Math.max(vicino, dist(e, g) < 2 ? 1 : 0); }); expect(via).toBeGreaterThan(3.5); expect(vicino).toBe(1);
  });
  it('fango e terra rallentano solo chi resta nel cerchio', () => {
    for (const id of ['cinghiale_fango', 'ossuto_scavatore']) for (const scappa of [false, true]) { const { b, g } = contro(id, 5); b.avanza(2.2, () => { if (scappa && b.tipo('pericolo').length) g.x = 6; }); expect(b.tipo('pericolo').length).toBeGreaterThan(0); expect(ha(b, g, 'rallentamento').length).toBe(scappa ? 0 : 1); }
  });
  it('Scrofa: tre piccoli, toccarne uno fa caricare la madre; senza di lei se ne vanno', () => {
    const b = banco(), g = b.giocatore(0, 9, 9), e = b.m.s.mostri.crea('scrofa', 0, 0, { branco: 3 }); b.avanza(3); const piccoli = () => b.mostri().filter((x) => x.modello === 'cinghialetto' && !x.morto); expect(piccoli().length).toBe(3); expect(mente(e).stato).not.toBe('insegue');
    mente(e).prossimaSpeciale = 0; tocca(b, g, piccoli()[0]!); expect(mente(e).stato).toBe('insegue'); b.avanza(4); expect(b.tipo('pericolo').some((p) => p.chi === e.id && p.forma.tipo === 'linea')).toBe(true);
    b.m.s.mostri.crea('scrofa', 30, 0, { branco: 3 }); expect(piccoli().length).toBe(3);   // chi torna trova i piccoli ancora vivi e non ne aggiunge
    const c = banco(), h = c.giocatore(0, 20, 9), s = c.m.s.mostri.crea('scrofa', 0, 0); c.avanza(1); tocca(c, h, s, 1e6); h.z = 60; c.avanza(25); expect(c.mostri().length).toBe(0);
  });
  it('la scorta non sparisce quando chi gioca si allontana e poi torna', () => {
    const b = banco(), g = b.giocatore(0, 30, 9); b.m.s.mostri.crea('capobranco_grigio', 0, 0); b.avanza(1); expect(b.mostri().length).toBe(4); g.z = 300; b.avanza(3); g.z = 30; b.avanza(3); expect(b.mostri().length).toBe(4);
  });
  it('Capobranco e Portastendardo: i compagni colpiscono più forte, caduto lui il coraggio finisce', () => {
    for (const id of ['capobranco_grigio', 'ossuto_portastendardo']) {
      const { b, g, e } = contro(id, 6), altri = () => b.mostri().filter((x) => x !== e && !x.morto); tocca(b, g, e); b.avanza(3); expect(altri().length).toBe(3); for (const a of altri()) expect(b.m.s.combattimento.ha(a, 'coraggio')).toBe(true);
      expect(b.m.s.combattimento.ha(e, 'coraggio')).toBe(false); tocca(b, g, e, 1e6); for (const a of altri()) expect(b.m.s.combattimento.ha(a, 'coraggio')).toBe(false);
    }
  });
  it('Vecchio Grugno: tre cariche di fila e furia a metà vita, che passa quando torna a casa', () => {
    const { b, g, e } = contro('vecchio_grugno', 7); let lontano = 0; b.avanza(6.5, () => { if (!mente(e).corsa && b.tipo('pericolo').length < 3) { const d = dist(e, g); if (d < 5 || d > 9) { g.x = e.x; g.z = e.z + 7; lontano++; } } }); expect(b.tipo('pericolo').length).toBe(3); expect(lontano).toBeGreaterThan(0);
    e.vita = e.vitaMax * 0.49; b.avanza(4); expect(b.m.s.combattimento.ha(e, 'coraggio')).toBe(true); g.x = 45; g.z = 45; b.avanza(6); expect(b.m.s.combattimento.ha(e, 'coraggio')).toBe(false);
  });
  it('Lupo Smagrito e Codamozza si ritirano quando stanno male e poi tornano', () => {
    for (const [id, quota] of [['lupo_smagrito', 0.34], ['codamozza', 0.65]] as const) { const { b, g, e } = contro(id, 2); b.avanza(1.5); e.vita = e.vitaMax * quota; let via = 0; b.avanza(3, () => { via = Math.max(via, dist(e, g)); }); expect(via).toBeGreaterThan(6); b.avanza(5); expect(dist(e, g)).toBeLessThan(5); }
  });
  it('Lupo di Cedrombra e Orso Ombroso aspettano fermi e colpiscono subito', () => {
    for (const id of ['lupo_cedrombra', 'orso_ombroso']) {
      const b = banco(), g = b.giocatore(0, 14, 16), e = b.m.s.mostri.crea(id, 0, 0); b.avanza(15); expect([e.x, e.z]).toEqual([0, 0]); expect(mente(e).stato).toBe('riposo'); g.z = -3.2; g.x = 0; e.dir = 0; b.avanza(1.2); expect(b.tipo('pericolo').length).toBe(1);   // anche da dietro
    }
  });
  it('Orso del Miele: pacifico; ferito, le api avvelenano chi è a 5 m', () => {
    const b = banco(), g = b.giocatore(0, 2.5, 10), e = b.m.s.mostri.crea('orso_miele', 0, 0); b.avanza(4); expect(mente(e).stato).not.toBe('insegue'); tocca(b, g, e, Math.ceil(e.vitaMax * 0.32)); b.avanza(3); expect(ha(b, g, 'veleno').length).toBe(1);
  });
  it('Orso delle Rocce: metà danno da dietro, intero davanti', () => {
    const b = banco(), g = b.giocatore(0, 2, 12), e = b.m.s.mostri.crea('orso_rocce', 0, 0); e.dir = 0; const c = { coeff: 1, tipo: 'normale' as const, senzaCritico: true }, davanti = b.m.s.combattimento.infliggi(g, e, c); g.z = -2; e.dir = 0; expect(b.m.s.combattimento.infliggi(g, e, c) / davanti).toBeCloseTo(0.5, 1);
  });
  it('Madre Orsa e Bruto Cremisi: due cerchi di fila', () => {
    for (const id of ['madre_orsa', 'bruto_cremisi']) { const { b } = contro(id, 2); b.avanza(2.2); const p = b.eventi.filter((x) => x.ev.t === 'pericolo'); expect(p.length).toBe(2); expect(p[1]!.ora - p[0]!.ora).toBeCloseTo(1.35, 1); }
  });
  it('Predone con la Rete: chi resta è bloccato, chi si sposta no', () => {
    for (const scappa of [false, true]) { const { b, g } = contro('predone_rete', 6); b.avanza(2, () => { if (scappa && b.tipo('pericolo').length) g.x = 5; }); expect(b.tipo('pericolo').length).toBeGreaterThan(0); expect(ha(b, g, 'blocco').length).toBe(scappa ? 0 : 1); }
  });
  it('Nerina finisce dall\'altra parte', () => { const { b, g, e } = contro('nerina', 5); let oltre = false; b.avanza(2.5, () => { if (e.z > g.z + 1) oltre = true; }); expect(oltre).toBe(true); });
  it('Portatore di Campana e Gobbo Martello: rintocco attorno a sé che stordisce; la campana chiama gli Ossuti', () => {
    for (const [id, r] of [['portatore_campana', 5], ['gobbo_martello', 3.5]] as const) { const { b, g } = contro(id, 2.5); b.avanza(2.5); expect(b.tipo('pericolo')[0]!.forma).toEqual({ tipo: 'cerchio', raggio: r }); expect(ha(b, g, 'stordimento').length).toBe(1); }
    const { b, e } = contro('portatore_campana', 3); b.avanza(1); e.vita = e.vitaMax * 0.59; b.avanza(4); expect(b.mostri().filter((x) => x.modello === 'ossuto_tumuli').length).toBe(3);
  });
  it('Ossuto Lanciere e Ramiro: affondo in linea di 5 m', () => { for (const id of ['ossuto_lanciere', 'ramiro']) { const { b } = contro(id, 4); b.avanza(2); expect(b.tipo('pericolo')[0]!.forma).toEqual({ tipo: 'linea', lunghezza: 5, larghezza: 1.4 }); } });
  it('chi porta il fuoco lascia una bruciatura', () => { for (const id of ['predone_portatorcia', 'predone_fuochista', 'arciere_cremisi', 'morso_brace', 'ramiro']) { const { b, g } = contro(id, 4); b.avanza(9); expect(ha(b, g, 'bruciatura').length, id).toBeGreaterThan(0); } });
  it('Iena Cinerea sceglie chi ha meno vita', () => {
    const b = banco(), g = b.giocatore(2, 2, 20, 'Uno'), h = b.giocatore(-2, 2, 20, 'Due'), e = b.m.s.mostri.crea('iena_cinerea', 0, 0); b.immortali = false; g.vitaMax = h.vitaMax = g.vita = 1e6; h.vita = 5e5; b.avanza(0.6); tocca(b, g, e, 5); tocca(b, h, e, 1); b.avanza(1); expect(mente(e).bersaglio).toBe(h.id);
  });
  it('Iena Ridente spaventa e chiama, Esploratore e Vedetta chiamano i loro', () => {
    for (const [id, amico] of [['iena_ridente', 'iena_braci'], ['predone_esploratore', 'predone_bosco'], ['vedetta_predoni', 'predone_bosco']] as const) { const { b, g } = contro(id, 5), a = b.m.s.mostri.crea(amico, 0, -20); a.dir = Math.PI; b.avanza(2.5); expect(mente(a).stato, id).toBe('insegue'); expect(ha(b, g, 'rallentamento').length).toBe(id === 'iena_ridente' ? 1 : 0); }
  });
});
