// Accessibilità (docs/04.11, 17.5, 23.10): di norma tutto spento, poi ogni scelta fa davvero quello che dice, e resta dopo aver ricaricato.
// Uso: node apps/client/prove-b/accessibile.prova.mjs [cartella per le foto]
import { banco } from './banco.mjs';
import { difettiTocco, trascina } from './misura-telefono.mjs';
const imp = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('vaelora.interfaccia') ?? '{}'));
/** il contrasto più basso tra una scritta e il suo fondo, con le trasparenze di chi la contiene */
const contrasto = (p, sel) => p.evaluate((sel) => {
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const colore = (s) => { const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); c.fillStyle = s; c.fillRect(0, 0, 1, 1); const [r, g, b, a] = c.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255]; }, su = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  let minimo = 99, chi = ''; for (const n of document.querySelectorAll(sel + ' *')) {
    if (![...n.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim()) || !n.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || n.closest(':disabled,.pezzo,.casella')) continue;
    let fondo = [10, 7, 5], velo = 1; const su_ = []; for (let q = n; q && q !== document.body; q = q.parentElement) su_.unshift(q); for (const q of su_) { const s = getComputedStyle(q), k = colore(s.backgroundColor); if (k[3]) fondo = su(k, fondo); const g = s.backgroundImage.match(/rgba?\([^)]*\)/g); if (g && /gradient/.test(s.backgroundImage)) { const chiaro = g.map(colore).filter((k) => k[3] > 0.5).sort((a, b) => lum(b) - lum(a))[0]; if (chiaro) fondo = su(chiaro, fondo); } velo *= +s.opacity; }
    const c = colore(getComputedStyle(n).color), t = su([c[0], c[1], c[2], c[3] * velo], fondo), a = lum(t), b = lum(fondo), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < minimo) { minimo = k; chi = n.textContent.trim().slice(0, 40); }
  } return [Math.round(minimo * 10) / 10, chi]; }, sel);

await banco('accessibile', +(process.env.PORTA ?? 5296), async ({ p, dita, dritto, va, passo, clic, evento, apri, scatta, en, stato }) => {
  const T = (it, inglese) => (en ? inglese : it), spunta = (nome) => p.locator('.impostazioni .spunta', { hasText: nome }), bt = (nome) => p.locator('.impostazioni .bt', { hasText: new RegExp(`^${nome}$`) }), vi = (c) => p.evaluate((c) => document.querySelector('.vi').classList.contains(c), c), quieta = async () => { await p.waitForTimeout(80); await p.evaluate(() => Promise.race([Promise.allSettled(document.getAnimations().filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime)).map((a) => a.finished)), new Promise((f) => setTimeout(f, 1200))])); await passo(); }, chiudi = async () => { await p.evaluate(() => { document.activeElement?.blur(); window.UI.apri('borsa'); for (const x of document.querySelectorAll('.finestra .chiudi')) x.click(); }); await passo(3); };
  await p.evaluate(() => { window.CALMA = []; addEventListener('vaelora.accessibile', (e) => window.CALMA.push(e.detail)); });
  // ---- di norma niente è cambiato
  va('di norma tutto spento', await p.evaluate(() => { const v = document.querySelector('.vi'); return !['contrasto', 'fermo', 'pochi-lampi', 'una-mano', 'testi-grandi', 'con-tasti'].some((c) => v.classList.contains(c)) && getComputedStyle(v).getPropertyValue('--testo').trim() === '1' && window.VOLUMI.generale > 0; }));
  const arriva = { t: 'pietra', fase: 'annuncio', id: 9001, x: 60, z: 0, livello: 30, tra: 30 }; await evento(arriva); va('senza la scelta i suoni non si scrivono', !(await p.locator('.sottotitoli p,.frecce-suoni i').count()));
  // ---- le scritte
  await passo(4); await apri('impostazioni'); const grande = () => p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.impostazioni .spunta span')).fontSize)), prima = await grande();
  await clic(bt(T('Molto grandi', 'Very large'))); const dopo = await grande(); va('scritte molto grandi', dopo / prima > 1.2 && dopo / prima < 1.34, `${prima} → ${dopo}`); await scatta('testi');
  const difetti = (await p.evaluate(difettiTocco, { sel: '.finestra', minimo: dita ? 44 : 0, testo: 12 })); va('le Impostazioni reggono le scritte molto grandi', !difetti.length, difetti.slice(0, 6).join(' | '));
  for (const f of ['borsa', 'personaggio', 'missioni', 'gruppo']) { await chiudi(); await apri(f); await quieta(); const d = (await p.evaluate(difettiTocco, { sel: '.finestra', minimo: dita ? 44 : 0, testo: 12, stretti: '.pezzo b,.casella b,.taschino *,.striscia-v *' })); va(`${f}: scritte molto grandi, niente tagliato`, !d.length, d.slice(0, 6).join(' | ')); await scatta('grandi-' + f); }
  await chiudi(); await apri('impostazioni'); await clic(bt(T('Normali', 'Normal')).first()); va('si torna alle scritte di prima', (await grande()) === prima);
  // ---- contrasto
  const k0 = await contrasto(p, '.finestra'); va('contrasto di norma almeno 4,5', k0[0] >= 4.5, k0.join(' ')); await clic(spunta(T('Contrasto alto', 'High contrast')));
  for (const f of ['impostazioni', 'missioni', 'gruppo', 'amici', 'abilita', 'negozio']) { if (f !== 'impostazioni') { await chiudi(); await apri(f, f === 'negozio' ? 'mercante_generale' : undefined); } await quieta(); const k = await contrasto(p, '.finestra'); va(`${f}: contrasto alto almeno 7`, k[0] >= 7, k.join(' ')); await scatta('contrasto-' + f); }
  await chiudi(); await scatta('contrasto-schermo'); await apri('impostazioni'); await clic(spunta(T('Contrasto alto', 'High contrast'))); va('contrasto: si spegne', !(await vi('contrasto')));
  // ---- movimento, lampi, scossa
  await clic(spunta(T('Meno movimento', 'Less motion'))); va('meno movimento: le finestre non si animano', await p.evaluate(() => { const s = getComputedStyle(document.querySelector('.finestra')); return parseFloat(s.animationDuration) < 0.02; })); await clic(spunta(T('Meno movimento', 'Less motion')));
  await clic(spunta(T('Meno lampi', 'Fewer flashes'))); const scossa = p.locator('.impostazioni .corsa', { hasText: T('Scossa', 'Shake') }).locator('input'); await scossa.evaluate((n) => { n.value = '0.5'; n.dispatchEvent(new Event('input')); n.dispatchEvent(new Event('change')); });
  va('scossa e lampi arrivano al mondo', await p.evaluate(() => { const c = window.CALMA.at(-1); return c.lampi === true && c.scossa === 0.5; }), JSON.stringify(await p.evaluate(() => window.CALMA.at(-1))));
  // ---- colori: la rarità anche a segni
  await clic(bt(T('Rosso e verde', 'Red and green'))); await chiudi(); await apri('borsa'); va('la rarità si legge anche senza colore', await p.evaluate(() => [...document.querySelectorAll('.pezzo.r-raro,.pezzo.r-leggendario')].every((n) => /◆◆/.test(getComputedStyle(n, '::before').content)) && !!document.querySelector('.pezzo.r-raro'))); await scatta('colori'); await chiudi(); await apri('impostazioni'); await clic(bt(T('Normali', 'Normal')).last());
  // ---- i suoni scritti
  await clic(spunta(T('Scrivi i suoni', 'Write important sounds'))); await chiudi(); await passo(30); const io = await p.evaluate(() => window.IO ?? null);
  await evento({ ...arriva, id: 9002 }); await passo(2); const righe = await p.locator('.sottotitoli p').allInnerTexts(), freccia = await p.locator('.frecce-suoni i').first().boundingBox(); va('la Pietra in arrivo si legge, con la direzione', /^(Pietra in arrivo|Stone incoming), \S+/.test(righe[0] ?? ''), righe.join('|'));
  const v = p.viewportSize(); va('la freccia sta sul bordo e dentro lo schermo', !!freccia && freccia.x > -12 && freccia.y > -12 && freccia.x + freccia.width < v.width + 12 && freccia.y + freccia.height < v.height + 12 && (freccia.x < v.width * 0.2 || freccia.x > v.width * 0.75 || freccia.y < v.height * 0.25 || freccia.y > v.height * 0.75), JSON.stringify(freccia)); await scatta('suoni'); void io;
  const sopra = await p.evaluate(() => { const r = document.querySelector('.sottotitoli').getBoundingClientRect(); return [...document.querySelectorAll('.azioni>*,.pulsanti>*,.tasto-schiva,.tasto-salta')].some((n) => { const q = n.getBoundingClientRect(); return n.checkVisibility() && q.width && q.x < r.right && q.right > r.x && q.y < r.bottom && q.bottom > r.y; }); }); va('i suoni scritti non coprono i tasti', !sopra);
  await passo(90); va('poi se ne vanno', !(await p.locator('.sottotitoli p,.frecce-suoni i').count()));
  // ---- silenzio
  if (!dita) { await p.keyboard.press('KeyU'); await passo(); va('U: silenzio', await p.evaluate(() => Object.values(window.VOLUMI).every((x) => x === 0))); await p.keyboard.press('KeyU'); await passo(); va('U: tornano i volumi di prima', await p.evaluate(() => window.VOLUMI.generale > 0.5)); }
  else { await apri('impostazioni'); await clic(spunta(T('Silenzio', 'Mute'))); va('silenzio dalle Impostazioni', await p.evaluate(() => Object.values(window.VOLUMI).every((x) => x === 0))); await clic(spunta(T('Silenzio', 'Mute'))); await chiudi(); }
  // ---- una mano sola
  if (dita) {
    const mosso = async (x, y) => { await p.evaluate(() => { window.DETTI.length = 0; }); await trascina(p, x, y, 40, 0); return p.evaluate(() => window.DETTI.some((k) => k.a === 'muovi' && k.x > 0.3)); }, X = v.width * 0.62, Y = v.height * 0.42;
    va('di norma a destra si gira la visuale', !(await mosso(X, Y))); await apri('impostazioni'); await clic(spunta(T('Gioca con una mano', 'Play with one hand'))); await chiudi(); va('una mano: ci si muove anche da destra', await mosso(X, Y));
    const attacchi = () => p.evaluate(() => window.DETTI.splice(0).filter((k) => k.a === 'attacca').map((k) => k.premuto)), ruota = p.locator('.ruota'); await attacchi(); await ruota.tap(); await passo(); const uno = await attacchi(); await scatta('una-mano'); await ruota.tap(); await passo(); const due = await attacchi(); va("una mano: un tocco tiene l'attacco, il secondo lo lascia", JSON.stringify([uno, due]) === '[[true],[false]]', JSON.stringify([uno, due]));
    await apri('impostazioni'); await clic(spunta(T('Gioca con una mano', 'Play with one hand'))); await chiudi();
    // ---- i tasti davanti all'eroe
    await passo(8); const davanti = () => p.locator('.velato.davanti').count(), n = await davanti(); if (dritto) va("dritto: i tasti davanti all'eroe sono trasparenti", n > 0, String(n)); va('mai tutti: gli altri restano pieni', n < 9, String(n)); await scatta('velo');
    await apri('impostazioni'); await clic(spunta(T('Tasti trasparenti', 'See-through buttons'))); await chiudi(); await passo(8); va('si può spegnere', (await davanti()) === 0);
  }
  // ---- la tastiera nelle finestre
  if (!dita) {
    const qui = () => p.evaluate(() => { const a = document.activeElement; return a && a !== document.body ? { c: a.className, t: a.textContent.slice(0, 30), dentro: !!a.closest('.finestra,.scheda-volante,.domanda'), f: getComputedStyle(a).outlineStyle } : null; }), premi = async (...k) => { for (const x of k) await p.keyboard.press(x); await p.waitForTimeout(60); await passo(); };
    await apri('impostazioni'); await premi('Tab'); let a = await qui(); va('Tab entra nella finestra e si vede dove si è', a?.dentro && a.f === 'solid', JSON.stringify(a)); const primo = a; await premi('ArrowDown', 'ArrowDown'); a = await qui(); va('le frecce si spostano', a?.dentro && JSON.stringify(a) !== JSON.stringify(primo), JSON.stringify(a)); for (let i = 0; i < 70; i++) await p.keyboard.press('Tab'); va('Tab non esce mai dalla finestra', (await qui())?.dentro);
    await p.locator('.impostazioni .spunta', { hasText: 'Mostra i numeri' }).focus(); const era = (await imp(p)).danni ?? true; await premi('Enter'); va('Invio preme', (await imp(p)).danni === !era); await premi('Space'); va('Spazio preme', (await imp(p)).danni === era); await scatta('tastiera'); await premi('Escape'); va('Esc chiude', !(await p.locator('.finestra').count()));
    await apri('borsa'); await p.keyboard.press('Tab'); await p.locator('.f-borsa .pezzo').first().evaluate((n) => { n.tabIndex = -1; n.focus(); }); await premi('Enter'); await p.waitForTimeout(80); a = await qui(); va("Invio su un oggetto apre i suoi pulsanti e ci entra", (await p.locator('.scheda-volante.si.fissa .bt').count()) > 0 && /bt/.test(a?.c ?? ''), JSON.stringify(a)); await scatta('tastiera-oggetto'); await premi('Escape', 'Escape');
    await p.evaluate(() => { window.DETTI.length = 0; }); await premi('Space'); va('senza finestre Spazio salta come prima', await p.evaluate(() => window.DETTI.some((k) => k.a === 'salta')));
  }
  const s = await imp(p); va('le scelte sono salvate', s.lampi === true && s.scossa === 0.5 && s.sottotitoli === true, JSON.stringify(s).slice(0, 300)); void stato;
});
