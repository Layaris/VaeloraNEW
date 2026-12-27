// Quanto dura la Cripta con squadre finte: node tools/b/cripta.mjs [--livelli=18,20,22] [--prove=2] [--schiva=0.7] [--soli] [--custode=20 --re=1 --ondate=6,9,12,16]: gli ultimi tre provano altri numeri senza toccare i dati
// Da soli con le quattro classi (due Vie l'una), in due e in quattro. Minuti in tutto; secondi per gli Ossari, il Custode e il Re.
import { NUMERI_CRIPTA as N } from '../../packages/shared/src/index.ts';
import { DUE, giocaCripta } from '../../packages/sim/src/cripta/squadra.ts';
const opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, livelli = opz('livelli', '18,20,22').split(',').map(Number), prove = +opz('prove', '2'), schiva = +opz('schiva', '0.7');
N.custode.vita = +opz('custode', N.custode.vita); N.re.vita = +opz('re', N.re.vita); if (opz('ondate')) N.ossari.ondate = opz('ondate').split(',').map(Number);
const vie = Object.values(DUE).flat(), squadre = [...vie.map((v) => [v]), ['via_scudo', 'via_fenice'], ['via_pugnale', 'via_lama_oscura'], ['via_scudo', 'via_arco', 'via_eclissi', 'via_fulmine'], ['via_lama', 'via_pugnale', 'via_lama_oscura', 'via_fenice']].filter((s) => s.length === 1 || !process.argv.includes('--soli'));
console.log('liv  squadra'.padEnd(66), 'finite  minuti  ossari  custode  re    cadute  da capo  pozioni a testa');
for (const livello of livelli) for (const s of squadre) {
  const r = Array.from({ length: prove }, (_, k) => giocaCripta({ vie: s, livello, seme: livello * 100 + k, schiva })), media = (k) => (r.reduce((a, b) => a + b[k], 0) / r.length);
  console.log(String(livello).padEnd(4), s.join(' ').padEnd(61), `${r.filter((x) => x.finita).length}/${prove}`.padEnd(7), media('minuti').toFixed(1).padEnd(7), media('ossari').toFixed(0).padEnd(7), media('custode').toFixed(0).padEnd(8), media('re').toFixed(0).padEnd(5), media('cadute').toFixed(1).padEnd(7), media('ripartenze').toFixed(1).padEnd(8), (media('pozioni') / s.length).toFixed(0));
}
