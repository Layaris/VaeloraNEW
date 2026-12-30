// I branchi di volpe d'argento e orso bruno sono da cinque (docs/29, riga 55): chi li caccia al livello giusto, da solo, aspetta meno e non cade di più che con tre. Con MISURE=1 stampa la tabella.
import { expect, test } from 'vitest';
import { type Classe } from '@vaelora/protocol';
import { curvaDi, DATI, MOSTRI } from '@vaelora/shared';
import { distanza, versoDa } from '../combattimento/geometria.ts';
import { banco } from './banco.ts';

const MINUTI = +(process.env.MINUTI ?? 3), CLASSI = ['guerriero', 'ninja', 'eclissario', 'sciamana'] as const;
/** gioca nel territorio del branco con quello che ha addosso chi arriva dalla storia (come in prima-pietra.test.ts): va dal più vicino, beve sotto metà vita, si rialza e ricomincia */
function caccia(mostro: string, quanti: number, classe: Classe, seme: number) {
  const L = MOSTRI.get(mostro)!.livello, T = curvaDi(L).giocatoreTipico, b = banco({ branchi: [{ mostro, x: 0, z: 0, raggio: 12, quanti }] }, seme); b.immortali = false;
  const e = b.m.giocatori.get(b.sim.entra({ t: 'entra', nome: 'Prova', classe, corpo: 'm', regno: 'solenne' }))!, st = e.g!.stato; e.livello = st.livello = L; e.x = 0; e.z = 20; b.m.s.giocatore.ricalcola(e); b.sim.comando(e.id, { t: 'via', id: DATI.classi.classi.find((c) => c.id === classe)!.dottrine[seme % 2]!.id }); for (const a of st.abilita) if (a.livello < 1) a.livello = 1;
  const V = Math.round(T.vita * 1.08), veste = () => { e.attacco = T.attacco * 0.7; e.difesa = T.difesa * 0.95; if (e.vitaMax !== V) { e.vita = e.vita / e.vitaMax * V; e.vitaMax = V; } }; veste(); e.vita = st.vita = V; let n = 0, da = -9, uccisi = 0, cadute = 0, vuoto = 0, bevute = 0; const portata = classe === 'sciamana' ? 7 : 2.2, cmd = (c: object) => b.sim.comando(e.id, { n: ++n, ...c } as never), t0 = b.m.ora;
  b.m.quando('morte', ({ chi }) => { if (chi.tipo === 'mostro') uccisi++; });
  while (b.m.ora - t0 < MINUTI * 60) {
    if (e.morto) { cadute++; e.morto = false; e.vita = V; e.x = 0; e.z = 20; e.azione = 'fermo'; } st.pozioni.vita = st.pozioni.mana = 20; e.livello = st.livello = L; st.esp = 0;
    const su = b.mostri().filter((x) => !x.morto).sort((x, y) => distanza(e, x) - distanza(e, y))[0]; if (!su) { vuoto += 0.05; cmd({ t: 'muovi', dx: 0, dz: 0, x: e.x, z: e.z }); } else {
      const dir = versoDa(e, su), lontano = distanza(e, su) > portata; cmd({ t: 'muovi', dx: lontano ? Math.sin(dir) : 0, dz: lontano ? Math.cos(dir) : 0, x: e.x, z: e.z }); if (!lontano) { const a = st.abilita.find((x) => x.livello > 0 && x.prontaA <= b.m.ora && x.mana <= st.mana); if (a) cmd({ t: 'abilita', id: a.id, dir }); cmd({ t: 'attacca', dir }); } }
    if (e.vita < V / 2 && b.m.ora - da > 1) { const q = st.pozioni.vita; cmd({ t: 'pozione', tipo: 'vita' }); if (st.pozioni.vita < q) bevute++; da = b.m.ora; } veste(); b.sim.passo();
  }
  return { uccisi, cadute, vuoto, bevute };
}
test('con cinque si aspetta meno e non si cade di più', () => {
  for (const mostro of ['volpe_argento', 'orso_bruno']) { const [tre, cinque] = [3, 5].map((quanti) => {
    const r = CLASSI.flatMap((c) => [1, 2].map((s) => caccia(mostro, quanti, c, s))), t = { uccisi: 0, cadute: 0, vuoto: 0, bevute: 0 }; for (const x of r) for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] += x[k]; const min = r.length * MINUTI;
    if (process.env.MISURE) console.log(mostro, quanti, 'uccisi al minuto', (t.uccisi / min).toFixed(1), 'cadute', t.cadute, 'in', min, 'minuti; senza nessuno', (t.vuoto / 60 / min * 100).toFixed(0) + '% del tempo; pozioni al minuto', (t.bevute / min).toFixed(1)); return t; }) as [any, any];
    expect(cinque.cadute, mostro).toBeLessThanOrEqual(tre.cadute); expect(cinque.vuoto, mostro).toBeLessThan(tre.vuoto); expect(cinque.uccisi, mostro).toBeGreaterThan(tre.uccisi); }
}, 240_000);
