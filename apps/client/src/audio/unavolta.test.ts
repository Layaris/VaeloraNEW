import { expect, test } from 'vitest';
import { creaUnaVolta } from './unavolta.ts';

/** una lotta con la rete in mezzo: ogni colpo parte sotto le dita, e il server lo racconta dopo `ritardo` secondi. Come fa il gioco: se la conferma arriva entro 0,4 il corpo non reagisce due volte, se arriva dopo sì (gioco/regista.ts) */
function lotta(ritardo: (i: number) => number, mosse: string[], critici: number[] = [], passo = 0.5) {
  const u = creaUnaVolta(), fatti: { t: number; fa: () => void }[] = [], suonati = { gesti: 0, colpi: 0, critici: 0 }; let arrivo = 0;
  mosse.forEach((m, i) => {
    const t = i * passo, s = (arrivo = Math.max(arrivo, t + ritardo(i))), s2 = s + 0.2;
    fatti.push({ t, fa: () => { u.gesto(m, t); suonati.gesti++; } }, { t: s, fa: () => { if (u.mossaDalServer(m, s)) suonati.gesti++; } });
    fatti.push({ t: t + 0.2, fa: () => { if (u.tocco(1, 7, m, false, false, t + 0.2)) suonati.colpi++; } });
    fatti.push({ t: s2, fa: () => { const c = critici.includes(i); if (s2 - (t + 0.2) >= 0.4 && u.tocco(1, 7, m, c, true, s2)) suonati.colpi++; if (u.critico(1, 7, m, c, s2)) suonati.critici++; } });
  });
  fatti.sort((a, b) => a.t - b.t).forEach((f) => f.fa()); return suonati;
}
const SERIE = ['base1', 'base2', 'base3', 'colpo_spaccaguardia', 'base1', 'urlo', 'base1', 'base2'];

test.each([[0], [0.12], [0.17], [0.3], [0.7]])('con %f secondi di rete ogni mio colpo suona una volta sola', (r) => { expect(lotta(() => r, SERIE)).toEqual({ gesti: 8, colpi: 8, critici: 0 }); });
test('una rete che balla non fa suonare due volte', () => { let s = 7; const caso = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 200; k++) { const l = Array.from({ length: 12 }, () => SERIE[Math.floor(caso() * SERIE.length)]); expect(lotta(() => 0.05 + caso() * 0.75, l)).toMatchObject({ gesti: 12, colpi: 12 }); } });
test('una mossa interrotta da un\'altra prima della conferma non torna a farsi sentire', () => { const u = creaUnaVolta(); u.gesto('base1', 0); u.gesto('schivata', 0.1); expect(u.mossaDalServer('base1', 0.17)).toBe(false); expect(u.mossaDalServer('schivata', 0.27)).toBe(false); });
test('il critico si aggiunge una volta, quando il server lo dice', () => { expect(lotta(() => 0.17, SERIE, [1, 4])).toEqual({ gesti: 8, colpi: 8, critici: 2 }); });
test('il colpo di un compagno sullo stesso nemico non mi ruba il critico', () => { const u = creaUnaVolta(); expect(u.tocco(1, 7, 'base1', false, false, 1)).toBe(true); expect(u.tocco(2, 7, 'base1', true, true, 1.05)).toBe(true); expect(u.critico(2, 7, 'base1', true, 1.05)).toBe(false); expect(u.critico(1, 7, 'base1', true, 1.17)).toBe(true); });
test('se il server dice di no, la conferma non è attesa per sempre', () => { const u = creaUnaVolta(); u.gesto('base1', 0); expect(u.mossaDalServer('base1', 3)).toBe(true); u.tocco(1, 7, 'base1', false, false, 0); expect(u.tocco(1, 7, 'base1', false, true, 3)).toBe(true); });
test('un colpo che non ho visto partire (nascosto, arrivato prima) suona dal server, una volta', () => { const u = creaUnaVolta(); expect(u.tocco(1, 7, 'base1', true, true, 2)).toBe(true); expect(u.critico(1, 7, 'base1', true, 2)).toBe(false); });
