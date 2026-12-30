// Apre TUTTE le finestre con un personaggio vero di quel livello (salvato da prima-ora-veloce.mjs), linguetta per linguetta, e misura: testi tagliati, testi uno sopra l'altro, roba fuori dallo schermo, chiavi al posto delle parole, italiano rimasto nell'inglese.
// Uso: node tools/b/giro-finestre.mjs <cartella foto> <salvataggio.json> [formati, es. 1920x1080,390x844] [it|en|it,en]; PORTA=5203, SOLO=borsa,fabbro
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { mkdirSync, readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { entraCon } from './entra-con.mjs';
const cartella = process.argv[2], file = process.argv[3], formati = (process.argv[4] ?? '1920x1080,1366x768,390x844,844x390').split(',').map((s) => s.split('x').map(Number)), lingue = (process.argv[5] ?? 'it').split(','), porta = +(process.env.PORTA ?? 5203), solo = process.env.SOLO?.split(','); mkdirSync(cartella, { recursive: true });
const R = fileURLToPath(new URL('../../', import.meta.url)), { chromium } = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright');
const piano = (o, su = '', r = {}) => { for (const [k, v] of Object.entries(o)) typeof v === 'string' ? r[su + k] = v : piano(v, su + k + '.', r); return r; }, IT = piano(JSON.parse(readFileSync(R + 'content/testi/it.json', 'utf8'))), EN = piano(JSON.parse(readFileSync(R + 'content/testi/en.json', 'utf8')));
/** frasi italiane che in inglese sono diverse */ const ITALIANE = [...new Set(Object.entries(IT).filter(([k, v]) => v.length > 3 && EN[k] !== v && !Object.values(EN).includes(v)).map(([, v]) => v))];
const FINESTRE = [['borsa'], ['comandi'], ['personaggio'], ['abilita'], ['abilita', 'maestro_vie'], ['missioni'], ['missioni', 'capitano'], ['mappa'], ['fabbro'], ['saggio'], ['stalliere'], ['famigli'], ['famigli', 'allevatrice'], ['mestieri', 'pescatore'], ['mestieri', 'minatore'], ['mestieri', 'gioielliere'], ['mestieri', 'pesca'], ['magazzino'], ['negozio', 'mercante_generale'], ['negozio', 'maestro_armi'], ['negozio', 'mercante_stoffe'], ['negozio', 'pescatore'], ['bancarella'], ['gruppo'], ['cripta'], ['guerra'], ['impostazioni'], ['creature'], ['carro', 'carrettiere'], ['stelle', 'veggente'], ['posta', 'messo'], ['araldo'],
  ...['capitano', 'saggio', 'fabbro', 'mercante_generale', 'custode', 'maestro_armi', 'mercante_stoffe', 'maestro_vie', 'stalliere', 'pescatore', 'minatore', 'gioielliere', 'allevatrice', 'guardia_lontana'].map((d) => ['dialogo', d]), ['morte']].filter(([id, d]) => !solo || solo.includes(id) || solo.includes(id + ':' + d));

const misura = (italiane) => {
  const v = [], di = (n) => (n.className?.baseVal ?? n.className ?? '').toString().split(' ').slice(0, 2).join('.') || n.tagName.toLowerCase(), it = new Set(italiane ?? []), foglie = [], vede = (n) => n.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const f = [...document.querySelectorAll('.finestra')]; if (!f.length) return ['NON SI APRE'];
  for (const w of f) { const r = w.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1) v.push(`finestra fuori: ${di(w)} ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`); const c = w.querySelector('.corpo'); if (c && c.scrollWidth > c.clientWidth + 1) v.push(`scorre di lato: ${di(w)} +${c.scrollWidth - c.clientWidth}`); }
  for (const w of f) for (const n of w.querySelectorAll('*')) {
    const testo = [...n.childNodes].filter((k) => k.nodeType === 3).map((k) => k.textContent).join('').trim(), tutto = [testo, n.title ?? '', n.getAttribute('aria-label') ?? '', n.placeholder ?? '']; if (n.closest('.lingue')) continue; for (const s of tutto) { if (/^[a-z_]+(\.[a-z_0-9]+)+$/.test(s) || /\{\w+\}|undefined|NaN|\[object|\bnull\b/.test(s)) v.push('chiave: ' + s.slice(0, 60)); if (italiane && (it.has(s) || /(^|\s)(della|delle|degli|dalla|nella|questo|questa|perché|livello|più|ancora|quando|senza)(\s|$)/i.test(s))) v.push('italiano: ' + s.slice(0, 70)); }
    if (!testo || !vede(n)) continue; const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(), b = n.getBoundingClientRect(), stile = getComputedStyle(n); if (!r.width || !b.width) continue;
    if (stile.overflowX !== 'visible' && n.scrollWidth > n.clientWidth + 1 && n.clientWidth) v.push(`tagliato di lato: ${di(n)} «${testo.slice(0, 44)}»`); else if (stile.overflowY === 'hidden' && n.scrollHeight > n.clientHeight + 3) v.push(`tagliato in basso: ${di(n)} «${testo.slice(0, 44)}»`);
    else if (r.right > innerWidth + 1 || r.left < -1) v.push(`fuori schermo: ${di(n)} «${testo.slice(0, 44)}»`); else { let su = n.parentElement; for (; su && !su.classList.contains('finestra'); su = su.parentElement) { const s = getComputedStyle(su); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const q = su.getBoundingClientRect(); if (/auto|scroll/.test(s.overflowX) && su.scrollWidth > su.clientWidth + 1) break; if (r.right > q.right + 2 || r.left < q.left - 2) { v.push(`coperto di lato: ${di(n)} in ${di(su)} «${testo.slice(0, 44)}»`); break; } } }
    if (parseFloat(stile.fontSize) < 10.5) v.push(`piccolo ${parseFloat(stile.fontSize).toFixed(1)}: ${di(n)} «${testo.slice(0, 24)}»`);
    foglie.push([n, r, testo]);
  }
  // due testi uno sopra l'altro (solo quelli davvero in vista)
  const inVista = foglie.filter(([n, r]) => { const x = r.left + r.width / 2, y = r.top + r.height / 2, k = document.elementFromPoint(x, y); return k && (k === n || n.contains(k) || k.contains(n)); });
  for (let i = 0; i < inVista.length; i++) for (let j = i + 1; j < inVista.length; j++) { const [a, p, s] = inVista[i], [b, q, t] = inVista[j]; if (a.contains(b) || b.contains(a)) continue; const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w > 3 && h > 4 && w * h > 0.2 * Math.min(p.width * p.height, q.width * q.height)) v.push(`sovrapposti: ${di(a)} «${s.slice(0, 24)}» e ${di(b)} «${t.slice(0, 24)}»`); }
  return [...new Set(v)];
};
const server = await createServer({ root: R + 'apps/client', server: { port: porta, strictPort: true, hmr: false, watch: null }, logLevel: 'error', cacheDir: `/tmp/vite-giro-${porta}` }); await server.listen();
const b = await chromium.launch(); let quanti = 0;
for (const [w, h] of formati) for (const lingua of lingue) {
  const dita = Math.min(w, h) < 500, cx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: dita, isMobile: dita, deviceScaleFactor: 1 }), p = await cx.newPage(), dove = `${w}x${h} ${lingua}`, visti = new Map(); p.on('pageerror', (e) => console.log(dove, 'ERRORE DI PAGINA', e.message)); await p.addInitScript(() => localStorage.setItem('vaelora.saltate', '1'));
  const g = await entraCon(p, porta, file, `${dita ? '&tocco' : ''}&lingua=${lingua}`, { x: 0, z: -34 }); /* le cose ancora spente si accendono solo in questa pagina, per guardarle */ await p.evaluate(async (f) => { const m = await import(f); m.accendiLibro(); }, '/@fs' + R + 'packages/shared/src/index.ts'); /* nel Borgo: tutti a portata, e nessuno morde */ await p.waitForTimeout(1500); await p.screenshot({ path: `${cartella}/${g.classe}-${g.livello}-${w}x${h}-${lingua}-schermo.png` });
  for (const [id, dati] of FINESTRE) {
    await p.evaluate(() => { for (const k of [...document.querySelectorAll('.domanda')]) k.remove(); UI.apri('impostazioni'); }); await p.evaluate(([i, d]) => UI.apri(i, d), [id, dati]); await p.waitForTimeout(500);
    const nome = id + (dati ? '-' + dati : ''), tab = async () => p.locator(id === 'gruppo' ? '.finestra .linguette > button' : `.f-${id} .linguette > button`).count().catch(() => 0), n = Math.max(1, await tab());
    for (let k = 0; k < n; k++) {
      if (n > 1) { await p.locator(id === 'gruppo' ? '.finestra .linguette > button' : `.f-${id} .linguette > button`).nth(k)[dita ? 'tap' : 'click']({ timeout: 2500 }).catch(() => visti.set(`${nome}/${k} linguetta che non si preme`, 1)); await p.waitForTimeout(350); }
      const difetti = await p.evaluate(misura, lingua === 'en' ? ITALIANE : null); await p.screenshot({ path: `${cartella}/${g.classe}-${g.livello}-${w}x${h}-${lingua}-${nome}${n > 1 ? '-' + k : ''}.png` });
      for (const d of difetti) if (!visti.has(d)) visti.set(d, `${nome}${n > 1 ? '/' + k : ''}`);
    }
  }
  console.log(`\n### ${dove} ${g.classe} ${g.livello}: ${visti.size}`); for (const [d, q] of visti) console.log(`  ${q}: ${d}`); quanti += visti.size; await p.evaluate(() => CHIUDI()); await cx.close();
}
console.log(`\n${quanti} da guardare`); await b.close(); await server.close(); process.exit(0);
