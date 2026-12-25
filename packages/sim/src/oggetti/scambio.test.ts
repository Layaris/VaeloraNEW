// Lo scambio diretto (docs/13.2): regole, conferme, e soprattutto niente duplicati e niente perdite, qualunque cosa succeda.
import { DATI } from '@vaelora/shared';
import { describe, expect, it } from 'vitest';
import type { Oggetto, StatoScambio } from '@vaelora/protocol';
import { creaCaso } from '@vaelora/shared';
import type { Comando, Entita } from '../nucleo.ts';
import { banco, type Banco } from '../mondo/banco.ts';

type C = Extract<Comando, { t: 'scambio' }>;
const due = (livello = 15) => { const b = banco(), a = b.giocatore(0, 0, livello, 'Aria'), c = b.giocatore(2, 0, livello, 'Bruno'); for (const e of [a, c]) { e.g!.stato.aurei = 1000; e.g!.stato.borsa.fill(null); } return { b, a, c }; };
const fai = (b: Banco, e: Entita, x: Omit<C, 't'>) => { const n = b.eventi.length; b.sim.comando(e.id, { t: 'scambio', ...x }); return b.eventi.slice(n).filter((k) => k.ev.t === 'esito' && (k.a as { solo?: number }).solo === e.id).map((k) => k.ev as any).at(-1); };
const vede = (b: Banco, e: Entita): StatoScambio | null => (b.eventi.filter((k) => k.ev.t === 'scambio' && (k.a as { solo?: number }).solo === e.id).at(-1)?.ev as any)?.scambio ?? null;
const da = (b: Banco, e: Entita, id: string, o: Partial<Oggetto> = {}) => { b.m.s.oggetti.dai(e, b.m.s.oggetti.crea(id, o)); return e.g!.stato.borsa.findIndex((x, i, l) => x?.id === id && !l.slice(i + 1).some((y) => y?.id === id)); };
const apri = (b: Banco, a: Entita, c: Entita) => { expect(fai(b, a, { azione: 'chiedi', chi: c.id }).ok).toBe(true); expect(fai(b, c, { azione: 'accetta', chi: a.id }).ok).toBe(true); };
const accordo = (b: Banco, a: Entita, c: Entita) => { b.avanza(3.1); for (const azione of ['pronto', 'conferma'] as const) for (const e of [a, c]) fai(b, e, { azione, versione: vede(b, e)?.versione }); };
/** tutto quello che c'è al mondo: aurei, pezzi con il loro nome, quantità per le pile */
const conto = (b: Banco) => { const g = [...b.m.giocatori.values()], uid: string[] = [], q: Record<string, number> = {}; let aurei = 0; for (const e of g) { aurei += e.g!.stato.aurei; for (const o of e.g!.stato.borsa) if (o) { uid.push(o.uid); q[o.id] = (q[o.id] ?? 0) + o.quanti; } } expect(new Set(uid).size).toBe(uid.length); return JSON.stringify([aurei, Object.entries(q).sort()]); };
const ids = (e: Entita) => e.g!.stato.borsa.filter((o) => !!o).map((o) => `${o.id} ${o.quanti}`).sort();

describe('scambio diretto', () => {
  it('oggetti e Aurei passano di mano tutti insieme, con lo stesso nome e le stesse Incisioni', () => {
    const { b, a, c } = due(); da(b, a, 'spada_5', { piu: 7, rarita: 'raro', incisioni: [{ tipo: 'vita %', valore: 3 }] }); const spada = a.g!.stato.borsa.find((o) => o)!; const libri = da(b, c, 'libro_veleno_lunare', { quanti: 5 }); const prima = conto(b);
    apri(b, a, c); fai(b, a, { azione: 'metti', casella: a.g!.stato.borsa.indexOf(spada) }); fai(b, c, { azione: 'metti', casella: libri, quanti: 2 }); fai(b, c, { azione: 'aurei', aurei: 300 });
    expect(vede(b, a)!.altro).toMatchObject({ aurei: 300, pronto: false }); expect(vede(b, a)!.altro.caselle.length).toBe(20); expect(a.g!.stato.borsa).toContain(spada); accordo(b, a, c);
    expect(ids(a)).toEqual(['libro_veleno_lunare 2']); expect(ids(c)).toEqual(['libro_veleno_lunare 3', 'spada_5 1']); expect([a.g!.stato.aurei, c.g!.stato.aurei]).toEqual([1300, 700]); expect(c.g!.stato.borsa.find((o) => o?.id === 'spada_5')).toEqual(spada); expect(conto(b)).toBe(prima);
    expect(b.tipo('esito').filter((e: any) => e.op === 'scambio_fatto').length).toBe(2); expect(vede(b, a)).toBeNull(); expect(fai(b, a, { azione: 'conferma', versione: 4 }).motivo).toBe('scambio.nessuno');
  });
  it('ogni modifica annulla le conferme e blocca per tre secondi; si conferma solo quello che si è visto', () => {
    const { b, a, c } = due(); da(b, a, 'spada_5'); apri(b, a, c); const v = () => vede(b, a)!; fai(b, a, { azione: 'aurei', aurei: 10 });
    expect(v().attesa).toBe(3); expect(fai(b, c, { azione: 'pronto', versione: v().versione }).motivo).toBe('scambio.aspetta'); b.avanza(2.9); expect(fai(b, c, { azione: 'pronto', versione: v().versione }).motivo).toBe('scambio.aspetta'); b.avanza(0.15);
    expect(fai(b, c, { azione: 'pronto', versione: v().versione }).ok).toBe(true); expect(fai(b, c, { azione: 'conferma', versione: v().versione }).motivo).toBe('scambio.non_pronti'); fai(b, a, { azione: 'pronto', versione: v().versione }); fai(b, c, { azione: 'conferma', versione: v().versione }); expect(v().altro.conferma).toBe(true);
    const vecchia = v().versione; fai(b, a, { azione: 'aurei', aurei: 1 }); expect([v().altro.pronto, v().altro.conferma, v().io.pronto]).toEqual([false, false, false]); b.avanza(4); expect(fai(b, c, { azione: 'pronto', versione: vecchia }).motivo).toBe('scambio.cambiato'); expect(a.g!.stato.aurei).toBe(1000);
  });
  it('un raro tolto all\'ultimo si vede', () => {
    const { b, a, c } = due(), i = da(b, a, 'spada_5', { rarita: 'raro' }); apri(b, a, c); fai(b, a, { azione: 'metti', casella: i }); const uid = a.g!.stato.borsa[i]!.uid; fai(b, a, { azione: 'togli', uid });
    expect(vede(b, c)!.tolti.map((o) => o.uid)).toEqual([uid]); expect(vede(b, a)!.tolti).toEqual([]); fai(b, a, { azione: 'metti', casella: i }); expect(vede(b, c)!.tolti).toEqual([]);
  });
  it('quello che si vende, si butta o si potenzia mentre è offerto esce dall\'offerta', () => {
    const { b, a, c } = due(), i = da(b, a, 'spada_5'); apri(b, a, c); fai(b, a, { azione: 'metti', casella: i }); fai(b, a, { azione: 'aurei', aurei: 900 }); a.g!.stato.borsa[i]!.piu = 0; a.g!.stato.borsa[i]!.ardore = 1; a.g!.stato.aurei = 100; b.avanza(0.3);
    expect(vede(b, c)!.altro.caselle.every((o) => !o)).toBe(true); expect(vede(b, c)!.altro.aurei).toBe(0); expect(vede(b, c)!.altro.pronto).toBe(false);
  });
  it('borsa piena: non passa niente, e si può rimediare', () => {
    const { b, a, c } = due(), i = da(b, a, 'spada_5'); for (let k = 0; k < 180; k++) c.g!.stato.borsa[k] = { uid: 'p' + k, id: 'libro_veleno_lunare', quanti: 1, piu: 0, rarita: 'comune', livello: 1, bloccato: true }; const prima = conto(b); apri(b, a, c); fai(b, a, { azione: 'metti', casella: i }); fai(b, c, { azione: 'aurei', aurei: 50 }); accordo(b, a, c);
    expect(conto(b)).toBe(prima); expect([a.g!.stato.aurei, c.g!.stato.aurei]).toEqual([1000, 1000]); expect(b.tipo('esito').map((e: any) => e.motivo)).toEqual(expect.arrayContaining(['borsa_piena', 'scambio.borsa_altrui'])); expect(vede(b, a)).not.toBeNull();
    c.g!.stato.borsa.fill(null); accordo(b, a, c); expect(ids(c)).toEqual(['spada_5 1']); expect(a.g!.stato.aurei).toBe(1050);
  });
  it('chi esce, si allontana, cade o combatte annulla tutto senza perdere niente', () => {
    for (const [come, motivo] of [[(b, a) => b.sim.esci(a.id), 'scambio.uscito'], [(_, a) => { a.x = 40; }, 'scambio.lontani'], [(b, a) => { b.immortali = false; a.vita = 0; a.morto = true; }, 'scambio.caduto'], [(b, a) => { a.ultimoScontro = b.m.ora; }, 'scambio.combattimento']] as [(b: Banco, a: Entita) => void, string][]) {
      const { b, a, c } = due(), i = da(b, a, 'spada_5'); apri(b, a, c); fai(b, a, { azione: 'metti', casella: i }); fai(b, c, { azione: 'aurei', aurei: 500 }); b.avanza(3.1); for (const e of [a, c]) fai(b, e, { azione: 'pronto', versione: vede(b, e)!.versione }); fai(b, a, { azione: 'conferma', versione: vede(b, a)!.versione });
      come(b, a); b.avanza(0.1); expect(b.tipo('scambio').at(-1), motivo).toMatchObject({ scambio: null, fine: 'annullato', motivo }); expect(ids(a)).toEqual(['spada_5 1']); expect(ids(c)).toEqual([]); expect([a.g!.stato.aurei, c.g!.stato.aurei]).toEqual([1000, 1000]); expect(fai(b, c, { azione: 'conferma', versione: 3 }).motivo).toBe('scambio.nessuno');
    }
  });
  it('dal livello 1 sì, sotto il livello dei dati no, tra regni diversi solo a Porto Franco, lucchetto e doppioni no', () => {
    const x = due(DATI.regole.scambio.dalLivello - 1); expect(fai(x.b, x.a, { azione: 'chiedi', chi: x.c.id }).motivo).toBe('livello'); const uno = due(1); expect(fai(uno.b, uno.a, { azione: 'chiedi', chi: uno.c.id }).ok).toBe(true); const { b, a, c } = due(); c.regno = 'umbrar'; expect(fai(b, a, { azione: 'chiedi', chi: c.id }).motivo).toBe('scambio.altro_regno'); (b.m.mappa as { id: string }).id = 'porto_franco'; apri(b, a, c);
    const i = da(b, a, 'spada_5'); a.g!.stato.borsa[i]!.bloccato = true; expect(fai(b, a, { azione: 'metti', casella: i }).motivo).toBe('bloccato'); delete a.g!.stato.borsa[i]!.bloccato; fai(b, a, { azione: 'metti', casella: i }); expect(fai(b, a, { azione: 'metti', casella: i }).motivo).toBe('scambio.gia_messo'); expect(fai(b, a, { azione: 'aurei', aurei: 1001 }).motivo).toBe('aurei');
    const d = b.giocatore(1, 1, 15, 'Terzo'); expect(fai(b, d, { azione: 'chiedi', chi: a.id }).motivo).toBe('scambio.occupato'); fai(b, a, { azione: 'annulla' }); fai(b, d, { azione: 'chiedi', chi: a.id }); fai(b, a, { azione: 'rifiuta' }); expect(fai(b, d, { azione: 'chiedi', chi: a.id }).motivo).toBe('scambio.rifiutato_da_poco');
  });
  it('trentamila gesti a caso di tre persone che provano a imbrogliare: il totale del mondo non cambia mai', () => {
    const { b, a, c } = due(), d = b.giocatore(1, 1, 15, 'Terzo'), tutti = [a, c, d], k = creaCaso(5); let fatti = 0; b.m.quando('scambio', () => { fatti++; }); d.g!.stato.borsa.fill(null); d.g!.stato.aurei = 1000;
    for (const e of tutti) { for (const id of ['spada_5', 'elmo_5', 'spada_1']) da(b, e, id, { rarita: k.prova(0.5) ? 'raro' : 'comune' }); da(b, e, 'libro_veleno_lunare', { quanti: 9 }); da(b, e, 'libro_ruota_tempesta', { quanti: 4 }); } const prima = conto(b);
    for (let n = 0; n < 30000; n++) {
      const e = k.scegli(tutti), st = e.g!.stato, piene = st.borsa.flatMap((o, i) => (o ? [i] : [])), v = vede(b, e), altro = k.scegli(tutti), t = k.numero();
      if (t < 0.1) fai(b, e, { azione: k.scegli(['chiedi', 'accetta', 'accetta', 'rifiuta']), chi: altro.id }); else if (t < 0.25) fai(b, e, { azione: 'metti', casella: k.scegli([...piene, 0, 179]), ...(k.prova(0.5) && { quanti: k.intero(1, 6) }) });
      else if (t < 0.3) fai(b, e, { azione: 'togli', uid: v?.io.caselle.find((o) => o)?.uid ?? 'x' }); else if (t < 0.35) fai(b, e, { azione: 'aurei', aurei: k.intero(0, 1500) }); else if (t < 0.82) fai(b, e, { azione: k.scegli(['pronto', 'conferma']), versione: (v?.versione ?? 1) - (k.prova(0.1) ? 1 : 0) });
      else if (t < 0.84) b.sim.comando(e.id, { t: 'sposta', da: k.scegli([...piene, 0]), a: k.intero(0, 179) }); else if (t < 0.85) b.sim.comando(e.id, { t: 'ordina' }); else if (t < 0.855) fai(b, e, { azione: 'annulla' }); else if (t < 0.88) { const con = v && b.m.giocatori.get(v.con.id); if (con) accordo(b, e, con); } else b.avanza(k.prova(0.3) ? 3.05 : 0.05); if (b.eventi.length > 4000) b.eventi.splice(0, 2000);
      if (n % 50 === 0) expect(conto(b)).toBe(prima);
    }
    expect(conto(b)).toBe(prima); expect(fatti).toBeGreaterThan(100);
  }, 60_000);
});
