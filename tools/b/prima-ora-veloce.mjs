// Dal livello 1 al 10 in fretta: la simulazione vera senza grafica, giocata da chi segue il riquadro delle missioni (storia, poi la caccia, poi sale di livello con i mostri che può battere).
// Cammina con la strada automatica del gioco e si ferma a leggere come una persona. Dice quanto dura ogni livello, dove si muore, quanto si aspetta tra un obiettivo e l'altro, Aurei, pozioni e borsa.
// Uso: node tools/b/prima-ora-veloce.mjs [semi] [minuti massimi] [salva.json]; CLASSI=guerriero,ninja
import { writeFileSync } from 'node:fs';
import { caricaMappa } from '../../packages/mappe/src/index.ts'; import { PASSO } from '../../packages/protocol/src/index.ts';
import { DATI, fabbroInsegna, listino, MOSTRI, preventivo, STORIA, voceCatalogo } from '../../packages/shared/src/index.ts';
import { creaPercorsi } from '../../packages/sim/src/mondo/percorso.ts'; import { creaSimulazione } from '../../packages/sim/src/simulazione.ts';
const semi = +(process.argv[2] ?? 3), minutiMax = +(process.argv[3] ?? 180), salva = process.argv[4], classi = (process.env.CLASSI ?? 'guerriero,ninja,sciamana,eclissario').split(',');
const mappa = caricaMappa('valle_lumeria'), percorsi = creaPercorsi(mappa), LEGGE = { battuta: 3, finestra: 5, bottega: 12, fabbro: 7 }, CORSA_VISTA = 26, pausa = (n) => Math.round(n / PASSO);
const png = (id) => mappa.png.find((p) => p.id === id), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function partita(classe, seme) {
  const sim = creaSimulazione({ mappa, seme }), io = sim.entra({ t: 'entra', nome: 'Prova' + seme, classe, corpo: 'm', regno: 'solenne' }), e = () => sim.mondo.giocatori.get(io), vede = new Map(); let n = 0, op = 0, s = null, x = 0, z = 0, giu = false, via = null, strada = null;
  const conto = { morti: [], uccisi: 0, pozioni: 0, comprate: 0, livelli: [[1, 0]], obiettivi: [[0, 'inizio']], cammino: 0, fermo: 0, finite: 0, pienaDa: null, aurei: {}, storia: [] }, esiti = new Map(), ora = () => sim.mondo.ora;
  const cmd = (c) => sim.comando(io, c), chiede = (c) => { const k = 'k' + ++op; cmd({ ...c, op: k }); return k; };
  function leggi() {
    for (const v of sim.ritira(io)) switch (v.t) {
      case 'benvenuto': s = v.stato; break; case 'stato': Object.assign(s, v.stato); break; case 'appare': vede.set(v.e.id, { ...v.e }); if (v.e.id === io) { x = v.e.x; z = v.e.z; } break; case 'sparisce': vede.delete(v.id); break; case 'correggi': x = v.x; z = v.z; break;
      case 'foto': for (const r of v.righe) { const q = vede.get(r.id); if (q) { q.x = r.x; q.z = r.z; q.morto = r.azione === 'morto'; q.q = r.vita; } if (r.id === io) { x = r.x; z = r.z; } } break;
      case 'caduto': { const q = vede.get(v.chi); if (q) q.morto = true; if (v.chi === io) { giu = true; const da = vede.get(v.da); conto.morti.push([Math.round(ora()), s.livello, da ? `${da.nome} ${da.livello}` : '?', s.pozioni.vita]); } else if (v.da === io) conto.uccisi++; break; }
      case 'rialzato': if (v.chi === io) { giu = false; x = v.x; z = v.z; strada = null; } break; case 'livello': if (v.chi === io) { conto.livelli.push([v.livello, Math.round(ora())]); conto.aurei[v.livello] = [s.aurei, s.pozioni.vita, s.borsa.slice(0, 180).filter(Boolean).length]; } break; case 'esito': esiti.set(v.op, v); break; default: }
  }
  const passo = () => { sim.passo(); leggi(); }, muovi = (dx, dz) => cmd({ t: 'muovi', n: ++n, dx, dz, x, z }), fermo = (sec) => { muovi(0, 0); for (let k = pausa(sec); k > 0 && !giu; k--) { passo(); if (addosso()) return; } };
  const obiettivo = (che) => conto.obiettivi.push([Math.round(ora()), che]), vivi = () => [...vede.values()].filter((q) => q.tipo === 'mostro' && !q.morto), addosso = () => vivi().some((q) => dist(q, { x, z }) < 3.4 && s.vita < s.vitaMax);
  /** un passo verso il punto, lungo la strada automatica */
  function verso(a) {
    if (!strada || dist(strada.a, a) > 3 || strada.fermo > 30) strada = { a: { x: a.x, z: a.z }, punti: percorsi.percorso({ x, z }, a, { nodi: 60000, raggio: 0.55, pendii: true }).punti, i: 0, fermo: 0, x, z };
    while (strada.i < strada.punti.length - 1 && dist(strada.punti[strada.i], { x, z }) < 0.9) strada.i++; const q = strada.punti[strada.i] ?? a, d = dist(q, { x, z }) || 1; muovi((q.x - x) / d, (q.z - z) / d); passo(); strada.fermo = Math.hypot(x - strada.x, z - strada.z) < 0.05 ? strada.fermo + 1 : 0; strada.x = x; strada.z = z;
  }
  let sorso = -99, pensa = 0;
  /** colpisce uno: va, colpisce, usa le abilità pronte, beve sotto metà vita */
  function combatti(id) {
    const da = ora(); while (!giu && ora() - da < 60) {
      if (s.vita < s.vitaMax * 0.5 && ora() - sorso > 8.2 && s.pozioni.vita > 0) { sorso = ora(); conto.pozioni++; cmd({ t: 'pozione', tipo: 'vita' }); }
      const b = vede.get(id); if (!b || b.morto) break; const d = dist(b, { x, z }), dir = Math.atan2(b.x - x, b.z - z); if (d > 2.4) { verso(b); continue; } muovi(0, 0); strada = null;
      if (ora() >= pensa) { pensa = ora() + 0.25; const a = s.abilita.find((y) => y.livello > 0 && s.barra.includes(y.id) && y.prontaA <= ora() && y.mana <= s.mana); if (a) cmd({ t: 'abilita', n: ++n, id: a.id, dir, bersaglio: b.id }); else cmd({ t: 'attacca', n: ++n, dir, bersaglio: b.id }); } passo();
    }
    const b = [...vede.values()].filter((q) => q.tipo === 'bottino' && dist(q, { x, z }) < 5); for (const q of b) { const t = ora(); while (!giu && vede.has(q.id) && ora() - t < 4) { if (dist(q, { x, z }) < 1.4) { cmd({ t: 'raccogli', id: q.id }); muovi(0, 0); passo(); passo(); } else verso(q); } }
  }
  function difenditi() { const m = vivi().filter((q) => dist(q, { x, z }) < 3.6).sort((a, b) => dist(a, { x, z }) - dist(b, { x, z }))[0]; if (m && s.vita < s.vitaMax) { combatti(m.id); return true; } return false; }
  function vai(a, vicino) { while (!giu && dist(a, { x, z }) > vicino) { verso(a); conto.cammino += PASSO; if (ora() > minutiMax * 60) return false; difenditi(); } return !giu; }
  const da = (id) => vai(png(id), 2.5), manca = (id, l = 0) => s.borsa.reduce((q, o) => q + (o?.id === id && o.livello >= l ? o.quanti : 0), 0);
  function rialzati() { for (let k = pausa(7); k > 0 && giu; k--) passo(); if (giu) { cmd({ t: 'rialzati', dove: 'villaggio' }); for (let k = 0; k < 40 && giu; k++) passo(); } for (let k = pausa(2); k > 0; k--) passo(); }
  function punti() { let q = 0; while (s.puntiCaratteristica > 0 && q++ < 30) { cmd({ t: 'caratteristica', quale: q % 3 ? (classe === 'guerriero' ? 'for' : classe === 'ninja' ? 'des' : 'int') : 'vit' }); passo(); } while (s.via && s.puntiAbilita > 0 && q++ < 60) { const a = s.abilita.filter((y) => y.livello < 10).sort((u, v) => u.livello - v.livello)[0]; if (!a) break; const p = s.puntiAbilita; cmd({ t: 'impara', abilita: a.id }); passo(); if (!s.barra.includes(a.id)) { const c = s.barra.indexOf(null); if (c >= 0) cmd({ t: 'barra', casella: c, id: a.id }); } passo(); if (s.puntiAbilita === p) break; } }
  function vesti() { for (let i = 0; i < s.borsa.length; i++) { const o = s.borsa[i], v = o && voceCatalogo(o.id); if (!v?.posto || v.livello > s.livello || !v.classi.includes(classe)) continue; const su = s.indossato[v.posto]; if (!su || su.piu * 2 + (voceCatalogo(su.id).serie ?? 0) * 3 < o.piu * 2 + (v.serie ?? 0) * 3) { if (v.posto === 'mano2' && s.indossato.arma && voceCatalogo(s.indossato.arma.id).dueMani) continue; fermo(4); cmd({ t: 'indossa', casella: i }); passo(); passo(); } } }
  /** dal mercante: vende quello che non serve, compra pozioni se ne ha poche */
  function bottega() { const serve = s.pozioni.vita < 8, roba = s.borsa.some((o) => o && voceCatalogo(o.id).posto && !o.bloccato); if (!serve && !(roba && s.borsa.slice(0, 180).filter(Boolean).length > 12)) return; if (!da('mercante_generale')) return; fermo(LEGGE.bottega); for (let i = 0; i < s.borsa.length; i++) { const o = s.borsa[i]; if (o && voceCatalogo(o.id).posto) { chiede({ t: 'vendi', casella: i, quanti: o.quanti }); passo(); passo(); } } const v = listino('mercante_generale', s.livello).filter((k) => voceCatalogo(k.voce).pozione === 'vita').sort((a, b) => a.prezzo - b.prezzo)[0]; if (serve && v) { const q = Math.min(20, Math.floor(s.aurei * 0.5 / v.prezzo)); if (q > 0) { chiede({ t: 'compra', negozio: 'mercante_generale', voce: v.voce, quanti: q }); conto.comprate += q; passo(); passo(); } } }
  /** caccia quel mostro finché `basta` */
  function caccia(mostro, basta, tutti = false) { const b = mappa.branchi.filter((q) => q.mostro === mostro).sort((a, c) => dist(a, { x, z }) - dist(c, { x, z }))[0]; if (!b) return false; while (!giu && !basta() && ora() < minutiMax * 60) { if (s.pozioni.vita === 0 && s.vita < s.vitaMax * 0.45 && !vivi().some((q) => dist(q, { x, z }) < 9)) { fermo(3); conto.fermo += 3; continue; } const m = vivi().filter((q) => (q.modello === mostro || tutti && q.livello <= s.livello + 1 && !/elite|capo/.test(MOSTRI.get(q.modello)?.tipo ?? '')) && dist(q, { x, z }) < CORSA_VISTA && dist(q, b) < b.raggio + 14).sort((a, c) => dist(a, { x, z }) - dist(c, { x, z }))[0]; if (m) combatti(m.id); else if (dist(b, { x, z }) > 5) { verso(b); conto.cammino += PASSO; difenditi(); } else { muovi(0, 0); passo(); conto.fermo += PASSO; } } return !giu; }
  const inCorso = (id) => s.missioni?.find((m) => m.id === id);
  function parla(chi, id, azione, battute) { if (!da(chi)) return false; fermo(LEGGE.battuta * battute); const k = chiede({ t: 'missione', id, azione, ...(inCorso(id)?.scelte && { scelta: inCorso(id).scelte[0] }) }); passo(); passo(); passo(); const ok = esiti.get(k)?.ok; if (ok) obiettivo(`${azione} ${id}`); else via = `${azione} ${id}: ${esiti.get(k)?.motivo}`; return ok; }
  /** quello che manca al prossimo grado che la storia vuole: niente = si può andare */
  function grado(p) { const arma = s.indossato[p.cosa], q = arma && preventivo(arma); return !q?.si || s.aurei < q.aurei || q.materiali.some((m) => manca(m.id, m.livelloMinimo) < m.quanti); }
  /** come dovCacciare in finestre/storia.ts: dove manda il riquadro quando manca solo il livello */ const cacciabile = () => mappa.branchi.map((b) => ({ b, d: MOSTRI.get(b.mostro) })).filter(({ d }) => d.livello <= s.livello && d.livello >= s.livello - 1 && (d.tipo === 'normale' || d.tipo === 'veloce')).sort((u, v) => v.b.quanti - u.b.quanti || v.d.livello - u.d.livello)[0]?.b.mostro;
  leggi(); fermo(4);
  while (s.livello < 10 && ora() < minutiMax * 60) {
    if (giu) { rialzati(); continue; } punti(); vesti(); bottega(); if (giu) continue;
    const q = STORIA[s.storia ?? 0], m = q && inCorso(q.id);
    if (q && !m && q.livello <= s.livello) { parla(q.da, q.id, 'prendi', 3); continue; } if (m?.pronta) { parla(q.a, q.id, 'consegna', 2); conto.storia.push([q.id, Math.round(ora() / 60)]); continue; }
    const k = m ? q.passi.findIndex((p, i) => (m.passi[i]?.fatti ?? 0) < p.quanti) : -1, p = q?.passi[k];
    if (p?.fai === 'indossa') { const c = s.borsa.findIndex((o) => { const v = o && voceCatalogo(o.id); return v?.posto && v.livello <= s.livello && v.classi.includes(classe); }); if (c >= 0) { fermo(5); cmd({ t: 'indossa', casella: c }); passo(); passo(); obiettivo('indossa'); continue; } const v = listino('mercante_generale', s.livello).filter((y) => { const w = voceCatalogo(y.voce); return w.posto && w.livello <= s.livello && w.classi.includes(classe) && y.prezzo <= s.aurei; })[0]; if (v) { if (da('mercante_generale')) { fermo(LEGGE.bottega); chiede({ t: 'compra', negozio: 'mercante_generale', voce: v.voce, quanti: 1 }); passo(); passo(); } continue; } }
    if (p?.fai === 'grado' && !grado(p)) { if (!da('fabbro')) continue; fermo(LEGGE.fabbro); const uid = s.indossato[p.cosa].uid; cmd({ t: 'togli', posto: p.cosa }); passo(); passo(); const c = s.borsa.findIndex((o) => o?.uid === uid), y = chiede({ t: 'potenzia', casella: c, aiuti: [] }); passo(); passo(); cmd({ t: 'indossa', casella: c }); passo(); passo(); obiettivo('arma a +' + s.indossato[p.cosa]?.piu); if (!esiti.get(y)?.ok) via = 'fabbro: ' + esiti.get(y)?.motivo; continue; }
    if (p?.fai === 'via') { if (!da('maestro_vie')) continue; fermo(12); const v = DATI.classi.classi.find((c) => c.id === classe).dottrine[(seme / 7919) % 2 ? 0 : 1]; conto.scelta = v.id; cmd({ t: 'via', id: v.id }); passo(); passo(); if (s.via) obiettivo('Via scelta'); else { via = 'via rifiutata'; break; } continue; }
    if (p?.fai === 'parla') { parla(p.cosa, q.id, 'parla', 3); continue; }
    if (p?.fai === 'pietra') { const y = [...vede.values()].find((w) => w.tipo === 'pietra' && !w.morto); if (y) { combatti(y.id); continue; } }
    // la caccia
    const c = DATI.cacce.cacce.find((w) => w.livello === (s.cacciaFatta ?? 0) + 1), id = c && 'caccia_' + c.livello, mia = c && inCorso(id);
    if (c && !mia && c.livello <= s.livello) { fermo(LEGGE.finestra); chiede({ t: 'missione', id, azione: 'prendi' }); passo(); passo(); obiettivo('prende ' + id); continue; } if (mia?.pronta) { if (!da('capitano')) continue; fermo(LEGGE.finestra); const y = chiede({ t: 'missione', id, azione: 'consegna', ...(mia.scelte && { scelta: mia.scelte[0] }) }); passo(); passo(); if (esiti.get(y)?.ok) obiettivo('consegna ' + id); else { via = esiti.get(y)?.motivo; break; } continue; }
    if (mia) { const w = c.bersagli.find((b, i) => (mia.passi[i]?.fatti ?? 0) < b.quanti); caccia(w.mostro, () => inCorso(id)?.pronta || (inCorso(id)?.passi.find((v) => v.cosa === w.mostro)?.fatti ?? 0) >= w.quanti); continue; }
    const liv = s.livello, eraDa = p?.fai === 'grado', t0 = ora(); conto.vuoti ??= {}; caccia(cacciabile(), () => s.livello > liv || (eraDa && !grado(p)) || s.pozioni.vita < 3 && s.aurei > 150 || ora() - t0 > 240, true); conto.vuoti[liv] = (conto.vuoti[liv] ?? 0) + ora() - t0;
  }
  return { classe, seme, livello: s.livello, minuti: +(ora() / 60).toFixed(1), ...conto, via, storiaFatta: s.storia ?? 0, cacce: s.cacciaFatta ?? 0, aureiFine: s.aurei, pozioniFine: s.pozioni.vita, borsaFine: s.borsa.slice(0, 180).filter(Boolean).length, arma: s.indossato.arma?.piu };
}
const tutte = []; for (const c of classi) for (let k = 1; k <= semi; k++) { const t = Date.now(), r = partita(c, k * 7919); tutte.push(r); const liv = r.livelli.map(([l, s], i) => i && `${l}:${((s - r.livelli[i - 1][1]) / 60).toFixed(1)}`).filter(Boolean).join(' '); console.log(`${c} ${k}: livello ${r.livello} in ${r.minuti} min | ${liv} | morti ${r.morti.length} ${r.morti.map((m) => `${(m[0] / 60).toFixed(0)}'L${m[1]} ${m[2]}`).join('; ')} | uccisi ${r.uccisi} pozioni bevute ${r.pozioni} comprate ${r.comprate} restano ${r.pozioniFine} | Aurei ${r.aureiFine} borsa ${r.borsaFine} arma +${r.arma} | cammino ${(r.cammino / 60).toFixed(0)}' fermo ${(r.fermo / 60).toFixed(1)}' | solo per salire ${JSON.stringify(Object.fromEntries(Object.entries(r.vuoti ?? {}).map(([l, v]) => [l, +(v / 60).toFixed(1)])))} | storia ${r.storia.map(([q, m]) => q.slice(7) + '@' + m).join(' ')} cacce ${r.cacce} ${r.via ?? ''} (${((Date.now() - t) / 1000).toFixed(0)} s)`); }
if (salva) writeFileSync(salva, JSON.stringify(tutte));
