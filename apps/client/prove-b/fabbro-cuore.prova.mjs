// Il Fabbro e il Cuore di Pietra: per l'ultimo grado di un pezzo delle Braci (26) si legge "dal livello 25" quando manca, e con un Cuore di 25 si può battere. node apps/client/prove-b/fabbro-cuore.prova.mjs <cartella foto>
import { banco } from './banco.mjs';
await banco('cuore', 6731, async ({ p, va, en, stato, apri, scatta, passo, stretto }) => {
  const o = (id, quanti, livello, piu = 0) => ({ uid: id + livello, id, quanti, piu, rarita: 'comune', livello }), con = (cuore) => { const b = Array(180).fill(null); b[0] = o('spada_26', 1, 26, 8); [['fibbia_di_ferro_nero', 20, 1], ['zanna_di_lupo', 200, 1], ['scheggia_mistica', 50, 1]].forEach(([id, n, l], i) => (b[4 + i] = o(id, n, l))); if (cuore) b[9] = o('cuore_di_pietra', 1, cuore); return b; };
  const f = p.locator('.f-fabbro'), riga = () => f.locator('.costo', { hasText: en ? 'Heart of Stone' : 'Cuore di Pietra' }), manca = async () => /manca/.test(await riga().getAttribute('class'));
  for (const [cuore, si] of [[0, false], [20, false], [25, true]]) {
    await stato({ livello: 26, aurei: 5e6, borsa: con(cuore), indossato: {} }); if (!(await f.count())) await apri('fabbro'); await passo(3); if (!(await riga().count())) { await f.locator('.scelte .pezzo').first().click(); await passo(3); } const t = await riga().innerText();
    va(`Cuore ${cuore || 'assente'}: ${si ? 'basta' : 'manca'}`, (await manca()) === !si, t); va(`Cuore ${cuore || 'assente'}: il livello si legge solo quando manca, ed è il 25`, si ? !/25/.test(t) : (en ? /level 25/i : /dal livello 25/i).test(t) && !/26/.test(t), t);
    va('niente esce di lato', await stretto('.f-fabbro')); await scatta('cuore-' + cuore);
  }
});
