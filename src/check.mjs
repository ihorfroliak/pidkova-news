// Checks the built site: internal links, ids, headings, unsafe markup, claims against data.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const dist = fileURLToPath(new URL('../dist/', import.meta.url)).replace(/[\\/]$/, ''), bad = [];
const files = (await readdir(dist, { recursive: true })).filter(f => f.endsWith('.html'));
const seen = new Map(), exists = async p => { if (!seen.has(p)) seen.set(p, await stat(p).then(s => s.isDirectory() ? stat(join(p, 'index.html')).then(() => true, () => false) : true, () => false)); return seen.get(p); };
let links = 0;
for (const f of files) {
  const h = await readFile(join(dist, f), 'utf8'), say = m => bad.push(`${f}: ${m}`);
  if (h.includes('http-equiv="refresh"')) continue;
  if ((h.match(/<h1[ >]/g) ?? []).length !== 1) say('має бути рівно один h1');
  if (!/<title>[^<]{10,}/.test(h)) say('немає title');
  // The Polish edition must not leak Ukrainian interface text; the switch link and the refused list are allowed.
  if (/^pl[\\/]/.test(f) && !f.includes('odrzucone') && /[а-яіїєґ]/iu.test(h.replace(/<a [^>]*hreflang="uk"[^>]*>/g, ''))) say('кирилиця в польському виданні');
  const ids = [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); if (new Set(ids).size !== ids.length) say('повторний id');
  if (/ on\w+="|javascript:/i.test(h)) say('небезпечна розмітка');
  if (/\$\{|undefined|\[object|NaN/.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) say('undefined/NaN у тексті');
  const root = f === '404.html' ? h.match(/href="([^"]*)assets\/icon\.svg"/)?.[1] ?? '' : '';
  if (f === '404.html' && !root.startsWith('/')) say('посилання мають починатися від кореня сайту');
  for (const m of h.matchAll(/ (?:href|src)="([^"]*)"/g)) {
    const u = root && m[1].startsWith(root) ? m[1].slice(root.length) || '.' : m[1]; if (/^https:|^http:/.test(u) || u.startsWith('#')) continue; links++;
    if (!await exists(resolve(dist, dirname(f), u.split(/[?#]/)[0] || '.'))) say('битий лінк ' + u);
  }
  if (/^(novyna|pl[\\/]wiadomosc)[\\/]/.test(f)) { const names = h.match(/(?:Редакції|Redakcje): ([^"]+)"/)?.[1].split(', ') ?? [], rows = (h.match(/<li><time/g) ?? []).length; if (names.length < 2) say('менше двох редакцій'); if (new Set(names).size !== names.length) say('редакція порахована двічі'); if (rows < names.length) say('редакцій більше, ніж повідомлень'); }
}
for (const e of ['', 'pl/']) if (!JSON.parse(await readFile(join(dist, e, 'search.json'), 'utf8')).length) bad.push(e + 'порожній пошук');
console.log(`Сторінок: ${files.length}, внутрішніх посилань: ${links}, помилок: ${bad.length}`);
if (bad.length) { console.error(bad.slice(0, 30).join('\n')); process.exitCode = 1; }
