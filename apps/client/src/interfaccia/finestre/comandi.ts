// TUTTI I TASTI, tasto H (docs/17.3): che cosa fa ogni tasto adesso, anche se è stato cambiato. Da qui si passa dai tasti classici a quelli moderni con un clic.
import { libroAcceso } from '@vaelora/shared';
import { bottone, el, t } from '../dom.ts';
import { nomeTasto, SCHEMI, type AzioneTasto, type Schema } from '../impostazioni.ts';
import type { Contesto } from '../contesto.ts';
import { misure } from '../misure.ts';
import type { Costruttore } from './telaio.ts';

const FOGLIO = `
.comandi-f{display:grid;gap:12u}.comandi-f .gruppi-c{columns:3;column-gap:26u}.comandi-f section{break-inside:avoid;margin:0 0 12u}.comandi-f .riga-c{display:grid;grid-template-columns:minmax(66u,auto) minmax(0,1fr);gap:9u;align-items:center;min-height:29u;font-size:16u;line-height:1.1;color:#e8dcc0}
.comandi-f .capo{margin-top:0}.comandi-f kbd{justify-self:start;min-width:28u;padding:3u 7u 4u;text-align:center;font:700 14u/1.1 'Alegreya Sans',sans-serif;font-variant-numeric:lining-nums;color:#ffe9b0;background:linear-gradient(#3a2d1c,#1b130b);border:1.5u solid #7d6236;border-bottom-width:3u;border-radius:4u;white-space:nowrap}
.comandi-f .fine-c{display:flex;flex-wrap:wrap;gap:8u;align-items:center}.comandi-f .fine-c .spiega{flex:1;margin:0;min-width:200u}`;
const stile = () => { if (document.getElementById('stile-comandi')) return; const s = document.createElement('style'); s.id = 'stile-comandi'; s.textContent = misure(FOGLIO); document.head.append(s); };
const GRUPPI: [string, AzioneTasto[]][] = [
  ['muoversi', ['avanti', 'corre', 'schiva', 'salta', 'passo', 'sella']],
  ['combattere', ['attacca', 'ab1', 'vita', 'mana', 'bersaglio', 'interagisci']],
  ['visuale', ['camSx', 'vicino', 'camSu', 'nomi']],
  ['finestre', ['personaggio', 'borsa', 'abilita', 'missioni', 'mappa', 'famiglio', 'creature', 'compagnia', 'amici', 'gruppo', 'aiuto']],
  ['parlare', ['chat', 'registro', 'gesti', 'silenzio']],
];
/** i tasti che si leggono insieme stanno in una riga sola */ const INSIEME: Partial<Record<AzioneTasto, [string, AzioneTasto[]]>> = { avanti: ['comandi.muoversi', ['avanti', 'sinistra', 'indietro', 'destra']], ab1: ['tasto.abilita', ['ab1', 'ab2', 'ab3', 'ab4', 'ab5', 'ab6']], camSx: ['comandi.gira', ['camSx', 'camDx']], vicino: ['comandi.rotella_t', ['vicino', 'lontano']], camSu: ['comandi.alza', ['camSu', 'camGiu']] };
/** quello che fa il mouse non si cambia */ const MOUSE = ['sinistro', 'destro', 'rotella', 'dividi', 'mostra'] as const;
/** la scelta tra i due elenchi, uguale qui e nelle Impostazioni */
export const sceltaSchema = (cx: Contesto, dopo: () => void) => el('div', 'scelta', ...(Object.keys(SCHEMI) as Schema[]).map((k) => bottone(t('imp.schema_' + k), () => { cx.imp.schema = k; cx.imp.tasti = { ...SCHEMI[k] }; cx.applica(); dopo(); }, cx.imp.schema === k ? 'si' : '')));

export const comandi: Costruttore = (cx) => {
  stile(); const nodo = el('div', 'comandi-f'), riga = (tasto: string, che: string) => el('div', 'riga-c', el('kbd', '', tasto), el('span', '', che));
  function disegna() {
    const T = cx.imp.tasti; nodo.replaceChildren(sceltaSchema(cx, disegna), el('div', 'gruppi-c',
      ...GRUPPI.map(([k, voci]) => el('section', '', el('div', 'capo', el('span', '', t('comandi.' + k))), ...voci.filter((a) => T[a] && (a !== 'creature' || libroAcceso())).map((a) => { const g = INSIEME[a]; return g ? riga(g[1].map((x) => nomeTasto(T[x])).join(' '), t(g[0])) : riga(nomeTasto(T[a]), t('tasto.' + a)); }))),
      el('section', '', el('div', 'capo', el('span', '', t('comandi.barra'))), riga(['vel1', 'vel2', 'vel3', 'vel4'].map((a) => nomeTasto(T[a as AzioneTasto])).join(' '), t('comandi.veloci')), riga(T.pagina ? nomeTasto(T.pagina) : `${t('tasti.maiusc')}+1, 2`, t('tasto.pagina'))),
      el('section', '', el('div', 'capo', el('span', '', t('comandi.mouse'))), ...MOUSE.map((k) => riga(t('comandi.' + k), t(`comandi.${k}_t`))))),
      el('div', 'fine-c', el('p', 'spiega', t('comandi.cambia')), bottone(t('finestra.impostazioni'), () => { cx.chiudi('comandi'); cx.apri('impostazioni'); })));
  }
  disegna(); return { titolo: t('finestra.comandi'), larga: 900, nodo, aggiorna() { /* cambia solo con un clic */ } };
};
