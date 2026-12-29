// Mostrare in chat un oggetto con la sua scheda, il posto in cui si è, il gruppo o un mostro (docs/16.1).
// Nel testo resta il nome tra parentesi quadre: chi legge lo vede come un pulsante, e dove la cosa non arriva si legge lo stesso.
import type { Comando, CosaMostrata, Oggetto } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Contesto } from './contesto.ts';
import { bottone, el, t, tr } from './dom.ts';
import type { Finestre } from './finestre/telaio.ts';
import { scegliGesto } from './gesti.ts';
import { coloreRarita, iconaDi, nomeOggetto, schedaOggetto } from './oggetti-ui.ts';
import { misure } from './misure.ts';

const FOGLIO = `
.scrivi .piu-chat{width:28u;flex:none;border-left:1u solid #57493a;font:600 19u/1 Cinzel,serif;color:#e8c98a}.tocco .scrivi .piu-chat{width:44px;height:44px;margin:-1px 0}.righe .cosa-m{display:inline;padding:0 2u;font-weight:700;color:#8fd0ff;pointer-events:auto;cursor:pointer;text-align:left}.righe .cosa-m::before{content:'['}.righe .cosa-m::after{content:']'}.righe .cosa-m:hover{text-decoration:underline}
.scelte-m{display:grid;gap:7u;width:min(320u,100%)}.scelte-m .bt{width:100%;min-height:max(44px,38u);height:auto;white-space:normal}@media (max-height:480px){.tocco .scelte-m{grid-template-columns:1fr 1fr;width:100%}.tocco .scelte-m .bt:last-child:nth-child(odd){grid-column:1/-1}}.oggetti-m{display:grid;grid-template-columns:repeat(auto-fill,minmax(max(48px,50u),1fr));gap:5u;width:min(360u,100%);max-height:46vh;overflow:auto}.vi .oggetti-m button{position:relative;aspect-ratio:1;padding:3u;border:1.5u solid var(--rar,#57482f);background:#0a0806}.oggetti-m canvas{width:100%;height:100%}`;
type Mostra = NonNullable<Extract<Comando, { t: 'chat' }>['mostra']>;
let finestre: Finestre | null = null, scrivi: (tag: string) => void = () => {}, pronta: { tag: string; mostra: Mostra } | null = null;
export function creaMostra(f: Finestre) { finestre = f; if (document.getElementById('stile-mostra')) return; const s = document.createElement('style'); s.id = 'stile-mostra'; s.textContent = misure(FOGLIO); document.head.append(s); }
/** la chat dice come si aggiunge un pezzo a quello che si sta scrivendo */ export const preparaMostra = (f: (tag: string) => void) => { scrivi = f; };
function metti(nome: string, mostra: Mostra) { pronta = { tag: `[${nome.replace(/[[\]]/g, '')}]`, mostra }; scrivi(pronta.tag); }
export const mostraOggetto = (o: Oggetto) => metti(nomeOggetto(o), { cosa: 'oggetto', uid: o.uid });
/** quello che va col messaggio, se il nome è ancora nel testo */ export function mostrata(testo: string): { mostra?: Mostra } { const p = pronta; pronta = null; return p && testo.includes(p.tag) ? { mostra: p.mostra } : {}; }

/** sul telefono la chat aperta sta davanti a tutto: prima si chiude */ const libera = (cx: Contesto) => { if (cx.tocco) (document.activeElement as HTMLElement | null)?.blur(); };
/** il pulsante + accanto a dove si scrive */
export function scegliMostra(cx: Contesto, mira: number | null) {
  const f = finestre!, s = cx.arch.stato; if (!s) return; libera(cx); const m = mira === null ? undefined : cx.arch.enti.get(mira), mostro = m?.e.tipo === 'mostro' ? m.e : null, voce = (testo: string, fai: () => void) => bottone(testo, () => { via(); fai(); });
  const via = f.domanda(el('p', '', t('chat.che_mostri')), el('div', 'scelte-m', voce(t('chat.un_oggetto'), () => oggetti(cx)), voce(t('chat.dove_sono'), () => metti(t('chat.tag_posto'), { cosa: 'posizione' })), cx.arch.gruppo ? voce(t('chat.mio_gruppo'), () => metti(t('chat.tag_gruppo'), { cosa: 'gruppo' })) : null, mostro ? voce(t('chat.mio_mostro', { nome: tr(mostro.nome), n: mostro.livello }), () => metti(tr(mostro.nome), { cosa: 'mostro', chi: mira! })) : null, voce(t('gesto.fai'), () => scegliGesto(cx, f))), bottone(t('no'), () => via()));
}
function oggetti(cx: Contesto) {
  const s = cx.arch.stato!, tutti = [...Object.values(s.indossato), ...s.borsa].filter((o): o is Oggetto => !!o), via = finestre!.domanda(el('p', '', t(tutti.length ? 'chat.un_oggetto' : 'chat.nessun_oggetto')), el('div', 'oggetti-m scorre', ...tutti.map((o) => { const b = el('button', '', iconaDi(o.id, o.piu, 64)); b.title = nomeOggetto(o); b.style.setProperty('--rar', coloreRarita(o)); b.addEventListener('click', () => { via(); mostraOggetto(o); }); return b; })), bottone(t('no'), () => via()));
}

/** Il testo con la cosa al posto delle parentesi quadre: il suo nome lo dice la lingua di chi legge. */
export function conMostra(cx: Contesto, testo: string, q?: CosaMostrata): (string | HTMLElement)[] {
  if (!q) return [testo]; const c = /\[[^[\]]+\]/.exec(testo), nodo = el('span', 'cosa-m');
  const vai = (d: { mappa: string; x: number; z: number }, nome: string) => () => { const f = finestre!; if (d.mappa !== cx.arch.mappa) return cx.avviso(t('chat.altra_mappa')); const via = f.domanda(el('p', '', nome), el('div', 'due', bottone(t('no'), () => via()), bottone(t('chat.vai'), () => { via(); cx.chiudi(); cx.azione({ a: 'vai', x: d.x, z: d.z }); cx.avviso(t('missioni.vado', { nome })); }, 'forte'))); };
  let fai = () => {};
  if (q.oggetto) { const o = q.oggetto; nodo.textContent = nomeOggetto(o); nodo.style.color = coloreRarita(o); fai = () => finestre!.mostraScheda(schedaOggetto(o, cx.arch.stato, { prezzo: '' }), nodo.getBoundingClientRect(), true); }
  else if (q.posto) { nodo.textContent = t('chat.posto', { x: q.posto.x, z: q.posto.z }); fai = vai(q.posto, t('chat.quel_posto')); }
  else if (q.mostro) { nodo.textContent = t('chat.mio_mostro', { nome: tr(q.mostro.nome), n: q.mostro.livello }); fai = vai(q.mostro, tr(q.mostro.nome)); }
  else if (q.gruppo) { const g = q.gruppo; nodo.textContent = t('chat.gruppo', { nome: g.nome, n: g.membri, su: DATI.gruppo.massimoGiocatori }); fai = () => { if (cx.arch.gruppo || g.capo === cx.arch.io) return; const via = finestre!.domanda(el('p', '', nodo.textContent!), el('div', 'due', bottone(t('no'), () => via()), bottone(t('chat.chiedi_entrare'), () => { via(); cx.invia({ t: 'cerca', azione: 'chiedi', chi: g.capo }); }, 'forte'))); }; }
  else return [testo];
  nodo.addEventListener('click', (e) => { e.stopPropagation(); libera(cx); fai(); }); return c ? [testo.slice(0, c.index), nodo, testo.slice(c.index + c[0].length)] : [testo + ' ', nodo];
}
