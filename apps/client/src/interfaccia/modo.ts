// Modalità di combattimento e Fama (docs/11.1, 11.6): la medaglia sul ritratto, il riquadro per scegliere, i titoli e i loro colori.
import type { ModoCombattimento, Regno, StatoGiocatore } from '@vaelora/protocol';
import { DATI, gradoFama, unRegnoSolo } from '@vaelora/shared';
import type { Ente } from './archivio.ts';
import type { Contesto } from './contesto.ts';
import { classe, copia, el, num, t } from './dom.ts';
import { simbolo } from './icone-oggetti.ts';
import { avversario } from '../guerra/squadra.ts';

/** la Vendetta per il server è 'regno' più un segno: qui è una scelta come le altre */ export type Modo = ModoCombattimento | 'vendetta';
export const MODI: Modo[] = ['pace', 'regno', ...(DATI.regole.pvp.vendetta.approvato ? ['vendetta' as const] : []), 'libera'];
const TINTE: Record<Modo, [string, string, string]> = { vendetta: ['#f0dcff', '#a868dc', '#2c0d48'], pace: ['#e6ffd0', '#7cc85a', '#1f4a18'], regno: ['#fff2c0', '#e0ac3c', '#5a3208'], libera: ['#ffd8c8', '#e8503a', '#4a0a06'] };
/** dal peggiore al migliore: rosso, arancio, bianco, verde, oro. La parola c'è sempre: il colore da solo non basta */
const COLORI = ['#ff7566', '#ff8a5e', '#ffa86c', '#f4c48a', '#d8d2c4', '#d3eaa8', '#a4dd7c', '#6fd890', '#ffd45a'];
export const coloreFama = (grado = 0) => COLORI[Math.max(-4, Math.min(4, grado)) + 4];
export const titoloFama = (regno: Regno | undefined, grado = 0) => t(`fama.${regno ?? 'solenne'}.${grado < 0 ? 'm' + -grado : grado}`);
export const segnoModo = (m: Modo, lato = 64) => { const [chiaro, medio, scuro] = TINTE[m]; return copia(simbolo('modo_' + m, lato, { chiaro, medio, scuro })); };

/** perché la libera non si può scegliere adesso; null = si può (decide comunque il server) */
function chiusa(cx: Contesto, s: StatoGiocatore, m: Modo): string | null {
  const L = DATI.regole.pvp.libera; if (m !== 'libera') return null;
  return s.livello < L.livelloMinimo ? t('modo.dal_livello', { n: L.livelloMinimo }) : L.soloNeutrali && !cx.neutrale() ? t('modo.solo_neutrali') : null;
}
/** la modalità che vale davvero qui: la Libera, dove è chiusa, si comporta come Regno e torna da sola nelle terre di nessuno. Finché c'è un regno solo, Regno e Pace sono la stessa cosa e si dice Pace */
export const modoVero = (cx: Contesto, s: StatoGiocatore): Modo => { if (s.vendetta && (s.modo ?? 'regno') === 'regno' && DATI.regole.pvp.vendetta.approvato) return 'vendetta'; const m = s.modo ?? 'regno', v = m === 'libera' && chiusa(cx, s, m) ? 'regno' : m; return v === 'regno' && unRegnoSolo() ? 'pace' : v; };
/** un giocatore dell'altro regno */
export const altroRegno = (cx: Contesto, e: Ente['e']) => avversario(e) ?? (!!e.ostile || (!!e.regno && e.regno !== cx.arch.stato?.regno));
/** ha acceso la Libera e qui vale davvero (stessa regola del server, `fama.ts`) */
export const liberaDavvero = (cx: Contesto, e: Ente['e']) => { const L = DATI.regole.pvp.libera; return !!e.libera && e.livello >= L.livelloMinimo && (!L.soloNeutrali || cx.neutrale()); };
/** adesso posso colpirlo io, o lui può colpire me: solo così nome e barra sono rossi (docs/17.8). Conta la modalità che vale davvero in quel punto, non quella scelta. Decide comunque il server */
export function siPuoColpire(cx: Contesto, e: Ente['e']): boolean {
  const suo = avversario(e); if (suo !== null) return suo; // Le Tre Torri: conta solo la squadra
  const s = cx.arch.stato, minimo = DATI.regole.pvp.livelloMinimo, n = cx.arch.enti.get(e.id), mio = cx.arch.enti.get(cx.arch.io); if (e.ostile) return true;
  const riparo = (q: Ente | undefined) => !!q && (cx.sicuro(q.x, q.z) || cx.prato(q.x, q.z)); if (riparo(n) || riparo(mio) || !s || Math.min(e.livello, s.livello) < minimo) return false; if (e.compagnia && e.compagnia.id === cx.arch.compagnia?.mia?.id) return false; // docs/11: la propria Compagnia non si colpisce mai
  // dei nemici dell'altro regno non sappiamo la modalità: possono colpirmi anche se io sono in Pace, quindi sono rossi sempre
  // chi ha un titolo cattivo lo colpiscono tutti: vale per lui e per me. Tra compagni di regno serve la Libera di uno dei due, e lui non deve avere troppi livelli meno di chi colpisce
  const V = cx.arch.vendette, ora = cx.arch.ora; if (V && ((V.mie.get(e.nome) ?? -1) > ora || (V.sue.get(e.nome) ?? -1) > ora)) return true; // un conto aperto, mio o suo
  const D = DATI.regole.pvp.libera.divario; return altroRegno(cx, e) || (e.fama ?? 0) < 0 || gradoFama(s.fama ?? 0) < 0 || (modoVero(cx, s) === 'libera' && s.livello - e.livello < D) || (liberaDavvero(cx, e) && e.livello - s.livello < D);
}
/** qui, fuori da zone sicure e prati, un altro giocatore può attaccarmi senza che io abbia fatto niente? (stessa regola del server) */
export const attaccabile = (cx: Contesto, s: StatoGiocatore) => { const P = DATI.regole.pvp, L = P.libera; return s.livello >= P.livelloMinimo && (!unRegnoSolo() || gradoFama(s.fama ?? 0) < 0 || (s.livello >= L.livelloMinimo && (!L.soloNeutrali || cx.neutrale()))); };
const spiega = (m: Modo) => t(`modo.${m}_spiega${m === 'vendetta' && !unRegnoSolo() ? '_regni' : ''}`, { n: m === 'vendetta' ? DATI.regole.pvp.vendetta.minuti : DATI.regole.pvp.libera.divario });
/** che cosa costa la Libera */ const costo = () => t('modo.libera_costo', { n: num(-DATI.regole.fama.uccidereCompagno) });
/** le scelte, uguali nella medaglia e nella finestra del Personaggio */
export function scelteModo(cx: Contesto, fatto?: () => void, /** affiancate, con la spiegazione di quella scelta sotto */ strette = false): HTMLElement {
  const s = cx.arch.stato!, adesso = modoVero(cx, s), n = el('div', 'modi' + (strette ? ' strette' : '')); n.style.setProperty('--quanti', String(MODI.length - (unRegnoSolo() ? 1 : 0)));
  for (const m of MODI) { if (m === 'regno' && unRegnoSolo()) continue;
    const no = chiusa(cx, s, m), b = el('button', `modo-r ${m}` + (m === adesso ? ' si' : ''), segnoModo(m, 48), el('span', '', el('b', '', t('modo.' + m)), strette ? null : el('small', '', no ?? spiega(m)), strette || no || m !== 'libera' ? null : el('small', 'costo', costo())), no ? copia(simbolo('lucchetto', 40, { chiaro: '#e8d8b0', medio: '#a08a5c', scuro: '#3a2f1c' })) : null);
    b.disabled = !!no; b.setAttribute('aria-pressed', String(m === adesso)); b.addEventListener('click', () => { if (m !== adesso) cx.invia({ t: 'modo', modo: m }); fatto?.(); }); n.append(b);
  }
  if (strette) { n.append(el('p', '', spiega(adesso)), el('p', 'costo', `${t('modo.libera')}: ${costo().replace(/^./, (c) => c.toLowerCase())}`)); const no = chiusa(cx, s, 'libera'); if (no) n.append(el('p', '', `${t('modo.libera')}: ${no}`)); }
  return n;
}
/** titolo, punti e quanto manca al prossimo */
export function schedaFama(s: StatoGiocatore, /** quanto si rischia */ altro: HTMLElement | null = null): HTMLElement {
  const f = s.fama ?? 0, g = gradoFama(f), S = DATI.regole.fama.soglie, manca = g < 0 ? -f - S[-g - 1] + 1 : g < S.length ? S[g] - f : 0, titolo = el('b', '', titoloFama(s.regno, g)); titolo.style.color = coloreFama(g);
  return el('div', 'fama', titolo, el('span', '', t('fama.punti', { n: num(f) })), manca > 0 ? el('small', '', t('fama.prossimo', { nome: titoloFama(s.regno, g + 1), n: num(manca) })) : null, altro);
}

export function creaMedaglia(cx: Contesto) {
  const n = el('button', 'modo'), menu = el('div', 'menu-modo targa'); let modo: Modo | null = null;
  const chiudi = () => { classe(menu, 'si', false); classe(cx.radice, 'sceglie-modo', false); removeEventListener('pointerdown', fuori, true); }, fuori = (e: Event) => { if (!menu.contains(e.target as Node) && !n.contains(e.target as Node)) chiudi(); };
  n.addEventListener('click', () => { if (menu.classList.contains('si')) return chiudi(); if (!cx.arch.stato) return; menu.replaceChildren(el('h4', '', t('modo.titolo')), cx.radice.querySelector('.al-sicuro,.in-prato') ? el('p', 'al-riparo', copia(simbolo('sicura', 40, { chiaro: '#d8ffc0', medio: '#6fc850', scuro: '#1c4a18' })), t(cx.radice.querySelector('.in-prato') ? 'modo.nel_prato' : 'modo.al_riparo')) : '', scelteModo(cx, chiudi)); classe(menu, 'si', true); classe(cx.radice, 'sceglie-modo', true); addEventListener('pointerdown', fuori, true); });
  return { n, menu, aggiorna(s: StatoGiocatore) { const m = modoVero(cx, s); if (m === modo) return; modo = m; n.replaceChildren(segnoModo(m, 72)); n.title = t('modo.adesso', { nome: t('modo.' + m) }); n.setAttribute('aria-label', n.title); n.dataset.m = m; } };
}
