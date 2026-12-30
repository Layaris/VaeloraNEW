// La forma dei sei volti (30/12/2026, quattordicesimo giro): una testa di partenza per gli uomini e una per le donne, e per ognuno la sua ossatura. Millimetri: x di lato (vale per tutti e due i lati), z quota, D quanto sta in avanti.
// Regola: due volti non hanno mai occhi, naso, bocca e mandibola negli stessi punti; tolti i capelli e il colore ognuno si riconosce di fronte, di tre quarti e di profilo.
const liscio = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, tab = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, b] = [T[i - 1], T[i]], t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t); } return T[T.length - 1][1]; };
/** sposta: centro, raggi, di quanto; piatto = quanta parte del raggio si muove tutta intera */ const T = (c, r, d, piatto = 0) => ({ c, r, d, piatto });
/** allarga o stringe attorno al centro */ const S = (c, r, s, piatto = 0) => ({ c, r, s, piatto });
/** gira nel piano del viso, gradi: positivo = la coda sale */ const G = (c, r, g, piatto = 0) => ({ c, r, g, piatto });
/** profilo: per ogni quota quanto va avanti; fin dove vale di lato */ const P = (t, a0, a1) => ({ avanti: t, a0, a1 });
/** larghezza: per ogni quota quanto si allarga il fianco del viso (D da..a) */ const L = (t, da = -200, a = 400) => ({ fianco: t, da, a });
/** altezza: per ogni quota di quanto sale o scende tutto */ const Q = (t) => ({ alto: t });
const LARGO = [[1624, 58], [1640, 46], [1660, 48], [1680, 52], [1700, 62], [1712, 76], [1745, 84], [1755, 82], [1770, 67], [1800, 60], [1832, 46]];
const occhio = ({ x = 0, z = 0, D = 0, giro = 0, alto = 0, largo = 0 }) => [S([33, 1745, 128], [24, 12, 30], [largo, alto, 0], .2), G([33, 1745, 128], [27, 19, 34], giro, .45), T([33, 1745, 126], [30, 22, 44], [x, z, D], .42)];
const naso = ({ ponte = 0, gobba = 0, punta = [0, 0], stretto = 0, ali = 0, radice = 0, base = 0 }) => [T([0, 1748, 148], [13, 13, 22], [0, 0, radice]), T([0, 1733, 152], [12, 20, 24], [0, 0, ponte]), T([0, 1727, 157], [9, 10, 20], [0, 0, gobba]), S([0, 1726, 150], [13, 24, 22], [.22 + stretto, 0, 0], .3), /* il dorso era una lama */ S([0, 1727, 160], [10, 25, 14], [.40 + stretto, 0, -.05], .3), T([0, 1703, 163], [15, 13, 22], [0, ...punta]), S([0, 1704, 162], [13, 9, 14], [.16 + stretto * .5, 0, 0], .2), T([0, 1697, 150], [21, 8, 24], [0, base, 0]),
  /* le ali del naso, tonde e staccate dalla guancia, con la loro piega */ T([12, 1701, 149], [7, 7, 12], [1.6 + ali * 14, 0, 2.6]), T([19.5 + ali * 14, 1705, 140], [6, 9, 12], [0, 0, -2.])];
const labbra = (y, { largo = 0, sopra = 0, sotto = 0, avanti = 0, angoli = 0, arco = .8 }) => [/* bocca chiusa: agli angoli restava una fessura nera */ S([0, y, 146], [40, 5, 40], [0, -.8, 0], .3), S([0, y, 150], [36, 9, 34], [largo, 0, 0], .4), T([0, y + 5, 155], [21, 6.5, 16], [0, sopra * .7, sopra - 1.2]), T([0, y - 6, 152], [18, 6.5, 16], [0, -sotto * .8, sotto]), T([0, y - 15.5, 145], [18, 5.5, 14], [0, 0, -.9 - sotto * .35]), T([5, y + 6.5, 153], [4.5, 4, 9], [0, arco, arco]), T([0, y + 8, 153], [3.6, 5.5, 9], [0, -arco, -arco]), T([26, y, 136], [9, 8, 16], [0, angoli + .8, -1.2]), T([0, y - 2, 150], [34, 17, 30], [0, 0, avanti])];
/** la cima della testa era piatta e di spigolo; l'arcata di tutti scendeva a V verso il naso e faceva lo sguardo cattivo */ const CIMA = (su) => [T([0, 1846, 25], [80, 44, 115], [0, su, 0]), T([66, 1838, 25], [34, 40, 110], [-3, -2, 0])], SERENO = (su, dietro) => T([0, 1755, 150], [24, 13, 26], [0, su, -dietro], .2);
export const VOLTI = {
  // aristocratico: viso lungo e stretto, fronte alta, zigomi alti, naso dritto e sottile, occhi a mandorla con la coda su, mento tondo
  eclissario: [L([[1610, 0], [1640, 0], [1665, -.5], [1690, -2], [1715, -3], [1740, -5], [1765, -2], [1800, -1], [1845, 0]]), Q([[1600, -3], [1640, -4], [1680, -1.5], [1700, 0], [1745, 1.5], [1775, 4], [1845, 4]]),
    ...CIMA(5), P([[1740, 0], [1755, -4], [1768, -2.5], [1785, 0], [1845, 0]], 10, 60), SERENO(4.5, 2.5), T([44, 1767, 134], [20, 10, 30], [0, 1, 1.5]),
    ...occhio({ x: -4.2, z: 0, D: -2.5, giro: 4, alto: -.16, largo: .04 }), ...naso({ ponte: 1.5, radice: 2, punta: [2.5, -4], stretto: -.12, ali: -.16 }), T([56, 1722, 98], [18, 13, 34], [1.5, 2, 5]), T([44, 1694, 112], [19, 20, 34], [-1.5, 0, -4.5]),
    ...labbra(1680, { largo: -.02, sopra: -.4, sotto: -.6, avanti: -2, arco: 1, angoli: .4 }), S([0, 1640, 135], [40, 20, 44], [-.16, 0, 0], .3), T([0, 1641, 142], [22, 16, 28], [0, -1.5, 3])],
  // giovane monaco: viso largo e corto, arcata dritta, mandibola quadrata, naso largo e dritto, occhi orizzontali e calmi, labbra sottili
  sciamana: [L([[1610, 0], [1635, 5], [1655, 7.5], [1675, 6.5], [1695, 3], [1720, 0], [1750, -1], [1775, 3], [1800, 4], [1845, 2]]), Q([[1600, 4], [1640, 5], [1680, 2.5], [1700, 1.5], [1745, -1.5], [1775, -3.5], [1845, -3]]),
    P([[1745, 0], [1762, 1.5], [1785, 2.5], [1810, 2], [1845, 0]], 25, 75), ...CIMA(5), SERENO(5, 2.5), T([24, 1762, 148], [22, 10, 26], [0, 2.5, 1]), T([52, 1764, 130], [20, 11, 34], [0, -3.5, 3]),
    ...occhio({ x: -1.5, z: -1.5, D: -3, giro: -5, alto: -.12, largo: .04 }), ...naso({ ponte: -2, radice: -1.5, punta: [1.5, -5.5], stretto: .16, ali: .10 }), T([60, 1716, 92], [18, 14, 34], [-.5, -3, 1]), T([44, 1690, 112], [22, 20, 34], [1.5, 0, 1.5]),
    ...labbra(1680, { largo: .05, sopra: -1.2, sotto: -2.2, avanti: -2, arco: .5, angoli: -.4 }), S([0, 1645, 130], [44, 22, 46], [.18, 0, 0], .4), T([0, 1642, 141], [26, 15, 28], [0, 0, 2.5])],
  // falco: arcata bassa e pesante, occhi stretti e vicini, naso forte con la gobba, zigomi larghi
  ninja: [L([[1700, 0], [1720, 2.5], [1745, 0], [1770, 1], [1800, 0], [1845, 0]]), ...CIMA(5), P([[1742, 0], [1758, .5], [1770, 2.5], [1790, -1], [1815, -3], [1845, -1]], 30, 80), SERENO(3.5, 1.5), T([30, 1758, 146], [24, 9, 26], [0, 1.2, -1]), ...occhio({ x: -5.5, z: 1, D: -2.5, giro: 2, alto: .12, largo: -.02 }), ...naso({ ponte: 3, gobba: 2.5, radice: -1, punta: [0, -1], stretto: .10, ali: 0 }), T([58, 1722, 98], [18, 12, 34], [1.5, 0, 4])],
  // felina: zigomi alti e larghi, mento piccolo, occhi lunghi con la coda su, naso sottile, arco del labbro netto
  eclissario_f: [L([[1610, 0], [1650, 2.5], [1670, 4], [1690, 3], [1712, 2], [1735, -1], [1770, -1], [1845, 0]]), Q([[1600, -3], [1645, -4], [1684, -1], [1700, 0], [1745, 1.5], [1775, 3], [1845, 3]]),
    ...CIMA(6), SERENO(4.5, 2.5), T([46, 1767, 132], [20, 10, 30], [0, 1.5, 1.5]), ...occhio({ x: -4.5, z: .5, D: -2, giro: 6, alto: -.06, largo: .08 }), ...naso({ ponte: 2, radice: 2.5, punta: [1.5, -1.5], stretto: -.14, ali: -.18 }), T([56, 1722, 98], [17, 12, 32], [1.5, 2, 5]), T([44, 1694, 112], [18, 18, 32], [-1.5, 0, -3]),
    ...labbra(1684, { largo: .06, sopra: .8, sotto: 1, avanti: -1, arco: 1.1, angoli: .8 }), T([0, 1650, 138], [22, 14, 26], [0, 0, 3]), S([0, 1650, 132], [34, 18, 40], [-.04, 0, 0], .3)],
  // dolce: viso corto e tondo, guance piene, occhi grandi e bassi, naso piccolo all'insù, labbra piene, mento corto
  sciamana_f: [L([[1610, 0], [1640, 3], [1660, 6.5], [1680, 7], [1700, 4], [1725, 0], [1770, 2], [1800, 3], [1845, 1]]), Q([[1600, 4], [1645, 7], [1684, 3], [1700, 2], [1745, -2], [1775, -3], [1845, -2]]),
    P([[1750, 0], [1775, 2], [1800, 3.5], [1825, 2], [1845, 0]], 30, 80), ...CIMA(6), SERENO(4, 2.5), T([40, 1764, 136], [26, 10, 30], [0, 2.5, -1]), ...occhio({ x: -2.5, z: -1.5, D: -1.5, giro: 1, alto: .14, largo: .04 }), ...naso({ ponte: -3.5, radice: -2, punta: [3, -5], stretto: 0, ali: -.14, base: 1 }), T([46, 1704, 114], [22, 18, 34], [2.5, 0, 4.5]),
    ...labbra(1686.5, { largo: -.04, sopra: 1.4, sotto: 1.6, avanti: -.5, arco: .6, angoli: 1.4 }), T([0, 1648, 137], [24, 14, 28], [0, 0, 1])],
  // atletica: viso ovale e asciutto, sopracciglio dritto, occhi a mandorla distanti, naso dritto, mandibola più larga
  ninja_f: [L([[1700, 1], [1720, -2], [1745, -2], [1775, 0], [1845, 0]]), P([[1745, 0], [1760, 2.5], [1780, -1], [1805, -3], [1845, 0]], 25, 75), ...CIMA(6), SERENO(4.5, 1.5), T([44, 1766, 134], [22, 10, 30], [0, -1.5, 1.5]), ...occhio({ x: -.5, z: -1, D: -2, giro: 3, alto: -.14, largo: .05 }), ...naso({ ponte: 3.5, radice: 1, punta: [-1, 0], stretto: .06, ali: 0 }), T([58, 1716, 98], [18, 13, 34], [1, -2, 3])],
};
for (const [a, b] of [['pesante_n', 'ninja'], ['pesante_e', 'eclissario'], ['pesante_s', 'sciamana'], ['pesante_nf', 'ninja_f'], ['pesante_ef', 'eclissario_f'], ['pesante_sf', 'sciamana_f']]) VOLTI[a] = VOLTI[b];
/** collo e orecchie: la mandibola di fronte si stacca dal collo. linea: la quota della mandibola andando avanti; quanto resta largo il collo; quanto le orecchie restano in fuori */
const LINEA_U = [[-40, 1706], [0, 1690], [40, 1667], [130, 1637]], LINEA_D = [[-40, 1712], [0, 1694], [40, 1672], [125, 1644]];
export const COLLO = { eclissario: [LINEA_U, .80, .45, 9], sciamana: [LINEA_U, .93, .5, 9], ninja: [null, 1, .5, 0], eclissario_f: [LINEA_D, .84, .10, 3], sciamana_f: [LINEA_D, .86, .4, 3], ninja_f: [null, 1, .4, 0] };
const retta = (T_, x) => { let i = 0; while (i < T_.length - 2 && x > T_[i + 1][0]) i++; const [a, b] = [T_[i], T_[i + 1]], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
/** prima i pezzi del volto, dove li ha la testa di partenza, poi larghezze, profilo e altezze di tutta la testa */ for (const V of Object.values(VOLTI)) if (!V.fatto) { V.sort((a, b) => !!(a.avanti || a.fianco || a.alto) - !!(b.avanti || b.fianco || b.alto)); Object.defineProperty(V, 'fatto', { value: 1 }); }
/** dove va un punto [x, z, D] della testa di partenza */
export function deforma(corpo, p) {
  let [x, z, D] = p; const g = Math.sign(x); let a = Math.abs(x); const [linea, stretto, orecchie, gola] = COLLO[corpo.replace(/^pesante_(.)(f?)$/, (_, k, f) => ({ n: 'ninja', e: 'eclissario', s: 'sciamana' })[k] + (f && '_f'))];
  if (z > 1690 && z < 1785 && D < 78 && D > 28) { const base = retta([[1690, 52], [1705, 56], [1720, 60], [1760, 66], [1785, 68]], z), w = liscio(1692, 1702, z) * liscio(1785, 1765, z); if (a > base) a = base + (a - base) * (1 - (1 - orecchie) * w); }
  if (linea) { const sotto = liscio(3, -8, z - retta(linea, D)) * liscio(1562, 1600, z); a *= 1 + (stretto - 1) * sotto; D -= gola * sotto * liscio(25, 65, D) * liscio(1575, 1600, z); }
  for (const e of VOLTI[corpo]) {
    if (e.avanti) { D += tab(e.avanti, z) * liscio(e.a1, e.a0, a) * liscio(60, 105, D); continue; }
    if (e.fianco) { a += tab(e.fianco, z) * liscio(.25, .95, a / tab(LARGO, z)) * liscio(e.da - 1, e.da, D) * liscio(e.a + 1, e.a, D) * liscio(152, 120, D); continue; }
    if (e.alto) { z += tab(e.alto, z); continue; }
    const q = Math.hypot((a - e.c[0]) / e.r[0], (z - e.c[1]) / e.r[1], (D - e.c[2]) / e.r[2]); if (q >= 1) continue; const w = 1 - liscio(e.piatto, 1, q);
    if (e.d) { a += e.d[0] * w * Math.min(1, a / 4); z += e.d[1] * w; D += e.d[2] * w; }
    else if (e.s) { a = Math.max(0, a + (a - e.c[0]) * e.s[0] * w); z += (z - e.c[1]) * e.s[1] * w; D += (D - e.c[2]) * e.s[2] * w; }
    else { const r = e.g * Math.PI / 180 * w, u = a - e.c[0], v = z - e.c[1]; a = Math.max(0, e.c[0] + u * Math.cos(r) - v * Math.sin(r)); z = e.c[1] + v * Math.cos(r) + u * Math.sin(r); }
  }
  return [g * a, z, D];
}
/** dove finiscono i segni del viso, in metri: occhio (lato, quota, pendenza), base del naso, bocca, mento. Il gioco li usa per rimettere ombre, barba e iridi al posto giusto (opaco.ts); poi il colore dell'iride */
const IRIDI = { eclissario: [.085, .060, .150], eclissario_f: [.120, .060, .175], sciamana: [.095, .050, .022], sciamana_f: [.140, .070, .025], ninja: [.045, .085, .060], ninja_f: [.050, .110, .075] };
export function segni(corpo) { const donna = /f$/.test(corpo), m = (p) => deforma(corpo, p), o = m([33, 1745, 128]), a = m([24, 1745, 128]), b = m([42, 1745, 128]), k = { ninja_f: 1684, sciamana_f: 1686.5 }[corpo] ?? (donna ? 1684 : 1680), v = (y) => +(y / 1e3).toFixed(5);
  return [v(o[0]), v(o[1]), +((b[1] - a[1]) / (b[0] - a[0])).toFixed(4), v(m([0, donna ? 1699 : 1696, 150])[1]), v(m([0, k, 150])[1]), v(m([0, 1638, 140])[1]), ...IRIDI[corpo.replace(/^pesante_(.)(f?)$/, (_, q, f) => ({ n: 'ninja', e: 'eclissario', s: 'sciamana' })[q] + (f && '_f'))]]; }
