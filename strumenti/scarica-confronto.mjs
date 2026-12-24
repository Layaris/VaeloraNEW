// Prova a scaricare vecchi screenshot di Metin2 in riferimenti/confronto-metin2/ (SOLO confronto interno, vedi il LEGGIMI della cartella).
// Uso:  node strumenti/scarica-confronto.mjs              prova l'elenco qui sotto, massimo 6 immagini
//       node strumenti/scarica-confronto.mjs URL [URL]    prova solo questi indirizzi
// Se la rete del progetto è limitata i siti rispondono con un rifiuto: si aprono i permessi (LEGGIMI.md) oppure Daniele trascina gli screenshot nella chat.
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

// Dietro un proxy Node va avvisato: si rilancia da solo una volta con l'opzione giusta.
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(r.status ?? 1);
}

const CARTELLA = join(dirname(fileURLToPath(import.meta.url)), '..', 'riferimenti', 'confronto-metin2');
const MASSIMO = 6, PESO_MASSIMO = 8 * 1024 * 1024;
// tema, indirizzo dell'immagine, pagina da cui viene
const ELENCO = [
  ['villaggio', 'https://mmos.com/wp-content/gallery/metin-2/Metin-2-bokjung-area.jpg', 'https://mmos.com/review/metin2'],
  ['paesaggio', 'https://mmos.com/wp-content/gallery/metin-2-overview/Metin-2-portal.jpg', 'https://mmos.com/review/metin2'],
  ['personaggio', 'https://mmos.com/wp-content/gallery/metin-2-overview/Metin-2-warrior.jpg', 'https://mmos.com/review/metin2'],
  ['combattimento', 'https://mmos.com/wp-content/gallery/metin-2-overview/Metin-2-sweep-attack.jpg', 'https://mmos.com/review/metin2'],
  ['scena', 'https://images.mein-mmo.de/medien/2022/07/metin2-screenshot.jpg', 'https://mein-mmo.de/en/pure-nostalgia-from-2005-how-good-was-the-mmorpg-metin2-really,858076/'],
  ['classi', 'https://images.mein-mmo.de/medien/2022/07/metin-charaktere.jpg', 'https://mein-mmo.de/en/pure-nostalgia-from-2005-how-good-was-the-mmorpg-metin2-really,858076/'],
  ['villaggio', 'https://static.android.com.pl/uploads/2022/12/Zrzut-ekranu-2022-12-18-180724.png', 'https://android.com.pl/rozrywka/548135-metin2-koniec-historii/'],
  ['interfaccia', 'https://static.android.com.pl/uploads/2022/12/Zrzut-ekranu-2022-12-18-180836.png', 'https://android.com.pl/rozrywka/548135-metin2-koniec-historii/'],
  ['personaggio', 'https://static.android.com.pl/uploads/2022/12/Zrzut-ekranu-2022-12-18-181524.png', 'https://android.com.pl/rozrywka/548135-metin2-koniec-historii/'],
  ['scena', 'https://mmohuts.com/wp-content/gallery/metin-2/Metin-2-2004-release-game.jpg', 'https://mmohuts.com/?p=59334'],
  ['combattimento', 'https://mmohuts.com/wp-content/gallery/metin-2/Metin-2-bear-group-game.jpg', 'https://mmohuts.com/?p=59334'],
  ['scena', 'https://cdn.gracza.pl/galeria/galeria_duze3/1302206500.jpg', 'https://www.gry-online.pl/gra.asp?ID=8569'],
  ['scena', 'https://cdn.gracza.pl/galeria/galeria_duze3/1302205312.jpg', 'https://www.gry-online.pl/gra.asp?ID=8569'],
];

const TIPI = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
// controlla i primi byte: alcuni siti rispondono con una pagina di errore chiamandola immagine
const sembraImmagine = (b) => (b[0] === 0xff && b[1] === 0xd8) || (b[0] === 0x89 && b[1] === 0x50) || b.subarray(8, 12).toString('latin1') === 'WEBP';
const attesa = (ms) => new Promise((r) => setTimeout(r, ms));

const manuali = process.argv.slice(2);
const lista = manuali.length ? manuali.map((u) => ['manuale', u, '']) : ELENCO;
mkdirSync(CARTELLA, { recursive: true });
const registro = join(CARTELLA, 'provenienza.json');
const fonti = existsSync(registro) ? JSON.parse(readFileSync(registro, 'utf8')) : [];
const salvate = [], fallite = [], sitiChiusi = new Set();

for (const [tema, indirizzo, pagina] of lista) {
  if (!manuali.length && salvate.length >= MASSIMO) break;
  let sito; try { sito = new URL(indirizzo).host; } catch { fallite.push([indirizzo, 'indirizzo non valido']); continue; }
  if (sitiChiusi.has(sito)) { fallite.push([indirizzo, 'saltata: questo sito ha già rifiutato']); continue; }
  if (fonti.some((f) => f.indirizzo === indirizzo)) { console.log('già presente  ' + indirizzo); salvate.push(indirizzo); continue; }
  try {
    const r = await fetch(indirizzo, { signal: AbortSignal.timeout(20000), headers: { Accept: 'image/*' } });
    if (!r.ok) { if ([401, 403, 407, 429].includes(r.status)) sitiChiusi.add(sito); throw new Error(`il sito risponde ${r.status}`); }
    const dati = Buffer.from(await r.arrayBuffer());
    if (dati.length > PESO_MASSIMO) throw new Error('troppo pesante');
    if (!sembraImmagine(dati)) throw new Error('la risposta non è un\'immagine');
    const est = TIPI[(r.headers.get('content-type') || '').split(';')[0]] || extname(new URL(indirizzo).pathname) || '.jpg';
    let nome = `${tema}${est}`; for (let i = 2; existsSync(join(CARTELLA, nome)); i++) nome = `${tema}-${i}${est}`;
    writeFileSync(join(CARTELLA, nome), dati);
    fonti.push({ file: nome, indirizzo, pagina, originale: basename(new URL(indirizzo).pathname), scaricata: new Date().toISOString().slice(0, 10), uso: 'solo confronto interno, mai nel gioco o in pubblico' });
    writeFileSync(registro, JSON.stringify(fonti, null, 1) + '\n');
    salvate.push(indirizzo); console.log(`salvata       ${nome}  (${Math.round(dati.length / 1024)} KB)  da ${sito}`);
  } catch (e) {
    const causa = e.cause?.code || e.cause?.message || e.message;
    if (e.cause) sitiChiusi.add(sito);
    fallite.push([indirizzo, causa]);
  }
  await attesa(1000);
}

if (fallite.length) { console.log('\nNon scaricate:'); for (const [u, m] of fallite) console.log(`  ${u}\n      ${m}`); }
console.log(`\nTotale: ${salvate.length} salvate, ${fallite.length} non scaricate. Cartella: ${CARTELLA}`);
if (!salvate.length) { console.log('Nessuna immagine: apri la rete del progetto (LEGGIMI.md) oppure chiedi a Daniele di trascinare 3 o 4 screenshot nella chat.'); process.exit(1); }
