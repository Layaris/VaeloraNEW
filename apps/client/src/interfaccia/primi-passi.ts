// I primi passi: chi entra per la prima volta legge un comando alla volta (muoversi, seguire la missione, colpire, bere, usare la prima abilità), e la riga sparisce appena l'ha fatto. Niente finestre e niente pause: si gioca intanto.
import type { AzioneGioco, VistaMondo } from '../contratti.ts';
import type { Contesto } from './contesto.ts';
import { copia, el, t } from './dom.ts';
import { simbolo } from './icone-oggetti.ts';
import { nomeTasto } from './impostazioni.ts';

const CHIAVE = 'vaelora.primi-passi', PASSI = ['muovi', 'segui', 'colpisci', 'bevi', 'abilita'] as const;
type Passo = (typeof PASSI)[number];
/** fino a questo livello si aiuta (la prima abilità arriva più tardi, e si spiega quando arriva); metri da un mostro perché serva dire come si colpisce; quota di vita sotto cui si dice come si beve; secondi in cui "fatto" resta acceso prima del passo dopo; metri da fare perché "muoversi" sia imparato */
const FINO_AL = 2, ABILITA_AL = 7, NEMICO = 14, POCA_VITA = 0.6, RESTA = 0.9, CAMMINO = 3;

export function creaPrimiPassi(cx: Contesto) {
  let fatti: Set<string>; try { fatti = new Set((localStorage.getItem(CHIAVE) ?? '').split(',')); } catch { fatti = new Set(); }
  const testo = el('span'), via = el('button', 'x', copia(simbolo('chiudi', 32))), nodo = el('div', 'primi-passi', el('i', 'segno', copia(simbolo('freccia', 40))), testo, via); via.title = t('passi.basta'); cx.radice.append(nodo);
  const salva = () => { try { localStorage.setItem(CHIAVE, [...fatti].filter(Boolean).join()); } catch { /* memoria vietata: la prossima volta si rileggono */ } };
  let ora: Passo | null = null, fine = 0, cammino = 0, ux = NaN, uz = NaN, lingua = '';
  const imparato = (p: Passo) => { if (fatti.has(p)) return; fatti.add(p); salva(); if (ora === p) { fine = performance.now() / 1000 + RESTA; nodo.classList.add('fatto'); } };
  via.addEventListener('click', () => { for (const p of PASSI) fatti.add(p); salva(); fine = 0; });
  const parole = (p: Passo) => { const k = cx.imp.tasti; return t(`passi.${p}${cx.tocco ? '_tocco' : (p === 'muovi' && k.camSx) || (p === 'colpisci' && k.attacca) ? '_tasti' : ''}`, { attacca: nomeTasto(k.attacca), gira_sx: nomeTasto(k.camSx), gira_dx: nomeTasto(k.camDx), su: nomeTasto(k.avanti), sinistra: nomeTasto(k.sinistra), giu: nomeTasto(k.indietro), destra: nomeTasto(k.destra), vita: nomeTasto(k.vita), uno: nomeTasto(k[`ab${Math.max(0, cx.arch.stato?.barra.findIndex((q) => !!q) ?? 0) + 1}` as 'ab1']) }); };
  return {
    /** quello che chi gioca ha appena fatto */
    azione(a: AzioneGioco) { if (a.a === 'vai') imparato('segui'); else if (a.a === 'attacca' && a.premuto) imparato('colpisci'); else if (a.a === 'pozione') imparato('bevi'); else if (a.a === 'abilita' && cx.arch.stato?.barra[a.casella]) imparato('abilita'); },
    ogni(v: VistaMondo) {
      const s = cx.arch.stato; if (!s) return; const io = v.io; if (Number.isFinite(ux)) { const d = Math.hypot(io.x - ux, io.z - uz); if (d < CAMMINO && (cammino += d) > CAMMINO) imparato('muovi'); } ux = io.x; uz = io.z;
      if (fine && performance.now() / 1000 < fine) return; if (fine) { fine = 0; ora = null; }
      const nemico = () => !cx.sicuro(io.x, io.z) && [...cx.arch.enti.values()].some((n) => n.e.tipo === 'mostro' && n.azione !== 'morto' && Math.hypot(n.x - io.x, n.z - io.z) < NEMICO);
      const serve = (p: Passo) => !fatti.has(p) && s.livello <= (p === 'abilita' ? ABILITA_AL : FINO_AL) && (p === 'colpisci' ? nemico() : p === 'abilita' ? s.barra.some((q) => !!q) && nemico() : p === 'bevi' ? s.vita > 0 && s.vita < s.vitaMax * POCA_VITA : true);
      const p = s.livello > ABILITA_AL || s.vita <= 0 ? null : ((['bevi', 'colpisci', 'abilita', 'muovi', 'segui'] as const).find(serve) ?? null), scritto = p ? parole(p) : '';
      if (p === ora && scritto === lingua) return; ora = p; lingua = scritto; testo.textContent = scritto; nodo.className = 'primi-passi' + (p ? ' si' : '');
    },
  };
}
