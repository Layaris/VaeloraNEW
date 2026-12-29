// La guida non può restare indietro: si fa da sola dai dati a ogni costruzione. Qui si controlla che regga: collegamenti, traduzioni, numeri presi dai dati e mai scritti nei testi.
import { existsSync, readFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { describe, expect, it } from 'vitest';
import { CAPITOLI, VIE } from '../sito/casa.mjs'; import { CREATURE, crediti, OGGI, pagine } from './pagine.mjs';
const RADICE = fileURLToPath(new URL('../../', import.meta.url)), leggi = (f) => JSON.parse(readFileSync(RADICE + f, 'utf8')), manca = new Set(), im = leggi('apps/client/src/sito/immagini.json'), tutte = pagine(im, { manca: (s) => manca.add(s) }), html = [...tutte].filter(([v]) => v.endsWith('/')), testo = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const foglie = (o, k = '') => (typeof o === 'string' ? [[k, o]] : Object.entries(o).flatMap(([a, b]) => foglie(b, k ? `${k}.${a}` : a)));
describe('la guida', () => {
  it('ha tutti i capitoli in tutte e due le lingue', () => { for (const l of ['it', 'en']) for (const k of Object.keys(CAPITOLI)) expect(tutte.has(VIE[l][k]), VIE[l][k]).toBe(true); });
  it('non ha collegamenti che portano nel vuoto', () => {
    const rotti = []; for (const [via, h] of html) for (const [, a] of h.matchAll(/(?:href|src|data-indice)="([^"]+)"/g)) { if (/^(https?:|mailto:)/.test(a)) continue; const [dove, punto] = a.split('#'), d = (dove || via).split('?')[0]; if (['/', '/en'].includes(d)) continue; const p = tutte.get(d); if (p === undefined ? !existsSync(RADICE + 'apps/client/public' + d) : punto && !p.includes(` id="${punto}"`)) rotti.push(`${via} -> ${a}`); }
    expect([...new Set(rotti)]).toEqual([]);
  });
  it('ha ogni punto una volta sola in ogni pagina', () => { for (const [via, h] of html) { const id = [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); expect(id.filter((x, i) => id.indexOf(x) !== i), via).toEqual([]); } });
  it('non lascia segnaposto o numeri rotti', () => { for (const [via, h] of html) expect(testo(h.replace(/data-(n|testi)="[^"]*"/g, '')), via).not.toMatch(/\{\w+\}|undefined|NaN|\[\[|\[object/); });
  it('in inglese non resta niente in italiano', () => expect([...manca]).toEqual([]));
  it('nei testi non c\'è nessun numero: arrivano tutti dai dati', () => { for (const l of ['it', 'en']) expect(foglie(leggi(`content/testi/${l}.json`).guida).filter(([k, s]) => !k.startsWith('ui.') && !['p.volte', 'bestiario.uno_ogni', 'fabbro.testo', 'fabbro.frase'].includes(k) && /\d/.test(s.replace(/\{\w+\}/g, '').replace(/Pietra d'Oro/g, ''))).map(([k]) => k)).toEqual([]); });
  it('mostra i numeri di oggi', () => {
    const F = leggi('dati/potenziamento.json'), fabbro = testo(tutte.get(VIE.it.fabbro)); for (const p of F.passi) { expect(fabbro).toContain(new Intl.NumberFormat('it-IT', { useGrouping: 'always' }).format(p.aurei)); if (p.riuscita < 1) expect(fabbro).toContain(`${Math.round(p.riuscita * 100)} su 100`); }
    const b = tutte.get(VIE.it.bestiario); for (const m of CREATURE) expect(b).toContain(`id="${m.id}"`); expect(CREATURE.every((m) => m.livello <= OGGI)).toBe(true);
  });
  it('non presenta come aperto quello che non lo è', () => { const p = tutte.get(VIE.it.pietre), dopo = p.slice(p.indexOf('id="altre-terre"')); for (const q of leggi('dati/pietre-mistiche.json').pietre) if (q.livello > OGGI) { expect(p).not.toContain(` id="${q.id}"`); expect(dopo).toContain(q.nome.replace(/&/g, '&amp;')); } expect(testo(tutte.get(VIE.it.stato))).toMatch(/Umbrar/); });
  it('i crediti hanno tutti autore, licenza e nessun percorso dei nostri file', () => { const c = crediti(); expect(c.length).toBeGreaterThan(50); for (const x of c) { expect(x.autore, x.cosa).toBeTruthy(); expect(x.licenza, x.cosa).toBeTruthy(); expect(x.cosa).not.toMatch(/apps\/|\.glb|`/); } });
  it('ogni immagine c\'è davvero e nessun pezzo resta senza', () => { for (const [via, t] of html) { expect(t, via).not.toMatch(/ vuota"|class="manca/); for (const [, f] of t.matchAll(/ src="(\/[^"]+)"/g)) expect(existsSync(fileURLToPath(new URL('../../apps/client/public' + f, import.meta.url))) || f.startsWith('/guida/_/'), via + ' ' + f).toBe(true); } });
  it('ogni arma ha il suo attacco', () => { const o = tutte.get(VIE.it.oggetti); for (const id of ['spada_1', 'spadone_26', 'arco_10']) expect(o.slice(o.indexOf(` id="${id}"`)).slice(0, 700)).toMatch(/data-n="Attacco">\d/); });
  it('le pagine restano leggere', () => { for (const [via, t] of tutte) expect(t.length / 1024, via).toBeLessThan(90); });
});
