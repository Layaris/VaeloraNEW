// Borsa e magazzino: pagine da 5 x 9, oggetti di più caselle, si sposta trascinando. Il server decide: qui si chiede e si aspetta lo stato.
import type { Comando, Oggetto, StatoGiocatore } from '@vaelora/protocol';
import { regnoMio } from '../aura.ts';
import { CASELLE, caselleCoperte, cisiSta, COLONNE, DATI, CASELLE_MAGAZZINO, incisioniDi, PAGINE, PER_PAGINA, prezzoPagina, prezzoVendita, RIGHE, RINNOVI_PROTETTI, SALE, servizioAcceso, VILLAGGIO, voceCatalogo } from '@vaelora/shared';
import type { Contesto, Esito } from '../contesto.ts';
import { bottone, classe, copia, el, num, perc, t, tr } from '../dom.ts';
import { ceBancarella } from './bancarella.ts';
import { ceMercato } from './mercato.ts';
import { NOME_ABILITA } from '../hud.ts';
import { iconaAbilita } from '../icone-abilita.ts';
import { iconaOggetto } from '../icone-oggetti.ts';
import { coloreRarita, iconaDi, nomeIncisione, nomeOggetto, schedaOggetto } from '../oggetti-ui.ts';
import { lettura, leggiLibro } from './libro.ts';
import { mostraOggetto } from '../mostra.ts';
import { chiedeTasca, creaTasca } from '../protezioni.ts';
import { dividi, striscia, vaInVeloce } from '../veloce.ts';
import type { Costruttore, Finestre } from './telaio.ts';

type Fonte = 'borsa' | 'magazzino';
/** da dove si può prendere: anche dalle sei caselle sicure del taschino */ type Da = Fonte | 'taschino';
const TIENI = 260; // millisecondi
const SOGLIA = 7; // pixel prima che un tocco diventi trascinamento
const CERE_MASSIME = 2;
const ROMANI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], pagine: Record<Fonte, number> = { borsa: 0, magazzino: 0 };
/** aperta la linguetta dei materiali: la borsa a parte in coda alle pagine, che non occupa posto (docs/06.3) */ let sacca = false;
/** Filtro della borsa: solo dell'interfaccia, gli altri oggetti si spengono e restano al loro posto. */
const FILTRI = { tutto: () => true, indosso: (v) => !!v.posto, uso: (v) => USABILI.has(v.categoria) || !!v.pozione, resto: (v) => !v.posto && !USABILI.has(v.categoria) && !v.pozione } satisfies Record<string, (v: ReturnType<typeof voceCatalogo>) => boolean>; let filtro: keyof typeof FILTRI = 'tutto';
const caselleDi = (st: StatoGiocatore, f: Da) => (f === 'borsa' ? st.borsa : f === 'taschino' ? st.taschino ?? [] : st.magazzino ?? []);
const primaCasella = (cx: Contesto, uid: string, f: Da = 'borsa') => caselleDi(cx.arch.stato!, f).findIndex((o) => o?.uid === uid);
const conQuanti = (o: Oggetto) => (o.quanti > 1 ? o.quanti + ' ' : '') + nomeOggetto(o);

/** Oggetto con cornice della rarità, grado e quantità. */
export function pezzo(o: Oggetto, lato = 96): HTMLElement {
  const n = el('div', 'pezzo r-' + o.rarita + (o.piu > 8 ? ' nove n-' + regnoMio() : ''), iconaDi(o.id, o.piu, lato), o.piu ? el('b', 'piu', '+' + o.piu) : null, o.quanti > 1 ? el('b', 'quanti', String(o.quanti)) : null, o.bloccato ? el('i', 'lucchetto') : null); n.style.setProperty('--rar', coloreRarita(o)); return n;
}
export function vendi(cx: Contesto, f: Finestre, o: Oggetto) {
  if (o.bloccato) return cx.avviso(t('motivo.bloccato'), 'cattivo');
  const manda = () => cx.operazione((op) => ({ t: 'vendi', op, casella: primaCasella(cx, o.uid), quanti: o.quanti }), (e) => { if (e.ok) cx.avviso(t('negozio.venduto', { nome: conQuanti(o), n: num((e.dati as { aurei: number })?.aurei ?? 0) }), 'buono'); });
  if (o.piu || o.rarita !== 'comune' || o.quanti > 1) f.chiedi(t('negozio.vendi_sicuro', { nome: conQuanti(o), n: num(prezzoVendita(o)) }), t('negozio.vendi_si'), manda); else manda();
}
const butta = (cx: Contesto, f: Finestre, o: Oggetto) => f.chiedi(t('ogg.butta_sicuro', { nome: conQuanti(o) }), t('ogg.butta'), () => { const i = primaCasella(cx, o.uid); if (i >= 0) cx.invia({ t: 'butta', casella: i, quanti: o.quanti }); });

/** Libri, tonici, pergamene. Le pergamene che lavorano su un pezzo chiedono prima quale. */
export function usa(cx: Contesto, f: Finestre, o: Oggetto) {
  const st = cx.arch.stato!, v = voceCatalogo(o.id), fatto = (e: Esito) => {
    if (!e.ok) return; const d = (e.dati ?? {}) as { abilita?: string; libri?: number; grado?: string; riuscito?: boolean; comando?: number; lacrima?: boolean; torna?: number }, nome = NOME_ABILITA.get(d.abilita ?? '') ?? '';
    cx.avviso(d.riuscito === false ? t(nome ? 'ricordo.fallito' : 'incisione.fallita', { nome }) : d.lacrima ? t('lacrima.accesa') : d.torna !== undefined ? t(v.id === SALE ? 'sale.torna' : 'lacrima.torna', { n: num(d.torna) }) : d.comando ? t('ogg.comando', { n: d.comando }) : d.abilita ? t(d.libri ? 'ogg.letto' : 'ogg.grado', { nome, n: d.libri ?? 0, g: d.grado ?? '' }) : t('ogg.usato', { nome: tr(v.nome) }), d.riuscito === false ? 'cattivo' : 'buono');
  }, manda = (altro: Partial<Extract<Comando, { t: 'usa' }>>, g = fatto) => cx.operazione((op) => ({ t: 'usa', op, casella: primaCasella(cx, o.uid), ...altro }) as Comando, g);
  if (v.id === 'pergamena_dell_incisione' || v.id === 'pergamena_del_rinnovo') {
    const rinnovo = v.id.endsWith('rinnovo'), pezzi = st.borsa.filter((k): k is Oggetto => !!k && !!voceCatalogo(k.id).serie && (!rinnovo || !!k.incisioni?.length));
    const via = f.domanda(el('p', '', t('ogg.su_quale', { nome: tr(v.nome) })), pezzi.length ? el('div', 'scelte', ...pezzi.map((k) => { const n = pezzo(k); f.suggerisci(n, () => schedaOggetto(k, st)); n.addEventListener('click', () => { via(); if (rinnovo) rinnova(k); else manda({ su: primaCasella(cx, k.uid) }); }); return n; })) : el('p', 'spiega', t('ogg.nessun_pezzo')), bottone(t('no'), () => via())); return;
  }
  if (v.id === 'pietra_del_ricordo') {
    const P = DATI.regole.abilita.pietraDelRicordo, pronte = st.abilita.filter((a) => a.grado === 'A'), fama = st.fama ?? 0;
    const via = f.domanda(el('h4', '', tr(v.nome)), el('p', '', t(pronte.length ? 'ricordo.quale' : 'ricordo.nessuna')), ...(pronte.length ? [el('div', 'scelte ricordi', ...pronte.map((a) => { const b = el('button', 'ruolo', copia(iconaAbilita(a.id)), el('div', '', el('b', '', NOME_ABILITA.get(a.id) ?? ''), el('small', '', `${a.libri ?? 0} / 10`))); b.disabled = fama < P.costoFama; b.addEventListener('click', () => { via(); manda({ abilita: a.id }); }); return b; }))] : []), el('p', 'spiega', t('ricordo.spiega', { p: perc(P.riuscita), n: num(P.costoFama), fama: num(fama) })), bottone(t('no'), () => via())); return;
  }
  if (v.abilita && lettura(st.abilita.find((a) => a.id === v.abilita && a.livello > 0))) return leggiLibro(cx, f, v.abilita, () => primaCasella(cx, o.uid));
  manda({});
  function rinnova(k: Oggetto) {
    const tenute = new Set<number>(), fatti = (k as Oggetto & { rinnovi?: number }).rinnovi ?? 0, mancano = RINNOVI_PROTETTI - 1 - fatti, posto = voceCatalogo(k.id).posto; let scelta: string | null = null;
    const righe = (k.incisioni ?? []).map((q, i) => { const b = el('button', 'spunta', el('i'), el('span', '', nomeIncisione(q.tipo, q.valore))); b.addEventListener('click', () => { if (tenute.has(i)) tenute.delete(i); else if (tenute.size < CERE_MASSIME) tenute.add(i); classe(b, 'si', tenute.has(i)); segna(); }); return b; });
    // ogni 30 Rinnovi una riga la sceglie il giocatore, a valore medio (docs/06.5); quelle tenute ferme non si possono scegliere
    const voci = mancano > 0 || !posto ? [] : Object.keys(incisioniDi(posto)).map((tipo) => { const b = el('button', 'spunta', el('i'), el('span', '', nomeIncisione(tipo))); b.addEventListener('click', () => { scelta = scelta === tipo ? null : tipo; segna(); }); return { tipo, b }; });
    function segna() { const ferme = [...tenute].map((i) => k.incisioni![i].tipo); if (scelta && ferme.includes(scelta)) scelta = null; for (const v of voci) { v.b.disabled = ferme.includes(v.tipo); classe(v.b, 'si', v.tipo === scelta); } }
    const via = f.domanda(el('h4', '', nomeOggetto(k)), el('p', 'spiega', t('rinnovo.tieni')), ...righe, el('p', 'spiega' + (voci.length ? ' diritto' : ''), t(voci.length ? 'rinnovo.scegli' : 'rinnovo.mancano', { n: mancano })), ...(voci.length ? [el('div', 'voci', ...voci.map((v) => v.b))] : []), el('div', 'due', bottone(t('no'), () => via()), bottone(t('rinnovo.rifai'), () => { via(); manda({ su: primaCasella(cx, k.uid), cere: [...tenute], ...(scelta ? { scelta } : {}) } as Partial<Extract<Comando, { t: 'usa' }>>, confronta); }, 'forte')));
  }
  function confronta(e: Esito) {
    const d = e.dati as { vecchie?: Oggetto['incisioni']; nuove?: Oggetto['incisioni'] } | undefined; if (!e.ok || !d?.nuove) return; const lista = (k: string, q: Oggetto['incisioni']) => el('div', 'lista', el('small', '', t(k)), ...(q ?? []).map((i) => el('div', 'incisione', nomeIncisione(i.tipo, i.valore)))), scegli = (nuove: boolean) => () => { via(); cx.operazione((op) => ({ t: 'rinnovo', op, nuove }) as Comando); };
    const via = f.domanda(el('div', 'confronto', lista('rinnovo.vecchie', d.vecchie), lista('rinnovo.nuove', d.nuove)), el('div', 'due', bottone(t('rinnovo.tieni_vecchie'), scegli(false)), bottone(t('rinnovo.prendi_nuove'), scegli(true), 'forte')));
  }
}
const USABILI = new Set(['consumabile', 'pergamena', 'libro']);
/** Quello che fa il doppio clic, secondo la finestra aperta accanto. */
function principale(cx: Contesto, f: Finestre, o: Oggetto, fonte: Da): [string, () => void, boolean] | null {
  const st = cx.arch.stato!, v = voceCatalogo(o.id), i = () => primaCasella(cx, o.uid, fonte);
  if (fonte === 'magazzino') return [t('magazzino.preleva'), () => cx.operazione((op) => ({ t: 'magazzino', op, azione: 'preleva', da: i() }) as Comando), true];
  if (fonte === 'taschino') return [t('taschino.togli'), () => cx.operazione(chiedeTasca('togli', i())), true];
  if (cx.aperta('magazzino')) return [t('magazzino.deposita'), () => cx.operazione((op) => ({ t: 'magazzino', op, azione: 'deposita', da: i() }) as Comando), true];
  if (cx.aperta('negozio')) return [t('negozio.vendi', { n: num(prezzoVendita(o)) }), () => vendi(cx, f, o), !o.bloccato];
  if (cx.aperta('fabbro') && v.posto) return [t('fabbro.metti'), () => cx.apri('fabbro', o.uid), true];
  if (v.posto) return [t('ogg.indossa'), () => cx.invia({ t: 'indossa', casella: i() }), st.livello >= v.livello && v.classi.includes(st.classe)];
  if (v.categoria === 'uovo') return [t('famiglio.apri'), () => cx.apri('famigli', o.uid), true];   // si apre lì, con la domanda e il nome di chi nasce
  if (USABILI.has(v.categoria)) return [t('ogg.usa'), () => usa(cx, f, o), v.classi.includes(st.classe)];
  return null;
}
/** i materiali stanno nella borsa a parte, dove tornano sempre insieme */
const siDivide = (cx: Contesto, o: Oggetto) => { const i = primaCasella(cx, o.uid); return o.quanti > 1 && !o.bloccato && i >= 0 && i < CASELLE; };
function azioniOggetto(cx: Contesto, f: Finestre, o: Oggetto, fonte: Da): HTMLElement {
  const d = el('div', 'fai'), agg = (s: string, g: () => void, cls = '', si = true) => { const b = bottone(s, () => { f.nascondiScheda(); g(); }, cls); b.disabled = !si; d.append(b); }, p = principale(cx, f, o, fonte);
  if (p) agg(p[0], p[1], 'forte', p[2]); if (fonte !== 'borsa') return d; agg(t('taschino.metti'), () => cx.operazione(chiedeTasca('metti', primaCasella(cx, o.uid))));
  if (siDivide(cx, o)) agg(t('ogg.dividi'), () => dividi(cx, f, o)); agg(t('chat.mostra'), () => { cx.chiudi(); mostraOggetto(o); });
  agg(t(o.bloccato ? 'ogg.sblocca' : 'ogg.blocca'), () => cx.invia({ t: 'blocca', casella: primaCasella(cx, o.uid), si: !o.bloccato })); if (!o.bloccato) agg(t('ogg.butta'), () => butta(cx, f, o)); return d;
}

function contenitore(fonte: Fonte): Costruttore {
  return (cx, f) => {
    const tante = () => (fonte === 'borsa' ? PAGINE : Math.max(CASELLE_MAGAZZINO, cx.arch.stato?.magazzino?.length ?? 0) / PER_PAGINA); let fatte = 0; const griglie: HTMLElement[] = [], vassoio = el('div', 'vassoio'), ling = el('div', 'linguette'), soldi = el('div', 'soldi'); let trascino = false;
    /** telefono in orizzontale con la borsa da sola: due pagine affiancate e a destra la colonna con la scheda */ const quante = () => (cx.tocco && !f.stretta && fonte === 'borsa' && !cx.aperta('magazzino') ? 2 : 1);
    function prepara() {
      const n = quante(), T = tante(); if (griglie.length === n && fatte === T) return; fatte = T; griglie.length = 0; for (let j = 0; j < n; j++) { const g = el('div', 'griglia'); g.dataset.fonte = fonte; g.style.setProperty('--col', String(COLONNE)); g.style.setProperty('--rig', String(RIGHE)); griglie.push(g); } vassoio.replaceChildren(...griglie); classe(nodo, 'doppia', n === 2);
      ling.replaceChildren(); for (let p = 0; p < T; p += n) { const b = el('button', '', ROMANI.slice(p, p + n).join(' · ')); b.dataset.pagina = String(p); b.dataset.fonte = fonte; b.addEventListener('click', () => { pagine[fonte] = p; if (fonte === 'borsa') sacca = false; f.nascondiScheda(); disegna(); }); ling.append(b); }
      if (fonte === 'borsa') { const b = el('button', 'materiali', t('borsa.materiali')); b.addEventListener('click', () => { sacca = true; f.nascondiScheda(); disegna(); }); ling.append(b); }
    }
    const filtri = fonte === 'borsa' && el('div', 'filtri', ...(Object.keys(FILTRI) as (keyof typeof FILTRI)[]).map((k) => { const b = el('button', '', t('borsa.filtro.' + k)); b.addEventListener('click', () => { filtro = k; f.nascondiScheda(); disegna(); }); b.dataset.filtro = k; return b; }));
    const veloci = fonte === 'borsa' && striscia(cx, f), tasca = fonte === 'borsa' && creaTasca(cx, f, (q, i, o) => attacca(q, i, o, 'taschino'), pezzo), spiegaSacca = el('p', 'spiega spiega-sacca', t('borsa.materiali_spiega')), nodo = el('div', 'borsa', ling, vassoio, fonte === 'borsa' ? el('div', 'fianco', filtri, tasca && tasca.n, spiegaSacca, veloci && veloci.n, el('div', 'piede', soldi, ceBancarella(cx) && bottone(t('bancarella.titolo'), () => cx.apri('bancarella')), ceMercato(cx) && bottone(t('mercato.apri'), () => cx.apri('mercato')), bottone(t('borsa.ordina'), () => cx.invia({ t: 'ordina' }))), cx.tocco && el('p', 'spiega consiglio', t(cx.aperta('negozio') ? 'negozio.tocca_per_vendere' : 'borsa.tocca'))) : el('p', 'spiega', t(cx.tocco ? 'magazzino.aiuto' : 'magazzino.aiuto_pc')), f.stretta && fonte === 'magazzino' && bottone(t('magazzino.apri_borsa'), () => cx.apri('borsa'), 'grande'), cx.tocco && fonte === 'borsa' && cx.aperta('magazzino') && el('p', 'spiega', t('magazzino.tocca_per_mettere')));

    /** sul telefono il dito che va dalla griglia al taschino passa su un pezzo di carta vuoto: non è un'uscita verso il mondo */
    const versoTasca = (k: PointerEvent) => { const r = tasca && tasca.n.getBoundingClientRect(); return !!r && k.clientX > r.left - 26 && k.clientX < r.right + 26 && k.clientY > r.top - 26 && k.clientY < r.bottom + 26; };
    function attacca(n: HTMLElement, i: number, o: Oggetto, di: Da = fonte) {
      const st = () => cx.arch.stato!, v = voceCatalogo(o.id); f.suggerisci(n, () => (trascino ? null : schedaOggetto(o, st())));
      const vai = () => { const p = principale(cx, f, o, di); f.nascondiScheda(); if (p?.[2]) p[1](); }; n.addEventListener('dblclick', () => { if (!cx.tocco) vai(); });
      n.addEventListener('contextmenu', (e) => { e.preventDefault(); if (cx.tocco) return; const s = schedaOggetto(o, st()); s.append(azioniOggetto(cx, f, o, di)); f.mostraScheda(s, n.getBoundingClientRect(), true); });
      n.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return; e.preventDefault(); if (e.ctrlKey && di === 'borsa') { f.nascondiScheda(); return mostraOggetto(o); } if (e.shiftKey && di === 'borsa' && siDivide(cx, o)) { f.nascondiScheda(); return dividi(cx, f, o); } n.setPointerCapture(e.pointerId); const x0 = e.clientX, y0 = e.clientY, r = n.getBoundingClientRect(), cella = griglie[0].getBoundingClientRect().width / COLONNE; let ombra: HTMLElement | null = null, invito: HTMLElement | null = null, porta: HTMLElement | null = null, uscito = false, sulFabbro = false, segno: HTMLElement | null = null, a = -1, dove: Da = di, /** casella del taschino sotto il dito */ sicura: HTMLElement | null = null, tenuto = !cx.tocco, mosso = false;
        // sul telefono si solleva tenendo premuto: un gesto veloce fa solo scorrere la pagina
        const molla = (k: TouchEvent) => { if (tenuto) k.preventDefault(); }, orologio = cx.tocco ? setTimeout(() => { tenuto = true; if (cx.imp.vibra) navigator.vibrate?.(14); solleva(); }, TIENI) : 0; if (cx.tocco) n.addEventListener('touchmove', molla, { passive: false });
        const solleva = () => { trascino = true; classe(cx.radice, 'trascina', true); classe(cx.radice, 'trascina-v', vaInVeloce(o.id)); f.nascondiScheda(); ombra = pezzo(o); ombra.classList.add('ombra'); ombra.style.width = r.width + 'px'; ombra.style.height = r.height + 'px'; cx.radice.append(ombra); segno = el('i', 'segno'); { const b = cx.radice.getBoundingClientRect(); ombra.style.transform = `translate(${r.x - b.x}px,${r.y - b.y}px)`; } n.classList.add('via'); };
        const muovi = (k: PointerEvent) => {
          if (!ombra) { if (Math.hypot(k.clientX - x0, k.clientY - y0) < SOGLIA) return; if (!tenuto) { mosso = true; return clearTimeout(orologio); } solleva(); }
          if (!ombra) return; const b = cx.radice.getBoundingClientRect(), dito = document.elementFromPoint(k.clientX, k.clientY); ombra.style.transform = `translate(${k.clientX - b.x - (x0 - r.x)}px,${k.clientY - b.y - (y0 - r.y)}px)`;
          const ling2 = dito?.closest<HTMLElement>('[data-pagina]'); if (ling2 && !ling2.classList.contains('si') && ling2.dataset.fonte === fonte && (di === 'taschino' || i < CASELLE)) { pagine[fonte] = +ling2.dataset.pagina!; disegna(n); }
          ombra.classList.remove('sul-fabbro'); const g = dito?.closest<HTMLElement>('.griglia'); a = -1; if (g) { dove = g.dataset.fonte as Fonte; const q = g.getBoundingClientRect(), c = Math.floor((k.clientX - (x0 - r.x) + cella / 2 - q.x) / (q.width / COLONNE)), w = Math.floor((k.clientY - (y0 - r.y) + cella / 2 - q.y) / (q.height / RIGHE)); if (c >= 0 && w >= 0 && c < COLONNE && w < RIGHE) { const j = +g.dataset.pag! * PER_PAGINA + w * COLONNE + c; if (g.classList.contains('sacca') || (i >= CASELLE && dove === 'borsa')) { /* i materiali non hanno un posto da scegliere */ } else if (caselleCoperte(j, v.ingombro)) { a = j; g.append(segno!); segno!.style.gridArea = `${w + 1} / ${c + 1} / span ${v.ingombro[1]} / span ${v.ingombro[0]}`; classe(segno!, 'no', !cisiSta(caselleDi(st(), dove), j, v.ingombro, dove === di ? [i] : [])); } } }
          segno!.hidden = a < 0; const c2 = di === 'magazzino' ? null : dito?.closest<HTMLElement>('[data-tasca]') ?? null; if (c2 !== sicura) { sicura?.classList.remove('sopra'); sicura = c2; sicura?.classList.add('sopra'); }
          if (di !== 'taschino') mostraFabbro(k, !!dito?.closest('.griglia,.taschino') || versoTasca(k));
        };
        // un'arma o un'armatura si può lasciare sul Fabbro in carne e ossa: si apre la forgia con il pezzo già sull'incudine
        const mostraFabbro = (k: PointerEvent, inBorsa: boolean) => {
          const p = fonte === 'borsa' && v.posto && !cx.aperta('fabbro') ? cx.persona('fabbro') : null; if (!p?.vicina) { invito?.remove(); invito = null; porta?.remove(); porta = null; sulFabbro = false; return classe(cx.radice, 'verso-mondo', false); }
          if (cx.tocco && !uscito) { // sul telefono la borsa copre tutto: portando il pezzo fuori dalla griglia la borsa sparisce finché non si lascia, e si vede chi c'è
            if (!porta) { porta = el('div', 'porta-fuori', iconaDi(o.id, o.piu, 96), el('span', '', t('fabbro.porta'))); cx.radice.append(porta); } const r2 = porta.getBoundingClientRect();
            if (inBorsa && !(k.clientX > r2.left && k.clientX < r2.right && k.clientY > r2.top && k.clientY < r2.bottom)) return; uscito = true; classe(cx.radice, 'verso-mondo', true); if (cx.imp.vibra) navigator.vibrate?.(10); }
          const b = cx.radice.getBoundingClientRect(); if (uscito) { a = -1; segno!.hidden = true; /* il dito non copre il pezzo: sta sopra, tutto dentro lo schermo */ ombra!.style.transform = `translate(${Math.max(6, Math.min(b.width - r.width - 6, k.clientX - b.x - r.width / 2))}px,${Math.max(6, Math.min(b.height - r.height - 6, k.clientY - b.y - r.height - 26))}px)`; }
          const mezzo = Math.max(cx.tocco ? 44 : 30, (p.giu - p.su) * 0.36), scoperto = cx.tocco || !document.elementFromPoint(k.clientX, k.clientY)?.closest('.finestra');
          sulFabbro = scoperto && Math.abs(k.clientX - p.x) < mezzo && k.clientY > p.su - 34 && k.clientY < p.giu + 12;
          if (!invito) { invito = el('div', 'invito-fabbro', el('i', 'spigolo'), el('i', 'spigolo'), el('i', 'spigolo'), el('i', 'spigolo'), el('span', '')); cx.radice.append(invito); } invito.style.transform = `translate(${p.x - b.x - mezzo}px,${p.su - b.y - 8}px)`; invito.style.width = mezzo * 2 + 'px'; invito.style.height = p.giu - p.su + 16 + 'px'; classe(invito, 'si', sulFabbro); { const n = invito.lastElementChild!, dice = t(sulFabbro ? 'fabbro.lascia_ora' : 'fabbro.lascia'); if (n.textContent !== dice) n.textContent = dice; }
          // sopra di lui il pezzo esce dalla carta e gli sta di fianco: il Fabbro non si copre mai
          classe(ombra!, 'sul-fabbro', sulFabbro || uscito); if (sulFabbro) { const q = 1.12, w = r.width * q, h = r.height * q, destra = Math.max(k.clientX + 14, p.x + mezzo + 4), x = destra + w < b.right - 6 ? destra : Math.min(k.clientX - 14, p.x - mezzo - 6) - w; ombra!.style.transform = `translate(${x - b.x}px,${Math.max(6, Math.min(b.height - h - 6, Math.max(p.su - b.y + 2, k.clientY - b.y - h * 0.62)))}px) scale(${q})`; }
        };
        const fine = (k: PointerEvent) => {
          clearTimeout(orologio); n.removeEventListener('touchmove', molla);
          n.removeEventListener('pointermove', muovi); n.removeEventListener('pointerup', fine); n.removeEventListener('pointercancel', fine);
          if (!ombra) { if (cx.tocco && !mosso && k.type === 'pointerup') { const s = schedaOggetto(o, st()); s.append(azioniOggetto(cx, f, o, di)); f.mostraScheda(s, n.getBoundingClientRect(), true); } return; }
          ombra.remove(); segno?.remove(); invito?.remove(); porta?.remove(); classe(cx.radice, 'verso-mondo', false); classe(cx.radice, 'trascina', false); classe(cx.radice, 'trascina-v', false); trascino = false; n.classList.remove('via'); const su = document.elementFromPoint(k.clientX, k.clientY);
          sicura?.classList.remove('sopra'); if (k.type === 'pointerup') {
            if (sicura) { const q = +sicura.dataset.tasca!; if (di === 'borsa') cx.operazione(chiedeTasca('metti', i, q)); else if (q !== i) cx.operazione(chiedeTasca('sposta', i, q)); return disegna(); }
            if (di === 'taschino') { if (a >= 0) cx.operazione(chiedeTasca('togli', i, a)); return disegna(); }
            const posto = su?.closest<HTMLElement>('[data-veloce]'); if (posto && di === 'borsa') { if (vaInVeloce(o.id)) cx.invia({ t: 'veloce', casella: +posto.dataset.veloce!, id: o.id }); else cx.avviso(t('veloce.non_va'), 'cattivo'); return disegna(); }
            if (cx.tocco && di === 'borsa' && Math.hypot(k.clientX - x0, k.clientY - y0) < SOGLIA && siDivide(cx, o)) { disegna(); return dividi(cx, f, o); }
            if (sulFabbro) { if (o.bloccato) cx.avviso(t('motivo.bloccato'), 'cattivo'); else cx.apri('fabbro', o.uid); } else if (uscito) { /* lasciato altrove: il pezzo torna al suo posto */ } else if (a >= 0) { if (di === 'borsa' && dove === 'borsa') { if (a !== i) cx.invia({ t: 'sposta', da: i, a }); } else cx.operazione((op) => ({ t: 'magazzino', op, azione: di === dove ? 'sposta' : dove === 'magazzino' ? 'deposita' : 'preleva', da: i, a }) as Comando); }
            else if (di === 'borsa') { if (su?.closest('.f-personaggio') && v.posto) cx.invia({ t: 'indossa', casella: i }); else if (su?.closest('.f-fabbro') && v.posto) cx.apri('fabbro', o.uid); else if (su?.closest('.f-negozio')) vendi(cx, f, o); else if (!su?.closest('.finestra,.tondo') && !o.bloccato) butta(cx, f, o); }
          }
          disegna();
        };
        n.addEventListener('pointermove', muovi); n.addEventListener('pointerup', fine); n.addEventListener('pointercancel', fine);
      });
    }
    /** le pagine in più che vende il Custode (docs/41): valgono per tutto il conto */ const inPiu = el('div', 'pagina-in-piu');
    function vendePagina(st: StatoGiocatore) {
      const costo = fonte === 'magazzino' && servizioAcceso('pagine') ? prezzoPagina(Math.max(CASELLE_MAGAZZINO, st.magazzino?.length ?? 0)) : null; if (costo === null) return inPiu.replaceChildren();
      const b = bottone(t('borgo.pagina_compra', { n: num(costo) }), () => f.chiedi(t(cx.rete ? 'borgo.pagina_chiedi' : 'borgo.pagina_chiedi_solo', { n: num(costo) }), t('negozio.compra'), () => cx.operazione((op) => ({ t: 'villaggio', op, fai: 'pagina' }) as Comando, (e) => { if (e.ok) cx.avviso(t('borgo.pagina_fatta'), 'buono'); })), 'grande'); const presto = st.livello < VILLAGGIO.pagine.dalLivello, pochi = st.aurei < costo; b.disabled = presto || pochi; inPiu.replaceChildren(b, ...(presto || pochi ? [el('p', 'spiega', presto ? t('borgo.pagina_dal', { n: VILLAGGIO.pagine.dalLivello }) : t('borgo.non_bastano', { n: num(costo - st.aurei) }))] : []));
    }
    if (fonte === 'magazzino') nodo.append(inPiu);
    function disegna(tieni?: HTMLElement) {
      const st = cx.arch.stato; if (!st) return; if (!tieni) { prepara(); vendePagina(st); } const tutte = caselleDi(st, fonte), n = griglie.length, p = pagine[fonte] - (pagine[fonte] % n), inSacca = fonte === 'borsa' && sacca, mat = inSacca ? tutte.flatMap((o, i) => (o && i >= CASELLE ? [i] : [])) : [];
      classe(nodo, 'in-sacca', inSacca); if (veloci) veloci.disegna(); if (tasca && !tieni) tasca.disegna();
      griglie.forEach((griglia, j) => {
        const vani: HTMLElement[] = [], pezzi: HTMLElement[] = [], pag = p + j; griglia.dataset.pag = String(pag); classe(griglia, 'sacca', inSacca);
        const qui = inSacca ? mat.slice(j * PER_PAGINA, j === n - 1 ? undefined : (j + 1) * PER_PAGINA) : [];
        for (let k = 0, fino = Math.max(PER_PAGINA, Math.ceil(qui.length / COLONNE) * COLONNE); k < fino; k++) {
          const area = `${Math.floor(k / COLONNE) + 1} / ${(k % COLONNE) + 1}`, vano = el('i', 'vano'); vano.style.gridArea = area; vani.push(vano);
          const i = inSacca ? qui[k] ?? -1 : pag * PER_PAGINA + k, vero = tutte[i]; if (!vero) continue; const o = cx.arch.visto(vero); const v = voceCatalogo(o.id), q = pezzo(o); q.style.gridArea = `${area} / span ${v.ingombro[1]} / span ${v.ingombro[0]}`; if ((v.posto || v.abilita) && (st.livello < v.livello || !v.classi.includes(st.classe))) q.classList.add('non-mio'); if (fonte === 'borsa' && !inSacca && !FILTRI[filtro](v)) q.classList.add('spento'); attacca(q, i, o); pezzi.push(q);
        }
        // l'elemento che si sta trascinando resta nella pagina, altrimenti il browser perde il dito
        if (tieni?.parentElement === griglia) { tieni.style.opacity = '0'; tieni.style.pointerEvents = 'none'; for (const k of [...griglia.children]) if (k !== tieni) k.remove(); griglia.append(...vani, ...pezzi); } else griglia.replaceChildren(...vani, ...pezzi);
      });
      [...ling.children].forEach((b, q0) => { if ((b as HTMLElement).classList.contains('materiali')) return classe(b as HTMLElement, 'si', inSacca); const q = q0 * n; classe(b as HTMLElement, 'si', !inSacca && q === p); classe(b as HTMLElement, 'ha', fonte === 'borsa' && filtro !== 'tutto' && tutte.slice(q * PER_PAGINA, (q + n) * PER_PAGINA).some((o) => !!o && FILTRI[filtro](voceCatalogo(o.id)))); }); if (filtri) for (const b of filtri.children) classe(b as HTMLElement, 'si', (b as HTMLElement).dataset.filtro === filtro); soldi.replaceChildren(copia(iconaOggetto('aurei', 1, 0, 40)), el('b', '', num(st.aurei)));
    }
    disegna();
    return { larga: cx.tocco ? 420 : 296, nodo, gira() { if (griglie.length !== quante()) disegna(); }, aggiorna(c) { if (veloci && c.has('veloce')) veloci.disegna(); if (tasca && c.has('fama')) tasca.disegna(); if (!trascino && (c.has(fonte) || (!!tasca && c.has('taschino')) || c.has('aurei') || c.has('livello'))) { f.nascondiScheda(true); disegna(); } } };
  };
}
export const borsa = contenitore('borsa'), magazzino = contenitore('magazzino');
