// Nomi, barre della vita e numeri del danno: una sola tela sopra il mondo. Le scritte si dipingono una volta e poi si copiano.
// Si ripulisce solo dove si era disegnato. I nomi non si sovrappongono: vince il più vicino (IN1).
import type { Evento, IdEntita } from '@vaelora/protocol';
import { DATI, gradoFama, MOSTRI, RARITA } from '@vaelora/shared';
import type { VistaMondo } from '../contratti.ts';
import { PIETRA_TROPPO_FORTE, type Ente } from './archivio.ts';
import type { Contesto } from './contesto.ts';
import { aTerra, leggiScale, sopraTesta } from './altezze.ts';
import { haTesto, num, t } from './dom.ts';
import { capoMostrato } from './finestre/cripta.ts';
import { simbolo } from './icone-oggetti.ts';
import { disegnaStendardo } from './stendardo.ts';
import { avversario, COLORE_SQUADRA, conLaFiaccola, haFiaccola, segnoFiamma, segnoSquadra } from '../guerra/squadra.ts';
import { altroRegno, coloreFama, liberaDavvero, titoloFama, modoVero, siPuoColpire } from './modo.ts';
import { creaNumeri } from './numeri.ts';
import { sfuma, tela, type Tela } from './pennello.ts';

const FONT = "'Alegreya Sans',Candara,'Segoe UI',sans-serif", DISTANZA_NOMI = 46, MEMORIA = 400;
/** il nome di un mostro qualunque si legge solo da vicino, metri */ const DA_VICINO = 13, /** chi è già scritto resta fino a poco più in là, così al confine non sfarfalla */ RESTA = 1.5, /** nomi uguali accesi insieme */ UGUALI = 2, /** oltre questi i numeri vecchi svaniscono prima */ TANTI = 6;
/** nella folla si leggono i giocatori più vicini, fino a tanti; con il tasto che mostra tutti i nomi non c'è limite */ const NELLA_FOLLA = 20, /** con tanti giocatori attorno la targhetta diventa di una riga sola: stendardo e sigla accanto al nome; torna intera quando se ne vanno in più di due */ RIGA_SOLA = 8, /** a quanti altri si prova a trovare un posto prima di smettere */ PROVE_FOLLA = 40, /** per quante persone si cerca un posto anche di lato: è la ricerca che costa */ DI_LATO = 6;
/** quanto un nome può spostarsi dal suo in guerra, pixel: più in là sembrerebbe di un altro */ const SPOSTA_GUERRA = 56;
/** nella guerra tra squadre: barra solo dei feriti entro tanti metri, nomi dei più vicini fino a tanti. Chi è di chi lo dicono già i segni a terra */ const FERITI = 14, NOMI_GUERRA = 10;
/** chi porta la fiaccola: il nome sta sopra la fiamma che tiene in mano, metri da terra, e si legge da più lontano */ const SOPRA_FIAMMA = 2.85, LONTANO_FIACCOLA = 88;
/** chi conta davvero ha sempre nome e livello */ const GRANDI = /elite|capo|boss/;
interface Scritta { q: Tela; w: number; h: number }

/** un nome scritto adesso: x, y, largo, alto, di chi */ type Scritto = [number, number, number, number, IdEntita];
export function creaScritte(cx: Contesto) {
  const [q, x] = tela(1, 1); q.className = 'scritte'; cx.radice.append(q);
  let d = 1, sporchi: [number, number, number, number][] = [], W = 0, H = 0;
  const pronte = new Map<string, Scritta>(), numeri = creaNumeri(cx); leggiScale();
  /** da quanto il posto sopra di me è libero */ let mioRiposo = 9;
  /** rettangoli dell'interfaccia dove le scritte non entrano */ let vietati: DOMRect[] = [], /** fumetti accesi: ci può stare vicino solo il nome di chi parla */ parole: [IdEntita, number[]][] = [];

  function dipinta(testo: string, px: number, colori: string[], bordo: string, sotto = '', /** seconda parola della riga piccola, con il suo colore: il titolo della Fama */ titolo = '', tinta = ''): Scritta {
    const chiave = `${testo}|${px}|${colori[0]}${colori[1] ?? ''}|${sotto}|${titolo}${tinta}|${d}`; let s = pronte.get(chiave); if (s) return s;
    if (pronte.size > MEMORIA) for (const k of [...pronte.keys()].slice(0, MEMORIA / 2)) pronte.delete(k);
    const f = `700 ${px}px ${FONT}`; x.font = f; const w1 = x.measureText(testo).width, p2 = px * (titolo ? 0.88 : 0.82); x.font = `500 ${p2}px ${FONT}`; const w0 = sotto ? x.measureText(sotto).width : 0, w2 = w0 + (titolo ? x.measureText('  ' + titolo).width : 0);
    const w = Math.ceil(Math.max(w1, w2) + px * 0.7), h = Math.ceil(px * 1.35 + (sotto ? p2 * 1.1 : 0)), [c, y] = tela(w * d, h * d); y.scale(d, d); y.textAlign = 'center'; y.textBaseline = 'alphabetic'; y.lineJoin = 'round'; const w9 = w;
    const riga = (s: string, a: number, b: number, k: string[], w = w9) => { y.font = b === px ? f : `500 ${b}px ${FONT}`; y.shadowColor = '#000000c0'; y.shadowBlur = 3 * d; y.shadowOffsetY = d; y.strokeStyle = bordo; y.lineWidth = Math.max(3.4, b * 0.17); y.strokeText(s, w / 2, a); y.shadowColor = 'transparent'; y.fillStyle = k.length > 1 ? sfuma(y, 0, a - b * 0.75, 0, a + b * 0.05, ...k) : k[0]; y.fillText(s, w / 2, a); };
    if (sotto) { riga(sotto, p2 * 1.02, p2, ['#e8dcc0'], titolo ? w - w2 + w0 : w); if (titolo) { y.font = `700 ${p2}px ${FONT}`; riga(titolo, p2 * 1.02, p2, [tinta], w + w0 + x.measureText('  ').width); } } riga(testo, h - px * 0.34, px, colori);
    s = { q: c, w, h }; pronte.set(chiave, s); return s;
  }
  /** la targhetta di un giocatore (docs/17.8): in cima stendardo e sigla della Compagnia, poi il titolo della Fama, sotto simbolo del regno, nome e livello; le lame incrociate dicono chi è in Libera */
  function targhetta(e: Ente['e'], px: number, colore: string, titolo: string, tinta: string, /** è della mia Compagnia */ mia = false, /** in piazza: tutto sulla riga del nome */ corta = false, /** porta la fiaccola: una fiamma dopo il livello */ fiamma = false): Scritta {
    const cp = e.compagnia, liv = t('nome.livello', { n: e.livello }), chiave = `g|${e.nome}|${liv}|${px}|${colore}|${titolo}${tinta}|${e.squadra ?? e.regno}${e.libera ? 1 : 0}|${cp ? cp.sigla + cp.stendardo.join() + mia : ''}|${corta}${fiamma}${d}`; let s = pronte.get(chiave); if (s) return s;
    if (pronte.size > MEMORIA) for (const k of [...pronte.keys()].slice(0, MEMORIA / 2)) pronte.delete(k);
    const grande = `700 ${px}px ${FONT}`, p2 = px * 0.88, piccolo = `700 ${p2}px ${FONT}`, /** il titolo: un punto più grande del livello, con il contorno più scuro e spesso */ p3 = px * 0.88 + 1.2, suTitolo = `700 ${p3}px ${FONT}`, lato = px * 1.02, aria = px * 0.26; x.font = grande; const wn = x.measureText(e.nome).width; x.font = piccolo; const wl = x.measureText(liv).width; x.font = suTitolo; const wt = x.measureText(titolo).width, /** la riga della Compagnia: lo stendardo un po' più alto della sigla */ hs = cp ? px * (corta ? 1.12 : 1.3) : 0, ws = hs * 0.8 + aria; x.font = piccolo; const wc = cp ? ws + x.measureText(cp.sigla).width : 0, su = cp && !corta ? hs * 1.04 : 0, davanti = cp && corta ? wc + aria * 1.4 : 0;
    const w1 = davanti + (e.regno ? lato + aria : 0) + wn + aria * 1.2 + wl + (e.libera || fiamma ? aria + lato : 0), w = Math.ceil(Math.max(w1, wt, wc) + px * 0.7), h = Math.ceil(px * 1.35 + (titolo ? p3 * 1.16 : 0) + su), [c, y] = tela(w * d, h * d); y.scale(d, d); y.textBaseline = 'alphabetic'; y.lineJoin = 'round';
    const scrive = (q: string, a: number, b: number, f: string, k: string, bordo = '#0c0a08', spesso = 4) => { y.font = f; y.shadowColor = '#000000d0'; y.shadowBlur = 3 * d; y.shadowOffsetY = d; y.strokeStyle = bordo; y.lineWidth = spesso; y.strokeText(q, a, b); y.shadowColor = 'transparent'; y.fillStyle = k; y.fillText(q, a, b); };
    const figura = (nome: string, a: number, m: { chiaro: string; medio: string; scuro: string }) => { y.shadowColor = '#000'; y.shadowBlur = 2 * d; y.drawImage(simbolo(nome, Math.round(lato * d * 1.5), m), a, h - px * 1.17, lato, lato); y.shadowColor = 'transparent'; };
    if (cp) { const b = disegnaStendardo(cp.stendardo, hs * d), k = hs / b.height, a = corta ? (w - w1) / 2 : (w - wc) / 2, b0 = corta ? h - px * 1.22 : 0; y.imageSmoothingQuality = 'high'; y.drawImage(b, a + (hs * 0.8 - b.width * k) / 2, b0, b.width * k, hs); scrive(cp.sigla, a + ws, corta ? h - px * 0.34 : hs * 0.74, piccolo, mia ? '#9fe08a' : '#e8dcc0'); }
    scrive(titolo, (w - wt) / 2, su + p3 * 1.02, suTitolo, tinta, '#040201', 5.4); let a = (w - w1) / 2 + davanti; const giu = h - px * 0.34;
    if (e.squadra !== undefined) { segnoSquadra(y, e.squadra, a + lato / 2, h - px * 0.62, lato * 0.42); a += lato + aria; } // Le Tre Torri: la forma della squadra al posto del regno
    else if (e.regno) { figura('regno_' + e.regno, a, e.regno === 'umbrar' ? { chiaro: '#ffffff', medio: '#c3b4ff', scuro: '#4b3a90' } : { chiaro: '#fff8d8', medio: '#ffc648', scuro: '#8a5208' }); a += lato + aria; }
    scrive(e.nome, a, giu, grande, colore); a += wn + aria * 1.2; scrive(liv, a, giu, piccolo, '#efe4c8'); a += wl + aria; if (fiamma) segnoFiamma(y, a + lato * 0.46, h - px * 0.66, lato * 0.5); else if (e.libera) figura('modo_libera', a, { chiaro: '#ffe4d8', medio: '#ff6a50', scuro: '#6a1008' });
    s = { q: c, w, h }; pronte.set(chiave, s); return s;
  }
  function metti(s: Scritta, px: number, py: number, k = 1, a = 1) { const w = s.w * k, h = s.h * k; x.globalAlpha = a; x.drawImage(s.q, px, py, w, h); sporchi.push([px, py, w, h]); }
  function barra(px: number, py: number, w: number, v: number, c: [string, string]) {
    x.globalAlpha = 1; const h = 6; x.fillStyle = '#0a0705e6'; x.fillRect(px - 2, py - 2, w + 4, h + 4); x.strokeStyle = '#a98f5e'; x.lineWidth = 1; x.strokeRect(px - 1.5, py - 1.5, w + 3, h + 3);
    x.fillStyle = sfuma(x, 0, py, 0, py + h, c[0], c[1]); x.fillRect(px, py, w * Math.max(0, Math.min(1, v)), h); x.fillStyle = '#ffffff40'; x.fillRect(px, py, w * v, 1.6); sporchi.push([px - 4, py - 4, w + 8, h + 8]);
  }
  const nemicoMio = (e: Ente['e']) => altroRegno(cx, e), pericoloso = (e: Ente['e']) => siPuoColpire(cx, e);
  const delGruppo = (e: Ente['e']) => !!cx.arch.gruppo?.membri.some((g) => g.id === e.id);
  let targhe = new WeakMap<Ente, Pick<Ente['e'], 'nome' | 'livello' | 'regno' | 'titolo' | 'coperto' | 'compagnia'> & { mia: boolean; corta: boolean } & { grado: Ente['e']['fama']; libera: boolean; colore: string; base: number; d: number; s: Scritta }>();
  function nomeDi(n: Ente, scelto: boolean, intero = true, inPiazza = false): Scritta {
    const { e } = n, mio = cx.arch.stato?.livello ?? 1, base = (cx.tocco ? 14 : 16.5) * Math.max(0.9, Math.min(1.25, cx.u)) * cx.imp.testi;
    if (e.tipo === 'bottino') return dipinta(e.nome, base * (e.rarita === 'raro' || e.rarita === 'leggendario' ? 1.12 : 0.92), [e.rarita === 'raro' ? /* a terra il viola degli oggetti rari si perde sul marrone: qui è più chiaro */ '#dcbcff' : RARITA.get(e.rarita ?? 'comune')?.colore ?? '#e6e6e6'], '#000');
    if (e.tipo === 'png') return dipinta(e.nome, base * 1.05, ['#ffe9a0', '#ffd866', '#f0b83a'], '#1c1204');
    if (e.tipo === 'giocatore' && e.squadra !== undefined) { const v = targhe.get(n), colore = COLORE_SQUADRA[e.squadra], fiamma = haFiaccola(e.id); if (v && v.libera === fiamma && v.colore === colore && v.livello === e.livello && v.base === base && v.d === d) return v.s; const s = targhetta({ ...e, compagnia: undefined, libera: false }, base, colore, '', '', false, false, fiamma); targhe.set(n, { nome: e.nome, livello: e.livello, regno: e.regno, titolo: e.titolo, grado: undefined, coperto: undefined, mia: false, corta: false, compagnia: undefined, /* qui vuol dire: con la fiamma accanto */ libera: fiamma, colore, base, d, s }); return s; }
    if (e.tipo === 'giocatore') { const io = e.id === cx.arch.io, amico = !io && delGruppo(e), grado = io ? gradoFama(cx.arch.stato?.fama ?? 0) : e.fama, /** il Mantello del Viandante copre il titolo a tutti, anche a chi lo porta */ coperto = io ? !!cx.arch.stato?.indossato.mantello : e.coperto, riparo = cx.sicuro(n.x, n.z) || cx.prato(n.x, n.z); // azzurro: il mio gruppo e nessun altro; rosso: ci si può colpire; lilla: l'altro regno, ma adesso no
      const libera = io ? !riparo && !!cx.arch.stato && modoVero(cx, cx.arch.stato) === 'libera' : !!e.libera && !riparo && liberaDavvero(cx, e), colore = io ? '#ffffff' : amico ? '#8fe0ff' : pericoloso(e) ? '#ff8c7a' : nemicoMio(e) ? '#d9c4ff' : '#ffffff';
      // finché non cambia niente la targhetta è quella di prima: in piazza sono decine a fotogramma, e solo comporre la chiave per ritrovarla costa
      /* chi si punta, chi può colpire e chi è con me restano interi: di loro serve sapere tutto */ const corta = inPiazza && !io && !scelto && !amico && !pericoloso(e), mia = !!e.compagnia && e.compagnia.id === cx.arch.compagnia?.mia?.id, v = targhe.get(n); if (v && v.compagnia === e.compagnia && v.mia === mia && v.corta === corta && v.nome === e.nome && v.livello === e.livello && v.regno === e.regno && v.titolo === e.titolo && v.grado === grado && v.coperto === coperto && v.libera === libera && v.colore === colore && v.base === base && v.d === d) return v.s;
      const s = targhetta({ ...e, libera }, base, colore, coperto || corta ? '' : titoloFama(e.regno, grado) + (e.titolo && haTesto('titolo.' + e.titolo) ? ' · ' + t('titolo.' + e.titolo) : ''), coloreFama(grado), mia, corta); targhe.set(n, { compagnia: e.compagnia, mia, corta, nome: e.nome, livello: e.livello, regno: e.regno, titolo: e.titolo, grado, coperto, libera, colore, base, d, s }); return s; }
    const dl = e.livello - mio, tipo = MOSTRI.get(e.modello)?.tipo, colore = e.tipo === 'pietra' ? (dl >= PIETRA_TROPPO_FORTE ? '#ff6a50' : '#ffb45a') : dl > 5 ? '#ff6a50' : dl > 2 ? '#ffb070' : dl < -8 ? '#b8b4aa' : '#f4ecd8';
    return dipinta(e.nome, base * (tipo && tipo !== 'normale' ? 1.1 : 0.96) * (scelto ? 1.06 : 1), [colore], '#0c0907', intero ? t('nome.livello', { n: e.livello }) : '');
  }

  const cime = new Map<IdEntita, [number, number, number, number]>(), posto = new Map<IdEntita, number>(), /** da quanto il posto più in basso è libero */ sgombri = new Map<IdEntita, number>(); let accesi = new Set<IdEntita>(), /** di chi si è letto il nome nell'ultimo disegno, se si leggono solo i vicini */ scritti = new Set<IdEntita>(), /** da che parte si è spostato il nome del bersaglio */ lato = 0;
  const NIENTE: Scritta = { q: tela(1, 1)[0], w: 0, h: 0 };
  /** quanto si scrive di un mostro. Bersaglio e grandi: tutto. Nel combattimento gli altri hanno solo la barra; fuori, il nome da vicino. I nomi uguali non si ripetono */
  function quanto(n: Ente, id: IdEntita, scelto: boolean, lotta: boolean, m: number, uguali: Map<string, number>): 'tutto' | 'nome' | 'barra' | 'niente' {
    if (scelto || n.e.tipo !== 'mostro') return 'tutto'; const tipo = MOSTRI.get(n.e.modello)?.tipo ?? 'normale'; if (GRANDI.test(tipo) || n.e.rarita) return 'tutto';
    const gia = uguali.get(n.e.nome) ?? 0, speciale = tipo !== 'normale', vede = speciale ? gia < 1 : !lotta && gia < UGUALI && m < DA_VICINO + (accesi.has(id) ? 1.5 : 0);
    if (vede) { uguali.set(n.e.nome, gia + 1); return speciale ? 'tutto' : 'nome'; } return lotta ? 'barra' : 'niente';
  }
  let nomiOra: Scritto[] = [], /** i giocatori letti nell'ultimo disegno: restano un po' più a lungo, così al confine dei venti non sfarfallano */ persone = new Set<IdEntita>(), /** c'è tanta gente attorno */ piazza = false;
  /** il posto già preso: sinistra, alto, destra, basso, uno in fila all'altro. Sempre lo stesso blocco: si guarda migliaia di volte a fotogramma e non deve creare niente */ let presi = new Float64Array(4 * 256), nPresi = 0;
  const prendi = (a: number, b: number, w: number, h: number) => { if (nPresi + 4 > presi.length) { const piu = new Float64Array(presi.length * 2); piu.set(presi); presi = piu; } presi[nPresi++] = a; presi[nPresi++] = b; presi[nPresi++] = a + w; presi[nPresi++] = b + h; };
  return {
    q,
    misura(w: number, h: number, dpr: number) { d = Math.min(2, Math.max(1, dpr)); W = w; H = h; q.width = Math.round(w * d); q.height = Math.round(h * d); pronte.clear(); numeri.svuota(); targhe = new WeakMap(); },
    vieta(r: DOMRect[]) { vietati = r; }, fumetti(f: [IdEntita, number[]][]) { parole = f; },
    /** dove è finito il nome di qualcuno: x, y, largo, alto */ cima: (id: IdEntita) => cime.get(id),
    /** un segno largo g messo in (a, b) copre il nome di qualcun altro? margine: quanto spazio in più si vuole attorno */ copreNomi: (id: IdEntita, a: number, b: number, g: number, margine = -2) => nomiOra.some((r) => r[4] !== id && a - margine < r[0] + r[2] && a + g + margine > r[0] && b - margine < r[1] + r[3] && b + g + margine > r[1]),
    evento(e: Evento) {
      numeri.evento(e);
    },
    disegna(dt: number, vista: VistaMondo, nascosti: boolean) {
      x.setTransform(d, 0, 0, d, 0, 0); for (const [a, b, w, h] of sporchi) x.clearRect(a - 3, b - 3, w + 6, h + 6); sporchi = [];
      if (nascosti) { numeri.disegna(x, d, W, H, dt, vista, true, vietati, () => {}); return; }
      const io = vista.io; nPresi = 0; for (const r of vietati) prendi(r.x, r.y, r.width, r.height);
      // la mia testa resta libera: nomi, barre e numeri le girano attorno; il nome del bersaglio non sta neanche sopra di me o sul petto, perché sembrerebbe il mio
      const cimaIo = vista.sulloSchermo(cx.arch.io, 1.9), piediIo = vista.sulloSchermo(cx.arch.io, 0), alta = cimaIo && piediIo ? Math.max(24, piediIo.y - cimaIo.y) : 0;
      const capo = capoMostrato(cx);
      const viso: [number, number, number, number] | null = cimaIo && alta ? [cimaIo.x - alta * 0.075, cimaIo.y - 3, alta * 0.15, alta * 0.21 + 3] : null, sopraMe = viso && [viso[0], viso[1] - Math.max(30, alta * 0.4), viso[2], viso[3] + Math.max(30, alta * 0.4) + alta * 0.3]; // fino alla vita
      /** tutto il mio corpo: il nome di chi sta dietro di me non ci finisce sopra, sembrerebbe il mio */ const corpoMio: [number, number, number, number] | null = viso && [cimaIo!.x - alta * 0.16, viso[1], alta * 0.32, piediIo!.y - viso[1]];
      const riservati: (readonly [number, number, number, number])[] = [];
      /* e la fiaccola accesa in mano a qualcuno: nessun nome, nemmeno il mio, le passa sopra */ for (const id of conLaFiaccola()) { const a = vista.sulloSchermo(id, 2.75), su = a && a.y, mx = a && a.x, b = vista.sulloSchermo(id, 1.95); if (su !== null && mx !== null && b && b.y > su) { const m = (b.y - su) / 0.8; riservati.push([mx - m * 0.6, su, m * 1.2, b.y - su]); } }
      for (const r of riservati) prendi(r[0], r[1], r[2], r[3]);
      const fuori = (a: number, b: number, w: number, h: number, r: readonly number[]) => a > r[0] + r[2] || a + w < r[0] || b > r[1] + r[3] || b + h < r[1];
      let deiNumeri: IdEntita = 0;
      /** in guerra: chi si vede sullo schermo, [x, y, largo, alto, chi, distanza]. Un nome non finisce addosso a chi sta davanti al suo; se si sposta, non va addosso a nessuno */ const davanti = [] as number[][]; let suaDistanza = -1;
      const libero = (a: number, b: number, w: number, h: number, fermo = false, spostato = false) => {
        if (suaDistanza >= 0) for (const r of davanti) if (r[4] !== deiNumeri && (r[5] < suaDistanza - 0.3 || spostato) && a + w * 0.2 < r[0] + r[2] && a + w * 0.8 > r[0] && b + h > r[1] - (spostato ? h : 0) && b < r[1] + r[3]) return false;
        if (viso && !fuori(a + 6, b, w - 12, h, deiNumeri === vista.bersaglio || deiNumeri === capo ? sopraMe! : corpoMio!)) return false; const destra = a + w, giu = b + h;
        for (let i = 0; i < nPresi; i += 4) if (a <= presi[i + 2] && destra >= presi[i] && b <= presi[i + 3] && giu >= presi[i + 1]) return false;
        for (let i = 0; i < parole.length; i++) if (parole[i][0] !== deiNumeri && !fuori(a, b, w, h, parole[i][1])) return false;
        return true;
      };
      const nomiQui: Scritto[] = (nomiOra = []); cime.clear(); if (posto.size > 300 || sgombri.size > 300) { posto.clear(); sgombri.clear(); }
      { const quali = cx.nomiTutti ? 'tutti' : cx.imp.nomi, /** docs/17.8: di chi non si legge il nome; resta la barra di chi si sta colpendo */ muto = (id: IdEntita, n: Ente) => quali !== 'tutti' && id !== vista.bersaglio && (quali === 'bersaglio' || Math.hypot(n.x - io.x, n.z - io.z) > DA_VICINO + (scritti.has(id) ? RESTA : 0));
        const fila: [number, number, number, IdEntita, Ente][] = [], distanze = new Map<IdEntita, number>();
        for (const [id, n] of cx.arch.enti) {
          if (id === cx.arch.io || (n.azione === 'morto' && n.e.tipo !== 'giocatore')) continue; const m = Math.hypot(n.x - io.x, n.z - io.z); const porta = haFiaccola(id); if (m > (porta ? LONTANO_FIACCOLA : DISTANZA_NOMI) && id !== vista.bersaglio) continue;
          const inSquadra = n.e.tipo === 'giocatore' && n.e.squadra !== undefined, p = (inSquadra && !porta && vista.cima?.(id, n.azione === 'morto')) || vista.sulloSchermo(id, porta ? SOPRA_FIAMMA : n.azione === 'morto' && n.e.squadra !== undefined ? aTerra(sopraTesta(n.e)) : sopraTesta(n.e)); if (p && inSquadra && n.azione !== 'morto') { const piedi = vista.sulloSchermo(id, 0), alto = piedi ? piedi.y - p.y : 0; if (piedi && alto > 0) davanti.push([(p.x + piedi.x) / 2 - alto * 0.16, p.y, alto * 0.32, alto, id, p.distanza]); } if (p && inSquadra) distanze.set(id, p.distanza); if (p) fila.push([id === vista.bersaglio ? -2000 : porta ? -1600 : /* il capo della sala ha sempre il suo nome sopra la testa */ id === capo ? -1500 : /* chi può colpirmi si legge prima dei mostri */ n.e.tipo === 'giocatore' && pericoloso(n.e) ? p.distanza - 1100 : cx.arch.ora - n.colpitoA < 6 || /* in piazza il mio gruppo prende posto prima degli sconosciuti */ (piazza && n.e.tipo === 'giocatore' && delGruppo(n.e)) ? p.distanza - 1000 : p.distanza - (accesi.has(id) || persone.has(id) ? 1.5 : 0), p.x, p.y, id, n]);
        }
        { let q = 0; for (const f of fila) if (f[4].e.tipo === 'giocatore' && f[1] > 0 && f[1] < W && f[2] > 0 && f[2] < H) q++; piazza = q > (piazza ? RIGA_SOLA - 2 : RIGA_SOLA); }
        const ego = cx.imp.mioNome && cimaIo ? cx.arch.enti.get(cx.arch.io) : undefined;
        if (ego && cimaIo) { const s = nomeDi(ego, false), porto = haFiaccola(cx.arch.io), testa = ((!porto && ego.azione !== 'morto' && vista.cima?.(cx.arch.io, false)) || vista.sulloSchermo(cx.arch.io, porto ? SOPRA_FIAMMA : sopraTesta(ego.e))) ?? cimaIo, b = Math.max(4, testa.y - s.h); let a = testa.x - s.w / 2; // quando c'è un numero lì sopra il mio nome lascia il posto e poi torna piano: chi sono io lo so già
          const mira = vista.bersaglio ?? capo, scelto = mira === undefined ? undefined : cx.arch.enti.get(mira), suoPunto = scelto && vista.sulloSchermo(mira!, sopraTesta(scelto.e)), suoNome = scelto && suoPunto && nomeDi(scelto, true), suo = suoNome && [suoPunto!.x - Math.max(suoNome.w, 98) / 2, suoPunto!.y - suoNome.h - 11, Math.max(suoNome.w, 98), suoNome.h + 11];
          // il nome di chi sto puntando ha la precedenza: il mio si fa un po' di lato, sempre sopra la mia testa; se non basta aspetta
          const via = [0, -0.12, 0.12, -0.24, 0.24, -0.36, 0.36].find((v) => { const k = a + v * s.w; return k > 2 && k + s.w < W - 2 && (!suo || fuori(k - 5, b, s.w + 10, s.h, suo)) && riservati.every((r) => fuori(k, b, s.w, s.h, r)) && vietati.every((r) => fuori(k, b, s.w, s.h, [r.x, r.y, r.width, r.height])); }), libera = via !== undefined; if (via) a += via * s.w; mioRiposo = libera ? mioRiposo + dt : 0;
          if (a > 0 && a + s.w < W && mioRiposo > 0.6) { metti(s, a, b, 1, Math.min(0.96, (mioRiposo - 0.6) * 4)); prendi(a, b, s.w, s.h); nomiQui.push([a, b, s.w, s.h, cx.arch.io]); } }
        fila.sort((a, b) => a[0] - b[0] || a[3] - b[3]); const uguali = new Map<string, number>(), nuovi = new Set<IdEntita>(), letti = new Set<IdEntita>(), gente = new Set<IdEntita>(); let provati = 0, cercati = 0; { const b = vista.bersaglio === null ? undefined : cx.arch.enti.get(vista.bersaglio); if (b) uguali.set(b.e.nome, 1); }
        for (const [ordine, px, py, id, n] of fila) { deiNumeri = id; suaDistanza = n.e.tipo === 'giocatore' && n.e.squadra !== undefined ? distanze.get(id) ?? -1 : -1;
          const scelto = id === vista.bersaglio, /** la fiaccola: il suo nome c'è sempre, anche nella mischia e con i nomi spenti */ porta = haFiaccola(id), inGuerra = !scelto && !porta && !cx.nomiTutti && n.e.tipo === 'giocatore' && n.e.squadra !== undefined, m = scelto ? 0 : ordine < 0 ? ordine + 1000 : ordine, /** in guerra chi è a terra non ha barra: del compagno da rialzare resta il segno della squadra, appena sopra di lui */ steso = n.azione === 'morto' && n.e.squadra !== undefined, daRialzare = steso && inGuerra && !avversario(n.e) && Math.hypot(n.x - io.x, n.z - io.z) < FERITI, conBarra = steso ? false : inGuerra ? n.vita < 1 && Math.hypot(n.x - io.x, n.z - io.z) < FERITI : (n.e.tipo === 'mostro' || n.e.tipo === 'pietra' || (n.e.tipo === 'giocatore' && n.vita < 1)) && (scelto || cx.arch.ora - n.colpitoA < 6 || n.vita < 1), troppi = n.e.tipo === 'giocatore' && !scelto && !porta && !cx.nomiTutti && (gente.size >= (inGuerra ? NOMI_GUERRA : NELLA_FOLLA) || provati >= PROVE_FOLLA) && !delGruppo(n.e), come = troppi || (!porta && muto(id, n)) ? (conBarra ? 'barra' : 'niente') : cx.nomiTutti ? 'tutto' : quanto(n, id, scelto, conBarra, m, uguali), s = come === 'tutto' || come === 'nome' ? nomeDi(n, scelto, come === 'tutto', piazza) : NIENTE, bw = scelto ? 92 : come === 'barra' ? 54 : 70, w = Math.max(s.w, conBarra ? bw + 6 : 0), h = s.h + (conBarra ? 11 : 0);
          if ((come === 'niente' && !daRialzare) || (come === 'barra' && !inGuerra && cx.arch.ora - n.colpitoA >= 6)) continue; /* una barra da sola c'è solo su chi si sta colpendo */ if (come === 'nome') nuovi.add(id);
          if (!scelto && (px < 0 || px > W || py > H - 2 || py < 0)) continue;
          if (n.e.tipo === 'giocatore') provati++;
          if (inGuerra) { // nella mischia i nomi non si mettono in colonna: chi non ha il posto sopra la sua testa, con un po' d'aria attorno, lascia la sola barra se è ferito
            const a = Math.max(4, Math.min(W - w - 4, px - w / 2)), b = Math.max(4, py - h), conNome = s.w > 0 && (steso ? libero(a - 4, b, w + 8, h) : libero(a - 6, b - h * 0.9, w + 12, h * 2.6)), a1 = px - 27, b1 = py - 9; if (!conNome && !((conBarra || daRialzare) && libero(a1 - 17, b1 - 4, 74, 14))) continue;
            const r: [number, number, number, number] = conNome ? [a, b, w, h] : [a1 - 16, b1 - 3, 72, 12]; prendi(...r); nomiQui.push([...r, id]); cime.set(id, r); if (conNome) { gente.add(id); if (quali === 'vicini') letti.add(id); metti(s, a + (w - s.w) / 2, b, 1, Math.min(1, Math.max(0.55, 1.15 - Math.max(0, m) / DISTANZA_NOMI / 1.4))); } if (conBarra) barra(conNome ? a + w / 2 - 27 : a1, conNome ? b + h - 9 : b1, 54, n.vita, pericoloso(n.e) ? ['#f0503c', '#8a1408'] : ['#7fe070', '#2c8a2a']); if (!conNome) { const sx = conBarra ? a1 - 10 : px, r1 = conBarra ? 5.6 : 8; segnoSquadra(x, n.e.squadra!, sx, b1 + 3, r1); sporchi.push([sx - r1 - 4, b1 - r1 - 1, r1 * 2 + 8, r1 * 2 + 8]); } /* senza nome, la forma dice di chi è */ continue;
          }
          // vicino al bordo il nome rientra nello schermo; se il posto è occupato si alza di un gradino, e ci resta finché serve: così non balla
          let a = Math.max(4, Math.min(W - w - 4, px - w / 2)), b = Math.max(4, Math.min(H - h - 4, py - h)); const y0 = b, prima = posto.get(id) ?? 0; let g = -1;
          const giuLibero = prima > 0 && libero(a - 9, y0 - 4, w + 18, h + 4); sgombri.set(id, giuLibero ? (sgombri.get(id) ?? 0) + dt : 0); // quando sotto si libera, dopo un attimo torna al suo posto
          for (const k of (sgombri.get(id)! > 0.35 ? [0, 1, 2] : [prima, 0, 1, 2])) if (y0 - k * h * 0.55 >= 2 && libero(a - (scelto && lato ? 14 : 5), y0 - k * h * 0.55, w + (scelto && lato ? 28 : 10), h, k === prima && posto.has(id))) { g = k; break; }
          if (g >= 0) { posto.set(id, g); b -= g * h * 0.55; if (scelto) lato = 0; }
          else if (scelto && viso && (g = [lato || Math.sign(px - cimaIo!.x) || 1, -lato || Math.sign(cimaIo!.x - px) || -1].map((v) => v > 0 ? viso[0] + viso[2] + 8 : viso[0] - w - 8).find((u) => Math.abs(u - a) < w && u > 4 && u + w < W - 4 && libero(u, y0, w, h, false, true)) ?? -1) >= 0) { posto.delete(id); lato = g > viso[0] ? 1 : -1; a = g; } // dietro di me: accanto alla mia testa, fermo lì
          else { posto.delete(id); const persona = n.e.tipo === 'giocatore' || (n.e.tipo === 'bottino' && /raro|leggendario/.test(n.e.rarita ?? '')); /* una cosa rara caduta accanto a me si legge di lato, non sparisce */ if (ordine >= 0 && !persona) continue; /* una persona vicina a un pulsante ha comunque il suo nome, spostato di lato */ if (!scelto && persona && cx.arch.ora - n.colpitoA >= 6 && !cx.nomiTutti && cercati++ >= DI_LATO) continue; // il bersaglio ha sempre il suo nome e chi è stato appena colpito quasi sempre: si cerca il posto libero più vicino, anche di lato
            let meglio = suaDistanza >= 0 && !porta ? (scelto ? /* il bersaglio può averlo di fianco alla testa */ w / 2 + 50 : SPOSTA_GUERRA) : scelto || porta ? Infinity : persona ? Math.max(64, w * (ordine < 0 ? 1 : 0.75)) : id === capo ? 150 : 64; const m0 = meglio; for (let i = -12; i <= 16; i++) for (let j = -12; j <= 12; j++) { const u = Math.max(4, Math.min(W - w - 4, a + j * w * 0.1)), v = y0 + i * h * 0.2, quanto = Math.abs(u - a) + Math.abs(v - y0) * (i > 0 ? 1.4 : 1) + (scelto && lato && (u - a) * lato <= 0 ? 40 : 0); /* una volta scelto un lato, ci resta */ if (quanto < meglio && v > 2 && v + h < H - 2 && libero(u - 2, v, w + 4, h, false, true) && (!viso || fuori(u + 1, v, w - 2, h, viso))) { meglio = quanto; b = v; g = u; } } if (meglio < m0) { if (scelto) lato = Math.sign(g - a); a = g; } else if ((!scelto && !porta) || id === capo || (suaDistanza >= 0 && !porta)) continue; /* in guerra il bersaglio ha già il bordo e la barra in alto: meglio senza nome che sopra un altro */ /* il nome del capo è già nella sua barra in alto: piuttosto che sotto i riquadri, non c'è */ }
          const giu = b + h, mezzoX = a + w / 2; prendi(a, b, w, h); nomiQui.push([a, b, w, h, id]); if (s.w && n.e.tipo === 'giocatore') gente.add(id); cime.set(id, [a, b, w, h]);
          if (s.w && quali === 'vicini') letti.add(id); if (s.w) metti(s, mezzoX - s.w / 2, b, 1, scelto ? 1 : come === 'nome' ? Math.max(0.15, Math.min(1, (DA_VICINO + 1.5 - m) / 3)) : Math.min(1, Math.max(0.55, 1.15 - Math.max(0, m) / DISTANZA_NOMI / 1.4))); if (conBarra) barra(mezzoX - bw / 2, giu - 9, bw, n.vita, n.e.tipo === 'giocatore' && (delGruppo(n.e) || !pericoloso(n.e)) ? ['#7fe070', '#2c8a2a'] : n.e.tipo === 'pietra' ? ['#ffb45a', '#a04a10'] : ['#f0503c', '#8a1408']);
        }
        accesi = nuovi; scritti = letti; persone = gente;
      }
      // il mio nome, sempre sopra di me: gli altri nomi gli girano attorno, i numeri non lo coprono
      // i numeri vengono per ultimi e stanno davanti a tutto: un colpo si legge sempre (numeri.ts)
      numeri.disegna(x, d, W, H, dt, vista, false, vietati, (a, b, w, h) => { sporchi.push([a, b, w, h]); }, { nomi: nomiQui, viso, suo: (id) => cime.get(id) });
      x.globalAlpha = 1;
    },
  };
}
export type Scritte = ReturnType<typeof creaScritte>;
