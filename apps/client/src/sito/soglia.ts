// L'ingresso per chi arriva dalla pagina: regno, classe, aspetto, nome, ed è nel mondo. Parte subito (qui non c'è grafica 3D) mentre il gioco si scarica dietro;
// quando il disegnatore è pronto main.ts chiama `collega` e il personaggio compare. Al server si parla una volta sola, alla fine: chi guarda e se ne va non lascia niente.
import testi from 'virtual:soglia';
import type { Classe, Fattezze } from '@vaelora/protocol';
import { ASPETTI, PRIMA_TINTA, tagliDi } from '../interfaccia/accesso/aspetti.ts';
import type { creaIngresso, Scelto } from '../interfaccia/accesso/ingresso.ts';
import { creaServizio, type Esito, type Servizio, type VistaConto } from '../interfaccia/accesso/servizio.ts';
import immagini from './immagini.json';
import foglio from './soglia.css?raw';
import type { Palco } from './palco.ts';
import { ricorda, ultimo, type Personaggio } from './ultimo.ts';

const LINGUA = ((): 'it' | 'en' => { try { return localStorage.getItem('vaelora.lingua') === 'en' ? 'en' : 'it'; } catch { return 'it'; } })(), T = testi[LINGUA];
/** una frase: 'soglia.regno.titolo' */
const t = (k: string, v: Record<string, string | number> = {}): string => { let o: unknown = T; for (const p of k.split('.')) o = (o as Record<string, unknown> | undefined)?.[p]; return typeof o === 'string' ? o.replace(/\{(\w+)\}/g, (_, n: string) => String(v[n] ?? '')) : k; };
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, classe = '', ...figli: (Node | string | null | false | undefined)[]) => { const n = document.createElement(tag); if (classe) n.className = classe; for (const f of figli) if (f) n.append(f); return n; };
const tasto = (scritta: string, classe: string, f: () => void) => { const b = el('button', classe, scritta); b.type = 'button'; b.addEventListener('click', f); return b; };
/** lo stesso indirizzo della pagina: il server del gioco sta lì dietro */ export const RETE = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/zona`;
/** il nome da solo, uguale nelle due lingue */ const CHIAMA = { solenne: 'Solenne', umbrar: 'Umbrar' } as const;
const NOME = /^\p{L}[\p{L}\p{N} '-]{1,15}$/u, VOCI: Record<Classe, string> = { guerriero: 'spadone', ninja: 'pugnali', eclissario: 'spada', sciamana: 'ventaglio' };

/** che cosa dà il gioco quando è pronto */
export interface Agganci { palco: () => Promise<Palco>; /** la schermata di chi ha già dei personaggi (il fuoco), con le sue opzioni */ fuoco: Omit<Parameters<typeof creaIngresso>[1], 'rete' | 'crea' | 'primo' | 'motivo'> }
let agganci: (a: Agganci) => void = () => {}; const pronto = new Promise<Agganci>((f) => { agganci = f; });
let scelto: (s: Scelto) => void = () => {}; const fine = new Promise<Scelto>((f) => { scelto = f; });
/** main.ts: ecco la grafica, dimmi con chi si entra */ export function collega(a: Agganci): Promise<Scelto> { agganci(a); return fine; }

const spiega = (r: Extract<Esito, { ok: false }>) => { const n = r.tra ?? 0; for (const k of ['accesso.no.' + r.motivo, 'chiusa.' + r.motivo]) if (t(k) !== k) return t(k, { n: n >= 90 ? Math.ceil(n / 60) : n, unita: t(n >= 90 ? 'accesso.minuti' : 'accesso.secondi'), rimasti: r.rimasti ?? 0 }); return t('accesso.no.riprova'); };
const largo = () => innerWidth / innerHeight > 0.95;
const foto = (nome: string, dritta?: string) => { const q = immagini as Record<string, { file: { via: string; w: number }[]; riserva: string } | undefined>, a = q[nome], d = dritta ? q[dritta] : undefined, p = el('picture'), s = (o: NonNullable<typeof a>, media?: string) => { const x = el('source'); x.type = 'image/avif'; x.srcset = o.file.map((f) => `${f.via} ${f.w}w`).join(', '); x.sizes = '100vw'; if (media) x.media = media; return x; }; if (!a) return p; if (d) p.append(s(d, '(max-aspect-ratio:4/5)')); p.append(s(a)); const i = el('img'); i.src = a.riserva; i.alt = ''; p.append(i); return p; };

export function apri(chi: 'continua' | 'ingresso') {
  if (!document.getElementById('stile-soglia')) { const s = el('style'); s.id = 'stile-soglia'; s.textContent = foglio; document.head.append(s); }
  const radice = el('div', 'soglia'), servizio = creaServizio(RETE), titoloVero = document.title; document.body.append(radice); document.getElementById('sfondo')?.classList.add('resta');
  const tela = document.getElementById('scena'); if (tela) tela.tabIndex = -1; // finché si sceglie, il tasto Tab gira solo qui
  let palco: Palco | null = null, nasce: Promise<Palco | null> | null = null, resta: ResizeObserver | null = null;
  const accendi = () => (nasce ??= pronto.then((a) => a.palco()).then((p) => (palco = p)).catch((e) => { console.error('palco', e); radice.classList.add('senza'); return null; }));
  const dentro = (p: Personaggio) => { ricorda(p); resta?.disconnect(); palco?.libera(p); palco = null; void nasce?.then((q) => q?.libera(p)); nasce = null; attesa(); scelto({ servizio, gettone: servizio.gettone!, personaggio: p }); };

  /** una schermata al posto dell'altra. Il titolo prende il fuoco: chi usa la tastiera o la voce sa dov'è */
  function mostra(classe: string, titolo: HTMLElement, ...figli: (Node | null)[]) {
    resta?.disconnect(); resta = null; const s = el('section', 'scena-s ' + classe); titolo.tabIndex = -1; titolo.id = 'titolo-s'; s.setAttribute('aria-labelledby', 'titolo-s'); for (const f of figli) if (f) s.append(f);
    for (const v of radice.querySelectorAll('.scena-s')) { v.classList.add('via'); (v as HTMLElement).inert = true; setTimeout(() => v.remove(), 420); } radice.append(s); radice.dataset.dove = classe; if (!/chi-s|volto-s|nome-scena-s/.test(classe)) document.documentElement.classList.remove('palco-su'); else if (radice.dataset.figura) document.documentElement.classList.add('palco-su'); titolo.focus({ preventScroll: true }); document.title = `${titolo.textContent} · Vaelora`; return s;
  }
  const nota = () => { const n = el('p', 'nota-s'); n.setAttribute('role', 'alert'); return n; };
  const indietro = (f: () => void) => tasto(t('soglia.indietro'), 'filo indietro-s', f), testata = (dx: Node | null, sx: Node | null) => el('header', 'testa-s', sx ?? el('span'), dx);
  /** un pulsante che aspetta il server: due tocchi non fanno due richieste */
  const aspetta = async <Q>(b: HTMLButtonElement, dice: string | null, f: () => Promise<Q>): Promise<Q> => { const prima = b.textContent!; b.disabled = true; b.setAttribute('aria-busy', 'true'); if (dice) b.textContent = dice; try { return await f(); } finally { b.disabled = false; b.removeAttribute('aria-busy'); b.textContent = prima; } };
  const esci = () => { location.href = LINGUA === 'en' ? '/en' : '/'; };

  // ------------------------------------------------ chi ha già un conto
  /** dal gettone ai personaggi: la schermata del fuoco, che è del gioco */
  async function conto(motivo?: string) {
    attesa(t('soglia.apri')); const [a, m] = await Promise.all([pronto, import('../interfaccia/accesso/ingresso.ts')]);
    const s = await m.creaIngresso(document.body, { rete: RETE, ...a.fuoco, motivo, primo: () => { ricorda(null); regno(); }, visto: () => radice.replaceChildren(), crea: (v) => new Promise((f) => { radice.hidden = false; const altri = v.personaggi[0]?.regno; regnoPreso = altri === 'solenne' || altri === 'umbrar' ? altri : null; nascono = { conto: v, fatto: f }; if (regnoPreso) chiSei(); else regno(); }) });
    if (nascono) { nascono = null; dentro(s.personaggio); } else { ricorda(s.personaggio); attesa(); scelto({ ...s }); }
  }
  let nascono: { conto: VistaConto; fatto: (p: Personaggio | null) => void } | null = null, regnoPreso: 'solenne' | 'umbrar' | null = null;
  function accedi() {
    const n = nota(), titolo = el('h1', '', t('soglia.porta.gia')), email = el('input', 'campo-s'); Object.assign(email, { type: 'email', inputMode: 'email', autocomplete: 'email', maxLength: 254, required: true, id: 'email-s' });
    const manda = el('button', 'gioca', t('accesso.manda_codice')), f = el('form', 'modulo-s', el('label', '', t('accesso.email')), email, n, manda); (f.firstChild as HTMLLabelElement).htmlFor = 'email-s'; manda.type = 'submit'; f.noValidate = true;
    f.addEventListener('submit', async (e) => { e.preventDefault(); n.textContent = ''; const v = email.value.trim(); if (!v) return email.focus(); const r = await aspetta(manda, null, () => servizio.codice(v)); if (r.ok) codice(v, r.prova); else n.textContent = spiega(r); });
    mostra('carta', titolo, testata(null, indietro(regno)), el('div', 'foglio-s', titolo, el('p', '', t('soglia.porta.gia_spiega')), f, tasto(t('accesso.ho_recupero'), 'filo', recupero))); if (largo()) email.focus();
  }
  function codice(mail: string, prova?: string, detto = '') {
    const n = nota(), titolo = el('h1', '', t('accesso.scrivi_codice')), c = el('input', 'campo-s cifre-s'); Object.assign(c, { inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 6, id: 'codice-s', pattern: '\\d{6}' }); n.textContent = detto;
    const entra = el('button', 'gioca', t('accesso.entra')), f = el('form', 'modulo-s', el('label', '', t('accesso.codice')), c, n, entra); (f.firstChild as HTMLLabelElement).htmlFor = 'codice-s'; entra.type = 'submit'; f.noValidate = true;
    const prova6 = async () => { if (entra.disabled) return; n.textContent = ''; if (!/^\d{6}$/.test(c.value.trim())) { n.textContent = t('accesso.no.codice_forma'); return c.focus(); } const r = await aspetta(entra, null, () => servizio.entra(mail, c.value.trim(), false)); if (r.ok) void conto(); else { n.textContent = spiega(r); c.select(); } };
    f.addEventListener('submit', (e) => { e.preventDefault(); void prova6(); }); c.addEventListener('input', () => { c.value = c.value.replace(/\D/g, ''); if (c.value.length === 6) void prova6(); });
    const altro = tasto(t('accesso.altro_codice'), 'filo', async () => { const r = await aspetta(altro, null, () => servizio.codice(mail)); if (r.ok) codice(mail, r.prova, t('accesso.rimandato')); else n.textContent = spiega(r); });
    mostra('carta', titolo, testata(null, indietro(accedi)), el('div', 'foglio-s', titolo, el('p', '', t('accesso.mandato', { email: mail })), prova ? el('p', 'prova-s', t('accesso.invio_finto', { codice: prova })) : null, f, altro)); c.focus();
  }
  function recupero() {
    const n = nota(), titolo = el('h1', '', t('accesso.recupero')), c = el('input', 'campo-s cifre-s'); Object.assign(c, { maxLength: 30, autocapitalize: 'characters', autocomplete: 'off', spellcheck: false, id: 'recupero-s' });
    const entra = el('button', 'gioca', t('accesso.entra')), f = el('form', 'modulo-s', el('label', '', t('accesso.recupero')), c, n, entra); (f.firstChild as HTMLLabelElement).htmlFor = 'recupero-s'; entra.type = 'submit';
    f.addEventListener('submit', async (e) => { e.preventDefault(); n.textContent = ''; if (!c.value.trim()) return c.focus(); const r = await aspetta(entra, null, () => servizio.recupero(c.value)); if (!r.ok) { n.textContent = spiega(r); return; } const h1 = el('h1', '', t('accesso.recupero_nuovo')); mostra('carta', h1, testata(null, null), el('div', 'foglio-s', h1, el('p', 'codice-s', r.recupero), el('p', '', t('accesso.recupero_segna')), tasto(t('accesso.segnato'), 'gioca', () => void conto()))); });
    mostra('carta', titolo, testata(null, indietro(accedi)), el('div', 'foglio-s', titolo, el('p', '', t('accesso.recupero_spiega')), f)); c.focus();
  }

  // ------------------------------------------------ chi nasce
  const io: Personaggio & { fattezze: Required<Fattezze> } = { nome: '', classe: 'guerriero', corpo: 'm', regno: 'solenne', fattezze: { volto: 0, capelli: 0, tinta: 0, pelle: 0 } };
  /** 1. il cielo diviso in due. Si entra dalla parte aperta; l'altra si vede, e dice la verità */
  function regno() {
    void accendi(); const titolo = el('h1', '', t('soglia.regno.titolo')), divide = el('div', 'cieli-s');
    for (const r of ['solenne', 'umbrar'] as const) {
      const aperto = testi.aperti.includes(r), scrive = el('div', '', el('h2', '', CHIAMA[r]), el('p', '', t('soglia.regno.' + r))), meta = el('div', 'meta-s ' + r + (aperto ? '' : ' chiuso'), foto(r === 'solenne' ? 'regno-solenne' : 'regno-umbrar'), scrive);
      if (aperto) { const b = tasto(t('soglia.regno.scegli'), 'gioca', () => { io.regno = r; chiSei(); }); scrive.append(b); meta.addEventListener('click', (e) => { if (e.target !== b) b.click(); }); } else scrive.append(el('p', 'chiuso-s', el('b', '', t('soglia.regno.chiuso')), el('span', '', t('soglia.regno.chiuso_spiega'))));
      divide.append(meta);
    }
    mostra('regno-s', titolo, divide, testata(nascono ? null : tasto(t('soglia.porta.gia'), 'filo', accedi), indietro(nascono ? () => rinuncia() : esci)), el('div', 'sopra-s', titolo, el('p', '', t('soglia.regno.testo'))));
  }
  const rinuncia = () => { const f = nascono!.fatto; nascono = null; radice.replaceChildren(); radice.hidden = true; palco?.riposa(true); f(null); };
  /** quanto schermo resta libero per la figura: il palco si compone lì */
  const quadro = (s: HTMLElement) => { const pannelli = [...s.querySelectorAll<HTMLElement>('[data-pannello]')], misura = () => { let x = 0, y = 0, dx = innerWidth, giu = innerHeight; for (const p of pannelli) { const r = p.getBoundingClientRect(); if (!r.width) continue; const d = p.dataset.pannello; if (r.width > innerWidth * 0.8) giu = Math.min(giu, r.top); else if (d === 'sx') x = Math.max(x, r.right); else if (d === 'dx') dx = Math.min(dx, r.left); } palco?.quadro({ x, y, w: dx - x, h: giu - y }); }; resta = new ResizeObserver(misura); resta.observe(radice); for (const p of pannelli) resta.observe(p); void nasce?.then(misura); };
  const gira = el('div', 'gira-s'); { let x0: number | null = null; gira.addEventListener('pointerdown', (e) => { x0 = e.clientX; gira.setPointerCapture(e.pointerId); }); gira.addEventListener('pointermove', (e) => { if (x0 === null) return; palco?.gira((e.clientX - x0) * 0.0105); x0 = e.clientX; }); for (const n of ['pointerup', 'pointercancel']) gira.addEventListener(n, () => { x0 = null; }); gira.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') palco?.gira(-0.35); else if (e.key === 'ArrowRight') palco?.gira(0.35); else return; e.preventDefault(); }); gira.tabIndex = 0; gira.setAttribute('role', 'img'); }
  let turno = 0; const figura = (gesto = false, /** da vicino a mani vuote: la lama passerebbe davanti al viso */ arma: string = VOCI[io.classe]) => { const n = ++turno; gira.setAttribute('aria-label', `${t('classe.' + io.classe)}, ${t('soglia.chi.' + io.corpo)}. ${t('soglia.chi.gira')}`); radice.classList.add('arriva'); const p = { ...io, fattezze: { ...io.fattezze } }; void accendi().then(async (q) => { if (!q) return; await q.mostra(p, arma, gesto); if (/chi-s|volto-s|nome-scena-s/.test(radice.dataset.dove ?? '')) { radice.dataset.figura = '1'; document.documentElement.classList.add('palco-su'); } }).catch((e) => console.error('palco', e)).finally(() => { if (n === turno) radice.classList.remove('arriva'); }); };
  /** scelta fra poche cose, con i pulsanti veri del browser: frecce, lettore schermo e dito funzionano da soli */
  const scelta = (titolo: string, nome: string, voci: { v: string; dice: string; colore?: string; sotto?: string }[], vale: string, f: (v: string) => void, classe = '') => { const g = el('fieldset', 'scelta-s ' + classe, el('legend', '', titolo)); for (const q of voci) { const i = el('input'); i.type = 'radio'; i.name = nome; i.value = q.v; i.checked = q.v === vale; i.addEventListener('change', () => f(q.v)); const l = el('label', q.colore ? 'tinta-s' : '', i, q.colore ? el('i') : el('span', '', q.dice), q.sotto ? el('small', '', q.sotto) : null); if (q.colore) { l.style.setProperty('--c', q.colore); i.setAttribute('aria-label', q.dice); l.title = q.dice; } g.append(l); } return g; };
  const passi = (n: number) => { const p = el('p', 'passi-s'); p.append(el('span', '', t('soglia.passo', { n, di: 3 }))); for (let i = 1; i <= 3; i++) p.append(el('i', i <= n ? 'si' : '')); return p; };

  /** finché non si sceglie il corpo, ogni classe si presenta come nelle foto della pagina */ let corpoMio = false;
  /** 2. la classe e il corpo, con la figura vera davanti */
  function chiSei() {
    palco?.riposa(false); palco?.vicino(false); const titolo = el('h1', '', t('soglia.chi.titolo')), dice = el('div', 'dice-s'); dice.setAttribute('aria-live', 'polite');
    const racconta = () => { const c = T.classi.find((q) => q.id === io.classe)!; dice.replaceChildren(el('p', '', t('accesso.cose.' + io.classe)), el('h2', '', t('soglia.chi.vie')), el('ul', '', ...c.vie.map((v) => el('li', '', el('b', '', v.nome), el('span', '', v.stile)))), el('p', 'piccolo-s', t('soglia.chi.quando', { n: testi.livelloVia }))); };
    const classi = scelta(t('soglia.chi.titolo'), 'classe', T.classi.map((c) => ({ v: c.id, dice: t('classe.' + c.id) })), io.classe, (v) => { io.classe = v as Classe; if (!corpoMio) { io.corpo = v === 'sciamana' ? 'f' : 'm'; const q = corpi.querySelector<HTMLInputElement>(`input[value=${io.corpo}]`); if (q) q.checked = true; } io.fattezze = { ...io.fattezze, capelli: 0, tinta: 0 }; racconta(); figura(true); }, 'classi-s'), corpi = scelta(t('soglia.chi.corpo'), 'corpo', (['m', 'f'] as const).map((v) => ({ v, dice: t('soglia.chi.' + v) })), io.corpo, (v) => { corpoMio = true; io.corpo = v as 'm' | 'f'; io.fattezze = { ...io.fattezze, capelli: 0 }; figura(); }, 'due-s'); racconta();
    const sx = el('div', 'pannello-s sx', passi(1), titolo, classi), dx = el('div', 'pannello-s dx', dice, corpi, el('div', 'gesti-s', tasto(t('soglia.avanti'), 'gioca', volto), tasto(t('soglia.chi.mossa'), 'filo', () => void palco?.mossa()))); sx.dataset.pannello = 'sx'; dx.dataset.pannello = 'dx';
    const s = mostra('chi-s', titolo, gira, testata(null, indietro(nascono && regnoPreso ? rinuncia : regno)), sx, dx); figura(true); quadro(s);
  }
  /** 3. l'aspetto, da vicino */
  function volto() {
    palco?.vicino(true); const f = io.fattezze, titolo = el('h1', '', t('soglia.volto.titolo')), dita = (n: number) => Math.floor(Math.random() * n); let vicino = true;
    const righe = () => [scelta(t('soglia.volto.capelli'), 'capelli', tagliDi(io.classe, io.corpo).map((q, i) => ({ v: String(i), dice: t('accesso.aspetto.tagli.' + q) })), String(f.capelli), (v) => { f.capelli = +v; figura(false, 'mano'); }), scelta(t('soglia.volto.colore'), 'tinta', ASPETTI.tinte.map((c, i) => { const p = i ? undefined : PRIMA_TINTA[io.classe]; return { v: String(i), dice: t('accesso.aspetto.tinte.' + (p?.nome ?? i)), colore: p?.colore ?? c }; }), String(f.tinta), (v) => { f.tinta = +v; figura(false, 'mano'); }, 'tinte-s'), scelta(t('soglia.volto.volto'), 'volto', ASPETTI.volti.map((q, i) => ({ v: String(i), dice: t('accesso.aspetto.volti.' + q) })), String(f.volto), (v) => { f.volto = +v; figura(false, 'mano'); }), scelta(t('soglia.volto.pelle'), 'pelle', ASPETTI.pelli.map((c, i) => ({ v: String(i), dice: t('accesso.aspetto.pelli.' + i), colore: c })), String(f.pelle), (v) => { f.pelle = +v; figura(false, 'mano'); }, 'tinte-s')];
    const elenco = el('div', 'righe-s', ...righe()), lente = tasto(t('soglia.volto.intero'), 'filo', () => { vicino = !vicino; lente.textContent = t(vicino ? 'soglia.volto.intero' : 'soglia.volto.vicino'); palco?.vicino(vicino); });
    const caso = tasto(t('soglia.volto.caso'), 'filo', () => { Object.assign(f, { volto: dita(ASPETTI.volti.length), capelli: dita(3), tinta: dita(ASPETTI.tinte.length), pelle: dita(ASPETTI.pelli.length) }); elenco.replaceChildren(...righe()); figura(false, 'mano'); });
    const dx = el('div', 'pannello-s dx', passi(2), titolo, elenco, el('div', 'gesti-s', tasto(t('soglia.avanti'), 'gioca', nome), caso, lente)); dx.dataset.pannello = 'dx'; const s = mostra('volto-s', titolo, gira, testata(null, indietro(chiSei)), dx); figura(false, 'mano'); quadro(s);
  }
  /** 4. il nome. Qui, e solo qui, si parla con il server: se il nome è preso non nasce niente e si può riprovare */
  function nome() {
    palco?.vicino(false); const titolo = el('h1', '', t('soglia.nome.titolo')), n = nota(), c = el('input', 'campo-s nome-s'); Object.assign(c, { maxLength: 16, autocomplete: 'off', spellcheck: false, autocapitalize: 'words', value: io.nome, id: 'nome-s', enterKeyHint: 'go' }); c.setAttribute('aria-describedby', 'regola-s');
    const entra = el('button', 'gioca', t('soglia.nome.entra')), regola = el('p', 'piccolo-s', t('soglia.nome.regola')); regola.id = 'regola-s'; entra.type = 'submit'; const f = el('form', 'modulo-s', el('label', 'nascosto-s', t('soglia.nome.etichetta')), c, n, regola, entra); (f.children[0] as HTMLLabelElement).htmlFor = 'nome-s'; f.noValidate = true;
    const pulito = () => c.value.normalize('NFC').trim().replace(/\s+/g, ' ').replaceAll('’', "'"); c.addEventListener('input', () => { n.textContent = ''; io.nome = c.value; });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); n.textContent = ''; const v = pulito(); if (!NOME.test(v)) { n.textContent = [...v].length < 2 || !/^\p{L}/u.test(v) ? t('soglia.nome.corto') : t('chiusa.nome'); return c.focus(); }
      const r = await aspetta(entra, t('soglia.nome.controllo'), () => (servizio.gettone && nascono ? servizio.nome(v, io.classe) : servizio.ospite({ nome: v, classe: io.classe }))); if (!r.ok) { n.textContent = spiega(r); return c.select(); }
      const p: Personaggio = { nome: v, classe: io.classe, corpo: io.corpo, regno: io.regno, fattezze: { ...io.fattezze } }; if (nascono) nascono.fatto(p); else dentro(p);
    });
    const dx = el('div', 'pannello-s dx', passi(3), titolo, el('p', 'chi-e-s', t('soglia.nome.riassunto', { classe: t('classe.' + io.classe), regno: CHIAMA[io.regno as 'solenne'] })), f, nascono ? null : el('p', 'piccolo-s', t('soglia.porta.nuovo_spiega'))); dx.dataset.pannello = 'dx'; const s = mostra('nome-scena-s', titolo, gira, testata(null, indietro(volto)), dx); figura(true); quadro(s); if (largo()) c.focus();
  }

  // ------------------------------------------------ si aspetta il mondo, senza che sembri fermo
  function attesa(titolo = t('soglia.attesa.titolo')) {
    const h1 = el('h1', '', titolo), filo = el('i', 'filo-s', el('b')), dice = el('p', 'consiglio-s'), consigli = Object.values(T.soglia.attesa as Record<string, unknown>).find((x) => typeof x === 'object') as Record<string, string>, lista = Object.values(consigli); let i = Math.floor(Math.random() * lista.length); dice.textContent = lista[i]!;
    const s = mostra('attesa-s', h1, el('div', 'foglio-s', h1, filo, dice)); filo.setAttribute('role', 'progressbar'); filo.setAttribute('aria-label', t('soglia.apri')); document.title = titoloVero;
    const vera = document.querySelector<HTMLElement>('#caricamento b'), schermo = document.querySelector<HTMLElement>('#caricamento'); let mostrato = 0, t0 = performance.now(), cambiato = t0;
    const passo = (ora: number) => {
      if (!s.isConnected || s.classList.contains('via')) return; const dt = Math.min(0.1, (ora - t0) / 1000); t0 = ora; const meta = +(/scaleX\(([\d.]+)/.exec(vera?.style.transform ?? '')?.[1] ?? 0); mostrato += (Math.max(meta, mostrato) - mostrato) * (1 - Math.exp(-2.4 * dt)) + (mostrato < 0.97 ? 0.004 * dt : 0); (filo.firstChild as HTMLElement).style.transform = `scaleX(${mostrato.toFixed(4)})`;
      if (ora - cambiato > 7000) { cambiato = ora; i = (i + 1) % lista.length; dice.classList.add('via'); setTimeout(() => { dice.textContent = lista[i]!; dice.classList.remove('via'); }, 400); }
      const errore = schermo?.querySelector('p')?.textContent; if (errore) { dice.textContent = errore; return; }
      if (!schermo?.isConnected || schermo.style.opacity === '0') return chiudi(); requestAnimationFrame(passo);
    }; requestAnimationFrame(passo);
  }
  /** il mondo è acceso: la nebbia si apre e tutto questo se ne va */
  function chiudi() { if (tela) tela.tabIndex = 0; radice.classList.add('apre-s'); const sf = document.getElementById('sfondo'); sf?.classList.add('apre-s'); setTimeout(() => { radice.remove(); sf?.remove(); document.getElementById('stile-soglia')?.remove(); /* i suoi nomi non devono restare addosso al gioco */ document.documentElement.classList.remove('dal-sito'); }, 900); }

  const gia = ultimo(); if (chi === 'continua' && gia) return dentro(gia); if (servizio.gettone) void conto(); else regno();
}
export type { Servizio };
