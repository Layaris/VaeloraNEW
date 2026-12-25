// Le quattro sfere dell'esperienza (docs/02): un quarto di livello ciascuna, in basso a sinistra. Uso: node apps/client/prove-b/sfere.prova.mjs [cartella per le immagini]
import { banco } from './banco.mjs';
await banco('sfere', 5268, async ({ p, va, stato, scatta, passo, dritto }) => {
  const leggi = () => p.evaluate(() => [...document.querySelectorAll('.sfera')].map((n) => { const r = n.getBoundingClientRect(); return { h: +n.style.getPropertyValue('--h'), piena: n.classList.contains('piena'), ora: n.classList.contains('ora'), x: r.left, y: r.top, w: r.width, giu: r.bottom }; }));
  const metti = async (q) => { await stato({ esp: Math.round(q * 40000), espPerSalire: 40000 }); await passo(2); return leggi(); };
  for (const [q, piene] of [[0, 0], [0.1, 0], [0.25, 1], [0.62, 2], [0.75, 3], [0.999, 3]]) { const s = await metti(q); va(`${q}: ${piene} piene`, s.length === 4 && s.filter((k) => k.piena).length === piene && s.slice(0, piene).every((k) => k.h === 1) && s.slice(piene + 1).every((k) => k.h === 0) && (q % 0.25 === 0 ? s[piene].h === 0 : s[piene].h > 0.05 && s[piene].h < 0.95), JSON.stringify(s)); }
  const s = await metti(0.62), largo = await p.evaluate(() => innerWidth), alto = await p.evaluate(() => innerHeight);
  va('stanno in basso a sinistra, dentro lo schermo', s[0].x >= 0 && s[3].x + s[3].w < largo / 2 && s[0].y > alto * 0.8 && s[0].giu <= alto + 1, JSON.stringify(s));
  va('non coprono e non sono coperte', await p.evaluate(() => { const E = document.querySelector('.esp').getBoundingClientRect(); return ['.chat', '.azioni .casella', '.azioni .gruppo-ruota', '.angolo', '.levetta', '.pulsanti .tondo', '.tasto-schiva', '.tasto-salta'].flatMap((q) => [...document.querySelectorAll(q)]).filter((n) => n.checkVisibility()).filter((n) => { const r = n.getBoundingClientRect(); return r.width && r.left < E.right - 1 && r.right > E.left + 1 && r.top < E.bottom - 1 && r.bottom > E.top + 1; }).map((n) => n.className); }).then((l) => (l.length && console.log('   ', l), !l.length)));
  await p.waitForTimeout(1200); await scatta('1-62'); await metti(0.8); await p.waitForTimeout(1200); await scatta('2-80'); void dritto;
}, { domanda: '&carta=0' });
