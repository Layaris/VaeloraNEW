// MESTIERI (docs/14.3-14.6): pesca, miniera, erbe, cucina. Il client manda il gesto, qui si decide se è riuscito.
// Ognuno esiste solo se dati/mestieri.json ha tutti i suoi numeri e la mappa ha i suoi luoghi.
import type { Evento, StatoMestieri } from '@vaelora/protocol';
import { costoGioiello, dovePesce, type Guizzo, MESTIERI, muoviLenza, nellaZona, percorsoPesce, type DatoPesce } from '@vaelora/shared';
import type { Comando, Entita, IdEntita, Mondo, SistemaMestieri } from '../nucleo.ts';
import { vicini } from '../mondo/vicini.ts';
import { conta, leva } from '../oggetti/borsa.ts';
import { type Esito, no, unaVolta, vicinoA, VICINO_AL_PNG } from '../oggetti/privato.ts';

/** m: chi si sposta di più smette (come la Pergamena del Ritorno) */ const FERMO = 0.5;
/** s in più per i colpi arrivati tardi per colpa della rete */ const RETE = 0.25;
/** m tra una vena o un'erba e l'altra */ const DISTANTI = 3;
/** salita massima, in metri per metro, dove spunta qualcosa */ const PENDIO = 0.6;
/** ogni quanti passi si guardano vene ed erbe */ const CONTROLLO = 10;
type C = Extract<Comando, { t: 'mestiere' }>;
type Ev = Omit<Extract<Evento, { t: 'mestiere' }>, 't' | 'chi'>;
interface Zona { che: 'vena' | 'erba'; cosa: string; x: number; z: number; raggio: number }
interface Risorsa { zona: Zona; e: Entita | null; /** ora in cui è vuota; 0 = nessuno l'ha ancora toccata */ scade: number; rinasce: number; /** ognuno la usa una volta sola: la vena è di tutti e nessuno la ruba */ gia: Set<IdEntita> }
type Fare = { x: number; z: number; dove: IdEntita } & (
  | { fa: 'pesca'; fase: 'attesa' | 'abbocca' | 'lotta'; da: number; a: number; pesce: DatoPesce; guizzi: Guizzo[]; lenza: number; verso: number | null; dentro: number }
  | { fa: 'scava'; r: Risorsa; n: number; bx: number; by: number; da: number; a: number; precisi: number; dati: number }
  | { fa: 'coglie'; r: Risorsa; a: number });

export function creaMestieri(m: Mondo): SistemaMestieri {
  const { pesca: P, miniera: V, erbe: H, cucina: K } = MESTIERI, D2 = { vena: V, erba: H };
  const fanno = new Map<IdEntita, Fare>(), acque = new Map<IdEntita, string>(), fuochi = new Set<IdEntita>(), risorse: Risorsa[] = [], diCosa = new Map<IdEntita, Risorsa>();
  const luogo = (modello: string, nome: string, x: number, z: number) => m.aggiungi({ tipo: 'png', modello, nome: 'png.' + nome, livello: 0, x, z });
  if (P) for (const a of m.mappa.acque ?? []) acque.set(luogo('acqua_' + a.ambiente, 'riva', a.x, a.z).id, a.ambiente);
  if (K) for (const f of m.mappa.falo ?? []) fuochi.add(luogo('falo', 'falo', f.x, f.z).id);
  for (const [che, l, noti] of [['vena', m.mappa.vene, V?.minerali], ['erba', m.mappa.erbe, H?.erbe]] as const)
    for (const z of l ?? []) if (noti?.some((q) => q.id === z.cosa)) for (let k = 0; k < z.quante; k++) { const r: Risorsa = { zona: { che, cosa: z.cosa, x: z.x, z: z.z, raggio: z.raggio }, e: null, scade: 0, rinasce: 0, gia: new Set() }; risorse.push(r); spunta(r); }

  /** un posto della zona dove si arriva a piedi, in piano e lontano dalle altre cose da raccogliere; se dopo tanti tentativi non c'è, il migliore trovato */
  function posto({ x, z, raggio }: Zona) {
    const alt = m.mappa.altezza, altre = risorse.flatMap((r) => (r.e ? [r.e] : [])); let meglio = { x, z }, voto = -Infinity;
    for (let k = 0; k < 24; k++) {
      const a = m.caso.tra(-Math.PI, Math.PI), l = raggio * Math.sqrt(m.caso.numero()), px = x + Math.sin(a) * l, pz = z + Math.cos(a) * l;
      if (vicini(m.mappa.ostacoli, px, pz).some((o) => Math.hypot(px - o.x, pz - o.z) < (o.f === 'cerchio' ? o.r : Math.hypot(o.mx, o.mz)) + 1) || Math.hypot(alt(px + 1, pz) - alt(px - 1, pz), alt(px, pz + 1) - alt(px, pz - 1)) / 2 > PENDIO) continue;
      const d = altre.reduce((q, e) => Math.min(q, Math.hypot(e.x - px, e.z - pz)), Infinity); if (d >= DISTANTI) return { x: px, z: pz }; if (d > voto) { voto = d; meglio = { x: px, z: pz }; }
    }
    return meglio;
  }
  function spunta(r: Risorsa) { const { che, cosa } = r.zona, q = posto(r.zona); r.e = luogo(`${che}_${cosa}`, che === 'erba' ? che : `${che}_${cosa}`, q.x, q.z); r.scade = 0; r.gia.clear(); diCosa.set(r.e.id, r); }
  const mio = (e: Entita): StatoMestieri => (e.g!.stato.mestieri ??= { canna: 0, piccone: 0, pescati: 0, scavati: 0, record: {}, ricette: [] });
  const solo = (e: Entita, ev: Ev) => m.manda({ t: 'mestiere', chi: e.id, ...ev }, { solo: e.id });
  /** chi è attorno vede solo che cosa sta facendo, per il gesto */
  const attorno = (e: Entita, fa: Ev['fa'], dove?: IdEntita) => m.manda({ t: 'mestiere', chi: e.id, fa, ...(dove !== undefined && { dove }) }, { vicino: e });
  function smette(e: Entita, fine: NonNullable<Ev['fine']>) { const f = fanno.get(e.id); fanno.delete(e.id); if (f) attorno(e, null); solo(e, { fa: null, fine }); }
  const vicino = (e: Entita, a: Entita) => Math.hypot(a.x - e.x, a.z - e.z) <= VICINO_AL_PNG;
  /** quello che si è preso va in borsa; se è piena resta a terra, solo per lui */
  function da(e: Entita, id: string, quanti: number) { const o = m.s.oggetti.crea(id, { quanti }); if (!m.s.oggetti.dai(e, o)) m.s.oggetti.lascia(e.x, e.z, [{ oggetto: o }], [e.id]); }
  const impedito = (e: Entita, livello: number) => (e.g!.stato.livello < livello ? 'livello' : e.sella ? 'sella.scendi' : m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e) ? 'combattimento' : null);

  // ---------------------------------------------------------------- pesca
  function lancia(e: Entita, esca: string | undefined) {
    if (!P) return; const riva = m.vicine(e.x, e.z, VICINO_AL_PNG, 'png').find((x) => acque.has(x.id)), io = mio(e), st = e.g!.stato;
    const nega = (motivo: string) => solo(e, { fa: null, fine: { motivo } }), imp = impedito(e, P.dalLivello);
    if (fanno.has(e.id)) return; if (!riva) return nega('lontano'); if (imp) return nega(imp); if (!io.canna) return nega('mestiere.senza_canna');
    if (esca !== undefined && (!P.esche.some((x) => x.id === esca) || !conta(st.borsa, esca))) return nega('mestiere.senza_esca');
    const possibili = P.pesci.filter((p) => p.canna <= io.canna && p.ambienti.includes(acque.get(riva.id)!)); if (!possibili.length) return nega('mestiere.niente_pesci');
    if (esca) { leva(st.borsa, esca, 1); m.sporca(e, 'borsa'); }
    const peso = (p: DatoPesce) => p.peso * (p.esca === esca ? P.pesoConLaSuaEsca : 1); let r = m.caso.numero() * possibili.reduce((s, p) => s + peso(p), 0); const pesce = possibili.find((p) => (r -= peso(p)) < 0) ?? possibili[0]!;
    e.dir = Math.atan2(riva.x - e.x, riva.z - e.z);
    const f: Fare = { fa: 'pesca', x: e.x, z: e.z, dove: riva.id, fase: 'attesa', da: m.ora, a: m.ora + m.caso.tra(...P.attesa), pesce, guizzi: [], lenza: 0, verso: null, dentro: 0 };
    fanno.set(e.id, f); attorno(e, 'pesca', riva.id); solo(e, { fa: 'pesca', dove: riva.id, pesca: { fase: 'attesa', da: f.da, a: f.da + P.attesa[1] } });   // l'ora vera dell'abboccata non si dice
  }
  function tira(e: Entita, verso: number | null) {
    const f = fanno.get(e.id); if (f?.fa !== 'pesca' || !P) return;
    if (f.fase === 'attesa') { if (verso !== null) smette(e, { motivo: 'mestiere.troppo_presto' }); return; }
    if (f.fase === 'abbocca') {
      if (verso === null) return; const { dura, guizzi } = percorsoPesce(m.caso, P, f.pesce);
      Object.assign(f, { fase: 'lotta', da: m.ora, a: m.ora + dura, guizzi, lenza: guizzi[0]![1], verso: null });
      return solo(e, { fa: 'pesca', dove: f.dove, pesca: { fase: 'lotta', da: f.da, a: f.a, lenza: f.lenza, guizzi } });
    }
    f.verso = verso;
  }
  function finePesca(e: Entita, f: Extract<Fare, { fa: 'pesca' }>) {
    if (f.dentro < (f.a - f.da) * P!.parteGiusta) return smette(e, { motivo: 'mestiere.scappato' });
    const io = mio(e), p = f.pesce, cm = Math.round(p.cm[0] + (p.cm[1] - p.cm[0]) * m.caso.numero() ** 2), record = cm > (io.record[p.id] ?? 0); io.pescati++; if (record) io.record[p.id] = cm; m.sporca(e, 'mestieri');
    const tesoro = P!.tesori.find((t) => m.caso.numero() < 1 / t.unoSu)?.id; if (tesoro) da(e, tesoro, 1);
    da(e, p.id, 1); m.s.famigli?.pescato(e, p.canna); m.s.missioni?.fatto(e, 'pesca', p.id); smette(e, { preso: { cosa: p.id, quanti: 1, cm, ...(record && { record }), ...(tesoro && { tesoro }) } });
  }

  // ---------------------------------------------------------------- vene ed erbe
  function comincia(e: Entita, r: Risorsa) {
    const d = D2[r.zona.che]!, nega = (motivo: string) => solo(e, { fa: null, fine: { motivo } }), imp = impedito(e, d.dalLivello), io = mio(e);
    if (fanno.has(e.id)) return; if (!r.e || !vicino(e, r.e)) return nega('lontano'); if (imp) return nega(imp); if (r.gia.has(e.id)) return nega('mestiere.gia_presa'); if (r.scade && m.ora >= r.scade) return nega('mestiere.vuota');
    if (r.zona.che === 'vena') { if (!io.piccone) return nega('mestiere.senza_piccone'); if (io.piccone < V!.minerali.find((q) => q.id === r.zona.cosa)!.piccone) return nega('mestiere.piccone_debole'); }
    r.scade ||= m.ora + d.duraSecondi; r.gia.add(e.id); e.dir = Math.atan2(r.e.x - e.x, r.e.z - e.z); const qui = { x: e.x, z: e.z, dove: r.e.id, r };
    if (r.zona.che === 'erba') { const f: Fare = { ...qui, fa: 'coglie', a: m.ora + H!.secondi }; fanno.set(e.id, f); attorno(e, 'coglie', f.dove); solo(e, { fa: 'coglie', dove: f.dove, pronto: f.a }); return; }
    const f: Fare = { ...qui, fa: 'scava', n: -1, bx: 0, by: 0, da: 0, a: 0, precisi: 0, dati: 0 }; fanno.set(e.id, f); attorno(e, 'scava', f.dove); bagliore(e, f);
  }
  function bagliore(e: Entita, f: Extract<Fare, { fa: 'scava' }>) {
    if (++f.n >= V!.colpi) return fineScavo(e, f);
    const g = m.caso.tra(-Math.PI, Math.PI), l = Math.sqrt(m.caso.numero()) * (1 - V!.larghezzaBagliore); f.bx = Math.sin(g) * l; f.by = Math.cos(g) * l; f.da = m.ora; f.a = m.ora + V!.secondiPerColpo;
    solo(e, { fa: 'scava', dove: f.dove, scavo: { n: f.n, su: V!.colpi, x: f.bx, y: f.by, da: f.da, a: f.a, precisi: f.precisi } });
  }
  function colpo(e: Entita, c: C) {
    const f = fanno.get(e.id); if (f?.fa !== 'scava' || c.n !== f.n || m.ora > f.a + RETE) return;
    f.dati++; if (Math.hypot((c.x ?? 9) - f.bx, (c.y ?? 9) - f.by) <= V!.larghezzaBagliore) f.precisi++; bagliore(e, f);
  }
  function fineScavo(e: Entita, f: Extract<Fare, { fa: 'scava' }>) {
    if (!f.dati) return smette(e, { motivo: 'mestiere.fermo' });                  // la roccia non si rompe da sola
    const io = mio(e), doppio = f.precisi >= V!.precisiPerIlDoppio, quanti = V!.quanti * (doppio ? 2 : 1), cosa = f.r.zona.cosa; io.scavati++; m.sporca(e, 'mestieri');
    da(e, cosa, quanti); m.s.missioni?.fatto(e, 'scava', cosa, quanti); smette(e, { preso: { cosa, quanti, ...(doppio && { doppio }) } });
  }

  // ---------------------------------------------------------------- persone e falò
  function attrezzo(e: Entita, quale: string | undefined): Esito {
    const canna = quale === 'canna', gradi = canna ? P?.canna : quale === 'piccone' ? V?.piccone : undefined, io = mio(e), st = e.g!.stato; if (!gradi) return no('non_valida');
    if (!vicinoA(m, e, [canna ? 'pescatore' : 'minatore'])) return no('lontano'); if (st.livello < (canna ? P! : V!).dalLivello) return no('livello');
    const k = canna ? 'canna' : 'piccone', g = gradi[io[k]]; if (!g) return no('massimo');
    if ('pescati' in g ? io.pescati < g.pescati : io.scavati < g.scavati) return no('mestiere.poca_pratica');
    if (st.aurei < g.prezzo || !m.s.giocatore.aurei(e, -g.prezzo)) return no('aurei');
    io[k]++; m.sporca(e, 'mestieri'); return { ok: true, dati: { attrezzo: k, grado: io[k], costo: g.prezzo } };
  }
  function raffina(e: Entita, cosa: string | undefined, n: number | undefined): Esito {
    const q = V?.minerali.find((x) => x.id === cosa), st = e.g!.stato; if (!V || !q || !Number.isInteger(n) || n! < 1 || n! > 200) return no('non_valida'); n = n!; if (!vicinoA(m, e, ['gioielliere'])) return no('lontano');
    const { grezziPerUno: g, costoSulValore } = V.raffina, costo = Math.round(q.prezzo * g * costoSulValore) * n;
    if (conta(st.borsa, q.id) < n * g) return no('materiali'); if (st.aurei < costo || !m.s.giocatore.aurei(e, -costo)) return no('aurei');
    leva(st.borsa, q.id, n * g); m.sporca(e, 'borsa'); da(e, q.id + '_lavorato', n); return { ok: true, dati: { cosa: q.id + '_lavorato', quanti: n, costo } };
  }
  /** il Gioielliere fabbrica con i minerali lavorati: gli Aurei che chiede crescono con il livello, i minerali no */
  function gioiello(e: Entita, cosa: string | undefined): Esito {
    const q = V?.gioielli.find((x) => x.id === cosa), st = e.g!.stato; if (!V || !q) return no('non_valida'); if (!vicinoA(m, e, ['gioielliere'])) return no('lontano'); if (st.livello < V.dalLivello) return no('livello');
    const serve = Object.entries(q.materiali), costo = costoGioiello(q, st.livello); if (serve.some(([id, n]) => conta(st.borsa, id) < n)) return no('materiali'); if (st.aurei < costo || !m.s.giocatore.aurei(e, -costo)) return no('aurei');
    for (const [id, n] of serve) leva(st.borsa, id, n); m.sporca(e, 'borsa'); da(e, q.id, 1); return { ok: true, dati: { cosa: q.id, costo } };
  }
  const alFuoco = (e: Entita) => m.vicine(e.x, e.z, VICINO_AL_PNG, 'png').find((x) => fuochi.has(x.id));
  function cucina(e: Entita, lista: string[] | undefined): Esito {
    if (!K || !Array.isArray(lista) || !lista.length || lista.length > 8) return no('non_valida'); if (!alFuoco(e)) return no('mestiere.senza_fuoco'); const imp = impedito(e, K.dalLivello); if (imp) return no(imp);
    const st = e.g!.stato, chiave = (l: readonly string[]) => [...l].sort().join(), r = K.ricette.find((x) => chiave(x.ingredienti) === chiave(lista)), servono = new Map<string, number>(); for (const k of lista) servono.set(k, (servono.get(k) ?? 0) + 1);
    if ([...servono].some(([k, q]) => conta(st.borsa, k) < q)) return no('materiali'); if (!r) return no('mestiere.niente_ricetta');   // provare non costa niente
    for (const [k, q] of servono) leva(st.borsa, k, q); m.sporca(e, 'borsa'); da(e, r.id, 1);
    const io = mio(e), nuova = !io.ricette.includes(r.id); if (nuova) { io.ricette.push(r.id); m.sporca(e, 'mestieri'); } m.s.missioni?.fatto(e, 'cucina', r.id); return { ok: true, dati: { piatto: r.id, nuova } };
  }
  function mangia(e: Entita, id: string): Esito {
    const r = K?.ricette.find((x) => x.id === id); if (!K || !r) return no('non_usabile');
    // la tavolata: chi è del gruppo e siede allo stesso fuoco mangia dallo stesso piatto
    const f = alFuoco(e), tavola = [e, ...(f ? m.s.gruppo.membri(e).filter((g) => g !== e && !g.morto && vicino(g, f)) : [])];
    for (const g of tavola) m.s.combattimento.effetto(g, { id: 'piatto', durata: K.minuti * 60, stat: { ...r.stat }, da: g });   // uno solo alla volta: il nuovo prende il posto del vecchio
    return { ok: true, dati: { id, durata: K.minuti * 60, tavola: tavola.length } };
  }

  /** persone che aprono una finestra dei mestieri */
  const PERSONE: Record<string, unknown> = { pescatore: P, minatore: V, gioielliere: V };
  function interagisci(e: Entita, id: IdEntita): boolean {
    const x = m.entita.get(id); if (x?.tipo !== 'png') return false; const r = diCosa.get(id); if (r) { comincia(e, r); return true; }
    // chi sta già pescando e preme il tasto per interagire tira la lenza
    const f = fanno.get(e.id); if (f) { if (f.fa === 'pesca' && f.fase === 'abbocca') tira(e, 0); return true; }
    const apri = acque.has(id) ? 'pesca' : fuochi.has(id) ? 'cucina' : PERSONE[x.modello] ? x.modello : null; if (!apri) return false;
    if (vicino(e, x)) solo(e, { fa: null, apri }); return true;
  }
  m.quando('esce', ({ chi }) => { if (fanno.delete(chi.id)) attorno(chi, null); });

  return {
    mangia,
    /** la prova di mano non si riprende a metà: si ricomincia */ rientra(e) { if (fanno.has(e.id)) smette(e, { motivo: 'mestiere.interrotto' }); },
    comando(e, c) {
      if (c.t === 'interagisci') return interagisci(e, c.id);
      if (c.t === 'lavoro') { unaVolta(m, e, c.op, () => (c.fai === 'attrezzo' ? attrezzo(e, c.cosa) : c.fai === 'raffina' ? raffina(e, c.cosa, c.n) : c.fai === 'gioiello' ? gioiello(e, c.cosa) : c.fai === 'cucina' ? cucina(e, c.lista) : no('non_valida'))); return true; }
      if (c.t !== 'mestiere') return false; if (e.morto) return true;
      if (c.fai === 'lancia') lancia(e, c.cosa); else if (c.fai === 'tira') tira(e, c.verso ?? null); else if (c.fai === 'colpo') colpo(e, c); else if (c.fai === 'smetti' && fanno.has(e.id)) smette(e, {});
      return true;
    },
    passo(dt) {
      for (const [id, f] of fanno) {
        const e = m.giocatori.get(id); if (!e) { fanno.delete(id); continue; }
        if (e.morto || Math.hypot(e.x - f.x, e.z - f.z) > FERMO || m.s.combattimento.inCombattimento(e) || m.s.combattimento.inDuello(e)) { smette(e, { motivo: 'mestiere.interrotto' }); continue; }
        if (f.fa === 'coglie') { if (m.ora >= f.a) { da(e, f.r.zona.cosa, H!.quante); m.s.missioni?.fatto(e, 'coglie', f.r.zona.cosa, H!.quante); smette(e, { preso: { cosa: f.r.zona.cosa, quanti: H!.quante } }); } }
        else if (f.fa === 'scava') { if (m.ora > f.a + RETE) bagliore(e, f); }
        else if (f.fase === 'attesa') { if (m.ora >= f.a) { f.fase = 'abbocca'; f.da = m.ora; f.a = m.ora + P!.prontezza; solo(e, { fa: 'pesca', dove: f.dove, pesca: { fase: 'abbocca', da: f.da, a: f.a } }); } }
        else if (f.fase === 'abbocca') { if (m.ora > f.a + RETE) smette(e, { motivo: 'mestiere.scappato' }); }
        else { if (f.verso !== null) f.lenza = muoviLenza(f.lenza, f.verso, P!.lenzaGradiAlSecondo, dt); if (nellaZona(f.lenza, dovePesce(f.guizzi, m.ora - f.da), P!.zonaGradi)) f.dentro += dt; if (m.ora >= f.a) finePesca(e, f); }
      }
      if (m.passo % CONTROLLO) return;
      for (const r of risorse) {
        if (!r.e) { if (m.ora >= r.rinasce) spunta(r); continue; }
        // chi ha cominciato in tempo finisce
        if (r.scade && m.ora >= r.scade && ![...fanno.values()].some((f) => 'r' in f && f.r === r)) { diCosa.delete(r.e.id); m.togli(r.e.id, 'raccolto'); r.e = null; r.rinasce = m.ora + D2[r.zona.che]!.ricompareSecondi; }
      }
    },
  };
}
