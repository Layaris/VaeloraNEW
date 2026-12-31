// I servizi del Borgo che si pagano (docs/41): dove va il carro, che cosa dicono le stelle, i fuochi d'artificio. Prezzi e fermate vengono da dati/villaggio.json: se uno è spento la sua finestra non si apre.
import type { Comando } from '@vaelora/protocol';
import { FERMATE, FUOCHI, prezzoServizio, servizioAcceso, VILLAGGIO as V, type Fermata } from '@vaelora/shared';
import { carta } from '../carta.ts';
import { bottone, copia, el, num, t } from '../dom.ts';
import { iconaOggetto } from '../icone-oggetti.ts';
import { misure } from '../misure.ts';
import { tela } from '../pennello.ts';
import { ritrattoPersona } from '../ritratti-persone.ts';
import type { Contesto } from '../contesto.ts';
import type { Costruttore, Finestre } from './telaio.ts';

const FOGLIO = `
.servizio{display:grid;gap:10u}.servizio .dice{display:grid;grid-template-columns:78u minmax(0,1fr);gap:14u;align-items:center}.servizio .dice canvas{width:78u;height:78u;display:block;border-radius:50%}.servizio .dice p{margin:0;font-size:18u;line-height:1.3;color:#f6ecd4}
.servizio .tasca{display:flex;align-items:center;justify-content:space-between;gap:12u;min-height:30u}.servizio .tasca .no{color:var(--giu);font-size:16u}
.servizio.carretto{grid-template-columns:minmax(0,1fr) auto}.carretto .fermate{grid-column:1/3}.carretto .tasca{flex-direction:column;align-items:flex-end;justify-content:center;gap:2u}.verticale .servizio.carretto{grid-template-columns:minmax(0,1fr)}.verticale .carretto .fermate{grid-column:auto}.verticale .carretto .tasca{flex-direction:row;justify-content:space-between}
.fermate{display:grid;gap:7u;grid-template-columns:repeat(2,minmax(0,1fr))}.fermata{display:grid;grid-template-columns:92u minmax(0,1fr);gap:4u 11u;padding:7u;border:1.5u solid #57482f;background:linear-gradient(#2c231a,#15100c);align-items:center}.fermata>canvas{grid-row:1/3;width:92u;height:92u;border:1.5u solid #8a6a34;display:block}
.fermata .chi{display:grid;gap:1u;align-self:end}.fermata .chi b{font:600 17u Cinzel,serif;color:#f2d79a;line-height:1.1}.fermata .chi small{color:#bfb08f;font-size:14.5u}.fermata .chi small.no{color:var(--giu)}.fermata .paga{display:flex;align-items:center;gap:8u;align-self:start}.fermata .prezzo{display:flex;align-items:center;gap:5u;color:#ffdf8a;font-weight:700;font-variant-numeric:lining-nums}.fermata .prezzo canvas{width:20u;height:20u}.fermata .prezzo.no{color:var(--giu)}.fermata .bt{margin-left:auto}
.tocco:not(.verticale) .cielo{height:84u}.tocco:not(.verticale) .servizio{gap:7u}.fermata.chiusa>canvas{filter:grayscale(.9) brightness(.55)}.verticale .fermate{grid-template-columns:minmax(0,1fr)}
.cielo{position:relative;height:150u;border:1.5u solid #57482f;background:radial-gradient(60% 90% at 50% 110%,#3a2a78,#120c2c 60%,#070512);overflow:hidden}.cielo canvas{position:absolute;inset:0;width:100%;height:100%}.cielo b{position:absolute;left:0;right:0;bottom:10u;text-align:center;font:600 18u Cinzel,serif;color:#f6ecd4;text-shadow:0 1u 3u #000,0 0 8u #000}.cielo b.su{color:var(--su)}.cielo b.giu{color:var(--giu)}`;
const stile = () => { if (document.getElementById('stile-servizi')) return; const s = document.createElement('style'); s.id = 'stile-servizi'; s.textContent = misure(FOGLIO); document.head.append(s); };
const portafogli = (n: number) => el('div', 'soldi', copia(iconaOggetto('aurei', 1, 0, 40)), el('b', '', num(n)));
const dice = (chi: string, parole: string) => el('div', 'dice', copia(ritrattoPersona(chi)), el('p', '', parole)), adesso = () => Date.now() / 1000;

/** il pezzo di carta attorno alla fermata, con il segno di dove si scende */ const LARGO = 150, PUNTI = 200;
function veduta(mappa: string, f: Fermata) {
  const [q, x] = tela(PUNTI, PUNTI), c = carta(mappa), disegna = () => {
    const k = c.tela.width / c.lato, g = LARGO * k; x.clearRect(0, 0, PUNTI, PUNTI); x.imageSmoothingQuality = 'high'; x.drawImage(c.tela, (f.x + c.lato / 2) * k - g / 2, (f.z + c.lato / 2) * k - g / 2, g, g, 0, 0, PUNTI, PUNTI);
    x.save(); x.translate(PUNTI / 2, PUNTI / 2); x.rotate(Math.PI / 4); x.fillStyle = '#1a0d04'; x.fillRect(-13, -13, 26, 26); x.fillStyle = '#ffcf5a'; x.fillRect(-9, -9, 18, 18); x.restore();
  };
  disegna(); void c.subito().then(disegna, () => {}); return q;
}

export const carro: Costruttore = (cx) => {
  stile(); const nodo = el('div', 'servizio carretto'), fermate = el('div', 'fermate'), tasca = el('div', 'tasca'), mappa = cx.arch.mappa || 'valle_lumeria', foto = new Map(FERMATE.map((f) => [f.id, veduta(mappa, f)]));
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const costo = prezzoServizio('carro', s.livello), io = cx.arch.enti.get(cx.arch.io); tasca.replaceChildren(el('span', 'no', s.aurei < costo ? t('borgo.non_bastano', { n: num(costo - s.aurei) }) : ''), portafogli(s.aurei));
    fermate.replaceChildren(...FERMATE.map((f) => {
      const presto = Math.max(f.livello, V.carro.dalLivello), chiusa = s.livello < presto, povero = s.aurei < costo, b = bottone(t('borgo.carro_vai'), () => cx.operazione((op) => ({ t: 'villaggio', op, fai: 'carro', luogo: f.id }) as Comando, (e) => { if (e.ok) cx.chiudi('carro'); }), 'forte'); b.disabled = chiusa || povero;
      return el('div', 'fermata' + (chiusa ? ' chiusa' : ''), foto.get(f.id)!, el('div', 'chi', el('b', '', t('borgo.fermata.' + f.id)), el('small', chiusa ? 'no' : '', chiusa ? t('borgo.carro_dal', { n: presto }) : t('borgo.carro_strada', { n: num(Math.round(Math.hypot(f.x - (io?.x ?? 0), f.z - (io?.z ?? 0)) / 10) * 10) }))), el('div', 'paga', el('div', 'prezzo' + (povero ? ' no' : ''), copia(iconaOggetto('aurei', 1, 0, 32)), num(costo)), b));
    }));
  }
  nodo.append(dice('carrettiere', t('borgo.carro_spiega')), tasca, fermate); disegna(); return { titolo: t('png.carrettiere'), larga: 620, nodo, aggiorna(c) { if (c.has('aurei') || c.has('livello')) disegna(); } };
};

/** un fuoco che costa almeno così si conferma: gli altri partono col primo tocco */ const DA_CONFERMARE = 5000;
/** in fondo alla merce del Mercante Generale: i fuochi d'artificio. Spenti, non c'è niente */
export function fuochi(cx: Contesto, f: Finestre, chi: string): HTMLElement[] {
  const s = cx.arch.stato; if (!s || !servizioAcceso('fuochi') || chi !== V.fuochi.persona) return []; stile();
  return [el('div', 'capoverso', t('borgo.fuochi.titolo')), el('p', 'spiega', t('borgo.fuochi.spiega')), ...FUOCHI.map((q) => { const caro = s.aurei < q.prezzo, accendi = () => cx.operazione((op) => ({ t: 'villaggio', op, fai: 'fuochi', luogo: q.id }) as Comando), b = bottone(t('borgo.fuochi.accendi'), () => (q.prezzo < DA_CONFERMARE ? accendi() : f.chiedi(t('borgo.fuochi.chiedi', { nome: t('borgo.fuochi.' + q.id), n: num(q.prezzo) }), t('borgo.fuochi.accendi'), accendi)), 'forte'); b.disabled = caro; const mini = el('div', 'miniatura', scoppio(q.id)); mini.style.setProperty('--rar', '#8a6a34'); return el('div', 'voce' + (caro ? ' cara' : ''), mini, el('div', 'chi', el('span', '', t('borgo.fuochi.' + q.id))), el('div', 'prezzo', copia(iconaOggetto('aurei', 1, 0, 32)), num(q.prezzo)), b); })];
}
/** la figura di un fuoco: fili di luce che si aprono, o che cadono come rami */
function scoppio(id: string) {
  const P = 112, [q, x] = tela(P, P); x.fillStyle = '#0a0a1c'; x.fillRect(0, 0, P, P); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
  const uno = (cx: number, cy: number, r: number, tinta: string, cade: number) => { for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, k = i % 2 ? 1 : 0.62, ex = cx + Math.cos(a) * r * k, ey = cy + Math.sin(a) * r * k * (cade ? 0.62 : 1) + cade * r * k, g = x.createLinearGradient(cx, cy, ex, ey); g.addColorStop(0, `rgba(${tinta},0)`); g.addColorStop(0.45, `rgba(${tinta},.35)`); g.addColorStop(1, `rgba(${tinta},1)`); x.strokeStyle = g; x.lineWidth = 2.4; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a) * r * k * 0.8, cy + Math.sin(a) * r * k * 0.6, ex, ey); x.stroke(); x.fillStyle = '#fff6dc'; x.beginPath(); x.arc(ex, ey, 1.5, 0, 7); x.fill(); } };
  if (id === 'festa') { uno(38, 42, 28, '120,190,255', 0); uno(78, 36, 24, '190,120,255', 0); uno(62, 76, 30, '255,196,84', 0); } else uno(56, id === 'salice' ? 40 : 56, 46, '255,196,84', id === 'salice' ? 0.55 : 0); q.style.width = q.style.height = '100%'; q.style.display = 'block'; return q;
}

/** un cielo sempre uguale per lo stesso personaggio, con le stelle unite in una figura: chiaro se è andata bene, spento se è andata male */
function cielo(seme: number, segno: number) {
  const [q, x] = tela(640, 220); let n = seme || 1; const caso = () => ((n = (n * 48271) % 2147483647) / 2147483647); for (let i = 0; i < 150; i++) { const r = 0.5 + caso() * 1.4; x.fillStyle = `rgba(230,225,255,${(0.25 + caso() * 0.6).toFixed(2)})`; x.beginPath(); x.arc(caso() * 640, caso() * 220, r, 0, 7); x.fill(); }
  if (!segno) return q; const punti = Array.from({ length: 7 }, (_, i) => [150 + i * 57 + caso() * 26, 45 + caso() * 95] as const), tono = segno > 0 ? '255,214,120' : '150,140,190'; x.strokeStyle = `rgba(${tono},.55)`; x.lineWidth = 1.5; x.beginPath(); punti.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke();
  for (const [a, b] of punti) { const g = x.createRadialGradient(a, b, 0, a, b, 13); g.addColorStop(0, `rgba(${tono},.95)`); g.addColorStop(0.25, `rgba(${tono},.45)`); g.addColorStop(1, `rgba(${tono},0)`); x.fillStyle = g; x.fillRect(a - 13, b - 13, 26, 26); x.fillStyle = segno > 0 ? '#fffbe8' : '#c8c2e2'; x.beginPath(); x.arc(a, b, 2.6, 0, 7); x.fill(); } return q;
}
export const stelle: Costruttore = (cx) => {
  stile(); const nodo = el('div', 'servizio'), P = Math.round(V.stelle.quanto * 100); let minuto = -1;
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const ora = adesso(), l = s.stelle, viva = !!l && l.fino > ora, manca = (l?.poi ?? 0) - ora, costo = prezzoServizio('stelle', s.livello), presto = s.livello < V.stelle.dalLivello; minuto = Math.floor(ora / 60);
    const durata = (sec: number) => { const m = Math.ceil(sec / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; }, scritta = viva ? el('b', l.segno > 0 ? 'su' : 'giu', t(l.segno > 0 ? 'borgo.stelle_buone' : 'borgo.stelle_cattive', { p: P })) : el('b', '', manca > 0 ? t('borgo.stelle_dopo', { n: durata(manca) }) : t('borgo.stelle_mai'));
    const b = bottone(t('borgo.stelle_leggi', { n: num(costo) }), () => cx.operazione((op) => ({ t: 'villaggio', op, fai: 'stelle' }) as Comando), 'forte'); const pochi = !presto && manca <= 0 && s.aurei < costo; b.disabled = presto || manca > 0 || pochi;
    nodo.replaceChildren(dice('veggente', t('borgo.stelle_spiega', { p: P })), el('div', 'cielo', cielo(viva ? Math.round(l.fino) % 2147483 : [...s.nome].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483, 7), viva ? l.segno : 0), scritta), el('p', 'spiega', presto ? t('borgo.carro_dal', { n: V.stelle.dalLivello }) : viva ? t('borgo.stelle_resta', { n: Math.ceil((l.fino - ora) / 60) }) : t('borgo.stelle_bene', { n: Math.round(V.stelle.bene * 10) })), el('div', 'tasca', el('span', 'no', pochi ? t('borgo.non_bastano', { n: num(costo - s.aurei) }) : ''), portafogli(s.aurei)), b);
  }
  disegna(); return { titolo: t('png.veggente'), larga: 480, nodo, aggiorna(c) { if (c.has('stelle') || c.has('aurei') || c.has('livello') || minuto !== Math.floor(adesso() / 60)) disegna(); } };
};
