// Telaio comune delle finestre: cornice, titolo, X, trascinamento, scheda che compare sugli oggetti, richiesta di conferma.
import type { Campo } from '../archivio.ts';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, copia, el, t } from '../dom.ts';
import { simbolo } from '../icone-oggetti.ts';

export interface Corpo { titolo?: string; /** larghezza in unità */ larga: number; nodo: HTMLElement; /** campi dello stato che la fanno ridisegnare */ aggiorna?(c: Set<Campo>): void; ogni?(): void; chiusa?(): void; /** telefono girato: la finestra si ridisegna per il nuovo formato */ gira?(): void }
export type Costruttore = (cx: Contesto, f: Finestre, dati?: string) => Corpo;
interface Aperta { id: string; dati?: string; n: HTMLElement; c: Corpo }
/** finestre che stanno bene insieme su PC; le altre si chiudono a vicenda */
const VICINE: Record<string, string[]> = { borsa: ['personaggio', 'negozio', 'fabbro', 'magazzino'], personaggio: ['borsa'], negozio: ['borsa'], fabbro: ['borsa'], magazzino: ['borsa'] };
const CON_BORSA = new Set(['negozio', 'fabbro', 'magazzino']), MARGINE = 16;
/** sul telefono in orizzontale queste stanno accanto alla borsa, metà schermo ciascuna */
const A_META = new Set(['magazzino']);
/** quanto resta sotto, in pixel, prima di dirlo: anche mezza riga tagliata senza un segno sembra un errore */ const RESTA = 4;
const sotto = (k: HTMLElement) => k.scrollHeight - k.scrollTop - k.clientHeight > RESTA;
/** una zona scorsa sfuma anche in alto, a meno che lì ci sia una fascia ferma (linguette, avviso, intestazione): quella deve restare piena */
const sopra = (k: HTMLElement) => { if (k.scrollTop <= RESTA) return false; const r = k.getBoundingClientRect(); for (const q of [0.12, 0.5, 0.88]) for (let n = document.elementFromPoint(r.x + r.width * q, r.y + 5) as HTMLElement | null; n && n !== k && k.contains(n); n = n.parentElement) if (getComputedStyle(n).position === 'sticky') return false; return true; };

export class Finestre {
  aperte: Aperta[] = []; scheda: HTMLElement;
  private posti = new Map<string, [number, number]>(); private suolo: HTMLElement; private cima = 1;
  private cx: Contesto; private tipi: Record<string, Costruttore>; private cambiata: () => void;
  constructor(cx: Contesto, tipi: Record<string, Costruttore>, cambiata: () => void) { this.cx = cx; this.tipi = tipi; this.cambiata = cambiata; this.suolo = el('div', 'finestre'); this.scheda = el('div', 'scheda-volante'); cx.radice.append(this.suolo, this.scheda); }
  /** sul telefono se ne vede una sola: aprendo la borsa dalla bottega, dal Fabbro o dal magazzino si ricorda da dove si viene, e la X ci riporta */ private dietro: { id: string; dati?: string } | null = null;
  /** telefono in verticale: una finestra alla volta */ get stretta() { return this.cx.tocco && this.cx.radice.classList.contains('verticale'); }
  private insieme(a: string, b: string) { return this.cx.tocco ? !this.stretta && ((a === 'borsa' && A_META.has(b)) || (b === 'borsa' && A_META.has(a))) : !!VICINE[a]?.includes(b); }
  aperta(id?: string) { return id ? this.dietro?.id === id || this.aperte.some((a) => a.id === id) : this.aperte.length > 0; }
  apri(id: string, dati?: string): void {
    if (!this.tipi[id]) return; if (id !== 'morte' && this.aperta('morte')) return this.cx.avviso(t('motivo.morto'), 'cattivo'); // da caduti resta solo la finestra per rialzarsi
    const da = this.cx.tocco && id === 'borsa' ? this.aperte.find((a) => CON_BORSA.has(a.id) && !this.insieme(id, a.id)) : undefined; if (da) this.dietro = { id: da.id, dati: da.dati }; else if (id !== 'borsa') this.dietro = null; this.chiudi(id, true);
    for (const a of [...this.aperte]) if (!this.insieme(id, a.id)) this.chiudi(a.id, true);
    const c = this.tipi[id](this.cx, this, dati), x = el('button', 'tondo chiudi', copia(simbolo('chiudi'))), testa = el('header', '', el('h3', '', c.titolo ?? t('finestra.' + id)), id === 'morte' ? null : x); x.title = t('finestra.chiudi'); x.addEventListener('click', () => this.chiudi(id));
    // se sotto c'è altro da vedere il fondo sfuma e una freccia invita a scorrere: vale per la finestra e per le colonne che scorrono da sole (.scorre)
    const corpo = el('div', 'corpo', c.nodo), altro = () => { if (!corpo.isConnected) return oss.disconnect(); classe(n, 'altro-sotto', sotto(corpo)); classe(corpo, 'sopra', sopra(corpo)); classe(corpo, 'mosso', corpo.scrollTop > RESTA); const giri = [...corpo.querySelectorAll<HTMLElement>('.scorre')]; for (const k of giri) { classe(k, 'altro', sotto(k)); classe(k, 'sopra', sopra(k)); classe(k, 'mosso', k.scrollTop > RESTA); } frecce(giri.filter((k) => k.classList.contains('altro') && !k.closest('.legenda,.tocco .dettaglio'))); this.alzaSe(n); }, /** una freccia per ogni colonna che continua, al suo posto: non solo quella della finestra */ punte: HTMLElement[] = [], frecce = (l: HTMLElement[]) => { while (punte.length < l.length) { const i = el('i', 'punta-giu'); i.ariaHidden = 'true'; punte.push(i); n.append(i); } if (!punte.length) return; const b = n.getBoundingClientRect(), z = b.width / (n.offsetWidth || 1) || 1; punte.forEach((i, j) => { const r = l[j]?.getBoundingClientRect(); i.hidden = !r || r.height < 60; if (r) { i.style.left = (r.x + r.width / 2 - b.x) / z - n.clientLeft + 'px'; i.style.top = (r.bottom - b.y) / z - n.clientTop + 'px'; } }); }, oss = new ResizeObserver(altro), cambia = new MutationObserver(altro); corpo.addEventListener('scroll', altro, { passive: true, capture: true });
    const n = el('section', 'finestra f-' + id, testa, corpo); n.style.setProperty('--larga', String(c.larga)); n.addEventListener('pointerdown', () => this.davanti(n)); this.suolo.append(n); oss.observe(corpo); oss.observe(c.nodo); cambia.observe(c.nodo, { childList: true, subtree: true }); this.aperte.push({ id, dati, n, c }); this.davanti(n); this.trascina(id, n, testa);
    if (CON_BORSA.has(id) && this.insieme(id, 'borsa') && !this.aperte.some((a) => a.id === 'borsa')) return this.apri('borsa');
    this.disponi(); this.cambiata();
  }
  chiudi(id?: string, zitta = false): void { if (!zitta && this.cx.tocco && this.aperte.length === 2) id = undefined; const v = this.aperte.filter((a) => (id ? a.id === id : a.id !== 'morte')); for (const a of v) { a.c.chiusa?.(); a.n.remove(); this.aperte.splice(this.aperte.indexOf(a), 1); } this.nascondiScheda(); if (!zitta && this.dietro) { const d = this.dietro; this.dietro = null; if (id === 'borsa') return this.apri(d.id, d.dati); } if (!zitta && v.length) { this.disponi(); this.cambiata(); } }
  /** Esc: chiude prima la domanda, poi l'ultima finestra. false = non c'era niente. */
  indietro() { const d = this.suolo.querySelector('.domanda'); if (d) { d.remove(); return true; } if (this.scheda.classList.contains('fissa')) { this.nascondiScheda(); return true; } const a = this.aperte.at(-1); if (!a) return false; if (a.id !== 'morte') this.chiudi(a.id); return true; }
  private davanti(n: HTMLElement) { n.style.zIndex = String(++this.cima); }
  /** Affianca al centro quelle che il giocatore non ha spostato. Si misura solo qui. */
  disponi() {
    if (this.cx.tocco) { const c = this.aperte.find((a) => A_META.has(a.id)); if (c && (this.aperte.length === 2) === this.stretta) return this.apri(c.id, c.dati); this.suolo.classList.toggle('coppia', this.aperte.length === 2); for (const a of this.aperte) a.c.gira?.(); return; } // girando il telefono si passa da due a una e viceversa
    const libere = this.aperte.filter((a) => !this.posti.has(a.id)).sort((a, b) => +CON_BORSA.has(b.id) - +CON_BORSA.has(a.id)), // la borsa sta sempre a destra di chi la usa
      W = this.suolo.clientWidth, H = this.suolo.clientHeight, u = this.cx.u, alto = 116 * u, basso = 80 * u, spazio = 20 * u;
    const mis = libere.map((a) => ({ width: a.n.offsetWidth, height: a.n.offsetHeight })), tot = mis.reduce((s, r) => s + r.width + spazio, -spazio); let x = libere.length === 1 && this.aperte.length === 1 && libere[0].id === 'borsa' ? W - tot - 110 * u : Math.max(MARGINE, (W - tot) / 2); // la borsa da sola sta a destra: in mezzo si vedono il personaggio e chi gli sta davanti
   
    // la borsa già aperta non si sposta sotto le dita: chi arriva (il Fabbro, il Mercante Generale) le si mette accanto, a sinistra
    const bo = libere.length === 2 && libere.find((a) => a.id === 'borsa'), xb = bo ? parseFloat(bo.n.style.left) : NaN, altra = libere.find((a) => a.id !== 'borsa');
    if (bo && altra && xb - spazio - altra.n.offsetWidth >= MARGINE && xb + bo.n.offsetWidth <= W - MARGINE) { altra.n.style.left = xb - spazio - altra.n.offsetWidth + 'px'; altra.n.style.top = Math.max(MARGINE, Math.min(parseFloat(bo.n.style.top), H - basso - altra.n.offsetHeight)) + 'px'; }
    else { const h = Math.max(0, ...mis.map((r) => r.height)), y = Math.max(MARGINE, Math.min(alto + Math.max(0, H - alto - basso - h) / 2, H - basso - h)); // affiancate hanno i titoli alla stessa altezza
    libere.forEach((a, i) => { a.n.style.left = x + 'px'; a.n.style.top = y + 'px'; x += mis[i].width + spazio; }); }
    for (const a of this.aperte) { const p = this.posti.get(a.id); if (p) this.posa(a.n, p[0], p[1]); }
    classe(this.cx.radice, 'copre-gruppo', this.aperte.some((a) => a.n.offsetLeft < 246 * u)); // il gruppo resta in vista finché c'è posto
  }
  /** una finestra che cresce (una linguetta più lunga, una scheda aperta) non esce mai dal bordo basso: sale quanto basta */
  private alzaSe(n: HTMLElement) { if (this.cx.tocco || !n.style.top) return; const max = this.suolo.clientHeight - n.offsetHeight - 80 * this.cx.u; if (n.offsetTop > max + 1) n.style.top = Math.max(MARGINE, max) + 'px'; }
  private posa(n: HTMLElement, x: number, y: number) { n.style.left = Math.max(MARGINE, Math.min(x, this.suolo.clientWidth - n.offsetWidth - MARGINE)) + 'px'; n.style.top = Math.max(MARGINE, Math.min(y, this.suolo.clientHeight - n.offsetHeight - MARGINE)) + 'px'; }
  private trascina(id: string, n: HTMLElement, m: HTMLElement) {
    if (this.cx.tocco) return;
    m.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return; e.preventDefault(); m.setPointerCapture(e.pointerId); const r = n.getBoundingClientRect(), b = this.suolo.getBoundingClientRect(), dx = e.clientX - r.x + b.x, dy = e.clientY - r.y + b.y;
      const muovi = (k: PointerEvent) => { this.posa(n, k.clientX - dx, k.clientY - dy); this.posti.set(id, [parseFloat(n.style.left), parseFloat(n.style.top)]); }, fine = () => { m.removeEventListener('pointermove', muovi); m.removeEventListener('pointerup', fine); m.removeEventListener('pointercancel', fine); };
      m.addEventListener('pointermove', muovi); m.addEventListener('pointerup', fine); m.addEventListener('pointercancel', fine);
    });
  }
  aggiorna(c: Set<Campo>) { for (const a of [...this.aperte]) a.c.aggiorna?.(c); }
  ogni() { for (const a of this.aperte) a.c.ogni?.(); }

  /** Scheda accanto a un elemento: al passaggio del mouse, o fissa con i pulsanti dopo un tocco. */
  mostraScheda(contenuto: HTMLElement, vicino: DOMRect, fissa = false) {
    const s = this.scheda; s.replaceChildren(contenuto); s.className = 'scheda-volante si' + (fissa ? ' fissa' : ''); s.style.left = s.style.top = '0px'; s.style.width = ''; const r = s.getBoundingClientRect(), b = this.cx.radice.getBoundingClientRect(), W = b.width, H = b.height, m = 10;
    let x = vicino.right - b.x + m; if (x + r.width > W - m) x = vicino.left - b.x - r.width - m; if (x < m) x = Math.max(m, Math.min(W - r.width - m, vicino.left - b.x + vicino.width / 2 - r.width / 2)); let y = vicino.top - b.y; const mezzo = vicino.left + vicino.width / 2, copre = (n: Element | null) => { const k = n?.getBoundingClientRect(); return !!k && mezzo > k.left && mezzo < k.right; };
    // borsa e Personaggio affiancati: se il Personaggio sta a destra la scheda va a sinistra, così i pezzi indossati da confrontare restano in vista
    const pg = this.aperte.find((a) => a.id === 'personaggio')?.n, bo = this.aperte.find((a) => a.id === 'borsa')?.n; if (pg && bo && copre(bo) && pg.offsetLeft > bo.offsetLeft) { const q = Math.max(m, vicino.left - b.x - r.width - m); if (q + r.width <= vicino.left - b.x + 3) x = q; }
    // telefono di lato: la scheda copre l'altra pagina; linguette, filtri e l'oggetto toccato restano in vista
    const altra = [...this.suolo.querySelectorAll('.doppia .griglia')].find((g) => !copre(g)); if (altra) { const k = altra.getBoundingClientRect(); x = k.x - b.x; y = k.y - b.y; s.style.width = k.width + 'px'; }
    // guardando un altro: su PC la scheda sta fuori dalla finestra, sul telefono al posto delle righe sulla persona; il personaggio non si copre
    const altrui = this.suolo.querySelector('.osservato'); if (altrui) { const w = altrui.closest('.finestra')!.getBoundingClientRect(), c = altrui.querySelector('.chi-o')!.getBoundingClientRect(); if (!this.cx.tocco && w.right - b.x + m + s.offsetWidth < W - m) x = w.right - b.x + m; else if (this.cx.tocco) { x = c.x + c.width / 2 - b.x - s.offsetWidth / 2; y = c.y - b.y; } }
    // un elenco con prezzi e pulsanti: la scheda sta fuori dalla finestra, a destra o a sinistra, e non copre le altre righe
    if (!this.cx.tocco && !fissa) { const w = this.aperte.find((a) => a.id === 'mercato' && copre(a.n))?.n.getBoundingClientRect(); if (w) { if (w.right - b.x + m + s.offsetWidth < W - m) x = w.right - b.x + m; else if (w.left - b.x - m - s.offsetWidth > m) x = w.left - b.x - m - s.offsetWidth; } }
    s.style.left = x + 'px'; s.style.top = Math.max(m, Math.min(y, H - s.offsetHeight - m)) + 'px';
  }
  nascondiScheda(soloVolante = false) { if (soloVolante && this.scheda.classList.contains('fissa')) return; this.scheda.className = 'scheda-volante'; }
  suggerisci(n: HTMLElement, f: () => HTMLElement | null) { if (this.cx.tocco) return; n.addEventListener('pointerenter', () => { if (this.scheda.classList.contains('fissa')) return; const c = f(); if (c) this.mostraScheda(c, n.getBoundingClientRect()); }); n.addEventListener('pointerleave', () => this.nascondiScheda(true)); }
  /** Riquadro sopra tutto; torna la funzione che lo chiude. */
  domanda(...dentro: HTMLElement[]) { this.suolo.querySelector('.domanda')?.remove(); this.nascondiScheda(); const p = el('div', 'pannello', ...dentro), d = el('div', 'domanda', p), guarda = () => { if (!d.isConnected) return oss.disconnect(); classe(p, 'altro-d', sotto(p)); for (const k of p.querySelectorAll<HTMLElement>('.scorre')) { classe(k, 'altro', sotto(k)); classe(k, 'sopra', sopra(k)); } }, oss = new ResizeObserver(guarda); /* anche qui: se sotto c'è altro si vede, sopra alle risposte che restano ferme */ d.addEventListener('scroll', guarda, { passive: true, capture: true }); for (const k of [p, ...dentro]) oss.observe(k); d.addEventListener('pointerdown', (e) => { if (e.target === d) d.remove(); }); this.suolo.append(d); return () => d.remove(); }
  chiedi(testo: string, si: string, f: () => void) { const via = this.domanda(el('p', '', testo), el('div', 'due', bottone(t('no'), () => via()), bottone(si, () => { via(); f(); }, 'forte'))); }
}
