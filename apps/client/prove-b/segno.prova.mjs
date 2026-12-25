// Il segno sopra chi ha una missione (docs/10.8): sopra il nome, sulla minimappa e sulla mappa. Uso: node apps/client/prove-b/segno.prova.mjs [cartella per le immagini]
import { banco } from './banco.mjs';
await banco('segno', 5207, async ({ p, va, apri, stato, scatta, passo, dritto }) => {
  const segno = p.locator('.segno-m'), visto = async () => (await segno.count()) === 1 && segno.evaluate((n) => getComputedStyle(n).visibility === 'visible'), tipo = () => segno.getAttribute('class');
  await passo(4); va('nuova: oro', await visto() && /nuova/.test(await tipo()), await tipo().catch(() => '')); await scatta('1-nuova');
  { const r = await segno.boundingBox(), testa = await p.evaluate(() => { const d = window.DOVE(22, 2.05); return { x: d.x, y: d.y }; }); va('sta sopra la sua testa', Math.abs(r.x + r.width / 2 - testa.x) < 90 && r.y + r.height <= testa.y + 2, JSON.stringify([r, testa])); va('si legge', r.width >= 21, r.width); }
  const colori = () => p.evaluate(() => { const c = document.querySelector('.mini canvas') ?? [...document.querySelectorAll('canvas')].find((q) => q.width === q.height && q.checkVisibility() && q.closest('[class*=mini]')); const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let oro = 0, blu = 0; for (let i = 0; i < x.length; i += 4) { if (x[i] > 235 && x[i + 1] > 170 && x[i + 1] < 235 && x[i + 2] < 120) oro++; if (x[i] < 170 && x[i + 1] > 190 && x[i + 2] > 240) blu++; } return { oro, blu }; }), prima = await colori();
  await apri('mappa'); await scatta('2-mappa'); va('la mappa copre il segno nel mondo', !(await p.locator('.segni-missione').isVisible())); await p.evaluate(() => window.UI.apri('mappa')); await p.keyboard.press('Escape'); await passo(2);
  const liv = await p.evaluate(() => window.UI.stato.livello), caccia = (pronta) => ({ cacciaFatta: liv - 1, missioni: [{ id: 'caccia_' + liv, tipo: 'caccia', livello: liv, pronta, passi: [{ cosa: 'lupo_grigio', quanti: 10, fatti: pronta ? 10 : 3 }] }] });
  await stato(caccia(false)); await passo(2); va('presa: niente segno', (await segno.count()) === 0);
  await stato(caccia(true)); await passo(4); va('da consegnare: azzurra', await visto() && /pronta/.test(await tipo())); await scatta('3-pronta'); { const dopo = await colori(); va('cambia anche sulla minimappa', dopo.blu > prima.blu && dopo.oro < prima.oro, JSON.stringify([prima, dopo])); }
  await stato({ cacciaFatta: liv, missioni: [] }); await passo(2); va('livello troppo basso: grigia', await visto() && /alta/.test(await tipo())); await scatta('4-grigia');
  await stato({ cacciaFatta: 90, missioni: [] }); await passo(2); va('finite tutte: niente segno', (await segno.count()) === 0); void dritto;
}, { domanda: '&carta=0&missioni=nuova&capitano=1' });
