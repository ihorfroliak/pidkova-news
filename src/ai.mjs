// Optional second editor. Off unless PIDKOVA_AI=1; costs money on the owner's Claude account.
import { hash } from './text.mjs';
import { headline, lead } from './edit.mjs';
const SCHEMA = { type: 'object', additionalProperties: false, required: ['title', 'lead'], properties: { title: { type: 'string' }, lead: { type: 'string' } } };
const nums = s => new Set((s.match(/\d+(?:[.,]\d+)?/g) ?? []).map(x => x.replace(',', '.')));

// Returns a reason when the draft states something its sources do not.
export function reject(draft, input, L) {
  if (!draft?.title || !draft?.lead) return 'порожній текст';
  if (draft.title.length < 20 || draft.title.length > 130 || draft.lead.length > 340) return 'неправильна довжина';
  const known = nums(input), low = input.toLowerCase();
  for (const n of nums(draft.title + ' ' + draft.lead)) if (!known.has(n)) return `число ${n} відсутнє в джерелах`;
  for (const m of (draft.title + ' ' + draft.lead).matchAll(/(?<=[\p{Ll},] )\p{Lu}[\p{L}’-]{3,}/gu))
    if (!low.includes(m[0].toLowerCase().slice(0, Math.max(4, m[0].length - 3)))) return `ім’я «${m[0]}» відсутнє в джерелах`;
  if (L.bait.test(draft.title)) return 'клікбейт';
  return null;
}
export async function aiEdit(stories, srcById, cache, cfg, log, L, client) {
  if (!client) { const { default: Anthropic } = await import('@anthropic-ai/sdk'); client = new Anthropic(); }
  let calls = 0, used = 0;
  for (const s of stories) {
    if (s.groups.length < 2) continue;
    const input = s.items.slice(0, 8).map(i => `[${srcById[i.src].name}] ${i.title}\n${i.desc.slice(0, 500)}`).join('\n\n');
    const key = hash(input);
    let d = cache[key];
    if (!d) {
      if (calls >= cfg.maxStoriesPerRun) continue;
      calls++;
      try {
        const r = await client.beta.messages.create({
          model: cfg.model, max_tokens: 4000, system: L.ai, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
          messages: [{ role: 'user', content: input }], output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
        });
        if (r.stop_reason !== 'end_turn') throw new Error('stop_reason ' + r.stop_reason);
        d = JSON.parse(r.content.filter(b => b.type === 'text').map(b => b.text).join(''));
      } catch (e) {
        log(`ШІ-редактор: ${e.message}`);
        if (e.status === 401 || e.status === 403 || e.status === 400) break;
        continue;
      }
      d.why = reject(d, input, L); d.at = Date.now(); cache[key] = d;
      if (d.why) log(`ШІ-редактор: чернетку відхилено, ${d.why}`);
    }
    if (!d.why) { s.title = headline(d.title, L); s.lead = lead(d.lead, s.title, L, 340); s.ai = true; used++; }
  }
  return used;
}
