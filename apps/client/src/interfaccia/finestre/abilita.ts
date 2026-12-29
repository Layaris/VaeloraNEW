import { ALLENAMENTO, cortileDi, DATI, LIVELLO_ALLENAMENTO } from '@vaelora/shared';
import { allenati } from '../allenamento.ts';
import { variantePronta } from '@vaelora/sim/src/combattimento/varianti.ts';
import { anteprima } from '../anteprima.ts';
import { bottone, classe, copia, el, num, perc, scrivi, t, tr, decimali } from '../dom.ts';
import { iconaAbilita, tintaDi } from '../icone-abilita.ts';
import { nomeTasto } from '../impostazioni.ts';
import { lettura, leggiLibro, PASSI } from './libro.ts';
import type { Costruttore } from './telaio.ts';

interface Dato { id: string; nome: string; tipo?: string; forma?: string; bersaglio?: string; coefficiente?: number; durata?: number; ricarica: number; mana: number; descrizione?: string; livello?: number; varianti?: string[] }
/** cambiare Via costa come azzerare le caratteristiche: "2.000 x livello dal 31" (dati/economia.json); lo stesso conto lo rifà la simulazione */
const [AUREI_VIA, DAL] = [...String((DATI.economia.uscite as Record<string, unknown>).azzeramentoCaratteristiche).matchAll(/[\d.]+/g)].map((m) => Number(m[0].replace(/\./g, '')));
export const costoVia = (livello: number) => (livello >= DAL ? AUREI_VIA * livello : 0);
const SOGLIA = 7;
/** il Maestro delle Vie (docs/03.2, 07.4): Via, varianti e azzeramenti si fanno da lui. Dove la mappa non ce l'ha ancora si può ovunque */
const MAESTRO = 'maestro_vie';
export const abilita: Costruttore = (cx, f, chi) => {
  const nodo = el('div', 'abilita'), massimo = DATI.regole.abilita.livelloMassimoConPunti; let scelta: string | null = null, guardo: string | null = null, attesa: HTMLElement | null = null, leggiA = 0;
  /** quanto manca alla prossima lettura: cambia da solo */ const conto = () => { if (!attesa) return; const m = Math.ceil((leggiA - cx.arch.ora) / 60); scrivi(attesa, m <= 0 ? t('abilita.leggi_ora') : m >= 60 ? t('abilita.tra_ore', { o: Math.floor(m / 60), m: m % 60 }) : t('abilita.tra_minuti', { m })); classe(attesa, 'su', m <= 0); };
  let anteprimaDi = '', scena: HTMLElement | null = null;
  const metti = (i: number, id: string | null) => cx.invia({ t: 'barra', casella: i, id });
  function prendi(n: HTMLElement, id: string) {
    n.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return; const x0 = e.clientX, y0 = e.clientY, lato = 58 * cx.u; let o: HTMLElement | null = null;
      const muovi = (k: PointerEvent) => { if (!o) { if (Math.hypot(k.clientX - x0, k.clientY - y0) < SOGLIA) return; o = el('div', 'pezzo ombra', copia(iconaAbilita(id))); o.style.width = o.style.height = lato + 'px'; cx.radice.append(o); f.nascondiScheda(); } const b = cx.radice.getBoundingClientRect(); o.style.transform = `translate(${k.clientX - b.x - lato / 2}px,${k.clientY - b.y - lato / 2}px)`; };
      const fine = (k: PointerEvent) => { window.removeEventListener('pointermove', muovi); window.removeEventListener('pointerup', fine); window.removeEventListener('pointercancel', fine); if (!o) return; o.remove(); const c = document.elementFromPoint(k.clientX, k.clientY)?.closest<HTMLElement>('[data-barra]'); if (c && k.type === 'pointerup') metti(+c.dataset.barra!, id); };
      window.addEventListener('pointermove', muovi); window.addEventListener('pointerup', fine); window.addEventListener('pointercancel', fine);
    });
  }
  /** dal Maestro: i punti caratteristica o quelli delle abilità, ognuno col suo pagamento (docs/02.3) */
  function riprendi() {
    const s = cx.arch.stato!, cl = DATI.classi.classi.find((c) => c.id === s.classe)!, base: Record<string, number> = cl.base, costo = costoVia(s.livello), sue = new Set(cl.dottrine.flatMap((d) => d.abilita.map((a) => a.id as string)));
    const car = Object.entries(s.caratteristiche).reduce((n, [k, v]) => n + v - (base[k] ?? 0), 0), abi = s.abilita.reduce((n, a) => n + (sue.has(a.id) && (!a.grado || (a.grado === 'C' && !a.libri && !a.leggiA)) ? a.livello : 0), 0);
    const via = f.domanda(el('p', '', t(costo ? 'abilita.riprendi_quali_per' : 'abilita.riprendi_quali', { n: num(costo) })), ...([['azzera', car, 'abilita.di_caratteristica', 'personaggio'], ['azzera_abilita', abi, 'abilita.di_abilita', null]] as const).map(([cosa, n, testo, poi]) => {
      const b = bottone(t(testo, { n }), () => { via(); cx.operazione((op) => ({ t: cosa, op }), (e) => { if (!e.ok) return; cx.avviso(t('abilita.azzerato', { n: (e.dati as { punti: number }).punti }), 'buono'); if (poi) cx.apri(poi); }); }, 'forte ' + cosa); b.disabled = !n || s.aurei < costo; return b;
    }), el('p', 'nota', t('abilita.libri_restano')), bottone(t('no'), () => via()));
  }
  /** sul telefono un pulsante solo: che cosa provare lo si sceglie qui */
  function scegliProva() {
    const s = cx.arch.stato!, cl = DATI.classi.classi.find((c) => c.id === s.classe)!, via = f.domanda(el('p', '', t('allenamento.che_cosa')), bottone(t('allenamento.le_mie'), () => { via(); allenati(cx); }, 'forte'), ...cl.dottrine.map((d) => bottone(t('allenamento.prova_nome', { nome: tr(d.nome), n: ALLENAMENTO.secondi / 60 }), () => { via(); allenati(cx, d.id); }, 'prova-via')), bottone(t('no'), () => via()));
  }
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const cl = DATI.classi.classi.find((c) => c.id === s.classe)!, base = cl.arteBase as Dato, sue = new Map(s.abilita.filter((a) => a.livello > 0).map((a) => [a.id, a])), vie = cl.dottrine.map((d) => ({ ...d, abilita: d.abilita as unknown as Dato[] })), mieiDati = vie.find((d) => d.id === s.via)?.abilita ?? [];
    scelta ??= (mieiDati[0] ?? vie[0].abilita[0]).id; const a = [base, ...vie.flatMap((d) => d.abilita)].find((k) => k.id === scelta) ?? base, mia = sue.get(a.id), maestro = cx.dove(MAESTRO), lontano = !!maestro && !maestro.vicina, vaiDaLui = () => bottone(t('abilita.dal_maestro'), () => cx.vaiDa(MAESTRO));
    // i segni: freccia = c'è un punto da spendere, libro = nella borsa c'è un suo libro che si può leggere adesso
    const sale = (k: Dato) => s.puntiAbilita > 0 && mieiDati.some((d) => d.id === k.id) && (sue.get(k.id)?.livello ?? 0) < massimo, legge = (k: Dato) => { const m = sue.get(k.id); return !!m && (m.grado === 'C' || m.grado === 'B') && (m.leggiA ?? 0) <= cx.arch.ora && s.borsa.some((o) => o?.id === 'libro_' + k.id && !o.bloccato); };
    const segni = (k: Dato) => { const v: HTMLElement[] = []; for (const [si, c, testo] of [[sale(k), 'sale', 'abilita.puo_salire'], [legge(k), 'legge', 'abilita.puo_leggere']] as const) if (si) { const i = el('i', 'segno-' + c); i.title = t(testo); v.push(i); } return v; };
    const carta = (k: Dato) => { const m = sue.get(k.id), n = el('button', 'ab' + (m || sale(k) || !s.via ? '' : ' chiusa') + (k.id === a.id ? ' si' : ''), el('div', 'casella ferma', copia(iconaAbilita(k.id)), el('div', 'bordo'), el('b', 'grado', m?.grado ?? ''), el('b', 'liv', m ? String(m.livello) : ''), ...segni(k)), el('span', '', tr(k.nome))); n.addEventListener('click', () => { scelta = k.id; disegna(); }); if (m) prendi(n, k.id); return n; };
    /** la sala d'allenamento (docs/03.2), solo parlando con lui e solo se è aperta */ const prova = chi === MAESTRO && s.livello >= LIVELLO_ALLENAMENTO && !!cortileDi({ id: cx.arch.mappa || 'valle_lumeria' });
    const rami = el('div', 'vie scorre'), aperta = guardo ?? s.via ?? vie[0].id;
    for (const d of vie) {
      const testa = el('button', 'capo', el('span', '', tr(d.nome)), el('small', '', tr(d.stile))), q = el('div', 'via' + (s.via === d.id ? ' mia' : '') + (aperta === d.id ? ' aperta' : ''), testa, el('div', 'elenco', ...d.abilita.map(carta))); testa.addEventListener('click', () => { guardo = d.id; disegna(); }); rami.append(q);
      if (prova && !cx.tocco) q.append(bottone(t('allenamento.prova_via', { n: ALLENAMENTO.secondi / 60 }), () => allenati(cx, d.id), 'prova-via'));
      if (lontano && s.via !== d.id && s.livello >= DATI.regole.abilita.livelloDottrina) q.append(vaiDaLui());
      else if (!s.via) { const presto = s.livello < DATI.regole.abilita.livelloDottrina, b = bottone(presto ? t('abilita.via_dal', { n: DATI.regole.abilita.livelloDottrina }) : t('abilita.scegli_via'), () => f.chiedi(t('abilita.via_sicuro', { nome: tr(d.nome) }), t('abilita.scegli'), () => cx.operazione((op) => ({ t: 'via', id: d.id, op }))), 'forte'); b.disabled = presto; q.append(b); if (!presto) q.append(el('p', 'quanto-hai', t('abilita.poi_costa', { n: DAL }))); }
      else if (s.via !== d.id) { const costo = costoVia(s.livello), mancano = costo - s.aurei, b = bottone(costo ? t('abilita.cambia_via', { n: num(costo) }) : t('abilita.cambia_gratis'), () => f.chiedi(`${t(costo ? 'abilita.cambia_sicuro' : 'abilita.cambia_sicuro_gratis', { nome: tr(d.nome), n: num(costo), ho: num(s.aurei) })} ${t('abilita.cambia_passa')}`, t('abilita.scegli'), () => cx.operazione((op) => ({ t: 'via', id: d.id, op })))); if (mancano > 0) { b.disabled = true; b.title = t('abilita.cambia_mancano', { n: num(costo), m: num(mancano) }); } q.append(b); if (costo) q.append(el('p', 'quanto-hai' + (mancano > 0 ? ' no' : ''), t(mancano > 0 ? 'abilita.ti_mancano' : 'abilita.ne_hai', { n: num(mancano > 0 ? mancano : s.aurei) }))); }
    }
    // la stessa scena non riparte da capo a ogni aggiornamento
    const mostra = (k: Dato) => { if (anteprimaDi !== k.id || !scena) { anteprimaDi = k.id; scena = el('div', 'scena', anteprima(k.forma, k.bersaglio, tintaDi(k.id), s.classe, ...(!cx.tocco ? ([600, 116] as const) : f.stretta ? [] : ([292, 92] as const)))); } return scena; }, scorso = nodo.querySelector('.dettaglio')?.scrollTop ?? 0, prima = nodo.dataset.id;
    const dett = el('div', 'dettaglio scorre', el('div', 'cima', el('div', 'casella ferma grande', copia(iconaAbilita(a.id)), el('div', 'bordo')), el('div', '', el('h4', '', tr(a.nome)), el('small', '', t('abilita.tipo_' + (a.tipo ?? 'attacco')) + (mia ? ` · ${t('abilita.liv', { n: mia.livello })}${mia.grado ? ' · ' + t('abilita.grado', { g: mia.grado }) : ''}` : '')))), el('p', '', a.descrizione ? tr(a.descrizione) : t('abilita.base')), cx.tocco && mostra(a)), dato = (k: string, v: string) => dett.append(el('div', 'riga', el('span', '', t(k)), el('b', '', v)));
    if (!mia && a.livello) dett.append(el('p', 'nota no', t('abilita.arriva', { n: a.livello })));
    if (a.forma) dato('abilita.forma', tr(a.forma).replace(/((?:raggio|radius) [\d.,]+)(?! ?m)/, '$1 m')); if (a.bersaglio) dato('abilita.su', tr(a.bersaglio)); if (a.coefficiente) dato('abilita.danno', 'x' + decimali(a.coefficiente)); if (a.durata) dato('abilita.durata', a.durata + ' s'); dato('abilita.ricarica', a.ricarica + ' s'); dato('abilita.mana', mia ? num(mia.mana) : num(Math.round((s.manaMax * a.mana) / 100))); if (mia?.libri !== undefined && mia.grado) dato('abilita.libri', `${mia.libri} / ${PASSI}`);
    attesa = null; if (mia && (mia.grado === 'C' || mia.grado === 'B')) { dato('abilita.lettura', ''); attesa = dett.lastElementChild!.lastElementChild as HTMLElement; leggiA = mia.leggiA ?? 0; conto(); dato('abilita.riesce', t('libro.riesce_corto', { n: lettura(mia)!.su10 })); if (legge(a)) dett.append(bottone(t('libro.leggi'), () => leggiLibro(cx, f, a.id, () => cx.arch.stato!.borsa.findIndex((o) => o?.id === 'libro_' + a.id && !o.bloccato)), 'forte')); }
    if (mieiDati.some((k) => k.id === a.id) && (mia?.livello ?? 0) < massimo) { const b = bottone(t('abilita.impara'), () => cx.invia({ t: 'impara', abilita: a.id }), 'forte'); b.disabled = s.puntiAbilita <= 0; dett.append(b); }
    // le due varianti dal grado B: "Nome: descrizione" nei dati, scelta gratis
    if (mia && a.varianti?.length) { const puo = mia.grado !== null && mia.grado !== 'C'; dett.append(el('div', 'titoletto', t(puo ? 'abilita.varianti' : 'abilita.varianti_dal'))); a.varianti.forEach((v, i) => { const [nome, ...resto] = tr(v).split(':'), pronta = variantePronta(a.id, i), b = el('button', 'variante' + (mia.variante === i ? ' si' : ''), el('b', '', nome), resto.join(':').trim(), !pronta && el('small', '', t('abilita.variante_presto'))); b.disabled = !puo || !pronta || lontano; b.addEventListener('click', () => { if (mia.variante !== i) cx.operazione((op) => ({ t: 'variante', op, abilita: a.id, quale: i as 0 | 1 })); }); dett.append(b); }); if (puo && lontano) dett.append(vaiDaLui()); }
    const barra = el('div', 'componi-barra', el('small', '', t(cx.tocco ? 'abilita.barra_tocca' : 'abilita.barra_trascina')));
    for (let i = 0; i < 6; i++) { const id = s.barra[i] ?? null, c = el('button', 'casella ferma' + (id ? '' : ' vuota'), id ? copia(iconaAbilita(id)) : null, el('div', 'bordo'), el('b', 'tasto', cx.tocco ? String(i + 1) : nomeTasto(cx.imp.tasti[`ab${i + 1}` as 'ab1']))); c.dataset.barra = String(i); c.addEventListener('click', () => { if (sue.has(a.id)) metti(i, id === a.id ? null : a.id); }); if (id) prendi(c, id); barra.append(c); }
    // parlando con lui si possono anche riprendere i punti caratteristica (docs/02.3)
    const azzera = chi === MAESTRO && bottone(t('abilita.riprendi'), riprendi);
    nodo.replaceChildren(el('div', 'alto', carta(base), prova && bottone(t(cx.tocco ? 'allenamento.breve' : 'allenamento.con_le_mie'), () => (cx.tocco ? scegliProva() : allenati(cx)), 'forte allenati'), azzera, el('div', 'punti' + (s.puntiAbilita ? ' acceso' : ''), t('abilita.punti', { n: s.puntiAbilita }))), el('div', 'mezzo', cx.tocco ? rami : el('div', 'rami', rami, mostra(a)), dett), barra); classe(nodo, 'senza-via', !s.via); nodo.dataset.id = a.id; if (prima === a.id) dett.scrollTop = scorso;
  }
  disegna(); let eraVicino = cx.dove(MAESTRO)?.vicina; return { titolo: chi === MAESTRO ? t('png.maestro_vie') : undefined, larga: 920, nodo, ogni() { conto(); const v = cx.dove(MAESTRO)?.vicina; if (v !== eraVicino) { eraVicino = v; disegna(); } }, aggiorna(c) { if (c.has('abilita') || (c.has('borsa') && nodo.isConnected) || c.has('barra') || c.has('puntiAbilita') || c.has('via') || c.has('livello')) disegna(); } };
};
