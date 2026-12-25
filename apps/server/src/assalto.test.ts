// Assalto al server: rientri a raffica, due dispositivi con lo stesso conto, scambi e compere insieme, messaggi rovinati o enormi, zone che cadono.
// Si guarda sempre la stessa cosa: un personaggio in un posto solo, ogni oggetto in un posto solo, gli Aurei che tornano, gli altri che giocano come se niente fosse.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Comando, Evento, Oggetto } from '@vaelora/protocol';
import { CHIUSURA, scriviComando } from '@vaelora/sim/src/codifica/index.ts';
import { accese, canali, cosa, dentro, linea, regno, respira, scritto, tra } from './banco-prova.ts';

const P = ['porto_franco/1', 'porto_franco/2', 'porto_franco/3'] as const; type Linea = ReturnType<typeof linea>;
beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); }); afterEach(() => { vi.restoreAllMocks(); });
/** in quali zone accese c'è questo personaggio */ const dove = (nome: string) => accese.flatMap((s) => [...s.mondo.giocatori.values()].filter((g) => g.nome === nome).map((e) => ({ e, s, zona: canali.get(s)! })));
const dado = (seme: number) => { let s = seme * 7919; return (k: number) => { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 1013904223) | 0; return ((s ^ (s >>> 13)) >>> 0) % k; }; };
let n = 0; const esito = (l: Linea, op: string) => l.eventi.find((e): e is Extract<Evento, { t: 'esito' }> => e.t === 'esito' && e.op === op), di = async (l: Linea, c: object, ms = 200) => { const op = `a${++n}`; l.invia({ op, ...c } as unknown as Comando); await respira(ms); return esito(l, op); };
function dota(nome: string, aurei: number, cose: Oggetto[], x: number) { const { e, s } = dove(nome)[0]!, st = e.g!.stato; while (st.livello < 15) s.mondo.s.giocatore.esperienza(e, st.espPerSalire); st.borsa.fill(null); cose.forEach((o, i) => { st.borsa[i * 15] = o; }); st.aurei = aurei; e.x = x; e.z = 30; return e; }
const altroDispositivo = async (r: ReturnType<typeof regno>, g: string) => g.slice(0, 22) + (await r.conto(g).apri({ id: 'dispositivo-' + ++n, nome: 'altro' }, null)).segreto;

test('rientri a raffica: trenta collegamenti insieme, un personaggio solo, uno solo che gioca, niente perso', async () => {
  const r = regno({ mappe: true }), z = r.zona(P[0]), g = await r.ospite(), a = await dentro(z, 'Aria', g), b = await dentro(z, 'Boro', await r.ospite()), o = cosa(); dota('Aria', 777, [o], 0); await respira(61_000);
  for (let giro = 0; giro < 4; giro++) { const l = Array.from({ length: 30 }, () => linea(z)); for (const [i, x] of l.entries()) { void x.entra('Aria', g); if (giro % 2 && i % 3 === 0) x.cade(i % 2 ? CHIUSURA.esco : 1006); } await respira(1500); expect(dove('Aria')).toHaveLength(1); expect(l.filter((x) => !x.chiuso).length - (giro % 2 ? 10 : 0)).toBeLessThanOrEqual(1); expect(z.rapporto().giocatori).toBe(2); }
  expect(a.chiuso?.motivo).toBe('altrove'); expect(b.chiuso).toBeNull(); await respira(61_000); const s = scritto(r); expect(s.dove.get(o.uid)).toEqual(['Aria']); expect(s.soldi).toBe(777); expect(await r.conto(g).controlla()).toEqual([]);
  // e in tre canali insieme: alla fine sta in uno
  for (const p of P.slice(1)) r.zona(p); for (let i = 0; i < 24; i++) void linea(r.zone.get(P[i % 3]!)!).entra('Aria', g); await respira(20_000); expect(dove('Aria')).toHaveLength(1); await respira(61_000); expect(scritto(r).dove.get(o.uid)).toEqual(['Aria']); expect(await r.conto(g).controlla()).toEqual([]);
});

test('due dispositivi con lo stesso conto: chi arriva dopo prende il posto, e due personaggi dello stesso conto non giocano mai insieme', async () => {
  const r = regno({ mappe: true }), z = r.zona(P[0]), z2 = r.zona(P[1]), g = await r.ospite(), g2 = await altroDispositivo(r, g), uno = await dentro(z, 'Aria', g), o = cosa(); dota('Aria', 500, [o], 0); await respira(2000);
  const due = await dentro(z, 'Aria', g2); expect(uno.chiuso?.motivo).toBe('altrove'); expect(dove('Aria')[0]!.e.g!.stato.aurei).toBe(500); uno.invia({ t: 'butta', casella: 0, quanti: 1 }); await respira(300); expect(dove('Aria')[0]!.e.g!.stato.borsa[0]?.uid).toBe(o.uid);   // dal dispositivo vecchio non arriva più niente
  // i due dispositivi si rubano il posto a vicenda, anche con due personaggi e due canali
  for (let i = 0; i < 12; i++) { const l = linea(i % 3 ? z : z2); void l.entra(i % 2 ? 'Aria' : 'Bice', i % 4 < 2 ? g : g2); await respira([0, 150, 3500][i % 3]!); expect(dove('Aria').length + dove('Bice').length, `giro ${i}`).toBeLessThanOrEqual(1); }
  await respira(20_000); expect(dove('Aria').length + dove('Bice').length).toBeLessThanOrEqual(1); expect(due.chiuso).toBeTruthy(); await respira(61_000); expect(scritto(r).dove.get(o.uid)).toEqual(['Aria']); expect(await r.conto(g).controlla()).toEqual([]);
});

test('gli stessi Aurei e la stessa roba in più posti insieme: scambio, banco, terra e compera da lontano nello stesso istante', async () => {
  for (const ordine of [0, 1, 2]) {
    accese.length = 0;
    const r = regno({ mappe: true }), z = r.zona(P[0]), ga = await r.ospite(), a = await dentro(z, 'Aria', ga), b = await dentro(z, 'Boro', await r.ospite()), c = await dentro(r.zona(P[1]), 'Ciro', await r.ospite()), spada = cosa(), elmo = cosa(); dota('Aria', 1020, [spada], 0); dota('Boro', 0, [], 2); dota('Ciro', 0, [elmo], 0); await respira(2500);
    expect(await di(c, { t: 'bancarella', azione: 'apri', scritta: 'Ciro', banco: 0, colore: 0, merce: [{ casella: 0, quanti: 1, prezzo: 1000 }] }), String(ordine)).toMatchObject({ ok: true });
    const A = dove('Aria')[0]!.e, B = dove('Boro')[0]!.e; a.invia({ t: 'scambio', azione: 'chiedi', chi: B.id }); await respira(200); b.invia({ t: 'scambio', azione: 'accetta', chi: A.id }); await respira(200); a.invia({ t: 'scambio', azione: 'aurei', aurei: 1020 }); a.invia({ t: 'scambio', azione: 'metti', casella: 0, quanti: 1 }); await respira(4000);
    const v = () => (a.eventi.filter((e): e is Extract<Evento, { t: 'scambio' }> => e.t === 'scambio').at(-1)?.scambio?.versione ?? 0), conferma = () => { for (const x of [a, b]) x.invia({ t: 'scambio', azione: 'pronto', versione: v() }); }; conferma(); await respira(200); a.invia({ t: 'scambio', azione: 'conferma', versione: v() }); await respira(200);
    const mosse = [() => b.invia({ t: 'scambio', azione: 'conferma', versione: v() }), () => a.invia({ t: 'mercato', op: 'm', azione: 'compra', di: 'Ciro', uid: elmo.uid, prezzo: 1000 }), () => a.invia({ t: 'bancarella', op: 'b', azione: 'apri', scritta: 'Aria', banco: 0, colore: 0, merce: [{ casella: 0, quanti: 1, prezzo: 5 }] }), () => a.invia({ t: 'butta', casella: 0, quanti: 1 })];
    for (let i = 0; i < 4; i++) mosse[(i + ordine) % 4]!(); await respira(6000); await respira(61_000); const s = scritto(r), fuori = s.dove.get(spada.uid) ?? [], aTerra = [...accese[0]!.mondo.entita.values()].some((e) => e.tipo === 'bottino');
    expect(fuori.length + (aTerra ? 1 : 0), `ordine ${ordine} ${fuori.join()}`).toBe(1); expect(s.dove.get(elmo.uid)).toHaveLength(1); expect(s.soldi).toBe(1020 - s.usciti); expect(A.g!.stato.aurei).toBeGreaterThanOrEqual(0); expect(await r.conto(ga).controlla()).toEqual([]);
  }
});

test('messaggi rovinati, a pezzi, enormi o a valanga: chi li manda finisce fuori, gli altri giocano e il mondo va avanti', async () => {
  const r = regno({ mappe: true }), z = r.zona(P[0]), g = await r.ospite(), b = await dentro(z, 'Boro', await r.ospite()), caso = dado(5), ora = () => z.rapporto().ora; dota('Boro', 100, [cosa()], 0); await respira(500);
  const buoni: Comando[] = [{ t: 'muovi', n: 1, dx: 1, dz: 0, x: 0, z: 0 }, { t: 'attacca', n: 2, dir: 1 }, { t: 'abilita', n: 3, dir: 1, id: 'carica_leone' }, { t: 'eco', ms: 5 }, { t: 'mercato', op: 'a', azione: 'cerca', id: ['spada_5'], incisioni: [{ tipo: 'critico %', valore: 1 }] }, { t: 'bancarella', op: 'b', azione: 'apri', scritta: 'x', merce: [{ casella: 0, quanti: 1, prezzo: 1 }] }, { t: 'scambio', azione: 'aurei', aurei: 5 }, { t: 'chat', canale: 'vicini', testo: 'ciao' }, { t: 'chat', canale: 'privato', a: 'Boro', testo: '[x]', mostra: { cosa: 'oggetto', uid: 'x' } }, { t: 'cerca', azione: 'annuncia', testo: 'x', attivita: 'caccia', da: 1, a: 9 }, { t: 'cerca', azione: 'chiedi', chi: 1 }], byte = buoni.map((c) => scriviComando(c));
  const busta = (o: unknown) => { const t = new TextEncoder().encode(typeof o === 'string' ? o : JSON.stringify(o)), v = [0]; let k = t.length; while (k > 127) { v.push((k % 128) | 128); k = Math.floor(k / 128); } v.push(k); return new Uint8Array([...v, ...t]); };
  const mostri: unknown[] = [{ t: '__proto__' }, { t: 'constructor' }, { t: 'mercato', op: 'x', azione: 'cerca', id: Array(5000).fill('a') }, { t: 'mercato', op: 'x', azione: 'cerca', incisioni: [null] }, { t: 'mercato', op: 'x', azione: 'compra', di: "'; DROP TABLE merce; --", uid: 'x', prezzo: 1 }, { t: 'mercato', op: 'x', azione: 'cerca', pagina: 1e300 }, { t: 'bancarella', op: 'x', azione: 'apri', merce: [{ casella: -1, quanti: 1e9, prezzo: 'NaN' }] }, { t: 'mercato', op: '__proto__', azione: 'cerca' }, { t: 'bancarella', op: 'constructor', azione: 'chiudi' }, { t: 'entra' }, { t: 'cerca', azione: 'annuncia', testo: { a: 1 }, da: 'x', a: 1e99, ruolo: [] }, { t: 'cerca', azione: 'chiedi', chi: '__proto__' }, { t: 'chat', canale: 'vicini', testo: 'x', mostra: 'x' }, { t: 'chat', canale: 'vicini', testo: 'x', mostra: { cosa: 'oggetto', uid: {} } }, [], null, 7, '{', '['.repeat(3000), '{"t":"chat","canale":"vicini","testo":"' + '\\u0000'.repeat(300) + '"}'];
  for (let giro = 0; giro < 60; giro++) {
    const dentroGia = giro % 2 === 0, l = linea(z); if (dentroGia) { void l.entra('Aria', g); await respira(120); }
    for (let i = 0; i < 40 && !l.chiuso; i++) {
      const che = caso(6), base = byte[caso(byte.length)]!; let m: Uint8Array;
      if (che === 0) m = new Uint8Array(caso(60)).map(() => caso(256)); else if (che === 1) m = base.slice(0, caso(base.length + 1)); else if (che === 2) { m = base.slice(); m[caso(m.length)] = caso(256); } else if (che === 3) m = busta(mostri[caso(mostri.length)]); else if (che === 4) m = new Uint8Array([...base, ...base]); else m = new Uint8Array(caso(20) ? 4096 : 200_000).fill(caso(256));
      l.grezzo(m.slice().buffer as ArrayBuffer); if (!caso(8)) l.grezzo(['', 'x', 'ping'.repeat(3000), '{"t":"entra"}'][caso(4)]!);
    }
    if (giro % 5 === 0) await respira(300); if (!l.chiuso) l.cade();
  }
  const prima = ora(); await respira(35_000); expect(ora() - prima).toBeGreaterThan(30); expect(b.chiuso).toBeNull(); const e = dove('Boro')[0]!.e; expect([e.x, e.z, e.g!.stato.aurei].every(Number.isFinite)).toBe(true); expect(e.g!.stato.aurei).toBe(100); expect(z.rapporto().linee).toBe(1);
  // una valanga di comandi buoni: si scarta il di più, poi si chiude; nessuna risposta in più del dovuto
  const l = await dentro(z, 'Aria', g); expect(l.chiuso).toBeNull(); for (let i = 0; i < 400; i++) l.invia({ t: 'mercato', op: 'v' + i, azione: 'cerca' }); expect(l.chiuso?.codice).toBe(CHIUSURA.abuso); await respira(200); expect(l.eventi.filter((x) => x.t === 'esito' && x.ok).length).toBeLessThanOrEqual(12); expect(b.chiuso).toBeNull();
});

test('ricollegarsi non azzera i limiti: chat di regno, operazioni e segnalazioni restano contate per persona', async () => {
  const r = regno({ mappe: true }), z = r.zona(P[0]), g = await r.ospite(), b = await dentro(z, 'Boro', await r.ospite()); let a = await dentro(z, 'Aria', g); dota('Aria', 0, [], 0); dota('Boro', 0, [], 2); const letti = () => b.eventi.filter((e) => e.t === 'chat' && e.canale === 'commercio').length;
  for (let i = 0; i < 12; i++) { a.invia({ t: 'chat', canale: 'commercio', testo: 'compra qui ' + i }); await respira(100); a.cade(i % 2 ? CHIUSURA.esco : 1006); await respira(150); a = await dentro(z, 'Aria', g); } expect(letti()).toBe(1); await respira(15_000); a.invia({ t: 'chat', canale: 'commercio', testo: 'dopo' }); await respira(200); expect(letti()).toBe(2);
  let si = 0; for (let i = 0; i < 30; i++) { if ((await di(a, { t: 'segnala', nome: 'Boro', perche: 'altro' }, 400))?.ok) si++; if (i % 3 === 0) { a.cade(CHIUSURA.esco); await respira(100); a = await dentro(z, 'Aria', g); } } expect(si).toBe(10); expect(r.segnalazioni).toHaveLength(10);
  await respira(10_000); let passate = 0; for (let k = 0; k < 6; k++) { for (let i = 0; i < 12; i++) a.invia({ t: 'compra', op: `r${k}-${i}`, negozio: 'nessuno', voce: 'x', quanti: 1 }); await respira(60); passate += a.eventi.filter((e) => e.t === 'esito' && e.op.startsWith(`r${k}-`) && e.motivo !== 'troppo_in_fretta').length; a.cade(1006); a = await dentro(z, 'Aria', g); } expect(passate).toBeLessThan(24);
});

test('il conto non risponde per tre minuti dopo l’uscita: la scheda resta nella zona e si ritrova, anche se la zona cade', async () => {
  for (const cade of [false, true]) {
    accese.length = 0; let rotto = false; const r = regno({ mappe: true, guasta: () => { if (rotto) throw new Error('rete'); } }), z = r.zona(P[0]), g = await r.ospite(), a = await dentro(z, 'Aria', g), o = cosa(); await respira(61_000); dota('Aria', 432, [o], 0); rotto = true; a.cade(CHIUSURA.esco); await respira(180_000); expect(z.rapporto().accesa).toBe(false);
    rotto = false; if (cade) r.cade(P[0]); await respira(500); void linea(r.zona(P[1])).entra('Aria', g); await respira(4000); const e = dove('Aria')[0]!.e.g!.stato; expect([e.aurei, e.borsa.filter((x) => x?.uid === o.uid).length]).toEqual([432, 1]); expect(await r.conto(g).controlla()).toEqual([]);
  }
});

/** Tutto insieme, a caso. Quello che finisce a terra può sparire con il mondo, mai raddoppiare. */
test.each(process.env.SEMI ? Array.from({ length: +process.env.SEMI }, (_, i) => 200 + i) : [1, 2, 3])('assalto a caso, seme %i', async (seme) => {
  const caso = dado(seme), nomi = ['Aria', 'Boro', 'Ciro', 'Dina']; let guai = false; const guasto = () => { if (guai && !caso(8)) throw new Error('rete'); }, r = regno({ mappe: true, guasta: guasto, rete: () => { guasto(); if (guai && !caso(40)) r.cade(P[caso(3)]!); } }); for (const p of P) r.zona(p);
  const chi = await Promise.all(nomi.map(async (nome) => { const g = await r.ospite(); return { nome, g: [g, await altroDispositivo(r, g)], l: [] as Linea[] }; })), tutte: Oggetto[] = [], cadute = new Set<string>();
  for (const [i, c] of chi.entries()) { c.l = [await dentro(r.zone.get(P[0])!, c.nome, c.g[0]!)]; const l = [cosa(), cosa(), cosa()]; tutte.push(...l); dota(c.nome, 5000, l, i * 4); } await respira(61_000); guai = true;
  for (let giro = 0; giro < (process.env.GIRI ? +process.env.GIRI : 60); giro++) {
    const c = chi[caso(4)]!, qui = dove(c.nome); expect(qui.length, `${c.nome} al giro ${giro}`).toBeLessThanOrEqual(1); for (const x of qui) { x.e.x = nomi.indexOf(c.nome) * 4; x.e.z = 30; } const l = c.l.filter((x) => !x.chiuso).at(-1), me = qui[0], borsa = me?.e.g!.stato.borsa ?? [], pieni = borsa.flatMap((o, i) => (o ? [i] : []));
    switch (caso(l && me ? 11 : 2)) {
      case 0: case 1: for (let i = caso(6); i >= 0; i--) { const x = linea(r.zone.get(P[caso(3)]!)!); void x.entra(caso(5) ? c.nome : c.nome + ' due', c.g[caso(2)]!); c.l.push(x); if (!caso(3)) x.cade(caso(2) ? CHIUSURA.esco : 1006); } break;
      case 2: l!.cade(caso(2) ? CHIUSURA.esco : 1006); break;
      case 3: case 4: { const altro = me!.s.mondo.giocatori; const t = [...altro.values()].find((g) => g !== me!.e && !g.nome.endsWith('due')); if (!t) break; const tl = chi.find((k) => k.nome === t.nome)!.l.filter((x) => !x.chiuso).at(-1); if (!tl) break; t.x = me!.e.x + 1; t.z = 30; l!.invia({ t: 'scambio', azione: 'chiedi', chi: t.id }); await respira(120); tl.invia({ t: 'scambio', azione: 'accetta', chi: me!.e.id }); await respira(120); l!.invia({ t: 'scambio', azione: 'aurei', aurei: caso(300) }); if (pieni.length) l!.invia({ t: 'scambio', azione: 'metti', casella: pieni[caso(pieni.length)]!, quanti: 1 }); await respira(3600);
        const v = () => l!.eventi.filter((e): e is Extract<Evento, { t: 'scambio' }> => e.t === 'scambio').at(-1)?.scambio?.versione ?? 0; for (const fai of ['pronto', 'conferma'] as const) { for (const x of [l!, tl]) x.invia({ t: 'scambio', azione: fai, versione: v() }); if (caso(2)) await respira(100); } break; }
      case 5: if (pieni.length) { const i = pieni[caso(pieni.length)]!; cadute.add(borsa[i]!.uid); l!.invia({ t: 'butta', casella: i, quanti: 1 }); } break;
      case 6: { const o = [...me!.s.mondo.entita.values()].find((e) => e.tipo === 'bottino'); if (o) { me!.e.x = o.x; me!.e.z = o.z; l!.invia({ t: 'raccogli', id: o.id }); } break; }
      case 7: if (pieni.length) void di(l!, { t: 'bancarella', azione: caso(3) ? 'apri' : 'chiudi', scritta: 'Roba', banco: 0, colore: 0, merce: pieni.map((casella) => ({ casella, quanti: 1, prezzo: 100 + caso(300) })) }, 0); break;
      default: { const q = await r.MERCATO.getByName('tutto').cerca({ t: 'mercato', op: 'x', azione: 'cerca' }, 'solenne', 'porto_franco'), v = q.righe[caso(Math.max(1, q.righe.length))]; if (v) void di(l!, { t: 'mercato', azione: 'compra', di: v.di, uid: v.oggetto.uid, prezzo: v.prezzo }, 0); }
    }
    await respira([0, 60, 200, 4000][caso(4)]!); if (c.l.length > 40) c.l.splice(0, 20);
  }
  guai = false; for (const p of P) r.cade(p); await respira(300); tra(120_000); for (const c of chi) { void linea(r.zone.get(P[0])!).entra(c.nome, c.g[0]!); await respira(3600); } await respira(70_000); const fine = scritto(r);
  for (const o of tutte) { const d = fine.dove.get(o.uid) ?? []; if (cadute.has(o.uid)) expect(d.length, `${o.uid} ${d.join()} (seme ${seme})`).toBeLessThanOrEqual(1); else expect(d, `${o.uid} (seme ${seme})`).toHaveLength(1); }
  expect(fine.soldi, `Aurei (seme ${seme})`).toBe(20_000 - fine.usciti); for (const c of chi) expect(await r.conto(c.g[0]!).controlla()).toEqual([]);
}, 600_000);
