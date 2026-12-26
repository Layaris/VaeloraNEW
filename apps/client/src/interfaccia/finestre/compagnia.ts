// La Compagnia (docs/12, docs/17.3 tasto O): trovarla o fondarla, la carta con le firme, i membri, i gradi, il messaggio del giorno, la vetrina, lo stendardo.
// Il server decide ogni permesso: qui si nasconde solo quello a cui direbbe di no di sicuro. Lo stato arriva con l'evento 'compagnia'; l'elenco dei membri si chiede quando la finestra è aperta.
import type { Comando, DettagliCompagnia, InvitoCompagnia, PaginaVetrina, PermessoCompagnia, RigaMembro, SegnoCompagnia, StatoCompagnia, Stendardo, VetrinaCompagnia } from '@vaelora/protocol';
import { DATI, GRADI, PERMESSI, puo } from '@vaelora/shared';
import type { Contesto, Esito } from '../contesto.ts';
import { bottone, classe, copia, el, LINGUA, num, t } from '../dom.ts';
import { ritratto } from '../ritratti.ts';
import { disegnaSimbolo, disegnaStendardo, tinta } from '../stendardo.ts';
import { linguette, stilePersone } from './persone.ts';
import type { Costruttore, Finestre } from './telaio.ts';

const C = DATI.compagnie, S = C.semplice, F = C.fondazione, B = C.stendardo, V = S.vetrina;
type Azione = Extract<Comando, { t: 'compagnia' }>; type Pagina = 'inizio' | 'fonda' | 'vetrina'; type Scheda = 'membri' | 'richieste' | 'gradi' | 'gestione';
/** secondi: ogni quanto l'elenco aperto si chiede di nuovo, e quanto si aspetta almeno tra una volta e l'altra */ const RILEGGI = 15, ATTESA = 1.5;

const FOGLIO = `
.cmp{display:grid;gap:9u;grid-template-columns:minmax(0,1fr)}.cmp>.linguette{padding:0;margin:0}.cmp .std{display:block;flex:none;filter:drop-shadow(0 3u 5u #000a)}
.cmp h4{font:600 21u/1.15 Cinzel,serif;color:#ffe2a0;overflow-wrap:anywhere}.cmp p{margin:0!important}.cmp .sg{font:700 15u 'Alegreya Sans',sans-serif;color:#9fe08a;letter-spacing:.06em;white-space:nowrap}
.cmp .motto{font-style:italic;font-size:16.5u;color:#f0c98a;overflow-wrap:anywhere}.cmp small{font-size:15u;color:#d8ccb0}
.cmp .testa-c{display:flex;gap:16u;align-items:center}.cmp .testa-c>div{flex:1;min-width:0;display:grid;gap:3u}.cmp .tit{display:flex;align-items:baseline;gap:9u;flex-wrap:wrap}
.cmp .msg{padding:8u 12u;border:1.5u solid #57482f;border-left:4u solid #9fe08a;background:#0c0907a0;display:flex;align-items:center;gap:12u}.cmp .msg>div{flex:1;min-width:0;display:grid;gap:2u}.cmp .msg p{font-size:17u;line-height:1.25;overflow-wrap:anywhere}.cmp .msg small{color:#bfb08f}.cmp .msg .vuoto-c{color:#bfb08f;font-style:italic}
.cmp .senza{display:grid;justify-items:center;text-align:center;gap:10u;padding:4u 10u}.cmp .tre{display:flex;align-items:flex-end;justify-content:center;gap:10u}.cmp .tre .std:nth-child(2){margin:0 -4u 6u}.cmp .motivi{display:grid;gap:6u;text-align:left;font-size:17u;max-width:480u}.cmp .motivi p{padding-left:20u;position:relative}.cmp .motivi p::before{content:'';position:absolute;left:3u;top:7u;width:7u;height:7u;transform:rotate(45deg);background:#d9a441}
.cmp .cosi{display:flex;align-items:center;gap:14u;padding:9u 12u;border:1.5u solid #8a7040;background:linear-gradient(90deg,#3a2c1a,#17110c)}.cmp .cosi>div{flex:1;min-width:0;display:grid;gap:2u}.cmp .cosi b{font-size:17u}
.cmp .campo-c{display:grid;gap:3u;font-size:16u;color:#e8c98a}.cmp .campo-c small{color:#bfb08f}.vi :is(.cmp,.domanda) :is(input,textarea).in{width:100%;box-sizing:border-box;height:38u;padding:0 10u;font:500 17u 'Alegreya Sans',sans-serif;color:#f1e7d3;background:#17110c;border:1.5u solid #6e5a38;pointer-events:auto;user-select:text;-webkit-user-select:text}.vi :is(.cmp,.domanda) textarea.in{height:96u;padding:8u 10u;resize:none;line-height:1.3}.vi .cmp input.sigla{text-transform:uppercase;letter-spacing:.12em}.vi .cmp input.sigla::placeholder{text-transform:none;letter-spacing:0}
.cmp .due-c{display:grid;grid-template-columns:270u minmax(0,1fr);gap:20u;align-items:start}.cmp .col{display:grid;gap:9u;align-content:start;grid-template-columns:minmax(0,1fr)}.cmp .riga-n{display:grid;grid-template-columns:minmax(0,1fr) 92u;gap:8u}
.cmp .mostra-c{display:grid;justify-items:center;gap:8u;padding:12u 8u;border:1.5u solid #57482f;background:radial-gradient(circle at 50% 40%,#4a3a26,#0f0b08 78%)}.cmp .testina{display:grid;justify-items:center;font-weight:700;font-size:16.5u;text-shadow:0 1u 2u #000,0 0 3u #000;line-height:1.25}.cmp .testina>div{display:flex;align-items:center;gap:5u}
.cmp .parti{display:grid;gap:7u}.cmp .parte>span{display:block;font-size:15u;color:#e8c98a;margin-bottom:3u}.cmp .scelte-c{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4u}.cmp .col-c-g{grid-template-columns:repeat(12,minmax(0,1fr))}.cmp .sim-g{grid-template-columns:repeat(10,minmax(0,1fr))}.vi .cmp .sc{position:relative;height:46u;min-width:0;padding:2u;display:grid;place-items:center;background:#15100c;border:1.5u solid #57482f}.cmp .sc canvas{display:block;max-width:100%;max-height:100%}.vi .cmp .sc.si{border-color:#ffd977;box-shadow:0 0 0 1.5u #ffd977,0 0 9u #d9a44188;background:#3a2c1a}.vi .cmp .sc.sim{height:35u}.vi .cmp .sc.col-c{height:28u;padding:0;background:var(--c)}.cmp .sc.col-c.si::after{content:'';width:9u;height:9u;border-radius:50%;background:#fff;box-shadow:0 0 0 2u #000}.vi .cmp .sc:disabled{opacity:.25}
.cmp .firme{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8u}.cmp .firma{min-height:58u;padding:5u;display:grid;place-items:center;text-align:center;border:1.5u dashed #6d5b3e;font-size:15.5u;color:#a8987a;overflow-wrap:anywhere}.cmp .firma.si{border:1.5u solid #9fe08a;background:#1c2a16;color:#e9ffdc;font:600 16u Cinzel,serif}
.cmp .chiama{display:flex;gap:8u}.cmp .chiama .in{flex:1;min-width:0}.cmp .vicini-c{display:flex;flex-wrap:wrap;gap:6u;align-items:center}
.cmp .lista-c{display:grid;grid-template-columns:minmax(0,1fr)}.cmp .amico-r .chi>span{color:#f6ead0}.cmp .amico-r .chi small{white-space:normal}.cmp .cl{font-style:normal}.tocco.verticale .cmp .con .cl{display:none}.cmp .cmp-d{display:grid;gap:9u;grid-template-columns:minmax(0,1fr)}.cmp .sotto-l{padding:0;margin:0;width:100%!important}.cmp .sotto-l button{flex:1 1 auto;padding:0 4u;white-space:nowrap}.cmp .quante{display:inline-block;min-width:19u;margin-left:5u;padding:0 4u;border-radius:10u;font:700 14u/19u 'Alegreya Sans',sans-serif;background:#b3261c;color:#fff;vertical-align:2u}.cmp .amico-r .gr{color:#9fe08a}.cmp .amico-r.mio-r .chi span::after{content:attr(data-tu);margin-left:7u;font-weight:500;font-size:14.5u;color:#bfb08f}
.cmp .vet{display:flex;gap:12u;align-items:center;padding:8u 2u;border-bottom:1u solid #3a2f20}.cmp .vet>div{flex:1;min-width:0;display:grid;gap:2u}.cmp .vet h4{font-size:18u}.cmp .vet p{font-size:16u;overflow-wrap:anywhere}
.cmp table{border-collapse:collapse;width:100%;font-size:16u}.cmp th{font:600 14.5u 'Alegreya Sans',sans-serif;color:#cdbf9f;padding:3u 4u;vertical-align:bottom}.cmp th:first-child{text-align:left}.cmp td{padding:3u 4u;border-top:1u solid #3a2f20;text-align:center;height:34u}.cmp td:first-child{text-align:left;font-weight:700}.cmp td .bt{margin-left:8u}.vi .cmp .ok-c{width:27u;height:27u;border:1.5u solid #8a7450;background:#0c0907;display:inline-grid;place-items:center}.vi .cmp .ok-c.si{background:#2c4a1f;border-color:#9fe08a}.cmp .ok-c.si::after{content:'';width:6u;height:12u;border:solid #d8ffc4;border-width:0 3u 3u 0;transform:translateY(-2u) rotate(45deg)}.vi .cmp .ok-c:disabled{opacity:.6}
.cmp .capo{margin-top:4u}.cmp .capo+p{text-align:left}.cmp .chip{display:flex;flex-wrap:wrap;gap:6u}.vi .cmp .chip .bt.si,.vi .domanda .bt.si{color:#fff3c8!important;filter:brightness(1.35) saturate(1.2)}.cmp .giu{display:flex;flex-wrap:wrap;gap:8u;justify-content:space-between}.cmp .grave,.domanda .grave{color:#ffb09a!important}.cmp .liv{width:76u!important}.cmp .poche{color:#ffcf6a}
.domanda .gradi-d{display:flex;flex-wrap:wrap;gap:7u;justify-content:center}.domanda .cmp{width:100%;text-align:left}
.vi .invito .con-stemma{display:flex;gap:11u;align-items:center;width:100%}.vi .invito .con-stemma p{flex:1;width:auto}.invito .con-stemma small{display:block;color:#cdbf9f;font-size:14.5u}
.tocco .cmp :is(input,textarea).in{font-size:max(16px,17u)}.tocco .cmp input.in,.tocco .domanda input.in{height:max(44px,42u)}.tocco .cmp .bt,.tocco .domanda .bt{min-height:44px}.vi.tocco .cmp .sc{height:max(48px,50u)}.vi.tocco .cmp .sc:is(.sim,.col-c){height:44px}.vi.tocco .cmp .scelte-c{grid-template-columns:repeat(auto-fill,minmax(44px,1fr))}.vi.tocco .cmp .ok-c{width:44px;height:44px}.tocco .cmp .amico-r .bt{padding:0 5u!important}
.tocco.verticale .cmp .due-c{grid-template-columns:minmax(0,1fr)}.tocco.verticale .cmp .firme{grid-template-columns:1fr 1fr}.tocco.verticale .cmp .mostra-c{grid-template-columns:auto 1fr;align-items:center}.tocco.verticale .cmp .mostra-c{position:sticky;top:0;z-index:3;padding:7u 8u;box-shadow:0 6u 10u #000c}.tocco.verticale .cmp .due-c{gap:9u}.tocco.verticale .cmp .due-c>.col{display:contents}.tocco.verticale .cmp .testa-c{gap:12u}.tocco.verticale .cmp :is(.cosi,.vet){flex-wrap:wrap;justify-content:flex-end}.tocco.verticale .cmp :is(.cosi,.vet)>div{flex:1 0 calc(100% - 92u)}.tocco.verticale .cmp td .bt{margin:2u 0 0}.tocco:not(.verticale) .cmp-d .qui-v{display:none}.cmp .due{display:flex;flex-wrap:wrap;justify-content:center;gap:9u;width:100%}.vi .cmp .due .bt.grande{flex:1 1 200u;width:auto;margin:0}.tocco.verticale .linguette-g button,.tocco.verticale .cmp .sotto-l button{font-size:14u;padding:0 2u}.tocco:not(.verticale) .cmp .cmp-d{grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:16u;align-items:start}.tocco:not(.verticale) .cmp .testa-c{gap:10u}.tocco:not(.verticale) .cmp .amico-r .chi{grid-template-columns:1fr}.tocco:not(.verticale) .cmp .cmp-d .msg{flex-wrap:wrap}.tocco:not(.verticale) .cmp .due-c{grid-template-columns:230u minmax(0,1fr);align-items:stretch}.tocco:not(.verticale) .cmp .mostra-c{position:sticky;top:0;z-index:3;align-self:start;display:flex;justify-content:space-evenly;align-items:center;padding:7u;box-shadow:0 6u 10u #000c}`;
const stile = () => { stilePersone(); if (document.getElementById('stile-compagnia')) return; const s = document.createElement('style'); s.id = 'stile-compagnia'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };

/** lo stendardo alto tante unità, nitido su ogni schermo */
export function insegna(cx: Contesto, s: Stendardo, alto: number, nitido = 1) { const px = alto * cx.u, c = copia(disegnaStendardo(s, Math.max(18, px * (devicePixelRatio || 1) * nitido)), 'std'); c.style.height = px + 'px'; return c; }
export const nomeGrado = (gradi: StatoCompagnia['gradi'], i: number) => gradi[i]?.nome ?? t('compagnia.grado.' + GRADI[i]!.id);
const manda = (cx: Contesto, azione: Azione['azione'], altro: Partial<Azione> = {}, f?: (e: Esito) => void) => cx.operazione((op) => ({ t: 'compagnia', op, azione, ...altro }), f);
export const accetta = (cx: Contesto, i: InvitoCompagnia, si: boolean) => manda(cx, si ? 'accetta' : 'rifiuta', { id: i.id });
/** le parole di un invito, con lo stendardo accanto: nell'avviso che compare e nella finestra */
export const cartaInvito = (cx: Contesto, i: InvitoCompagnia) => { stile(); return [insegna(cx, i.stendardo, 62), el('p', '', t('compagnia.invito_' + i.genere, { da: i.da, nome: i.nome }), el('small', '', i.genere === 'firma' ? t('compagnia.invito_firma_nota') : [`[${i.sigla}]`, i.quanti && t('compagnia.quanti', { n: i.quanti, su: DATI.compagnie.membri[0]!.max })].filter(Boolean).join(' · ')))]; };

/** quanto tempo fa, detto come lo direbbe una persona */
function quando(sec: number): string { const ore = Math.floor((Date.now() / 1000 - sec) / 3600), g = Math.floor(ore / 24); return ore < 1 ? t('compagnia.visto_ora') : ore === 1 ? t('compagnia.visto_ora_una') : g < 1 ? t('compagnia.visto_ore', { n: ore }) : g === 1 ? t('compagnia.visto_ieri') : t('compagnia.visto_giorni', { n: g }); }
const manca = (sec: number) => { const ore = Math.max(1, Math.ceil((sec - Date.now() / 1000) / 3600)); return ore >= 48 ? t('compagnia.giorni', { n: Math.floor(ore / 24) }) : t('compagnia.ore', { n: ore }); };
const campo = (cls: string, massimo: number, vuoto: string, valore = '') => { const n = el('input', 'in ' + cls); n.maxLength = massimo; n.placeholder = vuoto; n.value = valore; n.autocomplete = 'off'; n.spellcheck = false; return n; };
const invio = (n: HTMLInputElement | HTMLTextAreaElement, f: () => void) => n.addEventListener('keydown', (e) => { e.stopPropagation(); if ((e as KeyboardEvent).key === 'Enter' && n instanceof HTMLInputElement) f(); else if ((e as KeyboardEvent).key === 'Escape') n.blur(); });
const etichetta = (testo: string, n: HTMLElement, nota?: string) => el('label', 'campo-c', testo, n, nota ? el('small', '', nota) : null);

const caso = (n: number) => Math.floor(Math.random() * n);
/** chiaro o scuro: serve a scegliere un simbolo che si legge sul campo */ const luce = (i: number) => { const n = parseInt(tinta(i).slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
function acaso(): Stendardo { const a = caso(B.colori.length); let b = caso(B.colori.length); if (b === a) b = (b + 5) % B.colori.length; const campi = caso(B.campi.length), leggibili = B.colori.map((_, i) => i).filter((i) => i !== a && Math.abs(luce(i) - luce(a)) > 0.3 && (!campi || i !== b)); return [caso(B.sagome.length), campi, caso(B.simboli.length), a, b, leggibili[caso(leggibili.length)] ?? (luce(a) > 0.5 ? 11 : 0)]; }

/** sceglie le sei parti. `cambia` è chiamata a ogni tocco */
function componi(v: Stendardo, cambia: () => void) {
  const nodo = el('div', 'parti'), giri: (() => void)[] = [], dipingi = () => { giri.forEach((g) => g()); cambia(); };
  const riga = (posto: number, titolo: string, quanti: number, nomi: (i: number) => string, cls: string, dentro: (i: number, b: HTMLElement) => void) => {
    const tasti = Array.from({ length: quanti }, (_, i) => { const b = el('button', 'sc ' + cls); b.title = nomi(i); b.setAttribute('aria-label', nomi(i)); b.addEventListener('click', () => { v[posto] = i; if (posto === 3 && v[5] === i) v[5] = luce(i) > 0.5 ? 11 : 0; dipingi(); }); dentro(i, b); return b; });
    giri.push(() => tasti.forEach((b, i) => { classe(b, 'si', v[posto] === i); b.setAttribute('aria-pressed', String(v[posto] === i)); if (posto === 5) b.disabled = v[3] === i; if (posto < 2) dentro(i, b); })); return el('div', 'parte', el('span', '', titolo), el('div', 'scelte-c ' + cls + '-g', ...tasti));
  };
  const forma = (posto: number) => (i: number, b: HTMLElement) => { const s = [...v]; s[posto] = i; const c = copia(disegnaStendardo(s, 80), ''); b.replaceChildren(c); }, colore = (i: number, b: HTMLElement) => b.style.setProperty('--c', tinta(i));
  const colB = riga(4, t('compagnia.colore_b'), B.colori.length, (i) => t('compagnia.colori.' + B.colori[i]!.id), 'col-c', colore); giri.push(() => { colB.hidden = v[1] === 0; });
  nodo.append(riga(0, t('compagnia.sagoma'), B.sagome.length, (i) => t('compagnia.sagome.' + B.sagome[i]), '', forma(0)), riga(1, t('compagnia.campo'), B.campi.length, (i) => t('compagnia.campi.' + B.campi[i]), '', forma(1)), riga(3, t('compagnia.colore_a'), B.colori.length, (i) => t('compagnia.colori.' + B.colori[i]!.id), 'col-c', colore), colB, riga(5, t('compagnia.colore_s'), B.colori.length, (i) => t('compagnia.colori.' + B.colori[i]!.id), 'col-c', colore),
    riga(2, t('compagnia.simbolo'), B.simboli.length, (i) => t('compagnia.simboli.' + B.simboli[i]), 'sim', (i, b) => b.replaceChildren(copia(disegnaSimbolo(i, 64), '')))); dipingi();
  return { nodo, dipingi };
}
/** lo stendardo in grande e, sotto, com'è sopra la testa */
function anteprima(cx: Contesto, v: Stendardo, sigla: () => string) {
  const nodo = el('div', 'mostra-c'); return { nodo, dipingi() { nodo.replaceChildren(insegna(cx, v, cx.tocco ? 92 : 176), el('div', 'testina', el('small', '', t('compagnia.come_si_vede')), el('div', '', insegna(cx, v, 24), el('span', 'sg', sigla() || '····')), el('div', '', el('span', '', cx.arch.stato!.nome), el('small', '', t('nome.livello', { n: cx.arch.stato!.livello }))))); } };
}

/** quello che non si perde mentre la finestra si ridisegna: si può chiudere a metà e ritrovare tutto */
const bozza = { nome: '', sigla: '', motto: '', stendardo: null as Stendardo | null };

export const compagnia: Costruttore = (cx, f, dati) => {
  stile(); const nodo = el('div', 'cmp'), sotto = el('div', 'cmp'); nodo.append(linguette(cx, 'compagnia'), sotto); const larga = 660, fine = { titolo: t('compagnia.titolo'), larga, nodo };
  if (!cx.rete) { sotto.append(el('div', 'senza', treStendardi(cx), el('h4', '', t('compagnia.titolo')), el('p', '', t('compagnia.da_soli_lungo')))); return fine; }
  let pagina: Pagina = dati === 'vetrina' ? 'vetrina' : 'inizio', scheda: Scheda = 'membri', dett: DettagliCompagnia | null = null, chiesto = -99, daChiedere = false, chiusa = false, daRifare = false; const vet = { testo: '', pagina: 0, dati: null as PaginaVetrina | null };
  const ora = () => performance.now() / 1000, noi = () => cx.arch.compagnia?.mia ?? null, st = () => cx.arch.stato!, posso = (che: PermessoCompagnia) => { const m = noi(); return !!m && puo(m.gradi, m.grado, che); };
  const vai = (p: Pagina) => { pagina = p; if (p === 'vetrina') cerca(); disegna(); nodo.closest('.corpo')?.scrollTo(0, 0); };
  function rileggi() { if (!noi() || ora() - chiesto < ATTESA) { daChiedere = !!noi(); return; } chiesto = ora(); daChiedere = false; manda(cx, 'stato', {}, (e) => { if (e.ok && !chiusa) { dett = e.dati as DettagliCompagnia; rifai(); } }); }
  /** dopo una cosa fatta da me l'elenco si aggiorna senza aspettare */ const subito = () => { chiesto = -99; rileggi(); };
  function cerca(p = 0) { vet.pagina = p; vet.dati = null; manda(cx, 'cerca', { pagina: p, ...(vet.testo && { testo: vet.testo }) }, (e) => { if (chiusa) return; vet.dati = e.ok ? (e.dati as PaginaVetrina) : { pagina: p, altre: false, righe: [] }; if (pagina === 'vetrina' && !noi()) disegna(); }); }

  // ---------------------------------------------------------------- senza Compagnia
  const inviti = () => (cx.arch.compagnia?.inviti ?? []).map((i) => el('div', 'cosi', ...cartaInvito(cx, i).map((n) => (n instanceof HTMLParagraphElement ? el('div', '', el('b', '', n.firstChild!.textContent), n.querySelector('small')) : n)), bottone(t('compagnia.rifiuta'), () => accetta(cx, i, false)), bottone(t(i.genere === 'firma' ? 'compagnia.firma' : 'compagnia.accetta'), () => accetta(cx, i, true), 'forte')));
  function inizio() {
    const basso = st().livello < F.livello, b = bottone(basso ? t('compagnia.fonda_dal', { n: F.livello }) : t('compagnia.fonda'), () => vai('fonda'), 'grande'); b.disabled = basso; const i = inviti();
    return [...(i.length ? [el('div', 'capo', t('compagnia.inviti')), ...i] : []), el('div', 'senza', treStendardi(cx), el('h4', '', t('compagnia.senza')), el('p', '', t('compagnia.perche')), el('div', 'motivi', el('p', '', t(cx.tocco ? 'compagnia.perche_1_tocco' : 'compagnia.perche_1')), el('p', '', t('compagnia.perche_2')), el('p', '', t('compagnia.perche_3'))), el('div', 'due', bottone(t('compagnia.trova'), () => vai('vetrina'), 'forte grande'), b))];
  }
  function modulo() {
    const v = (bozza.stendardo ??= acaso()), nome = campo('', S.nome.max, t('compagnia.nome_vuoto', S.nome), bozza.nome), sigla = campo('sigla', S.sigla, t('compagnia.sigla_vuota'), bozza.sigla), motto = campo('', S.motto, t('compagnia.motto_vuoto'), bozza.motto), vedi = anteprima(cx, v, () => sigla.value.toUpperCase());
    const pronta = bottone(t('compagnia.carta'), () => manda(cx, 'prepara', { nome: nome.value.trim(), sigla: sigla.value.trim(), testo: motto.value.trim(), stendardo: [...v] }), 'forte grande'), guarda = () => { bozza.nome = nome.value; bozza.sigla = sigla.value; bozza.motto = motto.value; pronta.disabled = nome.value.trim().length < S.nome.min || sigla.value.trim().length !== S.sigla; };
    for (const n of [nome, sigla, motto]) { invio(n, () => { if (!pronta.disabled) pronta.click(); }); n.addEventListener('input', () => { guarda(); if (n === sigla) vedi.dipingi(); }); } const parti = componi(v, () => vedi.dipingi()); guarda();
    return [el('div', 'due-c', el('div', 'col', vedi.nodo, bottone(t('compagnia.a_caso'), () => { v.splice(0, 6, ...acaso()); parti.dipingi(); }), el('div', 'riga-n', etichetta(t('compagnia.nome_di'), nome), etichetta(t('compagnia.sigla_di'), sigla)), etichetta(t('compagnia.motto_di'), motto)), parti.nodo), el('p', 'spiega', t('compagnia.carta_spiega', { n: F.firme, costo: num(F.costo), giorni: S.cartaGiorni })), el('div', 'due', bottone(t('compagnia.indietro'), () => vai('inizio')), pronta)];
  }
  /** scrivere un nome, o scegliere tra chi è qui vicino e non ha già una Compagnia */
  function chiama(azione: 'firma' | 'invita', testo: string) {
    const n = campo('', 16, t(azione === 'firma' ? 'compagnia.firma_nome' : 'compagnia.invita_nome')), va = () => { const nome = n.value.trim(); if (!nome) return n.focus(); n.value = ''; manda(cx, azione, { nome }); }; invio(n, va); const io = cx.arch.enti.get(cx.arch.io);
    const vicini = [...cx.arch.enti.values()].filter((e) => e.e.tipo === 'giocatore' && e.e.id !== cx.arch.io && !e.e.compagnia && !cx.arch.compagnia?.carta?.firme.includes(e.e.nome) && (!e.e.regno || e.e.regno === st().regno)).sort((a, b) => (io ? Math.hypot(a.x - io.x, a.z - io.z) - Math.hypot(b.x - io.x, b.z - io.z) : 0)).slice(0, 4);
    return [el('div', 'chiama', n, bottone(t(testo), va, 'forte')), vicini.length ? el('div', 'vicini-c qui-v', el('small', '', t('compagnia.firma_vicini')), ...vicini.map((e) => bottone(e.e.nome, () => manda(cx, azione, { nome: e.e.nome }), 'piccolo'))) : null];
  }
  function carta() {
    const c = cx.arch.compagnia!.carta!, n = c.firme.length, aurei = st().aurei, paga = bottone(t('compagnia.fonda_ora', { costo: num(F.costo) }), () => f.chiedi(t('compagnia.fonda_sicuro', { nome: c.nome, costo: num(F.costo) }), t('compagnia.fonda_si'), () => { paga.disabled = true; manda(cx, 'fonda', {}, () => { bozza.nome = bozza.sigla = bozza.motto = ''; bozza.stendardo = null; if (!chiusa) disegna(); }); }), 'forte grande'); paga.disabled = n < F.firme || aurei < F.costo;
    return [el('div', 'testa-c', insegna(cx, c.stendardo, 112), el('div', '', el('small', '', t('compagnia.carta_titolo')), el('div', 'tit', el('h4', '', c.nome), el('span', 'sg', `[${c.sigla}]`)), c.motto ? el('p', 'motto', c.motto) : null, el('small', '', t('compagnia.carta_scade', { t: manca(c.scade) })))),
      el('div', 'capo', t('compagnia.firme', { n, su: F.firme })), el('div', 'firme', ...Array.from({ length: F.firme }, (_, i) => el('div', 'firma' + (c.firme[i] ? ' si' : ''), c.firme[i] ?? t('compagnia.firma_manca')))), ...(n < F.firme ? [...chiama('firma', 'compagnia.firma_chiedi'), el('p', 'spiega', t('compagnia.firma_spiega'))] : []),
      aurei < F.costo ? el('p', 'spiega poche', t('compagnia.mancano_aurei', { n: num(F.costo - aurei) })) : null, el('div', 'due', bottone(t('compagnia.strappa'), () => f.chiedi(t('compagnia.strappa_sicuro'), t('compagnia.strappa'), () => manda(cx, 'strappa'))), paga)];
  }
  function vetrina() {
    const n = campo('', 18, t('compagnia.vetrina_cerca'), vet.testo), va = () => { vet.testo = n.value.trim(); cerca(); disegna(); }; invio(n, va); const d = vet.dati;
    const righe = !d ? [el('p', 'spiega', t('compagnia.carica'))] : !d.righe.length ? [el('p', 'spiega', t(vet.testo ? 'compagnia.vetrina_niente' : 'compagnia.vetrina_vuota'))] : d.righe.map((r) => {
      const poco = st().livello < r.vetrina.livello, b = bottone(t(r.chiesta ? 'compagnia.ritira' : poco ? 'compagnia.dal_livello' : 'compagnia.chiedi', { n: r.vetrina.livello }), () => { b.disabled = true; manda(cx, r.chiesta ? 'ritira' : 'chiedi', { id: r.id }, () => cerca(vet.pagina)); }, r.chiesta ? 'piccolo' : 'piccolo forte'); b.disabled = !r.chiesta && (poco || r.quanti >= r.massimo);
      return el('div', 'vet', insegna(cx, r.stendardo, 66), el('div', '', el('div', 'tit', el('h4', '', r.nome), el('span', 'sg', `[${r.sigla}]`)), el('p', '', r.vetrina.testo || r.motto), el('small', '', [t('compagnia.stile.' + r.vetrina.stile), t('compagnia.orario.' + r.vetrina.orario), t('compagnia.lingua.' + r.vetrina.lingua), t('compagnia.dal_livello', { n: r.vetrina.livello }), t('compagnia.quanti', { n: r.quanti, su: r.massimo })].join(' · '))), b);
    });
    return [el('div', 'chiama', bottone(t('compagnia.indietro'), () => vai('inizio')), n, bottone(t('compagnia.cerca'), va, 'forte')), el('div', 'lista-c', ...righe), d && (d.altre || d.pagina > 0) ? el('div', 'due', d.pagina > 0 ? bottone(t('compagnia.indietro'), () => cerca(d.pagina - 1)) : null, d.altre ? bottone(t('compagnia.altre'), () => cerca(d.pagina + 1)) : null) : null];
  }

  // ---------------------------------------------------------------- dentro la Compagnia
  function scriviMessaggio() {
    const m = noi()!, n = el('textarea', 'in'); n.maxLength = S.messaggio; n.value = m.messaggio?.testo ?? ''; invio(n, () => {}); const via = f.domanda(el('h3', '', t('compagnia.messaggio_di')), n, el('div', 'due', bottone(t('no'), () => via()), bottone(t('compagnia.salva'), () => { via(); manda(cx, 'messaggio', { testo: n.value.trim() }); }, 'forte'))); n.focus();
  }
  const scriviRiga = (titolo: string, massimo: number, valore: string, vuoto: string, ok: (v: string) => void) => { const n = campo('', massimo, vuoto, valore), salva = () => { via(); ok(n.value.trim()); }; invio(n, salva); const via = f.domanda(el('p', '', titolo), n, el('div', 'due', bottone(t('no'), () => via()), bottone(t('compagnia.salva'), salva, 'forte'))); n.focus(); };
  function testata(m: StatoCompagnia) {
    const g = m.messaggio, quantiOra = dett?.membri.filter((x) => x.collegato).length;
    return [el('div', 'testa-c', insegna(cx, m.stendardo, cx.tocco ? 84 : 112), el('div', '', el('div', 'tit', el('h4', '', m.nome), el('span', 'sg', `[${m.sigla}]`)), m.motto ? el('p', 'motto', m.motto) : null, el('small', '', t('compagnia.capo_e', { nome: m.capo })), el('small', '', t('compagnia.quanti', { n: m.quanti, su: m.massimo }) + (quantiOra ? ' · ' + t('compagnia.collegati', { n: quantiOra }) : '')))),
      g || posso('annunci') ? el('div', 'msg', el('div', '', el('small', '', t('compagnia.messaggio_di')), g ? el('p', '', g.testo) : el('p', 'vuoto-c', t('compagnia.messaggio_vuoto')), g ? el('small', '', t('compagnia.messaggio_firma', { da: g.da, quando: quando(g.quando) })) : null), posso('annunci') ? bottone(t(g ? 'compagnia.messaggio_cambia' : 'compagnia.messaggio_scrivi'), scriviMessaggio, 'piccolo') : null) : null];
  }
  function gestisci(x: RigaMembro) {
    const m = noi()!, capo = m.grado === 0, via = f.domanda(el('h3', '', x.nome), el('p', '', nomeGrado(m.gradi, x.grado)), ...(capo ? [el('small', '', t('compagnia.grado_da')), el('div', 'gradi-d', ...GRADI.flatMap((g, i) => (i === 0 || (g.libero && !m.gradi[i]!.nome) ? [] : [bottone(nomeGrado(m.gradi, i), () => { via(); if (i !== x.grado) manda(cx, 'grado', { nome: x.nome, grado: i }, subito); }, i === x.grado ? 'si' : '')])))] : []),
      el('div', 'due', bottone(t('compagnia.indietro'), () => via()), posso('espellere') ? bottone(t('compagnia.espelli'), () => f.chiedi(t('compagnia.espelli_sicuro', { nome: x.nome }), t('compagnia.espelli'), () => manda(cx, 'espelli', { nome: x.nome }, subito)), 'grave') : null as never, ...(capo ? [bottone(t('compagnia.passa'), () => f.chiedi(t('compagnia.passa_sicuro', { nome: x.nome }), t('compagnia.passa'), () => manda(cx, 'comando', { nome: x.nome }, subito)))] : [])));
  }
  function membri(m: StatoCompagnia) {
    const io = st().nome, qui = cx.rete!.canale(), dove = (x: RigaMembro) => (!x.collegato ? quando(x.visto) : [x.mappa && x.mappa !== cx.arch.mappa ? t('compagnia.altra_mappa') : '', x.canale === qui && x.mappa === cx.arch.mappa ? t('compagnia.qui') : t('compagnia.canale', { n: x.canale ?? 1 })].filter(Boolean).join(' · '));
    const l = [...(dett?.membri ?? [])].sort((a, b) => +b.collegato - +a.collegato || a.grado - b.grado || a.nome.localeCompare(b.nome));
    return [...(posso('invitare') && m.quanti < m.massimo ? chiama('invita', 'compagnia.invita_corto') : []), el('div', 'lista-c con', ...(dett ? l.map((x) => {
      const mio = x.nome === io, nome = el('span', '', x.nome); if (mio) nome.dataset.tu = t('compagnia.tu'); const agisce = !mio && x.grado > m.grado && (m.grado === 0 || posso('espellere'));
      return el('div', `amico-r ${x.collegato ? 'collegato' : 'scollegato'}${mio ? ' mio-r' : ''}`, el('div', 'volto', ritratto(x.classe, 'f'), el('i')), el('div', 'chi', nome, el('small', '', el('b', 'gr', nomeGrado(m.gradi, x.grado)), el('i', 'cl', ` · ${t('classe.' + x.classe)}`), ` · ${t('nome.livello', { n: x.livello })}`), el('small', '', dove(x))), !mio && x.collegato ? bottone(t('sociale.sussurra'), () => cx.sussurra(x.nome), 'piccolo') : null, agisce ? bottone(t('compagnia.cambia'), () => gestisci(x), 'piccolo') : null);
    }) : [el('p', 'spiega', t('compagnia.carica'))]))];
  }
  function richieste(m: StatoCompagnia) {
    const l = dett?.richieste ?? []; if (!l.length) return [el('p', 'spiega', t(m.vetrina ? 'compagnia.nessuna_richiesta_corto' : 'compagnia.nessuna_richiesta'))]; const fai = (azione: 'accogli' | 'respingi', nome: string) => manda(cx, azione, { nome }, subito);
    return [el('div', 'lista-c', ...l.map((x) => el('div', 'amico-r', el('div', 'volto', ritratto(x.classe, 'f')), el('div', 'chi', el('span', '', x.nome), el('small', '', `${t('classe.' + x.classe)} · ${t('nome.livello', { n: x.livello })}`), el('small', '', quando(x.quando))), bottone(t('compagnia.respingi'), () => fai('respingi', x.nome), 'piccolo'), bottone(t('compagnia.accogli'), () => fai('accogli', x.nome), 'piccolo forte'))))];
  }
  function gradi(m: StatoCompagnia) {
    const capo = m.grado === 0, righe = GRADI.flatMap((g, i) => {
      const q = m.gradi[i]!; if (g.libero && !q.nome) return []; const spunte = PERMESSI.map((p) => { const si = puo(m.gradi, i, p), b = el('button', 'ok-c' + (si ? ' si' : '')); b.disabled = !capo || i === 0; b.setAttribute('aria-label', `${nomeGrado(m.gradi, i)}: ${t('compagnia.puo.' + p)}`); b.setAttribute('aria-pressed', String(si)); b.addEventListener('click', () => manda(cx, 'gradi', { grado: i, puo: PERMESSI.filter((x) => (x === p ? !si : q.puo.includes(x))) })); return el('td', '', b); });
      return [el('tr', '', el('td', '', nomeGrado(m.gradi, i), g.libero && capo ? bottone(t('compagnia.grado_togli'), () => manda(cx, 'gradi', { grado: i, puo: [], testo: '' }, subito), 'piccolo') : null), ...spunte)];
    }), libero = GRADI.findIndex((g, i) => g.libero && !m.gradi[i]!.nome);
    return [el('p', 'spiega', t(capo ? 'compagnia.gradi_spiega' : 'compagnia.gradi_leggi')), el('table', '', el('thead', '', el('tr', '', el('th'), ...PERMESSI.map((p) => el('th', '', t('compagnia.puo.' + p))))), el('tbody', '', ...righe)), capo && libero > 0 ? el('div', 'due', bottone(t('compagnia.grado_usa'), () => scriviRiga(t('compagnia.grado_nome'), S.etichetta.max, '', '', (v) => { if (v) manda(cx, 'gradi', { grado: libero, puo: [], testo: v }); }))) : null];
  }
  function cambiaStendardo(m: StatoCompagnia) { const v = [...m.stendardo], vedi = anteprima(cx, v, () => m.sigla), parti = componi(v, () => vedi.dipingi()), via = f.domanda(el('div', 'cmp', el('div', 'due-c', vedi.nodo, parti.nodo)), el('div', 'due', bottone(t('no'), () => via()), bottone(t('compagnia.salva'), () => { via(); manda(cx, 'stendardo', { stendardo: v }); }, 'forte'))); (nodo.closest('.finestre')?.querySelector('.domanda .pannello') as HTMLElement | null)?.style.setProperty('width', `calc(${larga}*var(--u))`); }
  function gestione(m: StatoCompagnia) {
    const capo = m.grado === 0, pezzi: (HTMLElement | null)[] = [];
    if (posso('annunci')) {
      const v: VetrinaCompagnia = m.vetrina ? { ...m.vetrina } : { testo: '', stile: V.stili[0]!, orario: V.orari[0]!, lingua: LINGUA, livello: 1 }, testo = campo('', V.testo, t('compagnia.vetrina_testo'), v.testo), liv = campo('liv', 3, '1', String(v.livello)); liv.inputMode = 'numeric'; for (const n of [testo, liv]) invio(n, () => n.blur());
      const scelta = (chi: 'stile' | 'orario' | 'lingua', l: readonly string[]) => { const d = el('div', 'chip'), dipingi = () => d.replaceChildren(...l.map((k) => bottone(t(`compagnia.${chi}.${k}`), () => { v[chi] = k; dipingi(); }, 'piccolo' + (v[chi] === k ? ' si' : '')))); dipingi(); return d; };
      pezzi.push(el('div', 'capo', t(m.vetrina ? 'compagnia.vetrina_accesa' : 'compagnia.vetrina')), el('p', 'spiega', t('compagnia.vetrina_spiega')), testo, scelta('stile', V.stili), scelta('orario', V.orari), el('div', 'giu', scelta('lingua', V.lingue), el('label', 'vicini-c', t('compagnia.vetrina_livello'), liv)),
        el('div', 'due', m.vetrina ? bottone(t('compagnia.vetrina_togli'), () => manda(cx, 'vetrina', { vetrina: null })) : null, bottone(t(m.vetrina ? 'compagnia.salva' : 'compagnia.vetrina_metti'), () => { (document.activeElement as HTMLElement | null)?.blur(); manda(cx, 'vetrina', { vetrina: { ...v, testo: testo.value.trim(), livello: Math.max(1, Math.min(DATI.regole.livelloMassimo, Math.floor(+liv.value) || 1)) } }); }, 'forte')));
    }
    if (capo) pezzi.push(el('div', 'capo', t('compagnia.stendardo_di')), el('div', 'due', bottone(t('compagnia.stendardo_cambia'), () => cambiaStendardo(m)), bottone(t('compagnia.motto_cambia'), () => scriviRiga(t('compagnia.motto_di'), S.motto, m.motto, t('compagnia.motto_vuoto'), (v) => manda(cx, 'motto', { testo: v })))));
    const sola = m.quanti === 1; pezzi.push(el('div', 'capo', t('compagnia.esci')), capo && !sola ? el('p', 'spiega', t('compagnia.prima_passa')) : null, el('div', 'due', capo ? bottone(t('compagnia.sciogli'), () => f.chiedi(t('compagnia.sciogli_sicuro', { nome: m.nome, costo: num(F.costo) }), t('compagnia.sciogli'), () => manda(cx, 'sciogli')), 'grave') : bottone(t('compagnia.esci'), () => f.chiedi(t('compagnia.esci_sicuro', { nome: m.nome }), t('compagnia.esci'), () => manda(cx, 'esci')), 'grave'))); return pezzi;
  }
  function dentro(m: StatoCompagnia) {
    const voci: Scheda[] = ['membri', ...(posso('invitare') ? ['richieste'] as const : []), 'gradi', 'gestione']; if (!voci.includes(scheda)) scheda = 'membri';
    const schede = el('div', 'linguette sotto-l', ...voci.map((k) => { const b = el('button', k === scheda ? 'si' : '', t('compagnia.' + k), k === 'richieste' && m.richieste ? el('i', 'quante', String(m.richieste)) : null); b.addEventListener('click', () => { scheda = k; if (k === 'membri' || k === 'richieste') rileggi(); disegna(); }); return b; }));
    return [el('div', 'cmp-d', el('div', 'col', ...testata(m)), el('div', 'col', schede, ...{ membri, richieste, gradi, gestione }[scheda](m)))];
  }

  let com = '';
  function disegna() {
    daRifare = false; const m = noi(), c = cx.arch.compagnia, che = m ? 'dentro' : c?.carta ? 'carta' : pagina; if (che !== com) { com = che; if (che === 'dentro') { dett = null; chiesto = -99; rileggi(); } }
    const corpo = nodo.closest<HTMLElement>('.corpo'), y = corpo?.scrollTop ?? 0; sotto.replaceChildren(...(!c ? [el('p', 'spiega', t('compagnia.carica'))] : m ? dentro(m) : c.carta ? carta() : pagina === 'fonda' ? modulo() : pagina === 'vetrina' ? vetrina() : inizio()).filter((n) => n !== null)); if (corpo) corpo.scrollTop = y;
  }
  /** chi sta scrivendo non perde quello che ha scritto: si ridisegna appena ha finito */
  const scrive = () => { const a = document.activeElement; return a instanceof HTMLInputElement && nodo.contains(a); }, rifai = () => { if (scrive()) daRifare = true; else disegna(); };
  disegna(); if (pagina === 'vetrina' && !noi()) cerca();
  return { ...fine, aggiorna(k) { if (k.has('compagnia')) { if (noi()) rileggi(); if (!noi() && !cx.arch.compagnia?.carta && com === 'fonda' && pagina === 'fonda') return; rifai(); } else if (k.has('aurei') && com === 'carta') rifai(); }, ogni() { if (daRifare && !scrive()) disegna(); if (daChiedere) rileggi(); else if (com === 'dentro' && (scheda === 'membri' || scheda === 'richieste') && ora() - chiesto > RILEGGI) rileggi(); }, chiusa() { chiusa = true; }, gira() { if (!scrive()) disegna(); } };
};
const treStendardi = (cx: Contesto) => el('div', 'tre', insegna(cx, [3, 1, 20, 9, 0, 1], 78), insegna(cx, [0, 4, 6, 3, 11, 1], 104), insegna(cx, [4, 2, 11, 6, 7, 0], 78));
export const segnoDi = (c: SegnoCompagnia | undefined) => (c ? `${c.id}${c.sigla}${c.stendardo.join()}` : '');
