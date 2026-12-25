// Gli avvisi brevi con una finestra aperta: hanno una fascia loro. In nessuna finestra coprono il titolo, la X, le linguette o quello che c'è dentro. Uso: node apps/client/prove-b/avvisi.prova.mjs [cartella per le immagini]
import { banco } from './banco.mjs';
const FINESTRE = ['borsa', 'magazzino', 'personaggio', 'abilita', 'fabbro', 'negozio', 'mappa', 'missioni', 'dialogo', 'saggio', 'stalliere', 'famigli', 'gruppo', 'amici', 'cerca', 'bancarella', 'impostazioni', 'pescatore', 'minatore', 'gioielliere'];
await banco('avvisi', 5215, async ({ p, va, apri, passo, scatta, evento, dritto }) => {
  let viste = 0; const male = [];
  for (const id of FINESTRE) {
    await apri(id).catch(() => {}); await passo(2); if (!(await p.evaluate(() => window.UI.finestraAperta))) continue; viste++;
    for (let i = 0; i < 6 && await p.locator('.avviso').count(); i++) await passo(70); await evento({ t: 'annuncio', chiave: 'missione.soldati' }); await passo(2); await p.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect.target?.closest?.('.avviso')).map((a) => a.finished))); // a ingresso finito
    const r = await p.evaluate(() => {
      const tocca = (a, b) => a.width && b.width && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1, n = document.querySelector('.avviso'); if (!n) return 'nessun avviso'; const a = n.getBoundingClientRect(); if (a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight) return 'esce dallo schermo';
      for (const f of document.querySelectorAll('.finestra')) for (const q of ['header h3', '.chiudi', '.linguette', '.corpo']) for (const k of f.querySelectorAll(q)) if (k.checkVisibility() && tocca(a, k.getBoundingClientRect())) return `copre ${q} di ${f.className} (${JSON.stringify([a.top, a.bottom, k.getBoundingClientRect().top, k.getBoundingClientRect().bottom].map(Math.round))})`; return ''; });
    if (r) male.push(id + ': ' + r); if (['missioni', 'fabbro', 'borsa', 'negozio'].includes(id)) await scatta(id);
    for (let i = 0; i < 6 && await p.evaluate(() => window.UI.finestraAperta); i++) await p.keyboard.press('Escape'); await passo();
  }
  va('si provano almeno quindici finestre', viste >= 15, String(viste)); va('l\'avviso non copre mai titolo, X, linguette o contenuto', !male.length, male.join(' | ')); void dritto;
}, { domanda: '&carta=0&storia=0&liv=26&capitano=1&persone=tutte&missioni=nuova&chat=0' });
