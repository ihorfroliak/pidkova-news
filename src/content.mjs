// Edited stories live in the repository: content/YYYY-MM-DD.json. Git history is the public record of corrections.
import { readFile, readdir, writeFile } from 'node:fs/promises';
export const DIR = new URL('../content/', import.meta.url);
const day = /^\d{4}-\d\d-\d\d\.json$/;
export async function load() {
  const files = (await readdir(DIR)).filter(f => day.test(f)).sort();
  const all = (await Promise.all(files.map(async f => JSON.parse(await readFile(new URL(f, DIR), 'utf8'))))).flat();
  return all.sort((a, b) => b.at - a.at);
}
export const loadSeen = async () => { try { return JSON.parse(await readFile(new URL('seen.json', DIR), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return {}; throw e; } };
export const save = (name, v) => writeFile(new URL(name, DIR), JSON.stringify(v, null, 1) + '\n');
export const SECTIONS = ['svit', 'konflikty', 'ukraina', 'yevropa', 'ekonomika', 'tekhnolohii', 'nauka', 'kultura'];
const LEN = { title: [20, 120], lead: [15, 260] };
export function problems(s, sources) {
  const bad = [];
  if (!/^[a-z0-9-]{4,70}$/.test(s.id ?? '')) bad.push('id');
  if (!SECTIONS.includes(s.section)) bad.push('розділ');
  if (!(s.at > 0) || !/^\d{4}-\d\d-\d\d$/.test(s.day)) bad.push('дата');
  if (s.place && !(Math.abs(s.place.lon) <= 180 && Math.abs(s.place.lat) <= 90 && s.place.uk && s.place.pl)) bad.push('місце');
  if (!s.basis?.length || s.basis.some(b => !sources[b.key] || !/^https:/.test(b.url))) bad.push('основа без відомої ліцензії');
  if (s.sources?.some(x => !/^https?:/.test(x.url) || !x.name)) bad.push('джерело');
  if (s.basis?.some(b => b.key === 'wiki') && !s.sources?.length) bad.push('немає посилання на ЗМІ');
  for (const l of ['uk', 'pl']) {
    for (const [f, [min, max]] of Object.entries(LEN)) { const n = s[l]?.[f]?.length ?? 0; if (n < min || n > max) bad.push(`${l}.${f}: ${n} знаків`); }
    if (!s[l]?.body?.length || s[l].body.some(p => p.length < 20 || p.length > 900)) bad.push(`${l}.body`);
  }
  if (/[ыэъё]/iu.test(JSON.stringify(s.uk))) bad.push('російські літери');
  if (/[а-яіїєґ]/iu.test(JSON.stringify(s.pl))) bad.push('кирилиця в польському тексті');
  return bad;
}
