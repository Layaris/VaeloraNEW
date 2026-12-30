// Una Pietra di tanti livelli sopra lo dice nel riquadro del bersaglio, prima del primo colpo; una del proprio livello no. Uso: node apps/client/prove-b/pietra-forte.prova.mjs [cartella per le immagini]
import { banco } from './banco.mjs';
for (const [livello, forte] of [[10, true], [5, false]]) await banco('pietra-' + livello, 6733 + livello, async ({ p, va, en, stato, passo, scatta }) => {
  await stato({ livello: 5 }); await passo(4); const b = p.locator('.bersaglio'), riga = b.locator('.stirpe'), detto = (await riga.innerText()).trim();
  va(`Pietra ${livello}: ${forte ? 'dice che è troppo forte' : 'non dice niente'}`, forte ? detto === (en ? 'Too strong for you' : 'Troppo forte per te') : !detto, detto);
  if (forte) { va('la scritta si legge intera, da 12 pixel in su', await riga.evaluate((n) => n.scrollWidth <= n.clientWidth + 1 && parseFloat(getComputedStyle(n).fontSize) >= 12)); va('sta nel riquadro', await riga.evaluate((n) => { const a = n.getBoundingClientRect(), c = n.closest('.bersaglio').getBoundingClientRect(), v = n.closest('.bersaglio').querySelector('.barra').getBoundingClientRect(); return a.left >= c.left && a.right <= c.right && a.bottom <= v.top + 1; })); }
  await scatta('bersaglio'); if (forte) { await stato({ livello: 9 }); await passo(4); va('salendo di livello la scritta va via', !(await riga.innerText()).trim()); }
}, { domanda: '&livello=5&gruppo=0&pietra=' + livello });
