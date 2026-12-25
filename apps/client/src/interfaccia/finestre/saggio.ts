// Il Saggio (docs/03.3): tre libri qualsiasi per uno a scelta. Si toccano i libri da dare, poi l'abilità che si vuole.
import type { Comando, Oggetto } from '@vaelora/protocol';
import { DATI, voceCatalogo } from '@vaelora/shared';
import { bottone, classe, copia, el, t, tr } from '../dom.ts';
import { iconaAbilita } from '../icone-abilita.ts';
import { nomeOggetto } from '../oggetti-ui.ts';
import { pezzo } from './borsa.ts';
import type { Costruttore } from './telaio.ts';

const QUANTI = DATI.regole.abilita.saggio.libriDati;
export const saggio: Costruttore = (cx, f) => {
  const nodo = el('div', 'saggio'); /** caselle della borsa, una per libro: la stessa pila può tornare più volte */ let dati: number[] = [], voluta: string | null = null;
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const libri = s.borsa.flatMap((o, i) => (o && voceCatalogo(o.id).abilita && !o.bloccato ? [{ o, i }] : [])), usati = (i: number) => dati.filter((k) => k === i).length;
    dati = dati.filter((i, n) => { const o = s.borsa[i]; return !!o && !!voceCatalogo(o.id).abilita && !o.bloccato && dati.slice(0, n).filter((k) => k === i).length < o.quanti; });
    const tavolo = el('div', 'tavolo', ...Array.from({ length: QUANTI }, (_, n) => { const i = dati[n], o = i === undefined ? null : s.borsa[i], c = el('button', 'posto-l', o ? pezzo({ ...o, quanti: 1 }) : null); c.addEventListener('click', () => { if (i !== undefined) { dati.splice(n, 1); disegna(); } }); return c; }), el('i', 'freccia-l', '➜'), el('div', 'posto-l voluto', voluta ? el('div', 'libro-voluto', pezzo({ uid: 'voluto', id: 'libro_' + voluta, quanti: 1 } as Oggetto), copia(iconaAbilita(voluta))) : el('i', 'domanda-l', '?')));
    const pila = el('div', 'scelte pila', ...libri.map(({ o, i }) => { const resta = o.quanti - usati(i), n = pezzo({ ...o, quanti: resta }); n.title = nomeOggetto(o); classe(n, 'spento', resta <= 0); n.addEventListener('click', () => { if (resta > 0 && dati.length < QUANTI) { dati.push(i); disegna(); } }); return n; }));
    // si sceglie tra le abilità delle proprie Vie: gli altri libri si vendono o si scambiano
    const cl = DATI.classi.classi.find((c) => c.id === s.classe)!, vie = cl.dottrine.map((d) => el('div', 'via-l', el('small', '', tr(d.nome)), ...d.abilita.map((a) => { const b = el('div', 'casella ferma', copia(iconaAbilita(a.id)), el('div', 'bordo')), r = el('button', 'scelta-l' + (voluta === a.id ? ' si' : ''), b, el('span', '', tr(a.nome))); r.setAttribute('aria-pressed', String(voluta === a.id)); r.addEventListener('click', () => { voluta = a.id; disegna(); }); return r; })));
    const manca = QUANTI - dati.length, tutti = libri.reduce((n, l) => n + l.o.quanti, 0), nome = voluta && cl.dottrine.flatMap((d) => d.abilita as readonly { id: string; nome: string }[]).find((a) => a.id === voluta)?.nome, b = bottone(manca > 0 ? (tutti >= QUANTI ? t('saggio.tocca') : tutti === QUANTI - 1 ? t('saggio.manca_uno') : t('saggio.mancano', { n: QUANTI - tutti })) : nome ? t('saggio.scambia', { nome: tr(nome) }) : t('saggio.scegli'), () => cx.operazione((op) => ({ t: 'saggio', op, azione: 'libri', caselle: dati, abilita: voluta! }) as Comando, (e) => { if (e.ok) { cx.avviso(t('saggio.fatto', { nome: tr(voceCatalogo((e.dati as { id: string }).id).nome) }), 'buono'); dati = []; disegna(); } }), 'forte grande'); b.disabled = !voluta || dati.length < QUANTI;
    nodo.replaceChildren(el('div', 'dai', el('p', 'spiega', t('saggio.spiega', { n: QUANTI })), tavolo, el('div', 'capo', el('span', '', t('saggio.tuoi'))), libri.length ? pila : el('p', 'spiega', t('saggio.nessuno'))), el('div', 'prendi', el('div', 'capo', el('span', '', t('saggio.quale'))), el('div', 'due-vie', ...vie)), b);
  }
  disegna(); void f; return { titolo: t('png.saggio'), larga: 500, nodo, aggiorna(c) { if (c.has('borsa')) disegna(); } };
};
