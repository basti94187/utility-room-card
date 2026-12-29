// In der Demo-Seite ausführen: prüft alle Fälle, Konfigurationen, Sprachen und Ansichten auf überlappende oder abgeschnittene Texte.
(async () => {
  const click = async (g, k) => { [...document.querySelectorAll("#nav button")].find((b) => b.dataset.g === g && b.dataset.k === k).click(); await card.updateComplete; };
  const keys = (g) => [...document.querySelectorAll(`#nav button[data-g=${g}]`)].map((b) => b.dataset.k);
  const found = new Map(); let n = 0;
  const texts = (root) => {
    const s = root.querySelector(".stage"), o = s.getBoundingClientRect(), k = o.width / s.offsetWidth, out = [];
    for (const el of s.querySelectorAll(".label, .top, .ink")) {
      if (getComputedStyle(el).display === "none") continue;
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { if (!w.currentNode.data.trim()) continue; const r = document.createRange(); r.selectNodeContents(w.currentNode);
        for (const b of r.getClientRects()) out.push({ el, t: w.currentNode.data.trim(), x: (b.left - o.left) / k, y: (b.top - o.top) / k, r: (b.right - o.left) / k, b: (b.bottom - o.top) / k }); }
    }
    return [out, s.offsetWidth, s.offsetHeight];
  };
  for (const conf of keys("conf")) { await click("conf", conf);
    for (const lang of keys("lang")) { await click("lang", lang);
      for (const cur of keys("cur")) { await click("cur", cur);
        for (const view of ["wall", "heat_pump", "wallbox"]) {
          card.view = view; card.requestUpdate(); await card.updateComplete; if (card.view !== view) continue;
          n++; const [a, W, H] = texts(card.shadowRoot);
          a.forEach((p, i) => { if (p.x < 2 || p.r > W - 2 || p.y < 0 || p.b > H) add("Rand", p.t);
            for (const q of a.slice(i + 1)) { const dx = Math.min(p.r, q.r) - Math.max(p.x, q.x), dy = Math.min(p.b, q.b) - Math.max(p.y, q.y); if (dx > 1 && dy > (p.el === q.el ? 5 : 2)) add("Überlappung", p.t + " × " + q.t + ` (${dx.toFixed(0)}/${dy.toFixed(0)})`); } });
          function add(kind, t) { const id = `${view} ${kind}: ${t.replace(/[\d.,]+/g, "#")}`; if (!found.has(id)) found.set(id, `${conf}/${lang}/${cur}: ${t}`); }
        } } } }
  card.view = "wall"; await click("conf", keys("conf")[0]); await click("lang", "de"); await click("cur", keys("cur")[0]);
  return { n, found: [...found].map(([a, b]) => a + "  ←  " + b) };
})()
