// Simulatore di duelli e di caccia: controlla che le otto Vie siano bilanciate.
// Uso:  node strumenti/duelli.mjs            simula, stampa il rapporto e scrive dati/risultati-duelli.json
//       node strumenti/duelli.mjs --veloce   meno prove, per ritoccare i numeri senza aspettare
//
// Che cosa fa: due personaggi guidati dal programma, stesso livello e stesso equipaggiamento, partono a 12 m e usano
// attacco base, abilità, potenziamenti, cure, schivate, controlli e movimento a passi di 0,05 secondi.
// Regola del progetto: ogni Via vince in media tra il 44% e il 56%, nessuno scontro diretto oltre 67 a 33,
// e tra la Via più veloce e la più lenta a cacciare ci sono al massimo 15 punti percentuali.
//
// Dopo ogni modifica a classi, combattimento o PvP:  bilanciamento.mjs, poi questo, poi genera-tabelle.mjs, poi le prove.
//
// Limiti, da ricordare quando si leggono i numeri: non ci sono varianti, Arti Supreme, pozioni, Incisioni diverse,
// bonus di regno, terreno, compagni. I "giocatori" sono di abilità media e uguale. Serve a trovare gli squilibri grossi;
// quelli fini si trovano con le persone vere e con i dati delle arene.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import * as F from './formule.mjs';

const DATI = join(dirname(fileURLToPath(import.meta.url)), '..', 'dati');
const leggi = (n) => JSON.parse(readFileSync(join(DATI, n), 'utf8'));
const regole = leggi('regole.json');

export const LIVELLI_DUELLO = [30, 50, 75, 99], LIVELLI_CACCIA = [10, 20, 30, 50, 75, 99];
const DT = 0.05, PARTENZA = 12, DURATA_MASSIMA = 90;
const GRADO = { 10: '1', 20: 'C', 30: 'C', 50: 'B', 75: 'A', 99: 'S' };
const POTENZA = [[5, 1.04], [11, 1.2], [25, 1.45], [45, 1.75], [75, 2.1], [99, 2.35]];
const COMBO = (lv) => { const c = [...regole.combattimento.combo]; if (lv >= 30) c.push(1.10); if (lv >= 50) c.push(1.60); return c; };
const RESISTENZA = regole.pvp.resistenzaRipetuta, FINESTRA = regole.pvp.finestraResistenza;
const cPvp = (l) => regole.pvp.coefficienteDanno.al15 - regole.pvp.coefficienteDanno.perLivello * Math.max(0, l - 15);
const RITIRATA = 0.70;               // chi indietreggia va più piano: cerchio del duello, curve, ostacoli
const PRECISIONE = 0.88;             // colpi base a distanza che vanno a segno su un bersaglio che si muove
const REAZIONE = 0.25;

// come si gioca ogni Via: arma, punti caratteristica, distanza preferita, bersagli medi del colpo base in un branco da 5
const STILE = {
  via_lama: { arma: 1, punti: { for: .5, vit: .3, des: .2 }, base: 3.2 },
  via_scudo: { arma: 0, punti: { for: .42, vit: .43, des: .15 }, base: 2.6 },
  via_pugnale: { arma: 0, punti: { des: .5, vit: .3, for: .2 }, base: 2.2 },
  via_arco: { arma: 1, punti: { des: .5, vit: .3, for: .2 }, base: 1.5, lontano: true },
  via_lama_oscura: { arma: 0, punti: { for: .38, int: .32, vit: .3 }, base: 2.6 },
  via_eclissi: { arma: 0, punti: { int: .45, for: .25, vit: .3 }, base: 1.6, lontano: true },
  via_fenice: { arma: 0, punti: { int: .5, vit: .4, des: .1 }, base: 1.6, lontano: true, ideale: 6 },
  via_fulmine: { arma: 1, punti: { int: .5, vit: .4, des: .1 }, base: 1.5, lontano: true },
};
// tempi e particolarità che nei dati sono scritti a parole. t = preparazione, dura = durata dei colpi, fermo = chi lancia resta impegnato
const MOSSE = {
  ruota_tempesta: { t: .3, dura: .9, fermo: true, n: 4.5 }, carica_leone: { t: .25, salto: true, n: 2.5 }, fendente_sole: { t: .6, n: 3.4 },
  urlo_guerra: { t: .3, n: 4.7 }, pestone_sismico: { t: .4, n: 4.5 }, affondo_ruggente: { t: .35, n: 3.2, passo: 3 },
  lame_gemelle: { t: .25, dura: .5, fermo: true, n: 2.9 }, passo_ombra: { t: .2, salto: true, schiva: .20, crit: .30, n: 1 }, pioggia_lame: { t: .3, dura: .8, fermo: true, n: 4.6 },
  freccia_perforante: { t: .35, ignora: .20, n: 2.6 }, raffica: { t: .3, singolo: .85, n: 3.6, perBersaglio: .62 }, cielo_frecce: { t: .45, dura: 3, area: true, n: 4.4 },
  artiglio_spettrale: { t: .3, n: 3.4, bruciaMana: .03 }, balzo_infernale: { t: .3, salto: true, n: 3.4 }, esplosione_ombra: { t: .35, n: 4.5 },
  globo_vuoto: { t: .25, n: 2.8 }, fuoco_vuoto: { t: .35, dot: .5, n: 3.8 }, spiriti_vendicativi: { t: .3, schiva: .22, catena: .85, n: 4 },
  alito_fuoco: { t: .25, dura: .8, fermo: true, n: 3.4 }, furia_brace: { t: .3, spinta: 3, n: 4.6 }, fenice_nascente: { t: .45, n: 3.5 },
  saetta_errante: { t: .25, schiva: .22, catena: .90, n: 5 }, tempesta: { t: .4, dura: 3, area: true, n: 4.5 }, lancia_luce: { t: .3, n: 1 },
  colpo_spaccaguardia: { t: .3, n: 2.6 }, lama_volante: { t: .25, n: 1.3 }, morso_ombra: { t: .3, n: 2.8 }, scintilla_sacra: { t: .25, n: 1.4 },
};
// pvp.vie non si usa qui: è la correzione misurata nella simulazione vera (tools/b/duelli.mjs).
// firma dei numeri usati qui: se cambiano i dati e non si rilancia questo programma, le prove se ne accorgono
export function impronta() {
  const mostri = leggi('curva-livelli.json').livelli.filter((x) => LIVELLI_CACCIA.includes(x.livello)).map((x) => x.mostro);
  return createHash('sha256').update(JSON.stringify([leggi('classi.json').classi, regole.combattimento, { ...regole.pvp, vie: undefined }, mostri])).digest('hex').slice(0, 12);
}
const interp = (p, x) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, b] = p[i - 1], [c, d] = p[i]; return b + (d - b) * (x - a) / (c - a); } return p.at(-1)[1]; };
export function creaCaso(seme = 20261224) { let s = seme >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ scheda di un personaggio di una Via a un certo livello
const numero = (s) => Number(String(s).replace(',', '.'));
function portata(forma) {
  let m;
  if ((m = forma.match(/fino a (\d+(?:,\d+)?) m/))) return numero(m[1]);
  if ((m = forma.match(/attorno a sé, raggio (\d+(?:,\d+)?)/))) return numero(m[1]);
  if ((m = forma.match(/entro (\d+(?:,\d+)?) m/))) return numero(m[1]);
  if ((m = forma.match(/(\d+(?:,\d+)?) m/))) return numero(m[1]);
  throw new Error('forma non capita: ' + forma);
}
/** tipoArma: un'altra arma della stessa classe, per i confronti (il Ninja con la spada) */
export function scheda(classi, idVia, lv, tipoArma) {
  const c = classi.find((x) => x.dottrine.some((d) => d.id === idVia)), via = c.dottrine.find((d) => d.id === idVia), st = STILE[idVia];
  const arma = { ...(tipoArma ? c.armi.find((a) => a.tipo === tipoArma) : c.armi[st.arma]), ...(via.attaccoBase || {}) }, q = lv / 99, conArma = arma.abilita && (!arma.abilitaDi || arma.abilitaDi === idVia) ? arma.abilita : 1, base = tipoArma === 'spada' ? STILE.via_scudo.base : st.base;
  let p = 3 * (lv - 1); const stat = { ...c.base }, tot = p;
  const dai = (k, n) => { const v = Math.max(0, Math.min(n, 90 - stat[k], p)); stat[k] += v; p -= v; };
  const ordine = Object.keys(st.punti); for (const k of ordine) dai(k, Math.round(tot * st.punti[k])); for (const k of [...ordine, 'vit', 'des', 'for', 'int']) dai(k, p);
  const piu = 2 + 5 * Math.pow(q, 0.7), bonus = 0.20 * Math.pow(q, 1.1);
  const att = F.attacco({ classe: c.id, lv, stat, armaLv: lv, piu, bonus }) + (arma.att - 1) * F.attArma(lv) * F.moltPiu(piu) * (1 + bonus);
  const senzaScudo = arma.scudo ? 0 : F.QUOTE_SET.scudo * F.difSet(lv) * F.moltPiu(piu) * (1 + 0.15 * Math.pow(q, 1.1));
  const dif = F.difesa({ lv, stat, setLv: lv, piu, bonus: 0.15 * Math.pow(q, 1.1) }) - senzaScudo;
  const vita = F.vitaMassima({ lv, stat, moltClasse: c.vita, fissi: 2600 * Math.pow(q, 1.6) });
  const crit = 0.05 + (c.bonusCritico || 0) + 0.002 * stat.des + 0.10 * q, g = GRADO[lv], pot = interp(POTENZA, lv);
  const S = { via: idVia, nome: via.nome, classe: c.nome, lv, att, dif, vita, crit, lontano: !!st.lontano, portataBase: arma.portata, intervallo: 1 / arma.colpiAlSecondo, combo: COMBO(lv).map((x) => x * (via.attaccoBase ? 1 : arma.colpo ?? 1)), bersagliBase: base, abilita: [], cura: null, urgenza: null, perSecondo: 0,
    b: { attacco: 0, difesa: 0, critico: 0, corsa: 0, velocitaAttacco: 0, furtoVita: 0, vitaAlSecondo: 0, riflesso: 0 }, veleno: false, fermezza: false, costoBuff: 0 };
  const mossa = (a, potenza) => {
    const m = MOSSE[a.id], x = { id: a.id, coeff: a.coefficiente * potenza * conArma, cd: a.ricarica, mana: a.mana / 100, portata: portata(a.forma) + (m.passo || 0), passo: m.passo || 0, t: m.t, dura: m.dura || 0, fermo: !!m.fermo, salto: !!m.salto, area: !!m.area, dot: m.dot || 0, schiva: m.schiva ?? (m.t >= .4 ? .45 : .38), crit: m.crit || 0, ignora: m.ignora || 0, singolo: m.singolo || 1, spinta: m.spinta || 0, bruciaMana: m.bruciaMana || 0, n: m.n, catena: m.catena || 0, perBersaglio: m.perBersaglio || 1, stun: 0, pStun: 0, rall: 0, tRall: 0, menoDif: 0, tDif: 0, menoAtt: 0, tAtt: 0, togli: 0, bonusFermi: a.id === 'fendente_sole' ? .20 : 0 };
    for (const e of a.effetti || []) {
      if (e.tipo === 'stordimento') { x.stun = Math.min(.8, e.sec); x.pStun = e.prob ?? 1; } else if (e.tipo === 'caduta') { x.stun = .5; x.pStun = 1; x.cade = true; }
      else if (e.tipo.startsWith('rallentamento')) { x.rall = parseInt(e.tipo.split(' ')[1], 10) / 100; x.tRall = e.sec; }
      else if (e.tipo.startsWith('difesa -')) { x.menoDif = parseInt(e.tipo.split('-')[1], 10) / 100; x.tDif = e.sec; } else if (e.tipo.startsWith('attacco -')) { x.menoAtt = parseInt(e.tipo.split('-')[1], 10) / 100; x.tAtt = e.sec; }
      else if (e.tipo.startsWith('toglie')) x.togli = e.prob;
      else if (e.tipo === 'bruciatura' && !x.dot) x.extraDot = .10;
    }
    return x;
  };
  for (const a of via.abilita) {
    if (a.tipo === 'attacco') S.abilita.push(mossa(a, pot));
    else if (a.tipo === 'cura') S.cura = { quota: a.cura[g], cd: a.ricarica, mana: a.mana / 100 };
    else {
      if (a.durata <= 15) { S.urgenza = { valore: a.bonus.find((b) => b.stat === 'vitaAlSecondo').valori[g], durata: a.durata, cd: a.ricarica, mana: a.mana / 100 }; continue; }
      for (const b of a.bonus) S.b[b.stat] += b.valori[g]; S.costoBuff += a.mana / 100;
      if (a.id === 'veleno_lunare') S.veleno = true; if (a.id === 'pelle_bronzo' && lv >= 45) S.fermezza = true; if (a.id === 'occhio_falco') { S.portataBase += 2; }
      if (a.id === 'patto_sangue') S.prezzoVita = .05;
    }
  }
  S.abilita.push(mossa(c.arteBase, Math.min(pot, 1.36)));
  S.abilita.sort((x, y) => y.coeff - x.coeff);
  S.ideale = st.ideale || (S.lontano ? Math.min(S.portataBase - 1.5, 12) : S.portataBase * .8);
  S.attB = S.att * (1 + S.b.attacco); S.difB = S.dif * (1 + S.b.difesa); S.critB = Math.min(.45 + .30, S.crit + S.b.critico); S.passo = regole.combattimento.velocitaCorsa * (1 + S.b.corsa); S.intB = S.intervallo / (1 + S.b.velocitaAttacco);
  return S;
}

// ------------------------------------------------------------------ duello
function pronto(S) { return { S, vita: S.vita * (1 - (S.prezzoVita || 0)), mana: 1, libero: REAZIONE, bloccato: 0, cd: S.abilita.map(() => 0), cdBase: 0, passo: 0, combo: 0, cdCura: 0, cdUrg: 0, urgFino: -1, schivate: 2, cdSchiv: 0, rall: 0, rallFino: -1, menoDif: 0, difFino: -1, menoAtt: 0, attFino: -1, nCtrl: 0, ultCtrl: -99, inCorso: null, finoFermo: -1, velenoFino: -1, dot: 0, dotFino: -1, spento: 0, lento: false }; }
export function duello(A, B, caso, lv) {
  const c = cPvp(lv), u = [pronto(A), pronto(B)]; let d = PARTENZA, t = 0;
  const colpo = (a, b, coeff, m) => {
    const At = a.S.attB * (t < a.attFino ? 1 - a.menoAtt : 1) * (1 - a.spento * .5 * a.S.b.attacco / (1 + a.S.b.attacco));
    const Df = b.S.difB * (t < b.difFino ? 1 - b.menoDif : 1) * (1 - (m ? m.ignora : 0)) * (1 - b.spento * .5 * b.S.b.difesa / (1 + b.S.b.difesa));
    const cr = caso() < Math.min(.95, a.S.critB + (m ? m.crit : 0)) ? 1.8 : 1;
    let x = At * coeff * At / (At + Df) * cr * c * (.95 + .1 * caso());
    if (m && m.bonusFermi && (t < b.bloccato || t < b.rallFino)) x *= 1 + m.bonusFermi;
    x = Math.min(x, b.S.vita * regole.pvp.tettoColpoSingolo);
    b.vita -= x; if (a.S.b.furtoVita) a.vita = Math.min(a.S.vita, a.vita + x * a.S.b.furtoVita); if (b.S.b.riflesso && d < 6) a.vita -= x * b.S.b.riflesso;
    if (a.S.veleno) b.velenoFino = t + 5;
    return x;
  };
  const controllo = (b, sec) => { if (t - b.ultCtrl > FINESTRA) b.nCtrl = 0; const s = Math.min(regole.pvp.durataMassimaControllo, sec * (RESISTENZA[Math.min(3, b.nCtrl)] || 0)); if (s > 0) { b.bloccato = Math.max(b.bloccato, t + s); b.nCtrl++; b.ultCtrl = t; b.inCorso = null; } };
  while (t < DURATA_MASSIMA && u[0].vita > 0 && u[1].vita > 0) {
    t += DT; const primo = caso() < .5 ? 0 : 1;
    for (let k = 0; k < 2; k++) {
      const a = u[(primo + k) & 1], b = u[1 - ((primo + k) & 1)], S = a.S;
      // tempo che passa
      a.mana = Math.min(1, a.mana + regole.combattimento.rigenerazioneInCombattimento.mana * DT);
      a.vita = Math.min(S.vita, a.vita + S.vita * DT * (regole.combattimento.rigenerazioneInCombattimento.vita + S.b.vitaAlSecondo * .6 + (t < a.urgFino ? S.urgenza.valore * .6 : 0)));
      if (t < a.velenoFino) a.vita -= b.S.attB * .02 * c * DT * 2; if (t < a.dotFino) a.vita -= a.dot * DT;
      if (a.schivate < 2 && (a.cdSchiv -= DT) <= 0) { a.schivate++; a.cdSchiv = regole.combattimento.schivata.ricarica; }
      if (t < a.bloccato) continue;
      // colpi che durano nel tempo
      const p = a.inCorso;
      if (p && t >= p.prossimo) {
        const arriva = p.m.area ? caso() < (p.schivato ? .30 : t < b.rallFino || t < b.bloccato ? .85 : .65) : !p.schivato && d <= p.m.portata + 1.2;
        if (arriva) { colpo(a, b, p.m.coeff / p.tot, p.m); if (p.m.rall) { b.rall = p.m.rall; b.rallFino = t + p.m.tRall; } if (p.m.stun && caso() < p.m.pStun) controllo(b, p.m.stun); }
        if (++p.fatti >= p.tot) a.inCorso = null; else p.prossimo += p.m.dura / p.tot;
      }
      // movimento
      let v = S.passo * (t < a.rallFino ? 1 - a.rall : 1) * (t < a.finoFermo ? regole.combattimento.movimentoDuranteAbilita : 1);
      if (S.lontano) { if (d > S.ideale) d -= v * DT; else if (d < S.ideale - 1.5) d += v * RITIRATA * DT; } else if (d > S.portataBase * .75) d -= v * DT;
      if (d < 1.2) d = 1.2; if (d > 26) d = 26;
      if (t < a.libero) continue;
      // decisioni
      if (S.cura && a.cdCura <= t && a.vita < S.vita * .66 && a.mana >= S.cura.mana) { a.vita = Math.min(S.vita, a.vita + S.vita * S.cura.quota * .6); a.mana -= S.cura.mana; a.cdCura = t + S.cura.cd; a.rallFino = -1; a.libero = t + .5; a.finoFermo = t + .4; continue; }
      if (S.urgenza && a.cdUrg <= t && a.vita < S.vita * .70 && a.mana >= S.urgenza.mana) { a.urgFino = t + S.urgenza.durata; a.mana -= S.urgenza.mana; a.cdUrg = t + S.urgenza.cd; a.libero = t + .35; continue; }
      let fatto = false;
      for (let i = 0; i < S.abilita.length; i++) {
        const m = S.abilita[i];
        if (a.cd[i] > t || a.mana < m.mana || d > m.portata - (m.area ? 0 : .2)) continue;
        if (m.salto && b.S.lontano && d < S.portataBase + 1 && !S.lontano) continue;                // si tiene lo scatto per inseguire
        if (m.spinta && d > 4.5) continue;
        a.mana -= m.mana; a.cd[i] = t + m.cd; a.libero = t + m.t + (m.fermo ? m.dura : 0) + .15; a.finoFermo = t + m.t + (m.fermo ? m.dura : 0); a.cdBase = Math.max(a.cdBase, a.libero);
        // chi si difende può schivare se è libero di muoversi
        let schivato = false;
        if (b.schivate > 0 && t >= b.bloccato && caso() < m.schiva) { schivato = true; b.schivate--; if (b.cdSchiv <= 0) b.cdSchiv = regole.combattimento.schivata.ricarica; b.libero = Math.max(b.libero, t + .30); if (b.S.lontano) d += 2; }
        if (m.salto) d = Math.min(d, 1.6); if (m.passo) d = Math.max(Math.min(d, 1.6), d - m.passo);
        if (m.dura) a.inCorso = { m, schivato, tot: Math.max(3, Math.round(m.dura / .3)), fatti: 0, prossimo: t + m.t };
        else if (!schivato) {
          const x = colpo(a, b, m.coeff * m.singolo * (1 - m.dot), m);
          if (m.dot) { b.dot = x / (1 - m.dot) * m.dot / 6; b.dotFino = t + 6; } else if (m.extraDot) { b.dot = x * m.extraDot / 4; b.dotFino = t + 4; }
          if (m.stun && caso() < m.pStun && !(m.cade && b.S.fermezza)) controllo(b, m.stun);
          if (m.rall) { b.rall = m.rall; b.rallFino = t + m.tRall; } if (m.menoDif) { b.menoDif = m.menoDif; b.difFino = t + m.tDif; } if (m.menoAtt) { b.menoAtt = m.menoAtt; b.attFino = t + m.tAtt; }
          if (m.bruciaMana) b.mana = Math.max(0, b.mana - m.bruciaMana); if (m.togli && caso() < m.togli) b.spento = 1; if (m.spinta) d += m.spinta;
        }
        fatto = true; break;
      }
      if (fatto) continue;
      if (a.cdBase <= t && d <= S.portataBase + .4) {
        const x = S.combo[a.combo % S.combo.length]; a.combo++; a.cdBase = t + S.intB; a.finoFermo = t + S.intB * .45;
        if (!S.lontano || caso() < PRECISIONE) colpo(a, b, x, null);
      } else if (d > S.portataBase + 2) a.combo = 0;
      if (a.spento && caso() < DT / 8) a.spento = 0;                                                // rilancia il potenziamento perso dopo circa 8 s
    }
  }
  const va = u[0].vita / A.vita, vb = u[1].vita / B.vita;
  return { vince: va === vb ? .5 : va > vb ? 1 : 0, durata: t };
}
export function torneo(classi, lv, prove, seme = 7) {
  const vie = classi.flatMap((c) => c.dottrine.map((d) => d.id)), S = vie.map((v) => scheda(classi, v, lv)), caso = creaCaso(seme * 1000 + lv);
  const M = vie.map(() => vie.map(() => .5)), durate = [];
  for (let i = 0; i < vie.length; i++) for (let j = i + 1; j < vie.length; j++) { let w = 0; for (let k = 0; k < prove; k++) { const r = duello(S[i], S[j], caso, lv); w += r.vince; durate.push(r.durata); } M[i][j] = w / prove; M[j][i] = 1 - w / prove; }
  return { vie, M, medie: M.map((r, i) => r.reduce((s, x, j) => s + (i === j ? 0 : x), 0) / (vie.length - 1)), durata: durate.reduce((a, b) => a + b, 0) / durate.length, fascia: durate.sort((a, b) => a - b).filter((_, i, v) => i === Math.floor(v.length * .1) || i === Math.floor(v.length * .9)) };
}
// il colpo singolo più forte che si può ricevere, critico e con i potenziamenti attivi, in quota della vita di chi lo subisce,
// prima di applicare pvp.tettoColpoSingolo: se supera di molto il tetto, quell'abilità va abbassata
export function colpoPiuForte(classi, lv) {
  const S = classi.flatMap((c) => c.dottrine.map((d) => scheda(classi, d.id, lv))); let p = { v: 0 };
  for (const a of S) for (const b of S) if (a !== b) for (const m of a.abilita) {
    const colpi = m.dura ? Math.max(3, Math.round(m.dura / .3)) : 1, v = a.attB * m.coeff * (1 - m.dot) / colpi * a.attB / (a.attB + b.difB * (1 - m.ignora)) * 1.8 * 1.05 * (1 + m.bonusFermi) * cPvp(lv) / b.vita;
    if (v > p.v) p = { v, abilita: m.id, chi: a.nome, contro: b.nome };
  }
  return p;
}

// ------------------------------------------------------------------ caccia: branchi da 5 mostri normali del proprio livello, 45 m tra un branco e l'altro
export function caccia(classi, idVia, lv, minuti = 60, seme = 11, tipoArma) {
  const S = scheda(classi, idVia, lv, tipoArma), m = leggi('curva-livelli.json').livelli[lv - 1].mostro, caso = creaCaso(seme * 100 + lv);
  const cd = S.abilita.map(() => 0); let t = 0, vita = S.vita, mana = 1, uccisi = 0, fermo = 0, cdCura = 0; const fine = minuti * 60, ric = regole.combattimento;
  const dm = (coeff, critX = 0, ign = 0) => S.attB * coeff * S.attB / (S.attB + m.difesa * (1 - ign)) * (caso() < Math.min(.95, S.critB + critX) ? 1.8 : 1) * (.95 + .1 * caso());
  const colpoMostro = m.attacco * m.attacco / (m.attacco + S.difB);
  while (t < fine) {
    const cammino = 45 / S.passo; t += cammino; vita = Math.min(S.vita, vita + S.vita * ric.rigenerazioneFuoriCombattimento.vita * cammino); mana = Math.min(1, mana + ric.rigenerazioneFuoriCombattimento.mana * cammino);
    if (vita < S.vita * .45 || mana < .12) { const r = Math.max(vita < S.vita * .45 ? (S.vita * .8 - vita) / (S.vita * ric.rigenerazioneFuoriCombattimento.vita) : 0, mana < .12 ? (.6 - mana) / ric.rigenerazioneFuoriCombattimento.mana : 0); t += r; fermo += r; vita = Math.min(S.vita, vita + r * S.vita * ric.rigenerazioneFuoriCombattimento.vita); mana = Math.min(1, mana + r * ric.rigenerazioneFuoriCombattimento.mana); }
    const h = [m.vita, m.vita, m.vita, m.vita, m.vita]; let vivi = 5, combo = 0; const inizio = t, contatto = S.lontano ? 1.8 : .6;
    const danneggia = (n, f) => { const k = Math.min(vivi, Math.floor(n) + (caso() < n % 1 ? 1 : 0)); let fatti = 0; h.sort((x, y) => x - y); for (let i = 0; i < h.length && fatti < k; i++) if (h[i] > 0) { const x = f(fatti); h[i] -= x; vita = Math.min(S.vita, vita + x * S.b.furtoVita); fatti++; } vivi = h.filter((x) => x > 0).length; };
    while (vivi > 0 && t - inizio < 90) {
      let passo = 0;
      for (let i = 0; i < S.abilita.length && !passo; i++) {
        const a = S.abilita[i]; if (cd[i] > t || mana < a.mana + .05) continue;
        const attesi = Math.min(vivi, a.n); if (vivi >= 2 && attesi < 2 && !(a.n === 1 && a.coeff > 3)) continue;
        cd[i] = t + a.cd; mana -= a.mana; passo = a.t + (a.fermo ? a.dura : 0) + .15; const arriva = a.area ? .85 : 1;
        danneggia(attesi, (k) => dm(a.coeff * arriva * a.perBersaglio * (a.catena ? Math.pow(a.catena, k) : 1), a.crit, a.ignora));
      }
      if (!passo) { passo = S.intB; const x = S.combo[combo++ % S.combo.length]; danneggia(Math.min(vivi, S.bersagliBase), () => dm(x)); if (!S.lontano && vivi > 0 && caso() < .35) passo += .30; }
      if (S.cura && cdCura <= t && vita < S.vita * .55 && mana > S.cura.mana) { vita = Math.min(S.vita, vita + S.vita * S.cura.quota); mana -= S.cura.mana; cdCura = t + S.cura.cd; passo += .5; }
      const vicini = Math.min(3, vivi), espo = t - inizio < contatto ? 0 : 1;
      vita -= vicini * colpoMostro * passo / 1.6 * espo * (S.lontano ? .70 : .85); vita += S.vita * passo * (ric.rigenerazioneInCombattimento.vita + S.b.vitaAlSecondo); vita = Math.min(S.vita, vita);
      mana = Math.min(1, mana + ric.rigenerazioneInCombattimento.mana * passo); t += passo;
      if (vita <= 0) { t += 45; vita = S.vita * .8; fermo += 45; break; }
    }
    uccisi += 5 - vivi;
  }
  return { alMinuto: uccisi / (t / 60), fermo: fermo / t };
}

// ------------------------------------------------------------------ rapporto
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const classi = leggi('classi.json').classi, prove = process.argv.includes('--veloce') ? 120 : 2400, r1 = (x) => Math.round(x * 1000) / 10;
  const T = Object.fromEntries(LIVELLI_DUELLO.map((l) => [l, torneo(classi, l, prove)])), vie = T[99].vie;
  const nomi = Object.fromEntries(classi.flatMap((c) => c.dottrine.map((d) => [d.id, [d.nome, c.nome]])));
  const cac = Object.fromEntries(vie.map((v) => [v, Object.fromEntries(LIVELLI_CACCIA.map((l) => [l, Math.round(caccia(classi, v, l).alMinuto * 10) / 10]))]));
  const out = { _nota: `GENERATO da strumenti/duelli.mjs (${prove} duelli per coppia e livello, seme fisso). Percentuali di vittoria a parità di livello ed equipaggiamento; farming = mostri al minuto da soli contro branchi da 5, ritmo ideale senza pause: la curva dei livelli ne conta di meno (16-22), per prudenza.`,
    impronta: impronta(),
    vie: vie.map((v, i) => { const w = Object.fromEntries(LIVELLI_DUELLO.map((l) => [l, r1(T[l].medie[i])])); return { id: v, nome: nomi[v][0], classe: nomi[v][1], vittorie: w, media: Math.round(Object.values(w).reduce((a, b) => a + b, 0) / LIVELLI_DUELLO.length * 10) / 10, farming: cac[v] }; }),
    matrice99: Object.fromEntries(vie.map((v, i) => [v, Object.fromEntries(vie.map((w, j) => [w, i === j ? null : r1(T[99].M[i][j])]))])),
    scontroPeggiore: Object.fromEntries(LIVELLI_DUELLO.map((l) => { let p = { v: .5 }; T[l].M.forEach((riga, i) => riga.forEach((x, j) => { if (i !== j && x < p.v) p = { v: x, chi: nomi[vie[i]][0], contro: nomi[vie[j]][0] }; })); return [l, { ...p, v: r1(p.v) }]; })),
    durataMediaSecondi: Object.fromEntries(LIVELLI_DUELLO.map((l) => [l, Math.round(T[l].durata * 10) / 10])),
    ottoDuelliSuDieciTraSecondi: Object.fromEntries(LIVELLI_DUELLO.map((l) => [l, T[l].fascia.map((x) => Math.round(x))])),
    colpoPiuForteSenzaTetto: Object.fromEntries(LIVELLI_DUELLO.map((l) => { const p = colpoPiuForte(classi, l); return [l, { ...p, v: r1(p.v) }]; })),
    scartoFarming: Object.fromEntries(LIVELLI_CACCIA.map((l) => { const x = vie.map((v) => cac[v][l]); return [l, Math.round((1 - Math.min(...x) / Math.max(...x)) * 1000) / 10]; })) };
  writeFileSync(join(DATI, 'risultati-duelli.json'), JSON.stringify(out, null, 1) + '\n');
  console.log('Via'.padEnd(24), LIVELLI_DUELLO.map((l) => String(l).padStart(6)).join(''), '  media | mostri al minuto', LIVELLI_CACCIA.map((l) => String(l).padStart(6)).join(''));
  for (const v of out.vie) console.log(v.nome.padEnd(24), LIVELLI_DUELLO.map((l) => String(v.vittorie[l]).padStart(6)).join(''), String(v.media).padStart(7), '|'.padEnd(19), LIVELLI_CACCIA.map((l) => String(v.farming[l]).padStart(6)).join(''));
  console.log('durata', out.durataMediaSecondi, 'fascia', JSON.stringify(out.ottoDuelliSuDieciTraSecondi), 'colpo più forte prima del tetto', JSON.stringify(out.colpoPiuForteSenzaTetto), 'peggiore', JSON.stringify(out.scontroPeggiore), 'scarto caccia', out.scartoFarming);
}
