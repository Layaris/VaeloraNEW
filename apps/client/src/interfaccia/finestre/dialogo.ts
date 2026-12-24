// Il dialogo con una persona (docs/10.1): il suo emblema, una battuta alla volta, si può saltare; l'ultimo pulsante è la risposta di chi gioca e fa quello che dice.
import type { Comando } from '@vaelora/protocol';
import { vociStoria } from '@vaelora/shared';
import { bottone, classe, copia, el, haTesto, t } from '../dom.ts';
import { simbolo } from '../icone-oggetti.ts';
import { nomeTasto } from '../impostazioni.ts';
import { ritrattoPersona } from '../ritratti-persone.ts';
import { FINESTRA_DI, parlaPer, parolePasso, titoloStoria } from './storia.ts';
import type { Costruttore } from './telaio.ts';

const FOGLIO = `
.vi .f-dialogo{left:50%!important;top:auto!important;bottom:112u;transform:translateX(-50%);animation:sale .2s ease-out;max-height:none}.f-dialogo>header{cursor:default}@keyframes sale{from{opacity:0;transform:translate(-50%,14u)}}
.dialogo{display:grid;grid-template-columns:112u minmax(0,1fr);gap:4u 20u;align-items:start}.dialogo .volto{grid-row:1/4;width:112u;height:112u;border-radius:50%;filter:drop-shadow(0 4u 9u #000c)}.dialogo .volto canvas{width:100%;height:100%;display:block;border-radius:50%}
.dialogo .di-che{display:flex;justify-content:space-between;align-items:center;gap:12u;font:600 15.5u Cinzel,serif;color:#d9b56a}.dialogo .di-che small{display:flex;gap:7u;margin-right:4u}.dialogo .di-che small i{width:8u;height:8u;transform:rotate(45deg);border:1u solid #8a6a34;background:#1a120b}.dialogo .di-che small i.si{background:#ffcf5a;border-color:#ffe9b0}
.vi .dialogo .battuta{margin:0;min-height:56u;font-size:21u;line-height:1.3;color:#f6ecd4;cursor:pointer;animation:battuta .22s ease-out}@keyframes battuta{from{opacity:0}}
.dialogo .compiti{display:flex;flex-wrap:wrap;gap:3u 16u;font-size:16u;color:#cdbf9f;min-height:24u}.dialogo .compiti span{display:flex;align-items:center;gap:6u}.dialogo .compiti .ic{width:14u;height:14u;flex:none;transform:rotate(90deg)}.dialogo .compiti.premio-d{color:#ffd98a;font-weight:700}.dialogo .compiti.premio-d .ic{transform:none;width:19u;height:19u}
.dialogo .risposte{grid-column:1/3;display:flex;gap:9u;margin-top:9u}.dialogo .risposte .bt{min-height:42u;font-size:17u!important;flex:1;min-width:0}.dialogo .risposte .bt.forte{flex:1.7;white-space:normal}.dialogo .risposte .bt b{margin-left:9u;font:700 14u 'Alegreya Sans',sans-serif;color:#e8c98a}
.vi.tocco .f-dialogo{inset:auto 0 0 0!important;margin:0 auto;transform:none;animation:none;width:auto;max-width:none;padding-top:9u}.vi.tocco .f-dialogo>header{background-image:var(--t-fregio)!important}.vi.tocco .f-dialogo>header h3{opacity:1!important}.tocco .f-dialogo .chiudi{top:0;right:0}.vi.tocco .f-dialogo .corpo>*{max-width:720u}
.tocco .dialogo{grid-template-columns:76u minmax(0,1fr);gap:3u 14u}.tocco .dialogo .volto{width:76u;height:76u}.vi.tocco .dialogo .battuta{font-size:18u;min-height:47u}.tocco .dialogo .risposte .bt{min-height:max(44px,44u);font-size:16u!important}.tocco .dialogo .compiti{font-size:15u;min-height:20u}.tocco .dialogo .risposte{margin-top:5u}
.verticale .dialogo .volto{grid-row:1/3}.vi.verticale .dialogo .battuta{min-height:94u}.verticale .dialogo .compiti{grid-column:1/3;display:grid;min-height:42u;align-content:center}.verticale .dialogo .risposte{flex-wrap:wrap}.verticale .dialogo .risposte .bt.forte{flex:1 1 100%;order:-1}
@media(prefers-reduced-motion:reduce){.vi .f-dialogo,.vi .dialogo .battuta{animation:none}}`;
const stile = () => { if (document.getElementById('stile-dialogo')) return; const s = document.createElement('style'); s.id = 'stile-dialogo'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };
/** che cosa dice: le battute, la risposta di chi gioca, il comando */ const PARTI = { da: ['inizio', 'si', 'prendi'], parla: ['mezzo', 'mezzo_si', 'parla'], a: ['fine', 'grazie', 'consegna'] } as const;
/** il passo che si fa proprio da chi sta parlando: accettata la missione si apre la sua finestra */ const DA_LUI: Record<string, string> = { capitano: 'caccia', fabbro: 'grado', maestro_vie: 'via', stalliere: 'prestito' };

/** dato: la persona */
export const dialogo: Costruttore = (cx, f, chi = 'capitano') => {
  stile(); const s0 = cx.arch.stato, suo = s0 && parlaPer(s0, chi) ? vociStoria(s0) : undefined, nodo = el('div', 'dialogo');
  const base = suo ? `storia.${suo.q.id.slice(7)}.` : '', [parte, risposta, azione] = PARTI[suo?.che ?? 'da'], battute: string[] = []; if (suo) for (let i = 1; haTesto(`${base}${parte}.${i}`); i++) battute.push(t(`${base}${parte}.${i}`));
  let n = 0, mandato = false, accettata = false; const ultima = () => n >= battute.length - 1;
  const altrove = () => { cx.chiudi('dialogo'); cx.apri(...FINESTRA_DI[chi]!); };
  /** accettata: se un passo si fa qui da lui, si apre la sua finestra. Si aspettano la risposta e lo stato nuovo, in qualunque ordine arrivino */
  function poi() { if (!accettata || !suo || !nodo.isConnected) return; const m = cx.arch.stato?.missioni?.find((k) => k.id === suo.q.id); if (!m) return; accettata = false; const i = suo.q.passi.findIndex((p) => p.fai === DA_LUI[chi]); if (i >= 0 && m.passi[i]!.fatti < m.passi[i]!.quanti) altrove(); else cx.chiudi('dialogo'); }
  function rispondi() {
    if (!suo) return altrove(); if (mandato) return; mandato = true; disegna();
    cx.operazione((op) => ({ t: 'missione', op, id: suo.q.id, azione }) as Comando, (e) => {
      if (!e.ok) { mandato = false; if (nodo.isConnected) disegna(); return; } if (azione === 'prendi') { accettata = true; return poi(); } if (nodo.isConnected) cx.chiudi('dialogo'); if (azione !== 'consegna') return;
      cx.avviso(t('storia.fatta', { nome: titoloStoria(suo.q) }), 'buono'); const p = (e.dati as { puntiAbilita?: number } | undefined)?.puntiAbilita; if (p) cx.avviso(t('storia.premio', { n: p }), 'buono');
    });
  }
  const avanti = () => { if (!suo || ultima()) return rispondi(); n++; disegna(); };
  function disegna() {
    const volto = el('div', 'volto', copia(ritrattoPersona(chi))); if (!suo) return nodo.replaceChildren(volto, el('p', 'battuta', t('storia.niente')), el('div', 'risposte', bottone(t('storia.vai_a.' + chi), altrove, 'forte')));
    const fine = ultima(), testo = el('p', 'battuta', battute[n] ?? ''); testo.addEventListener('click', () => { if (!ultima()) avanti(); });
    const premio = suo.che === 'a' && suo.q.premio.puntiAbilita, compiti = el('div', 'compiti' + (premio ? ' premio-d' : ''), ...(!fine ? [] : premio ? [el('span', '', copia(simbolo('corona', 40)), t('storia.premio_atto'))] : suo.che === 'da' ? suo.q.passi.map((p) => el('span', '', copia(simbolo('freccia', 32)), parolePasso(p))) : []));
    const forte = bottone(fine ? t(base + risposta) : t('storia.avanti'), avanti, 'forte'); if (!cx.tocco) forte.append(el('b', '', nomeTasto(cx.imp.tasti.interagisci))); forte.disabled = mandato; classe(forte, 'attesa', mandato);
    nodo.replaceChildren(volto, el('div', 'di-che', el('span', '', titoloStoria(suo.q)), el('small', '', ...battute.map((_, i) => el('i', i <= n ? 'si' : '')))), testo, compiti, el('div', 'risposte', bottone(t('storia.vai_a.' + chi), altrove), fine ? (suo.che === 'da' && bottone(t('storia.indietro'), () => cx.chiudi('dialogo'))) : bottone(t('storia.salta'), () => { n = battute.length - 1; disegna(); }), forte));
  }
  // il tasto per parlare, spazio e invio vanno avanti: si ascolta prima della tastiera del gioco, che con gli stessi tasti salterebbe o parlerebbe di nuovo
  const tasto = (e: KeyboardEvent) => { if (!nodo.isConnected || document.activeElement instanceof HTMLInputElement) return; if (e.code !== cx.imp.tasti.interagisci && e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'NumpadEnter') return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) avanti(); };
  window.addEventListener('keydown', tasto, true); f.nascondiScheda(); disegna();
  return { titolo: t('png.' + chi), larga: 700, nodo, aggiorna(c) { if (c.has('missioni')) poi(); }, chiusa() { window.removeEventListener('keydown', tasto, true); } };
};
