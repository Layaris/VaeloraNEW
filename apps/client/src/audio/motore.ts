// Motore: dispensa dei suoni cotti, voci con posizione, gruppi, riverbero, compressore e tetto. Funziona su AudioContext e OfflineAudioContext.
import { creaCaso } from '@vaelora/shared';
import type { Parte } from './colpi.ts';
import { BRANI, FRASI, STRATI, type Brano, type Nota, type Strato } from './musica.ts';
import { PERCUSSIONI, RICETTE, STRUMENTI } from './ricette.ts';
import { filtro, inviluppo, rumore, SR, type Suono } from './sintesi.ts';

export type Punto = { x: number; y: number; z: number };
export type Gruppo = 'effetti' | 'musica' | 'ambiente';
/** metri entro cui un suono è pieno, e portata normale (docs/23.7) */
const VICINO = 4, PORTATA = 45;
const COPIE = 3, FINESTRA_COPIE = 0.1, ABBASSA_DB = 0.5, ABBASSA_SEC = 0.4;
/** quanto prima si scrivono le note: copre un fotogramma lento */
const ANTICIPO = 0.35;

export interface Voce { id: string; /** una sola per i suoni semplici, una per strato nei colpi composti */ fonti: AudioBufferSourceNode[]; vol: GainNode; lato: StereoPannerNode; sordo: BiquadFilterNode; dove?: Punto; base: number; priorita: number; portata: number; continuo: boolean; quando: number }
export interface Continuo { muovi(dove?: Punto): void; volume(v: number, sec?: number): void; tono(r: number): void; ferma(sec?: number): void }

export function creaMotore(ctx: BaseAudioContext, opz: { vociMassime?: number; caso?: () => number } = {}) {
  const caso = opz.caso ?? Math.random, massimo = opz.vociMassime ?? 48;
  const dispensa = new Map<string, AudioBuffer[]>(), voci = new Set<Voce>(), recenti = new Map<string, number[]>(), ultima = new Map<string, number>();
  let orecchio = { x: 0, y: 0, z: 0, dir: 0 };
  const nodo = (v: number, a: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(a); return g; };

  // uscita: compressore dolce, poi un tetto che non può superare 1
  const tetto = ctx.createWaveShaper(); const n = 2049, curva = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); curva[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)); }
  tetto.curve = curva; tetto.connect(ctx.destination);
  const compressore = ctx.createDynamicsCompressor(); compressore.threshold.value = -15; compressore.ratio.value = 2.8; compressore.knee.value = 10; compressore.attack.value = 0.014; compressore.release.value = 0.15; // lascia passare i primi 14 ms: è lì che un colpo fa male
  const uscita = nodo(0.95, tetto); compressore.connect(uscita);
  const generale = nodo(1, compressore);
  /** in mischia musica, luogo e suoni degli altri lasciano libere le frequenze di mezzo, dove si riconosce un colpo */ const scava = (a: AudioNode) => { const f = ctx.createBiquadFilter(); f.type = 'peaking'; f.frequency.value = 900; f.Q.value = 0.45; f.gain.value = 0; f.connect(a); return f; };
  const cavoFondo = scava(generale), abbassa = nodo(1, cavoFondo); // si abbassa quando arriva un pericolo
  const gruppi: Record<Gruppo, GainNode> = { effetti: nodo(1, generale), musica: nodo(1, abbassa), ambiente: nodo(1, abbassa) };
  const cavoAltri = scava(gruppi.effetti), effettiMinori = nodo(1, cavoAltri);
  // riverbero del luogo: risposta fatta da noi con rumore che si spegne
  const eco = ctx.createConvolver(); {
    const c = creaCaso(77), sr = ctx.sampleRate, b = ctx.createBuffer(2, Math.floor(sr * 1.68), sr); // il riverbero vuole la frequenza del contesto
    for (const ch of [0, 1]) { const r = inviluppo(filtro(rumore(1.7, c), 'basso', (t) => 5200 * Math.exp(-t * 1.6) + 500, 0.6), [[0, 0], [0.012, 1], [1.7, 0]]), d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) { const x = (i * SR) / sr, k = Math.floor(x); d[i] = r[k] + (r[k + 1] - r[k]) * (x - k); } }
    eco.buffer = b;
  }
  const riverbero = nodo(0.5, generale); eco.connect(riverbero);
  const ecoMusica = nodo(0.5, eco), ecoEffetti = nodo(1.2, eco); 
  const filtroMusica = ctx.createBiquadFilter(); filtroMusica.type = 'lowpass'; filtroMusica.frequency.value = 15000; filtroMusica.Q.value = 0.4; filtroMusica.connect(gruppi.musica); gruppi.musica.connect(ecoMusica); // dopo il volume: a musica spenta non resta la sua eco

  function riponi(id: string, v: number, s: Suono) {
    const b = ctx.createBuffer(1, s.length, SR); b.copyToChannel(s as Float32Array<ArrayBuffer>, 0);
    const l = dispensa.get(id); if (l) l[v] = b; else { const m: AudioBuffer[] = []; m[v] = b; dispensa.set(id, m); }
  }
  function posto(dove: Punto | undefined, portata: number) {
    if (!dove) return { vol: 1, lato: 0, taglio: 15000 };
    const dx = dove.x - orecchio.x, dy = dove.y - orecchio.y, dz = dove.z - orecchio.z, d = Math.hypot(dx, dy, dz);
    const u = Math.min(1, Math.max(0, (d - VICINO) / (portata - VICINO)));
    const destra = d > 0.01 ? (-Math.cos(orecchio.dir) * dx + Math.sin(orecchio.dir) * dz) / d : 0;
    return { vol: (1 - u) ** 2, lato: destra * 0.75 * Math.min(1, d / 3), taglio: 15000 * (1 - u) ** 1.6 + 700 };
  }
  function pulisci(v: Voce) { voci.delete(v); for (const f of v.fonti) f.disconnect(); v.sordo.disconnect(); v.vol.disconnect(); v.lato.disconnect(); }
  /** toglie la voce meno importante e più lontana; false se quella nuova conta meno di tutte */
  function posto1(priorita: number, vol: number): boolean {
    if (voci.size < massimo) return true;
    let peggio: Voce | null = null;
    for (const v of voci) if (!v.continuo && (!peggio || v.priorita > peggio.priorita || (v.priorita === peggio.priorita && v.vol.gain.value < peggio.vol.gain.value))) peggio = v;
    if (!peggio || peggio.priorita < priorita || (peggio.priorita === priorita && peggio.vol.gain.value > vol)) return false;
    const p = peggio; p.vol.gain.setTargetAtTime(0, ctx.currentTime, 0.008); for (const f of p.fonti) f.stop(ctx.currentTime + 0.05); voci.delete(p); return true;
  }
  /** mai la stessa variante due volte di fila */
  function scegli(id: string, pronti: AudioBuffer[]) { let v = Math.floor(caso() * pronti.length); if (pronti.length > 1 && v === ultima.get(id)) v = (v + 1 + Math.floor(caso() * (pronti.length - 1))) % pronti.length; ultima.set(id, v); return pronti[v]; }
  /** un suono fatto di strati mescolati adesso: una voce sola (un posto, una distanza, un riverbero), tante registrazioni corte sotto. I tempi sono dal contatto; quello che dovrebbe essere già cominciato si prende a metà, così il contatto non scivola mai in ritardo */
  function componi(nome: string, parti: Parte[], dove: Punto | undefined, volume: number, o: { ritardo?: number; tono?: number; priorita?: 1 | 2 | 3 | 4; eco?: number; portata?: number } = {}): Voce | null {
    const ora = ctx.currentTime, inizio = ora + (o.ritardo ?? 0), portata = o.portata ?? PORTATA, p = posto(dove, portata), priorita = o.priorita ?? 1; if (!(volume > 0) || p.vol < 0.004 || !posto1(priorita, p.vol * volume)) return null;
    const sordo = ctx.createBiquadFilter(), vol = ctx.createGain(), lato = ctx.createStereoPanner(), fonti: AudioBufferSourceNode[] = []; sordo.type = 'lowpass'; sordo.frequency.value = p.taglio; sordo.Q.value = 0.3; lato.pan.value = p.lato; const base = volume * (0.9 + caso() * 0.2); vol.gain.value = base * p.vol;
    for (const [id, v, t = 0, tono = 1, resta] of parti) {
      const pronti = dispensa.get(id)?.filter(Boolean); if (!pronti?.length) continue; const f = ctx.createBufferSource(), g = ctx.createGain(), giri = tono * (o.tono ?? 1) * (0.94 + caso() * 0.12), forte = v * (0.84 + caso() * 0.32); f.buffer = scegli(id, pronti); f.playbackRate.value = giri; f.connect(g).connect(sordo);
      const q = inizio + t; if (q >= ora) { g.gain.value = forte; f.start(q); } else { const salta = (ora - q) * giri; if (salta > f.buffer.duration - 0.03) { f.disconnect(); continue; } g.gain.setValueAtTime(0, ora); g.gain.linearRampToValueAtTime(forte, ora + 0.008); f.start(ora, salta); }
      if (resta) { const z = Math.max(ora + 0.01, q) + resta; g.gain.setTargetAtTime(0, z, 0.16); f.stop(z + 0.9); }
      fonti.push(f);
    }
    if (!fonti.length) return null; sordo.connect(vol).connect(lato).connect(priorita === 1 ? gruppi.effetti : effettiMinori); lato.connect(nodo((o.eco ?? 0.1) + (dove ? 0.25 * (1 - p.vol) : 0), ecoEffetti));
    const voce: Voce = { id: nome, fonti, vol, lato, sordo, dove: dove && { ...dove }, base, priorita, portata, continuo: false, quando: inizio }; voci.add(voce); let vive = fonti.length; for (const f of fonti) f.onended = () => { if (--vive <= 0) pulisci(voce); }; return voce;
  }
  /** fa largo: musica, luogo e suoni degli altri scendono un attimo, così il colpo si sente anche in mezzo ai tamburi. tra: secondi da adesso al contatto; se si sa prima, il fondo comincia a scendere prima, piano, e il colpo cade nel vuoto */
  let largoFino = -1, largoQuanto = 1; function largo(quanto: number, sec: number, tra = 0) {
    const ora = ctx.currentTime, t = ora + Math.max(0, tra - 0.13); if (t < largoFino && quanto >= largoQuanto) return; largoFino = ora + tra + sec * 0.6; largoQuanto = quanto;
    for (const [g, k] of [[abbassa.gain, quanto], [effettiMinori.gain, 1 - (1 - quanto) * 0.85]] as const) { g.cancelScheduledValues(ora); g.setTargetAtTime(k, t, tra > 0 ? 0.03 : 0.012); g.setTargetAtTime(1, ora + tra + sec, 0.2); }
  }
  /** si combatte: il fondo si fa da parte per tutta la lotta, non solo sul colpo, così non pompa */
  let inMischia = false; function mischia(si: boolean) { if (si === inMischia) return; inMischia = si; const t = ctx.currentTime, tau = si ? 0.12 : 1.4; cavoFondo.gain.setTargetAtTime(si ? -7 : 0, t, tau); cavoAltri.gain.setTargetAtTime(si ? -4 : 0, t, tau); }
  function avvia(id: string, dove: Punto | undefined, volume: number, opz2: { ritardo?: number; tono?: number; gruppo?: Gruppo; continuo?: boolean } = {}): Voce | null {
    const ric = RICETTE[id], pronti = dispensa.get(id)?.filter(Boolean); if (!ric || !pronti?.length || !(volume > 0)) return null;
    const ora = ctx.currentTime, ritardo = opz2.ritardo ?? 0, quando = ora + Math.max(0, ritardo), portata = ric.portata ?? PORTATA, p = posto(dove, portata);
    if (!opz2.continuo) {
      if (p.vol < 0.004) return null;
      const r = (recenti.get(id) ?? []).filter((t) => Math.abs(t - quando) < FINESTRA_COPIE); if (r.length >= COPIE) return null; r.push(quando); recenti.set(id, r);
      if (!posto1(ric.priorita, p.vol * volume * ric.vol)) return null;
    }
    const fonte = ctx.createBufferSource(); fonte.buffer = scegli(id, pronti);
    fonte.playbackRate.value = (opz2.tono ?? 1) * (opz2.continuo || pronti.length === 1 ? 1 : 0.94 + caso() * 0.12);
    const sordo = ctx.createBiquadFilter(); sordo.type = 'lowpass'; sordo.frequency.value = p.taglio; sordo.Q.value = 0.3;
    const vol = ctx.createGain(), lato = ctx.createStereoPanner(); lato.pan.value = p.lato;
    const base = volume * ric.vol * (opz2.continuo ? 1 : 0.85 + caso() * 0.3); vol.gain.value = opz2.continuo ? 0 : base * p.vol;
    fonte.connect(sordo).connect(vol).connect(lato).connect(opz2.gruppo ? gruppi[opz2.gruppo] : ric.priorita === 1 ? gruppi.effetti : effettiMinori);
    // da lontano arriva più riverbero che suono diretto
    const bagnato = (ric.eco ?? 0.12) + (dove ? 0.25 * (1 - p.vol) : 0); if (!opz2.continuo) { const e = nodo(bagnato, ecoEffetti); lato.connect(e); }
    const voce: Voce = { id, fonti: [fonte], vol, lato, sordo, dove: dove && { ...dove }, base, priorita: ric.priorita, portata, continuo: !!opz2.continuo, quando };
    voci.add(voce); fonte.onended = () => pulisci(voce);
    if (opz2.continuo) { fonte.loop = true; fonte.start(quando, caso() * fonte.buffer!.duration); } else if (ritardo < 0) { const salta = -ritardo * fonte.playbackRate.value; if (salta > fonte.buffer!.duration - 0.05) { pulisci(voce); return null; } vol.gain.setValueAtTime(0, ora); vol.gain.linearRampToValueAtTime(base * p.vol, ora + 0.008); fonte.start(ora, salta); } else fonte.start(quando);
    return voce;
  }

  // ---------------------------------------------------------------- musica
  /** le frasi dei momenti importanti passano davanti: intanto il brano si fa da parte */ const sottoFrase = nodo(1, filtroMusica), davanti = nodo(1, gruppi.musica);
  const strati = Object.fromEntries(STRATI.map((s) => [s, nodo(s === 'base' || s === 'melodia' ? 1 : 0, sottoFrase)])) as Record<Strato, GainNode>;
  const aperto: Record<Strato, number> = { base: 1, melodia: 1, ritmo: 0, pericolo: 0 };
  const suonando = new Set<{ f: AudioBufferSourceNode; g: GainNode; fine: number }>();
  let finita = -1; let brano: Brano | null = null, battuta = 0, giro = 0, prossima = 0;
  function nota(x: Nota, t: number, secBattito: number, dove: GainNode = strati[x.strato], ricorda = true) {
    let id = `mu_${x.con}`, tono = 1;
    if (x.semi !== undefined) { const note = STRUMENTI[x.con].note, vicina = note.reduce((a, b) => (Math.abs(b - x.semi!) < Math.abs(a - x.semi!) ? b : a)); id += `_${vicina}`; tono = 2 ** ((x.semi - vicina) / 12); }
    else if (!PERCUSSIONI[x.con]) return;
    const b = dispensa.get(id)?.filter(Boolean); if (!b?.length) return;
    const f = ctx.createBufferSource(); f.buffer = b[Math.floor(caso() * b.length)]; f.playbackRate.value = tono;
    const g = ctx.createGain(), l = ctx.createStereoPanner(); l.pan.value = x.lato ?? 0;
    const dur = x.semi === undefined ? 9 : x.dur * secBattito, molle = ['flauto', 'archi', 'voci', 'erhu', 'bambu'].includes(x.con) ? 0.09 : 0.2, fine = Math.min(t + dur + molle * 5, t + f.buffer.duration / tono);
    g.gain.setValueAtTime(x.vol, t); if (t + dur < fine) g.gain.setTargetAtTime(0, t + dur, molle);
    f.connect(g).connect(l).connect(dove); f.start(t); f.stop(fine);
    const v = { f, g, fine }; if (ricorda) suonando.add(v); f.onended = () => { suonando.delete(v); f.disconnect(); g.disconnect(); l.disconnect(); };
  }
  /** scrive le battute fino a "fino" (secondi del contesto) */
  function scrivi(fino: number) {
    while (brano && prossima < fino) {
      const b = 60 / brano.bpm; if (prossima >= ctx.currentTime - 0.05) for (const x of brano.battuta(battuta, giro)) if (aperto[x.strato] > 0) nota(x, prossima + x.t * b, b);
      prossima += 4 * b; if (++battuta >= brano.battute) { battuta = 0; giro++; }
    }
  }
  return {
    /** tutto mescolato in un canale solo, che poi esce uguale da destra e da sinistra */ mono(si: boolean) { const n = si ? 1 : 2; if (uscita.channelCount !== n || uscita.channelCountMode !== 'explicit') { uscita.channelCount = n; uscita.channelCountMode = 'explicit'; } },
    ctx, voci, dispensa, gruppi, /** la eco dei colpi segue il volume degli effetti */ ecoEffetti, generale, riponi, filtroMusica, suonando,
    ha: (id: string) => !!dispensa.get(id)?.some(Boolean),
    ascolta(o: Punto & { dir: number }) {
      orecchio = o; const t = ctx.currentTime;
      for (const v of voci) if (v.dove && !v.continuo && v.fonti[0].buffer!.duration > 0.9) { const p = posto(v.dove, v.portata); v.vol.gain.setTargetAtTime(v.base * p.vol, t, 0.06); v.lato.pan.setTargetAtTime(p.lato, t, 0.06); v.sordo.frequency.setTargetAtTime(p.taglio, t, 0.06); }
    },
    componi, largo, mischia,
    /** il fendente si ferma nella carne: quel che resta dell'aria si abbassa in un lampo e lascia scoperto il contatto */
    copri(v: Voce | null, quanto = 0.25) { if (v && voci.has(v)) v.vol.gain.setTargetAtTime(v.vol.gain.value * quanto, ctx.currentTime, 0.012); },
    suona(id: string, dove?: Punto, volume = 1, ritardo = 0, tono = 1) {
      const v = avvia(id, dove, volume, { ritardo, tono }); if (!v) return false;
      if (id === 'pericolo') { const t = ctx.currentTime + ritardo; for (const g of [abbassa.gain, effettiMinori.gain]) { g.setTargetAtTime(ABBASSA_DB, t, 0.02); g.setTargetAtTime(1, t + ABBASSA_SEC, 0.15); } }
      return true;
    },
    continuo(id: string, dove?: Punto, volume = 1, gruppo: Gruppo = 'effetti'): Continuo | null {
      const v = avvia(id, dove, 1, { continuo: true, gruppo }); if (!v) return null; let forza = volume;
      const metti = (sec: number) => { const p = posto(v.dove, v.portata), t = ctx.currentTime; v.vol.gain.setTargetAtTime(v.base * forza * p.vol, t, sec); v.lato.pan.setTargetAtTime(p.lato, t, 0.08); v.sordo.frequency.setTargetAtTime(p.taglio, t, 0.08); };
      metti(0.6);
      return { muovi(d) { if (d) v.dove = { ...d }; metti(0.1); }, volume(x, sec = 0.8) { forza = x; metti(sec / 3); }, tono(r) { v.fonti[0].playbackRate.setTargetAtTime(r, ctx.currentTime, 0.4); }, ferma(sec = 1) { v.vol.gain.setTargetAtTime(0, ctx.currentTime, sec / 4); v.fonti[0].stop(ctx.currentTime + sec * 1.3); } };
    },
    musica: {
      suona(nome: string | null, tra = 0.1) { // cambia brano: le note già scritte si spengono in fretta
        const b = nome ? (BRANI[nome] ?? null) : null; if (b === brano) return;
        for (const v of suonando) { v.g.gain.cancelScheduledValues(ctx.currentTime); v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.5); v.f.stop(ctx.currentTime + 2.5); }
        brano = b; battuta = giro = 0; prossima = ctx.currentTime + tra;
      },
      get attiva() { return !!brano; }, get giri() { return giro; },
      strato(s: Strato, v: number, sec = 3) { if (aperto[s] === v) return; aperto[s] = v; strati[s].gain.setTargetAtTime(v, ctx.currentTime, sec / 3); },
      scrivi: (fino = ctx.currentTime + ANTICIPO) => scrivi(fino),
      /** una frase dei momenti da ricordare (livello, +9, Pietra rotta, raro). Falso se gli strumenti non sono ancora arrivati */
      frase(nome: string, ritardo = 0, volume = 1): boolean {
        const q = FRASI[nome]; if (!q || !dispensa.get('mu_tamburone')?.some(Boolean) || ctx.currentTime + ritardo < finita) return false; const t = ctx.currentTime + ritardo + 0.03, b = 60 / q.bpm; finita = t + q.sec * 0.7; davanti.gain.setValueAtTime(1.15 * volume, t);
        for (const x of q.note) nota(x, t + x.t * b, b, davanti, false); sottoFrase.gain.setTargetAtTime(0.1, t - 0.02, 0.12); sottoFrase.gain.setTargetAtTime(1, t + q.sec, 0.9); return true;
      },
      /** dopo una pausa dell'app si riparte dalla battuta dopo, senza rincorrere */
      riallinea() { if (prossima < ctx.currentTime) prossima = ctx.currentTime + 0.1; },
    },
  };
}
export type Motore = ReturnType<typeof creaMotore>;
