import { createHash } from 'node:crypto';
export const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 10);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function tokens(s, L) {
  const u = L.same.reduce((t, [r, v]) => t.replace(r, v), L.norm(s));
  return (u.match(/\d+(?:[.,]\d+)?|[\p{L}]{3,}/gu) ?? []).filter(w => !L.stop.has(w)).map(L.stem);
}
