// I segnalibri (docs/07.7): la pagina accanto alla carta con i sei posti di questa mappa. Si segna dove si è, si dà un nome, ci si torna.
import type { Comando, Segnalibro } from '@vaelora/protocol';
import { DATI } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, copia, el, scrivi, t } from '../dom.ts';
import { iconaSegno } from '../segni.ts';
import type { Finestre } from './telaio.ts';

const R = DATI.regole.segnalibri, /** come nella simulazione */ NOME = 24;
const FOGLIO = `
.vi .legenda .linguette.tre{width:100%;padding:0;gap:3u}.vi .legenda .linguette.tre button{flex:1 1 auto;min-width:0;padding:0 2u;font-size:13u;letter-spacing:0}.vi.verticale .legenda .linguette.tre button{font-size:15u}
.segnalibri{display:grid;gap:6u}.segnalibri .spiega{margin:0;text-align:left}.segnalibri .quando{font-weight:700;color:#ffb98a}.segnalibri .quando.ora{color:#9fe08a}
.posto-s{display:grid;grid-template-columns:22u minmax(0,1fr) auto;align-items:center;gap:2u 8u;padding:5u 4u;border-bottom:1u solid #3a2f20}.posto-s canvas{width:20u;height:20u}.posto-s>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16u;font-weight:700;color:#f1e7d3}.posto-s.libero>span{color:#a89a7c;font-weight:500}.posto-s.libero canvas{filter:grayscale(1) brightness(.6)}
.vi .posto-s .bt{min-width:0;padding:0 12u}.posto-s .poi{grid-column:2/4;display:flex;gap:6u}.vi .posto-s .poi button{padding:0 2u;min-height:22u;font-size:14.5u;color:#d9b877;text-decoration:underline;text-underline-offset:3u}.tocco .posto-s .bt{min-height:44px;min-width:44px}.vi.tocco .posto-s .poi button{min-height:44px;min-width:44px;padding:0 8u}`;
/** serve alle linguette già all'apertura della mappa, non solo quando si guarda la pagina */ export const stile = () => { if (document.getElementById('stile-segnalibri')) return; const s = document.createElement('style'); s.id = 'stile-segnalibri'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };
/** i posti di questa mappa, vuoti compresi */ export const mieiPosti = (cx: Contesto): (Segnalibro | null)[] => Array.from({ length: R.perMappa }, (_, i) => cx.arch.stato?.segnalibri?.[cx.arch.mappa]?.[i] ?? null);
export const nomePosto = (s: Segnalibro, i: number) => s.nome || t('segnalibro.numero', { n: i + 1 });

export function segnalibri(cx: Contesto, f: Finestre): { nodo: HTMLElement; ogni(): void } {
  stile(); const quando = el('p', 'spiega quando'), manda = (azione: 'metti' | 'togli' | 'nome' | 'vai', quale: number, nome?: string) => cx.operazione((op) => ({ t: 'segnalibro', op, azione, quale, ...(nome !== undefined && { nome }) }) as Comando, (e) => { if (e.ok && azione === 'vai') cx.chiudi(); });
  function battezza(i: number, prima: string, azione: 'metti' | 'nome') {
    const c = el('input', 'nota-a'); c.maxLength = NOME; c.value = prima; c.placeholder = t('segnalibro.numero', { n: i + 1 }); const salva = () => { via(); manda(azione, i, c.value.trim()); };
    c.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') salva(); else if (e.key === 'Escape') via(); }); const via = f.domanda(el('p', '', t('segnalibro.come')), c, el('div', 'due', bottone(t('no'), () => via()), bottone(t('sociale.salva'), salva, 'forte'))); c.focus();
  }
  const righe = mieiPosti(cx).map((s, i) => {
    if (!s) return el('div', 'posto-s libero', copia(iconaSegno('posto')), el('span', '', t('segnalibro.libero')), bottone(t('segnalibro.segna'), () => battezza(i, '', 'metti')));
    const poco = (testo: string, fai: () => void) => { const b = el('button', '', testo); b.addEventListener('click', fai); return b; }, nome = nomePosto(s, i), n = el('span', '', nome); n.title = nome;
    return el('div', 'posto-s', copia(iconaSegno('posto')), n, bottone(t('segnalibro.torna'), () => manda('vai', i), 'forte'), el('div', 'poi', poco(t('segnalibro.rinomina'), () => battezza(i, s.nome, 'nome')), poco(t('segnalibro.togli'), () => f.chiedi(t('segnalibro.togli_sicuro', { nome }), t('segnalibro.togli'), () => manda('togli', i)))));
  });
  const ogni = () => { const r = Math.ceil((cx.arch.stato?.segnalibroA ?? 0) - cx.arch.ora), via = r <= 0; quando.className = 'spiega quando' + (via ? ' ora' : ''); scrivi(quando, via ? t('segnalibro.pronto') : t('segnalibro.tra', { t: `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}` })); }; ogni();
  return { nodo: el('div', 'segnalibri', el('p', 'spiega', t('segnalibro.spiega', { s: R.canto, m: R.attesaMinuti })), quando, ...righe), ogni };
}
