// Rule-based copy desk: typography, trimming, and the reasons to refuse an item.
export function tidy(s, L) {
  const [open, close] = L.quotes;
  let t = L.labels.reduce((t, r) => t.replace(r, ''), s)
    .replace(/\.{3}/g, '…')
    .replace(/(^|[\s(«–—-])["“”„]/g, '$1\u0001').replace(/["“”„]/g, '\u0002').replace(/\u0001/g, open).replace(/\u0002/g, close)
    .replace(/([\p{L}])['`ʼ]([\p{L}])/gu, '$1’$2')
    .replace(/\s+[-—–]\s+/g, ' – ')
    .replace(/\s+([,.;:!?…»”)])/g, '$1').replace(/([«„(])\s+/g, '$1')
    .replace(/!+(?=\s+[«„]?\p{Lu})/gu, '.').replace(/!+/g, '').replace(/\s+/g, ' ').trim();
  const letters = t.replace(/[^\p{L}]/gu, '');
  if (letters.length > 12 && letters === letters.toUpperCase()) t = t[0] + t.slice(1).toLowerCase();
  return t.replace(/^\p{Ll}/u, c => c.toUpperCase());
}
export const headline = (s, L) => tidy(s, L).replace(/(?<!\p{Lu})\.$/u, '');
export function lead(desc, title, L, max = 230) {
  let t = tidy(desc.replace(L.tail, ''), L);
  if (t.toLowerCase().startsWith(title.toLowerCase())) t = t.slice(title.length).replace(/^[\s.,:–—»”]+/, '').replace(/^\p{Ll}/u, c => c.toUpperCase());
  if (t.length < 30 || L.foreignLead.test(t)) return '';
  if (t.length <= max) return t;
  const cut = t.slice(0, max), s = cut.search(/[.!?…»”](?=\s+[«„\p{Lu}][^.!?]*$)/u);
  return s > 90 ? cut.slice(0, s + 1) : cut.replace(/\s+\S*$/, '').replace(/[,;:–\s]+$/, '') + '…';
}
export function refuse(it, src, now, L) {
  const W = L.why;
  if (!it.title || it.title.length < 18) return W.short;
  let u; try { u = new URL(it.link); } catch { return W.link; }
  if (!/^https?:$/.test(u.protocol)) return W.link;
  const h = u.hostname.replace(/^www\./, '');
  if (!src.hosts.some(x => h === x || h.endsWith('.' + x))) return W.host;
  if (!it.date) return W.nodate;
  if (it.date > now + 20 * 60e3) return W.future;
  if (L.foreign.test(it.title)) return W.foreign;
  if (L.ad.test(it.title) || L.ad.test(it.cats.join(' '))) return W.ad;
  if (L.junk.test(it.title) || it.cats.some(c => L.badcat.test(c))) return W.junk;
  if (L.bait.test(it.title)) return W.bait;
  return null;
}
