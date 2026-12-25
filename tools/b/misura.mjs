// Quanto costa la simulazione: node tools/b/misura.mjs [secondi simulati per prova]
// Tempo per passo (media, p95, massimo), eventi e byte al secondo per giocatore, con 1, 8, 50 giocatori finti sulla Valle vera.
import { creaPartita, METE_VALLE } from '../../packages/sim/src/prove/partita.ts';
import { creaCodificatore } from '../../packages/sim/src/codifica/index.ts';
const secondi = +(process.argv[2] ?? 60), CLASSI = ['guerriero', 'ninja', 'eclissario', 'sciamana'];
console.log(`Node ${process.version}, ${secondi} s simulati dopo 20 s di avvio. Un passo ogni 50 ms: sopra i 50 ms il server resta indietro.`);
const righe = [];
for (const n of [1, 8, 50, 100]) {
  const cod = new Map(), conta = { eventi: 0, byte: 0, pacchetti: 0 }; let accesa = false;
  const p = creaPartita({ seme: 9 }), ritira = p.sim.ritira.bind(p.sim);
  p.sim.ritira = (id) => { const e = ritira(id); if (e.length && accesa) { let c = cod.get(id); if (!c) cod.set(id, (c = creaCodificatore())); conta.eventi += e.length; conta.byte += c(e).length; conta.pacchetti++; } return e; };
  // 50 e 100 tutti nelle stesse cinque zone: è il caso affollato, il peggiore per la vista
  for (let i = 0; i < n; i++) p.aggiungi({ nome: 'Finto' + i, classe: CLASSI[i % 4], meta: METE_VALLE[i % 5], sopra: 9 });
  p.avanza(20); accesa = true; const tempi = [], passo = p.sim.passo.bind(p.sim); p.sim.passo = () => { const t = performance.now(); passo(); tempi.push(performance.now() - t); };
  p.avanza(secondi); tempi.sort((a, b) => a - b); const f = (x) => +x.toFixed(2);
  righe.push({ giocatori: n, 'media ms': f(tempi.reduce((a, b) => a + b, 0) / tempi.length), 'p95 ms': f(tempi[Math.floor(tempi.length * 0.95)]), 'massimo ms': f(tempi.at(-1)), 'entità': p.m.entita.size, 'eventi/s a testa': f(conta.eventi / secondi / n), 'kB/s a testa': f(conta.byte / secondi / n / 1000), 'pacchetti/s a testa': f(conta.pacchetti / secondi / n) });
}
console.table(righe);
