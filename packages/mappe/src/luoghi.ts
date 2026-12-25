// Gli oggetti dei luoghi nuovi della valle: segni che si vedono da lontano, accampamenti, orti, cortile dei manichini. Il client li disegna, la simulazione ne ricava gli ingombri.
import type { Posa } from './disposizione.ts';
import dati from './valle_lumeria.json' with { type: 'json' };
import { CRIPTA, LAGO, TUMULI } from './terre.ts';

const P = (g: string, m: string, x: number, z: number, giro = 0, s = 1, y = 0): Posa => ({ g, m, x, z, giro, s, y });
const giro = (x: number, z: number, r: number, quanti: number, fai: (x: number, z: number, verso: number, k: number) => Posa, da = 0): Posa[] => Array.from({ length: quanti }, (_, k) => { const a = da + k * 2 * Math.PI / quanti; return fai(x + Math.sin(a) * r, z + Math.cos(a) * r, a * 180 / Math.PI, k); });
const fila = (g: string, x0: number, z0: number, x1: number, z1: number): Posa[] => { const n = Math.round(Math.sqrt((x1 - x0) ** 2 + (z1 - z0) ** 2) / 2), a = Math.atan2(-(z1 - z0), x1 - x0) * 180 / Math.PI; return Array.from({ length: n }, (_, i) => P(g, 'staccionata', x0 + (x1 - x0) * (i + 0.5) / n, z0 + (z1 - z0) * (i + 0.5) / n, a)); };
const nel = (x: number, z: number, g: number, u: number, v: number): [number, number] => { const a = g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x + c * u + s * v, z - s * u + c * v]; };

/** Il fuoco in mezzo alle tende dei predoni. */
export const CAMPO = { x: -382.5, z: -291.5 };

export const POSE_TERRE: Posa[] = [
  // il nido dell'Allevatrice, fuori dal portale dietro il recinto dei cavalli
  /* il nido con le uova dei famigli, accanto all'Allevatrice */ P('cova', 'cova', -10.6, -28.7, 75), P('nido', 'cesti', -12.2, -27.6, 70, 0.8),
  // gli attrezzi del Minatore: carriola di pietre e pali, accanto alla vena
  P('miniera', 'carretto', -87.4, -201.6, 200, 0.9), P('miniera', 'casse', -81.6, -199.2, 25, 0.8),
  // orti: il lato verso i cinghiali è rotto
  ...fila('orti', 50, 50, 60, 50), ...fila('orti', 64, 50, 74, 50), ...fila('orti', 74, 50, 74, 56), P('orti', 'staccionata_rotta', 74.6, 59, 70), P('orti', 'staccionata_rotta', 75, 65, 110), ...fila('orti', 74, 70, 50, 70), ...fila('orti', 50, 70, 50, 62), ...[53, 57, 65, 69].map((x) => P('orti', 'solco', x + 1, 61, 0)), P('orti', 'cesti', 60.4, 52.2, 30), P('orti', 'carretto', 47.4, 56, 70),
  // la cassa sbagliata: il carretto con le botti
  P('carretto', 'carretto', -55.4, 54.6, 140), P('carretto', 'botti', -55.6, 51.2, 20), P('carretto', 'sacchi', -52.6, 55.8, 80, 0.9),
  // il posto di guardia al passo del nord
  P('guardia', 'torre', -35.6, -225.4, 36), P('guardia', 'tettoia', -33.4, -234.6, 100, 0.9), P('guardia', 'stendardo', -25.4, -225.6, 30), P('guardia', 'casse', -29.8, -224.4, 20), P('guardia', 'rastrelliera', -35.2, -230.4, 90),
  // la strada del pastore e quella del carro
  P('tracce', 'staccionata_rotta', -47.6, -198, 40), P('tracce', 'cesti', -20, -256, 20, 0.7), P('tracce', 'tronco_caduto', -94, -325.4, 20, 0.8), P('tracce', 'segnavia', -96.6, -333.6, 150), P('passo', 'segnavia', 178, -186, 60),
  // Cedrombra: il Cedro Nero e il campo dei predoni, attorno alla piazza del covo: tenda grande, fucina, tettoia
  P('cedro', 'cedro_nero', -112, -404, 0, 1.32), P('predoni', 'tenda', -424.6, -259.4, 34, 1.5), P('predoni', 'insegna', -416, -258.6, 20), P('predoni', 'insegna', -427.8, -268.4, 20),
  P('predoni', 'tettoia', -440.4, -313.4, 80, 1.2), P('predoni', 'mola', -438, -318, 30), P('predoni', 'catasta', -434, -319.4, 5), P('predoni', 'rastrelliera', -438.6, -307.4, 60),
  P('predoni', 'tettoia', -403.4, -348.6, 10, 1.3), P('predoni', 'casse', -397, -347, 40), P('predoni', 'botti', -408.6, -346.6, 0),
  // il campo grande: tre tende girate verso il fuoco, una crollata, il bottino ammucchiato attorno
  P('campo', 'tenda', -374.2, -289.5, 256), P('campo', 'tenda', -380, -282.4, 196), P('campo', 'tenda_giu', -376.6, -299, 322), P('campo', 'falo', CAMPO.x, CAMPO.z, 30), P('campo', 'casse', -386.6, -286.4, 40), P('campo', 'sacco', -377.6, -293.8, 120), P('campo', 'botti', -375.4, -284.6, 20), P('campo', 'giare', -384.8, -284.2, 60), P('campo', 'ceppo', -384.9, -293.6, 0), P('campo', 'ceppo', -380.6, -294.2, 70), P('campo', 'rastrelliera', -370.6, -293.6, 256), P('campo', 'insegna', -371.4, -284.6, 230),
  // dal sentiero al fuoco: lo stendardo con gli artigli all'imbocco, un altro davanti alle tende, il bottino lasciato a metà strada
  P('campo', 'insegna', -375.2, -321.4, 200), P('campo', 'insegna', -385.6, -298.4, 250), P('campo', 'casse', -379.8, -306.4, 65, 0.85), P('campo', 'sacco', -381.6, -304.4, 20), P('campo', 'botti', -376.2, -305.2, 80, 0.9), P('campo', 'sacco', -386.4, -290, 200, 0.9), P('campo', 'giare', -379.4, -287.6, 10),
  P('predoni', 'tenda', -376.6, -322.4, 230), P('predoni', 'casse', -372.4, -299, 70), P('predoni', 'sacco', -399.6, -278.4, 10),
  // tronchi caduti, fuori da sentieri e radure
  ...([[-78, -372, 30, 1.25], [-138, -352, 100, 1], [-70, -444, 160, 1.1], [-168, -420, 60, 1.35], [-146, -440, 200, 0.9], [-30, -388, 340, 1.05]] as const).map(([x, z, g, s]) => P('tronchi_e', 'tronco_caduto', x, z, g, s)),
  ...([[-352, -300, 20, 1.2], [-424, -414, 130, 1.3], [-372, -416, 70, 1], [-466, -312, 250, 1.1], [-352, -392, 310, 1.25], [-420, -226, 40, 1.05]] as const).map(([x, z, g, s]) => P('tronchi_o', 'tronco_caduto', x, z, g, s)),
  // il Pino Solo sull'isola del lago
  P('isola', 'cedro_nero', LAGO.isola.x, LAGO.isola.z, 60, 0.46),
  // Tumuli: il cerchio di pietre alte, il tumulo aperto, il cerchio della Campana, la porta della Cripta
  ...giro(384, -376, 22, 9, (x, z, a, k) => P('cerchio', k % 3 === 1 ? 'monolite_b' : 'monolite', x, z, a, 1 + (k * 7 % 4) * 0.16), 0.24).filter((_, k) => k !== 2), P('cerchio', 'colonna_giu', 394, -350, 30, 1.1),
  P('tumulo', 'lastra', 409, -392.8, 40), P('tumulo', 'lastra', 415.6, -391.4, -30), P('tumulo', 'casse', 407.4, -384.4, 10), ...giro(318, -448, 8.6, 7, (x, z, a, k) => P('campana', k % 2 ? 'monolite_b' : 'monolite', x, z, a, 0.62 + (k * 5 % 3) * 0.1), 0.6),
  // i tumuli: pietre in piedi sulla cima o in cerchio al piede; quello d'ingresso porta una mensola di pietra, il più grande una corona
  ...TUMULI.flatMap(([x, z, r], k): Posa[] => { const g = x < 390 ? (z < -420 ? 'tumuli_no' : 'tumuli_o') : z < -400 ? 'tumuli_ne' : 'tumuli_e'; if (r > 15) return giro(x + 1.5, z - 1.5, 7.2, 5, (a, b, v, i) => P('corona', i % 2 ? 'monolite_b' : 'monolite', a, b, v, 1.3 + (i * 3 % 4) * 0.16), 0.9);
    const cima = k === 0 || k === 8 ? [P(g, 'monolite_b', x - 1.15, z, 90, 0.58), P(g, 'monolite', x + 1.15, z, 90, 0.62), P(g, 'lastra', x, z, 4, 1.28, 2.05)] : k === 7 ? [] : [P(g, k % 2 ? 'monolite_b' : 'monolite', x + 0.4, z - 0.3, 40 + k * 50, 0.8 + (k % 3) * 0.16)];
    return [...cima, ...(k % 2 === 1 || k === 0 ? giro(x, z, r + 0.4, 7, (a, b, v, i) => P(g, i % 3 ? 'monolite' : 'monolite_b', a, b, v + (i * 37 % 40) - 20, 0.34 + (i * 5 % 4) * 0.07, -0.1 * (i % 3)), k).filter((_, i) => i !== k % 7) : [])]; }),
  P('tumuli_o', 'albero_secco', 306, -356, 30, 1.5), P('tumuli_o', 'albero_secco', 340, -330, 200, 1.2), P('tumuli_e', 'albero_secco', 452, -326, 80, 1.6), P('tumuli_ne', 'albero_secco', 436, -444, 300, 1.4), P('tumuli_no', 'albero_secco', 384, -462, 120, 1.5),
  P('cripta', 'porta_cripta', CRIPTA.x, CRIPTA.z, CRIPTA.giro, 1, -0.42), ...([['colonna_alta', -5.7, 6.8, 1.12, 0], ['colonna_bassa', 5.8, 7, 1.1, -0.1], ['colonna_bassa', -6.5, 11.8, 0.95, -0.55], ['colonna_alta', 6.7, 12.4, 1, -0.75], ['colonna_alta', -6.3, 17, 0.92, -1.7], ['colonna_giu', 8.4, 18.4, 1.05, 0]] as const).map(([m, u, v, s, y]) => P('cripta', m, ...nel(CRIPTA.x, CRIPTA.z, CRIPTA.giro, u, v), v * 23, s, y)), P('cripta', 'rovina_blocchi', ...nel(CRIPTA.x, CRIPTA.z, CRIPTA.giro, 7.6, 9.4), 70, 0.9), P('cripta', 'rovina_moncone', ...nel(CRIPTA.x, CRIPTA.z, CRIPTA.giro, -8.6, 14), 20, 1, -0.2),
  // Gola delle Braci: guglie di pietra nera attorno alla Bocca, il campo di Ramiro
  ...giro(438, -112, 24, 7, (x, z, a, k) => P('bocca', 'guglia_nera', x, z, a, 1 + (k * 5 % 3) * 0.35), 1.1).filter((_, k) => k < 4 && k !== 0), P('bocca_alta', 'guglia_nera', 479, -92, 120, 4.1), P('bocca_alta', 'guglia_nera', 468, -74, 250, 2.1), P('gola_centro', 'guglia_nera', 401.6, -78.2, 60, 1.15), P('gola_centro', 'guglia_nera', 404.4, -76.6, 200, 0.6), P('gola_centro', 'guglia_nera', 391.4, -90.4, 330, 0.9), P('bocca2', 'guglia_nera', 416, 116, 30, 1.3), P('bocca2', 'guglia_nera', 366, 24, 80, 1.1), P('bocca3', 'guglia_nera', 414, -226, 10, 1.5), P('bocca3', 'guglia_nera', 376, -222, 200, 1.3),
  P('ramiro', 'tenda', 472.6, 40.4, 300, 1.2), P('ramiro', 'insegna', 463.6, 36.2, 20), P('ramiro', 'casse', 472, 49, 40), P('bocca', 'ossa', 470, -120, 40, 1.4), P('bocca', 'ossa', 459, -123, 160, 1.2),
  // i posti dei mostri con un nome: trappola, buca di fango, tana, ossa, quercia dei nastri, roccia alta
  P('codamozza', 'casse', 195.4, -24.6, 20, 0.8), P('codamozza', 'paletto', 193.6, -26.6, 0), P('grugno', 'albero_secco', 194.6, 150, 40, 1.2), P('grugno', 'albero_secco', 183, 152.4, 160, 1), P('squarcio', 'ossa', -178, 154.6, 60, 1.2), P('squarcio', 'tronco_caduto', -176.6, 164, 40, 1),
  P('mozzo', 'ossa', -22, -280.6, 30, 1.3), P('mozzo', 'ossa', -32.4, -281, 130, 1.1), P('mozzo', 'albero_secco', -20.4, -272.6, 20, 1.3), P('orsa', 'cedro_nero', -424, 321, 0, 0.55), P('orsa', 'stendardo', -418, 319.4, 20),
  // sud: campo delle ossa e tana del Lupo Alfa
  ...giro(438, 318, 22, 6, (x, z, a, k) => P('ossa', k % 2 ? 'ossa' : 'rovina_moncone', x, z, a * 1.7, 1.3)), P('ossa', 'albero_secco', 420, 337, 40, 1.4), P('ossa', 'rovina_arco', 452, 340, 200),
  P('tana', 'guglia_nera', -382, 432, 0, 1.4), P('tana', 'ossa', -368, 430.4, 40, 1.3), P('tana', 'ossa', -379, 418, 140, 1), P('tana', 'albero_secco', -364, 420, 100, 1.4),
  ...dati.falo.map((f, k) => P('falo' + k, 'falo', f.x, f.z, k * 50)),
];
