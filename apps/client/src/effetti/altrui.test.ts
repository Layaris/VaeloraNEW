// Le magie degli altri giocatori (docs/CONTRATTI.md): a zero non si vede niente, a metà coprono molto meno, le proprie restano piene.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Effetti, type Autore, type Mira } from './abilita.ts';
import { DEL_ECLISSARIO } from './eclissario.ts';
import { DEL_NINJA } from './ninja.ts';
import { DELLA_SCIAMANA } from './sciamana.ts';
const DEL_GUERRIERO = ['ruota_tempesta', 'carica_leone', 'fendente_sole', 'furia_guerriera', 'lama_ardente', 'colpo_spaccaguardia', 'urlo_guerra', 'pestone_sismico', 'affondo_ruggente', 'pelle_bronzo', 'spirito_indomito'];
const TUTTE = [...DEL_GUERRIERO, ...DEL_NINJA, ...DEL_ECLISSARIO, ...DELLA_SCIAMANA];
interface Conta { copre: number; luce: number; forme: number; sassi: number; lampi: number; scosse: number; addosso: number }
function prova(mio: boolean, altrui: number, fai: (e: Effetti, a: Autore, avanti: (s: number) => void) => void): Conta {
  const n: Conta = { copre: 0, luce: 0, forme: 0, sassi: 0, lampi: 0, scosse: 0, addosso: 0 }, scena = new THREE.Scene(), e = new Effetti(scena, () => 0, 900, { scuoti: () => { n.scosse++; }, ferma() {} }, 2), pos = new THREE.Vector3(), petto = new THREE.Vector3(), mire: Mira[] = [{ x: 1, y: 0, z: 4, alto: 1.6 }]; e.altrui = altrui; e.occhio.set(0, 6, -14);
  const p = e.particelle as unknown as Record<'luce' | 'copre', { nasce(s: unknown): void }>; for (const k of ['luce', 'copre'] as const) vi.spyOn(p[k], 'nasce').mockImplementation(() => { n[k]++; });
  const d = e.detriti as unknown as { nuovo(): unknown }, nuovo = d.nuovo.bind(d); d.nuovo = () => { n.sassi++; return nuovo(); };
  const energia = { grado: 0, mia: 1, avvolgi() { if (this.mia > 0) n.addosso++; }, scatta() { if (this.mia > 0) n.addosso++; }, striscia() { if (this.mia > 0) n.addosso++; }, metallo() {}, lampo() {}, tieni() {}, accesa: 0 };
  const a = { pos, dir: 0.4, petto: () => petto.copy(pos).setY(1.2), mio, energia, grado: () => 3, mira: () => mire[0], tutti: () => mire } as unknown as Autore; let t = 0; const forme = e.forme as unknown as { attivi: unknown[] }, avanti = (s: number) => { for (const fine = t + s; t < fine; ) { t += 1 / 60; const prima = forme.attivi.length; e.aggiorna(t); n.forme += Math.max(0, forme.attivi.length - prima); } n.lampi = (e as unknown as { luci: { forza: number }[] }).luci.filter((q) => q.forza > 0).length; };
  avanti(0.05); fai(e, a, avanti); return n;
}
const colpi = (e: Effetti, a: Autore, avanti: (s: number) => void) => { for (let i = 1; i <= 5; i++) { e.mossa('base' + i, a, 0.5); avanti(0.8); } e.impatto(new THREE.Vector3(0, 1, 2), 0, true, undefined, a.mio); e.trascina(0, 2, 0, 1, a.mio); avanti(0.6); };
describe('le magie degli altri giocatori', () => {
  it('a zero non nasce niente: né fuoco, né fumo, né sassi, né luci, né scosse; anche se si spegne a metà della magia', () => {
    const niente = { copre: 0, luce: 0, forme: 0, sassi: 0, lampi: 0, scosse: 0, addosso: 0 };
    for (const id of TUTTE) expect(prova(false, 0, (e, a, av) => { e.mossa(id, a, 0.9); av(4); }), id).toEqual(niente);
    expect(prova(false, 0, colpi)).toEqual(niente);
    for (const id of ['fendente_sole', 'tempesta', 'cielo_frecce']) expect(prova(false, 1, (e, a, av) => { e.mossa(id, a, 0.9); e.altrui = 0; const p = e.particelle as unknown as Record<'luce' | 'copre', { nasce: { mockClear(): void; mock: { calls: unknown[] } } }>; p.copre.nasce.mockClear(); p.luce.nasce.mockClear(); av(4); expect(p.copre.nasce.mock.calls.length + p.luce.nasce.mock.calls.length, id).toBe(0); }).scosse, id).toBe(0);
  });
  it('le proprie restano piene qualunque sia quel numero', () => { for (const id of ['ruota_tempesta', 'tempesta', 'esplosione_ombra', 'pioggia_lame']) { const a = prova(true, 0, (e, q, av) => { e.mossa(id, q, 0.9); av(4); }), b = prova(true, 1, (e, q, av) => { e.mossa(id, q, 0.9); av(4); }); expect(a.copre + a.luce, id).toBeGreaterThan(30); expect((a.copre + a.luce) / (b.copre + b.luce), id).toBeGreaterThan(0.85); } });
  it('a un quinto quello che copre i corpi è meno della metà', () => { for (const id of ['fendente_sole', 'tempesta', 'esplosione_ombra']) { const fa = (e: Effetti, q: Autore, av: (s: number) => void) => { e.mossa(id, q, 0.9); av(4); }, somma = (k: number) => { let n = 0; for (let i = 0; i < 8; i++) n += prova(false, k, fa).copre; return n; }, a = somma(0.2), b = somma(1); /* otto volte: gli sbuffi nascono a caso e una volta sola balla */ expect(a / Math.max(1, b), id).toBeLessThan(0.55); } });
});
