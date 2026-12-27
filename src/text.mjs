import { createHash } from 'node:crypto';
export const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 10);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Every number in a text, whatever the thousands and decimal marks.
export const nums = s => new Set((s.replace(/(?<=\d)[ ,\u00a0\u202f](?=\d{3}(?!\d))/g, '').match(/\d+(?:[.,]\d+)?/g) ?? []).map(x => x.replace(',', '.')));
