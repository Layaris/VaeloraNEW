// Negozio, mappa grande, gruppo, impostazioni, morte.
import type { Comando, Oggetto } from '@vaelora/protocol';
import { DATI, listino, MOSTRI, voceCatalogo } from '@vaelora/shared';
import { carta } from '../carta.ts';
import { bottone, classe, copia, el, num, perc, t } from '../dom.ts';
import { iconaAbilita } from '../icone-abilita.ts';
import { iconaOggetto, simbolo } from '../icone-oggetti.ts';
import { nomeTasto, TASTI_BASE, type AzioneTasto } from '../impostazioni.ts';
import { iconaDi, nomeOggetto, schedaOggetto } from '../oggetti-ui.ts';
import { alone, poligono, sfuma, tela } from '../pennello.ts';
import { ritratto } from '../ritratti.ts';
import type { Costruttore } from './telaio.ts';

const vetrina = (id: string): Oggetto => { const v = voceCatalogo(id); return { uid: '-', id, quanti: 1, piu: 0, rarita: 'comune', livello: v.serie ?? v.livello }; };
export const negozio: Costruttore = (cx, f, chi = 'mercante_generale') => {
  const nodo = el('div', 'negozio'), png = [...cx.arch.enti.values()].find((n) => n.e.modello === chi), lista = el('div', 'merce'); let soloMie = true, dietro = false;
  function disegna() {
    const s = cx.arch.stato; if (!s) return; const alto = lista.scrollTop, riga = (o: Oggetto, prezzo: number, nome: string, compra: (q: number) => void, dieci: boolean, scritta: string) => {
      const v = voceCatalogo(o.id), puo = s.aurei >= prezzo, mini = el('div', 'miniatura', iconaDi(o.id, o.piu, 56)), n = el('div', 'voce' + (puo ? '' : ' cara') + (s.livello < v.livello ? ' tardi' : ''), mini, el('div', 'chi', el('span', '', nome), el('small', '', t('nome.livello', { n: v.livello }))), el('div', 'prezzo', copia(iconaOggetto('aurei', 1, 0, 32)), num(prezzo)));
      if (dieci) { const d = bottone('x10', () => compra(10)); d.disabled = s.aurei < prezzo * 10; n.append(d); } const b = bottone(scritta, () => compra(1), 'forte'); b.disabled = !puo; n.append(b);
      const scheda = () => schedaOggetto(o, s, { prezzo: t('negozio.costa', { n: num(prezzo) }) }); f.suggerisci(mini, scheda); if (cx.tocco) mini.addEventListener('click', () => f.mostraScheda(scheda(), n.getBoundingClientRect(), true)); return n;
    };
    const righe = dietro ? (s.venduti ?? []).map((v) => riga(v.oggetto, v.aurei, nomeOggetto(v.oggetto), () => cx.operazione((op) => ({ t: 'riacquista', op, uid: v.oggetto.uid }) as Comando), false, t('negozio.riprendi')))
      : listino(chi, s.livello).filter((v) => !soloMie || voceCatalogo(v.voce).classi.includes(s.classe)).map(({ voce, prezzo }) => { const v = voceCatalogo(voce); return riga(vetrina(voce), prezzo, v.nome, (q) => cx.operazione((op) => ({ t: 'compra', op, negozio: chi, voce, quanti: q }), (e) => { if (e.ok) cx.avviso(t('negozio.comprato', { nome: (q > 1 ? q + ' ' : '') + v.nome }), 'buono'); }), !!v.pozione, t('negozio.compra')); });
    lista.replaceChildren(...(righe.length ? righe : [el('p', 'spiega', t('negozio.vuoto'))]));
    const sp = el('button', 'spunta' + (soloMie ? ' si' : ''), el('i'), el('span', '', t('negozio.solo_mie'))), scheda = (k: string, d: boolean) => { const b = el('button', dietro === d ? 'si' : '', t(k)); b.addEventListener('click', () => { dietro = d; lista.scrollTop = 0; disegna(); }); return b; }; sp.addEventListener('click', () => { soloMie = !soloMie; disegna(); });
    nodo.replaceChildren(el('div', 'linguette', scheda('negozio.merce', false), scheda('negozio.riacquista', true)), el('div', 'piede', dietro ? el('span') : sp, el('div', 'soldi', copia(iconaOggetto('aurei', 1, 0, 40)), el('b', '', num(s.aurei)))), lista, f.stretta ? bottone(t('negozio.vendi_tocco'), () => cx.apri('borsa'), 'grande') : el('p', 'spiega', t(cx.tocco ? 'negozio.tocca_per_vendere' : 'negozio.vendi_pc'))); lista.scrollTop = alto;
  }
  disegna(); return { titolo: png?.e.nome ?? t('png.' + chi), larga: 480, nodo, aggiorna(c) { if (c.has('aurei') || c.has('livello') || c.has('venduti')) disegna(); } };
};

export const mappa: Costruttore = (cx) => {
  const n = 1200, id = cx.arch.mappa || 'valle_lumeria', [q, x] = tela(n, n), c = carta(id), M = c.mappa, vista = c.lato * 0.94, dati = DATI.mappe.mappe.find((m) => m.id === id), px = (v: number) => (v / vista + 0.5) * n; let meta: { x: number; z: number } | null = null, ultimo = -1;
  function rombo(a: number, b: number, r: number, k: string) { const p = poligono(a, b - r * 1.35, a + r, b, a, b + r * 1.35, a - r, b); x.lineWidth = 5; x.strokeStyle = '#140a04'; x.stroke(p); x.fillStyle = k; x.fill(p); }
  function disegna() {
    const s = c.tela.width / c.lato, d = (c.lato - vista) / 2, mio = cx.arch.stato?.livello ?? 1, scritte: [number, number, string, string, number][] = []; x.imageSmoothingQuality = 'high'; x.drawImage(c.tela, d * s, d * s, vista * s, vista * s, 0, 0, n, n); x.fillStyle = '#c89a5a26'; x.fillRect(0, 0, n, n); x.fillStyle = alone(x, n / 2, n / 2, n * 0.74, '#00000000', '#00000000', '#1a0e0488', '#0a0502f0'); x.fillRect(0, 0, n, n);
    x.strokeStyle = '#e8d2a022'; x.lineWidth = 1.5; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo((i * n) / 6, 0); x.lineTo((i * n) / 6, n); x.moveTo(0, (i * n) / 6); x.lineTo(n, (i * n) / 6); x.stroke(); }
    for (const z of M?.sicure ?? []) { const r = (z.raggio / vista) * n; x.strokeStyle = '#9fe08a'; x.setLineDash([12, 10]); x.lineWidth = 3; x.beginPath(); x.arc(px(z.x), px(z.z), r, 0, 7); x.stroke(); x.setLineDash([]); scritte.push([px(z.x), px(z.z) + r + 26, dati?.centro ?? t('mappa.villaggio'), '#ffe2a0', 32]); }
    for (const b of M?.branchi ?? []) { const m = MOSTRI.get(b.mostro); if (!m) continue; const dl = m.livello - mio, k = dl > 5 ? '#ff5a40' : dl > 2 ? '#ffa04a' : dl < -8 ? '#a8a498' : '#e8d070'; x.fillStyle = alone(x, px(b.x), px(b.z), (b.raggio / vista) * n * 1.5, k + '88', k + '00'); x.fillRect(px(b.x) - 90, px(b.z) - 90, 180, 180); scritte.push([px(b.x), px(b.z), `${m.nome} · ${m.livello}`, k, 25]); }
    for (const p of M?.png ?? []) rombo(px(p.x), px(p.z), 9, '#ffd24a');
    for (const e of cx.arch.enti.values()) if (e.e.tipo === 'pietra') { x.fillStyle = alone(x, px(e.x), px(e.z), 46, '#ff8a2acc', '#ff6a1a00'); x.fillRect(px(e.x) - 50, px(e.z) - 50, 100, 100); rombo(px(e.x), px(e.z), 14, '#ffb04a'); scritte.push([px(e.x), px(e.z) + 42, e.e.nome, '#ffb868', 27]); }
    for (const g of cx.arch.gruppo?.membri ?? []) if (g.id !== cx.arch.io) { rombo(px(g.x), px(g.z), 10, '#5fd0ff'); scritte.push([px(g.x), px(g.z) + 34, g.nome, '#a8e6ff', 23]); }
    if (meta) { x.strokeStyle = '#ffe08a'; x.lineWidth = 4; for (const r of [10, 22]) { x.beginPath(); x.arc(px(meta.x), px(meta.z), r, 0, 7); x.stroke(); } }
    const io = cx.arch.enti.get(cx.arch.io); if (io) { x.save(); x.translate(px(io.x), px(io.z)); x.rotate(Math.PI - io.dir); x.shadowColor = '#000'; x.shadowBlur = 12; const p = poligono(0, -28, 19, 22, 0, 11, -19, 22); x.fillStyle = sfuma(x, 0, -28, 0, 22, '#ffffff', '#ffc84a'); x.fill(p); x.lineWidth = 4; x.strokeStyle = '#5a2404'; x.stroke(p); x.restore(); }
    // le targhette per ultime e mai una sull'altra (IN10)
    const messe: number[][] = []; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [a, b, s1, k, g0] of scritte) { const g = g0 * (cx.tocco ? 1.75 : 1); x.font = `700 ${g}px 'Alegreya Sans',sans-serif`; const w = x.measureText(s1).width + 26, h = g * 1.45, xx = Math.max(w / 2 + 8, Math.min(n - w / 2 - 8, a)); let y = b; for (let i = 0; i < 8 && messe.some((r) => Math.abs(r[0] - xx) < (r[2] + w) / 2 + 4 && Math.abs(r[1] - y) < (r[3] + h) / 2 + 4); i++) y += h * 0.6; messe.push([xx, y, w, h]); x.fillStyle = '#0c0806d8'; x.fillRect(xx - w / 2, y - h / 2, w, h); x.strokeStyle = '#a98f5e'; x.lineWidth = 1.5; x.strokeRect(xx - w / 2, y - h / 2, w, h); x.fillStyle = k; x.fillText(s1, xx, y + 1); }
  }
  const vai = (m: { x: number; z: number }) => { meta = { x: m.x, z: m.z }; cx.azione({ a: 'vai', ...meta }); cx.avviso(t('mappa.vai')); disegna(); };
  /** segni della carta e branchi con il livello: si tocca una riga e ci si va */
  function legenda() {
    const io = cx.arch.enti.get(cx.arch.io), mio = cx.arch.stato?.livello ?? 1, segno = (k: string, f: string) => el('div', 'voce', el('i', 'punto k-' + f), el('span', '', t('mappa.' + k))), visti = new Set<string>();
    const branchi = [...(M?.branchi ?? [])].sort((a, b) => (MOSTRI.get(a.mostro)?.livello ?? 0) - (MOSTRI.get(b.mostro)?.livello ?? 0) || Math.hypot(a.x - (io?.x ?? 0), a.z - (io?.z ?? 0)) - Math.hypot(b.x - (io?.x ?? 0), b.z - (io?.z ?? 0))).filter((b) => MOSTRI.has(b.mostro) && !visti.has(b.mostro) && visti.add(b.mostro));
    const png = (M?.png ?? []).map((p) => { const b = el('button', 'voce', el('i', 'punto k-png'), el('span', '', t('png.' + p.id))); b.addEventListener('click', () => vai(p)); return b; });
    const mostri = branchi.map((b) => { const m = MOSTRI.get(b.mostro)!, dl = m.livello - mio, r = el('button', 'voce ' + (dl > 5 ? 'forte' : dl > 2 ? 'duro' : dl < -8 ? 'debole' : ''), el('span', '', m.nome), el('b', '', String(m.livello))); r.addEventListener('click', () => vai(b)); return r; });
    return el('div', 'legenda', el('div', 'segni', segno('tu', 'tu'), segno('gruppo', 'gruppo'), segno('pietra', 'pietra'), segno('sicura', 'sicura')), png.length > 0 && el('div', 'capo', el('span', '', t('mappa.persone'))), ...png, mostri.length > 0 && el('div', 'capo', el('span', '', t('mappa.mostri'))), ...mostri);
  }
  q.addEventListener('click', (e) => { const r = q.getBoundingClientRect(); vai({ x: ((e.clientX - r.x) / r.width - 0.5) * vista, z: ((e.clientY - r.y) / r.height - 0.5) * vista }); });
  disegna(); return { titolo: dati?.nome, larga: 860, nodo: el('div', 'mappa', el('div', 'foglio', q, el('p', 'spiega', t('mappa.aiuto'))), legenda()), ogni() { const o = Math.floor(cx.arch.ora * 4); if (o !== ultimo) { ultimo = o; disegna(); } } };
};

interface Ruolo { id: string; nome: string; effetto: string; valori: Record<string, number>; dalComando: number }
const RUOLI = DATI.gruppo.ruoli as unknown as Ruolo[];
/** il valore del gradino più alto raggiunto (come nella simulazione) */
const gradino = (v: Record<string, unknown>, l: number) => Object.entries(v).reduce((u, [k, x]) => (typeof x === 'number' && l >= +k ? x : u), 0);
export const gruppo: Costruttore = (cx, f) => {
  const nodo = el('div', 'gruppo-f'); let sceglie: number | null = null;
  /** i sette ruoli da dare a un compagno: spenti quelli che il Comando non permette ancora */
  function ruoliPer(chi: number, suo: string | undefined, comando: number, presi: Map<string, number>, pieno: boolean) {
    const uguali = comando >= DATI.gruppo.comando.massimo ? DATI.gruppo.stessoRuolo.a20 : DATI.gruppo.stessoRuolo.finoA19, dai = (ruolo: string | null) => { cx.invia({ t: 'gruppo', azione: 'ruolo', chi, ruolo }); sceglie = null; disegna(); };
    return el('div', 'ruoli', ...RUOLI.map((r) => { const chiuso = comando < r.dalComando, b = el('button', 'ruolo' + (suo === r.id ? ' si' : ''), copia(iconaAbilita('ruolo_' + r.id)), el('div', '', el('b', '', r.nome), el('small', '', chiuso ? t('gruppo.dal_comando', { n: r.dalComando }) : `+${perc(gradino(r.valori, comando))} ${r.effetto}`))); b.disabled = chiuso || (suo !== r.id && ((pieno && !suo) || (presi.get(r.id) ?? 0) >= uguali)); b.addEventListener('click', () => dai(suo === r.id ? null : r.id)); return b; }), suo ? bottone(t('gruppo.togli_ruolo'), () => dai(null)) : false);
  }
  function disegna() {
    const g = cx.arch.gruppo, s = cx.arch.stato, mio = cx.arch.io; nodo.replaceChildren(); if (!s) return; const capo = !g || g.capo === mio, sicuro = (k: string, chi: string, fai: () => void) => bottone(t('gruppo.' + k), () => f.chiedi(t(`gruppo.${k}_sicuro`, { nome: chi }), t('gruppo.' + k), fai));
    if (!g) nodo.append(el('p', 'spiega', t('gruppo.vuoto')));
    else {
      nodo.append(el('div', 'premi', el('span', '', t('gruppo.bonus', { p: perc(g.bonusEsp) })), el('span', '', t('gruppo.affiatamento', { p: perc(g.affiatamento) }))));
      const comando = g.comando ?? 0, quanti = g.ruoli ?? 0, presi = new Map<string, number>(); let dati = 0; for (const m of g.membri) if (m.ruolo) { dati++; presi.set(m.ruolo, (presi.get(m.ruolo) ?? 0) + 1); }
      if (comando || capo) nodo.append(el('p', 'spiega comando', quanti ? t('gruppo.comando', { n: comando, dati, quanti }) : t('gruppo.senza_comando')));
      for (const m of g.membri) { const r = el('div', 'membro' + (m.vicino ? '' : ' lontano'), el('div', 'volto', ritratto(m.classe, 'm')), el('div', 'chi', el('span', '', m.id === g.capo && copia(simbolo('corona', 32)), m.nome), el('small', '', `${t('classe.' + m.classe)} · ${t('nome.livello', { n: m.livello })}`), !m.vicino && m.id !== mio && el('small', '', t('gruppo.lontano'))), el('small', 'stato', m.id === mio ? t('gruppo.tu') : '')), ruolo = RUOLI.find((k) => k.id === m.ruolo); if (ruolo) { const i = el('i', 'insegna', copia(iconaAbilita('ruolo_' + ruolo.id))); i.title = `${ruolo.nome}: ${ruolo.effetto}`; r.insertBefore(i, r.lastChild); }
        if (capo && quanti && m.id !== mio) r.append(bottone(t('gruppo.da_ruolo'), () => { sceglie = sceglie === m.id ? null : m.id; disegna(); }, sceglie === m.id ? 'si' : '')); if (capo && m.id !== mio) r.append(sicuro('capo', m.nome, () => cx.invia({ t: 'gruppo', azione: 'capo', chi: m.id })), sicuro('espelli', m.nome, () => cx.invia({ t: 'gruppo', azione: 'espelli', chi: m.id }))); nodo.append(r); if (capo && quanti && sceglie === m.id && m.id !== mio) nodo.append(ruoliPer(m.id, m.ruolo, comando, presi, dati >= quanti)); }
      const modi = el('div', 'scelta'); for (const m of ['equa', 'livello'] as const) { const b = bottone(t('gruppo.modo_' + m), () => cx.invia({ t: 'gruppo', azione: 'modo', modo: m }), g.modo === m ? 'si' : ''); b.disabled = !capo; modi.append(b); } nodo.append(el('div', 'capo', el('span', '', t('gruppo.divisione'))), modi, el('p', 'spiega', t('gruppo.spiega_' + g.modo)), sicuro('esci', '', () => cx.invia({ t: 'gruppo', azione: 'esci' })));
    }
    if (!capo) return; const io = cx.arch.enti.get(mio), dist = (n: { x: number; z: number }) => (io ? Math.hypot(n.x - io.x, n.z - io.z) : 0), vicini = [...cx.arch.enti].filter(([id, n]) => n.e.tipo === 'giocatore' && id !== mio && !n.e.ostile && !g?.membri.some((m) => m.id === id)).sort((a, b) => dist(a[1]) - dist(b[1])).slice(0, 5);
    nodo.append(el('div', 'capo', el('span', '', t('gruppo.vicini')))); if (!vicini.length) nodo.append(el('p', 'spiega', t('gruppo.nessuno_vicino'))); for (const [id, n] of vicini) nodo.append(el('div', 'membro', el('div', 'chi', el('span', '', n.e.nome), el('small', '', t('nome.livello', { n: n.e.livello }))), bottone(t('gruppo.invita'), () => cx.invia({ t: 'gruppo', azione: 'invita', chi: id }), 'forte')));
  }
  disegna(); return { larga: 560, nodo, aggiorna(c) { if (c.has('gruppo')) disegna(); } };
};

export const impostazioni: Costruttore = (cx) => {
  const nodo = el('div', 'impostazioni'); let aspetta: AzioneTasto | null = null;
  const ascolta = (e: KeyboardEvent) => { if (!aspetta) return; e.preventDefault(); e.stopImmediatePropagation(); const T = cx.imp.tasti; if (e.code !== 'Escape') { const altro = (Object.keys(T) as AzioneTasto[]).find((k) => T[k] === e.code); if (altro) T[altro] = T[aspetta]; T[aspetta] = e.code; cx.applica(); } aspetta = null; disegna(); }; window.addEventListener('keydown', ascolta, true);
  function disegna() {
    const i = cx.imp, capo = (k: string) => el('div', 'capo', el('span', '', t(k)));
    const corsa = (k: string, v: number, min: number, max: number, f: (v: number) => void) => { const c = el('input'), b = el('b', '', perc(v)), dip = () => c.style.setProperty('--p', `${((+c.value - min) / (max - min)) * 100}%`); Object.assign(c, { type: 'range', min: String(min), max: String(max), step: '0.05', value: String(v) }); dip(); c.addEventListener('input', () => { dip(); b.textContent = perc(+c.value); f(+c.value); }); c.addEventListener('change', () => cx.applica()); return el('label', 'corsa', el('span', '', t(k)), c, b); };
    const spunta = (k: 'nomi' | 'danni' | 'mancino' | 'vibra') => { const b = el('button', 'spunta' + (i[k] ? ' si' : ''), el('i'), el('span', '', t('imp.' + k))); b.addEventListener('click', () => { i[k] = !i[k]; classe(b, 'si', i[k]); cx.applica(); }); return b; };
    const colori = el('div', 'scelta', ...(['no', 'rossoverde', 'blugiallo'] as const).map((k) => bottone(t('imp.colori_' + k), () => { i.daltonici = k; cx.applica(); disegna(); }, i.daltonici === k ? 'si' : '')));
    nodo.replaceChildren(el('div', 'col', capo('imp.audio'), ...(['generale', 'musica', 'effetti', 'ambiente'] as const).map((k) => corsa('imp.' + k, i.volumi[k], 0, 1, (v) => { i.volumi[k] = v; cx.applica(); })), capo('imp.interfaccia'), corsa('imp.scala', i.scala, 0.8, 1.3, (v) => { i.scala = v; }), spunta('nomi'), spunta('danni'), cx.tocco && spunta('mancino'), cx.tocco && spunta('vibra'), capo('imp.colori'), colori));
    if (cx.tocco) return; const l = el('div', 'tasti'); for (const k of Object.keys(TASTI_BASE) as AzioneTasto[]) l.append(el('div', 'riga', el('span', '', t('tasto.' + k)), bottone(aspetta === k ? '…' : nomeTasto(i.tasti[k]), () => { aspetta = k; disegna(); }, 'piccolo' + (aspetta === k ? ' si' : ''))));
    nodo.append(el('div', 'col', capo('imp.comandi'), l, el('p', 'spiega', t(aspetta ? 'imp.premi_tasto' : 'imp.cambia_tasto')), bottone(t('imp.ripristina'), () => { i.tasti = { ...TASTI_BASE }; cx.applica(); disegna(); })));
  }
  disegna(); return { larga: cx.tocco ? 440 : 780, nodo, chiusa() { window.removeEventListener('keydown', ascolta, true); } };
};

export const morte: Costruttore = (cx) => { const vai = (dove: 'qui' | 'villaggio') => () => cx.invia({ t: 'rialzati', dove }); return { larga: 440, nodo: el('div', 'morte', el('p', '', t('morte.testo')), el('p', 'spiega', t('morte.eco')), el('div', 'due', bottone(t('morte.qui'), vai('qui')), bottone(t('morte.villaggio'), vai('villaggio'), 'forte'))) }; };
