// La lotta è continua? Misura fotogramma per fotogramma quello che si VEDE (posizione e rotazione disegnate di eroe, mostri, altri giocatori e camera), non quello che pensa la simulazione.
//   node tools/b/fluidita-lotta.mjs                                   tutte le scene, da soli e con 60 e 120 ms di rete, a 60 e a 30 fotogrammi
//   node tools/b/fluidita-lotta.mjs --scene=rissa --rete=60 --fps=60  una sola
//   node tools/b/fluidita-lotta.mjs --scene=tasto                     dal tasto al colpo, dalla lama alla reazione, colpi in fila
//   altre: --radice=<altra copia del progetto> --sec=20 --qualita=bassa --classe=guerriero --via=via_lama --arma=spada_10 --nemici=lupo,.. --elenco=8 (i peggiori scatti e che cosa è successo) --json=file --limiti (esce con errore se si passa un limite)
// Come funziona: il gioco va a passi fissi, sempre con lo stesso caso. La simulazione però ha il SUO orologio, come il server vero: 20 passi al secondo, qualunque cosa faccia il fotogramma. Comandi ed eventi passano dai byte veri
// (packages/sim/src/codifica) e arrivano in ritardo: metà del ping all'andata, metà al ritorno, più un po' di caso, sempre in ordine come in una connessione vera. Le chiamate che disegnano non fanno niente: qui si misura il moto, non la scheda video.
import { createServer } from 'vite'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { writeFileSync, rmSync } from 'node:fs'; import { join, resolve } from 'node:path'; import { loadavg } from 'node:os';
const { chromium } = createRequire(import.meta.url)('playwright');
const opz = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? (process.argv.includes(`--${n}`) ? '1' : d);
/** Limiti dichiarati (scatto: di quanti centimetri un corpo si trova fuori da dove lo portava il fotogramma prima; giro: lo stesso in gradi). Quelli dell'eroe comprendono le partenze e le frenate volute da docs/04. */
export const LIMITI = {
  eroe: { salti: 0, soste: 0 }, mostro: { salti: 0, soste: 0 }, giocatore: { salti: 0, soste: 0 }, camera: { salti: 0, soste: 0 },
  tasto: { colpo: 34, reazione: 34, buco: 1 }, // millisecondi e fotogrammi, a 60 al secondo
};
/** un salto: più di tanti metri fuori strada E un cambio di velocità di tanti metri al secondo da un fotogramma all'altro; oppure tanti gradi */ const SALTO = { m: 0.06, v: 3, gradi: 14, giro: 900 }, /** chi viene colpito in quell'istante parte davvero di scatto */ URTO = 2.5;
const LANCI = { eroe: SALTO, mostro: SALTO, giocatore: SALTO, camera: { m: 0.05, v: 3, gradi: 1.2, giro: 70 } };

/** il gancio per mandare avanti UN fotogramma di durata qualunque, aggiunto al volo: vale anche per copie vecchie del progetto */
const gancio = { name: 'fluidita-lotta', enforce: 'pre', transform(c, id) { return /apps\/client\/src\/main\.ts$/.test(id) ? c.replace('W.MISURE = ', '(W as any).FOTOGRAMMA = (dt: number) => { passo(dt); motore.disegna(); }; (W as any).AZIONI = azioni; W.MISURE = ') : undefined; } };
function preparaPagina() {
  let s = 12345; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const G = WebGL2RenderingContext.prototype;
  const spegni = () => { for (const k of ['drawElements', 'drawArrays', 'drawRangeElements', 'drawElementsInstanced', 'drawArraysInstanced', 'clear', 'blitFramebuffer']) G[k] = () => {}; }; if (!window.VIDEO) spegni();
}
/** gira nella pagina a gioco pronto */
async function prepara({ ping, balla, solo }) {
  const V = VAELORA, P = V.partita, filo = P.filo, R = P.regista, K = await import('/@fs' + window.RADICE + '/packages/sim/src/codifica/index.ts'), L = (window.L = { t: 0, righe: [], fatti: [], fila: [], su: [], resto: 0, caso: 777 });
  const caso = () => (L.caso = (L.caso * 16807) % 2147483647) / 2147483647, cod = K.creaCodificatore(), dec = K.creaDecodificatore(); let ultimoGiu = 0, ultimoSu = 0;
  const viaggio = () => ping / 2000 + (caso() * balla) / 1000;
  // chi c'è già passa anche dal lettore dei byte: le sue righe partono da lì
  filo.sim.rientra(P.io); filo.sim.passo(); const primi = filo.sim.ritira(P.io); for (const e of dec(cod(primi))) if (e.t !== 'benvenuto') P.riceve(e);
  L.segna = (che, x) => L.fatti.push({ t: L.t, che, ...x });
  filo.avanza = () => {}; const vera = filo.invia; filo.invia = (c) => { if (c.t === 'entra') return vera.call(filo, c); L.su.push({ t: (ultimoSu = Math.max(ultimoSu, L.t + viaggio())), b: K.scriviComando(c) }); };
  L.server = (dt) => { // un pezzo di tempo VERO, prima del fotogramma
    const fine = L.t + dt; for (L.resto += dt; L.resto >= 0.05 - 1e-9; L.resto -= 0.05) {
      const ora = fine - L.resto + 0.05; while (L.su.length && L.su[0].t <= ora) filo.sim.comando(P.io, K.leggiComando(L.su.shift().b)); L.prima?.(filo.sim); filo.sim.passo(); const v = filo.sim.ritira(P.io); if (v.length) L.fila.push({ t: (ultimoGiu = Math.max(ultimoGiu, ora + viaggio() + (solo ? caso() * 0.003 : 0))), b: cod(v) });
    }
    L.t = fine; while (L.fila.length && L.fila[0].t <= fine) for (const e of dec(L.fila.shift().b)) { if (e.t === 'correggi') L.segna('CORREGGE', { m: Math.hypot(e.x - V.moto.x, e.z - V.moto.z) }); else if (e.t === 'colpo') L.segna('colpo', { da: e.da, a: e.a, mossa: e.mossa }); else if (e.t === 'mossa') L.segna('mossa', { chi: e.chi, mossa: e.mossa }); P.riceve(e); }
  };
  const avvolgi = (o, k, f) => { const v = o[k].bind(o); o[k] = (...a) => { f(...a); return v(...a); }; };
  avvolgi(R, 'anticipa', (q, x, z) => L.segna('LAMA', { mossa: q })); avvolgi(R, 'botta', (a, e) => L.segna('REAGISCE', { chi: a.scheda.id, da: e.da })); avvolgi(V.eroe, 'mossa', (id, d) => L.segna('PARTE', { mossa: id, dura: d }));
  const q = V.scena.quaternion.clone(); L.guarda = () => { // quello che si vede dopo il fotogramma
    const c = V.vista.camera, e = V.eroe.radice, riga = { t: L.t, io: [e.position.x, e.position.y, e.position.z, e.rotation.y + (V.eroe.corpo?.rotation?.y ?? 0) /* il corpo assorbe parte del giro */], srv: [filo.sim.mondo.giocatori.get(P.io).x, filo.sim.mondo.giocatori.get(P.io).z], fa: V.eroe.mossaInCorso ?? '', cam: [...c.position.toArray(), ...c.quaternion.toArray()], altri: [] };
    for (const [id, a] of R.attori) { const o = a.corpo?.radice; if (!o || !o.visible || a.via || !/mostro|giocatore/.test(a.scheda.tipo) || a.azione === 'morto') continue; const p = o.position; if (Math.hypot(p.x - e.position.x, p.z - e.position.z) > 20) continue; q.copy(o.quaternion); riga.altri.push([id, a.scheda.tipo, p.x, p.y, p.z, Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x)), a.azione, a.corpo.ora ?? '', a.scheda.modello, (R.t - a.urto.da < 0.085 && a.urto.da > 0 ? 1 : 0) /* colpito adesso: la spinta è un urto vero, il limite è più largo */]); }
    L.righe.push(riga); };
  L.osso = (radice, nome) => { const o = radice.getObjectByName(nome); if (!o) return null; o.updateWorldMatrix(true, false); const m = o.matrixWorld.elements; return [m[12], m[13], m[14]]; };
}
/** le scene: chi gioca. Ogni fotogramma riceve il tempo e decide i tasti */
function scena({ nome, nemici, livello }) {
  const V = VAELORA, P = V.partita, sim = P.filo.sim, m = sim.mondo, mio = m.giocatori.get(P.io), A = V.azione, moto = V.moto, L = window.L; let giu = false; const tieni = (si) => { if (si !== giu) A({ a: 'attacca', premuto: (giu = si) }); };
  const nasce = (che, g, d, o = {}) => m.s.mostri.crea(che, mio.x + Math.sin(g) * d, mio.z + Math.cos(g) * d, { livello, bersaglio: P.io, ...o }), miei = []; for (const e of [...m.entita.values()]) if (e.tipo === 'mostro') m.togli?.(e.id, 'uscito');
  L.prima = () => { mio.vita = mio.vitaMax; mio.g.stato.mana = mio.g.stato.manaMax; for (const e of miei) if (!e.morto) e.vita = e.vitaMax; };
  /** la levetta vista dalla camera, per andare in una direzione del mondo */ const vai = (dx, dz) => { const s = Math.sin(V.vista.giro), c = Math.cos(V.vista.giro); A({ a: 'muovi', y: s * dx + c * dz, x: -c * dx + s * dz }); }, fermo = () => A({ a: 'muovi', x: 0, y: 0 });
  const vicino = () => { let b = null, d0 = 1e9; for (const a of P.regista.attori.values()) { if (!P.regista.nemico(a) || a.azione === 'morto') continue; const d = Math.hypot(a.x - moto.x, a.z - moto.z); if (d < d0) { d0 = d; b = a; } } return b && { a: b, d: d0 }; };
  if (nome === 'rissa') { // tre bestie che inseguono e mordono; chi gioca le rincorre, tiene premuto, usa le abilità, ogni tanto si allontana di corsa
    nemici.forEach((n, i) => miei.push(nasce(n, V.vista.giro + (i - 1) * 0.7, 9))); let ab = 3, i = 0; return (t) => { const v = vicino(), ciclo = t % 9; if (ciclo > 7) { tieni(false); vai(Math.sin(t), Math.cos(t * 0.7)); return; } if (!v) return fermo(); if (v.d > 2.2) { tieni(false); vai((v.a.x - moto.x) / v.d, (v.a.z - moto.z) / v.d); } else { fermo(); tieni(true); if (t > ab) { const b = P.stato.barra.findIndex((id, k) => k >= i % 6 && id && P.pronta(id)); if (b >= 0) A({ a: 'abilita', casella: b }); i++; ab = t + 1.8; } } };
  }
  if (nome === 'cammina') { nemici.forEach((n, i) => miei.push(nasce(n, V.vista.giro + (i - 1) * 0.7, 7))); return (t) => { const g = Math.floor(t / 1.3) * 1.9; vai(Math.sin(g), Math.cos(g)); tieni(t % 6.5 < 5); }; } // si attacca camminando e cambiando strada
  if (nome === 'gente') { const s = P.regista; return (t) => { const v = vicino(); fermo(); tieni(!!v && v.d < 2.4); }; } // tre compagni veri che corrono, girano e colpiscono attorno
}
/** gioca: tempo fisso o con fotogrammi irregolari come quelli veri */
async function gioca({ sec, fps, balletto, nome, nemici, livello }) {
  const L = window.L, fa = scena({ nome, nemici, livello }); let s = 99; const caso = () => (s = (s * 16807) % 2147483647) / 2147483647, respiro = new MessageChannel(); let t = 0;
  for (let i = 0; t < sec; i++) { const dt = (1 / fps) * (1 + (balletto ? (caso() - 0.5) * 0.3 : 0)); t += dt; fa(t); L.server(dt); FOTOGRAMMA(dt); L.guarda(); if (i % 20 === 0) await new Promise((r) => { respiro.port1.onmessage = r; respiro.port2.postMessage(0); }); }
  return { righe: L.righe, fatti: L.fatti, io: VAELORA.partita.io };
}
function scenaTasto() { window.SCENA = scena; }
/** dal tasto al corpo, dalla lama al nemico: un nemico fermo davanti, un tasto alla volta, in momenti diversi del passo della simulazione */
async function tasti({ fps, livello, prove, abilita }) {
  const L = window.L, V = VAELORA, P = V.partita, sim = P.filo.sim, m = sim.mondo, mio = m.giocatori.get(P.io), dt = 1 / fps, out = []; const respiro = new MessageChannel(), va = async (sec) => { for (let t = 0; t < sec - 1e-9; t += dt) { L.server(dt); FOTOGRAMMA(dt); L.dopo?.(); } await new Promise((r) => { respiro.port1.onmessage = r; respiro.port2.postMessage(0); }); };
  for (const e of [...m.entita.values()]) if (e.tipo === 'mostro') m.togli?.(e.id, 'uscito'); const g = V.vista.giro, b = m.s.mostri.crea('lupo_grigio', mio.x + Math.sin(g) * 1.75, mio.z + Math.cos(g) * 1.75, { livello }), qui = { x: b.x, z: b.z };
  L.prima = () => { mio.vita = mio.vitaMax; mio.g.stato.mana = mio.g.stato.manaMax; b.vita = b.vitaMax; b.x = qui.x; b.z = qui.z; b.dir = g + Math.PI; b.azione = 'fermo'; b.effetti.length = 0; b.m.ia.stato = 'riposo'; b.m.ia.finoA = m.ora + 99; for (const q of mio.g.stato.abilita) if (abilita.includes(q.id)) q.prontaA = 0; m.sporca?.(mio, 'abilita'); }; await va(2.5);
  for (let i = 0; i < 400 && !P.regista.attori.get(b.id)?.corpo; i++) { await va(0.1); await new Promise((r) => setTimeout(r, 100)); } // il corpo si scarica in tempo vero
  const lei = P.regista.attori.get(b.id), mano = () => { const r = V.eroe.radice, a = L.osso(r, 'hand_r'), c = L.osso(r, 'pelvis') ?? r.position.toArray(); return [a[0] - c[0], a[1] - c[1], a[2] - c[2]]; }, testa = () => { const r = lei.corpo.radice, a = L.osso(r, 'torace') ?? L.osso(r, 'testa') ?? [0, 0, 0]; return a; }, lont = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const prova = async (chi) => { await va(1.6 + out.length * 0.0137); const da = L.fatti.length, t0 = L.t, m0 = mano(); let visto = null, prima = null, tocca = null, reagisce = null; // da fermo la mano respira: quanto si muove in un fotogramma
    let mm = m0, corpo = testa(); L.dopo = () => { const n = mano(), q = testa(); if (visto === null && lont(n, mm) > 0.012) visto = L.t; if (tocca === null) { const f = L.fatti.slice(da).find((x) => x.che === 'LAMA' || (x.che === 'colpo' && x.da === P.io)); if (f) { tocca = f.t; prima = corpo; } } if (tocca !== null && reagisce === null && lont(q, prima) > 0.025) reagisce = L.t; corpo = q; mm = n; };
    const ab = P.stato.barra.indexOf(chi); if (chi === 'attacco') { V.azione({ a: 'attacca', premuto: true }); V.azione({ a: 'attacca', premuto: false }); } else V.azione({ a: 'abilita', casella: ab }); await va(1.4); L.dopo = null;
    const f = L.fatti.slice(da), parte = f.find((x) => x.che === 'PARTE')?.t, colpo = f.find((x) => x.che === 'colpo' && x.da === P.io)?.t; out.push({ chi, parte: parte === undefined ? null : (parte - t0) * 1000, visto: visto === null ? null : (visto - t0) * 1000, reazione: tocca === null || reagisce === null ? null : (reagisce - tocca) * 1000, danno: tocca === null || colpo === undefined ? null : (colpo - tocca) * 1000 }); };
  for (let i = 0; i < prove; i++) await prova('attacco'); for (const id of abilita) if (P.stato.barra.includes(id)) for (let i = 0; i < 3; i++) await prova(id);
  // --- colpi in fila: quanti fotogrammi passano tra la fine di uno e l'inizio del seguente
  const fila = async (che, fa, sec) => { await va(2); const da = L.fatti.length; let t = 0; for (; t < sec; t += dt) { fa(t); L.server(dt); FOTOGRAMMA(dt); } const p = L.fatti.slice(da).filter((x) => x.che === 'PARTE' && !/^arresto|^ferma|^colpito/.test(x.mossa)), buchi = []; for (let i = 1; i < p.length; i++) buchi.push({ da: p[i - 1].mossa, a: p[i].mossa, ms: (p[i].t - p[i - 1].t - p[i - 1].dura) * 1000 }); const dati = L.fatti.slice(da).filter((x) => x.che === 'colpo' && x.da === P.io), lame = L.fatti.slice(da).filter((x) => x.che === 'LAMA'); V.azione({ a: 'attacca', premuto: false }); return { che, colpi: p.length, buchi, danni: dati.length, lame: lame.length }; };
  let premuto = false; const file = [await fila('tenendo premuto', (t) => { if (!premuto) { V.azione({ a: 'attacca', premuto: true }); premuto = true; } }, 8)];
  for (const quando of [0.3, 0.6, 0.9]) { let fatti = 0; file.push(await fila(`premuto al ${quando * 100}% del colpo`, () => { const u = L.fatti.findLast((x) => x.che === 'PARTE' && !/^arresto|^ferma/.test(x.mossa)), k = u ? (L.t - u.t) / u.dura : 9; if (k > 1.3 || (k >= quando && L.fattoPer !== u)) { L.fattoPer = u; V.azione({ a: 'attacca', premuto: true }); V.azione({ a: 'attacca', premuto: false }); fatti++; } }, 6)); }
  const ab = abilita.filter((id) => P.stato.barra.includes(id)); let i = 0; file.push(await fila('colpo, abilità, colpo', () => { const u = L.fatti.findLast((x) => x.che === 'PARTE' && !/^arresto|^ferma/.test(x.mossa)), k = u ? (L.t - u.t) / u.dura : 9; if (k > 1.4 || (k >= 0.7 && L.fattoPer !== u)) { L.fattoPer = u; if (i++ % 2 && ab.length) V.azione({ a: 'abilita', casella: P.stato.barra.indexOf(ab[(i >> 1) % ab.length]) }); else { V.azione({ a: 'attacca', premuto: true }); V.azione({ a: 'attacca', premuto: false }); } } }, 10));
  return { prove: out, file };
}
const gira = (a) => Math.atan2(Math.sin(a), Math.cos(a)), q = (v, p) => { const o = [...v].sort((a, b) => a - b); return o.length ? o[Math.min(o.length - 1, Math.floor(o.length * p))] : 0; }, c = (v, n = 1) => Number(v.toFixed(n));
/** da una fila di posizioni: scatti, salti, soste. Un punto è {t, x, y, z, dir, che} */
export function analizza(punti, lim = SALTO) {
  const scatti = [], giri = [], salti = [], soste = [], v = []; for (let i = 1; i < punti.length; i++) { const a = punti[i - 1], b = punti[i], dt = b.t - a.t; v.push(dt > 0.2 ? null : { vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt, vz: (b.z - a.z) / dt, w: (b.giroVero ?? gira(b.dir - a.dir)) / dt, dt, i }); }
  for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i]; if (!a || !b) continue; const dv = Math.hypot(b.vx - a.vx, b.vz - a.vz), m = dv * b.dt, dw = Math.abs(b.w - a.w), gr = (dw * b.dt * 180) / Math.PI; scatti.push(m * 100); giri.push(gr); const u = punti[b.i].urto || punti[a.i].urto ? URTO : 1; if ((m > lim.m * u && dv > lim.v * u) || (gr > lim.gradi * (u > 1 ? 1.5 : 1) && (dw * 180) / Math.PI > lim.giro)) salti.push({ t: punti[b.i].t, cm: c(m * 100), gradi: c(gr), che: punti[b.i].che }); }
  const vel = v.map((x) => (x ? Math.hypot(x.vx, x.vz) : 0)); for (let i = 4; i < vel.length - 6; i++) { const prima = (vel[i - 1] + vel[i - 2] + vel[i - 3]) / 3; if (prima < 1.5 || vel[i] > prima * 0.35) continue; let j = i; while (j < i + 6 && vel[j] < prima * 0.35) j++; if (j < i + 6 && vel[j] > prima * 0.5 && (vel[j + 1] ?? 0) > prima * 0.5) { soste.push({ t: punti[i + 1].t, fotogrammi: j - i, che: punti[i + 1].che }); i = j; } }
  return { scatti, giri, salti, soste };
}
const unisci = (l) => ({ scatti: l.flatMap((x) => x.scatti), giri: l.flatMap((x) => x.giri), salti: l.flatMap((x) => x.salti), soste: l.flatMap((x) => x.soste) });
const riassunto = (a, sec) => ({ scattoCm: [c(q(a.scatti, 0.5), 2), c(q(a.scatti, 0.99)), c(Math.max(0, ...a.scatti))], giroGradi: [c(q(a.giri, 0.5), 2), c(q(a.giri, 0.99)), c(Math.max(0, ...a.giri))], saltiAlMinuto: c((a.salti.length * 60) / sec), sosteAlMinuto: c((a.soste.length * 60) / sec) });
export function leggi({ righe, fatti }, sec) {
  const per = new Map(), eroe = [], cam = []; let primaQ = null; righe = righe.filter((r) => r.t > righe[0].t + 1);
  for (const r of righe) { eroe.push({ t: r.t, x: r.io[0], y: r.io[1], z: r.io[2], dir: r.io[3], che: 'eroe ' + r.fa + ' server ' + Math.hypot(r.srv[0] - r.io[0], r.srv[1] - r.io[2]).toFixed(2) }); const k = r.cam.slice(3), d = primaQ ? 2 * Math.acos(Math.min(1, Math.abs(k[0] * primaQ[0] + k[1] * primaQ[1] + k[2] * primaQ[2] + k[3] * primaQ[3]))) : 0; primaQ = k; cam.push({ t: r.t, x: r.cam[0], y: r.cam[1], z: r.cam[2], dir: 0, giroVero: d, che: 'camera' });
    for (const [id, tipo, x, y, z, dir, azione, ora, modello, spinto] of r.altri) { let p = per.get(id); if (!p) per.set(id, (p = { tipo, punti: [] })); p.punti.push({ t: r.t, x, y, z, dir, che: `${modello} ${id} ${azione} ${ora}${spinto ? ' spinto' : ''}`, urto: spinto }); } }
  const di = (tipo) => unisci([...per.values()].filter((p) => p.tipo === tipo).map((p) => analizza(p.punti))), tutto = { eroe: analizza(eroe), mostro: di('mostro'), giocatore: di('giocatore'), camera: analizza(cam, LANCI.camera) };
  return { tutto, correzioni: fatti.filter((f) => f.che === 'CORREGGE' && f.t > righe[0].t).length, ...Object.fromEntries(Object.entries(tutto).filter(([, a]) => a.scatti.length).map(([k, a]) => [k, riassunto(a, sec)])) };
}
async function main() {
  const radice = resolve(opz('radice', fileURLToPath(new URL('../..', import.meta.url)))), cache = `/tmp/vite-lotta-${process.pid}`, server = await createServer({ root: join(radice, 'apps/client'), plugins: [gancio], server: { port: 6200 + (process.pid % 700), hmr: false, watch: null, fs: { strict: false } }, logLevel: 'error', cacheDir: cache }); await server.listen(); const base = `http://localhost:${server.config.server.port}`;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), risultati = []; let guasti = 0;
  const livello = +opz('livello', 20), sec = +opz('sec', 20), classe = opz('classe', 'guerriero'), via = opz('via', 'via_lama'), arma = opz('arma', ''), nemici = opz('nemici', 'lupo_grigio,scrofa,lupo_nero').split(','), qualita = opz('qualita', 'bassa');
  try {
    for (const nome of opz('scene', 'tasto,rissa,cammina,gente').split(',')) for (const rete of opz('rete', '0,60,120').split(',').map(Number)) for (const fps of opz('fps', nome === 'tasto' ? '60' : '60,30').split(',').map(Number)) {
      const tel = fps <= 30, cx = await b.newContext({ viewport: { width: 160, height: 90 } }), p = await cx.newPage(); p.on('pageerror', (e) => console.log('ERRORE', e.message, (e.stack ?? '').split('\n')[1])); p.on('console', (m) => m.type() === 'error' && console.log('errore', m.text().slice(0, 300)));
      await p.addInitScript(preparaPagina); await p.goto(`${base}/?manuale=1&interfaccia=0&copione=${nome === 'gente' ? 'caccia' : 'zero'}${nome === 'gente' ? '&gruppo=4' : ''}&luogo=${opz('luogo', '52,-120')}&livello=${livello}&seme=9&classe=${classe}&via=${via}${arma ? '&arma=' + arma : ''}&qualita=${qualita}`); await p.waitForFunction('window.PRONTO', null, { timeout: 300000, polling: 300 });
      await p.evaluate(`window.RADICE = ${JSON.stringify(radice)}`); await p.evaluate(prepara, { ping: rete, balla: rete ? Math.round(rete / 3) : 0, solo: !rete }); await p.evaluate(`window.scena = ${scena.toString()}`);
      const chi = { scena: nome, rete: rete ? `ping ${rete} ms + ${Math.round(rete / 3)}` : 'da soli', fps, carico: c(loadavg()[0]) };
      if (nome === 'tasto') { const r = await p.evaluate(tasti, { fps, livello, prove: 8, abilita: opz('abilita', 'colpo_spaccaguardia,urlo_guerra,fendente_sole,affondo_ruggente,ruota_tempesta,pestone_sismico').split(',') }); const med = (k, f = () => true) => { const v = r.prove.filter(f).map((x) => x[k]).filter((x) => x !== null); return v.length ? [c(q(v, 0.5), 0), c(Math.max(...v), 0)] : null; }, basi = (x) => x.chi === 'attacco', abi = (x) => x.chi !== 'attacco';
        const s = { ...chi, 'tasto→mossa ms [mediana, peggio]': { base: med('parte', basi), abilita: med('parte', abi) }, 'tasto→si vede': { base: med('visto', basi), abilita: med('visto', abi) }, 'lama→il nemico si muove': { base: med('reazione', basi), abilita: med('reazione', abi) }, 'lama→numero del danno': { base: med('danno', basi), abilita: med('danno', abi) }, file: r.file.map((f) => ({ che: f.che, colpi: f.colpi, lame: f.lame, danni: f.danni, buco: f.buchi.length ? [c(q(f.buchi.map((x) => x.ms), 0.5)), c(Math.max(...f.buchi.map((x) => x.ms)))] : null })) }; risultati.push({ ...s, prove: r.prove, buchi: r.file }); console.log(JSON.stringify(s, null, 1)); if (s['tasto→mossa ms [mediana, peggio]'].base?.[1] > LIMITI.tasto.colpo) guasti++; }
      else { const dati = await p.evaluate(gioca, { sec, fps, balletto: true, nome, nemici, livello }), r = leggi(dati, sec), { tutto, ...s } = r; risultati.push({ ...chi, ...s }); console.log(JSON.stringify({ ...chi, ...s })); for (const k of ['eroe', 'mostro', 'giocatore', 'camera']) if (tutto[k].salti.length > LIMITI[k].salti || tutto[k].soste.length > LIMITI[k].soste) guasti++;
        const n = +opz('elenco', 0); if (n) for (const [k, a] of Object.entries(tutto)) { for (const x of [...a.salti].sort((p, z) => z.cm + z.gradi - p.cm - p.gradi).slice(0, n)) console.log('   salto', k, x.t.toFixed(3), x.cm + ' cm', x.gradi + '°', x.che, '|', dati.fatti.filter((f) => f.t <= x.t + 0.001 && f.t > x.t - 0.12).map((f) => `${f.che} ${f.mossa ?? ''} ${f.m?.toFixed(2) ?? ''} -${((x.t - f.t) * 1000).toFixed(0)}ms`).join(', ')); for (const x of a.soste.slice(0, n)) console.log('   sosta', k, x.t.toFixed(3), x.fotogrammi + ' fotogrammi', x.che, '|', dati.fatti.filter((f) => f.t <= x.t + 0.001 && f.t > x.t - 0.12).map((f) => f.che + ' ' + (f.mossa ?? '')).join(', ')); } if (opz('grezzi', '')) writeFileSync(opz('grezzi', '').replace('.json', `-${nome}-${rete}-${fps}.json`), JSON.stringify(dati)); }
      await cx.close();
    }
  } finally { await b.close(); await server.close(); rmSync(cache, { recursive: true, force: true }); }
  if (opz('json', '')) writeFileSync(opz('json', ''), JSON.stringify(risultati, null, 1)); if (opz('limiti', '') && guasti) { console.log('fuori dai limiti:', guasti); process.exitCode = 1; }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
