// Mette nel cassetto del browser un personaggio già cresciuto (i salvataggi scritti da prima-ora-veloce.mjs con SALVE=<cartella>), poi apre la pagina di prova: entra lui, non uno nuovo.
import { readFileSync } from 'node:fs';
import { VIE } from '../../packages/sim/src/combattimento/duellanti.ts'; import { chiavePersonaggio } from '../../packages/sim/src/codifica/salvare.ts';

export async function entraCon(p, porta, file, extra = '', /** dove metterlo, se non dov'era */ posto = null) {
  const s = JSON.parse(readFileSync(file, 'utf8')), nome = s.stato.nome, classe = s.stato.classe; delete s.quando; if (posto) { s.x = posto.x; s.z = posto.z; }
  await p.goto(`http://localhost:${porta}/prove-b/vuota.html`);
  await p.evaluate(([k, s]) => new Promise((si, no) => { const r = indexedDB.open('vaelora', 1); r.onupgradeneeded = () => r.result.createObjectStore('personaggi'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('personaggi', 'readwrite'); t.objectStore('personaggi').put(s, k); t.oncomplete = () => { r.result.close(); si(); }; t.onerror = () => no(t.error); }; }), [chiavePersonaggio({ nome, classe }), s]);
  await p.goto(`http://localhost:${porta}/prove-b/insieme.html?classe=${classe}&nome=${nome}${extra}`); await p.waitForFunction(() => window.GUARDA?.().stato && GUARDA().x !== undefined, null, { timeout: 240000 });
  return { nome, classe, livello: s.stato.livello };
}
export const classeDi = (via) => VIE.find((v) => v.via === via).classe;
