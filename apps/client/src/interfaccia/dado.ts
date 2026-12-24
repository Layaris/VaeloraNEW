// Il dado del gruppo: un oggetto raro è a terra, ognuno dice se gli serve. 20 secondi, uno alla volta.
import type { Evento } from '@vaelora/protocol';
import type { Contesto } from './contesto.ts';
import { bottone, el, t, variabile } from './dom.ts';
import { pezzo } from './finestre/borsa.ts';
import { nomeOggetto, schedaOggetto } from './oggetti-ui.ts';
import type { Finestre } from './finestre/telaio.ts';

type Tiro = Extract<Evento, { t: 'dado' }>;
export function creaDado(cx: Contesto, hud: HTMLElement, f: Finestre) {
  const n = el('div', 'dado targa'), fila: Tiro[] = []; let ora: Tiro | null = null, durata = 20; hud.append(n);
  function mostra() {
    ora = fila.shift() ?? null; n.classList.toggle('si', !!ora); if (!ora) return; const d = ora, dico = (scelta: 'serve' | 'vorrei' | 'passo') => () => { cx.invia({ t: 'dado', id: d.id, scelta }); mostra(); }, serve = bottone(t('dado.serve'), dico('serve'), 'forte'), q = pezzo(d.oggetto); serve.disabled = !d.serve; durata = Math.max(1, d.finoA - cx.arch.ora); f.suggerisci(q, () => schedaOggetto(d.oggetto, cx.arch.stato));
    n.replaceChildren(q, el('div', 'chi', el('span', '', nomeOggetto(d.oggetto)), el('div', 'tempo', el('i')), el('div', 'due', serve, bottone(t('dado.vorrei'), dico('vorrei')), bottone(t('dado.passo'), dico('passo')))));
  }
  return {
    evento(e: Evento) {
      if (e.t === 'benvenuto') { fila.length = 0; mostra(); } // rientrando il server rimanda i dadi ancora aperti
      else if (e.t === 'dado') { if (ora?.id === e.id || fila.some((d) => d.id === e.id)) return; fila.push(e); if (!ora) mostra(); }
      else if (e.t === 'dado_esito') { if (ora?.id === e.id) mostra(); const i = fila.findIndex((d) => d.id === e.id); if (i >= 0) fila.splice(i, 1); const v = e.tiri.find((k) => k.chi === e.vince); cx.avviso(v ? t('dado.vince', { nome: v.nome, oggetto: nomeOggetto(e.oggetto), n: v.tiro }) : t('dado.nessuno', { oggetto: nomeOggetto(e.oggetto) }), e.vince === cx.arch.io ? 'buono' : 'normale'); }
    },
    aggiorna() { if (!ora) return; const r = ora.finoA - cx.arch.ora; if (r <= 0) return mostra(); variabile(n, '--v', (r / durata).toFixed(2)); },
  };
}
