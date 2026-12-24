// Fabbro: prima e dopo, probabilità scritta e scomposta, costo, aiuti, Ardore. Se fallisce scende di un grado, mai distrutto.
import type { Oggetto } from '@vaelora/protocol';
import { ARDORE_DAL_GRADO, DATI, preventivo, statisticheOggetto, voceCatalogo } from '@vaelora/shared';
import { bottone, classe, copia, el, num, perc, t } from '../dom.ts';
import { fucina } from '../fucina.ts';
import { insegnaScudo } from '../icone-abilita.ts';
import { iconaOggetto } from '../icone-oggetti.ts';
import { iconaDi, nomeOggetto, schedaOggetto } from '../oggetti-ui.ts';
import { pezzo } from './borsa.ts';
import type { Costruttore } from './telaio.ts';

const insegna = () => { const q = insegnaScudo(64); q.className = 'ic'; return q; };
const SUSPENSE = 1100; // millisecondi di martellate prima dell'esito
const AIUTI = ['polvere_brace', 'sigillo_fabbro'], ARDORE = DATI.potenziamento.ardoreDellaForgia;
interface Fatto { si: boolean; da: number; a: number; stat: string; prima: number; dopo: number }
export const fabbro: Costruttore = (cx, f, uid) => {
  const nodo = el('div', 'fabbro'); let id = uid ?? null, aiuti: string[] = [], lavoro = false, fatto: Fatto | null = null;
  const conta = (k: string, min = 0) => (cx.arch.stato?.borsa ?? []).reduce((s, o) => s + (o && o.id === k && o.livello >= min ? o.quanti : 0), 0);
  const forza = (o: Oggetto): ['attArma' | 'difesa', number] => { const s = statisticheOggetto(o); return s.attArma ? ['attArma', s.attArma] : ['difesa', s.difesa]; }, nomeForza = (k: string) => t(k === 'attArma' ? 'stat.attacco' : 'stat.difesa');
  const lascia = () => { id = null; fatto = null; aiuti = []; disegna(); };
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const o = s.borsa.find((k) => !!k && k.uid === id) ?? null; let p = o && preventivo(o, aiuti); if (o && p && !p.si && aiuti.length) { aiuti = []; p = preventivo(o); }
    const incudine = el('div', 'incudine' + (lavoro ? ' batte' : '') + (fatto ? (fatto.si ? ' si' : ' no') : ''), copia(fucina()), el('i', 'braci'), o ? pezzo(o) : el('span', 'targa', t('fabbro.scegli'))); nodo.replaceChildren(incudine);
    if (fatto) incudine.append(el('div', 'risultato ' + (fatto.si ? 'si' : 'no'), el('h4', '', t(fatto.si ? 'fabbro.riuscito' : 'fabbro.fallito')), el('p', '', ...(fatto.si || fatto.da !== fatto.a ? [el('span', '', t(fatto.si ? 'fabbro.sale' : 'fabbro.scende', { da: fatto.da, a: fatto.a })), ' ', el('span', '', `${nomeForza(fatto.stat)} ${num(fatto.prima)} → ${num(fatto.dopo)}`)] : [t('fabbro.resta', { n: fatto.a })]))));
    if (!o || !p) {
      const pezzi = s.borsa.filter((k): k is Oggetto => !!k && !!voceCatalogo(k.id).posto).slice(0, 12); nodo.append(el('p', 'spiega', t(pezzi.length ? 'fabbro.spiega' : 'fabbro.niente')));
      // quelli che la forgia non accetta restano spenti, con il motivo
      nodo.append(el('div', 'scelte', ...pezzi.map((k) => { const n = pezzo(k), q = preventivo(k); classe(n, 'spento', !q.si); if (!q.si) n.title = t('motivo.' + q.motivo); else f.suggerisci(n, () => schedaOggetto(k, s)); n.addEventListener('click', () => { if (!q.si) return cx.avviso(t('motivo.' + q.motivo), 'cattivo'); f.nascondiScheda(); id = k.uid; fatto = null; disegna(); }); return n; }))); return;
    }
    f.suggerisci(incudine.querySelector('.pezzo') as HTMLElement, () => schedaOggetto(o, s)); nodo.append(el('h4', '', nomeOggetto(o)));
    if (!p.si) { nodo.append(el('p', 'spiega', t(p.motivo === 'massimo' ? 'fabbro.massimo' : 'motivo.' + p.motivo)), bottone(t('fabbro.altro'), lascia, 'grande')); return; }
    const [k, v] = forza(o), dopo = forza({ ...o, piu: p.a })[1];
    const lato1 = el('div', 'lato'), lato2 = el('div', 'lato'); lato1.append(...nodo.childNodes); nodo.append(lato1, lato2); // sul telefono di lato due colonne, altrove una sola
    lato1.append(el('div', 'passo', el('b', '', '+' + p.da), el('i', 'freccia'), el('b', 'dopo', '+' + p.a), v ? el('span', '', nomeForza(k) + ' ' + num(v), el('i', 'freccia piccola'), el('b', 'su', num(dopo))) : null));
    // la barra è fatta a pezzi: base, aiuti, Ardore
    const bar = el('div', 'riuscita', el('i', 'base'), el('i', 'da-aiuti'), el('i', 'da-ardore'), el('b', '', t('fabbro.riuscita', { p: perc(p.riuscita) }))), extra = p.riuscita - p.riuscitaBase, somma = p.bonusAiuti + p.bonusArdore || 1; bar.style.setProperty('--a', String(p.riuscitaBase)); bar.style.setProperty('--b', String(p.riuscitaBase + (extra * p.bonusAiuti) / somma)); bar.style.setProperty('--c', String(p.riuscita)); lato1.append(bar);
    if (extra > 0) lato1.append(el('small', 'somma', t('fabbro.base', { p: perc(p.riuscitaBase) }), p.bonusAiuti ? el('em', 'da-aiuti', `+${perc(p.bonusAiuti)} ${t('fabbro.da_aiuti')}`) : null, p.bonusArdore ? el('em', 'da-ardore', `+${perc(p.bonusArdore)} ${t('fabbro.ardore')}`) : null));
    if (p.da >= ARDORE_DAL_GRADO) { const n = o.ardore ?? 0, massimo = Math.round(ARDORE.massimo / ARDORE.perFallimento), riga = el('div', 'ardore', el('span', '', t('fabbro.ardore_nome')), el('i', 'fiamme', ...Array.from({ length: massimo }, (_, i) => el('u', i < n ? 'si' : ''))), el('b', '', '+' + perc(p.bonusArdore))); riga.title = t('fabbro.ardore_spiega', { p: perc(ARDORE.perFallimento) }); lato2.append(riga); }
    let basta = true; const costi = el('div', 'costi'), voce = (ic: HTMLElement, nome: string, ho: number, serve: number) => { const ok = ho >= serve; basta &&= ok; costi.append(el('div', 'costo' + (ok ? '' : ' manca'), ic, el('span', '', nome), el('b', '', num(serve)), el('small', '', t('fabbro.ne_hai', { n: num(ho) })))); };
    voce(copia(iconaOggetto('aurei', 1, 0, 48)), t('aurei_nome'), s.aurei, p.aurei); for (const m of p.materiali) if (!aiuti.includes(m.id)) voce(iconaDi(m.id, 0, 48), voceCatalogo(m.id).nome + (conta(m.id) > conta(m.id, m.livelloMinimo) ? ' · ' + t('ogg.livello', { n: m.livelloMinimo ?? 0 }).toLowerCase() : ''), conta(m.id, m.livelloMinimo), m.quanti);
    const aiuto = el('div', 'aiuti'); for (const a of AIUTI) { const ho = conta(a), si = aiuti.includes(a), v = voceCatalogo(a), b = el('button', 'aiuto' + (si ? ' si' : ''), iconaDi(a, 0, 48), el('span', '', v.nome, el('small', '', t('fabbro.' + a))), el('b', '', ho ? 'x' + ho : t('fabbro.nessuno'))); b.disabled = lavoro || (!si && (!ho || !preventivo(o, [...aiuti, a]).si)); b.addEventListener('click', () => { aiuti = si ? aiuti.filter((z) => z !== a) : [...aiuti, a]; disegna(); }); aiuto.append(b); }
    lato2.append(costi, aiuto); lato1.append(el('p', 'promessa', insegna(), el('span', '', p.seFallisce < p.da ? t('fabbro.se_fallisce', { n: p.seFallisce }) : t(p.riuscita >= 1 ? 'fabbro.sicuro' : 'fabbro.protetto', { n: p.da }))));
    const vai = bottone(t(lavoro ? 'fabbro.batte' : basta ? 'fabbro.potenzia' : 'motivo.materiali', { n: p.a }), () => {
      const usati = [...aiuti], t0 = performance.now(), da = o.piu; lavoro = true; fatto = null; f.nascondiScheda(); disegna();
      cx.operazione((op) => ({ t: 'potenzia', op, casella: cx.arch.stato!.borsa.findIndex((z) => z?.uid === id), aiuti: usati }), (e) => setTimeout(() => { lavoro = false; if (e.ok) { const si = (e.dati as { riuscito: boolean }).riuscito, a = cx.arch.stato!.borsa.find((z) => z?.uid === id)?.piu ?? da; fatto = { si, da, a, stat: k, prima: v, dopo: forza({ ...o, piu: a })[1] }; if (cx.tocco && cx.imp.vibra) navigator.vibrate?.(si ? [20, 40, 70] : 40); } aiuti = aiuti.filter((a) => conta(a) > 0); if (nodo.isConnected) disegna(); }, Math.max(0, SUSPENSE - (performance.now() - t0))));
    }, 'forte grande'); vai.disabled = !basta || lavoro; classe(vai, 'attesa', lavoro); lato2.append(vai);
  }
  disegna(); return { larga: 420, nodo, aggiorna(c) { if (!lavoro && (c.has('borsa') || c.has('aurei'))) disegna(); } };
};
