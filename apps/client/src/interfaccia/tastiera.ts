// Tastiera e mouse → AzioneGioco. Li gestisce SOLO l'interfaccia: il mondo 3D non deve ascoltare gli stessi tasti.
import { DATI } from '@vaelora/shared';
import type { Contesto } from './contesto.ts';
import { t } from './dom.ts';
import { libroAcceso } from '@vaelora/shared';
import { azioneDi, codiceDi, TASTI_PRESTO, type AzioneTasto } from './impostazioni.ts';
import { creaPremi } from './premi.ts';

const FINESTRE: Partial<Record<AzioneTasto, string>> = { borsa: 'borsa', personaggio: 'personaggio', abilita: 'abilita', mappa: 'mappa', gruppo: 'gruppo', missioni: 'missioni', amici: 'amici', famiglio: 'famigli', compagnia: 'compagnia', aiuto: 'comandi' };
/** la telecamera dai tasti: pixel al secondo, come se si trascinasse il mouse; lo zoom è una parte della distanza al secondo */ const GIRA = 560, INCLINA = 260, AVVICINA = 1.5;
/** fermi, Maiusc aspetta un momento prima di schivare: può essere Maiusc e un numero, cioè la pagina della barra veloce */ const ATTESA_SCHIVA = 130;
const ROTELLA = 0.01;
/** camminare piano (docs/17.8): un tasto passa da corsa a passo. È la stessa levetta del telefono spinta poco: il server non sa niente di nuovo */ const LENTO = DATI.regole.combattimento.camminata / DATI.regole.combattimento.velocitaCorsa;
/** il tasto destro gira la camera; premuto e lasciato quasi fermo (pixel, millisecondi) su un giocatore apre il suo menu */ const FERMO = 8, BREVE = 500;
export function creaTastiera(cx: Contesto, fai: { interagisci(): void; chatta(): void; registro(): void; gesti(): void; indietro(): boolean; veloce: { premi(i: number): void; gira(): void; vai(pagina: number): boolean } }) {
  const tasti = creaPremi(cx), giu = new Set<AzioneTasto>(); let gx = 0, gy = 0, attacco = false, piano = false, camera = false, strada = 0, premuto = 0;
  const colpo = (si: boolean) => { if (attacco === si) return; attacco = si; cx.azione({ a: 'attacca', premuto: si }); };
  /* telecamera tenuta con i tasti: gira a ogni fotogramma finché uno è giù */ const vista = new Set<AzioneTasto>(); let ultimo = 0; const gira = (ora: number) => {
    const dt = Math.min(0.05, (ora - ultimo) / 1000); ultimo = ora; if (!vista.size) return; const v = (piu: AzioneTasto, meno: AzioneTasto) => +vista.has(piu) - +vista.has(meno), dx = v('camDx', 'camSx') * GIRA * dt, dy = v('camSu', 'camGiu') * INCLINA * dt, d = v('lontano', 'vicino') * AVVICINA * dt;
    if (dx || dy) cx.azione({ a: 'camera', dx, dy }); if (d) cx.azione({ a: 'zoom', d }); requestAnimationFrame(gira); };
  let schivaTra = 0, sempre = false; const schiva = () => { clearTimeout(schivaTra); schivaTra = 0; cx.azione({ a: 'schiva' }); };
  const scrive = () => { const a = document.activeElement; return a instanceof HTMLInputElement && a.type !== 'range'; };
  const nostra = (n: EventTarget | null) => n instanceof Element && cx.radice.contains(n);
  function muovi() { const x = +giu.has('destra') - +giu.has('sinistra'), y = +(giu.has('avanti') || sempre) - +giu.has('indietro'), l = (Math.hypot(x, y) || 1) / (piano ? LENTO : 1); if (x / l !== gx || y / l !== gy) { gx = x / l; gy = y / l; cx.azione({ a: 'muovi', x: gx, y: gy }); } }
  const lascia = () => { tasti.lascia(); giu.clear(); vista.clear(); sempre = false; clearTimeout(schivaTra); muovi(); colpo(false); camera = cx.nomiTutti = false; };
  window.addEventListener('keydown', (e) => {
    if (scrive()) return; if (e.code === 'Escape') { if (!fai.indietro()) cx.apri('impostazioni'); return; }
    const pagina = e.shiftKey && !e.ctrlKey && !e.altKey && /^Digit[1-9]$/.exec(e.code); if (pagina && fai.veloce.vai(+e.code[5]! - 1)) { clearTimeout(schivaTra); schivaTra = 0; e.preventDefault(); return; }
    const k = azioneDi(cx.imp.tasti, e), libro = k === 'creature' && !libroAcceso(); if (!k || libro) { if (codiceDi(e) === e.code && TASTI_PRESTO[e.code] && !e.repeat) cx.avviso(t('presto.' + TASTI_PRESTO[e.code])); return; } e.preventDefault(); if (e.repeat) return;
    if (k === 'avanti' || k === 'indietro' || k === 'sinistra' || k === 'destra') { giu.add(k); if (k === 'avanti' || k === 'indietro') sempre = false; return muovi(); }
    if (k === 'attacca') { giu.add(k); return colpo(true); } if (k === 'corre') { sempre = !sempre; return muovi(); }
    if (k === 'camSx' || k === 'camDx' || k === 'camSu' || k === 'camGiu' || k === 'vicino' || k === 'lontano') { const primo = !vista.size; vista.add(k); if (primo) { ultimo = performance.now(); requestAnimationFrame(gira); } return; }
    if (k === 'schiva') { if (gx || gy) schiva(); else schivaTra = window.setTimeout(schiva, ATTESA_SCHIVA); return; } if (k === 'registro') return fai.registro(); if (k === 'gesti') return fai.gesti(); if (k === 'creature') return cx.aperta('creature') ? cx.chiudi('creature') : cx.apri('creature');
    const f = FINESTRE[k]; if (f) return cx.aperta(f) ? cx.chiudi(f) : cx.apri(f);
    if (k === 'nomi') cx.nomiTutti = true; else if (k === 'chat') fai.chatta(); else if (k === 'interagisci') fai.interagisci(); else if (k === 'pagina') fai.veloce.gira(); else if (k.startsWith('vel')) fai.veloce.premi(+k[3]! - 1); else if (k === 'silenzio') { cx.imp.muto = !cx.imp.muto; cx.applica(); cx.avviso(t(cx.imp.muto ? 'imp.zitto' : 'imp.suona')); } else if (k === 'sella') cx.invia({ t: 'sella' }); else if (k === 'passo') { piano = !piano; cx.avviso(t(piano ? 'passo.piano' : 'passo.corsa')); muovi(); } else if (k === 'salta') cx.azione({ a: 'salta' }); else if (k === 'bersaglio') cx.azione({ a: 'bersaglio' }); else if (k === 'vita' || k === 'mana') cx.azione({ a: 'pozione', tipo: k }); else if (k.startsWith('ab')) tasti.premi(+k[2] - 1);
  });
  window.addEventListener('keyup', (e) => { const k = azioneDi(cx.imp.tasti, { code: e.code, ctrlKey: false, metaKey: false, altKey: false }); if (!k) return; if (k.startsWith('ab') && k.length === 3) tasti.lascia(+k[2]! - 1); if (k === 'nomi') { cx.nomiTutti = false; e.preventDefault(); /* Alt da solo porta il fuoco sul menu del browser */ } vista.delete(k); if (giu.delete(k)) { if (k === 'attacca') colpo(false); else muovi(); } }); window.addEventListener('blur', lascia);
  window.addEventListener('mousedown', (e) => { if (nostra(e.target)) return; if (scrive()) (document.activeElement as HTMLElement).blur(); if (e.button === 2) { camera = true; strada = 0; premuto = performance.now(); } else if (e.button === 0 && !cx.aperta()) colpo(true); });
  window.addEventListener('mousemove', (e) => { if (camera) { strada += Math.abs(e.movementX) + Math.abs(e.movementY); cx.azione({ a: 'camera', dx: e.movementX, dy: e.movementY }); } });
  window.addEventListener('mouseup', (e) => { if (e.button === 2) { const p = camera && strada < FERMO && performance.now() - premuto < BREVE && !nostra(e.target) && cx.giocatoreSotto(e.clientX, e.clientY); camera = false; if (p) cx.menu(p, e.clientX, e.clientY); } else if (e.button === 0 && !giu.has('attacca')) colpo(false); });
  window.addEventListener('wheel', (e) => { if (!nostra(e.target)) cx.azione({ a: 'zoom', d: e.deltaY * ROTELLA }); }, { passive: true }); window.addEventListener('contextmenu', (e) => e.preventDefault());
  return { lascia };
}
