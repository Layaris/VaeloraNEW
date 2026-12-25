// Quanto regge un canale: node --expose-gc tools/b/folla.mjs [secondi] [--quanti=100,300,1000] [--scene=sparsi,grande,caccia,mischia] [--cerchio=12] [--json]
// Misura il lavoro del server senza la rete: comandi, passo della simulazione, scelta di chi vede cosa, codifica dei pacchetti.
// I numeri sono per passo da 50 ms. Il server fa due passi e un invio ogni 100 ms.
import { creaFolla, riassumi } from '../../packages/sim/src/prove/folla.ts';
const opz = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d).split(','), secondi = +(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 20);
// --processore: conta il tempo di calcolo e non quello dell'orologio. Serve quando la macchina è divisa con altri programmi, che altrimenti finiscono nella misura.
if (process.argv.includes('--processore')) performance.now = () => { const c = (process.threadCpuUsage ?? process.cpuUsage)(); return (c.user + c.system) / 1000; };
const f = (x, n = 2) => +x.toFixed(n), righe = [], memoria = () => { globalThis.gc?.(); const m = process.memoryUsage(); return (m.heapUsed + m.external + m.arrayBuffers) / 1048576; };
for (const scena of opz('scene', 'sparsi,caccia,mischia')) for (const q of opz('quanti', '100,300,1000')) {
  const quanti = +q, prima = memoria(), folla = creaFolla({ quanti, scena, cerchio: +opz('cerchio', '12')[0] }), mis = folla.misura(secondi), r = riassumi(mis);
  righe.push({ scena, giocatori: quanti, 'entità': folla.m.entita.size, mostri: [...folla.m.entita.values()].filter((e) => e.tipo === 'mostro').length, pietre: [...folla.m.entita.values()].filter((e) => e.tipo === 'pietra').length, 'passo ms': f(r.passo), 'passo 99° ms': f(r.passo99), 'codifica ms': f(r.codifica), 'passo+codifica ms': f(r.totale), '99° ms': f(r.totale99), 'comandi ms': f(r.comandi), 'colpi/s': f(mis.colpi / mis.secondi, 0),
    'pacchetti/s a testa': f(mis.pacchetti / mis.secondi / quanti, 1), 'kB/s a testa': f(mis.byte / mis.secondi / quanti / 1000), 'Mbit/s totali': f(mis.byte / mis.secondi * 8 / 1e6, 1), 'memoria MB': f(memoria() - prima, 0) });
  if (!process.argv.includes('--json')) console.log(JSON.stringify(righe.at(-1)));
}
if (process.argv.includes('--json')) console.log(JSON.stringify(righe)); else { console.log(`Node ${process.version}, ${secondi} s simulati dopo 5 s di avvio. Traguardo: passo+codifica sotto 25 ms di media e 50 al 99°.`); console.table(righe); }
