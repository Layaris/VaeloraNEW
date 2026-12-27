// Prova di carico in locale: node tools/b/prova-carico.mjs            2, poi 30, poi 300 giocatori finti (circa 6 minuti l'una)
//                            node tools/b/prova-carico.mjs 30         solo 30.   --corta: metà tempo di caccia.  --json=<file>: tutte le misure
// Accende il server vero su questa macchina (tools/b/carico/server.mjs, niente Cloudflare), ci manda giocatori finti con il client di rete vero e una linea brutta in mezzo
// (150 ms andata e ritorno, 2% di pacchetti persi e rispediti), poi: caccia, linee tagliate in combattimento, telefoni spenti, caso peggiore, server ucciso di colpo mentre cacciano, tutti fuori.
// Alla fine controlla che nessuno abbia perso o raddoppiato oggetti, Aurei, esperienza o missioni, che chi rientra ritrovi posto e gruppo, e che il mondo resti vuoto. Esce con 1 se qualcosa non torna.
import { fork, spawn } from 'node:child_process'; import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import { createServer } from 'node:net'; import { cpus, loadavg, tmpdir } from 'node:os'; import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const radice = fileURLToPath(new URL('../../', import.meta.url)), qui = fileURLToPath(new URL('./carico/', import.meta.url)), opz = (n) => process.argv.find((a) => a.startsWith(`--${n}`)), dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const quanti = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number), CACCIA = opz('corta') ? 20 : 45, cartella = mkdtempSync(tmpdir() + '/carico-'), codice = cartella + '/gioco.mjs', tutto = [];
const libera = () => new Promise((f) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => f(port)); }); });
const parte = (l, q) => { const v = [...l].sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * q))] ?? 0; }, um = (x, c = 1) => (x === undefined ? '-' : x.toFixed(c).replace('.', ','));

/** il codice del server in un file solo. L'unica aggiunta: il perito vede ogni mondo che si accende */
await build({ stdin: { contents: `export * from '${radice}apps/server/src/index.ts'; export { default } from '${radice}apps/server/src/index.ts'; import { CATALOGO, DATI, curvaDi, listino } from '@vaelora/shared'; import { caricaMappa } from '@vaelora/mappe'; export { CATALOGO, DATI, listino, caricaMappa }; export const espLivello = (l) => curvaDi(l).expPerSalire;`, resolveDir: radice + 'apps/server', loader: 'ts' }, outfile: codice, bundle: true, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'error',
  plugins: [{ name: 'locale', setup(b) {
    b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'oggetto', namespace: 'locale' })); b.onLoad({ filter: /^oggetto$/, namespace: 'locale' }, () => ({ contents: 'export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }' }));
    b.onResolve({ filter: /^@vaelora\/sim$/ }, (a) => (a.namespace === 'locale' ? undefined : { path: 'sim', namespace: 'locale' })); b.onLoad({ filter: /^sim$/, namespace: 'locale' }, () => ({ resolveDir: radice, contents: `export * from '${radice}packages/sim/src/index.ts'; import { creaSimulazione as vera } from '${radice}packages/sim/src/index.ts'; export const creaSimulazione = (o) => { const s = vera(o); globalThis.__mondo?.(s); return s; };` }));
  } }] });
const { caricaMappa, DATI, CATALOGO, listino } = await import(codice), mappa = caricaMappa('valle_lumeria'), VOCI = listino('mercante_generale', 10).map((v) => v.voce).filter((v) => CATALOGO.get(v));
/** dove caccia ognuno: i branchi normali della valle, con la Caccia del Capitano che chiede quel mostro */
const mete = {}; for (const b of mappa.branchi) (mete[b.mostro] ??= []).push({ x: b.x, z: b.z, raggio: b.raggio + 14 });
const POSTI = mappa.branchi.filter((b) => b.quanti > 1).flatMap((b) => { const c = DATI.cacce.cacce.find((q) => q.bersagli.some((x) => x.mostro === b.mostro)); return c ? [{ livello: c.livello, x: b.x, z: b.z, raggio: b.raggio + 14 }] : []; });

async function prova(N) {
  const dove = mkdtempSync(cartella + '/archivi-'), porta = await libera(), base = `http://127.0.0.1:${porta}`, sbagli = [], fasi = [], rientri = [], si = [], t0 = Date.now(); let server, rumore = '', fuori = 0;
  const giusto = (vero, che, dettaglio = '') => { (vero ? si : sbagli).push(che + (dettaglio ? ': ' + dettaglio : '')); console.log(`  ${vero ? '✓' : '✗'} ${che}${dettaglio ? ': ' + dettaglio : ''}`); };
  const accendi = () => new Promise((ok, no) => { server = spawn(process.execPath, ['--no-warnings', qui + 'server.mjs', codice, dove, String(porta)], { stdio: ['pipe', 'pipe', 'pipe'] }); server.stdout.once('data', ok); server.stderr.on('data', (d) => (rumore += d)); server.once('exit', (c, s) => { if (s !== 'SIGKILL') { rumore += `\nserver uscito: ${c} ${s}`; fuori++; } no(new Error('server spento ' + rumore)); }); });
  const chiede = async (che, corpo) => { const r = await fetch(`${base}/prova/${che}`, { method: 'POST', body: corpo === undefined ? undefined : JSON.stringify(corpo) }); if (!r.ok) throw new Error(che + ' ' + (await r.text())); return r.json(); };
  await accendi();

  // ---- chi sono: al mercato uno su cinque (a coppie), gli altri a caccia in gruppi da quattro
  const P = Math.max(1, Math.min(3, Math.ceil(N / 120))), mercato = N < 8 ? 0 : Math.round(N / 10) * 2, CLASSI = ['guerriero', 'ninja', 'sciamana', 'eclissario'], gente = Array.from({ length: N }, (_, i) => {
    const o = { nome: 'Finto ' + (i + 1), classe: CLASSI[i % 4] }; if (i < mercato) { const m = i % 4 < 2, [x, z] = m ? [-6.7, -9.6] : [5.6, -15.4]; return { ...o, dove: m ? 'mercante' : 'custode', livello: 10, x: x + (i % 5) * 0.5 - 1, z: z + 2 + (i % 3) * 0.5, figlio: (i >> 1) % P }; }
    const k = (i - mercato) >> 2, p = POSTI[(k * 7) % POSTI.length]; return { ...o, gruppo: k, livello: p.livello, cacce: p.livello - 1, meta: p, x: p.x + (i % 2) * 2, z: p.z + ((i >> 1) % 2) * 2, figlio: k % P };
  });
  const figli = await Promise.all(Array.from({ length: P }, () => new Promise((ok) => { const f = fork(qui + 'finti.mjs', [`ws://127.0.0.1:${porta}/zona/valle_lumeria`], { execArgv: ['--no-warnings'] }), attese = new Map(); let n = 0; f.on('message', ({ id, r }) => { if (!id) return ok({ f, chiedi: (che, dati) => new Promise((x) => { attese.set(++n, x); f.send({ id: n, che, dati }); }) }); attese.get(id)?.(r); attese.delete(id); }); })));
  const tuttiI = (che, dati) => Promise.all(figli.map((f, i) => f.chiedi(che, typeof dati === 'function' ? dati(i) : dati)));
  const somma = async () => { const l = await tuttiI('rapporto'); const r = { eco: l.flatMap((x) => x.eco), rientri: l.flatMap((x) => x.rientri), chiusi: l.flatMap((x) => x.chiusi), visti: l.flatMap((x) => x.visti), negati: {}, conta: {} }; for (const k of ['dentro', 'errori', 'uccisi', 'morti', 'scambi', 'affari', 'cacce']) r[k] = l.reduce((s, x) => s + x[k], 0); for (const x of l) for (const g of ['conta', 'negati']) for (const [k, v] of Object.entries(x[g])) r[g][k] = (r[g][k] ?? 0) + v; rientri.push(...r.rientri); return r; };
  /** una fase misurata: quello che succede dentro, e i tempi del server mentre succede */
  async function fase(nome, secondi, f, /** telefoni spenti: finché il server non se ne accorge il loro personaggio e la loro linea possono esserci ancora */ muti = 0) {
    const a = await chiede('misure'); await somma(); const fine = dorme(secondi * 1000), esito = await f?.(); await fine; const b = await chiede('misure'), r = await somma(), s = b.secondi, d = b.zona.durata, q = { nome, giocatori: b.zona.giocatori, linee: b.zona.linee, entita: b.zona.entita, tipi: b.tipi, passo: d.passo, calcolo: b.calcolo, giro: d.giro, mondo: (b.zona.ora - a.zona.ora) / s, rallenta: b.zona.carico.volte, cpu: b.cpu, mb: b.mb, vivi: b.vivi, scritture: b.scritture, attesa: b.attesa, giuB: r.conta.byteGiu / s / N, giuM: r.conta.giu / s / N, suB: r.conta.byteSu / s / N, suM: r.conta.su / s / N, eco: [parte(r.eco, 0.5), parte(r.eco, 0.95)], uccisi: r.uccisi, morti: r.morti, scambi: r.scambi, affari: r.affari, cacce: r.cacce, negati: r.negati, rotte: r.conta.rotte };
    fasi.push(q); console.log(`  ${nome}: ${q.giocatori} nel mondo, passo ${um(d.passo.media)} / ${um(d.passo.p95)} / ${um(d.passo.p99)} ms (massimo ${um(d.passo.massimo)}), di processore ${um(b.calcolo.media)} / ${um(b.calcolo.p95)} / ${um(b.calcolo.p99)}, mondo al ${um(q.mondo * 100, 0)}%, ${um(q.giuB / 1000)} kB/s e ${um(q.giuM)} messaggi/s a testa, ${um(q.mb, 0)} MB`);
    giusto(b.guai.length === 0 && a.guai.length === 0, `${nome}: niente di doppio o cambiato`, [...a.guai, ...b.guai].slice(0, 4).join(' | ')); giusto(r.errori === 0 && r.chiusi.length === 0, `${nome}: nessun client rotto o buttato fuori`, r.chiusi.slice(0, 5).join(', ')); giusto(b.zona.giocatori <= N && b.zona.giocatori >= N - muti && b.zona.linee >= r.dentro && b.zona.linee <= r.dentro + muti + (nome === 'caso peggiore' ? Math.ceil(N / 4) : 0) && r.dentro >= N - muti - (nome === 'caso peggiore' ? N / 4 : 0), `${nome}: nel mondo c'è chi deve esserci`, `${b.zona.giocatori} su ${N}, ${b.zona.linee} linee, ${r.dentro} finti dentro${muti ? `, ${muti} spenti` : ''}`); return { esito, r, b };
  }
  const perNome = (l) => new Map(l.map((x) => [x.nome, x])), assenti = new Set(), /** i telefoni spenti, da quando il server se n'è accorto */ compagniDi = (g) => (g.gruppo === undefined ? [] : gente.filter((x) => x.gruppo === g.gruppo && !assenti.has(x.nome)).map((x) => x.nome).sort()), attesi = (g) => (compagniDi(g).length > 1 ? compagniDi(g).join() : '');
  /** i soldi di ognuno sono quelli di partenza più e meno i movimenti; missioni ed esperienza non tornano indietro */
  function confronta(titolo, prima, dopo, { esperienza = true } = {}) {
    const p = perNome(prima), male = [], indietro = []; for (const x of dopo) { const v = p.get(x.nome); if (x.aurei !== x.cassa) male.push(`${x.nome} ${x.aurei} invece di ${x.cassa}`); if (!v) continue; if (x.cacce < v.cacce || v.missioni.some((m) => { const o = x.missioni.find((y) => y.id === m.id); return o ? m.passi.some((s, k) => s.fatti > o.passi[k].fatti) : x.cacce <= v.cacce; })) indietro.push(x.nome); }
    giusto(dopo.length === N - assenti.size && !male.length, `${titolo}: gli Aurei tornano`, male.slice(0, 4).join(', ')); if (esperienza) giusto(!indietro.length, `${titolo}: nessuna missione torna indietro`, indietro.slice(0, 4).join(', '));
  }
  const segnate = (titolo, l) => { const u = l.flatMap((x) => x.cose).map((c) => c.split('x')[0]).filter((c) => c.startsWith('segnata-')), uno = new Set(u); giusto(u.length === l.length * 3 && uno.size === l.length * 3 && l.length === N - assenti.size, `${titolo}: ogni cosa segnata c'è una volta sola`, `${uno.size} su ${(N - assenti.size) * 3}${u.length !== uno.size ? ', doppie ' + (u.length - uno.size) : ''}`); };
  const gruppi = (titolo, l) => { const no = l.filter((x) => ((x.gruppo.length > 1 && x.gruppo.join()) || '') !== attesi(gente.find((g) => g.nome === x.nome))); giusto(!no.length, `${titolo}: ognuno è nel suo gruppo`, no.length ? `${no.length} no, es. ${no[0].nome} con [${no[0].gruppo}]` : ''); };

  try {
    // ---- tutti dentro
    console.log(`\n${N} giocatori (${N - mercato} a caccia, ${mercato} al mercato), carico della macchina ${loadavg()[0].toFixed(1)} su ${cpus().length} processori`);
    const dentro = await tuttiI('nascono', (i) => ({ lista: gente.filter((g) => g.figlio === i), alSecondo: 12 })); giusto(dentro.every(Boolean), 'sono entrati tutti');
    const dotati = await chiede('dota', gente); giusto(dotati.every(Boolean), 'tutti pronti'); await dorme(1500); await tuttiI('comincia', { mete, listino: VOCI }); await dorme(6000);
    let prima = await chiede('verita'); gruppi('partenza', prima); segnate('partenza', prima);

    // ---- 1. caccia normale
    await fase('caccia', CACCIA); let dopo = await chiede('verita'); confronta('caccia', prima, dopo); segnate('caccia', dopo); prima = dopo;
    // un telefono su trenta si spegne: nessuno avvisa il server, e il personaggio non deve restare nel mondo per sempre
    const cacciatori = gente.filter((g) => !g.dove), spenti = cacciatori.filter((_, i) => i % 30 === 1).map((g) => g.nome), lunghi = cacciatori.filter((g, i) => i % 10 === 0 && !spenti.includes(g.nome)).map((g) => g.nome), diFiglio = (l) => (i) => ({ nomi: l.filter((q) => gente.find((g) => g.nome === q).figlio === i) });
    await tuttiI('ferma', (i) => ({ ...diFiglio(spenti)(i), spento: true })); const spentiA = Date.now();

    // ---- 2. la linea cade a ognuno, mentre combatte
    const t = await fase('linee tagliate in combattimento', 32, () => tuttiI('tagli'), spenti.length); console.log(`    tagliati mentre colpivano: ${t.esito.reduce((a, b) => a + b, 0)}`); dopo = await chiede('verita'); confronta('tagli', prima, dopo); segnate('tagli', dopo); gruppi('tagli', dopo); prima = dopo;

    // ---- 3. senza rete più di trenta secondi: il personaggio esce e viene salvato, poi torna dov'era e nel suo gruppo
    await tuttiI('ferma', (i) => ({ ...diFiglio(lunghi)(i), ms: 38_000 })); await dorme(29_000); const usciti = perNome((await chiede('verita')).filter((x) => lunghi.includes(x.nome))); await dorme(6000); const via = (await chiede('verita')).filter((x) => lunghi.includes(x.nome)); giusto(!via.length, 'senza rete da 35 secondi: fuori dal mondo', via.map((x) => x.nome).join());
    await fase('ritorni dopo 38 secondi', 14, null, spenti.length); dopo = await chiede('verita'); { const l = dopo.filter((x) => lunghi.includes(x.nome)), lontani = l.filter((x) => { const v = usciti.get(x.nome); return !v || (!v.morto && !x.morto && Math.hypot(x.x - v.x, x.z - v.z) > 60); }); giusto(l.length === lunghi.length && !lontani.length, 'chi torna dopo 38 secondi è dov\'era', lontani.map((x) => x.nome).join()); } confronta('ritorni', prima, dopo); segnate('ritorni', dopo); gruppi('ritorni', dopo); prima = dopo;

    // ---- 4. il caso peggiore
    await tuttiI('regole', { pessima: true }); const p = await fase('caso peggiore', CACCIA, null, spenti.length); await tuttiI('regole', { pessima: false }); console.log(`    linee rotte con roba in viaggio: ${p.r.conta.rotte}`); await dorme(12_000); dopo = await chiede('verita'); for (const q of spenti) if (!dopo.some((x) => x.nome === q)) assenti.add(q); confronta('caso peggiore', prima, dopo); segnate('caso peggiore', dopo); gruppi('caso peggiore', dopo);
    const manca = 140_000 - (Date.now() - spentiA); if (manca > 0) await dorme(manca); let ora = await chiede('verita'); giusto(!ora.some((x) => spenti.includes(x.nome)), 'telefono spento da più di due minuti: fuori dal mondo', ora.filter((x) => spenti.includes(x.nome)).map((x) => x.nome).join());
    assenti.clear(); await tuttiI('riaccendi', diFiglio(spenti)); await dorme(12_000); await somma();

    // ---- 5. il server muore di colpo mentre cacciano, e si riaccende
    prima = await chiede('verita'); segnate('telefoni riaccesi', prima); gruppi('telefoni riaccesi', prima); const finito = new Promise((r) => server.once('exit', r)); server.kill('SIGKILL'); await finito; await tuttiI('crollo'); await dorme(3000); const spento = Date.now(); await accendi(); console.log(`    riacceso in ${Date.now() - spento} ms`);
    for (let i = 0; i < 60; i++) { await dorme(500); ora = await chiede('verita'); if (ora.length === N) break; } await chiede('azzera'); await dorme(4000); dopo = await chiede('verita'); segnate('server riacceso', dopo); gruppi('server riacceso', dopo);
    { const q = perNome(dopo), persa = prima.map((x) => Math.max(0, x.esp - (q.get(x.nome)?.esp ?? 0)) / x.salire * 100), passi = prima.map((x) => Math.hypot(x.x - (q.get(x.nome)?.x ?? 1e9), x.z - (q.get(x.nome)?.z ?? 1e9))); fasi.persa = { esp: [parte(persa, 0.5), Math.max(...persa)], metri: [parte(passi, 0.5), Math.max(...passi)] }; console.log(`    tornati indietro: esperienza ${um(fasi.persa.esp[0], 2)}% di un livello a metà, ${um(fasi.persa.esp[1], 2)}% al massimo; posto ${um(fasi.persa.metri[0], 0)} m a metà, ${um(fasi.persa.metri[1], 0)} m al massimo`); }
    prima = dopo; await fase('caccia dopo il riavvio', CACCIA); dopo = await chiede('verita'); confronta('dopo il riavvio', prima, dopo); segnate('dopo il riavvio', dopo); gruppi('dopo il riavvio', dopo);

    { const f = fasi.at(-1); console.log(`    in tutto: ${f.uccisi} mostri uccisi, ${f.cacce} Cacce consegnate, ${f.scambi / 2} scambi, ${f.affari} acquisti e depositi`); giusto(f.uccisi > 0 && f.cacce > 0 && (!mercato || (f.scambi > 0 && f.affari > 0)), 'la prova ha davvero cacciato, consegnato, scambiato e comprato'); }

    // ---- 6. tutti fuori
    await tuttiI('esci'); let vuoto; for (let i = 0; i < 90; i++) { await dorme(500); vuoto = await chiede('misure'); if (!vuoto.zona.accesa) break; } giusto(!vuoto.zona.accesa && !vuoto.zona.timer && !vuoto.zona.giocatori && !vuoto.zona.linee, 'tutti usciti: mondo vuoto e spento', JSON.stringify({ giocatori: vuoto.zona.giocatori, linee: vuoto.zona.linee }));
    const s = await chiede('scritto'), male = s.righe.filter((x) => x.aurei !== x.cassa); giusto(s.righe.length === N, 'negli archivi ci sono tutti', String(s.righe.length)); giusto(!s.sbagli.length, 'il registro di ogni conto torna e niente è in due posti', s.sbagli.slice(0, 4).join(' | ')); giusto(s.segnate.length === N * 3, 'ogni cosa segnata è scritta in un posto solo', `${s.segnate.length} su ${N * 3}`); giusto(!male.length, 'gli Aurei scritti sono quelli giusti', male.slice(0, 4).map((x) => `${x.nome} ${x.aurei}/${x.cassa}`).join());
  } catch (e) { sbagli.push(String(e.stack ?? e)); console.error(e); } finally { for (const { f } of figli) f.kill(); server.kill('SIGKILL'); }
  if (rumore.trim()) { giusto(false, 'il server non scrive errori', `${rumore.split('\n').length} righe: ${rumore.slice(0, 1500)}`); }
  const tipi = Object.groupBy(rientri, (r) => r.che); return { N, fasi, persa: fasi.persa, rientri: Object.fromEntries(Object.entries(tipi).map(([k, l]) => { const v = l.map((x) => x.ms); return [k, { quanti: v.length, meta: parte(v, 0.5), p95: parte(v, 0.95), massimo: Math.max(...v) }]; })), giuste: si.length, sbagli, minuti: (Date.now() - t0) / 60_000 };
}
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { rmSync(cartella, { recursive: true, force: true }); process.exit(130); });
let rotto = false; try {
  for (const N of quanti.length ? quanti : [2, 30, 300]) { const r = await prova(N); tutto.push(r); rotto ||= r.sbagli.length > 0; }
  for (const r of tutto) {
    console.log(`\n### ${r.N} giocatori: ${r.giuste} controlli giusti, ${r.sbagli.length} sbagliati (${um(r.minuti)} minuti)\n\n| Fase | Passo, orologio: media / 95° / 99° / massimo (ms) | Passo, solo processore: media / 95° / 99° (ms) | Giro intero: media / 99° (ms) | Mondo | Dal server, a testa | Al server, a testa | Andata e ritorno (metà / 95°) | Processore | Memoria |\n|---|---|---|---|---|---|---|---|---|---|`);
    for (const f of r.fasi) console.log(`| ${f.nome} | ${[f.passo.media, f.passo.p95, f.passo.p99, f.passo.massimo].map((x) => um(x)).join(' / ')} | ${[f.calcolo.media, f.calcolo.p95, f.calcolo.p99].map((x) => um(x)).join(' / ')} | ${um(f.giro.media)} / ${um(f.giro.p99)} | ${um(f.mondo * 100, 0)}% | ${um(f.giuB / 1000)} kB/s, ${um(f.giuM)} mess./s | ${um(f.suB)} B/s, ${um(f.suM)} mess./s | ${um(f.eco[0], 0)} / ${um(f.eco[1], 0)} ms | ${um(f.cpu * 100, 0)}% | ${um(f.mb, 0)} MB |`);
    console.log('\n| Rientro dopo | Quanti | Metà | 95° | Massimo |\n|---|---|---|---|---|'); for (const [k, v] of Object.entries(r.rientri)) console.log(`| ${k} | ${v.quanti} | ${um(v.meta / 1000)} s | ${um(v.p95 / 1000)} s | ${um(v.massimo / 1000)} s |`);
    for (const s of r.sbagli) console.log('✗ ' + s);
  }
  const f = opz('json=')?.slice(7); if (f) writeFileSync(f, JSON.stringify(tutto, null, 1));
} finally { rmSync(cartella, { recursive: true, force: true }); }
process.exit(rotto ? 1 : 0);
