// SOTTOTITOLI DEI SUONI (docs/23.10): chi non sente legge quello che conta, con la direzione a parole e una freccia sul bordo dello schermo. Spenti di norma.
// Nascono dagli stessi eventi da cui nascono i suoni, così dicono sempre la stessa cosa. Al massimo tre insieme, e lo stesso suono non si ripete di continuo.
import type { Evento, IdEntita } from '@vaelora/protocol';
import type { VistaMondo } from '../contratti.ts';
import type { Contesto } from './contesto.ts';
import { classe, el, t } from './dom.ts';
import { direzione } from './hud.ts';

/** secondi in cui resta scritto */ const RESTA = 3.6;
/** secondi prima di ripetere lo stesso suono */ const RIPETI: Record<string, number> = { colpito: 4, attacco: 5, bestia: 14 };
const QUANTI = 3, /** metri: più vicino di così una freccia non serve */ ADDOSSO = 1.2, /** metri oltre i quali un attacco di area non riguarda */ LONTANO = 22;
/** angolo sullo schermo di un punto del mondo: 0 = davanti (in alto), positivo verso destra. `camera` è la direzione in cui guarda la camera */
export function angoloSchermo(dx: number, dz: number, camera: number) { const s = Math.sin(camera), c = Math.cos(camera), avanti = dx * s + dz * c, destra = dz * s - dx * c; return Math.atan2(destra, avanti); }
/** dove sta la freccia, tra 0 e 1 di larghezza e altezza: sul bordo, nella direzione giusta */
export function sulBordo(angolo: number, margine = 0.06): [number, number] { const x = Math.sin(angolo), y = -Math.cos(angolo), k = (0.5 - margine) / Math.max(Math.abs(x), Math.abs(y)); return [0.5 + x * k, 0.5 + y * k]; }

interface Voce { n: HTMLElement; freccia: HTMLElement | null; dove: [number, number] | null; fine: number; che: string }
export function creaSottotitoli(cx: Contesto) {
  const riquadro = el('div', 'sottotitoli'), bordo = el('div', 'frecce-suoni'); riquadro.setAttribute('role', 'log'); riquadro.setAttribute('aria-live', 'polite'); cx.radice.append(bordo, riquadro);
  let voci: Voce[] = [], io = { x: 0, z: 0, dirCamera: 0 }; const ultimo = new Map<string, number>(), adesso = () => cx.arch.ora;
  const togli = (v: Voce) => { v.n.remove(); v.freccia?.remove(); };
  function dici(che: string, dove?: { x: number; z: number } | null, valori?: Record<string, string>, forte = false) {
    if (!cx.imp.sottotitoli) return; const da = ultimo.get(che) ?? -99; if (adesso() - da < (RIPETI[che] ?? 1.5)) return; ultimo.set(che, adesso());
    const dx = dove ? dove.x - io.x : 0, dz = dove ? dove.z - io.z : 0, lontano = dove && Math.hypot(dx, dz) > ADDOSSO, n = el('p', forte ? 'forte' : '', t('suono.' + che, valori) + (lontano ? ', ' + direzione(dx, dz) : ''));
    const freccia = lontano ? el('i', forte ? 'forte' : '') : null; if (freccia) bordo.append(freccia); riquadro.append(n); voci.push({ n, freccia, dove: lontano ? [dove.x, dove.z] : null, fine: adesso() + RESTA, che });
    while (voci.length > QUANTI) togli(voci.shift()!); gira();
  }
  function gira() { for (const v of voci) if (v.freccia && v.dove) { const a = angoloSchermo(v.dove[0] - io.x, v.dove[1] - io.z, io.dirCamera), [x, y] = sulBordo(a); v.freccia.style.left = x * 100 + '%'; v.freccia.style.top = y * 100 + '%'; v.freccia.style.rotate = a + 'rad'; } }
  const posto = (id?: IdEntita) => (id === undefined ? null : cx.arch.enti.get(id) ?? null);
  return {
    evento(e: Evento) {
      if (!cx.imp.sottotitoli) return; const mio = cx.arch.io;
      if (e.t === 'pietra') { if (e.fase === 'annuncio') dici('pietra_arriva', e, undefined, true); else if (e.fase === 'impatto') dici('pietra_cade', e, undefined, true); else if (e.fase === 'ondata') dici('pietra_ondata', e); else if (e.fase === 'rotta') dici('pietra_rotta', e); }
      else if (e.t === 'pericolo') { if (Math.hypot(e.x - io.x, e.z - io.z) < LONTANO && e.chi !== mio) dici('attacco', posto(e.chi) ?? e, undefined, true); }
      else if (e.t === 'colpo') { if (e.a === mio && e.da !== mio && e.tipo !== 'cura' && e.tipo !== 'mancato' && e.tipo !== 'dot') { const p = posto(e.da); /* solo quello che non si vede: chi colpisce da dietro o di lato */ if (p && Math.abs(angoloSchermo(p.x - io.x, p.z - io.z, io.dirCamera)) > 1.1) dici('colpito', p, undefined, true); } }
      else if (e.t === 'chat') { if (e.canale === 'privato' && e.da !== cx.arch.stato?.nome) dici('sussurro', null, { nome: e.da }); }
      else if (e.t === 'gruppo') { if (e.invito) dici('invito', null, { nome: e.invito.nome }); else if (e.richiamo) dici('richiamo', null, { nome: e.richiamo.nome }); }
      else if (e.t === 'dado') dici('dado'); else if (e.t === 'livello') { if (e.chi === mio) dici('livello'); } else if (e.t === 'caduto') { const p = e.chi === mio ? null : posto(e.chi); if (p && p.e.tipo === 'giocatore' && cx.arch.gruppo?.membri.some((m) => m.id === e.chi)) dici('compagno_cade', p, { nome: p.e.nome }, true); }
      else if (e.t === 'duello') { if (e.invito) dici('sfida', null, { nome: e.invito.nome }); } else if (e.t === 'mestiere') { if (e.chi === mio && e.fa === 'pesca' && e.pesca?.fase === 'abbocca') dici('abbocca', null, undefined, true); }
    },
    ogni(v: VistaMondo) { io = v.io; if (!voci.length) return; const ora = adesso(); if (voci.some((q) => q.fine <= ora) || !cx.imp.sottotitoli) voci = voci.filter((q) => { const resta = q.fine > ora && cx.imp.sottotitoli; if (!resta) togli(q); return resta; }); gira(); for (const q of voci) classe(q.n, 'via', q.fine - ora < 0.4); },
  };
}
