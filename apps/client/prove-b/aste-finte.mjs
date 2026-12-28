// Il finto server delle aste, che gira dentro la pagina di prova: lo usano aste.prova.mjs e telefono.prova.mjs.
/** il finto server: risponde come quello vero, senza regole (quelle si provano in apps/server/src/piazza.test.ts) */
export const FINTO = () => {
  const og = (id, x = {}) => ({ uid: 'q-' + id + (x.k ?? ''), id, quanti: 1, piu: 0, rarita: 'comune', livello: +(id.match(/\d+$/)?.[0] ?? 1), ...x }), inc = (...l) => l.map(([tipo, valore]) => ({ tipo, valore }));
  const asta = (n, oggetto, di, offerta, minima, offerte, resta, x = {}) => ({ n, oggetto, di, offerta, minima, offerte, resta, ...x });
  const aste = [
    asta(1, og('spada_32', { piu: 7, rarita: 'raro', incisioni: inc(['attacco %', 9], ['critico %', 7], ['danno abilità %', 6]) }), 'Nerio il Lungo', 14_200, 14_910, 6, 168, { medio: 15_800, io: 'superato', subito: 17_500 }),
    asta(2, og('armatura_32_guerriero', { piu: 4, rarita: 'raro' }), 'Vera', 0, 4000, 0, 4210, { medio: 5200, subito: 6500 }),
    asta(3, og('arco_32', { piu: 9, rarita: 'leggendario', incisioni: inc(['attacco %', 12], ['critico %', 9]) }), 'Orla', 1_250_000, 1_312_500, 23, 11_460, { medio: 1_400_000, subito: 2_000_000 }),
    asta(4, og('scheggia_mistica', { quanti: 30 }), 'Tasso', 900, 945, 2, 30_000, { io: 'primo', medio: 34 }),
    asta(5, og('spada_10', { rarita: 'fine' }), window.UI.stato.nome, 1200, 1260, 3, 52_000, { io: 'mia', subito: 3000 }),
    asta(6, og('campana_32', { piu: 2, rarita: 'fine', incisioni: inc(['attacco %', 4]) }), 'Mirelle', 0, 2500, 0, 80_000, {}),
    ...[0, 1, 2, 3, 4, 5].map((i) => asta(10 + i, og(['pugnali_32', 'ventaglio_32', 'spadone_32'][i % 3], { k: i, piu: i, rarita: i % 2 ? 'raro' : 'fine' }), ['Orla', 'Tasso', 'Vera'][i % 3], i % 2 ? 3000 + i * 410 : 0, 3200 + i * 420, i % 2 ? i : 0, 81_000 + i * 700, { medio: 4100 + i * 100 })),
  ].filter((a) => window.UI.esisteOggetto?.(a.oggetto.id) ?? window.TUTTI_GLI_OGGETTI.some((v) => v.id === a.oggetto.id));
  const ordine = (n, cosa, di, prezzo, restano, tutti, resta, x = {}) => ({ n, cosa, di, prezzo, restano, tutti, resta, ...x }), ordini = [ordine(1, 'scheggia_mistica', 'Vera', 58, 38, 50, 190_000, { medio: 54 }), ordine(2, 'zanna_di_lupo', 'Nerio il Lungo', 12, 200, 200, 240_000, { medio: 9.5 }), ordine(3, 'cuore_di_pietra', 'Orla', 900, 4, 10, 86_000, { da: 30, medio: 850 }), ordine(4, 'scheggia_mistica', window.UI.stato.nome, 50, 21, 60, 100_000, { mio: true, medio: 54 }), ordine(5, 'pergamena_del_rinnovo', 'Tasso', 140, 12, 12, 201_000, {})].filter((o) => window.TUTTI_GLI_OGGETTI.some((v) => v.id === o.cosa));
  const F = (window.F = { aste, ordini, cassa: { aurei: 13_250, cose: [og('scheggia_mistica', { quanti: 39 }), og('stivali_32_guerriero', { piu: 5, rarita: 'raro' })].filter((o) => window.TUTTI_GLI_OGGETTI.some((v) => v.id === o.id)) }, chieste: [], esiti: {},
    novita: [['superato', 'spada_32', 7, 1, 13_250, 240, true], ['ordine', 'scheggia_mistica', 0, 39, 1950, 4000, true], ['vinta', 'arco_10', 2, 1, 2100, 30_000], ['venduta', 'pergamena_del_rinnovo', 0, 4, 1330, 90_000], ['invenduta', 'spada_10', 0, 1, 0, 170_000], ['ordine_scaduto', 'zanna_di_lupo', 0, 80, 960, 250_000]].filter((x) => window.TUTTI_GLI_OGGETTI.some((v) => v.id === x[1])).map(([che, id, piu, quanti, aurei, fa, nuova]) => ({ che, id, piu, quanti, aurei, fa, ...(nuova && { nuova }) })) });
  const di = (c) => { if (F.esiti[c.azione]) return F.esiti[c.azione]; const { cassa } = F; switch (c.azione) {
    case 'aste': return { ok: true, dati: { righe: F.aste, pagina: c.pagina, altre: !c.pagina, cassa } }; case 'ordini': return { ok: true, dati: { righe: F.ordini, pagina: c.pagina, altre: false, cassa } };
    case 'mie': return { ok: true, dati: { aste: F.aste.filter((a) => a.io === 'mia'), offerte: F.aste.filter((a) => a.io && a.io !== 'mia'), ordini: F.ordini.filter((o) => o.mio), cassa, novita: F.novita } };
    case 'valore': return { ok: true, dati: { medio: 54, venduti: 812, banco: 61, ordine: 58 } }; case 'ritira': F.cassa = { aurei: 0, cose: [] }; return { ok: true, dati: { aurei: 13_250, cose: 2, restano: 0 } };
    case 'offri': return { ok: true, dati: { aurei: c.prezzo } }; case 'vendi': return { ok: true, dati: { id: 'scheggia_mistica', piu: 0, quanti: c.quanti, aurei: Math.floor(c.quanti * 58 * 0.95) } }; case 'annulla': return { ok: true, dati: { aurei: 1050 } }; default: return { ok: true, dati: { n: 99 } }; } };
  const metti = window.DETTI.push.bind(window.DETTI); window.DETTI.push = (c) => { if (c.t === 'aste') { F.chieste.push(c); setTimeout(() => window.UI.evento({ t: 'esito', op: c.op, ...di(c) }), 0); } else if (c.t === 'mercato') setTimeout(() => window.UI.evento({ t: 'esito', op: c.op, ok: true, dati: { righe: [], pagina: 0, altre: false } }), 0); return metti(c); };
};
