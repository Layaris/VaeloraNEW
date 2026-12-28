// Dal livello 1 al 10 (o al 26 con FINO=26) in fretta: la simulazione vera senza grafica, giocata da chi segue le missioni come le mostra il gioco: storia, incarichi, cacce, e solo quando non c'è altro i mostri del suo livello.
// Usa solo i comandi che manda il gioco. Cammina con la strada automatica, si ferma a leggere, compra, potenzia, legge i libri, monta a cavallo, rompe le Pietre, entra nella Cripta con quello che ha addosso davvero.
// Gioca ORE ore al giorno (3) e poi esce: il giorno dopo rientra dal salvataggio, così si provano anche le cose di più giorni.
// Uso: node tools/b/prima-ora-veloce.mjs [semi] [ore massime] [salva.json]; FINO=26, CLASSI=guerriero,ninja o VIE=via_arco,via_fenice, ORE=3, SALVE=<cartella> (un salvataggio a ogni livello, per entrare nel browser), DA=18 (riparte da quel salvataggio di SALVE), DILLO=1 (diario mentre gioca)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { caricaMappa, MAPPA_CRIPTA, cripta as LUOGO } from '../../packages/mappe/src/index.ts'; import { PASSO } from '../../packages/protocol/src/index.ts';
import { CATALOGO, creaCaso, curvaDi, DATI, dovCacciare, dovePesce, fabbroInsegna, incarichiDi, INCARICHI, listino, missioneScritta, MOSTRI, mostriDi, preventivo, puntiDi, SIGILLO_CRIPTA, siPuoFare, statisticheOggetto, STORIA, storiaDi, voceCatalogo, voceDi, voci } from '../../packages/shared/src/index.ts';
import { ARMA, VIE } from '../../packages/sim/src/combattimento/duellanti.ts'; import { ABILITA } from '../../packages/sim/src/combattimento/interprete.ts'; import { lavoro } from '../../packages/sim/src/combattimento/lavoro.ts';
import { creaPercorsi } from '../../packages/sim/src/mondo/percorso.ts'; import { creaSimulazione } from '../../packages/sim/src/simulazione.ts';
import { creaStrada } from '../../apps/client/src/interfaccia/strada.ts'; // la strada automatica vera, quella del tocco sulla missione

const semi = +(process.argv[2] ?? 3), oreMax = +(process.argv[3] ?? 40), salva = process.argv[4], FINO = +(process.env.FINO ?? 10), ORE = +(process.env.ORE ?? 3), SALVE = process.env.SALVE, DA = +(process.env.DA ?? 0), DILLO = !!process.env.DILLO;
const classi = (process.env.CLASSI ?? 'guerriero,ninja,sciamana,eclissario').split(','), vie = process.env.VIE?.split(',') ?? VIE.filter((v) => classi.includes(v.classe)).map((v) => v.via);
if (SALVE) mkdirSync(SALVE, { recursive: true });
const VALLE = caricaMappa('valle_lumeria'), STRADE = creaPercorsi(VALLE), INIZIO = Date.UTC(2027, 0, 11, 16) / 1000, GIORNO = 86400;
/** secondi per leggere una battuta, una finestra, una bottega, davanti al Fabbro */ const LEGGE = { battuta: 3, finestra: 5, bottega: 12, fabbro: 7 };
/** quanto lontano una persona vede un mostro e ci va */ const VISTA = 28;
const PUNTI = { guerriero: ['for', 'vit', 'for', 'des'], ninja: ['des', 'vit', 'des', 'for'], sciamana: ['int', 'vit', 'int', 'vit'], eclissario: ['for', 'int', 'vit'] };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), min = (s) => +(s / 60).toFixed(1);

function partita(via, seme) {
  const { classe } = VIE.find((v) => v.via === via), nome = 'Prova' + via.slice(4, 8) + (seme % 97), caso = creaCaso(seme + 3);
  const conto = { morti: [], uccisi: 0, pozioni: 0, comprate: 0, livelli: { 1: { da: 0 } }, missioni: {}, bloccate: {}, rifiuti: {}, avvisi: {}, cripta: [], pietre: 0, libri: [0, 0], fabbro: [0, 0], fermo: 0, cammino: 0, strade: [], giorni: 0, diario: [] };
  let sim, m, io, e, st, giocate = 0, inizioGiorno = 0, passaA = null, salvato, n = 0, op = 0, cerchi = [], nonVa = new Map(), esiti = new Map(), sorso = { vita: -99, mana: -99 }, strada = null, cheFa = 'inizio', ultimoLiv = 1, pensaA = 0;
  /** secondi giocati in tutto, tra un giorno e l'altro */ const ora = () => giocate + (m ? m.ora - inizioGiorno : 0), minutoDi = () => min(ora());
  const dillo = (t) => { conto.diario.push([minutoDi(), st?.livello ?? 1, t]); if (DILLO) console.log(`${via.slice(4)} ${String(minutoDi()).padStart(6)} L${st?.livello ?? 1} ${t}`); };
  const cmd = (c) => sim.comando(io, c), chiede = (c) => { const k = 'k' + DA + '_' + ++op; cmd({ ...c, op: k }); for (let i = 0; i < 3; i++) passo(); return esiti.get(k) ?? { ok: false, motivo: 'nessuna risposta' }; };

  function apre(mappa, quando) {   // una zona nuova, o un giorno nuovo
    sim = creaSimulazione({ mappa: mappa === MAPPA_CRIPTA ? caricaMappa(mappa) : VALLE, seme: seme + Math.floor(quando) % 9973, inizio: quando, regni: DATI.regole.regni.aperti }); m = sim.mondo; inizioGiorno = 0; cerchi = []; strada = null; esiti = new Map(); passaA = null;
    m.quando('passa', (f) => { if (f.chi.id === io) passaA = f.verso; }); io = sim.entra({ t: 'entra', nome, classe, corpo: 'm', regno: 'solenne' }, salvato); e = m.giocatori.get(io); st = e.g.stato; n = 0; pensaA = 0; sorso = { vita: -99, mana: -99 };
  }
  function chiude() { const adesso = m.adesso(); giocate = ora(); salvato = JSON.parse(JSON.stringify(sim.esci(io))); m = null; return adesso; }
  function leggi() {
    for (const v of sim.ritira(io)) switch (v.t) {
      case 'esito': esiti.set(v.op, v); if (v.op === 'sella' && !v.ok) conto.rifiuti['sella: ' + v.motivo] = (conto.rifiuti['sella: ' + v.motivo] ?? 0) + 1; break;
      case 'pericolo': cerchi.push({ x: v.x, z: v.z, dir: v.dir, forma: v.forma, fine: m.ora + v.durata, si: caso.prova(0.6) }); break;
      case 'annuncio': conto.avvisi[v.chiave] = (conto.avvisi[v.chiave] ?? 0) + 1; break;
      case 'caduto': if (v.chi === io) { const da = m.entita.get(v.da); conto.morti.push({ m: minutoDi(), l: st.livello, da: da ? `${da.modello} ${da.livello}` : '?', fa: cheFa, pozioni: st.pozioni.vita }); dillo(`CADE: ${da?.modello} ${da?.livello} mentre ${cheFa}, pozioni ${st.pozioni.vita}`); } else if (v.da === io) conto.uccisi++; break;
      case 'livello': if (v.chi === io) livello(v.livello); break; default: }
  }
  function livello(l) {
    for (let k = ultimoLiv; k < l; k++) (conto.livelli[k] ??= { da: ora() }).a = ora(); ultimoLiv = l; conto.livelli[l] = { da: ora(), aurei: st.aurei, pozioni: st.pozioni.vita, borsa: st.borsa.slice(0, 180).filter(Boolean).length, arma: st.indossato.arma && `${st.indossato.arma.id}+${st.indossato.arma.piu}` };
    dillo(`LIVELLO ${l} | aurei ${st.aurei} pozioni ${st.pozioni.vita} arma ${conto.livelli[l].arma}`); if (SALVE) writeFileSync(`${SALVE}/${via}-${l}.json`, JSON.stringify({ ...sim.salva(io), quando: m.adesso() }));
  }
  const L = () => (conto.livelli[st.livello] ??= { da: ora() }), segna = (k, s) => { L()[k] = (L()[k] ?? 0) + s; };
  function passo() { sim.passo(); leggi(); if (DILLO && m.passo % 6000 === 0) dillo(`... ${cheFa} (${Math.round(e.x)}, ${Math.round(e.z)}) vita ${Math.round((e.vita / e.vitaMax) * 100)}%`); if (m.passo % 40 === 0) cerchi = cerchi.filter((c) => c.fine > m.ora); }
  const muovi = (dx, dz) => cmd({ t: 'muovi', n: ++n, dx, dz, x: e.x, z: e.z }), vivi = () => m.vicine(e.x, e.z, 45, 'mostro').filter((q) => !q.morto && (!q.visibileA || q.visibileA.includes(io)));
  const addosso = () => { let r = null, d = 4; for (const q of vivi()) if (dist(q, e) < d && (q.ultimoScontro > m.ora - 6 || dist(q, e) < 2.6) && m.ora - e.ultimoScontro < 6) { d = dist(q, e); r = q; } return r; };
  const finita = () => ora() > oreMax * 3600 || st.livello >= FINO;
  function fermo(sec) { muovi(0, 0); for (let k = Math.round(sec / PASSO); k > 0 && !e.morto; k--) { passo(); const q = addosso(); if (q && !inSicuro()) { combatti(q); muovi(0, 0); } } }
  const inSicuro = () => m.mappa.sicure.some((s) => dist(s, e) < s.raggio);

  // ---------------------------------------------------------------- camminare
  const haCavallo = () => { const c = st.cavalcatura; return !!c && (c.stadio > 0 || (c.prestito ?? 0) > m.adesso()); };
  function sella(si) { if (!!e.sella === si) return; cmd({ t: 'sella' }); for (let k = 0; k < 24 && !!e.sella !== si; k++) passo(); }
  const fragile = () => (st.missioni ?? []).some((s) => { const q = missioneScritta(s.id); return q && !s.pronta && q.passi.some((p, k) => p.fragile && k && s.passi[k - 1].fatti && !s.passi[k].fatti); });
  /** un passo verso il punto, lungo la strada automatica */
  function verso(a) {
    if (m.mappa.id === MAPPA_CRIPTA) { const d = dist(a, e) || 1; muovi((a.x - e.x) / d, (a.z - e.z) / d); passo(); return; }
    if (!strada || dist(strada.a, a) > 3) { strada = { a: { x: a.x, z: a.z }, meta: { x: e.x, z: e.z }, perse: 0 }; strada.via = creaStrada((c) => { strada.meta = { x: c.x, z: c.z }; }, () => VALLE, () => STRADE); strada.via.ogni(0, e); strada.via.va(a.x, a.z); }
    strada.via.ogni(PASSO, e); if (!strada.via.attiva && dist(a, e) > 2.5) { if (++strada.perse > 2) { if (strada.perse === 3) conto.strade.push([Math.round(e.x), Math.round(e.z), Math.round(a.x), Math.round(a.z), cheFa]); const r = m.ora * 1.7; muovi(Math.sin(r), Math.cos(r)); for (let k = 0; k < 12; k++) passo(); } strada.via.va(a.x, a.z); }
    const q = strada.via.attiva ? strada.meta : a, d = dist(q, e) || 1; muovi((q.x - e.x) / d, (q.z - e.z) / d); passo();
  }
  /** ci va; si difende da chi lo morde. Falso se cade o se in cinque minuti non arriva */
  function vai(a, vicino) {
    const t0 = ora(); if (dist(a, e) > 90 && haCavallo() && !fragile() && !e.sella && m.mappa.id !== MAPPA_CRIPTA) sella(true);
    while (!e.morto && dist(a, e) > vicino) { if (ora() - t0 > 420) { conto.strade.push([Math.round(e.x), Math.round(e.z), Math.round(a.x), Math.round(a.z), 'mai']); return false; } verso(a); conto.cammino += PASSO; segna('cammino', PASSO); const q = addosso(); if (q && !inSicuro() && !(e.sella && dist(a, e) > 12)) { if (e.sella) sella(false); combatti(q); } bevi(); }
    if (e.sella) sella(false); return !e.morto;
  }
  const png = (id) => VALLE.png.find((p) => p.id === id), da = (id) => vai(png(id), 2.5);

  // ---------------------------------------------------------------- combattere
  function bevi() {
    const l = lavoro(e); if (e.vita < e.vitaMax * 0.5 && st.pozioni.vita && l.pozione.vita.prontaA <= m.ora && m.ora - sorso.vita > 1) { sorso.vita = m.ora; cmd({ t: 'pozione', tipo: 'vita' }); conto.pozioni++; segna('pozioniBevute', 1); }
    if (st.via && st.mana < st.manaMax * 0.3 && st.pozioni.mana && l.pozione.mana.prontaA <= m.ora && m.ora - sorso.mana > 1) { sorso.mana = m.ora; cmd({ t: 'pozione', tipo: 'mana' }); }
  }

  /** un gesto contro il nemico, come lo farebbe una persona: esce dai cerchi sei volte su dieci, usa le abilità pronte, tiene la distanza della sua arma */
  function gesto(b) {
    const l = lavoro(e); bevi();
    for (const c of cerchi) { if (c.fine <= m.ora || !c.si || !m.s.combattimento.nellaForma(c.forma, c.x, c.z, c.dir, e) || c.fine - m.ora > 0.85) continue; const r = c.forma.tipo === 'linea' ? c.dir + Math.PI / 2 : Math.atan2(e.x - c.x, e.z - c.z); if (st.schivate.cariche && c.fine - m.ora < 0.45) cmd({ t: 'schiva', n: ++n, dir: r }); else muovi(Math.sin(r), Math.cos(r)); return; }
    if (l.mossa && m.ora < l.mossa.fine) return; const d = dist(b, e) - (b.raggio ?? 0.5), dir = Math.atan2(b.x - e.x, b.z - e.z), tiro = l.arma.portata > 5, ideale = tiro ? Math.min(l.arma.portata - 1.5, 11) : l.arma.portata * 0.75;
    if (d > ideale) { if (d > 6) { verso(b); return true; } muovi(Math.sin(dir), Math.cos(dir)); } else muovi(0, 0); if (m.ora < pensaA) return;
    for (const v of [...st.abilita].sort((p, q) => ABILITA.get(q.id).coefficiente - ABILITA.get(p.id).coefficiente)) {
      const a = ABILITA.get(v.id); if (!v.livello || !st.barra.includes(v.id) || v.prontaA > m.ora || st.mana < v.mana) continue;
      if (a.tipo === 'cura') { if (e.vita < e.vitaMax * 0.6) { cmd({ t: 'abilita', n: ++n, id: v.id, dir, bersaglio: io }); return; } continue; } if (a.tipo === 'potenziamento') { if (d < 10 && !m.s.combattimento.ha(e, v.id)) { cmd({ t: 'abilita', n: ++n, id: v.id, dir }); return; } continue; }
      const f = a.forma, portata = f.tipo === 'linea' ? f.lunghezza : 'gittata' in f ? f.gittata : f.raggio; if (d <= portata - 0.2) { cmd({ t: 'abilita', n: ++n, id: v.id, dir, punto: { x: b.x, z: b.z }, bersaglio: b.id }); pensaA = m.ora + 0.15; return; }
    }
    if (d <= l.arma.portata + 0.2) cmd({ t: 'attacca', n: ++n, dir, bersaglio: b.id });
  }
  /** lo combatte fino in fondo, poi raccoglie. Falso se cade o se in un minuto e mezzo (Pietre e capi: sei) non finisce */
  function combatti(b, tetto = b.tipo === 'pietra' || /capo|elite/.test(MOSTRI.get(b.modello)?.tipo ?? '') ? 360 : 90) {
    const t0 = ora(); if (e.sella) sella(false); while (!e.morto && !b.morto && m.entita.get(b.id) === b) { if (ora() - t0 > tetto) return false; if (!gesto(b)) passo(); if (dist(b, e) > 60) return false; }
    if (!e.morto) raccogli(); return !e.morto;
  }
  function raccogli() { for (const b of m.vicine(e.x, e.z, 9, 'bottino')) { const t = ora(); while (!e.morto && m.entita.get(b.id) === b && ora() - t < 5) { if (dist(b, e) < 1.6) { cmd({ t: 'raccogli', id: b.id }); muovi(0, 0); passo(); passo(); if (m.entita.get(b.id) === b) break; } else verso(b); const q = addosso(); if (q) { combatti(q); break; } } } }
  function riposa() { while (!e.morto && e.vita < e.vitaMax * 0.7 && !addosso() && !finita()) { muovi(0, 0); passo(); conto.fermo += PASSO; segna('fermo', PASSO); } }
  /** va dal branco più vicino di questi mostri e li abbatte finché `basta`. extra: attacca anche altri che incontra */
  function caccia(mostri, basta, che, tetto = 1500) {
    cheFa = che; const t0 = ora(), qui = VALLE.branchi.filter((b) => mostri.includes(b.mostro)).sort((a, b) => dist(a, e) - dist(b, e)); if (!qui.length) return false; let i = 0, vuoto = 0;
    while (!e.morto && !basta() && !finita() && ora() - t0 < tetto) {
      const b = qui[i % qui.length], q = vivi().filter((x) => mostri.includes(x.modello) && dist(x, e) < VISTA).sort((x, y) => dist(x, e) - dist(y, e))[0];
      if (e.vita < e.vitaMax * 0.5 && !st.pozioni.vita && !addosso()) { riposa(); continue; }
      if (q) { vuoto = 0; if (!combatti(q) && !e.morto) segna('mostriNonFiniti', 1); if (st.pozioni.vita < 3 && st.aurei > 3000 && !basta()) return true; } else if (dist(b, e) > 6) { if (!vai(b, 5)) return false; } else { muovi(0, 0); passo(); vuoto += PASSO; conto.fermo += PASSO; segna('aspettaMostri', PASSO); const x = addosso(); if (x) combatti(x); else if (vuoto > 12 && qui.length > 1) { i++; vuoto = 0; } }
    } return !e.morto;
  }

  // ---------------------------------------------------------------- crescere
  function punti() {
    let q = 0; while (st.puntiCaratteristica > 0 && q++ < 200) { cmd({ t: 'caratteristica', quale: PUNTI[classe][q % PUNTI[classe].length] }); passo(); }
    while (st.via && st.puntiAbilita > 0 && q++ < 300) { /* tutte accese, poi una alla volta fino al 10: lì diventa di grado C e comincia a leggere i libri */ const a = st.abilita.filter((y) => y.livello < 10).sort((u, v) => (u.livello ? 1 : 0) - (v.livello ? 1 : 0) || v.livello - u.livello)[0]; if (!a) break; const p = st.puntiAbilita; cmd({ t: 'impara', abilita: a.id }); passo(); if (!st.barra.includes(a.id)) { const c = st.barra.indexOf(null); if (c >= 0) cmd({ t: 'barra', casella: c, id: a.id }); } passo(); if (st.puntiAbilita === p) break; }
  }
  const vale = (o) => { const s = statisticheOggetto(o); return s.attArma + s.difesa + (o.incisioni?.length ?? 0) * 0.5 + (voceCatalogo(o.id).serie ?? 0) * 0.1; };
  const adatto = (v) => v.posto && v.livello <= st.livello && v.classi.includes(classe) && (v.posto !== 'arma' || !st.via || v.tipo === ARMA[st.via] || voceCatalogo(st.indossato.arma?.id ?? v.id).tipo !== ARMA[st.via]);
  function vesti() { for (let i = 0; i < st.borsa.length; i++) { const o = st.borsa[i], v = o && voceCatalogo(o.id); if (!v || !adatto(v)) continue; if (v.posto === 'mano2' && st.indossato.arma && voceCatalogo(st.indossato.arma.id).dueMani) continue; const su = st.indossato[v.posto], giusta = v.posto === 'arma' && st.via && v.tipo === ARMA[st.via] && su && voceCatalogo(su.id).tipo !== ARMA[st.via]; if (!su || giusta || vale(su) < vale(o)) { fermo(3); cmd({ t: 'indossa', casella: i }); passo(); passo(); dillo(`indossa ${o.id}+${o.piu} ${o.rarita}`); } } }
  function libri() { for (let i = 0; i < st.borsa.length; i++) { const o = st.borsa[i], v = o && voceCatalogo(o.id), a = v?.abilita && st.abilita.find((x) => x.id === v.abilita && x.livello > 0); if (!a || !/^[CB]$/.test(a.grado ?? '') || (a.leggiA ?? 0) > m.ora) continue; const y = chiede({ t: 'usa', casella: i }); if (y.ok) { conto.libri[y.dati.riuscito ? 0 : 1]++; } else conto.rifiuti['libro: ' + y.motivo] = (conto.rifiuti['libro: ' + y.motivo] ?? 0) + 1; } }
  function famiglio() { const f = st.famigli?.lista?.[0]; if (f && !st.famiglio && !addosso()) { const y = chiede({ t: 'famiglio', azione: 'chiama', uid: f.uid }); if (y.ok) dillo('chiama il famiglio ' + f.specie); } }
  const manca = (id, l = 0) => st.borsa.reduce((q, o) => q + (o?.id === id && o.livello >= l ? o.quanti : 0), 0);
  const puoGrado = (o, tieni = 0) => { const q = o && preventivo(o); return !!q?.si && st.aurei - tieni >= q.aurei && q.materiali.every((x) => manca(x.id, x.livelloMinimo) >= x.quanti); };
  function forgia(posto) { const o = st.indossato[posto]; cmd({ t: 'togli', posto }); passo(); passo(); const c = st.borsa.findIndex((x) => x?.uid === o.uid), y = chiede({ t: 'potenzia', casella: c, aiuti: [] }); const k = st.borsa.findIndex((x) => x?.uid === o.uid); cmd({ t: 'indossa', casella: k }); passo(); passo(); if (st.indossato[posto]?.uid !== o.uid) conto.rifiuti['rimettere ' + posto] = 1; if (y.ok) conto.fabbro[y.dati.riuscito ? 0 : 1]++; else conto.rifiuti['fabbro: ' + y.motivo] = (conto.rifiuti['fabbro: ' + y.motivo] ?? 0) + 1; return y; }
  /** nel Borgo: vende, si veste, compra pozioni e i pezzi della serie nuova, porta tutto al grado del giocatore tipico */
  function borgo() {
    if (e.morto) return; const pieno = st.borsa.slice(0, 180).filter((o) => o && voceCatalogo(o.id).posto && !o.bloccato && o.rarita !== 'raro').length;
    cheFa = 'nel Borgo'; if (pieno > 3 || st.pozioni.vita < 25 || st.via && st.pozioni.mana < 10) {
      if (!da('mercante_generale')) return; fermo(LEGGE.bottega); for (let i = 0; i < 180; i++) { const o = st.borsa[i], v = o && voceCatalogo(o.id); if (v?.posto && !o.bloccato && !(adatto(v) && vale(o) > vale(st.indossato[v.posto] ?? { ...o, piu: 0, rarita: 'comune', livello: 1 }))) chiede({ t: 'vendi', casella: i, quanti: o.quanti }); }
      for (const [tipo, quante, quota] of [['vita', st.livello < 5 ? 20 : st.livello < 15 ? 40 : 70, 0.5], ['mana', st.via ? 25 : 0, 0.2]]) { const v = listino('mercante_generale', st.livello).find((k) => voceCatalogo(k.voce).pozione === tipo), q = v && Math.min(quante - st.pozioni[tipo], Math.floor((st.aurei * quota) / v.prezzo)); if (q > 0) { const y = chiede({ t: 'compra', negozio: 'mercante_generale', voce: v.voce, quanti: q }); if (y.ok) conto.comprate += q; else conto.rifiuti['pozioni: ' + y.motivo] = 1; } }
    }
    const serie = [...new Set(DATI.oggetti.serie.map((s) => s.livello))].filter((l) => l <= st.livello).at(-1);
    for (const [bottega, posti] of [['maestro_armi', ['arma', 'mano2']], ['mercante_stoffe', ['armatura', 'elmo', 'stivali']]]) for (const posto of posti) {
      const su = st.indossato[posto]; if ((CATALOGO.get(su?.id)?.serie ?? 0) >= serie) continue; if (posto === 'mano2' && CATALOGO.get(st.indossato.arma?.id)?.dueMani) continue;
      const v = listino(bottega, st.livello).find((k) => { const w = voceCatalogo(k.voce); return w.posto === posto && w.serie === serie && w.classi.includes(classe) && (posto !== 'arma' || w.tipo === (st.via ? ARMA[st.via] : voceCatalogo(su.id).tipo)) && k.prezzo * 1.6 < st.aurei; }); if (!v || !da(bottega)) continue; fermo(LEGGE.bottega);
      const y = chiede({ t: 'compra', negozio: bottega, voce: v.voce, quanti: 1 }); if (y.ok) dillo(`compra ${v.voce} a ${v.prezzo}`); else conto.rifiuti['compra: ' + y.motivo] = 1;
    } vesti();
    const meta = Math.min(6, Math.round(curvaDi(st.livello).giocatoreTipico.potenziamentoMedio) + 1), storiaGrado = storiaDi(st, VALLE)?.passi.some((p) => p.fai === 'grado');
    if (!storiaGrado) for (const posto of ['arma', 'armatura', 'elmo', 'stivali', 'mano2']) for (let k = 0; k < 6; k++) { const o = st.indossato[posto]; if (!o || o.piu >= meta + (posto === 'arma' ? 1 : 0) || !puoGrado(o, st.livello * 250)) break; if (!da('fabbro')) return; fermo(LEGGE.fabbro / 2); if (!forgia(posto).ok) break; }
  }

  // ---------------------------------------------------------------- missioni
  const inCorso = (id) => st.missioni?.find((x) => x.id === id), oggi = () => Math.floor((m.adesso() + 3600) / GIORNO), M = (id) => (conto.missioni[id] ??= {});
  function parla(v) {   // quello che una persona ha da dire: prendere, ascoltare, consegnare
    cheFa = `${v.che} ${v.q.id}`; if (!da(v.chi)) return false; fermo(LEGGE.battuta * 2); const s = inCorso(v.q.id), y = chiede({ t: 'missione', id: v.q.id, azione: v.che === 'da' ? 'prendi' : v.che === 'a' ? 'consegna' : 'parla', ...(s?.scelte && { scelta: s.scelte[0] }) });
    if (!y.ok) { conto.rifiuti[`${v.che} ${v.q.id}: ${y.motivo}`] = (conto.rifiuti[`${v.che} ${v.q.id}: ${y.motivo}`] ?? 0) + 1; nonVa.set(v.q.id, ora() + 600); return false; }
    if (v.che === 'da') { M(v.q.id).presa = minutoDi(); M(v.q.id).l = st.livello; dillo('prende ' + v.q.id); } if (v.che === 'a') { M(v.q.id).finita = minutoDi(); M(v.q.id).lf = st.livello; M(v.q.id).premio = y.dati; dillo(`consegna ${v.q.id} ${JSON.stringify(y.dati).slice(0, 160)}`); } return true;
  }
  const NON_DA_SOLI = (p) => p.insieme > 1;
  /** fa un passo di una missione. Vero = è andato avanti */
  function fai(q, k) {
    const p = q.passi[k], v = () => inCorso(q.id)?.passi[k], prima = v().fatti, fatto = () => !inCorso(q.id) || v().fatti >= p.quanti, avanti = () => fatto() || v().fatti > prima; cheFa = `${q.id} ${p.fai} ${p.cosa}`;
    switch (p.fai) {
      case 'indossa': { const c = st.borsa.findIndex((o) => { const w = o && voceCatalogo(o.id); return w && adatto(w); }); if (c >= 0) { fermo(5); cmd({ t: 'indossa', casella: c }); passo(); passo(); return avanti(); } const w = listino('mercante_generale', st.livello).find((y) => { const x = voceCatalogo(y.voce); return x.posto && x.livello <= st.livello && x.classi.includes(classe) && y.prezzo <= st.aurei; }); if (w && da('mercante_generale')) { fermo(LEGGE.bottega); chiede({ t: 'compra', negozio: 'mercante_generale', voce: w.voce, quanti: 1 }); return true; } return false; }
      case 'grado': { const o = st.indossato[p.cosa]; if (!puoGrado(o)) return false; if (!da('fabbro')) return false; fermo(LEGGE.fabbro); if (!fabbroInsegna(st, p.cosa, o.piu + 1)) conto.rifiuti['il Fabbro non insegna'] = 1; forgia(p.cosa); return avanti(); }
      case 'via': if (!da('maestro_vie')) return false; fermo(12); cmd({ t: 'via', id: via }); passo(); passo(); punti(); return !!st.via;
      case 'parla': case 'cura': return parla({ chi: p.cosa, che: 'parla', q });
      case 'pietra': { if (NON_DA_SOLI(p)) return false; return pietra(st.livello + 5, avanti); }
      case 'prestito': { if (!da('stalliere')) return false; fermo(LEGGE.finestra); const y = chiede({ t: 'stalliere', fai: 'prestito' }); if (!y.ok) conto.rifiuti['prestito: ' + y.motivo] = 1; return avanti(); }
      case 'sella': if (!vai({ x: 0, z: -75 }, 4)) return false; sella(true); passo(); sella(false); if (!avanti()) conto.rifiuti['sella non va'] = 1; return avanti();
      case 'stadio': { if (st.cavalcatura?.prova) return false; if (!da('stalliere')) return false; const y = chiede({ t: 'stalliere', fai: 'prova' }); if (!y.ok) conto.rifiuti['prova del cavallo: ' + y.motivo] = 1; const a = st.cavalcatura?.prova?.cosa; if (a && !VALLE.branchi.some((b) => b.mostro === a)) { conto.bloccate[q.id] = `la prova chiede ${a}, che qui non c'è`; return false; } if (a) { caccia([a], () => st.cavalcatura.prova.fatti >= st.cavalcatura.prova.quanti, cheFa); if (da('stalliere')) chiede({ t: 'stalliere', fai: 'compra' }); } return avanti(); }
      case 'nome': if (!da('stalliere')) return false; chiede({ t: 'stalliere', fai: 'nome', nome: 'Fulmine' }); return avanti();
      case 'uccidi': if (MOSTRI.get(p.cosa)?.zona === 'cripta') return cripta(); if (mostriDi(p).every((x) => /capo|elite/.test(MOSTRI.get(x).tipo))) { if (st.pozioni.vita < 12) borgo(); cheFa = `${q.id} ${p.fai} ${p.cosa}`; } return caccia(mostriDi(p), avanti, cheFa, 900) && avanti();
      case 'trofeo': return caccia(mostriDi(p), fatto, cheFa, 900) && avanti();
      case 'raccogli': case 'segui': case 'ombra': {
        const pp = puntiDi(VALLE, p), a = p.fai === 'segui' ? pp[prima] : pp.filter((_, i) => !v().presi?.includes(i)).sort((x, y) => dist(x, e) - dist(y, e))[0]; if (!a || !vai(a, 3)) return false; for (let i = 0; i < 12; i++) passo();
        const trova = () => m.vicine(e.x, e.z, 16, 'png').filter((x) => x.modello === p.cosa && (!x.visibileA || x.visibileA.includes(io))).sort((x, y) => dist(x, e) - dist(y, e))[0]; const t0 = ora();
        while (!e.morto && !avanti() && ora() - t0 < 40) { const c = trova(); if (!c) { passo(); const x = addosso(); if (x) combatti(x); continue; } if (dist(c, e) > 2) verso(c); else { cmd({ t: 'interagisci', id: c.id }); passo(); passo(); if (p.fai === 'ombra') { const x = vivi().find((y) => y.nome === 'Ombra del Maestro' || y.visibileA?.includes(io)); if (x) { combatti(x, 180); for (let i = 0; i < 10; i++) passo(); return avanti(); } } } }
        return avanti(); }
      case 'scorta': { const via = puntiDi(VALLE, p); if (!vai(via[0], 4)) return false; const t0 = ora(); while (!e.morto && !avanti() && ora() - t0 < 600) { const c = [...m.entita.values()].find((x) => x.tipo === 'png' && x.modello === p.cosa); const x = vivi().filter((y) => dist(y, e) < 18 && y.ultimoScontro > m.ora - 8 || dist(y, e) < 12).sort((y, z) => dist(y, e) - dist(z, e))[0]; if (x) combatti(x); else if (c && dist(c, e) > 4) verso(c); else { muovi(0, 0); passo(); if (!c && ora() - t0 > 20 && dist(e, via[0]) > 6) return false; } } return avanti(); }
      case 'incidi': { const perg = st.borsa.findIndex((o) => o?.id === 'pergamena_dell_incisione'); if (perg < 0) { conto.bloccate[q.id] = 'senza pergamena'; return false; } let c = st.borsa.findIndex((o) => o && voceCatalogo(o.id).posto && voceCatalogo(o.id).serie && (DATI.oggetti.rarita.find((r) => r.id === o.rarita).incisioniMassime > (o.incisioni?.length ?? 0))), tolto = null; if (c < 0) { tolto = Object.entries(st.indossato).find(([, o]) => o && voceCatalogo(o.id).serie && DATI.oggetti.rarita.find((r) => r.id === o.rarita).incisioniMassime > (o.incisioni?.length ?? 0))?.[0]; if (!tolto) { conto.bloccate[q.id] = 'nessun pezzo da incidere'; return false; } const u = st.indossato[tolto].uid; cmd({ t: 'togli', posto: tolto }); passo(); passo(); c = st.borsa.findIndex((o) => o?.uid === u); } const u = st.borsa[c].uid, y = chiede({ t: 'usa', casella: perg, su: c }); if (!y.ok) conto.rifiuti['incidi: ' + y.motivo] = 1; if (tolto) { cmd({ t: 'indossa', casella: st.borsa.findIndex((o) => o?.uid === u) }); passo(); passo(); } return avanti(); }
      case 'pesca': return pesca(avanti);
      default: conto.bloccate[q.id] = 'passo sconosciuto ' + p.fai; return false;
    }
  }
  function pesca(basta) {
    const a = [...(VALLE.acque ?? [])].sort((x, y) => dist(x, e) - dist(y, e))[0]; if (!a || !vai(a, 4)) return false; let s = null; const q = m.manda; m.manda = (v, chi) => { if (v.t === 'mestiere' && v.chi === io) s = v; q(v, chi); };
    muovi(0, 0); for (let k = 0; k < 20; k++) passo(); /* con la canna si sta fermi */ const x = m.vicine(e.x, e.z, 12, 'png').find((y) => y.modello.startsWith('acqua_')); if (x) { cmd({ t: 'interagisci', id: x.id }); passo(); } for (let k = 0; k < 14 && !basta() && !e.morto; k++) { s = null; cmd({ t: 'mestiere', fai: 'lancia' }); passo(); const t = ora(); while (s?.pesca?.fase === 'attesa' && ora() - t < 60 && !e.morto) passo(); if (!s?.pesca) { conto.rifiuti['pesca: ' + (s?.fine?.motivo ?? 'non parte')] = 1; continue; } cmd({ t: 'mestiere', fai: 'tira', verso: 0 }); const p = s.pesca; while (s?.pesca && ora() - t < 90 && !e.morto) { if (p?.guizzi) cmd({ t: 'mestiere', fai: 'tira', verso: dovePesce(s.pesca.guizzi ?? p.guizzi, m.ora - s.pesca.da) }); passo(); } }
    m.manda = q; cmd({ t: 'mestiere', fai: 'smetti' }); passo(); return basta();
  }
  /** una Pietra che si può battere: quella che si vede, o si gira tra i posti dove cadono */
  function pietra(massimo, basta, giri = 6) {
    const che = cheFa, brave = () => m.elenco.filter((x) => x.tipo === 'pietra' && !x.morto && x.livello <= massimo).sort((a, b) => dist(a, e) - dist(b, e)); for (let k = 0; k < giri && !e.morto && !basta(); k++) { const c = brave()[0]; if (!c) { fermo(20); segna('aspettaMostri', 20); continue; } if (st.pozioni.vita < 8) { borgo(); cheFa = che; } if (!vai(c, 9)) return false; cheFa = che + ` (Pietra ${c.livello})`; if (combatti(c)) { conto.pietre++; raccogli(); dillo(`rompe una Pietra di livello ${c.livello}`); } } return basta();
  }
  /** la Cripta da solo, con quello che ha addosso. Entra dalla porta, combatte, prende il premio, esce: due zone vere una dopo l'altra, come fa il gioco */
  function cripta() {
    if (!manca(SIGILLO_CRIPTA)) { conto.bloccate.sigillo ??= `L${st.livello}: niente Sigillo della Cripta`; return false; } if (st.pozioni.vita < 40) borgo(); if (st.pozioni.vita < 25) return false; cheFa = 'cripta'; const porta = VALLE.luoghi.find((l) => l.id === 'porta_cripta'); if (!vai(porta, 4)) return false; while (m.ora - e.ultimoScontro < 8 && !e.morto) passo();
    const y = chiede({ t: 'cripta', azione: 'apri' }); if (!passaA) { conto.rifiuti['cripta: ' + y.motivo] = 1; return false; } const t0 = ora(), l = st.livello, pz = st.pozioni.vita, morti0 = conto.morti.length; let sala = 0; let quando = chiude(); apre(MAPPA_CRIPTA, quando); dillo('entra nella Cripta');
    let gira = 0, fx = e.x, fz = e.z, fa = 0, g = 1; while (!passaA && ora() - t0 < 2380) {
      if (e.morto) { for (let k = 0; k < 100 && e.morto; k++) passo(); cmd({ t: 'rialzati', dove: 'villaggio' }); passo(); continue; } sala = LUOGO.salaDi(e.z); if (st.vita && salvatoFatto()) break; const b = m.elenco.filter((x) => x.tipo === 'mostro' && !x.morto).sort((p, q) => dist(p, e) - dist(q, e))[0]; if (!b) { passo(); continue; }
      if (dist(b, e) > 15 && e.vita < e.vitaMax * 0.6) { muovi(0, 0); passo(); continue; } if (Math.hypot(e.x - fx, e.z - fz) > 0.5) { fx = e.x; fz = e.z; fa = m.ora; } else if (m.ora - fa > 1 && dist(b, e) > 3) { fa = m.ora; gira = m.ora + 0.7; g = -g; }
      const meta = dist(b, e) > 12 && (LUOGO.salaDi(e.z) < LUOGO.salaDi(b.z) || e.z > 39) ? { x: 0, z: e.z - 8 } : b; if (m.ora < gira) { const r = Math.atan2(meta.x - e.x, meta.z - e.z) + 1.7 * g; muovi(Math.sin(r), Math.cos(r)); passo(); } else if (meta !== b) verso(meta); else if (!gesto(b)) passo();
    }
    const finitaBene = salvatoFatto(); conto.cripta.push({ l, via, minuti: min(ora() - t0), finita: finitaBene, sala: LUOGO.salaDi(e.z), cadute: conto.morti.length - morti0, pozioni: pz - st.pozioni.vita }); dillo(`Cripta ${finitaBene ? 'finita' : 'NON finita'} in ${min(ora() - t0)} minuti`);
    if (finitaBene) { for (let k = 0; k < 60; k++) passo(); const f = LUOGO.FORZIERE; const t = ora(); while (dist(f, e) > 4 && ora() - t < 30) verso(f); fermo(6); const p = chiede({ t: 'cripta', azione: 'premio', scelta: 0 }); if (!p.ok) conto.rifiuti['forziere: ' + p.motivo] = 1; else dillo('forziere ' + JSON.stringify(p.dati).slice(0, 140)); }
    if (!passaA) chiede({ t: 'cripta', azione: 'esci' }); quando = chiude(); apre('valle_lumeria', quando); vesti(); return true;
  }
  const salvatoFatto = () => !!sim.salva(io).extra.oggetti?.cripta?.fatta;

  // ---------------------------------------------------------------- che cosa fare adesso
  function rialzati() { for (let k = 0; k < 140 && e.morto; k++) passo(); if (e.morto) { cmd({ t: 'rialzati', dove: 'villaggio' }); for (let k = 0; k < 40 && e.morto; k++) passo(); } fermo(2); borgo(); }
  function provaCaccia() {
    const c = DATI.cacce.cacce.find((w) => w.livello === (st.cacciaFatta ?? 0) + 1), id = 'caccia_' + c.livello, mia = inCorso(id); if (!mia) { if (c.livello > st.livello) return false; cheFa = 'prende ' + id; fermo(LEGGE.finestra); const y = chiede({ t: 'missione', id, azione: 'prendi' }); if (!y.ok) { conto.rifiuti['caccia: ' + y.motivo] = 1; return false; } M(id).presa = minutoDi(); M(id).l = st.livello; return true; }
    if (mia.pronta) { cheFa = 'consegna ' + id; if (!da('capitano')) return true; fermo(LEGGE.finestra); const y = chiede({ t: 'missione', id, azione: 'consegna', ...(mia.scelte && { scelta: mia.scelte[0] }) }); if (y.ok) { M(id).finita = minutoDi(); M(id).lf = st.livello; dillo('consegna ' + id); } else conto.rifiuti[`consegna ${id}: ${y.motivo}`] = 1; return y.ok; }
    const w = c.bersagli.find((b, i) => (mia.passi[i]?.fatti ?? 0) < b.quanti); return caccia([w.mostro], () => inCorso(id)?.pronta || (inCorso(id)?.passi.find((v) => v.cosa === w.mostro)?.fatti ?? 0) >= w.quanti, id);
  }
  let ultimaPietra = 0, provate = new Map();
  function scegli() {
    punti(); vesti(); libri(); famiglio(); const nelBorgo = Math.hypot(e.x, e.z) < 60; if (nelBorgo && st.aurei > 400 && (ora() - (scegli.borgo ?? -999) > 240)) { scegli.borgo = ora(); borgo(); if (e.morto) return; } if (st.pozioni.vita < 3 && st.aurei > 1500 && st.livello > 2) { borgo(); if (e.morto) return; }
    const buona = (q) => (nonVa.get(q.id) ?? 0) < ora(), v = voci(st, VALLE, oggi()).filter((x) => buona(x.q) && (x.che !== 'da' || x.q.livello <= st.livello)).sort((a, b) => (a.q.numero ? 0 : 1) - (b.q.numero ? 0 : 1));
    // prima la storia, poi quello che si può dire nel Borgo se ci si è già, poi i passi aperti
    if (v.length && (v[0].q.numero || nelBorgo || v.some((x) => x.che === 'a'))) return parla(nelBorgo ? [...v].sort((a, b) => dist(png(a.chi), e) - dist(png(b.chi), e))[0] : v[0]);
    const aperti = []; for (const s of st.missioni ?? []) { const q = missioneScritta(s.id); if (!q || s.pronta || !buona(q)) continue; for (let k = 0; k < q.passi.length; k++) { if (s.passi[k].fatti >= q.passi[k].quanti) continue; if (q.passi[k].fai !== 'caccia' && !(q.passi[k].fai === 'cura' && s.passi[k].giorno === oggi()) && !NON_DA_SOLI(q.passi[k])) aperti.push([q, k]); if (q.fila) break; } }
    aperti.sort((a, b) => (a[0].numero ? 0 : 1) - (b[0].numero ? 0 : 1) || a[0].livello - b[0].livello);
    for (const [q, k] of aperti) { const t0 = ora(), ok = fai(q, k); if (ok || e.morto || ora() - t0 > 5) { M(q.id).minuti = +((M(q.id).minuti ?? 0) + (ora() - t0) / 60).toFixed(1); } if (!ok) { const f = (provate.get(q.id) ?? 0) + 1; provate.set(q.id, f); M(q.id).fallita = f; if (f % 2 === 0 || !e.morto) nonVa.set(q.id, ora() + 600 * f); } if (ok || e.morto || ora() - t0 > 5) return; }
    if (st.livello >= 6 && ora() - ultimaPietra > 2700) { ultimaPietra = ora(); cheFa = 'una Pietra'; const prima = conto.pietre; pietra(st.livello, () => conto.pietre > prima, 1); if (e.morto || conto.pietre > prima) return; }
    if (provaCaccia()) return; const l = st.livello, t0 = ora(), k = dovCacciare(VALLE, st.livello); if (!k) { conto.bloccate['livello ' + l] = 'nessun mostro consigliato'; }
    // niente da fare: solo salire di livello
    caccia([k ?? VALLE.branchi[0].mostro], () => st.livello > l || ora() - t0 > 300, 'sale di livello'); segna('soloCaccia', ora() - t0);
  }
  if (DA) { const q = JSON.parse(readFileSync(`${SALVE}/${via}-${DA}.json`, 'utf8')); salvato = q; ultimoLiv = DA; apre('valle_lumeria', q.quando + 5); } else apre('valle_lumeria', INIZIO); fermo(4); let guasto = '';
  try { while (!finita()) { if (e.morto) rialzati(); else { const t = ora(), a = [e.x, e.z]; scegli(); if (ora() - t < 0.2) { passo(); scegli.vuoto = (scegli.vuoto ?? 0) + 1; if (scegli.vuoto > 400) { guasto = 'fermo: ' + cheFa; break; } } else scegli.vuoto = 0; }
    if (m.ora > ORE * 3600 && !e.morto && m.ora - e.ultimoScontro > 8) { conto.giorni++; da('custode'); const q = chiude(); apre('valle_lumeria', q + GIORNO - ORE * 3600); dillo(`giorno ${conto.giorni + 1}`); } } } catch (x) { guasto = x.stack.split('\n').slice(0, 4).join(' '); }
  const fatteStoria = st.storia ?? 0, aperte = [...(st.missioni ?? []).map((s) => `${s.id} ${s.passi.map((p) => p.fatti + '/' + p.quanti).join(' ')}`)], restano = INCARICHI.filter((q) => q.livello <= st.livello && !st.incarichi?.includes(q.id)).map((q) => q.id + (siPuoFare(q, VALLE) ? '' : ' (nascosta)'));
  return { classe, via, seme, livello: st.livello, ore: +(ora() / 3600).toFixed(2), ...conto, guasto, storia: `${fatteStoria}/${STORIA.length}`, cacce: st.cacciaFatta ?? 0, incarichi: st.incarichi ?? [], restano, aperte, aurei: st.aurei, pozioniFine: st.pozioni.vita, borsa: st.borsa.slice(0, 180).filter(Boolean).length, addosso: Object.fromEntries(Object.entries(st.indossato).filter(([, o]) => o).map(([p, o]) => [p, `${o.id}+${o.piu} ${o.rarita}`])), gradi: st.abilita.map((a) => `${a.id} ${a.livello}${a.grado ?? ''}`), cavallo: st.cavalcatura, famigli: st.famigli?.lista?.map((f) => f.specie) };
}
const tutte = []; for (const v of vie) for (let k = 1; k <= semi; k++) {
  const t = Date.now(), r = partita(v, k * 7919), tempo = Object.entries(r.livelli).filter(([, x]) => x.a).map(([l, x]) => `${l}:${min(x.a - x.da)}`).join(' '); tutte.push(r); if (salva) writeFileSync(salva, JSON.stringify(tutte));
  console.log(`\n## ${v} ${k}: livello ${r.livello} in ${r.ore} ore (${((Date.now() - t) / 1000).toFixed(0)} s)${r.guasto ? ' GUASTO ' + r.guasto : ''}\nminuti ${tempo}\nsolo caccia ${Object.entries(r.livelli).filter(([, x]) => x.soloCaccia).map(([l, x]) => `${l}:${min(x.soloCaccia)}`).join(' ')}\nmorti ${r.morti.length}: ${r.morti.map((x) => `L${x.l} ${x.da} (${x.fa})`).join('; ')}\nuccisi ${r.uccisi} pozioni ${r.pozioni}/${r.comprate} Pietre ${r.pietre} libri ${r.libri} fabbro ${r.fabbro} fermo ${min(r.fermo)}' cammino ${min(r.cammino)}'\nstoria ${r.storia} cacce ${r.cacce} incarichi ${r.incarichi.length}; restano ${r.restano.join(', ')}\naperte ${r.aperte.join(' | ')}\nbloccate ${JSON.stringify(r.bloccate)}\nrifiuti ${JSON.stringify(r.rifiuti)}\nstrade ferme ${JSON.stringify(r.strade.slice(0, 12))}\ncripta ${JSON.stringify(r.cripta)}\nAurei ${r.aurei} pozioni ${r.pozioniFine} borsa ${r.borsa} ${JSON.stringify(r.addosso)}\nfamigli ${r.famigli} cavallo ${JSON.stringify(r.cavallo)}`);
}
