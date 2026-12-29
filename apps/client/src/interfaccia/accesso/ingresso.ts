// Prima di giocare in rete: accesso senza password (e-mail con codice, prova come ospite, codice di recupero), scelta del personaggio e personaggio nuovo.
// I personaggi stanno attorno al fuoco (docs/01.1, attorno.ts e gioco/al-fuoco.ts); se la grafica 3D non parte o è lenta resta l'elenco semplice.
import type { Classe, Fattezze } from '@vaelora/protocol';
import type { Specchio } from '../../gioco/specchio.ts';
import { caricaMappa } from '@vaelora/mappe';
import { DATI } from '@vaelora/shared';
import mappe from '../../../../../dati/mappe.json';
import { bottone, el, haTesto, LINGUA, t, tr } from '../dom.ts';
import { stile } from '../index.ts';
import { ritratto } from '../ritratti.ts';
import { creaServizio, type Esito, type PersonaggioConto, type Servizio, type VistaConto } from './servizio.ts';
import { ASPETTI, PRIMA_TINTA, tagliDi } from './aspetti.ts';
import { creaAttorno, type Attorno, type CreaScena, type Scena } from './attorno.ts';
import { titoloFama } from '../modo.ts';
import foglio from './accesso.css?raw';

export interface Scelto { servizio: Servizio; gettone: string; personaggio: { nome: string; classe: Classe; corpo: 'm' | 'f'; regno: 'solenne' | 'umbrar'; fattezze?: Fattezze } }
/** docs/01.1 */ const PERSONAGGI_MASSIMI = 5, NOME = /^\p{L}[\p{L}\p{N} '-]{1,15}$/u;
const CLASSI = DATI.classi.classi as unknown as { id: Classe; dottrine: { id: string; nome: string; stile: string }[] }[], REGNI = DATI.regole.regni.aperti as ('solenne' | 'umbrar')[];
/** Sempre l'emblema, uguale di stile per tutte le classi: il ritratto dipinto c'è solo per il Guerriero maschio e qui stonerebbe. */ const emblema = (c: Classe) => ritratto(c, 'f');
const VEDUTA = import.meta.env.BASE_URL + 'ingresso/';
/** il nome del posto in cui si è fermato: il borgo o la valle */
function luogo(id: string | null | undefined, x = 0, z = 0) { const m = mappe.mappe.find((q) => q.id === id); if (!m) return ''; try { const b = caricaMappa(m.id).sicure[0]; return tr(b && Math.hypot(x - b.x, z - b.z) < b.raggio ? m.centro ?? m.nome : m.nome); } catch { return tr(m.nome); } }
const giorno = (ms: number) => { const g = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(ms).setHours(0, 0, 0, 0)) / 86_400_000); return g <= 0 ? t('accesso.oggi') : g === 1 ? t('accesso.ieri') : new Date(ms).getFullYear() === new Date().getFullYear() ? new Date(ms).toLocaleDateString(LINGUA === 'en' ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long' }) : quando(ms); };
/** aspetto della schermata e delle finestre del conto: si aggiunge una volta */
export function stileAccesso() { stile(); if (document.getElementById('stile-accesso')) return; const s = document.createElement('style'); s.id = 'stile-accesso'; s.textContent = foglio.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); }
/** la frase per un rifiuto del server */
export const spiega = (r: Extract<Esito, { ok: false }>): string => { const k = 'accesso.no.' + r.motivo, n = r.tra ?? 0; return t(haTesto(k) ? k : 'accesso.no.riprova', { n: n >= 90 ? Math.ceil(n / 60) : n, unita: t(n >= 90 ? 'accesso.minuti' : 'accesso.secondi'), rimasti: r.rimasti ?? 0 }); };
export const quando = (ms: number) => new Date(ms).toLocaleDateString(LINGUA === 'en' ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
/** campo con la sua etichetta; Invio = pulsante principale */
export function campo(etichetta: string, opz: Partial<HTMLInputElement>, invio: () => void) { const c = el('input', 'campo-testo'); Object.assign(c, { autocomplete: 'off', spellcheck: false, ...opz }); c.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') invio(); }); return { c, n: el('label', 'campo-riga', el('span', '', etichetta), c) }; }

/** Mostra le schermate finché non c'è un personaggio con cui entrare. `motivo`: perché il server non ha fatto entrare la volta prima. */
export function creaIngresso(radice: HTMLElement, opz: { rete: string; tocco: boolean; motivo?: string; /** la figura in 3D nel quadro; senza, si sceglie tutto in una pagina */ specchio?: (quadro: HTMLElement) => Promise<Specchio | null>; /** ha già il corpo suo? */ corpoPronto?: (classe: string, corpo: string) => boolean; /** l'accampamento in 3D; senza, i personaggi sono un elenco */ fuoco?: CreaScena; /** dalla pagina principale (src/sito/soglia.ts): chi non ha un conto, e chi vuole un personaggio nuovo, passa di là */ primo?: () => void; crea?: (v: VistaConto) => Promise<Scelto['personaggio'] | null>; /** la prima schermata dei personaggi è in piedi */ visto?: () => void }): Promise<Scelto> {
  stileAccesso(); const servizio = creaServizio(opz.rete), nodo = el('div', 'ingresso'), veduta = el('div', 'veduta'), vi = el('div', 'vi porta' + (opz.tocco ? ' tocco' : ' pc'), veduta, nodo); radice.append(vi); veduta.style.setProperty('--larga', `url(${VEDUTA}valle.webp)`); veduta.style.setProperty('--dritta', `url(${VEDUTA}valle-dritta.webp)`);
  const misura = () => vi.style.setProperty('--u', Math.max(0.82, Math.min(1.7, Math.min(innerWidth / (innerWidth < innerHeight ? 390 : 844), innerHeight / (innerWidth < innerHeight ? 700 : opz.tocco ? 430 : 640)))).toFixed(3) + 'px'); misura(); addEventListener('resize', misura);
  return new Promise((entra) => {
    let vista: VistaConto | null = null;
    const nota = el('p', 'nota'), dillo = (s: string, bene = false) => { nota.textContent = s; nota.className = 'nota' + (s ? bene ? ' bene' : ' male' : ''); };
    let specchio: Promise<Specchio | null> | null = null; const chiudiSpecchio = () => { void specchio?.then((s) => s?.via()); specchio = null; };
    // il fuoco: si accende la prima volta che si vedono i personaggi, riposa nelle altre pagine, si spegne entrando
    let scena: Scena | null = null, nasce: Promise<Scena | null> | null = null, attorno: Attorno | null = null, senza = !opz.fuoco, disposti: unknown = null;
    const lascia = () => { attorno?.via(); attorno = null; vi.classList.remove('acceso'); document.body.classList.remove('fuoco-acceso'); scena?.pausa(true); };
    const spegni = (tieni?: { classe: string; corpo: string }) => { lascia(); senza = true; scena?.libera(tieni); scena = null; void nasce?.then((s) => s?.libera(tieni)); };
    const pagina = (titolo: string, ...figli: (Node | null)[]) => { chiudiSpecchio(); lascia(); dillo(''); nodo.className = 'ingresso'; nodo.scrollTop = 0; nodo.replaceChildren(el('h1', '', 'Vaelora'), el('section', 'foglio', el('h2', '', titolo), ...figli, nota)); };
    /** due metà: una sotto l'altra, o affiancate sul telefono di lato */ const fianco = (a: Node[], b: Node[]) => el('div', 'fianco', el('div', '', ...a), el('div', '', ...b));
    /** mentre si aspetta il server i pulsanti stanno fermi: due tocchi non fanno due richieste */
    async function chiedi<T>(f: () => Promise<Esito<T>>): Promise<(T & { ok: true }) | null> { if (nodo.classList.contains('aspetta')) return null; nodo.classList.add('aspetta'); dillo(''); const r = await f().finally(() => nodo.classList.remove('aspetta')); if (r.ok) return r as T & { ok: true }; dillo(spiega(r)); return null; }
    const dentro = (p: Scelto['personaggio']) => { chiudiSpecchio(); spegni(p); removeEventListener('resize', misura); vi.remove(); entra({ servizio, gettone: servizio.gettone!, personaggio: p }); };

    function primo() {
      if (opz.primo) { spegni(); removeEventListener('resize', misura); vi.remove(); return opz.primo(); }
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
    async function avanti() { pagina(t('accesso.un_attimo')); const r = await servizio.conto(); if (!r.ok) { if (r.motivo === 'gettone') { primo(); return dillo(opz.motivo ? spiega({ ok: false, motivo: opz.motivo }) : ''); } pagina(t('accesso.titolo'), bottone(t('accesso.riprova'), () => void avanti(), 'forte grande')); return dillo(spiega(r)); } vista = r.conto; personaggi(); opz.visto?.(); if (opz.motivo) { dillo(spiega({ ok: false, motivo: opz.motivo })); opz.motivo = undefined; } }
    function personaggi() {
      const v = vista!, finita = !!v.scade && v.scade < Date.now(), ordine = [...v.personaggi].sort((a, b) => +b.ultimo - +a.ultimo || b.livello - a.livello), carte = ordine.map((p) => { const dove = luogo(p.mappa, p.x, p.z), b = el('button', 'eroe riga-eroe' + (p.ultimo ? ' ultimo' : ''), emblema(p.classe as Classe), el('div', 'chi-e', el('b', '', p.nome), el('span', '', t('accesso.livello', { n: p.livello, classe: t('classe.' + p.classe) }))), el('div', 'dov-e', el('span', '', dove), p.visto ? el('small', '', t('accesso.visto', { quando: giorno(p.visto) })) : null)); if (p.cancellato) return inAttesa(p, b); b.disabled = finita || v.sospeso; if (senza) b.addEventListener('click', () => entraCon(p)); return b; });
      const righe = [...carte], posto = carte.length < PERSONAGGI_MASSIMI && !finita && !v.sospeso; if (posto) { const b = el('button', 'eroe riga-eroe nuovo', el('i', '', '+'), el('b', '', t('accesso.nuovo'))); b.addEventListener('click', () => crea()); carte.push(b); }
      const avvisi = v.avvisi.filter((a) => haTesto('accesso.avviso.' + a.tipo)).slice(0, 3).map((a) => el('p', '', t('accesso.avviso.' + a.tipo, { cosa: a.testo, quando: quando(a.quando) })));
      pagina(t('accesso.personaggi'), avvisi.length ? el('div', 'avvisi-conto', ...avvisi, bottone(t('accesso.capito'), async () => { await servizio.letti(); vista!.avvisi = []; personaggi(); }, 'piccolo')) : null, v.sospeso ? el('p', 'nota male', t('accesso.no.sospeso')) : null, el('div', 'eroi', ...carte),
        v.ospite ? el('div', 'avvisi-conto', el('p', '', finita ? t('accesso.no.prova_finita') : t('accesso.ospite_fino', { quando: quando(v.scade!) })), bottone(t('accesso.collega'), collega, 'piccolo' + (finita ? ' forte' : ''))) : null, el('div', 'fondo-e', carte.length === PERSONAGGI_MASSIMI && !posto ? el('p', 'spiega pieno-e', t('accesso.fuoco.pieno', { n: carte.length, max: PERSONAGGI_MASSIMI })) : null, v.ospite ? null : el('p', 'spiega', t('accesso.sei', { email: v.email })), v.cancellazione && v.personaggi.some((p) => !p.cancellato) ? bottone(t('accesso.cancella.titolo'), quale, 'filo') : null, bottone(t('accesso.esci'), () => { const via = async () => { await chiedi(servizio.esci); servizio.dimentica(); primo(); }; if (v.ospite && !v.recupero && v.personaggi.length) return conferma(t('accesso.esci_ospite'), via); void via(); }, 'filo')));
      if (!senza) alFuoco(ordine, righe, posto, finita || v.sospeso);
    }
    const entraCon = (p: PersonaggioConto) => dentro({ nome: p.nome, classe: p.classe as Classe, corpo: p.corpo === 'f' ? 'f' : 'm', ...(p.fattezze && { fattezze: p.fattezze }), regno: p.regno === 'umbrar' ? 'umbrar' : 'solenne' });
    /** la stessa pagina con il fuoco accanto: l'elenco sceglie, il pulsante entra. Se la scena non arriva si rifà la pagina semplice */
    function alFuoco(ordine: PersonaggioConto[], righe: HTMLElement[], posto: boolean, fermi: boolean) {
      const semplice = () => { spegni(); if (nodo.classList.contains('attorno')) personaggi(); };
      const via = (p: PersonaggioConto) => { const d = CLASSI.find((c) => c.id === p.classe)?.dottrine.find((q) => q.id === p.via); return d ? tr(d.nome) : t('accesso.fuoco.senza_via'); };
      const voci = ordine.map((p, i) => { const dove = luogo(p.mappa, p.x, p.z), quandoV = p.visto ? giorno(p.visto) : ''; return { nome: p.nome, riga: righe[i]!, entra: fermi || p.cancellato ? null : () => entraCon(p), righe: [t('accesso.livello', { n: p.livello, classe: t('classe.' + p.classe) }), via(p), p.fama === undefined ? '' : t('accesso.fuoco.fama', { nome: titoloFama(p.regno === 'umbrar' ? 'umbrar' : 'solenne', p.fama) }), dove && quandoV ? t('accesso.fuoco.dove', { dove, quando: quandoV }) : dove] }; });
      const a = (attorno = creaAttorno(voci, { primo: 0, crea: posto ? () => crea() : null, scena: () => scena })); nodo.classList.add('attorno'); nodo.append(a.nodo); const primo = ordine.findIndex((p) => !p.cancellato); if (primo >= 0) a.scegli(primo, false);
      nasce ??= opz.fuoco!((teste, ceppi) => attorno?.segna(teste, ceppi), semplice).catch((e) => { console.error('fuoco', e); return null; });
      void nasce.then(async (s) => {
        if (attorno !== a) return; if (!s) return semplice(); scena = s; a.misura();
        if (disposti !== vista) { const di = vista; await s.mostra(ordine.map((p) => ({ nome: p.nome, classe: p.classe, corpo: p.corpo === 'f' ? 'f' as const : 'm' as const, regno: p.regno === 'umbrar' ? 'umbrar' as const : 'solenne' as const, ...(p.fattezze && { fattezze: p.fattezze }), ...(p.aspetto && { aspetto: p.aspetto }), ...(p.coperto && { coperto: true }) })), posto ? PERSONAGGI_MASSIMI - ordine.length : 0); disposti = di; }
        if (attorno !== a || senza) return; s.pausa(false); vi.classList.add('acceso'); document.body.classList.add('fuoco-acceso'); a.acceso();
      }).catch((e) => { console.error('fuoco', e); semplice(); });
    }
    // cancellare un personaggio (docs/01.1): si sceglie, si conferma con un codice, e fino al giorno scritto sulla sua carta si può tenere
    /** la sua carta mentre aspetta: non ci si gioca, e un pulsante lo tiene */
    function inAttesa(p: VistaConto['personaggi'][number], carta: HTMLElement) { const n = el('div', 'eroe riga-eroe in-attesa', ...[...carta.childNodes].slice(0, 2), el('div', 'dov-e', el('span', '', t('accesso.cancella.il', { quando: new Date(p.cancellato!).toLocaleDateString(LINGUA === 'en' ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long' }) })), bottone(t('accesso.cancella.tieni'), async () => { if (!(await chiedi(() => servizio.tieni(p.nome)))) return; await avanti(); dillo(t('accesso.cancella.tenuto', { nome: p.nome }), true); }, 'piccolo'))); return n; }
    const indietroP = () => bottone(t('accesso.indietro'), () => personaggi(), 'filo');
    function quale() {
      const v = vista!; if (v.ospite) return pagina(t('accesso.cancella.titolo'), el('p', '', t('accesso.cancella.ospite')), bottone(t('accesso.collega'), collega, 'forte grande'), indietroP());
      pagina(t('accesso.cancella.quale'), el('div', 'eroi', ...v.personaggi.filter((p) => !p.cancellato).map((p) => { const b = el('button', 'eroe riga-eroe', emblema(p.classe as Classe), el('div', 'chi-e', el('b', '', p.nome), el('span', '', t('accesso.livello', { n: p.livello, classe: t('classe.' + p.classe) })))); b.addEventListener('click', () => cancella(p)); return b; })), indietroP());
    }
    function cancella(p: VistaConto['personaggi'][number]) {
      const f = async () => { const email = m.c.value.trim(); if (!email) return m.c.focus(); const r = await chiedi(() => servizio.codice(email, 'cancellare')); if (r) ultimo(p, email, r.prova); }, m = campo(t('accesso.email'), { type: 'email', inputMode: 'email', maxLength: 254, autocomplete: 'email' }, f);
      pagina(t('accesso.cancella.questo', { nome: p.nome }), el('p', '', t('accesso.cancella.spiega', { nome: p.nome, n: vista!.cancellazione! })), el('p', 'spiega', t('accesso.cancella.scrivi_email', { email: vista!.email })), m.n, bottone(t('accesso.manda_codice'), f, 'forte grande'), indietroP()); m.c.focus();
    }
    function ultimo(p: VistaConto['personaggi'][number], email: string, prova?: string) {
      const f = async () => { if (!/^\d{6}$/.test(k.c.value.trim())) return dillo(t('accesso.no.codice_forma')); if (await chiedi(() => servizio.cancella(p.nome, email, k.c.value.trim()))) await avanti(); }, k = campo(t('accesso.codice'), { inputMode: 'numeric', maxLength: 6, autocomplete: 'one-time-code', className: 'campo-testo cifre' }, f);
      pagina(t('accesso.cancella.questo', { nome: p.nome }), el('p', '', t('accesso.mandato', { email })), k.n, prova ? el('p', 'prova', t('accesso.invio_finto', { codice: prova })) : null, bottone(t('accesso.cancella.si', { nome: p.nome }), f, 'forte grande'), indietroP()); k.c.focus();
    }
    const conferma = (testo: string, f: () => void) => pagina(t('accesso.sicuro'), el('p', '', testo), el('div', 'due', bottone(t('accesso.indietro'), () => personaggi()), bottone(t('accesso.esci'), f, 'forte')));
    interface Nascente { classe: Classe; corpo: 'm' | 'f'; regno: 'solenne' | 'umbrar'; fattezze?: Fattezze }
    function crea(gia?: Nascente) {
      if (opz.crea) { lascia(); vi.hidden = true; return void opz.crea(vista!).then((p) => { vi.hidden = false; if (p) dentro(p); else personaggi(); }); }
      const altri = vista!.personaggi, scelto: Nascente = gia ?? { classe: 'guerriero', corpo: 'm', regno: (altri[0]?.regno ?? REGNI[0]) as 'solenne' | 'umbrar' };
      const vai = () => { const nome = n.c.value.trim().replace(/\s+/g, ' '); if (!NOME.test(nome)) return dillo(t('rete.chiusa.nome')); if (altri.some((p) => p.nome.toLowerCase() === nome.toLowerCase())) return dillo(t('accesso.no.nome_preso')); dentro({ nome, ...scelto }); }, n = campo(t('accesso.nome'), { maxLength: 16 }, vai);
      const segna = (b: HTMLElement, si: boolean) => { b.classList.toggle('si', si); b.setAttribute('aria-pressed', String(si)); }, premi = (b: HTMLElement, f: () => void) => { b.addEventListener('click', () => { f(); scegli(); }); return b; };
      const vie = (c: (typeof CLASSI)[number]) => el('ul', 'vie-c', ...c.dottrine.map((v) => el('li', '', el('b', '', tr(v.nome)), el('small', '', tr(v.stile)))));
      /** con un regno solo non c'è niente da scegliere, e non se ne parla */ const regni = REGNI.length < 2 ? [] : REGNI.filter((r) => !altri.length || r === scelto.regno).map((r) => premi(el('button', 'regno-r ' + r, el('i', 'segno-r'), el('div', '', el('b', '', t('regno.' + r)), el('small', '', t('accesso.motto.' + r)))), () => { scelto.regno = r; }));
      const classi = CLASSI.map((c) => premi(el('button', 'eroe carta-c ' + c.id, emblema(c.id), el('b', '', t('classe.' + c.id)), el('p', '', t('accesso.cose.' + c.id)), vie(c)), () => { scelto.classe = c.id; })), corpi = (['m', 'f'] as const).map((v) => premi(bottone(t('accesso.corpo_' + v), () => {}), () => { scelto.corpo = v; })), dettaglio = el('div', 'dettaglio-c');
      function scegli() { regni.forEach((b) => segna(b, b.classList.contains(scelto.regno))); classi.forEach((b, i) => segna(b, CLASSI[i]!.id === scelto.classe)); corpi.forEach((b, i) => segna(b, 'mf'[i] === scelto.corpo)); const c = CLASSI.find((x) => x.id === scelto.classe)!; dettaglio.replaceChildren(el('p', '', t('accesso.cose.' + c.id)), vie(c)); }
      scegli(); const chiude = opz.specchio ? [bottone(t('accesso.avanti'), () => aspetto(scelto), 'forte grande')] : [el('div', 'scelta', ...corpi), n.n, bottone(t('accesso.comincia'), vai, 'forte grande')];
      pagina(t('accesso.nuovo'), el('div', 'nuovo-e', regni.length ? el('div', 'regni', ...regni, altri.length ? el('p', 'spiega', t('accesso.stesso_regno', { regno: t('regno.' + scelto.regno) })) : null) : null, el('div', 'classi', ...classi), dettaglio, el('div', 'chiudi-e' + (opz.specchio ? ' solo' : ''), ...chiude, bottone(t('accesso.indietro'), personaggi, 'filo')))); nodo.classList.add('ampio');
    }
    /** seconda pagina: il proprio viso allo specchio */
    function aspetto(scelto: Nascente) {
      const altri = vista!.personaggi, f: Required<Fattezze> = { volto: 0, capelli: 0, tinta: 0, pelle: 0, ...scelto.fattezze }; scelto.fattezze = f;
      const vai = () => { const nome = n.c.value.trim().replace(/\s+/g, ' '); if (!NOME.test(nome)) return dillo(t('rete.chiusa.nome')); if (altri.some((p) => p.nome.toLowerCase() === nome.toLowerCase())) return dillo(t('accesso.no.nome_preso')); dentro({ nome, ...scelto }); }, n = campo(t('accesso.nome'), { maxLength: 16, placeholder: t('accesso.aspetto.nome_regola') }, vai), comincia = bottone(t('accesso.comincia'), vai, 'forte grande');
      const pronto = () => { comincia.disabled = !NOME.test(n.c.value.trim()); }; n.c.addEventListener('input', pronto); pronto();
      const quadro = el('div', 'specchio'), presto = el('p', 'spiega', t('accesso.aspetto.presto')), righe: (() => void)[] = []; let vicino = true; presto.hidden = true; // si sa solo quando i corpi sono arrivati
      const nomeTaglio = (i: number) => t('accesso.aspetto.tagli.' + tagliDi(scelto.classe, scelto.corpo)[i]), tagli = [0, 1, 2].map((i) => bottone(nomeTaglio(i), () => {}, 'piccolo')); righe.push(() => tagli.forEach((b, i) => (b.textContent = nomeTaglio(i))));
      const cambia = () => { righe.forEach((g) => g()); const s = { classe: scelto.classe, corpo: scelto.corpo, fattezze: { ...f } }, dice = () => { presto.hidden = opz.corpoPronto?.(scelto.classe, scelto.corpo) ?? true; }; void specchio?.then((q) => q?.mostra(s)).then(dice); };
      const riga = (titolo: string, quante: number, fai: (i: number) => HTMLElement, vale: () => number, metti: (i: number) => void, come = '') => { const b = Array.from({ length: quante }, (_, i) => { const x = fai(i); x.addEventListener('click', () => { metti(i); cambia(); }); return x; }); righe.push(() => b.forEach((x, i) => { x.classList.toggle('si', vale() === i); x.setAttribute('aria-pressed', String(vale() === i)); })); return el('div', 'riga-a ' + come, el('span', '', titolo), el('div', '', ...b)); };
      const campione = (colore: string, nome: string) => { const b = bottone('', () => {}, 'campione'); b.style.setProperty('--c', colore); b.title = nome; b.setAttribute('aria-label', nome); return b; };
      const lente = bottone(t('accesso.aspetto.intero'), () => { vicino = !vicino; lente.textContent = t(vicino ? 'accesso.aspetto.intero' : 'accesso.aspetto.vicino'); void specchio?.then((q) => q?.viso(vicino)); }, 'piccolo lente'), caso = bottone(t('accesso.aspetto.altro'), () => { const d = (k: number) => Math.floor(Math.random() * k); f.volto = d(ASPETTI.volti.length); f.capelli = d(tagli.length); f.tinta = d(ASPETTI.tinte.length); f.pelle = d(ASPETTI.pelli.length); cambia(); }, 'piccolo');
      const scelte = el('div', 'scelte-a', el('b', 'classe-a', t('classe.' + scelto.classe)), riga(t('accesso.aspetto.corpo'), 2, (i) => bottone(t('accesso.corpo_' + 'mf'[i]), () => {}, 'piccolo'), () => (scelto.corpo === 'f' ? 1 : 0), (i) => { scelto.corpo = i ? 'f' : 'm'; }, 'due-a'),
        riga(t('accesso.aspetto.taglio'), tagli.length, (i) => tagli[i]!, () => f.capelli, (i) => { f.capelli = i; }, 'tagli-a'), riga(t('accesso.aspetto.volto'), ASPETTI.volti.length, (i) => bottone(t('accesso.aspetto.volti.' + ASPETTI.volti[i]), () => {}, 'piccolo'), () => f.volto, (i) => { f.volto = i; }, 'volti-a'), riga(t('accesso.aspetto.tinta'), ASPETTI.tinte.length, (i) => { const p = i ? undefined : PRIMA_TINTA[scelto.classe]; return campione(p?.colore ?? ASPETTI.tinte[i]!, t('accesso.aspetto.tinte.' + (p?.nome ?? i))); }, () => f.tinta, (i) => { f.tinta = i; }, 'colori'),
        riga(t('accesso.aspetto.pelle'), ASPETTI.pelli.length, (i) => campione(ASPETTI.pelli[i]!, t('accesso.aspetto.pelli.' + i)), () => f.pelle, (i) => { f.pelle = i; }, 'colori'), presto, n.n, comincia, el('div', 'due', caso, bottone(t('accesso.indietro'), () => crea(scelto), 'piccolo')));
      pagina(t('accesso.aspetto.titolo'), el('div', 'aspetto-e', el('div', 'davanti-a', quadro, lente), scelte)); nodo.classList.add('ampio', 'specchi'); specchio = opz.specchio!(quadro).catch((e) => { console.error('specchio', e); return null; }); void specchio.then((q) => q?.viso(true)); cambia();
    }
    if (servizio.gettone) void avanti(); else { primo(); if (opz.motivo) dillo(spiega({ ok: false, motivo: opz.motivo })); }
  });
}
