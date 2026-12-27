// Reads only sources whose licence allows adaptation. Everything returned here is untrusted plain text.
import { parseFeed, plain, decode } from './rss.mjs';
import { hash } from './text.mjs';
const UA = { 'user-agent': 'PidkovaNews/1.0 (news reader)' };
const get = async (u, again = true) => { try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(15e3) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.text(); } catch (e) { if (again) return get(u, false); throw e; } };
const MONTHS = 'January February March April May June July August September October November December'.split(' ');

export function wikiText(s) {
  return decode(s.replace(/\{\{convert\|([\d.,]+)\|([^|}]+)[^}]*\}\}/g, '$1 $2').replace(/\{\{[^{}]*\}\}/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/<ref[\s\S]*?<\/ref>|<[^>]+>/g, '').replace(/'{2,}/g, '')).replace(/\s+/g, ' ').trim();
}
// One bullet with at least one press link is one candidate; the bullets above it give the context.
export function parseWiki(wikitext, day, url) {
  const out = [], trail = [];
  for (const line of wikitext.replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const m = line.match(/^(\*+)\s*(.+)$/); if (!m) { if (/^'''/.test(line)) trail.length = 0; continue; }
    const depth = m[1].length, links = [...m[2].matchAll(/\[(https?:\/\/[^\s\]]+)\s+\(?([^\]]*?)\)?\]/g)].map(x => ({ url: x[1], name: wikiText(x[2]) }));
    trail.length = depth - 1;
    if (!links.length) { trail[depth - 1] = wikiText(m[2]); continue; }
    out.push({ id: hash(links[0].url), key: 'wiki', day, url, title: trail.filter(Boolean).join(' / '), text: wikiText(m[2].replace(/\[https?:[^\]]*\]/g, '')), links });
  }
  return out;
}
async function wiki(now) {
  const days = [0, 1].map(n => new Date(now - n * 864e5));
  return (await Promise.all(days.map(async d => {
    const page = `Portal:Current_events/${d.getUTCFullYear()}_${MONTHS[d.getUTCMonth()]}_${d.getUTCDate()}`;
    const j = JSON.parse(await get(`https://en.wikipedia.org/w/api.php?action=parse&page=${page}&prop=wikitext&format=json&formatversion=2`));
    return j.parse ? parseWiki(j.parse.wikitext, d.toISOString().slice(0, 10), 'https://en.wikipedia.org/wiki/' + page) : [];
  }))).flat();
}
const DROP = { ec: /factsheet|daily news|calendar|midday/i, nasa: /\bAPOD\b|blog/i, gv: /^$/ };
async function feed(key, src, now) {
  const items = parseFeed(await get(src.feed)).filter(i => i.date && i.date > now - 48 * 36e5 && !DROP[key].test(i.title));
  return (await Promise.all(items.slice(0, 8).map(async i => {
    let text = i.full || i.desc;
    if (key === 'ec') { const ref = i.link.match(/\/([a-z]+)_(\d+)_(\d+)/i); try { text = plain(JSON.parse(await get(`https://ec.europa.eu/commission/presscorner/api/documents?reference=${ref.slice(1).join('/').toUpperCase()}&language=en`)).docuLanguageResource.htmlContent); } catch { /* the summary is enough */ } }
    // Global Voices also republishes partners, whose licence may differ.
    if (key === 'gv' && /republished|originally published on (?!global voices)/i.test(text)) return null;
    return { id: hash(i.link), key, day: new Date(i.date).toISOString().slice(0, 10), url: i.link, title: i.title, text: text.slice(0, 5000), links: [] };
  }))).filter(Boolean);
}
// State propaganda, party media and tabloids do not count as a source; an item left without any is dropped.
export function trusted(items, blocked) {
  const bad = u => { try { const h = new URL(u).hostname; return blocked.some(b => h === b || h.endsWith('.' + b)); } catch { return true; } };
  return items.map(c => c.key === 'wiki' ? { ...c, links: c.links.filter(l => !bad(l.url)) } : c).filter(c => c.key !== 'wiki' || c.links.length);
}
export async function candidates(sources, blocked = [], now = Date.now()) {
  const jobs = [['wiki', () => wiki(now)], ...['ec', 'nasa', 'gv'].map(k => [k, () => feed(k, sources[k], now)])];
  const got = await Promise.allSettled(jobs.map(j => j[1]()));
  got.forEach((g, i) => { if (g.status === 'rejected') console.error(`✗ ${jobs[i][0]}: ${g.reason.message}`); });
  if (got.every(g => g.status === 'rejected')) throw new Error('жодне джерело не відповіло');
  return trusted(got.flatMap(g => g.value ?? []), blocked);
}
