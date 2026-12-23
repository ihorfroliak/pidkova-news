import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed, plain, decodeXml } from '../src/rss.mjs';
import * as E from '../src/edit.mjs';
import * as V from '../src/verify.mjs';
import { classify as sections } from '../src/classify.mjs';
import * as A from '../src/ai.mjs';
import { shoe as draw } from '../src/shoe.mjs';
import { plural } from '../src/lang/shared.mjs';
import uk from '../src/lang/uk.mjs';
import pl from '../src/lang/pl.mjs';

// The rules bound to one language.
const bind = L => ({
  headline: s => E.headline(s, L), lead: (d, t) => E.lead(d, t, L), refuse: (i, s, n) => E.refuse(i, s, n, L), cluster: a => V.cluster(a, L), makeStory: (a, s, i) => V.makeStory(a, s, i, L),
  numbers: t => V.numbers(t, L), conflicts: a => V.conflicts(a, L), places: t => V.places(t, L), classify: (a, s) => sections(a, s, L), reject: (d, i) => A.reject(d, i, L), aiEdit: (a, s, c, g, l, k) => A.aiEdit(a, s, c, g, l, L, k), shoe: n => draw(n, L),
});
const { headline, lead, refuse, cluster, makeStory, numbers, conflicts, places, classify, reject, aiEdit, shoe } = bind(uk);

const now = Date.UTC(2026, 11, 23, 20), H = 36e5;
let n = 0;
const it = (src, title, h = 0, desc = '', x = {}) => ({ id: 'i' + n++, src, title, desc, lead: desc, date: now + h * H, cats: [], link: 'https://a.ua/x', ...x });
const SRC = { a: { id: 'a', name: 'A', group: 'A', tier: 1 }, a2: { id: 'a2', name: 'A2', group: 'A', tier: 1 }, b: { id: 'b', name: 'B', group: 'B', tier: 2 }, c: { id: 'c', name: 'C', group: 'C', tier: 3 } };
// Filler gives the corpus realistic word frequencies.
const filler = () => ['Нацбанк зберіг облікову ставку на рівні', 'Музей відкрив виставку живопису', 'Збірна здобула перемогу в матчі', 'Вчені знайшли новий вид метелика', 'Уряд ухвалив бюджет освіти', 'Стартап залучив кошти інвесторів', 'Письменниця отримала літературну премію', 'Аеропорт оновив термінал прильоту', 'Лікарі провели складну операцію', 'Парламент Литви обрав спікера'].map(t => it('c', t));
const together = (x, y) => cluster([...filler(), x, y]).some(c => c.includes(x) && c.includes(y));

test('RSS: CDATA, entities and markup become plain text', () => {
  const [a] = parseFeed(`<rss><item><title><![CDATA[Тест <b>жирний</b> &amp; "лапки"]]></title><link>https://a.ua/1</link><pubDate>Wed, 23 Dec 2026 20:00:00 +0200</pubDate><description>&lt;p&gt;Перше&lt;/p&gt;&lt;script&gt;alert(1)&lt;/script&gt;</description><category>Світ</category></item></rss>`);
  assert.equal(a.title, 'Тест жирний & "лапки"'); assert.equal(a.desc, 'Перше'); assert.equal(a.date, Date.UTC(2026, 11, 23, 18)); assert.deepEqual(a.cats, ['Світ']);
});
test('RSS: double-encoded markup cannot survive', () => assert.ok(!/<[a-z]/i.test(plain('&amp;lt;img src=x onerror=alert(1)&amp;gt;текст'))));
test('Copy desk: quotes, apostrophes, labels, shouting', () => {
  assert.equal(headline(`Уряд затвердив "дорожню карту" - п'ять кроків (ФОТО, ВІДЕО)`), 'Уряд затвердив «дорожню карту» – п’ять кроків');
  assert.equal(headline('У Києві загинули шестеро людей (оновлено)'), 'У Києві загинули шестеро людей');
  assert.equal(headline('ВЕРХОВНА РАДА УХВАЛИЛА БЮДЖЕТ'), 'Верховна рада ухвалила бюджет');
});
test('Lead is short and does not repeat the headline', () => {
  const l = lead('Рада ухвалила бюджет. ' + 'Депутати голосували за документ цілий день. '.repeat(12), 'Рада ухвалила бюджет');
  assert.ok(l.length <= 231 && l.startsWith('Депутати') && l.endsWith('.'));
});
test('Gatekeeper refuses bad items', () => {
  const s = { hosts: ['a.ua'] }, ok = { title: 'Уряд ухвалив бюджет на наступний рік', link: 'https://news.a.ua/1', date: now, cats: [] };
  assert.equal(refuse(ok, s, now), null);
  for (const bad of [{ link: 'https://a.ua.evil.com/1' }, { link: 'javascript:alert(1)' }, { link: 'https://bad-a.ua/1' }, { date: null }, { date: now + 2 * H }, { title: 'Гороскоп на завтра для всіх знаків' }, { title: 'Правительство объявило новый бюджет' }, { title: 'Зірка шокувала всіх своїм вчинком у ефірі' }, { title: 'Коротко' }])
    assert.ok(refuse({ ...ok, ...bad }, s, now), JSON.stringify(bad));
});
test('Same event joins across wordings', () => {
  assert.ok(together(it('a', 'Польські винищувачі перехопили російський розвідувальний літак над Балтикою'), it('b', 'Винищувачі Польщі перехопили російський літак-розвідник над Балтійським морем', 1)));
});
test('Different cities, repeats and distant dates stay apart', () => {
  assert.ok(!together(it('a', 'Унаслідок атаки дронів РФ на Київ постраждали троє людей'), it('b', 'Унаслідок атаки дронів РФ на Запоріжжя постраждали троє людей', 1)));
  assert.ok(!together(it('a', 'Генштаб: За добу війни росіяни втратили понад 1 500 військових'), it('a', 'Генштаб: За добу війни росіяни втратили понад 1 500 військових', 24)));
  assert.ok(!together(it('a', 'Польща перехопила російський літак над Балтикою'), it('b', 'Польща перехопила російський літак над Балтикою', 40)));
});
test('A growing death toll stays one story', () => {
  const a = [it('a', 'Внаслідок масованої атаки РФ на Київ загинули 6 людей, ще 30 постраждали'), it('b', 'У Києві через атаки РФ протягом доби загинули шестеро людей, 30 постраждали – Кличко', 1), it('c', 'Удар РФ по Києву. Кількість загиблих зросла до семи осіб – прокуратура', 2)];
  assert.ok(cluster([...filler(), ...a]).some(c => a.every(x => c.includes(x))));
});
test('Place forms map to one city', () => { assert.deepEqual([...places('У Києві')], [...places('Удар по Київщині: Київ без світла')]); assert.equal(places('Сумніви щодо суми угоди').size, 0); });
test('One owner counts once', () => assert.deepEqual(makeStory([it('a', 'Подія сталася сьогодні'), it('a2', 'Подія сталася сьогодні'), it('b', 'Подія сталася сьогодні')], SRC, {}).groups, ['A', 'B']));
test('Shared origin is flagged', () => assert.equal(makeStory([it('a', 'Генштаб повідомив про 100 зіткнень'), it('b', 'На фронті 100 зіткнень – Генштаб', 0, 'Про це повідомляє Генштаб')], SRC, {}).origin, 'Генштаб ЗСУ'));
test('Casualty numbers are read and compared', () => {
  assert.deepEqual(numbers('Атака на Київ: шестеро загиблих, 19 постраждалих'), { загиблі: 6, поранені: 19 });
  assert.deepEqual(numbers('Удар РФ по Києву. Кількість загиблих зросла до семи осіб'), { загиблі: 7 });
  for (const [t, want] of [
    ['У Києві через удари РФ загинули 7 людей, постраждали 14 – прокуратура', { загиблі: 7, поранені: 14 }],
    ['Унаслідок російських атак на Київ 23 грудня загинули шестеро людей, 30 постраждали – Кличко', { загиблі: 6, поранені: 30 }],
    ['Нова балістична атака на Київ: 6 загиблих, на Подолі згоріли 14 автівок', { загиблі: 6 }],
    ['У Запоріжжі майже 30 людей постраждали через удари РФ', {}],
    ['Внаслідок атаки двоє дітей поранені', {}],
    ['У Запоріжжі постраждали 13 людей, серед них двоє дітей', { поранені: 13 }],
    ['Дрон РФ атакував 58-річного жителя Херсона', {}], ['Україна застосувала ракету FP-7', {}], ['Помер від двох вогнепальних поранень', {}], ['Зіткнення двох вантажівок на трасі', {}],
    ['Кількість постраждалих зросла до 13, троє з них – діти', { поранені: 13 }],
  ]) assert.deepEqual(numbers(t), want, t);
  const c = conflicts([it('a', 'Є 6 загиблих у Києві'), it('b', 'У Києві вже 7 загиблих', 1)]); assert.deepEqual(c[0].values.map(v => v.v), [6, 7]);
  assert.equal(conflicts([it('a', 'Є 6 загиблих'), it('b', 'Шестеро загиблих')]).length, 0);
});
test('Story address survives new reports and merges', () => {
  const ids = {}, x = it('a', 'Новина перша'), y = it('b', 'Новина друга', -2), id = makeStory([x], SRC, ids).id;
  assert.equal(makeStory([x, y], SRC, ids).id, id);
});
test('Sections', () => {
  const s = { x: { id: 'x' } }, k = (title, cats = []) => classify([{ src: 'x', title, cats, link: 'https://a.ua/', lead: '' }], s);
  assert.equal(k('НБУ підвищив облікову ставку через інфляцію'), 'ekonomika'); assert.equal(k('Динамо виграло матч чемпіонату'), 'sport');
  assert.equal(k('У Польщі змінять правила для українців у Варшаві'), 'polshcha'); assert.equal(k('Новий фільм режисера отримав нагороду', ['Культура']), 'kultura');
});
test('AI editor: invented numbers and names are rejected', () => {
  const src = '[A] У Києві загинули 6 людей\nПро це повідомив Кличко.';
  assert.equal(reject({ title: 'У Києві загинули шестеро людей', lead: 'Про це повідомив Кличко.' }, src), null);
  assert.match(reject({ title: 'У Києві загинули 7 людей сьогодні', lead: 'Повідомив Кличко.' }, src), /число 7/);
  assert.match(reject({ title: 'У Києві загинули шестеро людей', lead: 'Про це сказав Порошенко.' }, src), /Порошенко/);
});
test('AI editor: failure keeps the rule-based text, success replaces it', async () => {
  const mk = () => ({ ...makeStory([it('a', 'У Києві загинули 6 людей'), it('b', 'У Києві загинули 6 людей')], SRC, {}) });
  const cfg = { model: 'm', maxStoriesPerRun: 5 }, client = f => ({ beta: { messages: { create: f } } });
  const s1 = mk(), t = s1.title; assert.equal(await aiEdit([s1], SRC, {}, cfg, () => {}, client(async () => { throw new Error('x'); })), 0); assert.equal(s1.title, t);
  const s2 = mk(); assert.equal(await aiEdit([s2], SRC, {}, cfg, () => {}, client(async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{"title":"Шестеро людей загинули в Києві","lead":"Про загибель 6 людей у Києві повідомили дві редакції."}' }] }))), 1); assert.ok(s2.ai);
});
test('Horseshoe shows one nail per newsroom, up to seven', () => {
  assert.equal((shoe(['A', 'B', 'C']).match(/class="nail/g)).length, 3);
  const many = shoe('ABCDEFGHI'.split('')); assert.equal(many.match(/class="nail/g).length, 7); assert.match(many, /ще 2/);
  assert.ok(!shoe(['<script>']).includes('<script>'));
});
test('Ukrainian plurals', () => assert.deepEqual([1, 2, 5, 11, 21, 22].map(x => plural(x, 'a', 'b', 'c')), ['a', 'b', 'c', 'c', 'a', 'b']));

// Polish edition
const P = bind(pl);
const plFiller = () => ['Bank centralny utrzymał stopy procentowe', 'Muzeum otworzyło wystawę malarstwa', 'Drużyna wygrała mecz wyjazdowy', 'Badacze opisali gatunek motyla', 'Startup pozyskał kapitał inwestorów', 'Pisarka odebrała nagrodę literacką', 'Lotnisko otworzyło terminal przylotów', 'Lekarze przeprowadzili trudną operację', 'Parlament Litwy wybrał marszałka', 'Kolej kupiła nowe lokomotywy'].map(t => it('c', t));
const plTogether = (x, y) => P.cluster([...plFiller(), x, y]).some(c => c.includes(x) && c.includes(y));
test('PL copy desk: quotes, labels, exclamation marks', () => {
  assert.equal(P.headline('Szef MON: "Zagrażał lotnictwu" - komunikat [ZDJĘCIA]'), 'Szef MON: „Zagrażał lotnictwu” – komunikat');
  assert.equal(P.headline('Oficjalnie. Klub się zbroi! Transfer z Ekstraklasy'), 'Oficjalnie. Klub się zbroi. Transfer z Ekstraklasy');
});
test('PL gatekeeper', () => {
  const s = { hosts: ['a.pl'] }, ok = { title: 'Prezydent podpisał ustawę budżetową na 2027 rok', link: 'https://a.pl/1', date: now, cats: [] };
  assert.equal(P.refuse(ok, s, now), null);
  for (const t of ['Wyniki Lotto na 23 grudnia. Sprawdź liczby', 'Ile kosztuje euro? Kurs euro do złotego', 'Szokujące wyznanie gwiazdy telewizji', 'Верховна Рада ухвалила бюджет країни']) assert.ok(P.refuse({ ...ok, title: t }, s, now), t);
  assert.ok(P.refuse({ ...ok, cats: ['Artykuł sponsorowany'] }, s, now));
});
test('PL grouping: inflected wordings join, different cities do not', () => {
  assert.ok(plTogether(it('a', 'Polskie myśliwce przechwyciły rosyjski samolot nad Bałtykiem'), it('b', 'Rosyjski samolot przechwycony nad Bałtykiem przez myśliwce', 1)));
  assert.ok(!plTogether(it('a', 'Rosyjski atak dronów na Kijów, troje rannych'), it('b', 'Rosyjski atak dronów na Charków, troje rannych', 1)));
  assert.deepEqual([...P.places('Wypadek w Krakowie')], [...P.places('Kraków: wypadek')]);
});
test('PL casualty numbers', () => {
  for (const [t, want] of [
    ['Wypadek w Gdańsku, sześcioro rannych', { ranni: 6 }], ['Sześć osób rannych po wypadku w Gdańsku', { ranni: 6 }], ['Tragiczny wypadek na Mazowszu. Nie żyją dwie osoby', { zabici: 2 }],
    ['W ataku na Kijów zginęło 7 osób, 14 jest rannych', { zabici: 7, ranni: 14 }], ['Liczba ofiar wzrosła do 18', { zabici: 18 }], ['Nie żyje Russell Hoult. Miał 54 lata', {}], ['Nie żyje dwoje dzieci i ich ojciec', {}], ['Zginął 22-letni kierowca', {}], ['Ponad 30 rannych po ataku', {}], ['23 grudnia zginęli żołnierze', {}],
  ]) assert.deepEqual(P.numbers(t), want, t);
});
test('PL sections and plurals', () => {
  const k = title => P.classify([{ src: 'x', title, cats: [], link: 'https://a.pl/', lead: '' }], { x: { id: 'x' } });
  assert.equal(k('NBP podniósł stopy procentowe z powodu inflacji'), 'gospodarka'); assert.equal(k('Legia wygrała mecz Ekstraklasy'), 'sport'); assert.equal(k('Rozejm w Ukrainie. Zełenski zabrał głos'), 'ukraina');
  assert.deepEqual([1, 2, 5, 12, 21, 22].map(x => plural(x, 'a', 'b', 'c', true)), ['a', 'b', 'c', 'c', 'c', 'b']);
});
test('Origin needs a reporting verb beside the name', () => {
  assert.equal(P.makeStory([it('a', 'Szarpanina przed sądem. Policja usunęła protestujących'), it('b', 'Protest przed sądem, policja na miejscu', 0, 'Minister zabrał głos i powiedział, że nie pozwoli na chaos w stolicy.')], SRC, {}).origin, null);
  assert.equal(P.makeStory([it('a', 'Pożar hali. Jak podaje PAP, nikt nie ucierpiał'), it('b', 'Pożar hali pod miastem', 0, 'Nikt nie ucierpiał, poinformowała PAP.')], SRC, {}).origin, 'PAP');
});
test('Abbreviations match in Cyrillic and with Polish letters', () => {
  assert.equal(classify([{ src: 'x', title: 'НБУ оновив правила для клієнтів', cats: [], link: 'https://a.ua/', lead: '' }], { x: { id: 'x' } }), 'ekonomika');
});
test('Declared ISO-8859-2 feeds keep their letters', () => assert.match(decodeXml(new Uint8Array([...Buffer.from('<?xml version="1.0" encoding="ISO-8859-2"?><t>'), 0xf3, 0xb3, 0xb1])), /<t>ółą$/));
test('Both editions define the same interface text', () => { assert.deepEqual(Object.keys(pl.t).sort(), Object.keys(uk.t).sort()); assert.deepEqual(Object.keys(pl.why).sort(), Object.keys(uk.why).sort()); assert.deepEqual(Object.keys(pl.url).sort(), Object.keys(uk.url).sort()); });
