// Le tinture (docs/41, accese il 30/12/2026), con i dati veri: si paga una volta sola, cambia solo il colore, il colore segue il pezzo.
import { readFileSync } from 'node:fs';
import { afterEach, expect, test } from 'vitest';
import type { Comando, Oggetto } from '@vaelora/protocol';
import { accendiTinture, CATALOGO, costoTintura, TINTURE, tintureAccese } from '@vaelora/shared';
import type { Entita } from '../nucleo.ts';
import { type Banco, banco } from '../mondo/banco.ts';

let n = 0; const PNG = { png: [{ id: 'mercante_stoffe', x: 1, z: 0, dir: 0 }] }; afterEach(() => accendiTinture());
const tingi = (b: Banco, e: Entita, id: string | null, op = 't' + ++n) => { b.eventi.length = 0; b.sim.comando(e.id, { t: 'tingi', op, id } as Comando); return b.tipo('esito').at(-1) as { ok: boolean; motivo?: string; dati?: Record<string, unknown> }; };
const cosa = (id: string, altro: Partial<Oggetto> = {}): Oggetto => ({ uid: 'u' + ++n, id, quanti: 1, piu: 0, rarita: 'comune', livello: CATALOGO.get(id)!.livello, incisioni: [], ...altro }) as Oggetto;
function mondo(aurei = 1e6, armatura = 'corazza_20') { const b = banco(PNG as never), e = b.giocatore(0, 0, 26), st = e.g!.stato; st.aurei = aurei; st.indossato.armatura = cosa(armatura, { piu: 5 }); ['zanna_di_lupo', 'fibbia_di_ferro_nero', 'scheggia_mistica', 'pergamena_dell_incisione'].forEach((id, i) => { st.borsa[190 + i] = cosa(id, { quanti: 400 }); }); b.m.s.giocatore.ricalcola(e); return { b, e, st, quanti: (id: string) => st.borsa.reduce((k, o) => k + (o?.id === id ? o.quanti : 0), 0) }; }

test('accese nei dati, otto, da 40.000 a 300.000 Aurei, con il nome inglese', () => {
  expect(tintureAccese()).toBe(true); expect(TINTURE.length).toBe(8); const en = JSON.parse(readFileSync('content/testi/en-nomi.json', 'utf8')) as Record<string, string>;
  for (const t of TINTURE) { expect(t.aurei).toBeGreaterThanOrEqual(40000); expect(t.aurei).toBeLessThanOrEqual(300000); expect(t.materiali * t.schegge * t.pergamene, t.id).toBeGreaterThan(0); expect(en[t.nome], t.nome).toBeTruthy(); }
});
test('ogni armatura di una serie si può tingere, e gli ingredienti esistono', () => {
  const armature = [...CATALOGO.values()].filter((v) => v.posto === 'armatura' && v.serie); expect(armature.length).toBeGreaterThan(20); for (const v of armature) { const c = costoTintura(v, TINTURE[0]!); expect(c, v.id).not.toBeNull(); for (const x of c!.materiali) expect(CATALOGO.has(x.id), `${v.id}: ${x.id}`).toBe(true); } expect(costoTintura({ id: 'spada_20' }, TINTURE[0]!)).toBeNull();
});
test('si paga una volta sola, si vede addosso, nessun numero cambia, e toglierla è gratis', () => {
  const { b, e, st, quanti } = mondo(), t = TINTURE.find((x) => x.id === 'notte')!, forza = () => JSON.stringify([st.attacco, st.difesa, st.vitaMax, st.critico]), prima = forza(); expect(tingi(b, e, 'notte', 'sola')).toMatchObject({ ok: true, dati: { aurei: -t.aurei } }); expect(tingi(b, e, 'notte', 'sola').ok).toBe(true);
  expect(st.aurei).toBe(1e6 - t.aurei); expect([quanti('fibbia_di_ferro_nero'), quanti('scheggia_mistica'), quanti('pergamena_dell_incisione'), quanti('zanna_di_lupo')]).toEqual([400 - t.materiali, 400 - t.schegge, 400 - t.pergamene, 400]); expect(e.aspetto?.tinta).toBe('notte'); expect(forza()).toBe(prima); expect(tingi(b, e, 'notte').motivo).toBe('stessa');
  expect(tingi(b, e, null)).toMatchObject({ ok: true }); expect(st.indossato.armatura!.tinta).toBeUndefined(); expect(e.aspetto?.tinta).toBeUndefined(); expect(st.aurei).toBe(1e6 - t.aurei); expect(tingi(b, e, null).motivo).toBe('stessa');
});
test('dice di no senza prendere niente: pochi Aurei, pochi materiali, col lucchetto, senza armatura, lontano, colore che non c’è, spente', () => {
  const p = mondo(39_999); expect(tingi(p.b, p.e, 'grano').motivo).toBe('aurei'); expect([p.st.aurei, p.quanti('fibbia_di_ferro_nero')]).toEqual([39_999, 400]);
  const { b, e, st } = mondo(); st.borsa[191]!.bloccato = true; expect(tingi(b, e, 'grano')).toMatchObject({ ok: false, motivo: 'materiali', dati: { id: 'fibbia_di_ferro_nero' } }); st.borsa[191]!.bloccato = false; expect(tingi(b, e, 'arcobaleno').motivo).toBe('sconosciuta'); accendiTinture(false); expect(tingi(b, e, 'grano').motivo).toBe('niente_qui'); accendiTinture();
  const o = st.indossato.armatura!; delete st.indossato.armatura; expect(tingi(b, e, 'grano').motivo).toBe('vuota'); st.indossato.armatura = o; e.x += 30; expect(tingi(b, e, 'grano').motivo).toBe('lontano'); expect(st.aurei).toBe(1e6);
});
