// La Cripta di Lumeria (docs/09): la finestra davanti alla porta, il riquadro con l'obiettivo e il tempo, la barra del capo, il forziere, l'uscita.
// Decide tutto la simulazione: qui si mostra quello che manda e si chiede.
import type { Comando, Evento, PortaCripta, PremioCripta, StatoCripta } from '@vaelora/protocol';
import { cripta as L, MAPPA_CRIPTA } from '@vaelora/mappe';
import { CRIPTA_DATI, NUMERI_CRIPTA, SIGILLO_CRIPTA } from '@vaelora/shared';
import { carta } from '../carta.ts';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, el, num, scrivi, t, variabile } from '../dom.ts';
import { iconaDi, nomeOggetto, schedaOggetto } from '../oggetti-ui.ts';
import { ritratto } from '../ritratti.ts';
import type { Costruttore, Finestre } from './telaio.ts';
import { misure } from '../misure.ts';

/** metri entro cui compare il pulsante: la porta è larga, il forziere e l'uscita no */ const DALLA_PORTA = 9, DAL_FORZIERE = 5;
/** ogni quanti millisecondi la finestra davanti alla porta si aggiorna */ const RIGUARDA = 1000;
const FOGLIO = `
.riq-cripta{position:absolute;right:calc(16u + var(--sr));top:300u;width:292u;display:grid;gap:5u;padding:8u 12u 9u;border:1.5u solid #7d6030;outline:1.5u solid #000;border-radius:3u;background:#14110ee0;box-shadow:0 3u 10u #000a;pointer-events:none}
.riq-cripta header{display:flex;justify-content:space-between;align-items:baseline;gap:10u}.riq-cripta header b{font:600 16u Cinzel,serif;color:#ffd98a}.riq-cripta .quanto-resta{font-weight:700;font-size:17u;font-variant-numeric:lining-nums tabular-nums;color:#f1e7d3;white-space:nowrap}.riq-cripta .quanto-resta.poco{color:#ff8a6a}
.riq-cripta p{font-size:16u;line-height:1.2}.riq-cripta .ossari{display:flex;gap:6u}.riq-cripta .ossari i{flex:1;height:7u;border:1u solid #6b5a40;outline:1u solid #000;background:#0c0806;--v:0;position:relative;overflow:hidden}.riq-cripta .ossari i::after{content:'';position:absolute;inset:0;transform-origin:0 0;transform:scaleX(var(--v));background:linear-gradient(#ffe08a,#b0701c)}.riq-cripta .ossari i.si::after{background:linear-gradient(#c8f59a,#4d9a34)}
.riq-cripta [hidden]{display:none}.riq-cripta small{font-size:14.5u;color:#e4cf9c;font-weight:700}.riq-cripta .bt{pointer-events:auto;justify-self:end}
.barra-capo .scudo{display:none;gap:3u;margin-top:5u}.barra-capo.con-scudo .scudo{display:flex}.barra-capo .scudo i{flex:1;height:9u;border:1u solid #4a6a80;outline:1u solid #000;background:#0a1016}.barra-capo .scudo i.si{background:linear-gradient(#d8f4ff,#58b6e8 50%,#2468a0);box-shadow:0 0 7u #58c0ff90}
.barra-capo .dice{text-align:center;font-size:15u;font-weight:700;line-height:1.15;color:#9fdcff;text-shadow:0 1u 3u #000}.barra-capo .dice:empty{display:none}.barra-capo.giu .dice{color:#ffdf8a}.barra-capo.furia .dice{color:#ff9a6a}/* fuori dalla sala il capo sta per guarire: si deve vedere anche con la coda dell'occhio */.barra-capo.vuota .dice{color:#fff;background:#a8261c;padding:2u 10u;justify-self:center;width:max-content;max-width:100%;margin:3u auto 0;border-radius:2u;animation:vuota-c .5s ease-in-out infinite alternate}@keyframes vuota-c{to{background:#d84a2c}}@media (prefers-reduced-motion:reduce){.barra-capo.vuota .dice{animation:none}}.barra-capo.furia .pieno{background:linear-gradient(#ffb060,#e8501c 40%,#8a1c08)}
.pc.con-capo .bersaglio:not(.barra-capo){top:calc(92u + var(--st))}.pc.con-capo .avvisi{top:calc(152u + var(--st))}.tocco.con-capo:not(.verticale):not(.con-finestra) .avvisi{top:calc(82u + var(--st))}.tocco.con-capo .bersaglio:not(.barra-capo){display:none}
.in-cripta .seguite{display:none}.pc.in-cripta .catena{top:424u}.verticale.in-cripta .catena{top:calc(372u + var(--st))}/* telefono dritto col capo: barra, una riga con sala e tempo, i compagni, e sotto si vede la sala. L'obiettivo lo dice già la barra; la catena torna dopo */
.verticale.con-capo:not(.con-finestra) .riq-cripta header b{font-size:12.5u;white-space:nowrap}.verticale.con-capo:not(.con-finestra) .riq-cripta header{gap:5u}
.verticale.con-capo:not(.con-finestra) .riq-cripta{top:calc(150u + var(--st));width:204u;padding:2u 8u}.verticale.con-capo:not(.con-finestra) .riq-cripta :is(p,.ossari,small:empty){display:none}.verticale.con-capo:not(.con-finestra) .riq-cripta .bt{left:auto;right:0;top:calc(100% + 5u)}.verticale.con-capo .gruppo{top:calc(182u + var(--st))}.verticale.con-capo .catena{display:none!important}
/* dritto, col capo davanti: l'avviso prende per un attimo il posto del nome della sala, così il centro resta libero per chi combatte */.verticale.con-capo:not(.con-finestra) .avvisi{top:calc(150u + var(--st));height:auto;width:204u;align-content:start}.verticale.con-capo:not(.con-finestra) .avviso{width:204u;box-sizing:border-box;font-size:13.5u;line-height:1;padding:1u 3u;border-width:2.5u;min-height:27u;display:grid;align-content:center}.verticale.con-capo:not(.con-finestra):has(.avviso) .riq-cripta{visibility:hidden}.verticale.con-capo:has(.avviso) .riq-cripta .bt{visibility:visible}.verticale.con-capo .chat:not(.aperta){top:calc(302u + var(--st));bottom:auto}
.tocco.in-cripta .chat:not(.aperta) .gia-detta{display:none}
.cripta-porta{display:grid;gap:9u}.cripta-porta .fatti{display:flex;flex-wrap:wrap;gap:4u 8u;justify-content:center}.cripta-porta .fatti span{padding:2u 10u;border:1u solid #57482f;background:#0e0a08;font-weight:700;font-size:15u;color:#e4cf9c}
.cripta-porta h4,.cripta-premio h4{font:600 17u Cinzel,serif;color:#f2d79a}.cripta-porta .membro .bt{margin:0}.cripta-porta .esito{font-weight:700;font-size:15u;color:#9fe08a;text-align:right}.cripta-porta .esito.no{color:#ff9a7a}
.cripta-porta .costo{display:flex;align-items:center;gap:10u;padding:7u 10u;border:1.5u solid #57482f;outline:1.5u solid #000;background:#120d0a}.cripta-porta .costo .ic{width:42u;height:42u;flex:none}.cripta-porta .costo div{display:grid}.cripta-porta .costo b{font-size:16.5u;color:#ffe2a0}.cripta-porta .costo.no b{color:#ff9a7a}.cripta-porta .costo small{font-size:14.5u;color:#d9ccb0}
.cripta-porta .spiega{margin:0!important}.cripta-porta .riq{padding:9u 12u;border:1.5u solid #8a6a34;background:#241a10;display:grid;gap:7u;text-align:center}
.cripta-premio{display:grid;gap:9u}.cripta-premio .tre{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9u;align-items:stretch}.cripta-premio .uno{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;text-align:left;padding:8u 9u;border:1.5u solid #57482f;outline:1.5u solid #000;background:#120d0a;cursor:pointer;color:inherit;font:inherit}.cripta-premio .uno.si{border-color:#ffd05a;box-shadow:0 0 14u #ffae4080;background:#2a1d0e}.cripta-premio .uno .scheda{pointer-events:none}
/* su computer anche qui niente sotto i 14 px a 1280x720 */.pc .cripta-porta .fatti span{font-size:19u;padding:3u 12u}.pc .cripta-porta h4{font-size:21u}.pc .cripta-porta .membro .chi span{font-size:21u}.pc .cripta-porta .membro small,.pc .cripta-porta .costo small{font-size:18.5u}.pc .cripta-porta .costo b{font-size:21u}.pc .cripta-porta :is(.esito,.spiega){font-size:19u}.pc .cripta-porta .riq{font-size:20u}.pc .cripta-porta .riq .bt:not(.grande){font-size:19u!important}.pc .cripta-porta .bt.grande{font-size:22u!important}
.tocco .cripta-porta,.tocco .cripta-premio{max-width:560u;margin:0 auto}.tocco:not(.verticale) .cripta-premio{max-width:none}.verticale .cripta-premio .tre{grid-template-columns:1fr}
/* il premio si vede bene: icona grande con la luce della sua rarità dietro */.cripta-premio .miniatura{width:112u;height:148u;padding:5u;border-color:color-mix(in srgb,var(--rar) 70%,#1a120a);background:radial-gradient(circle at 50% 52%,color-mix(in srgb,var(--rar) 78%,#fff0),color-mix(in srgb,var(--rar) 30%,#0c0907) 46%,#0c0907 82%);box-shadow:0 0 14u color-mix(in srgb,var(--rar) 45%,#0000)}.cripta-premio .miniatura .ic{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2u 4u #000)}
/* su computer si legge da lontano: a 1280x720 un'unità vale 0,77 px, quindi 22u sono 17 px e niente scende sotto i 15. I limiti in vh servono a chi ingrandisce l'interfaccia fino al 130%: le tre carte restano intere */.pc .cripta-premio{gap:12u}.pc .cripta-premio .tre{gap:12u}.pc .cripta-premio .uno{padding:13u 15u}.pc .cripta-premio .scheda{font-size:min(22u,2.5vh);gap:min(5u,.55vh)}.pc .cripta-premio .scheda .testa{gap:14u}.pc .cripta-premio .scheda h4{font-size:min(25u,2.9vh)}.pc .cripta-premio .miniatura{width:min(112u,12vh);height:min(148u,15.8vh)}.pc .cripta-premio :is(.riga,.incisione){font-size:min(22u,2.5vh)}.pc .cripta-premio :is(.nota,.scheda small,.riga i){font-size:min(20.5u,2.35vh);line-height:1.2}.pc .cripta-premio .nota{color:#d2c4a4}.pc .cripta-premio .bt.grande{font-size:24u!important;min-height:54u}.pc .f-cripta_premio>header h3{font-size:26u}
/* al telefono le tre scelte stanno intere in una schermata: l'icona di fianco, il testo accanto */.tocco .cripta-premio .uno{padding:5u 7u}.tocco .cripta-premio .scheda{position:relative;gap:0;line-height:1.16;align-content:center;min-height:100%}.tocco .cripta-premio .scheda .testa{padding-bottom:3u;margin-bottom:2u}.tocco .cripta-premio .miniatura{position:absolute;left:0;top:50%;transform:translateY(-50%)}
.verticale .cripta-premio{gap:6u}.verticale .cripta-premio .tre{gap:6u}.verticale .cripta-premio .scheda{padding-left:112u}.verticale .cripta-premio .miniatura{width:100u;height:150u}@media (min-aspect-ratio:1/3) and (max-aspect-ratio:1/2){.verticale .cripta-premio .scheda{font-size:16u;line-height:1.24;padding-left:122u}.verticale .cripta-premio :is(.nota,.scheda small){font-size:15u}.verticale .cripta-premio .miniatura{width:110u;height:172u}}
/* di lato i tre titoli cominciano alla stessa altezza, su una riga o su due */.cripta-premio .scheda h4{text-wrap:balance}.tocco:not(.verticale) .cripta-premio .scheda{padding-left:82u;align-content:start}.tocco:not(.verticale) .cripta-premio .scheda .testa{min-height:66u;align-items:flex-start}.tocco:not(.verticale) .cripta-premio .miniatura{width:74u;height:128u}
/* il pulsante resta in vista anche quando si scorre, su un fondo pieno: sotto e attorno non spunta niente */:is(.cripta-porta,.cripta-premio)>.preme-cripta{position:sticky;bottom:0;z-index:2;background:#17120e var(--t-cuoio) 0 0/256u;padding:4u 0 0;box-shadow:0 -5u 8u #17120e}.preme-cripta>.bt.grande{margin:0!important}:is(.f-cripta,.f-cripta_premio)>.corpo{-webkit-mask-image:none!important;mask-image:none!important}
.tocco .riq-cripta{right:auto;left:calc(6u + var(--sl));top:calc(187u + var(--st));width:232u;padding:4u 8u 5u;gap:3u}.tocco .riq-cripta header b{font-size:14u}.tocco .riq-cripta .quanto-resta{font-size:15u}.tocco .riq-cripta p{font-size:14.5u}.tocco .riq-cripta small{font-size:14u}
.verticale .riq-cripta{top:calc(300u + var(--st));width:240u}.mancino.tocco:not(.verticale) .riq-cripta{top:calc(78u + var(--st))}.tocco .riq-cripta .bt{position:absolute;left:calc(100% + 5u);top:0;min-height:44px;min-width:44px}
.tocco .bersaglio.barra-capo .nome{font:700 15u 'Alegreya Sans',sans-serif}.verticale.in-cripta .annuncio.zona-n{bottom:auto;top:calc(196u + var(--st));width:66%}.tocco .barra-capo .scudo{margin-top:3u}.tocco .barra-capo .scudo i{height:6u}.tocco .barra-capo .dice{font-size:14u}
.con-finestra :is(.riq-cripta,.barra-capo){visibility:hidden!important}.con-finestra :is(.riq-cripta,.barra-capo) *{visibility:hidden!important}`;
const MOTIVI: Record<string, string> = { livello: 'cripta.basso', morto: 'cripta.morto', in_combattimento: 'cripta.lotta', lontano: 'cripta.lontano' };
/** perché chi guarda non può aprire (PortaCripta.motivo) */ const NON_APRI: Record<string, string> = { 'gruppo.non_capo': 'cripta.solo_capo', 'cripta.troppi': 'cripta.non_apri.troppi', 'cripta.sigillo': 'cripta.sigillo', livello: 'cripta.non_apri.livello', morto: 'cripta.non_apri.morto', in_combattimento: 'cripta.non_apri.lotta', lontano: 'cripta.non_apri.lontano' };
/** quello che si sa della porta e del forziere: lo leggono le finestre */ let porta: PortaCripta | null = null, premio: PremioCripta | null = null, stato: StatoCripta | null = null;
export const minuti = (s: number) => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
export const inCripta = (cx: Contesto) => cx.arch.mappa === MAPPA_CRIPTA;
/** dove si va per la Cripta, se in questa mappa c'è la porta */
export const portaCripta = (cx: Contesto) => carta(cx.arch.mappa || 'valle_lumeria').mappa?.luoghi?.find((l) => l.id === 'porta_cripta') ?? null;
/** il capo che ha già la barra grande in alto: come bersaglio non se ne mostra un'altra */
export const capoMostrato = (cx: Contesto) => (inCripta(cx) ? stato?.capo : undefined);
/** secondi che mancano perché la sala ricominci, se tutti sono a terra */
/** dentro non c'è nessun altro: le frasi sui compagni non servono */ export const daSolo = (cx: Contesto) => ![...cx.arch.enti.values()].some((a) => a.e.tipo === 'giocatore' && a.e.id !== cx.arch.io);
export const siRicomincia = (cx: Contesto) => (stato?.ricomincia ? Math.max(0, Math.ceil(stato.ricomincia - cx.arch.ora)) : 0);

// ------------------------------------------------------------------ davanti alla porta
export const cripta: Costruttore = (cx) => {
  const nodo = el('div', 'cripta-porta'), guarda = () => cx.invia({ t: 'cripta', op: 'guarda', azione: 'guarda' }), manda = (azione: 'apri' | 'rientra') => () => cx.operazione((op) => ({ t: 'cripta', op, azione }) as Comando, (e) => { if (e.ok) cx.chiudi('cripta'); else guarda(); }); let vista = '', quando = performance.now(); porta = null; guarda();
  const [, massimo] = CRIPTA_DATI.giocatori as [number, number], fatti = el('div', 'fatti', ...[t('cripta.livello_min', { n: CRIPTA_DATI.livello }), t('cripta.persone', { n: massimo }), t('cripta.durata', { n: [...new Set(CRIPTA_DATI.durataMinuti)].join('-') }), t('cripta.limite', { n: CRIPTA_DATI.limiteMinuti })].map((x) => el('span', '', x)));
  function disegna() {
    const p = porta, k = JSON.stringify([p && { ...p, rientro: p.rientro && [p.rientro.sala, Math.ceil(p.rientro.resta / 60)] }, !!premio]); if (k === vista) return; vista = k; if (!p) return nodo.replaceChildren(fatti);
    const r = p.rientro, chi = p.chi.map((c) => el('div', 'membro', el('div', 'volto', ritratto(c.classe, 'm')), el('div', 'chi', el('span', '', c.nome), el('small', '', `${t('classe.' + c.classe)} · ${t('nome.livello', { n: c.livello })}`)), el('span', 'esito' + (c.pronto ? '' : ' no'), c.pronto ? t('cripta.pronto') : t(MOTIVI[c.motivo ?? ''] ?? 'cripta.lontano', { n: CRIPTA_DATI.livello }))));
    // il pulsante dice quello che fa il server: subito entra chi è pronto, chi ha il livello può raggiungerli dopo, chi non l'ha resta fuori. Chi non può aprire legge perché
    const pronti = p.chi.filter((c) => c.pronto).length, scritta = !p.puo ? t(NON_APRI[p.motivo ?? ''] ?? 'errore.' + p.motivo, { n: p.motivo === 'cripta.troppi' ? massimo : CRIPTA_DATI.livello }) : `${p.chi.length < 2 ? t('cripta.apri') : pronti < 2 ? t('cripta.entri_solo') : t('cripta.entrate', { n: pronti })} · ${t('cripta.spendi')}`;
    const apri = bottone(scritta, manda('apri'), (p.puo ? (r ? '' : 'forte ') : 'manca ') + 'grande'); apri.disabled = !p.puo;
    const fuori = p.puo ? p.chi.filter((c) => !c.pronto) : [], bassi = fuori.filter((c) => c.motivo === 'livello').length;
    nodo.replaceChildren(fatti,
      ...(premio ? [el('div', 'riq', el('p', '', t('cripta.forziere_aspetta')), bottone(t('cripta.apri_forziere'), () => cx.apri('cripta_premio'), 'forte'))] : []),
      ...(r ? [el('div', 'riq', el('p', '', t('cripta.rientra_testo', { sala: t('cripta.sala.' + r.sala), tempo: t('cripta.minuti', { n: Math.ceil(r.resta / 60) }) })), bottone(t('cripta.rientra'), manda('rientra'), 'forte grande'))] : []),
      el('h4', '', t('cripta.chi')), el('div', '', ...chi), ...(fuori.length ? [el('p', 'spiega', [bassi < fuori.length && t('cripta.dopo'), bassi && t('cripta.resta_fuori', { n: CRIPTA_DATI.livello })].filter(Boolean).join(' '))] : []),
      el('div', 'costo' + (p.capo && !p.sigilli ? ' no' : ''), iconaDi(SIGILLO_CRIPTA, 0, 84), el('div', '', el('b', '', t('cripta.costo', { n: p.sigilli })), el('small', '', t(p.sigilli ? 'cripta.costo_spiega' : 'cripta.dove_sigillo')))),
      el('p', 'spiega', t('cripta.premi', { n: NUMERI_CRIPTA.forziere.piu })), el('div', 'preme-cripta', apri));
  }
  disegna(); return { larga: cx.tocco ? 470 : 620, nodo, ogni() { if (performance.now() - quando > RIGUARDA) { quando = performance.now(); guarda(); } disegna(); } };
};
// ------------------------------------------------------------------ il forziere
export const cripta_premio: Costruttore = (cx) => {
  const nodo = el('div', 'cripta-premio'); let scelto = -1, manda = false; const mio = premio;
  function disegna() {
    if (!mio) return nodo.replaceChildren(el('p', 'spiega', t('cripta.niente_forziere'))); const o = mio.scelte[scelto];
    const prendi = bottone(o ? `${t('cripta.prendi')}: ${nomeOggetto(o)}` : t('cripta.scegli'), () => { if (manda) return; manda = true; prendi.disabled = true; cx.operazione((op) => ({ t: 'cripta', op, azione: 'premio', scelta: scelto }) as Comando, (e) => { manda = false; if (!e.ok) return disegna(); cx.avviso(t('cripta.preso', { cosa: (e.dati as { presi: { id: string; quanti: number; piu: number }[] }).presi.map((q) => nomeOggetto(q)).join(' · ') }), 'buono'); cx.chiudi('cripta_premio'); }); }, 'forte grande'); prendi.disabled = !o;
    nodo.replaceChildren(el('div', 'tre', ...mio.scelte.map((k, i) => { const n = el('button', 'uno' + (i === scelto ? ' si' : ''), schedaOggetto(k, cx.arch.stato, { prezzo: '', icona: 160 })); n.addEventListener('click', () => { scelto = i; disegna(); }); return n; })), el('div', 'preme-cripta', prendi));
  }
  disegna(); return { larga: 1420, nodo, ogni() { if (premio !== mio && !manda) cx.chiudi('cripta_premio'); } };
};

// ------------------------------------------------------------------ dentro
export function creaCripta(cx: Contesto, f: Finestre) {
  if (!document.getElementById('stile-cripta')) { const s = document.createElement('style'); s.id = 'stile-cripta'; s.textContent = misure(FOGLIO); document.head.append(s); }
  const SCUDO = NUMERI_CRIPTA.custode.colpi, sala = el('b'), tempo = el('span', 'quanto-resta'), cosa = el('p'), ossari = el('div', 'ossari', ...L.SALE[0].gruppi.map(() => el('i'))), sotto = el('small'), esci = bottone(cx.tocco ? t('cripta.esci_breve') : t('cripta.esci'), () => chiediUscita(), 'piccolo'), riq = el('section', 'riq-cripta', el('header', '', sala, tempo), cosa, ossari, sotto, esci);
  const nome = el('span', 'nome'), liv = el('b', 'lv'), scia = el('i', 'scia'), pieno = el('i', 'pieno'), quanta = el('b'), tacche = Array.from({ length: SCUDO }, () => el('i')), dice = el('div', 'dice'), barra = el('div', 'bersaglio capo targa barra-capo', el('div', 'su', liv, nome), el('div', 'barra vita', scia, pieno, quanta), el('div', 'scudo', ...tacche), dice); let messo = false, prossimo = 0;
  function chiediUscita() { f.chiedi(stato?.fatta ? t(premio ? 'cripta.esci_forziere' : 'cripta.esci_finita') : t('cripta.esci_sicuro', { n: NUMERI_CRIPTA.rientroMinuti }), t('cripta.esci'), () => cx.operazione((op) => ({ t: 'cripta', op, azione: 'esci' }) as Comando)); }
  function monta(si: boolean) { if (si === messo) return; messo = si; classe(cx.radice, 'in-cripta', si); if (si) cx.radice.querySelector('.hud')!.append(riq, barra); else { riq.remove(); barra.remove(); classe(cx.radice, 'con-capo', false); } }
  function disegna() {
    const s = stato, ora = cx.arch.ora; if (!s) return; const G = s.gruppi, io = cx.arch.enti.get(cx.arch.io), resta = s.finoA - ora, manca = siRicomincia(cx);
    scrivi(sala, t('cripta.sala.' + s.sala)); scrivi(tempo, minuti(resta)); classe(tempo, 'poco', resta < 300); scrivi(cosa, s.fatta ? t(premio ? 'cripta.obiettivo.fine' : 'cripta.obiettivo.via') : t('cripta.obiettivo.' + s.sala, G && { n: G.filter((g) => g.fatto).length, su: G.length })); ossari.hidden = !G;
    let detto = manca ? t(daSolo(cx) ? 'cripta.ricomincia_solo' : 'cripta.ricomincia', { n: manca }) : '';
    if (G) { G.forEach((g, i) => { const n = ossari.children[i] as HTMLElement; variabile(n, '--v', String(g.fatto ? 1 : (g.ondata - 1) / g.ondate)); classe(n, 'si', g.fatto); }); const vicini = L.SALE[0].gruppi.map((q, i) => ({ i, d: io ? Math.hypot(q.x - io.x, q.z - io.z) : 0 })).filter((q) => G[q.i] && !G[q.i]!.fatto).sort((a, b) => a.d - b.d)[0]; if (!manca && vicini) { const g = G[vicini.i]!; detto = t('cripta.ondata', { n: g.ondata, su: g.ondate }) + ' · ' + t(g.restano === 1 ? 'cripta.resta_uno' : 'cripta.restano', { n: g.restano }); } }
    scrivi(sotto, detto); sotto.hidden = !detto;
    const c = s.capo === undefined ? undefined : cx.arch.enti.get(s.capo), si = !!c && c.azione !== 'morto'; classe(cx.radice, 'con-capo', si); classe(barra, 'si', si); if (!si) return;
    const v = String(Math.max(0, Math.min(1, c.vita))); variabile(pieno, '--v', v); variabile(scia, '--v', v); scrivi(quanta, `${num(c.vita * c.e.vitaMax)} / ${num(c.e.vitaMax)}`); scrivi(nome, c.e.nome); scrivi(liv, String(c.e.livello));
    const q = s.scudo; classe(barra, 'con-scudo', !!q); classe(barra, 'giu', !!q && !q.colpi); classe(barra, 'furia', !!s.furia); if (q) tacche.forEach((n, i) => classe(n, 'si', i < q.colpi)); classe(barra, 'vuota', !!s.vuota); scrivi(dice, s.vuota ? t('cripta.vuota', { n: Math.max(1, Math.ceil(s.vuota - ora)) }) : q ? (q.colpi ? t(q.colpi === 1 ? 'cripta.scudo_uno' : 'cripta.scudo', { n: q.colpi }) : `${t('cripta.scudo_giu')} (${Math.max(0, Math.ceil((q.riforma ?? ora) - ora))})`) : s.furia ? t('cripta.furia_b') : '');
  }
  return {
    evento(e: Evento) { if (e.t === 'benvenuto') { stato = null; porta = null; premio = null; for (const k of ['cripta', 'cripta_premio']) cx.chiudi(k); monta(e.mappa === MAPPA_CRIPTA); } else if (e.t === 'cripta') { if (e.porta) porta = e.porta; if (e.stato) stato = e.stato; if (e.premio !== undefined) premio = e.premio; if (messo) disegna(); } },
    ogni() { if (!messo || cx.arch.ora < prossimo && prossimo - cx.arch.ora < 1) return; prossimo = cx.arch.ora + 0.1; disegna(); },
    /** che cosa si può fare qui: la porta, il forziere, l'uscita */
    punto(x: number, z: number): { testo: string; fai(): void } | null {
      const entro = (p: { x: number; z: number } | null | undefined, m: number) => !!p && Math.hypot(p.x - x, p.z - z) <= m;
      if (!messo) return entro(portaCripta(cx), DALLA_PORTA) ? { testo: t('cripta.entra'), fai: () => cx.apri('cripta') } : null;
      if (premio && stato?.fatta && entro(L.FORZIERE, DAL_FORZIERE)) return { testo: t('cripta.apri_forziere'), fai: () => cx.apri('cripta_premio') };
      return entro(L.USCITA, L.USCITA.raggio) ? { testo: t('cripta.esci'), fai: chiediUscita } : null;
    },
  };
}
