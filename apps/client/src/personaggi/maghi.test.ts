// Le mosse di Sciamana ed Eclissario: ogni abilità ha il suo gesto, e il gesto arriva quando la simulazione conta il danno.
import { describe, expect, it } from 'vitest';
import classi from '../../../../dati/classi.json';
import { ABILITA } from '../gioco/azioni.ts';
import { MOSSE_ECLISSARIO } from './mosse-eclissario.ts';
import { MOSSE_VENTAGLIO } from './mosse-ventaglio.ts';

interface Classe { id: string; arteBase: { id: string }; dottrine: { abilita: { id: string }[] }[] }
const tutte = (id: string) => { const c = (classi as unknown as { classi: Classe[] }).classi.find((x) => x.id === id)!; return [c.arteBase.id, ...c.dottrine.flatMap((d) => d.abilita.map((a) => a.id))]; };

describe.each([['sciamana', MOSSE_VENTAGLIO], ['eclissario', MOSSE_ECLISSARIO]] as const)('le mosse di %s', (id, mosse) => {
  it('ogni abilità ha un gesto suo, lungo quanto dice la simulazione', () => { for (const a of tutte(id)) { expect(mosse[a], a).toBeDefined(); expect(mosse[a].durata, a).toBeCloseTo(ABILITA[a].durata, 2); } });
  it('il colpo si vede quando la simulazione conta il danno', () => { for (const a of tutte(id)) { const q = ABILITA[a].impatti[0], c = mosse[a].eventi.find((e) => e[1] === 'colpo'); if (q !== undefined) expect(Math.abs(c![0] - q), a).toBeLessThan(0.08); } });
  it('i cinque colpi base colpiscono al 40%, come tutte le altre armi', () => { for (let i = 1; i <= 5; i++) expect(mosse['attacco' + i].eventi.find((e) => e[1] === 'colpo')![0]).toBeCloseTo(0.4, 3); });
});
it('il ventaglio gira nella mano per mostrare la faccia, al massimo mezzo giro o poco più', () => { for (let i = 1; i <= 5; i++) { const g = MOSSE_VENTAGLIO['attacco' + i].gira!; expect(g.length).toBe(41); expect(Math.max(...g.map(Math.abs))).toBeLessThan(3.6); } });
