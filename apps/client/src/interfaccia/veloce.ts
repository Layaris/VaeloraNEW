// La barra veloce (docs/17.8): tonici, piatti, pergamene e sella a portata di tasto, su più pagine. Si compone dalla borsa, trascinando o toccando una casella;
// nel gioco sta accanto alle pozioni, sul telefono dietro un pulsante solo. Quello che c'è dentro lo tiene il server.
import type { Oggetto } from '@vaelora/protocol';
import { DATI, SELLA_VELOCE, VELOCI, voceCatalogo } from '@vaelora/shared';
import type { Contesto } from './contesto.ts';
import { bottone, classe, copia, el, scrivi, t, tr } from './dom.ts';
import { usa } from './finestre/borsa.ts';
import type { Finestre } from './finestre/telaio.ts';
import { simbolo } from './icone-oggetti.ts';
import { nomeTasto } from './impostazioni.ts';
import { effettoOggetto, iconaDi } from './oggetti-ui.ts';
import { misure } from './misure.ts';

const { caselle: CASELLE, pagine: PAGINE } = DATI.regole.barraVeloce, ROMANI = ['I', 'II', 'III', 'IV'];
const FOGLIO = `
.vi .vc{position:relative;padding:0;width:44u;height:44u;flex:none;border:1.5u solid #6d5b3e;background:#0a0806;box-shadow:inset 0 0 8u #000,0 0 0 1u #000}.vc>canvas{position:absolute;inset:3u;width:calc(100% - 6u);height:calc(100% - 6u)}
.vc b{position:absolute;font-weight:700;line-height:1;font-size:13.5u;text-shadow:0 0 3u #000,0 1u 2u #000,0 0 2u #000;color:#fff}.vc .n{right:3u;bottom:2u}.vc .k{left:3u;top:2u;color:#ffe9b0;font-size:12.5u}.vc.finito>canvas{filter:grayscale(1) brightness(.5)}.vi .vc.vuoto{background:radial-gradient(#231b14,#0a0705)}.vi .vc:hover{border-color:#ffc85a}
.veloce{display:none;position:absolute;left:calc(100% + 7u);bottom:0;grid-template-columns:44u 44u 20u;gap:4u}.veloce.si{display:grid}.vi .veloce .giro{grid-column:3;grid-row:1/3;padding:0;border:1.5u solid #6d5b3e;background:linear-gradient(#2c231a,#15100c);color:#ffe2a0;font:600 13u Cinzel,serif}
.tocco .veloce{display:none!important}.vel-apri{display:none}.tocco .vel-apri.si{display:grid;--l:48;--dx:-232;--dy:150;place-items:center;padding:0;border:0;border-radius:50%;background:radial-gradient(#0a0806cc 78%,#0000 79%),var(--t-tondo) 0 0/100% 100%;right:calc(var(--sr) + (62 - var(--dx) - var(--l)/2)*var(--a));bottom:calc(var(--sb) + (60 + var(--dy) - var(--l)/2)*var(--a));width:max(44px,calc(var(--l)*var(--a)));height:max(44px,calc(var(--l)*var(--a)))}
.tocco.verticale .vel-apri.si{--dx:-104;--dy:196}.mancino.tocco .vel-apri.si{right:auto;left:calc(var(--sl) + (62 - var(--dx) - var(--l)/2)*var(--a))}.vel-apri canvas{width:62%;height:62%}
.vel-pannello{display:none;position:absolute;z-index:16;left:50%;bottom:calc(74u + var(--sb));transform:translateX(-50%);grid-template-columns:repeat(4,auto);gap:7u;padding:10u}.vel-pannello.si{display:grid}.vi .vel-pannello .vc{width:max(48px,50u);height:max(48px,50u)}.tocco.verticale .vel-pannello{bottom:46%}.con-finestra .vel-pannello,.canta .vel-pannello{display:none}
.striscia-v{margin-top:7u;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3u}.vi .striscia-v .vc{width:100%;height:33u}.striscia-v .vc .k{font-size:11.5u}.striscia-v .vc .n{font-size:12.5u}.vi.pc .f-borsa{max-height:calc(100% - 84u)}.tocco .borsa .apre-v{width:min(100%,340u);margin:7u 0 0}.file-v{display:grid;grid-template-columns:repeat(4,auto);gap:8u;justify-content:center}.vi .file-v .vc{width:max(48px,54u);height:max(48px,54u)}
.vi.trascina-v .striscia-v .vc{border-color:#ffc85a}.tocco:has(.doppia) .fai:has(.bt:nth-child(4)){flex-wrap:wrap}.vel-scegli{display:grid;grid-auto-rows:max-content;gap:5u;max-height:46vh;overflow:auto;width:min(340u,100%)}.vi .vel-scegli button{display:grid;grid-template-columns:40u minmax(0,1fr) auto;gap:0 9u;align-items:center;min-height:max(44px,46u);padding:3u 8u;text-align:left;border:1.5u solid #57482f;background:#120d09;color:#e8dcc0}.vel-scegli canvas{width:38u;height:38u;grid-row:1/3}.vel-scegli small{grid-column:2;color:#a8d8ff}.vel-scegli b{grid-row:1/3;grid-column:3}
.dividi-p{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4u 10u;align-items:center;width:min(300u,100%)}.dividi-p .quanti-d{grid-column:1/4;display:flex;justify-content:space-between;font-size:17u;color:#e8dcc0}.dividi-p .quanti-d b{color:#ffe2a0;font-size:20u}.vi .dividi-p .bt{width:max(44px,44u);padding:0!important}.dividi-p input{width:100%;height:44u;accent-color:#d9952f}`;
const stile = () => { if (document.getElementById('stile-veloce')) return; const s = document.createElement('style'); s.id = 'stile-veloce'; s.textContent = misure(FOGLIO); document.head.append(s); };
const quanti = (cx: Contesto, id: string) => cx.arch.stato!.borsa.reduce((n, o) => n + (o?.id === id && !o.bloccato ? o.quanti : 0), 0);
export const vaInVeloce = (id: string) => VELOCI.has(voceCatalogo(id).categoria);
const nomeDi = (id: string) => (id === SELLA_VELOCE ? t('sella.fischia') : tr(voceCatalogo(id).nome)), figura = (id: string) => (id === SELLA_VELOCE ? copia(simbolo('sella')) : iconaDi(id, 0, 64));
/** riempie una casella solo se cambia */
function riempi(cx: Contesto, n: HTMLElement, id: string | null) {
  const q = id && id !== SELLA_VELOCE ? quanti(cx, id) : -1; if (n.dataset.id !== (id ?? '')) { n.dataset.id = id ?? ''; for (const k of [...n.querySelectorAll('canvas')]) k.remove(); if (id) n.prepend(figura(id)); n.title = id ? nomeDi(id) : t(n.dataset.veloce ? 'veloce.spiega' : 'veloce.vuota'); classe(n, 'vuoto', !id); }
  scrivi(n.querySelector<HTMLElement>('.n')!, q >= 0 ? String(q) : ''); classe(n, 'finito', q === 0);
}
const vano = () => el('button', 'vc vuoto', el('b', 'n'), el('b', 'k'));

/** Separare una pila (docs/06.3) */
export function dividi(cx: Contesto, f: Finestre, o: Oggetto) {
  stile(); let n = Math.floor(o.quanti / 2); const resta = el('b'), via = el('b'), c = el('input'), segna = (k: number) => { n = Math.max(1, Math.min(o.quanti - 1, k)); c.value = String(n); resta.textContent = String(o.quanti - n); via.textContent = String(n); };
  Object.assign(c, { type: 'range', min: '1', max: String(o.quanti - 1), step: '1' }); c.addEventListener('input', () => segna(+c.value)); segna(n);
  const chiudi = f.domanda(el('h4', '', tr(voceCatalogo(o.id).nome)), el('div', 'dividi-p', el('div', 'quanti-d', el('span', '', t('ogg.dividi_restano') + ' ', resta), el('span', '', t('ogg.dividi_separi') + ' ', via)), bottone('−', () => segna(n - 1)), c, bottone('+', () => segna(n + 1))),
    el('div', 'due', bottone(t('no'), () => chiudi()), bottone(t('ogg.dividi'), () => { chiudi(); const casella = cx.arch.stato!.borsa.findIndex((x) => x?.uid === o.uid); if (casella >= 0) cx.invia({ t: 'dividi', casella, quanti: n }); }, 'forte')));
}

/** Le caselle dentro la finestra della borsa: ci si trascina l'oggetto, o si tocca e si sceglie. */
export function striscia(cx: Contesto, f: Finestre) {
  stile(); const vani = Array.from({ length: CASELLE * PAGINE }, (_, i) => { const n = vano(); n.dataset.veloce = String(i); n.addEventListener('click', () => scegli(i)); return n; });
  function scegli(casella: number) {
    const s = cx.arch.stato!, adesso = s.veloce?.[casella] ?? null, ids = [...new Set(s.borsa.flatMap((o) => (o && vaInVeloce(o.id) ? [o.id] : [])))], c = s.cavalcatura; if (c) ids.push(SELLA_VELOCE);
    const metti = (id: string | null) => { via(); cx.invia({ t: 'veloce', casella, id }); };
    const via = f.domanda(el('p', '', t('veloce.scegli')), ids.length ? el('div', 'vel-scegli scorre', ...ids.map((id) => { const b = el('button', '', figura(id), el('span', '', nomeDi(id)), id === SELLA_VELOCE ? null : el('small', '', effettoOggetto(voceCatalogo(id))), id === SELLA_VELOCE ? null : el('b', '', 'x' + quanti(cx, id))); b.addEventListener('click', () => metti(id)); return b; })) : el('p', 'spiega', t('veloce.niente')), el('div', 'due', bottone(t('finestra.chiudi'), () => via()), ...(adesso ? [bottone(t('veloce.svuota'), () => metti(null))] : [])));
  }
  const disegna = () => { const v = cx.arch.stato?.veloce; vani.forEach((k, i) => { riempi(cx, k, v?.[i] ?? null); scrivi(k.querySelector<HTMLElement>('.k')!, cx.tocco ? '' : i < CASELLE ? nomeTasto(cx.imp.tasti[`vel${i + 1}` as 'vel1']) : ''); }); };
  // sul telefono la borsa è già piena: un pulsante apre le caselle, grandi abbastanza per il dito
  if (cx.tocco) return { n: bottone(t('veloce.titolo'), () => { disegna(); const via = f.domanda(el('h4', '', t('veloce.titolo')), el('p', '', t('veloce.spiega_tocco')), el('div', 'file-v', ...vani), bottone(t('finestra.chiudi'), () => via())); }, 'apre-v'), disegna };
  const n = el('div', 'striscia-v', ...vani); n.title = t('veloce.spiega'); return { n, disegna };
}

export function creaVeloce(cx: Contesto, f: Finestre) {
  stile(); let pagina = 0, visto = '', borsaVista: unknown = null, barraVista: unknown = null;
  const fai = (i: number) => {
    const s = cx.arch.stato, id = s?.veloce?.[i]; if (!s || !id) return; pannello.classList.remove('si'); if (id === SELLA_VELOCE) return cx.invia({ t: 'sella' });
    const o = s.borsa.find((k) => k?.id === id && !k.bloccato); if (!o) return cx.avviso(t('veloce.finito', { nome: nomeDi(id) }), 'cattivo'); usa(cx, f, o);
  };
  const vani = Array.from({ length: CASELLE }, (_, i) => { const n = vano(); n.addEventListener('click', () => fai(pagina * CASELLE + i)); return n; }), giro = el('button', 'giro'), gruppo = el('div', 'veloce', ...vani, giro);
  const gira = () => { pagina = (pagina + 1) % PAGINE; visto = ''; }; giro.addEventListener('click', gira);
  const tutti = Array.from({ length: CASELLE * PAGINE }, (_, i) => { const n = vano(); n.addEventListener('click', () => fai(i)); return n; }), pannello = el('div', 'vel-pannello targa', ...tutti), apri = el('button', 'vel-apri'); let primo = '';
  apri.title = t('veloce.titolo'); apri.addEventListener('click', () => pannello.classList.toggle('si')); if (cx.tocco) window.addEventListener('pointerdown', (e) => { if (!(e.target as Element).closest?.('.vel-pannello,.vel-apri')) pannello.classList.remove('si'); }, true);
  cx.radice.querySelector('.azioni')!.append(gruppo, apri); cx.radice.querySelector('.hud')!.append(pannello);
  return {
    /** tasto della casella 0..3 della pagina che si vede */ premi: (i: number) => fai(pagina * CASELLE + i), gira, /** dritto a una pagina; falso se non c'è */ vai: (n: number) => { if (n >= PAGINE || !cx.arch.stato?.veloce?.some(Boolean)) return false; pagina = n; visto = ''; return true; },
    ogni() {
      const s = cx.arch.stato; if (!s || (visto && s.borsa === borsaVista && s.veloce === barraVista)) return; const v = s.veloce, ce = !!v?.some(Boolean); visto = 'si'; borsaVista = s.borsa; barraVista = v;   // lo stato nuovo arriva sempre con elenchi nuovi
      classe(gruppo, 'si', ce); classe(apri, 'si', ce); if (!ce) return pannello.classList.remove('si'); if (cx.tocco) { const id = v!.find((x) => x)!; if (id !== primo) { primo = id; apri.replaceChildren(figura(id)); } } if (cx.tocco) return tutti.forEach((n, i) => { n.hidden = !v![i]; riempi(cx, n, v![i] ?? null); });
      vani.forEach((n, i) => { riempi(cx, n, v![pagina * CASELLE + i] ?? null); scrivi(n.querySelector<HTMLElement>('.k')!, nomeTasto(cx.imp.tasti[`vel${i + 1}` as 'vel1'])); }); scrivi(giro, ROMANI[pagina]!); giro.title = t('tasto.pagina') + ' (' + (cx.imp.tasti.pagina ? nomeTasto(cx.imp.tasti.pagina) : t('tasti.maiusc') + '+1, 2') + ')';
    },
  };
}

/** Pozioni da sole sotto una soglia (docs/04.8): due corse nelle impostazioni. Il valore sta sul server, uguale su ogni dispositivo. */
export function soglie(cx: Contesto, corsa: (k: string, v: number, min: number, max: number, f: (v: number) => void) => HTMLElement): HTMLElement[] {
  const a = { vita: 0, mana: 0, ...cx.arch.stato?.autoPozioni }; let orologio = 0; const cambia = (k: 'vita' | 'mana') => (v: number) => { a[k] = Math.round(v * 100) / 100; clearTimeout(orologio); orologio = window.setTimeout(() => cx.invia({ t: 'autopozioni', ...a }), 350); };
  return [el('div', 'capo', el('span', '', t('pozioni.titolo'))), corsa('pozioni.vita', a.vita, 0, 0.9, cambia('vita')), corsa('pozioni.mana', a.mana, 0, 0.9, cambia('mana')), el('p', 'spiega', t('pozioni.spiega'))];
}
