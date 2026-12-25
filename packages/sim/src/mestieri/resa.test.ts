// Quanto rende un'ora di ogni mestiere rispetto alla caccia dello stesso livello (docs/30.5, docs/13.1).
// Una persona di mano media lavora un'ora vera nella Valle con i luoghi proposti. Con MISURE=1 stampa la tabella.
import { describe, expect, it } from 'vitest';
import { caricaMappa } from '@vaelora/mappe';
import { creaCaso, dovePesce, MESTIERI, QUOTA_VENDITA, voceCatalogo } from '@vaelora/shared';
import economia from '../../../../dati/economia.json' with { type: 'json' };
import proposti from '../../../../dati/proposte/luoghi-mestieri.json' with { type: 'json' };
import type { Entita, Evento } from '../nucleo.ts';
import { banco } from '../mondo/banco.ts';

type Ev = Extract<Evento, { t: 'mestiere' }>;
const vera = caricaMappa('valle_lumeria'), mappa = { ...vera, branchi: [], pietre: [], covi: [], png: [...vera.png, ...proposti.png.filter((p) => !vera.png.some((q) => q.id === p.id))], acque: vera.acque ?? proposti.acque, vene: vera.vene ?? proposti.vene, erbe: vera.erbe ?? proposti.erbe, falo: vera.falo ?? proposti.falo };
/** m al secondo a piedi, strada vera più lunga della linea retta, secondi per capire e toccare */
const PASSO_MS = 6, GIRI = 1.25, REAZIONE = 0.45;
const caccia = (l: number) => { const p = economia.perLivello, i = Math.max(1, p.findIndex((x) => x.livello >= l)), a = p[i - 1]!, b = p[i]!; return a.aureiOra + (b.aureiOra - a.aureiOra) * (l - a.livello) / (b.livello - a.livello); };

function prova(livello: number, grado: number, seme = 21, mano = 77) {
  const b = banco(mappa, seme), c = creaCaso(mano), e = b.giocatore(16, -61.5, livello); e.g!.stato.borsa.fill(null); e.g!.stato.mestieri = { canna: grado, piccone: grado, pescati: 0, scavati: 0, record: {}, ricette: [] };
  const ultimo = () => { const l = b.eventi.filter((k) => k.ev.t === 'mestiere' && (k.a as { solo?: number }).solo === e.id); return l.at(-1)?.ev as Ev | undefined; }, presi = new Map<string, number>();
  const segna = () => { const p = ultimo()?.fine?.preso; if (p) presi.set(p.cosa, (presi.get(p.cosa) ?? 0) + p.quanti); e.g!.stato.borsa.fill(null); b.eventi.length = 0; return p; };
  const va = (x: number, z: number) => { b.avanza(Math.hypot(x - e.x, z - e.z) * GIRI / PASSO_MS + 0.05); e.x = x; e.z = z; };
  return { b, c, e, ultimo, presi, segna, va, valore: () => [...presi].reduce((s, [id, n]) => s + voceCatalogo(id).prezzo * n, 0) };
}
/** la media di quattro persone: con una sola il Pesce Lanterna, raro e caro, sposta la resa di un quinto (misurato il 25/12/2026 su dodici) */
const pesca = (livello: number, grado: number, esca?: string) => { const r = [1, 2, 3, 4].map((k) => pescaUno(livello, grado, k, esca)); return { valore: r.reduce((s, x) => s + x.valore, 0) / r.length, speso: r.reduce((s, x) => s + x.speso, 0) / r.length }; };
function pescaUno(livello: number, grado: number, seme: number, esca?: string) {
  const p = prova(livello, grado, seme, seme * 7 + 1), { b, c, e } = p; let speso = 0; const riva = mappa.acque[0]!; e.x = riva.x; e.z = riva.z + 3.4;
  while (b.m.ora < 4 * 3600) {   // quattro ore: un'ora sola dipende troppo da un Pesce Lanterna in più o in meno
    if (esca) { b.m.s.oggetti.dai(e, b.m.s.oggetti.crea(esca, { quanti: 1 })); speso += voceCatalogo(esca).prezzo; } b.sim.comando(e.id, { t: 'mestiere', fai: 'lancia', ...(esca && { cosa: esca }) }); let v = p.ultimo()!, n = 0;
    while (v.pesca?.fase === 'attesa') { b.avanza(0.05); v = p.ultimo()!; } b.avanza(c.tra(0.3, 0.7)); b.sim.comando(e.id, { t: 'mestiere', fai: 'tira', verso: 0 }); v = p.ultimo()!;
    if (v.pesca?.fase === 'lotta') { const g = v.pesca.guizzi!, da = v.pesca.da; b.avanza(v.pesca.a - da + 0.1, () => { if (n++ % 3 === 0 && b.m.ora - da > 0.4) b.sim.comando(e.id, { t: 'mestiere', fai: 'tira', verso: dovePesce(g, b.m.ora - da - 0.4) + c.tra(-0.4, 0.4) }); }); }
    p.segna(); b.avanza(2.5);
  }
  return { valore: p.valore() / b.m.ora * 3600, speso: speso / b.m.ora * 3600 };
}
function raccoglie(livello: number, grado: number, che: 'vena' | 'erba', solo?: string) {
  const p = prova(livello, grado), { b, c, e } = p, fatte = new Set<number>(), buone = new Set(che === 'erba' ? MESTIERI.erbe!.erbe.map((x) => 'erba_' + x.id) : MESTIERI.miniera!.minerali.filter((x) => x.piccone <= grado).map((x) => 'vena_' + x.id));
  while (b.m.ora < 3600) {
    const l = [...b.m.entita.values()].filter((x) => (solo ? x.modello === solo : buone.has(x.modello)) && !fatte.has(x.id)), quanto = (x: Entita) => voceCatalogo(x.modello.slice(5)).prezzo * (che === 'vena' ? 8 : 2) / (Math.hypot(x.x - e.x, x.z - e.z) * GIRI / PASSO_MS + (che === 'vena' ? 5 : 2)), x = l.sort((a, d) => quanto(d) - quanto(a))[0];
    if (!x) { b.avanza(1); continue; } fatte.add(x.id); p.va(x.x + 1.2, x.z); if (!b.m.entita.has(x.id)) continue; b.sim.comando(e.id, { t: 'interagisci', id: x.id });
    if (che === 'erba') b.avanza(1.6); else while (p.ultimo()?.scavo) { const s = p.ultimo()!.scavo!, bene = c.prova(0.85); b.avanza(REAZIONE + c.tra(0, 0.25)); b.sim.comando(e.id, { t: 'mestiere', fai: 'colpo', n: s.n, x: s.x + (bene ? 0 : 0.5), y: s.y }); }
    p.segna(); b.avanza(0.4);
  }
  return { valore: p.valore() / b.m.ora * 3600, speso: 0 };
}

describe('un\'ora di mestiere contro un\'ora di caccia', () => {
  const righe: Record<string, Record<string, string | number>> = {}, conta = (nome: string, livello: number, r: { valore: number; speso: number }) => { const lordo = caccia(livello), sicuro = r.valore * QUOTA_VENDITA - r.speso; righe[nome] = { livello, 'caccia/ora': Math.round(lordo), 'dal mercante/ora': Math.round(sicuro), '% sicura': Math.round(sicuro / lordo * 100), 'a prezzo pieno/ora': Math.round(r.valore - r.speso), '% piena': Math.round((r.valore - r.speso) / lordo * 100) }; return { sicura: sicuro / lordo, piena: (r.valore - r.speso) / lordo }; };
  it('chi vende agli altri guadagna circa come a caccia, chi vende al mercante sempre molto meno: nessuno stampa Aurei stando al sicuro', () => {
    const prove = [
      conta('pesca, canna 1', 10, pesca(10, 1)), conta('pesca, canna 2, verme', 15, pesca(15, 2, 'verme_di_terra')), conta('pesca, canna 3, grillo', 20, pesca(20, 3, 'grillo_verde')), conta('pesca, canna 4, grillo', 26, pesca(26, 4, 'grillo_verde')),
      conta('erbe', 15, raccoglie(15, 0, 'erba')), conta('miniera, piccone 1', 20, raccoglie(20, 1, 'vena')), conta('miniera, piccone 2', 22, raccoglie(22, 2, 'vena')), conta('miniera, piccone 3', 26, raccoglie(26, 3, 'vena')),
    ];
    if (process.env.MISURE) console.table(righe);
    for (const [k, p] of prove.entries()) { const nome = Object.keys(righe)[k]!; expect(p.piena, nome).toBeGreaterThan(0.55); expect(p.piena, nome).toBeLessThan(1.35); expect(p.sicura, nome).toBeGreaterThan(0.08); expect(p.sicura, nome).toBeLessThan(0.4); }
  }, 240000);
});
