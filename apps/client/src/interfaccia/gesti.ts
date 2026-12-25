// I gesti (docs/16.1): si scelgono dal pulsante accanto alla chat, o toccando un giocatore vicino per quelli in due. Il corpo lo muove chi disegna il mondo; qui c'è la scelta, la richiesta e la riga in chat.
import type { Evento } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Contesto } from './contesto.ts';
import { bottone, classe, el, t } from './dom.ts';
import type { Finestre } from './finestre/telaio.ts';

const GESTI: readonly { id: string; coppia?: boolean }[] = DATI.sociale.gesti.elenco;
/** come nella simulazione: metri a cui si sta per un gesto in due, secondi che vale una richiesta */ const PORTATA = 3, INVITO = 60;
const FOGLIO = `.gesti-g{display:grid;grid-template-columns:1fr 1fr;gap:7u;width:min(360u,100%)}.gesti-g .bt{width:100%;min-height:max(44px,38u);height:auto;white-space:normal}.gesti-g p{grid-column:1/3;margin:4u 0 0;font-size:16u;color:#d8ccb0}`;
const distanza = (cx: Contesto, id: number) => { const io = cx.arch.enti.get(cx.arch.io), n = cx.arch.enti.get(id); return io && n ? Math.hypot(n.x - io.x, n.z - io.z) : Infinity; };
/** il giocatore con cui si può fare un gesto in due: quello scelto, o il più vicino */
export const compagnoVicino = (cx: Contesto, id?: number): { id: number; nome: string } | null => { const v = [...cx.arch.enti].filter(([k, n]) => n.e.tipo === 'giocatore' && k !== cx.arch.io && (id === undefined || k === id) && distanza(cx, k) <= PORTATA).sort(([a], [b]) => distanza(cx, a) - distanza(cx, b))[0]; return v ? { id: v[0], nome: v[1].e.nome } : null; };

export function scegliGesto(cx: Contesto, f: Finestre, con = compagnoVicino(cx), soloInDue = false) {
  const seduto = !!cx.arch.enti.get(cx.arch.io)?.e.seduto, voce = (g: { id: string; coppia?: boolean }) => bottone(t(g.id === 'seduto' && seduto ? 'gesto.alzati' : 'gesto.' + g.id), () => { via(); cx.chiudi(); cx.invia({ t: 'gesto', id: g.id, ...(g.coppia && con && { con: con.id }) }); });
  const soli = soloInDue ? [] : GESTI.filter((g) => !g.coppia).map(voce), due = con ? GESTI.filter((g) => g.coppia).map(voce) : [];
  const via = f.domanda(el('p', '', t('gesto.quale')), el('div', 'gesti-g', ...soli, el('p', '', con ? t('gesto.con', { nome: con.nome }) : t('gesto.in_due')), ...due), bottone(t('no'), () => via()));
}
/** la riga in chat: chi fa che cosa */ export const rigaGesto = (cx: Contesto, e: Extract<Evento, { t: 'gesto' }>): string | null => { const a = cx.arch.enti.get(e.chi)?.e.nome, b = e.con === undefined ? '' : cx.arch.enti.get(e.con)?.e.nome; return a && b !== undefined ? t('gesto.fa_' + e.id, { nome: a, con: b }) : null; };

export function creaGesti(cx: Contesto) {
  if (!document.getElementById('stile-gesti')) { const s = document.createElement('style'); s.id = 'stile-gesti'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); }
  const n = el('div', 'invito targa amicizia'); cx.radice.append(n); let fino = 0; const via = () => { fino = 0; classe(n, 'si', false); };
  return {
    evento(e: Evento) { if (e.t === 'benvenuto') return via(); if (e.t !== 'gesto_invito') return; fino = cx.arch.ora + INVITO; n.replaceChildren(el('p', '', t('gesto.vuole_' + e.id, { nome: e.nome })), bottone(t('gesto.va_bene'), () => { via(); cx.invia({ t: 'gesto', id: e.id, con: e.da }); }, 'forte'), bottone(t('no'), via)); classe(n, 'si', true); },
    ogni() { if (fino && cx.arch.ora > fino) via(); },
  };
}
