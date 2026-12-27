// Horseshoe with the open end up, two mirrored cubic curves per side. Seven nail holes, as on a real shoe.
const SEG = [[[112, 40], [58, 110], [42, 190], [78, 262]], [[78, 262], [104, 314], [150, 340], [200, 340]]];
const flip = p => [400 - p[0], p[1]];
const R = [SEG[1].map(flip).reverse(), SEG[0].map(flip).reverse()];
const D = `M${SEG[0][0]}C${SEG[0].slice(1).join(' ')}C${SEG[1].slice(1).join(' ')}C${R[0].slice(1).join(' ')}C${R[1].slice(1).join(' ')}`;
const bez = ([a, b, c, d], t) => { const u = 1 - t, q = i => u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i], g = i => 3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]); return { x: q(0), y: q(1), a: Math.atan2(g(1), g(0)) * 180 / Math.PI }; };
const L = [bez(SEG[0], .28), bez(SEG[0], .72), bez(SEG[1], .3)];
const HOLES = [...L, { x: 200, y: 340, a: 0 }, ...[...L].reverse().map(h => ({ x: 400 - h.x, y: h.y, a: -h.a }))];
const r1 = n => Math.round(n * 10) / 10;

export const mark = () => `<svg class="mark" viewBox="20 10 360 370" aria-hidden="true"><path d="${D}" fill="none" stroke="currentColor" stroke-width="64"/>${HOLES.map(h => `<circle cx="${r1(h.x)}" cy="${r1(h.y)}" r="13" class="mh"/>`).join('')}</svg>`;
export const iconSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#1b2a78"/><g transform="translate(76 62) scale(.9)"><path d="${D}" fill="none" stroke="#f3c04b" stroke-width="66"/>${HOLES.map(h => `<circle cx="${r1(h.x)}" cy="${r1(h.y)}" r="13" fill="#1b2a78"/>`).join('')}</g></svg>`;
