// LE LEGGI dal livello 30 in su. Stessa forma di leggi.ts: una voce per pietra, tutto quello che ricorda sta in c.lavoro.
import type { Entita, IdEntita } from '../nucleo.ts';
import { mente } from '../mostri/index.ts';
import { dist } from '../mostri/comune.ts';
import type { Contesto, Legge } from './leggi.ts';

const RAGGIO = 24;
const FERRO = { soglie: [0.7, 0.35], colpi: 25, sec: 10 }, TUONO = { ogni: 6, raggio: 3, avviso: 1.6, vicini: 0.6 }, SALE = { raggio: 6, passo: 0.1, massimo: 0.6 };
const VELENO = { pozze: 3, corsa: 1.6, raggio: 2.2 }, BRINA = { ogni: 1, giro: 0.45, raggio: 10, angolo: 0.75 }, TORMENTA = { ogni: 12, avviso: 1.5, raggio: 11, spinta: 7 };
const MAGMA = { soglia: 0.25, sec: 20, raggio: 12 }, NUBE = 18, SUSSURRI = { entro: 6, abilita: 3, mana: 0.25 }, RADICI = { ogni: 14, sec: 6, aiuto: 2.5, tempo: 1 };
const CREMISI = { ogni: 16, sec: 8 }, LUNA = { piena: 10, nuova: 5 }, ECLISSE = { ogni: 8, avviso: 2, vicino: 7, lontano: 9 };

/** vero una volta ogni tanti secondi; la prima dopo metà attesa */
function scocca(c: Contesto, nome: string, ogni: number): boolean {
  if (c.m.ora < (c.lavoro[nome] ??= c.m.ora + ogni / 2)) return false;
  c.lavoro[nome] = c.m.ora + ogni; return true;
}
/** cosa si vede sulla pietra: un effetto che si accende e si spegne */
function segno(c: Contesto, id: string, acceso: boolean): void {
  const C = c.m.s.combattimento; if (C.ha(c.e, id) === acceso) return;
  if (acceso) C.effetto(c.e, { id, durata: 3600, da: c.e }); else C.togliEffetto(c.e, id);
}
const colpisci = (c: Contesto, g: Entita, coeff: number, mossa: string) => c.m.s.combattimento.infliggi(c.e, g, { coeff, tipo: 'abilita', mossa });

export const LEGGI_ALTE: Record<string, Legge> = {
  /** al 70% e al 35% si chiude in un guscio: si rompe con 25 colpi in 10 secondi. Se non ci si riesce si apre da solo, ma esce un altro gruppo */
  ferro: {
    passo(c) {
      const w = c.lavoro, n = w.gusci ?? 0;
      if (w.guscio === undefined) {
        if (n >= FERRO.soglie.length || c.e.vita / c.e.vitaMax > FERRO.soglie[n]!) return;
        w.gusci = n + 1; w.guscio = c.m.ora; w.colpi = 0; segno(c, 'guscio', true);
        c.e.difende = (da) => { if (da.g && c.m.ora > w.guscio) { w.colpi++; c.colpitaA = c.m.ora; } return 0; }; return;
      }
      const rotto = w.colpi >= FERRO.colpi; if (!rotto && c.m.ora - w.guscio < FERRO.sec) return;
      delete w.guscio; c.e.difende = undefined; segno(c, 'guscio', false); if (!rotto) c.gruppo();
    },
  },
  /** fulmini annunciati sui giocatori: più compagni nel cerchio, più male a tutti */
  tuono: {
    passo(c) {
      if (scocca(c, 'fulmini', TUONO.ogni)) for (const g of c.attorno(RAGGIO).slice(0, 8)) c.m.s.combattimento.pericolo(c.e, { tipo: 'cerchio', raggio: TUONO.raggio }, g.x, g.z, 0, TUONO.avviso, (presi) => { for (const p of presi) colpisci(c, p, 1.5 * (1 + TUONO.vicini * (presi.length - 1)), 'fulmine'); });
    },
  },
  /** quando scende sotto il 50% i due regni la vedono sulla mappa */
  confine: {
    passo(c) {
      if (c.lavoro.svelata || c.e.vita / c.e.vitaMax > 0.5) return; c.lavoro.svelata = true;
      segno(c, 'svelata', true); c.m.manda({ t: 'annuncio', chiave: 'pietra.confine', valori: { x: Math.round(c.e.x), z: Math.round(c.e.z) } }, 'tutti');
    },
  },
  /** il sale rallenta chi le sta vicino: si entra e si esce */
  sale: {
    passo(c) {
      if (c.m.passo % 20) return; const quanto: Map<IdEntita, number> = (c.lavoro.sale ??= new Map()), dentro = c.attorno(SALE.raggio);
      for (const g of dentro) { const q = Math.min(SALE.massimo, (quanto.get(g.id) ?? 0) + SALE.passo); quanto.set(g.id, q); c.m.s.combattimento.effetto(g, { id: 'sale', durata: 2, valore: q, stat: { corsa: -q }, da: c.e }); }
      for (const [id, q] of quanto) if (!dentro.some((g) => g.id === id)) { if (q <= SALE.passo * 2) quanto.delete(id); else quanto.set(id, q - SALE.passo * 2); }
    },
  },
  /** pozze che si muovono verso chi ha più vita */
  veleno: {
    passo(c) {
      if (c.m.passo % 20) return; const qui = c.attorno(RAGGIO), w = c.lavoro;
      const pozze: { x: number; z: number }[] = (w.pozze ??= Array.from({ length: VELENO.pozze }, (_, i) => ({ x: c.e.x + Math.sin(i * 2.1) * 5, z: c.e.z + Math.cos(i * 2.1) * 5 })));
      const preda = qui.reduce<Entita | null>((a, b) => (!a || b.vita > a.vita ? b : a), null); if (!preda) return;
      pozze.forEach((p, i) => {
        // puntano a tre lati diversi della preda: non diventano una sola
        const tx = preda.x + Math.sin(i * 2.1) * 1.5, tz = preda.z + Math.cos(i * 2.1) * 1.5, d = Math.hypot(tx - p.x, tz - p.z), k = Math.min(1, VELENO.corsa / (d || 1)); p.x += (tx - p.x) * k; p.z += (tz - p.z) * k;
        c.m.s.combattimento.pericolo(c.e, { tipo: 'cerchio', raggio: VELENO.raggio }, p.x, p.z, 0, 1, (presi) => { for (const g of presi) c.m.s.combattimento.effetto(g, { id: 'veleno', durata: 2, valore: Math.round(c.e.attacco * 0.35), da: c.e }); });
      });
    },
  },
  /** soffia un cono gelido che gira lentamente */
  brina: {
    passo(c) {
      if (!scocca(c, 'soffio', BRINA.ogni)) return; const dir = (c.lavoro.dir = (c.lavoro.dir ?? 0) + BRINA.giro);
      c.m.s.combattimento.pericolo(c.e, { tipo: 'cono', raggio: BRINA.raggio, angolo: BRINA.angolo }, c.e.x, c.e.z, Math.atan2(Math.sin(dir), Math.cos(dir)), 0.9, (presi) => { for (const g of presi) if (colpisci(c, g, 0.8, 'soffio') && !g.morto) c.m.s.combattimento.effetto(g, { id: 'rallentamento', durata: 2, valore: 0.35, da: c.e }); });
    },
  },
  /** spinge fuori ogni 12 secondi: chi sta usando un'abilità resta ancorato */
  tormenta: {
    passo(c) {
      if (scocca(c, 'raffica', TORMENTA.ogni)) c.m.s.combattimento.pericolo(c.e, { tipo: 'cerchio', raggio: TORMENTA.raggio }, c.e.x, c.e.z, 0, TORMENTA.avviso, (presi) => { for (const g of presi) if (g.azione !== 'abilita') c.spingi(g, TORMENTA.spinta); });
    },
  },
  /** al 25% diventa instabile: 20 secondi per finirla, poi esplode e il bottino si dimezza */
  magma: {
    passo(c) {
      const w = c.lavoro; if (w.instabile === undefined) { if (c.e.vita / c.e.vitaMax > MAGMA.soglia) return; w.instabile = c.m.ora; segno(c, 'instabile', true); c.m.manda({ t: 'annuncio', chiave: 'pietra.instabile', valori: { secondi: MAGMA.sec } }, { vicino: { x: c.e.x, z: c.e.z } }); }
      if (c.m.ora - w.instabile < MAGMA.sec || w.meta) return;
      w.meta = true; for (const g of c.attorno(MAGMA.raggio)) colpisci(c, g, 3, 'esplosione');
      let chi: Entita | undefined, max = 0; for (const [id, d] of c.e.p!.danni) { const g = c.m.giocatori.get(id); if (g && !g.morto && d > max) { max = d; chi = g; } }
      if (chi) c.m.s.combattimento.infliggi(chi, c.e, { coeff: 0, tipo: 'normale', fisso: c.e.vita }); else c.spegni();
    },
  },
  /** una nube copre la vista: si combatte seguendo i suoni (il client oscura chi ha 'nube') */
  cenere: { passo(c) { if (c.m.passo % 20 === 0) for (const g of c.attorno(NUBE)) c.m.s.combattimento.effetto(g, { id: 'nube', durata: 1.6, da: c.e }); } },
  /** ruba mana a chi usa troppe abilità di fila */
  sussurri: {
    passo(c) {
      const usate: Map<IdEntita, { fino: number; ore: number[] }> = (c.lavoro.usate ??= new Map());
      for (const g of c.attorno(RAGGIO)) {
        let u = usate.get(g.id); if (!u) usate.set(g.id, (u = { fino: 0, ore: [] }));
        if (g.azione !== 'abilita' || g.azioneFinoA === u.fino) continue;
        u.fino = g.azioneFinoA; u.ore = u.ore.filter((o) => c.m.ora - o < SUSSURRI.entro); u.ore.push(c.m.ora); if (u.ore.length < SUSSURRI.abilita) continue;
        u.ore = []; const st = g.g!.stato; st.mana = Math.max(0, Math.round(st.mana - st.manaMax * SUSSURRI.mana)); c.m.sporca(g, 'mana'); c.m.s.combattimento.effetto(g, { id: 'sussurri', durata: 2, da: c.e });
      }
    },
  },
  /** cattura un giocatore: i compagni hanno 6 secondi per liberarlo standogli accanto un secondo; da soli ci si libera con la schivata */
  radici: {
    passo(c) {
      const w = c.lavoro, C = c.m.s.combattimento, preso = w.preso as { g: Entita; da: number; aiuto: number; x: number; z: number } | undefined;
      if (!preso) { const qui = c.attorno(RAGGIO); if (!qui.length || !scocca(c, 'radici', RADICI.ogni)) return; const g = c.m.caso.scegli(qui); w.preso = { g, da: c.m.ora, aiuto: 0, x: g.x, z: g.z }; C.effetto(g, { id: 'radici', durata: RADICI.sec, stat: { corsa: -1 }, da: c.e }); return; }
      const { g } = preso, via = () => { delete w.preso; C.togliEffetto(g, 'radici'); };
      if (g.morto || c.m.giocatori.get(g.id) !== g) return void delete w.preso;
      if (c.attorno(RAGGIO).some((x) => x !== g && dist(x, g) <= RADICI.aiuto)) preso.aiuto += 0.05;
      if (preso.aiuto >= RADICI.tempo || g.azione === 'schiva') return via();
      const d = Math.hypot(g.x - preso.x, g.z - preso.z); if (d > 0.3) C.sposta(g, preso.x - g.x, preso.z - g.z);
      if (c.m.ora - preso.da >= RADICI.sec) { via(); colpisci(c, g, 3, 'radici'); }
    },
  },
  /** segna un giocatore: tutti i mostri vanno su di lui per 8 secondi */
  cremisi: {
    passo(c) {
      const qui = c.attorno(RAGGIO); if (!qui.length || !scocca(c, 'segno', CREMISI.ogni)) return; const g = c.m.caso.scegli(qui), C = c.m.s.combattimento;
      C.effetto(g, { id: 'segnato', durata: CREMISI.sec, da: c.e }); for (const e of c.evocati()) { e.m!.minaccia.set(g.id, (e.m!.minaccia.get(g.id) ?? 0) + 1); if (mente(e).stato !== 'ritorno') mente(e).stato = 'insegue'; C.effetto(e, { id: 'provocazione', durata: CREMISI.sec, da: g }); }
    },
  },
  /** si colpisce solo quando la luna sopra di lei è piena (10 secondi sì, 5 no) */
  luna_rossa: { passo(c) { const w = c.lavoro, piena = (c.m.ora - (w.luna ??= c.m.ora)) % (LUNA.piena + LUNA.nuova) < LUNA.piena; c.e.difende ??= () => (w.piena ? 1 : 0); w.piena = piena; segno(c, 'luna_piena', piena); } },
  /** alterna sole e luna: con il sole si sta vicini alla pietra, con la luna lontani */
  eclisse: {
    passo(c) {
      if (!scocca(c, 'cambio', ECLISSE.ogni)) return; const sole = (c.lavoro.sole = !c.lavoro.sole); segno(c, 'sole', sole); segno(c, 'luna', !sole);
      c.m.dopo(ECLISSE.ogni - ECLISSE.avviso - 0.5, () => { if (!c.e.morto) c.m.s.combattimento.pericolo(c.e, sole ? { tipo: 'anello', interno: ECLISSE.vicino, raggio: RAGGIO } : { tipo: 'cerchio', raggio: ECLISSE.lontano }, c.e.x, c.e.z, 0, ECLISSE.avviso, { coeff: 2.2, tipo: 'abilita', mossa: sole ? 'sole' : 'luna' }); });
    },
  },
};
