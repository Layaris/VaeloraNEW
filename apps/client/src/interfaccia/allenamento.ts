// LA SALA D'ALLENAMENTO (docs/03.2, docs/29 riga 25): il riquadro mentre si prova. Quanto danno si fa al secondo, da dove viene, che cosa è pronto, che cosa conviene migliorare.
// I numeri sono la somma dei colpi arrivati dal server (packages/shared/src/allenamento.ts). Alla fine resta la lettura, finché la si chiude.
import { creaMisura, cortileDi, daMigliorare, DATI, type Lettura } from '@vaelora/shared';
import type { Evento } from '@vaelora/protocol';
import type { Contesto } from './contesto.ts';
import { bottone, classe, copia, decimali, el, num, scrivi, t, tr, variabile } from './dom.ts';
import { NOME_ABILITA } from './hud.ts';
import { iconaAbilita } from './icone-abilita.ts';

type Stato = Extract<Evento, { t: 'allenamento' }>; type Attivo = Extract<Stato, { attivo: true }>;
/** righe nel riquadro: il colpo di base e le abilità della barra */ const RIGHE = 7, /** secondi in cui la lettura finale resta da sola */ RESTA = 45;
const FOGLIO = `
.riq-prova{position:absolute;z-index:4;right:calc(16u + var(--sr));top:276u;width:318u;box-sizing:border-box;display:grid;gap:6u;padding:9u 12u 10u;border:1.5u solid #7d6030;outline:1.5u solid #000;border-radius:3u;background:#14110eec;box-shadow:0 3u 10u #000a;pointer-events:none;font-variant-numeric:lining-nums tabular-nums}
.riq-prova [hidden]{display:none!important}.riq-prova header{display:flex;justify-content:space-between;align-items:baseline;gap:10u}.riq-prova header b{font:600 16.5u Cinzel,serif;color:#ffd98a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.riq-prova .resta{font-weight:700;font-size:17u;color:#f1e7d3;white-space:nowrap}.riq-prova .resta.poco{color:#ff8a6a}
.riq-prova .forza{display:flex;align-items:baseline;gap:7u;padding-bottom:6u;border-bottom:1u solid #57482f}.riq-prova .forza b{font:600 34u/1 Cinzel,serif;color:#fff1cc}.riq-prova .forza span{font-size:15u;font-weight:700;color:#e4cf9c}.riq-prova .forza small{margin-left:auto;text-align:right;font-size:14.5u;line-height:1.2;color:#e4cf9c;font-weight:700}
.riq-prova .fai-cosi{font-size:16u;line-height:1.25;color:#f1e7d3}
.riq-prova .fonti{display:grid;gap:4u}.riq-prova .fonte{display:grid;grid-template-columns:26u minmax(0,1fr) auto;gap:0 8u;align-items:center}.riq-prova .fonte .ic{grid-row:1/3;width:26u;height:26u;position:relative;border:1u solid #6b5a40;outline:1u solid #000;overflow:hidden}.riq-prova .fonte .ic canvas{width:100%;height:100%;display:block}
.riq-prova .fonte .ic i{position:absolute;inset:0;background:#0009;transform-origin:0 100%;transform:scaleY(var(--r,0))}.riq-prova .fonte .n{font-size:15u;font-weight:700;color:#f1e7d3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.riq-prova .fonte .q{font-size:15u;font-weight:700;color:#fff1cc;white-space:nowrap}.riq-prova .fonte .q em{font-style:normal;color:#9fd8ff;margin-right:7u}
.riq-prova .fonte .va{grid-column:2/4;height:5u;background:#201a14;border:.5u solid #000}.riq-prova .fonte .va i{display:block;height:100%;transform-origin:0 0;transform:scaleX(var(--v,0));background:linear-gradient(#ffe08a,#b0701c)}
.riq-prova .migliora{font-size:15u;line-height:1.25;color:#c8f59a;font-weight:700;padding-top:5u;border-top:1u solid #57482f}.riq-prova .tasti-p{display:flex;gap:7u;justify-content:flex-end}.riq-prova .bt{pointer-events:auto}.riq-prova .apre{display:none}
.in-prova .seguite,.in-prova .primi-passi,.in-prova .zona-sicura{display:none!important}
.con-finestra .riq-prova{visibility:hidden!important}.con-finestra .riq-prova *{visibility:hidden!important}
.tocco .riq-prova{right:auto;left:calc(6u + var(--sl));top:calc(76u + var(--st));width:232u;padding:4u 8u 5u;gap:3u}.tocco .riq-prova header b{font-size:14u}.tocco .riq-prova .resta{font-size:15u}.tocco .riq-prova .forza{gap:5u;padding-bottom:3u}.tocco .riq-prova .forza b{font-size:24u}.tocco .riq-prova .forza span,.tocco .riq-prova .forza small{font-size:14u}.tocco .riq-prova .fai-cosi{font-size:14.5u}
.tocco .riq-prova .fonti{gap:2u}.tocco .riq-prova .fonte{grid-template-columns:20u minmax(0,1fr) auto;gap:0 6u}.tocco .riq-prova .fonte .ic{width:20u;height:20u}.tocco .riq-prova .fonte .n,.tocco .riq-prova .fonte .q{font-size:14u;line-height:1.05}.tocco .riq-prova .fonte .va{height:3u}.tocco .riq-prova .migliora{font-size:14u;line-height:1.15;padding-top:3u}
/* i tasti stanno in fila sotto il riquadro: di fianco coprirebbero gli annunci (di lato) o il menu (dritto). Coi dettagli aperti, di lato, sotto c'è la levetta: allora vanno di fianco */.tocco .riq-prova .tasti-p{position:absolute;left:-1.5u;top:calc(100% + 6u);gap:5u}.tocco:not(.verticale) .riq-prova.aperto .tasti-p{left:calc(100% + 5u);top:0;flex-direction:column}.tocco:not(.verticale) .riq-prova .fonte:nth-child(n+6){display:none}.verticale:has(.riq-prova.aperto) .chat:not(.aperta){visibility:hidden}.verticale .abilita .alto:has(.allenati){flex-wrap:wrap;row-gap:4u}.verticale .abilita .alto:has(.allenati) .punti{flex:1 0 100%;text-align:right}.tocco .riq-prova .bt{min-width:44px;min-height:44px;padding:0 8u!important;font-size:14.5u}.tocco .riq-prova .apre{display:block}
.tocco .riq-prova:not(.aperto) :is(.fonti,.migliora){display:none}.tocco.in-prova .gruppo{visibility:hidden}.verticale .riq-prova{top:calc(164u + var(--st))}.mancino.tocco:not(.verticale) .riq-prova{top:calc(78u + var(--st))}`;
const minuti = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const VIE = new Map(DATI.classi.classi.flatMap((c) => c.dottrine.map((d) => [d.id as string, d.nome] as const)));
const breve = (n: number) => (n < 10 && n > 0 ? decimali(n.toFixed(1)) : num(Math.round(n)));

/** chiede di allenarsi e porta al cortile. via: la Via da provare; senza, con le proprie abilità */
export function allenati(cx: Contesto, via?: string) {
  cx.operazione((op) => ({ t: 'allenamento', op, azione: 'entra', ...(via && { via }) }), (e) => { if (!e.ok) return; cx.chiudi(); const c = cortileDi({ id: cx.arch.mappa || 'valle_lumeria' }); if (c) cx.azione({ a: 'vai', x: c.centro.x - 0.5, z: c.centro.z - 0.5 }); cx.avviso(t('allenamento.vai'), 'strada'); });
}

export function creaAllenamento(cx: Contesto) {
  const s0 = document.createElement('style'); s0.id = 'stile-prova'; s0.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); if (!document.getElementById(s0.id)) document.head.append(s0);
  const nome = el('b'), resta = el('span', 'resta'), forza = el('b'), media = el('small'), riga = el('div', 'forza', forza, el('span', '', t('allenamento.al_secondo')), media), invito = el('p', 'fai-cosi'), consiglio = el('p', 'migliora'), fonti = el('div', 'fonti');
  const righe = Array.from({ length: RIGHE }, () => { const arte = el('div', 'ic'), velo = el('i'), n = el('span', 'n'), sec = el('em'), quanto = el('b'), barra = el('i'), nodo = el('div', 'fonte', arte, n, el('span', 'q', sec, quanto), el('div', 'va', barra)); fonti.append(nodo); return { nodo, arte, velo, n, sec, quanto, barra, id: '' }; });
  const apre = bottone(t('allenamento.dettagli'), () => { classe(riq, 'aperto', !riq.classList.contains('aperto')); scritta(); }, 'piccolo apre'), azzera = bottone(t('allenamento.azzera'), () => { misura.azzera(); disegna(); }, 'piccolo'), esci = bottone(t('allenamento.esci'), () => { if (!stato) return via(); cx.operazione((op) => ({ t: 'allenamento', op, azione: 'esci' })); }, 'piccolo esce'), riq = el('section', 'riq-prova', el('header', '', nome, resta), riga, invito, fonti, consiglio, el('div', 'tasti-p', apre, azzera, esci));
  const misura = creaMisura(); let stato: Attivo | null = null, finita: { l: Lettura; fino: number; via?: string } | null = null, prossimo = 0;
  const scritta = () => scrivi(apre, t(riq.classList.contains('aperto') ? 'allenamento.meno' : 'allenamento.dettagli'));
  const via = () => { finita = null; stato = null; riq.remove(); classe(cx.radice, 'in-prova', false); };
  const nomeDi = (id: string) => (id === 'base' ? t('allenamento.base') : NOME_ABILITA.get(id) ?? id);
  function disegna() {
    const s = cx.arch.stato, ora = cx.arch.ora, l = finita?.l ?? misura.leggi(ora), v = stato?.via ?? finita?.via; if (!s) return;
    scrivi(nome, v ? tr(VIE.get(v) ?? v) : t('allenamento.titolo')); const manca = stato ? stato.finoA - ora : 0; scrivi(resta, stato ? minuti(Math.ceil(manca)) : t('allenamento.finito')); classe(resta, 'poco', !!stato && manca < 20);
    const vuoto = !l.colpi; riga.hidden = vuoto; invito.hidden = !vuoto; if (vuoto) scrivi(invito, stato && !stato.arrivato ? t('allenamento.raggiungi') : t(stato ? 'allenamento.colpisci' : 'allenamento.niente'));
    scrivi(forza, breve(finita ? l.media : l.adesso)); scrivi(media, finita ? t('allenamento.totale', { n: num(l.danno) }) : t('allenamento.media', { n: breve(l.media) })); media.title = t('allenamento.critici', { n: Math.round(l.critici * 100) });
    /* prima chi ha fatto danno, poi quello che è in barra e non si è ancora provato */ const provate = l.righe.map((r) => r.id), ids = [...provate, ...(finita ? [] : s.barra.filter((id): id is string => !!id && !provate.includes(id)))].slice(0, RIGHE);
    fonti.hidden = !ids.length || (vuoto && !stato?.arrivato); righe.forEach((q, i) => {
      const id = ids[i]; q.nodo.hidden = !id; if (!id) return; if (q.id !== id) { q.id = id; q.arte.replaceChildren(copia(iconaAbilita(id === 'base' ? 'colpo_base' : id)), q.velo); scrivi(q.n, nomeDi(id)); } const r = l.righe.find((x) => x.id === id), a = s.abilita.find((x) => x.id === id), attesa = a && stato ? Math.max(0, a.prontaA - ora) : 0;
      scrivi(q.quanto, r ? `${Math.round(r.quota * 100)}%` : '-'); variabile(q.barra, '--v', r ? (r.quota / l.righe[0]!.quota).toFixed(3) : '0'); variabile(q.velo, '--r', a && attesa ? Math.min(1, attesa / (a.ricarica || 1)).toFixed(2) : '0'); scrivi(q.sec, attesa > 0.05 ? `${attesa >= 1 ? Math.ceil(attesa) : decimali(attesa.toFixed(1))} s` : ''); q.nodo.title = r ? t('allenamento.riga', { c: r.colpi, m: num(r.massimo), k: r.critici }) : '';
    });
    const m = v ? undefined : daMigliorare(l, s.abilita)[0], primo = v ? l.righe.find((r) => r.id !== 'base') : undefined; consiglio.hidden = !m && !primo; if (m) scrivi(consiglio, t(s.puntiAbilita > 0 ? 'allenamento.migliora_ora' : 'allenamento.migliora', { nome: nomeDi(m.id), n: decimali((m.quota * 100).toFixed(1)) })); else if (primo) scrivi(consiglio, t('allenamento.forte', { nome: nomeDi(primo.id), n: num(primo.massimo) }));
    azzera.hidden = !stato || vuoto; apre.hidden = fonti.hidden && consiglio.hidden; scrivi(esci, t(stato ? 'allenamento.esci' : 'allenamento.chiudi'));
  }
  return {
    evento(e: Evento) {
      if (e.t === 'benvenuto') return via(); if (e.t === 'colpo') { if (stato) misura.colpo(e, cx.arch.io, stato.manichini, cx.arch.ora); return; } if (e.t !== 'allenamento') return;
      if (e.attivo) { if (!stato || stato.manichini[0] !== e.manichini[0]) { misura.azzera(); classe(riq, 'aperto', false); scritta(); } finita = null; stato = e; if (!riq.isConnected) cx.radice.querySelector('.hud')!.append(riq); classe(cx.radice, 'in-prova', true); }
      else if (stato) { finita = { l: misura.leggi(cx.arch.ora), fino: cx.arch.ora + RESTA, via: stato.via }; stato = null; if (!finita.l.colpi) via(); else if (cx.tocco) { classe(riq, 'aperto', true); scritta(); } cx.avviso(t('allenamento.fine_' + e.perche), 'normale'); }
      if (stato || finita) disegna();
    },
    ogni() { if (!stato && !finita) return; if (finita && cx.arch.ora > finita.fino) return via(); if (cx.arch.ora < prossimo && prossimo - cx.arch.ora < 1) return; prossimo = cx.arch.ora + 0.1; disegna(); },
  };
}
