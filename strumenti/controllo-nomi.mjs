// Cerca nel gioco i nomi vietati (dati/nomi-vietati.json).
// Uso:  node strumenti/controllo-nomi.mjs <cartella> [<cartella> ...]
// Da lanciare a ogni consegna su apps/, packages/, content/, art/ e sui testi per negozi e sito. Non sui documenti di studio in docs/.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const v = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'dati', 'nomi-vietati.json'), 'utf8'));
const parole = [...v.marchi, ...v.regniEcitta, ...v.personaggiEmostri, ...v.sistemi];
const senzaCaso = new Set([...v.marchi, 'Alchimia', 'Alchimia del Dragone', 'Shura', 'Dragon Coin', 'Item Shop']);
const regole = parole.map((p) => [p, new RegExp(`(?<![\\p{L}\\d])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d])`, senzaCaso.has(p) ? 'iu' : 'u')]);
const TESTO = new Set(['.ts', '.tsx', '.js', '.mjs', '.json', '.md', '.html', '.css', '.txt', '.py', '.yaml', '.yml', '.glsl', '.wgsl', '.svg']);
const SALTA = new Set(['node_modules', '.git', 'dist', 'build', '.venv', 'nomi-vietati.json', 'controllo-nomi.mjs']);
let trovati = 0;
const visita = (p) => { for (const n of readdirSync(p)) { if (SALTA.has(n)) continue; const q = join(p, n);
  for (const [w, r] of regole) if (r.test(n)) { trovati++; console.log(`${q}: nome del file contiene "${w}"`); }
  if (statSync(q).isDirectory()) visita(q); else if (TESTO.has(extname(n))) readFileSync(q, 'utf8').split('\n').forEach((t, i) => { for (const [w, r] of regole) if (r.test(t)) { trovati++; console.log(`${q}:${i + 1}: "${w}"`); } }); } };
const cartelle = process.argv.slice(2);
if (!cartelle.length) { console.error('Dimmi quali cartelle controllare.'); process.exit(2); }
const presenti = cartelle.filter((c) => existsSync(c) || (console.log(`Cartella non ancora creata, la salto: ${c}`), false));
presenti.forEach(visita);
console.log(trovati ? `${trovati} nomi vietati trovati` : 'Nessun nome vietato.');
process.exit(trovati ? 1 : 0);
