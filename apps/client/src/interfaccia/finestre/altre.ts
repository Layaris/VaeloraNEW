// Negozio, gruppo, impostazioni, morte.
import { TESTI } from '../accessibile.ts';
import type { Comando, Oggetto } from '@vaelora/protocol';
import { BOTTEGA_TINTURE, DATI, listino, tintureAccese, voceCatalogo } from '@vaelora/shared';
import { bottone, classe, copia, el, num, perc, scrivi, t, tr, LINGUA, cambiaLingua } from '../dom.ts';
import type { Contesto } from '../contesto.ts';
import { iconaAbilita } from '../icone-abilita.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { codiceDi, nomeTasto, NOMI, SCHEMI, TASTI_BASE, type AzioneTasto } from '../impostazioni.ts';
import { sceltaSchema } from './comandi.ts';
import { iconaDi, nomeOggetto, schedaOggetto, valoreInRiga } from '../oggetti-ui.ts';
import { rigaPersa } from '../protezioni.ts';
import { ritratto } from '../ritratti.ts';
import { borsa } from './borsa.ts';
import { richiama } from './cerca.ts';
import { sfida } from './duello.ts';
import { richiesteAltri } from './persone.ts';
import { soglie } from '../veloce.ts';
import { fuochi } from './servizi.ts';
import { tinture } from './belle.ts';
import type { Corpo, Costruttore } from './telaio.ts';
import { daSolo, inCripta, siRicomincia } from './cripta.ts';
import { inGuerra, rientroTra } from './guerra.ts';

/** Prima le cose che finiscono sempre (pozioni, pergamene), poi i pezzi della serie giusta per il livello, poi le serie passate dalla più vicina, in fondo quelle di domani. */
function inOrdine(merce: { voce: string; prezzo: number }[], livello: number) {
  const con = merce.map((m) => ({ m, v: voceCatalogo(m.voce) })), meglio = Math.max(0, ...con.filter(({ v }) => v.posto && v.livello <= livello).map(({ v }) => v.livello));
  const gruppo = ({ v }: (typeof con)[number]) => (!v.posto ? 0 : v.livello === meglio ? 1 : v.livello < meglio ? 2 : 3), titoli = ['negozio.sempre', 'negozio.adatti', 'negozio.passati', 'negozio.dopo']; let ultimo = -1;
  return con.map((k) => ({ ...k, g: gruppo(k) })).sort((a, b) => a.g - b.g || (a.g === 2 ? b.v.livello - a.v.livello : a.g === 3 ? a.v.livello - b.v.livello : 0)).flatMap(({ m, g }) => { const nuovo = g !== ultimo; ultimo = g; return nuovo ? [titoli[g], m] : [m]; });
}
const vetrina = (id: string): Oggetto => { const v = voceCatalogo(id); return { uid: '-', id, quanti: 1, piu: 0, rarita: 'comune', livello: v.serie ?? v.livello }; };
export const negozio: Costruttore = (cx, f, chi = 'mercante_generale') => {
  const nodo = el('div', 'negozio'), png = [...cx.arch.enti.values()].find((n) => n.e.modello === chi), lista = el('div', 'merce scorre'); let soloMie = true, dietro = false; /** telefono: la borsa sta qui dentro, dietro la terza linguetta */ let mia: Corpo | null = null; /** solo dalla Mercante di Stoffe: le tinture */ let panni: Corpo | null = null; const senzaPanni = () => { panni?.chiusa?.(); panni = null; };
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const lingua = (k: string, si: boolean, vai: () => void) => { const b = el('button', si ? 'si' : '', t(k)); b.addEventListener('click', () => { f.nascondiScheda(); vai(); lista.scrollTop = 0; disegna(); }); return b; }, linguette = () => el('div', 'linguette', lingua('negozio.merce', !mia && !panni && !dietro, () => { mia = null; senzaPanni(); dietro = false; }), chi === BOTTEGA_TINTURE && tintureAccese() && lingua('tinte.linguetta', !!panni, () => { mia = null; panni ??= tinture(cx, f); }), lingua('negozio.riacquista', !mia && !panni && dietro, () => { mia = null; senzaPanni(); dietro = true; }), cx.tocco && lingua('negozio.mia_borsa', !!mia, () => { senzaPanni(); mia ??= borsa(cx, f); }));
    if (mia) return nodo.replaceChildren(linguette(), el('div', 'f-borsa', mia.nodo)); if (panni) return nodo.replaceChildren(linguette(), panni.nodo); const alto = lista.scrollTop, riga = (o: Oggetto, prezzo: number, nome: string, compra: (q: number) => void, dieci: boolean, scritta: string) => {
      const v = voceCatalogo(o.id), puo = s.aurei >= prezzo, mini = el('div', 'miniatura', iconaDi(o.id, o.piu, 56)), n = el('div', 'voce' + (puo ? '' : ' cara') + (s.livello < v.livello ? ' tardi' : ''), mini, el('div', 'chi', el('span', '', nome), el('small', '', t('nome.livello', { n: v.livello })), valoreInRiga(o, s)), el('div', 'prezzo', copia(iconaOggetto('aurei', 1, 0, 32)), num(prezzo)));
      if (dieci) { const d = bottone('x10', () => compra(10), 'dieci'); d.append(el('small', '', num(prezzo * 10))); d.disabled = s.aurei < prezzo * 10; n.append(d); } const b = bottone(scritta, () => compra(1), 'forte'); b.disabled = !puo; n.append(b);
      const scheda = () => schedaOggetto(o, s, { prezzo: t('negozio.costa', { n: num(prezzo) }) }); f.suggerisci(mini, scheda); if (cx.tocco) mini.addEventListener('click', () => f.mostraScheda(scheda(), n.getBoundingClientRect(), true)); return n;
    };
    const righe = dietro ? (s.venduti ?? []).map((v) => riga(v.oggetto, v.aurei, nomeOggetto(v.oggetto), () => cx.operazione((op) => ({ t: 'riacquista', op, uid: v.oggetto.uid }) as Comando), false, t('negozio.riprendi')))
      : inOrdine(listino(chi, s.livello).filter((v) => !soloMie || voceCatalogo(v.voce).classi.includes(s.classe)), s.livello).map((k) => { if (typeof k === 'string') return el('div', 'capoverso', t(k)); const { voce, prezzo } = k; const v = voceCatalogo(voce); return riga(vetrina(voce), prezzo, tr(v.nome), (q) => cx.operazione((op) => ({ t: 'compra', op, negozio: chi, voce, quanti: q }), (e) => { if (e.ok) cx.avviso(t('negozio.comprato', { nome: (q > 1 ? q + ' ' : '') + tr(v.nome) }), 'buono'); }), !!v.pozione, t('negozio.compra')); });
    lista.replaceChildren(...(righe.length ? righe : [el('p', 'spiega', t('negozio.vuoto'))]), ...(dietro ? [] : fuochi(cx, f, chi)));
    const sp = el('button', 'spunta' + (soloMie ? ' si' : ''), el('i'), el('span', '', t('negozio.solo_mie'))), chiaro = el('div', 'soldi', copia(iconaOggetto('aurei', 1, 0, 40)), el('b', '', num(s.aurei))); sp.addEventListener('click', () => { soloMie = !soloMie; disegna(); });
    nodo.replaceChildren(linguette(), el('div', 'piede', dietro ? el('span') : sp, chiaro), lista, cx.tocco ? '' : el('p', 'spiega', t('negozio.vendi_pc'))); lista.scrollTop = alto;
  }
  disegna(); return { titolo: png?.e.nome ?? t('png.' + chi), larga: 480, nodo, gira() { mia?.gira?.(); }, chiusa: senzaPanni, aggiorna(c) { if (mia ?? panni) (mia ?? panni)!.aggiorna?.(c); else if (c.has('aurei') || c.has('livello') || c.has('venduti')) disegna(); } };
};

interface Ruolo { id: string; nome: string; effetto: string; valori: Record<string, number>; dalComando: number }
const RUOLI = DATI.gruppo.ruoli as unknown as Ruolo[];
/** il valore del gradino più alto raggiunto (come nella simulazione) */
const gradino = (v: Record<string, unknown>, l: number) => Object.entries(v).reduce((u, [k, x]) => (typeof x === 'number' && l >= +k ? x : u), 0);
export const gruppo: Costruttore = (cx, f) => {
  const nodo = el('div', 'gruppo-f'); let sceglie: number | null = null;
  /** i sette ruoli da dare a un compagno: spenti quelli che il Comando non permette ancora */
  function ruoliPer(chi: number, suo: string | undefined, comando: number, presi: Map<string, number>, pieno: boolean) {
    const uguali = comando >= DATI.gruppo.comando.massimo ? DATI.gruppo.stessoRuolo.a20 : DATI.gruppo.stessoRuolo.finoA19, dai = (ruolo: string | null) => { cx.invia({ t: 'gruppo', azione: 'ruolo', chi, ruolo }); sceglie = null; disegna(); };
    return el('div', 'ruoli', ...RUOLI.map((r) => { const chiuso = comando < r.dalComando, b = el('button', 'ruolo' + (suo === r.id ? ' si' : ''), copia(iconaAbilita('ruolo_' + r.id)), el('div', '', el('b', '', tr(r.nome)), el('small', '', chiuso ? t('gruppo.dal_comando', { n: r.dalComando }) : `+${perc(gradino(r.valori, comando))} ${tr(r.effetto)}`))); b.disabled = chiuso || (suo !== r.id && ((pieno && !suo) || (presi.get(r.id) ?? 0) >= uguali)); b.addEventListener('click', () => dai(suo === r.id ? null : r.id)); return b; }), suo ? bottone(t('gruppo.togli_ruolo'), () => dai(null)) : false);
  }
  function disegna() {
    const g = cx.arch.gruppo, s = cx.arch.stato, mio = cx.arch.io; nodo.replaceChildren(); if (!s) return; const capo = !g || g.capo === mio, sicuro = (k: string, chi: string, fai: () => void) => bottone(t('gruppo.' + k), () => f.chiedi(t(`gruppo.${k}_sicuro`, { nome: chi }), t('gruppo.' + k), fai));
    if (!g) nodo.append(el('p', 'spiega', t('gruppo.vuoto')));
    else {
      nodo.append(el('div', 'premi', el('span', '', t('gruppo.bonus', { p: perc(g.bonusEsp) })), el('span', '', t('gruppo.affiatamento', { p: perc(g.affiatamento) }))));
      const comando = g.comando ?? 0, quanti = g.ruoli ?? 0, presi = new Map<string, number>(); let dati = 0; for (const m of g.membri) if (m.ruolo) { dati++; presi.set(m.ruolo, (presi.get(m.ruolo) ?? 0) + 1); }
      if (comando || capo) nodo.append(el('p', 'spiega comando', quanti ? t('gruppo.comando', { n: comando, dati, quanti }) : t('gruppo.senza_comando')));
      for (const m of g.membri) { const r = el('div', 'membro' + (m.vicino ? '' : ' lontano'), el('div', 'volto', ritratto(m.classe, 'm')), el('div', 'chi', el('span', '', m.id === g.capo && copia(simbolo('corona', 32)), m.nome), el('small', '', `${t('classe.' + m.classe)} · ${t('nome.livello', { n: m.livello })}`), !m.vicino && m.id !== mio && el('small', '', t('gruppo.lontano'))), el('small', 'stato', m.id === mio ? t('gruppo.tu') : '')), ruolo = RUOLI.find((k) => k.id === m.ruolo); if (ruolo) { const i = el('i', 'insegna', copia(iconaAbilita('ruolo_' + ruolo.id))); i.title = `${tr(ruolo.nome)}: ${tr(ruolo.effetto)}`; r.insertBefore(i, r.lastChild); }
        if (capo && quanti && m.id !== mio) r.append(bottone(t('gruppo.da_ruolo'), () => { sceglie = sceglie === m.id ? null : m.id; disegna(); }, sceglie === m.id ? 'si' : '')); if (capo && m.id !== mio) r.append(sicuro('capo', m.nome, () => cx.invia({ t: 'gruppo', azione: 'capo', chi: m.id })), sicuro('espelli', m.nome, () => cx.invia({ t: 'gruppo', azione: 'espelli', chi: m.id }))); nodo.append(r); if (capo && quanti && sceglie === m.id && m.id !== mio) nodo.append(ruoliPer(m.id, m.ruolo, comando, presi, dati >= quanti)); }
      const modi = el('div', 'scelta'); for (const m of ['equa', 'livello'] as const) { const b = bottone(t('gruppo.modo_' + m), () => cx.invia({ t: 'gruppo', azione: 'modo', modo: m }), g.modo === m ? 'si' : ''); b.disabled = !capo; modi.append(b); } nodo.append(el('div', 'capo', el('span', '', t('gruppo.divisione'))), capo ? modi : el('p', 'modo-scelto', t('gruppo.modo_' + g.modo)), el('p', 'spiega', t('gruppo.spiega_' + g.modo) + (capo ? '' : ' ' + t('gruppo.decide_capo'))), sicuro('esci', '', () => cx.invia({ t: 'gruppo', azione: 'esci' })), richiama(cx));
    }
    const io = cx.arch.enti.get(mio), dist = (n: { x: number; z: number }) => (io ? Math.hypot(n.x - io.x, n.z - io.z) : 0), vicini = [...cx.arch.enti].filter(([id, n]) => n.e.tipo === 'giocatore' && id !== mio && !n.e.ostile).sort((a, b) => dist(a[1]) - dist(b[1])).slice(0, 5);
    nodo.append(el('div', 'capo', el('span', '', t('gruppo.vicini')))); if (!vicini.length) nodo.append(el('p', 'spiega', t('gruppo.nessuno_vicino'))); for (const [id, n] of vicini) nodo.append(el('div', 'membro vicino', el('div', 'chi', el('span', '', n.e.nome), el('small', '', t('nome.livello', { n: n.e.livello }))), s.livello >= DATI.regole.pvp.livelloMinimo && bottone(t('duello.proponi'), () => sfida(cx, f, id, n.e.nome)), s.livello >= DATI.regole.scambio.dalLivello && bottone(t('scambio.chiedi'), () => cx.invia({ t: 'scambio', azione: 'chiedi', chi: id })), capo && !g?.membri.some((m) => m.id === id) && bottone(t('gruppo.invita'), () => cx.invia({ t: 'gruppo', azione: 'invita', chi: id }), 'forte')));
  }
  disegna(); return { larga: 560, nodo, aggiorna(c) { if (c.has('gruppo')) disegna(); } };
};

/** la visuale che segue il nemico è della camera, che legge questa voce quando si entra; se ascolta anche l'evento la cambia subito e lo dice con preventDefault */
const SEGUE = 'vaelora.cameraAiuto';
function spuntaSegue() {
  let si = true; try { si = localStorage.getItem(SEGUE) !== '0'; } catch { /* memoria vietata */ }
  const b = el('button', 'spunta segue' + (si ? ' si' : ''), el('i'), el('span', '', t('imp.cameraAiuto'))), dopo = el('p', 'spiega', t('imp.cameraDopo')); dopo.hidden = true; b.setAttribute('aria-pressed', String(si));
  b.addEventListener('click', () => { si = !si; classe(b, 'si', si); b.setAttribute('aria-pressed', String(si)); try { localStorage.setItem(SEGUE, si ? '1' : '0'); } catch { /* si gioca lo stesso */ } dopo.hidden = !dispatchEvent(new CustomEvent(SEGUE, { detail: si, cancelable: true })); });
  return [b, dopo];
}
export const impostazioni: Costruttore = (cx) => {
  const nodo = el('div', 'impostazioni'), altri = richiesteAltri(cx); let aspetta: AzioneTasto | null = null;
  const ascolta = (e: KeyboardEvent) => { if (!aspetta) return; e.preventDefault(); e.stopImmediatePropagation(); if (/^(Control|Meta)/.test(e.code)) return; /* si aspetta il tasto che viene insieme */ const T = cx.imp.tasti, c = codiceDi(e); if (e.code !== 'Escape') { const altro = (Object.keys(T) as AzioneTasto[]).find((k) => T[k] === c); if (altro) T[altro] = T[aspetta]; T[aspetta] = c; cx.applica(); } aspetta = null; disegna(); }; window.addEventListener('keydown', ascolta, true);
  function disegna() {
    const i = cx.imp, capo = (k: string) => el('div', 'capo', el('span', '', t(k)));
    const corsa = (k: string, v: number, min: number, max: number, f: (v: number) => void) => { const c = el('input'), b = el('b', '', perc(v)), dip = () => c.style.setProperty('--p', `${((+c.value - min) / (max - min)) * 100}%`); Object.assign(c, { type: 'range', min: String(min), max: String(max), step: '0.05', value: String(v) }); dip(); c.addEventListener('input', () => { dip(); b.textContent = perc(+c.value); f(+c.value); }); /* chi scorre la pagina partendo da una barra non vuole cambiarla: quando il telefono si prende il gesto torna il valore di prima */ let prima = String(v), preso = false; const torna = () => { c.value = prima; dip(); b.textContent = perc(+prima); f(+prima); }; c.addEventListener('pointerdown', () => { prima = c.value; preso = false; }, true); c.addEventListener('pointercancel', () => { preso = true; torna(); }); c.addEventListener('change', () => { if (preso) { preso = false; torna(); } cx.applica(); }); return el('label', 'corsa', el('span', '', t(k)), c, b); };
    const spunta = (k: 'mioNome' | 'danni' | 'mancino' | 'vibra' | 'contrasto' | 'fermo' | 'lampi' | 'sottotitoli' | 'muto' | 'mono' | 'unaMano' | 'velo') => { const b = el('button', 'spunta' + (i[k] ? ' si' : ''), el('i'), el('span', '', t('imp.' + k))); b.setAttribute('aria-pressed', String(i[k])); b.addEventListener('click', () => { i[k] = !i[k]; classe(b, 'si', i[k]); b.setAttribute('aria-pressed', String(i[k])); cx.applica(); }); return b; };
    const segue = spuntaSegue(), testi = el('div', 'scelta', ...TESTI.map((k, n) => bottone(t('imp.testi_' + n), () => { i.testi = k; cx.applica(); disegna(); }, i.testi === k ? 'si' : '')));
    const lingue = el('div', 'scelta', ...(['it', 'en'] as const).map((k) => bottone(k === 'it' ? 'Italiano' : 'English', () => { if (k !== LINGUA) cambiaLingua(k); }, LINGUA === k ? 'si' : '')));
    const colori = el('div', 'scelta', ...(['no', 'rossoverde', 'blugiallo'] as const).map((k) => bottone(t('imp.colori_' + k), () => { i.daltonici = k; cx.applica(); disegna(); }, i.daltonici === k ? 'si' : '')));
    const nomi = el('div', 'scelta nomi', ...NOMI.map((k) => bottone(t('imp.nomi_' + k), () => { i.nomi = k; cx.applica(); disegna(); }, i.nomi === k ? 'si' : '')));
    nodo.replaceChildren(el('div', 'col', ...(cx.rete ? [capo('accesso.conto'), el('div', 'scelta', bottone(t('accesso.conto'), () => cx.apri('conto')), bottone(t('canali.titolo'), () => cx.apri('canali')))] : []), capo('imp.audio'), ...(['generale', 'musica', 'effetti', 'ambiente'] as const).map((k) => corsa('imp.' + k, i.volumi[k], 0, 1, (v) => { i.volumi[k] = v; cx.applica(); })), capo('imp.lingua'), lingue, ...soglie(cx, corsa), capo('imp.interfaccia'), corsa('imp.scala', i.scala, 0.8, 1.3, (v) => { i.scala = v; }), el('p', 'voce-nomi', t('imp.nomi')), nomi, cx.tocco ? null : el('p', 'spiega', t('imp.nomi_tasto', { tasto: nomeTasto(i.tasti.nomi) })), spunta('mioNome'), spunta('danni'), ...segue, cx.tocco && spunta('mancino'), cx.tocco && spunta('vibra'), capo('imp.vedere'), el('p', 'voce-nomi', t('imp.testi')), testi, el('p', 'voce-nomi', t('imp.colori')), colori, spunta('contrasto'), spunta('fermo'), spunta('lampi'), corsa('imp.scossa', i.scossa, 0, 1, (v) => { i.scossa = v; }), cx.tocco && spunta('velo'), capo('imp.sentire'), spunta('sottotitoli'), el('p', 'spiega', t('imp.sottotitoli_dice')), spunta('muto'), spunta('mono'), el('p', 'spiega', t('imp.mono_dice')), cx.tocco && capo('imp.muovere'), cx.tocco && spunta('unaMano'), cx.tocco && el('p', 'spiega', t('imp.unaMano_dice')), capo('richieste.titolo'), altri.nodo));
    if (cx.tocco) return; const l = el('div', 'tasti'); for (const k of Object.keys(TASTI_BASE) as AzioneTasto[]) l.append(el('div', 'riga', el('span', '', t('tasto.' + k)), bottone(aspetta === k ? '…' : nomeTasto(i.tasti[k]), () => { aspetta = k; disegna(); }, 'piccolo' + (aspetta === k ? ' si' : ''))));
    nodo.append(el('div', 'col', capo('imp.comandi'), sceltaSchema(cx, disegna), l, el('p', 'spiega', t(aspetta ? 'imp.premi_tasto' : 'imp.cambia_tasto')), bottone(t('imp.ripristina'), () => { i.tasti = { ...SCHEMI[i.schema] }; cx.applica(); disegna(); })));
  }
  disegna(); return { larga: cx.tocco ? 440 : 780, nodo, aggiorna(c) { if (c.has('richieste')) altri.disegna(); }, chiusa() { window.removeEventListener('keydown', ascolta, true); } };
};

/** chi mi ha battuto e, se è un mostro molto più forte, il consiglio di tornarci dopo: chi comincia altrimenti non capisce perché è caduto */ const TROPPO = 3;
function battuto(cx: Contesto) { const d = cx.arch.battutoDa; return d ? [el('p', 'da-chi', t('morte.da', { nome: d.nome, n: d.livello })), ...(d.mostro && d.livello - (cx.arch.stato?.livello ?? 99) >= TROPPO ? [el('p', 'spiega', t(inCripta(cx) ? 'cripta.consiglio' : 'morte.troppo_forte'))] : [])] : []; }
/** A terra (docs/02.5): aspettare un compagno, rialzarsi, o usare la Lacrima dell'Eco se si è appena persa esperienza */
export const morte: Costruttore = (cx) => {
  const vai = (dove: 'qui' | 'villaggio') => () => cx.invia({ t: 'rialzati', dove }), LACRIMA = 'lacrima_dell_eco', dove = () => cx.arch.stato!.borsa.findIndex((o) => o?.id === LACRIMA && !o.bloccato), chi = el('p', 'chi-rialza'), eco = el('p', 'spiega'), posto = el('div', 'posto-lacrima'), perso = el('div', 'perso'); let prima = '', visto: unknown = null;
  function disegna() {
    if (cx.arch.perso !== visto) { visto = cx.arch.perso; perso.replaceChildren(...rigaPersa(cx.arch.perso)); classe(perso, 'salvo', cx.arch.perso?.chiave === 'anello_spezzato'); }
    const persa = cx.arch.ecoPersa, n = persa <= 0 ? 0 : cx.arch.stato!.borsa.reduce((s, o) => s + (o?.id === LACRIMA ? o.quanti : 0), 0), k = `${persa}|${n}`; if (k === prima) return; prima = k; scrivi(eco, persa <= 0 ? t('morte.niente_perso') : t('morte.eco', { n: num(persa) }));
    posto.replaceChildren(...(n && dove() >= 0 ? [bottone(t('morte.lacrima', { n }), () => cx.operazione((op) => ({ t: 'usa', op, casella: dove() }) as Comando, (e) => { if (!e.ok) return; cx.arch.ecoPersa = 0; cx.avviso(t('lacrima.torna', { n: num((e.dati as { torna: number }).torna) }), 'buono'); disegna(); }), 'grande')] : []));
  }
  const dentro = inCripta(cx), campo = inGuerra(cx), ogni = () => { if (campo) { scrivi(chi, t('guerra.rialza_tra', { n: rientroTra(cx) })); classe(chi, 'si', true); return; } const da = dentro ? siRicomincia(cx) : 0; if (da) { scrivi(chi, t(daSolo(cx) ? 'cripta.ricomincia_solo' : 'cripta.ricomincia', { n: da })); classe(chi, 'si', true); return; } const r = (cx.arch.effettiMiei.get('rialza')?.finoA ?? 0) - cx.arch.ora; scrivi(chi, r > 0 ? t('morte.ti_rialza', { n: Math.ceil(r) }) : t('morte.aspetta')); classe(chi, 'si', r > 0); };
  disegna(); ogni(); return { larga: 440, nodo: el('div', 'morte', el('p', '', t('morte.testo')), ...battuto(cx), ...(campo ? [chi, el('p', 'spiega', t('guerra.rialza_spiega'))] : [perso, eco, posto, chi]), ...(dentro ? [bottone(t('cripta.rialzati'), vai('villaggio'), 'forte grande'), ...(daSolo(cx) ? [] : [el('p', 'spiega', t('cripta.rialzati_spiega'))])] : []), !dentro && !campo && el('div', 'due', bottone(t('morte.qui'), vai('qui')), bottone(t('morte.villaggio'), vai('villaggio'), 'forte'))), ogni, aggiorna: disegna };
};
