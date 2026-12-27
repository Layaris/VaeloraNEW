// La facciata dentro alla costruzione del gioco: pagina principale nelle due lingue, guida, pagina che non c'è, memoria del browser. Tutto diventa file fermo: nessuna di queste cose sveglia il server.
import { readdirSync, readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname } from 'node:path';
import { casa, LINGUE, nonTrovata, scappa, testata, VIE } from './casa.mjs';
const RADICE = fileURLToPath(new URL('../../', import.meta.url)), leggi = (f) => JSON.parse(readFileSync(RADICE + f, 'utf8')), PUBBLICA = RADICE + 'apps/client/public/sito/';
/** i rami che servono solo alle pagine ferme: chi gioca non li scarica */ const SOLO_SITO = ['sito', 'guida', 'soglia'];
const carattere = (n) => { const f = readdirSync(PUBBLICA).find((x) => x.startsWith(n) && x.endsWith('.woff2')); if (!f) throw new Error('manca il carattere ' + n); return '/sito/' + f; };
export const caratteri = () => { const [a, b, c] = [carattere('della-respira'), carattere('alegreya-sans-500'), carattere('alegreya-sans-700')], f = (n, w, u) => `@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(${u}) format('woff2')}`; return { precarica: [a, b], css: f('Della Respira', 400, a) + f('Alegreya Sans', '400 600', b) + f('Alegreya Sans', '700 900', c) }; };
export const stringi = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{}>;])\s*/g, '$1').replace(/;}/g, '}');
const immagini = () => { const f = RADICE + 'apps/client/src/sito/immagini.json'; return existsSync(f) ? leggi('apps/client/src/sito/immagini.json') : {}; };

/** la testata della pagina principale in una lingua */
function testa(lingua) {
  const t = testata(lingua), c = caratteri(), im = immagini(), copertina = im.casa?.riserva, css = stringi(readFileSync(RADICE + 'apps/client/src/sito/casa.css', 'utf8'));
  return `<title>${scappa(t.titolo)}</title><meta name="description" content="${scappa(t.descrizione)}"><meta property="og:title" content="${scappa(t.titolo)}"><meta property="og:description" content="${scappa(t.descrizione)}"><meta property="og:type" content="website">${copertina ? `<meta property="og:image" content="${copertina}">` : ''}
${LINGUE.map((l) => `<link rel="alternate" hreflang="${l}" href="${VIE[l].casa}">`).join('')}${c.precarica.map((u) => `<link rel="preload" href="${u}" as="font" type="font/woff2" crossorigin>`).join('')}
<style>${c.css}${css}</style>`;
}
/** index.html com'è scritto -> la pagina in quella lingua */
export const pagina = (html, lingua) => html.replace(/<html lang="\w+">/, `<html lang="${lingua}">`).replace(/<!--testa-->[\s\S]*?<!--\/testa-->/, () => `<!--testa-->${testa(lingua)}<!--/testa-->`).replace(/<!--casa-->[\s\S]*?<!--\/casa-->/, () => `<!--casa-->${casa(lingua, immagini())}<!--/casa-->`);
/** quello che l'ingresso mostra prima che arrivi il gioco: le sue frasi, quelle dell'accesso, e che cosa sanno fare le classi. Niente altro */
function testiSoglia() {
  const classi = leggi('dati/classi.json').classi, regole = leggi('dati/regole.json'), en = leggi('content/testi/en-nomi.json'); const fuori = {};
  for (const l of LINGUE) { const t = leggi(`content/testi/${l}.json`), tr = (s) => (l === 'en' ? en[s] ?? s : s); const { no, cose, email, manda_codice, ho_recupero, recupero, recupero_spiega, recupero_nuovo, recupero_segna, segnato, scrivi_codice, codice, mandato, rimandato, altro_codice, invio_finto, entra, indietro, riprova, un_attimo, minuti, secondi, aspetto } = t.accesso;
    fuori[l] = { soglia: t.soglia, accesso: { no, cose, email, manda_codice, ho_recupero, recupero, recupero_spiega, recupero_nuovo, recupero_segna, segnato, scrivi_codice, codice, mandato, rimandato, altro_codice, invio_finto, entra, indietro, riprova, un_attimo, minuti, secondi, aspetto }, chiusa: t.rete.chiusa, classe: t.classe, regno: t.regno, armi: t.guida?.armi ?? {}, classi: classi.map((c) => ({ id: c.id, armi: c.armi.map((a) => a.tipo), vie: c.dottrine.map((d) => ({ id: d.id, nome: tr(d.nome), stile: tr(d.stile) })) })) }; }
  return { ...fuori, livelloVia: regole.abilita.livelloDottrina, aperti: regole.regni.aperti };
}
async function guida() { const f = RADICE + 'tools/wiki/pagine.mjs'; return existsSync(f) ? (await import(f + '?' + Date.now())).pagine(immagini()) : new Map(); }

/** per ogni file quanto lo può tenere il browser. Il nome con l'impronta non cambia mai contenuto; gli altri si richiedono solo se sono cambiati */
export const MEMORIA = `/assets/*
  Cache-Control: public, max-age=31536000, immutable
/sito/*
  Cache-Control: public, max-age=31536000, immutable
/modelli/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/texture/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/suoni/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/icone/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/ingresso/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/decodificatori/*
  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
`;
const TIPI = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', css: 'text/css; charset=utf-8', txt: 'text/plain; charset=utf-8', avif: 'image/avif', webp: 'image/webp', svg: 'image/svg+xml' };
export function facciata() {
  let uscita = '', costruisce = false;
  return {
    name: 'vaelora-facciata', enforce: 'pre',
    config: () => { const a = process.env.VAELORA_SERVER ?? 'http://127.0.0.1:8791'; /* in sviluppo il server del gioco sta dietro allo stesso indirizzo, come sarà una volta pubblicato */ return { server: { proxy: { '/accesso': a, '/canali': a, '/zona': { target: a, ws: true } } } }; },
    configResolved(c) { uscita = c.build.outDir.startsWith('/') ? c.build.outDir : `${c.root}/${c.build.outDir}`; costruisce = c.command === 'build'; },
    resolveId: (id) => (id === 'virtual:soglia' ? '\0soglia' : undefined),
    load(id) {
      if (id === '\0soglia') return `export default ${JSON.stringify(testiSoglia())}`;
      if (/content\/testi\/(it|en)\.json$/.test(id)) { const t = JSON.parse(readFileSync(id, 'utf8')); for (const k of SOLO_SITO) delete t[k]; return JSON.stringify(t); }
    },
    transformIndexHtml: { order: 'pre', handler: (html, c) => pagina(html, /^\/en\/?(\?|$)/.test(c.originalUrl ?? '') ? 'en' : 'it') },
    configureServer(s) {
      s.middlewares.use(async (q, r, poi) => {
        const via = decodeURI(q.url.split('?')[0]); if (!/^\/(en\/guide|guida)(\/|$)/.test(via)) return poi();
        try { const p = await guida(), f = p.get(via) ?? p.get(via.replace(/\/?$/, '/')); if (!f) { r.statusCode = 404; r.setHeader('Content-Type', TIPI.html); return r.end(paginaPersa('it')); } r.setHeader('Content-Type', TIPI[/\.(\w+)$/.exec(via)?.[1] ?? 'html']); r.end(f); } catch (e) { console.error(e); r.statusCode = 500; r.end(String(e.stack)); }
      });
    },
    /** quali file servono per entrare nel gioco: chi legge la pagina con calma se li trova già scaricati */
    generateBundle(_, pezzi) {
      const di = (n) => Object.values(pezzi).find((p) => p.type === 'chunk' && p.facadeModuleId?.endsWith(n)), tutti = new Set(), segui = (f) => { if (tutti.has(f) || !pezzi[f]) return; tutti.add(f); for (const i of pezzi[f].imports ?? []) segui(i); }; for (const n of ['src/main.ts', 'src/sito/soglia.ts', 'src/sito/palco.ts', 'src/personaggi/index.ts', 'src/mondo/index.ts']) { const c = di(n); if (c) segui(c.fileName); }
      for (const p of Object.values(pezzi)) if (p.type === 'chunk' && p.code.includes('__FILE_DEL_GIOCO__')) p.code = p.code.replace(/["'`]__FILE_DEL_GIOCO__["'`]/, JSON.stringify([...tutti].map((f) => '/' + f)));
    },
    async closeBundle() {
      if (!costruisce) return; const html = readFileSync(uscita + '/index.html', 'utf8'), metti = (f, t) => { mkdirSync(dirname(uscita + f), { recursive: true }); writeFileSync(uscita + f, t); };
      metti('/en.html', pagina(html, 'en')); metti('/404.html', paginaPersa('it')); metti('/_headers', MEMORIA); metti('/robots.txt', 'User-agent: *\nAllow: /\n');
      for (const [via, t] of await guida()) metti(via.endsWith('/') ? via + 'index.html' : via, t);
    },
  };
}
/** una pagina piccola, con lo stesso vestito */
export function paginaPersa(lingua) {
  const it = nonTrovata('it'), en = nonTrovata('en'), c = caratteri(), im = immagini().casa;
  return `<!doctype html><html lang="${lingua}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>${scappa(it.titolo)} · Vaelora</title><style>${c.css}body{margin:0;min-height:100svh;display:grid;align-content:end;background:#0d0b09 ${im ? `url(${im.riserva}) 72% 100%/cover` : ''};color:#e9dfcb;font:500 19px/1.5 'Alegreya Sans',sans-serif}main{padding:30vh clamp(20px,5.2vw,96px) 9vh;background:linear-gradient(0deg,#0b0a09f2,transparent)}h1{font:400 clamp(38px,6vw,84px)/1.05 'Della Respira',Georgia,serif;margin:0 0 .3em}p{margin:0 0 1.4em}a{color:inherit;padding:12px 2px;display:inline-block}</style><main><h1>${scappa(it.titolo)}</h1><p>${scappa(it.testo)}<br><span lang="en">${scappa(en.testo)}</span></p><a href="/">${scappa(it.torna)}</a></main></html>`;
}
