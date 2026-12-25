// Dal Maestro delle Vie: riprendere i punti caratteristica o quelli delle abilità. Uso: node apps/client/prove-b/maestro.prova.mjs [cartella per le immagini]
import { banco } from './banco.mjs';
await banco('maestro', 5204, async ({ p, va, dita, clic, evento, stato, apri, detti, scatta, passo, stretto, grandi, avvisa, en }) => {
  await apri('abilita', 'maestro_vie'); const f = p.locator('.f-abilita'), b = f.locator('.alto .bt'); va('il pulsante c\'è', await b.isVisible()); va('niente esce dai lati', await stretto('.f-abilita')); await scatta('1-finestra');
  await clic(b); const d = p.locator('.domanda'); va('dice il prezzo o che è gratis', en ? /Which points/.test(await d.innerText()) : /Quali punti/.test(await d.innerText())); await scatta('2-quali'); if (dita) va('si tocca bene', await grandi('.domanda .bt'));
  await detti(); await clic(d.locator('.azzera_abilita')); const c = (await detti('azzera_abilita'))[0]; va('chiede i punti delle abilità', !!c?.op, JSON.stringify(c)); await evento({ t: 'esito', op: c.op, ok: true, dati: { punti: 7, costo: 0 } }); va('dice quanti punti sono tornati', await avvisa(/7/));
  await apri('abilita', 'maestro_vie'); const s = await p.evaluate(() => window.UI.stato.abilita); await stato({ abilita: s.map((a) => ({ ...a, grado: 'B' })) }); await apri('abilita', 'maestro_vie'); await clic(b); va('con i libri letti non c\'è niente da riprendere', await d.locator('.azzera_abilita').isDisabled());
  await stato({ livello: 40, aurei: 10, abilita: s }); await clic(d.locator('.bt').last()); await clic(b); va('senza Aurei non si può', await d.locator('.azzera').isDisabled()); va('il prezzo è 2.000 per livello', /80[.,]000/.test(await d.innerText())); await scatta('3-prezzo');
}, { domanda: '&carta=0&maestro=vicino' });
