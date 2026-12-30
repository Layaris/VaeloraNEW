// Tastiera e mouse → AzioneGioco. Li gestisce SOLO l'interfaccia: il mondo 3D non deve ascoltare gli stessi tasti.
import { DATI } from '@vaelora/shared';
import type { Contesto } from './contesto.ts';
import { t } from './dom.ts';
import { libroAcceso } from '@vaelora/shared';
import { TASTI_PRESTO, type AzioneTasto } from './impostazioni.ts';
import { creaPremi } from './premi.ts';

const FINESTRE: Partial<Record<AzioneTasto, string>> = { borsa: 'borsa', personaggio: 'personaggio', abilita: 'abilita', mappa: 'mappa', gruppo: 'gruppo', missioni: 'missioni', amici: 'amici', famiglio: 'famigli', compagnia: 'compagnia' };
/** secondi nomi fissi, comodi e senza conflitti */ const ANCHE: Record<string, AzioneTasto> = { ArrowUp: 'avanti', ArrowDown: 'indietro', ArrowLeft: 'sinistra', ArrowRight: 'destra', KeyI: 'borsa', ShiftRight: 'schiva', NumpadEnter: 'chat' };
const ROTELLA = 0.01;
/** camminare piano (docs/17.8): un tasto passa da corsa a passo. È la stessa levetta del telefono spinta poco: il server non sa niente di nuovo */ const LENTO = DATI.regole.combattimento.camminata / DATI.regole.combattimento.velocitaCorsa;
/** il tasto destro gira la camera; premuto e lasciato quasi fermo (pixel, millisecondi) su un giocatore apre il suo menu */ const FERMO = 8, BREVE = 500;
export function creaTastiera(cx: Contesto, fai: { interagisci(): void; chatta(): void; indietro(): boolean; veloce: { premi(i: number): void; gira(): void } }) {
  const tasti = creaPremi(cx), giu = new Set<AzioneTasto>(); let gx = 0, gy = 0, attacco = false, piano = false, camera = false, strada = 0, premuto = 0;
  const tastoDi = (c: string): AzioneTasto | undefined => (Object.keys(cx.imp.tasti) as AzioneTasto[]).find((k) => cx.imp.tasti[k] === c) ?? ANCHE[c];
  const scrive = () => { const a = document.activeElement; return a instanceof HTMLInputElement && a.type !== 'range'; };
  const nostra = (n: EventTarget | null) => n instanceof Element && cx.radice.contains(n);
  function muovi() { const x = +giu.has('destra') - +giu.has('sinistra'), y = +giu.has('avanti') - +giu.has('indietro'), l = (Math.hypot(x, y) || 1) / (piano ? LENTO : 1); if (x / l !== gx || y / l !== gy) { gx = x / l; gy = y / l; cx.azione({ a: 'muovi', x: gx, y: gy }); } }
  const lascia = () => { tasti.lascia(); giu.clear(); muovi(); if (attacco) { attacco = false; cx.azione({ a: 'attacca', premuto: false }); } camera = cx.nomiTutti = false; };
  window.addEventListener('keydown', (e) => {
    if (scrive()) return; if (e.code === 'Escape') { if (!fai.indietro()) cx.apri('impostazioni'); return; }
    const k = tastoDi(e.code); if (e.ctrlKey || e.metaKey || e.altKey) return; if (!k) { if (e.code === 'KeyL' && libroAcceso()) { if (!e.repeat) { if (cx.aperta('creature')) cx.chiudi('creature'); else cx.apri('creature'); } return; } if (TASTI_PRESTO[e.code] && !e.repeat) cx.avviso(t('presto.' + TASTI_PRESTO[e.code])); return; } e.preventDefault(); if (e.repeat) return;
    if (k === 'avanti' || k === 'indietro' || k === 'sinistra' || k === 'destra') { giu.add(k); return muovi(); }
    const f = FINESTRE[k]; if (f) return cx.aperta(f) ? cx.chiudi(f) : cx.apri(f);
    if (k === 'nomi') cx.nomiTutti = true; else if (k === 'chat') fai.chatta(); else if (k === 'interagisci') fai.interagisci(); else if (k === 'pagina') fai.veloce.gira(); else if (k.startsWith('vel')) fai.veloce.premi(+k[3]! - 1); else if (k === 'silenzio') { cx.imp.muto = !cx.imp.muto; cx.applica(); cx.avviso(t(cx.imp.muto ? 'imp.zitto' : 'imp.suona')); } else if (k === 'sella') cx.invia({ t: 'sella' }); else if (k === 'passo') { piano = !piano; cx.avviso(t(piano ? 'passo.piano' : 'passo.corsa')); muovi(); } else if (k === 'salta') cx.azione({ a: 'salta' }); else if (k === 'schiva') cx.azione({ a: 'schiva' }); else if (k === 'bersaglio') cx.azione({ a: 'bersaglio' }); else if (k === 'vita' || k === 'mana') cx.azione({ a: 'pozione', tipo: k }); else if (k.startsWith('ab')) tasti.premi(+k[2] - 1);
  });
  window.addEventListener('keyup', (e) => { const k = tastoDi(e.code); if (k?.startsWith('ab') && k.length === 3) tasti.lascia(+k[2] - 1); if (k === 'nomi') cx.nomiTutti = false; if (k && giu.delete(k)) muovi(); }); window.addEventListener('blur', lascia);
  window.addEventListener('mousedown', (e) => { if (nostra(e.target)) return; if (scrive()) (document.activeElement as HTMLElement).blur(); if (e.button === 2) { camera = true; strada = 0; premuto = performance.now(); } else if (e.button === 0 && !cx.aperta()) { attacco = true; cx.azione({ a: 'attacca', premuto: true }); } });
  window.addEventListener('mousemove', (e) => { if (camera) { strada += Math.abs(e.movementX) + Math.abs(e.movementY); cx.azione({ a: 'camera', dx: e.movementX, dy: e.movementY }); } });
  window.addEventListener('mouseup', (e) => { if (e.button === 2) { const p = camera && strada < FERMO && performance.now() - premuto < BREVE && !nostra(e.target) && cx.giocatoreSotto(e.clientX, e.clientY); camera = false; if (p) cx.menu(p, e.clientX, e.clientY); } else if (e.button === 0 && attacco) { attacco = false; cx.azione({ a: 'attacca', premuto: false }); } });
  window.addEventListener('wheel', (e) => { if (!nostra(e.target)) cx.azione({ a: 'zoom', d: e.deltaY * ROTELLA }); }, { passive: true }); window.addEventListener('contextmenu', (e) => e.preventDefault());
  return { lascia };
}
