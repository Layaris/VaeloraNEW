// La guida si legge anche senza questo file: qui ci sono solo la ricerca, il filtro del bestiario e la lingua ricordata.
(() => {
  const semplice = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  for (const a of document.querySelectorAll('[data-lingua]')) a.addEventListener('click', () => { try { localStorage.setItem('vaelora.lingua', a.dataset.lingua); } catch { /* memoria vietata */ } if (location.hash) a.href += location.hash; });
  const f = document.querySelector('.cerca'), q = f.querySelector('input'), esito = f.querySelector('#esito'), stato = esito.querySelector('p'), lista = esito.querySelector('ul'), T = JSON.parse(f.dataset.testi); f.hidden = false;
  let voci = null, arriva = null; const carica = () => (arriva ??= fetch(f.dataset.indice).then((r) => r.json()).then((v) => { voci = v.map(([n, d, u, a = '']) => [n, d, u, semplice(n), semplice(a)]); cerca(); }).catch(() => { arriva = null; }));
  /** prima chi comincia così, poi chi ha una parola che comincia così, poi chi la contiene */
  function cerca() {
    const s = semplice(q.value.trim()); if (s.length < 2 || !voci) { esito.hidden = true; return; } const parole = s.split(/\s+/), visti = new Set(), buoni = [];
    for (const v of voci) { const altro = v[4] && parole.every((p) => (' ' + v[4]).includes(' ' + p)); if (!altro && !parole.every((p) => v[3].includes(p))) continue; const k = v[0] + v[2]; if (visti.has(k)) continue; visti.add(k); buoni.push([altro || v[3].startsWith(s) ? 0 : (' ' + v[3]).includes(' ' + parole[0]) ? 1 : 2, altro ? 0 : v[0].length, v]); }
    buoni.sort((a, b) => a[0] - b[0] || a[1] - b[1]); stato.textContent = !buoni.length ? T.no : buoni.length === 1 ? T.uno : T.n.replace('{n}', buoni.length);
    lista.replaceChildren(...buoni.slice(0, 14).map(([, , [n, d, u]]) => { const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('small'); a.href = u; b.textContent = d; a.append(n, b); li.append(a); return li; })); esito.hidden = false;
  }
  q.addEventListener('focus', carica, { once: true }); q.addEventListener('input', () => { carica(); cerca(); }); f.addEventListener('submit', (e) => { e.preventDefault(); lista.querySelector('a')?.click(); });
  f.addEventListener('keydown', (e) => { const a = [...lista.querySelectorAll('a')], i = a.indexOf(document.activeElement); if (e.key === 'Escape') { esito.hidden = true; q.focus(); } else if (e.key === 'ArrowDown' && a.length) { e.preventDefault(); a[Math.min(a.length - 1, i + 1)].focus(); } else if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (a[i - 1] ?? q).focus(); } });
  document.addEventListener('click', (e) => { if (!f.contains(e.target) || e.target.closest('#esito a')) esito.hidden = true; }); f.addEventListener('focusout', () => setTimeout(() => { if (!f.contains(document.activeElement)) esito.hidden = true; }, 150));
  addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '')) { e.preventDefault(); q.focus(); } });
  // bestiario
  const filtri = document.querySelector('.filtri'); if (filtri) {
    const righe = [...document.querySelectorAll('.bestie tbody tr')], campo = filtri.querySelector('input'), tasti = [...filtri.querySelectorAll('button')], conto = filtri.querySelector('output'); let zona = new URLSearchParams(location.search).get('zona') ?? ''; filtri.hidden = false;
    const mostra = () => { const s = semplice(campo.value.trim()); let n = 0; for (const r of righe) { const si = (!zona || r.dataset.zona === zona) && semplice(r.dataset.nome).includes(s); r.hidden = !si; n += si; } conto.textContent = conto.dataset.n.replace('{n}', n); for (const b of tasti) b.setAttribute('aria-pressed', String(b.dataset.z === zona)); };
    campo.addEventListener('input', mostra); for (const b of tasti) b.addEventListener('click', () => { zona = b.dataset.z; history.replaceState(null, '', location.pathname + (zona ? '?zona=' + zona : '')); mostra(); });
    const punto = () => { const r = righe.find((x) => '#' + x.id === location.hash); if (r?.hidden) { zona = ''; campo.value = ''; mostra(); r.scrollIntoView(); } }; mostra(); punto(); addEventListener('hashchange', punto);
  }
})();
