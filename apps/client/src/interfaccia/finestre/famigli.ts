// I famigli (docs/14.2): quelli che si hanno, chi segue, che cosa fanno e quanto manca a crescere, le uova da aprire e la fusione dall'Allevatrice.
// Il server decide tutto: qui si mostrano gli stessi conti (shared/famigli.ts) e si tiene premuto due secondi per la fusione.
import type { Comando, Famiglio, Oggetto } from '@vaelora/protocol';
import { crescitaDi, DATI, preventivoFusione, RARITA_FAMIGLI, resaDi, SPECIE, specieUovo, stadioDi, type SpecieFamiglio, type Utilita, utilitaDi } from '@vaelora/shared';
import type { Contesto } from '../contesto.ts';
import { bottone, classe, copia, el, num, perc, scrivi, t, tr } from '../dom.ts';
import { simbolo } from '../icone-oggetti.ts';
import { iconaDi } from '../oggetti-ui.ts';
import { ritrattoFamiglio } from '../ritratti-famigli.ts';
import type { Costruttore } from './telaio.ts';

const D = DATI.famigli, F = D.fusione, TIENI = F.tieniSecondi * 1000;
const FOGLIO = `
.fam{display:grid;grid-template-columns:minmax(0,318u) minmax(0,1fr);gap:0 18u;align-items:start}.fam .lista-f{display:grid;gap:9u;align-content:start;min-width:0}.fam .griglia-f{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7u}
.fam .f-uno{position:relative;display:grid;justify-items:center;gap:2u;padding:6u 3u 5u;min-width:0;border:1.5u solid #4a3d28;background:#0e0a07;cursor:pointer;font:500 14.5u/1.1 'Alegreya Sans',sans-serif;color:#d8ccb0;text-align:center}.fam .f-uno .ic{width:56u;height:56u}.fam .f-uno span{overflow-wrap:anywhere}.fam .f-uno.si{border-color:#ffc85a;background:linear-gradient(#4a3414,#1c1208);color:#ffe9b8}.fam .f-uno.no{color:#a89c82}.fam .f-uno.no>.ic{opacity:.4}.fam .f-uno small{font-size:max(14u,12px);color:#ffb98a}.fam .f-uno i.segue{position:absolute;left:4u;top:4u;width:15u;height:15u;border-radius:50%;background:#7fd45a;border:2u solid #10200a}.fam .f-uno i.chiuso-f{position:absolute;right:3u;top:3u;width:19u;height:19u}.fam .f-uno i.chiuso-f .ic{width:100%;height:100%}.fam .f-uno b.mm{position:absolute;right:4u;top:3u;font:700 15u 'Alegreya Sans',sans-serif;color:#fff;text-shadow:0 1u 3u #000,0 0 3u #000}
.fam .vuoto-f{padding:12u;border:1.5u dashed #57482f;color:#cdbf9f;font-size:16.5u;line-height:1.3}.fam .dono-f{display:grid;grid-template-columns:62u minmax(0,1fr);gap:6u 11u;align-items:center;padding:9u;border:1.5u solid #b08f55;background:linear-gradient(#3a2a12e6,#171008e6)}.fam .dono-f .ic{width:62u;height:62u}.fam .dono-f p{margin:0;font-size:16.5u;line-height:1.25;color:#f0e2c0}.fam .dono-f .bt{grid-column:1/-1;width:100%}
.fam .uno-f{display:grid;gap:9u;padding:13u;border:1.5u solid #6d5b3e;background:linear-gradient(#241a11e6,#100b07e6);min-width:0}.fam .chi-f{display:grid;grid-template-columns:118u minmax(0,1fr);gap:0 15u;align-items:center}.fam .chi-f>.ic{width:118u;height:118u}.fam .chi-f h4{margin:0;font:600 23u/1.12 Cinzel,serif;color:#f6deA4;overflow-wrap:anywhere}.fam .chi-f small{display:block;font-size:16.5u;color:#cdbf9f}.fam .chi-f .rar{font-weight:700;color:var(--rar)}
.fam .avanza{height:11u;background:#0a0705;border:1u solid #57482f;margin-top:3u}.fam .chi-f .stadio-f{margin-top:5u;color:#d6f0b4}.fam .avanza i{display:block;height:100%;background:linear-gradient(#a8d878,#4f8a34)}
.fam .fa-f{display:grid;gap:5u;margin:0;padding:0;list-style:none}.fam .fa-f li{display:flex;justify-content:space-between;gap:10u;align-items:baseline;padding:5u 9u;background:#0a0705a0;border-left:3u solid #b08f55;font-size:17u;line-height:1.2;color:#eadfc4}.fam .fa-f li b{color:#a8e08a}.fam .fa-f li small{flex:none;font-size:15u;color:#b9ab8c}.fam .fatti-f{display:grid;grid-template-columns:1fr 1fr;gap:8u}.fam .fatti-f .bt{width:100%;min-width:0}.fam .spiega{margin:0}
.fam .nome-f{display:flex;gap:8u}.fam .nome-f input{flex:1;min-width:0;height:max(38u,44px);padding:0 10u;font:700 max(16px,17u) 'Alegreya Sans',sans-serif;color:#ffdf8a;background:#17110c;border:1.5u solid #6e5a38;pointer-events:auto;user-select:text;-webkit-user-select:text}.fam .nome-f .bt{flex:none;width:auto;min-width:92u}
.fam .fonde{display:grid;grid-template-columns:minmax(0,1fr) 26u minmax(0,1fr);gap:7u;align-items:center}.fam .fonde .f-uno{min-height:104u;align-content:center;font-size:16u}.fam .fonde .f-uno .ic{width:68u;height:68u}.fam .fonde .piu-f{font:700 27u Cinzel,serif;color:#e0c080;text-align:center}.fam .fonde .f-uno.vuoto-p{border-style:dashed;color:#9c8f74}
.fam .aspetti{display:flex;gap:8u;align-items:center;font-size:16.5u;color:#cdbf9f}.fam .aspetti span{flex:1}.fam .aspetti button{width:max(52u,44px);height:max(52u,44px);padding:2u;border:2u solid #4a3d28;border-radius:50%;background:none;cursor:pointer}.fam .aspetti button.si{border-color:#ffc85a;box-shadow:0 0 9u #ffb84a80}.fam .aspetti .ic{width:100%;height:100%}
.fam .conti-f{display:grid;grid-template-columns:1fr 1fr;gap:8u}.fam .conti-f>div{display:grid;justify-items:center;padding:6u;background:#0a0705a0;border:1u solid #4a3d28}.fam .conti-f b{font:700 27u/1.1 Cinzel,serif;color:#ffd977}.fam .conti-f b.basso{color:#ff9a6a}.fam .conti-f b.no{color:#ff7a5a}.fam .conti-f small{font-size:15u;color:#cdbf9f}.fam .rischio{margin:0;padding:8u 10u;border:1.5u solid #a03a24;background:#2c0c06d0;font-size:17u;line-height:1.28;color:#ffd0bc}.fam .rischio b{color:#fff}.fam .perdi-f>div{display:flex;flex-wrap:wrap;gap:1u 16u}.fam .perdi-f b+b::before{content:'+ ';color:#ff9a7a}.tocco .fam .perdi-f{position:sticky;top:0;z-index:2;background:#3a120a}.fam .aspetti small{display:block;font-weight:700;color:#d6f0b4}
.fam .tieni{position:relative;overflow:hidden;width:100%;touch-action:none;-webkit-touch-callout:none}.fam .tieni i{position:absolute;inset:0;transform:scaleX(0);transform-origin:left;background:linear-gradient(90deg,#ff8a2a80,#ffd977b0)}.fam .tieni.preme i{transform:scaleX(1);transition:transform ${F.tieniSecondi}s linear}.fam .tieni span{position:relative}
.fam .esito-f{display:grid;justify-items:center;gap:10u;text-align:center;padding:16u 12u}.fam .esito-f .ic{width:150u;height:150u}.fam .esito-f.bene .ic{animation:f-nasce .9s cubic-bezier(.2,1.5,.4,1);border:2u solid #ffc85a;border-radius:10u;box-shadow:0 0 26u #ffb84a}.fam .esito-f h4{margin:0;font:600 25u/1.15 Cinzel,serif;color:#ffe2a0}.fam .esito-f.male h4{color:#ffb09a}.fam .esito-f .persi{display:flex;gap:16u}.fam .esito-f .persi .ic{width:92u;height:92u;filter:grayscale(1) brightness(.55)}.fam .esito-f .fa-f{width:100%;text-align:left}.fam .esito-f p{margin:0;font-size:17.5u;line-height:1.3;color:#e4d8bc}@keyframes f-nasce{0%{transform:scale(.3);opacity:0}}
.pulsanti .p-famigli{display:none}.pulsanti .p-famigli.si{display:block}
/* telefono dritto: a fianco delle due colonne, così la colonna non si allunga fin sopra le richieste */.verticale .pulsanti .p-famigli{position:absolute;right:calc(100% + 4u);top:calc(max(44px,45u) + 4u)}.tocco .fam .f-uno{min-height:max(84u,44px)}.verticale .fam{grid-template-columns:minmax(0,1fr);gap:13u}.verticale .fam>.uno-f{order:-1}.verticale .fam .griglia-f{grid-template-columns:repeat(4,minmax(0,1fr))}.tocco:not(.verticale) .fam{grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:0 13u}.tocco:not(.verticale) .fam .uno-f{padding:9u;gap:7u}.tocco:not(.verticale) .fam .chi-f{grid-template-columns:78u minmax(0,1fr);gap:0 11u}.tocco:not(.verticale) .fam .chi-f>.ic{width:78u;height:78u}.tocco:not(.verticale) .fam .chi-f h4{font-size:20u}
.mc-si .fam .esito-f .ic{animation:none}@media (prefers-reduced-motion:reduce){.fam .esito-f .ic{animation:none!important}}`;
const stile = () => { if (document.getElementById('stile-famigli')) return; const s = document.createElement('style'); s.id = 'stile-famigli'; s.textContent = FOGLIO.replace(/(-?\d*\.?\d+)u\b/g, 'calc($1*var(--u))'); document.head.append(s); };

type C = Omit<Extract<Comando, { t: 'famiglio' }>, 't' | 'op'>;
const nomeSpecie = (f: Pick<Famiglio, 'specie'>) => tr(SPECIE.get(f.specie)?.nome ?? f.specie), nomeDi = (f: Pick<Famiglio, 'specie' | 'nome'>) => f.nome ?? nomeSpecie(f), nomeIntero = (f: Pick<Famiglio, 'specie' | 'nome'>) => (f.nome ? `${f.nome}, ${nomeSpecie(f)}` : nomeSpecie(f)), faccia = (specie: string) => copia(ritrattoFamiglio(specie));
/** la rarità della specie; chi è nato da una fusione dice quante cose sa fare */ const rarita = (s: SpecieFamiglio) => RARITA_FAMIGLI.get(s.rarita)!;
const PIU = new Set<Utilita>(['esperienza', 'bersaglio', 'aurei', 'area', 'grossa', 'danno']);
/** raccogliere e segnalare non hanno una percentuale: da Cucciolo sono già interi */ const poiNato = (s: SpecieFamiglio) => t(Object.values(s.utilita).some((v) => v) ? 'famiglio.nato_poi' : 'famiglio.nato_presto');
const quanto = (u: Utilita, v: number) => (PIU.has(u) ? '+' : '-') + perc(v, 1), frase = (u: Utilita) => t('famiglio.fa.' + u, { m: D.utilita.raccolta.metri, q: '{q}' });
/** una riga per utilità: quanto rende adesso, e da Adulto se deve ancora crescere */
function utilita(f: Pick<Famiglio, 'specie' | 'da' | 'ore'>): HTMLElement {
  const adesso = resaDi(f), poi = resaDi({ ...f, ore: Infinity }), piccolo = stadioDi(f.ore) < 3;
  return el('ul', 'fa-f', ...(Object.keys(utilitaDi(f)) as Utilita[]).map((u) => { const v = adesso[u] ?? 0, testo = el('span', ''), [prima, dopo] = frase(u).split('{q}'), q = v ? el('b', '', quanto(u, v)) : ''; if (dopo === undefined) testo.append(q, v ? ' ' : '', prima!); else testo.append(prima!, q, dopo); return el('li', '', testo, v && piccolo ? el('small', '', t('famiglio.da_adulto', { p: quanto(u, poi[u]!) })) : null); }));
}

export const famigli: Costruttore = (cx, f, dati) => {
  stile(); const nodo = el('div', 'fam'); /** di chi si legge a destra: uid di un famiglio o di un uovo */ let scelto = dati ?? '', fonde: { a?: string; b?: string; aspetto?: string } | null = null, esito: HTMLElement | null = null, rinomina = false, preme = 0, aspetta = false, prima = '';
  const st = () => cx.arch.stato!, lista = () => st().famigli?.lista ?? [], uova = () => st().borsa.filter((o): o is Oggetto => !!o && !!specieUovo(o.id)), trova = (uid?: string) => lista().find((x) => x.uid === uid), segue = () => st().famiglio?.uid;
  /** quello che segue cresce di continuo: la crescita di adesso è nello stato a parte */ const vero = (x: Famiglio): Famiglio => (segue() === x.uid ? { ...x, ore: Math.max(x.ore, st().famiglio!.ore) } : x);
  const manda = (c: C, poi?: (dati: any) => void) => { if (aspetta) return; aspetta = true; cx.operazione((op) => ({ t: 'famiglio', op, ...c }) as Comando, (e) => { aspetta = false; if (e.ok) poi?.(e.dati); if (esito) mostra(); else disegna(); }); };
  const vai = (chi: string) => { const d = cx.dove(chi); return d && !d.vicina ? d : null; };
  const smetti = () => { clearTimeout(preme); preme = 0; };

  function tessera(x: Famiglio, si: boolean, tocca: () => void, no = '') {
    const b = el('button', 'f-uno' + (si ? ' si' : '') + (no ? ' no' : ''), faccia(x.specie), el('span', '', nomeDi(x)), no ? el('small', '', t(no.replace('famiglio.', 'famiglio.perche.'))) : null, segue() === x.uid ? el('i', 'segue') : null, x.bloccato ? el('i', 'chiuso-f', copia(simbolo('lucchetto'))) : null); b.title = nomeSpecie(x); b.addEventListener('click', tocca); return b;
  }
  function apri(o: Oggetto, s: SpecieFamiglio) {
    f.chiedi(t('famiglio.apri_chiedi', { nome: tr(s.nome) }), t('famiglio.apri'), () => { if (aspetta) return; const casella = st().borsa.findIndex((k) => k?.uid === o.uid); if (casella < 0) return; aspetta = true;
      cx.operazione((op) => ({ t: 'usa', op, casella }) as Comando, (e) => { aspetta = false; if (e.ok) { const uid = (e.dati as { uid: string }).uid; scelto = uid; esito = finale('bene', [s.id], t('famiglio.nato', { nome: tr(s.nome) }), poiNato(s)); } mostra(); }); });
  }
  const finale = (come: 'bene' | 'male', specie: string[], titolo: string, sotto: string, altro?: HTMLElement) => el('div', 'uno-f esito-f ' + come, come === 'bene' ? faccia(specie[0]!) : el('div', 'persi', ...specie.map(faccia)), el('h4', '', titolo), el('p', '', sotto), altro ?? null, bottone(t('famiglio.avanti'), () => { esito = null; fonde = null; disegna(); }, 'forte'));

  function schedaUovo(o: Oggetto) {
    const s = specieUovo(o.id)!, r = rarita(s), presto = st().livello < s.livello, b = bottone(presto ? t('famiglio.dal_livello', { n: s.livello }) : t('famiglio.apri'), () => apri(o, s), 'forte'); b.disabled = presto || !!o.bloccato || aspetta;
    const testa = el('div', '', el('h4', '', t('famiglio.uovo_di', { nome: tr(s.nome) })), el('small', 'rar', tr(r.nome)), el('small', '', t('famiglio.dal_livello', { n: s.livello }))); const n = el('div', 'uno-f', el('div', 'chi-f', iconaDi(o.id, 0, 128), testa), el('p', 'spiega', t('famiglio.dentro')), utilita({ specie: s.id, da: [s.id], ore: Infinity }), el('p', 'spiega', t('famiglio.chiuso_si_vende')), b); n.style.setProperty('--rar', r.colore); return n;
  }
  function schedaFamiglio(x0: Famiglio) {
    const x = vero(x0), s = SPECIE.get(x.specie)!, r = rarita(s), stadio = D.stadi[stadioDi(x.ore) - 1]!, k = crescitaDi(x.ore), con = segue() === x.uid, dopo = D.stadi[stadioDi(x.ore)];
    const testa = el('div', '', el('h4', '', nomeDi(x)), x.nome ? el('small', '', tr(s.nome)) : null, el('small', 'rar', x.da.length > 1 ? t('famiglio.fuso_da', { n: Object.keys(utilitaDi(x)).length }) : tr(r.nome))); const barra = el('div', 'avanza'), i = el('i'); i.style.width = `${(k ?? 1) * 100}%`; barra.append(i); testa.append(el('small', 'stadio-f', k === null ? tr(stadio.nome) : t('famiglio.cresce', { ora: tr(stadio.nome), p: perc(k), poi: tr(dopo!.nome) })), barra);
    const chiama = con ? bottone(t('famiglio.riposa'), () => manda({ azione: 'congeda', uid: x.uid })) : bottone(t('famiglio.vieni'), () => manda({ azione: 'chiama', uid: x.uid }), 'forte'), pezzi: Node[] = [el('div', 'chi-f', faccia(x.specie), testa), utilita(x)];
    if (rinomina) { const campo = el('input'); Object.assign(campo, { type: 'text', maxLength: 16, value: x.nome ?? '', placeholder: t('famiglio.nome_invito') }); const fatto = () => { const nome = campo.value.trim(); rinomina = false; manda({ azione: 'nome', uid: x.uid, ...(nome && { nome }) }); }; campo.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') fatto(); else if (e.key === 'Escape') { rinomina = false; disegna(); } }); pezzi.push(el('div', 'nome-f', campo, bottone(t('famiglio.va_bene'), fatto, 'forte'))); setTimeout(() => campo.focus({ preventScroll: true })); }
    const fondi = bottone(t(st().livello < F.dalLivello ? 'famiglio.fondi_poi' : 'famiglio.fondi', { n: F.dalLivello }), () => { fonde = { a: con || s.legato || x.bloccato || stadioDi(x.ore) < F.stadioMinimo ? undefined : x.uid }; fonde.aspetto = fonde.a; mostra(); }); fondi.disabled = st().livello < F.dalLivello || lista().length < 2;
    pezzi.push(el('div', 'fatti-f', chiama, bottone(t('famiglio.nome'), () => { rinomina = !rinomina; disegna(); }), bottone(t(x.bloccato ? 'famiglio.sblocca' : 'famiglio.blocca'), () => manda({ azione: 'blocca', uid: x.uid, si: !x.bloccato })), fondi), el('p', 'spiega', t(s.legato ? 'famiglio.legato_a_te' : 'famiglio.solo_mostri')));
    const n = el('div', 'uno-f', ...pezzi); n.style.setProperty('--rar', r.colore); return n;
  }

  // ---------------------------------------------------------------- fusione
  function schedaFusione() {
    const q = fonde!, a = trova(q.a), b = trova(q.b), v1 = a && vero(a), v2 = b && vero(b), p = preventivoFusione(v1, v2, st().livello, st().famigli?.falliti, segue()), posto = (x: Famiglio | undefined, k: 'a' | 'b') => { if (x) return tessera(x, true, () => { q[k] = undefined; disegna(); }); return el('div', 'f-uno vuoto-p', t('famiglio.scegli')); };
    const pezzi: Node[] = [el('div', 'fonde', posto(a, 'a'), el('div', 'piu-f', '+'), posto(b, 'b'))], allev = vai('allevatrice');
    if (!v1 || !v2) pezzi.push(el('p', 'spiega', t('famiglio.fondi_spiega', { p: perc(F.forza) }))); else if (p.motivo) pezzi.push(el('p', 'rischio', t(p.motivo === 'livello' ? 'famiglio.fondi_poi' : p.motivo, { n: F.dalLivello })));
    else {
      if (!q.aspetto || (q.aspetto !== a!.uid && q.aspetto !== b!.uid)) q.aspetto = a!.uid; const scelta = q.aspetto === a!.uid ? v1 : v2, altro = scelta === v1 ? v2 : v1, nuovo = { specie: scelta.specie, da: [...scelta.da, ...altro.da], ore: Math.min(v1.ore, v2.ore) }, poveri = st().aurei < p.aurei;
      if (!p.sicura) pezzi.push(el('div', 'rischio perdi-f', t('famiglio.rischio'), el('div', '', el('b', '', nomeIntero(a!)), el('b', '', nomeIntero(b!)))));   // subito sotto i due, e sul telefono resta in vista scorrendo
      pezzi.push(el('div', 'aspetti', el('span', '', t('famiglio.aspetto'), el('small', '', t('famiglio.nascera', { stadio: tr(D.stadi[stadioDi(nuovo.ore) - 1]!.nome) }))), ...[v1, v2].map((x) => { const c = el('button', x.uid === q.aspetto ? 'si' : '', faccia(x.specie)); c.title = nomeDi(x); c.addEventListener('click', () => { q.aspetto = x.uid; disegna(); }); return c; })), utilita(nuovo),
        el('div', 'conti-f', el('div', '', el('b', p.riuscita < 0.6 ? 'basso' : '', perc(p.riuscita)), el('small', '', t(p.sicura ? 'famiglio.sicura' : 'famiglio.riuscita'))), el('div', '', el('b', poveri ? 'no' : '', num(p.aurei)), el('small', '', t('famiglio.ne_hai', { n: num(st().aurei) })))));
      const c = { uid: a!.uid, altro: b!.uid, aspetto: q.aspetto };
      if (allev) pezzi.push(bottone(t('vai_da.allevatrice'), () => cx.vaiDa('allevatrice'), 'forte'));
      else {
        const testo = el('span', '', t('famiglio.tieni_premuto')), tieni = el('button', 'bt forte tieni', el('i'), testo); tieni.disabled = poveri || aspetta;
        const giu = (e: Event) => { e.preventDefault(); if (preme || tieni.disabled) return; classe(tieni, 'preme', true); cx.operazione((op) => ({ t: 'famiglio', op, azione: 'prepara', ...c }) as Comando, (r) => { if (!r.ok) su(); });
          preme = window.setTimeout(() => { preme = 0; scrivi(testo, t('famiglio.fonde')); manda({ azione: 'fondi', ...c }, (d: { riuscito: boolean; persi: { specie: string; nome?: string }[]; uid?: string; falliti?: number }) => {
            const [x, y] = d.persi.map(nomeDi); if (d.riuscito) { scelto = d.uid!; esito = finale('bene', [scelta.specie], t('famiglio.riuscita_si'), t('famiglio.riuscita_poi', { nome: nomeDi(scelta), n: p.utilita }), utilita(nuovo)); }
            else { const n = d.falliti ?? 0; esito = finale('male', d.persi.map((z) => z.specie), t('famiglio.fallita_si'), t(n < F.fallimentiDiFila ? 'famiglio.fallita_poi' : 'famiglio.fallita_sicura', { a: x!, b: y!, n, m: F.fallimentiDiFila })); }
            q.a = q.b = q.aspetto = undefined; }); }, TIENI); };
        const su = () => { if (preme) smetti(); classe(tieni, 'preme', false); }; tieni.addEventListener('pointerdown', giu); for (const k of ['pointerup', 'pointerleave', 'pointercancel']) tieni.addEventListener(k, su); tieni.addEventListener('contextmenu', (e) => e.preventDefault());
        tieni.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) giu(e); }); tieni.addEventListener('keyup', su); tieni.addEventListener('blur', su); pezzi.push(tieni);
      }
    }
    pezzi.push(bottone(t('famiglio.indietro'), () => { smetti(); fonde = null; disegna(); })); return el('div', 'uno-f', ...pezzi);
  }

  /** la scheda di quello che si tocca è in alto: ci si torna, tranne mentre si sceglie il secondo da fondere */
  const mostra = () => { disegna(); if (cx.tocco && (esito || !fonde || (fonde.a && fonde.b))) nodo.closest('.corpo')?.scrollTo({ top: 0 }); };
  function disegna() {
    if (!cx.arch.stato || preme) return; if (rinomina && document.activeElement?.closest('.nome-f')) return; const l = lista(), u = uova(), pezzi: Node[] = [];
    if (!trova(scelto) && !u.some((o) => o.uid === scelto)) scelto = segue() ?? l[0]?.uid ?? u[0]?.uid ?? '';
    const primo = st().livello >= D.dalLivello && !l.some((x) => x.specie === 'riccio');
    if (!fonde && primo) { const s = cx.dove('saggio'), b = s ? (s.vicina ? null : bottone(t('vai_da.saggio'), () => cx.vaiDa('saggio'))) : bottone(t('famiglio.prendi'), () => manda({ azione: 'riccio' }, (d: { uid: string }) => { scelto = d.uid; esito = finale('bene', ['riccio'], t('famiglio.nato', { nome: tr(SPECIE.get('riccio')!.nome) }), poiNato(SPECIE.get('riccio')!)); }), 'forte'); pezzi.push(el('div', 'dono-f', faccia('riccio'), el('p', '', t(s ? 'famiglio.dal_saggio' : 'famiglio.saggio')), b)); }
    if (l.length) { const inFila = fonde ? [...l].sort((a, b) => +motivoNo(a) - +motivoNo(b)) : l; pezzi.push(el('div', 'capo', el('span', '', t(fonde ? 'famiglio.quali' : 'famiglio.tuoi')), el('small', '', String(l.length))), el('div', 'griglia-f', ...inFila.map((x) => { if (!fonde) return tessera(x, x.uid === scelto, () => { scelto = x.uid; rinomina = false; esito = null; mostra(); }); const q = fonde, si = q.a === x.uid || q.b === x.uid, no = motivoNo(x); return tessera(x, si, () => { if (si) { if (q.a === x.uid) q.a = undefined; else q.b = undefined; } else if (no) return cx.avviso(t(no), 'cattivo'); else if (!q.a) q.a = x.uid; else q.b = x.uid; esito = null; mostra(); }, no); }))); }
    else if (!primo && !u.length) pezzi.push(el('div', 'vuoto-f', t(st().livello < D.dalLivello ? 'famiglio.vuoto_presto' : 'famiglio.vuoto', { n: D.dalLivello })));
    if (!fonde && u.length) pezzi.push(el('div', 'capo', el('span', '', t('famiglio.uova'))), el('div', 'griglia-f', ...u.map((o) => { const s = specieUovo(o.id)!, b = el('button', 'f-uno' + (o.uid === scelto ? ' si' : ''), iconaDi(o.id, 0, 96), el('span', '', tr(s.nome)), o.bloccato ? el('i', 'chiuso-f', copia(simbolo('lucchetto'))) : null); b.addEventListener('click', () => { scelto = o.uid; rinomina = false; esito = null; mostra(); }); return b; })));
    const x = trova(scelto), o = u.find((k) => k.uid === scelto), destra = esito ?? (fonde ? schedaFusione() : x ? schedaFamiglio(x) : o ? schedaUovo(o) : null); nodo.replaceChildren(el('div', 'lista-f', ...pezzi), destra ?? el('div', 'uno-f', el('p', 'spiega', t('famiglio.come'))));
    // una finestra che cresce non esce dal fondo dello schermo
    { const w = nodo.closest('.finestra'); if (w && !cx.tocco && w.getBoundingClientRect().bottom > innerHeight - 78 * cx.u) f.disponi(); }
    prima = JSON.stringify([l, u.map((k) => [k.uid, k.bloccato]), segue(), st().livello]);
  }
  /** perché questo non può finire in una fusione, prima ancora di scegliere l'altro */
  const motivoNo = (x: Famiglio): string => (SPECIE.get(x.specie)?.legato ? 'famiglio.legato' : segue() === x.uid ? 'famiglio.attivo' : x.bloccato ? 'famiglio.bloccato' : stadioDi(x.ore) < F.stadioMinimo ? 'famiglio.cucciolo' : '');
  disegna();
  return { titolo: t('finestra.famigli'), larga: 800, nodo, chiusa: smetti, aggiorna(c) {
    if (!(c.has('famigli') || c.has('famiglio') || c.has('borsa') || c.has('livello') || c.has('aurei')) || aspetta) return;
    // la borsa cambia di continuo mentre si caccia: si ridisegna solo se c'è una differenza che si vede
    const adesso = JSON.stringify([lista(), uova().map((k) => [k.uid, k.bloccato]), segue(), st().livello]); if (adesso !== prima || (c.has('famiglio') && !esito && !fonde && segue() === scelto) || (fonde && c.has('aurei'))) disegna();
  } };
};

/** Il pulsante tra quelli del gioco: c'è da quando si può avere il primo famiglio. */
export function creaFamigli(cx: Contesto) {
  stile(); const b = el('button', 'tondo p-famigli', copia(simbolo('famiglio')), el('u', 'segno')); b.title = t('finestra.famigli'); b.addEventListener('click', () => (cx.aperta('famigli') ? cx.chiudi('famigli') : cx.apri('famigli'))); cx.radice.querySelector('.pulsanti')?.prepend(b); let visto = -1;
  return { ogni() { const s = cx.arch.stato; if (!s || visto === s.livello + (s.famigli?.lista.length ?? 0) * 1000) return; visto = s.livello + (s.famigli?.lista.length ?? 0) * 1000; classe(b, 'si', s.livello >= D.dalLivello || !!s.famigli?.lista.length); classe(b, 'ha', s.livello >= D.dalLivello && !s.famigli?.lista.length); } };
}
