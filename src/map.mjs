// Land outlines only (Natural Earth, public domain): the site draws no state borders.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { geoNaturalEarth1, geoOrthographic, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import { esc } from './text.mjs';
const topo = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('world-atlas/land-110m.json'), 'utf8'));
const land = feature(topo, topo.objects.land); land.features = (land.features ?? [land]);
const r1 = n => Math.round(n * 10) / 10, round = d => d.replace(/\d+\.\d+/g, x => r1(+x));
const W = 1000, H = 470, flat = geoNaturalEarth1().rotate([-11, 0]).scale(193).translate([W / 2, 272]), flatLand = round(geoPath(flat)(land));
const nail = 'M-7 -5h14l-2.5 5h-9z M-3 0h6l-3 15z';

// Each story is a nail driven into the map. The same links are listed as text next to it.
export function world(stories, L, href) {
  const pts = stories.filter(s => s.place).map(s => ({ s, p: flat([s.place.lon, s.place.lat]) })).sort((a, b) => a.p[1] - b.p[1]);
  return `<svg class="world" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${flatLand}" class="land"/>${pts.map(({ s, p }, i) => `<a href="${esc(href(s))}" tabindex="-1" class="pin d${i % 7}${s === stories[0] ? ' first' : ''}" data-id="${s.id}"><title>${esc(s.place[L.code])}: ${esc(s[L.code].title)}</title><g transform="translate(${r1(p[0])} ${r1(p[1] - 15)})"><circle r="17" cy="5" class="hit"/><path d="${nail}"/></g></a>`).join('')}</svg>`;
}
export function globe(place, label) {
  const g = geoOrthographic().rotate([-place.lon, -Math.max(-60, Math.min(60, place.lat)) * .85]).scale(148).translate([150, 150]).clipAngle(90), path = geoPath(g), [x, y] = g([place.lon, place.lat]);
  return `<svg class="globe" viewBox="0 0 300 300" role="img" aria-label="${esc(label)}"><circle cx="150" cy="150" r="148" class="sea"/><path d="${round(path(geoGraticule10()))}" class="grat"/><path d="${round(path(land))}" class="land"/><g class="pin first" transform="translate(${r1(x)} ${r1(y - 24)}) scale(1.6)"><path d="${nail}"/></g></svg>`;
}
