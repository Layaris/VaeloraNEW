// Le ricette dei suoni registrati: ogni nome ha le sue varianti. Regole e misure in docs/38-studio-suoni.md. I numeri dopo `pz` sono: registrazione, da, a (secondi).
import { creaCaso } from '@vaelora/shared';
import { coda, filtro, inviluppo, picco, rumore, satura, soffio, tonfo } from '../../apps/client/src/audio/sintesi.ts';
import { cuoci } from '../../apps/client/src/audio/ricette.ts';
import { attacco, cima, cimaA, mensola, passa, pieno, pz, secco, strati } from './banco.mjs';
const P2 = Math.PI * 2; let seme = 7; const caso = () => creaCaso(1000 + seme++);
const v = (lista, f) => lista.map((x, i) => () => f(x, i, caso()));

// ---------------------------------------------------------------- pezzi comuni
/** la lama nell'aria: una spada vera che passa, solo la parte alta. Prima era una nota calcolata e sembrava elettronica (Daniele, 27/12) */
const lama = (sec, da = 2050) => pz(353708, 1.4, 1.4 + Math.min(0.32, sec), { tono: Math.min(1.35, Math.max(0.8, da / 2050)), alto: 700, su: 0.05, giu: Math.min(0.14, sec / 2) });
/** il peso: 60-200 Hz più una copia a 300-600, che si sente anche dal telefono */
const peso = (c, sec, f = 120) => strati([inviluppo(filtro(filtro(rumore(sec, c), 'basso', f * 1.6), 'basso', f * 1.6), [[0, 0], [sec * 0.35, 1], [sec, 0]]), 5], [inviluppo(filtro(rumore(sec, c), 'banda', f * 3.4, 1.1), [[0, 0], [sec * 0.35, 1], [sec, 0]]), 0.55]);
/** boato: colpo basso che scende */ const botto = (c, sec, f = 90, forte = 1) => satura(strati([tonfo(sec, f * 1.9, f * 0.45, sec * 0.28, 0.07), forte], [inviluppo(filtro(rumore(sec, c), 'basso', (t) => 160 + 1500 * Math.exp(-t / 0.12)), [[0, 0], [0.004, 1], [sec, 0]]), 1.6 * forte]), 1.8);
/** mette la cima del pezzo a quell'istante */ const a = (s, t) => { const k = cima(s); return k > t ? [s.slice(Math.round((k - t) * 32000)), 0] : [s, t - k]; };
const su = (s, vol, t) => { const [x, d] = a(s, t); return [x, vol, d]; };

// aria: fendenti leggeri e pesanti; la cima cade a 0,12 secondi, dove il gioco mette il contatto
const ARIA = [[263595, 0, 0.21], [263595, 0.5, 0.74], [263595, 1.04, 1.29], [263595, 1.5, 1.84], [380488, 0.28, 0.52], [420670, 0, 0.37], [389590, 0, 0.31], [420668, 0, 0.2]];
const PESANTI = [[367182, 0.08, 0.46], [380488, 1.08, 1.6], [380488, 2.44, 2.96], [215160, 1.84, 2.09], [268226, 0.12, 0.8]];
const VUOTO = 0.12;
const aria = (i, tono = 1) => { const [id, d, f] = ARIA[i % ARIA.length]; return mensola(pz(id, d, f, { tono, alto: 200, su: 0.01, giu: 0.06 }), 1100, 9); };
const pesante = (i, tono = 1) => { const [id, d, f] = PESANTI[i % PESANTI.length]; return mensola(pz(id, d, f, { tono, alto: 90, su: 0.02, giu: 0.1 }), 900, 9); };

// contatti: la carne è un pugno vero più un taglio; il metallo solo dove serve
// spade vere che entrano nella carne: è questo che fa capire di aver preso il nemico
const TAGLI = [[323525, 0.09, 0.56], [420674, 0.06, 0.36], [323526, 0.12, 0.56], [574820, 0, 0.36], [411122, 0.36, 0.62], [591155, 0.16, 0.6]];
const FERRI = [[442769, 0, 0.5], [334169, 0.02, 0.45], [481962, 0.4, 0.95], [434896, 0, 0.6]];
const ferro = (i, tono = 1, giu = 0.2) => { const [id, d, f] = FERRI[i % FERRI.length]; return attacco(pz(id, d, f, { tono, alto: 350, su: 0.001, giu })); };
/** il contatto dentro un'abilità: gli stessi strati dei colpi normali, già incollati */
const conTono = ([id, d, f, t], k) => [id, d, f, t * k];
const carne = (i, tono = 1) => strati([netto(conTono(NETTI[i % NETTI.length], tono), i), 0.9], [corpo(conTono(CORPI[i % CORPI.length], tono)), 0.7]);
const colpo = (i, c, { forte = 1, tono = 1 } = {}) => satura(strati([netto(conTono(NETTI[i % NETTI.length], tono), i), 1], [corpo(conTono(CORPI[i % CORPI.length], tono)), 0.9 * Math.min(1.4, forte)], [secco(pz(...POLPE[i % 3], { alto: 300, tono, su: 0.002, giu: 0.08 }), 0.11, 0.05), 0.5, 0.012]), 1.3);
const SASSI = [[512243, 0.34, 0.75], [512243, 2.6, 3.3], [512243, 4.03, 4.8], [512243, 6.47, 7.6]];
const sasso = (i, tono = 1, giu = 0.2) => { const [id, d, f] = SASSI[i % 4]; return attacco(pz(id, d, f, { tono, su: 0.001, giu })); };
const BOTTI = [[251401, 0.04, 3], [259300, 0, 4], [366086, 0, 5], [408141, 0, 2.4], [222517, 0, 3]];
const grande = (i, sec, tono = 1, giu = 0.5) => { const [id, d, f] = BOTTI[i % BOTTI.length]; return pz(id, d, Math.min(f, d + sec * tono), { tono, su: 0.001, giu }); };
const fiamma = (sec, tono = 1) => pz(267887, 0, Math.min(1.15, sec * tono), { tono, su: 0.01, giu: 0.25 }), vampa = (tono = 1) => pz(442872, 0, 0.85, { tono, su: 0.004, giu: 0.3 });

// ---------------------------------------------------------------- gli strati dei colpi (docs/38.5): il gioco li mescola al volo (apps/client/src/audio/colpi.ts), qui se ne prepara solo la materia
/** un filo di lama vera dentro il contatto: corto, così resta un colpo e non un soffio */ const filoTaglio = (i, tau = 0.04) => { const [id, d, f] = TAGLI[i % TAGLI.length]; return secco(pz(id, d, f, { alto: 700, su: 0.001, giu: 0.02 }), tau, 0.008); };
/** i primi 15 millesimi: la lama che entra. Registrazioni di colpi veri con la cima entro 5 ms */
const NETTI = [[395373, 0.19, 0.42, 1], [779805, 0, 0.2, 1], [757508, 0.29, 0.46, 1.1], [522091, 0.01, 0.22, 1], [511194, 0.03, 0.2, 1.15], [399183, 0.08, 0.28, 1.1]];
const netto = ([id, d, f, tono], i) => strati([secco(mensola(pz(id, d, f, { tono, alto: 380, su: 0.001, giu: 0.02 }), 2200, 5), 0.045), 1], [filoTaglio(i), 0.42, 0.001]);
/** il peso: petto e pancia che ricevono. Sotto i 900 Hz, con una copia a 300-600 che regge sul telefono */
const CORPI = [[517744, 0.44, 0.76, 0.95], [399183, 0.08, 0.36, 0.85], [385966, 0.22, 0.52, 1], [118513, 0, 0.26, 0.9], [779805, 0, 0.24, 0.8]];
/** la prima botta sta davanti a tutto: i registrati hanno a volte la cima 30 millesimi dopo, e così il pugno sembra molle */ const davanti = (s, forte = 1.6, tau = 0.018) => { for (let i = 0; i < s.length; i++) s[i] *= 1 + forte * Math.exp(-i / 32000 / tau); return pieno(s); };
const corpo = ([id, d, f, tono]) => { const r = secco(pz(id, d, f, { tono, alto: 75, basso: 1300, su: 0.001, giu: 0.04 }), 0.05, 0.012), m = secco(pz(id, d, f, { tono: tono * 1.4, alto: 280, basso: 1800, su: 0.001, giu: 0.04 }), 0.045, 0.012); return satura(davanti(strati([r, 0.8], [m, 0.85], [tonfo(0.17, 150 * tono, 58, 0.04), 0.4])), 1.35); };
/** carne e pelo che cedono: granuli bagnati dopo il contatto */
const POLPE = [[877025, 0, 0.32], [877026, 0, 0.34], [877027, 0, 0.34], [779805, 0.03, 0.36], [528834, 0.08, 0.4]];
/** osso e guscio che schioccano */
const SCHIOCCHI = [[574752, 0.34, 0.52], [574752, 0.6, 0.76], [574752, 1.23, 1.42], [574752, 2.51, 2.68], [574752, 7.03, 7.2]];
/** il fendente: aria vera, schiarita e piegata perché la lama arrivi e se ne vada. La cima cade a 0,15 secondi esatti */
const ARIE = [[504610, 0.02, 0.62, 0.95], [380488, 1.06, 1.6, 1.05], [380488, 4.08, 4.5, 1], [215160, 1.0, 1.24, 0.9], [263595, 1.0, 1.32, 0.95], [380488, 2.42, 2.98, 1.1]];
const CIMA = 0.15, arie = ([id, d, f, tono]) => { const s = passa(mensola(pz(id, d, f, { tono, alto: 220, su: 0.02, giu: 0.08 }), 1100, 11), 0.85, 1.25, 0.9, CIMA), u = cimaA(s, CIMA).slice(0, 11500); for (let i = 0; i < 2600; i++) u[u.length - 1 - i] *= i / 2600; return pieno(u); };

// voci
const VM_COLPO = [[474651, 0.1, 0.6], [474651, 1.29, 1.7], [474651, 2.42, 2.72], [474651, 4.64, 5.14], [464485, 0.18, 0.64], [319104, 2.78, 3.3], [319104, 3.72, 4.2]];
const VM_LUNGO = [[474651, 3.48, 4.14], [521832, 0, 0.82], [319104, 11.58, 12.05]];
const VM_DOLORE = [[319104, 6.09, 6.52], [319104, 6.89, 7.22], [128227, 2.18, 2.5], [128227, 9.83, 10.17], [128227, 10.45, 10.78], [218895, 11.12, 11.45]];
const VM_MORTE = [[218895, 9.73, 10.25], [610998, 12.66, 14.12], [610998, 19.25, 20.5]];
const VF_COLPO = [[218908, 1.27, 1.48], [218908, 4.22, 4.39], [218908, 5.98, 6.19], [218908, 7.88, 8.19], [218908, 8.54, 8.87], [242623, 0.02, 0.35], [507730, 0.02, 0.32]];
const VF_LUNGO = [[464675, 0.02, 0.6], [464672, 0.7, 1.26], [464672, 1.34, 1.75], [218908, 4.86, 5.24]], VF_DOLORE = [[218908, 3.19, 3.47], [218908, 2.09, 2.3], [218908, 14.65, 14.94], [242622, 0.06, 0.36]], VF_MORTE = [[536750, 0.36, 1.02], [218908, 12.27, 12.58]];
const voce = (l, tono = 1) => v(l, ([id, d, f]) => pz(id, d, f, { tono, alto: 90, su: 0.006, giu: 0.06 }));

// passi: contatto della pianta più il terreno
const passo = (id, pezzi, tono = 1, o = {}) => v(pezzi, ([d, f], i, c) => strati([attacco(pz(id, d, f, { tono, alto: 70, su: 0.004, giu: 0.06, ...o })), 0.9], [tonfo(0.09, 120 * tono, 62, 0.022), 0.3]));
const incudine = [[363169, 0.12, 0.6], [363169, 1.58, 2.1], [363169, 3.06, 3.5], [363169, 4.37, 4.9], [270588, 0.4, 1.2], [270589, 0.26, 1.1]];
const batte = (i, tono = 1) => { const [id, d, f] = incudine[i]; return attacco(pz(id, d, f, { tono, alto: 250, su: 0.001, giu: 0.3 })); };
const campana = (sec = 6, tono = 1) => pz(397352, 0.3, 0.3 + sec * tono, { tono, su: 0.002, giu: sec * 0.5 });

/** magia vera: scintille di vetro, un accordo che guarisce, sussurri, un lamento lontano */
const scintille = (sec, tono = 1) => pz(880771, 0, Math.min(2.4, sec * tono), { tono, alto: 300, su: 0.003, giu: sec * 0.5 }), guarigione = (sec, tono = 1) => pz(880761, 0.1, Math.min(4.4, 0.1 + sec * tono), { tono, alto: 120, su: 0.03, giu: sec * 0.45 });
const sussurro = (i, tono = 1) => pz(234044, i % 2 ? 2.75 : 0.8, i % 2 ? 3.45 : 1.5, { tono, alto: 400, su: 0.05, giu: 0.25 }), lamento = (da, sec, tono) => pz(333832, da, Math.min(3.9, da + sec * tono), { tono, basso: 3200, alto: 180, su: 0.06, giu: sec * 0.5 });
const lamaFuori = (i) => pz(...[[107589, 0, 0.7], [471147, 0.3, 1]][i % 2], { alto: 400, giu: 0.1 });
/** pacco -> nome -> varianti. `come`: nome del suono calcolato da cui prende il volume (se non è lo stesso). */
export const PACCHI = {
  // quello che si sente nei primi secondi
  base: {
    passo_erba: passo(331167, [[1.03, 1.35], [3.02, 3.4], [4.64, 5.1], [8.88, 9.26], [9.93, 10.3], [13.86, 14.2]], 1, { basso: 7000 }),
    passo_terra: passo(264469, [[8.59, 8.75], [10.7, 10.88], [11.8, 11.98], [12.77, 13], [13.12, 13.27], [13.38, 13.62]], 1, { basso: 6500 }),
    passo_pietra: passo(521590, [[0.08, 0.24], [0.67, 0.82], [1.24, 1.4], [1.79, 1.99], [2.38, 2.6], [3, 3.18]]),
    // strati dei colpi e dei gesti
    s_netto: v(NETTI, netto),
    s_corpo: v(CORPI, corpo),
    s_polpa: v(POLPE, ([id, d, f]) => secco(pz(id, d, f, { alto: 300, su: 0.002, giu: 0.08 }), 0.11, 0.05)),
    s_schiocco: v(SCHIOCCHI, ([id, d, f]) => secco(pz(id, d, f, { alto: 150, su: 0.001, giu: 0.04 }), 0.05, 0.02)),
    s_ferro: v([[471095, 0.98, 1.4], [442769, 0, 0.5], [481962, 0.4, 0.95], [434896, 0, 0.6]], ([id, d, f]) => secco(pz(id, d, f, { alto: 500, su: 0.001, giu: 0.1 }), 0.1, 0.01).slice(0, 12800)),
    s_scheggia: v([0, 1, 2, 3], (i) => secco(pz(SASSI[i][0], SASSI[i][1], SASSI[i][2], { tono: 1.1, alto: 220, su: 0.001, giu: 0.06 }), 0.07, 0.03).slice(0, 9600)),
    s_legno: v([[536736, 0, 0.3, 1], [536736, 0, 0.3, 0.8]], ([id, d, f, tono], i) => strati([secco(pz(id, d, f, { tono, su: 0.001, giu: 0.05 }), 0.07, 0.02), 1], [secco(pz(574752, 4.62, 4.8, { alto: 300 }), 0.04), 0.4])),
    s_schianto: v([0, 1, 2], (i, _, c) => satura(strati([pz(879268, 0, 0.6, { tono: 1 - i * 0.08, su: 0.001, giu: 0.3 }), 0.75], [secco(pz(697829, 0.13, 0.6, { tono: 0.8 + i * 0.08, alto: 200, su: 0.001, giu: 0.1 }), 0.09, 0.05), 0.75], [secco(pz(FERRI[i][0], FERRI[i][1], FERRI[i][2], { tono: 0.72, alto: 500, su: 0.001, giu: 0.1 }), 0.13), 0.3, 0.004], [secco(pz(574752, ...SCHIOCCHI[i].slice(1), { tono: 0.8 }), 0.06), 0.6, 0.02]), 1.4)),
    s_aria: v(ARIE, arie),
    s_filo: v([[504610, 0.05, 0.6, 1], [471095, 1.0, 1.5, 0.9]], ([id, d, f, tono]) => cimaA(pz(id, d, f, { tono, alto: 3000, su: 0.07, giu: 0.25 }), CIMA).slice(0, 12800)),
    s_vento: v([[367182, 0.08, 0.6], [380488, 2.42, 2.98]], ([id, d, f], i) => cimaA(passa(pz(id, d, f, { tono: 0.8, alto: 70, basso: 700, su: 0.05, giu: 0.15 }), 0.85, 1.2, 0.8, 0.2), CIMA + 0.03).slice(0, 14400)),
    s_stoffa: v([[789041, 0.42, 0.72], [789041, 1.26, 1.56], [391945, 0.1, 0.38]], ([id, d, f]) => mensola(pz(id, d, f, { alto: 260, su: 0.06, giu: 0.14 }), 1200, 9)),
    s_maglia: v([[384890, 0, 0.16], [384890, 0.14, 0.34], [361798, 1.96, 2.3]], ([id, d, f]) => pz(id, d, f, { alto: 900, su: 0.01, giu: 0.08 })),
    s_cade: v([[673424, 1.06, 1.75], [504626, 0.36, 1.1], [568799, 0, 0.55]], ([id, d, f], i) => strati([pz(id, d, f, { tono: 0.95, su: 0.002, giu: 0.25 }), 1], [tonfo(0.22, 115, 46, 0.06), 0.6, 0.01])),
    s_scocco: v([[179996, 0.22, 0.42], [263675, 0.13, 0.34]], ([id, d, f]) => secco(pz(id, d, f, { alto: 180, su: 0.001, giu: 0.05 }), 0.06, 0.02)),
    s_dardo: v([[534956, 0.1, 0.34], [708223, 0.42, 0.64]], ([id, d, f]) => secco(pz(id, d, f, { su: 0.001, giu: 0.05 }), 0.06, 0.02)),
    atterra: v([[8.88, 9.26], [9.93, 10.3], [13.86, 14.2]], ([d, f]) => davanti(strati([attacco(pz(331167, d, f, { tono: 0.85 })), 0.7], [tonfo(0.2, 190, 62, 0.05), 0.8]), 2, 0.03)),
    voce_m_colpo: voce(VM_COLPO), voce_m_lungo: voce(VM_LUNGO), voce_m_dolore: voce(VM_DOLORE), voce_m_morte: voce(VM_MORTE),
    voce_f_colpo: voce(VF_COLPO), voce_f_lungo: voce(VF_LUNGO, 1), voce_f_dolore: voce(VF_DOLORE), voce_f_morte: voce(VF_MORTE, 0.85),
    aurei: v([[17502, 0.25, 0.7], [443334, 0.02, 0.9], [174629, 6.43, 7], [174629, 0, 0.45]], ([id, d, f]) => cimaA(pz(id, d, f, { basso: 11000, giu: 0.15 }), 0.03)),
    raccolta: v([[338260, 0.27, 0.7], [492343, 14.5, 14.95], [492343, 18.24, 18.7]], ([id, d, f]) => strati([cimaA(pz(id, d, f, { basso: 8000 }), 0.05), 0.8], [tonfo(0.09, 200, 110, 0.025), 0.4, 0.03])),
    pozione: v([0, 1], (i) => strati([pz(574077, 0, 0.4, { tono: 1 - i * 0.08 }), 0.9], [pz(639429, 0.16, 1.2, { giu: 0.6 }), 0.16, 0.2])),
    ui_tocco: v([1.25, 1.4, 1.1], (tono) => secco(pz(704935, 0.82, 0.96, { tono, alto: 200, su: 0.001, giu: 0.02 }), 0.025, 0.01)),
    ui_apri: v([[492343, 5.15, 5.6], [492343, 14.5, 14.95]], ([id, d, f]) => cimaA(pz(id, d, f, { basso: 6000, giu: 0.12 }), 0.05)),
    ui_chiudi: v([[492343, 9.12, 9.75], [492343, 16.9, 17.3]], ([id, d, f]) => cimaA(pz(id, d, f, { basso: 5000, tono: 0.9, alto: 150, giu: 0.12 }), 0.05)),
    ui_pagina: v([[397548, 0.02, 0.46], [136778, 0.08, 0.9]], ([id, d, f]) => cimaA(pz(id, d, f), 0.1)),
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
    // passi di altri terreni, presi da quello che c'è davvero sotto i piedi (apps/client/src/audio/passi.ts)
    passo_legno: v([[19292, 4.3, 4.6], [19292, 8.8, 9.1], [19292, 10.54, 10.84], [459965, 0.8, 1.04], [459965, 3.06, 3.3]], ([id, d, f], i) => strati([attacco(pz(id, d, f, { tono: 1.05, alto: 70, su: 0.002, giu: 0.08 }), 0.003), 0.95], [secco(pz(536736, 0, 0.3, { tono: 0.62 + 0.05 * (i % 3), su: 0.001, giu: 0.05 }), 0.05, 0.01), 0.3])), // le assi del ponte: tacco e tavola che risponde
    passo_sabbia: v([[5.46, 5.76], [6.12, 6.42], [9.38, 9.7], [9.84, 10.14], [14.1, 14.4]], ([d, f], _, c) => strati([pz(384082, d, f, { alto: 180, basso: 7500, su: 0.012, giu: 0.12 }), 1], [tonfo(0.11, 95, 52, 0.03), 0.35])), // cede e scricchiola: nessun colpo secco
    passo_acqua: v([[861369, 0.92, 1.3], [861369, 3.14, 3.52], [861369, 4.28, 4.6], [861369, 5.3, 5.7]], ([id, d, f]) => strati([attacco(pz(id, d, f, { alto: 110, basso: 9000, su: 0.003, giu: 0.14 })), 1], [tonfo(0.1, 110, 58, 0.025), 0.2])),
    s_cristallo: v([[639429, 0.16, 0.62, 1], [194439, 0, 0.3, 0.8]], ([id, d, f, tono]) => attacco(pz(id, d, f, { tono, alto: 900, su: 0.001, giu: 0.25 }), 0.003)), // la punta luccicante di quello che si trova o si guadagna
    ui_dado: v([[629982, 0.08, 1.0], [353975, 0.14, 0.9]], ([id, d, f]) => strati([pz(id, d, f, { alto: 120, su: 0.001, giu: 0.15 }), 1])), // dadi veri su un tavolo di legno
    ab_colpo_spaccaguardia: v([0, 1], (i, _, c) => strati(su(pesante(i, 1.1), 0.7, 0.1), [colpo(i, c, { forte: 1.6, tono: 0.85 }), 0.9, 0.18], [ferro(i, 0.65, 0.4), 0.6, 0.18], [botto(c, 0.7, 100), 0.7, 0.18], [sasso(0, 1.2), 0.35, 0.2])),
    ab_ruota_tempesta: v([0, 1], (i, _, c) => strati(...[0, 1, 2].flatMap((k) => [su(pesante(i + k, 1 + k * 0.08), 0.6 + k * 0.12, 0.14 + k * 0.3), su(aria(k + i, 0.8), 0.4, 0.2 + k * 0.3), [lama(0.3, 2100, 950), 0.13, 0.08 + k * 0.3]]), su(peso(c, 1.1, 90), 0.6, 0.5), [grande(4, 1.1), 0.5, 0.8], [fiamma(0.8, 1.1), 0.35, 0.7])),
    ab_carica_leone: v([0, 1], (i, _, c) => strati([pz(...VM_LUNGO[i], { tono: 0.92 }), 0.6], su(pesante(4, 0.8), 0.7, 0.34), [colpo(i, c, { forte: 1.8, tono: 0.8 }), 0.9, 0.4], [grande(i, 1.2, 1.1), 0.75, 0.4])),
    ab_fendente_sole: v([0, 1], (i, _, c) => strati([fiamma(0.7, 0.9), 0.35, 0], su(pesante(1, 0.85), 0.7, 0.36), [grande(i * 4, 1.7, 1), 0.95, 0.42], [vampa(0.8), 0.7, 0.44], [ferro(2, 0.6, 0.4), 0.3, 0.42], [campana(1.8, 2), 0.14, 0.42])),
    ab_furia_guerriera: v([0, 1], (i, _, c) => coda(strati([pz(...VM_LUNGO[1 - i], { tono: 0.88 }), 0.9], [botto(c, 0.6, 80), 0.8], [botto(c, 0.6, 80), 0.7, 0.28], [vampa(0.75), 0.5, 0.2]), 0.5, 0.25)),
    ab_lama_ardente: v([0, 1], (i, _, c) => strati([pz(467291, 0.1, 0.8, { alto: 300, tono: 0.95 }), 0.5], [fiamma(1, 0.85 + i * 0.1), 0.9, 0.2], [pz(637523, 4 + i * 5, 5.2 + i * 5, { giu: 0.6 }), 0.35, 0.35], [botto(c, 0.5, 95), 0.5, 0.25])),
    ab_urlo_guerra: v([0, 1], (i, _, c) => coda(strati([pz(521832, 0, 0.82, { tono: 0.8 + i * 0.05, giu: 0.2 }), 1], [pz(474651, 3.48, 4.14, { tono: 0.8 }), 0.5, 0.02], [grande(4, 1.6), 0.4, 0.05]), 0.9, 0.4)),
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
    ab_freccia_perforante: v([0, 1], (i, _, c) => strati([pz(107589, 0, 0.3, { basso: 1800, tono: 0.6, su: 0.05, giu: 0.1 }), 0.3], [pz(263675, 0.13, 0.34, { alto: 180, tono: 0.85 }), 0.9, 0.33], su(pesante(4, 1.5), 0.6, 0.42), [pz(675821, 0.27, 0.72, { tono: 0.95, alto: 250 }), 0.7, 0.38], [botto(c, 0.5, 105), 0.45, 0.35])),
    ab_raffica: v([0, 1], (i) => strati(...[0, 1, 2, 3, 4].flatMap((k) => { const t = 0.3 + k * 0.05; return [[pz(263675, k % 2 ? 0.8 : 0.13, k % 2 ? 1 : 0.34, { alto: 180, tono: 1.05 + ((k + i) % 3) * 0.06 }), 0.6, t - 0.02], [pz(675821, ...[[0.27, 0.72], [1.26, 1.8], [2.46, 2.86], [3.54, 3.96]][k % 4], { tono: 1.35, alto: 350 }), 0.4, t + 0.03]]; }))),
    ab_cielo_frecce: v([0], (_, __, c) => strati(...[0, 1, 2].map((k) => [pz(263675, k % 2 ? 0.8 : 0.13, k % 2 ? 1 : 0.34, { alto: 180, tono: 0.95 + k * 0.05 }), 0.6, 0.42 + k * 0.03]), [soffio(0.5, c, (t) => 1200 + 3600 * t, 2, [[0, 0], [0.1, 1], [0.5, 0]]), 0.3, 0.46], ...[...Array(18).keys()].flatMap((k) => { const t = 0.75 + k * 0.155 + c.tra(0, 0.07); return [[pz(675821, ...[[0.27, 0.72], [1.26, 1.8], [2.46, 2.86], [3.54, 3.96]][k % 4], { tono: 1.1 + c.tra(0, 0.4), alto: 300 }), 0.28 + c.tra(0, 0.14), t]]; }))),
    ab_occhio_falco: v([0, 1], (i, _, c) => coda(strati([pz(107589, 0, 0.45, { basso: 2200, tono: 0.55, su: 0.1, giu: 0.1 }), 0.3], [campana(1.6, 2.1 + i * 0.12), 0.35, 0.22], [soffio(0.7, c, (t) => 2600 + 1800 * t, 2.2, [[0, 0], [0.25, 1], [0.7, 0]]), 0.3, 0.1]), 0.7, 0.35)),
    ab_respiro_vento: v([0, 1], (i, _, c) => coda(strati(su(pesante(4, 0.7 + i * 0.05), 0.7, 0.35), [soffio(1.2, c, (t) => 700 + 1500 * Math.sin(Math.PI * t / 1.2), 0.8, [[0, 0], [0.4, 1], [1.2, 0]]), 0.6], [pz(639429, 0.16, 1.6, { tono: 1.2, su: 0.2, giu: 1 }), 0.14, 0.3]), 0.6, 0.3)),
    ab_lama_attacco: v([0, 1, 2], (i, _, c) => strati(su(pesante(i, 1.2), 0.6, 0.12), [ferro(i, 0.8, 0.3), 0.35, 0.16], [botto(c, 0.6, 105), 0.6, 0.16], [vampa(1.3), 0.35, 0.14])),
    ab_lama_area: v([0, 1], (i, _, c) => strati(su(pesante(i, 0.95), 0.7, 0.14), su(aria(i, 0.7), 0.5, 0.22), [grande(4, 1.3), 0.6, 0.24], [vampa(0.9), 0.5, 0.22])),
    ab_fuoco_attacco: v([0, 1], (i, _, c) => strati([fiamma(1, 1 + i * 0.1), 0.9], [botto(c, 0.7, 90), 0.6, 0.12])),
    ab_fuoco_area: v([0, 1], (i, _, c) => strati([grande(1, 1.6, 1.1), 0.8], [vampa(0.75 + i * 0.05), 0.8], [pz(637523, 4, 5.4, { giu: 0.8 }), 0.25, 0.2])),
    ab_fulmine_attacco: v([[398274, 0, 0.7], [398274, 1.2, 1.9]], ([id, d, f], _, c) => strati([pz(id, d, f, { basso: 9000, giu: 0.4 }), 0.6], [botto(c, 0.5, 110), 0.7])),
    ab_fulmine_area: v([0, 1], (i, _, c) => strati([pz(399656, 0.08, 2.2, { tono: 1.15 + i * 0.1, giu: 1 }), 0.9], [pz(398274, i, i + 0.8, { basso: 9000, giu: 0.5 }), 0.4])),
    ab_vento_attacco: v([1, 2], (i, _, c) => strati(su(pesante(i, 1.35), 0.8, 0.12), su(pesante(4, 1.2), 0.5, 0.2), su(peso(c, 0.5, 120), 0.4, 0.16))),
    ab_vento_area: v([1, 4], (i, _, c) => strati(su(pesante(4, 0.75), 0.9, 0.4), su(pesante(i, 0.8), 0.5, 0.25), su(peso(c, 1.1, 90), 0.6, 0.4))),
    // magie della Sciamana e dell'Eclissario: prima erano tutte calcolate e sembravano elettroniche. Il colpo cade a 0,14 secondi
    ab_luce_attacco: v([0, 1], (i) => strati(su(aria(i, 1.1), 0.45, 0.12), [scintille(1.1, 1 + i * 0.12), 0.6, 0.1], [campana(1, 1.6 + i * 0.2), 0.35, 0.14], [carne(i, 1), 0.6, 0.14])),
    ab_luce_area: v([0], () => strati([guarigione(1.8, 1.1), 0.8], [scintille(1.2, 0.85), 0.45, 0.12], [campana(1.6, 1.1), 0.45, 0.14], [grande(4, 1, 1.1), 0.4, 0.12])),
    ab_luce_potenzia: v([0, 1], (i) => strati([guarigione(1.9, 1 + i * 0.12), 0.9], [pz(444491, 0.05, 1.6, { tono: 1 + i * 0.12, su: 0.15, giu: 0.7 }), 0.3], [scintille(1, 1.2), 0.25, 0.35])),
    cura: v([0, 1], (i) => strati([guarigione(1.3, 1.25 + i * 0.12), 0.9], [scintille(0.8, 1.35), 0.35, 0.2])),
    ab_ombra_attacco: v([0, 1], (i) => strati(su(pesante(4, 1 + i * 0.1), 0.5, 0.12), [pz(527636, 1, 1.9, { tono: 1.25 - i * 0.12, alto: 90, su: 0.03, giu: 0.4 }), 0.7, 0.02], [sussurro(0, 1.1), 0.5, 0.1], [carne(i, 0.85), 0.6, 0.14])),
    ab_ombra_area: v([0], () => strati([pz(527636, 1, 2.9, { tono: 1, alto: 80, su: 0.03, giu: 0.9 }), 0.8], [sussurro(1, 0.85), 0.5, 0.2], [grande(4, 1.2, 0.9), 0.5, 0.12])),
    ab_ombra_potenzia: v([0, 1], (i, _, c) => coda(strati([sussurro(i, 0.8), 0.9, 0.05], [pz(121800, 0.12, 1.5, { tono: 0.9, su: 0.2, giu: 0.8 }), 0.3], [vampa(0.6), 0.3, 0.1]), 0.6, 0.3)),
    ab_spirito_attacco: v([0, 1], (i) => strati(su(pesante(4, 1.1), 0.4, 0.12), [lamento(0.3 + i * 0.5, 0.8, 0.75 + i * 0.1), 0.6, 0.02], [campana(0.9, 0.8), 0.3, 0.14], [carne(i + 1, 0.95), 0.6, 0.14])),
    ab_spirito_area: v([0], (_, __, c) => coda(strati([lamento(0.6, 1.6, 0.65), 0.7], [grande(4, 1.2, 0.8), 0.5, 0.12], [campana(1.4, 0.7), 0.35, 0.14]), 0.5, 0.3)),
    ab_spirito_potenzia: v([0], (_, __, c) => coda(strati([pz(444491, 0.05, 1.6, { tono: 0.6, su: 0.2, giu: 0.7 }), 0.7], [sussurro(1, 1), 0.5, 0.2], [campana(1.4, 0.75), 0.4, 0.1]), 0.6, 0.35)),
    ab_fuoco_potenzia: v([0], () => strati([fiamma(1, 0.8), 0.8], [vampa(0.7), 0.5, 0.15], [campana(1.3, 0.9), 0.3, 0.2])),
    ab_fulmine_potenzia: v([0], () => strati([pz(398274, 0, 1, { basso: 9000, su: 0.1, giu: 0.5 }), 0.7], [pz(582631, 0.13, 0.5, { alto: 300, su: 0.01, giu: 0.2 }), 0.35, 0.3], [campana(1.2, 1.4), 0.3, 0.3])),
    ab_vento_potenzia: v([0], () => strati(su(pesante(4, 0.75), 0.8, 0.4), su(pesante(2, 0.8), 0.4, 0.2), [scintille(0.8, 1.1), 0.2, 0.3])),
    ab_lama_potenzia: v([0, 1], (i) => strati([lamaFuori(i), 0.4], [campana(1.3, 1.5 + i * 0.2), 0.3, 0.3], [fiamma(0.8, 0.8), 0.3, 0.2])),
    // avvisi: devono sentirsi anche da un telefono in mezzo alla mischia, quindi pelle di tamburo, metallo e aria, non solo bassi
    pericolo: v([0, 1], (i) => strati([attacco(pz(375483, 0, 0.7, { tono: 1.25 + i * 0.1, giu: 0.3 })), 0.8], [ferro(3, 0.8, 0.35), 0.4, 0.01], su(pesante(4, 1.15), 0.7, 0.42), [campana(0.7, 0.9), 0.3])),
    schivata_perfetta: v([0], () => strati(su(aria(1, 0.75), 0.8, 0.07), su(aria(3, 1.3), 0.4, 0.16), [campana(1, 1.9), 0.35, 0.08], [scintille(0.7, 1.2), 0.25, 0.1])),
    morte: v([0], (_, __, c) => coda(strati([secco(pz(...CORPI[0].slice(0, 3), { tono: 0.7, alto: 60, basso: 2500, su: 0.001, giu: 0.05 }), 0.09), 0.9], [ferro(1, 0.7, 0.4), 0.35, 0.3], [pz(121800, 0.12, 2, { tono: 0.8, su: 0.02, giu: 1.2 }), 0.6, 0.05]), 1, 0.35)),
    pietra_annuncio: v([0], () => strati([attacco(pz(347126, 0, 1.6, { giu: 0.8 })), 0.8], [pz(121800, 0.12, 2.3, { tono: 1.05, giu: 1.4 }), 0.6], [attacco(pz(347126, 0, 1.4, { tono: 1.1, giu: 0.7 })), 0.7, 0.45], [sasso(3, 0.6, 0.4), 0.4, 0.45])),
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
    pietra_ondata: v([0, 1], (i, _, c) => strati([pz(121800, 0.12, 2.6, { tono: 0.75 + i * 0.08, giu: 1.4 }), 0.6], [grande(4, 1.6, 0.9), 0.6], [pz(222521, 5 + i, 6.6 + i, { giu: 0.8 }), 0.4])),
    livello: v([0], (_, __, c) => coda(strati([pz(112507, 0.02, 3.4, { tono: 1.25, giu: 2 }), 0.45], [grande(4, 1.6), 0.3], [vampa(0.7), 0.4, 0.05], [campana(3.2, 2), 0.4, 0.2], [pz(639429, 0.16, 2.5, { giu: 1 }), 0.3, 0.35], [pz(351408, 1.3, 3.6, { giu: 1.4 }), 0.3, 0.25]), 1, 0.3)),
  },
  // le bestie e gli uomini dei campi
  bestie: {
    lupo_ringhio: v([[8.76, 9.6], [9.6, 10.6], [0.92, 1.72], [7.22, 8.2]], ([d, f]) => pz(401820, d, f, { tono: 0.92, su: 0.03, giu: 0.15 })),
    lupo_morso: v([[332176, 0.12, 0.5], [332176, 0.5, 0.95], [332176, 1.06, 1.42]], ([id, d, f]) => strati([pz(id, d, f, { tono: 0.85, giu: 0.08 }), 0.85], [pz(401820, 9.6, 10, { giu: 0.1 }), 0.4])),
    lupo_guaito: v([[2.96, 3.3], [6.7, 7.04], [7.16, 7.6], [6.32, 6.6]], ([d, f]) => cimaA(pz(160478, d, f, { tono: 0.8, giu: 0.08 }), 0.06)),
    // rapaci, insetti, fantasmi e cervi: chi vola stride, chi ha il guscio gratta, chi è morto si lamenta
    rapace_verso: v([[774252, 0, 0.7], [563685, 0.33, 1.1]], ([id, d, f]) => cimaA(pz(id, d, f, { alto: 900, su: 0.01, giu: 0.2 }), 0.12)),
    rapace_morte: v([[563685, 0.4, 1.7]], ([id, d, f]) => pz(id, d, f, { tono: 0.85, alto: 700, su: 0.01, giu: 0.7 })),
    insetto_verso: v([[0.1, 0.45], [0.42, 0.78], [0.66, 1.12]], ([d, f]) => pz(205754, d, f, { alto: 350, su: 0.005, giu: 0.06 })),
    insetto_morte: v([[0.1, 1.12]], ([d, f]) => strati([pz(205754, d, f, { tono: 0.72, alto: 250, giu: 0.5 }), 1], [secco(pz(574752, 1.23, 1.42, { alto: 200, tono: 0.8 }), 0.05), 0.6])),
    spettro_verso: v([0, 1], (i) => strati([sussurro(i, 0.9), 0.8], [lamento(0.3 + i, 0.8, 0.6), 0.35])),
    spettro_morte: v([0], () => lamento(1.4, 1.9, 0.62)),
    cervo_verso: v([[0, 0.4], [0.54, 0.82]], ([d, f]) => pz(696776, d, f, { tono: 0.9, alto: 150, giu: 0.08 })),
    lupo_ululato: v([[398430, 0.9, 5.2], [378334, 0.3, 4.6]], ([id, d, f]) => pz(id, d, f, { su: 0.1, giu: 1 })),
    lupo_morte: v([[7.76, 8.5], [3.76, 4.34]], ([d, f]) => pz(160478, d, f, { tono: 0.68, giu: 0.25 })),
    // la volpe è la prima bestia che si incontra: abbaio e ringhio veri; il guaito è quello del lupo, più in alto (index.ts)
    volpe_verso: v([[173208, 0.46, 0.9], [173208, 0.72, 1.4], [445658, 6.24, 6.45]], ([id, d, f]) => pz(id, d, f, { tono: 1.05, alto: 520, su: 0.01, giu: 0.06 })),
    volpe_attacco: v([[445658, 2.84, 3.3], [445658, 6.22, 6.46]], ([id, d, f], i) => pz(id, d, f, { tono: 1.12 - i * 0.2, alto: 260, su: 0.012, giu: 0.12 })),
    uccello: v([[434024, 0, 1.3], [434024, 5.1, 5.9], [434024, 9.95, 10.8], [434024, 16.0, 16.95]], ([id, d, f]) => pz(id, d, f, { alto: 1200, su: 0.02, giu: 0.1 })),
    gallo: v([[331442, 7.45, 9.9]], ([id, d, f]) => pz(id, d, f, { alto: 500, su: 0.03, giu: 0.3 })),
    gallina: v([[456803, 0.05, 1.1], [456803, 1.15, 1.75], [456803, 6.35, 7.0]], ([id, d, f]) => pz(id, d, f, { alto: 450, su: 0.02, giu: 0.1 })),
    cinghiale_verso: v([[4.4, 4.56], [5.56, 5.9], [4, 4.28], [7.8, 8.03]], ([d, f]) => pz(352698, d, f, { tono: 0.72, giu: 0.06 })),
    cinghiale_dolore: v([[352698, 1.56, 2.17], [233177, 0.14, 0.7]], ([id, d, f]) => pz(id, d, f, { tono: 0.8, giu: 0.1 })),
    cinghiale_morte: v([[233176, 0, 1.2], [352698, 2.28, 3.4]], ([id, d, f]) => pz(id, d, f, { tono: 0.66, giu: 0.4 })),
    orso_verso: v([[439441, 0.3, 1.7], [439441, 3, 4.4], [479825, 0.3, 1.9]], ([id, d, f]) => pz(id, d, f, { tono: 0.92, su: 0.02, giu: 0.3 })),
    orso_dolore: v([[439441, 5.4, 6.1], [479825, 6.9, 7.7]], ([id, d, f]) => cimaA(pz(id, d, f, { tono: 1.05, giu: 0.2 }), 0.09)),
    orso_morte: v([[439441, 6.8, 8.7], [479825, 3, 5.6]], ([id, d, f]) => pz(id, d, f, { tono: 0.78, giu: 0.8 })),
    ossa_verso: v([[0.1, 0.6], [1.2, 1.7], [2.4, 2.9], [3.6, 4.1]], ([d, f]) => pz(202102, d, f, { giu: 0.1 })),
    ossa_morte: v([[0.6, 2], [3.2, 4.8]], ([d, f], _, c) => strati([pz(202102, d, f, { tono: 0.85, giu: 0.3 }), 0.9], [tonfo(0.2, 150, 70, 0.05), 0.4, 0.15])),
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
    letto_villaggio: [() => pz(634880, 3, 25, { alto: 220, su: 0.001, giu: 0.001 })],
    letto_grilli: [() => pz(522298, 40, 54, { su: 0.001, giu: 0.001 })],
    letto_pioggia: [() => pz(171980, 12, 23, { alto: 120, su: 0.001, giu: 0.001 })],
    tuono: v([[712017, 0.1, 6.2, 9000], [581125, 4, 10.5, 2600], [414050, 1.6, 8.2, 5200]], ([id, d, f, b]) => pz(id, d, f, { basso: b, su: 0.01, giu: 1.8 })), // vicino, lontano, a mezza strada
    fuoco: [() => pz(637523, 6, 18, { su: 0.001, giu: 0.001 })],
    corvo: v([[15.13, 15.7], [27.62, 28.2], [28.37, 28.98]], ([d, f]) => pz(404687, d, f, { alto: 500 })),
  },
};
/** gli strati partono tutti a un volume percepito noto (LUFS nei 60 ms più forti), senza tagliare la cima: le dosi stanno in apps/client/src/audio/colpi.ts */
/** anche le bestie: prima un cinghiale colpito urlava dieci decibel più dell'orso e copriva la spada. L'orso è il più grosso, e si sente */
export const LIVELLO = (id) => (id.startsWith('s_') ? -14 : id.startsWith('passo_') ? -15.5 : id === 'lupo_ululato' || !/^(lupo|volpe|cinghiale|orso|ossa|uomo|rapace|insetto|spettro|cervo)_/.test(id) ? null : (/^orso/.test(id) ? -12.5 : -14) - (/_(dolore|guaito|morte)$/.test(id) ? 0 : 1));
/** esplosioni e abilità erano quasi tutte sotto i 200 Hz: dal telefono non si sentivano e sulle casse impastavano. Qui [quanta parte può stare sotto i 200 Hz, quanta deve stare sopra i 2000], in centesimi: il montaggio schiarisce finché ci sta */
export const VIVO = (id, pacco) => ({ passo_erba: [25, 9], passo_terra: [30, 7], passo_pietra: [22, 14], passo_legno: [35, 8], passo_sabbia: [25, 9], passo_neve: [25, 9], atterra: [48, 6], ui_pagina: [15, 12], fiaccola: [40, 8], ossa_morte: [40, 6], armatura_messa: [35, 8], fuoco: null }[id] ?? (/^(torre|corno|furia)/.test(id) ? [60, 0] : /^(pietra|forziere)/.test(id) ? [55, 4] : pacco === 'forza' ? [42, 7] : /^fabbro/.test(id) ? [40, 8] : null));
/** quanto alzare rispetto al suono calcolato: i colpi importanti devono staccare */
export const FORTE = { pericolo: 1.8, morte: 1.4, pietra_annuncio: 1.6, cura: 0.7, ab_lama_potenzia: 0.75, ab_ombra_attacco: 1.4, ab_luce_attacco: 0.85, mu_tamburone: 2, mu_bordo: 1.6, mu_cetra_0: 1.25, colpo_critico: 2.2, colpo: 1.55, colpo_ferro: 1.3, colpo_pietra: 1.3, colpito: 1.5, freccia: 1.4, fabbro_martello: 1.8, voce_m_colpo: 1.8, voce_f_colpo: 1.8, voce_m_lungo: 2, voce_f_lungo: 2, voce_m_dolore: 1.6, voce_f_dolore: 1.6, lupo_guaito: 0.65, lupo_morte: 0.8, lupo_morso: 1.4, lupo_ululato: 0.65, ossa_verso: 1.3, cavallo_nitrito: 1.3 };
/** secondi di incrocio per i letti continui */ export const ANELLO = 1.2;
