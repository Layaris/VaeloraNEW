// Lo stendardo delle Compagnie: sagoma, disegno del campo, simbolo e tre colori, tutto disegnato qui. Gli elenchi e i colori stanno in dati/compagnie.json, nello stesso ordine.
import type { Stendardo } from '@vaelora/protocol';
import { DATI, stendardoBuono } from '@vaelora/shared';
import { tela, type C2, type Tela } from './pennello.ts';

const B = DATI.compagnie.stendardo, LARGO = 64, ALTO = 78, SCURO = '#120c07';
export const tinta = (i: number) => B.colori[i]?.tinta ?? '#888';
const cerchio = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const punto = (a: number, r: number, x = 24, y = 24) => `${(x + r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(y + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`;
const stella = (n: number, R: number, r: number, gira = -90, x = 24, y = 24) => 'M' + Array.from({ length: n * 2 }, (_, i) => punto(gira + (i * 180) / n, i % 2 ? r : R, x, y)).join('L') + 'Z';
const giro = (n: number, f: (a: number) => string, da = -90) => Array.from({ length: n }, (_, i) => f(da + (i * 360) / n)).join('');
const uovo = (x: number, y: number, a: number, b: number, g = 0) => { const c = Math.cos((g * Math.PI) / 180) * a, s = Math.sin((g * Math.PI) / 180) * a; return `M${x - c} ${y - s}A${a} ${b} ${g} 1 0 ${x + c} ${y + s}A${a} ${b} ${g} 1 0 ${x - c} ${y - s}Z`; };

const SAGOME: Record<string, string> = {
  scudo: 'M3 4H61V38C61 58 46 69 32 75C18 69 3 58 3 38Z', gonfalone: 'M3 4H61V61L51.3 74L41.7 61L32 74L22.3 61L12.7 74L3 61Z', punta: 'M3 4H61V51L32 75L3 51Z', coda: 'M3 4H61V75L32 58L3 75Z',
  tondo: 'M32 7A32 32 0 1 1 31.99 7Z', torre: 'M3 4H15V12H25V4H39V12H49V4H61V73H3Z', foglia: 'M32 2C54 12 66 34 59 51C53 65 41 68 32 76C23 68 11 65 5 51C-2 34 10 12 32 2Z', quadro: 'M9 6H55Q61 6 61 12V66Q61 72 55 72H9Q3 72 3 66V12Q3 6 9 6Z',
};
const CAMPI: Record<string, string> = { pieno: '', palo: 'M20 0H44V80H20Z', fascia: 'M0 25H64V51H0Z', banda: 'M-4 -2L14 -8L70 62L52 84Z', quarti: 'M32 0H64V38H32ZM0 38H32V80H0Z' };
/** ogni simbolo sta in un quadrato di 48. '~n ' = tratto largo n; '!' = scavato, del colore scuro del contorno; '@g ' = girato di g gradi */
const SPADA = ['M24 0L28.5 7V31H19.5V7Z', 'M11 30H37V35.5H11Z', 'M21 35H27V43H21Z', cerchio(24, 44, 3.6)];
const SIMBOLI: Record<string, string[]> = {
  sole: [cerchio(24, 24, 10), giro(8, (a) => `M${punto(a - 13, 13)}L${punto(a, 24)}L${punto(a + 13, 13)}Z`)], luna: ['M31 3A21 21 0 1 0 45 31A17 17 0 1 1 31 3Z'], stella: [stella(5, 24, 10, -90, 24, 26)], rosa_venti: [stella(4, 15, 6, -45), stella(4, 24, 6)],
  cometa: ['M22 20L47 2L33 30Z', stella(5, 16, 7, -100, 17, 31)], eclissi: [giro(12, (a) => `M${punto(a - 7, 18)}L${punto(a, 25)}L${punto(a + 7, 18)}Z`), cerchio(24, 24, 17), '!' + cerchio(29, 20, 12.5)],
  fiamma: ['M26 1C28 12 41 17 41 31C41 41 33 47 24 47C15 47 7 41 7 31C7 24 11 20 13 13C17 16 18 19 19 22C24 17 27 10 26 1Z', '!M24 43C18 43 16 39 16 35C16 30 22 28 24 23C27 28 32 30 32 36C32 40 29 43 24 43Z'], goccia: ['M24 1C32 14 40 22 40 31A16 16 0 0 1 8 31C8 22 16 14 24 1Z', '!M14 32A10 10 0 0 0 22 41A13 13 0 0 1 17.5 31Z'],
  fulmine: ['M29 0L7 27H20L15 48L41 19H27L36 0Z'], fiocco: ['~4.6 ' + giro(6, (a) => `M24 24L${punto(a, 22)}M${punto(a - 28, 21)}L${punto(a, 12.5)}L${punto(a + 28, 21)}`)], monte: ['M0 43L18 7L27 25L32 17L48 43Z', '!M18 13L23.5 24L19.5 21L17 26L14 21.500L12.5 24Z'],
  onda: ['~6.5 M3 17C9 7 16 7 22 15S36 24 45 12', '~6.5 M3 36C9 26 16 26 22 34S36 43 45 31'], foglia: ['M9 40C2 18 18 3 45 4C46 30 31 46 9 40Z', '~4 M3 46L12 37', '!M12 38.500L35 13L36 14L13.5 40Z'], pino: ['M24 0L36 16H30L41 29H34L45 42H28V48H20V42H3L14 29H7L18 16H12Z'],
  fiore: [giro(6, (a) => { const [x, y] = punto(a, 14).split(' ').map(Number); return cerchio(x!, y!, 9); }), '!' + cerchio(24, 24, 7.5), cerchio(24, 24, 5)], spiga: ['~3.6 M24 48V14', uovo(24, 7, 7, 3.8, 90) + [15, 24, 33].map((y) => uovo(15.5, y, 7.5, 3.8, 52) + uovo(32.5, y, 7.5, 3.8, -52)).join('')],
  spada: SPADA, lame: [-42, 42].flatMap((g) => ['M24 -5L27.2 1V35H20.8V1Z', 'M14 34H34V38.5H14Z', 'M22 38H26V47H22Z', cerchio(24, 48, 3.2)].map((p) => `@${g} ` + p)), ascia: ['M21.5 1H26.500V48H21.500Z', 'M22 11C14 10 9 7 6 3C1 13 1 23 6 34C10 30 15 27 22 26Z', 'M26 11C34 10 39 7 42 3C47 13 47 23 42 34C38 30 33 27 26 26Z'], lancia: ['M22 20H26V48H22Z', 'M24 -2L32.5 13L24 25L15.5 13Z', 'M16 26.5H32V31H16Z'],
  arco: ['~5 M14 2C40 10 40 38 14 46', '~2.4 M14 2V46', '~3.6 M3 24H38', 'M48 24L36 16.500V31.500Z'], scudo: ['M24 1L43 7V24C43 36 34 43 24 47C14 43 5 36 5 24V7Z', '!M24 8L36.5 12V24C36.5 32 31 37 24 40C17 37 11.5 32 11.5 24V12Z', 'M24 12L33 15V24C33 30 29 33.5 24 36C19 33.5 15 30 15 24V15Z'],
  corona: ['M4 15L14 25L24 9L34 25L44 15L40 36H8Z', 'M8 39H40V45H8Z', cerchio(4, 13, 3.6) + cerchio(24, 6, 4.2) + cerchio(44, 13, 3.6)], torre: ['M8 2H16V9H20V2H28V9H32V2H40V16L35 21V38H40V47H8V38H13V21L8 16Z', '!M19.5 47V35A4.5 4.5 0 0 1 28.5 35V47Z', '!M22 18H26V26H22Z'],
  chiave: [cerchio(24, 11, 11), '!' + cerchio(24, 11, 5), 'M21 21H27V48H21Z', 'M27 33H37V38.500H27ZM27 42H34V47.500H27Z'], ancora: ['~5 M24 13V44M13 19H35M5 27C7 39 15 44 24 44C33 44 41 39 43 27', cerchio(24, 7, 6.5), '!' + cerchio(24, 7, 2.6), 'M1 31L4 19L14 28ZM47 31L44 19L34 28Z'], martello: ['M20.5 4H27.5V48H20.5Z', 'M5 3Q3 12 5 21H15V19H33V21H43Q45 12 43 3H33V5H15V3Z', '!M13.6 4H15.8V20H13.6ZM32.2 4H34.4V20H32.2Z'],
  campana: ['M24 1C27 1 29 3 29 6C37 9 38 18 39 27L45 36H3L9 27C10 18 11 9 19 6C19 3 21 1 24 1Z', cerchio(24, 42, 5)], lanterna: ['~3 M18 8A6 6 0 0 1 30 8', 'M11 16L24 7L37 16Z', 'M11 17H37V39H11Z', '!M16 20.500H32V35.500H16Z', 'M24 21C29 27 29 33 24 35C19 33 19 27 24 21Z', 'M7 40H41V46H7Z'],
  libro: ['M24 11C18 5 9 5 1 8V40C9 37 18 37 24 43C30 37 39 37 47 40V8C39 5 30 5 24 11Z', '!M22.8 12H25.200V41H22.800Z', '!M6 15C11 14 15 14 19 17V19.500C15 16.5 11 16.5 6 17.500ZM6 23C11 22 15 22 19 25V27.500C15 24.5 11 24.5 6 25.500ZM42 15C37 14 33 14 29 17V19.500C33 16.5 37 16.5 42 17.500ZM42 23C37 22 33 22 29 25V27.500C33 24.5 37 24.5 42 25.500Z'],
  ruota: ['~3.6 ' + giro(8, (a) => `M24 24L${punto(a, 19)}`), '~5.5 ' + cerchio(24, 24, 20), cerchio(24, 24, 6.5), '!' + cerchio(24, 24, 2.6)], ala: ['M2 8C20 1 40 4 47 18C42 16.5 39 16.5 36 17.500C42 20 44 24 44 28C39 25.5 34 25.5 31 26.500C35 29 37 32 36.5 36C31 33.5 26 33.5 23 34.500C26 37 27 40 25.5 43C12 40 2 28 2 8Z'],
  corna: ['~4.8 M24 47V37C15 35 11 28 10 19L3 10M10 19L13 4M14 29L22 20M24 37C33 35 37 28 38 19L45 10M38 19L35 4M34 29L26 20'], artiglio: [0, 14, 28].map((x) => `M${6 + x} ${2 + x * 0.07}C${15 + x} 14 ${17 + x} 32 ${8 + x} 47C${7 + x} 34 ${3 + x} 18 ${6 + x} ${2 + x * 0.07}Z`), occhio: ['M0 24C12 6 36 6 48 24C36 42 12 42 0 24Z', '!' + cerchio(24, 24, 10.5), cerchio(24, 24, 5.5)],
  serpe: ['~6.8 M33 9C14 2 7 16 19 21C34 27 43 33 32 41C25 45 14 44 6 37', 'M30 3L45 7L41 16L29 14Z', '!' + cerchio(37, 9, 1.7)], pesce: ['M0 24C8 10 26 8 36 21L48 11V37L36 27C26 40 8 38 0 24Z', '!' + cerchio(11, 21, 2.6), '!M20 16C23 21 23 27 20 32L22 32.500C25.5 27 25.5 21 22 15.500Z'], corvo: ['M0 15L11 10C16 4 25 6 27 14C36 18 44 27 48 40L35 35C31 41 25 42 21 41L20 48H16V39C8 34 7 24 9 17Z', '!' + cerchio(15.5, 13, 2.1), '!M20 22C27 23 33 27 37 32C30 32 23 29 20 22Z'],
  zampa: ['M24 21C33 21 40 31 39 38C38 46 29 43 24 43C19 43 10 46 9 38C8 31 15 21 24 21Z', uovo(6, 21, 6.5, 4.6, 70) + uovo(17, 9, 7.5, 5, 82) + uovo(31, 9, 7.5, 5, 98) + uovo(42, 21, 6.5, 4.6, 110)], cuore: ['M24 46C9 33 1 25 1 15C1 2 19 -1 24 12C29 -1 47 2 47 15C47 25 39 33 24 46Z'],
};
/** ogni parte dell'elenco ha il suo disegno: lo controlla la prova */ export const DISEGNATI = { sagome: Object.keys(SAGOME), campi: Object.keys(CAMPI), simboli: Object.keys(SIMBOLI) };

const strade = new Map<string, Path2D>(), strada = (d: string) => { let p = strade.get(d); if (!p) strade.set(d, (p = new Path2D(d))); return p; };
/** dipinge il simbolo in un quadrato di 48 già al suo posto. bordo: quanto è spesso il contorno scuro */
function dipingiSimbolo(x: C2, nome: string, colore: string, bordo: number, scuro = SCURO) {
  const pezzi = (SIMBOLI[nome] ?? []).map((s) => { let gira = 0, largo = 0, scava = false; if (s[0] === '@') { const i = s.indexOf(' '); gira = +s.slice(1, i); s = s.slice(i + 1); } if (s[0] === '~') { const i = s.indexOf(' '); largo = +s.slice(1, i); s = s.slice(i + 1); } if (s[0] === '!') { scava = true; s = s.slice(1); } return { p: strada(s), gira, largo, scava}; });
  const con = (g: number, f: () => void) => { x.save(); if (g) { x.translate(24, 24); x.rotate((g * Math.PI) / 180); x.translate(-24, -24); } f(); x.restore(); }; x.lineJoin = x.lineCap = 'round';
  for (const g of new Set(pezzi.map((k) => k.gira))) { const suoi = pezzi.filter((k) => k.gira === g); x.strokeStyle = scuro; if (bordo) for (const k of suoi) if (!k.scava) con(g, () => { x.lineWidth = k.largo + bordo * 2; x.stroke(k.p); });   // due lame: ognuna con il suo contorno, così si vede quale sta sopra
    for (const k of suoi) con(k.gira, () => { x.fillStyle = x.strokeStyle = k.scava ? scuro : colore; if (k.largo) { x.lineWidth = k.largo; x.stroke(k.p); } else x.fill(k.p); }); }
}
const fatti = new Map<string, Tela>(), RICORDATI = 400;
/** Lo stendardo alto tanti pixel veri. Sotto i 34 è quello accanto al nome: niente pieghe né orlo, simbolo più grande e contorno più spesso, così si riconosce lo stesso. */
export function disegnaStendardo(s: Stendardo, alto: number): Tela {
  alto = Math.round(alto); if (!stendardoBuono(s)) s = [0, 0, 0, 11, 11, 0]; const chiave = s.join() + '|' + alto, gia = fatti.get(chiave); if (gia) return gia; if (fatti.size > RICORDATI) for (const k of [...fatti.keys()].slice(0, RICORDATI / 2)) fatti.delete(k);
  const k = alto / (ALTO + 2), piccolo = alto < 34, [q, x] = tela(Math.ceil((LARGO + 2) * k), alto), forma = strada(SAGOME[B.sagome[s[0]!]!]!), [, campo, simbolo, a, b, c] = s as [number, number, number, number, number, number]; x.scale(k, k); x.translate(1, 1); x.lineJoin = 'round';
  x.save(); x.clip(forma); x.fillStyle = tinta(a); x.fillRect(-2, -2, 70, 84); const d = CAMPI[B.campi[campo]!]; if (d) { x.fillStyle = tinta(b); const p = strada(d); x.fill(p); if (!piccolo) { x.strokeStyle = '#0006'; x.lineWidth = 1.4; x.stroke(p); } }
  if (!piccolo) { const luce = x.createLinearGradient(0, 0, 64, 0); for (const [i, v] of [[0, '#0005'], [0.16, '#fff2'], [0.34, '#0002'], [0.55, '#fff2'], [0.78, '#0003'], [1, '#0006']] as const) luce.addColorStop(i, v); x.fillStyle = luce; x.fillRect(-2, -2, 70, 84); const giu = x.createLinearGradient(0, 0, 0, 78); giu.addColorStop(0, '#fff1'); giu.addColorStop(1, '#0005'); x.fillStyle = giu; x.fillRect(-2, -2, 70, 84); } x.restore();
  const g = piccolo ? 1.04 : 0.86, stretta = B.sagome[s[0]!] === 'foglia' || B.sagome[s[0]!] === 'tondo' ? 0.94 : 1, w = 48 * g * stretta, cy = ({ punta: 33, coda: 33, foglia: 40, tondo: 39, torre: 42, quadro: 39 } as Record<string, number>)[B.sagome[s[0]!]!] ?? 35;
  x.save(); x.translate(32 - w / 2, cy - w / 2); x.scale(w / 48, w / 48); dipingiSimbolo(x, B.simboli[simbolo]!, tinta(c), piccolo ? 3.4 : 2.2); x.restore();
  x.strokeStyle = SCURO; x.lineWidth = piccolo ? 5 : 5.4; x.stroke(forma); if (!piccolo) { x.strokeStyle = '#d8b368'; x.lineWidth = 2.6; x.stroke(forma); x.strokeStyle = '#fff3c866'; x.lineWidth = 0.8; x.stroke(forma); } fatti.set(chiave, q); return q;
}
/** Lo stesso stendardo come stoffa vera, per i teli della sala: niente contorno da adesivo, il simbolo cucito tono su tono, l'orlo e la trama del tessuto. Le pieghe e la luce le mette la scena. */
export function stendardoDiStoffa(s: Stendardo, alto: number): HTMLCanvasElement {
  if (!stendardoBuono(s)) s = [0, 0, 0, 11, 11, 0]; const k = alto / (ALTO + 2), q = document.createElement('canvas'); q.width = Math.ceil((LARGO + 2) * k); q.height = alto; const x = q.getContext('2d')!, nome = B.sagome[s[0]!]!, forma = strada(SAGOME[nome]!), a = tinta(s[3]!), c = tinta(s[5]!); x.scale(k, k); x.translate(1, 1); x.lineJoin = 'round'; x.save(); x.clip(forma);
  x.fillStyle = a; x.fillRect(-2, -2, 70, 84); const d = CAMPI[B.campi[s[1]!]!]; if (d) { x.fillStyle = tinta(s[4]!); x.fill(strada(d)); x.strokeStyle = '#0003'; x.lineWidth = 0.5; x.stroke(strada(d)); }
  const w = 48 * 0.84 * (nome === 'foglia' || nome === 'tondo' ? 0.94 : 1), cy = ({ punta: 33, coda: 33, foglia: 40, tondo: 39, torre: 42, quadro: 39 } as Record<string, number>)[nome] ?? 35; x.save(); x.translate(32 - w / 2, cy - w / 2); x.scale(w / 48, w / 48); /* un filo d'ombra sotto: è cucito sopra, non stampato */ x.shadowColor = '#0008'; x.shadowBlur = 1.6 * k; x.shadowOffsetY = 0.5 * k; dipingiSimbolo(x, B.simboli[s[2]!]!, c, 0, a); x.restore();
  // orlo ripiegato: la stoffa del campo, doppia e quindi più scura, con una cucitura sola
  x.strokeStyle = a; x.lineWidth = 6; x.stroke(forma); x.strokeStyle = '#00000059'; x.stroke(forma); x.globalAlpha = 0.6; x.strokeStyle = c; x.lineWidth = 0.5; x.setLineDash([1.3, 0.8]); x.save(); x.translate(32, 39); x.scale(0.93, 0.945); x.translate(-32, -39); x.stroke(forma); x.restore(); x.setLineDash([]); x.globalAlpha = 1; x.restore();
  // la trama: fili più chiari e più scuri nei due versi, e il colore che il tempo ha un po' spento
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; let n = 7; const caso = () => (n = (n * 16807) % 2147483647) / 2147483647; for (let i = 0; i < q.height; i += 2) { x.fillStyle = caso() < 0.5 ? `rgba(0,0,0,${caso() * 0.12})` : `rgba(255,240,215,${caso() * 0.06})`; x.fillRect(0, i, q.width, 1); } for (let i = 0; i < q.width; i += 2) { x.fillStyle = caso() < 0.5 ? `rgba(0,0,0,${caso() * 0.12})` : `rgba(255,240,215,${caso() * 0.06})`; x.fillRect(i, 0, 1, q.height); }
  for (let i = 0; i < 26; i++) { const px = caso() * q.width, py = caso() * q.height, r = (0.05 + caso() * 0.16) * q.height, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, caso() < 0.6 ? 'rgba(30,18,8,.13)' : 'rgba(255,235,200,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); } return q;
}
/** solo il simbolo, per i pulsanti che lo scelgono */
export function disegnaSimbolo(i: number, lato: number, colore = '#f2e0b8'): Tela { const [q, x] = tela(lato, lato); x.scale(lato / 56, lato / 56); x.translate(4, 4); dipingiSimbolo(x, B.simboli[i]!, colore, 2); return q; }
