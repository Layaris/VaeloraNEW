// Mille persone, tutte con un famiglio che attacca, raccoglie o segnala: devono costare quasi come mille persone senza.
import { expect, test } from 'vitest';
import { creaFolla, type Scena } from '../prove/folla.ts';

const calcolo = () => { const c = ((process as unknown as { threadCpuUsage?: typeof process.cpuUsage }).threadCpuUsage ?? process.cpuUsage)(); return (c.user + c.system) / 1000; };
const mediana = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1]!, SPECIE = ['riccio', 'gufetto', 'lupacchiotto', 'lucertola'];
function peso(scena: Scena, con: boolean) {
  const f = creaFolla({ quanti: 1000, scena, orologio: calcolo }); if (con) f.finti.forEach((x, i) => { const e = f.m.giocatori.get(x.id)!; f.m.s.famigli!.dai(e, SPECIE[i % 4]!); });
  let ms = Infinity, kB = 0; for (let k = 0; k < 3; k++) { const m = f.misura(1, k ? 0 : 2); ms = Math.min(ms, mediana(m.codificaMs.map((c, i) => c + (m.passoMs[i * 2]! + m.passoMs[i * 2 + 1]!) / 2))); kB = m.byte / m.secondi / 1000 / 1000; }
  return { ms, kB };
}
test.each<Scena>(['caccia', 'mischia'])('%s', (scena) => {
  const senza = peso(scena, false), con = peso(scena, true);
  expect(con.ms).toBeLessThan(scena === 'mischia' ? 100 : 60); expect(con.kB / senza.kB).toBeLessThan(1.25);
}, 180_000);
