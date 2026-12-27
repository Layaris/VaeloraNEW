// La pagina principale, scritta come HTML fermo in italiano e in inglese: si legge prima che arrivi qualunque programma.
// I testi stanno in content/testi/{it,en}.json (ramo "sito"), i numeri in dati/: qui non c'è né una frase né un numero di gioco.
import { readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const RADICE = fileURLToPath(new URL('../../', import.meta.url)), leggi = (f) => JSON.parse(readFileSync(RADICE + f, 'utf8'));
export const LINGUE = ['it', 'en'];
/** dove sta ogni cosa, nelle due lingue */
const via = (l, k) => (l === 'en' ? '/en/guide/' : '/guida/') + (k === 'indice' ? '' : CAPITOLI[k][l === 'en' ? 1 : 0] + '/');
/** i capitoli della guida: come si chiamano nell'indirizzo, in italiano e in inglese */
export const CAPITOLI = { indice: ['', ''], comincia: ['come-si-comincia', 'getting-started'], classi: ['classi', 'classes'], guerriero: ['classi/guerriero', 'classes/warrior'], ninja: ['classi/ninja', 'classes/ninja'], eclissario: ['classi/eclissario', 'classes/eclipsar'], sciamana: ['classi/sciamana', 'classes/shaman'], crescere: ['livelli-e-punti', 'levels-and-points'], valle: ['valle-di-lumeria', 'valley-of-lumeria'], bestiario: ['bestiario', 'bestiary'], pietre: ['pietre-mistiche', 'mystic-stones'], cripta: ['cripta', 'crypt'], oggetti: ['oggetti', 'items'], fabbro: ['fabbro', 'blacksmith'], incisioni: ['incisioni', 'engravings'], gruppo: ['gruppo', 'party'], giocatori: ['altri-giocatori', 'other-players'], compagnie: ['compagnie', 'companies'], storia: ['storia', 'story'], mestieri: ['mestieri', 'crafts'], famigli: ['famigli', 'pets'], cavalcatura: ['cavalcatura', 'mount'], stato: ['a-che-punto-siamo', 'where-we-are'], crediti: ['crediti', 'credits'] };
export const VIE = Object.fromEntries(['it', 'en'].map((l) => [l, { casa: l === 'en' ? '/en' : '/', guida: via(l, 'indice'), ...Object.fromEntries(Object.keys(CAPITOLI).map((k) => [k, via(l, k)])) }]));
export const scappa = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const riempi = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

/** i nomi e le frasi che stanno nei dati, in inglese: quelli del gioco e quelli che servono solo alle pagine */
export function traduttore(lingua, manca) { if (lingua !== 'en') return (s) => s; const n = { ...leggi('content/testi/en-nomi.json'), ...leggi('content/testi/en-guida.json') }; return (s) => { if (n[s] === undefined) manca?.(s); return n[s] ?? s; }; }

/** un'immagine nelle sue misure. `misure`: quanto è larga sullo schermo */
export function figura(im, nome, { alt = '', misure = '100vw', dritta, classe = '', subito = false } = {}) {
  const q = im[nome], d = dritta && im[dritta]; if (!q) return `<span class="manca ${classe}" data-manca="${nome}"></span>`; const elenco = (o) => o.file.map((f) => `${f.via} ${f.w}w`).join(', '), ultimo = q.riserva;
  return `<picture>${d ? `<source media="(max-aspect-ratio:4/5)" type="image/avif" srcset="${elenco(d)}" sizes="${misure}" width="${d.w}" height="${d.h}"><source media="(max-aspect-ratio:4/5)" srcset="${d.riserva}">` : ''}<source type="image/avif" srcset="${elenco(q)}" sizes="${misure}"><img src="${ultimo}" width="${q.w}" height="${q.h}" alt="${scappa(alt)}"${classe ? ` class="${classe}"` : ''} decoding="async"${subito ? ' fetchpriority="high"' : ' loading="lazy"'}></picture>`;
}

/** @param im sito/immagini.json: che file ci sono */
export function casa(lingua, im) {
  const testi = leggi(`content/testi/${lingua}.json`), S = testi.sito, V = VIE[lingua], altra = VIE[lingua === 'it' ? 'en' : 'it'], tr = traduttore(lingua), h = scappa;
  const classi = leggi('dati/classi.json').classi, regole = leggi('dati/regole.json'), pietre = leggi('dati/pietre-mistiche.json').pietre, forgia = leggi('dati/potenziamento.json'), num = (n) => new Intl.NumberFormat(lingua === 'en' ? 'en-GB' : 'it-IT').format(n);
  const leggi3 = pietre.filter((p) => p.livello <= 25).slice(0, 3), pezzo = (k, v = {}) => h(riempi(k.split('.').reduce((o, q) => o[q], S), v));
  const gradi = forgia.moltiplicatoreStatistiche.map((m, i) => ({ forza: m, riesce: i ? forgia.passi[i - 1].riuscita : null, da: i ? forgia.passi[i - 1] : null }));
  return `<div id="sfondo" aria-hidden="true">${figura(im, 'casa', { dritta: 'casa-dritta', subito: true })}<i class="bruma"></i><i class="bruma due"></i></div>
<div id="casa" lang="${lingua}">
<a class="salta" href="#contenuto">${pezzo('salta')}</a>
<header class="testa"><nav aria-label="${pezzo('menu')}"><a href="${V.guida}">${pezzo('guida')}</a><a href="${altra.casa}" lang="${lingua === 'it' ? 'en' : 'it'}" hreflang="${lingua === 'it' ? 'en' : 'it'}" data-lingua="${lingua === 'it' ? 'en' : 'it'}" title="${pezzo('lingua_spiega')}">${pezzo('lingua')}</a></nav></header>
<main id="contenuto">
<section class="apre">
 <div class="nome-gioco"><h1>${im.nome ? `<picture><source type="image/avif" srcset="${im.nome.file.map((f) => `${f.via} ${f.w}w`).join(', ')}" sizes="(max-aspect-ratio:4/5) 86vw, 44vw"><img src="${im.nome.riserva}" width="${im.nome.w}" height="${im.nome.h}" alt="Vaelora" fetchpriority="high"></picture>` : 'Vaelora'}</h1><p class="motto">${pezzo('motto')}</p>
 <div class="gesti"><a class="gioca" href="/?gioca" data-gioca data-continua="${h(S.continua)}">${pezzo('gioca')}</a><a class="cambia filo" href="/?gioca" data-gioca="cambia" hidden>${pezzo('cambia')}</a><a class="filo" href="${V.guida}">${pezzo('guida')}</a></div><p class="dove">${pezzo('dove')}</p></div>
 <a class="scendi" href="#pietre"><span>${pezzo('scendi')}</span></a>
</section>
<section id="pietre" class="piena pietre"><div class="quadro">${figura(im, 'pietra', { dritta: 'pietra-dritta', alt: S.pietre.immagine })}</div>
 <div class="testo"><h2>${pezzo('pietre.titolo')}</h2><p>${pezzo('pietre.uno')}</p><p>${pezzo('pietre.due')}</p></div>
 <dl class="leggi">${leggi3.map((p) => `<div><dt>${h(tr(p.nome))}</dt><dd>${h(maiuscola(tr(p.legge)))}.</dd></div>`).join('')}<a class="filo" href="${V.pietre}">${pezzo('pietre.tutte')}</a></dl>
</section>
<section id="classi" class="scelta">
 <div class="intro"><h2>${pezzo('scelta.titolo')}</h2><p>${pezzo('scelta.testo', { n: regole.abilita.livelloDottrina })}</p></div>
 <ul class="quattro">${classi.map((c) => `<li class="${c.id}"><a href="${V[c.id]}">${figura(im, 'classe-' + c.id, { misure: '(max-width:760px) 78vw, 40vw', alt: '' })}<div><h3>${h(testi.classe[c.id])}</h3><p>${h(testi.accesso.cose[c.id])}</p><ul>${c.dottrine.map((d) => `<li><b>${h(tr(d.nome))}</b> ${h(tr(d.stile))}</li>`).join('')}</ul></div></a></li>`).join('')}</ul>
</section>
<section id="regni" class="terre">
 <div class="intro"><h2>${pezzo('terre.titolo')}</h2><p>${pezzo('terre.testo')}</p></div>
 <div class="cieli" style="--taglio:62%">${figura(im, 'regno-solenne', { alt: '' })}<div class="notte">${figura(im, 'regno-umbrar', { alt: '' })}</div><i class="lama"></i>
 <input type="range" min="8" max="92" value="62" aria-label="${pezzo('regni')}: Solenne, Umbrar">
 <div class="regno solenne"><h3>Solenne</h3><p>${pezzo('terre.solenne')}</p><small>${pezzo('terre.aperto')}</small></div><div class="regno umbrar"><h3>Umbrar</h3><p>${pezzo('terre.umbrar')}</p><small>${pezzo('terre.chiuso')}</small></div></div>
</section>
<section id="fabbro" class="forgia">
 <div class="lame">${[0, 7, 8, 9].map((g) => figura(im, 'lama-' + g, { alt: g === 9 ? pezzo('forgia.immagine', { n: 9 }) : '', classe: 'g' + g, misure: '100vw' })).join('')}</div>
 <div class="testo"><h2>${pezzo('forgia.titolo')}</h2><p>${pezzo('forgia.testo')}</p>
 <div class="gradi"><output class="quale">+9</output><input type="range" min="0" max="9" step="1" value="9" aria-label="${pezzo('forgia.grado')}"><div class="tacche" aria-hidden="true">${gradi.map((_, i) => `<i>${i}</i>`).join('')}</div>
 <dl><div><dt>${pezzo('forgia.riesce')}</dt><dd class="riesce"></dd></div><div><dt>${pezzo('forgia.forza')}</dt><dd class="forza"></dd></div></dl>
 <script type="application/json" class="dati-gradi">${JSON.stringify(gradi.map((g, i) => [i ? riempi(S.forgia.volte, { n: num(Math.round(g.riesce * 100)) }) : S.forgia.inizio, i ? `+${num(Math.round((g.forza - 1) * 100))}%` : '–']))}</script></div>
 <a class="filo" href="${V.fabbro}">${pezzo('forgia.tutto')}</a></div>
</section>
<section id="cripta" class="piena sotto"><div class="quadro">${figura(im, 'cripta', { alt: '' })}</div><div class="testo"><h2>${pezzo('cripta.titolo')}</h2><p>${pezzo('cripta.testo', { n: leggi('dati/dungeon.json').dungeon.find((d) => d.id === 'cripta').giocatori[1] })}</p><a class="filo" href="${V.cripta}">${pezzo('cripta.tutto')}</a></div></section>
<section class="patti"><h2>${pezzo('patti.titolo')}</h2><ul>${Object.values(S.patti.elenco).map((p) => `<li>${h(p)}</li>`).join('')}</ul></section>
<section class="fine">${figura(im, 'palco', { dritta: 'palco-dritto', alt: '' })}<div><h2>${pezzo('fine.titolo')}</h2><p>${pezzo('fine.testo')}</p><div class="gesti"><a class="gioca" href="/?gioca" data-gioca>${pezzo('gioca')}</a><a class="filo" href="${V.stato}">${pezzo('fine.stato')}</a></div></div></section>
</main>
<footer class="piede"><p>${pezzo('piede.fatto')}</p><nav><a href="${V.guida}">${pezzo('guida')}</a><a href="${V.crediti}">${pezzo('piede.crediti')}</a><a href="${altra.casa}" lang="${lingua === 'it' ? 'en' : 'it'}" data-lingua="${lingua === 'it' ? 'en' : 'it'}">${pezzo('lingua')}</a></nav></footer>
</div>`;
}
export const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** titolo, descrizione e lingua per la testata della pagina */
export const testata = (lingua) => { const S = leggi(`content/testi/${lingua}.json`).sito; return { titolo: S.titolo, descrizione: S.descrizione }; };
export const nonTrovata = (lingua) => leggi(`content/testi/${lingua}.json`).sito.non_trovata;
