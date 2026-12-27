// Minimal RSS/Atom reader. Feed content is untrusted: output is plain text only.
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', bdquo: '„' };
export function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1);
      return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '';
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}
const unCdata = s => /<!\[CDATA\[/.test(s) ? s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1') : decode(s);
export function plain(s = '') {
  let t = unCdata(s);
  for (let i = 0; i < 2; i++) {
    t = t.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/?(p|br|div|li|h\d)\b[^>]*>/gi, ' ').replace(/<\/?[a-z!][^>]*>/gi, '');
    t = decode(t);
  }
  return t.replace(/<\/?[a-z!][^>]*>/gi, '').replace(/[\u0000-\u001f\u200b\ufeff\u00a0\s]+/g, ' ').trim();
}
const tag = (x, n) => x.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`, 'i'))?.[1];
export function parseFeed(xml) {
  const out = [];
  for (const m of xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
    const x = m[2];
    const link = plain(tag(x, 'link') ?? '') || decode(x.match(/<link[^>]+href=["']([^"']+)/i)?.[1] ?? '');
    const date = Date.parse(plain(tag(x, 'pubDate') ?? tag(x, 'published') ?? tag(x, 'updated') ?? tag(x, 'dc:date') ?? ''));
    out.push({
      title: plain(tag(x, 'title')), link, date: Number.isNaN(date) ? null : date,
      desc: plain(tag(x, 'description') ?? tag(x, 'summary') ?? ''),
      full: plain(tag(x, 'content:encoded') ?? ''),
      cats: [...x.matchAll(/<category(?:\s[^>]*)?>([\s\S]*?)<\/category>/gi)].map(c => plain(c[1])).slice(0, 8),
    });
  }
  return out;
}
// Some Polish feeds still use ISO-8859-2, declared only inside the XML.
export function decodeXml(bytes, type = '') {
  const name = (type.match(/charset=["']?([\w-]+)/i) ?? new TextDecoder('latin1').decode(bytes.slice(0, 200)).match(/encoding=["']([\w-]+)/i))?.[1] ?? 'utf-8';
  try { return new TextDecoder(name).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
}
