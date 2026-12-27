// Lo Stalliere (docs/14.1): il cavallo in prestito, la prova, l'acquisto e il nome. In più il pulsante del fischio tra quelli del gioco.
import type { Comando } from '@vaelora/protocol';
import { DATI, MOSTRI, provaCavallo } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, copia, decimali, el, num, t, tr } from '../dom.ts';
import { simbolo } from '../icone-oggetti.ts';
import { nomeTasto } from '../impostazioni.ts';
import { qui } from './storia.ts';
import type { Costruttore } from './telaio.ts';

const FOGLIO = `
.stalla{display:grid;gap:10u}.stalla .mia{display:flex;align-items:center;gap:13u;padding:9u;border-bottom:1u solid #3a2f20}.stalla .mia>div{display:grid;min-width:0}.stalla .mia canvas{width:52u;height:52u;flex:none}.stalla .mia b{font:600 19u Cinzel,serif;color:#f2d79a}.stalla small{font-size:15u;color:#cdbf9f}
.stalla .battesimo{display:flex;gap:8u}.stalla input{flex:1;min-width:0;height:max(38u,44px);padding:0 10u;font:700 max(16px,17u) 'Alegreya Sans',sans-serif;color:#ffdf8a;background:#17110c;border:1.5u solid #6e5a38;pointer-events:auto;user-select:text}.stalla .battesimo .bt{width:auto;flex:none;min-width:110u}
.stalla .avanza{height:9u;background:#0a0705;border:1u solid #57482f}.stalla .avanza i{display:block;height:100%;background:#d9a441}
.pulsanti .p-sella{display:none}.pulsanti .p-sella.si{display:block}.pulsanti .p-sella.su{filter:brightness(1.5)}.tocco:not(.verticale) .pulsanti .p-sella{position:absolute;right:96u;top:max(47u,46px);width:max(44u,44px);height:max(44u,44px)}`;
const stile = () => { if (document.getElementById('stile-stalla')) return; const s = document.createElement('style'); s.id = 'stile-stalla'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };
const C = DATI.cavalcature.cavalcatura, adesso = () => Date.now() / 1000;
interface Stadio { nome: string; personaggio: number; costo: number; velocita: number; provaUccidi?: { mostro: string; quanti: number; minuti: number } }
const STADI: readonly Stadio[] = C.stadi, nomeDi = (regno: string) => tr((regno === 'umbrar' ? C.nomeUmbrar : C.nomeSolenne).replace(/ \(.*/, ''));
const velocita = (s: Stadio) => decimali(String(s.velocita));

export const stalliere: Costruttore = (cx) => {
  stile(); const nodo = el('div', 'stalla'), campo = el('input'); Object.assign(campo, { type: 'text', maxLength: 16, placeholder: t('sella.nome') });
  const manda = (c: Omit<Extract<Comando, { t: 'stalliere' }>, 't' | 'op'>, bene?: string, v?: Record<string, string>) => cx.operazione((op) => ({ t: 'stalliere', op, ...c }) as Comando, (e) => { if (e.ok && bene) cx.avviso(t(bene, v), 'buono'); });
  let minuto = -1;
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const c = s.cavalcatura, mio = STADI[(c?.stadio ?? 0) - 1], resta = (c?.prestito ?? 0) - adesso(), poi = STADI[c?.stadio ?? 0], p = c?.prova; minuto = Math.floor(adesso() / 60);
    const scheda = (nome: string, sotto: string) => el('div', 'mia', copia(simbolo('sella')), el('div', '', el('b', '', nome), el('small', '', sotto))), capo = (x: string) => el('div', 'capo', el('span', '', x)), dice = (x: string) => el('p', 'spiega', x), pezzi: (Node | string)[] = [];
    if (mio) {
      if (document.activeElement !== campo) campo.value = c!.nome ?? ''; const b = bottone(t('sella.rinomina'), () => { const nome = campo.value.trim(); manda({ fai: 'nome', nome }, 'sella.rinominata', { nome }); });
      pezzi.push(scheda(c!.nome ?? nomeDi(s.regno), t('sella.corre', { stadio: tr(mio.nome), v: velocita(mio) })), el('div', 'battesimo', campo, b));
    } else if (resta > 0) pezzi.push(scheda(t('sella.in_prestito'), t(resta >= 3600 ? 'sella.resta_ore' : 'sella.resta_minuti', { n: Math.ceil(resta / (resta >= 3600 ? 3600 : 60)) })));
    else if (!c) pezzi.push(dice(s.livello < C.livelloProva ? t('sella.prestito_poi', { n: C.livelloProva }) : t('sella.prestito_spiega', { v: velocita(STADI[0]!) })), ...(s.livello >= C.livelloProva ? [bottone(t('sella.prendi'), () => manda({ fai: 'prestito' }), 'forte')] : []));
    else pezzi.push(dice(t('sella.prestito_usato', { n: C.livelloPropria })));
    if (mio || resta > 0) pezzi.push(dice(cx.tocco ? t('sella.come_tocco') : t('sella.come', { tasto: nomeTasto(cx.imp.tasti.sella) })));
    if (!poi) pezzi.push(dice(t('sella.ultima')));
    else {
      pezzi.push(capo(t('sella.prossima', { stadio: tr(poi.nome) })), el('small', '', `${t('sella.livello', { n: poi.personaggio })} · ${t('sella.corre', { stadio: nomeDi(s.regno), v: velocita(poi) })}`)); const P = poi.provaUccidi;
      if (!P || (!p && !provaCavallo(qui(cx.arch) ?? { branchi: [] }, (c?.stadio ?? 0) + 1))) pezzi.push(dice(t('sella.prova_presto')));
      else if (!p) { const b = bottone(t('sella.comincia'), () => manda({ fai: 'prova' }), 'forte'); b.disabled = s.livello < poi.personaggio; pezzi.push(dice(t('sella.prova', { n: P.quanti, nome: tr(MOSTRI.get(P.mostro)!.nome), m: P.minuti })), b); }
      else if (p.fatti < p.quanti) { const i = el('i'); i.style.width = `${(p.fatti / p.quanti) * 100}%`; pezzi.push(dice(t('sella.prova', { n: P.quanti, nome: tr(MOSTRI.get(P.mostro)!.nome), m: P.minuti })), el('div', 'avanza', i), dice(t('sella.fatti', { n: p.fatti, su: p.quanti, m: Math.max(0, Math.ceil((p.finoA - adesso()) / 60)) }))); }
      else { const b = bottone(t('sella.compra', { n: num(poi.costo) }), () => manda({ fai: 'compra' }, 'sella.presa'), 'forte'); b.disabled = s.aurei < poi.costo; pezzi.push(dice(t('sella.superata')), b); }
    }
    nodo.replaceChildren(...pezzi);
  }
  disegna(); return { titolo: t('png.stalliere'), larga: 440, nodo, aggiorna(c) { if (c.has('cavalcatura') || c.has('aurei') || c.has('livello') || (cx.arch.stato?.cavalcatura && minuto !== Math.floor(adesso() / 60))) disegna(); } };
};

/** Il fischio: un pulsante che c'è solo per chi ha una cavalcatura. */
export function creaSella(cx: Contesto) {
  stile(); const b = el('button', 'tondo p-sella', copia(simbolo('sella'))); b.title = t('sella.fischia'); b.addEventListener('click', () => cx.invia({ t: 'sella' })); cx.radice.querySelector('.pulsanti')?.prepend(b);
  return { ogni() { const c = cx.arch.stato?.cavalcatura; classe(b, 'si', !!c && (c.stadio > 0 || (c.prestito ?? 0) > adesso())); classe(b, 'su', !!c?.inSella); } };
}
