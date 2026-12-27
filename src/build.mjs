import { readFile } from 'node:fs/promises';
import { load, problems } from './content.mjs';
import { build } from './render.mjs';
import uk from './lang/uk.mjs';
import pl from './lang/pl.mjs';
const json = async p => JSON.parse(await readFile(new URL('../' + p, import.meta.url), 'utf8'));
const [site, sources, stories] = await Promise.all([json('config/site.json'), json('config/sources.json'), load()]);
if (process.env.SITE_URL) site.url = process.env.SITE_URL;
const bad = stories.flatMap(s => problems(s, sources).map(p => `${s.id}: ${p}`));
if (new Set(stories.map(s => s.id)).size !== stories.length) bad.push('повторні адреси новин');
if (bad.length || stories.length < 5) { console.error('Сайт не зібрано:\n' + (bad.join('\n') || 'замало новин')); process.exit(1); }
await build(site, sources, stories, [uk, pl]);
console.log(`Зібрано новин: ${stories.length}, двома мовами`);
