// Mestieri (docs/14.3-14.6): le prove di mano (pesca, vena, erba) sopra il mondo, e una finestra sola per esche, attrezzi, Gioielliere e falò.
// Il pesce e la lenza si disegnano con le stesse formule del server (packages/shared/src/mestieri.ts): quello che si vede è quello che conta.
import type { Comando, Evento, StatoMestieri, StatoPesca, StatoScavo } from '@vaelora/protocol';
import { dovePesce, listino, MESTIERI, muoviLenza, nellaZona, voceCatalogo } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, copia, el, num, scrivi, t, tr } from '../dom.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { iconaDi } from '../oggetti-ui.ts';
import type { Costruttore } from './telaio.ts';

const FOGLIO = `
.mano{position:absolute;z-index:16;left:50%;top:50%;transform:translate(-50%,-46%);display:none;justify-items:center;gap:8u;pointer-events:none;text-align:center}
.mano.si{display:grid}.mano canvas{width:270u;height:270u;touch-action:none;pointer-events:auto;cursor:pointer;filter:drop-shadow(0 4u 14u #000)}
.mano p{margin:0;padding:3u 14u;font:600 18u Cinzel,serif;color:#fff0c8;background:#120d0ad0;text-shadow:0 1u 3u #000}.mano p.allarme{color:#ffb347;font-size:26u}
.mano .bt{pointer-events:auto;width:auto;min-width:120u}
.pescato{position:absolute;z-index:16;left:50%;top:30%;transform:translateX(-50%);display:none;grid-template-columns:auto auto;align-items:center;gap:2u 14u;padding:10u 20u;white-space:nowrap;background:#120d0aee;background-clip:padding-box;pointer-events:none}.pescato.si{display:grid}
.pescato .ico{grid-row:1/4;width:64u;height:64u}.pescato canvas{width:100%;height:100%;display:block}.pescato b{font:600 19u Cinzel,serif;color:#f2d79a}.pescato span{font-size:16u;color:#fff}.pescato em{font-style:normal;font-weight:700;font-size:16u;color:#9fe08a}.pescato :is(span,em):empty{display:none}
.mestiere{display:grid;gap:9u}.mestiere .voce-m{display:flex;align-items:center;gap:11u;padding:7u 9u;border-bottom:1u solid #3a2f20}.mestiere .voce-m canvas{width:44u;height:44u;flex:none}.mestiere .voce-m .chi{flex:1;min-width:0;display:grid}.mestiere .voce-m b{font-size:17u}.mestiere .voce-m small{color:#cdbf9f;font-size:14.5u}.mestiere .voce-m .bt canvas{width:24u;height:24u;vertical-align:middle;margin-left:6u}.mestiere .voce-m .bt{width:auto;flex:none;min-width:96u}
.mestiere .ingr{display:flex;flex-wrap:wrap;gap:6u}.mestiere .ingr button{position:relative;width:max(54u,44px);height:max(54u,44px);padding:3u;background:#0f0a07;border:1.5u solid #57482f;cursor:pointer}.mestiere .ingr button canvas{width:100%;height:100%}.mestiere .ingr button b{position:absolute;right:3u;bottom:1u;font-size:14u;color:#fff;text-shadow:0 1u 2u #000,0 0 3u #000}.mestiere .ingr .spento{opacity:.35}
.mestiere .pentola{min-height:60u;justify-content:center;padding:7u;border:1.5u dashed #6e5a38;background:#0a0705}
.tocco:not(.verticale) .mano{transform:translate(-50%,-52%);gap:4u}.tocco:not(.verticale) .mano canvas{width:210u;height:210u}.tocco:not(.verticale) .mano p{font-size:16u}.verticale .mano{top:43%;left:39%}.verticale .mano canvas{width:236u;height:236u}.verticale .mano p{font-size:15u;padding:3u 8u;white-space:nowrap}`;
const stile = () => { if (document.getElementById('stile-mestieri')) return; const s = document.createElement('style'); s.id = 'stile-mestieri'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };
const VUOTO: StatoMestieri = { canna: 0, piccone: 0, pescati: 0, scavati: 0, record: {}, ricette: [] };
/** secondi in cui resta scritto che cosa si è preso */ const RESTA = 3;
const nomeDi = (id: string) => tr(voceCatalogo(id).nome);
const riga = (icona: HTMLElement, nome: string, sotto: string, ...altro: (HTMLElement | false)[]) => el('div', 'voce-m', icona, el('div', 'chi', el('b', '', nome), el('small', '', sotto)), ...altro);

/** `dati`: 'pesca' (scelta dell'esca), 'cucina', 'pescatore', 'minatore', 'gioielliere' */
export const mestieri: Costruttore = (cx, f, dati = 'pesca') => {
  stile(); const nodo = el('div', 'mestiere'); let pentola: string[] = [];
  const ho = (id: string) => cx.arch.stato!.borsa.reduce((s, o) => s + (o?.id === id && !o.bloccato ? o.quanti : 0), 0), lavoro = (c: Omit<Extract<Comando, { t: 'lavoro' }>, 't' | 'op'>, bene: (d: never) => void) => cx.operazione((op) => ({ t: 'lavoro', op, ...c }) as Comando, (e) => { if (e.ok) bene(e.dati as never); });
  const lancia = (esca?: string) => { cx.chiudi('mestieri'); cx.invia({ t: 'mestiere', fai: 'lancia', ...(esca && { cosa: esca }) }); };
  function attrezzo(quale: 'canna' | 'piccone') {
    const io = cx.arch.stato!.mestieri ?? VUOTO, g = io[quale], gradi: { prezzo: number; pescati?: number; scavati?: number }[] = quale === 'canna' ? MESTIERI.pesca!.canna : MESTIERI.miniera!.piccone, poi = gradi[g], serve = poi ? poi.pescati ?? poi.scavati ?? 0 : 0, fatti = quale === 'canna' ? io.pescati : io.scavati;
    const arriva = (quale === 'canna' ? MESTIERI.pesca!.pesci.filter((p) => p.canna <= Math.max(1, g)) : MESTIERI.miniera!.minerali.filter((p) => p.piccone <= Math.max(1, g))).map((p) => tr(p.nome)).join(', '), b = poi && bottone(t(g ? 'mestiere.migliora' : 'mestiere.compra', { n: num(poi.prezzo) }), () => lavoro({ fai: 'attrezzo', cosa: quale }, (d: { grado: number }) => cx.avviso(t('mestiere.fatto_attrezzo', { n: d.grado }), 'buono')), 'forte');
    if (b) b.disabled = fatti < serve || cx.arch.stato!.aurei < poi!.prezzo;
    return [riga(simbolo(quale === 'canna' ? 'mano' : 'fabbro'), g ? t(`mestiere.${quale}_n`, { n: g }) : t('mestiere.niente_' + quale), t('mestiere.arriva_a', { nomi: arriva })), !poi ? el('p', 'spiega', t('mestiere.grado_massimo')) : fatti < serve ? el('p', 'spiega', t(quale === 'canna' ? 'mestiere.serve_pesca' : 'mestiere.serve_scavo', { n: num(serve), ho: num(fatti) })) : '', b || ''];
  }
  function esche(fai: (id: string) => HTMLElement) { return MESTIERI.pesca!.esche.map((x) => riga(copia(iconaDi(x.id)), tr(x.nome), t('mestiere.chiama', { nomi: MESTIERI.pesca!.pesci.filter((p) => p.esca === x.id).map((p) => tr(p.nome)).join(', ') }), fai(x.id))); }
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const io = s.mestieri ?? VUOTO, capo = (k: string) => el('div', 'capo', el('span', '', t('mestiere.' + k)));
    if (dati === 'pesca') {
      const lunghi = Object.entries(io.record).sort((a, b) => b[1] - a[1]);
      nodo.replaceChildren(capo('scegli_esca'), ...esche((id) => { const n = ho(id), b = bottone(`${t('mestiere.lancia')} (${num(n)})`, () => lancia(id)); b.disabled = !n; return b; }), bottone(t('mestiere.senza'), () => lancia(), 'forte'), lunghi.length ? capo('record_pesci') : '', ...lunghi.map(([id, cm]) => riga(copia(iconaDi(id)), nomeDi(id), t('mestiere.misura', { cm }))));
    } else if (dati === 'pescatore') {
      const prezzi = new Map(listino('pescatore').map((v) => [v.voce, v.prezzo]));
      nodo.replaceChildren(...attrezzo('canna'), capo('esche'), ...esche((id) => { const p = prezzi.get(id)! * 10, b = bottone(`10: ${num(p)}`, () => cx.operazione((op) => ({ t: 'compra', op, negozio: 'pescatore', voce: id, quanti: 10 }) as Comando)); b.append(copia(iconaOggetto('aurei', 1, 0, 32))); b.disabled = s.aurei < p; return b; }));
    } else if (dati === 'minatore') nodo.replaceChildren(...attrezzo('piccone'));
    else if (dati === 'gioielliere') {
      const { grezziPerUno: g, costoSulValore } = MESTIERI.miniera!.raffina, miei = MESTIERI.miniera!.minerali.filter((x) => ho(x.id) > 0);
      nodo.replaceChildren(el('p', 'spiega', t('mestiere.raffina_spiega', { g })), ...(miei.length ? miei.map((x) => { const n = Math.min(200, Math.floor(ho(x.id) / g)), costo = Math.round(x.prezzo * g * costoSulValore) * Math.max(1, n), b = bottone(t('mestiere.raffina') + (n > 1 ? ` x${n}` : ''), () => lavoro({ fai: 'raffina', cosa: x.id, n }, (d: { cosa: string; quanti: number }) => cx.avviso(t('mestiere.preso', { nome: nomeDi(d.cosa), n: d.quanti }), 'buono')), 'forte'); b.disabled = !n || s.aurei < costo; return riga(copia(iconaDi(x.id)), `${tr(x.nome)} (${ho(x.id)})`, t('mestiere.raffina_uno', { nome: nomeDi(x.id + '_lavorato'), n: num(costo) }), b); }) : [el('p', 'spiega', t('mestiere.niente_minerale'))]));
    } else {
      const buoni = [...MESTIERI.pesca?.pesci ?? [], ...MESTIERI.erbe?.erbe ?? []].map((x) => x.id).filter((id) => ho(id)), usati = (id: string) => pentola.filter((k) => k === id).length; pentola = pentola.filter((id, i) => pentola.slice(0, i).filter((k) => k === id).length < ho(id));
      const uno = (id: string, n: number, fai: () => void) => { const b = el('button', n ? '' : 'spento', copia(iconaDi(id)), n > 1 && el('b', '', String(n))); b.title = nomeDi(id); b.addEventListener('click', fai); return b; }, note = MESTIERI.cucina!.ricette.filter((r) => io.ricette.includes(r.id));
      const b = bottone(t('mestiere.cucina_fai'), () => lavoro({ fai: 'cucina', lista: pentola }, (d: { piatto: string; nuova: boolean }) => { pentola = []; cx.avviso(t(d.nuova ? 'mestiere.nuova' : 'mestiere.cotto', { nome: nomeDi(d.piatto) }), 'buono'); disegna(); }), 'forte'); b.disabled = !pentola.length;
      nodo.replaceChildren(el('p', 'spiega', t('mestiere.cucina_spiega')), el('div', 'ingr pentola', ...pentola.map((id, i) => uno(id, 1, () => { pentola.splice(i, 1); disegna(); }))), b, capo('ingredienti'), buoni.length ? el('div', 'ingr', ...buoni.map((id) => uno(id, ho(id) - usati(id), () => { if (usati(id) < ho(id) && pentola.length < 8) { pentola.push(id); disegna(); } }))) : el('p', 'spiega', t('mestiere.niente_ingredienti')),
        capo('ricette'), ...(note.length ? note.map((r) => { const x = bottone(t('mestiere.cucina_fai'), () => { pentola = [...r.ingredienti]; disegna(); }); x.disabled = r.ingredienti.some((k) => !ho(k)); return riga(copia(iconaDi(r.id)), tr(r.nome), tr(r.effetto), x); }) : [el('p', 'spiega', t('mestiere.nessuna_ricetta'))]));
    }
  }
  disegna(); void f; return { titolo: t('mestiere.' + dati), larga: 460, nodo, aggiorna(c) { if (c.has('borsa') || c.has('aurei') || c.has('mestieri')) disegna(); } };
};

/** Le prove di mano: un cerchio al centro dello schermo. */
export function creaMani(cx: Contesto) {
  stile(); const tela = el('canvas'), scritta = el('p'), n = el('div', 'mano', tela, scritta, bottone(t('mestiere.smetti'), () => cx.invia({ t: 'mestiere', fai: 'smetti' }))), carta = el('div', 'pescato targa'), L = 540, x = tela.getContext('2d')!; tela.width = tela.height = L; cx.radice.append(n, carta);
  let pesca: StatoPesca | null = null, scavo: StatoScavo | null = null, pronto = 0, daPronto = 0, lenza = 0, verso: number | null = null, mandato: number | null = null, mandatoA = 0, ultima = 0, colpito = -1, cartaFino = 0; const via = () => { pesca = scavo = null; pronto = 0; verso = null; classe(n, 'si', false); };
  const dove = (e: PointerEvent) => { const r = tela.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1] as const; };
  function punta(e: PointerEvent) { const [a, b] = dove(e); if (Math.hypot(a, b) > 0.12) verso = Math.atan2(a, -b); }
  tela.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation(); if (scavo) { if (colpito === scavo.n) return; colpito = scavo.n; const [a, b] = dove(e); cx.invia({ t: 'mestiere', fai: 'colpo', n: scavo.n, x: Math.max(-2, Math.min(2, a / 0.8)), y: Math.max(-2, Math.min(2, b / 0.8)) }); return; }
    tela.setPointerCapture(e.pointerId); if (pesca?.fase === 'abbocca') cx.invia({ t: 'mestiere', fai: 'tira', verso: 0 }); else if (pesca?.fase === 'attesa') cx.invia({ t: 'mestiere', fai: 'tira', verso: 0 }); else punta(e);
  });
  // con il mouse basta muoverlo; con il dito si tiene premuto
  tela.addEventListener('pointermove', (e) => { if (pesca?.fase === 'lotta' && (e.pointerType === 'mouse' || e.buttons)) punta(e); });
  for (const k of ['pointerup', 'pointercancel'] as const) tela.addEventListener(k, (e) => { if (e.pointerType !== 'mouse') verso = null; });

  const C = L / 2, R = C * 0.92, polo = (a: number, r: number) => [C + Math.sin(a) * r, C - Math.cos(a) * r] as const;
  function fondo(...c: string[]) { x.clearRect(0, 0, L, L); const g = x.createRadialGradient(C, C * 0.8, 10, C, C, R); c.forEach((k, i) => g.addColorStop(i / (c.length - 1), k)); x.fillStyle = g; x.beginPath(); x.arc(C, C, R, 0, 7); x.fill(); x.lineWidth = 14; x.strokeStyle = '#2a1c0e'; x.stroke(); x.lineWidth = 6; x.strokeStyle = '#c8923c'; x.stroke(); }
  const tempo = (q: number, colore: string) => { x.beginPath(); x.arc(C, C, R, -Math.PI / 2, -Math.PI / 2 + Math.max(0, Math.min(1, q)) * 2 * Math.PI); x.lineWidth = 10; x.strokeStyle = colore; x.stroke(); };
  function acqua(ora: number) { fondo('#3f9aa8', '#1d5f74', '#0b2c3c'); x.lineWidth = 2.5; for (let k = 0; k < 3; k++) { const q = (ora * 0.35 + k / 3) % 1; x.strokeStyle = `rgba(210,245,250,${0.35 * (1 - q)})`; x.beginPath(); x.arc(C, C, R * q, 0, 7); x.stroke(); } }
  function pesce(a: number, giro: number, buono: boolean) { const [px, py] = polo(a, R * 0.62); x.save(); x.translate(px, py); x.rotate(a + (giro > 0 ? 0 : Math.PI)); x.fillStyle = '#0b2430'; x.strokeStyle = buono ? '#ffe39a' : '#bfe8ef'; x.lineWidth = 4; x.beginPath(); x.ellipse(0, 0, 40, 17, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-34, 0); x.lineTo(-62, -18); x.lineTo(-54, 0); x.lineTo(-62, 18); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(24, -4, 4, 0, 7); x.fill(); x.restore(); }
  function disegna(ora: number, dt: number) {
    if (pesca && MESTIERI.pesca) {
      acqua(ora); const M = MESTIERI.pesca, sughero = (y: number) => { x.fillStyle = '#f2e6c8'; x.beginPath(); x.arc(C, C + y, 17, 0, 7); x.fill(); x.fillStyle = '#c23a2a'; x.beginPath(); x.arc(C, C + y, 17, Math.PI, 0); x.fill(); };
      if (pesca.fase === 'attesa') { sughero(Math.sin(ora * 2.2) * 5); scrivi(scritta, t('mestiere.aspetta')); }
      else if (pesca.fase === 'abbocca') { sughero(26 + Math.sin(ora * 40) * 6); tempo((pesca.a - ora) / (pesca.a - pesca.da), '#ffb347'); scrivi(scritta, t('mestiere.tira')); }
      else {
        const q = Math.max(0, ora - pesca.da), a = dovePesce(pesca.guizzi!, q), poi = dovePesce(pesca.guizzi!, q + 0.05); if (verso !== null) lenza = muoviLenza(lenza, verso, M.lenzaGradiAlSecondo, dt); const buono = nellaZona(lenza, a, M.zonaGradi), z = (M.zonaGradi * Math.PI) / 360;
        x.fillStyle = buono ? 'rgba(255,214,110,.34)' : 'rgba(255,255,255,.13)'; x.beginPath(); x.moveTo(C, C); x.arc(C, C, R * 0.95, a - Math.PI / 2 - z, a - Math.PI / 2 + z); x.closePath(); x.fill(); pesce(a, poi - a, buono);
        const [px, py] = polo(lenza, R * 0.9); x.lineCap = 'round'; x.strokeStyle = '#1a120a'; x.lineWidth = 13; x.beginPath(); x.moveTo(C, C); x.lineTo(px, py); x.stroke(); x.strokeStyle = buono ? '#ffe39a' : '#ffffff'; x.lineWidth = 6; x.stroke(); x.fillStyle = buono ? '#ffd35a' : '#fff'; x.beginPath(); x.arc(px, py, 14, 0, 7); x.fill();
        tempo((pesca.a - ora) / (pesca.a - pesca.da), buono ? '#9fe08a' : '#ff8a5a'); scrivi(scritta, t(cx.tocco ? 'mestiere.segui' : 'mestiere.segui_mouse'));
        if (verso !== null && (mandato === null || Math.abs(verso - mandato) > 0.05) && ora - mandatoA > 0.09) { mandato = verso; mandatoA = ora; cx.invia({ t: 'mestiere', fai: 'tira', verso }); } else if (verso === null && mandato !== null) { mandato = null; cx.invia({ t: 'mestiere', fai: 'tira', verso: null }); }
      }
      classe(scritta, 'allarme', pesca.fase === 'abbocca');
    } else if (scavo && MESTIERI.miniera) {
      fondo('#8a7a68', '#4d4238', '#1c1713'); x.strokeStyle = '#120d0a'; x.lineWidth = 5; for (let k = 0; k < scavo.n; k++) { const a = k * 2.4; x.beginPath(); x.moveTo(...polo(a, R * 0.1)); x.lineTo(...polo(a + 0.2, R * 0.45)); x.lineTo(...polo(a - 0.05, R * 0.85)); x.stroke(); }
      if (colpito !== scavo.n) { const px = C + scavo.x * 0.8 * C, py = C + scavo.y * 0.8 * C, r = MESTIERI.miniera.larghezzaBagliore * 0.8 * C * (1 + Math.sin(ora * 9) * 0.05), g = x.createRadialGradient(px, py, 2, px, py, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffc14a'); g.addColorStop(1, 'rgba(255,140,30,.15)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.lineWidth = 4; x.strokeStyle = '#ffe9a8'; x.stroke(); }
      tempo((scavo.a - ora) / (scavo.a - scavo.da), '#ffb347'); classe(scritta, 'allarme', false); scrivi(scritta, `${t('mestiere.colpo_n', { n: scavo.n + 1, su: scavo.su })} · ${t('mestiere.precisi', { n: scavo.precisi })}`);
    } else if (pronto) { fondo('#5d7a3c', '#33481f', '#141d0c'); tempo((ora - daPronto) / Math.max(0.1, pronto - daPronto), '#9fe08a'); x.save(); x.translate(C, C); x.strokeStyle = '#cfe8a0'; x.fillStyle = '#7fae4a'; x.lineWidth = 5; for (const g of [-0.5, 0, 0.5]) { x.save(); x.rotate(g); x.beginPath(); x.moveTo(0, 70); x.quadraticCurveTo(-46, 0, 0, -84); x.quadraticCurveTo(46, 0, 0, 70); x.fill(); x.stroke(); x.restore(); } x.restore(); classe(scritta, 'allarme', false); scrivi(scritta, t('mestiere.raccogli')); }
  }
  return {
    evento(e: Evento) {
      if (e.t === 'benvenuto') return via(); if (e.t !== 'mestiere' || e.chi !== cx.arch.io) return;
      if (e.apri) return cx.apri('mestieri', e.apri); if (e.pesca) { if (e.pesca.fase === 'lotta') { lenza = e.pesca.lenza ?? 0; verso = mandato = null; } else if (e.pesca.fase === 'abbocca' && cx.tocco && cx.imp.vibra) navigator.vibrate?.(60); via(); pesca = e.pesca; } else if (e.scavo) { via(); scavo = e.scavo; } else if (e.pronto) { via(); pronto = e.pronto; daPronto = cx.arch.ora; }
      if (e.pesca || e.scavo || e.pronto) { classe(n, 'si', true); classe(carta, 'si', false); disegna(cx.arch.ora, 0); return; }
      if (!e.fine) return; via(); colpito = -1; const { motivo, preso } = e.fine; if (motivo) cx.avviso(t(haMotivo(motivo)), 'cattivo');
      if (preso) { carta.replaceChildren(el('div', 'ico', copia(iconaDi(preso.cosa))), el('b', '', preso.quanti > 1 ? t('mestiere.preso', { nome: nomeDi(preso.cosa), n: preso.quanti }) : nomeDi(preso.cosa)), el('span', '', preso.cm ? t('mestiere.misura', { cm: preso.cm }) : ''), el('em', '', preso.record ? t('mestiere.record') : preso.doppio ? t('mestiere.doppio') : '')); classe(carta, 'si', true); cartaFino = cx.arch.ora + RESTA; }
    },
    ogni() { const ora = cx.arch.ora, dt = Math.min(0.1, Math.max(0, ora - ultima)); ultima = ora; if (pesca || scavo || pronto) disegna(ora, dt); if (cartaFino && ora > cartaFino) { cartaFino = 0; classe(carta, 'si', false); } },
  };
}
const haMotivo = (m: string) => (m.includes('.') ? m : 'motivo.' + m);
