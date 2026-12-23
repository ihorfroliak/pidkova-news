// JavaScript's \b only knows Latin letters without accents, so word borders are spelled out for Unicode.
const B = '(?:(?<=[\\p{L}\\d])(?![\\p{L}\\d])|(?<![\\p{L}\\d])(?=[\\p{L}\\d]))';
export const wb = r => new RegExp(r.source.replace(/\\b/g, B), r.flags);
// Slavic plural; Polish "many" also covers 21, 31 and so on.
export function plural(n, one, few, many, polish = false) {
  const a = n % 10, b = n % 100;
  if (polish ? n === 1 : a === 1 && b !== 11) return one;
  return a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}
