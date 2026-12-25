// Un personaggio salvato quando la sua classe e la sua arma avevano un altro nome (dati/conversioni.json) si apre com'era.
import { CHIUSURA } from '@vaelora/sim/src/codifica/index.ts';
import { DATI } from '@vaelora/shared';
import { expect, test } from 'vitest';
import { accese, cosa, eroe, linea, regno, respira } from './banco-prova.ts';

const [vecchia, nuova] = Object.entries(DATI.conversioni.classi)[0]! as ['eclissario', 'eclissario'], OGGETTI = Object.entries(DATI.conversioni.oggetti as Record<string, string>);
test('salvataggio con i nomi vecchi: stesso personaggio, stessa roba, conti in pari, e niente nomi vecchi in giro', async () => {
  const r = regno(), g = await r.ospite(), entra = async () => { const l = linea(r.zona()); void l.invia({ t: 'entra', nome: 'Vesper', classe: nuova, corpo: 'f', regno: 'solenne', gettone: g }); await respira(300); return l; };
  const l = await entra(), e = eroe('Vesper'), roba = OGGETTI.map(([, n], i) => cosa(`${n}_5`, { uid: 'vecchio-' + i, piu: 7, rarita: 'raro', incisioni: [{ tipo: 'critico %', valore: 3 }] as never })); e.g!.stato.borsa.fill(null); roba.forEach((o, i) => { e.g!.stato.borsa[i * 15] = o; }); e.g!.stato.aurei = 777; l.cade(CHIUSURA.esco); await respira(500);
  // com'era scritto prima del cambio
  const c = r.conto(g) as unknown as { sql<R>(t: string, ...v: string[]): R[] }, [riga] = c.sql<{ chiave: string; scheda: string }>('SELECT chiave, scheda FROM personaggio'); expect(riga!.chiave).toBe(vecchia + '/vesper');
  let t = riga!.scheda.replaceAll(`"${nuova}"`, `"${vecchia}"`); for (const [i, [v, n]] of OGGETTI.entries()) t = t.replace(`"uid":"vecchio-${i}","id":"${n}_5"`, `"uid":"vecchio-${i}","id":"${v}_5"`); expect(t).toContain(`"classe":"${vecchia}"`); for (const [v] of OGGETTI) expect(t).toContain(`"${v}_5"`);
  c.sql('UPDATE personaggio SET scheda = ? WHERE chiave = ?', t, riga!.chiave); accese.length = 0; r.cade(); const elenco = await r.conto(g).controlla(); expect(elenco).toEqual([]);
  const d = await entra(), x = eroe('Vesper'); expect(d.chiuso).toBeNull(); expect([x.g!.stato.classe, x.modello, x.g!.stato.aurei]).toEqual([nuova, nuova, 777]); expect(x.g!.stato.borsa.filter((o) => o?.uid.startsWith('vecchio'))).toEqual(roba);
  d.cade(CHIUSURA.esco); await respira(500); const dopo = c.sql<{ scheda: string }>('SELECT scheda FROM personaggio'); expect(dopo).toHaveLength(1); for (const v of [vecchia, ...OGGETTI.map(([k]) => k + '_5')]) expect(dopo[0]!.scheda).not.toContain(`"${v}"`); expect(await r.conto(g).controlla()).toEqual([]);
});
