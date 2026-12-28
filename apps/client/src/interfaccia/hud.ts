// Interfaccia di gioco: ritratto, bersaglio, gruppo, minimappa, barra, chat, avvisi. Si riscrive solo quello che cambia.
import { assente } from './finestre/compagnia.ts';
import type { CanaleChat, CosaMostrata, Evento, IdEntita } from '@vaelora/protocol';
import { attaccabile, creaMedaglia, segnoModo, titoloFama } from './modo.ts';
import { COSE, DATI, gradoFama, MOSTRI, PIETRE } from '@vaelora/shared';
import type { VistaMondo } from '../contratti.ts';
import type { Campo } from './archivio.ts';
import { regnoMio } from './aura.ts';
import { carta } from './carta.ts';
import type { Contesto } from './contesto.ts';
import { classe, copia, el, haTesto, num, perc, scrivi, t, variabile, tr, decimali, LINGUA } from './dom.ts';
import { iconaAbilita } from './icone-abilita.ts';
import { iconaOggetto, simbolo } from './icone-oggetti.ts';
import { daPrendere, portami, titoloMissione, VERDE } from './finestre/missioni.ts';
import { daSeguire, guidaCaccia, mancaPerIlGrado, parlaPer, passoAdesso, trovato, vaiACaccia, vaiAlPasso, vocePasso } from './finestre/storia.ts';
import { cripta as SALE_SOTTO } from '@vaelora/mappe';
import { capoMostrato, inCripta } from './finestre/cripta.ts';
import { fuoriValle, inGuerra, segnaGuerra } from './finestre/guerra.ts';
import { avversario } from '../guerra/squadra.ts';
import { creaPremi, puoTornare } from './premi.ts';
import { nomeTasto } from './impostazioni.ts';
import { conMostra, mostrata, preparaMostra, scegliMostra } from './mostra.ts';
import { coloreRarita, iconaDi, nomeOggetto } from './oggetti-ui.ts';
import { alone, tela } from './pennello.ts';
import { ritratto } from './ritratti.ts';
import { rigaGesto } from './gesti.ts';
import { missioniDi } from './segno-missione.ts';
import { segno, type Pergamena, type Segnalato } from './segni.ts';

const RIGHE_CHAT = 80, DURATA_AVVISO = 3, RICARICA_POZIONE = DATI.oggetti.consumabili.find((c) => 'ricarica' in c)?.ricarica ?? 8;
export const COLORE_CANALE: Record<string, string> = { vicini: '#f1e7d3', gruppo: '#8fd8ff', compagnia: '#9fe08a', commercio: '#ffcf6a', regno: '#ff9a7a', sistema: '#d9a441', privato: '#e9a6ff' };
export const NOME_ABILITA = new Map<string, string>(DATI.classi.classi.flatMap((c) => [[c.arteBase.id, tr(c.arteBase.nome)] as [string, string], ...c.dottrine.flatMap((d) => d.abilita.map((a) => [a.id, tr(a.nome)] as [string, string]))]));
/** Barra a scorrimento con scia chiara del danno appena preso. */
function barra(cls: string) { const p = el('i', 'pieno'), s = el('i', 'scia'), n = el('b'); return { n: el('div', 'barra ' + cls, s, p, n), metti(v: number, m: number, scritta = true) { const k = String(Math.max(0, Math.min(1, v / (m || 1)))); variabile(p, '--v', k); variabile(s, '--v', k); if (scritta) scrivi(n, `${num(v)} / ${num(m)}`); } }; }
export const direzione = (dx: number, dz: number) => t('rosa.' + ['s', 'se', 'e', 'ne', 'n', 'no', 'o', 'so'][Math.round(((Math.atan2(dx, dz) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8]);

/** di una scritta larga quanto lo schermo conta solo dove ci sono le lettere */
const rettangolo = (n: HTMLElement) => { if (n.tagName !== 'H2' && n.tagName !== 'P') return n.getBoundingClientRect(); const k = document.createRange(); k.selectNodeContents(n); return k.getBoundingClientRect(); };
export function creaHud(cx: Contesto) {
  const { arch, radice } = cx, hud = el('div', 'hud'); radice.append(hud);
  // --- ritratto
  const faccia = el('div', 'faccia'), livello = el('b', 'livello'), medaglia = creaMedaglia(cx), vita = barra('vita'), mana = barra('mana'), effetti = el('div', 'effetti');
  const io = el('div', 'io', faccia, el('div', 'cornice'), vita.n, mana.n, livello, medaglia.n, effetti); faccia.addEventListener('click', () => cx.apri('personaggio')); hud.append(io, medaglia.menu);
  // --- bersaglio
  const bNome = el('span', 'nome'), bLiv = el('b', 'lv'), bVita = barra('vita'), bEff = el('div', 'effetti'), bers = el('div', 'bersaglio targa', el('div', 'su', bLiv, bNome), bVita.n, bEff); hud.append(bers); let bId: IdEntita | null = null, mira: IdEntita | null = null;
  bers.firstElementChild!.addEventListener('click', () => { const n = bId === null ? undefined : arch.enti.get(bId); if (n && bers.classList.contains('giocatore')) { const r = bers.getBoundingClientRect(); cx.menu({ id: bId!, nome: n.e.nome }, r.left, r.bottom + 10); } });
  // --- gruppo
  const gruppo = el('div', 'gruppo'); hud.append(gruppo); let righeGruppo: { id: IdEntita; n: HTMLElement; v: ReturnType<typeof barra>; m: ReturnType<typeof barra> }[] = [];
  // --- minimappa
  const [mq, mx] = tela(344, 344); mq.className = 'mm'; const luogo = el('span'), canale = el('span', 'can'), dovSono = el('span', '', t('zona.sicura')), sicura = el('div', 'zona-sicura', copia(simbolo('sicura', 40, VERDE)), dovSono), esposto = el('div', 'zona-sicura aperta', segnoModo('libera', 40), el('span', '', t('zona.attaccabile'))), coord = el('div', 'coord'), attesaCarta = el('p', 'attesa-carta', t('mappa.si_disegna')), mini = el('div', 'mini', mq, el('div', 'cornice')); let raggioMappa = 46;
  const tondo = (s: string, cls: string, f: () => void) => { const b = el('button', 'tondo ' + cls, copia(simbolo(s))); b.title = t('pulsante.' + s); b.addEventListener('click', f); return b; };
  mini.append(tondo('mappa', 'apri', () => cx.apri('mappa')), tondo('piu', 'piu', () => (raggioMappa = Math.max(22, raggioMappa / 1.4))), tondo('meno', 'meno', () => (raggioMappa = Math.min(130, raggioMappa * 1.4))), el('div', 'luogo', luogo, canale), coord, sicura, esposto, attesaCarta); if (cx.rete) { canale.classList.add('scegli'); canale.addEventListener('click', () => cx.apri('canali')); } let dentro: '' | 'sicura' | 'prato' | null = null, dentroMappa = '', zona = '', zonaDi = ''; hud.append(mini); mq.addEventListener('click', () => cx.apri('mappa'));
  // --- missioni seguite, a destra (docs/17.1): al massimo tre, ognuna si chiude; il tocco porta dal mostro che manca, o apre la consegna
  const trovati = new Map<string, number>(), seguite = el('div', 'seguite'), nascoste = new Set<string>(); hud.append(seguite);
  /** cambia solo quando cambia una parola: borsa, aurei ed esperienza si muovono a ogni uccisione */ let seguiteViste = ''; const firmaSeguite = () => { const s = arch.stato!, g = guidaCaccia(arch); return JSON.stringify([daSeguire(arch).map((k) => [k.id, k.pronta, k.passi, k.storia && vocePasso(s, k.storia)]), g, arch.mappa]); };
  function disegnaSeguite() {
    const m = daSeguire(arch).filter((k) => !nascoste.has(k.id)).slice(0, 3);
    seguite.replaceChildren(...m.map((k) => { const st = k.storia; const x = el('button', 'x', copia(simbolo('chiudi', 32))), manca = k.passi.find((p) => p.fatti < p.quanti); x.title = t('missioni.nascondi');
      const n = el('div', 'seguita' + (k.pronta ? ' pronta' : '') + (st ? (st.numero ? ' di-storia' : ' di-storia incarico') : ''), el('b', '', titoloMissione(k) + ':'), ...(st ? [vocePasso(arch.stato!, st)].map((v) => el('span', '', el('u', '', v.testo), v.conto && el('b', '', v.conto))) : k.pronta ? [el('span', '', t('missioni.da_consegnare'))] : k.passi.map((p) => { const fatto = p.fatti >= p.quanti; return el('span', fatto ? 'fatto' : '', el('u', '', tr(MOSTRI.get(p.cosa)?.nome ?? p.cosa)), el('b', '', `${p.fatti}/${p.quanti}`), fatto ? copia(simbolo('fatto', 32, VERDE)) : null); })), el('i', 'verso', copia(simbolo(k.pronta ? 'missioni' : 'freccia', 32))), x);
      x.addEventListener('click', (e) => { e.stopPropagation(); nascoste.add(k.id); disegnaSeguite(); }); n.addEventListener('click', () => { if (st) vaiAlPasso(cx, st); else if (k.pronta || !manca) cx.apri('missioni', 'capitano'); else portami(cx, manca.cosa); }); return n; }));
    // nessuna caccia in corso: la riga dice qual è la prossima, o quanto manca al suo livello. Va davanti alla storia che non si può ancora fare
    const g = guidaCaccia(arch); if (!g || nascoste.has(g.id) || m.length > 2) return; const x = el('button', 'x', copia(simbolo('chiudi', 32))), n = el('div', 'seguita guida', el('b', '', t('missioni.caccia', { n: g.livello }) + ':'), el('span', '', el('u', '', g.testo), g.conto && el('b', '', g.conto)), el('i', 'verso', copia(simbolo(g.prendi ? 'missioni' : 'freccia', 32))), x); x.title = t('missioni.nascondi');
    x.addEventListener('click', (e) => { e.stopPropagation(); nascoste.add(g.id); disegnaSeguite(); }); n.addEventListener('click', () => vaiACaccia(cx));
    const prima = m[0]?.storia, sua = prima && arch.stato!.missioni?.find((k) => k.id === prima.id); if (prima && sua && !sua.pronta && mancaPerIlGrado(arch.stato!, prima.passi[passoAdesso(prima, sua)])) seguite.prepend(n); else seguite.append(n);
  }
  // --- barra bassa
  const ruota = el('button', 'ruota', el('i', 'colpo'), el('div', 'arma')), cariche = el('div', 'cariche'); ruota.title = t('barra.attacco');
  const premi = (p: boolean) => (e: Event) => { e.preventDefault(); cx.azione({ a: 'attacca', premuto: p }); classe(ruota, 'giu', p); }; ruota.addEventListener('pointerdown', premi(true)); for (const k of ['pointerup', 'pointerleave', 'pointercancel']) ruota.addEventListener(k, premi(false));
  const tasti = creaPremi(cx), caselle = Array.from({ length: 6 }, (_, i) => { const velo = el('i', 'velo'), sec = el('b', 'sec'), grado = el('b', 'grado'), tasto = el('b', 'tasto'), arte = el('div', 'arte'), colpi = el('div', 'colpi', el('i'), el('i')), n = el('button', `casella ab${i}`, arte, velo, el('div', 'bordo'), grado, tasto, sec, colpi); n.addEventListener('pointerdown', (e) => { e.preventDefault(); tasti.premi(i); }); for (const k of ['pointerup', 'pointerleave', 'pointercancel']) n.addEventListener(k, () => tasti.lascia(i)); n.dataset.barra = String(i); return { n, arte, velo, sec, grado, tasto, colpi, id: undefined as string | null | undefined }; });
  const pozioni = (['vita', 'mana'] as const).map((tipo) => { const velo = el('i', 'velo'), q = el('b', 'liv'), tasto = el('b', 'tasto'), n = el('button', `casella pozione poz-${tipo}`, el('div', 'arte', copia(iconaOggetto('pozione_' + tipo, 1, 0, 120))), velo, el('div', 'bordo'), tasto, q); n.title = t('barra.pozione_' + tipo); n.addEventListener('pointerdown', (e) => { e.preventDefault(); cx.azione({ a: 'pozione', tipo }); }); return { tipo, n, velo, q, tasto, finoA: 0, prima: -1 }; });
  /* le quattro sfere dell'esperienza (docs/02): ognuna è un quarto del livello, si riempiono una dopo l'altra */ const sfere = Array.from({ length: 4 }, () => el('div', 'sfera', el('i', 'ambra'), el('i', 'pelo'), el('i', 'sopra'))), espN = el('b', 'esp-n'), esp = el('div', 'esp', ...sfere, espN); let quarti = -1; const azioni = el('div', 'azioni', el('div', 'gruppo-ruota', ruota, cariche), ...caselle.map((c) => c.n), ...pozioni.map((p) => p.n));
  const pulsanti = el('div', 'pulsanti', ...(['personaggio', 'abilita', 'borsa', 'missioni', 'gruppo', 'impostazioni'] as const).map((s) => { const b = tondo(s, 'p-' + s, () => (cx.aperta(s) ? cx.chiudi(s) : cx.apri(s))); b.append(el('u', 'segno')); return b; }));
  const fascia = el('div', 'fascia', el('i', 'fine sx'), el('i', 'fine dx')); hud.append(fascia, azioni, esp, pulsanti, tondo('mappa', 'angolo', () => cx.apri('mappa')));
  // --- chat
  const righe = el('div', 'righe'), campo = el('input', 'campo'), schede = el('div', 'schede'), dove = el('button', 'dove'), piu = el('button', 'piu-chat', '+'), chat = el('div', 'chat', schede, righe, el('div', 'scrivi', dove, campo, piu)); piu.title = t('chat.mostra'); campo.maxLength = 200; campo.placeholder = chat.dataset.invito = t('chat.scrivi'); hud.append(chat);
  const CANALI: CanaleChat[] = ['vicini', 'gruppo', 'compagnia', 'commercio', 'regno']; /** a chi vanno i messaggi privati */ let conChi = ''; /** il messaggio del giorno si legge una volta, quando si entra e quando cambia */ let messaggioLetto = '', assenzaDetta = false; let filtro: 'tutti' | CanaleChat = 'tutti', parlo: CanaleChat = 'vicini', ultimaChat = -99;
  const scegli = (f: typeof filtro) => { filtro = f; if (f !== 'tutti') parlo = f; for (const b of schede.children) classe(b as HTMLElement, 'si', (b as HTMLElement).dataset.c === f); for (const r of righe.children) (r as HTMLElement).hidden = f !== 'tutti' && (r as HTMLElement).dataset.c !== f; segnaDove(); if (f === 'privato') { classe(schede.querySelector<HTMLElement>('[data-c=privato]')!, 'ha', false); if (!conChi) cx.avviso(t('chat.a_chi')); } righe.scrollTop = 1e6; };
  function segnaDove() { if (parlo === 'privato' && !conChi) parlo = 'vicini'; scrivi(dove, parlo === 'privato' ? t('chat.a', { nome: conChi }) : t('canale.' + parlo)); dove.style.color = COLORE_CANALE[parlo]; }
  for (const c of ['tutti', 'gruppo', 'compagnia', 'commercio', 'regno', 'privato'] as const) { const b = el('button', '', t('canale.' + c)); b.dataset.c = c; b.addEventListener('click', () => scegli(c)); schede.append(b); }
  dove.addEventListener('click', () => { const giro: CanaleChat[] = conChi ? [...CANALI, 'privato'] : CANALI; parlo = giro[(giro.indexOf(parlo) + 1) % giro.length]; segnaDove(); });
  /** prefissi di docs/16.1: # gruppo, % Compagnia, ! regno, /w nome testo. I nomi possono avere spazi: vince il più lungo tra quelli che si conoscono */
  function manda(s: string) {
    const cosa = mostrata(s), canale = ({ '#': 'gruppo', '%': 'compagnia', '!': 'regno' } as const)[s[0] as '#']; if (canale) { const testo = s.slice(1).trim(); if (testo) cx.invia({ t: 'chat', canale, testo, ...cosa }); return; }
    if (/^\/w(\s|$)/i.test(s)) {
      const r = s.slice(2).trim(), noti = [conChi, ...arch.amici.map((a) => a.nome), ...[...arch.enti.values()].filter((n) => n.e.tipo === 'giocatore').map((n) => n.e.nome)].filter((n) => n && (r + ' ').toLowerCase().startsWith(n.toLowerCase() + ' ')).sort((a, b) => b.length - a.length), nome = noti[0] ?? r.split(/\s/)[0], testo = r.slice(nome.length).trim();
      if (!nome) return cx.avviso(t('chat.a_chi')); conChi = nome; if (testo) cx.invia({ t: 'chat', canale: 'privato', a: nome, testo, ...cosa }); else { parlo = 'privato'; segnaDove(); } return;
    }
    cx.invia({ t: 'chat', canale: parlo, testo: s, ...(parlo === 'privato' && { a: conChi }), ...cosa });
  }
  preparaMostra((tag) => { const q = campo.value.trim(); campo.value = (q ? q + ' ' : '') + tag + ' '; classe(chat, 'aperta', true); campo.focus(); }); piu.addEventListener('click', (e) => { e.stopPropagation(); scegliMostra(cx, mira); });
  campo.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { const s = campo.value.trim(); if (s) manda(s); campo.value = ''; campo.blur(); } else if (e.key === 'Escape') campo.blur(); });
  campo.addEventListener('focus', () => classe(chat, 'aperta', true)); campo.addEventListener('blur', () => { classe(chat, 'aperta', false); righe.scrollTop = 1e6; }); if (cx.tocco) chat.addEventListener('click', () => { if (!chat.classList.contains('aperta')) { classe(chat, 'aperta', true); campo.focus(); } });
  chat.addEventListener('transitionend', () => { if (!chat.classList.contains('aperta')) righe.scrollTop = 1e6; }); // chiudendosi si rimpicciolisce: in vista resta l'ultima riga
  // toccare schede, canale o un nome non deve togliere la scrittura: la chat si chiuderebbe sotto il dito
  chat.addEventListener('mousedown', (e) => { if (e.target !== campo && chat.classList.contains('aperta')) e.preventDefault(); });
  function riga(c: string, da: string, testo: string, a = '', cosa?: CosaMostrata) { const mio = da === arch.stato?.nome, lui = mio ? a : da, chi = da ? el('b', '', (mio && a ? t('chat.a', { nome: a }) : da) + ': ') : null; if (c === 'privato' && lui) { conChi ||= lui; if (!mio && filtro !== 'privato') classe(schede.querySelector<HTMLElement>('[data-c=privato]')!, 'ha', true); } if (chi && lui) { chi.className = 'nome-chat'; chi.addEventListener('click', (e) => { e.stopPropagation(); cx.menu({ nome: lui }, e.clientX, e.clientY); }); } const r = el('div', 'r', chi, el('span', '', ...conMostra(cx, testo, cosa))); r.dataset.c = c; r.style.color = COLORE_CANALE[c] ?? '#f1e7d3'; r.hidden = filtro !== 'tutti' && filtro !== c; const giu = !chat.classList.contains('aperta') || righe.scrollHeight - righe.scrollTop - righe.clientHeight < 30; righe.append(r); if (righe.childElementCount > RIGHE_CHAT) righe.firstChild!.remove(); if (giu) righe.scrollTop = 1e6; ultimaChat = arch.ora; }
  scegli('tutti');
  // --- avvisi, annunci, diario, catena, invito, tasto di azione
  const avvisi = el('div', 'avvisi'), annuncio = el('div', 'annuncio'), diario = el('div', 'diario'), catN = el('b'), catB = el('span'), catena = el('div', 'catena', el('small', '', t('catena.titolo')), catN, catB, el('i')), invito = el('div', 'invito targa'), azione = el('button', 'azione targa'); hud.append(catena, diario, annuncio, invito, azione); radice.append(avvisi);
  /** le Pietre Mistiche cominciano da qui; più vicino di così (metri) si vede cadere e l'annuncio serve a tutti */ const PRIMA_PIETRA = Math.min(...[...PIETRE.values()].map((q) => q.livello)), PIETRA_VICINA = 45, /** livelli sopra il mio da cui una Pietra vicina è un pericolo */ TROPPO_FORTE = 3; let pietraSpiegata = false;
  const coda: [string, string][] = []; let avvisoFino = 0, annuncioFino = 0, lottaFino = 0, conto: { tra: number; testo: (n: number) => string; n: HTMLElement } | null = null, vicino: { id: IdEntita; tipo: string; modello: string } | null = null;
  /** dove si sta andando: appena si parla con qualcuno non serve più */ const arrivati = () => scorda('strada');
  /** toglie gli avvisi di un tipo, quelli in fila e quello acceso: non valgono più */ function scorda(tipo: string) { const suo = (k: string) => k.split(' ').includes(tipo); for (let i = coda.length - 1; i >= 0; i--) if (suo(coda[i]![1])) coda.splice(i, 1); if (avvisi.firstElementChild?.classList.contains(tipo)) { avvisi.replaceChildren(); avvisi.dataset.s = ''; avvisoFino = 0; } }
  const DEL_POSTO = new Set(['entri', 'entri_prato', 'libera', 'esci_prato', 'esci'].map((k) => t('zona.' + k)));
  /** si è in un'altra sala, o è caduto un capo: gli avvisi rimasti in coda parlano di prima */ const CAMBIA_SALA = new Set(['cripta.sigillo_rotto', 'cripta.trono', 'cripta.finita', 'cripta.da_capo']);
  function avviso(s: string, tipo = 'normale') { if (coda.at(-1)?.[0] === s || (avvisi.dataset.s === s && avvisoFino > arch.ora)) return; coda.push([s, tipo]); if (coda.length > 4) coda.shift(); }
  function grande(cls: string, sopra: string, sotto: string, sec: number) { if (cls !== 'zona-n' && annuncio.classList.contains('zona-n') && annuncioFino > arch.ora + 1) zona = ''; /* coperto prima che si legga: il nome del posto torna dopo */ annuncio.className = 'annuncio si ' + cls; const p = el('p', '', sotto); annuncio.replaceChildren(el('small', '', ' '), el('h2', '', sopra), p); annuncio.firstChild!.remove(); annuncioFino = arch.ora + sec; conto = null; return p; }
  function diarioRiga(f: HTMLElement, testo: string, colore = '#f1e7d3', piu = '') { const r = el('div', 'd', f, el('span', '', testo), piu && el('span', 'di-piu', piu)); r.style.color = colore; diario.append(r); while (diario.childElementCount > 5) diario.firstChild!.remove(); setTimeout(() => r.remove(), 5200); }
  azione.addEventListener('click', () => interagisci());
  let punto: ReturnType<NonNullable<Contesto['punto']>> = null;
  /** chi: toccato nel mondo, invece del più vicino */ function interagisci(chi?: IdEntita) { if (chi === undefined && punto) return punto.fai(); const n = chi === undefined ? undefined : arch.enti.get(chi); if (n) vicino = { id: chi!, tipo: n.e.tipo, modello: n.e.modello }; if (!vicino) return cx.azione({ a: 'interagisci' }); if (vicino.tipo === 'giocatore') return cx.invia({ t: 'rialza', chi: vicino.id }); if (vicino.tipo === 'bottino') return cx.azione({ a: 'raccogli' }); if (COSE[vicino.modello]) return cx.invia({ t: 'interagisci', id: vicino.id }); if (n) cx.invia({ t: 'interagisci', id: chi! }); else cx.azione({ a: 'interagisci' }); if (parlaPer(arch, vicino.modello)) cx.apri('dialogo', vicino.modello); else if (vicino.modello === 'fabbro') cx.apri('fabbro'); else if (vicino.modello === 'custode') cx.apri('magazzino'); else if (NEGOZI.has(vicino.modello)) cx.apri('negozio', vicino.modello); else if (FINESTRE_DI[vicino.modello]) cx.apri(FINESTRE_DI[vicino.modello]!, vicino.modello); else if (vicino.modello === 'guardia_lontana') cx.apri('dialogo', vicino.modello); }

  const cambi = new Set<Campo>(); let borsaPrima: Map<string, number> | null = null, aureiPrima = -1, lento = 0, cartaId = '', /** la Fama già detta a chi gioca, e i punti messi da parte per la prossima riga */ famaVista: number | null = null, famaConto = 0;
  function effettiSu(nodo: HTMLElement, m: Map<string, { finoA: number; durata: number }>) {
    const vivi = [...m].filter(([, v]) => v.finoA > arch.ora).slice(0, 8); const firma = vivi.map(([k]) => k).join();
    if (nodo.dataset.f !== firma) { nodo.dataset.f = firma; nodo.replaceChildren(...vivi.map(([k]) => { const n = el('div', 'eff', copia(iconaAbilita(k, 64)), el('i', 'velo'), el('b')); n.title = NOME_ABILITA.get(k) ?? t('effetto.' + k); return n; })); }
    vivi.forEach(([, v], i) => { const n = nodo.children[i] as HTMLElement, r = v.finoA - arch.ora; variabile(n.children[1] as HTMLElement, '--g', `${Math.round((1 - r / (v.durata || 1)) * 72) * 5}deg`); scrivi(n.children[2] as HTMLElement, r < 100 ? String(Math.ceil(r)) : ''); });
  }
  function disegnaMini(v: VistaMondo) {
    if (cartaId !== arch.mappa && arch.mappa) cartaId = arch.mappa;
    if (!cartaId) return; const c = carta(cartaId), n = mq.width, k = n / 2 / raggioMappa, s = c.tela.width / c.lato, { x, z } = v.io; classe(attesaCarta, 'si', !c.bozza); mx.fillStyle = '#2a2418'; mx.fillRect(0, 0, n, n); mx.imageSmoothingQuality = 'high';
    const r = raggioMappa * s; mx.drawImage(c.tela, (x + c.lato / 2) * s - r, (z + c.lato / 2) * s - r, r * 2, r * 2, 0, 0, n, n);
    // cono della vista
    const a = Math.atan2(Math.cos(v.io.dirCamera), Math.sin(v.io.dirCamera)); mx.fillStyle = alone(mx, n / 2, n / 2, n * 0.36, '#fff6d088', '#fff6d000'); mx.beginPath(); mx.moveTo(n / 2, n / 2); mx.arc(n / 2, n / 2, n * 0.36, a - 0.6, a + 0.6); mx.fill();
    const punto = (px: number, pz: number, f: string, g: number, forma: 'o' | 'gruppo' | 'png' | 'pietra' | Pergamena | Segnalato = 'o') => { let a = (px - x) * k, b = (pz - z) * k; const d = Math.hypot(a, b), m = n * 0.45; if (d > m) { if (forma === 'o') return; a *= m / d; b *= m / d; } mx.fillStyle = f; mx.strokeStyle = '#120c06'; mx.lineWidth = 2.5; if (forma === 'o') { mx.beginPath(); mx.arc(n / 2 + a, n / 2 + b, g, 0, 7); mx.stroke(); mx.fill(); } else segno(mx, forma, n / 2 + a, n / 2 + b, g); };
    const conMissione = missioniDi(arch);
    for (const [id, e] of arch.enti) if (id !== arch.io && e.azione !== 'morto') { const T = e.e.tipo; if (T === 'mostro') punto(e.x, e.z, id === v.bersaglio ? '#ffb020' : '#e2452c', id === v.bersaglio ? 7 : 4.4); else if (T === 'png') { if (!conMissione.has(e.e.modello)) punto(e.x, e.z, '', cx.tocco ? 13 : 9, 'png'); } else if (T === 'pietra') punto(e.x, e.z, '', cx.tocco ? 19 : 14, 'pietra'); else if (T === 'bottino') punto(e.x, e.z, coloreRarita({ rarita: e.e.rarita ?? 'comune' }), 3); else if (T === 'giocatore' && e.e.squadra === undefined) punto(e.x, e.z, '#e8f0ff', 4.4); }
    segnaGuerra(cx, mx, x, z, k, n, cx.tocco ? 1.35 : 1);
    // quello che segnala il famiglio: resta sul bordo anche da lontano, come le Pietre
    for (const q of arch.segnalati()) punto(q.x, q.z, '', q.cosa === 'pietra' ? (cx.tocco ? 19 : 14) : cx.tocco ? 14 : 10, q.cosa);
    for (const g of arch.gruppo?.membri ?? []) if (g.id !== arch.io) punto(g.x, g.z, '', cx.tocco ? 13 : 9, 'gruppo');
    for (const p of c.mappa?.png ?? []) { const m = conMissione.get(p.id); if (m && (m !== 'alta' || Math.hypot(p.x - x, p.z - z) < raggioMappa)) punto(p.x, p.z, '', cx.tocco ? 19 : 14, m); } // chi ha una missione resta sul bordo anche da lontano, come un compagno
    mx.shadowColor = '#000'; mx.shadowBlur = 8; segno(mx, 'tu', n / 2, n / 2, cx.tocco ? 22 : 16, Math.PI - v.io.dir); mx.shadowBlur = 0;
  }
  function cambiati(c: Set<Campo>) {
    const s = arch.stato; if (!s) return; const uno = (...k: Campo[]) => k.some((q) => c.has(q));
    if (uno('regno')) regnoMio(s.regno); if (uno('classe', 'corpo')) faccia.replaceChildren(ritratto(s.classe, s.corpo));
    if (uno('modo', 'livello')) medaglia.aggiorna(s); if (uno('livello')) scrivi(livello, String(s.livello)); if (uno('vita', 'vitaMax')) { vita.metti(s.vita, s.vitaMax); classe(io, 'pericolo', s.vita > 0 && s.vita < s.vitaMax * 0.25); classe(radice, 'ferito', s.vita > 0 && s.vita < s.vitaMax * 0.25); } if (uno('mana', 'manaMax')) mana.metti(s.mana, s.manaMax);
    if (uno('esp', 'espPerSalire')) { const p = s.esp / (s.espPerSalire || 1); scrivi(espN, perc(p, 2)); const pieni = Math.min(4, Math.floor(p * 4 + 1e-6));
      sfere.forEach((q, i) => { const v = Math.max(0, Math.min(1, p * 4 - i)); /* appena ce n'è un po' si deve vedere, e quasi piena non deve sembrare piena */ const h = v <= 0 ? 0 : v >= 1 - 1e-6 ? 1 : 0.1 + v * 0.78; variabile(q, '--h', h.toFixed(3)); variabile(q, '--c', Math.sqrt(Math.max(0, 1 - (2 * h - 1) ** 2)).toFixed(3)); classe(q, 'piena', i < pieni); classe(q, 'ora', i === pieni); if (quarti >= 0 && i < pieni && i >= quarti) { q.classList.remove('nuova'); void q.offsetWidth; q.classList.add('nuova'); } }); quarti = pieni;
      esp.title = t('barra.esperienza', { a: num(s.esp), b: num(s.espPerSalire), p: perc(p, 2) }); }
    if (uno('barra', 'abilita')) caselle.forEach((q, i) => { const id = s.barra[i] ?? null, a = s.abilita.find((k) => k.id === id); if (q.id !== id) { q.id = id; q.arte.replaceChildren(...(id ? [copia(iconaAbilita(id))] : [])); q.n.title = id ? NOME_ABILITA.get(id) ?? id : t('barra.vuota'); classe(q.n, 'vuota', !id); } scrivi(q.grado, a?.grado ?? ''); });
    if (uno('pozioni')) for (const p of pozioni) { const n = s.pozioni[p.tipo]; scrivi(p.q, String(n)); classe(p.n, 'finita', n <= 0); if (p.prima > n && p.prima - n === 1) p.finoA = arch.ora + RICARICA_POZIONE; p.prima = n; }
    if (uno('schivate')) { while (cariche.childElementCount < s.schivate.massimo) cariche.append(el('i')); [...cariche.children].forEach((k, i) => classe(k as HTMLElement, 'piena', i < s.schivate.cariche)); }
    if (uno('puntiCaratteristica')) classe(pulsanti.querySelector<HTMLElement>('.p-personaggio')!, 'nuovo', s.puntiCaratteristica > 0); if (uno('puntiAbilita')) classe(pulsanti.querySelector<HTMLElement>('.p-abilita')!, 'nuovo', s.puntiAbilita > 0);
    if (uno('aurei')) { if (aureiPrima >= 0 && s.aurei > aureiPrima) diarioRiga(copia(iconaOggetto('aurei', 1, 0, 32)), t('aurei', { n: num(s.aurei - aureiPrima) }), '#ffd977'); aureiPrima = s.aurei; }
    if (famaVista === null || uno('mappa')) famaVista = s.fama ?? 0;
    if (uno('fama')) { // l'onore dai mostri si dice ogni dieci punti, il titolo nuovo sempre
      const f = s.fama ?? 0, d = f - famaVista, prima = gradoFama(famaVista), g = gradoFama(f); famaVista = f; famaConto = d > 0 ? famaConto + d : 0; if (famaConto >= FAMA_OGNI) { diarioRiga(copia(simbolo('corona', 32)), t('diario.fama', { n: num(famaConto) }), '#cfe8a8'); famaConto = 0; }
      if (g !== prima) avviso(t(g > prima ? 'fama.sali' : g < 0 ? 'fama.cattivo' : 'fama.scendi', { nome: titoloFama(s.regno, g) }), g > prima ? 'buono' : 'cattivo'); }
    if (uno('borsa')) { const ora = new Map<string, number>(); for (const o of s.borsa) if (o) ora.set(o.id + '|' + o.piu, (ora.get(o.id + '|' + o.piu) ?? 0) + o.quanti); if (borsaPrima && !c.has('taschino') && !cx.aperta('negozio') && !cx.aperta('fabbro') && !cx.aperta('personaggio') && !cx.aperta('borsa')) for (const o of s.borsa) if (o) { const k = o.id + '|' + o.piu, d = (ora.get(k) ?? 0) - (borsaPrima.get(k) ?? 0); if (d > 0) { diarioRiga(iconaDi(o.id, o.piu, 32), (d > 1 ? d + ' ' : '') + nomeOggetto(o), coloreRarita(o)); borsaPrima.set(k, ora.get(k)!); } } borsaPrima = ora; }
    if (uno('missioni', 'cacciaFatta', 'livello', 'storia', 'incarichi', 'borsa', 'aurei', 'indossato', 'esp') && arch.stato) { const f = firmaSeguite(); if (f !== seguiteViste) { seguiteViste = f; disegnaSeguite(); } for (const x of trovato(arch.stato, trovati)) avviso(x, 'normale'); classe(pulsanti.querySelector<HTMLElement>('.p-missioni')!, 'nuovo', daPrendere(arch.stato) || daSeguire(arch).some((k) => k.storia && !k.passi.length) || (arch.stato.missioni ?? []).some((k) => k.pronta)); }
    if (uno('gruppo')) { const m = (arch.gruppo?.membri ?? []).filter((g) => g.id !== arch.io); if (righeGruppo.map((r) => r.id).join() !== m.map((g) => g.id).join()) { righeGruppo = m.map((g) => { const v = barra('vita'), q = barra('mana'), n = el('div', 'socio', el('div', 'volto', ritratto(g.classe, 'm')), el('span', 'nome'), el('b', 'lv'), v.n, q.n, el('div', 'corona', copia(simbolo('corona', 40)))); n.addEventListener('click', () => { cx.invia({ t: 'bersaglio', id: g.id }); }); return { id: g.id, n, v, m: q }; }); gruppo.replaceChildren(...righeGruppo.map((r) => r.n)); } m.forEach((g, i) => { const r = righeGruppo[i]; scrivi(r.n.children[1] as HTMLElement, g.nome); classe(r.n, 'guida', g.id === arch.gruppo!.capo); scrivi(r.n.children[2] as HTMLElement, String(g.livello)); r.v.metti(g.vita, 1, false); r.m.metti(g.mana, 1, false); classe(r.n, 'lontano', !g.vicino); }); }
    if (uno('invito')) { classe(invito, 'si', !!arch.invito); if (arch.invito) { const i = arch.invito, via = () => { arch.invito = null; classe(invito, 'si', false); }, si = el('button', 'bt forte', t('gruppo.accetta')), no = el('button', 'bt', t('gruppo.rifiuta')); si.addEventListener('click', () => { cx.invia({ t: 'gruppo', azione: 'accetta', chi: i.da }); via(); }); no.addEventListener('click', () => { cx.invia({ t: 'gruppo', azione: 'rifiuta', chi: i.da }); via(); }); invito.replaceChildren(el('p', '', t('gruppo.ti_invita', { nome: i.nome })), si, no); } }
  }
  function scriviTasti() { caselle.forEach((q, i) => scrivi(q.tasto, cx.tocco ? '' : nomeTasto(cx.imp.tasti[`ab${i + 1}` as 'ab1']))); for (const p of pozioni) scrivi(p.tasto, cx.tocco ? '' : nomeTasto(cx.imp.tasti[p.tipo])); }
  scriviTasti();

  return {
    hud, avviso, arrivati, scorda, /** un conto alla rovescia che non arriverà: via */ fermaConto() { if (conto) { conto = null; annuncioFino = arch.ora - 1e-3; } }, riga, interagisci, scriviTasti, caselle, chatta() { classe(chat, 'aperta', true); campo.focus(); }, sussurra(nome: string) { conChi = nome; parlo = 'privato'; if (filtro !== 'tutti') scegli('privato'); segnaDove(); classe(chat, 'aperta', true); campo.focus(); }, ingombri: () => [...radice.querySelectorAll<HTMLElement>('.tasto-schiva,.tasto-salta,.duello.si,.duello.si .bt,.riq-cripta,.riq-cripta .bt,.riq-guerra,.riq-guerra .bt,.pillola-guerra.si,.barra-capo.si,.menu-persona.si,.menu-modo.si,.avviso,.seguita,.mancino .mini .luogo,.annuncio.si h2,.annuncio.si p,.zona-sicura,.invito.si,.dado.si,.azione.si,.catena.si,.primi-passi.si'), io, mini, bers, bEff, ...gruppo.children, ...(cx.tocco ? azioni.children : [azioni]), fascia, cariche, chat, pulsanti, ...diario.children].filter((n) => n.checkVisibility({ visibilityProperty: true })).map((n) => { const r = rettangolo(n as HTMLElement), aria = n === sicura || n === esposto ? 14 : n === chat || n === cariche ? 6 : 0; return new DOMRect(r.x - aria, r.y - aria, r.width + aria * 2, r.height + aria * 2 + (n === chat && !cx.tocco ? innerHeight : 0)); }), // sotto la chat non c'è posto per nessuno
    evento(e: Evento) {
      switch (e.t) {
        /* un colpo dato o preso: il nome del posto si toglie di mezzo, e torna quando è finita se non si è fatto in tempo a leggerlo */
        case 'colpo': if (e.a === arch.io || e.da === arch.io) { lottaFino = arch.ora + LOTTA; if (annuncioFino && annuncio.classList.contains('zona-n')) { if (annuncioFino > arch.ora + 1) zona = ''; annuncioFino = 0; annuncio.className = 'annuncio'; } } break;
        case 'compagnia': { const m = e.mia?.messaggio, k = m ? `${e.mia!.id}-${m.quando}` : ''; if (m && k !== messaggioLetto) riga('compagnia', '', t('compagnia.messaggio_chat', { nome: e.mia!.nome, testo: m.testo })); messaggioLetto = k; if (e.mia?.assenza && !assenzaDetta) { assenzaDetta = true; riga('compagnia', '', assente(e.mia)); } break; }
        case 'chat': riga(e.canale, e.da, e.testo, e.a, e.mostra); break;
        case 'esperienza': diarioRiga(copia(iconaOggetto('scheggia', 1, 0, 32)), t(cx.tocco ? 'diario.esp_breve' : 'diario.esp', { n: num(e.quanta) }), '#c9e8ff', e.bonusGruppo > 0 ? `(${t('diario.gruppo', { p: perc(e.bonusGruppo) })})` : ''); break;
        case 'livello': if (e.chi === arch.io) { grande('livello-su', t('annuncio.livello', { n: e.livello }), t('annuncio.livello_sotto'), 4); if (cx.tocco && cx.imp.vibra) navigator.vibrate?.([30, 40, 60]); } break;
        case 'pietra': {
          if (inGuerra(cx)) break; // nelle Tre Torri la Pietra la annuncia una cosa sola, l'avviso con la torre e i punti (finestre/guerra.ts): niente titolo grande, niente riga in chat
          const p = [...PIETRE.values()].find((q) => q.livello === e.livello), nome = p ? tr(p.nome) : t('pietra.nome'), mio = arch.enti.get(arch.io), dx = e.x - (mio?.x ?? 0), dz = e.z - (mio?.z ?? 0), dove = t('pietra.dove', { m: num(Math.hypot(dx, dz)), dir: direzione(dx, dz) });
          // chi è appena arrivato non ha ancora niente da fare con una Pietra: se cade lontano non gli copre lo schermo. La prima volta una riga dice che cos'è, poi basta: sulla mappa si vede lo stesso
          if ((arch.stato?.livello ?? 99) < Math.min(PRIMA_PIETRA, e.livello) && Math.hypot(dx, dz) > PIETRA_VICINA) { if (e.fase === 'annuncio' && !pietraSpiegata) { pietraSpiegata = true; avviso(t('pietra.spiega', { n: PRIMA_PIETRA })); } break; }
          if (e.fase === 'annuncio' && e.livello - (arch.stato?.livello ?? 99) >= TROPPO_FORTE && Math.hypot(dx, dz) <= PIETRA_VICINA) avviso(t('pietra.forte', { n: e.livello }), 'cattivo'); // i suoi mostri assalgono chi è vicino anche se non l'ha toccata
          if (e.fase === 'annuncio' || e.fase === 'cade') { const n = grande('pietra', nome, '', Math.max(3, (e.tra ?? 3) + 0.4)), testo = (s: number) => `${s > 0 ? t(s === 1 ? 'pietra.cade_uno' : 'pietra.cade', { s }) : t('pietra.caduta')} · ${dove}`; conto = { tra: arch.ora + (e.tra ?? 0), testo, n }; n.textContent = testo(Math.ceil(e.tra ?? 0)); if (e.fase === 'annuncio') riga('sistema', '', `${nome} (${t('nome.livello', { n: e.livello })}): ${dove}`); }
          else if (e.fase === 'ondata') { if (e.ondata !== 0) avviso(t('pietra.ondata', { n: e.ondata ?? 1 }), 'cattivo'); }   /* la 0 sono i mostri arrivati con la Pietra */  else if (e.fase === 'rotta') grande('pietra rotta', t('pietra.rotta'), nome, 3.5); break;
        }
        case 'gesto': { const s = rigaGesto(cx, e); if (s) riga('vicini', '', s); break; }
        case 'annuncio': { if (CAMBIA_SALA.has(e.chiave)) { coda.length = 0; avvisoFino = 0; avvisi.replaceChildren(); avvisi.dataset.s = ''; } const q = e.valori, v = q && Object.fromEntries(Object.entries(q).map(([k, v]) => [k, typeof v === 'string' ? tr(v) : v])); if (v && q.id) v.cosa = nomeOggetto({ id: String(q.id), piu: +(q.piu ?? 0) }) + (+q.quanti! > 1 ? ` (${q.quanti})` : ''); const s = t(e.chiave, v); if (haTesto(e.chiave)) { const prima = ultimaChat; if (!DELLA_CADUTA.has(e.chiave)) avviso(s, BRUTTI.has(e.chiave) ? 'cattivo' : e.chiave === 'oggetto_vinto' ? 'buono' : undefined); riga('sistema', '', s); if (cx.tocco && inCripta(cx)) { righe.lastElementChild?.classList.add('gia-detta'); ultimaChat = prima; } } break; }
      }
    },
    aggiorna(dt: number, v: VistaMondo) {
      if (arch.sporco.has('classe') && arch.stato) ruota.querySelector('.arma')!.replaceChildren(copia(iconaOggetto(ARMA_DI[arch.stato.classe], 32, 0, 60)));
      for (const c of arch.sporco) cambi.add(c); arch.sporco.clear();
      // ogni fotogramma: solo ricariche e conti alla rovescia
      const s = arch.stato, ora = arch.ora;
      if (s) {
        for (const q of caselle) { if (!q.id) continue; const a = s.abilita.find((k) => k.id === q.id), r = a ? a.prontaA - ora : 0, su = r > 0.02 && !!a; classe(q.n, 'ricarica', su); if (su) { variabile(q.velo, '--g', `${Math.round((1 - r / (a!.ricarica || 1)) * 180) * 2}deg`); scrivi(q.sec, r >= 1 ? String(Math.ceil(r)) : r < 0.1 ? '' : decimali(r.toFixed(1))); } else scrivi(q.sec, ''); classe(q.n, 'torna', su && puoTornare(a!, ora)); classe(q.colpi, 'si', a?.cariche !== undefined); if (a?.cariche !== undefined) { classe(q.colpi, 'una', a.cariche === 1); classe(q.colpi, 'due', a.cariche >= 2); } classe(q.n, 'senza-mana', !!a && s.mana < a.mana); classe(q.n, 'non-tua', !a); }
        for (const p of pozioni) { const r = p.finoA - ora; classe(p.n, 'ricarica', r > 0); if (r > 0) variabile(p.velo, '--g', `${Math.round((1 - r / RICARICA_POZIONE) * 180) * 2}deg`); }
        const c = s.catena, vc = c.uccisioni >= 5 && c.scadeA > ora; classe(catena, 'si', vc); if (vc) { scrivi(catN, 'x' + c.uccisioni); scrivi(catB, c.bonus > 0 ? t('catena.bonus', { p: perc(c.bonus) }) : ''); variabile(catena, '--v', ((c.scadeA - ora) / DATI.regole.farming.catena.secondi).toFixed(2)); }
      }
      if (ora >= avvisoFino) { const a = coda.shift(); if (a) { avvisi.dataset.s = a[0]; avvisi.replaceChildren(el('div', 'avviso ' + a[1], a[0])); avvisoFino = ora + (coda.length ? DURATA_AVVISO * 0.6 : DURATA_AVVISO); } else if (avvisi.firstChild) { avvisi.replaceChildren(); avvisi.dataset.s = ''; } }
      if (annuncioFino && ora > annuncioFino) { annuncioFino = 0; annuncio.className = 'annuncio'; } if (conto) { const r = Math.max(0, Math.ceil(conto.tra - ora)); scrivi(conto.n, conto.testo(r)); }
      // la barra grande e quella sul mostro leggono la stessa vita nello stesso fotogramma; chi muore non è più un bersaglio
      const b0 = v.bersaglio !== null ? arch.enti.get(v.bersaglio) : undefined, b = b0?.azione === 'morto' && b0.e.tipo !== 'giocatore' ? undefined : b0; classe(bers, 'si', !!b && b.e.tipo !== 'bottino' && v.bersaglio !== capoMostrato(cx)); if (b) bVita.metti(Math.round(b.vita * b.e.vitaMax), b.e.vitaMax);
      const nuovo = v.bersaglio !== mira; mira = v.bersaglio; if (nuovo) lento = 0; // cambiato bersaglio: nome e livello subito, non al prossimo giro lento
      if ((lento -= dt) > 0) return; lento = 0.1; // il resto 10 volte al secondo
      if (cambi.size) { cambiati(cambi); cambi.clear(); }
      effettiSu(effetti, arch.effettiMiei); { const n = cx.rete?.canale() ?? /\d+$/.exec(v.canale)?.[0]; scrivi(canale, fuoriValle(cx) ? '' : n ? t(cx.tocco ? 'canali.breve' : 'canali.numero', { n }) : v.canale); } let nomeQui = v.luogo; scrivi(coord, `${Math.round(v.io.x)}, ${Math.round(v.io.z)}`); classe(chat, 'quieta', ora - ultimaChat > 12 || !righe.childElementCount);
      { const M = arch.mappa ? carta(arch.mappa).mappa : null; if (M) { // sotto il livello dei duelli nessuno può colpirti da nessuna parte: i prati si dicono da lì in poi
        const qui = (l: { x: number; z: number; raggio: number }[] | undefined, q: number) => !!l?.some((z) => Math.hypot(v.io.x - z.x, v.io.z - z.z) <= z.raggio + q), ora1 = qui(M.sicure, dentro === 'sicura' ? 1.5 : 0) ? 'sicura' : (s?.livello ?? 0) >= DATI.regole.pvp.livelloMinimo && qui(M.principianti, dentro === 'prato' ? 1.5 : 0) ? 'prato' : '';
        if (ora1 !== dentro) { /* l'avviso del posto di prima non vale più: non resta accanto al cartellino nuovo */ for (let i = coda.length; i--;) if (DEL_POSTO.has(coda[i][0])) coda.splice(i, 1); if (DEL_POSTO.has(avvisi.dataset.s ?? '')) avvisoFino = Math.min(avvisoFino, arch.ora); if (dentro !== null && dentroMappa === arch.mappa && !fuoriValle(cx)) avviso(t(ora1 ? { sicura: 'zona.entri', prato: 'zona.entri_prato' }[ora1] : (s?.livello ?? 0) >= DATI.regole.pvp.libera.livelloMinimo ? 'zona.libera' : dentro === 'prato' ? 'zona.esci_prato' : 'zona.esci'), ora1 ? 'buono' : 'cattivo'); dentro = ora1; dentroMappa = arch.mappa; if (ora1) scrivi(dovSono, t(ora1 === 'prato' ? 'zona.prato' : 'zona.sicura')); classe(mini, 'al-sicuro', ora1 === 'sicura'); classe(mini, 'in-prato', ora1 === 'prato'); } classe(mini, 'esposto', !ora1 && !!s && !fuoriValle(cx) && attaccabile(cx, s));
        // il nome della zona in cui si entra, una volta sola: in città non si dice, un annuncio più importante passa prima. Dove due zone si toccano vale la più piccola
        if (zonaDi !== arch.mappa) { zonaDi = arch.mappa; zona = ''; if (annuncioFino && annuncio.classList.contains('zona-n')) { annuncioFino = 0; annuncio.className = 'annuncio'; } } if (M.zone && ora1 !== 'sicura') { const z = M.zone.filter((q) => Math.hypot(v.io.x - q.x, v.io.z - q.z) <= q.raggio + (q.id === zona ? 4 : 0)).sort((a, b) => a.raggio - b.raggio)[0]; if (z) nomeQui = z.nome; /* sotto la mappa lo stesso nome del titolo */ /* mentre si combatte il titolo grande aspetta: il nome è già sotto la mappa */ /* nella Cripta il titolo è dell'ingresso: chi l'ha passato non se lo ritrova davanti al trono */ if (z && z.id !== zona && inCripta(cx) && v.io.z < SALE_SOTTO.SALE[0].stanza.z1 - 4) zona = z.id; if (z && z.id !== zona && !annuncioFino && arch.ora > lottaFino) { zona = z.id; grande('zona-n', tr(z.nome), t('zona.livelli', { da: z.livelli[0], a: z.livelli[1] }), 2.8); } } } scrivi(luogo, tr(nomeQui)); classe(mini, 'nome-lungo', luogo.textContent!.length > 19); }
      if (b) { if (bId !== v.bersaglio) { bId = v.bersaglio; const tipo = MOSTRI.get(b.e.modello)?.tipo; classe(bers, 'capo', b.e.tipo === 'pietra' || !!tipo && /boss|capo/.test(tipo)); classe(bers, 'amico', b.e.tipo === 'png'); classe(bers, 'giocatore', b.e.tipo === 'giocatore' && v.bersaglio !== arch.io); } scrivi(bNome, b.e.nome); scrivi(bLiv, String(b.e.livello)); effettiSu(bEff, b.effetti); } else bId = null;
      vicino = null; let d0 = PORTATA_MANO; for (const [id, n] of arch.enti) { if ((n.e.tipo !== 'png' && n.e.tipo !== 'bottino') || SOLO_DA_VEDERE.has(n.e.modello)) continue; const d = Math.hypot(n.x - v.io.x, n.z - v.io.z) + (n.e.tipo === 'bottino' ? 1.6 : 0); if (d < d0) { d0 = d; vicino = { id, tipo: n.e.tipo, modello: n.e.modello }; } }
      // un compagno a terra viene prima di tutto il resto (docs/02.5)
      if (s && s.vita > 0) for (const [id, n] of arch.enti) if (n.azione === 'morto' && n.e.tipo === 'giocatore' && id !== arch.io && n.e.regno === s.regno && !avversario(n.e) && Math.hypot(n.x - v.io.x, n.z - v.io.z) < PORTATA_RIALZA) vicino = { id, tipo: 'giocatore', modello: n.e.modello };
      punto = s && s.vita > 0 && vicino?.tipo !== 'giocatore' ? cx.punto?.(v.io.x, v.io.z) ?? null : null;
      classe(azione, 'si', !!vicino || !!punto); if (punto) scrivi(azione, (cx.tocco ? '' : nomeTasto(cx.imp.tasti.interagisci) + '   ') + punto.testo); else if (vicino) { const n = arch.enti.get(vicino.id)!; scrivi(azione, (cx.tocco ? '' : nomeTasto(cx.imp.tasti.interagisci) + '   ') + (vicino.tipo === 'png' && haTesto('parla_con.' + vicino.modello) ? t('parla_con.' + vicino.modello) : t(vicino.tipo === 'giocatore' ? 'azione.rialza' : vicino.tipo === 'png' ? 'azione.' + (COSE[vicino.modello] ? vicino.modello : LUOGHI[vicino.modello.split('_')[0]!] ?? 'parla') : 'azione.raccogli', { nome: n.e.nome }))); }
      disegnaMini(v);
    },
  };
}
/** le notizie che costano qualcosa a chi gioca */ const BRUTTI = new Set(['fama_persa', 'fama_aiuto']), /** le dice già la finestra della caduta */ DELLA_CADUTA = new Set(['eco_lasciata', 'oggetto_perso', 'anello_spezzato']);
/** per quanti secondi dopo un colpo si sta ancora combattendo, come in partita.ts */ const LOTTA = 5;
/** ogni quanti punti di Fama si scrive una riga: più spesso riempirebbe lo schermo */ const FAMA_OGNI = 10;
/** il segno sul pulsante d'attacco del telefono */ const ARMA_DI = { guerriero: 'spada', ninja: 'pugnali', eclissario: 'spada', sciamana: 'ventaglio' } as const;
/** rive, vene, erbe e falò si usano come una persona, ma non ci si parla */ const LUOGHI: Record<string, string | undefined> = { acqua: 'pesca', vena: 'scava', erba: 'cogli', falo: 'cucina', bancarella: 'guarda' };
/** le persone che aprono una finestra propria (docs/07.4) */ const FINESTRE_DI: Record<string, string | undefined> = { maestro_vie: 'abilita', saggio: 'saggio', stalliere: 'stalliere', capitano: 'missioni', allevatrice: 'famigli' };
/** soldati e carro delle missioni: si vedono, ma non ci si fa niente */ const SOLO_DA_VEDERE = new Set(['soldato_borgo', 'carro']);
export const NEGOZI = new Set(['mercante_generale', 'mercante_stoffe', 'maestro_armi']);
/** metri entro cui si rialza un compagno, come nella simulazione */ const PORTATA_RIALZA = 3;
/** metri entro cui si parla con una persona o le si dà un oggetto */ export const PORTATA_MANO = 4.2;
export type Hud = ReturnType<typeof creaHud>;
