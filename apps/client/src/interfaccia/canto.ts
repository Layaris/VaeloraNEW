// La barra di quello che si fa stando fermi: tornare al villaggio, rialzare un compagno, chiamare tutti a sé. Il tempo lo dice l'effetto mandato dal server.
import type { Contesto } from './contesto.ts';
import { classe, el, scrivi, t, variabile } from './dom.ts';
import { misure } from './misure.ts';

export const CANTI = ['ritorno', 'rialza', 'richiamo', 'segnalibro', 'carro'];
const FOGLIO = `
.canto{position:absolute;z-index:15;left:50%;bottom:170u;transform:translateX(-50%);width:300u;display:none;gap:4u;text-align:center;pointer-events:none}.canto.si{display:grid}
.canto span{font:600 18u Cinzel,serif;color:#fff0c8;text-shadow:0 1u 3u #000,0 0 6u #000}.canto>i{height:13u;border:2u solid #9a835a;background:#120d0ae0;box-shadow:0 0 0 1.5u #000}.canto>i i{display:block;height:100%;background:linear-gradient(#ffe7a4,#d9952f);transform-origin:0 50%;transform:scaleX(var(--v,0))}
.tocco .canto{bottom:auto;top:62%;left:43%;width:186u}.tocco .canto span{font-size:16u}.tocco.verticale .canto{top:55%;left:50%;width:230u}.con-finestra .canto,.vi.canta .azione{display:none}
.f-morte .morte{grid-template-columns:minmax(0,1fr)}.vi .morte .bt.grande{white-space:normal;width:100%;height:auto;min-height:44px;line-height:1.15}
.morte .chi-rialza{font-size:17u;color:#cdbf9f}.morte .chi-rialza.si{color:#9fe08a;font-weight:700}.morte .posto-lacrima:empty{display:none}`;
export function creaCanto(cx: Contesto) {
  if (!document.getElementById('stile-canto')) { const s = document.createElement('style'); s.id = 'stile-canto'; s.textContent = misure(FOGLIO); document.head.append(s); }
  const scritta = el('span'), pieno = el('i'), n = el('div', 'canto', scritta, el('i', '', pieno)); cx.radice.append(n);
  return { ogni() {
    const vivo = cx.arch.stato && cx.arch.stato.vita > 0 && CANTI.map((id) => [id, cx.arch.effettiMiei.get(id)] as const).find(([, e]) => e && e.finoA > cx.arch.ora); classe(n, 'si', !!vivo); classe(cx.radice, 'canta', !!vivo); if (!vivo) return;
    const [id, e] = vivo; scrivi(scritta, t('canto.' + id)); variabile(pieno, '--v', Math.min(1, 1 - (e!.finoA - cx.arch.ora) / (e!.durata || 1)).toFixed(3));
  } };
}
