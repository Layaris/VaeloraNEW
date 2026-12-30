// INTERFACCIA di Vaelora: HTML e CSS sopra il mondo 3D. Si monta con creaInterfaccia(radice, { invia, azione, tocco }).
import type { Comando, Evento } from '@vaelora/protocol';
import { voceCatalogo } from '@vaelora/shared';
import type { AzioneGioco, CreaInterfaccia, VistaMondo } from '../contratti.ts';
import { Archivio } from './archivio.ts';
import { carta } from './carta.ts';
import type { Contesto, Esito, Persona } from './contesto.ts';
import { PORTATA_MANO } from './hud.ts';
import { cornici } from './cornici.ts';
import { creaDado } from './dado.ts';
import { bottone, classe, el, haTesto, num, t } from './dom.ts';
import { canali, conto, persona } from './accesso/finestre.ts';
import { abilita } from './finestre/abilita.ts';
import { gruppo, impostazioni, morte, negozio } from './finestre/altre.ts';
import { conPiazza, piazzaEvento } from './finestre/piazza.ts';
import { bancarella, banco, creaBancarelle } from './finestre/bancarella.ts';
import { mercato } from './finestre/mercato.ts';
import { borsa, magazzino } from './finestre/borsa.ts';
import { fabbro } from './finestre/fabbro.ts';
import { mappa } from './finestre/mappa.ts';
import { creaMani, mestieri } from './finestre/mestieri.ts';
import { dialogo } from './finestre/dialogo.ts';
import { missioni } from './finestre/missioni.ts';
import { conStoria } from './finestre/storia.ts';
import { conRicerche } from './finestre/ricerche.ts';
import { conEchi } from './finestre/echi.ts';
import { creaFamigli, famigli } from './finestre/famigli.ts';
import { saggio } from './finestre/saggio.ts';
import { creaSella, stalliere } from './finestre/stalliere.ts';
import { creaPrimiPassi } from './primi-passi.ts';
import { creaStrada } from './strada.ts';
import { creaCripta, cripta, cripta_premio } from './finestre/cripta.ts';
import { creaSala } from './finestre/sala.ts';
import { creaGuerra, guerra, guerra_fine } from './finestre/guerra.ts';
import { creaAllenamento } from './allenamento.ts';
import { creaDuelli } from './finestre/duello.ts';
import { creaScambi } from './finestre/scambio.ts';
import { compagnia } from './finestre/compagnia.ts';
import { carro, stelle } from './finestre/servizi.ts';
import { araldo } from './finestre/belle.ts';
import { creature } from './finestre/creature.ts';
import { posta } from './finestre/posta.ts';
import { cerca, creaCompagni } from './finestre/cerca.ts';
import { amici, conLinguette, creaPersone, osservato } from './finestre/persone.ts';
import { personaggio } from './finestre/personaggio.ts';
import { Finestre } from './finestre/telaio.ts';
import { creaCanto } from './canto.ts';
import { creaFumetti } from './fumetti.ts';
import { creaVoceFamiglio } from './voce-famiglio.ts';
import { creaVociBorgo } from './voci-borgo.ts';
import { creaHud } from './hud.ts';
import { nomeFigura } from './icone-oggetti.ts';
import { precarica } from './immagini.ts';
import { leggiImpostazioni, salvaImpostazioni } from './impostazioni.ts';
import { creaMostra } from './mostra.ts';
import { formaDi } from './oggetti-ui.ts';
import { creaScritte } from './scritte.ts';
import { creaSegniCose } from './segni-cose.ts';
import { creaSegnoMissione } from './segno-missione.ts';
import { creaGesti, scegliGesto } from './gesti.ts';
import { comandi } from './finestre/comandi.ts';
import { creaTastiera } from './tastiera.ts';
import { creaVeloce } from './veloce.ts';
import { creaTocco } from './tocco.ts';
import { postoFabbro } from '@vaelora/mappe';
import foglio from './stile.css?raw';
import telefono from './telefono.css?raw';
import accesso from './accessibile.css?raw';
import { vesti, volumiVeri } from './accessibile.ts';
import { creaFuoco } from './fuoco.ts';
import { creaSottotitoli } from './sottotitoli.ts';
import { creaVelo } from './velo.ts';
import cinzel from './caratteri/cinzel-600.woff2?url';
import alegreya5 from './caratteri/alegreya-sans-500.woff2?url';
import alegreya7 from './caratteri/alegreya-sans-700.woff2?url';
import { misure } from './misure.ts';

/** La bozza di Daniele è 1672 x 941; il telefono si disegna su 844 x 390 (o 390 x 844). Le misure nel CSS sono in "u" (IN12). */
const BOZZA = { pc: [1672, 941], orizzontale: [844, 390], verticale: [390, 780] } as const;
/** i numeri grandi con i punti delle migliaia */ const inCifre = (d: unknown) => Object.fromEntries(Object.entries(d ?? {}).map(([k, v]) => [k, typeof v === 'number' ? num(v) : v]));
const ATTESA_OP = 8; // secondi: se l'esito non arriva l'operazione si dà per persa, così niente resta bloccato

export function stile() {
  if (document.getElementById('stile-vaelora')) return;
  const s = document.createElement('style'); s.id = 'stile-vaelora'; const car = (n: string, p: number, u: string) => `@font-face{font-family:'${n}';font-weight:${p};font-display:swap;src:url(${u}) format('woff2')}`;
  s.textContent = car('Cinzel', 600, cinzel) + car('Alegreya Sans', 500, alegreya5) + car('Alegreya Sans', 700, alegreya7) + `.vi{${Object.entries(cornici()).map(([k, v]) => `${k}:${v}`).join(';')}}` + misure(foglio + telefono + accesso);
  document.head.append(s);
}

/** Il Fabbro si vede davanti all'incudine e non sul suo punto della mappa: finché `VistaMondo.corpiVeri` non c'è (docs/CONTRATTI.md) nome, cerchio e pulsanti si spostano qui */
function raddrizza(v: VistaMondo, arch: Archivio): VistaMondo {
  if (v.corpiVeri) return v; const p = postoFabbro(2.3), dove = v.sulloSchermo.bind(v);
  return Object.create(v, { sulloSchermo: { value: (id: number, alza: number) => {
    const q0 = dove(id, alza), q = q0 && { ...q0 }, n = arch.enti.get(id); if (!q || n?.e.tipo !== 'png' || n.e.modello !== 'fabbro') return q;
    const su = dove(id, alza + 1), m = su ? q.y - su.y : 0, dx = p.x - n.x, dz = p.z - n.z, s = Math.sin(v.io.dirCamera), c = Math.cos(v.io.dirCamera); return { ...q, x: q.x + m * (dz * s - dx * c), y: q.y - m * (dx * s + dz * c) * 0.35 };
  } } }) as VistaMondo;
}

export const creaInterfaccia: CreaInterfaccia = (radice, opz) => {
  stile(); const vi = el('div', 'vi' + (opz.tocco ? ' tocco' : ' pc')); radice.append(vi);
  const arch = new Archivio(), imp = leggiImpostazioni(), attese = new Map<string, { f?: (e: Esito) => void; quando: number }>(); let nOp = 0;
  const strada = creaStrada((a) => opz.azione(a), () => carta(arch.mappa || 'valle_lumeria').mappa);
  /** tutto quello che l'interfaccia chiede al gioco passa di qui: "vai" diventa una strada che gira attorno agli ostacoli, e chi prende i comandi la interrompe */
  function agisci(a: AzioneGioco) {
    passi.azione(a);
    if (a.a === 'vai') return strada.va(a.x, a.z); if (strada.attiva) { if (a.a === 'muovi' && (a.x || a.y)) strada.lascia(); else if (a.a === 'attacca' && a.premuto) { if (opz.tocco) strada.ferma(); else strada.lascia(); } } opz.azione(a);
  }
  const cx: Contesto = {
    radice: vi, arch, imp, tocco: opz.tocco, u: 1, nomiTutti: false, invia: (c: Comando) => opz.invia(c), azione: agisci, figura: opz.figura, viso: opz.viso, rete: opz.rete,
    apri: (id, d) => { if (id === 'dialogo') hud.arrivati(); finestre.apri(id, d); }, chiudi: (id) => finestre.chiudi(id), aperta: (id) => finestre.aperta(id), avviso: (s, k) => hud.avviso(s, k), scorda: (k) => { hud.scorda(k); hud.fermaConto(); },
    operazione(crea, f) { const op = `${Date.now().toString(36)}-${(++nOp).toString(36)}`; attese.set(op, { f, quando: performance.now() / 1000 }); opz.invia(crea(op)); },
    persona(modello) {
      if (!mondo) return null; for (const [id, n] of arch.enti) { if (n.e.tipo !== 'png' || n.e.modello !== modello) continue; const testa = mondo.sulloSchermo(id, 1.9), piedi = mondo.sulloSchermo(id, 0); if (testa || piedi) { const alto = testa && piedi ? piedi.y - testa.y : innerHeight * 0.3, su = testa?.y ?? piedi!.y - alto; return { x: (testa ?? piedi)!.x, su, giu: su + alto, vicina: Math.hypot(n.x - mondo.io.x, n.z - mondo.io.z) < PORTATA_MANO }; } }
      return null;
    },
    menu: (p, x, y) => persone.apri(p, x, y), sussurra(nome) { if (opz.tocco) finestre.chiudi(); hud.sussurra(nome); },
    giocatoreSotto(x, y) {
      let meglio: Persona | null = null, vicino = Infinity; if (!mondo) return null; const b = vi.getBoundingClientRect(); x -= b.x; y -= b.y;
      for (const [id, n] of arch.enti) { if (n.e.tipo !== 'giocatore' || id === arch.io) continue; const su = mondo.sulloSchermo(id, 1.9), testa = su && { ...su }, piedi = mondo.sulloSchermo(id, 0); if (!testa || !piedi) continue; const alto = piedi.y - testa.y, d = Math.hypot(n.x - mondo.io.x, n.z - mondo.io.z), largo = Math.max(opz.tocco ? 26 : 14, alto * 0.24); if (d < vicino && Math.abs(x - (testa.x + piedi.x) / 2) < largo && y > testa.y - 22 && y < piedi.y + 10) { vicino = d; meglio = { id, nome: n.e.nome }; } }
      return meglio;
    },
    sicuro: (x, z) => carta(arch.mappa || 'valle_lumeria').mappa?.sicure?.some((q) => Math.hypot(x - q.x, z - q.z) <= q.raggio) === true,
    prato: (x, z) => carta(arch.mappa || 'valle_lumeria').mappa?.principianti?.some((q) => Math.hypot(x - q.x, z - q.z) <= q.raggio) === true,
    neutrale: () => carta(arch.mappa || 'valle_lumeria').mappa?.neutrale === true,
    dove(modello) { const p = carta(arch.mappa || 'valle_lumeria').mappa?.png?.find((k) => k.id === modello); return p ? { x: p.x, z: p.z, vicina: !!mondo && Math.hypot(p.x - mondo.io.x, p.z - mondo.io.z) < PORTATA_MANO } : null; },
    vaiDa(modello) { const p = cx.dove(modello); if (!p) return; finestre.chiudi(); agisci({ a: 'vai', x: p.x, z: p.z }); cx.avviso(haTesto('vai_da.' + modello) ? t('vai_da.' + modello) : t('missioni.vado', { nome: t('png.' + modello) }), 'strada'); },
    applica() { salvaImpostazioni(imp); misura(); hud.scriviTasti(); opz.volumi?.(volumiVeri(imp)); },
  };
  let stonaDa = 0, mondo: VistaMondo | null = null, veraPrima: VistaMondo | null = null;
  const scritte = creaScritte(cx), hud = creaHud(cx), finestre = new Finestre(cx, { borsa, magazzino, personaggio, abilita, fabbro: conEchi(fabbro), negozio, mappa, missioni: conStoria(missioni), dialogo, saggio: conRicerche(saggio), stalliere, carro, stelle, araldo, posta, creature, comandi, famigli, mestieri, gruppo: conLinguette(gruppo), cerca, compagnia, amici, osservato, bancarella, banco, cripta, cripta_premio, guerra, guerra_fine, impostazioni, morte, ...(opz.rete && { canali, conto, persona, mercato: conPiazza(mercato) }) }, cambiata), dado = creaDado(cx, hud.hud, finestre), scambi = creaScambi(cx, finestre), duelli = creaDuelli(cx, finestre), persone = creaPersone(cx, finestre), fumetti = creaFumetti(cx), voceF = creaVoceFamiglio(cx), vociB = creaVociBorgo(cx), bancarelle = creaBancarelle(cx, finestre), mani = creaMani(cx), sella = creaSella(cx), canto = creaCanto(cx), veloce = creaVeloce(cx, finestre);
  const tomba = creaCripta(cx, finestre), torri = creaGuerra(cx, finestre), sala = creaSala(cx); cx.punto = (x, z) => torri.punto(x, z) ?? tomba.punto(x, z) ?? sala.punto(x, z);
  const pulsanteF = creaFamigli(cx), compagni = creaCompagni(cx), segnoM = creaSegnoMissione(cx), segniC = creaSegniCose(cx), gesti = creaGesti(cx); creaMostra(finestre); const palestra = creaAllenamento(cx);
  const indietro = () => persone.chiudi() || finestre.indietro(), tocco = opz.tocco ? creaTocco(cx, hud.hud) : null, fuoco = creaFuoco(cx), /* prima della tastiera di gioco: con una finestra aperta Tab, frecce e Invio sono suoi */ tasti = creaTastiera(cx, { interagisci: () => hud.interagisci(), chatta: hud.chatta, registro: hud.registro, gesti: () => scegliGesto(cx, finestre), indietro, veloce });
  const suoni = creaSottotitoli(cx), velo = creaVelo(cx);
  /* dopo l'HUD: sul telefono la zona che gira la camera coprirebbe la sua X */ const passi = creaPrimiPassi(cx);
  // un tocco fuori chiude la scheda con i pulsanti
  // un tocco breve su qualcuno o qualcosa del mondo lo gestisce il gioco (ci va da solo): la strada di prima non deve più dire niente
  if (tocco) { let x0 = 0, y0 = 0, da = 0; addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; da = performance.now(); }, true); addEventListener('pointerup', (e) => { if (!strada.attiva || !mondo || !(e.target instanceof Element) || !e.target.classList.contains('zona-camera') || performance.now() - da > 300 || Math.hypot(e.clientX - x0, e.clientY - y0) > 12) return; const b = vi.getBoundingClientRect(), x = e.clientX - b.x, y = e.clientY - b.y; for (const [id, n] of arch.enti) { if (id === arch.io || n.e.tipo === 'giocatore' || n.azione === 'morto') continue; const p = mondo.sulloSchermo(id, 1); if (p && Math.hypot(p.x - x, p.y - y) < 70) return strada.lascia(); } }, true); }
  vi.addEventListener('pointerdown', (e) => { if (!(e.target as Element).closest('.scheda-volante,.pezzo,.voce')) finestre.nascondiScheda(); }, true); vi.addEventListener('contextmenu', (e) => e.preventDefault());

  /** il collegamento è finito e non riprende da solo: resta una finestra ferma con il pulsante per rientrare */
  function chiuso(k: string) { if (vi.querySelector('.chiuso')) return; tasti.lascia(); tocco?.ferma(); vi.append(el('div', 'domanda chiuso', el('div', 'pannello', el('h3', '', t('rete.chiusa.titolo')), el('p', '', t(k)), bottone(t('rete.chiusa.ricarica'), () => location.reload(), 'forte grande')))); }
  let ingombriVecchi = 0, quantiPrima = -1, pieni: DOMRect[] = []; const accesi = vi.getElementsByClassName('si'), aperti = vi.getElementsByClassName('aperta');
  // con la tastiera del telefono aperta la chat sta tutta nello spazio che resta
  const vv = window.visualViewport; if (opz.tocco) vv?.addEventListener('resize', () => { classe(vi, 'tastiera', innerHeight - vv.height > 120); vi.style.setProperty('--vv', vv.height + 'px'); });
  function cambiata() { const a = finestre.aperta(); classe(vi, 'con-finestra', a); classe(vi, 'con-mappa', finestre.aperta('mappa')); if (a) tocco?.ferma(); ingombriVecchi = 0; }
  function misura() {
    vesti(vi, imp);
    const w = vi.clientWidth || innerWidth, h = vi.clientHeight || innerHeight, verticale = opz.tocco && h > w, [bw, bh] = opz.tocco ? (verticale ? BOZZA.verticale : BOZZA.orizzontale) : BOZZA.pc;
    cx.u = Math.max(opz.tocco ? 0.82 : 0.7, Math.min(opz.tocco ? 1.5 : 2.2, Math.min(w / bw, h / bh))) * imp.scala; vi.style.setProperty('--u', cx.u.toFixed(4) + 'px'); classe(vi, 'verticale', verticale); classe(vi, 'corto', opz.tocco && (verticale ? h < 700 : w < 740)); classe(vi, 'mancino', imp.mancino); { const k = getComputedStyle(vi), tacca = (n: string) => parseFloat(k.getPropertyValue(n)) || 0; classe(vi, 'stretta-su', opz.tocco && !verticale && w - tacca('--sl') - tacca('--sr') < 572 * cx.u + 6 * Math.max(44, 45 * cx.u)); } /* con la tacca il bersaglio scende sotto i pulsanti */ vi.dataset.colori = imp.daltonici;
    scritte.misura(w, h, devicePixelRatio || 1); finestre.disponi(); ingombriVecchi = 0;
  }
  misura(); new ResizeObserver(() => requestAnimationFrame(misura)).observe(vi); opz.volumi?.(volumiVeri(imp)); void document.fonts?.ready.then(misura);

  return {
    evento(e: Evento) {
      if (e.t === 'annuncio' && e.chiave.startsWith('rete.chiusa.')) return chiuso(haTesto(e.chiave) ? e.chiave : 'rete.chiusa.rifiutato');
      arch.evento(e); scritte.evento(e); hud.evento(e); dado.evento(e); scambi.evento(e); duelli.evento(e); tomba.evento(e); torri.evento(e); sala.evento(e); palestra.evento(e); persone.evento(e); compagni.evento(e); gesti.evento(e); suoni.evento(e); bancarelle.evento(e); piazzaEvento(e); fumetti.evento(e); voceF.evento(e); mani.evento(e);
      if (e.t === 'esito') {
        const a = attese.get(e.op); if (a) { attese.delete(e.op); a.f?.(e); }
        const k = e.motivo && (haTesto(e.motivo) ? e.motivo : 'motivo.' + e.motivo); if (e.motivo === 'attesa' && (e.dati as { manca?: number })?.manca) { const m = (e.dati as { manca: number }).manca; hud.avviso(t(m >= 3600 ? 'motivo.attesa_ore' : 'motivo.attesa_minuti', { n: Math.ceil(m >= 3600 ? m / 3600 : m / 60) }), 'cattivo'); }
        else if (k && haTesto(k)) hud.avviso(t(k, (k.startsWith('aste.') ? inCifre(e.dati) : e.dati ?? {}) as Record<string, string>), e.ok ? 'normale' : 'cattivo'); else if (!e.ok) hud.avviso(t('motivo.altro'), 'cattivo');
      } else if (e.t === 'caduto' && e.chi === arch.io) { strada.lascia(); tasti.lascia(); tocco?.ferma(); finestre.apri('morte'); } else if (e.t === 'rialzato' && e.chi === arch.io) finestre.chiudi('morte');
      else if (e.t === 'benvenuto') { carta(e.mappa, opz.tocco ? 900 : 1536); void precarica([...Object.values(e.stato.indossato), ...e.stato.borsa].flatMap((o) => (o ? [nomeFigura(formaDi(voceCatalogo(o.id)))] : []))); if (e.stato.vita <= 0) finestre.apri('morte'); } // la carta si prepara già durante il caricamento
    },
    aggiorna(dt: number, vera: VistaMondo) {
      if (vera !== veraPrima) { veraPrima = vera; mondo = raddrizza(vera, arch); } const vista = mondo!; arch.scorri(dt); strada.ogni(dt, vista.io, vera.lotta); if (arch.sporco.size) finestre.aggiorna(arch.sporco);
      // la finestra della caduta segue la vita, anche se un evento si perde: un secondo di margine tra evento e stato
      const giu = !!arch.stato && arch.stato.vita <= 0; if (giu === finestre.aperta('morte')) stonaDa = 0; else if (!stonaDa) stonaDa = performance.now(); else if (performance.now() - stonaDa > 1000) { stonaDa = 0; if (giu) finestre.apri('morte'); else finestre.chiudi('morte'); }
      if (attese.size) { const adesso = performance.now() / 1000; for (const [op, a] of attese) if (adesso - a.quando > ATTESA_OP) { attese.delete(op); hud.avviso(t('motivo.nessuna_risposta'), 'cattivo'); a.f?.({ ok: false, motivo: 'nessuna_risposta' }); } }
      hud.aggiorna(dt, vista); passi.ogni(vista); dado.aggiorna(); scambi.ogni(); duelli.ogni(); tomba.ogni(); torri.ogni(); palestra.ogni(); persone.ogni(); compagni.ogni(); gesti.ogni(); suoni.ogni(vista); velo.ogni(dt, vista); mani.ogni(); sella.ogni(); pulsanteF.ogni(); canto.ogni(); veloce.ogni(); finestre.ogni();
      const quanti = accesi.length + aperti.length * 1000; if (quanti !== quantiPrima) { quantiPrima = quanti; ingombriVecchi = 0; } // si è aperto o chiuso qualcosa: si misura subito
      if (arch.ora - ingombriVecchi > 0.35 || !ingombriVecchi) { ingombriVecchi = arch.ora || 1; scritte.vieta(pieni = hud.ingombri()); } // tre misure al secondo, non a ogni fotogramma
      scritte.disegna(dt, vista, finestre.aperta()); scritte.fumetti(fumetti.aggiorna(vista, pieni, scritte.cima)); vociB.aggiorna(vista, pieni, scritte.cima); voceF.aggiorna(vista, pieni, arch.io === undefined ? undefined : scritte.cima(arch.io)); segnoM.aggiorna(vista, pieni, scritte.cima, scritte.copreNomi); segniC.aggiorna(vista, pieni, scritte.cima, scritte.copreNomi);
    },
    get finestraAperta() { return finestre.aperta(); }, /** le finestre si stanno usando dalla tastiera */ get daTastiera() { return fuoco.attivo; }, get stato() { return arch.stato; }, get gruppo() { return arch.gruppo; },
    apri: (id, dati) => cx.apri(id, dati), interagisci: (id) => hud.interagisci(id), nomeDi: scritte.cima,
  };
};
