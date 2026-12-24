// Prima di giocare in rete: accesso senza password (e-mail con codice, prova come ospite, codice di recupero), scelta del personaggio e personaggio nuovo.
// La scena 3D dei personaggi attorno al fuoco (docs/01.1) è della parte A: questa è la schermata semplice che funziona da subito.
import type { Classe } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import { bottone, el, haTesto, LINGUA, t, tr } from '../dom.ts';
import { stile } from '../index.ts';
import { ritratto } from '../ritratti.ts';
import { creaServizio, type Esito, type Servizio, type VistaConto } from './servizio.ts';
import foglio from './accesso.css?raw';

export interface Scelto { servizio: Servizio; gettone: string; personaggio: { nome: string; classe: Classe; corpo: 'm' | 'f'; regno: 'solenne' | 'umbrar' } }
/** docs/01.1 */ const PERSONAGGI_MASSIMI = 5, NOME = /^\p{L}[\p{L}\p{N} '-]{1,15}$/u;
const CLASSI = DATI.classi.classi as unknown as { id: Classe; nome: string; ruolo: string }[];
/** aspetto della schermata e delle finestre del conto: si aggiunge una volta */
export function stileAccesso() { stile(); if (document.getElementById('stile-accesso')) return; const s = document.createElement('style'); s.id = 'stile-accesso'; s.textContent = foglio.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); }
/** la frase per un rifiuto del server */
export const spiega = (r: Extract<Esito, { ok: false }>): string => { const k = 'accesso.no.' + r.motivo, n = r.tra ?? 0; return t(haTesto(k) ? k : 'accesso.no.riprova', { n: n >= 90 ? Math.ceil(n / 60) : n, unita: t(n >= 90 ? 'accesso.minuti' : 'accesso.secondi'), rimasti: r.rimasti ?? 0 }); };
export const quando = (ms: number) => new Date(ms).toLocaleDateString(LINGUA === 'en' ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
/** campo con la sua etichetta; Invio = pulsante principale */
export function campo(etichetta: string, opz: Partial<HTMLInputElement>, invio: () => void) { const c = el('input', 'campo-testo'); Object.assign(c, { autocomplete: 'off', spellcheck: false, ...opz }); c.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') invio(); }); return { c, n: el('label', 'campo-riga', el('span', '', etichetta), c) }; }

/** Mostra le schermate finché non c'è un personaggio con cui entrare. `motivo`: perché il server non ha fatto entrare la volta prima. */
export function creaIngresso(radice: HTMLElement, opz: { rete: string; tocco: boolean; motivo?: string }): Promise<Scelto> {
  stileAccesso(); const servizio = creaServizio(opz.rete), nodo = el('div', 'ingresso'), vi = el('div', 'vi porta' + (opz.tocco ? ' tocco' : ' pc'), nodo); radice.append(vi);
  const misura = () => vi.style.setProperty('--u', Math.max(0.82, Math.min(1.7, Math.min(innerWidth / (innerWidth < innerHeight ? 390 : 844), innerHeight / (innerWidth < innerHeight ? 700 : opz.tocco ? 430 : 640)))).toFixed(3) + 'px'); misura(); addEventListener('resize', misura);
  return new Promise((entra) => {
    let vista: VistaConto | null = null;
    const nota = el('p', 'nota'), dillo = (s: string, bene = false) => { nota.textContent = s; nota.className = 'nota' + (s ? bene ? ' bene' : ' male' : ''); };
    const pagina = (titolo: string, ...figli: (Node | null)[]) => { dillo(''); nodo.replaceChildren(el('h1', '', 'Vaelora'), el('section', 'foglio', el('h2', '', titolo), ...figli, nota)); };
    /** due metà: una sotto l'altra, o affiancate sul telefono di lato */ const fianco = (a: Node[], b: Node[]) => el('div', 'fianco', el('div', '', ...a), el('div', '', ...b));
    /** mentre si aspetta il server i pulsanti stanno fermi: due tocchi non fanno due richieste */
    async function chiedi<T>(f: () => Promise<Esito<T>>): Promise<(T & { ok: true }) | null> { if (nodo.classList.contains('aspetta')) return null; nodo.classList.add('aspetta'); dillo(''); const r = await f().finally(() => nodo.classList.remove('aspetta')); if (r.ok) return r as T & { ok: true }; dillo(spiega(r)); return null; }
    const dentro = (p: Scelto['personaggio']) => { removeEventListener('resize', misura); vi.remove(); entra({ servizio, gettone: servizio.gettone!, personaggio: p }); };

    function primo() {
      const f = async () => { const email = m.c.value.trim(); if (!email) return m.c.focus(); const r = await chiedi(() => servizio.codice(email)); if (r) codice(email, false, r.prova); }, m = campo(t('accesso.email'), { type: 'email', inputMode: 'email', maxLength: 254, autocomplete: 'email' }, f);
      pagina(t('accesso.titolo'), fianco([m.n, bottone(t('accesso.manda_codice'), f, 'forte grande'), el('p', 'spiega', t('accesso.senza_password'))], [bottone(t('accesso.ospite'), async () => { if (await chiedi(servizio.ospite)) await avanti(); }, 'grande'), el('p', 'spiega', t('accesso.ospite_spiega')), bottone(t('accesso.ho_recupero'), recupero, 'filo')]));
    }
    function codice(email: string, collega: boolean, prova?: string) {
      const f = async () => { if (!/^\d{6}$/.test(k.c.value.trim())) return dillo(t('accesso.no.codice_forma')); const r = await chiedi(() => servizio.entra(email, k.c.value.trim(), collega)); if (r) await avanti(); }, k = campo(t('accesso.codice'), { inputMode: 'numeric', maxLength: 6, autocomplete: 'one-time-code', className: 'campo-testo cifre' }, f);
      pagina(t('accesso.scrivi_codice'), el('p', '', t('accesso.mandato', { email })), k.n, prova ? el('p', 'prova', t('accesso.invio_finto', { codice: prova })) : null, bottone(t('accesso.entra'), f, 'forte grande'), el('div', 'fili', bottone(t('accesso.altro_codice'), async () => { const r = await chiedi(() => servizio.codice(email)); if (r) { codice(email, collega, r.prova); dillo(t('accesso.rimandato'), true); } }, 'filo'), bottone(t('accesso.indietro'), () => (collega ? void avanti() : primo()), 'filo'))); k.c.focus();
    }
    function recupero() { const f = async () => { const r = await chiedi(() => servizio.recupero(k.c.value)); if (r) nuovoCodice(r.recupero, avanti); }, k = campo(t('accesso.recupero'), { maxLength: 30, className: 'campo-testo cifre', autocapitalize: 'characters' }, f); pagina(t('accesso.ho_recupero'), el('p', '', t('accesso.recupero_spiega')), k.n, bottone(t('accesso.entra'), f, 'forte grande'), bottone(t('accesso.indietro'), primo, 'filo')); k.c.focus(); }
    const nuovoCodice = (codice: string, poi: () => void) => pagina(t('accesso.recupero_nuovo'), el('p', 'codice', codice), el('p', '', t('accesso.recupero_segna')), bottone(t('accesso.segnato'), poi, 'forte grande'));
    function collega() { const f = async () => { const r = await chiedi(() => servizio.codice(m.c.value.trim())); if (r) codice(m.c.value.trim(), true, r.prova); }, m = campo(t('accesso.email'), { type: 'email', inputMode: 'email', maxLength: 254, autocomplete: 'email' }, f); pagina(t('accesso.collega'), el('p', '', t('accesso.collega_spiega')), m.n, bottone(t('accesso.manda_codice'), f, 'forte grande'), bottone(t('accesso.indietro'), () => void avanti(), 'filo')); m.c.focus(); }

    /** dal gettone al personaggio */
    async function avanti() { pagina(t('accesso.un_attimo')); const r = await servizio.conto(); if (!r.ok) { if (r.motivo === 'gettone') { primo(); return dillo(opz.motivo ? spiega({ ok: false, motivo: opz.motivo }) : ''); } pagina(t('accesso.titolo'), bottone(t('accesso.riprova'), () => void avanti(), 'forte grande')); return dillo(spiega(r)); } vista = r.conto; personaggi(); if (opz.motivo) { dillo(spiega({ ok: false, motivo: opz.motivo })); opz.motivo = undefined; } }
    function personaggi() {
      const v = vista!, finita = !!v.scade && v.scade < Date.now(), carte = [...v.personaggi].sort((a, b) => +b.ultimo - +a.ultimo || b.livello - a.livello).map((p) => { const b = el('button', 'eroe' + (p.ultimo ? ' ultimo' : ''), ritratto(p.classe as Classe, p.corpo === 'f' ? 'f' : 'm'), el('b', '', p.nome), el('span', '', t('accesso.livello', { n: p.livello, classe: t('classe.' + p.classe) }))); b.disabled = finita || v.sospeso; b.addEventListener('click', () => dentro({ nome: p.nome, classe: p.classe as Classe, corpo: p.corpo === 'f' ? 'f' : 'm', regno: p.regno === 'umbrar' ? 'umbrar' : 'solenne' })); return b; });
      if (carte.length < PERSONAGGI_MASSIMI && !finita && !v.sospeso) { const b = el('button', 'eroe nuovo', el('i', '', '+'), el('b', '', t('accesso.nuovo'))); b.addEventListener('click', crea); carte.push(b); }
      const avvisi = v.avvisi.filter((a) => haTesto('accesso.avviso.' + a.tipo)).slice(0, 3).map((a) => el('p', '', t('accesso.avviso.' + a.tipo, { cosa: a.testo, quando: quando(a.quando) })));
      pagina(t('accesso.personaggi'), avvisi.length ? el('div', 'avvisi-conto', ...avvisi, bottone(t('accesso.capito'), async () => { await servizio.letti(); vista!.avvisi = []; personaggi(); }, 'piccolo')) : null, v.sospeso ? el('p', 'nota male', t('accesso.no.sospeso')) : null, el('div', 'eroi', ...carte),
        v.ospite ? el('div', 'avvisi-conto', el('p', '', finita ? t('accesso.no.prova_finita') : t('accesso.ospite_fino', { quando: quando(v.scade!) })), bottone(t('accesso.collega'), collega, 'piccolo' + (finita ? ' forte' : ''))) : el('p', 'spiega', t('accesso.sei', { email: v.email })), bottone(t('accesso.esci'), () => { const via = async () => { await chiedi(servizio.esci); servizio.dimentica(); primo(); }; if (v.ospite && !v.recupero && v.personaggi.length) return conferma(t('accesso.esci_ospite'), via); void via(); }, 'filo'));
    }
    const conferma = (testo: string, f: () => void) => pagina(t('accesso.sicuro'), el('p', '', testo), el('div', 'due', bottone(t('accesso.indietro'), () => personaggi()), bottone(t('accesso.esci'), f, 'forte')));
    function crea() {
      const altri = vista!.personaggi, scelto = { classe: 'guerriero' as Classe, corpo: 'm' as 'm' | 'f', regno: (altri[0]?.regno === 'umbrar' ? 'umbrar' : 'solenne') as 'solenne' | 'umbrar' }, quadro = el('div', 'scelte-eroe');
      const vai = () => { const nome = n.c.value.trim().replace(/\s+/g, ' '); if (!NOME.test(nome)) return dillo(t('rete.chiusa.nome')); if (altri.some((p) => p.nome.toLowerCase() === nome.toLowerCase())) return dillo(t('accesso.no.nome_preso')); dentro({ nome, ...scelto }); }, n = campo(t('accesso.nome'), { maxLength: 16 }, vai);
      function disegna() {
        const gruppo = <K extends 'regno' | 'corpo'>(k: K, voci: (typeof scelto)[K][], chiave: string) => el('div', 'scelta', ...voci.map((v) => { const b = bottone(t(chiave + v), () => { scelto[k] = v; disegna(); }, scelto[k] === v ? 'si' : ''); b.setAttribute('aria-pressed', String(scelto[k] === v)); return b; }));
        const classi = CLASSI.map((c) => { const b = el('button', 'eroe' + (scelto.classe === c.id ? ' si' : ''), ritratto(c.id, scelto.corpo), el('b', '', t('classe.' + c.id))); b.setAttribute('aria-pressed', String(scelto.classe === c.id)); b.addEventListener('click', () => { scelto.classe = c.id; disegna(); }); return b; }), c = CLASSI.find((x) => x.id === scelto.classe)!;
        quadro.replaceChildren(altri.length ? el('p', 'spiega', t('accesso.stesso_regno', { regno: t('regno.' + scelto.regno) })) : gruppo('regno', ['solenne', 'umbrar'], 'regno.'), el('div', 'eroi quattro', ...classi), el('p', 'ruolo', tr(c.ruolo)), gruppo('corpo', ['m', 'f'], 'accesso.corpo_'));
      }
      disegna(); pagina(t('accesso.nuovo'), fianco([quadro], [n.n, bottone(t('accesso.comincia'), vai, 'forte grande'), bottone(t('accesso.indietro'), personaggi, 'filo')]));
    }
    if (servizio.gettone) void avanti(); else { primo(); if (opz.motivo) dillo(spiega({ ok: false, motivo: opz.motivo })); }
  });
}
