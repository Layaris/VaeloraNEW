// Di chi si legge il nome (docs/17.8): tutti, solo i vicini, solo il bersaglio, e il tasto da tenere premuto. Uso: node apps/client/prove-b/nomi.prova.mjs [cartella per le immagini]
import { banco } from './banco.mjs';
await banco('nomi', 5214, async ({ p, dita, va, passo, clic, apri, scatta, en, grandi, stretto, dritto }) => {
  // i nomi sono dipinti su una tela: si tiene a mente che cosa c'è scritto su ogni pezzo e si guarda quali finiscono sullo schermo
  await p.evaluate(() => {
    const C = CanvasRenderingContext2D.prototype, scrive = C.fillText, copia = C.drawImage; window.NOMI = new Set();
    C.fillText = function (s, ...a) { (this.canvas.dice ??= new Set()).add(s); return scrive.call(this, s, ...a); };
    C.drawImage = function (q, ...a) { if (this.canvas.className === 'scritte' && q.dice) for (const s of q.dice) window.NOMI.add(s); return copia.call(this, q, ...a); };
    window.VEDE = () => { window.NOMI.clear(); window.PASSO(0.05); return [...window.NOMI]; }; window.UI.evento({ t: 'sparisce', id: 0, motivo: 'lontano' }); window.dispatchEvent(new Event('resize'));
  });
  const scegli = async (testo) => { await apri('impostazioni'); const b = p.locator('.f-impostazioni .nomi .bt', { hasText: testo }); await b.scrollIntoViewIfNeeded(); await clic(b); const si = (await p.locator('.f-impostazioni .nomi .bt.si').innerText()) === (await b.innerText()); await p.evaluate(() => { for (const x of document.querySelectorAll('.finestra .chiudi')) x.click(); }); await p.waitForTimeout(300); await passo(20); return si; }, vede = () => p.evaluate(() => window.VEDE());
  const T = en ? ['All', 'Nearby only', 'Target only'] : ['Tutti', 'Solo i vicini', 'Solo il bersaglio'];
  await apri('impostazioni'); await p.locator('.f-impostazioni .nomi').scrollIntoViewIfNeeded(); await scatta('1-impostazioni'); va('tre scelte', (await p.locator('.f-impostazioni .nomi .bt').allInnerTexts()).join() === T.join()); va('niente esce dai lati', await stretto('.f-impostazioni')); if (dita) va('si tocca bene', await grandi('.f-impostazioni .nomi .bt'));
  const dentro = (a, b) => a.every((x) => b.includes(x)), dice = (l) => JSON.stringify(l), lontano = en ? 'Lv. 36' : 'Liv. 36', lupo = en ? 'Black Wolf' : 'Lupo Nero', mira = (id) => p.evaluate((id) => window.MIRA(id), id);
  await mira(null); va('tutti: si sceglie', await scegli(T[0])); const tutti = await vede(); va('tutti: si legge anche chi è lontano', tutti.length > 2 && (tutti.includes(lontano) || dritto), dice(tutti));
  va('solo i vicini: si sceglie', await scegli(T[1])); const vicini = await vede(); va('solo i vicini: chi è lontano non si legge più', !vicini.includes(lontano) && vicini.length > 0 && dentro(vicini, tutti), dice(vicini)); await scatta('2-vicini');
  await mira(13); { const v = await vede(); va('solo i vicini: il bersaglio si legge anche da lontano', v.includes(lontano), dice(v)); } await mira(null);
  va('solo il bersaglio: si sceglie', await scegli(T[2])); { const v = await vede(); va('senza bersaglio non si legge nessun altro', !v.some((s) => ['Mirelle', 'Kestrel', 'Spada', lupo].includes(s)), dice(v)); } await mira(10); { const v = await vede(); va('solo il bersaglio: il suo sì, gli altri no', v.includes(lupo) && !v.some((s) => ['Mirelle', 'Kestrel', 'Spada'].includes(s)), dice(v)); } await scatta('3-bersaglio');
  if (!dita) {
    const k = p.keyboard, prima = await vede(); await k.down('Alt'); await passo(4); const giu = await vede(); await scatta('4-tasto'); va('il tasto tenuto premuto li mostra tutti', ['Mirelle', 'Kestrel', 'Spada', lontano].every((s) => giu.includes(s)), dice(giu));
    await k.up('Alt'); va('lasciato il tasto torna come prima', dice((await vede()).sort()) === dice(prima.sort())); va('il tasto non cambia le preferenze', (await p.evaluate(() => JSON.parse(localStorage.getItem('vaelora.interfaccia')).nomi)) === 'bersaglio');
    await k.down('Alt'); await p.evaluate(() => window.dispatchEvent(new Event('blur'))); va('se si cambia finestra non resta acceso', !(await vede()).includes('Mirelle')); await k.up('Alt');
    await k.press('Enter'); await k.type('yy'); va('scrivendo in chat la y è solo una lettera', !(await vede()).includes('Mirelle')); await k.press('Escape'); await p.evaluate(() => document.activeElement?.blur());
    await apri('impostazioni'); va('il tasto sta tra i comandi e si può cambiare', /Mostra tutti i nomi\s*Alt/.test(await p.locator('.f-impostazioni .tasti').innerText())); await p.evaluate(() => { for (const x of document.querySelectorAll('.finestra .chiudi')) x.click(); });
    await p.evaluate(() => { const i = JSON.parse(localStorage.getItem('vaelora.interfaccia')); localStorage.setItem('vaelora.interfaccia', JSON.stringify({ ...i, nomi: true })); }); await p.reload(); await p.waitForFunction('window.PRONTO', null, { timeout: 60000 }); await apri('impostazioni'); va('chi aveva salvato la vecchia scelta "acceso" riparte da tutti', (await p.locator('.f-impostazioni .nomi .bt.si').innerText()) === T[0]);
  }
});
