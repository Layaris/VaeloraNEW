// La guerra tra due Compagnie (docs/12.5) dentro il riquadro delle Tre Torri: stesso campo e stessi colori, altre regole. Qui solo quello che cambia: nomi, che cosa si conta, che cosa conviene fare. Il resto è in guerra.ts.
import type { FattoGuerra, Squadra, StatoGuerra, StatoSfida } from '@vaelora/protocol';
import { torri as L } from '@vaelora/mappe';
import { MODI_GUERRA } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { classe, copia, el, num, scrivi, t, variabile } from '../dom.ts';
import { disegnaStendardo } from '../stendardo.ts';
import { minuti } from './cripta.ts';

const DUE = [0, 1] as const, /** la torre di mezzo fa da Focolare */ FOCOLARE = 2;
export const FOGLIO_SFIDA = `
.riq-guerra.di-sfida .torri{display:none}.riq-guerra .sfida-r{display:none}.riq-guerra.di-sfida .sfida-r{display:grid;gap:5k}.sfida-r .chi-contro{display:grid;grid-template-columns:1fr auto 1fr;gap:6k;align-items:center;font-weight:700;font-size:15.5k}.sfida-r .chi-contro span{display:flex;align-items:center;gap:5k;min-width:0;white-space:nowrap}.sfida-r .chi-contro span:last-child{flex-direction:row-reverse}.sfida-r .chi-contro em{font-style:normal;color:#e4cf9c;font-size:14.5k;text-align:center}.sfida-r .chi-contro canvas{height:22k;width:auto;flex:none}
.sfida-r .st{display:grid;grid-template-columns:1fr 1fr;gap:5k}.sfida-r .st div{padding:3k 6k;border:1.5k solid #57482f;outline:1k solid #000;background:#0e0a08;font-size:14.5k;font-weight:700;line-height:1.2;min-width:0}.sfida-r .st div.tolto{border-color:#ff6a50}.sfida-r .st small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14k;font-weight:500;color:#e4cf9c}
.sfida-r .turno{font-size:15k;color:#e4cf9c;font-weight:700}.sfida-r .va.sola::before{display:none}.sfida-r .va.sola i{width:100%;left:0;right:auto;transform-origin:0 0}.tocco .sfida-r{gap:3u}.tocco .sfida-r .chi-contro{font-size:14u}.tocco .sfida-r .chi-contro em{font-size:14u}.tocco .sfida-r .chi-contro canvas{height:17u}.tocco .sfida-r .st{gap:3u}.tocco .sfida-r .st div{font-size:14u;padding:2u 4u}.tocco .sfida-r .turno{font-size:14u}`;

export const nomeSfida = (s: StatoSfida | { nomi: StatoSfida['nomi'] } | undefined, q: Squadra): string | null => s?.nomi[q].nome ?? null;
export const nomeModo = (s: { modo: string }) => t('compagnia.modo.' + s.modo);
/** alla fine, sotto ai punti: che cosa si contava */ export const contava = (modo: string) => t('guerra.c.conta.' + modo);
const metri = (d: number) => num(Math.max(5, Math.round(d / 5) * 5)), posto = (s: Squadra) => ({ x: s ? 62 : -62, z: 0 });

export function creaRiquadroSfida(cx: Contesto) {
  const nodo = el('div', 'sfida-r'); let com = '', parti: { st?: HTMLElement[]; barra?: HTMLElement; turno?: HTMLElement } = {};
  function monta(s: StatoSfida) {
    const b = (q: Squadra) => copia(disegnaStendardo(s.nomi[q].stendardo, 48), ''), barra = el('i', 'a'), turno = el('p', 'turno'), st = DUE.map(() => el('div')); parti = { barra, turno, st };
    nodo.replaceChildren(el('div', 'chi-contro', el('span', 'sq-0', b(0), s.nomi[0].sigla), el('em', '', nomeModo(s)), el('span', 'sq-1', b(1), s.nomi[1].sigla)), ...(s.modo === 'stendardo' ? [el('div', 'st', ...st)] : s.modo === 'assedio' ? [turno, el('div', 'va sola', barra)] : [turno]));
  }
  return {
    nodo,
    disegna(g: StatoGuerra, mia: Squadra | null) {
      const s = g.sfida; if (!s) return; const k = JSON.stringify([s.modo, s.nomi]); if (k !== com) { com = k; monta(s); }
      if (s.stendardi) DUE.forEach((q) => { const v = s.stendardi![q], n = parti.st![q]!, chi = v.chi !== undefined ? cx.arch.enti.get(v.chi)?.e.nome ?? (v.chi === cx.arch.io ? cx.arch.stato?.nome : '') ?? '' : '', dove = v.casa ? t('guerra.c.a_casa') : v.chi !== undefined ? t('guerra.c.in_mano', { nome: chi || t('guerra.c.uno') }) : t('guerra.c.a_terra'), testo = t(q === mia ? 'guerra.c.nostro' : 'guerra.c.loro'); if (n.dataset.k !== testo + dove) { n.dataset.k = testo + dove; n.replaceChildren(testo, el('small', '', dove)); } classe(n, 'tolto', !v.casa); classe(n, 'sq-' + q, true); });
      else if (s.assedio) { const a = s.assedio, T = g.torri[FOCOLARE]!, quanto = (1 + T.v * (a.attacca ? -1 : 1)) / 2; variabile(parti.barra!, '--v', (a.pausa ? 0 : quanto).toFixed(2)); classe(parti.barra!, 'a', a.attacca === 0); classe(parti.barra!, 'b', a.attacca === 1); scrivi(parti.turno!, a.pausa ? t('guerra.c.pausa', { tempo: minuti(a.fine - cx.arch.ora) }) : t(a.attacca === mia ? 'guerra.c.attacca_noi' : 'guerra.c.attacca_loro', { n: a.turno + 1, tempo: minuti(a.fine - cx.arch.ora) }) + (a.presi[0] !== null && a.turno === 1 ? ' · ' + t('guerra.c.da_battere', { tempo: minuti(a.presi[0]) }) : '')); }
      else scrivi(parti.turno!, s.modo === 'arena' ? t('guerra.c.primi', { n: s.misura }) : t('guerra.c.piu_punti'));
    },
  };
}
/** che cosa conviene fare adesso */
export function consiglioSfida(cx: Contesto, g: StatoGuerra, io: { x: number; z: number }, mia: Squadra): string {
  const s = g.sfida!, loro: Squadra = mia ? 0 : 1, lontano = (q: { x: number; z: number }) => Math.hypot(q.x - io.x, q.z - io.z); if (g.fase === 'attesa') return t('guerra.c.fai.attesa.' + s.modo, { n: s.misura }); if (g.fase === 'fine') return t('guerra.c.fai.fine');
  if (s.stendardi) { const N = s.stendardi[mia], A = s.stendardi[loro]; if (A.chi === cx.arch.io) return N.casa ? t('guerra.c.fai.porta', { m: metri(lontano(posto(mia))) }) : t('guerra.c.fai.porta_aspetta'); if (!N.casa) return t(N.chi === undefined ? 'guerra.c.fai.riprendi' : 'guerra.c.fai.insegui', { m: metri(lontano(N)) }); return A.chi !== undefined ? t('guerra.c.fai.scorta', { m: metri(lontano(A)) }) : t('guerra.c.fai.ruba', { m: metri(lontano(A)) }); }
  if (s.assedio) { const a = s.assedio, T = L.TORRI[FOCOLARE]!, d = lontano(T); if (a.pausa) return t(a.attacca === mia ? 'guerra.c.fai.tra_poco_attacchi' : 'guerra.c.fai.tra_poco_difendi'); const qui = d <= 8; return t(a.attacca === mia ? (qui ? 'guerra.c.fai.resta' : 'guerra.c.fai.prendi') : qui ? 'guerra.c.fai.tieni' : 'guerra.c.fai.difendi', { m: metri(d) }); }
  const mancano = s.misura - g.punti[mia]; return s.modo === 'arena' && mancano <= 5 ? t('guerra.c.fai.quasi', { n: mancano }) : t('guerra.c.fai.' + s.modo);
}
/** la frase di un fatto, e se per noi è bello */
export function fraseSfida(q: FattoGuerra, mia: Squadra | null, s: StatoSfida | undefined): { testo: string; bene: boolean; grande?: string } | null {
  if (q.cosa === 'cambio') return { testo: t('guerra.c.fatto.cambio'), bene: true, grande: t('guerra.c.fatto.cambio_g') };
  if (q.cosa === 'turno') { const noi = q.squadra === mia; return { testo: t(noi ? 'guerra.c.fai.prendi_corto' : 'guerra.c.fai.difendi_corto'), bene: noi, grande: t(noi ? 'guerra.c.fatto.attaccate' : 'guerra.c.fatto.difendete') }; }
  if (q.cosa !== 'stendardo') return null; const noi = q.squadra === mia; return { testo: t(`guerra.c.fatto.${q.come}${q.come === 'tornato' ? (q.nome ? '_da' : '') : ''}_${noi ? 'noi' : 'loro'}`, { nome: q.nome ?? '', squadra: s?.nomi[q.squadra].nome ?? '' }), bene: q.come === 'caduto' ? !noi : noi, ...(q.come === 'portato' && { grande: t(noi ? 'guerra.c.fatto.punto_noi' : 'guerra.c.fatto.punto_loro') }) };
}
/** i segni sulle carte: gli stendardi, o il Focolare */
export const puntiSfida = (s: StatoSfida): { x: number; z: number; di: Squadra | null; nome: string }[] => (s.stendardi ? DUE.map((q) => ({ x: s.stendardi![q].x, z: s.stendardi![q].z, di: q as Squadra, nome: t('guerra.c.stendardo_di', { nome: s.nomi[q].nome }) })) : s.assedio ? [{ x: L.TORRI[FOCOLARE]!.x, z: L.TORRI[FOCOLARE]!.z, di: null, nome: t('guerra.c.focolare') }] : []);
export const minutiDi = (modo: string, misura: number) => (modo === 'campo' ? misura : modo === 'assedio' ? misura * 2 + 1 : MODI_GUERRA.find((m) => m.id === modo)!.minuti!);
