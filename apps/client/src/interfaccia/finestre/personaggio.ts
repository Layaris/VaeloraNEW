import type { PostoEquip, StatoGiocatore } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import { bottone, copia, el, num, perc, t } from '../dom.ts';
import { iconaOggetto } from '../icone-oggetti.ts';
import { iconaDi, schedaOggetto } from '../oggetti-ui.ts';
import figuraGuerriero from '../img/figura-guerriero.webp';
import { alone, tela } from '../pennello.ts';
import { pezzo } from './borsa.ts';
import type { Costruttore } from './telaio.ts';

/** posto e forma da mostrare in ombra quando è vuoto */
const POSTI: [PostoEquip, string][] = [['elmo', 'elmo'], ['collana', 'collana'], ['orecchini', 'orecchini'], ['bracciali', 'bracciali'], ['arma', 'spada'], ['armatura', 'corazza'], ['mano2', 'scudo'], ['cintura', 'cintura'], ['stivali', 'stivali']];
const SUE: Record<string, Partial<Record<PostoEquip, string>>> = { ninja: { arma: 'pugnali', armatura: 'tenuta', mano2: 'faretra' }, shura: { arma: 'lama_oscura', armatura: 'giaco', mano2: 'catalizzatore' }, sciamana: { arma: 'bastone', armatura: 'veste', mano2: 'catalizzatore' } };
const OSSERVA = ['indossato', 'caratteristiche', 'puntiCaratteristica', 'attacco', 'difesa', 'critico', 'velocita', 'livello', 'vitaMax', 'manaMax', 'via'] as const;

/** Il Guerriero di Daniele; per le altre classi, finché non c'è la figura, l'armatura indossata su un sostegno di legno: niente facce finte. */
function figura(s: StatoGiocatore): HTMLElement {
  if (s.classe === 'guerriero' && s.corpo === 'm') { const i = new Image(); i.src = figuraGuerriero; i.className = 'ic'; i.alt = ''; return i; }
  const [q, x] = tela(456, 864), pezzo = (p: PostoEquip, forma: string, lato: number) => { const o = s.indossato[p]; return o ? iconaDi(o.id, o.piu, lato) : iconaOggetto(SUE[s.classe]?.[p] ?? forma, 1, 0, lato); }; q.className = 'ic';
  x.fillStyle = alone(x, 228, 400, 420, '#5a4632', '#2a1f16', '#0c0907'); x.fillRect(0, 0, 456, 864); x.fillStyle = '#1c120b'; x.fillRect(216, 210, 24, 560); x.beginPath(); x.ellipse(228, 780, 150, 30, 0, 0, 7); x.fill(); x.fillRect(110, 292, 236, 18);
  x.shadowColor = '#000'; x.shadowBlur = 26; x.shadowOffsetY = 10; const st = pezzo('stivali', 'stivali', 170), ar = pezzo('armatura', 'corazza', 170), el1 = pezzo('elmo', 'elmo', 170), w = pezzo('arma', 'spada', 150);
  x.drawImage(st, 143, 610, 170, 170); x.drawImage(ar, 48, 268, 360, 360); x.drawImage(el1, 138, 96, 180, 180); x.translate(372, 560); x.rotate(0.16); x.drawImage(w, -75, -260, 150, (150 * w.height) / w.width); return q;
}
export const personaggio: Costruttore = (cx, f) => {
  const nodo = el('div', 'personaggio');
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const cl = DATI.classi.classi.find((c) => c.id === s.classe)!, via = cl.dottrine.find((d) => d.id === s.via), manichino = el('div', 'manichino', el('div', 'figura', figura(s)));
    for (const [p, forma] of POSTI) {
      const o = s.indossato[p], n = el('div', 'posto p-' + p); n.title = t('posto.' + p); manichino.append(n);
      if (!o) { n.classList.add('vuoto'); n.append(copia(iconaOggetto(SUE[s.classe]?.[p] ?? forma, 1, 0, 64)), el('small', '', t('posto.' + p))); continue; }
      const q = pezzo(o), togli = () => { f.nascondiScheda(); cx.invia({ t: 'togli', posto: p }); }; n.append(q); f.suggerisci(q, () => schedaOggetto(o, s, { indossato: true })); q.addEventListener('dblclick', () => !cx.tocco && togli());
      const apri = (e: Event) => { e.preventDefault(); const c = schedaOggetto(o, s, { indossato: true }); c.append(el('div', 'fai', bottone(t('ogg.togli'), togli, 'forte'))); f.mostraScheda(c, q.getBoundingClientRect(), true); }; q.addEventListener(cx.tocco ? 'click' : 'contextmenu', apri);
    }
    const punti = s.puntiCaratteristica, nomi = DATI.regole.caratteristiche.nomi, car = el('div', 'car'), val = el('div', 'valori'), v = (n: string, x: string) => val.append(el('div', 'riga', el('span', '', t(n)), el('b', '', x)));
    for (const k of ['vit', 'for', 'des', 'int'] as const) { const b = bottone('+', () => cx.invia({ t: 'caratteristica', quale: k }), 'piccolo'); b.disabled = punti <= 0 || s.caratteristiche[k] >= DATI.regole.caratteristiche.massimoPerCaratteristica; b.setAttribute('aria-label', t('pers.aggiungi', { nome: nomi[k] })); const r = el('div', 'riga' + (cl.principali.includes(k) ? ' prima' : ''), el('span', '', nomi[k]), el('b', '', String(s.caratteristiche[k])), b); r.title = t('car.' + k); car.append(r); }
    v('stat.attacco', num(s.attacco)); v('stat.difesa', num(s.difesa)); v('stat.critico', perc(s.critico, 1)); v('stat.velocita', s.velocita.toFixed(1).replace('.', ',') + ' m/s'); v('stat.vita', num(s.vitaMax)); v('stat.mana', num(s.manaMax));
    nodo.replaceChildren(manichino, el('div', 'lato', el('div', 'chi', el('h4', '', s.nome), el('small', '', `${cl.nome} · ${t('nome.livello', { n: s.livello })}`), el('small', '', via ? via.nome : t('abilita.nessuna_via')), el('small', 'regno-' + s.regno, t('regno.' + s.regno))), el('div', 'capo' + (punti ? ' acceso' : ''), el('span', '', t('pers.caratteristiche')), el('b', '', punti ? t('pers.punti', { n: punti }) : '')), car, el('div', 'capo', el('span', '', t('pers.valori'))), val));
  }
  disegna(); return { larga: 720, nodo, aggiorna(c) { if (OSSERVA.some((k) => c.has(k))) { f.nascondiScheda(true); disegna(); } } };
};
