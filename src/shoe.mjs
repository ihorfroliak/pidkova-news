import { esc } from './text.mjs';
// Horseshoe with the open end up, two mirrored cubic curves per side. Seven nail holes, as on a real shoe.
const SEG = [[[112, 40], [58, 110], [42, 190], [78, 262]], [[78, 262], [104, 314], [150, 340], [200, 340]]];
const flip = p => [400 - p[0], p[1]];
const R = [SEG[1].map(flip).reverse(), SEG[0].map(flip).reverse()];
const D = `M${SEG[0][0]}C${SEG[0].slice(1).join(' ')}C${SEG[1].slice(1).join(' ')}C${R[0].slice(1).join(' ')}C${R[1].slice(1).join(' ')}`;
const bez = ([a, b, c, d], t) => { const u = 1 - t, q = i => u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i], g = i => 3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]); return { x: q(0), y: q(1), a: Math.atan2(g(1), g(0)) * 180 / Math.PI }; };
const L = [bez(SEG[0], .28), bez(SEG[0], .72), bez(SEG[1], .3)];
const HOLES = [...L, { x: 200, y: 340, a: 0 }, ...[...L].reverse().map(h => ({ x: 400 - h.x, y: h.y, a: -h.a }))];
// Fill order alternates sides, the way a farrier nails a shoe.
const ORDER = [3, 2, 4, 1, 5, 0, 6];
const r1 = n => Math.round(n * 10) / 10;

export function shoe(names, L) {
  const n = Math.min(names.length, 7), lit = new Map(ORDER.slice(0, n).map((h, i) => [h, names[i]])), extra = names.length - 7;
  const label = L.t.shoe(n, names.filter(Boolean));
  return `<svg class="shoe" viewBox="-150 0 700 430" role="img" aria-label="${esc(label)}"><defs><linearGradient id="temper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3c04b"/><stop offset=".3" stop-color="#c9713c"/><stop offset=".56" stop-color="#84439b"/><stop offset=".8" stop-color="#4a66d8"/><stop offset="1" stop-color="#8fc4ee"/></linearGradient></defs>
<path d="${D}" class="iron"/><path d="${D}" class="groove"/>${HOLES.map((h, i) => { const on = lit.has(i); return `<g transform="translate(${r1(h.x)} ${r1(h.y)}) rotate(${r1(h.a)})" class="${on ? `nail k${ORDER.indexOf(i)}` : 'hole'}"><rect x="-10" y="-6.5" width="20" height="13" rx="2.5"/></g>`; }).join('')}
${HOLES.map((h, i) => { const t = lit.get(i); if (!t) return ''; const c = i === 3, left = i < 3; return `<text x="${r1(c ? 200 : h.x + (left ? -44 : 44))}" y="${r1(c ? 398 : h.y + 6 + (i === 2 || i === 4 ? 24 : 0))}" text-anchor="${c ? 'middle' : left ? 'end' : 'start'}">${esc(t)}</text>`; }).join('')}${extra > 0 ? `<text x="200" y="196" text-anchor="middle" class="more">${L.t.extra(extra)}</text>` : ''}</svg>`;
}
export const sprite = () => `<svg class="vh" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7].map(n => { const on = new Set(ORDER.slice(0, n)); return `<symbol id="n${n}" viewBox="20 10 360 370"><path d="${D}" fill="none" stroke="currentColor" stroke-width="66" class="mi"/>${HOLES.map((h, i) => on.has(i) ? `<circle cx="${r1(h.x)}" cy="${r1(h.y)}" r="24" class="mn"/>` : '').join('')}</symbol>`; }).join('')}</svg>`;
export const mark = () => `<svg class="mark" viewBox="20 10 360 370" aria-hidden="true"><path d="${D}" fill="none" stroke="currentColor" stroke-width="64"/>${HOLES.map(h => `<circle cx="${r1(h.x)}" cy="${r1(h.y)}" r="13" class="mh"/>`).join('')}</svg>`;
export const iconSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#1b2a78"/><g transform="translate(76 62) scale(.9)"><path d="${D}" fill="none" stroke="#f3c04b" stroke-width="66"/>${HOLES.map(h => `<circle cx="${r1(h.x)}" cy="${r1(h.y)}" r="13" fill="#1b2a78"/>`).join('')}</g></svg>`;
