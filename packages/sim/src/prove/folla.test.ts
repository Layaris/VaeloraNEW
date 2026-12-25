// La folla: mille persone in un canale. Si controllano soprattutto conti che non dipendono dalla macchina (byte, presenze mostrate); il tempo è quello di calcolo (non l'orologio: altri programmi sulla stessa macchina lo falsano), ha un margine largo e si guarda la mediana.
import { describe, expect, it } from 'vitest';
import type { Evento, SchedaEntita } from '@vaelora/protocol';
import { creaDecodificatore } from '../codifica/index.ts';
import { MASSIME_VISTE } from '../vista/index.ts';
import { creaFolla, type Scena } from './folla.ts';

const testa = (f: ReturnType<typeof creaFolla>, secondi: number) => { const m = f.misura(secondi, 2); return { kB: m.byte / m.secondi / f.finti.length / 1000, pacchetti: m.pacchetti / m.secondi / f.finti.length, colpi: m.colpi / m.secondi }; };
const calcolo = () => { const c = ((process as unknown as { threadCpuUsage?: typeof process.cpuUsage }).threadCpuUsage ?? process.cpuUsage)(); return (c.user + c.system) / 1000; };
const mediana = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1]!;

describe('folla', () => {
  it('chi colpisce o è colpito si vede sempre, i pacchetti si leggono e nessuno sente parlare di chi non vede', () => {
    const f = creaFolla({ quanti: 260, scena: 'mischia' }), scelti = f.finti.filter((_, i) => i % 40 === 0).map((x) => ({ id: x.id, leggi: creaDecodificatore(), vede: new Map<number, SchedaEntita>(), dati: 0, presi: 0 }));
    let massimo = 0; const sbagli: string[] = [], veri = { dati: 0, presi: 0 }, ids = new Set(scelti.map((s) => s.id)), /** velati quando hanno colpito: chi è colpito sente il colpo ma non sa da dove */ velati = new Set<number>();
    f.m.quando('danno', ({ a, da }) => { for (const e of [a, da]) if (e.effetti.some((x) => x.id === 'velo')) velati.add(e.id); if (ids.has(a.id)) veri.presi++; if (ids.has(da.id) && !velati.has(a.id)) veri.dati++; });
    const guarda = (s: (typeof scelti)[number], e: Evento) => {
      if (e.t === 'appare') s.vede.set(e.e.id, e.e); else if (e.t === 'sparisce') s.vede.delete(e.id);
      else if (e.t === 'foto') { for (const r of e.righe) if (!s.vede.has(r.id)) sbagli.push(`riga di ${r.id}, mai apparso`); }
      else if (e.t === 'colpo' && (e.a === s.id || e.da === s.id)) { if (e.a === s.id) s.presi++; if (e.da === s.id) s.dati++; for (const id of [e.a, e.da]) if (id === 0 ? !velati.size /* autore taciuto: solo se è sotto il Velo */ : !s.vede.has(id) && !velati.has(id)) sbagli.push(`colpo tra ${e.da} e ${e.a}: uno non si vede`); }
      massimo = Math.max(massimo, s.vede.size);
    };
    for (let k = 0; k < 50; k++) f.giro(undefined, (id, b) => { const s = scelti.find((x) => x.id === id); if (s) for (const e of s.leggi(b)) guarda(s, e); }), velati.clear();
    expect(sbagli.slice(0, 5)).toEqual([]); expect(massimo).toBeGreaterThan(MASSIME_VISTE * 0.9); expect(massimo).toBeLessThan(MASSIME_VISTE + 80);   // chi mi colpisce si aggiunge al tetto
    // Di quello che riguarda me non si perde niente: i colpi con danno arrivano tutti, a chi li dà (se non ha preso alla cieca uno velato) e a chi li prende.
    expect(veri.presi).toBeGreaterThan(50); expect(veri.dati).toBeGreaterThan(50);
    expect(scelti.reduce((n, s) => n + s.presi, 0)).toBeGreaterThanOrEqual(veri.presi); expect(scelti.reduce((n, s) => n + s.dati, 0)).toBeGreaterThanOrEqual(veri.dati);
  }, 60_000);

  it('nella folla quello che riceve ognuno non cresce con la gente: da 250 a 1.000 persone i byte a testa non raddoppiano', () => {
    const poca = testa(creaFolla({ quanti: 250, scena: 'caccia' }), 2), tanta = testa(creaFolla({ quanti: 1000, scena: 'caccia' }), 1);
    expect(tanta.colpi).toBeGreaterThan(poca.colpi * 1.5); expect(tanta.kB / poca.kB).toBeLessThan(2); expect(tanta.kB).toBeLessThan(18); expect(tanta.pacchetti).toBeGreaterThan(9);
  }, 120_000);

  it.each<[Scena, number]>([['sparsi', 60], ['grande', 60], ['caccia', 60], ['mischia', 100]])('%s: mille persone, passo e codifica con margine largo', (scena, limite) => {
    // Misurati circa 15, 15 e 40 ms (node tools/b/folla.mjs --processore); prima delle ottimizzazioni 70, 221 e oltre 300. Il limite serve a fermare un ritorno indietro, non a dare un voto alla macchina.
    const f = creaFolla({ quanti: 1000, scena, orologio: calcolo }); let ms = Infinity;
    for (let prova = 0; prova < 3 && ms > limite / 2; prova++) { const m = f.misura(1, prova ? 0 : 2); ms = Math.min(ms, mediana(m.codificaMs.map((c, i) => c + (m.passoMs[i * 2]! + m.passoMs[i * 2 + 1]!) / 2))); }
    expect(ms).toBeLessThan(limite);
  }, 180_000);
});
