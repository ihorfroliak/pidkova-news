import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { parseFeed, decodeXml } from './rss.mjs';
import { hash } from './text.mjs';
import { headline, lead, refuse } from './edit.mjs';
import { cluster, makeStory, rank } from './verify.mjs';
import { classify } from './classify.mjs';
import { aiEdit } from './ai.mjs';
import { build } from './render.mjs';
import uk from './lang/uk.mjs';
import pl from './lang/pl.mjs';

const LANGS = [uk, pl];
const ROOT = new URL('../', import.meta.url);
const json = async (p, d) => { try { return JSON.parse(await readFile(new URL(p, ROOT), 'utf8')); } catch (e) { if (d !== undefined && e.code === 'ENOENT') return d; throw e; } };
const save = async (p, v) => { const f = new URL(p, ROOT), t = new URL(p + '.tmp', ROOT); await writeFile(t, JSON.stringify(v)); await rename(t, f); };

async function grab(src, L) {
  const t0 = Date.now();
  for (let a = 0; a < 2; a++) {
    try {
      const r = await fetch(src.feed, { signal: AbortSignal.timeout(15e3), headers: { 'user-agent': 'Mozilla/5.0 (compatible; PidkovaNews/1.0; RSS reader)', accept: '*/*' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const items = parseFeed(decodeXml(new Uint8Array(await r.arrayBuffer()), r.headers.get('content-type') ?? '')).sort((x, y) => (y.date ?? 0) - (x.date ?? 0)).slice(0, 200); // one huge feed must not crowd out the rest
      if (!items.length) throw new Error(L.why.empty);
      return { src, items, ms: Date.now() - t0 };
    } catch (e) { if (a) return { src, items: [], error: e.name === 'TimeoutError' ? L.why.timeout : e.message }; }
  }
}

async function collect(db, L, site, sources, now) {
  const got = await Promise.all(sources.map(s => grab(s, L))), ok = got.filter(g => !g.error).length;
  for (const g of got) if (g.error) console.log(`  ✗ ${g.src.name}: ${g.error}`);
  if (ok < site.minSourcesOk) throw new Error(`відповіли лише ${ok} джерел із ${sources.length}`);
  for (const g of got) {
    const h = db.health[g.src.id] ??= {};
    h.checked = now; h.error = g.error ?? null; if (!g.error) h.ok = now;
    h.n = g.items.length; h.taken = 0;
    for (const raw of g.items) {
      if (raw.date && raw.date < now - site.retentionHours * 36e5) continue;
      const why = refuse(raw, g.src, now, L), id = hash(raw.link);
      if (why) { if (!db.journal.some(j => j.id === id)) db.journal.push({ id, src: g.src.id, title: raw.title.slice(0, 160), why, at: now }); delete db.items[id]; continue; }
      const title = headline(raw.title, L), old = db.items[id];
      const edits = old?.edits ?? [];
      // Compare the newsroom's own text: our copy rules may change between runs.
      if (old?.raw && old.raw !== raw.title && old.title !== title) edits.push({ from: old.title, at: now });
      db.items[id] = { id, src: g.src.id, raw: raw.title, title, link: raw.link, date: old?.date ?? raw.date, cats: raw.cats, desc: raw.desc.slice(0, 600), lead: lead(raw.desc, title, L), edits };
      h.taken++;
    }
  }
  console.log(`[${L.code}] джерела: ${ok} із ${sources.length}`);
  db.updated = now;
}

async function prepare(L, site, { offline, ai }) {
  const sources = await json(L.sources), srcById = Object.fromEntries(sources.map(s => [s.id, s]));
  const db = await json(L.state, { items: {}, ids: {}, journal: [], health: {}, ai: {}, updated: 0 });
  let fresh = !offline;
  if (!offline) try { await collect(db, L, site, sources, Date.now()); } catch (e) {
    // One edition's outage must not take the other down: show its last saved news, marked as old.
    if (!db.updated) throw new Error(`[${L.code}] ${e.message}`);
    console.error(`[${L.code}] ${e.message}; показуємо збережені новини`); fresh = false;
  }
  const now = db.updated;
  if (!now) throw new Error('Немає збережених новин: спершу запустіть npm run update');
  for (const [k, i] of Object.entries(db.items)) if (i.date < now - site.retentionHours * 36e5 || !srcById[i.src]) { delete db.items[k]; delete db.ids[k]; }
  db.journal = db.journal.filter(j => j.at > now - site.retentionHours * 36e5).slice(-600);

  const stories = cluster(Object.values(db.items), L, site.clusterWindowHours).map(c => makeStory(c, srcById, db.ids, L));
  // Two clusters can inherit one id after a split; keep ids unique.
  const seen = new Set(); for (const s of stories) { if (seen.has(s.id)) { s.id = hash(s.items[0].id + s.last); for (const i of s.items) db.ids[i.id] = s.id; } seen.add(s.id); }
  for (const s of stories) { s.section = classify(s.items, srcById, L); s.rank = rank(s, now, L); }
  stories.sort((a, b) => b.rank - a.rank);
  if (stories.length < site.minStories) throw new Error(`[${L.code}] лише ${stories.length} новин`);
  if (ai) {
    console.log(`[${L.code}] ШІ-редактор оформив:`, await aiEdit(stories.slice(0, 60), srcById, db.ai, site.ai, m => console.log('  ' + m), L));
    for (const [k, v] of Object.entries(db.ai)) if (v.at < now - site.retentionHours * 36e5) delete db.ai[k];
  }
  console.log(`[${L.code}] новин: ${stories.length}, із 2+ редакціями: ${stories.filter(s => s.groups.length > 1).length}, відхилено: ${db.journal.length}`);
  return { L, sources, srcById, stories, journal: db.journal, health: db.health, now, db, fresh };
}

export async function run({ offline = false, ai = process.env.PIDKOVA_AI === '1' } = {}) {
  const site = await json('config/site.json');
  if (process.env.SITE_URL) site.url = process.env.SITE_URL;
  await mkdir(new URL('data/', ROOT), { recursive: true });
  const eds = await Promise.all(LANGS.map(L => prepare(L, site, { offline, ai })));
  if (!offline && !eds.some(e => e.fresh)) throw new Error('жодне видання не отримало нових даних; сайт лишився без змін');
  await build(site, eds);
  await Promise.all(eds.map(e => save(e.L.state, e.db)));
  return eds;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const offline = process.argv.includes('--offline'), watch = process.argv.includes('--watch');
  const once = async () => { try { await run({ offline }); return true; } catch (e) { console.error('Оновлення зупинено:', e.message); return false; } };
  const ok = await once();
  if (watch) { const m = (await json('config/site.json')).watchMinutes; console.log(`Наступні оновлення кожні ${m} хв. Ctrl+C зупиняє.`); for (;;) { await new Promise(r => setTimeout(r, m * 6e4)); await once(); } }
  else if (!ok) process.exitCode = 1;
}
