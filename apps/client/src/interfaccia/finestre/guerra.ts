// Le Tre Torri (docs/11.4), tra due squadre: l'invito e l'iscrizione nella valle; nel campo il riquadro con punti, tempo, torri e che cosa fare adesso; alla fine la classifica.
// Decide tutto la simulazione: qui si mostra quello che manda e si chiede. Le squadre si riconoscono sempre da colore e forma insieme (../../guerra/squadra.ts).
import type { ClassificaGuerra, Comando, Evento, FattoGuerra, InvitoGuerra, Squadra, StatoGuerra } from '@vaelora/protocol';
import { MAPPA_TORRI, torri as L } from '@vaelora/mappe';
import { DATI, EVENTO_GUERRA, GUERRA } from '@vaelora/shared';
import { COLORE_SQUADRA, miaSquadra, segnoSquadra } from '../../guerra/squadra.ts';
import { carta } from '../carta.ts';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, el, num, scrivi, t, variabile } from '../dom.ts';
import { tela } from '../pennello.ts';
import { segno } from '../segni.ts';
import { inCripta, minuti } from './cripta.ts';
import type { Costruttore, Finestre } from './telaio.ts';

const R = GUERRA.regole, P = GUERRA.proposte, DUE = [0, 1] as const, /** ogni quanti millisecondi la finestra dell'iscrizione si aggiorna */ RIGUARDA = 2000, /** secondi in cui resta una scritta grande */ GRANDE = 3.2, /** da quanto lontano dal proprio braciere si consiglia la fiaccola */ VICINO_CASA = 24;
const FOGLIO = `
.riq-guerra{position:absolute;right:calc(16u + var(--sr));top:276u;width:304k;display:grid;gap:6k;padding:8k 11k 9k;border:1.5k solid #7d6030;outline:1.5k solid #000;border-radius:3k;background:#14110ee6;box-shadow:0 3k 10k #000a;pointer-events:none;font-variant-numeric:lining-nums tabular-nums}
.riq-guerra .punti{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6k}.riq-guerra .sq{display:flex;align-items:center;gap:6k;min-width:0;border-bottom:2.5k solid #0000;padding-bottom:2k}.riq-guerra .sq.b{flex-direction:row-reverse}.riq-guerra .sq.mia{border-color:currentColor}.riq-guerra .sq b{font:600 25k/1 Cinzel,serif}.riq-guerra .sq small{font-size:14.5k;font-weight:700;white-space:nowrap}
.sq-0{color:#8fd2ff}.sq-1{color:#ffb56e}.riq-guerra .segno-sq,.gu .segno-sq{width:17k;height:17k;flex:none}.riq-guerra .ora-g{font-weight:700;font-size:19k;color:#f1e7d3}.riq-guerra .ora-g.poco{color:#ff8a6a}
.riq-guerra .torri{display:grid;grid-template-columns:repeat(3,1fr);gap:7k}.riq-guerra .to{display:grid;gap:3k;padding:4k 6k 5k;border:1.5k solid #57482f;outline:1k solid #000;background:#0e0a08;min-width:0}.riq-guerra .to .n{display:flex;align-items:center;gap:4k;font-size:14.5k;font-weight:700;white-space:nowrap;color:#f1e7d3}.riq-guerra .to .n .segno-sq{width:14k;height:14k}.riq-guerra .to .n small{margin-left:auto;font-size:13.5k;color:#e4cf9c}
.riq-guerra .to.qui{border-color:#ffd98a}.riq-guerra .to.lotta{animation:lotta-torre 1s infinite}@keyframes lotta-torre{50%{border-color:#ff6a50}}
/* la barra parte dal mezzo: verso sinistra i Falchi, verso destra gli Orsi */.riq-guerra .va{position:relative;height:8k;border:1k solid #6b5a40;outline:1k solid #000;background:#201a14}.riq-guerra .va::before{content:'';position:absolute;left:50%;top:-2k;bottom:-2k;width:1.5k;margin-left:-.75k;background:#e4cf9c;z-index:1}.riq-guerra .va i{position:absolute;top:0;bottom:0;width:50%;transform:scaleX(var(--v,0))}.riq-guerra .va i.a{right:50%;transform-origin:100% 0;background:linear-gradient(#9ddaff,#2f86c8)}.riq-guerra .va i.b{left:50%;transform-origin:0 0;background:repeating-linear-gradient(115deg,#ffb56e 0 4k,#d8761c 4k 8k)}
.riq-guerra .cosa{font-size:16.5k;line-height:1.2;color:#fff1cc;font-weight:700}.riq-guerra .nota{font-size:14.5k;color:#e4cf9c}.riq-guerra .nota[hidden]{display:none}.riq-guerra .bt{pointer-events:auto;justify-self:end}
.pc .riq-guerra{--piu:1.2}.pc .riq-guerra .sq{flex-wrap:wrap;row-gap:1k}.pc .riq-guerra .sq small{flex:0 0 100%;line-height:1.1}.pc .riq-guerra .sq.b small{text-align:right}.in-guerra .seguite,.in-guerra .io .modo,.in-guerra .zona-sicura,.in-guerra .primi-passi{display:none!important}.pc.in-guerra .catena{top:auto;bottom:220u}
.pillola-guerra{position:absolute;right:calc(16u + var(--sr));top:306u;display:none;align-items:center;gap:7u;padding:3u 11u;border:1.5u solid #a97a2c;outline:1.5u solid #000;border-radius:3u;background:#2a1d0eee;color:#ffe2a0;font:700 15.5u 'Alegreya Sans',sans-serif;cursor:pointer;pointer-events:auto;white-space:nowrap;font-variant-numeric:lining-nums tabular-nums}.pillola-guerra.si{display:flex}.pillola-guerra.dentro{border-color:#7cc85a;color:#d3f2b8}.pillola-guerra .segno-sq{width:15u;height:15u}
.pc:has(.pillola-guerra.si) .catena{top:340u}
.chiama-guerra{z-index:18;pointer-events:auto}.chiama-guerra b{color:#ffd98a}
.grida-guerra{pointer-events:none;z-index:15}.grida-guerra .segno-sq{width:44u;height:44u;display:block;margin:0 auto 2u}.grida-guerra.sq-0 h2{color:#a8dcff;text-shadow:0 2u 0 #0a2a4a,0 0 24u #3a9ae0b0,0 3u 8u #000}.grida-guerra.sq-1 h2{color:#ffc48a;text-shadow:0 2u 0 #4a2004,0 0 24u #ff8a2ab0,0 3u 8u #000}
.gu{display:grid;gap:9u}.gu .fatti{display:flex;flex-wrap:wrap;gap:4u 8u;justify-content:center}.gu .fatti span{padding:2u 10u;border:1u solid #57482f;background:#0e0a08;font-weight:700;font-size:15u;color:#e4cf9c}
.gu .contro{display:flex;justify-content:center;align-items:center;gap:16u;font:600 20u Cinzel,serif}.gu .contro span{display:flex;align-items:center;gap:7u}.gu .contro .segno-sq{width:26u;height:26u}.gu .contro em{font:700 15u 'Alegreya Sans',sans-serif;color:#d9ccb0}
.gu ol{margin:0;padding:0;list-style:none;display:grid;gap:6u;counter-reset:r}.gu ol li{counter-increment:r;position:relative;padding:6u 10u 6u 40u;border:1.5u solid #57482f;background:#120d0a;font-size:16u;line-height:1.25}.gu ol li::before{content:counter(r);position:absolute;left:12u;top:50%;transform:translateY(-50%);font:600 20u Cinzel,serif;color:#ffd98a}
.gu .stato{text-align:center;font-weight:700;font-size:17u;color:#ffe2a0;font-variant-numeric:lining-nums tabular-nums}.gu .stato.si{color:#a8e08a}.gu .manca{color:#ff9a7a;font-weight:700;text-align:center;font-size:15.5u}.gu .spiega{margin:0!important;text-align:center}
.gu .finale{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:14u;font:600 24u Cinzel,serif}.gu .finale>span{display:flex;align-items:center;gap:8u;justify-content:flex-end}.gu .finale>span:last-child{flex-direction:row-reverse}.gu .finale b{font-size:34u}.gu .finale .segno-sq{width:26u;height:26u}.gu .finale em{font:700 15u 'Alegreya Sans',sans-serif;color:#d9ccb0}
.gu .esito{text-align:center;font:600 24u Cinzel,serif;color:#f2d79a}.gu table{width:100%;border-collapse:collapse;font-size:15.5u;font-variant-numeric:lining-nums tabular-nums}.gu th{font-size:14.5u;color:#e4cf9c;font-weight:700;text-align:right;padding:2u 6u}.gu td{padding:3u 6u;text-align:right;border-top:1u solid #3c3122}.gu :is(th,td):nth-child(2){text-align:left;width:99%}.gu td:nth-child(2) span{display:flex;align-items:center;gap:6u;font-weight:700}.gu td .segno-sq{width:14u;height:14u}.gu tr.mia-riga td{background:#4a34147a;color:#fff3d0}.gu td:last-child{font-weight:700;color:#ffe2a0}
.tocco .gu{max-width:560u;margin:0 auto}.tocco .gu>.bt{position:sticky;bottom:0;z-index:2}
/* classifica: la mia riga resta sempre in vista, sopra al pulsante o in cima; il pulsante non sfuma con l'elenco, e la freccia sta sopra alla mia riga */.tocco .gu tr.mia-riga td{position:sticky;top:0;bottom:max(46px,46u);z-index:1;background:#3a2a12;box-shadow:0 -1.5u 0 #8a6a34,0 1.5u 0 #8a6a34}/* dal bordo trasparente del pulsante non spunta la riga dopo */.tocco .f-guerra_fine .gu>.bt{background-color:#120e0b!important}.f-guerra_fine.altro-sotto>.corpo{-webkit-mask-image:none;mask-image:none}.tocco .f-guerra_fine.altro-sotto::before{bottom:calc(max(46px,46u) + 46u + var(--sb,0px))}
/* telefono dritto: la chat è un'icona finché non si tocca; con parole nuove si accende */.verticale.in-guerra .chat:not(.aperta){width:max(44px,44u);height:max(44px,44u);border-radius:50%;background:#0d0a08b0;border-color:#7d6030}.verticale.in-guerra .chat:not(.aperta)::before{inset:0}.verticale.in-guerra .chat:not(.aperta) .righe{opacity:0;pointer-events:none}.verticale.in-guerra .chat.chat:not(.aperta)::after{content:'';position:absolute;inset:21%;opacity:1;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath fill='%23f0dca0' stroke='%230c0a08' stroke-width='5' fill-rule='evenodd' d='M12 14H88Q94 14 94 20V64Q94 70 88 70H52L30 92V70H12Q6 70 6 64V20Q6 14 12 14ZM24 31V39H76V31ZM24 48V56H60V48Z'/%3E%3C/svg%3E") center/contain no-repeat}.verticale.in-guerra .chat:not(.quieta):not(.aperta){border-color:#ffd977;box-shadow:0 0 9u #ffcf60a0}.tocco:not(.verticale) .gu ol li{padding-top:4u;padding-bottom:4u;font-size:15u}
.tocco .riq-guerra{right:auto;left:calc(6u + var(--sl));top:calc(76u + var(--st));width:236u;padding:4u 7u 5u;gap:3u}.tocco .riq-guerra .sq{gap:4u}.tocco .riq-guerra .sq b{font-size:19u}.tocco .riq-guerra .sq small{display:none}.tocco .riq-guerra .ora-g{font-size:16u}.tocco .riq-guerra .torri{gap:4u}.tocco .riq-guerra .to{padding:2u 4u 3u;gap:2u}.tocco .riq-guerra .to .n{font-size:14u;gap:3u}.tocco .riq-guerra .to .n small{display:none}.tocco .riq-guerra .to .n .segno-sq{width:12u;height:12u}.tocco .riq-guerra .va{height:6u}.tocco .riq-guerra .cosa{font-size:14.5u}.tocco .riq-guerra .nota{font-size:14u}
/* gli avvisi stanno tra il riquadro col suo pulsante e la mappa: non coprono "Esci" */.tocco.in-guerra:not(.verticale) .avvisi{left:calc(300u + var(--sl));right:calc(120u + var(--sr))}.mancino.tocco.in-guerra:not(.verticale) .avvisi{left:calc(120u + var(--sl));right:calc(300u + var(--sr))}
.tocco .riq-guerra .bt{position:absolute;left:calc(100% + 5u);top:0;min-height:44px;min-width:44px}.verticale .riq-guerra{top:calc(164u + var(--st));width:236u}.verticale .riq-guerra .bt{left:0;top:calc(100% + 6u)}.verticale .gu .finale{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8u;font-size:17u}.verticale .gu .finale>span{gap:5u}.verticale .gu .finale b{font-size:26u}.verticale .gu .finale .segno-sq{width:20u;height:20u}.verticale .gu :is(th,td){padding-left:4u;padding-right:4u}.mancino.tocco:not(.verticale) .riq-guerra{left:auto;right:calc(6u + var(--sr));top:calc(130u + var(--st))}.mancino.tocco:not(.verticale) .riq-guerra .bt{left:auto;right:calc(100% + 5u)}
.tocco.in-guerra .gruppo{display:none}.verticale.in-guerra .catena{top:calc(220u + var(--riq,108u) + var(--st))}/* dritto: gli avvisi stanno sotto al riquadro, a destra di "Esci" (--riq è l'altezza vera del riquadro): sopra c'è la vita di chi si sta colpendo */.verticale.in-guerra:not(.con-finestra) .avvisi{top:calc(170u + var(--riq,108u) + var(--st));height:auto;left:calc(14u + max(58px,58u) + var(--sl));right:calc(106u + var(--sr));width:auto;align-content:start;justify-items:start}.tocco .pillola-guerra{top:calc(3u + var(--st));right:auto;left:calc(262u + var(--sl));font-size:14.5u;padding:0 9u;min-height:44px}.tocco .hud:has(.bersaglio.si) .pillola-guerra,.vi:has(.chiama-guerra.si) .pillola-guerra{display:none}.tocco.stretta-su:not(.verticale) .pillola-guerra{left:calc(200u + var(--sl));top:calc(54u + var(--st))}.verticale .pillola-guerra{left:calc(6u + var(--sl));top:calc(330u + var(--st))}.tocco .grida-guerra .segno-sq{width:30u;height:30u}
.con-finestra :is(.riq-guerra,.pillola-guerra,.chiama-guerra,.grida-guerra),.con-finestra :is(.riq-guerra,.pillola-guerra,.chiama-guerra) *{visibility:hidden!important}`;

let invito: InvitoGuerra | null = null, stato: StatoGuerra | null = null, finale: ClassificaGuerra | null = null, cadutoA = 0;
/** il nome che le dà la simulazione; per le altre lingue passa da `tr` */ export const PIETRA_GUERRA = 'Pietra Corrotta';
export const inGuerra = (cx: Contesto) => cx.arch.mappa === MAPPA_TORRI;
/** Cripta o campo di guerra: fuori dalla valle non c'è canale, né avvisi di zona sicura */ export const fuoriValle = (cx: Contesto) => inCripta(cx) || inGuerra(cx);
const nome = (s: Squadra) => t('guerra.squadra.' + s), torre = (i: number) => t('guerra.torre.' + L.TORRI[i]!.id), LATO = 64;
const figura = (s: Squadra | null) => { const [q, x] = tela(LATO, LATO); q.className = 'segno-sq'; segnoSquadra(x, s, LATO / 2, LATO / 2, LATO * 0.36); return q; };
/** secondi che mancano a chi è a terra: si torna su con l'ondata della squadra, ma non prima di qualche secondo dalla caduta */
export function rientroTra(cx: Contesto): number { const s = miaSquadra(); if (!stato || s === null) return 0; let q = stato.rientro[s]; if (q < cadutoA + P.aiutoATerra.minimo) q += R.rientroSecondi + (stato.punti[s] > stato.punti[s ? 0 : 1] ? P.rientroInVantaggio : 0); return Math.max(1, Math.ceil(q - cx.arch.ora)); }

// ------------------------------------------------------------------ sulle carte
/** sulla minimappa: chi si vede con la forma della sua squadra; torri e Pietra restano sul bordo anche da lontano */
export function segnaGuerra(cx: Contesto, x: CanvasRenderingContext2D, px: number, pz: number, k: number, n: number, g: number) {
  if (!inGuerra(cx)) return; const m = n * 0.44, in_ = (q: { x: number; z: number }, bordo: boolean): [number, number] | null => { const a = (q.x - px) * k, b = (q.z - pz) * k, d = Math.hypot(a, b); return d <= m ? [n / 2 + a, n / 2 + b] : bordo ? [n / 2 + (a * m) / d, n / 2 + (b * m) / d] : null; };
  L.TORRI.forEach((q, i) => { const p = in_(q, true)!; x.fillStyle = '#0c0a08c0'; x.beginPath(); x.arc(p[0], p[1], 15 * g, 0, 7); x.fill(); x.strokeStyle = '#f0dca0'; x.lineWidth = 2; x.stroke(); segnoSquadra(x, stato?.torri[i]?.di ?? null, p[0], p[1], 8.5 * g); });
  for (const [id, q] of cx.arch.enti) if (id !== cx.arch.io && q.e.squadra !== undefined && q.azione !== 'morto') { const p = in_(q, false); if (p) segnoSquadra(x, q.e.squadra, p[0], p[1], 5 * g); }
  if (stato?.pietra) { const p = in_(stato.pietra, true)!; segno(x, 'pietra', p[0], p[1], 14 * g); }
}
/** nella mappa grande */ export const torriSullaCarta = (cx: Contesto) => (inGuerra(cx) ? [...L.BASI.map((b, i) => ({ tipo: 'borgo' as const, x: b.x, z: b.z, r: 25, nome: t('guerra.campo.' + i), colore: COLORE_SQUADRA[i as Squadra] })), ...L.TORRI.map((q, i) => { const di = stato?.torri[i]?.di ?? null; return { tipo: 'torre' as const, x: q.x, z: q.z, r: 24, nome: torre(i).replace(/^./, (c) => c.toUpperCase()) + (di === null ? '' : ' · ' + nome(di)), colore: di === null ? '#f1e7d3' : COLORE_SQUADRA[di], cosa: di === null ? 'libera' : String(di) }; })] : []);

// ------------------------------------------------------------------ l'iscrizione, nella valle
export const guerra: Costruttore = (cx) => {
  const guarda = () => cx.invia({ t: 'guerra', op: 'guarda', azione: 'guarda' }), manda = (azione: 'partecipa' | 'ritira' | 'entra') => () => cx.operazione((op) => ({ t: 'guerra', op, azione }) as Comando, () => guarda()); let quando = performance.now(), vista = ''; guarda();
  const detto = el('p', 'stato'), manca = el('p', 'manca'), posto = el('div'), nodo = el('div', 'gu',
    el('div', 'fatti', ...[t('guerra.dal_livello', { n: DATI.regole.pvp.livelloMinimo }), t('guerra.ogni_giorno', { ora: EVENTO_GUERRA.ore.join(', ') }), t('guerra.durata', { n: EVENTO_GUERRA.durata }), t('guerra.quanti', { n: R.massimoPerSquadra })].map((x) => el('span', '', x))),
    el('div', 'contro', el('span', 'sq-0', figura(0), nome(0)), el('em', '', t('guerra.contro')), el('span', 'sq-1', nome(1), figura(1))),
    el('ol', '', el('li', '', t('guerra.regola1', { punti: R.puntiTorre, sec: R.ogniSecondi })), el('li', '', t('guerra.regola2', { pietra: R.puntiPietra, fiaccola: R.puntiFiaccola })), el('li', '', t('guerra.regola3'))), el('p', 'spiega', t('guerra.squadre_pari')), detto, manca, posto);
  function disegna() {
    const i = invito, ora = cx.arch.ora, fase = i?.fase ?? 'niente'; scrivi(detto, !i || (fase === 'niente' && i.prossima === undefined) ? t('guerra.non_ora') : fase === 'niente' ? t('guerra.apre_tra', { tempo: fraTempo(i.prossima!) }) : fase === 'aperta' ? (i.iscritto ? t('guerra.iscritto', { tempo: minuti(i.chiude! - ora) }) : t('guerra.aperta', { tempo: minuti(i.chiude! - ora) })) + ' ' + t('guerra.iscritti', { n: i.iscritti, minimo: i.minimo }) : t(i.entra ? 'guerra.in_corso_entra' : i.inizio! > ora ? 'guerra.chiusa_b' : 'guerra.in_corso'));
    classe(detto, 'si', !!i?.iscritto); const k = `${fase}|${i?.iscritto}|${i?.entra}|${i?.puo}|${i?.motivo}`; if (k === vista) return; vista = k; const m = i?.motivo && !(fase === 'aperta' && i.puo) && i.motivo !== 'guerra.chiusa' ? i.motivo : ''; scrivi(manca, m === 'livello' ? t('guerra.basso', { n: DATI.regole.pvp.livelloMinimo }) : m ? t('motivo.' + m) : ''); manca.hidden = !m;
    const b = fase === 'aperta' ? (i!.iscritto ? bottone(t('guerra.ritira'), manda('ritira'), 'grande') : bottone(t('guerra.partecipa'), manda('partecipa'), 'forte grande')) : i?.entra ? bottone(t('guerra.entra'), manda('entra'), 'forte grande') : null; if (b) b.disabled = !i!.puo; posto.replaceChildren(...(b ? [b] : [])); posto.style.textAlign = 'center';
  }
  disegna(); return { larga: 560, nodo, ogni() { if (performance.now() - quando > RIGUARDA) { quando = performance.now(); guarda(); } disegna(); } };
};
const fraTempo = (s: number) => { const m = Math.ceil(s / 60); return m >= 60 ? t('mappa.ore', { h: Math.floor(m / 60), m: m % 60 }) : t('mappa.minuti', { n: m }); };

// ------------------------------------------------------------------ la classifica
export const guerra_fine: Costruttore = (cx, f) => {
  const c = finale; if (!c) return { larga: 400, nodo: el('div') }; const s = miaSquadra(), tra = el('p', 'spiega'), riga = (r: ClassificaGuerra['righe'][number], posto: number | string) => el('tr', r.nome === c.mia?.nome ? 'mia-riga' : '', el('td', '', String(posto)), el('td', '', el('span', '', figura(r.squadra), r.nome)), el('td', '', num(r.battuti)), el('td', '', num(r.torri)), el('td', '', num(r.punti)));
  const dentro = c.righe.some((r) => r.nome === c.mia?.nome), corpo = el('tbody', '', ...c.righe.map((r, i) => riga(r, c.su === c.righe.length ? i + 1 : r.nome === c.mia?.nome ? c.posto ?? '' : ''))); if (!dentro && c.mia) corpo.append(riga(c.mia, c.posto ?? ''));
  const lato = (q: Squadra) => el('span', 'sq-' + q, figura(q), nome(q), el('b', '', num(c.punti[q])));
  return { larga: 560, nodo: el('div', 'gu', el('p', 'esito', c.vince === null ? t('guerra.pari') : t(c.vince === s ? 'guerra.vinta' : 'guerra.persa')), el('div', 'finale', lato(0), el('em', '', t('guerra.punti')), lato(1)),
    el('table', '', el('thead', '', el('tr', '', ...['', t('guerra.chi'), t('guerra.battuti'), t('guerra.torri'), t('guerra.contributo')].map((q) => el('th', '', q)))), corpo), GUERRA.premi.approvato ? null : el('p', 'spiega', t('guerra.premi_niente')), tra, bottone(t('guerra.torna'), () => { f.chiudi('guerra_fine'); esci(cx); }, 'forte grande')),
    ogni() { scrivi(tra, stato ? t('guerra.torna_tra', { n: Math.max(0, Math.ceil(stato.chiude - cx.arch.ora)) }) : ''); } };
};
const esci = (cx: Contesto) => cx.operazione((op) => ({ t: 'guerra', op, azione: 'esci' }) as Comando);

// ------------------------------------------------------------------ nel campo
export function creaGuerra(cx: Contesto, f: Finestre) {
  if (!document.getElementById('stile-guerra')) { const s = document.createElement('style'); s.id = 'stile-guerra'; s.textContent = /* k = come u, ma nel riquadro del computer è un quinto più grande */ FOGLIO.replace(/(-?\d*\.?\d+)k\b/g, 'calc($1*var(--u)*var(--piu,1))').replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); }
  const lati = DUE.map((s) => { const n = el('b', '', '0'), quanti = el('small'); return { n, quanti, nodo: el('div', `sq sq-${s}` + (s ? ' b' : ''), figura(s), n, quanti) }; }), tempo = el('span', 'ora-g'), cosa = el('p', 'cosa'), nota = el('p', 'nota'), esce = bottone(t('guerra.esci'), () => f.chiedi(t('guerra.esci_sicuro'), t('guerra.esci'), () => esci(cx)), 'piccolo');
  const tre = L.TORRI.map((q, i) => { const di = el('i'), a = el('i', 'a'), b = el('i', 'b'), n = el('small'); return { di, a, b, n, era: undefined as Squadra | null | undefined, nodo: el('div', 'to', el('div', 'n', di, el('span', '', t('guerra.torre_breve.' + q.id)), n), el('div', 'va', a, b)), i }; });
  const riq = el('section', 'riq-guerra', el('div', 'punti', lati[0]!.nodo, tempo, lati[1]!.nodo), el('div', 'torri', ...tre.map((q) => q.nodo)), cosa, nota, esce), pillola = el('button', 'pillola-guerra'), pt = el('span'), chiama = el('div', 'invito targa chiama-guerra'), grida = el('div', 'annuncio grida-guerra'); pillola.append(figura(0), pt, figura(1)); pillola.addEventListener('click', () => cx.apri('guerra')); cx.radice.append(chiama); let messo = false, prossimo = 0, chiamato = -1, gridaFino = 0, salutato = false, finito = false;
  const hud = () => cx.radice.querySelector('.hud')!; hud().append(pillola, grida);
  const misura = new ResizeObserver(() => { if (riq.offsetHeight) variabile(cx.radice, '--riq', riq.offsetHeight + 'px'); });
  function monta(si: boolean) { if (si === messo) return; messo = si; classe(cx.radice, 'in-guerra', si); if (si) { hud().append(riq); misura.observe(riq); } else { misura.disconnect(); riq.remove(); } }
  function grande(s: Squadra | null, sopra: string, sotto: string) { grida.className = 'annuncio grida-guerra si' + (s === null ? '' : ' sq-' + s); grida.replaceChildren(...(s === null ? [] : [figura(s)]), el('h2', '', sopra), el('p', '', sotto)); gridaFino = cx.arch.ora + GRANDE; }
  function via() { classe(chiama, 'si', false); }
  function chiamata() {
    const i = invito; if (!i || i.fase !== 'aperta' || i.iscritto || !i.puo) return via(); if (chiamato === i.inizio || messo) return; chiamato = i.inizio!;
    chiama.replaceChildren(el('p', '', el('b', '', t('guerra.nome')), el('br'), t('guerra.chiama')), bottone(t('guerra.guarda'), () => { via(); cx.apri('guerra'); }, 'forte'), bottone(t('guerra.non_adesso'), via)); classe(chiama, 'si', true);
  }
  /** che cosa conviene fare adesso, dalla cosa più urgente */
  function consiglio(s: StatoGuerra, io: { x: number; z: number }, mia: Squadra): string {
    if (s.fase === 'attesa') return t('guerra.fai.attesa'); if (s.fase === 'fine') return t('guerra.fai.fine'); const loro = mia ? 0 : 1, lontano = (q: { x: number; z: number }) => Math.hypot(q.x - io.x, q.z - io.z), vicine = L.TORRI.map((q, i) => ({ i, d: lontano(q) })).sort((a, b) => a.d - b.d), verso = mia ? -1 : 1, metri = (d: number) => num(Math.max(5, Math.round(d / 5) * 5));
    if (s.fiaccole[mia]?.chi === cx.arch.io) return t('guerra.fai.porta', { torre: torre(vicine[0]!.i), m: metri(vicine[0]!.d) });
    const qui = vicine[0]!.d <= P.raggioTorre ? vicine[0]!.i : -1; if (qui >= 0) { const T = s.torri[qui]!; if (T.n[mia] < T.n[loro]) return t('guerra.fai.pochi'); if (T.di !== mia || T.v * verso < 0.99) return T.n[mia] === T.n[loro] ? t('guerra.fai.pari') : t('guerra.fai.resta'); if (s.razziatori === qui) return t('guerra.fai.razziatori_qui'); if (T.n[loro]) return t('guerra.fai.difendi_qui'); }
    if (s.pietra && lontano(s.pietra) < 70) return t('guerra.fai.pietra', { torre: torre(s.pietra.torre), n: R.puntiPietra, m: metri(lontano(s.pietra)) });
    if (s.razziatori !== undefined && s.torri[s.razziatori]?.di === mia && qui !== s.razziatori) return t('guerra.fai.razziatori', { torre: torre(s.razziatori) });
    const B = L.BASI[mia]; if (s.fiaccole[mia]?.accesa && lontano(B.fiaccola) < VICINO_CASA) return t('guerra.fai.fiaccola', { n: R.puntiFiaccola });
    const altra = vicine.find((q) => s.torri[q.i]!.di !== mia); if (altra) return t('guerra.fai.vai', { torre: torre(altra.i), m: metri(altra.d) }); return t('guerra.fai.difendi');
  }
  function disegna() {
    const s = stato, ora = cx.arch.ora, mia = miaSquadra(), io = cx.arch.enti.get(cx.arch.io); if (!s) return; const resta = s.fase === 'attesa' ? s.inizio - ora : s.fase === 'battaglia' ? s.fine - ora : s.chiude - ora;
    for (const k of DUE) { scrivi(lati[k]!.n, num(s.punti[k])); scrivi(lati[k]!.quanti, t('guerra.in_campo', { n: s.presenti[k] })); classe(lati[k]!.nodo, 'mia', k === mia); lati[k]!.nodo.title = nome(k); } scrivi(tempo, minuti(resta)); classe(tempo, 'poco', s.fase === 'battaglia' && resta < 60);
    tre.forEach((q, i) => { const T = s.torri[i]!; if (q.era !== T.di) { q.era = T.di; q.di.replaceChildren(figura(T.di)); } variabile(q.a, '--v', Math.max(0, T.v).toFixed(2)); variabile(q.b, '--v', Math.max(0, -T.v).toFixed(2)); scrivi(q.n, T.n[0] || T.n[1] ? `${T.n[0]}-${T.n[1]}` : ''); classe(q.nodo, 'lotta', T.n[0] > 0 && T.n[1] > 0); classe(q.nodo, 'qui', !!io && Math.hypot(L.TORRI[i]!.x - io.x, L.TORRI[i]!.z - io.z) <= P.raggioTorre); });
    if (mia !== null && io) scrivi(cosa, consiglio(s, io, mia)); const a = s.aiuto, dice = a ? t(a.squadra === mia ? 'guerra.aiuto_noi' : 'guerra.aiuto_loro', { p: Math.round(a.quanto * 100) }) : ''; scrivi(nota, dice); nota.hidden = !dice;
  }
  function fatto(q: FattoGuerra) {
    const mia = miaSquadra(); if (finito) return; /* a battaglia finita non si annuncia più niente */ switch (q.cosa) {
      case 'comincia': return grande(null, t('guerra.via'), t('guerra.via_sotto')); case 'finita': finito = true; cx.scorda('di-guerra'); gridaFino = 0; classe(grida, 'si', false); return;
      case 'arriva_pietra': return cx.avviso(t('guerra.fatto.arriva_pietra', { torre: torre(q.torre), n: R.puntiPietra }), 'normale di-guerra'); case 'razziatori': return cx.avviso(t('guerra.fatto.razziatori', { torre: torre(q.torre) }), stato?.torri[q.torre]?.di === mia ? 'cattivo di-guerra' : 'normale di-guerra');
      default: { const bene = (q.squadra === mia) !== (q.cosa === 'persa'), v = { squadra: nome(q.squadra), torre: torre(q.torre), nome: 'nome' in q ? q.nome ?? '' : '', n: q.cosa === 'pietra' ? R.puntiPietra : R.puntiFiaccola }; cx.avviso(t('guerra.fatto.' + q.cosa, v), bene ? 'buono di-guerra' : 'cattivo di-guerra'); }
    }
  }
  return {
    evento(e: Evento) {
      if (e.t === 'caduto' && e.chi === cx.arch.io) cadutoA = cx.arch.ora;
      if (e.t === 'benvenuto') { stato = null; finale = null; invito = null; salutato = finito = false; for (const k of ['guerra', 'guerra_fine']) cx.chiudi(k); via(); classe(pillola, 'si', false); classe(grida, 'si', false); monta(e.mappa === MAPPA_TORRI); return; } if (e.t !== 'guerra') return;
      if (e.invito) { invito = e.invito; chiamata(); }
      if (e.stato) { const c = carta(MAPPA_TORRI), chiuso = e.stato.fase === 'attesa'; if (c.mappa && stato?.fase !== e.stato.fase) c.mappa = { ...c.mappa, ostacoli: L.ostacoliCampo(chiuso) }; /* il cammino automatico sa se le porte sono aperte */ stato = e.stato; if (messo) disegna(); }
      if (e.fatto) fatto(e.fatto); if (e.tua !== undefined && messo && !salutato) { if ((cx.arch.stato?.vita ?? 1) <= 0) cadutoA = cx.arch.ora; /* si rientra ancora a terra */  salutato = true; grande(e.tua, nome(e.tua), t('guerra.tua_squadra')); } if (e.classifica) { finale = e.classifica; cx.chiudi('guerra_fine'); cx.apri('guerra_fine'); }
    },
    ogni() {
      if (gridaFino && cx.arch.ora > gridaFino) { gridaFino = 0; classe(grida, 'si', false); } if (cx.arch.ora < prossimo && prossimo - cx.arch.ora < 1) return; prossimo = cx.arch.ora + 0.1; if (messo) return disegna();
      const i = invito, si = !!i && (i.fase === 'aperta' || !!i.entra) && (i.puo || i.iscritto); classe(pillola, 'si', si); classe(pillola, 'dentro', !!i?.iscritto); if (si) scrivi(pt, i!.fase === 'aperta' ? t(cx.tocco ? 'guerra.pillola_breve' : i!.iscritto ? 'guerra.pillola_si' : 'guerra.pillola', { tempo: minuti(i!.chiude! - cx.arch.ora) }) : t('guerra.pillola_entra')); if (i?.fase === 'aperta' && i.chiude! < cx.arch.ora) via();
    },
    /** nel campo: il braciere da cui si prende la fiaccola */
    punto(x: number, z: number): { testo: string; fai(): void } | null {
      const s = miaSquadra(); if (!messo || !stato || s === null || !stato.fiaccole[s]?.accesa) return null; const b = L.BASI[s].fiaccola; return Math.hypot(b.x - x, b.z - z) <= P.fiaccola.raggio ? { testo: t('guerra.prendi_fiaccola'), fai: () => cx.operazione((op) => ({ t: 'guerra', op, azione: 'fiaccola' }) as Comando) } : null;
    },
  };
}
