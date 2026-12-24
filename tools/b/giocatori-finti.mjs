// Giocatori finti in rete: node tools/b/giocatori-finti.mjs ws://127.0.0.1:8791 8 [secondi] [--ritardo=150]
// Prima, in un altro terminale: npm run avvio -w @vaelora/server
import { randomBytes } from 'node:crypto';
import { creaTrasportoRete } from '../../packages/sim/src/rete.ts';
import { creaFinto } from '../../packages/sim/src/prove/finto.ts';
import { METE_VALLE } from '../../packages/sim/src/prove/partita.ts';
const [url = 'ws://127.0.0.1:8791', quanti = 8, secondi = 30] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!/^wss?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|\/|$)/.test(url)) { console.error('Solo contro un server locale: i giocatori finti non si mandano su un server vero.'); process.exit(2); }
const ritardo = +(process.argv.find((a) => a.startsWith('--ritardo='))?.slice(10) ?? 0), indirizzo = new URL(url).pathname.length > 1 ? url : url.replace(/\/$/, '') + '/zona/valle_lumeria';
const dopo = (f) => (ritardo ? setTimeout(f, ritardo / 2) : f()), dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const lista = Array.from({ length: +quanti }, (_, i) => {
  const s = { eco: [], chiuso: '', errori: 0 }, t = creaTrasportoRete(indirizzo, { gettone: randomBytes(32).toString('hex'), stato: (x, m) => { if (x !== 'collegato') s.chiuso = `${x} ${m ?? ''}`; else s.chiuso = ''; } });
  const f = creaFinto((c) => dopo(() => t.invia(c)), { nome: 'Finto' + i, classe: ['guerriero', 'ninja', 'shura', 'sciamana'][i % 4], meta: METE_VALLE[i % 3], sopra: 9 });
  t.allaRicezione((e) => dopo(() => { try { if (e.t === 'eco') s.eco.push(performance.now() - e.ms); f.evento(e); } catch (x) { s.errori++; console.error(x); } })); f.entra(); return { f, t, s };
});
const t0 = performance.now(), battito = setInterval(() => { for (const { f } of lista) if (f.stato) f.passo((performance.now() - t0) / 1000); }, 100), eco = setInterval(() => { for (const { t } of lista) t.invia({ t: 'eco', ms: performance.now() }); }, 2000);
await dorme(+secondi * 1000); clearInterval(battito); clearInterval(eco);
const ms = lista.flatMap((x) => x.s.eco).sort((a, b) => a - b), dentro = lista.filter((x) => x.f.stato && !x.s.chiuso);
console.log(`${dentro.length} su ${lista.length} dentro dopo ${secondi} s. Andata e ritorno: metà ${ms[ms.length >> 1]?.toFixed(1)} ms, p95 ${ms[Math.floor(ms.length * 0.95)]?.toFixed(1)} ms.`);
console.log(lista.map(({ f, s }) => `${f.io}: livello ${f.stato?.livello}, uccisi ${f.visti.uccisi}, eventi ${f.visti.eventi}${s.chiuso ? ' ' + s.chiuso : ''}`).join('\n'));
const r = await fetch(indirizzo.replace(/^ws/, 'http').replace('/zona/', '/stato/')).then((x) => (x.ok ? x.json() : null)).catch(() => null); if (r) console.log('zona', JSON.stringify(r));
for (const { t } of lista) t.chiudi(); await dorme(500); process.exit(dentro.length === lista.length && !lista.some((x) => x.s.errori) ? 0 : 1);
