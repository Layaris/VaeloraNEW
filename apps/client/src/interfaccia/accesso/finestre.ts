// Le finestre che esistono solo in rete: canali (docs/21.8), conto (docs/21.11), una persona da ignorare o segnalare (docs/16.4).
import type { PercheSegnala } from '@vaelora/protocol';
import type { Costruttore } from '../finestre/telaio.ts';
import { bottone, el, num, t } from '../dom.ts';
import { campo, quando, spiega, stileAccesso } from './ingresso.ts';
import type { VistaConto } from './servizio.ts';

const OGNI_MS = 5000, PERCHE: PercheSegnala[] = ['insulti', 'pubblicita', 'imbroglio', 'altro'];

export const canali: Costruttore = (cx, f) => {
  stileAccesso(); const R = cx.rete!, nodo = el('div', 'canali'), lista = el('div', 'elenco'), nota = el('p', 'spiega', t('canali.regole')); nodo.append(lista, nota); let vivo = true, chiesto = 0, messa = false;
  async function carica() {
    chiesto = performance.now(); const l = await R.servizio.canali(cx.arch.mappa || 'valle_lumeria'); if (!vivo) return; if (!l) { if (!lista.querySelector('.riga-canale')) lista.replaceChildren(el('p', 'spiega', t('canali.non_si_leggono'))); return; }
    const mio = R.canale(), prima = lista.childElementCount; lista.replaceChildren(...l.map((c) => { const qui = c.n === mio, quanti = Math.max(c.giocatori, qui ? 1 : 0) /* il conteggio arriva con qualche secondo di ritardo: almeno io ci sono */, b = bottone(t(qui ? 'canali.qui' : 'canali.vai'), () => { cx.chiudi('canali'); cx.avviso(t('canali.cambio', { n: c.n })); R.cambiaCanale(c.n); }, qui ? 'si' : 'forte'); b.disabled = qui; return el('div', 'riga-canale' + (qui ? ' mio' : ''), el('b', '', t('canali.numero', { n: c.n })), el('span', c.affollato ? 'pieno' : 'libero', t(c.affollato ? 'canali.affollato' : 'canali.libero')), el('small', '', t(quanti === 1 ? 'canali.un_giocatore' : 'canali.giocatori', { n: num(quanti) })), b); })); if (prima !== l.length || !messa) { messa = true; f.disponi(); }   // arrivata la risposta la finestra è più alta: si rimette al centro
  }
  lista.append(el('p', 'spiega', t('accesso.un_attimo'))); void carica(); return { larga: 560, nodo, ogni() { if (performance.now() - chiesto > OGNI_MS) void carica(); }, chiusa() { vivo = false; } };
};

export const conto: Costruttore = (cx, f) => {
  stileAccesso(); const S = cx.rete!.servizio, nodo = el('div', 'conto'); let vivo = true, messa = false;
  const errore = (r: Parameters<typeof spiega>[0]) => cx.avviso(spiega(r), 'cattivo');
  async function carica() { const r = await S.conto(); if (!vivo) return; if (!r.ok) return nodo.replaceChildren(el('p', '', spiega(r))); disegna(r.conto); if (!messa) { messa = true; f.disponi(); } }
  function collega() {
    const chiedi = async () => { const r = await S.codice(m.c.value.trim()); if (!r.ok) return errore(r); via(); const entra = async () => { const q = await S.entra(m.c.value.trim(), k.c.value.trim(), true); if (!q.ok) return errore(q); fine(); cx.avviso(t('accesso.collegato'), 'buono'); void carica(); }, k = campo(t('accesso.codice'), { inputMode: 'numeric', maxLength: 6, className: 'campo-testo cifre' }, entra), fine = f.domanda(el('p', '', t('accesso.mandato', { email: m.c.value.trim() })), k.n, ...(r.prova ? [el('p', 'prova', t('accesso.invio_finto', { codice: r.prova }))] : []), bottone(t('accesso.collega'), entra, 'forte grande')); k.c.focus(); };
    const m = campo(t('accesso.email'), { type: 'email', inputMode: 'email', maxLength: 254 }, chiedi), via = f.domanda(el('p', '', t('accesso.collega_spiega')), m.n, bottone(t('accesso.manda_codice'), chiedi, 'forte grande')); m.c.focus();
  }
  function disegna(v: VistaConto) {
    const blocco = (k: string, ...figli: (Node | null)[]) => el('section', 'blocco', el('div', 'capo', el('span', '', t(k))), ...figli);
    const recupero = async () => { const r = await S.nuovoRecupero(); if (!r.ok) return errore(r); const via = f.domanda(el('h3', '', t('accesso.recupero_nuovo')), el('p', 'codice', r.recupero), el('p', '', t('accesso.recupero_segna')), bottone(t('accesso.segnato'), () => via(), 'forte grande')); void carica(); };
    const via = (id: string | undefined, testo: string) => f.chiedi(testo, t('accesso.scollega'), async () => { const r = await S.scollega(id); if (!r.ok) errore(r); void carica(); }), altri = v.dispositivi.some((d) => !d.questo);
    nodo.replaceChildren(el('section', 'blocco', el('p', '', v.ospite ? t('accesso.ospite_fino', { quando: quando(v.scade!) }) : t('accesso.sei', { email: v.email })), v.ospite ? bottone(t('accesso.collega'), collega, 'forte') : null, bottone(t('accesso.personaggi'), () => location.reload())),
      blocco('accesso.recupero', el('p', 'spiega', t(v.recupero ? 'accesso.recupero_hai' : 'accesso.recupero_manca')), bottone(t(v.recupero ? 'accesso.recupero_rifai' : 'accesso.recupero_crea'), () => (v.recupero ? f.chiedi(t('accesso.recupero_cambia'), t('accesso.recupero_rifai'), recupero) : void recupero()))),
      blocco('accesso.dispositivi', ...v.dispositivi.map((d) => el('div', 'riga', el('span', '', d.nome, el('small', '', ' · ' + (d.questo ? t('accesso.questo') : t('accesso.usato', { quando: quando(d.usata) })))), d.questo ? null : bottone(t('accesso.scollega'), () => via(d.id, t('accesso.scollega_sicuro', { nome: d.nome })), 'piccolo'))), altri ? bottone(t('accesso.scollega_tutti'), () => via(undefined, t('accesso.scollega_tutti_sicuro'))) : null),
      ...(v.bloccati.length ? [blocco('persona.ignorati', ...v.bloccati.map((n) => el('div', 'riga', el('span', 'nome-persona', n), bottone(t('persona.torna'), () => cx.operazione((op) => ({ t: 'ignora', op, nome: n, si: false }), (e) => { if (e.ok) void carica(); }), 'piccolo'))))] : []));
  }
  nodo.append(el('p', 'spiega', t('accesso.un_attimo'))); void carica(); return { larga: 600, nodo, chiusa() { vivo = false; } };
};

/** due tocchi: il nome in chat, poi la scelta. `dati` = il nome */
export const persona: Costruttore = (cx, f, nome = '') => {
  stileAccesso(); const segnala = (perche: PercheSegnala) => cx.operazione((op) => ({ t: 'segnala', op, nome, perche }), (e) => { if (e.ok) { cx.avviso(t('persona.segnalato', { nome }), 'buono'); cx.chiudi('persona'); } });
  return { larga: 520, titolo: nome, nodo: el('div', 'persona', bottone(t('persona.ignora'), () => cx.operazione((op) => ({ t: 'ignora', op, nome, si: true }), (e) => { if (e.ok) { cx.avviso(t('persona.ignorato', { nome }), 'buono'); cx.chiudi('persona'); } }), 'forte grande'), el('div', 'capo', el('span', '', t('persona.segnala'))), el('div', 'perche', ...PERCHE.map((p) => bottone(t('persona.perche_' + p), () => segnala(p)))), el('p', 'spiega', t('persona.allega'))) };
};
