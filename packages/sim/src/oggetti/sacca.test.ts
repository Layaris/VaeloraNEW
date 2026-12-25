// La borsa a parte per materiali e cose delle missioni (docs/06.3): non occupano spazio, ma si contano, si consumano, si vendono e si depositano come prima.
import { CASELLE, CASELLE_MAGAZZINO, PILE_SACCA, voceCatalogo } from '@vaelora/shared';
import { expect, it } from 'vitest';
import type { Entita } from '../nucleo.ts';
import { type Banco, banco } from '../mondo/banco.ts';
import { borsaVuota, conta, metti, ordina } from './borsa.ts';

let n = 0;
function prova() {
  const b = banco({ png: ['mercante_generale', 'custode', 'fabbro'].map((id, i) => ({ id, x: i * 50, z: 0, dir: 0 })) }), e = b.giocatore(0, 0, 20), st = e.g!.stato, dai = (id: string, o = {}) => { const x = b.m.s.oggetti.crea(id, o); return b.m.s.oggetti.dai(e, x) ? x : null; };
  const fai = (c: object) => { b.sim.comando(e.id, { op: 'k' + ++n, ...c } as never); return b.tipo('esito').at(-1) as any; };
  const riempi = () => { while (dai('collana_1')); while (dai('polvere_brace', { quanti: 200 })); };
  return { b, e, st, dai, fai, riempi, pagine: () => st.borsa.slice(0, CASELLE), sacca: () => st.borsa.slice(CASELLE).filter((o) => !!o) };
}
const vicinoA = (b: Banco, e: Entita, id: string) => { const p = b.m.mappa.png.find((k) => k.id === id)!; e.x = p.x; e.z = p.z + 1; };

it('con le pagine piene i materiali e le cose del Saggio entrano lo stesso, il resto no', () => {
  const { dai, riempi, pagine, sacca, st } = prova(); riempi(); expect(dai('collana_1')).toBeNull();
  const prima = JSON.stringify(pagine());
  for (const id of ['zanna_di_lupo', 'scheggia_mistica', 'cuore_di_pietra', 'occhio_lucido']) expect(dai(id, { quanti: 150 })).not.toBeNull();
  dai('zanna_di_lupo', { quanti: 120 });
  expect(sacca().map((o) => [o!.id, o!.quanti])).toEqual([['zanna_di_lupo', 200], ['scheggia_mistica', 150], ['cuore_di_pietra', 150], ['occhio_lucido', 150], ['zanna_di_lupo', 70]]);
  expect(JSON.stringify(pagine())).toBe(prima); expect(conta(st.borsa, 'zanna_di_lupo')).toBe(270);
});
it('non si spostano e niente entra nella loro borsa trascinandolo', () => {
  const { dai, fai, st } = prova(); dai('zanna_di_lupo'); dai('spada_1');
  for (const [da, a] of [[CASELLE, 5], [0, CASELLE], [0, CASELLE + 1]]) expect(fai({ t: 'sposta', da, a }).motivo).toBe('fuori');
  expect(st.borsa[CASELLE]!.id).toBe('zanna_di_lupo'); expect(st.borsa[0]!.id).toBe('spada_1');
});
it('si buttano, si vendono e si depositano dalla loro casella; nel magazzino occupano un posto', () => {
  const { b, e, dai, fai, st } = prova(); dai('zanna_di_lupo', { quanti: 50 });
  expect(fai({ t: 'butta', casella: CASELLE, quanti: 10 }).ok).toBe(true); expect(st.borsa[CASELLE]!.quanti).toBe(40);
  vicinoA(b, e, 'mercante_generale'); expect(fai({ t: 'vendi', casella: CASELLE, quanti: 10 }).ok).toBe(true); expect(st.borsa[CASELLE]!.quanti).toBe(30);
  expect(fai({ t: 'riacquista', uid: st.venduti![0]!.oggetto.uid }).ok).toBe(true); expect(conta(st.borsa, 'zanna_di_lupo')).toBe(40);
  vicinoA(b, e, 'custode'); expect(fai({ t: 'magazzino', azione: 'deposita', da: CASELLE, a: 7 }).ok).toBe(true); expect(st.magazzino!.length).toBe(CASELLE_MAGAZZINO); expect(st.magazzino!.filter((o) => o).length).toBe(1);
  expect(conta(st.borsa, 'zanna_di_lupo')).toBe(0); const i = st.magazzino!.findIndex((o) => o); expect(fai({ t: 'magazzino', azione: 'preleva', da: i, a: 3 }).ok).toBe(true); expect(st.borsa[3]).toBeNull(); expect(st.borsa[CASELLE]!.quanti).toBe(40);
});
it('il Fabbro li trova e li consuma', () => {
  const { b, e, dai, fai, st } = prova(); const s = dai('spada_5', { piu: 4 })!; st.aurei = 1e7; for (const id of ['zanna_di_lupo', 'fibbia_di_ferro_nero', 'scheggia_mistica', 'cuore_di_pietra']) dai(id, { quanti: 100 });
  const tutti = () => st.borsa.slice(CASELLE).reduce((s, o) => s + (o?.quanti ?? 0), 0), prima = tutti(); vicinoA(b, e, 'fabbro');
  expect(fai({ t: 'potenzia', casella: st.borsa.findIndex((o) => o?.uid === s.uid), aiuti: [] }).ok).toBe(true); expect(tutti()).toBeLessThan(prima);
});
it('Ordina riunisce le pile, toglie i buchi e lascia ogni cosa dalla sua parte', () => {
  const b = borsaVuota(), pila = (id: string, quanti: number, uid: string) => ({ uid, id, quanti, piu: 0, rarita: 'comune' as const, livello: voceCatalogo(id).livello });
  b[44] = pila('polvere_brace', 5, 'a'); b[CASELLE + 3] = pila('scheggia_mistica', 120, 'b'); b[CASELLE + 9] = pila('scheggia_mistica', 90, 'c'); b[CASELLE + 11] = pila('zanna_di_lupo', 1, 'd');
  const n = ordina(b)!; expect(n[0]!.id).toBe('polvere_brace'); expect(n.length).toBe(CASELLE + 3); expect(n.slice(CASELLE).map((o) => o!.quanti)).toEqual([200, 10, 1]);
});
it('un personaggio salvato con i materiali nelle pagine li ritrova nella borsa a parte, senza perderne uno', () => {
  const { b, e, st } = prova(); const salva = b.sim.salva(e.id)!; salva.stato.borsa = borsaVuota(); const og = (id: string, quanti: number) => b.m.s.oggetti.crea(id, { quanti });
  salva.stato.borsa[7] = og('zanna_di_lupo', 150); salva.stato.borsa[60] = og('zanna_di_lupo', 100); salva.stato.borsa[8] = og('collana_1', 1); b.sim.esci(e.id); void st;
  const id = b.sim.entra({ t: 'entra', nome: 'Prova', classe: st.classe, corpo: st.corpo, regno: st.regno } as never, salva), dopo = b.m.giocatori.get(id)!.g!.stato.borsa;
  expect(dopo.slice(0, CASELLE).filter((o) => o).map((o) => o!.id)).toEqual(['collana_1']); expect(conta(dopo, 'zanna_di_lupo')).toBe(250);
});
it('ha un tetto tecnico: oltre, la cosa resta dov’è', () => {
  const b = borsaVuota(), una = (k: number) => ({ uid: 'u' + k, id: 'zanna_di_lupo', quanti: 200, piu: 0, rarita: 'comune' as const, livello: 1 });
  for (let k = 0; k < PILE_SACCA; k++) expect(metti(b, una(k))).toBe(true); expect(metti(b, una(-1))).toBe(false); expect(b.length).toBeLessThanOrEqual(1000);
});
