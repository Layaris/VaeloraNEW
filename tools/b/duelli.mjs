// Quanto vince ogni Via nella simulazione vera: node tools/b/duelli.mjs [--livelli=15,30,50,75,99] [--prove=30] [--via=via_pugnale] [--arma=via_pugnale:spada] [--senza-fattori] [--seme=0] [--fili=4] [--json]
// Ogni coppia si batte 2 x prove volte (una per parte: Solenne e Umbrar). I fattori sono quelli di dati/regole.json, pvp.vie. --fattori=file.json li cambia solo per questa misura.
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ARMA, torneo } from '../../packages/sim/src/combattimento/duellanti.ts';
import { DATI } from '../../packages/shared/src/index.ts';
const opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, c = (n) => process.argv.includes('--' + n);
const livelli = opz('livelli', '15,30,50,75,99').split(',').map(Number), prove = +opz('prove', '30'), fili = +opz('fili', '4'), via = opz('via'), arma = opz('arma');
if (c('un-filo')) {
  const v = DATI.regole.pvp.vie; if (v && c('senza-fattori')) v.fattori = {}; else if (v && opz('fattori')) Object.assign(v, JSON.parse(readFileSync(opz('fattori'), 'utf8')));
  if (arma) { ARMA[arma.split(':')[0]] = arma.split(':')[1]; DATI.classi.armiDaApprovare.approvato = true; const [, , att, colpi] = arma.split(':'); if (att) Object.assign(DATI.classi.armiDaApprovare.armi[0], { att: +att, colpiAlSecondo: +colpi }); }
  console.log(JSON.stringify(torneo(livelli[0], prove, via, +opz('seme', '0'))));
} else {
  // a pezzi piccoli, su più processi: ogni pezzo e ogni livello hanno i loro semi; --seme li cambia tutti
  const pezzi = Math.max(1, Math.round(prove / 5)), lavori = livelli.flatMap((l) => Array.from({ length: pezzi }, (_, k) => ({ l, k }))), fuori = new Map(livelli.map((l) => [l, []]));
  const uno = async () => { for (let x; (x = lavori.shift());) fuori.get(x.l).push(JSON.parse(await new Promise((si, no) => execFile(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), '--un-filo', ...process.argv.slice(2).filter((a) => !/^--(livelli|prove|seme|fili)=/.test(a)), `--livelli=${x.l}`, `--prove=${prove / pezzi}`, `--seme=${+opz('seme', '0') + x.l * 1e5 + x.k * 10}`], { maxBuffer: 1e8 }, (e, o) => (e ? no(e) : si(o)))))); };
  await Promise.all(Array.from({ length: fili }, uno));
  const media = (l, f) => l.reduce((a, x) => a + f(x), 0) / l.length, r = Object.fromEntries([...fuori].map(([l, t]) => [l, { durata: +media(t, (x) => x.durata).toFixed(1), medie: Object.fromEntries(t[0].vie.map((v, i) => [v, +(media(t, (x) => x.medie[i]) * 100).toFixed(1)])), quote: t[0].quote.map((q, i) => q.map((_, j) => +(media(t, (x) => x.quote[i][j]) * 100).toFixed(0))) }]));
  if (c('json')) console.log(JSON.stringify(r)); else for (const [l, x] of Object.entries(r)) { console.log(`livello ${l}, durata media ${x.durata} s`); console.table(Object.fromEntries(Object.entries(x.medie).map(([v, m], i) => [v, { vince: m, ...(c('coppie') || via ? Object.fromEntries(Object.keys(x.medie).map((w, j) => [w.slice(4), x.quote[i][j]])) : {}) }]))); }
}
