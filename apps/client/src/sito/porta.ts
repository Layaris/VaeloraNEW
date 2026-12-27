// Il primo programma che parte, piccolo apposta. Sulla pagina principale fa salire i testi, muove il cielo e la lama, e quando si preme Gioca apre l'ingresso senza ricaricare niente.
// Con le domande di sempre nell'indirizzo (?classe, ?rete, ?copione…) avvia il gioco e basta.
import { ultimo } from './ultimo.ts';

const h = document.documentElement, tutti = <E extends Element>(q: string) => [...document.querySelectorAll<E>(q)];
/** i nomi li mette la costruzione (tools/sito/vite.mjs); in sviluppo resta la parola e non si scarica niente prima */ const DEL_GIOCO: unknown = '__FILE_DEL_GIOCO__';
const gioco = () => import('../main.ts');

/** @param chi si torna con l'ultimo personaggio, o si vede l'ingresso */
async function gioca(chi: 'continua' | 'ingresso') {
  h.classList.add('parte'); const soglia = import('./soglia.ts'); void gioco();
  await Promise.all([soglia, new Promise((f) => setTimeout(f, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520))]);
  scrollTo(0, 0); h.classList.add('gioco', 'dal-sito'); h.classList.remove('parte'); document.querySelector('meta[name=viewport]')!.setAttribute('content', 'width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no'); document.getElementById('casa')?.remove();
  (await soglia).apri(chi);
}
function casa() {
  // chi è già venuto ritrova il suo nome sul pulsante: un tocco e si è dentro, senza domandare niente al server
  const io = ultimo(); if (io) { for (const b of tutti<HTMLElement>('[data-gioca=""]')) b.textContent = (document.querySelector<HTMLElement>('[data-continua]')!.dataset.continua ?? '').replace('{nome}', io.nome); for (const b of tutti<HTMLElement>('[data-gioca=cambia]')) b.hidden = false; }
  let partito = false; for (const b of tutti<HTMLElement>('[data-gioca]')) b.addEventListener('click', (e) => { const m = e as MouseEvent; if (m.metaKey || m.ctrlKey || m.shiftKey || m.button) return; e.preventDefault(); if (partito) return; partito = true; history.pushState({ gioca: 1 }, '', '/?gioca'); void gioca(io && b.dataset.gioca === '' ? 'continua' : 'ingresso'); });
  for (const a of tutti<HTMLElement>('[data-lingua]')) a.addEventListener('click', () => { try { localStorage.setItem('vaelora.lingua', a.dataset.lingua!); } catch { /* memoria vietata */ } });

  const cieli = document.querySelector<HTMLElement>('.cieli'), taglio = cieli?.querySelector('input'); if (cieli && taglio) { const metti = () => cieli.style.setProperty('--taglio', taglio.value + '%'); if (innerWidth < 761) taglio.value = '50'; metti(); taglio.addEventListener('input', metti); }
  const forgia = document.querySelector<HTMLElement>('.forgia'), grado = forgia?.querySelector<HTMLInputElement>('.gradi input'); if (forgia && grado) {
    const dati = JSON.parse(forgia.querySelector('.dati-gradi')!.textContent!) as [string, string][], lame = tutti<HTMLElement>('.lame img'), mostra = () => { const g = +grado.value, quale = g < 7 ? 0 : g; forgia.querySelector('.quale')!.textContent = '+' + g; forgia.querySelector('.riesce')!.textContent = dati[g]![0]; forgia.querySelector('.forza')!.textContent = dati[g]![1]; for (const l of lame) l.classList.toggle('si', l.classList.contains('g' + quale)); };
    grado.addEventListener('input', mostra); mostra(); /* le altre lame si scaricano solo quando qualcuno si avvicina alla leva */ for (const e of ['pointerenter', 'focus', 'pointerdown'] as const) grado.addEventListener(e, () => document.querySelector('.lame')!.classList.add('tutte'), { once: true, passive: true });
  }
  // il cielo si muove davvero, ma arriva dopo e solo se la rete e la batteria non lo pagano
  const rete = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection, parco = !!rete?.saveData || /2g|3g/.test(rete?.effectiveType ?? ''), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const comodo = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 1500));
  const poi = () => { if (parco) return; if (!quieto) for (const v of tutti<HTMLVideoElement>('#sfondo video')) { v.src = v.dataset[innerWidth / innerHeight < 0.8 ? 'dritto' : 'largo']!; v.addEventListener('playing', () => v.classList.add('va'), { once: true }); void v.play().catch(() => {}); new IntersectionObserver(([q]) => { if (q!.isIntersecting) void v.play().catch(() => {}); else v.pause(); }).observe(document.querySelector('.apre')!); }
    comodo(() => { if (Array.isArray(DEL_GIOCO)) for (const f of DEL_GIOCO as string[]) { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = f; (l as HTMLLinkElement & { fetchPriority?: string }).fetchPriority = 'low'; document.head.append(l); } }); };
  if (document.readyState === 'complete') comodo(poi); else addEventListener('load', () => comodo(poi), { once: true });
}
// indietro dal gioco alla pagina: si ricomincia da capo, che è la cosa più pulita (il mondo pesa centinaia di MB in memoria)
addEventListener('popstate', () => location.reload());
if (!h.classList.contains('gioco')) casa();
else if (h.classList.contains('dal-sito')) { document.getElementById('casa')?.remove(); void gioca('ingresso'); }
else { for (const id of ['casa', 'sfondo']) document.getElementById(id)?.remove(); void gioco(); }
