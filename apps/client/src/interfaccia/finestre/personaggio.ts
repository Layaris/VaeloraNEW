import type { PostoEquip, StatoGiocatore } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import { ASPETTI, sagomaAspetto } from '../aspetti.ts';
import { bottone, copia, el, num, perc, t, tr, decimali } from '../dom.ts';
import { iconaOggetto } from '../icone-oggetti.ts';
import { immaginiFerme } from '../immagini.ts';
import { scelteModo, schedaFama } from '../modo.ts';
import { iconaDi, schedaOggetto } from '../oggetti-ui.ts';
import figuraGuerriero from '../img/figura-guerriero.webp';
import { alone, dipinto, sfuma, tela, volume } from '../pennello.ts';
import { rigaRischio, riquadroRischi } from '../protezioni.ts';
import { pezzo } from './borsa.ts';
import type { Costruttore } from './telaio.ts';

/** posto e forma da mostrare in ombra quando è vuoto */
export const POSTI: [PostoEquip, string][] = [['elmo', 'elmo'], ['collana', 'collana'], ['orecchini', 'orecchini'], ['bracciali', 'bracciali'], ['arma', 'spada'], ['armatura', 'corazza'], ['mano2', 'scudo'], ['cintura', 'cintura'], ['stivali', 'stivali']];
export const SUE: Record<string, Partial<Record<PostoEquip, string>>> = { ninja: { arma: 'pugnali', armatura: 'tenuta', mano2: 'faretra' }, eclissario: { arma: 'spada', armatura: 'giaco', mano2: 'catalizzatore' }, sciamana: { arma: 'campana', armatura: 'veste', mano2: 'catalizzatore' } };
const DRAPPO: Record<string, [string, string]> = { guerriero: ['#5a1714', '#a83428'], ninja: ['#0e3a3c', '#2a7a76'], eclissario: ['#2e1450', '#6a3a9c'], sciamana: ['#7a3a12', '#c8742c'] };
const OSSERVA = ['indossato', 'caratteristiche', 'puntiCaratteristica', 'attacco', 'difesa', 'critico', 'velocita', 'livello', 'vitaMax', 'manaMax', 'via', 'preset', 'barra', 'modo', 'vendetta', 'fama', 'taschino', 'lacrima'] as const;
/** quello che le Incisioni possono dare al massimo (dati/incisioni.json): oltre non conta */ const TETTI = Object.entries(DATI.incisioni.tettiPersonaggio as Record<string, number>);

/** Il Guerriero di Daniele; per le altre classi, finché non c'è la figura, l'armatura indossata su un sostegno di legno: niente facce finte. */
export function figura(s: Pick<StatoGiocatore, 'classe' | 'corpo' | 'indossato'>): HTMLElement {
  if (s.classe === 'guerriero' && s.corpo === 'm') { const i = new Image(); i.src = figuraGuerriero; i.className = 'ic'; i.alt = ''; return i; }
  const [q, x] = tela(456, 864), pezzo = (p: PostoEquip, forma: string, lato: number) => { const o = s.indossato[p]; return o ? iconaDi(o.id, o.piu, lato) : iconaOggetto(SUE[s.classe]?.[p] ?? forma, 1, 0, lato); }; q.className = 'ic';
  const LEGNO = { chiaro: '#b98656', medio: '#5e3b22', scuro: '#1a0e07' }, [scuro, vivo] = DRAPPO[s.classe], p = (d: string) => new Path2D(d), [fondo, y] = tela(456, 864);
  // stanza in ombra: assi di legno e drappo della classe
  y.fillStyle = '#17100b'; y.fillRect(0, 0, 456, 864); for (let i = 0; i < 6; i++) volume(y, p(`M${i * 78 - 4} 0 h74 V690 h-74Z`), { chiaro: '#4a3424', medio: '#2c1e14', scuro: '#120b07' }, [i * 78 - 4, 0, 74, 690], { bordo: 2 });
  volume(y, p('M88 30 H368 V600 L228 664 L88 600Z'), { chiaro: vivo, medio: scuro, scuro: '#0c0605' }, [88, 30, 280, 634], { bordo: 3 }); y.strokeStyle = '#b98a3c'; y.lineWidth = 5; y.stroke(p('M102 30 V592 L228 648 L354 592 V30')); y.lineWidth = 2; y.stroke(p('M112 30 V586 L228 636 L344 586 V30'));
  volume(y, p('M66 20 H390 V38 H66Z'), LEGNO, [66, 20, 324, 18], { bordo: 2.4 }); y.fillStyle = sfuma(y, 0, 690, 0, 864, '#2e1f13', '#0e0805'); y.fillRect(0, 690, 456, 174);
  // sostegno: pedana, palo, spalliera
  volume(y, p('M58 782 H398 L418 838 H38Z'), LEGNO, [38, 782, 380, 56], { bordo: 3 }); volume(y, p('M92 750 H364 L374 786 H82Z'), LEGNO, [82, 750, 292, 36], { bordo: 3 }); volume(y, p('M213 180 H243 V756 H213Z'), LEGNO, [213, 180, 30, 576], { bordo: 2.4 }); volume(y, p('M96 304 Q228 270 360 304 L362 328 Q228 300 94 328Z'), LEGNO, [94, 278, 268, 50], { bordo: 2.4 });
  dipinto(fondo, 'sostegno', 0.8); x.drawImage(fondo, 0, 0); x.fillStyle = alone(x, 228, 380, 520, '#ffd08a30', '#00000030', '#000000a8'); x.fillRect(0, 0, 456, 864);
  x.shadowColor = '#000'; x.shadowBlur = 26; x.shadowOffsetY = 12; const st = pezzo('stivali', 'stivali', 170), ar = pezzo('armatura', 'corazza', 200), el1 = pezzo('elmo', 'elmo', 190), br = pezzo('bracciali', 'bracciali', 150), w = pezzo('arma', 'spada', 170);
  x.save(); x.translate(212, 0); x.scale(-1, 1); x.drawImage(st, 0, 600, 158, 158); x.restore(); x.drawImage(st, 244, 600, 158, 158); x.drawImage(ar, 18, 226, 420, 420); x.drawImage(br, 24, 700, 116, 116); x.drawImage(el1, 128, 76, 200, 200); x.translate(376, 800); x.rotate(0.1); x.drawImage(w, -86, (-172 * w.height) / w.width, 172, (172 * w.height) / w.width); return q;
}
export const personaggio: Costruttore = (cx, f) => {
  const nodo = el('div', 'personaggio'), quadro = el('div', 'figura'); let viva: (() => void) | void, chiusa = false, corredo = -1;
  /** il corredo che si ha addosso adesso, -1 se nessuno dei tre */ const addosso = (s: StatoGiocatore) => (s.preset ?? []).findIndex((k) => !!k && POSTI.every(([p]) => k.pezzi[p] === s.indossato[p]?.uid));
  // le immagini dei pezzi arrivano dopo: il sostegno si ridipinge quando ci sono tutte
  const dipingi = () => { const s = cx.arch.stato; if (s && !viva && !chiusa) quadro.replaceChildren(figura(s)); };
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const cl = DATI.classi.classi.find((c) => c.id === s.classe)!, via = cl.dottrine.find((d) => d.id === s.via), manichino = el('div', 'manichino', quadro); if (!viva) { dipingi(); if (quadro.firstElementChild instanceof HTMLCanvasElement) void immaginiFerme().then(dipingi); }
    const casella = (p: PostoEquip, forma: string) => {
      const o = s.indossato[p], n = el('div', 'posto p-' + p); n.title = t('posto.' + p);
      if (!o) { n.classList.add('vuoto'); n.append(copia(iconaOggetto(SUE[s.classe]?.[p] ?? forma, 1, 0, 64)), el('small', '', t('posto.' + p))); return n; }
      const q = pezzo(o), togli = () => { f.nascondiScheda(); cx.invia({ t: 'togli', posto: p }); }; n.append(q); f.suggerisci(q, () => schedaOggetto(o, s, { indossato: true })); q.addEventListener('dblclick', () => !cx.tocco && togli());
      const apri = (e: Event) => { e.preventDefault(); const c = schedaOggetto(o, s, { indossato: true }); c.append(el('div', 'fai', bottone(t('ogg.togli'), togli, 'forte'))); f.mostraScheda(c, q.getBoundingClientRect(), true); }; q.addEventListener(cx.tocco ? 'click' : 'contextmenu', apri); return n;
    };
    for (const [p, forma] of POSTI) manichino.append(casella(p, forma));
    const punti = s.puntiCaratteristica, nomi = DATI.regole.caratteristiche.nomi, car = el('div', 'car'), val = el('div', 'valori'), v = (n: string, x: string) => val.append(el('div', 'riga', el('span', '', t(n)), el('b', '', x)));
    for (const k of ['vit', 'for', 'des', 'int'] as const) { const b = bottone('+', () => cx.invia({ t: 'caratteristica', quale: k }), 'piccolo'); b.disabled = punti <= 0 || s.caratteristiche[k] >= DATI.regole.caratteristiche.massimoPerCaratteristica; b.setAttribute('aria-label', t('pers.aggiungi', { nome: tr(nomi[k]) })); const r = el('div', 'riga' + (cl.principali.includes(k) ? ' prima' : ''), el('span', '', tr(nomi[k])), el('b', '', String(s.caratteristiche[k])), b); r.title = t('car.' + k); car.append(r); }
    v('stat.attacco', num(s.attacco)); v('stat.difesa', num(s.difesa)); v('stat.critico', perc(s.critico, 1)); v('stat.velocita', decimali(s.velocita.toFixed(1)) + ' m/s'); v('stat.vita', num(s.vitaMax)); v('stat.mana', num(s.manaMax));
    // posti d'aspetto: per ora vuoti, con il loro nome
    const aspetti = el('div', 'aspetti', ...ASPETTI.map((k) => { const n = el('div', 'posto vuoto', copia(sagomaAspetto(k)), el('small', '', t('aspetto.' + k))); n.title = t('aspetto.spiega'); return n; }));
    // tre corredi pronti: un tocco sceglie, poi si indossa o si salva quello che si ha addosso
    const attivo = addosso(s), scelto = corredo < 0 ? Math.max(0, attivo) : corredo, pieno = !!s.preset?.[scelto], fila = el('div', 'corredi', ...[0, 1, 2].map((k) => { const v = s.preset?.[k], b = el('button', 'corredo' + (k === scelto ? ' si' : ''), el('b', '', t('corredo.' + k)), el('small', k === attivo ? 'su' : '', k === attivo ? t('corredo.addosso') : v ? t('corredo.pezzi', { n: Object.keys(v.pezzi).length }) : t('corredo.vuoto'))); b.addEventListener('click', () => { corredo = k; disegna(); }); return b; })), manda = (azione: 'salva' | 'indossa') => () => cx.operazione((op) => ({ t: 'preset', op, azione, quale: scelto as 0 | 1 | 2 }), (e) => { if (!e.ok) return; const n = (e.dati as { mancano?: number } | undefined)?.mancano ?? 0; cx.avviso(t(azione === 'salva' ? 'corredo.salvato' : n ? 'corredo.mancano' : 'corredo.indossato', { nome: t('corredo.' + scelto), n }), n ? 'cattivo' : 'buono'); });
    const indossa = bottone(t('corredo.indossa'), manda('indossa'), 'forte'); indossa.disabled = !pieno || scelto === attivo; const salva = bottone(t('corredo.salva'), () => (pieno && scelto !== attivo ? f.chiedi(t('corredo.sicuro', { nome: t('corredo.' + scelto) }), t('corredo.salva_si'), manda('salva')) : manda('salva')())); salva.disabled = scelto === attivo && JSON.stringify(s.preset?.[scelto]?.barra) === JSON.stringify(s.barra);
    const limiti = el('div', 'limiti', ...TETTI.map(([k, max]) => { const v = Object.values(s.indossato).reduce((u, o) => u + (o?.incisioni ?? []).reduce((z, i) => z + (i.tipo === k ? i.valore : 0), 0), 0), n = el('div', 'limite' + (v >= max ? ' pieno' : ''), el('span', '', t('limite.' + k.replace(/[^a-z]+/gi, '_').replace(/_+$/, ''))), el('b', '', `${num(Math.min(v, max))}/${max}%`), el('i')); n.style.setProperty('--v', String(Math.min(1, v / max))); n.title = t(v >= max ? 'limite.raggiunto' : 'limite.spiega', { max }); return n; }));
    const inPiedi = cx.radice.classList.contains('verticale'), incise = [el('div', 'capo', el('span', '', t('limite.titolo'))), limiti]; // da dritto stanno in fondo, prima del riquadro del rischio; altrove riempiono la colonna del corpo
    nodo.replaceChildren(el('div', 'corpo-p', manichino, aspetti, el('div', 'capo', el('span', '', t('corredo.titolo'))), fila, el('div', 'due', indossa, salva), ...(inPiedi ? [] : incise)), el('div', 'lato', el('div', 'chi', el('h4', '', s.nome), el('small', '', `${tr(cl.nome)} · ${t('nome.livello', { n: s.livello })}`), el('small', '', via ? tr(via.nome) : t('abilita.nessuna_via')), el('small', 'regno-' + s.regno, t('regno.' + s.regno)), schedaFama(s, rigaRischio(s))), el('div', 'capo' + (punti ? ' acceso' : ''), el('span', '', t('pers.caratteristiche')), el('b', '', punti ? t('pers.punti', { n: punti }) : '')), car, el('div', 'capo', el('span', '', t('pers.valori'))), val, el('div', 'capo', el('span', '', t('modo.titolo'))), scelteModo(cx, undefined, true), ...(inPiedi ? incise : [])), riquadroRischi(cx, s, casella));
  }
  if (cx.arch.stato) viva = cx.figura?.(quadro, cx.arch.stato);
  disegna(); return { larga: 720, nodo, chiusa() { chiusa = true; viva?.(); }, aggiorna(c) { if (OSSERVA.some((k) => c.has(k))) { f.nascondiScheda(true); disegna(); } } };
};
