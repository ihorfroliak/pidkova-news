import { mkdir, writeFile, copyFile, rename, rm, readdir, readFile } from 'node:fs/promises';
import { esc, hash } from './text.mjs';
import { shoe, sprite, mark } from './shoe.mjs';

const ROOT = new URL('../', import.meta.url);
// Browsers cache assets; a new version of a file gets a new address.
const V = Object.fromEntries(await Promise.all(['site.css', 'site.js'].map(async f => [f, `${f}?v=${hash(await readFile(new URL('static/' + f, ROOT), 'utf8'))}`])));
// Writes one language edition under its own folder and returns its public paths.
async function edition({ L, site, sources, srcById, stories, journal, health, now }, root, more) {
  const out = new URL(L.dir, root), { t, url } = L, SECTIONS = L.sections, NAME = Object.fromEntries(SECTIONS), { reds } = t;
  const f = o => new Intl.DateTimeFormat(L.locale, { timeZone: L.tz, ...o });
  const HM = f({ hour: '2-digit', minute: '2-digit' }), DM = f({ day: 'numeric', month: 'long' }), FULL = f({ weekday: 'long', day: 'numeric', month: 'long' }), KEY = f({ year: 'numeric', month: 'numeric', day: 'numeric' });
  // Keep one-letter prepositions with the next word.
  const T = s => esc(s).replace(L.nbsp, '$1\u00a0').replace(/ –/g, '\u00a0–');
  const write = async (p, s) => { const u = new URL(p, out); await mkdir(new URL('.', u), { recursive: true }); await writeFile(u, s); };
  // The same service page in the other language, relative to the site root.
  const OTHER = Object.fromEntries(Object.entries(more[0].url).map(([k, v]) => [k, `${more[0].dir}${v}/`]));
  const multi = s => s.groups.length > 1;
  const path = s => `${url.story}/${s.id}/`;
  const dayOf = d => KEY.format(d) === KEY.format(now) ? '' : KEY.format(d) === KEY.format(now - 864e5) ? t.yesterday + ', ' : DM.format(d) + ', ';
  const time = d => `<time datetime="${new Date(d).toISOString()}">${dayOf(d)}${HM.format(d)}</time>`;
  const nails = n => `<svg class="nails" aria-hidden="true"><use href="#n${Math.min(n, 7)}"/></svg>`;
  const link = (s, r) => multi(s)
    ? `<a href="${r}${path(s)}">${T(s.title)}</a>`
    : `<a href="${esc(s.items[0].link)}" rel="noopener external">${T(s.title)}</a>`;
  const meta = s => multi(s)
    ? `<p class="meta">${nails(s.groups.length)}<b>${reds(s.groups.length)}</b> ${time(s.last)}${s.conflicts.length ? `<span class="diff">${t.differ}</span>` : ''}</p>`
    : `<p class="meta">${nails(1)}${esc(srcById[s.items[0].src].name)}<span class="ext" aria-hidden="true">↗</span> ${time(s.last)}</p>`;
  const card = (s, r, { h = 'h3', cls = '', sum = false } = {}) =>
    `<article class="card ${cls}${multi(s) ? '' : ' solo'}"><${h}>${link(s, r)}</${h}>${sum && s.lead ? `<p class="sum">${T(s.lead)}</p>` : ''}${meta(s)}</article>`;

  // What each newsroom says now: its latest figure, equal figures together.
  const figures = c => {
    const last = new Map(c.values.map(v => [srcById[v.src].name, v.v])), by = new Map();
    for (const [name, v] of last) by.set(v, [...(by.get(v) ?? []), name]);
    return [...by].sort((a, b) => a[0] - b[0]);
  };

  const page = ({ path: p, title, desc = L.description, body, cur = '', ld = '', noindex = false, alt = null }) => {
    // The host serves 404.html at any depth, so its links start from the site root.
    const r = p === '404.html' ? (site.url ? new URL(site.url).pathname.replace(/\/?$/, '/') : '/') : '../'.repeat(p.split('/').length - 1);
    // Shared assets sit above the language folder.
    const g = p === '404.html' ? r : r + (L.dir ? '../' : ''), host = site.url ? site.url.replace(/\/$/, '') + '/' : '';
    const canon = host ? host + L.dir + p.replace(/index\.html$/, '') : '';
    return write(p, `<!doctype html>
<html lang="${L.code}" data-built="${now}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc.slice(0, 200))}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}${canon ? `<link rel="canonical" href="${esc(canon)}">\n${alt !== null ? `<link rel="alternate" hreflang="${L.code}" href="${esc(canon)}"><link rel="alternate" hreflang="${L.other.lang}" href="${esc(host + alt)}">\n` : ''}<meta property="og:url" content="${esc(canon)}">\n` : ''}<meta property="og:site_name" content="${esc(site.name)}"><meta property="og:locale" content="${L.locale.replace('-', '_')}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc.slice(0, 200))}">${host ? `<meta property="og:image" content="${esc(host)}assets/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}
<meta name="theme-color" content="#1b2a78">
<link rel="icon" href="${g}assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${g}assets/icon-180.png"><link rel="manifest" href="${r}manifest.webmanifest">
<link rel="alternate" type="application/rss+xml" title="${esc(site.name)}" href="${r}rss.xml">
<link rel="preload" href="${g}assets/${L.font}" as="font" type="font/woff2" crossorigin>
<script src="${g}assets/theme.js"></script>
<link rel="stylesheet" href="${g}assets/${V['site.css']}"><script src="${g}assets/${V['site.js']}" defer></script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
${sprite()}
<header class="top">
<div class="wrap bar"><a class="brand" href="${r || './'}" aria-label="${esc(site.name)}, ${t.home}">${mark()}<span>Pidkova<i> News</i></span></a>
<p class="day">${FULL.format(now)}<span> · ${t.updated(HM.format(now))}</span></p>
<div class="tools"><a href="${alt !== null ? g + alt : r + L.other.href}" lang="${L.other.lang}" hreflang="${L.other.lang}" aria-label="${L.other.label}">${L.other.short}</a><a href="${r}${url.search}/">${t.search}</a><button type="button" id="theme" aria-label="${t.theme}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2a8 8 0 1 0 0 16z" fill="currentColor"/><circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button></div></div>
<nav class="wrap nav" aria-label="${t.sections}"><a href="${r}${url.line}/"${cur === url.line ? ' aria-current="page"' : ''}>${t.line}</a>${SECTIONS.map(([k, n]) => `<a href="${r}${k}/"${cur === k ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
</header>
<p class="stale" id="stale" role="status" hidden></p>
<main id="main">${body(r)}</main>
<footer class="foot"><div class="wrap"><div><a class="brand" href="${r || './'}">${mark()}<span>Pidkova<i> News</i></span></a><p>${t.foot}</p></div>
<nav aria-label="${t.about}"><a href="${r}${url.how}/">${t.how}</a><a href="${r}${url.sources}/">${t.sources}</a><a href="${r}${url.refused}/">${t.refused}</a><a href="${r}rss.xml">RSS</a></nav></div></footer>
</body></html>`);
  };

  // Home
  const by = Object.fromEntries(SECTIONS.map(([k]) => [k, stories.filter(s => s.section === k)]));
  const hero = stories[0], used = new Set([hero.id]);
  const take = (list, n) => { const a = []; for (const s of list) if (a.length < n && !used.has(s.id)) { a.push(s); used.add(s.id); } return a; };
  const next = take(stories.filter(multi), 3), top = take(stories.filter(multi), 6);
  const split = stories.flatMap(s => s.conflicts.map(c => ({ s, unit: c.unit, f: figures(c) })).filter(x => x.f.length > 1 && x.f.length < 5).slice(0, 1)).slice(0, 3);
  const fresh = [...stories].sort((a, b) => b.last - a.last).filter(s => !used.has(s.id)).slice(0, 7);
  const wide = L.wide, heroShoe = shoe(hero.groups, L);
  await page({
    path: 'index.html', title: t.title, alt: more[0].dir,
    ld: { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, inLanguage: L.code, description: L.description, ...(site.url && { url: site.url.replace(/\/$/, '') + '/' + L.dir }) },
    body: r => `<h1 class="vh">${t.h1}</h1>
<section class="hero"><div class="wrap"><div class="hero-t"><p class="kick"><a href="${r}${hero.section}/">${NAME[hero.section]}</a></p><h2>${link(hero, r)}</h2>${hero.lead ? `<p class="sum">${T(hero.lead)}</p>` : ''}<p class="meta">${time(hero.last)}${hero.origin ? ` · ${t.origin}: ${esc(hero.origin)}` : ''}${hero.conflicts.length ? ' · ' + t.heroDiffer : ''}</p></div>
<figure class="hero-s">${heroShoe}<figcaption>${t.heroCap(hero.groups.length)} <a href="${r}${url.how}/">${t.howCount}</a></figcaption></figure></div>
<div class="wrap next">${next.map(s => card(s, r)).join('')}</div></section>
<div class="wrap split"><section aria-labelledby="t1"><h2 class="sec" id="t1">${t.top}</h2><div class="tops">${top.map((s, i) => card(s, r, { sum: i < 2, cls: i < 2 ? 'big' : '' })).join('')}</div></section>
<aside aria-labelledby="t2"><h2 class="sec" id="t2"><a href="${r}${url.line}/">${t.fresh}</a></h2><ol class="line">${fresh.map(s => `<li>${time(s.last)}<div>${link(s, r)}<span>${multi(s) ? reds(s.groups.length) : esc(srcById[s.items[0].src].name) + ' ↗'}</span></div></li>`).join('')}</ol></aside></div>
${split.length ? `<section class="figs" aria-labelledby="t3"><div class="wrap"><div class="grid"><div class="figs-h"><h2 class="sec" id="t3">${t.figures}</h2><p class="figs-n">${t.numsNote}</p></div>${split.map(({ s, unit, f }) => `<article><p class="unit">${esc(unit)}</p><ul>${f.map(([v, names]) => `<li><b>${v}</b><span>${names.slice(0, 2).map(esc).join(', ')}${names.length > 2 ? ` +${names.length - 2}` : ''}</span></li>`).join('')}</ul><h3>${link(s, r)}</h3></article>`).join('')}</div></div></section>` : ''}
<div class="wrap secs">${SECTIONS.map(([k, n]) => { const w = wide.includes(k), a = take(by[k], w ? 7 : 5); return a.length < 3 ? '' : `<section class="${w ? 'wide' : ''}" aria-labelledby="s-${k}"><h2 class="sec" id="s-${k}"><a href="${r}${k}/">${n}</a></h2><div class="grid">${card(a[0], r, { sum: true, cls: 'big' })}<div class="list">${a.slice(1).map(s => card(s, r)).join('')}</div></div></section>`; }).join('')}</div>`,
  });

  const filter = `<label class="filter"><input type="checkbox" id="only2"> ${t.filter}</label><p class="none" hidden>${t.none}</p>`;
  for (const [k, n] of SECTIONS) {
    const list = by[k].slice(0, 90);
    await page({ path: `${k}/index.html`, title: `${n} – ${site.name}`, desc: t.secDesc(n), cur: k,
      body: r => `<div class="wrap"><div class="ph"><h1>${n}</h1>${filter}</div><div class="feed">${list.map((s, i) => card(s, r, { h: 'h2', sum: true, cls: i < 2 ? 'big' : '' })).join('') || `<p>${t.secEmpty}</p>`}</div></div>` });
  }
  const chrono = [...stories].sort((a, b) => b.last - a.last).slice(0, 200); let day = '';
  await page({ path: url.line + '/index.html', title: `${t.lineTitle} – ${site.name}`, cur: url.line,
    body: r => `<div class="wrap narrow"><div class="ph"><h1>${t.line}</h1>${filter}</div><ol class="line long">${chrono.map(s => { const d = DM.format(s.last), h = d !== day ? `<li class="dayh"><h2>${d}</h2></li>` : ''; day = d; return `${h}<li class="${multi(s) ? '' : 'solo'}"><time datetime="${new Date(s.last).toISOString()}">${HM.format(s.last)}</time><div>${link(s, r)}<span>${NAME[s.section]} · ${multi(s) ? reds(s.groups.length) : esc(srcById[s.items[0].src].name) + ' ↗'}</span></div></li>`; }).join('')}</ol></div>` });

  // Stories reported by two or more newsrooms
  const live = stories.filter(multi);
  for (const s of live) {
    const rel = by[s.section].filter(x => x.id !== s.id).slice(0, 4), n = s.groups.length;
    const status = t.status(n);
    await page({ path: path(s) + 'index.html', title: `${s.title} – ${site.name}`, desc: s.lead || s.title, cur: s.section,
      ld: { '@context': 'https://schema.org', '@type': 'ItemList', name: s.title, itemListElement: s.items.map((i, x) => ({ '@type': 'ListItem', position: x + 1, name: i.title, url: i.link })) },
      body: r => `<article class="story"><header class="hero"><div class="wrap"><div class="hero-t"><p class="kick"><a href="${r}${s.section}/">${NAME[s.section]}</a></p><h1>${T(s.title)}</h1>${s.lead ? `<p class="sum">${T(s.lead)}</p>` : ''}<p class="meta">${s.ai ? t.byAi : `${t.byTitle}: ${esc(srcById[s.titleSrc].name)}${s.leadSrc && s.leadSrc !== s.titleSrc ? `, ${t.byLead}: ${esc(srcById[s.leadSrc].name)}` : ''}`} · ${time(s.last)}</p></div><figure class="hero-s">${shoe(s.groups, L)}</figure></div></header>
<div class="wrap split"><section aria-labelledby="who"><h2 class="sec" id="who">${t.who}</h2><ol class="who">${s.items.map((i, x) => `<li>${time(i.date)}<div><b>${esc(srcById[i.src].name)}</b>${x === 0 ? `<em>${t.first}</em>` : ''}<a href="${esc(i.link)}" rel="noopener external">${T(i.title)}</a>${i.edits?.length ? `<p class="was">${t.was} ${T(i.edits.at(-1).from)}</p>` : ''}</div></li>`).join('')}</ol></section>
<aside aria-labelledby="chk"><h2 class="sec" id="chk">${t.check}</h2><p>${status}</p>${s.origin ? `<p class="note"><b>${t.common}: ${esc(s.origin)}.</b> ${t.commonNote}</p>` : ''}${s.conflicts.map(c => `<div class="note"><b>${t.nums(c.unit)}</b><ul>${c.values.map(v => `<li>${time(v.date)} ${esc(srcById[v.src].name)}: ${v.v}</li>`).join('')}</ul>${t.numsNote}</div>`).join('')}<p>${t.noProof} <a href="${r}${url.how}/">${t.how}</a></p></aside></div>
${rel.length ? `<section class="wrap rel" aria-labelledby="rel"><h2 class="sec" id="rel"><a href="${r}${s.section}/">${t.more(NAME[s.section])}</a></h2><div class="grid">${rel.map(x => card(x, r)).join('')}</div></section>` : ''}</article>` });
    const ids = new Set(stories.map(x => x.id));
    for (const a of s.aliases) if (!ids.has(a)) await write(`${url.story}/${a}/index.html`, `<!doctype html><html lang="${L.code}"><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=../${s.id}/"><title>${t.merged}</title><p><a href="../${s.id}/">${t.mergedGo}</a></p></html>`);
  }

  await page({ path: url.search + '/index.html', alt: OTHER.search, title: `${t.search} – ${site.name}`, noindex: true, body: r => `<div class="wrap narrow"><div class="ph"><h1>${t.search}</h1></div><form class="search" role="search" action="./"><label for="q">${t.q}</label><input id="q" name="q" type="search" autocomplete="off" data-root="${r}"></form><p id="found" role="status">${t.qHint}</p><ol class="line long" id="results"></ol><noscript><p>${t.noJs(`${r}${url.line}/`)}</p></noscript></div>` });

  const why = {}; for (const j of journal) (why[j.why] ??= []).push(j);
  await page({ path: url.refused + '/index.html', alt: OTHER.refused, title: `${t.refused} – ${site.name}`, noindex: true, body: r => `<div class="wrap narrow prose"><div class="ph"><h1>${t.refused}</h1></div><p>${t.refusedIntro}</p>${Object.entries(why).sort((a, b) => b[1].length - a[1].length).map(([w, a]) => `<details><summary>${esc(w)} <span>${a.length}</span></summary><ul>${a.slice(-60).reverse().map(j => `<li><b>${esc(srcById[j.src]?.name ?? j.src)}</b> ${T(j.title || t.noTitle)}</li>`).join('')}</ul></details>`).join('')}</div>` });

  const groups = [...new Set(sources.map(s => s.group))];
  await page({ path: url.sources + '/index.html', alt: OTHER.sources, title: `${t.sources} – ${site.name}`, body: r => `<div class="wrap prose"><div class="ph"><h1>${t.sources}</h1></div><p>${t.srcIntro(sources.length, groups.length)}</p><div class="tbl" tabindex="0" role="region" aria-label="${t.srcTable}"><table><thead><tr>${t.srcCols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${sources.map(s => { const h = health[s.id] ?? {}; return `<tr><th scope="row"><a href="${esc(s.home)}" rel="noopener external">${esc(s.name)}</a>${s.state ? ` <small>${t.state}</small>` : ''}</th><td>${esc(s.group)}</td><td>${h.error ? `<span class="bad">${t.down}: ${esc(h.error)}</span>` : `${t.works}, ${h.ok ? HM.format(h.ok) : '–'}`}</td><td class="num">${stories.reduce((n, x) => n + x.items.filter(i => i.src === s.id).length, 0)}</td></tr>`; }).join('')}</tbody></table></div></div>` });

  await page({ path: url.how + '/index.html', alt: OTHER.how, title: `${t.how} – ${site.name}`, body: r => `<div class="wrap prose"><div class="ph"><h1>${t.how}</h1></div><div class="how"><div>
${t.howBody(`${r}${url.refused}/`)}</div><figure>${shoe(['', '', ''], L)}<figcaption>${t.howCap}</figcaption></figure></div></div>` });

  // The host serves one 404 page for both editions.
  if (!L.dir) await page({ path: '404.html', title: `${t.lost} – ${site.name}`, noindex: true, body: r => `<div class="wrap narrow prose"><div class="ph"><h1>${t.lostH}</h1></div><p>${t.lostP(`${r}${url.search}/`, `${r}${url.line}/`)}</p>${more.map(o => `<div lang="${o.code}"><h2>${o.t.lostH}</h2><p>${o.t.lostP(`${r}${o.dir}${o.url.search}/`, `${r}${o.dir}${o.url.line}/`)}</p></div>`).join('')}</div>` });

  await write('search.json', JSON.stringify(stories.map(s => [s.title, multi(s) ? path(s) : s.items[0].link, s.groups.length, s.last, multi(s) ? '' : srcById[s.items[0].src].name, multi(s) ? s.items.map(i => i.title).join(' ').slice(0, 500) : s.lead.slice(0, 160)])));
  await write('manifest.webmanifest', JSON.stringify({ name: site.name, short_name: 'Pidkova', lang: L.code, start_url: './', display: 'standalone', background_color: '#f4f6fa', theme_color: '#1b2a78', icons: [{ src: (L.dir ? '../' : '') + 'assets/icon.svg', sizes: 'any', type: 'image/svg+xml' }, ...[192, 512].map(n => ({ src: (L.dir ? '../' : '') + `assets/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' }))] }));
  const base = site.url ? site.url.replace(/\/$/, '') + '/' + L.dir : '';
  await write('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(site.name)}</title><link>${esc(base || 'https://example.invalid/')}</link><description>${esc(L.description)}</description><language>${L.code}</language><lastBuildDate>${new Date(now).toUTCString()}</lastBuildDate>${stories.slice(0, 50).map(s => `<item><title>${esc(s.title)}</title><link>${esc(multi(s) && base ? base + path(s) : s.items[0].link)}</link><guid isPermaLink="false">pidkova-${s.id}</guid><pubDate>${new Date(s.last).toUTCString()}</pubDate><category>${esc(NAME[s.section])}</category><description>${esc(s.lead + ' ' + (multi(s) ? t.rssBy(s.groups.length) : t.rssFrom(srcById[s.items[0].src].name)))}</description></item>`).join('')}</channel></rss>`);
  return ['', url.line + '/', ...SECTIONS.map(x => x[0] + '/'), url.sources + '/', url.how + '/', ...live.map(path)].map(p => L.dir + p);
}

export async function build(site, editions) {
  const out = new URL('dist.tmp/', ROOT), base = site.url ? site.url.replace(/\/$/, '') + '/' : '';
  await rm(out, { recursive: true, force: true });
  await mkdir(new URL('assets/', out), { recursive: true });
  const paths = (await Promise.all(editions.map(e => edition({ ...e, site }, out, editions.map(x => x.L).filter(x => x !== e.L))))).flat();
  await writeFile(new URL('robots.txt', out), `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}sitemap.xml\n` : ''}`);
  if (base) await writeFile(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(p => `<url><loc>${esc(base + p)}</loc></url>`).join('')}</urlset>`);
  await writeFile(new URL('.nojekyll', out), '');

  for (const n of await readdir(new URL('static/', ROOT))) await copyFile(new URL('static/' + n, ROOT), new URL('assets/' + n, out));
  const copy = (from, to) => copyFile(new URL('node_modules/' + from, ROOT), new URL('assets/' + to, out));
  for (const set of ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext']) await copy(`@fontsource-variable/golos-text/files/golos-text-${set}-wght-normal.woff2`, `golos-${set}.woff2`);
  for (const set of ['cyrillic', 'latin', 'latin-ext']) for (const w of [400, 600, 700]) await copy(`@fontsource/fira-sans-condensed/files/fira-sans-condensed-${set}-${w}-normal.woff2`, `fira-${set}-${w}.woff2`);

  // Swap whole directories so a failed build never leaves a half-written site.
  const dist = new URL('dist/', ROOT), old = new URL('dist.old/', ROOT);
  await rm(old, { recursive: true, force: true });
  try { await rename(dist, old); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  await rename(out, dist);
  await rm(old, { recursive: true, force: true });
}
