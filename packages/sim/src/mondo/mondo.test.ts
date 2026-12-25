import { describe, expect, it } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import { TIPI_MOSTRO } from '@vaelora/shared';
import { banco } from './banco.ts';
import { sicura } from '../mostri/comune.ts';
import { mente } from '../mostri/index.ts';
/** millisecondi di processore usati da questa prova: non conta l'attesa quando la macchina è occupata da altro */ const lavoro = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };

describe('mondo vivo', () => {
  it('la Valle di Lumeria nasce con tutti i suoi branchi, fuori dalla zona sicura, e cadono le pietre', () => {
    const mappa = caricaMappa('valle_lumeria'), b = banco(mappa), quanti = mappa.branchi.reduce((s, x) => s + x.quanti, 0) + (mappa.covi ?? []).reduce((s, x) => s + x.quanti + (x.elite ? 1 : 0), 0);
    expect(b.mostri().length).toBeGreaterThanOrEqual(quanti); // in più ci sono i piccoli e le scorte di chi li ha
    for (const x of mappa.branchi) expect(b.mostri().filter((e) => e.modello === x.mostro && Math.hypot(e.x - x.x, e.z - x.z) < x.raggio + 3).length, x.mostro).toBeGreaterThan(0); for (const e of b.mostri()) expect(sicura(b.m, e.x, e.z)).toBe(false);
    b.avanza(110); expect([...b.m.entita.values()].some((e) => e.tipo === 'pietra')).toBe(true);
  });
  it('chi ha un nome proprio è uno solo, anche se la mappa ne scrive di più', () => {
    const b = banco({ branchi: [{ mostro: 'madre_orsa', x: 0, z: 0, raggio: 6, quanti: 5, unico: true }, { mostro: 'volpe_rossa', x: 60, z: 0, raggio: 6, quanti: 3 }] });
    expect(b.mostri().filter((e) => e.modello === 'madre_orsa').length).toBe(1); expect(b.mostri().filter((e) => e.modello === 'volpe_rossa').length).toBe(3);
  });
  it('con più gente la ricomparsa è più veloce, mai oltre il doppio', () => {
    const attesa = (gente: number) => {
      const b = banco({ branchi: [{ mostro: 'volpe_rossa', x: 0, z: 0, raggio: 3, quanti: 1 }] }), l = Array.from({ length: gente }, (_, i) => b.giocatore(10 + i, 0, 2, 'P' + i));
      b.m.s.combattimento.infliggi(l[0]!, b.mostri()[0]!, { coeff: 0, tipo: 'normale', fisso: 999 }); b.avanza(3.6); let t = 0; while (!b.mostri().length && t < 60) { b.avanza(0.5); t += 0.5; } return t;
    };
    const solo = attesa(1), folla = attesa(20); expect(solo).toBeGreaterThan(TIPI_MOSTRO.normale!.ricomparsa - 1.5); expect(folla).toBeLessThan(solo * 0.6); expect(folla).toBeGreaterThanOrEqual(solo / 2 - 0.5);
  });
  it('200 mostri svegli contro 8 giocatori: un passo costa pochi millisecondi', () => {
    const b = banco({ branchi: Array.from({ length: 25 }, (_, i) => ({ mostro: ['lupo_grigio', 'volpe_famelica', 'cinghiale', 'orso_bruno', 'arciere_osso'][i % 5]!, x: (i % 5) * 14 - 28, z: Math.floor(i / 5) * 14 - 28, raggio: 6, quanti: 8 })) });
    const l = Array.from({ length: 8 }, (_, i) => b.giocatore((i % 4) * 16 - 24, Math.floor(i / 4) * 16 - 8, 10, 'P' + i));
    b.avanza(3); for (const e of b.mostri()) b.m.s.combattimento.infliggi(l[e.id % 8]!, e, { coeff: 0, tipo: 'normale', fisso: 1 }); b.avanza(2);
    const n = 400, t0 = lavoro(); b.avanza(n * 0.05, () => l.forEach((g, i) => { g.x += Math.sin(b.m.ora + i) * 0.2; b.sim.ritira(g.id); })); const ms = (lavoro() - t0) / n;
    const svegli = b.mostri().filter((e) => mente(e).stato !== 'dorme').length, lotta = b.mostri().filter((e) => mente(e).stato === 'insegue').length;
    console.log(`passo medio ${ms.toFixed(2)} ms, mostri svegli ${svegli}, in lotta ${lotta}`);
    expect(svegli).toBeGreaterThan(190); expect(ms).toBeLessThan(25);
  }, 30000);
});

describe('sciame e covi', () => {
  const uccidi = (b: ReturnType<typeof banco>, g: ReturnType<ReturnType<typeof banco>['giocatore']>) => { for (const e of b.mostri()) if (!e.morto) b.m.s.combattimento.infliggi(g, e, { coeff: 0, tipo: 'normale', fisso: 1e6 }); };
  it('sciame: ogni 20 minuti, per 90 s il branco si rigenera di continuo', () => {
    const b = banco({ branchi: [{ mostro: 'volpe_rossa', x: 0, z: 0, raggio: 5, quanti: 4 }] }), g = b.giocatore(12, 0, 3); b.avanza(20 * 60 - 5); expect(b.tipo('annuncio').length).toBe(0); b.eventi.length = 0;
    b.avanza(6); expect(b.tipo('annuncio')[0]!.chiave).toBe('sciame.inizio'); let n = 0; const conta = () => b.tipo('caduto').length;
    for (let k = 0; k < 8; k++) { uccidi(b, g); b.avanza(10); } n = conta(); expect(n).toBeGreaterThanOrEqual(28);   // senza sciame ricompaiono in 14 s: al massimo 24
    b.avanza(12); expect(b.tipo('annuncio').some((a) => a.chiave === 'sciame.fine')).toBe(true);
  });
  it('covo: mostri fitti e un\'élite, tutto torna in 3 minuti', () => {
    const b = banco({ covi: [{ x: 0, z: 0, raggio: 18, mostri: ['ossuto_tumuli', 'sentinella_tumuli'], quanti: 30, elite: 'custode_cripta' }] }), g = b.giocatore(0, 30, 22); expect(b.mostri().length).toBe(31);
    b.avanza(1); uccidi(b, g); b.avanza(170); expect(b.mostri().length).toBe(0); b.avanza(20); expect(b.mostri().length).toBe(31);
  });
});
