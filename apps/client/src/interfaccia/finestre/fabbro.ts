// Fabbro: probabilità scritta, costo, materiali, aiuti. Se fallisce scende di un grado, mai distrutto.
import type { Oggetto } from '@vaelora/protocol';
import { preventivo, statisticheOggetto, voceCatalogo } from '@vaelora/shared';
import { bottone, classe, copia, el, num, perc, t } from '../dom.ts';
import { fucina } from '../fucina.ts';
import { iconaOggetto } from '../icone-oggetti.ts';
import { iconaDi, nomeOggetto, schedaOggetto } from '../oggetti-ui.ts';
import { pezzo } from './borsa.ts';
import type { Costruttore } from './telaio.ts';

const SUSPENSE = 1100; // millisecondi di martellate prima dell'esito
const AIUTI = ['polvere_brace', 'sigillo_fabbro'];
export const fabbro: Costruttore = (cx, f, uid) => {
  const nodo = el('div', 'fabbro'); let id = uid ?? null, aiuti: string[] = [], lavoro = false, esito: 'si' | 'no' | null = null;
  const conta = (k: string, min = 0) => (cx.arch.stato?.borsa ?? []).reduce((s, o) => s + (o && o.id === k && o.livello >= min ? o.quanti : 0), 0);
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const o = s.borsa.find((k) => !!k && k.uid === id) ?? null; let p = o && preventivo(o, aiuti); if (o && p && !p.si && aiuti.length) { aiuti = []; p = preventivo(o); }
    const incudine = el('div', 'incudine' + (lavoro ? ' batte' : '') + (esito ? ' ' + esito : ''), copia(fucina()), el('i', 'braci'), o ? pezzo(o) : el('span', '', t('fabbro.scegli'))); nodo.replaceChildren(incudine);
    if (!o || !p) { const pezzi = s.borsa.filter((k): k is Oggetto => !!k && !!voceCatalogo(k.id).posto).slice(0, 12); nodo.append(el('p', 'spiega', t(pezzi.length ? 'fabbro.spiega' : 'fabbro.niente')), el('div', 'scelte', ...pezzi.map((k) => { const n = pezzo(k); n.addEventListener('click', () => { id = k.uid; esito = null; disegna(); }); return n; }))); return; }
    f.suggerisci(incudine.lastElementChild as HTMLElement, () => schedaOggetto(o, s)); nodo.append(el('h4', '', nomeOggetto(o))); if (esito) nodo.append(el('div', 'risultato ' + esito, t(esito === 'si' ? 'fabbro.riuscito' : 'fabbro.fallito', { n: o.piu })));
    if (!p.si) { nodo.append(el('p', 'spiega', t('motivo.' + p.motivo)), bottone(t('fabbro.altro'), () => { id = null; esito = null; disegna(); })); return; }
    const q = statisticheOggetto(o), q2 = statisticheOggetto({ ...o, piu: p.a }), k: 'attArma' | 'difesa' = q.attArma ? 'attArma' : 'difesa';
    nodo.append(el('div', 'passo', el('b', '', '+' + p.da), el('i', 'freccia'), el('b', 'dopo', '+' + p.a), q[k] ? el('span', '', `${t(k === 'attArma' ? 'stat.attacco' : 'stat.difesa')} ${num(q[k])} → ${num(q2[k])}`) : null));
    const bar = el('div', 'riuscita', el('i'), el('b', '', t('fabbro.riuscita', { p: perc(p.riuscita) }))); bar.style.setProperty('--v', String(p.riuscita)); nodo.append(bar);
    if (p.bonusArdore || p.bonusAiuti) nodo.append(el('small', 'somma', perc(p.riuscitaBase) + (p.bonusAiuti ? ` + ${perc(p.bonusAiuti)} ${t('fabbro.da_aiuti')}` : '') + (p.bonusArdore ? ` + ${perc(p.bonusArdore)} ${t('fabbro.ardore')}` : '')));
    let basta = true; const costi = el('div', 'costi'), voce = (ic: HTMLElement, nome: string, ho: number, serve: number) => { const ok = ho >= serve; basta &&= ok; costi.append(el('div', 'costo' + (ok ? '' : ' manca'), ic, el('span', '', nome), el('b', '', `${num(ho)} / ${num(serve)}`))); };
    voce(copia(iconaOggetto('aurei', 1, 0, 48)), t('aurei_nome'), s.aurei, p.aurei); for (const m of p.materiali) if (!aiuti.includes(m.id)) voce(iconaDi(m.id, 0, 48), voceCatalogo(m.id).nome + (conta(m.id) > conta(m.id, m.livelloMinimo) ? ' · ' + t('ogg.livello', { n: m.livelloMinimo ?? 0 }).toLowerCase() : ''), conta(m.id, m.livelloMinimo), m.quanti);
    const aiuto = el('div', 'aiuti'); for (const a of AIUTI) { const ho = conta(a), si = aiuti.includes(a), v = voceCatalogo(a), b = el('button', 'aiuto' + (si ? ' si' : ''), iconaDi(a, 0, 48), el('span', '', v.nome, el('small', '', t('fabbro.' + a))), el('b', '', 'x' + ho)); b.disabled = lavoro || (!si && (!ho || !preventivo(o, [...aiuti, a]).si)); b.addEventListener('click', () => { aiuti = si ? aiuti.filter((z) => z !== a) : [...aiuti, a]; disegna(); }); aiuto.append(b); }
    nodo.append(costi, aiuto, el('p', 'promessa', p.seFallisce < p.da ? t('fabbro.se_fallisce', { n: p.seFallisce }) : t(p.riuscita >= 1 ? 'fabbro.sicuro' : 'fabbro.protetto', { n: p.da })));
    const vai = bottone(t(lavoro ? 'fabbro.batte' : 'fabbro.potenzia', { n: p.a }), () => {
      const usati = [...aiuti], t0 = performance.now(); lavoro = true; esito = null; disegna();
      cx.operazione((op) => ({ t: 'potenzia', op, casella: cx.arch.stato!.borsa.findIndex((z) => z?.uid === id), aiuti: usati }), (e) => setTimeout(() => { lavoro = false; if (e.ok) esito = (e.dati as { riuscito: boolean }).riuscito ? 'si' : 'no'; aiuti = aiuti.filter((a) => conta(a) > 0); if (nodo.isConnected) disegna(); }, Math.max(0, SUSPENSE - (performance.now() - t0))));
    }, 'forte grande'); vai.disabled = !basta || lavoro; classe(vai, 'attesa', lavoro); nodo.append(vai);
  }
  disegna(); return { larga: 400, nodo, aggiorna(c) { if (!lavoro && (c.has('borsa') || c.has('aurei'))) disegna(); } };
};
