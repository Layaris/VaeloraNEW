// Ogni motivo di rifiuto e ogni annuncio che la simulazione può mandare deve avere un testo da leggere: senza, il giocatore vede solo "non si può".
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { CATALOGO } from '@vaelora/shared';

const SIM = fileURLToPath(new URL('../', import.meta.url)), TESTI = fileURLToPath(new URL('../../../../content/testi/it.json', import.meta.url));
test('ogni motivo e ogni annuncio della simulazione ha il suo testo in italiano', () => {
  const testi = new Set<string>(), chiavi = new Map<string, string>();
  const stendi = (o: object, su = ''): void => { for (const [k, v] of Object.entries(o)) if (typeof v === 'string') testi.add(su + k); else stendi(v as object, su + k + '.'); }; stendi(JSON.parse(readFileSync(TESTI, 'utf8')));
  for (const f of readdirSync(SIM, { recursive: true, encoding: 'utf8' })) if (f.endsWith('.ts') && !f.includes('.test.') && !f.startsWith('prove'))
    for (const m of readFileSync(SIM + f, 'utf8').matchAll(/motivo: '([\w.]+)'|\bno\((?:e, )?'([\w.]+)'\)|chiave: '([\w.]+)'/g)) { const k = (m[1] ?? m[2] ?? m[3])!; if (!k.endsWith('.')) chiavi.set(k, f); }
  expect(chiavi.size).toBeGreaterThan(30);
  expect([...chiavi].filter(([k]) => !testi.has(k) && !testi.has('motivo.' + k)).map(([k, f]) => `${k} (${f})`)).toEqual([]);
});

// Due lingue: l'inglese ha gli stessi testi con gli stessi segnaposti, e ogni nome o frase dei dati che si legge a schermo ha la sua traduzione.
const leggi = (p: string) => JSON.parse(readFileSync(fileURLToPath(new URL('../../../../' + p, import.meta.url)), 'utf8'));
test('italiano e inglese hanno gli stessi testi e gli stessi segnaposti', () => {
  const piatti = (o: object, su = ''): [string, string][] => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[su + k, v] as [string, string]] : piatti(v as object, su + k + '.')));
  const it = new Map(piatti(leggi('content/testi/it.json'))), en = new Map(piatti(leggi('content/testi/en.json'))), segni = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
  expect([...it.keys()].filter((k) => !en.has(k))).toEqual([]); expect([...en.keys()].filter((k) => !it.has(k))).toEqual([]);
  expect([...it].filter(([k, v]) => segni(v) !== segni(en.get(k)!)).map(([k]) => k)).toEqual([]);
});
test('ogni nome e ogni frase dei dati ha la traduzione inglese', () => {
  const nomi: Record<string, string> = leggi('content/testi/en-nomi.json'), manca = new Set<string>(), serve = (s: unknown) => { if (typeof s === 'string' && s && !Object.hasOwn(nomi, s)) manca.add(s); };
  const classi = leggi('dati/classi.json').classi as { nome: string; dottrine: { nome: string; stile: string; abilita: { nome: string; descrizione?: string; forma?: string; bersaglio?: string; varianti?: string[] }[] }[] }[];
  for (const c of classi) for (const d of c.dottrine) { serve(d.nome); serve(d.stile); for (const a of d.abilita) { serve(a.nome); serve(a.descrizione); serve(a.forma); serve(a.bersaglio); a.varianti?.forEach(serve); } }
  for (const f of ['mostri', 'pietre-mistiche', 'mappe', 'eventi', 'gruppo']) { const visita = (o: unknown): void => { if (Array.isArray(o)) o.forEach(visita); else if (o && typeof o === 'object') { const r = o as Record<string, unknown>; if (r.id && r.nome) serve(r.nome); Object.values(r).forEach(visita); } }; visita(leggi(`dati/${f}.json`)); }
  // tutto il catalogo: i nomi degli oggetti, e gli effetti scritti a parole (quelli degli Echi li compone il gioco)
  for (const v of CATALOGO.values()) { serve(v.nome); if (v.categoria !== 'frammento') serve(v.effetto); }
  // uguali nelle due lingue: nomi propri
  expect([...manca].filter((s) => !UGUALI.has(s))).toEqual([]);
});
const UGUALI = new Set<string>(['Porto Franco']);

// Una cosa si chiama sempre nello stesso modo (chi legge "kingdom" qui e "realm" lì pensa a due cose), e nessuna frase resta nell'altra lingua.
test('in inglese ogni cosa del gioco ha un nome solo, e nessuna frase è nella lingua sbagliata', () => {
  const piatti = (o: object, su = ''): [string, string][] => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[su + k, v] as [string, string]] : piatti(v as object, su + k + '.')));
  const it = piatti(leggi('content/testi/it.json')), en = new Map(piatti(leggi('content/testi/en.json'))), senzaSegni = (s: string) => s.replace(/\{\w+\}/g, '');
  const NOMI: [RegExp, RegExp][] = [[/\bregn[oi]\b/i, /\bkingdoms?\b/i], [/\bFama\b/, /\bfame\b/i], [/\bgruppo\b/i, /\bgroup (leader|has)|your group\b|a group of \{/i], [/\bFabbro\b/, /\bsmith\b/i], [/\bmagazzino\b/i, /\bwarehouse\b/i], [/\bborgo\b/i, /\btown\b/i]];
  expect(it.flatMap(([k, v]) => NOMI.filter(([a, b]) => a.test(v) && b.test(en.get(k)!)).map(() => `${k}: ${en.get(k)}`))).toEqual([]);
  // nella pagina inglese il bottone che porta all'italiano parla italiano, e viceversa: è l'unica eccezione
  expect([...en].filter(([k, v]) => k !== 'sito.lingua_spiega' && /\b(della|delle|degli|nella|sono|questo|questa|perché|livello|più|dalla|adesso)\b/i.test(senzaSegni(v)))).toEqual([]);
  expect(it.filter(([k, v]) => k !== 'sito.lingua_spiega' && /\b(the|your|you|with|and|this|from)\b/i.test(senzaSegni(v)))).toEqual([]);
});
