// A terra: la finestra della caduta, la Lacrima dell'Eco, il compagno che rialza. Uso: node apps/client/prove-b/caduta.prova.mjs [cartella per le immagini]
import { banco } from './banco.mjs';
await banco('caduta', 5201, async ({ p, va, dita, en, clic, evento, stato, detti, scatta, passo, stretto, grandi, avvisa }) => {
  // un compagno a terra accanto a me
  const io = await p.evaluate(() => ({ x: window.DOVE?.x ?? 3, z: window.DOVE?.z ?? 7 })); await evento({ t: 'appare', e: { id: 501, tipo: 'giocatore', modello: 'ninja', nome: 'Bruna', livello: 30, x: io.x + 1, z: io.z + 1, dir: 0, vita: 0, vitaMax: 100, regno: 'solenne', corpo: 'f' } }); await passo(3);
  va('in piedi non si offre di rialzare', !/Rialza|Raise/.test(await p.locator('.azione').innerText())); await evento({ t: 'caduto', chi: 501 }); await passo(4); const az = p.locator('.azione.si'); va('offre di rialzare chi è a terra', (en ? /Raise Bruna/ : /Rialza Bruna/).test(await az.innerText()), await p.locator('.azione').innerText());
  await detti(); await clic(az); { const d = await detti('rialza'); va('manda il comando', d.length === 1 && d[0].chi === 501, JSON.stringify(d)); }
  await evento({ t: 'effetto', su: 1, id: 'rialza', durata: 5, attivo: true }); await passo(40); va('si vede la barra mentre rialza', await p.locator('.canto.si').isVisible()); await scatta('1-rialzo');
  va('la barra non copre i comandi', await p.evaluate(() => { const c = document.querySelector('.canto').getBoundingClientRect(); return [...document.querySelectorAll('.azioni>*,.bersaglio.si,.io,.mini,.pulsanti,.azione.si')].filter((n) => n.checkVisibility()).every((n) => { const r = n.getBoundingClientRect(); return !r.width || r.right <= c.left || r.left >= c.right || r.bottom <= c.top || r.top >= c.bottom; }); }));
  await evento({ t: 'effetto', su: 1, id: 'rialza', durata: 0, attivo: false }); va('finito, la barra sparisce', !(await p.locator('.canto.si').count())); await evento({ t: 'sparisce', id: 501, motivo: 'lontano' });
  // adesso cado io
  await evento({ t: 'caduto', chi: 1 }); await stato({ vita: 0 }); await evento({ t: 'annuncio', chiave: 'eco_lasciata', valori: { persa: 41220, x: 3, z: 7, minuti: 10 } }); const f = p.locator('.f-morte'); va('la finestra dice quanto ho perso', /41[.,]220/.test(await f.innerText()), await f.innerText());
  va('chi ha la Lacrima la può usare subito', await f.locator('.posto-lacrima .bt').isVisible()); await scatta('2-a-terra'); va('niente esce dai lati', await stretto('.f-morte')); if (dita) va('si tocca bene', await grandi('.f-morte .bt'));
  await evento({ t: 'effetto', su: 1, id: 'rialza', durata: 5, attivo: true }); va('dice che un compagno mi sta rialzando', (en ? /raising you: 5/ : /ti sta rialzando: 5/).test(await f.innerText()), await f.innerText()); await scatta('3-mi-rialzano');
  await detti(); await clic(f.locator('.posto-lacrima .bt')); const u = (await detti('usa'))[0]; va('usa la Lacrima da terra', u && (await p.evaluate((i) => window.UI.stato.borsa[i]?.id, u.casella)) === 'lacrima_dell_eco', JSON.stringify(u)); await evento({ t: 'esito', op: u.op, ok: true, dati: { torna: 41220 } }); va('usata, il pulsante sparisce', !(await f.locator('.posto-lacrima .bt').count()) && !/41[.,]220/.test(await f.innerText()));
  await stato({ vita: 900 }); await evento({ t: 'rialzato', chi: 1, x: 3, z: 7 }); va('rialzato, la finestra si chiude', !(await f.count()));
  await evento({ t: 'annuncio', chiave: 'rialza.da', valori: { nome: 'Bruna' } }); va('dice chi mi ha rialzato', await avvisa(/Bruna/));
});
