// Il dialogo con una persona (docs/10.1): il suo emblema, una battuta alla volta, si può saltare; l'ultimo pulsante è la risposta di chi gioca e fa quello che dice.
import type { Comando } from '@vaelora/protocol';
import { testiMissione } from '@vaelora/shared';
import { bottone, classe, copia, el, haTesto, num, t } from '../dom.ts';
import { simbolo } from '../icone-oggetti.ts';
import { nomeTasto } from '../impostazioni.ts';
import { ritrattoPersona } from '../ritratti-persone.ts';
import { nomeOggetto, iconaDi } from '../oggetti-ui.ts';
import { pezziDi, premioDi, schedaScelta, sceltaPezzi } from './incarichi.ts';
import { FINESTRA_DI, parolePasso, titoloStoria, voceAdesso } from './storia.ts';
import type { Costruttore } from './telaio.ts';

const FOGLIO = `
.vi .f-dialogo{left:50%!important;top:auto!important;bottom:112u;transform:translateX(-50%);animation:sale .2s ease-out;max-height:none}.f-dialogo>header{cursor:default}@keyframes sale{from{opacity:0;transform:translate(-50%,14u)}}
.dialogo{display:grid;grid-template-columns:112u minmax(0,1fr);gap:4u 20u;align-items:start}.dialogo .volto{grid-row:1/4;width:112u;height:112u;border-radius:50%;filter:drop-shadow(0 4u 9u #000c)}.dialogo .volto canvas{width:100%;height:100%;display:block;border-radius:50%}
.dialogo .di-che{display:flex;align-items:center;gap:14u;font:600 15.5u Cinzel,serif;color:#d9b56a}.dialogo .di-che small{display:flex;gap:7u}.dialogo .di-che small i{width:8u;height:8u;transform:rotate(45deg);border:1u solid #8a6a34;background:#1a120b}.dialogo .di-che small i.si{background:#ffcf5a;border-color:#ffe9b0}
.vi .dialogo .battuta{margin:0;min-height:56u;font-size:21u;line-height:1.3;color:#f6ecd4;cursor:pointer;animation:battuta .22s ease-out}@keyframes battuta{from{opacity:0}}
.dialogo .compiti{display:flex;flex-wrap:wrap;gap:3u 16u;font-size:16u;color:#cdbf9f;min-height:24u}.dialogo .compiti span{display:flex;align-items:center;gap:6u}.dialogo .compiti .ic{width:14u;height:14u;flex:none;transform:rotate(90deg)}.dialogo .compiti.premio-d{color:#ffd98a;font-weight:700}.dialogo .compiti.premio-d .ic{transform:none}.dialogo .compiti.premio-d span .ic{width:19u;height:19u}
.dialogo .premio-d{align-items:center;gap:6u 14u;padding:0;border:0;background:none}.dialogo .premio-d .premio-o{width:46u;height:46u}.dialogo .compiti.premio-d .premio-o .ic{width:40u;height:40u}.dialogo .compiti.premio-d .aur .ic{width:22u;height:22u}.dialogo .premio-d small{color:#b3a585;font-weight:400}.dialogo .risposte{grid-column:1/3;display:flex;gap:9u;margin-top:9u}.dialogo .risposte .bt{min-height:42u;font-size:17u!important;flex:1;min-width:0}.dialogo .risposte .bt.forte{flex:1.7;white-space:normal}.dialogo .risposte .bt b{margin-left:9u;font:700 14u 'Alegreya Sans',sans-serif;color:#e8c98a}
.vi.tocco .f-dialogo{inset:auto 0 0 0!important;margin:0 auto;transform:none;animation:none;width:auto;max-width:none;padding-top:9u}.vi.tocco .f-dialogo>header{background-image:var(--t-fregio)!important}.vi.tocco .f-dialogo>header h3{opacity:1!important}.tocco .f-dialogo .chiudi{top:0;right:0}.vi.tocco .f-dialogo .corpo>*{max-width:720u}
.tocco .dialogo{grid-template-columns:76u minmax(0,1fr);gap:3u 14u}.tocco .dialogo .volto{width:76u;height:76u}.vi.tocco .dialogo .battuta{font-size:18u;min-height:47u}.tocco .dialogo .risposte .bt{min-height:max(44px,44u);font-size:16u!important}.tocco .dialogo .compiti{font-size:15u;min-height:20u}.tocco .dialogo .risposte{margin-top:5u}
.verticale .dialogo .volto{grid-row:1/3}.vi.verticale .dialogo .battuta{min-height:94u}.verticale .dialogo .compiti{grid-column:1/3;display:grid;min-height:42u;align-content:center}.verticale .dialogo .compiti.premio-d{display:flex;gap:6u 10u}.verticale .dialogo .risposte{flex-wrap:wrap}.verticale .dialogo .risposte .bt.forte{flex:1 1 100%;order:-1}
.dialogo.a-scelta .volto{grid-row:1/5}.verticale .dialogo.a-scelta .volto{grid-row:1/3}.verticale .dialogo>.scheda-p{grid-column:1/3}.tocco .dialogo>.scheda-p{min-height:max(47u,44px)}
.tocco:not(.verticale) .dialogo .scheda-p.vuota,.tocco:not(.verticale) .dialogo.col-pezzo .battuta{display:none}.tocco:not(.verticale) .dialogo.a-scelta .volto{grid-row:1/4}.tocco:not(.verticale) .dialogo.col-pezzo .compiti{order:1}.tocco:not(.verticale) .dialogo.col-pezzo .risposte{order:2}
.tocco:not(.verticale) .dialogo .scheda-p.intera{max-height:calc(100vh - 232u)}.tocco:not(.verticale) .aperta-p :is(.esp-p,.pezzo-p .premio-o){display:none}.tocco:not(.verticale) .aperta-p .pezzo-p{min-height:44px;align-content:center}.tocco:not(.verticale) .aperta-p .scheda .miniatura{width:34u;height:34u}.tocco:not(.verticale) .dialogo .scheda-p.intera .scheda{grid-template-columns:1fr 1fr;column-gap:22u}.tocco:not(.verticale) .dialogo .scheda-p.intera .scheda>:is(.testa,p){grid-column:1/3}
@media(prefers-reduced-motion:reduce){.vi .f-dialogo,.vi .dialogo .battuta{animation:none}}`;
const stile = () => { if (document.getElementById('stile-dialogo')) return; const s = document.createElement('style'); s.id = 'stile-dialogo'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };
/** che cosa dice: le battute, la risposta di chi gioca, il comando */ const PARTI = { da: ['inizio', 'si', 'prendi'], parla: ['mezzo', 'mezzo_si', 'parla'], a: ['fine', 'grazie', 'consegna'] } as const;
/** il passo che si fa proprio da chi sta parlando: accettata la missione si apre la sua finestra */ const DA_LUI: Record<string, string> = { capitano: 'caccia', fabbro: 'grado', maestro_vie: 'via', stalliere: 'prestito' };

/** quante volte si è passati a salutare */ const visite = new Map<string, number>();

/** dato: la persona */
export const dialogo: Costruttore = (cx, f, chi = 'capitano') => {
  stile(); const suo = voceAdesso(cx.arch, chi), nodo = el('div', 'dialogo');
  const base = suo ? testiMissione(suo.q.id) + '.' : '', [parte, risposta, azione] = PARTI[suo?.che ?? 'da'], battute: string[] = []; if (suo) for (let i = 1; haTesto(`${base}${parte}.${i}`); i++) battute.push(t(`${base}${parte}.${i}`));
  /** niente da chiedere: saluta, ogni volta con una battuta diversa */ const volte = (visite.get(chi) ?? -1) + 1, quante = haTesto(`storia.saluto.${chi}.2`) ? 2 : 1, saluto = haTesto(`storia.saluto.${chi}.1`) ? t(`storia.saluto.${chi}.${(volte % quante) + 1}`) : t('storia.niente'); if (!suo) visite.set(chi, volte);
  let n = 0, mandato = false, accettata = false; const ultima = () => n >= battute.length - 1;
  const altrove = () => { cx.chiudi('dialogo'); if (FINESTRA_DI[chi]) cx.apri(...FINESTRA_DI[chi]!); };
  /** la sua finestra di mestiere; chi non ne ha una non ha il pulsante */ const altro = () => !!FINESTRA_DI[chi] && bottone(t('storia.vai_a.' + chi), altrove);
  /** accettata: se un passo si fa qui da lui, si apre la sua finestra. Si aspettano la risposta e lo stato nuovo, in qualunque ordine arrivino */
  function poi() { if (!accettata || !suo || !nodo.isConnected) return; const m = cx.arch.stato?.missioni?.find((k) => k.id === suo.q.id); if (!m) return; accettata = false; const i = suo.q.passi.findIndex((p) => p.fai === DA_LUI[chi]); if (i >= 0 && m.passi[i]!.fatti < m.passi[i]!.quanti) altrove(); else cx.chiudi('dialogo'); }
  /** più pezzi in premio: si sceglie quale prima di rispondere */ const pezzi = suo?.che === 'a' ? pezziDi(cx, suo.q) : [], daScegliere = pezzi.length > 1; let scelto = -1, intera = false;
  function rispondi() {
    if (!suo) return altrove(); if (mandato) return; if (daScegliere && scelto < 0) return; const scelta = daScegliere ? cx.arch.stato?.missioni?.find((k) => k.id === suo.q.id)?.scelte?.[scelto] : undefined; f.nascondiScheda(); mandato = true; disegna();
    cx.operazione((op) => ({ t: 'missione', op, id: suo.q.id, azione, ...(scelta && { scelta }) }) as Comando, (e) => {
      if (!e.ok) { mandato = false; if (nodo.isConnected) disegna(); return; } if (azione === 'prendi') { accettata = true; return poi(); } if (nodo.isConnected) cx.chiudi('dialogo'); if (azione !== 'consegna') return;
      cx.avviso(t(suo.q.numero ? 'storia.fatta' : 'incarichi.fatta', { nome: titoloStoria(suo.q) }), 'buono'); const d = (e.dati ?? {}) as { esperienza?: number; aurei?: number; puntiAbilita?: number; titolo?: string };
      if (d.puntiAbilita) cx.avviso(t('storia.premio', { n: d.puntiAbilita }), 'buono'); if (d.titolo) cx.avviso(t('incarichi.titolo_nuovo', { nome: t('titolo.' + d.titolo) }), 'buono'); if (d.esperienza || d.aurei) cx.avviso([d.esperienza && t('incarichi.premio', { e: num(d.esperienza) }), d.aurei && t('incarichi.premio_aurei', { n: num(d.aurei) })].filter(Boolean).join(' · '), 'buono');
    });
  }
  const avanti = () => { if (!suo || ultima()) return rispondi(); n++; disegna(); };
  function disegna() {
    const volto = el('div', 'volto', copia(ritrattoPersona(chi))); if (!suo) return nodo.replaceChildren(volto, el('p', 'battuta', saluto), el('div', 'risposte', FINESTRA_DI[chi] ? bottone(t('storia.vai_a.' + chi), altrove, 'forte') : bottone(t('storia.indietro'), () => cx.chiudi('dialogo'), 'forte')));
    const fine = ultima(), testo = el('p', 'battuta', battute[n] ?? ''); testo.addEventListener('click', () => { if (!ultima()) avanti(); }); if (scelto >= 0) testo.style.animation = 'none';
    const compiti = suo.che === 'a' && fine ? premioDi(cx, f, suo.q, daScegliere) : el('div', 'compiti', ...(fine && suo.che === 'da' ? suo.q.passi.map((p) => el('span', '', copia(simbolo('freccia', 32)), parolePasso(p))) : [])); if (suo.che === 'a' && fine) { compiti.classList.add('compiti', 'premio-d'); if (daScegliere) compiti.append(sceltaPezzi(cx, f, pezzi, scelto, (i) => { scelto = i; disegna(); })); } const manca = fine && daScegliere && scelto < 0, scheda = fine && daScegliere && schedaScelta(cx, pezzi[scelto], intera, () => { intera = !intera; disegna(); }); classe(nodo, 'a-scelta', !!scheda); classe(nodo, 'col-pezzo', !!scheda && scelto >= 0); classe(nodo, 'aperta-p', !!scheda && scelto >= 0 && intera);
    const forte = bottone(manca ? t('missioni.scegli_pezzo') : fine ? t(base + risposta) : t('storia.avanti'), avanti, 'forte'); if (!cx.tocco && !manca) forte.append(el('b', '', nomeTasto(cx.imp.tasti.interagisci))); forte.disabled = mandato || manca; classe(forte, 'attesa', mandato); classe(forte, 'manca', manca);
    nodo.replaceChildren(volto, el('div', 'di-che', el('span', '', titoloStoria(suo.q)), el('small', '', ...battute.map((_, i) => el('i', i <= n ? 'si' : '')))), testo, compiti, ...(scheda ? [scheda] : []), el('div', 'risposte', altro(), fine ? (suo.che === 'da' && bottone(t('storia.indietro'), () => cx.chiudi('dialogo'))) : bottone(t('storia.salta'), () => { n = battute.length - 1; disegna(); }), forte));
  }
  // il tasto per parlare, spazio e invio vanno avanti: si ascolta prima della tastiera del gioco, che con gli stessi tasti salterebbe o parlerebbe di nuovo
  const tasto = (e: KeyboardEvent) => { if (!nodo.isConnected || document.activeElement instanceof HTMLInputElement) return; if (e.code !== cx.imp.tasti.interagisci && e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'NumpadEnter') return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) avanti(); };
  window.addEventListener('keydown', tasto, true); f.nascondiScheda(); disegna();
  return { titolo: t('png.' + chi), larga: 700, nodo, aggiorna(c) { if (c.has('missioni')) poi(); }, chiusa() { window.removeEventListener('keydown', tasto, true); } };
};
