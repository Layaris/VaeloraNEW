// Dal catalogo all'icona e alla scheda di un oggetto.
import type { Oggetto, StatoGiocatore } from '@vaelora/protocol';
import { armiDi, caselleEco, CONTRO_FAMIGLIA, frammentoDi, INCRINATA, prezzoVendita, PROTEZIONI, RARITA, statisticheOggetto, voceCatalogo, type VoceCatalogo } from '@vaelora/shared';
import { copia, el, decimali, haTesto, num, t, tr } from './dom.ts';
import { TIPI_MESTIERI } from './icone-mestieri.ts';
import { iconaOggetto } from './icone-oggetti.ts';
import type { Tela } from './pennello.ts';

const DIRETTE = new Set(['spada', 'spadone', 'pugnali', 'arco', 'campana', 'ventaglio', 'corazza', 'tenuta', 'veste', 'scudo', 'faretra', 'catalizzatore', 'elmo', 'stivali', 'bracciali', 'collana', 'orecchini', 'cintura', 'pozione_vita', 'pozione_mana', 'libro', 'anello_del_giuramento', 'sale_dell_espiazione', 'mantello_del_viandante_senza_nome']);
/** Gli altri si riconoscono dalla prima parola del nome (corno_intagliato = corno), la stessa delle immagini in indice.json: un'immagine nuova si aggancia da sola. Le tre pergamene e gli Echi hanno ciascuno il suo aspetto: lì conta il nome intero (gli Echi senza il grado). */
const ALTRE: Record<string, string> = { piatti: 'infuso' };
const PROTETTE = new Set(['anello_del_giuramento', 'sale_dell_espiazione', 'mantello_del_viandante_senza_nome']);
/** I pezzi con un nome loro (campo `solo` del catalogo) hanno la forma del loro tipo e un'immagine propria: 'spada@cripta' cerca spada_cripta.webp */
export const formaDi = (v: Pick<VoceCatalogo, 'id' | 'tipo' | 'solo'>) => { if (DIRETTE.has(v.tipo)) return v.solo ? `${v.tipo}@${v.solo}` : v.tipo; if (v.tipo === 'ricerca' || v.tipo === 'uovo' || v.tipo === 'chiave' || PROTETTE.has(v.id)) return v.id; if (TIPI_MESTIERI.has(v.tipo)) return `${v.tipo}:${v.id}`; if (/^(pergamena|frammento)_/.test(v.id)) return v.id.replace(/_\d+$/, ''); const p = v.id.split('_')[0]; return ALTRE[p] ?? p; };
export const iconaDi = (id: string, piu = 0, casella = 96): Tela => { const v = voceCatalogo(id); return copia(iconaOggetto(formaDi(v), v.serie ?? v.livello, piu, casella)); };
export const coloreRarita = (o: Pick<Oggetto, 'rarita'>) => RARITA.get(o.rarita)?.colore ?? '#E6E6E6';
export const nomeOggetto = (o: Pick<Oggetto, 'id' | 'piu'>) => tr(voceCatalogo(o.id).nome) + (o.piu ? ` +${o.piu}` : '');
/** 'attacco %' + 5 = "+5% attacco"; 'danni da giocatori -%' + 3 = "-3% danni da giocatori" */
/** "+4% attacco"; senza valore solo il nome, per gli elenchi */
export const nomeIncisione = (tutto: string, valore?: number) => { const [tipo, quale] = tutto.split(':') as [string, string?], nome = quale && tipo === CONTRO_FAMIGLIA ? t('incisione.contro', { f: tr(quale) }) : tr(tipo.replace(/\s*-?%?$/, '')); return valore === undefined ? (/-%?$/.test(tipo) ? '- ' : '+ ') + nome : `${/-%?$/.test(tipo) ? '-' : '+'}${num(valore)}${/%/.test(tipo) ? '%' : ''} ${nome}`; };

/** Che cosa fa, detto al giocatore: i testi scritti per chi progetta (materiali, frammenti) diventano frasi nostre. */
export function effettoOggetto(v: VoceCatalogo): string {
  for (const k of ['cosa.' + v.id, 'cosa.' + v.tipo, 'cosa.' + v.categoria]) if (haTesto(k)) return t(k, { n: PROTEZIONI.sale.fama }); if (!v.effetto) return '';
  const m = /^(.+?)( -)?( ?%)? ([\d.]+)$/.exec(v.effetto); if (v.categoria === 'frammento' && m) return `${m[2] ? '-' : '+'}${decimali(m[4])}${m[3] ? '%' : ''} ${haTesto('cosa_su.' + m[1]) ? t('cosa_su.' + m[1]) : tr(m[1])}`;
  const s = tr(v.effetto); return s[0].toUpperCase() + s.slice(1);
}
/** Riga "Attacco 120 (+14)" con il confronto: freccia e colore, così si legge anche senza colori. */
function riga(nome: string, v: number, prima: number | null) {
  const r = el('div', 'riga', el('span', '', nome), el('b', '', num(v)));
  if (prima !== null) { const d = Math.round(v) - Math.round(prima); r.append(el('i', d > 0 ? 'su' : d < 0 ? 'giu' : 'pari', d === 0 ? '=' : (d > 0 ? '▲ ' : '▼ ') + num(Math.abs(d)))); }
  return r;
}
/** Due righe: il nome e il valore che conta di più, con la freccia del confronto. Chi non ha numeri dice che cosa fa. */
export function schedaBreve(o: Oggetto, st: StatoGiocatore | null): HTMLElement {
  const v = voceCatalogo(o.id), s = statisticheOggetto(o), addosso = v.posto && st ? st.indossato[v.posto] : undefined, c = addosso ? statisticheOggetto(addosso) : { attArma: 0, difesa: 0 }, primo = s.attArma >= s.difesa ? (['attacco', s.attArma, c.attArma] as const) : (['difesa', s.difesa, c.difesa] as const);
  const n = el('div', 'breve', el('b', 'nome-b', nomeOggetto(o)), primo[1] ? riga(t('stat.' + primo[0]), primo[1], primo[2]) : el('div', 'riga', el('span', '', effettoOggetto(v) || t('ogg.livello', { n: v.livello })))); n.style.setProperty('--rar', coloreRarita(o)); return n;
}
/** Una riga sola per gli elenchi delle botteghe: "Attacco 120 ▲ 14" rispetto a quello che si porta. Niente se il pezzo non ha attacco né difesa. */
export function valoreInRiga(o: Oggetto, st: StatoGiocatore | null): HTMLElement | null {
  const v = voceCatalogo(o.id), s = statisticheOggetto(o), n = Math.max(s.attArma, s.difesa); if (!v.posto || !n) return null; const k = s.attArma >= s.difesa ? 'attArma' : 'difesa', a = st?.indossato[v.posto], d = Math.round(n) - Math.round(a ? statisticheOggetto(a)[k] : 0), r = el('small', 'vale', t('stat.' + (k === 'attArma' ? 'attacco' : 'difesa')) + ' ', el('b', '', num(n)));
  if (st && v.classi.includes(st.classe)) r.append(el('i', d > 0 ? 'su' : d < 0 ? 'giu' : 'pari', d ? (d > 0 ? ' ▲ ' : ' ▼ ') + num(Math.abs(d)) : ' =')); return r;
}
/** Scheda completa, con confronto con quello che si indossa. */
export function schedaOggetto(o: Oggetto, st: StatoGiocatore | null, opz: { indossato?: boolean; /** vuoto: non è roba mia, quanto vale non interessa */ prezzo?: string; /** grana dell'icona */ icona?: number } = {}): HTMLElement {
  const v = voceCatalogo(o.id), s = statisticheOggetto(o), addosso = !opz.indossato && v.posto && st ? st.indossato[v.posto] : undefined, c = addosso ? statisticheOggetto(addosso) : v.posto && !opz.indossato ? { attArma: 0, difesa: 0 } : null;
  const testa = el('div', 'testa', el('div', 'miniatura', iconaDi(o.id, o.piu, opz.icona ?? 64)), el('div', '', el('h4', '', nomeOggetto(o)), el('small', '', `${t('rarita.' + o.rarita)} · ${t('categoria.' + v.categoria)}`)));
  const d = el('div', 'scheda', testa); d.style.setProperty('--rar', coloreRarita(o));
  if (s.attArma) d.append(riga(t('stat.attacco'), s.attArma, c && c.attArma));
  // chi può scegliere tra due armi da vicino legge in una riga che cosa cambia (dati/classi.json)
  const chiave = `ogg.arma_${st?.classe}_${v.tipo}`; if (st && v.posto === 'arma' && haTesto(chiave)) {
    const mie = armiDi(st.classe), a = mie.find((k) => k.tipo === v.tipo)!, altra = a.abilitaDi && st.via && st.via !== a.abilitaDi; /* le frecce non prendono la forza dei pugnali */ d.append(el('div', 'nota', t(altra ? chiave + '_solo' : chiave, { v: decimali(a.colpiAlSecondo), a: Math.round(((a.abilita ?? 1) - 1) * 100), c: Math.round(((a.colpo ?? 1) / (mie[0]!.colpo ?? 1) - 1) * 100) })));
  }
  if (s.difesa) d.append(riga(t('stat.difesa'), s.difesa, c && c.difesa));
  for (const i of o.incisioni ?? []) d.append(el('div', 'incisione', nomeIncisione(i.tipo, i.valore)));
  for (const k of caselleEco(o)) d.append(el('div', frammentoDi(k) ? 'incisione' : 'nota' + (k === INCRINATA ? ' no' : ''), frammentoDi(k) ? `◆ ${effettoOggetto(voceCatalogo(k))}` : `◇ ${t(k ? 'eco.scheda_incrinata' : 'eco.scheda_vuota')}`));
  const cosa = effettoOggetto(v); if (cosa) d.append(el('p', '', cosa)); const eco = frammentoDi(o.id); if (eco) d.append(el('div', 'nota', t('eco.dove_' + eco.dove)));
  if (v.posto || v.livello > 1) d.append(el('div', 'nota' + (st && st.livello < v.livello ? ' no' : ''), t('ogg.livello', { n: v.livello })));
  if (v.classi.length < 4) d.append(el('div', 'nota' + (st && !v.classi.includes(st.classe) ? ' no' : ''), v.classi.map((k) => t('classe.' + k)).join(', ')));
  if (addosso) d.append(el('div', 'nota', t('ogg.confronto', { nome: nomeOggetto(addosso) })));
  if (o.bloccato) d.append(el('div', 'nota', t('ogg.bloccato')));
  if (opz.prezzo !== '') d.append(el('div', 'prezzo', copia(iconaOggetto('aurei', 1, 0, 32)), opz.prezzo ?? t('ogg.vale', { n: num(prezzoVendita(o)) })));
  return d;
}
