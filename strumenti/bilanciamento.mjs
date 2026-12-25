// Simulatore di bilanciamento di Vaelora.
// Uso:  node strumenti/bilanciamento.mjs
// Legge i file scritti a mano in dati/, ricalcola la curva dei livelli, le cacce, l'economia e controlla che tutto torni.
// Regola: nessun numero di progressione si cambia "a occhio". Si cambia dati/regole.json (o un altro file), si rilancia questo, si legge il rapporto.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as F from './formule.mjs';

const DATI = join(dirname(fileURLToPath(import.meta.url)), '..', 'dati');
const leggi = (n) => JSON.parse(readFileSync(join(DATI, n), 'utf8'));
const scrivi = (n, o) => writeFileSync(join(DATI, n), typeof o === 'string' ? o : JSON.stringify(o, null, 1) + '\n');

const regole = leggi('regole.json'), pot = leggi('potenziamento.json'), gruppo = leggi('gruppo.json');
const { mostri, tipi } = leggi('mostri.json');
const { mappe } = leggi('mappe.json'), pietre = leggi('pietre-mistiche.json'), { dungeon } = leggi('dungeon.json');
const { classi } = leggi('classi.json');
const errori = [], avvisi = [];

// ------------------------------------------------------------------ utilità
const interp = (punti, x) => {               // interpolazione logaritmica tra punti [x, y]
  if (x <= punti[0][0]) return punti[0][1];
  for (let i = 1; i < punti.length; i++) {
    const [x0, y0] = punti[i - 1], [x1, y1] = punti[i];
    if (x <= x1) { const t = (x - x0) / (x1 - x0); return Math.exp(Math.log(y0) * (1 - t) + Math.log(y1) * t); }
  }
  return punti.at(-1)[1];
};
const cifre = (v, n = 3) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) + 1 - n)); return Math.round(v / p) * p; };
const it = (v, d = 0) => v.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });
let seme = 12345; const caso = () => { seme = (seme * 1103515245 + 12345) & 0x7fffffff; return seme / 0x7fffffff; };

// ------------------------------------------------------------------ giocatore tipico (Guerriero, Via della Lama)
const G = classi.find((c) => c.id === 'guerriero');
function tipico(lv) {
  let p = 3 * (lv - 1);
  const stat = { ...G.base };
  const dai = (k, q) => { const v = Math.min(q, 90 - stat[k], p); stat[k] += v; p -= v; };
  const tot = p; dai('for', Math.round(tot * 0.5)); dai('vit', Math.round(tot * 0.3)); dai('des', p); dai('for', p); dai('vit', p); dai('int', p);
  const q = lv / 99;                          // 99 è la misura su cui sono tarati duelli e mostri: il livello 100 ne è il passo dopo
  const piu = 2 + 5 * Math.pow(q, 0.7);
  const att = F.attacco({ classe: 'guerriero', lv, stat, armaLv: lv, piu, bonus: 0.20 * Math.pow(q, 1.1) });
  const dif = F.difesa({ lv, stat, setLv: lv, piu, bonus: 0.15 * Math.pow(q, 1.1) });
  const vita = F.vitaMassima({ lv, stat, moltClasse: G.vita, fissi: 2600 * Math.pow(q, 1.6) });
  const crit = 0.05 + 0.002 * stat.des + 0.10 * q;
  const potenza = lv < 5 ? 0 : interp([[5, 1.04], [11, 1.2], [25, 1.45], [45, 1.75], [75, 2.1], [99, 2.35]], lv);
  return { lv, stat, piu, att, dif, vita, crit, fCrit: 1 + crit * 0.8, potenza };
}
const COMBO = regole.combattimento.combo.reduce((a, b) => a + b, 0) / 3;
const COEFF_AB = G.dottrine[0].abilita.filter((a) => a.tipo === 'attacco').reduce((s, a) => s + a.coefficiente / a.ricarica, 0);
function dps(t, difBersaglio, uptime) {
  const f = t.att / (t.att + difBersaglio);
  return t.att * f * t.fCrit * (regole.combattimento.attacchiAlSecondo * COMBO * uptime + COEFF_AB * t.potenza);
}

// ------------------------------------------------------------------ obiettivo di difficoltà: minuti di gioco da solo per ogni livello
const MINUTI = [[1, 2.5], [5, 6], [10, 14], [15, 30], [20, 56], [25, 90], [30, 135], [40, 242], [50, 405], [60, 650], [70, 985], [80, 1410], [90, 1990], [99, 2780]];
const ALTRE_FONTI = 0.20;                                   // cacce (15%) e bacheca giornaliera (5%)
const uccisioniAlMinuto = (l) => 9 + 13 * (1 - Math.exp(-l / 12));
const colpiPerMostro = (l) => 3 + 3 * (1 - Math.exp(-(l - 1) / 25));
const quotaDanno = (l) => 0.014 + 0.008 * Math.exp(-(l - 1) / 15);

const curva = []; let oreTot = 0, expTot = 0;
for (let l = 1; l <= F.LIVELLO_MASSIMO; l++) {
  const t = tipico(l), minuti = interp(MINUTI, l) * regole.moltiplicatoreTempo;
  const difM = 0.35 * t.att, colpo = F.danno({ att: t.att, dif: difM }) * COMBO * t.fCrit;
  const D = quotaDanno(l) * t.vita, attM = (D + Math.sqrt(D * D + 4 * D * t.dif)) / 2;
  const expOra = uccisioniAlMinuto(l) * 60 * F.espMostro(l) * 1.05;
  const expLivello = l < F.LIVELLO_MASSIMO ? cifre(expOra * minuti / 60 / (1 - ALTRE_FONTI)) : 0;
  const d = dps(t, difM, 0.65);
  curva.push({ livello: l, expPerSalire: expLivello, minutiDaSolo: l < F.LIVELLO_MASSIMO ? Math.round(minuti * 10) / 10 : 0, oreTotali: Math.round(oreTot * 10) / 10,
    mostro: { vita: Math.round(colpiPerMostro(l) * colpo), attacco: Math.round(attM), difesa: Math.round(difM), esperienza: F.espMostro(l), aurei: Math.round(F.aureiMostro(l)) },
    giocatoreTipico: { attacco: Math.round(t.att), difesa: Math.round(t.dif), vita: Math.round(t.vita), critico: Math.round(t.crit * 1000) / 10, dps: Math.round(d), potenziamentoMedio: Math.round(t.piu * 10) / 10 },
    vitaPietra: cifre(d * 75 * 0.65), vitaBossPerGiocatore: cifre(d * 190 * 0.75) });
  if (l < F.LIVELLO_MASSIMO) { oreTot += minuti / 60; expTot += expLivello; }
}
scrivi('curva-livelli.json', { _nota: 'GENERATO da strumenti/bilanciamento.mjs. Non modificare a mano. mostro = mostro normale di quel livello; gli altri tipi moltiplicano questi valori (dati/mostri.json).', livelli: curva });

// ------------------------------------------------------------------ esperienza di gruppo
const RESA = [0, 1, 0.94, 0.90, 0.87, 0.84, 0.81, 0.78, 0.75];  // quanto del tempo di ognuno resta utile (spostamenti, colpi doppi)
const righeGruppo = [];
for (let n = 1; n <= 8; n++) {
  const b = gruppo.bonusEsperienza[n], ritmo = RESA[n] * (1 + b) * (n > 1 ? 1 + gruppo.affiatamento[0].bonus : 1);
  righeGruppo.push({ n, bonus: b, quota: (1 + b) / n, ritmo, ore: oreTot / ritmo });
}

// ------------------------------------------------------------------ potenziamento (simulazione, con l'Ardore della Forgia)
function simulaPot(arrivo, prove, costo = 1) {
  const tent = [], oro = []; let mat = 0, sch = 0, cuo = 0;
  for (let i = 0; i < prove; i++) {
    let g = 0, n = 0, a = 0, serieNo = 0;
    while (g < arrivo) {
      const s = pot.passi[g]; n++; a += s.aurei * costo; mat += s.materiali; sch += s.schegge; cuo += s.cuori;
      const aiuto = g >= 6 ? Math.min(pot.ardoreDellaForgia.massimo, serieNo * pot.ardoreDellaForgia.perFallimento) : 0;
      if (caso() < s.riuscita + aiuto) { g++; serieNo = 0; } else { g = Math.max(0, g - 1); serieNo++; }
    }
    tent.push(n); oro.push(a);
  }
  tent.sort((x, y) => x - y); oro.sort((x, y) => x - y);
  const q = (v, p) => v[Math.floor(v.length * p)];
  return { media: tent.reduce((a, b) => a + b, 0) / prove, mediana: q(tent, 0.5), sfortunato: q(tent, 0.9), aurei: oro.reduce((a, b) => a + b, 0) / prove, mat: mat / prove, sch: sch / prove, cuo: cuo / prove };
}
const PROVE = 40000;
const pot5 = simulaPot(5, PROVE), pot7 = simulaPot(7, PROVE), pot8 = simulaPot(8, PROVE), pot9 = simulaPot(9, PROVE);
const fCosto = (l) => Math.max(1, Math.pow(l / 15, 2));

// ------------------------------------------------------------------ economia
const economia = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((l) => {
  const caccia = uccisioniAlMinuto(l) * 60 * F.aureiMostro(l), lordo = caccia * 1.5, pozioni = lordo * 0.12;
  const netto = lordo - pozioni;
  return { livello: l, aureiOra: cifre(lordo), pozioniOra: cifre(pozioni), nettoOra: cifre(netto),
    orePerPiu5: Math.round(pot5.aurei * fCosto(l) / netto * 10) / 10, orePerPiu7: Math.round(pot7.aurei * fCosto(l) / netto * 10) / 10, orePerPiu9: Math.round(pot9.aurei * fCosto(l) / netto * 10) / 10 };
});
scrivi('economia.json', { _nota: 'GENERATO da strumenti/bilanciamento.mjs (parte numerica) + scelte fisse.',
  fonti: ['mostri (60% di probabilità)', 'oggetti venduti ai PNG (20% del prezzo, +50% per ogni grado)', 'Pietre Mistiche', 'cacce, bacheca, dungeon'],
  uscite: { potenziamento: 'circa 45% di tutti gli Aurei che escono', pergamene: '12%', pozioni: '12%', tassaMercato: '5% sulle vendite tra giocatori, dimezzata nell\'Ora del Mercante', viaggi: 'prezzo = 40 x livello', cavalcatura: '100.000 / 500.000 / 2.000.000', compagnia: 'fondazione, sala, stanze', riparazioneCaselle: '5.000 x fattore di livello', azzeramentoCaratteristiche: '2.000 x livello dal 31' },
  controllo: 'ogni giorno il server scrive Aurei creati e distrutti: se per 7 giorni ne nascono oltre il 15% in più di quanti ne muoiono, si alza un\'uscita o si abbassa una fonte',
  perLivello: economia });

// ------------------------------------------------------------------ cacce: una per livello, 1..90
const cacce = [];
const usabili = mostri.filter((m) => !['capo', 'boss_dungeon', 'elite'].includes(m.tipo) && m.zona !== 'cripta' && !m.daPosare && !m.compagno);
// fino al 26 si resta nella prima mappa (docs/35, punto 5): niente mostri delle zone dopo la Gola
const PRIMA_MAPPA = new Set(['valle', 'cedrombra', 'tumuli', 'braci']);
for (let l = 1; l <= 90; l++) {
  const v = usabili.filter((m) => l > 26 || PRIMA_MAPPA.has(m.zona)).map((m) => ({ m, d: Math.abs(m.livello - l) + (m.livello > l + 1 ? 5 : 0) })).sort((a, b) => a.d - b.d || a.m.livello - b.m.livello);
  const scelti = v.slice(0, l === 1 ? 1 : 2).map((x) => x.m), n = Math.min(60, 6 + Math.round(l / 2));
  cacce.push({ livello: l, bersagli: scelti.map((m, i) => ({ mostro: m.id, nome: m.nome, quanti: i === 0 ? n : Math.max(4, Math.round(n * 0.6)) })), esperienza: '15% del livello', aurei: cifre(150 * Math.pow(l, 1.35), 2),
    oggetto: { 2: 'armatura del Viandante +2', 3: 'elmo del Viandante +2', 4: 'mano secondaria del Viandante +2', 5: 'arma del Borgo +3', 8: 'stivali del Borgo +3', 10: 'arma del Cacciatore +3', 12: 'bracciali del Cacciatore +2', 15: 'arma dei Predoni +3', 19: 'Sigillo della Cripta', 20: 'arma dei Tumuli +3', 22: 'Sigillo della Cripta', 26: 'arma delle Braci +4', 32: 'arma della Capitale +4' }[l] || (l % 5 === 0 ? 'scrigno del livello (arma o armatura a scelta, +3)' : 'pozioni e materiali') });
}
scrivi('missioni-caccia.json', { _nota: 'GENERATO. Le cacce del Capitano: una per ogni livello fino al 90, in ordine.', cacce });

// ------------------------------------------------------------------ PvP
const cPvp = (l) => regole.pvp.coefficienteDanno.al15 - regole.pvp.coefficienteDanno.perLivello * Math.max(0, l - 15);
const pvp = [15, 30, 50, 75, 99].map((l) => {
  const t = tipico(l), d = dps(t, t.dif, 0.6) * cPvp(l);
  const colpone = F.danno({ att: t.att, dif: t.dif, coeff: 3.2 * t.potenza, critico: true, pvp: true, coeffPvp: cPvp(l) });
  return { l, secondi: t.vita / d, colponePerc: colpone / t.vita * 100 };
});

// ------------------------------------------------------------------ controlli
for (const m of mappe) for (const z of m.zone) {
  const lista = mostri.filter((x) => x.zona === z.id);
  if (!lista.length) errori.push(`zona ${z.id} senza mostri`);
  for (const x of lista) if (x.livello < z.livelli[0] - 1 || x.livello > z.livelli[1] + 1) errori.push(`${x.nome} (${x.livello}) fuori dalla fascia di ${z.nome}`);
}
for (let l = 1; l <= F.LIVELLO_MASSIMO; l++) { const n = usabili.filter((m) => m.livello <= l + 2 && m.livello >= l - 5).length; if (n < 2) errori.push(`livello ${l}: meno di 2 mostri adatti`); }
const idMostri = new Set(mostri.map((m) => m.id));
if (idMostri.size !== mostri.length) errori.push('id di mostri doppi');
for (const p of pietre.pietre) for (const id of p.mostri) if (!idMostri.has(id)) errori.push(`pietra ${p.nome}: mostro ${id} inesistente`);
for (const m of mappe) for (const lv of m.pietre) if (!pietre.pietre.some((p) => p.livello === lv)) errori.push(`${m.nome}: manca la pietra di livello ${lv}`);
for (const m of mappe) for (const d of m.dungeon) if (!dungeon.some((x) => x.id === d)) errori.push(`${m.nome}: dungeon ${d} inesistente`);
for (const c of classi) for (const d of c.dottrine) {
  if (d.abilita.length !== 5) errori.push(`${d.nome}: servono 5 abilità`);
  const k = d.abilita.filter((a) => a.tipo === 'attacco').reduce((s, a) => s + a.coefficiente / a.ricarica, 0);
  if (k < 0.58 || k > 0.85) errori.push(`${d.nome}: danno/ricarica ${k.toFixed(2)} fuori da 0,58-0,85`);
}
for (const p of pvp) if (p.secondi < regole.pvp.obiettivoSecondi[0] || p.secondi > regole.pvp.obiettivoSecondi[1]) avvisi.push(`PvP livello ${p.l}: ${p.secondi.toFixed(1)} s, fuori obiettivo`);
for (let i = 1; i < F.LIVELLO_MASSIMO - 1; i++) if (curva[i].expPerSalire <= curva[i - 1].expPerSalire) errori.push(`esperienza non crescente al livello ${i + 1}`);

// ------------------------------------------------------------------ bottino delle Pietre, a scaglioni (docs/05.3)
const PIETRE_ORA = 6, RP = pietre.ricompense, bottino = RP.scaglioni.map((s, i) => {
  const cuori = PIETRE_ORA * s.cuoreDiPietra, schegge = PIETRE_ORA * (s.schegge[0] + s.schegge[1]) / 2;
  return { da: s.dal, a: i + 1 < RP.scaglioni.length ? RP.scaglioni[i + 1].dal - 5 : pietre.pietre.at(-1).livello, oreRaro: 1 / (PIETRE_ORA * s.raro), oreCuore: 1 / cuori, schegge, grado: s.frammento, frammenti: s.frammento ? PIETRE_ORA * RP.frammentoEcoDalLivello25 : 0,
    ricordo: s.pietraDelRicordo ? 1 / (PIETRE_ORA * s.pietraDelRicordo) : 0, ore9: Math.max(pot9.cuo / cuori, pot9.sch / schegge) };
});
for (let i = 1; i < RP.scaglioni.length; i++) for (const k of ['raro', 'cuoreDiPietra', 'frammento', 'pietraDelRicordo']) if (RP.scaglioni[i][k] < RP.scaglioni[i - 1][k]) errori.push(`Pietre dal ${RP.scaglioni[i].dal}: ${k} peggiore dello scaglione prima`);
if (RP.libroAbilita !== 1) errori.push('ogni Pietra deve lasciare sempre un libro');

// ------------------------------------------------------------------ famigli (docs/14.2): quanto accorciano la strada, e i tetti
const fam = leggi('famigli.json'), ore30 = curva[fam.fusione.dalLivello - 1].oreTotali, dopo30 = oreTot - ore30;
const conFamiglio = (esperienza, danno = 0) => ore30 + dopo30 / ((1 + esperienza) * (1 + danno)), F80 = fam.fusione.forza, piuEsp = Math.max(...fam.specie.map((x) => x.utilita.esperienza ?? 0));
const attaccoMax = Math.max(...fam.specie.flatMap((x) => ['bersaglio', 'area', 'danno', 'grossa'].map((u) => x.utilita[u] ?? 0))), tetto = fam.tetti.velocita;
const righeFamigli = [['nessuno', 0, 0], ['Volpe di Luce: esperienza +5%', 0.05, 0], [`Leoncino: esperienza +${it(piuEsp * 100)}%`, piuEsp, 0], [`fuso: esperienza e attacco, +${it(piuEsp * F80 * 100, 1)}% ognuno`, piuEsp * F80, attaccoMax * F80], [`il massimo possibile, al tetto di +${it(tetto * 100)}%`, piuEsp * F80, tetto - piuEsp * F80]].map(([nome, e, a]) => ({ nome, ore: conFamiglio(e, a), meno: 1 - conFamiglio(e, a) / oreTot }));
for (const x of fam.specie) for (const [u, v] of Object.entries(x.utilita)) if (!(u in fam.utilita)) errori.push(`famiglio ${x.nome}: utilità ${u} sconosciuta`); else if (v > (u === 'aurei' ? fam.tetti.aurei : fam.tetti.utilita) + 1e-9) errori.push(`famiglio ${x.nome}: ${u} oltre il tetto`);
if (righeFamigli.at(-1).ore < oreTot * 0.85) errori.push('i famigli accorciano la strada di oltre il 15%');
// prove e famigli consumati per averne uno con 2 e con 3 utilità, con la mano tesa dopo tanti fallimenti di fila
const tentativiFusione = (p) => { let t = 0, resta = 1; for (let k = 1; k <= fam.fusione.fallimentiDiFila; k++) { t += k * resta * p; resta *= 1 - p; } return t + (fam.fusione.fallimentiDiFila + 1) * resta; };
const fus2 = tentativiFusione(fam.fusione.riuscita['2']), fus3 = tentativiFusione(fam.fusione.riuscita['3']);

// ------------------------------------------------------------------ rapporto
const R = [];
R.push('# Rapporto di bilanciamento', '', 'Generato da `node strumenti/bilanciamento.mjs`. Non modificare a mano.', '');
R.push('## Ore di gioco per livello (da soli, equipaggiamento normale)', '', '| Livello | Esperienza per salire | Minuti per quel livello | Ore totali per arrivarci |', '|---|---|---|---|');
for (const l of [1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99, 100]) { const c = curva[l - 1]; R.push(`| ${l} | ${c.expPerSalire ? it(c.expPerSalire) : '-'} | ${c.minutiDaSolo ? it(c.minutiDaSolo, c.minutiDaSolo < 20 ? 1 : 0) : '-'} | ${it(c.oreTotali, 1)} |`); }
R.push('', `Totale 1→100 da soli: **${it(oreTot)} ore**. Esperienza totale: ${it(expTot)}.`, '');
R.push('## In gruppo', '', '| Giocatori | Bonus di gruppo | Quota a testa (divisione equa) | Ritmo rispetto a chi gioca da solo | Ore 1→100 sempre in gruppo |', '|---|---|---|---|---|');
for (const g of righeGruppo) R.push(`| ${g.n} | +${it(g.bonus * 100)}% | ${it(g.quota * 100, 1)}% | x${it(g.ritmo, 2)} | ${it(g.ore)} |`);
R.push('', 'Il ritmo tiene conto del tempo perso a spostarsi e dei colpi sprecati (resa stimata: ' + RESA.slice(1).map((x) => it(x, 2)).join(' / ') + ') e dell\'Affiatamento al 5%.', '');
R.push('## Potenziamento (40.000 prove simulate, fallimento = -1 grado, con Ardore della Forgia)', '', '| Arrivo | Tentativi medi | Metà dei giocatori entro | Uno su dieci supera | Aurei medi (oggetto liv. 15) | Materiali | Schegge | Cuori |', '|---|---|---|---|---|---|---|---|');
for (const [n, s] of [['+5', pot5], ['+7', pot7], ['+8', pot8], ['+9', pot9]]) R.push(`| ${n} | ${it(s.media, 1)} | ${it(s.mediana)} | ${it(s.sfortunato)} | ${it(cifre(s.aurei))} | ${it(s.mat)} | ${it(s.sch)} | ${it(s.cuo, 1)} |`);
R.push('', '## Aurei', '', '| Livello | Aurei all\'ora | Pozioni | Netti | Ore per un pezzo +5 | +7 | +9 |', '|---|---|---|---|---|---|---|');
for (const e of economia) R.push(`| ${e.livello} | ${it(e.aureiOra)} | ${it(e.pozioniOra)} | ${it(e.nettoOra)} | ${it(e.orePerPiu5, 1)} | ${it(e.orePerPiu7, 1)} | ${it(e.orePerPiu9, 1)} |`);
R.push('', `## Bottino delle Pietre Mistiche (${PIETRE_ORA} Pietre all'ora, un libro di classe a caso da ognuna)`, '', '| Pietre di livello | Un oggetto raro ogni | Un Cuore di Pietra ogni | Schegge all\'ora | Frammenti d\'Eco all\'ora | Una Pietra del Ricordo ogni | Ore di Pietre per i Cuori e le Schegge di un +9 |', '|---|---|---|---|---|---|---|');
for (const b of bottino) R.push(`| ${b.da}-${b.a} | ${it(b.oreRaro, 1)} ore | ${it(b.oreCuore, 1)} ore | ${it(b.schegge)} | ${b.grado ? `${it(b.frammenti, 1)} di grado ${b.grado}` : 'nessuno'} | ${b.ricordo ? it(b.ricordo, 1) + ' ore' : '-'} | ${it(b.ore9)} |`);
R.push('', '## Mostro normale e giocatore tipico', '', '| Livello | Vita mostro | Danno di un suo colpo (% della tua vita) | Colpi per ucciderlo | Attacco / Difesa / Vita del giocatore | Vita di una Pietra Mistica |', '|---|---|---|---|---|---|');
for (const l of [1, 10, 20, 30, 50, 75, 100]) { const c = curva[l - 1], g = c.giocatoreTipico; R.push(`| ${l} | ${it(c.mostro.vita)} | ${it(quotaDanno(l) * 100, 1)}% | ${it(colpiPerMostro(l), 1)} | ${it(g.attacco)} / ${it(g.difesa)} / ${it(g.vita)} | ${it(c.vitaPietra)} |`); }
R.push('', '## PvP (stesso livello, stesso equipaggiamento, nessuna cura, nessuna schivata)', '', '| Livello | Secondi per abbattere l\'altro | Colpo più forte (critico) in % della vita |', '|---|---|---|');
for (const p of pvp) R.push(`| ${p.l} | ${it(p.secondi, 1)} | ${it(p.colponePerc, 1)}% |`);
R.push('', '## Famigli (docs/14.2)', '', '| Famiglio dal livello 30 al massimo | Ore totali | In meno |', '|---|---|---|');
for (const x of righeFamigli) R.push(`| ${x.nome} | ${it(x.ore)} | ${x.meno ? it(x.meno * 100, 1) + '%' : '-'} |`);
R.push('', `Fusione, in media con la mano tesa: 2 utilità ${it(fus2, 1)} tentativi e ${it(fus2 * 2, 1)} famigli; 3 utilità ${it(fus3, 1)} tentativi e ${it(fus3 * (fus2 * 2 + 1), 1)} famigli.`);
R.push('', '## Controlli', '', errori.length ? errori.map((e) => '- ERRORE: ' + e).join('\n') : '- Nessun errore.', avvisi.length ? avvisi.map((e) => '- Avviso: ' + e).join('\n') : '- Nessun avviso.', '', `Mostri ${mostri.filter((m) => !m.compagno).length}, Pietre ${pietre.pietre.length}, mappe ${mappe.length}, dungeon ${dungeon.length}, abilità ${classi.reduce((s, c) => s + c.dottrine.reduce((q, d) => q + d.abilita.length, 0), 0)}, cacce ${cacce.length}.`, '');
scrivi('RAPPORTO-BILANCIAMENTO.md', R.join('\n'));
console.log(R.join('\n'));
if (errori.length) process.exit(1);
