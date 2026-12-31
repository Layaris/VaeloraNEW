// Fabbro: prima e dopo, probabilità scritta e scomposta, costo, aiuti, Ardore. Se fallisce scende di un grado, mai distrutto.
import type { Oggetto, PostoEquip } from '@vaelora/protocol';
import { aiutoForgia } from './sala.ts';
import { ARDORE_DAL_GRADO, CASELLE, DATI, fabbroInsegna, preventivo, statisticheOggetto, voceCatalogo } from '@vaelora/shared';
import { regnoMio, TINTE_REGNO } from '../aura.ts';
import { bottone, classe, copia, el, num, perc, primaDopo, t, tr } from '../dom.ts';
import { fucina } from '../fucina.ts';
import { insegnaScudo } from '../icone-abilita.ts';
import { iconaOggetto } from '../icone-oggetti.ts';
import { pronta } from '../immagini.ts';
import { formaDi, iconaDi, schedaOggetto } from '../oggetti-ui.ts';
import { DURATA, rito } from '../rito.ts';
import { pezzo } from './borsa.ts';
import type { Costruttore } from './telaio.ts';

const insegna = () => { const q = insegnaScudo(64); q.className = 'ic'; return q; };
const SUSPENSE = DURATA * 1000, SOMMO = DATI.potenziamento.passi.length; // le martellate prima dell'esito, che si possono saltare; l'ultimo grado
const AIUTI = ['polvere_brace', 'sigillo_fabbro'], ARDORE = DATI.potenziamento.ardoreDellaForgia;
interface Fatto { si: boolean; da: number; a: number; stat: string; prima: number; dopo: number; quando: number }
const colorata = (n: HTMLElement, c: string) => { n.style.color = c; return n; };
export const fabbro: Costruttore = (cx, f, uid) => {
  const nodo = el('div', 'fabbro'); let id = uid ?? null, aiuti: string[] = [], lavoro = false, fatto: Fatto | null = null, salta: (() => void) | null = null, sopra = '', vista = '', alta = 0, larga = 0; const R = rito();
  const conta = (k: string, min = 0) => (cx.arch.stato?.borsa ?? []).reduce((s, o) => s + (o && o.id === k && o.livello >= min ? o.quanti : 0), 0);
  const forza = (o: Oggetto): ['attArma' | 'difesa', number] => { const s = statisticheOggetto(o); return s.attArma ? ['attArma', s.attArma] : ['difesa', s.difesa]; }, nomeForza = (k: string) => t(k === 'attArma' ? 'stat.attacco' : 'stat.difesa');
  /** un pezzo addosso si potenzia lo stesso: al momento di battere si toglie, il Fabbro lo lavora e torna subito al suo posto. Così nessuno deve sapere che prima andrebbe tolto */
  const indosso = () => Object.entries(cx.arch.stato?.indossato ?? {}).filter((k): k is [PostoEquip, Oggetto] => !!k[1]), addosso = () => indosso().find(([, k]) => k.uid === id)?.[0], cerca = () => cx.arch.stato?.borsa.find((k) => !!k && k.uid === id) ?? indosso().find(([, k]) => k.uid === id)?.[1] ?? null;
  const casella = () => cx.arch.stato!.borsa.findIndex((z) => z?.uid === id);
  const lascia = () => { id = null; fatto = null; aiuti = []; disegna(); };
  /** il pezzo sull'incudine, disegnato nel rito: si cambia solo quando cambia davvero */
  function posa(o: Oggetto | null) {
    const k = o ? o.uid + '|' + o.piu : ''; if (k === sopra) return; sopra = k; if (!o) return R.metti(null, false, 0, TINTE_REGNO[regnoMio()]); const v = voceCatalogo(o.id), q = iconaOggetto(formaDi(v), v.serie ?? v.livello, 0, 150);
    void pronta(q).then(() => { if (sopra !== k) return; R.metti(q, v.posto === 'arma', o.piu, TINTE_REGNO[regnoMio()]); if (fatto && fatto.a === o.piu) R.vai(!fatto.si ? 'no' : o.piu >= SOMMO ? 'sommo' : 'si'); else if (o.piu >= SOMMO) R.vai('sommo', 0.8); else R.vai('fermo'); });
  }
  /** quello che la finestra mostra della borsa: se non cambia non si ridisegna, e la festa del +9 non riparte da capo */
  const firma = () => { const s = cx.arch.stato; return s ? s.aurei + '|' + [...s.borsa, ...Object.values(s.indossato)].map((k) => (k ? `${k.uid},${k.piu},${k.quanti},${k.ardore ?? 0}` : '')).join(';') : ''; };
  function disegna() {
    // la finestra non cambia altezza tra un tentativo e l'altro
    if (nodo.offsetWidth !== larga) { larga = nodo.offsetWidth; alta = 0; nodo.style.minHeight = ''; } alta = Math.max(alta, nodo.offsetHeight); if (alta) nodo.style.minHeight = alta + 'px';
    const s = cx.arch.stato; if (!s) return; vista = firma(); const o = cerca(); const casa = aiutoForgia(cx); let p = o && preventivo(o, aiuti, undefined, casa); if (o && p && !p.si && aiuti.length) { aiuti = []; p = preventivo(o, [], undefined, casa); }
    const incudine = el('div', 'incudine' + (o ? '' : ' vuota') + (lavoro ? ' batte' : '') + (fatto ? (fatto.si ? ' si' : ' no') : ''), copia(fucina()), el('i', 'braci'), R.tela, o ? pezzo(o) : el('span', 'targa', t('fabbro.scegli'))); nodo.replaceChildren(incudine); posa(o); const sommo = !!o && o.piu >= SOMMO; classe(nodo, 'sommo', sommo); nodo.dataset.regno = regnoMio(); incudine.addEventListener('click', () => salta?.()); if (lavoro) incudine.append(el('small', 'affretta', t(cx.tocco ? 'fabbro.affretta_tocco' : 'fabbro.affretta')));
    const gradi = (n: number, verso = 0) => el('div', 'gradi', ...Array.from({ length: SOMMO }, (_, i) => el('i', i < n ? 'si' : i < verso ? 'poi' : '')));
    if (o && sommo) { // il grado supremo ha una scena tutta sua
      const [k, v] = forza(o); incudine.append(el('div', 'supremo' + (fatto && performance.now() - fatto.quando < 900 ? ' ora' : ''), el('b', 'numero', '+' + o.piu), el('h4', '', t('fabbro.supremo')))); f.suggerisci(incudine.querySelector('.pezzo') as HTMLElement, () => schedaOggetto(o, s));
      nodo.append(gradi(o.piu), el('h4', 'nome', tr(voceCatalogo(o.id).nome)), el('div', 'passo', el('span', 'sola', nomeForza(k) + ' ', fatto ? el('em', '', primaDopo(fatto.prima, v)[0]) : null, fatto ? el('i', 'freccia piccola') : null, el('b', 'su', fatto ? primaDopo(fatto.prima, v)[1] : num(v)))), el('p', 'spiega', t('fabbro.massimo')), bottone(t('fabbro.altro'), lascia, 'grande')); return;
    }
    if (fatto) incudine.append(el('div', 'risultato ' + (fatto.si ? 'si' : 'no'), el('h4', '', t(fatto.si ? 'fabbro.riuscito' : 'fabbro.fallito')), el('p', '', ...(fatto.si ? [el('b', 'numero', '+' + fatto.a), el('span', '', `${nomeForza(fatto.stat)} ${primaDopo(fatto.prima, fatto.dopo).join(' → ')}`)] : fatto.da !== fatto.a ? [el('span', '', t('fabbro.scende', { da: fatto.da, a: fatto.a })), ' ', el('span', '', `${nomeForza(fatto.stat)} ${primaDopo(fatto.prima, fatto.dopo).join(' → ')}`)] : [t('fabbro.resta', { n: fatto.a })]))));
    if (!o || !p) {
      const su = new Set(indosso().map(([, k]) => k.uid)), pezzi = [...indosso().map(([, k]) => k), ...s.borsa].filter((k): k is Oggetto => !!k && !!voceCatalogo(k.id).serie).slice(0, 16), chiesto = (k: Oggetto) => fabbroInsegna(s, voceCatalogo(k.id).posto ?? '', k.piu + 1); /* quello che la storia sta chiedendo sta davanti e brilla; a parità, quello che si ha addosso */ pezzi.sort((a, b) => +!!chiesto(b) - +!!chiesto(a)); nodo.append(el('p', 'spiega', t(pezzi.length ? 'fabbro.spiega' : 'fabbro.niente')));
      // quelli che la forgia non accetta restano spenti, con il motivo
      nodo.append(el('div', 'scelte', ...pezzi.map((k) => { const n = pezzo(k), q = preventivo(k); classe(n, 'spento', !q.si); classe(n, 'chiesto', !!chiesto(k)); if (su.has(k.uid)) n.append(el('small', 'addosso', t('fabbro.addosso'))); if (!q.si) n.title = t('motivo.' + q.motivo); else f.suggerisci(n, () => schedaOggetto(k, s)); n.addEventListener('click', () => { if (!q.si) return cx.avviso(t('motivo.' + q.motivo), 'cattivo'); f.nascondiScheda(); id = k.uid; fatto = null; disegna(); }); return n; }))); return;
    }
    f.suggerisci(incudine.querySelector('.pezzo') as HTMLElement, () => schedaOggetto(o, s)); nodo.append(el('h4', 'nome', tr(voceCatalogo(o.id).nome)));
    if (!p.si) { nodo.append(el('p', 'spiega', t('motivo.' + p.motivo)), bottone(t('fabbro.altro'), lascia, 'grande')); return; }
    const lezione = fabbroInsegna(s, voceCatalogo(o.id).posto ?? '', p.a); if (lezione) p = { ...p, riuscita: 1, riuscitaBase: 1, bonusAiuti: 0, bonusArdore: 0, bonusForgia: 0 }; // la storia: questo tentativo riesce sempre
    const [k, v] = forza(o), dopo = forza({ ...o, piu: p.a })[1];
    const lato1 = el('div', 'lato'), lato2 = el('div', 'lato'); lato1.append(...nodo.childNodes); nodo.append(lato1, lato2); // sul telefono di lato due colonne, altrove una sola
    lato1.append(gradi(p.da, p.a), el('div', 'passo', el('b', '', '+' + p.da), el('i', 'freccia'), el('b', 'dopo', '+' + p.a), v ? el('span', '', nomeForza(k) + ' ' + primaDopo(v, dopo)[0], el('i', 'freccia piccola'), el('b', 'su', primaDopo(v, dopo)[1])) : null));
    // la barra è fatta a pezzi: base, aiuti, Ardore
    const bar = el('div', 'riuscita', el('i', 'base'), el('i', 'da-aiuti'), el('i', 'da-ardore'), el('b', '', t('fabbro.riuscita', { p: perc(p.riuscita) }))), extra = p.riuscita - p.riuscitaBase, somma = p.bonusAiuti + p.bonusArdore + (p.bonusForgia ?? 0) || 1; bar.style.setProperty('--a', String(p.riuscitaBase)); bar.style.setProperty('--b', String(p.riuscitaBase + (extra * p.bonusAiuti) / somma)); bar.style.setProperty('--c', String(p.riuscitaBase + (extra * (p.bonusAiuti + p.bonusArdore)) / somma)); if (p.bonusForgia) { const i = el('i', 'da-sala'); i.style.cssText = `z-index:-2;transform:scaleX(${p.riuscita});background:linear-gradient(#e8e0ff,#8d7bd0 45%,#352a63)`; bar.append(i); } lato1.append(bar);
    if (extra > 0) lato1.append(el('small', 'somma', t('fabbro.base', { p: perc(p.riuscitaBase) }), p.bonusAiuti ? el('em', 'da-aiuti', `+${perc(p.bonusAiuti)} ${t('fabbro.da_aiuti')}`) : null, p.bonusArdore ? el('em', 'da-ardore', `+${perc(p.bonusArdore)} ${t('fabbro.ardore')}`) : null, p.bonusForgia ? colorata(el('em', 'da-sala', `+${perc(p.bonusForgia)} ${t('fabbro.da_sala')}`), '#c3b6ff') : null));
    if (p.da >= ARDORE_DAL_GRADO) { const n = o.ardore ?? 0, massimo = Math.round(ARDORE.massimo / ARDORE.perFallimento), riga = el('div', 'ardore', el('span', '', t('fabbro.ardore_nome')), el('i', 'fiamme', ...Array.from({ length: massimo }, (_, i) => el('u', i < n ? 'si' : ''))), el('b', '', '+' + perc(p.bonusArdore))); riga.title = t('fabbro.ardore_spiega', { p: perc(ARDORE.perFallimento) }); lato2.append(riga); }
    let basta = true; const costi = el('div', 'costi'), voce = (ic: HTMLElement, nome: string, ho: number, serve: number) => { const ok = ho >= serve; basta &&= ok; costi.append(el('div', 'costo' + (ok ? '' : ' manca'), ic, el('span', '', nome), el('b', '', num(serve)), el('small', '', t('fabbro.ne_hai', { n: num(ho) })))); };
    voce(copia(iconaOggetto('aurei', 1, 0, 48)), t('aurei_nome'), s.aurei, p.aurei); for (const m of p.materiali) if (!aiuti.includes(m.id)) voce(iconaDi(m.id, 0, 48), tr(voceCatalogo(m.id).nome) + (m.livelloMinimo && conta(m.id, m.livelloMinimo) < m.quanti ? ' · ' + t('ogg.livello', { n: m.livelloMinimo }).toLowerCase() : ''), conta(m.id, m.livelloMinimo), m.quanti);
    const aiuto = el('div', 'aiuti'); for (const a of AIUTI) { const ho = conta(a), si = aiuti.includes(a), v = voceCatalogo(a), b = el('button', 'aiuto' + (si ? ' si' : ''), iconaDi(a, 0, 48), el('span', '', tr(v.nome), el('small', '', t('fabbro.' + a))), el('b', '', ho ? 'x' + ho : t('fabbro.ne_hai', { n: 0 }))); b.disabled = lavoro || (!si && (!ho || !preventivo(o, [...aiuti, a]).si)); b.addEventListener('click', () => { aiuti = si ? aiuti.filter((z) => z !== a) : [...aiuti, a]; disegna(); }); aiuto.append(b); }
    lato2.append(costi, aiuto); lato1.append(el('p', 'promessa', insegna(), el('span', '', lezione ? t('fabbro.insegna') : p.seFallisce < p.da ? t('fabbro.se_fallisce', { n: p.seFallisce }) : t(p.riuscita >= 1 ? 'fabbro.sicuro' : 'fabbro.protetto', { n: p.da }))));
    const vai = bottone(t(lavoro ? 'fabbro.batte' : basta ? 'fabbro.potenzia' : p.materiali.every((m) => conta(m.id, m.livelloMinimo) >= m.quanti) ? 'fabbro.pochi_aurei' : 'motivo.materiali', { n: p.a }), () => {
      if (lavoro) return salta?.(); if (addosso() && !s.borsa.slice(0, CASELLE).includes(null)) return cx.avviso(t('motivo.borsa_piena'), 'cattivo'); const usati = [...aiuti], da = o.piu, t0 = performance.now(), fine = new Promise<void>((r) => { salta = () => { if (performance.now() - t0 > 350) r(); }; setTimeout(r, SUSPENSE); }); lavoro = true; fatto = null; cx.arch.forgia = { uid: o.uid, piu: da }; f.nascondiScheda(); disegna(); R.vai('batte');
      const posto = addosso(), batti = () => cx.operazione((op) => ({ t: 'potenzia', op, casella: casella(), aiuti: usati }), (e) => { if (posto && casella() >= 0) cx.invia({ t: 'indossa', casella: casella() }); void fine.then(() => { lavoro = false; cx.arch.forgia = null; cx.arch.sporco.add('borsa'); salta = null; if (e.ok) { const si = (e.dati as { riuscito: boolean }).riuscito, a = cerca()?.piu ?? da; fatto = { si, da, a, stat: k, prima: v, dopo: forza({ ...o, piu: a })[1], quando: performance.now() }; sopra = ''; if (cx.tocco && cx.imp.vibra) navigator.vibrate?.(si ? [20, 40, 70] : 40); } else R.vai('fermo'); aiuti = aiuti.filter((a) => conta(a) > 0); if (nodo.isConnected) disegna(); }); });
      if (!posto) return void batti(); const uid = o.uid, inizio = performance.now(), nella = () => cx.arch.stato?.borsa.findIndex((z) => z?.uid === uid) ?? -1; let perso = false;
      // si guarda da soli quando il pezzo arriva nella borsa, anche se intanto la finestra si chiude. Se la rete è lenta non si batte più, ma il pezzo torna addosso
      const guarda = () => { const c = nella(), passati = performance.now() - inizio; if (c >= 0) { clearInterval(giro); if (perso) cx.invia({ t: 'indossa', casella: c }); else batti(); } else if (passati > 30000) clearInterval(giro); else if (passati > 4000 && !perso) { perso = true; lavoro = false; cx.arch.forgia = null; salta = null; cx.avviso(t('motivo.riprova'), 'cattivo'); R.vai('fermo'); if (nodo.isConnected) disegna(); } }, giro = setInterval(guarda, 60); cx.invia({ t: 'togli', posto }); guarda();
    }, 'forte grande'); vai.disabled = !basta && !lavoro; classe(vai, 'attesa', lavoro); if (!basta && !lavoro) lato2.append(el('p', 'spiega dove', t('fabbro.dove_materiali'))); lato2.append(vai);
  }
  R.vai('fermo'); disegna(); return { larga: 420, nodo, aggiorna(c) { if (!lavoro && (c.has('borsa') || c.has('aurei') || c.has('indossato')) && firma() !== vista) disegna(); } };
};
