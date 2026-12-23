export function classify(items, srcById, L) {
  const s = Object.fromEntries(L.sections.map(x => [x[0], 0]));
  for (const it of items) {
    const src = srcById[it.src], w = 1 / items.length;
    if (src.lock) s[src.section] += 6 * w; else if (src.section) s[src.section] += 1.8 * w;
    for (const c of it.cats) for (const [k, r] of L.cat) if (r.test(c)) { s[k] += 1.4 * w; break; }
    for (const [k, r] of L.path) if (r.test(it.link)) s[k] += 1.4 * w;
    for (const [k, v, r] of L.key) { if (r.test(it.title)) s[k] += v * w; if (r.test(it.lead ?? '')) s[k] += v * .4 * w; }
  }
  s[L.fallback] += .6;
  return Object.entries(s).sort((a, b) => b[1] - a[1])[0][0];
}
