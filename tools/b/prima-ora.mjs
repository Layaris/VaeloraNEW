// La prima ora (o un tratto più avanti) giocata nel browser da chi non sa niente: decide solo da quello che si legge sullo schermo (riquadro delle missioni, tasto di azione, finestre, avvisi).
// Quando lo schermo non dice niente aspetta e lo segna; quando deve arrangiarsi (una strada che si ferma, una finestra senza uscita) lo segna come "bara".
// Uso: node tools/b/prima-ora.mjs <cartella> [pc|tocco] [minuti]; CLASSI=guerriero,ninja per sceglierle (giocano insieme), LINGUA=en, PORTA=5202
// Un tratto più avanti: DA=15 SALVE=<cartella di prima-ora-veloce.mjs> VIE=via_lama,via_fenice FINO=16; FORMATO=1920x1080 (o 1366x768, 390x844, 844x390)
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { mkdirSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { classeDi, entraCon } from './entra-con.mjs'; import { passoVerso } from './strade.mjs';
const cartella = process.argv[2] ?? '/tmp/prima-ora', [LARGO, ALTO] = (process.env.FORMATO ?? (process.argv[3] === 'tocco' ? '844x390' : '1440x810')).split('x').map(Number), tocco = Math.min(LARGO, ALTO) < 500, DA = +(process.env.DA ?? 0), FINO = +(process.env.FINO ?? (DA ? DA + 1 : 10)), LEVA = [Math.min(120, Math.round(LARGO * 0.25)), Math.round(ALTO * 0.75)], minuti = +(process.argv[4] ?? 15), porta = +(process.env.PORTA ?? 5202), classi = DA ? (process.env.VIE ?? 'via_lama').split(',') : (process.env.CLASSI ?? 'guerriero,ninja,sciamana,eclissario').split(','); mkdirSync(cartella, { recursive: true });
const { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright');
const server = await createServer({ root: fileURLToPath(new URL('../../apps/client', import.meta.url)), server: { port: porta, strictPort: true, hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-prima-ora-${porta}` }); await server.listen();
const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });

/** quello che vede chi gioca: le scritte dell'interfaccia e chi c'è attorno (gli occhi arrivano a `VEDE` metri) */
const VEDE = 32, sguardo = (vede) => {
  const q = (s) => { const n = document.querySelector(s); return n && n.checkVisibility({ visibilityProperty: true }) ? n : null; }, testo = (n) => (n?.innerText ?? '').replace(/\s+/g, ' ').trim(), g = window.GUARDA?.(); if (!g?.stato || g.x === undefined) return null; const s = g.stato;
  return {
    q: g.quadri, x: g.x, z: g.z, livello: s.livello, esp: s.esp / s.espPerSalire, vita: s.vita, vitaMax: s.vitaMax, mana: s.mana, manaMax: s.manaMax, aurei: s.aurei, pozioni: { ...s.pozioni }, borsa: s.borsa.filter(Boolean).length, posti: s.borsa.length, via: s.via, arma: s.indossato.arma?.piu ?? null, bersaglio: g.bersaglio, missioni: (s.missioni ?? []).map((m) => m.id), storia: s.storia ?? 0, caccia: s.cacciaFatta ?? 0,
    seguite: [...document.querySelectorAll('.seguita')].filter((n) => n.checkVisibility()).map((n) => ({ titolo: testo(n.querySelector('b')), righe: [...n.querySelectorAll(':scope > span')].map((r) => ({ testo: testo(r.querySelector('u')) || testo(r), conto: testo(r.querySelector('b')), fatto: r.classList.contains('fatto') })), pronta: n.classList.contains('pronta') })),
    azione: testo(q('.azione.si')), avviso: testo(q('.avviso')), annuncio: testo(q('.annuncio.si')), finestre: [...document.querySelectorAll('.finestra')].map((n) => [...n.classList].find((c) => c.startsWith('f-')).slice(2)), domanda: !!q('.domanda'), nuovi: ['personaggio', 'abilita', 'missioni'].filter((k) => q('.p-' + k + '.nuovo')), barra: s.barra.filter(Boolean).length, pronte: s.barra.map((id, i) => [i, s.abilita.find((a) => a.id === id)]).filter(([, a]) => a && a.livello > 0 && a.mana <= s.mana && !document.querySelector(`.ab${s.barra.indexOf(a.id)}`)?.classList.contains('ricarica')).map(([i]) => i),
    viste: g.viste.filter((e) => e.id !== g.io && Math.hypot(e.x - g.x, e.z - g.z) < vede).map((e) => ({ id: e.id, tipo: e.tipo, nome: e.nome, modello: e.modello, livello: e.livello, x: e.x, z: e.z, morto: e.azione === 'morto' || e.vita <= 0, d: Math.hypot(e.x - g.x, e.z - g.z) })),
  };
};

async function gioca(chi) {
  const via = DA ? chi : null, classe = via ? classeDi(via) : chi;
  const cx = await b.newContext({ ...(tocco ? { viewport: { width: LARGO, height: ALTO }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: LARGO, height: ALTO } }), locale: process.env.LINGUA === 'en' ? 'en-GB' : 'it-IT' }), p = await cx.newPage(), nome = 'Nuovo' + classe[0].toUpperCase(); let scatti = 0, errori = 0;
  p.on('pageerror', (e) => { errori++; console.log(classe, 'ERRORE', e.message); }); p.on('console', (m) => { if (m.type() === 'error') { errori++; console.log(classe, 'console', m.text().slice(0, 200)); } });
  const dorme = (ms) => p.waitForTimeout(ms), t0 = Date.now(), ora = () => (Date.now() - t0) / 1000, diario = [], conto = { morti: 0, bare: 0, vuoti: 0, attesaVuota: 0, pozioni: 0, uccisi: 0 }, salite = [], fatti = new Set(), sigla = `${via ?? classe}-${DA || 1}-${LARGO}x${ALTO}`;
  const segna = (tipo, testo) => { diario.push({ t: Math.round(ora()), tipo, testo }); console.log(`${classe.slice(0, 4)} ${String(Math.floor(ora() / 60)).padStart(2)}:${String(Math.floor(ora() % 60)).padStart(2, '0')} ${tipo.padEnd(9)} ${testo}`); };
  const foto = async (n) => { if (fatti.has(n)) return; fatti.add(n); await p.screenshot({ path: `${cartella}/${sigla}-${String(++scatti).padStart(2, '0')}-${n}.png` }).catch(() => {}); };
  const V = () => p.evaluate(sguardo, VEDE), premi = async (sel, opz = {}) => { const l = p.locator(sel).first(); try { if (tocco) { if (dita) await verso(0, 0); await l.tap({ timeout: 6000 }); } else await l.click({ timeout: 6000, ...opz }); return true; } catch (e) { premi.perche = e.message.replace(/\s+/g, ' ').slice(-260); return false; } };
  const cdp = await cx.newCDPSession(p); let dita = false; const giu = new Set(), tocca = (type, pti) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pti });
  async function verso(dx, dz) {
    const l = Math.hypot(dx, dz); if (!tocco) { const v = l ? [...(dz / l < -0.38 ? ['w'] : dz / l > 0.38 ? ['s'] : []), ...(dx / l > 0.38 ? ['d'] : dx / l < -0.38 ? ['a'] : [])] : []; for (const t of [...giu]) if (!v.includes(t)) { giu.delete(t); await p.keyboard.up(t); } for (const t of v) if (!giu.has(t)) { giu.add(t); await p.keyboard.down(t); } return; }
    if (!l) { if (dita) { dita = false; await tocca('touchEnd', []); } return; } if (!dita) { dita = true; await tocca('touchStart', [{ x: LEVA[0], y: LEVA[1], id: 1 }]); } await tocca('touchMove', [{ x: LEVA[0] + (dx / l) * 60, y: LEVA[1] + (dz / l) * 60, id: 1 }]);
  }
  let colpisce = false; const attacca = async (si) => { if (si === colpisce) return; colpisce = si; if (tocco) await p.evaluate((q) => document.querySelector('.ruota').dispatchEvent(new PointerEvent(q ? 'pointerdown' : 'pointerup', { bubbles: true, cancelable: true })), si); else { await p.mouse.move(LARGO / 2, ALTO * 0.31); await (si ? p.mouse.down() : p.mouse.up()); } };
  const chiudi = async () => { for (let k = 0; k < 4 && await p.locator('.finestra').count(); k++) { if (!(await premi('.finestra .chiudi')) && !tocco) await p.keyboard.press('Escape'); await dorme(150); } };
  const apri = async (id) => { await premi('.p-' + id); await dorme(500); };
  let sorso = -99, ultimoTasto = -99, fermoDa = null, vaDa = 0, nuovoOra = 0, vuotoDa = null, ultimoTesto = '', testoDa = 0, provati = new Map(), livello = DA || 1, primo = true, uccideva = new Set();

  /** le finestre: preme quello che è in evidenza (il pulsante rosso), poi chiude */
  async function finestra(s) {
    const f = s.finestre.at(-1); await foto('finestra-' + f + (s.domanda ? '-domanda' : ''));
    if (f === 'morte') { await dorme(2500); if (!(await premi('.f-morte .bt.forte'))) segna('bara', 'da caduto non si preme niente'); await dorme(900); return; }
    if (s.domanda) { if (await p.locator('.domanda .ruolo, .domanda .pezzo-p').count()) { await premi('.domanda .ruolo, .domanda .pezzo-p'); await dorme(250); await foto('premio-scelto'); } if (!(await premi('.domanda .bt.forte:not([disabled])'))) { segna('bara', 'domanda senza risposta: ' + (await p.locator('.domanda').innerText()).replace(/\s+/g, ' ').slice(0, 90)); await p.locator('.domanda .bt').first().click({ timeout: 800 }).catch(() => {}); } await dorme(400); return; }
    if (f === 'dialogo') { const t = (await p.locator('.f-dialogo .battuta').innerText().catch(() => '')).trim(); if (t) segna('dialogo', t + (s.avviso ? ' [avviso: ' + s.avviso + ']' : '')); if (!(await premi('.f-dialogo .bt.forte:not([disabled])'))) { if (await p.locator('.f-dialogo .premio-d .premio-o, .f-dialogo .pezzo-p').count()) await premi('.f-dialogo .pezzo-p, .f-dialogo .premio-d .premio-o'); else await chiudi(); } await dorme(450); return; }
    if (f === 'missioni') { const grande = p.locator('.f-missioni .bt.forte.grande:not([disabled])').first(); if (await grande.count()) { segna('preme', 'Missioni: ' + (await grande.innerText())); await grande.click({ timeout: 1500 }).catch(() => {}); await dorme(600); if ((await V())?.finestre.includes('missioni') && !(await p.locator('.domanda').count()) && !(await p.locator('.f-missioni .bt.forte.grande:not([disabled])').count())) await chiudi(); return; }
      // sulla storia non c'è niente da premere: guarda le altre linguette, una volta
      const l = p.locator('.f-missioni .linguette button:not(.si)'); if ((provati.get('linguette') ?? -99) < ora() - 20) { provati.set('linguette', ora()); for (let k = 0; k < 2; k++) { await l.last().click({ timeout: 1000 }).catch(() => {}); await dorme(300); await foto('missioni-altra-linguetta-' + k); if (await p.locator('.f-missioni .bt.forte.grande:not([disabled])').count()) return; } } return chiudi(); }
    if (f === 'fabbro' || s.finestre.includes('fabbro')) { const c = p.locator('.f-fabbro .scelte .pezzo:not(.spento)').first(); if (await c.count()) { await c.click().catch(() => {}); await dorme(300); await foto('fabbro-pezzo'); }
      const via = p.locator('.f-fabbro .bt.forte.grande'); if (await via.count() && await via.isEnabled()) { const prima = await via.innerText(); await via.click().catch(() => {}); await dorme(3200); segna('fabbro', prima + ' -> ' + (await p.locator('.f-fabbro .risultato').innerText().catch(() => '?')).replace(/\s+/g, ' ')); await foto('fabbro-esito'); return; }
      const dice = (await p.locator('.f-fabbro').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200); segna('perso', 'dal Fabbro non si può andare avanti: ' + dice); await foto('fabbro-fermo'); return chiudi(); }
    if (f === 'negozio' || s.finestre.includes('negozio')) { // cerca qualcosa da mettersi: il primo pezzo del suo livello che si può pagare
      const v = p.locator('.f-negozio .voce:not(.cara):not(.tardi)', { hasNot: p.locator('.dieci') }).first(); if (await v.count()) { const n = (await v.innerText()).replace(/\s+/g, ' '); await v.locator('.bt.forte').click({ timeout: 1500 }).catch(() => {}); await dorme(500); segna('compra', n); await foto('comprato'); await chiudi(); return indossa(); } segna('perso', 'in bottega niente che possa comprare: aurei ' + s.aurei); provati.set('negozio', ora()); return chiudi(); }
    if (f === 'abilita') { const v = p.locator('.f-abilita .via .bt.forte:not([disabled]), .f-abilita .dettaglio .bt.forte:not([disabled])').first(); if (await v.count()) { segna('preme', 'Abilità: ' + (await v.innerText())); await v.click().catch(() => {}); await dorme(500); return; } await foto('abilita-dopo'); return chiudi(); }
    if (f === 'personaggio') { const piu = p.locator('.f-personaggio .riga.prima .bt.piccolo:not([disabled]), .f-personaggio .car .bt.piccolo:not([disabled])').first(); for (let k = 0; k < 12 && await piu.count(); k++) { await piu.click({ timeout: 800 }).catch(() => {}); await dorme(90); } return chiudi(); }
    if (f === 'stalliere' || f === 'saggio' || f === 'mestieri') { const v = p.locator(`.f-${f} .bt.forte:not([disabled])`).first(); if (await v.count() && (provati.get(f) ?? -99) < ora() - 8) { provati.set(f, ora()); segna('preme', f + ': ' + (await v.innerText()).replace(/\s+/g, ' ')); await v[tocco ? 'tap' : 'click']({ timeout: 3000 }).catch(() => {}); return dorme(700); } return chiudi(); }
    if (f === 'borsa') { await indossa(true); return chiudi(); } await foto('finestra-' + f); return chiudi();
  }
  /** apre la borsa e indossa il primo pezzo che dice "Indossa" */
  async function indossa(aperta = false) {
    if (!aperta) await apri('borsa'); await foto('borsa'); const n = await p.locator('.f-borsa .pezzo').count(); for (let k = 0; k < Math.min(n, 12); k++) { const q = p.locator('.f-borsa .pezzo').nth(k); if (tocco) await q.tap({ timeout: 900 }).catch(() => {}); else await q.click({ button: 'right', timeout: 900 }).catch(() => {}); await dorme(150); const i = p.locator('.scheda-volante .fai .bt', { hasText: /^(Indossa|Wear|Equip|Put on)/ }).first(); if (await i.count() && await i.isEnabled()) { await foto('indossa'); await i.click({ timeout: 900 }).catch(() => {}); segna('indossa', 'un pezzo dalla borsa'); await dorme(400); await chiudi(); return true; } } segna('perso', 'nella borsa niente da indossare'); await chiudi(); return false;
  }

  async function combatti(s, m) {
    if (s.vita < s.vitaMax * 0.5 && ora() - sorso > 8.5 && s.pozioni.vita > 0) { sorso = ora(); conto.pozioni++; if (tocco) await premi('.poz-vita'); else await p.keyboard.press('q'); }
    const lungo = classe === 'ninja' && false ? 10 : 2.2; if (m.d > lungo) { if (m.d > 6) await attacca(false); await verso(m.x - s.x, m.z - s.z); } else { await verso(0, 0); await attacca(true); }
    if (m.d < 6 && s.pronte.length && ora() - ultimoTasto > 0.7) { ultimoTasto = ora(); const i = s.pronte[0]; if (tocco) await premi('.ab' + i); else await p.keyboard.press(String(i + 1)); } await dorme(90);
  }
  /** fermo da due secondi e mezzo, e lo schermo si è mosso davvero (su una macchina piena due secondi possono essere tre fotogrammi) */ const fermoTroppo = (s) => ora() - fermoDa.t > 2.5 && s.q - fermoDa.q > 50;
  async function passo() {
    const s = await V(); if (!s) return dorme(200); const testo = s.seguite.map((q) => q.titolo + ' ' + q.righe.map((r) => r.testo + ' ' + r.conto).join(', ')).join(' | ');
    if (s.livello > livello) { livello = s.livello; salite.push([livello, Math.round(ora())]); segna('LIVELLO', `${livello} | aurei ${s.aurei}, pozioni ${s.pozioni.vita}, borsa ${s.borsa}/${s.posti}, morti ${conto.morti}`); await foto('livello-' + livello); }
    if (s.vita <= 0 && !s.finestre.includes('morte')) return dorme(200);
    if (s.finestre.includes('morte')) { if (!s.giaMorto && (provati.get('morte') ?? -99) < ora() - 8) { provati.set('morte', ora()); conto.morti++; segna('MORTO', `vicino a ${s.viste.filter((v) => v.tipo === 'mostro' && !v.morto && v.d < 8).map((v) => v.nome + ' ' + v.livello).join(', ')}; pozioni ${s.pozioni.vita}`); } await verso(0, 0); await attacca(false); return finestra(s); }
    if (s.finestre.length) { fermoDa = null; provati.set('strada', 0); await verso(0, 0); await attacca(false); return finestra(s); }
    for (const v of s.viste) if (v.tipo === 'mostro' && v.morto && v.d < 6 && !uccideva.has(v.id + '|' + Math.floor(ora() / 20))) { uccideva.add(v.id + '|' + Math.floor(ora() / 20)); }
    if (testo.replace(/\d+(%|\/\d+| Aurei)/g, '') !== ultimoTesto) { ultimoTesto = testo.replace(/\d+(%|\/\d+| Aurei)/g, ''); testoDa = ora(); segna('schermo', testo || '(il riquadro delle missioni è vuoto)'); await foto('schermo-' + (testo ? testo.toLowerCase().replace(/[^a-zà-ù]+/g, '-').slice(0, 40) : 'vuoto')); }
    // chi mi morde viene prima di tutto
    const vivi = s.viste.filter((v) => v.tipo === 'mostro' && !v.morto).sort((x, y) => x.d - y.d), addosso = vivi.find((v) => v.d < 3.2);
    const riga = s.seguite[0]?.righe.find((r) => !r.fatto), aCaccia = /livello|mancano|level|still need/i.test(riga?.testo ?? ''), cerca = riga && (riga.conto && vivi.find((v) => v.nome === riga.testo) || aCaccia && vivi.find((v) => v.livello <= s.livello + 1)), libero = !addosso;
    if (addosso && s.vita < s.vitaMax) return combatti(s, addosso); if (cerca) { fermoDa = null; return combatti(s, cerca); } await attacca(false);
    if (libero && s.vita < s.vitaMax * 0.4 && s.pozioni.vita === 0) { await verso(0, 0); return dorme(500); }
    const terra = s.viste.find((v) => v.tipo === 'bottino' && v.d < 7); if (terra && libero && (provati.get('b' + terra.id) ?? 0) < 25) { provati.set('b' + terra.id, (provati.get('b' + terra.id) ?? 0) + 1); if (terra.d < 1.6) { await verso(0, 0); if (tocco) await premi('.azione.si'); else await p.keyboard.press('f'); return dorme(150); } await verso(terra.x - s.x, terra.z - s.z); return dorme(90); }
    await verso(0, 0);
    if (s.nuovi.includes('personaggio') && (provati.get('p') ?? -99) < ora() - 15) { provati.set('p', ora()); return apri('personaggio'); }
    if (s.nuovi.includes('abilita') && (provati.get('a') ?? -99) < ora() - 15) { provati.set('a', ora()); return apri('abilita'); }
    // la persona di cui parla il riquadro è qui: il tasto di azione lo dice
    const parla = /^(?:F\s+)?(Parla|Talk|Speak)/.test(s.azione), chi = s.azione.split(' ').at(-1); if (parla && riga && riga.testo.includes(chi) && !riga.conto) { if (tocco) await premi('.azione.si'); else await p.keyboard.press('f'); await dorme(500); return; }
    if (!s.seguite.length) { // lo schermo non dice che cosa fare
      if (vuotoDa === null) { vuotoDa = ora(); conto.vuoti++; await foto('niente-da-fare'); } if (ora() - vuotoDa < 6) return dorme(500); conto.attesaVuota += ora() - vuotoDa; vuotoDa = null; if (s.nuovi.includes('missioni')) { segna('perso', 'riquadro vuoto: apre Missioni perché il pulsante ha il segno'); return apri('missioni'); }
      segna('perso', 'riquadro vuoto e nessun segno: caccia quello che vede'); const m = vivi[0]; if (m) for (let k = 0; k < 60; k++) { const q = await V(), n = q?.viste.find((v) => v.id === m.id && !v.morto); if (!n || q.vita <= 0) break; await combatti(q, n); } else { await apri('missioni'); } return; } vuotoDa = null;
    // segue il riquadro: un tocco porta sul posto
    const mosso = fermoDa && Math.hypot(s.x - fermoDa.x, s.z - fermoDa.z) > 0.8; if (!fermoDa || mosso) fermoDa = { x: s.x, z: s.z, t: ora(), q: s.q }; if (ora() - vaDa > 25 || fermoTroppo(s)) {
      if ((aCaccia || riga?.conto) && fermoTroppo(s) && (provati.get('strada') ?? 0) >= 1 && !(await p.evaluate(() => window.META?.() ?? null))) { if (ora() - (provati.get('attesa') ?? -99) > 20) { provati.set('attesa', ora()); segna('attesa', `sul posto, i mostri non ci sono: aspetta (${riga.testo})`); await foto('attesa-mostri'); } conto.attese = (conto.attese ?? 0) + 1; provati.set('strada', 0); vaDa = ora() - 20; fermoDa = null; return dorme(900); }
      if (vaDa && fermoTroppo(s) && (provati.get('strada') ?? 0) >= 2) { segna('bara', `la strada automatica si è fermata a (${s.x.toFixed(0)}, ${s.z.toFixed(0)}) andando verso "${riga?.testo ?? s.seguite[0].titolo}"`); conto.bare++; provati.set('strada', 0); await foto('strada-ferma'); await aMano(); fermoDa = null; return; }
      provati.set('strada', (provati.get('strada') ?? 0) + 1); vaDa = ora(); fermoDa = { x: s.x, z: s.z, t: ora(), q: s.q }; if (!(await premi('.seguita'))) segna('bara', 'il riquadro non si preme: ' + premi.perche); await dorme(500); const d = await V(); if (d?.avviso && d.avviso !== provati.get('avv')) { provati.set('avv', d.avviso); segna('avviso', d.avviso); } return; }
    if (mosso) provati.set('strada', 0); return dorme(250);
  }
  /** si è incastrato: chi gioca guarda la minimappa e gira attorno all'ostacolo da solo, verso il villaggio o fuori */
  async function aMano() { const s = await V(), dentro = Math.hypot(s.x, s.z) < 52, a = await p.evaluate(() => window.META?.() ?? null) ?? (dentro ? { x: 0, z: -75 } : { x: 0, z: -20 }); const fine = ora() + 25; while (ora() < fine) { const q = await V(); if (!q || q.vita <= 0 || Math.hypot(q.x - a.x, q.z - a.z) < 4) break; const k = passoVerso(q, a); await verso(k.x - q.x, k.z - q.z); await dorme(90); } await verso(0, 0); }

  if (DA) await entraCon(p, porta, `${process.env.SALVE}/${via}-${DA}.json`, `${tocco ? '&tocco' : ''}${process.env.LINGUA ? '&lingua=' + process.env.LINGUA : ''}`);
  else { await p.goto(`http://localhost:${porta}/prove-b/insieme.html?classe=${classe}&nome=${nome}&nuovo${tocco ? '&tocco' : ''}`); await p.waitForFunction(() => window.GUARDA?.().stato && GUARDA().x !== undefined, null, { timeout: 240000 }); }
  await dorme(900); await foto('ingresso'); let guasti = 0;
  while (ora() < minuti * 60 && livello < FINO) { try { await passo(); } catch (e) { if (++guasti > 20) { segna('GUASTO', e.message.split('\n')[0]); break; } await dorme(300); } }
  const s = await V().catch(() => null); await foto('fine'); const esito = { classe, via, schermo: `${LARGO}x${ALTO}`, minuti: +(ora() / 60).toFixed(1), livello, salite, ...conto, attesaVuota: Math.round(conto.attesaVuota), aurei: s?.aurei, pozioniRimaste: s?.pozioni, borsa: s && `${s.borsa}/${s.posti}`, storia: s?.storia, cacce: s?.caccia, errori }; writeFileSync(`${cartella}/${sigla}.json`, JSON.stringify({ esito, diario }, null, 1)); console.log('ESITO', JSON.stringify(esito)); await p.evaluate(() => CHIUDI()).catch(() => {}); await cx.close(); return esito;
}
const esiti = await Promise.all(classi.map(gioca)); console.table(esiti.map(({ salite, pozioniRimaste, ...e }) => e)); await b.close(); await server.close(); process.exit(0);
