import { abilitaConosciute, iconaAbilita } from '../src/interfaccia/icone-abilita.ts';
import { formeOggetti, iconaOggetto, simbolo } from '../src/interfaccia/icone-oggetti.ts';
const q = new URLSearchParams(location.search);
if (q.get('scheda')) {
  const d = document.body; d.replaceChildren(); d.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-content:start;padding:8px;background:#1c1612';
  if (q.get('scheda') === 'icone') for (const id of abilitaConosciute()) { const c = iconaAbilita(id); c.title = id; c.style.width = '150px'; d.append(c); }
  else { const l = +(q.get('livello') ?? 20), p = +(q.get('piu') ?? 0); for (const f of formeOggetti()) d.append(iconaOggetto(f, l, p, 80)); for (const s of ['personaggio', 'gruppo', 'borsa', 'abilita', 'mappa', 'impostazioni', 'chiudi', 'piu', 'menu', 'chat', 'mano', 'fabbro', 'negozio', 'corona', 'teschio', 'freccia', 'uscita']) d.append(simbolo(s, 64)); }
}
(window as any).PRONTO = true;
