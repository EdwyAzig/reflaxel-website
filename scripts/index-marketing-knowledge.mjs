import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root = new URL('../ReFlaxel Marketing/Marketing Knowledge/', import.meta.url);
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lessons = [];
for (const file of (await fs.readdir(root)).filter(f => f.endsWith('.md')).sort()) {
  const raw = await fs.readFile(new URL(file, root), 'utf8');
  const front = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const value = key => front.match(new RegExp('^' + key + ':\\s*(.+)$', 'm'))?.[1].trim().replace(/^['"]|['"]$/g, '') ?? '';
  const seen = new Map(); let fenced = false;
  const sections = raw.split(/\r?\n/).flatMap((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const m = !fenced && line.match(/^(#{1,6})\s+(.+)$/); if (!m) return [];
    const base = slug(m[2]), n = seen.get(base) ?? 0; seen.set(base, n + 1);
    return [{ id: base + (n ? '-' + n : ''), title: m[2], depth: m[1].length, line: index + 1 }];
  });
  lessons.push({ id: value('id'), title: value('title'), category: value('category'), file, version: createHash('sha256').update(raw).digest('hex'), sections });
}
if (lessons.some(l => !l.id || !l.title) || new Set(lessons.map(l => l.id)).size !== lessons.length) throw new Error('Invalid or duplicate lesson metadata');
await fs.mkdir(new URL('../src/marketing-workspace/', import.meta.url), { recursive: true });
await fs.writeFile(new URL('../src/marketing-workspace/knowledge-index.json', import.meta.url), JSON.stringify(lessons, null, 2) + '\n');
console.log(`Indexed ${lessons.length} original lessons; ${lessons.reduce((n, l) => n + l.sections.length, 0)} sections. Originals unchanged.`);
