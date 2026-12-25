// Scambio diretto (docs/13.2): la richiesta, e la finestra a due con la borsa accanto. Sta sotto alle altre finestre: aprirne una la copre, non la annulla.
// Il server decide tutto: qui si chiede e si disegna l'ultima cosa che ha detto.
import type { Comando, Evento, IdEntita, LatoScambio, Oggetto, StatoScambio } from '@vaelora/protocol';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, copia, el, num, scrivi, t } from '../dom.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { nomeOggetto, schedaOggetto } from '../oggetti-ui.ts';
import { pezzo } from './borsa.ts';
import type { Finestre } from './telaio.ts';

type C = Omit<Extract<Comando, { t: 'scambio' }>, 't'>;
/** millisecondi: tanto basta premere un pezzo per leggere la sua scheda con il dito */ const TIENI = 350;
const FOGLIO = `
.f-scambio{--larga:860;left:50%;top:50%;transform:translate(-50%,-52%);animation:none;z-index:19}
.f-scambio .sc{display:grid;grid-template-columns:1fr 1fr;gap:10u 18u}
.sc-lato{display:grid;gap:7u;align-content:start;padding:9u;border:1.5u solid #57482f;outline:1.5u solid #000;background:#0f0a07}
.sc-lato.pronto{border-color:#7fe06a;box-shadow:inset 0 0 16u #7fe06a30}
.sc-lato h4{display:flex;justify-content:space-between;align-items:baseline;gap:8u;margin:0;font:600 16.5u Cinzel,serif;color:#f2d79a}.sc-lato h4 small{font:700 14.5u 'Alegreya Sans',sans-serif;color:#9fe08a}
.sc-posti{display:grid;grid-template-columns:repeat(10,1fr);gap:2u}.sc-posti>*{aspect-ratio:3/4;margin:0;min-width:0}.sc-posti .vano{border:1u solid #2c231a}.sc .pezzo{cursor:pointer;touch-action:pan-y}
.sc-aurei{display:flex;align-items:center;gap:7u;font-weight:700;font-size:17u;color:#ffdf8a;font-variant-numeric:lining-nums}.sc-aurei .ic{width:26u;height:26u}
.sc-aurei input{width:100%;min-width:0;height:34u;padding:0 9u;font:700 17u 'Alegreya Sans',sans-serif;color:#ffdf8a;background:#17110c;border:1.5u solid #6e5a38;pointer-events:auto;user-select:text;-webkit-user-select:text}
.sc-borsa{grid-column:1/3;display:grid;gap:6u;min-height:0}.sc-borsa .sc-mie{display:grid;grid-template-columns:repeat(auto-fill,minmax(48u,1fr));gap:3u;grid-auto-rows:max-content;max-height:190u;overflow:auto;padding:4u;background:#0a0705;border:1.5u solid #57482f}.sc-mie .pezzo{aspect-ratio:3/4;margin:0}
.sc-tolti{grid-column:1/3;display:flex;align-items:center;gap:8u;padding:6u 9u;border:1.5u solid #ff7a4a;background:#3a120870;color:#ffc9b0;font-weight:700;font-size:16u}.sc-tolti .pezzo{width:34u;height:46u;flex:none;margin:0}
.sc-tolti[hidden]{display:none!important}
.sc-fondo{grid-column:1/3;display:flex;align-items:center;gap:10u}.sc-fondo .bt.grande{width:auto;min-width:250u;flex:none}.sc-fondo p{flex:1;margin:0;font-size:16u;font-weight:700;color:#ffcf8a}
.sc-chiede{z-index:18;pointer-events:auto}
.tocco .f-scambio{transform:none}
.tocco:not(.verticale) .f-scambio .sc{grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto auto;height:100%;gap:8u 10u}.tocco:not(.verticale) .sc-borsa{grid-column:1;grid-row:1;grid-template-rows:auto minmax(0,1fr)}.tocco:not(.verticale) .sc-mie{max-height:none!important}.tocco:not(.verticale) .sc-fondo,.tocco:not(.verticale) .sc-tolti{grid-column:1/4}
.tocco .f-scambio .corpo{min-height:0;height:100%}.tocco:not(.verticale) .sc-posti{grid-template-columns:repeat(7,1fr)}.tocco:not(.verticale) .sc-tolti{padding:1u 9u;font-size:15u}.tocco:not(.verticale) .sc-tolti .pezzo{width:26u;height:32u}.tocco:not(.verticale) .sc-borsa small{display:none}.tocco:not(.verticale) .sc-borsa{grid-template-rows:minmax(0,1fr)!important}.tocco:not(.verticale) .f-scambio .sc{gap:5u 10u}.tocco:not(.verticale) .sc-posti>*{aspect-ratio:1}
.tocco .sc-posti .pezzo .piu{font-size:11.5u;padding:0 3u 1u 2u}.tocco .sc-posti .pezzo:has(>.piu)>.ic{inset:3u 1u 0;height:calc(100% - 3u)}
.tocco .sc-aurei input{height:max(44px,40u);font-size:max(16px,17u)}.tocco .sc-lato{padding:6u}.tocco .sc-borsa .sc-mie{grid-template-columns:repeat(auto-fill,minmax(max(44px,44u),1fr));align-content:start}
.verticale .f-scambio .sc{grid-template-rows:auto auto minmax(0,1fr) auto;height:100%;gap:8u}.verticale .sc-posti{grid-template-columns:repeat(4,1fr)}.verticale .sc-posti>*{aspect-ratio:1}.verticale .sc-borsa{grid-template-rows:auto minmax(0,1fr)}.verticale .sc-borsa .sc-mie{max-height:none}.verticale .sc-fondo{flex-wrap:wrap}.verticale .sc-fondo p{flex-basis:100%}.verticale .sc-fondo .bt{flex:1;white-space:normal}
.sc-quanti{width:120u;height:44u;text-align:center;font:700 20u 'Alegreya Sans',sans-serif;color:#ffe2a0;background:#17110c;border:1.5u solid #6e5a38;user-select:text;-webkit-user-select:text}`;

export function creaScambi(cx: Contesto, f: Finestre) {
  if (!document.getElementById('stile-scambio')) { const s = document.createElement('style'); s.id = 'stile-scambio'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); }
  const chiede = el('div', 'invito targa sc-chiede'); cx.radice.append(chiede);
  let s: StatoScambio | null = null, liberoA = 0, q: ReturnType<typeof monta> | null = null, visto: unknown = null;
  const invia = (c: C) => cx.invia({ t: 'scambio', ...c }), via = () => classe(chiede, 'si', false);

  /** un pezzo da toccare: col mouse la scheda viene da sola, col dito si tiene premuto */
  function voce(o: Oggetto, tocca: () => void) {
    const k = pezzo(o), scheda = () => schedaOggetto(o, cx.arch.stato); k.title = nomeOggetto(o); f.suggerisci(k, scheda); let tenuto = false, orologio = 0;
    if (cx.tocco) { k.addEventListener('pointerdown', () => { tenuto = false; orologio = window.setTimeout(() => { tenuto = true; f.mostraScheda(scheda(), k.getBoundingClientRect(), true); }, TIENI); }); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) k.addEventListener(e, () => clearTimeout(orologio)); }
    k.addEventListener('click', () => { if (tenuto) return; f.nascondiScheda(); tocca(); }); return k;
  }
  function metti(o: Oggetto) {
    if (o.bloccato) return cx.avviso(t('motivo.bloccato'), 'cattivo'); const casella = () => cx.arch.stato!.borsa.findIndex((x) => x?.uid === o.uid); if (o.quanti === 1) return invia({ azione: 'metti', casella: casella() });
    const q = el('input', 'sc-quanti'); Object.assign(q, { type: 'number', min: '1', max: String(o.quanti), value: String(o.quanti), inputMode: 'numeric' });
    const fine = f.domanda(el('p', '', t('scambio.quanti', { nome: nomeOggetto(o) })), q, el('div', 'due', bottone(t('no'), () => fine()), bottone(t('scambio.offri'), () => { const k = Math.max(1, Math.min(o.quanti, Math.round(+q.value) || 1)); fine(); invia({ azione: 'metti', casella: casella(), quanti: k }); }, 'forte')));
  }
  /** Le parti fisse della finestra: si riempiono da capo a ogni notizia, ma il campo degli Aurei resta lo stesso, così chi sta scrivendo vede comunque quello che fa l'altro. */
  function monta() {
    const x = el('button', 'tondo chiudi', copia(simbolo('chiudi'))), titolo = el('h3'), campo = el('input'), suoi = el('b'), mie = el('div', 'sc-mie'), tolti = el('div', 'sc-tolti'), frase = el('p'), soldi = () => copia(iconaOggetto('aurei', 1, 0, 40));
    x.title = t('scambio.annulla'); x.addEventListener('click', () => invia({ azione: 'annulla' })); Object.assign(campo, { type: 'text', inputMode: 'numeric', placeholder: t('scambio.offri_aurei'), ariaLabel: t('scambio.offri_aurei') });
    campo.addEventListener('change', () => { const k = Math.min(Number(campo.value.replace(/\D/g, '')) || 0, cx.arch.stato!.aurei); if (k !== s?.io.aurei) invia({ azione: 'aurei', aurei: k }); }); campo.addEventListener('focus', () => campo.select()); campo.addEventListener('blur', () => requestAnimationFrame(disegna)); campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.stopPropagation(); campo.blur(); } });
    const lato = (chi: string, aurei: HTMLElement) => { const dice = el('small'), posti = el('div', 'sc-posti'); return { n: el('div', 'sc-lato', el('h4', '', el('span', '', chi), dice), posti, el('div', 'sc-aurei', soldi(), aurei)), dice, posti }; }, io = lato(t('scambio.tu_dai'), campo), altro = lato(t('scambio.ricevi'), suoi);
    const avanti = bottone('', () => { if (s) invia({ azione: s.io.pronto && s.altro.pronto ? 'conferma' : 'pronto', versione: s.versione }); }, 'forte grande');
    const n = el('section', 'finestra f-scambio', el('header', '', titolo, x), el('div', 'corpo', el('div', 'sc', io.n, altro.n, tolti, el('div', 'sc-borsa', el('small', '', t('scambio.metti')), mie), el('div', 'sc-fondo', frase, bottone(t('scambio.annulla'), () => invia({ azione: 'annulla' })), avanti)))); cx.radice.append(n);
    return { n, titolo, campo, suoi, mie, tolti, frase, avanti, io, altro };
  }
  function riempi(d: { n: HTMLElement; dice: HTMLElement; posti: HTMLElement }, l: LatoScambio, mio: boolean) {
    classe(d.n, 'pronto', l.pronto); scrivi(d.dice, l.conferma ? t(mio ? 'scambio.confermato' : 'scambio.altro_conferma') : l.pronto ? t(mio ? 'scambio.bloccata' : 'scambio.altro_bloccata') : '');
    d.posti.replaceChildren(...l.caselle.map((o) => (o ? voce(o, () => { if (mio) invia({ azione: 'togli', uid: o.uid }); }) : el('i', 'vano'))));
  }
  function disegna() {
    if (!s || !cx.arch.stato) return; const borsa = cx.arch.stato.borsa, messi = new Set(s.io.caselle.map((o) => o?.uid)), nome = s.con.nome; q ??= monta(); f.nascondiScheda(true);
    scrivi(q.titolo, t('scambio.titolo', { nome })); riempi(q.io, s.io, true); riempi(q.altro, s.altro, false); if (document.activeElement !== q.campo) q.campo.value = s.io.aurei ? num(s.io.aurei) : ''; scrivi(q.suoi, num(s.altro.aurei));
    q.tolti.hidden = !s.tolti.length; q.tolti.replaceChildren(el('span', '', t('scambio.tolto', { nome })), ...s.tolti.map((o) => voce(o, () => {})));
    const alto = q.mie.scrollTop; q.mie.replaceChildren(...borsa.flatMap((o) => { if (!o) return []; const k = voce(o, () => metti(o)); if (o.bloccato || messi.has(o.uid)) k.classList.add('spento'); return [k]; })); q.mie.scrollTop = alto; visto = borsa; conto();
  }
  /** i secondi di blocco dopo ogni modifica, e che cosa si può fare adesso */
  function conto() {
    if (!s || !q) return; const { avanti, frase: scritta } = q; const manca = Math.max(0, liberoA - cx.arch.ora), due = s.io.pronto && s.altro.pronto, nome = s.con.nome;
    scrivi(avanti, t(due ? 'scambio.conferma' : 'scambio.pronto')); const fermo = manca > 0 || s.io.conferma || (s.io.pronto && !due); if (avanti.disabled !== fermo) avanti.disabled = fermo;
    scrivi(scritta, manca > 0 && s.versione > 1 ? t('scambio.attesa', { n: Math.ceil(manca) }) : s.io.conferma || (s.io.pronto && !due) ? t('scambio.aspetta_altro', { nome }) : '');
  }
  function chiudi() { s = null; q?.n.remove(); q = null; f.nascondiScheda(); }

  return {
    /** dalla finestra del gruppo, o da chi si ha davanti */ chiedi: (chi: IdEntita) => invia({ azione: 'chiedi', chi }),
    evento(e: Evento) {
      if (e.t === 'benvenuto') { chiudi(); via(); return; } if (e.t !== 'scambio') return;
      if (e.scambio) { s = e.scambio; liberoA = cx.arch.ora + s.attesa; via(); if (cx.tocco) cx.chiudi(); disegna(); }
      else if (e.invito) { const { da, nome } = e.invito, r = (azione: 'accetta' | 'rifiuta') => () => { via(); invia({ azione, chi: da }); }; chiede.replaceChildren(el('p', '', t('scambio.ti_chiede', { nome })), bottone(t('scambio.accetta'), r('accetta'), 'forte'), bottone(t('scambio.rifiuta'), r('rifiuta'))); classe(chiede, 'si', true); }
      else if (e.fine) { chiudi(); cx.avviso(t(e.fine === 'fatto' ? 'scambio.fatto' : e.motivo ?? 'scambio.annullato'), e.fine === 'fatto' ? 'buono' : 'normale'); }
    },
    ogni() { if (!s) return; if (cx.arch.stato?.borsa !== visto) disegna(); else conto(); },
  };
}
