// Le ricette dei suoni registrati: ogni nome ha le sue varianti. Regole e misure in docs/38-studio-suoni.md. I numeri dopo `pz` sono: registrazione, da, a (secondi).
import { creaCaso } from '@vaelora/shared';
import { coda, filtro, inviluppo, picco, rumore, satura, soffio, tonfo } from '../../apps/client/src/audio/sintesi.ts';
import { cuoci } from '../../apps/client/src/audio/ricette.ts';
import { attacco, cima, pz, strati } from './banco.mjs';
const P2 = Math.PI * 2; let seme = 7; const caso = () => creaCaso(1000 + seme++);
const v = (lista, f) => lista.map((x, i) => () => f(x, i, caso()));

// ---------------------------------------------------------------- pezzi comuni
/** la nota della lama: parte da 2.000 Hz e scende a 1.000. È aria strettissima, non un fischio: così non sembra elettronica */
const lama = (sec, da = 2050, a = 1050) => { const c = caso(), f = (k) => (t) => k * (a + (da - a) * Math.exp(-t / (sec * 0.45))); return strati(...[[1, 1], [1.52, 0.6], [2.31, 0.4]].map(([k, vol]) => { const s = inviluppo(filtro(filtro(rumore(sec, c), 'banda', f(k), 16), 'banda', f(k), 9), [[0, 0], [Math.min(0.05, sec / 4), 1], [sec, 0]]), p = picco(s) || 1; return [s, vol / p]; })); };
/** il peso: 60-200 Hz più una copia a 300-600, che si sente anche dal telefono */
const peso = (c, sec, f = 120) => strati([inviluppo(filtro(filtro(rumore(sec, c), 'basso', f * 1.6), 'basso', f * 1.6), [[0, 0], [sec * 0.35, 1], [sec, 0]]), 5], [inviluppo(filtro(rumore(sec, c), 'banda', f * 3.4, 1.1), [[0, 0], [sec * 0.35, 1], [sec, 0]]), 0.55]);
/** boato: colpo basso che scende */ const botto = (c, sec, f = 90, forte = 1) => satura(strati([tonfo(sec, f * 1.9, f * 0.45, sec * 0.28, 0.07), forte], [inviluppo(filtro(rumore(sec, c), 'basso', (t) => 160 + 1500 * Math.exp(-t / 0.12)), [[0, 0], [0.004, 1], [sec, 0]]), 1.6 * forte]), 1.8);
/** mette la cima del pezzo a quell'istante */ const a = (s, t) => { const k = cima(s); return k > t ? [s.slice(Math.round((k - t) * 32000)), 0] : [s, t - k]; };
const su = (s, vol, t) => { const [x, d] = a(s, t); return [x, vol, d]; };

// aria: fendenti leggeri e pesanti; la cima cade a 0,12 secondi, dove il gioco mette il contatto
const ARIA = [[263595, 0, 0.21], [263595, 0.5, 0.74], [263595, 1.04, 1.29], [263595, 1.5, 1.84], [380488, 0.28, 0.52], [420670, 0, 0.37], [389590, 0, 0.31], [420668, 0, 0.2]];
const PESANTI = [[367182, 0.08, 0.46], [380488, 1.08, 1.6], [380488, 2.44, 2.96], [215160, 1.84, 2.09], [268226, 0.12, 0.8]];
const VUOTO = 0.12;
const aria = (i, tono = 1) => { const [id, d, f] = ARIA[i % ARIA.length]; return pz(id, d, f, { tono, alto: 160, su: 0.01, giu: 0.06 }); };
const pesante = (i, tono = 1) => { const [id, d, f] = PESANTI[i % PESANTI.length]; return pz(id, d, f, { tono, alto: 70, su: 0.02, giu: 0.1 }); };
const fendente = (i, c, { tono = 1, basso = 0.5, filo = 0.16, lungo = 0.3 } = {}) => strati(su(aria(i, tono), 0.8, VUOTO), su(peso(c, lungo, 115 * tono), basso, VUOTO), [lama(lungo * 0.9, 2050 * tono, 1050 * tono), filo, VUOTO - 0.05]);
const pesanteAria = (i, c, tono = 1) => strati(su(pesante(i, tono), 0.9, VUOTO + 0.02), su(aria(i + 3, 0.72), 0.35, VUOTO + 0.03), su(peso(c, 0.46, 92), 0.85, VUOTO + 0.03), [lama(0.42, 1900, 850), 0.16, VUOTO - 0.03]);

// contatti: la carne è un pugno vero più un taglio; il metallo solo dove serve
const PUGNI = [[244513, 0, 0.22], [348243, 0, 0.22], [259542, 0.14, 0.3], [259542, 1.47, 1.62], [259542, 2.7, 2.86]];
const TAGLI = [[411122, 0.36, 0.62], [411122, 0.5, 0.8]];
const carne = (i, tono = 1) => { const [id, d, f] = PUGNI[i % 5]; return attacco(pz(id, d, f, { tono, su: 0.001, giu: 0.05 })); };
const taglio = (i, tono = 1) => { const [id, d, f] = TAGLI[i % 2]; return pz(id, d, f, { tono, alto: 500, su: 0.003, giu: 0.08 }); };
const FERRI = [[442769, 0, 0.5], [334169, 0.02, 0.45], [481962, 0.4, 0.95], [434896, 0, 0.6]];
const ferro = (i, tono = 1, giu = 0.2) => { const [id, d, f] = FERRI[i % FERRI.length]; return attacco(pz(id, d, f, { tono, alto: 350, su: 0.001, giu })); };
const colpo = (i, c, { forte = 1, tono = 1 } = {}) => satura(strati([carne(i, tono), 0.95], [taglio(i, tono), 0.4, 0.004], [tonfo(0.24, 185 * tono, 58, 0.06 * forte), 0.7], [lama(0.2, 2300 * tono, 1050), 0.12, 0.01]), 1.5);
const SASSI = [[512243, 0.34, 0.75], [512243, 2.6, 3.3], [512243, 4.03, 4.8], [512243, 6.47, 7.6]];
const sasso = (i, tono = 1, giu = 0.2) => { const [id, d, f] = SASSI[i % 4]; return attacco(pz(id, d, f, { tono, su: 0.001, giu })); };
const BOTTI = [[251401, 0.04, 3], [259300, 0, 4], [366086, 0, 5], [408141, 0, 2.4], [222517, 0, 3], [177242, 0.55, 3.5]];
const grande = (i, sec, tono = 1, giu = 0.5) => { const [id, d, f] = BOTTI[i % BOTTI.length]; return pz(id, d, Math.min(f, d + sec * tono), { tono, su: 0.001, giu }); };
const fiamma = (sec, tono = 1) => pz(267887, 0, Math.min(1.15, sec * tono), { tono, su: 0.01, giu: 0.25 }), vampa = (tono = 1) => pz(442872, 0, 0.85, { tono, su: 0.004, giu: 0.3 });

// voci
const VM_COLPO = [[474651, 0.1, 0.6], [474651, 1.29, 1.7], [474651, 2.42, 2.72], [474651, 4.64, 5.14], [464485, 0.18, 0.64], [319104, 2.78, 3.3], [319104, 3.72, 4.2]];
const VM_LUNGO = [[474651, 3.48, 4.14], [521832, 0, 0.82], [319104, 11.58, 12.05]];
const VM_DOLORE = [[319104, 6.09, 6.52], [319104, 6.89, 7.22], [128227, 2.18, 2.5], [128227, 9.83, 10.17], [128227, 10.45, 10.78], [218895, 11.12, 11.45]];
const VM_MORTE = [[218895, 9.73, 10.25], [610998, 12.66, 14.12], [610998, 19.25, 20.5]];
const VF_COLPO = [[218908, 1.27, 1.48], [218908, 4.22, 4.39], [218908, 5.98, 6.19], [218908, 7.88, 8.19], [218908, 8.54, 8.87], [242623, 0.02, 0.35]];
const VF_LUNGO = [[218908, 4.86, 5.24], [218908, 12.27, 12.58]], VF_DOLORE = [[218908, 3.19, 3.47], [218908, 2.09, 2.3], [218908, 14.65, 14.94], [242622, 0.06, 0.36]], VF_MORTE = [[218908, 4.86, 5.24], [218908, 12.27, 12.58]];
const voce = (l, tono = 1) => v(l, ([id, d, f]) => pz(id, d, f, { tono, alto: 90, su: 0.006, giu: 0.06 }));

// passi: contatto della pianta più il terreno
const passo = (id, pezzi, tono = 1, o = {}) => v(pezzi, ([d, f], i, c) => strati([attacco(pz(id, d, f, { tono, alto: 70, su: 0.004, giu: 0.06, ...o })), 0.9], [tonfo(0.09, 120 * tono, 62, 0.022), 0.3]));
const incudine = [[363169, 0.12, 0.6], [363169, 1.58, 2.1], [363169, 3.06, 3.5], [363169, 4.37, 4.9], [270588, 0.4, 1.2], [270589, 0.26, 1.1]];
const batte = (i, tono = 1) => { const [id, d, f] = incudine[i]; return attacco(pz(id, d, f, { tono, alto: 250, su: 0.001, giu: 0.3 })); };
const campana = (sec = 6, tono = 1) => pz(397352, 0.3, 0.3 + sec * tono, { tono, su: 0.002, giu: sec * 0.5 });

const lamaFuori = (i) => pz(...[[107589, 0, 0.7], [471147, 0.3, 1]][i % 2], { alto: 400, giu: 0.1 });
/** pacco -> nome -> varianti. `come`: nome del suono calcolato da cui prende il volume (se non è lo stesso). */
export const PACCHI = {
  // quello che si sente nei primi secondi
  base: {
    passo_erba: passo(331167, [[1.03, 1.35], [3.02, 3.4], [4.64, 5.1], [8.88, 9.26], [9.93, 10.3], [13.86, 14.2]], 1, { basso: 7000 }),
    passo_terra: passo(264469, [[8.59, 8.75], [10.7, 10.88], [11.8, 11.98], [12.77, 13], [13.12, 13.27], [13.38, 13.62]], 1, { basso: 6500 }),
    passo_pietra: passo(521590, [[0.08, 0.24], [0.67, 0.82], [1.24, 1.4], [1.79, 1.99], [2.38, 2.6], [3, 3.18]]),
    fendente: v([0, 1, 2, 3, 4, 5], (i, _, c) => fendente(i, c)),
    fendente_leggero: v([0, 2, 4, 6, 7], (i, _, c) => fendente(i, c, { tono: 1.3, basso: 0.22, filo: 0.12, lungo: 0.22 })),
    fendente_forte: v([0, 1, 2, 3], (i, _, c) => pesanteAria(i, c)),
    mancato: v([1, 3, 5], (i, _, c) => fendente(i, c, { tono: 0.9, basso: 0.2, filo: 0.04 })),
    colpo: v([0, 1, 2, 3, 4, 5], (i, _, c) => colpo(i, c, { tono: 0.95 + (i % 3) * 0.05 })),
    colpo_critico: v([0, 1, 2], (i, _, c) => satura(strati([colpo(i, c, { forte: 1.8, tono: 0.85 }), 1], [ferro(i, 0.8, 0.35), 0.4, 0.006], [botto(c, 0.5, 95), 0.7], [lama(0.32, 2600, 900), 0.2, 0.02]), 1.4)),
    colpo_ferro: v([0, 1, 2, 3], (i, _, c) => strati([ferro(i, 0.9), 0.7], [carne(i, 0.85), 0.6])),
    colpo_pietra: v([0, 1, 2, 3, 1], (i, k, c) => strati([sasso(i, 1.25 - k * 0.06, 0.15).slice(0, 14000), 0.9], [ferro(k, 1.05), 0.35], [tonfo(0.2, 160, 70, 0.05), 0.5])),
    colpito: v([1, 0, 2, 3], (i, _, c) => satura(strati([carne(i, 0.8), 1], [tonfo(0.3, 150, 48, 0.08), 0.8], [taglio(i, 0.8), 0.25]), 1.5)),
    parata: v([0, 1, 2, 3], (i) => strati([ferro(i, 1.05, 0.4), 0.9], [tonfo(0.15, 190, 80, 0.04), 0.4])),
    schivata: v([5, 6, 1], (i, _, c) => strati(su(aria(i, 0.8), 0.7, 0.11), [pz(384901, 0.04, 0.4, { basso: 4000 }), 0.22, 0.24], su(peso(c, 0.3, 100), 0.3, 0.12))),
    salto: v([0, 1], (i, _, c) => strati(su(aria(i + 4, 1.1), 0.5, 0.08), [tonfo(0.08, 140, 90, 0.02), 0.5])),
    atterra: v([[8.88, 9.26], [9.93, 10.3], [13.86, 14.2]], ([d, f]) => strati([pz(331167, d, f, { tono: 0.8 }), 0.8], [tonfo(0.22, 150, 52, 0.06), 0.9])),
    voce_m_colpo: voce(VM_COLPO), voce_m_lungo: voce(VM_LUNGO), voce_m_dolore: voce(VM_DOLORE), voce_m_morte: voce(VM_MORTE),
    voce_f_colpo: voce(VF_COLPO), voce_f_lungo: voce(VF_LUNGO, 0.95), voce_f_dolore: voce(VF_DOLORE), voce_f_morte: voce(VF_MORTE, 0.85),
    aurei: v([[17502, 0.25, 0.7], [443334, 0.02, 0.9], [174629, 6.43, 7], [174629, 0, 0.45]], ([id, d, f]) => attacco(pz(id, d, f, { basso: 11000, giu: 0.15 }))),
    raccolta: v([[338260, 0.27, 0.7], [492343, 14.5, 14.95], [492343, 18.24, 18.7]], ([id, d, f]) => strati([pz(id, d, f, { basso: 8000 }), 0.8], [tonfo(0.09, 200, 110, 0.025), 0.4])),
    pozione: v([0, 1], (i) => strati([pz(574077, 0, 0.4, { tono: 1 - i * 0.08 }), 0.9], [pz(639429, 0.16, 1.2, { giu: 0.6 }), 0.16, 0.2])),
    ui_apri: v([[492343, 5.15, 5.6], [492343, 14.5, 14.95]], ([id, d, f]) => pz(id, d, f, { basso: 6000, giu: 0.12 })),
    ui_chiudi: v([[492343, 9.12, 9.5], [492343, 16.9, 17.3]], ([id, d, f]) => pz(id, d, f, { basso: 5000, tono: 0.9, giu: 0.12 })),
    ui_pagina: v([[397548, 0.02, 0.46], [136778, 0.08, 0.9]], ([id, d, f]) => pz(id, d, f)),
    arma_presa: v([[107589, 0, 0.75], [467291, 0.1, 0.75]], ([id, d, f]) => strati([pz(id, d, f, { alto: 200, giu: 0.25 }), 0.8], [pz(501015, 0.36, 0.7, { tono: 1.1 }), 0.25])),
    arma_riposta: v([[107589, 0, 0.7], [471147, 0.3, 1]], ([id, d, f]) => { const s = pz(id, d, f, { alto: 200, tono: 0.85, giu: 0.1 }).reverse(); return strati([s, 0.7], [tonfo(0.12, 210, 95, 0.03), 0.8, s.length / 32000 - 0.03], [pz(501015, 0.36, 0.6, { tono: 1.2 }), 0.3, s.length / 32000 - 0.06]); }),
    armatura_messa: v([0, 1], (i) => strati([pz(361798, 1.96 + i * 3.1, 3 + i * 3.1, { basso: 9000, su: 0.05, giu: 0.4 }), 0.5], [pz(501015, 0.36, 1.25, { tono: 1 + i * 0.1, giu: 0.2 }), 0.6, 0.05], [ferro(1, 0.7, 0.3), 0.3, 0.55], [tonfo(0.18, 170, 80, 0.05), 0.6, 0.55])),
    armatura_tolta: v([0, 1], (i) => strati([pz(501015, 0.36, 1.2, { tono: 0.9 + i * 0.08 }), 0.6], [pz(361798, 10.8 + i * 1.7, 11.4 + i * 1.7, { basso: 8000, su: 0.02, giu: 0.3 }), 0.5, 0.2])),
    fabbro_martello: v([[0, 1], [2, 3], [1, 2]], ([x, y]) => strati([batte(x, 0.95), 0.9], [batte(y, 1.02), 0.45, 0.13], [tonfo(0.2, 190, 80, 0.05), 0.35])),
    fabbro_riuscito: v([0], (_, __, c) => coda(strati([campana(3, 1.5), 0.6], [batte(4, 1.2), 0.3], [pz(639429, 0.16, 2.4, { giu: 1 }), 0.22, 0.15], [vampa(1.1), 0.3]), 0.8, 0.3)),
    fabbro_fallito: v([0, 1], (i, _, c) => strati([botto(c, 0.6, 85), 0.7], [batte(5, 0.6), 0.35], [soffio(1.1, c, (t) => 5200 * Math.exp(-t * 1.6) + 600, 0.7, [[0, 0], [0.03, 1], [1.1, 0]]), 0.35, 0.05])),
    fabbro_piu9: v([0], (_, __, c) => coda(strati([campana(4.5, 0.9), 0.75], [grande(3, 2), 0.6], [vampa(0.7), 0.5, 0.05], [pz(639429, 0.16, 2.5, { giu: 1.2 }), 0.3, 0.5], [pz(351408, 1.3, 3.6, { giu: 1.4 }), 0.25, 0.4]), 1.5, 0.35)),
  },
  // abilità, premi e Pietre
  forza: {
    ab_colpo_spaccaguardia: v([0, 1], (i, _, c) => strati(su(pesante(i, 1.1), 0.7, 0.1), [colpo(i, c, { forte: 1.6, tono: 0.85 }), 0.9, 0.18], [ferro(i, 0.65, 0.4), 0.6, 0.18], [botto(c, 0.7, 100), 0.7, 0.18], [sasso(0, 1.2), 0.35, 0.2])),
    ab_ruota_tempesta: v([0, 1], (i, _, c) => strati(...[0, 1, 2].flatMap((k) => [su(pesante(i + k, 1 + k * 0.08), 0.6 + k * 0.12, 0.14 + k * 0.3), su(aria(k + i, 0.8), 0.4, 0.2 + k * 0.3), [lama(0.3, 2100, 950), 0.13, 0.08 + k * 0.3]]), su(peso(c, 1.1, 90), 0.6, 0.5), [grande(3, 1.1), 0.6, 0.8], [fiamma(0.8, 1.1), 0.35, 0.7])),
    ab_carica_leone: v([0, 1], (i, _, c) => strati([pz(...VM_LUNGO[i], { tono: 0.92 }), 0.6], su(pesante(4, 0.8), 0.7, 0.34), [colpo(i, c, { forte: 1.8, tono: 0.8 }), 0.9, 0.4], [grande(i, 1.2, 1.1), 0.75, 0.4])),
    ab_fendente_sole: v([0, 1], (i, _, c) => strati([fiamma(0.7, 0.9), 0.35, 0], su(pesante(1, 0.85), 0.7, 0.36), [grande(i * 4, 1.7, 1), 0.95, 0.42], [vampa(0.8), 0.7, 0.44], [ferro(2, 0.6, 0.4), 0.3, 0.42], [campana(1.8, 2), 0.14, 0.42])),
    ab_furia_guerriera: v([0, 1], (i, _, c) => coda(strati([pz(...VM_LUNGO[1 - i], { tono: 0.88 }), 0.9], [botto(c, 0.6, 80), 0.8], [botto(c, 0.6, 80), 0.7, 0.28], [vampa(0.75), 0.5, 0.2]), 0.5, 0.25)),
    ab_lama_ardente: v([0, 1], (i, _, c) => strati([pz(467291, 0.1, 0.8, { alto: 300, tono: 0.95 }), 0.5], [fiamma(1, 0.85 + i * 0.1), 0.9, 0.2], [pz(637523, 4 + i * 5, 5.2 + i * 5, { giu: 0.6 }), 0.35, 0.35], [botto(c, 0.5, 95), 0.5, 0.25])),
    ab_urlo_guerra: v([0, 1], (i, _, c) => coda(strati([pz(521832, 0, 0.82, { tono: 0.8 + i * 0.05, giu: 0.2 }), 1], [pz(474651, 3.48, 4.14, { tono: 0.8 }), 0.5, 0.02], [grande(3, 1.6), 0.6, 0.05]), 0.9, 0.4)),
    ab_pestone_sismico: v([0, 1], (i, _, c) => strati([grande(2, 1.6, 0.9), 0.8], [sasso(3, 0.7, 0.4), 0.7, 0.02], [botto(c, 1.2, 75), 0.9], [pz(222521, 0.5 + i * 3, 2 + i * 3, { giu: 0.9 }), 0.5, 0.1])),
    ab_affondo_ruggente: v([0, 1], (i, _, c) => strati(su(pesante(3, 1.1), 0.6, 0.1), [colpo(i, c, { tono: 0.9 }), 0.8, 0.17], [pz(...VM_COLPO[4]), 0.45, 0.2], su(pesante(0, 0.9), 0.7, 0.46), [colpo(i + 1, c, { forte: 1.7, tono: 0.8 }), 1, 0.52], [grande(3, 1), 0.55, 0.52], [ferro(1, 0.7, 0.3), 0.3, 0.52])),
    ab_pelle_bronzo: v([0, 1], (i, _, c) => strati([campana(2, 0.75 + i * 0.05), 0.75], [ferro(2, 0.55, 0.5), 0.35], [botto(c, 0.5, 100), 0.6], [fiamma(0.9, 0.8), 0.25, 0.05])),
    ab_spirito_indomito: v([0, 1], (i, _, c) => coda(strati([botto(c, 0.45, 72), 0.8, 0.1], [botto(c, 0.45, 72), 0.6, 0.36], [pz(351408, 1.3, 3, { giu: 1 }), 0.25, 0.1], [fiamma(1.1, 0.7), 0.5, 0.15], [pz(121800, 0.12, 2, { tono: 1.2, giu: 1.2 }), 0.3, 0.1]), 0.6, 0.3)),
    // Ninja: leggere, veloci, aria più che peso. Gli istanti sono quelli della simulazione
    ab_lama_volante: v([0, 1], (i, _, c) => strati(su(aria(i, 1.25), 0.8, 0.1), ...[0, 1, 2, 3].map((k) => [aria(k + 4, 1.7 + k * 0.05), 0.22, 0.13 + k * 0.055]), [carne(i, 1.15), 0.7, 0.25], [ferro(3, 1.5, 0.25), 0.3, 0.25])),
    ab_lame_gemelle: v([0, 1], (i, _, c) => strati(...[0, 1, 2, 3, 4].flatMap((k) => { const t = 0.25 + k * 0.1; return [su(aria(k + i, 1.2 + k * 0.05), 0.65, t - 0.03), [carne(k + i, 1.1 + k * 0.04), 0.5 + k * 0.06, t], [lama(0.14, 2500, 1500), 0.1, t]]; }), [colpo(i, c, { tono: 1 }), 0.6, 0.65], [ferro(3, 1.4, 0.3), 0.22, 0.65])),
    ab_passo_ombra: v([0, 1], (i, _, c) => coda(strati([soffio(0.2, c, (t) => 600 + 9000 * t, 0.8, [[0, 0], [0.17, 1], [0.2, 0]]), 0.5], [botto(c, 0.35, 90), 0.6, 0.02], su(aria(i, 1.3), 0.8, 0.19), [colpo(i, c, { tono: 1.05 }), 0.8, 0.2], [soffio(0.7, c, (t) => 3200 * Math.exp(-t * 4) + 300, 0.7, [[0, 0], [0.03, 1], [0.7, 0]]), 0.4, 0.2]), 0.5, 0.25)),
    ab_pioggia_lame: v([0, 1], (i, _, c) => strati(su(peso(c, 0.9, 110), 0.5, 0.45), ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => { const t = 0.3 + k * 0.1; return [su(aria(k + i, 1.35 - (k % 3) * 0.12), 0.5, t - 0.02), [ferro(k, 1.5 + (k % 4) * 0.1, 0.1), 0.16, t]]; }), [carne(1, 1.1), 0.5, 0.4], [carne(2, 1.05), 0.5, 0.7], [carne(3, 1), 0.6, 1])),
    ab_velo_notte: v([0, 1], (i, _, c) => coda(strati([soffio(0.9, c, (t) => 400 + 2600 * Math.sin(t * 3.4) ** 2, 0.9, [[0, 0], [0.3, 1], [0.9, 0]]), 0.6], [botto(c, 0.6, 70), 0.15, 0.2], [pz(639429, 0.16, 2, { tono: 0.8 + i * 0.05, su: 0.3, giu: 1.2 }), 0.22, 0.2]), 0.9, 0.4)),
    ab_veleno_lunare: v([0, 1], (i, _, c) => coda(strati(su(lamaFuori(i), 0.5, 0.15), [soffio(0.8, c, (t) => 5200 - 3000 * t, 1.4, [[0, 0], [0.1, 1], [0.8, 0]]), 0.35, 0.12], [campana(1.4, 1.7 + i * 0.1), 0.3, 0.18]), 0.7, 0.35)),
    ab_freccia_perforante: v([0, 1], (i, _, c) => strati([pz(107589, 0, 0.3, { basso: 1800, tono: 0.6, su: 0.05, giu: 0.1 }), 0.3], [pz(263675, 0.13, 0.34, { tono: 0.85 }), 0.9, 0.33], su(pesante(4, 1.5), 0.6, 0.42), [pz(675821, 0.27, 0.72, { tono: 0.95, alto: 250 }), 0.7, 0.38], [botto(c, 0.5, 105), 0.45, 0.35])),
    ab_raffica: v([0, 1], (i) => strati(...[0, 1, 2, 3, 4].flatMap((k) => { const t = 0.3 + k * 0.05; return [[pz(263675, k % 2 ? 0.8 : 0.13, k % 2 ? 1 : 0.34, { tono: 1.05 + ((k + i) % 3) * 0.06 }), 0.6, t - 0.02], [pz(675821, ...[[0.27, 0.72], [1.26, 1.8], [2.46, 2.86], [3.54, 3.96]][k % 4], { tono: 1.35, alto: 350 }), 0.4, t + 0.03]]; }))),
    ab_cielo_frecce: v([0], (_, __, c) => strati(...[0, 1, 2].map((k) => [pz(263675, k % 2 ? 0.8 : 0.13, k % 2 ? 1 : 0.34, { tono: 0.95 + k * 0.05 }), 0.6, 0.42 + k * 0.03]), [soffio(0.5, c, (t) => 1200 + 3600 * t, 2, [[0, 0], [0.1, 1], [0.5, 0]]), 0.3, 0.46], ...[...Array(18).keys()].flatMap((k) => { const t = 0.75 + k * 0.155 + c.tra(0, 0.07); return [[pz(675821, ...[[0.27, 0.72], [1.26, 1.8], [2.46, 2.86], [3.54, 3.96]][k % 4], { tono: 1.1 + c.tra(0, 0.4), alto: 300 }), 0.28 + c.tra(0, 0.14), t]]; }))),
    ab_occhio_falco: v([0, 1], (i, _, c) => coda(strati([pz(107589, 0, 0.45, { basso: 2200, tono: 0.55, su: 0.1, giu: 0.1 }), 0.3], [campana(1.6, 2.1 + i * 0.12), 0.35, 0.22], [soffio(0.7, c, (t) => 2600 + 1800 * t, 2.2, [[0, 0], [0.25, 1], [0.7, 0]]), 0.3, 0.1]), 0.7, 0.35)),
    ab_respiro_vento: v([0, 1], (i, _, c) => coda(strati(su(pesante(4, 0.7 + i * 0.05), 0.7, 0.35), [soffio(1.2, c, (t) => 700 + 1500 * Math.sin(Math.PI * t / 1.2), 0.8, [[0, 0], [0.4, 1], [1.2, 0]]), 0.6], [pz(639429, 0.16, 1.6, { tono: 1.2, su: 0.2, giu: 1 }), 0.14, 0.3]), 0.6, 0.3)),
    ab_lama_attacco: v([0, 1, 2], (i, _, c) => strati(su(pesante(i, 1.2), 0.6, 0.12), [ferro(i, 0.8, 0.3), 0.35, 0.16], [botto(c, 0.6, 105), 0.6, 0.16], [vampa(1.3), 0.35, 0.14])),
    ab_lama_area: v([0, 1], (i, _, c) => strati(su(pesante(i, 0.95), 0.7, 0.14), su(aria(i, 0.7), 0.5, 0.22), [grande(3, 1.3), 0.7, 0.24], [vampa(0.9), 0.5, 0.22])),
    ab_fuoco_attacco: v([0, 1], (i, _, c) => strati([fiamma(1, 1 + i * 0.1), 0.9], [botto(c, 0.7, 90), 0.6, 0.12])),
    ab_fuoco_area: v([0, 1], (i, _, c) => strati([grande(1, 1.6, 1.1), 0.8], [vampa(0.75 + i * 0.05), 0.8], [pz(637523, 4, 5.4, { giu: 0.8 }), 0.25, 0.2])),
    ab_fulmine_attacco: v([[398274, 0, 0.7], [398274, 1.2, 1.9]], ([id, d, f], _, c) => strati([pz(id, d, f, { basso: 9000, giu: 0.4 }), 0.6], [botto(c, 0.5, 110), 0.7])),
    ab_fulmine_area: v([0, 1], (i, _, c) => strati([pz(399656, 0.08, 2.2, { tono: 1.15 + i * 0.1, giu: 1 }), 0.9], [pz(398274, i, i + 0.8, { basso: 9000, giu: 0.5 }), 0.4])),
    ab_vento_attacco: v([1, 2], (i, _, c) => strati(su(pesante(i, 1.35), 0.8, 0.12), su(pesante(4, 1.2), 0.5, 0.2), su(peso(c, 0.5, 120), 0.4, 0.16))),
    ab_vento_area: v([1, 4], (i, _, c) => strati(su(pesante(4, 0.75), 0.9, 0.4), su(pesante(i, 0.8), 0.5, 0.25), su(peso(c, 1.1, 90), 0.6, 0.4))),
    pietra_impatto: v([0], (_, __, c) => coda(strati([grande(1, 4, 0.8, 1.6), 0.95], [grande(2, 5, 0.85, 2), 0.7, 0.03], [sasso(3, 0.65, 0.5), 0.6, 0.02], [botto(c, 1.6, 60), 0.9], [pz(222521, 1, 5, { giu: 2 }), 0.4, 0.4]), 1.6, 0.3)),
    pietra_crepa: v([0, 1, 2, 3], (i) => strati([sasso(i, 0.95, 0.2).slice(0, 26000), 0.9], [ferro(i, 1.4), 0.12])),
    pietra_rotta: v([0], (_, __, c) => coda(strati([grande(2, 4, 1, 1.5), 0.9], [sasso(3, 0.8, 0.5), 0.8], [pz(703247, 0, 2.6, { giu: 0.8 }), 0.6, 0.15], [pz(349905, 0.08, 3, { tono: 0.8, giu: 1.4 }), 0.35, 0.1], [campana(3.5, 1.5), 0.3, 0.25], [botto(c, 1.2, 70), 0.9]), 1.4, 0.3)),
    // Cripta e Tre Torri. Dove serve un corno, il corno è il nostro calcolato (ricette.ts) con un tamburo vero sotto
    scudo_runico: v([0], (_, __, c) => coda(strati([campana(2.2, 1.5), 0.6], [sasso(1, 0.75, 0.3), 0.45], [botto(c, 0.6, 100), 0.6], [pz(351408, 1.3, 3, { giu: 1 }), 0.3, 0.12]), 0.8, 0.3)),
    scudo_rotto: v([0, 1], (i, _, c) => coda(strati([botto(c, 0.5, 110), 0.7], [pz(336425, 0, 2.2, { tono: 0.72 + i * 0.06, basso: 7000, su: 0.001, giu: 0.8 }), 0.6], [sasso(3 - i, 0.9, 0.3), 0.8], [ferro(i, 0.6, 0.4), 0.4], [campana(1.2, 1.9), 0.16]), 0.6, 0.25)),
    forziere_apre: v([0], (_, __, c) => coda(strati([pz(616492, 0.1, 0.45, { tono: 0.8, basso: 6500 }), 0.5], [tonfo(0.14, 190, 90, 0.04), 0.7, 0.1], [pz(501015, 0.36, 1.27, { tono: 0.62, basso: 3500, su: 0.05, giu: 0.15 }), 0.9, 0.28], [tonfo(0.25, 130, 60, 0.07), 0.8, 1.7], [pz(174629, 0, 1.4, { basso: 9000, giu: 0.6 }), 0.28, 1.6], [pz(351408, 1.3, 3.6, { su: 0.1, giu: 1.4 }), 0.35, 1.2], [campana(2.4, 1.5), 0.25, 1.35]), 1, 0.3)),
    corno_guerra: v([0], () => strati([cuoci('corno_guerra', 0), 0.9], [attacco(pz(347126, 0, 1.6, { giu: 0.8 })), 0.8], [attacco(pz(375481, 0, 1.4, { tono: 0.8, giu: 0.7 })), 0.7, 1.2], [attacco(pz(375481, 0, 1.4, { tono: 0.76, giu: 0.7 })), 0.8, 1.5])),
    torre_presa: v([0], () => strati([cuoci('torre_presa', 0), 0.8], [attacco(pz(375483, 0, 0.9, { giu: 0.4 })), 0.7], [attacco(pz(347126, 0, 1.6, { giu: 0.8 })), 0.9, 0.5], [campana(2, 1.5), 0.3, 0.5])),
    torre_persa: v([0], (_, __, c) => strati([cuoci('torre_persa', 0), 0.8], [attacco(pz(347126, 0, 1.6, { tono: 0.85, giu: 0.8 })), 0.9], [sasso(3, 0.7, 0.5), 0.5, 0.1], [attacco(pz(347126, 0, 1.6, { tono: 0.8, giu: 0.8 })), 0.8, 0.5])),
    fiaccola: v([0, 1], (i) => strati([pz(260555, 0, 1.3, { tono: 1.15 + i * 0.12, su: 0.03, giu: 0.6 }), 0.7], [vampa(1.05 + i * 0.1), 0.6, 0.05], [pz(637523, 4 + i * 5, 5.3 + i * 5, { giu: 0.7 }), 0.5, 0.15])),
    furia_capo: v([0], (_, __, c) => coda(satura(strati([pz(479825, 0.3, 1.9, { tono: 0.62, su: 0.05, giu: 0.6 }), 0.8], [pz(202102, 0.6, 1.6, { tono: 0.8, giu: 0.3 }), 0.4, 0.05], [botto(c, 1, 65), 0.8, 0.1], [vampa(0.6), 0.5, 0.12]), 1.4), 1.2, 0.35)),
    pietra_ondata: v([0, 1], (i, _, c) => strati([pz(121800, 0.12, 2.6, { tono: 0.75 + i * 0.08, giu: 1.4 }), 0.6], [grande(3, 1.6, 0.9), 0.8], [pz(222521, 5 + i, 6.6 + i, { giu: 0.8 }), 0.4])),
    livello: v([0], (_, __, c) => coda(strati([pz(112507, 0.02, 3.4, { tono: 1.25, giu: 2 }), 0.45], [grande(3, 1.6), 0.6], [vampa(0.7), 0.4, 0.05], [campana(3.2, 2), 0.4, 0.2], [pz(639429, 0.16, 2.5, { giu: 1 }), 0.3, 0.35], [pz(351408, 1.3, 3.6, { giu: 1.4 }), 0.3, 0.25]), 1, 0.3)),
    freccia: v([[675821, 0.27, 0.72], [675821, 1.26, 1.8], [675821, 2.46, 2.86], [675821, 3.54, 3.96]], ([id, d, f], i) => strati([pz(263675, i % 2 ? 0.8 : 0.13, i % 2 ? 1 : 0.34), 0.7, 0.06], [pz(id, d, f, { tono: 1.25, alto: 300 }), 0.6, 0.12])),
  },
  // le bestie e gli uomini dei campi
  bestie: {
    lupo_ringhio: v([[8.76, 9.6], [9.6, 10.6], [0.92, 1.72], [7.22, 8.2]], ([d, f]) => pz(401820, d, f, { tono: 0.92, su: 0.03, giu: 0.15 })),
    lupo_morso: v([[332176, 0.12, 0.5], [332176, 0.5, 0.95], [332176, 1.06, 1.42]], ([id, d, f]) => strati([pz(id, d, f, { tono: 0.85, giu: 0.08 }), 0.85], [pz(401820, 9.6, 10, { giu: 0.1 }), 0.4])),
    lupo_guaito: v([[2.96, 3.3], [6.7, 7.04], [7.16, 7.6], [6.32, 6.6]], ([d, f]) => pz(160478, d, f, { tono: 0.8, giu: 0.08 })),
    lupo_ululato: v([[398430, 0.9, 5.2], [378334, 0.3, 4.6]], ([id, d, f]) => pz(id, d, f, { su: 0.1, giu: 1 })),
    lupo_morte: v([[7.76, 8.5], [3.76, 4.34]], ([d, f]) => pz(160478, d, f, { tono: 0.68, giu: 0.25 })),
    cinghiale_verso: v([[4.4, 4.56], [5.56, 5.9], [4, 4.28], [7.8, 8.03]], ([d, f]) => pz(352698, d, f, { tono: 0.72, giu: 0.06 })),
    cinghiale_dolore: v([[352698, 1.56, 2.17], [233177, 0.14, 0.7]], ([id, d, f]) => pz(id, d, f, { tono: 0.8, giu: 0.1 })),
    cinghiale_morte: v([[233176, 0, 1.2], [352698, 2.28, 3.4]], ([id, d, f]) => pz(id, d, f, { tono: 0.66, giu: 0.4 })),
    orso_verso: v([[439441, 0.3, 1.7], [439441, 3, 4.4], [479825, 0.3, 1.9]], ([id, d, f]) => pz(id, d, f, { tono: 0.92, su: 0.02, giu: 0.3 })),
    orso_dolore: v([[439441, 5.4, 6.1], [479825, 6.9, 7.7]], ([id, d, f]) => pz(id, d, f, { tono: 1.05, giu: 0.2 })),
    orso_morte: v([[439441, 6.8, 8.7], [479825, 3, 5.6]], ([id, d, f]) => pz(id, d, f, { tono: 0.78, giu: 0.8 })),
    ossa_verso: v([[0.1, 0.6], [1.2, 1.7], [2.4, 2.9], [3.6, 4.1]], ([d, f]) => pz(202102, d, f, { giu: 0.1 })),
    ossa_morte: v([[0.6, 2], [3.2, 4.8]], ([d, f], _, c) => strati([pz(202102, d, f, { tono: 0.85, giu: 0.3 }), 0.9], [tonfo(0.2, 150, 70, 0.05), 0.4, 0.15])),
    colpo_osso: v([[0.1, 0.4], [1.2, 1.5], [2.4, 2.7], [3.6, 3.9]], ([d, f], i, c) => strati([carne(i, 1.1), 0.7], [pz(202102, d, f, { tono: 1.1, giu: 0.1 }), 0.7, 0.005], [taglio(i, 1.2), 0.25])),
    uomo_sforzo: voce([[218895, 2.63, 3], [218895, 5.77, 6.15], [218895, 8.32, 8.7], [319104, 4.65, 5.1]], 0.9), uomo_dolore: voce([[218895, 6.92, 7.28], [218895, 12.48, 12.82], [319104, 10.18, 10.45], [128227, 5.56, 5.9]], 0.9),
    uomo_morte: voce([[128227, 8.76, 9.2], [610998, 4.85, 6.1], [610998, 21.8, 23]], 0.92),
    zoccolo: v([[0.27, 0.39], [0.52, 0.65], [0.75, 0.88], [1.02, 1.15], [1.27, 1.39], [1.81, 1.94]], ([d, f]) => strati([attacco(pz(197212, d, f, { basso: 6000, giu: 0.04 })), 0.8], [tonfo(0.12, 140, 60, 0.03), 0.6])),
    cavallo_nitrito: v([[521246, 0.36, 2.27], [269571, 0.1, 1.4]], ([id, d, f]) => pz(id, d, f, { giu: 0.3 })),
    cavallo_sbuffo: v([[475483, 0, 0.55], [397236, 0.4, 0.9]], ([id, d, f]) => pz(id, d, f, { giu: 0.12 })),
    piccone: v([[233633, 0.22, 0.6], [638696, 0, 0.24], [457585, 11.12, 11.6]], ([id, d, f], i) => strati([pz(id, d, f, { tono: 0.95 }), 0.8], [sasso(i, 1.3).slice(0, 9000), 0.35, 0.01])),
    tuffo: v([0, 1], (i) => pz(398032, 0.02, 0.9, { tono: 1.2 - i * 0.2, giu: 0.3 })),
    erba_colta: v([[331167, 4.64, 5.1], [331167, 6.03, 6.4]], ([id, d, f]) => pz(id, d, f, { tono: 1.3, alto: 400, giu: 0.1 })),
  },
  // strumenti veri, nota per nota: i nomi sono quelli di STRUMENTI e PERCUSSIONI in apps/client/src/audio/ricette.ts, il numero è l'altezza in semitoni dal La 440
  musica: Object.fromEntries([
    ...[[-33, 372831], [-26, 372839], [-19, 372833], [-9, 372832], [-2, 372840], [5, 372834]].map(([n, id]) => [`mu_archi_${n}`, [() => pz(id, 0.05, 6.6, { su: 0.12, giu: 0.9 })]]),
    ...[[-5, 373311, 0.05], [3, 373306, 0.08], [7, 373313, 0.06], [15, 373307, 0.08]].map(([n, id, da]) => [`mu_flauto_${n}`, [() => strati([pz(id, da, da + 4.2, { su: 0.02, giu: 0.6 }), 1], [soffio(0.5, caso(), 3400, 0.7, [[0, 0], [0.03, 1], [0.16, 0.25], [0.5, 0]]), 0.07])]]), // un filo di fiato all'inizio: più bambù e meno orchestra
    ['mu_bambu_-14', [() => pz(659915, 0.02, 3.85, { su: 0.02, giu: 0.5 })]],
    ...[[-7, 467479], [-1, 467477], [5, 467483], [11, 467481], [17, 467484]].map(([n, id]) => [`mu_erhu_${n}`, [() => pz(id, 0, 4.4, { su: 0.015, giu: 0.6, basso: 7500 })]]),
    ...[-21, -14, -7, 0, 7, 14].map((n) => [`mu_cetra_${n}`, [() => attacco(pz(565444, 4 * (n + 33) - 0.06, 4 * (n + 33) + 3.1, { giu: 0.9, basso: 9000 }), 0.003)]]),
    ...[[-28, 373569], [-17, 373567], [-14, 373572]].map(([n, id]) => [`mu_liuto_${n}`, [() => attacco(pz(id, 0, 3.6, { giu: 1.2 }), 0.003)]]),
    ...[[-7, 373565], [7, 373568], [17, 373566]].map(([n, id]) => [`mu_arpa_${n}`, [() => attacco(pz(id, 0, 3.2, { giu: 1.1 }), 0.003)]]),
    ...[[-23, 0.5], [-18, 0.667]].map(([n, r]) => [`mu_voci_${n}`, [() => strati(...[[2.7, 1, 0], [3.1, 0.994, 0.13], [2.9, 1.007, 0.21], [3.4, 0.99, 0.05]].map(([da, k, t]) => [pz(663189, da, da + 5 * r, { tono: r * k, basso: 2600, su: 0.5, giu: 1.1 }), 0.5, t]))]]), // quattro monaci, non uno
    ['mu_campana_-2', [() => pz(374275, 0, 5.5, { giu: 3 })]],
    ['mu_tamburone', [() => strati([pz(347126, 0, 1.6, { giu: 0.8 }), 1], [attacco(pz(375481, 0, 1.4, { tono: 0.8, giu: 0.6 })), 0.7]), () => strati([pz(347126, 0, 1.6, { giu: 0.8, tono: 0.96 }), 1], [attacco(pz(375481, 0, 1.4, { tono: 0.76, giu: 0.6 })), 0.6])]],
    ['mu_tamburo', [() => attacco(pz(375483, 0, 0.9, { tono: 1.35, giu: 0.4 })), () => attacco(pz(375483, 0, 0.9, { tono: 1.28, giu: 0.4 }))]],
    ['mu_bordo', [() => attacco(pz(375287, 0, 0.4, { tono: 1.9, alto: 200, giu: 0.15 })), () => attacco(pz(375287, 0, 0.4, { tono: 1.75, alto: 200, giu: 0.15 }))]],
    ['mu_gong', [() => pz(112507, 0.02, 5, { tono: 0.8, giu: 2.5 }), () => pz(121800, 0.12, 4.6, { tono: 0.8, giu: 2.2 })]],
  ]),
  // letti continui: la giunta la fa il montaggio (ultimo secondo sopra il primo)
  luoghi: {
    letto_vento: [() => pz(176252, 6, 22, { basso: 6000, su: 0.001, giu: 0.001 }), () => pz(176252, 40, 56, { basso: 6000, su: 0.001, giu: 0.001 })],
    letto_acqua: [() => pz(446019, 8, 22, { su: 0.001, giu: 0.001 })],
    letto_villaggio: [() => pz(331442, 20, 44, { alto: 120, su: 0.001, giu: 0.001 })],
    letto_grilli: [() => pz(522298, 40, 54, { su: 0.001, giu: 0.001 })],
    letto_pioggia: [() => pz(171980, 12, 23, { alto: 120, su: 0.001, giu: 0.001 })],
    tuono: v([[712017, 0.1, 6.2, 9000], [581125, 4, 10.5, 2600], [414050, 1.6, 8.2, 5200]], ([id, d, f, b]) => pz(id, d, f, { basso: b, su: 0.01, giu: 1.8 })), // vicino, lontano, a mezza strada
    fuoco: [() => pz(637523, 6, 18, { su: 0.001, giu: 0.001 })],
    corvo: v([[15.13, 15.7], [27.62, 28.2], [28.37, 28.98]], ([d, f]) => pz(404687, d, f, { alto: 500 })),
  },
};
/** quanto alzare rispetto al suono calcolato: i colpi importanti devono staccare */
export const FORTE = { mu_tamburone: 2, mu_bordo: 1.6, mu_cetra_0: 1.25, colpo_critico: 2.2, colpo: 1.55, colpo_ferro: 1.3, colpo_pietra: 1.3, colpito: 1.5, freccia: 1.4, fabbro_martello: 1.8, voce_m_colpo: 1.8, voce_f_colpo: 1.8, voce_m_lungo: 2, voce_f_lungo: 2, voce_m_dolore: 1.6, voce_f_dolore: 1.6, lupo_guaito: 0.65, lupo_morte: 0.8, lupo_morso: 1.4, lupo_ululato: 0.65, ossa_verso: 1.3, cavallo_nitrito: 1.3 };
/** secondi di incrocio per i letti continui */ export const ANELLO = 1.2;
