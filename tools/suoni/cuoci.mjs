// Monta i suoni registrati e li mette in pochi file leggeri: apps/client/public/suoni/<pacco>.mp3 e indice.json. Uso: node tools/suoni/cuoci.mjs [--solo=base,luoghi]
// Serve ffmpeg; le registrazioni CC0 si scaricano da sole la prima volta (fuori dal repository).
import { execFileSync } from 'node:child_process'; import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { COME, cuoci, RICETTE } from '../../apps/client/src/audio/ricette.ts'; import { filtro, rifinisci, SR } from '../../apps/client/src/audio/sintesi.ts';
import { forza, FONTI, usate, vivo } from './banco.mjs'; import { ANELLO, FORTE, LIVELLO, PACCHI, VIVO } from './ricette.mjs'; import { lufs } from './misura.mjs';
const FUORI = new URL('../../apps/client/public/suoni/', import.meta.url).pathname; mkdirSync(FUORI, { recursive: true });
const VUOTO = Math.round(0.08 * SR), SOLO = process.argv.find((a) => a.startsWith('--solo='))?.slice(7).split(','), indice = SOLO ? JSON.parse(readFileSync(FUORI + 'indice.json')) : {}, sente = (s) => forza(filtro(s.slice(), 'alto', 180)); // la forza si misura senza i bassi, come la sente il telefono
const vivace = (id, pacco, s) => { const k = VIVO(id, pacco); return k ? vivo(s, ...k) : s; };
const riferimento = new Map(), livello = (id) => { const r = COME[id] ?? id; if (!RICETTE[r]) throw new Error('senza riferimento: ' + id); if (!riferimento.has(r)) { let t = 0; const n = Math.min(3, RICETTE[r].varianti); for (let v = 0; v < n; v++) t += sente(cuoci(r, v)); riferimento.set(r, t / n); } return riferimento.get(r); };
for (const [pacco, suoni] of Object.entries(PACCHI)) { if (SOLO && !SOLO.includes(pacco)) continue;
  const pezzi = [], posti = {}; let n = VUOTO; const segno = new Float32Array(VUOTO); segno[Math.round(0.02 * SR)] = 0.9; for (let i = 1; i < 60; i++) segno[Math.round(0.02 * SR) + i] = 0.9 * Math.exp(-i / 14); pezzi.push(segno); // uno schiocco a 20 ms: da lì il gioco ritrova le posizioni, qualunque ritardo aggiunga il formato
  for (const [id, varianti] of Object.entries(suoni)) {
    const anello = pacco === 'luoghi' && !['corvo', 'tuono'].includes(id) ? ANELLO : 0;
    posti[id] = varianti.map((fai) => {
      const s = rifinisci(vivace(id, pacco, fai()), 0.89, anello), L = LIVELLO(id), g = L === null ? (livello(id) * (FORTE[id] ?? 1)) / (sente(s) || 1) : Math.min(1.06, 10 ** ((L - lufs(s, 0.06)) / 20)); for (let i = 0; i < s.length; i++) { const x = s[i] * g; s[i] = Math.abs(x) < 0.8 ? x : Math.sign(x) * (0.8 + 0.17 * Math.tanh((Math.abs(x) - 0.8) / 0.17)); }
      const da = n / SR; pezzi.push(s, new Float32Array(VUOTO)); n += s.length + VUOTO; return [Math.round(da * 1e4) / 1e4, Math.round((s.length / SR) * 1e4) / 1e4];
    });
  }
  const tutto = new Float32Array(n + 1600); let o = 0; for (const p of pezzi) { tutto.set(p, o); o += p.length; }
  const f = `${FUORI}${pacco}.mp3`; execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', pacco === 'luoghi' || pacco === 'forza' ? '56k' : pacco === 'base' ? '96k' : '64k', '-map_metadata', '-1', f], { input: Buffer.from(tutto.buffer) });
  indice[pacco] = { anello: pacco === 'luoghi', suoni: posti }; console.log(pacco.padEnd(8), Object.keys(suoni).length, 'suoni', (n / SR).toFixed(1) + ' s', Math.round(statSync(f).size / 1024) + ' KB');
}
writeFileSync(FUORI + 'indice.json', JSON.stringify(indice)); const mai = Object.keys(FONTI).filter((x) => !usate.has(x)); if (mai.length && !SOLO) console.log('registrazioni in elenco ma non usate:', mai.join(' '));
