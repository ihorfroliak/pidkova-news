import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseFeed, plain, decodeXml } from '../src/rss.mjs';
import { parseWiki, wikiText, trusted } from '../src/open.mjs';
import { accept } from '../src/write.mjs';
import { load, problems } from '../src/content.mjs';
import { nums, esc } from '../src/text.mjs';
import { world, globe } from '../src/map.mjs';
import uk from '../src/lang/uk.mjs';
import pl from '../src/lang/pl.mjs';
const json = async p => JSON.parse(await readFile(new URL('../' + p, import.meta.url), 'utf8'));
const sources = await json('config/sources.json');

const WIKI = `<!-- hidden [https://x.example (No)] -->
'''Disasters and accidents'''
*[[2026 Ebola epidemic|Ebola]]
**The [[Democratic Republic of the Congo]] confirms 7,021 deaths among 13,946 cases. [https://www.aljazeera.com/a (Al Jazeera)] [https://news.cn/b (''Xinhua'')]
*River at {{convert|9.02|m|ft}}. [https://www.afp.com/c (AFP)]
'''Law and crime'''
*Bullet without a source`;
test('Wikipedia bullets become candidates with context, clean text and press links', () => {
  const a = parseWiki(WIKI, '2026-12-26', 'https://en.wikipedia.org/x');
  assert.equal(a.length, 2);
  assert.equal(a[0].title, 'Ebola'); assert.equal(a[0].text, 'The Democratic Republic of the Congo confirms 7,021 deaths among 13,946 cases.');
  assert.deepEqual(a[0].links.map(l => l.name), ['Al Jazeera', 'Xinhua']);
  assert.equal(a[1].title, ''); assert.equal(a[1].text, 'River at 9.02 m.');
});
test('blocked outlets are removed, and an item with no other source is dropped', () => {
  const a = parseWiki(WIKI, '2026-12-26', 'u');
  assert.deepEqual(trusted(a, ['news.cn'])[0].links.map(l => l.name), ['Al Jazeera']);
  assert.equal(trusted(a, ['news.cn', 'aljazeera.com']).length, 1);
  assert.equal(trusted(a, ['jazeera.com']).length, 2);
});
test('wiki markup and HTML do not reach the text', () => assert.equal(wikiText("'''A''' [[B|C]]<ref>x</ref> <script>1</script>"), 'A C 1'));
test('numbers compare across thousands and decimal marks', () => {
  assert.deepEqual([...nums('13,946 cases, €11.32 bn')], [...nums('13 946 хворих, 11,32 млрд')]);
  assert.deepEqual([...nums('13\u00a0946')], ['13946']);
});

const item = parseWiki(WIKI, '2026-12-26', 'https://en.wikipedia.org/x')[0], byId = new Map([[item.id, item]]);
const draft = (o = {}) => ({ from: [item.id], slug: 'ebola-konho', section: 'svit', weight: 8, place: { lon: 15.3, lat: -4.3, uk: 'ДР Конго', pl: 'DR Konga' },
  uk: { title: 'У ДР Конго від Еболи померла 7021 людина', lead: 'Дані оприлюднила влада країни.', body: ['Підтверджено 13 946 випадків хвороби.'] },
  pl: { title: 'W DR Konga na ebolę zmarło 7021 osób', lead: 'Dane podały władze kraju.', body: ['Potwierdzono 13 946 przypadków choroby.'] }, ...o });
const run = d => accept(d, byId, sources, 1e12, new Set(['zainiato']));
test('a faithful draft is accepted and keeps the real source links', () => {
  const { story, why } = run(draft()); assert.equal(why, undefined);
  assert.equal(story.sources[0].url, 'https://www.aljazeera.com/a'); assert.equal(story.basis[0].key, 'wiki'); assert.equal(story.day, '2026-12-26');
});
test('an invented number is refused in either language', () => {
  assert.match(run(draft({ uk: { ...draft().uk, lead: 'Захворіли 15000 людей у країні.' } })).why, /15000/);
  assert.match(run(draft({ pl: { ...draft().pl, title: 'W DR Konga na ebolę zmarło 9000 osób' } })).why, /9000/);
});
test('unknown source, bad slug, wrong alphabet and missing press link are refused', () => {
  assert.ok(run(draft({ from: ['nope'] })).why); assert.ok(run(draft({ from: [] })).why); assert.ok(run(draft({ slug: '../x' })).why);
  assert.match(run(draft({ pl: { ...draft().pl, lead: 'Dane подала władza kraju.' } })).why, /кирилиця/);
  const w = { ...item, links: [] }; assert.match(accept(draft(), new Map([[item.id, w]]), sources, 1e12, new Set()).why, /ЗМІ/);
});
test('a taken address gets the date added', () => assert.equal(run(draft({ slug: 'zainiato' })).story.id, 'zainiato-12-26'));

test('every published story is complete in both languages and has a licensed basis', async () => {
  const all = await load(); assert.ok(all.length);
  for (const s of all) assert.deepEqual(problems(s, sources), [], s.id);
  assert.equal(new Set(all.map(s => s.id)).size, all.length);
});
test('both language packs have the same keys', () => {
  const keys = o => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof RegExp) ? keys(v).map(x => `${k}.${x}`) : [k]).sort();
  assert.deepEqual(keys(uk), keys(pl));
});
test('the map draws one nail per located story and escapes text', () => {
  const s = [{ id: 'a', place: { lon: 30, lat: 50, uk: '<b>' }, uk: { title: '"x"' } }, { id: 'b', place: null, uk: { title: 'y' } }];
  const m = world(s, uk, () => 'x/'); assert.equal((m.match(/class="pin/g) ?? []).length, 1); assert.ok(!m.includes('<b>')); assert.ok(!/NaN/.test(m));
  assert.ok(!/NaN|null/.test(globe({ lon: 172, lat: -80 }, 'x')));
});
test('feeds: CDATA, entities and script are cleaned, windows-1251 is decoded', () => {
  assert.equal(plain('<![CDATA[<p>A &amp; B</p><script>x</script>]]>'), 'A & B');
  assert.equal(parseFeed('<item><title>T</title><link>https://a.b/c</link><pubDate>Sat, 26 Dec 2026 10:00:00 GMT</pubDate><content:encoded>Full</content:encoded></item>')[0].full, 'Full');
  assert.equal(decodeXml(new Uint8Array([0xef, 0xf0]), 'text/xml; charset=windows-1251'), 'пр');
});
test('escaping', () => assert.equal(esc(`<a b="'">&`), '&lt;a b=&quot;&#39;&quot;&gt;&amp;'));
