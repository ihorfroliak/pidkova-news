import { mkdir, writeFile, copyFile, rename, rm, readdir, readFile } from 'node:fs/promises';
import { esc, hash } from './text.mjs';
import { mark } from './shoe.mjs';
import { world, globe } from './map.mjs';

const ROOT = new URL('../', import.meta.url), BYSA = 'https://creativecommons.org/licenses/by-sa/4.0/';
const V = Object.fromEntries(await Promise.all(['site.css', 'site.js'].map(async f => [f, `${f}?v=${hash(await readFile(new URL('static/' + f, ROOT), 'utf8'))}`])));

async function edition({ L, O, site, sources, stories }, root) {
  const { t, url } = L, out = new URL(L.dir, root), base = site.url ? site.url.replace(/\/?$/, '/') : '';
  const f = o => new Intl.DateTimeFormat(L.locale, { timeZone: L.tz, ...o });
  const DM = f({ day: 'numeric', month: 'long' }), DMY = f({ day: 'numeric', month: 'long', year: 'numeric' }), HM = f({ hour: '2-digit', minute: '2-digit' }), FULL = f({ weekday: 'long', day: 'numeric', month: 'long' });
  const T = s => esc(s).replace(L.nbsp, '$1\u00a0').replace(/ –/g, '\u00a0–').replace(/(\d) (?=\d{3}|млн|млрд|mln|mld|%)/g, '$1\u00a0');
  const newest = stories[0].at, day = s => Date.parse(s.day + 'T12:00Z');
  const path = (s, l = L) => `${l.url.story}/${s.id}/`, x = s => s[L.code];
  const write = async (p, s) => { const u = new URL(p, out); await mkdir(new URL('.', u), { recursive: true }); await writeFile(u, s); };
  const live = Object.keys(L.sections).filter(k => stories.some(s => s.section === k));
  const names = s => s.sources.length ? s.sources.map(o => o.name) : s.basis.map(b => sources[b.key].name);
  const meta = s => `<p class="meta">${s.place ? `<b>${esc(s.place[L.code])}</b>` : ''}<time datetime="${s.day}">${DM.format(day(s))}</time><span>${names(s).length > 1 ? t.srcs : t.src}: ${names(s).slice(0, 2).map(esc).join(', ')}${names(s).length > 2 ? '…' : ''}</span></p>`;
  const card = (s, r, h = 'h3', lead = true, cls = '') => `<article class="card s-${s.section} ${cls}" data-id="${s.id}"><${h}><a href="${r}${path(s)}">${T(x(s).title)}</a></${h}>${lead ? `<p class="sum">${T(x(s).lead)}</p>` : ''}${meta(s)}</article>`;

  // alt: the same page in the other language, from the site root.
  const page = ({ path: p, alt, title, desc = L.description, body, cur = '', ld, noindex = false, article }) => {
    const is404 = p === '404.html', r = is404 ? (base ? new URL(base).pathname : '/') : '../'.repeat(p.split('/').length - 1), g = is404 ? r : r + (L.dir ? '../' : '');
    const canon = base + L.dir + p.replace(/index\.html$/, '');
    return write(p, `<!doctype html>
<html lang="${L.code}" data-newest="${newest}" data-stale="${site.staleHours}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}${base && !is404 ? `<link rel="canonical" href="${esc(canon)}"><link rel="alternate" hreflang="${L.code}" href="${esc(canon)}"><link rel="alternate" hreflang="${O.code}" href="${esc(base + alt)}"><meta property="og:url" content="${esc(canon)}">\n` : ''}<meta property="og:site_name" content="${esc(site.name)}"><meta property="og:locale" content="${L.locale.replace('-', '_')}"><meta property="og:type" content="${article ? 'article' : 'website'}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">${base ? `<meta property="og:image" content="${esc(base)}assets/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}
<meta name="theme-color" content="#1b2a78">
<link rel="icon" href="${g}assets/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${g}assets/icon-180.png"><link rel="manifest" href="${r}manifest.webmanifest"><link rel="license" href="${BYSA}">
<link rel="alternate" type="application/rss+xml" title="${esc(site.name)}" href="${r}rss.xml">
<link rel="preload" href="${g}assets/${L.font}" as="font" type="font/woff2" crossorigin>
<script src="${g}assets/theme.js"></script>
<link rel="stylesheet" href="${g}assets/${V['site.css']}"><script src="${g}assets/${V['site.js']}" defer></script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
<a class="skip" href="#main">${t.skip}</a>
<header class="top"><div class="wrap bar"><a class="brand" href="${r || './'}" aria-label="${esc(site.name)}, ${t.home}">${mark()}<span>Pidkova<i> News</i></span></a>
<nav class="nav" aria-label="${t.nav}">${live.map(k => `<a href="${r}${L.slug(k)}/"${cur === k ? ' aria-current="page"' : ''}>${L.sections[k]}</a>`).join('')}</nav>
<div class="tools"><a href="${r}${url.search}/">${t.search}</a><a href="${is404 ? g + O.dir : g + alt}" lang="${O.code}" hreflang="${O.code}" aria-label="${L.other.label}">${L.other.short}</a><button type="button" id="theme" aria-label="${t.theme}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2a8 8 0 1 0 0 16z" fill="currentColor"/><circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button></div></div></header>
<p class="stale" id="stale" role="status" hidden></p>
<main id="main">${body(r)}</main>
<footer class="foot"><div class="wrap"><div><a class="brand" href="${r || './'}">${mark()}<span>Pidkova<i> News</i></span></a><p>${t.foot}</p></div>
<nav aria-label="${t.about}">${['all', 'sources', 'rules', 'legal', 'privacy'].map(k => `<a href="${r}${url[k]}/">${t[k]}</a>`).join('')}<a href="${site.repo}/issues/new" rel="noopener external">${t.contact}</a><a href="${r}rss.xml">RSS</a></nav></div></footer>
</body></html>`);
  };
  const service = (k, body, o = {}) => page({ path: `${url[k]}/index.html`, alt: `${O.dir}${O.url[k]}/`, title: `${t[k]} – ${site.name}`, body: r => `<div class="wrap prose"><h1>${t[k]}</h1>${body(r)}</div>`, ...o });

  // A story loses one point of weight every twelve hours.
  const score = s => s.weight + s.at / 432e5;
  // Home: the heaviest recent stories lead, everything else follows by section.
  const recent = stories.filter(s => newest - s.at < site.homeDays * 864e5).sort((a, b) => score(b) - score(a));
  const hero = recent[0], next = recent.slice(1, 5), rest = recent.slice(5, 45);
  await page({ path: 'index.html', alt: O.dir, title: t.title,
    ld: { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, inLanguage: L.code, description: L.description, ...(base && { url: base + L.dir }) },
    body: r => `<h1 class="vh">${t.h1}</h1>
<section class="hero"><div class="map">${world(recent.slice(0, 40), L, s => r + path(s))}</div><div class="wrap"><article data-id="${hero.id}"><p class="kick"><a href="${r}${L.slug(hero.section)}/">${L.sections[hero.section]}</a></p><h2><a href="${r}${path(hero)}">${T(x(hero).title)}</a></h2><p class="sum">${T(x(hero).lead)}</p>${meta(hero)}</article></div><p class="wrap hint">${FULL.format(newest)} · ${t.mapNote}</p></section>
<section class="wrap lead4" aria-labelledby="m"><h2 class="vh" id="m">${t.main}</h2>${next.map(s => card(s, r)).join('')}</section>
<div class="wrap secs">${live.map(k => { const a = rest.filter(s => s.section === k).slice(0, 5); return a.length ? `<section aria-labelledby="s-${k}"><h2 class="sec s-${k}" id="s-${k}"><a href="${r}${L.slug(k)}/">${L.sections[k]}</a></h2><div class="n${Math.min(a.length, 3)}">${a.map(s => card(s, r)).join('')}</div></section>` : ''; }).join('')}</div>` });

  for (const k of live) { const list = stories.filter(s => s.section === k).slice(0, 60), n = L.sections[k];
    await page({ path: `${L.slug(k)}/index.html`, alt: `${O.dir}${O.slug(k)}/`, title: `${n} – ${site.name}`, desc: t.secDesc(n), cur: k, body: r => `<div class="wrap"><h1 class="ph s-${k}">${n}</h1><div class="feed">${list.map(s => card(s, r, 'h2')).join('')}</div></div>` }); }
  let d0 = '';
  await page({ path: url.all + '/index.html', alt: `${O.dir}${O.url.all}/`, title: `${t.all} – ${site.name}`, body: r => `<div class="wrap narrow"><h1 class="ph">${t.all}</h1><ol class="line">${stories.slice(0, 400).map(s => { const d = DMY.format(s.at), h = d === d0 ? '' : `<li class="dayh"><h2>${d}</h2></li>`; d0 = d; return `${h}<li><time datetime="${new Date(s.at).toISOString()}">${HM.format(s.at)}</time><div><a href="${r}${path(s)}">${T(x(s).title)}</a><span>${L.sections[s.section]} · ${names(s).slice(0, 2).map(esc).join(', ')}</span></div></li>`; }).join('')}</ol></div>` });

  for (const s of stories) {
    const same = stories.filter(o => o.id !== s.id), rel = [...same.filter(o => o.section === s.section), ...same.filter(o => o.section !== s.section)].slice(0, 3), place = s.place?.[L.code];
    await page({ path: path(s) + 'index.html', alt: O.dir + path(s, O), title: `${x(s).title} – ${site.name}`, desc: x(s).lead, cur: s.section, article: true,
      ld: { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: x(s).title, description: x(s).lead, inLanguage: L.code, datePublished: new Date(s.at).toISOString(), dateModified: new Date(s.edited ?? s.at).toISOString(), license: BYSA, isAccessibleForFree: true, author: { '@type': 'Organization', name: site.name }, publisher: { '@type': 'Organization', name: site.name }, ...(base && { mainEntityOfPage: base + L.dir + path(s), image: base + 'assets/og.png' }), isBasedOn: s.basis.map(b => b.url), citation: s.sources.map(o => o.url) },
      body: r => `<article class="story s-${s.section}"><header class="hero"><div class="wrap${place ? '' : ' solo'}"><div><p class="kick"><a href="${r}${L.slug(s.section)}/">${L.sections[s.section]}</a></p><h1>${T(x(s).title)}</h1><p class="sum">${T(x(s).lead)}</p><p class="meta">${place ? `<b>${esc(place)}</b>` : ''}<span>${t.published} <time datetime="${new Date(s.at).toISOString()}">${DM.format(s.at)}, ${HM.format(s.at)}</time></span></p></div>${place ? globe(s.place, t.pin(place)) : ''}</div></header>
<div class="wrap body"><div class="text">${x(s).body.map(p => `<p>${T(p)}</p>`).join('')}</div>
<aside><section aria-labelledby="src"><h2 id="src">${names(s).length > 1 ? t.srcs : t.src}</h2><ul class="src">${(s.sources.length ? s.sources : s.basis.map(b => ({ name: sources[b.key].name, url: b.url }))).map(o => `<li><a href="${esc(o.url)}" rel="noopener external">${esc(o.name)}</a></li>`).join('')}</ul></section>
<section aria-labelledby="made"><h2 id="made">${t.madeH}</h2><p>${t.made(`${r}${url.rules}/`)}</p><p>${t.basis}: ${s.basis.map(b => `<a href="${esc(b.url)}" rel="noopener external">${esc(sources[b.key].name)}</a> (<a href="${esc(sources[b.key].licenceUrl)}" rel="noopener external">${sources[b.key].licence}</a>)`).join(', ')}.</p><p>${t.licence} <a href="${BYSA}" rel="noopener external">CC BY-SA 4.0</a>.</p><p><a href="${site.repo}/issues/new?title=${encodeURIComponent(s.id)}" rel="noopener external">${t.report}</a></p></section></aside></div>
${rel.length ? `<section class="wrap rel" aria-labelledby="rel"><h2 class="sec" id="rel">${t.latest}</h2><div class="n3">${rel.map(o => card(o, r, 'h3', false)).join('')}</div></section>` : ''}</article>` });
  }

  const press = [...new Set(stories.flatMap(s => s.sources.flatMap(o => o.name.split(' / '))))].sort((a, b) => a.localeCompare(b));
  await service('sources', () => `${t.sourcesBody}<div class="tbl" tabindex="0" role="region" aria-label="${t.sources}"><table><thead><tr>${t.cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${Object.entries(sources).map(([k, s]) => `<tr><th scope="row"><a href="${esc(s.home)}" rel="noopener external">${esc(s.name)}</a></th><td><a href="${esc(s.licenceUrl)}" rel="noopener external">${s.licence}</a></td><td>${stories.filter(o => o.basis.some(b => b.key === k)).length}</td></tr>`).join('')}</tbody></table></div>${t.sourcesAfter(press.map(esc).join(', '))}`);
  await service('rules', () => t.rulesBody(site.repo));
  const pub = [site.publisher.name, site.publisher.address, site.publisher.email].filter(Boolean).map(esc).join(', ');
  await service('legal', r => t.legalBody({ repo: site.repo, publisher: pub && pub + '.', sources: `${r}${url.sources}/` }));
  await service('privacy', () => t.privacyBody);
  await service('search', r => `<form class="search" role="search" action="./"><label for="q">${t.q}</label><input id="q" name="q" type="search" autocomplete="off" data-root="${r}"></form><p id="found" role="status">${t.qHint}</p><ol class="line" id="results"></ol><noscript><p>${t.noJs(`${r}${url.all}/`)}</p></noscript>`, { noindex: true });
  if (!L.dir) await page({ path: '404.html', title: `${t.lost} – ${site.name}`, noindex: true, body: r => `<div class="wrap prose"><h1>${t.lostH}</h1><p>${t.lostP(`${r}${url.search}/`, `${r}${url.all}/`)}</p><div lang="${O.code}"><h2>${O.t.lostH}</h2><p>${O.t.lostP(`${r}${O.dir}${O.url.search}/`, `${r}${O.dir}${O.url.all}/`)}</p></div></div>` });

  await write('search.json', JSON.stringify(stories.map(s => [x(s).title, path(s), s.at, names(s).join(', '), [x(s).lead, ...x(s).body, s.place?.[L.code] ?? ''].join(' ')])));
  const up = L.dir ? '../' : '';
  await write('manifest.webmanifest', JSON.stringify({ name: site.name, short_name: 'Pidkova', lang: L.code, start_url: './', display: 'standalone', background_color: '#ffffff', theme_color: '#1b2a78', icons: [{ src: up + 'assets/icon.svg', sizes: 'any', type: 'image/svg+xml' }, ...[192, 512].map(n => ({ src: `${up}assets/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' }))] }));
  await write('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(site.name)}</title><link>${esc(base ? base + L.dir : 'https://example.invalid/')}</link><description>${esc(L.description)}</description><language>${L.code}</language><copyright>CC BY-SA 4.0</copyright><lastBuildDate>${new Date(newest).toUTCString()}</lastBuildDate>${stories.slice(0, 50).map(s => `<item><title>${esc(x(s).title)}</title>${base ? `<link>${esc(base + L.dir + path(s))}</link>` : ''}<guid isPermaLink="false">pidkova-${s.id}</guid><pubDate>${new Date(s.at).toUTCString()}</pubDate><category>${esc(L.sections[s.section])}</category><description>${esc(`${x(s).lead} ${t.src}: ${names(s).join(', ')}.`)}</description></item>`).join('')}</channel></rss>`);
  return ['', ...live.map(k => L.slug(k) + '/'), ...['all', 'sources', 'rules', 'legal', 'privacy'].map(k => url[k] + '/'), ...stories.map(s => path(s))].map(p => L.dir + p);
}

export async function build(site, sources, stories, langs) {
  const out = new URL('dist.tmp/', ROOT), base = site.url ? site.url.replace(/\/?$/, '/') : '';
  await rm(out, { recursive: true, force: true });
  await mkdir(new URL('assets/', out), { recursive: true });
  const paths = (await Promise.all(langs.map((L, i) => edition({ L, O: langs[1 - i], site, sources, stories }, out)))).flat();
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
