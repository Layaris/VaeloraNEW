// Duello accettato (docs/11.3): la sfida che arriva, quanti Aurei scommettere, e la striscia con i round mentre ci si batte.
// La striscia la vede anche chi guarda; "Mi arrendo" solo chi combatte.
import type { Evento, IdEntita, StatoDuello } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, el, num, scrivi, t } from '../dom.ts';
import type { Finestre } from './telaio.ts';

const MASSIMA = DATI.regole.pvp.duello.scommessaMassima, SERVONO = Math.floor(DATI.regole.pvp.duello.round / 2) + 1;
/** secondi in cui resta scritto chi ha vinto */ const RESTA = 5;
const FOGLIO = `
.verticale .membro.vicino{flex-wrap:nowrap;gap:6u}.verticale .membro.vicino .chi{flex:1 1 60u}.membro.vicino .bt{flex:none}.verticale .membro.vicino .bt{padding:0 6u!important;font-size:15u!important}
.sfida{z-index:18;pointer-events:auto}
.duello{position:absolute;z-index:17;left:50%;top:calc(118u + var(--st));transform:translateX(-50%);display:none;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:4u 14u;min-width:380u;padding:9u 16u;background:#120d0ae8;background-clip:padding-box;pointer-events:none;text-shadow:0 1u 3u #000}
.duello.si{display:grid}.duello .nome{font:600 17u Cinzel,serif;color:#f2d79a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.duello .nome.b{text-align:right}
.duello .mezzo{font:600 19u Cinzel,serif;color:#fff3d0;text-align:center;white-space:nowrap}.duello.corso .mezzo{color:#ff9a5a}
.duello .vinti{display:flex;gap:6u}.duello .vinti.b{justify-content:flex-end}.duello .vinti i{width:15u;height:15u;transform:rotate(45deg);border:1.5u solid #8a6a34;background:#0c0806}.duello .vinti i.si{background:radial-gradient(circle at 35% 30%,#fff4c4,#d9a441 55%,#8a4a10);box-shadow:0 0 9u #ffb84a90}
.duello .posta{font-size:14.5u;font-weight:700;color:#ffdf8a;text-align:center;white-space:nowrap}.duello .bt{grid-column:1/4;justify-self:center;pointer-events:auto}
.duello.finito .mezzo{grid-column:1/4;font-size:22u}.duello.finito :is(.nome,.vinti){display:none}.duello.finito .posta{grid-column:1/4}.duello.vinto .mezzo{color:#9fe08a}.duello.perso .mezzo{color:#ff9a7a}
.tocco .duello{grid-template-columns:repeat(4,minmax(0,1fr));gap:2u 6u;padding:7u 12u 8u;width:214u;min-width:0;top:calc(66u + var(--st))}
.tocco .duello .nome{grid-area:1/1/2/3;font-size:15u}.tocco .duello .nome.b{grid-area:1/3/2/5}.tocco .duello .vinti{grid-area:2/1/3/2}.tocco .duello .vinti.b{grid-area:2/4/3/5}.tocco .duello .mezzo{grid-area:2/2/3/4;font-size:17u}.tocco .duello .posta{grid-area:3/1/4/5;font-size:14u}.tocco .duello .bt{grid-area:4/1/5/5;width:auto;min-width:120u}
.tocco .duello.finito .mezzo{grid-area:1/1/2/5;font-size:18u;white-space:normal}.tocco .duello .vinti i{width:12u;height:12u;margin:2u}.tocco .duello .vinti{gap:3u}
.verticale .duello{top:calc(278u + var(--st));left:12u;transform:none;width:312u;padding:5u 12u}.verticale .duello .posta{grid-area:3/1/4/4;text-align:left}.verticale .duello .bt{grid-area:3/4/4/5;min-width:0;justify-self:end}.verticale .duello .posta:last-child,.verticale .duello.finito .posta{grid-area:3/1/4/5;text-align:center}`;

/** Chiede quanti Aurei scommettere e manda la sfida: la usano la finestra del gruppo e chi ha davanti un giocatore. */
export function sfida(cx: Contesto, f: Finestre, chi: IdEntita, nome: string) {
  const ho = Math.min(MASSIMA, cx.arch.stato?.aurei ?? 0), q = el('input', 'sc-quanti'); Object.assign(q, { type: 'number', min: '0', max: String(ho), value: '0', inputMode: 'numeric' });
  const fine = f.domanda(el('p', '', t('duello.quanto', { nome })), q, el('div', 'due', bottone(t('no'), () => fine()), bottone(t('duello.proponi'), () => { const scommessa = Math.max(0, Math.min(ho, Math.round(+q.value) || 0)); fine(); cx.invia({ t: 'duello', azione: 'proponi', chi, scommessa }); }, 'forte')));
}
export function creaDuelli(cx: Contesto, f: Finestre) {
  if (!document.getElementById('stile-duello')) { const s = document.createElement('style'); s.id = 'stile-duello'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); }
  const arriva = el('div', 'invito targa sfida'), n = el('div', 'duello targa'), nomi = [el('span', 'nome'), el('span', 'nome b')], vinti = [0, 1].map((k) => el('div', 'vinti' + (k ? ' b' : ''), ...Array.from({ length: SERVONO }, () => el('i')))), mezzo = el('div', 'mezzo'), posta = el('div', 'posta'),
    resa = bottone(t('duello.resa'), () => f.chiedi(t('duello.resa_sicuro'), t('duello.resa'), () => cx.invia({ t: 'duello', azione: 'resa' })), 'piccolo');
  n.append(nomi[0], mezzo, nomi[1], vinti[0], posta, vinti[1], resa); cx.radice.append(n, arriva); let d: StatoDuello | null = null, fino = 0;
  const via = () => classe(arriva, 'si', false), mio = (q: StatoDuello) => q.a.id === cx.arch.io || q.b.id === cx.arch.io;
  function togli() { d = null; classe(n, 'si', false); }
  function disegna(q: StatoDuello) {
    if (d && mio(d) && !mio(q)) return; d = q; const finito = q.fase === 'finito', io = mio(q), ho = q.vince === cx.arch.io; fino = finito ? cx.arch.ora + RESTA : Infinity; if (io) via();
    // chi combatte si vede sempre a sinistra
    const [p, s] = q.b.id === cx.arch.io ? [q.b, q.a] : [q.a, q.b]; [p, s].forEach((l, k) => { scrivi(nomi[k], l.nome); [...vinti[k].children].forEach((i, j) => classe(i as HTMLElement, 'si', j < l.vinti)); });
    for (const [c, si] of [['si', true], ['finito', finito], ['corso', q.fase === 'round'], ['vinto', finito && io && ho], ['perso', finito && io && !ho]] as const) classe(n, c, si); resa.hidden = !io || finito;
    scrivi(posta, finito && io ? (q.scommessa ? t(ho ? 'duello.guadagno' : 'duello.perdita', { n: num(q.scommessa) }) : '') : q.scommessa ? t('duello.posta', { n: num(q.scommessa) }) : '');
    if (finito) scrivi(mezzo, io ? t(ho ? 'duello.vinto' : 'duello.perso') : t('duello.vince', { nome: (q.vince === q.a.id ? q.a : q.b).nome })); conto();
  }
  function conto() { if (!d || d.fase === 'finito') return; const manca = Math.ceil(d.iniziaA - cx.arch.ora); scrivi(mezzo, d.fase === 'pronti' && manca > 0 ? `${t('duello.pronti')} ${manca}` : cx.arch.ora - d.iniziaA < 1 ? t('duello.via') : t('duello.round', { n: d.round })); }

  return {
    evento(e: Evento) {
      if (e.t === 'benvenuto') { togli(); via(); return; } if (e.t !== 'duello') return; if (e.duello) return disegna(e.duello); if (!e.invito) return;
      const { da, nome, livello, scommessa } = e.invito, r = (azione: 'accetta' | 'rifiuta') => () => { via(); cx.invia({ t: 'duello', azione, chi: da }); };
      arriva.replaceChildren(el('p', '', t('duello.ti_sfida', { nome, livello }), el('br'), el('b', '', scommessa ? t('duello.posta', { n: num(scommessa) }) : t('duello.senza_posta'))), bottone(t('duello.accetta'), r('accetta'), 'forte'), bottone(t('duello.rifiuta'), r('rifiuta'))); classe(arriva, 'si', true);
    },
    ogni() { if (!d) return; if (cx.arch.ora > fino || !cx.arch.enti.has(d.a.id) && !cx.arch.enti.has(d.b.id)) togli(); else conto(); },
  };
}
