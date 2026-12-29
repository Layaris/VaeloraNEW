// Una zona che continua lo deve dire: sotto sfuma e ha una freccia, sopra sfuma o ha una fascia ferma e piena. La prova "niente tagliato" guardava i testi uno per uno e non vedeva le righe segate dal bordo (revisore, 28/12/2026).
/** torna le zone tagliate senza un segno, in tutte le finestre aperte e nel riquadro che fa una domanda */
export const segate = (p) => p.evaluate(async () => {
  await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); const fuori = [], chi = (n) => n.className || n.tagName;
  const vede = (n) => n && n.checkVisibility() && getComputedStyle(n).visibility !== 'hidden', freccia = (n, q) => { const s = getComputedStyle(n, q); return s.content !== 'none' && s.display !== 'none' && s.visibility !== 'hidden'; };
  for (const w of document.querySelectorAll('.finestre>.finestra,.finestre>.domanda')) { const domanda = w.matches('.domanda');
    for (const n of [w, ...w.querySelectorAll('*')]) { const s = getComputedStyle(n); if (!/auto|scroll/.test(s.overflowY) || !n.checkVisibility()) continue; const r = n.getBoundingClientRect(), orlo = parseFloat(s.borderBottomWidth) || 0, resta = n.scrollHeight - n.scrollTop - n.clientHeight; if (r.height < 40 || n.scrollHeight - n.clientHeight < 5) continue;
      const maschera = s.maskImage !== 'none', ferma = (y) => [0.12, 0.5, 0.88].some((q) => { for (let e = document.elementFromPoint(r.x + r.width * q, y); e && e !== n && n.contains(e); e = e.parentElement) if (getComputedStyle(e).position === 'sticky') return true; return false; });
      if (resta > 4) { const punta = [...w.querySelectorAll('.punta-giu')].some((i) => { const k = i.getBoundingClientRect(); return vede(i) && !i.hidden && Math.abs(k.y - r.bottom) < 40 && k.x > r.x && k.x < r.right; }) || (n.matches('.corpo') && freccia(w, '::before')) || (domanda && [...n.children].some((k) => k.matches('.due') && freccia(k, '::after'))) || (n.closest('.legenda,.abilita') && [...w.querySelectorAll('.legenda,.mezzo')].some((k) => freccia(k, '::after')));
        if (!maschera && !ferma(r.bottom - orlo - 6)) fuori.push(`${chi(n)}: tagliata sotto senza sfumare (${Math.round(resta)} px)`); if (!punta && !(domanda && n.matches('.scorre')) && !ferma(r.bottom - orlo - 6)) fuori.push(`${chi(n)}: continua sotto senza freccia (${Math.round(resta)} px)`); }
      if (n.scrollTop > 4 && !maschera && !ferma(r.y + orlo + 5)) fuori.push(`${chi(n)}: tagliata sopra senza sfumare (${Math.round(n.scrollTop)} px)`);
    } }
  return fuori;
});
