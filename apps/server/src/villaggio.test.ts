// Quello che si compra nel Borgo resta dopo essere usciti (docs/41, acceso il 30/12/2026): titolo e tintura al personaggio, pagina del magazzino a tutto il conto.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Comando, Evento, Oggetto } from '@vaelora/protocol';
import { CASELLE_MAGAZZINO, PER_PAGINA, TINTURE, TITOLI_IN_VENDITA, VILLAGGIO } from '@vaelora/shared';
import { CHIUSURA } from '@vaelora/sim/src/codifica/index.ts';
import { accese, cosa, dentro, eroe, regno, respira } from './banco-prova.ts';

type Linea = Awaited<ReturnType<typeof dentro>>; type E = Extract<Evento, { t: 'esito' }>; const V1 = 'valle_lumeria/1';
beforeEach(() => { vi.setSystemTime(Date.UTC(2026, 11, 30, 9)); vi.spyOn(console, 'error').mockImplementation(() => {}); }); afterEach(() => { vi.restoreAllMocks(); });
let n = 0; const di = async (l: Linea, c: object) => { const op = `b${++n}`; l.invia({ op, ...c } as unknown as Comando); await respira(150); return l.eventi.find((e): e is E => e.t === 'esito' && e.op === op)!; };
const chi = (nome: string) => { for (const s of [...accese].reverse()) { const e = eroe(nome, s); if (e) return e; } throw new Error('non c’è ' + nome); };
function davanti(nome: string, persona: string) { const e = chi(nome), s = accese.find((x) => x.mondo.giocatori.get(e.id) === e)!, p = s.mondo.mappa.png.find((q) => q.id === persona)!; e.x = p.x + 1; e.z = p.z; return { e, s }; }
const tanti = (id: string): Oggetto => cosa(id, { quanti: 300 });

test('titolo, tintura e pagina: comprati, usciti, rientrati, ancora lì; e la pagina vale per l’altro personaggio', async () => {
  const r = regno(), g = await r.ospite('telefono-a'), a = await dentro(r.zona(V1), 'Aria', g), { e, s } = davanti('Aria', VILLAGGIO.titoli.persona), st = e.g!.stato; st.livello = e.livello = 26; st.aurei = 1_000_000; st.borsa.fill(null); ['zanna_di_lupo', 'fibbia_di_ferro_nero', 'scheggia_mistica', 'pergamena_dell_incisione'].forEach((id, i) => { st.borsa[190 + i] = tanti(id); }); const corpo = st.indossato.armatura ?? (st.indossato.armatura = cosa('corazza_1')); s.mondo.sporca(e, 'borsa', 'indossato', 'aurei', 'livello');
  const v = TITOLI_IN_VENDITA[3]!, c = TINTURE.find((t) => t.id === 'mora')!; expect(await di(a, { t: 'villaggio', fai: 'titolo', luogo: v.id })).toMatchObject({ ok: true }); davanti('Aria', 'mercante_stoffe'); expect(await di(a, { t: 'tingi', id: c.id })).toMatchObject({ ok: true }); davanti('Aria', 'custode'); expect(await di(a, { t: 'villaggio', fai: 'pagina' })).toMatchObject({ ok: true });
  const resta = 1_000_000 - v.aurei - c.aurei - VILLAGGIO.pagine.prezzi[0]!; expect(st.aurei).toBe(resta); a.cade(CHIUSURA.esco); await respira(800);
  const a2 = await dentro(r.zona(V1), 'Aria', g), d = chi('Aria'), q = d.g!.stato; expect([q.aurei, q.titolo, q.titoli, d.titolo]).toEqual([resta, v.id, [v.id], v.id]); expect(q.indossato.armatura).toMatchObject({ uid: corpo.uid, tinta: c.id }); expect(q.magazzino!.length).toBe(CASELLE_MAGAZZINO + PER_PAGINA);
  a2.cade(CHIUSURA.esco); await respira(800); await dentro(r.zona(V1), 'Bice', g); const b = chi('Bice').g!.stato; expect(b.magazzino!.length).toBe(CASELLE_MAGAZZINO + PER_PAGINA); expect(b.titoli ?? []).toEqual([]);
});
