// La scelta dei personaggi attorno al fuoco da sola, senza mondo e con un conto finto: ?quanti=0..5&tocco=1&qualita=bassa&manuale=1 (il tempo avanza con window.PASSO).
import * as THREE from 'three';
import { creaAlFuoco, type AlFuoco, type Seduto } from '../src/gioco/al-fuoco.ts';
import { Corpi } from '../src/gioco/corpi.ts';
import { preparaCaricatore } from '../src/grafica/carica.ts';
import { Motore } from '../src/grafica/motore.ts';
import { LIVELLI, type Qualita } from '../src/grafica/qualita.ts';
import { caricaStrati } from '../src/mondo/materiali.ts';
import * as personaggi from '../src/personaggi/index.ts';
const q = new URLSearchParams(location.search), qualita = (q.get('qualita') ?? 'media') as Qualita, W = window as unknown as Record<string, unknown>;
const ORA = Date.now(), G = 86_400_000;
const TUTTI = ([['Aria di Ponente', 'ninja', 'f', 34, 'via_pugnale', 0, 9, 0.02, { arma: 'pugnali_30', armatura: 'corazza_32', piuArma: 7, piuArmatura: 4 }, 2, { volto: 1, capelli: 2, tinta: 1, pelle: 1 }], ['Bruno', 'guerriero', 'm', 18, 'via_lama', 300, 200, 1, { arma: 'spada_15', piuArma: 3, piuArmatura: 0 }, 0, { volto: 2, capelli: 1, tinta: 3, pelle: 0 }],
  ['Mirelle', 'sciamana', 'f', 7, null, 40, 0, 12, { arma: 'ventaglio_1', piuArma: 0, piuArmatura: 0 }, 0, { volto: 0, capelli: 1, tinta: 4, pelle: 1 }], ['Valdric', 'eclissario', 'm', 52, 'via_eclissi', 372, -376, 33, { arma: 'spada_45', armatura: 'corazza_52', piuArma: 8, piuArmatura: 7 }, -2, { volto: 4, capelli: 0, tinta: 5, pelle: 2 }], ['Teodora', 'guerriero', 'f', 26, 'via_lama', -104, -392, 60, { arma: 'spadone_26', armatura: 'corazza_26', piuArma: 5, piuArmatura: 5 }, 1, { volto: 3, capelli: 0, tinta: 0, pelle: 3 }]] as const)
  .map(([nome, classe, corpo, livello, via, x, z, fa, aspetto, fama, fattezze], i) => ({ nome, classe, corpo, livello, via, x, z, aspetto, fama, fattezze, regno: 'solenne', ultimo: !i, mappa: 'valle_lumeria', visto: ORA - fa * G }));
const quanti = +(q.get('quanti') ?? 5), conto = TUTTI.slice(0, quanti);
const motore = new Motore(document.querySelector<HTMLCanvasElement>('#scena')!, qualita), manuale = q.has('manuale'); motore.adattiva = false; preparaCaricatore(motore.renderer, LIVELLI[qualita].anisotropia); const corpi = new Corpi(personaggi as never, qualita !== 'bassa');
let trame: Promise<void> | null = null; const strati = () => (trame ??= Promise.resolve(caricaStrati(LIVELLI[qualita].anisotropia)).then(() => {})); // una volta sola, come nel gioco: sono della valle
W.THREE = THREE; W.motore = motore;
/** accende e spegne il fuoco una volta, e dice quanta roba resta nella scheda video */
W.GIRO = async () => { const f = (await creaAlFuoco({ motore, corpi, strati, manuale: true })) as AlFuoco & { passo(dt: number, disegna?: boolean): void; readonly completo: Promise<void> }; await f.mostra(conto as unknown as Seduto[], 5 - quanti); await f.completo; f.scegli(0); for (let i = 0; i < 3; i++) f.passo(1 / 30); const m = motore.renderer.info, pieno = { ...m.memory }; f.libera(); return { pieno, dopo: { ...m.memory }, programmi: m.programs?.length }; };
if (!q.has('nuda')) { // la pagina vera, con il server finto
  const { creaIngresso } = await import('../src/interfaccia/accesso/ingresso.ts'), { creaSpecchio } = await import('../src/gioco/specchio.ts'); localStorage.setItem('vaelora.accesso', 'a'.repeat(32));
  const ospite = q.has('ospite'), vera = fetch.bind(window); W.CHIESTO = []; window.fetch = (async (u: RequestInfo | URL, o?: RequestInit) => { const s = String(u); if (!s.includes('/accesso/')) return vera(u, o); (W.CHIESTO as string[]).push(s.split('/').pop()!); return new Response(JSON.stringify({ ok: true, personaggi: conto.map((p, i) => (q.has('attesa') && i === 1 ? { ...p, cancellato: ORA + 5 * G } : p)), email: ospite ? null : 'g•••@p•••.it', ospite, ...(ospite && { scade: ORA + 30 * G }), recupero: true, dispositivi: [], avvisi: [], bloccati: [] }), { headers: { 'Content-Type': 'application/json' } }); }) as typeof fetch;
  let f: (AlFuoco & { passo(dt: number, disegna?: boolean): void; readonly completo: Promise<void> }) | null = null; W.PASSO = (dt: number, disegna = true) => f?.passo(dt, disegna); W.LENTO = () => {};
  void creaIngresso(document.body, { rete: 'ws://finta/zona', tocco: q.has('tocco'), specchio: (n) => creaSpecchio(n, corpi), corpoPronto: (c, s) => corpi.suo(c, s), fuoco: async (segna, lento) => { W.LENTO = lento; if (q.has('rotto')) throw new Error('prova: la grafica non parte'); f = (await creaAlFuoco({ motore, corpi, strati, segna, manuale })) as typeof f; W.FUOCO = f; return f; } }).then((s) => { W.SCELTO = s.personaggio; }); W.PRONTO = true;
}
if (q.has('nuda')) { // solo la scena, per guardarla
  const f = (await creaAlFuoco({ motore, corpi, strati, manuale: true })) as AlFuoco & { passo(dt: number, disegna?: boolean): void; readonly completo: Promise<void> }; f.quadro({ x: +(q.get('sx') ?? 0), y: 0, w: innerWidth - +(q.get('sx') ?? 0), h: innerHeight - +(q.get('giu') ?? 0) });
  await f.mostra(conto as unknown as Seduto[], 5 - quanti); await f.completo; W.FUOCO = f; W.PASSO = (dt: number, disegna = true) => f.passo(dt, disegna); for (let i = 0; i < 5; i++) f.passo(1 / 30); if (q.has('scegli')) f.scegli(+q.get('scegli')!); W.PRONTO = true;
}
