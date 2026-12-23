import { tokens, hash } from './text.mjs';

export function places(title, L) {
  const out = new Set();
  for (const w of L.norm(title).match(/\p{L}+/gu) ?? []) for (const p of L.places) if (L.isPlace(w, p, title)) out.add(L.canon[p] ?? p);
  return out;
}
// Strikes on two cities read almost alike; different places or a repeat a day later mean different events.
function clash(a, b) {
  if (a.places.size && b.places.size && ![...a.places].some(p => b.places.has(p))) return true;
  return a.it.src === b.it.src && Math.abs(a.it.date - b.it.date) > 14 * 36e5;
}

// Group items that describe the same event. Average similarity stops long chains of loosely related news.
export function cluster(items, L, windowH = 30, threshold = L.threshold ?? .36) {
  const docs = items.map(it => {
    const tf = new Map(), title = new Set(tokens(it.title, L));
    for (const t of title) tf.set(t, 2);
    for (const t of new Set(tokens(it.desc.slice(0, 260), L))) tf.set(t, (tf.get(t) ?? 0) + 1);
    return { it, tf, title, places: places(it.title, L) };
  });
  const df = new Map();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const N = docs.length;
  for (const d of docs) {
    let n = 0; d.v = new Map();
    for (const [t, f] of d.tf) { const w = f * Math.log(1 + N / df.get(t)); d.v.set(t, w); n += w * w; }
    n = Math.sqrt(n); for (const [t, w] of d.v) d.v.set(t, w / n);
  }
  const sim = (a, b) => { const [x, y] = a.v.size < b.v.size ? [a, b] : [b, a]; let s = 0; for (const [t, w] of x.v) s += w * (y.v.get(t) ?? 0); return s; };
  const shared = (a, b) => { let c = 0; for (const t of a.title) if (b.title.has(t)) c++; return c; };
  const inv = new Map(), out = [];
  for (const d of docs.sort((a, b) => a.it.date - b.it.date)) {
    const cand = new Set();
    for (const t of d.title) if (df.get(t) < Math.max(4, N * .08)) for (const c of inv.get(t) ?? []) cand.add(c);
    let best = null, bs = 0;
    for (const c of cand) {
      if (d.it.date - c.at(-1).it.date > windowH * 36e5 || c.some(o => clash(d, o))) continue;
      const ss = c.map(o => sim(d, o)), avg = ss.reduce((a, b) => a + b, 0) / ss.length;
      const link = c.some(o => shared(d, o) >= 2);
      const score = avg * .7 + Math.max(...ss) * .3;
      if (link && score > bs) { bs = score; best = c; }
    }
    if (bs < threshold) { best = []; out.push(best); }
    best.push(d);
    for (const t of d.title) { if (!inv.has(t)) inv.set(t, new Set()); inv.get(t).add(best); }
  }
  // Second pass: join clusters that grew towards each other after they were opened.
  const mid = c => { const m = new Map(); for (const d of c) for (const [t, w] of d.v) m.set(t, (m.get(t) ?? 0) + w); let n = 0; for (const w of m.values()) n += w * w; n = Math.sqrt(n); for (const [t, w] of m) m.set(t, w / n); return { v: m }; };
  const cs = out.map(c => ({ c, m: mid(c), t0: c[0].it.date, t1: c.at(-1).it.date }));
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
    const a = cs[i], b = cs[j];
    if (!a.c || !b.c || (a.c.length === 1 && b.c.length === 1)) continue;
    if (b.t0 - a.t1 > 12 * 36e5 || Math.max(a.t1, b.t1) - Math.min(a.t0, b.t0) > windowH * 36e5) continue;
    // Updated death tolls reword the story, so one city and one deadly attack need less overlap.
    const has = (c, t) => c.some(d => d.title.has(L.stem(t)));
    const toll = has(a.c, L.dead) && has(b.c, L.dead) && has(a.c, L.attack) && has(b.c, L.attack) && a.c.some(x => b.c.some(y => [...x.places].some(p => y.places.has(p))));
    if (sim(a.m, b.m) > threshold + (toll ? -.12 : .06) && a.c.some(x => b.c.some(y => shared(x, y) >= 2)) && !a.c.some(x => b.c.some(y => clash(x, y)))) {
      a.c = [...a.c, ...b.c].sort((x, y) => x.it.date - y.it.date); a.m = mid(a.c); a.t0 = Math.min(a.t0, b.t0); a.t1 = Math.max(a.t1, b.t1); b.c = null;
    }
  }
  return cs.filter(x => x.c).map(x => x.c.map(d => d.it));
}

// Several outlets quoting one body are several reports but one origin.
export function origin(items, L) {
  const n = new Map();
  for (const it of items) {
    // Being mentioned is not enough: the name has to stand next to a reporting verb in the same sentence.
    const parts = (it.title + '. ' + it.desc.slice(0, 400)).split(/(?<=[.!?…])\s+/u);
    const said = r => parts.some(p => { const m = p.match(r); return m && L.said.test(p.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40)); });
    for (const [name, r] of L.origins) if (said(r)) n.set(name, (n.get(name) ?? 0) + 1);
  }
  const top = [...n].sort((a, b) => b[1] - a[1])[0];
  return top && top[1] / items.length >= .6 ? top[0] : null;
}

// A number right before these words is a date, a time, a share of the total or something else entirely.
// Reads "7 killed", "killed 7", "the toll rose to seven". Anything ambiguous is skipped, never guessed.
export function numbers(title, L) {
  const out = {};
  for (const part of L.pre(L.norm(title)).replace(/\d+-\p{L}+|\p{L}+-\d+/gu, 'х').split(L.and)) {
    const w = part.match(/\d+|[\p{L}-]+/gu) ?? [];
    const val = w.map((x, i) => { const v = /^\d+$/.test(x) ? +x : L.words[x]; if (!v || L.notTotal.test(w[i + 1] ?? '')) return 0; if (L.vague.test(w[i - 1] ?? '') && !L.grew.test(w[i - 2] ?? '')) return 0; return v; });
    for (const [u, r, min = 1] of L.units) {
      const i = w.findIndex(x => r.test(x)); if (i < 0 || u in out) continue;
      const near = val.map((v, j) => ({ v, d: Math.abs(j - i) })).filter(x => x.v && x.d <= 3).sort((x, y) => x.d - y.d);
      if (near.length && near[0].v >= min && near[0].d !== near[1]?.d && !L.units.some(([o, q]) => o !== u && w.some(x => q.test(x)))) out[u] = near[0].v;
    }
  }
  return out;
}
export function conflicts(items, L) {
  const by = {};
  for (const it of items) for (const [u, v] of Object.entries(numbers(it.title, L))) (by[u] ??= []).push({ v, src: it.src, date: it.date });
  return Object.entries(by).filter(([, a]) => new Set(a.map(x => x.v)).size > 1 && new Set(a.map(x => x.src)).size > 1)
    .map(([unit, a]) => ({ unit, values: a.sort((x, y) => x.date - y.date) }));
}

export function makeStory(items, srcById, ids, L) {
  items = [...items].sort((a, b) => a.date - b.date);
  const groups = [...new Set(items.map(i => srcById[i.src].group))];
  const conf = conflicts(items, L), T = new Map(items.map(i => [i, new Set(tokens(i.title, L))]));
  // The most typical wording among newsrooms is the safest headline.
  const typical = i => { if (items.length < 3) return 0; let n = 0; for (const o of items) if (o !== i) { let c = 0; for (const t of T.get(i)) if (T.get(o).has(t)) c++; n += c / (T.get(i).size + T.get(o).size - c || 1); } return n / (items.length - 1); };
  const pick = [...items].sort((a, b) => score(b) - score(a))[0];
  function score(i) {
    const l = i.title.length, s = srcById[i.src];
    return (4 - s.tier) * 2 + (l >= 45 && l <= 105 ? 2 : l > 130 ? -2 : 0) + (i.lead ? 1.5 : 0) - (L.bait.test(i.title) ? 5 : 0) - (L.ask.test(i.title) ? 2 : 0) + typical(i) * 8 + (i.date - items[0].date) / 36e5 * (conf.length ? .5 : .05);
  }
  const known = [...new Set(items.map(i => ids[i.id]).filter(Boolean))];
  const id = known[0] ?? hash(items[0].id);
  for (const i of items) ids[i.id] = id;
  return {
    id, aliases: known.slice(1), title: pick.title, lead: pick.lead || items.find(i => i.lead)?.lead || '', leadSrc: pick.lead ? pick.src : items.find(i => i.lead)?.src,
    titleSrc: pick.src, items, groups, first: items[0].date, last: items.at(-1).date,
    origin: groups.length > 1 ? origin(items, L) : null, conflicts: conf,
  };
}
// Weight = independent newsrooms, decaying with age.
export function rank(s, now, L) {
  const age = (now - s.last) / 36e5, soft = L.soft.includes(s.section) ? .7 : 1;
  return soft * (1 + 1.6 * Math.min(s.groups.length, 8)) / Math.pow(age + 3, .9);
}
