// Che cosa rende una finestra scomoda sul telefono: le stesse misure per ogni finestra e ogni stato. Gira dentro la pagina (page.evaluate) e torna l'elenco dei difetti a parole.
// Usata da telefono.prova.mjs e da tools/b/giro-finestre.mjs.
/** cose che si toccano */ export const TOCCABILI = 'button,select,input:not([type=hidden]),a[href],[role=button],[role=slider],.pezzo,.seguita,.nome-chat';
/** @param {{ sel: string, minimo: number, testo: number, stretti?: string }} o */
export function difettiTocco(o) {
  const v = [], W = innerWidth, H = innerHeight, vede = (n) => n.checkVisibility({ visibilityProperty: true, opacityProperty: true }), radici = [...document.querySelectorAll(o.sel)].filter(vede);
  if (!radici.length) return ['non si apre'];
  const di = (n) => (n.getAttribute?.('aria-label') || n.title || (n.className?.baseVal ?? n.className ?? '').toString().trim().split(/\s+/).slice(0, 2).join('.') || n.tagName.toLowerCase()), parole = (n) => (n.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 34), nome = (n) => `${di(n)}${parole(n) ? ` «${parole(n)}»` : ''}`;
  const TOCCA = 'button,select,input:not([type=hidden]),a[href],[role=button],[role=slider],.pezzo,.seguita', st = getComputedStyle(document.querySelector('.vi')), bordo = (k) => parseFloat(st.getPropertyValue(k)) || 0, dentro = { l: bordo('--sl'), r: W - bordo('--sr'), t: bordo('--st'), b: H - bordo('--sb') };
  /** il primo antenato che taglia o scorre */ const gabbia = (n, asse) => { for (let p = n.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p), q = asse === 'x' ? s.overflowX : s.overflowY; if (q !== 'visible') return [p, /auto|scroll/.test(q)]; } return null; };
  /** la parte di un testo che si vede davvero, tagliata da chi lo contiene */ const visibile = (n) => { const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); let { left, top, right, bottom } = r; for (let p = n.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue; const k = p.getBoundingClientRect(); left = Math.max(left, k.left); right = Math.min(right, k.right); top = Math.max(top, k.top); bottom = Math.min(bottom, k.bottom); } return { left, top, right, bottom, width: Math.max(0, right - left), height: Math.max(0, bottom - top) }; };
  /** intestazioni e righe che restano ferme mentre il resto scorre sotto */ const ferma = (n) => { for (let p = n; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).position === 'sticky') return p; return null; };
  const scorri = (n) => n.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  // ricorda dov'erano gli scorrimenti: si rimettono alla fine
  const scorrono = radici.flatMap((r) => [r, ...r.querySelectorAll('*')]).filter((n) => n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1).map((n) => [n, n.scrollTop, n.scrollLeft]);
  for (const radice of radici) {
    if (radice.matches('.finestra')) {
      const r = radice.getBoundingClientRect(); if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) v.push(`finestra fuori dallo schermo: ${di(radice)} ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
      const c = radice.querySelector('.corpo'); if (c && c.scrollWidth > c.clientWidth + 1) v.push(`scorre di lato: ${di(radice)} +${c.scrollWidth - c.clientWidth} per ${[...c.querySelectorAll('*')].filter((n) => n.checkVisibility() && n.getBoundingClientRect().right > c.getBoundingClientRect().right - 1).slice(-3).map(di).join(' ')}`);
    }
    // ---- cose da toccare
    for (const n of [radice, ...radice.querySelectorAll(TOCCA)]) {
      if (!n.matches(TOCCA) || !vede(n) || n.closest('.ombra') || getComputedStyle(n).pointerEvents === 'none') continue; const r0 = n.getBoundingClientRect(); if (r0.width < 2 || r0.height < 2) continue;
      const fuori = (r) => r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1; const g = gabbia(n, 'y'); if (g?.[1] || gabbia(n, 'x')?.[1]) scorri(n); const r = n.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (fuori(r)) { v.push(`da toccare fuori dallo schermo: ${nome(n)} ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`); continue; }
      if (r.left < dentro.l - 1 || r.right > dentro.r + 1 || r.top < dentro.t - 1 || r.bottom > dentro.b + 1) v.push(`sotto la tacca o la barra: ${nome(n)}`);
      const suo = (a, b) => { const k = document.elementFromPoint(a, b); return !!k && (k === n || n.contains(k) || (n.tagName === 'INPUT' && k.closest('label')?.contains(n))); };
      if (!o.minimo) continue; if (!suo(x, y)) { const k = document.elementFromPoint(x, y); v.push(`coperto: ${nome(n)} da ${k ? di(k) : 'niente'}`); continue; }
      // un pezzo piccolo va bene se intorno la sua zona sensibile arriva comunque alla misura
      const m = o.minimo / 2 - 0.6, largo = r.width >= o.minimo - 0.5 || (suo(Math.max(1, x - m), y) && suo(Math.min(W - 1, x + m), y)), alto = r.height >= o.minimo - 0.5 || (suo(x, Math.max(1, y - m)) && suo(x, Math.min(H - 1, y + m)));
      if (!largo || !alto) v.push(`piccolo da toccare: ${nome(n)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    // ---- testi
    const foglie = [];
    for (const n of radice.querySelectorAll('*')) {
      const testo = n.tagName === 'INPUT' ? '' : [...n.childNodes].filter((k) => k.nodeType === 3).map((k) => k.textContent).join('').trim(); if (/^[a-z_]+(\.[a-z_0-9]+)+$/.test(testo) || /\{\w+\}|undefined|NaN|\[object/.test(testo)) v.push('chiave al posto delle parole: ' + testo.slice(0, 50)); if (!testo || !vede(n) || /* la riga di chat chiusa è un assaggio: si tocca e si legge tutta */ n.closest('.chat:not(.aperta) .righe')) continue;
      const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(), b = n.getBoundingClientRect(), s = getComputedStyle(n); if (!r.width || !b.width) continue;
      const grezza = n.offsetHeight ? b.height / n.offsetHeight : 1, scala = /* offsetHeight è un intero: sotto il 6% è solo arrotondamento */ Math.abs(grezza - 1) < 0.06 || Math.abs(b.height - n.offsetHeight) < 1.2 ? 1 : grezza, px = parseFloat(s.fontSize) * scala; if (px < (o.stretti && n.matches(o.stretti) ? 11 : o.testo) - 0.05) v.push(`testo piccolo ${px.toFixed(1)}: ${nome(n)}`);
      if (s.overflowX !== 'visible' && n.scrollWidth > n.clientWidth + 1 && n.clientWidth) v.push(`testo tagliato di lato: ${nome(n)}`); else if (s.overflowY === 'hidden' && n.scrollHeight > n.clientHeight + 3 && n.clientHeight) v.push(`testo tagliato in basso: ${nome(n)}`);
      else { const q = gabbia(n, 'x'); if (q && !q[1]) { const k = q[0].getBoundingClientRect(); if (r.right > k.right + 1.2 || r.left < k.left - 1.2) v.push(`testo tagliato di lato: ${nome(n)} in ${di(q[0])}`); } const q2 = gabbia(n, 'y'); if (q2 && !q2[1] && q2[0] !== radice) { const k = q2[0].getBoundingClientRect(), r3 = g.getBoundingClientRect(); if (r3.bottom > k.bottom + 3 || r3.top < k.top - 3) v.push(`testo tagliato in basso: ${nome(n)} in ${di(q2[0])}`); } if (r.right > W + 1 || r.left < -1) v.push(`testo fuori dallo schermo: ${nome(n)}`); }
      const tasto = n.closest('button'); if (tasto && tasto !== n.parentElement?.closest('.riga')) { const k = tasto.getBoundingClientRect(); if (r.right > k.right + 2 || r.left < k.left - 2 || r.bottom > k.bottom + 3 || r.top < k.top - 3) v.push(`testo che esce dal pulsante: ${nome(n)}`); }
      foglie.push(n);
    }
    // ---- scritte una sopra l'altra: si guarda a finestra ferma in cima, poi in fondo
    const corpo = radice.querySelector('.corpo'); for (const dove of corpo && corpo.scrollHeight > corpo.clientHeight + 4 ? [0, 1e6] : [0]) {
      if (corpo) corpo.scrollTop = dove; const viste = foglie.map((n) => [n, visibile(n)]).filter(([, r]) => r.width > 2 && r.height > 5);
      // un testo sotto un pulsante o sotto la X
      for (const [n, r] of viste) if (/* il cartellino che segue il mouse lascia passare i clic: sta sopra, non sotto */ !n.closest('.scheda-volante:not(.fissa)')) for (const f of [0.03, 0.5, 0.97]) { const x = r.left + r.width * f, y = r.top + r.height / 2, k = document.elementFromPoint(x, y)?.closest(TOCCA); if (k && ferma(k) === ferma(n) && !k.contains(n) && !n.contains(k) && !n.closest('label')?.contains(k) && getComputedStyle(k).opacity > 0.2 && k.getBoundingClientRect().width < W * 0.6 && /* la zona sensibile allargata non copre: conta il pezzo che si vede, dentro il riquadro che scorre */ (() => { const q = visibile(k); return x > q.left && x < q.right && y > q.top && y < q.bottom; })()) { v.push(`scritta sotto un pulsante: ${nome(n)} sotto ${di(k)}`); break; } }
      for (let i = 0; i < viste.length; i++) for (let j = i + 1; j < viste.length; j++) { const [a, p] = viste[i], [b, q] = viste[j]; if (a.contains(b) || b.contains(a) || ferma(a) !== ferma(b)) continue; const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w > 3 && h > 4 && w * h > 0.2 * Math.min(p.width * p.height, q.width * q.height) && /* due pezzi della stessa frase andata a capo: contano le righe una per una, non il rettangolo che le tiene insieme */ [...a.getClientRects()].some((k) => [...b.getClientRects()].some((z) => Math.min(k.right, z.right) - Math.max(k.left, z.left) > 3 && Math.min(k.bottom, z.bottom) - Math.max(k.top, z.top) > 4))) v.push(`scritte sovrapposte: ${nome(a)} e ${nome(b)}`); }
    }
  }
  for (const [n, a, b] of scorrono) { n.scrollTop = a; n.scrollLeft = b; }
  return [...new Set(v)];
}
/** Trascina con un dito vero, a passi, da (x, y) di (dx, dy) */
export async function trascina(p, x, y, dx, dy, passi = 10) {
  const c = (p.__cdp ??= await p.context().newCDPSession(p)), t = (type, a, b) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: a, y: b }] });
  await t('touchStart', x, y); for (let i = 1; i <= passi; i++) { await t('touchMove', x + (dx * i) / passi, y + (dy * i) / passi); await p.waitForTimeout(12); } await t('touchEnd');
}
/** quello che non sta nella finestra si raggiunge davvero con il dito? torna null se va bene (o se non serve), altrimenti che cosa non va */
export async function scorreConIlDito(p, sel) {
  const zone = await p.evaluate((sel) => { const v = []; for (const f of document.querySelectorAll(sel)) for (const n of [f, ...f.querySelectorAll('*')]) { const s = getComputedStyle(n), r = n.getBoundingClientRect(); if (!/auto|scroll/.test(s.overflowY) || n.scrollHeight - n.clientHeight < 12 || r.width < 40 || r.height < 40 || !n.checkVisibility({ visibilityProperty: true })) continue; n.scrollTop = 0; n.dataset.scorre = v.length; v.push({ n: v.length, chi: n.className, da: (() => { const k = document.elementFromPoint(r.left + r.width * 0.5, r.top + r.height * 0.72); return k ? k.className?.baseVal ?? k.className : '?'; })(), x: r.left + r.width * 0.5, y: r.top + r.height * 0.72, su: Math.min(r.height * 0.5, 160) }); } return v; }, sel), male = [];
  for (const z of zone) { await trascina(p, z.x, z.y, 0, -z.su); await p.waitForTimeout(120); const fatto = await p.evaluate((n) => { const k = document.querySelector(`[data-scorre="${n}"]`); if (!k) return 1; const v = k.scrollTop; k.scrollTop = 0; return v; }, z.n); if (fatto < 4) male.push(`non scorre con il dito: ${z.chi} partendo da ${z.da}`); }
  await p.evaluate(() => { for (const n of document.querySelectorAll('[data-scorre]')) delete n.dataset.scorre; }); return male;
}
